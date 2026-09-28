import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/refresh-token", protect, authController.refreshToken);
router.get("/me", protect, authController.getMe);
router.post("/avatar-url", protect, authController.requestAvatarUploadUrl);
router.patch("/me", protect, authController.updateProfile);

export default router;