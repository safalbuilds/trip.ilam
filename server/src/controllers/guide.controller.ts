import { Request, Response } from "express";
import { User } from "../models/User.js";

class GuideController {
  public applyGuide = async (req: Request, res: Response) => {
    try {
      const { experience, languages, about } = req.body;

      const files = req.files as
        | { [field: string]: Express.Multer.File[] }
        | undefined;

      const citizenshipFile = files?.citizenship?.[0];
      const licenseFile = files?.license?.[0];

      if (!citizenshipFile) {
        return res.status(400).json({
          message: "Citizenship document is required",
        });
      }

      const userId = req.user!.id;
      const search = await User.findById(userId)
      const userName = search?.name

      const documents = {
        citizenship: `/uploads/${userName}/documents/${citizenshipFile.filename}`,
        ...(licenseFile && {
          license: `/uploads/${userName}/documents/${licenseFile.filename}`,
        }),
      };

      const user = await User.findByIdAndUpdate(
        userId,
        {
          guideApplication: {
            status: "pending",
            experience,
            languages,
            about,
            documents,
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

  public listPendingGuides = async (_req: Request, res: Response) => {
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

  public approveGuide = async (req: Request, res: Response) => {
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

  public rejectGuide = async (req: Request, res: Response) => {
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
}

export default new GuideController();
