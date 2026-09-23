import { Router } from "express";
import *  as guideController from "../controllers/guide.controller.js";
import { protect, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", guideController.listApprovedGuides);
router.post("/apply", protect, requireRole("user"), guideController.applyGuide);
router.get("/pending", protect, requireRole("admin"), guideController.listPendingGuides);
router.post("/upload-url", protect, requireRole("user"), guideController.requestUploadUrl);
router.patch("/approve/:id", protect, requireRole("admin"), guideController.approveGuide);
router.patch("/reject/:id", protect, requireRole("admin"), guideController.rejectGuide);
router.get("/document-url/:id", protect, requireRole("admin"), guideController.getDocumentUrl);

export default router;