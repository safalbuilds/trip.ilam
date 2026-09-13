import { Router } from "express";
import guideController from "../controllers/guide.controller.js";
import { protect, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/apply", protect, requireRole("user"), guideController.applyGuide);
router.get("/pending", protect, requireRole("admin"), guideController.listPendingGuides);
router.patch("/:id/approve", protect, requireRole("admin"), guideController.approveGuide);
router.patch("/:id/reject", protect, requireRole("admin"), guideController.rejectGuide);

export default router;