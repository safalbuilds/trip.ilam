import { Request, Response } from "express";
import { Booking, PaymentMethod } from "../models/Booking.js";
import { Package } from "../models/Package.js";
import { getPublicUrl } from "../services/storage.service.js";

const PAYMENT_METHODS: PaymentMethod[] = ["esewa", "khalti", "card"];

export const createBooking = async (req: Request, res: Response) => {
  try {
    const { packageId, travelerCount, method } = req.body as {
      packageId: string;
      travelerCount: number;
      method: PaymentMethod;
    };
 
    if (!packageId) {
      return res.status(400).json({ message: "packageId is required" });
    }
 
    if (
      !Number.isInteger(travelerCount) || travelerCount < 1 ||travelerCount > 20
    ) {
      return res
        .status(400)
        .json({ message: "travelerCount must be an integer between 1 and 20" });
    }
 
    if (!PAYMENT_METHODS.includes(method)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }
 
    const pkg = await Package.findById(packageId);
    if (!pkg) {
      return res.status(404).json({ message: "Package not found" });
    }
 
    const amount = pkg.price * travelerCount;
 
    const booking = await Booking.create({
      userId: req.user!.id,
      package: pkg._id,
      travelerCount,
      amount,
      method,
      status: "pending",
    });
 
    return res.status(201).json(booking);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
};

export const getMyBookings = async (req: Request, res: Response) => {
  try {
    const bookings = await Booking.find({ userId: req.user!.id })
      .populate("package", "name slug images Location duration price")
      .sort({ createdAt: -1 });

    return res.json(
      bookings.map((b) => ({
        ...b.toObject(),
        package: {
          ...b.package,
          images: (b.package as any).images.map(getPublicUrl),
        },
      })),
    );
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
};
