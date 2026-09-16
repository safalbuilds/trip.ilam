import { Router } from "express";
import * as bookingController from "../controllers/booking.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", protect, bookingController.createBooking);
router.get("/mine", protect, bookingController.getMyBookings);

export default router;