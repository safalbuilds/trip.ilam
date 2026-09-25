import { Router } from "express";
import * as paymentController from "../controllers/payment.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/initiate", protect, paymentController.initiatePayment);
router.get("/esewa/success", paymentController.esewaSuccess);
router.get("/esewa/failure", paymentController.esewaFailure);
router.post("/khalti/verify", protect, paymentController.khaltiVerify);
router.post("/stripe/webhook", paymentController.stripeWebhook);

export default router;