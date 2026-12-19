import express from "express";
import authenticate from "../../middlewares/authenticate.js";
import validate from "../../middlewares/validate.js";
import { createBookingSchema, bookingIdParam } from "./bookings.validation.js";
import { createBooking, myBookings, cancelBooking } from "./bookings.controller.js";

const router = express.Router();
router.use(authenticate);

router.post("/", validate(createBookingSchema), createBooking);
router.get("/me", myBookings);
router.patch("/:id/cancel", validate(bookingIdParam), cancelBooking);

export default router;
