import express from "express";
import authenticate from "../../middlewares/authenticate.js";
import validate from "../../middlewares/validate.js";
import { createBookingSchema, bookingIdParam } from "./bookings.validation.js";
import {createBooking, myBookings, cancelBooking, ownerBookings,pendingOwnerBookings ,acceptBooking ,rejectBooking,} from "./bookings.controller.js";
import authorize from "../../middlewares/authorize.js";

const router = express.Router();
router.use(authenticate);

router.post("/", validate(createBookingSchema), createBooking);
router.get("/me", myBookings);
router.get("/owner", authorize("owner"), ownerBookings);
router.get("/owner/pending",authorize("owner"),pendingOwnerBookings);
router.patch("/:id/approve",authorize("owner"),validate(bookingIdParam),acceptBooking);
router.patch("/:id/reject",authorize("owner"),validate(bookingIdParam),rejectBooking);
router.patch("/:id/cancel", validate(bookingIdParam), cancelBooking);

export default router;
