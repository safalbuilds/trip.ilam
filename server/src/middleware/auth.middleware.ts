import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Role } from "../models/User.js";

export interface AuthedUser {
  id: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

export const protect = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const header = req.headers.authorization;

  const token = header?.startsWith("Bearer ")
    ? header.split(" ")[1]
    : null;

  if (!token) {
    return res.status(401).json({
      message: "Not authenticated",
    });
  }

  try {
    req.user = jwt.verify(
      token,
      process.env.JWT_SECRET as string,
    ) as AuthedUser;

    next();
  } catch {
    return res.status(401).json({
      message: "Invalid token",
    });
  }
};

export const requireRole = (...roles: Role[]) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    if (
      !req.user ||
      !roles.includes(req.user.role)
    ) {
      return res.status(403).json({
        message: "Forbidden",
      });
    }

    next();
  };
};
