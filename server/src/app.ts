import express, { Request, Response } from "express";
import cors from "cors";
import "dotenv/config";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import guideRoutes from "./routes/guide.routes.js";
import packageRoutes from "./routes/package.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import paymentRoutes from "./routes/payment.routes.js";

import { apiLimiter, authLimiter } from "./middleware/rateLimit.middleware.js";
const app = express();
app.set("trust proxy", 1);

app.use(
  cors({
    origin: ["https://trip-ilam.vercel.app", "http://localhost:5173"],
    credentials: true,
  }),
);

app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// stripe needs the raw body to verify webhook signatures, so before app.use(express.json());
app.use(
  "/api/payments/stripe/webhook",
  express.raw({ type: "application/json" }),
);

app.use(express.json());
app.use(apiLimiter);

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/guides", guideRoutes);
app.use("/api/packages", packageRoutes);
app.use("/api/booking", bookingRoutes);
app.use("/api/payments", paymentRoutes);

app.use(["/", "/api/health"], (req, res) => {
  res.send("API running Successfully");
});

export default app;
