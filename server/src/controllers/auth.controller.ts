import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import {
  createAvatarUploadUrl,
  getPublicUrl,
  pathBelongsToProfile,
} from "../services/storage.service.js";

const getToken = (user: any): string => {
  return jwt.sign(
    {
      id: user._id,
      name: user.name,
      email: user.email,
      contact: user.contact,
      role: user.role,
      avatar: user.avatar ? getPublicUrl(user.avatar) : undefined,
    },
    process.env.JWT_SECRET as string,
    { expiresIn: "7d" },
  );
};

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, contact, password } = req.body;

    const exists = await User.findOne({ email });

    if (exists) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const user = await User.create({
      name,
      email,
      contact,
      password: await bcrypt.hash(password, 10),
    });

    return res.status(201).json({
      token: getToken(user),
      role: user.role,
    });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    return res.json({
      token: getToken(user),
      role: user.role,
    });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const refreshToken = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user!.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.json({
      token: getToken(user),
      role: user.role,
    });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const requestAvatarUploadUrl = async (req: Request, res: Response) => {
  try {
    const fileType = (req.body as { fileType?: string }).fileType;

    if (!fileType) {
      return res.status(400).json({ message: "fileType is required" });
    }

    const result = await createAvatarUploadUrl(req.user!.id, fileType);

    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ message: err.message });
  }
};

// Lets the client learn the caller's own guide-application status. Lives here
// rather than in the JWT because status is mutable server state — a token
// would keep reporting "pending" after an admin rejected the application.
export const getMe = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user!.id).select(
      "name email contact role avatar guideApplication.status",
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      contact: user.contact,
      role: user.role,
      avatar: user.avatar ? getPublicUrl(user.avatar) : undefined,
      guideApplication: { status: user.guideApplication.status },
    });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const { name, contact, avatar } = req.body as {
      name?: string;
      contact?: string;
      avatar?: string;
    };

    const user = await User.findById(req.user!.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (name !== undefined) {
      const cleanName = name.trim().replace(/\s+/g, " ");
      if (!cleanName) {
        return res.status(400).json({ message: "name cannot be empty" });
      }
      user.name = cleanName
        .toLowerCase()
        .replace(/\b\w/g, (ch: string) => ch.toUpperCase());
    }

    if (contact !== undefined) {
      const cleanContact = contact.trim();
      if (!cleanContact) {
        return res.status(400).json({ message: "contact cannot be empty" });
      }
      user.contact = cleanContact;
    }

    if (avatar !== undefined) {
      if (!pathBelongsToProfile(avatar, req.user!.id)) {
        return res.status(403).json({ message: "Invalid avatar path" });
      }
      user.avatar = avatar;
    }

    await user.save();

    return res.json({
      token: getToken(user),
      role: user.role,
    });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
};