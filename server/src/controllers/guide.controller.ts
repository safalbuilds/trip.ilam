import { Request, Response } from "express";
import { User } from "../models/User.js";
import {
  createGuideDocumentUploadUrl,
  createDownloadUrl,
  getPublicUrl,
  pathBelongsToUser,
  DocumentType,
} from "../services/storage.service.js";

export const requestUploadUrl = async (req: Request, res: Response) => {
  try {
    const { documentType, fileType } = req.body as {
      documentType: DocumentType;
      fileType: string;
    };

    if (documentType !== "citizenship" && documentType !== "license") {
      return res.status(400).json({
        message: "documentType must be citizenship or license",
      });
    }

    const result = await createGuideDocumentUploadUrl(
      req.user!.id,
      documentType,
      fileType,
    );

    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({
      message: err.message,
    });
  }
};

export const applyGuide = async (req: Request, res: Response) => {
  try {
    const { experience, languages, about, documents } = req.body;
    const userId = req.user!.id;

    if (!documents?.citizenship) {
      return res.status(400).json({
        message: "Citizenship document is required",
      });
    }

    if (!pathBelongsToUser(documents.citizenship, userId)) {
      return res.status(403).json({
        message: "Invalid citizenship document path",
      });
    }

    if (documents.license && !pathBelongsToUser(documents.license, userId)) {
      return res.status(403).json({
        message: "Invalid license document path",
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        guideApplication: {
          status: "pending",
          experience,
          languages,
          about,
          documents: {
            citizenship: documents.citizenship,
            ...(documents.license && { license: documents.license }),
          },
        },
      },
      { new: true },
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.json({
      message: "Application submitted",
    });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const getDocumentUrl = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const type = req.query.type as DocumentType;

    if (type !== "citizenship" && type !== "license") {
      return res.status(400).json({
        message: "type must be citizenship or license",
      });
    }

    const user = await User.findById(id);

    if (!user || !user.guideApplication) {
      return res.status(404).json({
        message: "Guide application not found",
      });
    }

    const path = user.guideApplication.documents?.[type];

    if (!path) {
      return res.status(404).json({
        message: "Document not found",
      });
    }

    const url = await createDownloadUrl(path);

    return res.json({ url });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const listApprovedGuides = async (_req: Request, res: Response) => {
  try {
    const PUBLIC_GUIDE_FIELDS =
      "name email contact avatar guideApplication.status guideApplication.experience guideApplication.languages guideApplication.about";
    const guides = await User.find({ role: "guide" }).select(PUBLIC_GUIDE_FIELDS);

    return res.json(
      guides.map((g) => ({
        _id: g._id,
        name: g.name,
        email: g.email,
        contact: g.contact,
        avatar: g.avatar ? getPublicUrl(g.avatar) : undefined,
        guideApplication: {
          status: g.guideApplication.status,
          experience: g.guideApplication.experience,
          languages: g.guideApplication.languages,
          about: g.guideApplication.about,
        },
      })),
    );
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const listPendingGuides = async (_req: Request, res: Response) => {
  try {
    const pending = await User.find({
      "guideApplication.status": "pending",
    }).select("name email contact guideApplication");

    return res.json(pending);
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const approveGuide = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    user.role = "guide";
    user.guideApplication.status = "approved";

    await user.save();

    return res.json({
      message: "Guide approved",
    });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

export const rejectGuide = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    user.guideApplication.status = "rejected";

    await user.save();

    return res.json({
      message: "Guide application rejected",
    });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};