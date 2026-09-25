import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

export const createPaymentIntent = async (amount: number, bookingId: string) => {
  const intent = await stripe.paymentIntents.create({
    amount: Math.round(amount * 100),
    currency: "npr",
    metadata: { bookingId },
    automatic_payment_methods: { enabled: true },
  });

  return { clientSecret: intent.client_secret, paymentIntentId: intent.id };
};

export const constructWebhookEvent = (rawBody: Buffer, signature: string) => {
  return stripe.webhooks.constructEvent(
    rawBody,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET as string,
  );
};

export default stripe;