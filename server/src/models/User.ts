import mongoose, { Schema, Document } from "mongoose";

export type Role = "user" | "guide" | "admin";
export type GuideStatus = "none" | "pending" | "approved" | "rejected";

interface IUser extends Document {
  name: string;
  email: string;
  contact: string;
  password: string;
  role: Role;
  avatar?: string;
  guideApplication: {
    status: GuideStatus;
    experience?: string;
    languages?: string[];
    about?: string;
    documents?: {
      citizenship?: string;
      license?: string;
    };
  };
}

const schema = new Schema<IUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  contact: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["user", "guide", "admin"], default: "user" },
  avatar: { type: String, default: "" },
  guideApplication: {
    status: { type: String, enum: ["none", "pending", "approved", "rejected"], default: "none" },
    experience: String,
    languages: { type: [String], default: [] },
    about: String,
    documents: {
      citizenship: String,
      license: String,
    },
  },
});

export const User = mongoose.model<IUser>("User", schema);