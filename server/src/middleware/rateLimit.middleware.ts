import { rateLimit } from "express-rate-limit";

const tooMany = (_req: any, res: any) =>
  res.status(429).json({ message: "Too many requests, please try again later" });

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100, // 100 requests per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooMany,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // tighter window for login/register to blunt brute force
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooMany,
});