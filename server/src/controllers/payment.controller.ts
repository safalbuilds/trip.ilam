import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { Booking } from "../models/Booking.js";
import {
  buildEsewaFormFields,
  decodeEsewaResponse,
  verifyEsewaSignature,
  checkEsewaStatus,
} from "../services/payment/esewa.service.js";
import {
  initiateKhaltiPayment,
  lookupKhaltiPayment,
} from "../services/payment/khalti.service.js";
import {
  createPaymentIntent,
  constructWebhookEvent,
} from "../services/payment/stripe.service.js";

const BACKEND_URL = process.env.BACKEND_URL as string
const FRONTEND_URL = process.env.FRONTEND_URL as string

export const initiatePayment = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.body as { bookingId: string };

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.userId.toString() !== req.user!.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (booking.status !== "pending") {
      return res
        .status(400)
        .json({ message: `Booking is already ${booking.status}` });
    }

    if (booking.method === "esewa") {
      booking.transactionUuid = randomUUID();
      await booking.save();

      const { formUrl, fields } = buildEsewaFormFields(
        booking.amount,
        booking.transactionUuid,
        `${BACKEND_URL}/api/payments/esewa/success`,
        `${BACKEND_URL}/api/payments/esewa/failure`,
      );

      return res.json({ provider: "esewa", formUrl, fields });
    }

    if (booking.method === "khalti") {
      const { pidx, payment_url } = await initiateKhaltiPayment({
        amount: booking.amount,
        purchaseOrderId: booking._id.toString(),
        purchaseOrderName: `Booking ${booking._id}`,
        returnUrl: `${FRONTEND_URL}/bookings/${booking._id}/khalti-return`,
        websiteUrl: FRONTEND_URL,
      });

      return res.json({ provider: "khalti", paymentUrl: payment_url, pidx });
    }

    if (booking.method === "card") {
      const { clientSecret, paymentIntentId } = await createPaymentIntent(
        booking.amount,
        booking._id.toString(),
      );

      booking.transactionRef = paymentIntentId;
      await booking.save();

      return res.json({ provider: "card", clientSecret });
    }

    return res.status(400).json({ message: "Unsupported payment method" });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
};

export const esewaSuccess = async (req: Request, res: Response) => {
  try {
    const data = req.query.data as string;
    const payload = decodeEsewaResponse(data);

    if (!verifyEsewaSignature(payload)) {
      return res.redirect(`${FRONTEND_URL}/payments/failed`);
    }

    const booking = await Booking.findOne({
      transactionUuid: payload.transaction_uuid,
    });
    if (!booking) {
      return res.redirect(`${FRONTEND_URL}/payments/failed`);
    }

    if (booking.status === "paid") {
      return res.redirect(
        `${FRONTEND_URL}/bookings/${booking._id}?status=paid`,
      );
    }

    const status = await checkEsewaStatus(
      payload.transaction_uuid,
      booking.amount,
    );

    if (status.status === "COMPLETE") {
      booking.status = "paid";
      booking.transactionRef = status.ref_id;
      booking.paymentOn = new Date();
      await booking.save();
    }

    return res.redirect(
      `${FRONTEND_URL}/bookings/${booking._id}?status=${booking.status}`,
    );
  } catch (err) {
    return res.redirect(`${FRONTEND_URL}/payments/failed`);
  }
};

export const esewaFailure = async (req: Request, res: Response) => {
  const transactionUuid = req.query.transaction_uuid as string;

  if (transactionUuid) {
    await Booking.findOneAndUpdate(
      { transactionUuid, status: "pending" },
      { status: "failed" },
    );
  }

  return res.redirect(`${FRONTEND_URL}/payments/failed`);
};

export const khaltiVerify = async (req: Request, res: Response) => {
  try {
    const { bookingId, pidx } = req.body as { bookingId: string; pidx: string };

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.userId.toString() !== req.user!.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (booking.status === "paid") {
      return res.json({ status: "paid" });
    }

    const result = await lookupKhaltiPayment(pidx);
    const expectedPaisa = Math.round(booking.amount * 100);

    if (
      result.status === "Completed" &&
      result.total_amount === expectedPaisa
    ) {
      booking.status = "paid";
      booking.transactionRef = result.transaction_id ?? pidx;
      booking.paymentOn = new Date();
      await booking.save();
    } else if (
      result.status === "Expired" ||
      result.status === "User canceled"
    ) {
      booking.status = "failed";
      await booking.save();
    }

    return res.json({ status: booking.status });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
};

export const stripeWebhook = async (req: Request, res: Response) => {
  const signature = req.headers["stripe-signature"] as string;

  let event;
  try {
    event = constructWebhookEvent(req.body as Buffer, signature);
  } catch (err: any) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "payment_intent.succeeded") {
    const intent = event.data.object as any;
    const bookingId = intent.metadata?.bookingId;

    if (bookingId) {
      const booking = await Booking.findById(bookingId);
      if (booking && booking.status !== "paid") {
        booking.status = "paid";
        booking.transactionRef = intent.id;
        booking.paymentOn = new Date();
        await booking.save();
      }
    }
  }

  if (event.type === "payment_intent.payment_failed") {
    const intent = event.data.object as any;
    const bookingId = intent.metadata?.bookingId;

    if (bookingId) {
      await Booking.findOneAndUpdate(
        { _id: bookingId, status: "pending" },
        { status: "failed" },
      );
    }
  }

  return res.json({ received: true });
};
