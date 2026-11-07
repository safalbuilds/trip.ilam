export type Role = "user" | "guide" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  contact?: string;
  role: Role;
  avatar?: string;
}

// GET /api/auth/me — the caller's own record. Carries the guide-application
// status, which the JWT cannot hold because it changes server-side.
export type GuideStatus = "none" | "pending" | "approved" | "rejected";

export interface Me {
  _id: string;
  name: string;
  email: string;
  contact?: string;
  role: Role;
  avatar?: string;
  guideApplication: { status: GuideStatus };
}

// Mirrors the Package payload returned by GET /api/packages
export interface PackageLocation {
  address?: string;
  lat?: number;
  lng?: number;
  mapUrl?: string;
}

export interface Package {
  _id: string;
  name: string;
  slug: string;
  description: string;
  duration?: string;
  price: number;
  images: string[];
  Location?: PackageLocation;
  tags: string[];
  guide?: { name?: string };
}

// Mirrors the payload returned by the PUBLIC (unauthenticated) GET /api/guides.
// Deliberately has no `documents` field — the server never sends it.
export interface Guide {
  _id: string;
  name: string;
  email: string;
  contact: string;
  avatar?: string;
  guideApplication: {
    status: "none" | "pending" | "approved" | "rejected";
    experience?: string;
    languages?: string[];
    about?: string;
  };
}

export type BookingStatus = "pending" | "paid" | "failed" | "cancelled";
export type PaymentMethod = "esewa" | "khalti" | "card";

export interface Booking {
  _id: string;
  package: Package;
  travelerCount: number;
  amount: number;
  status: BookingStatus;
  method: PaymentMethod;
  transactionRef?: string;
  createdAt: string;
  updatedAt: string;
}