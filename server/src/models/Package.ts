import mongoose, { Document, Schema, Types } from "mongoose";

interface IPackageLocation {
  address?: string;
  mapUrl?: string;
}
interface IPackage extends Document {
  guideId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  duration: string;
  price: number;
  images: string[];
  Location?: IPackageLocation;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IPackage>(
  {
    guideId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    description: { type: String, required: true },
    duration: { type: String, default: "" },
    price: { type: Number, required: true },
    images: { type: [String], default: [] },
    Location: {
      address: String,
      mapUrl: String,
    },
    tags: { type: [String], default: [], index: true },
  },
  { timestamps: true },
);

export const Package = mongoose.model<IPackage>("Package", schema);
