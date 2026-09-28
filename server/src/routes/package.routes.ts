import { Router } from "express";
import * as packageController from "../controllers/package.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", packageController.listPackages);
router.get("/:id", packageController.getPackage);
router.post("/", protect, packageController.createPackage);
router.patch("/:id", protect, packageController.updatePackage);
router.delete("/:id", protect, packageController.deletePackage);
router.post("/upload-url/:packageId", protect, packageController.requestImageUploadUrl);
router.post("/images/:packageId", protect, packageController.addPackageImage);
router.delete("/images/:packageId", protect, packageController.removePackageImage);

export default router;