import mongoose, { Document, Schema, Types } from "mongoose";

type BookingStatus = "pending" | "paid" | "failed" | "cancelled";
export type PaymentMethod = "card" | "esewa" | "khalti";

interface IBooking extends Document {
  userId: Types.ObjectId;
  package: Types.ObjectId;
  travelerCount: number;
  amount: number;
  status: BookingStatus;
  method: PaymentMethod;
  transactionRef?: string;
  transactionUuid?: string;
  paymentOn?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IBooking>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    package: {
      type: Schema.Types.ObjectId,
      ref: "Package",
      required: true,
      index: true,
    },
    travelerCount: { type: Number, required: true, min: 1, max: 20 },
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "cancelled"],
      default: "pending",
    },
    method: { type: String, enum: ["card", "esewa", "khalti"] },
    transactionRef: String,
    transactionUuid: String,
    paymentOn: Date,
  },
  { timestamps: true },
);

export const Booking = mongoose.model<IBooking>("Booking", schema);