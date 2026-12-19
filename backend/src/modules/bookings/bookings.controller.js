import { randomInt } from "node:crypto";
import catchAsync from "../../middlewares/catchAsync.js";
import AppError from "../../errors/AppError.js";
import httpStateText from "../../utils/httpStateText.js";
import { Space } from "../spaces/spaces.model.js";
import Booking, { bookingDTO, populateSpace } from "./bookings.model.js";
import { createNotification } from "../notifications/notifications.service.js";

const HALF_DAY_HOURS = 4;
const ACTIVE = ["confirmed", "pending"];

const fail = (msg, code = 422) => AppError.create(msg, code, httpStateText[code]);

const cairoToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date()); // YYYY-MM-DD

const hourLabel = (h) => {
  const hh = Math.floor(h);
  const mm = h % 1 ? "30" : "00";
  const ap = hh >= 12 && hh < 24 ? "PM" : "AM";
  return `${String(hh % 12 === 0 ? 12 : hh % 12).padStart(2, "0")}:${mm} ${ap}`;
};

const arrivalText = (date, startHour) => {
  const d = new Date(`${date}T00:00:00Z`);
  const day = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return `${day} · ${hourLabel(startHour)}`;
};

// The price is always computed here; the client's idea of the total is never trusted.
export const priceFor = (space, b) => {
  const base = b.mode === "hours" ? space.pricePerHour * (b.to - b.from) : b.duration === "half" ? space.priceHalfDay : space.priceFullDay;
  return base * (space.pricedPerGuest ? b.guests : 1);
};

const interval = (venue, b) => {
  const close = venue.closesAt;
  if (b.mode === "hours") return [b.from, b.to];
  if (b.duration === "half") return [b.checkIn, Math.min(b.checkIn + HALF_DAY_HOURS, close)];
  return [b.checkIn, close]; // full day: from check-in until closing
};

const createBooking = catchAsync(async (req, res, next) => {
  const b = req.body;
  const space = await Space.findOne({ slug: b.spaceId }).populate("venue");
  if (!space) return next(fail("Space not found", 404));
  const venue = space.venue;
  const open = venue.opensAt, close = venue.closesAt;

  if (b.date < cairoToday()) return next(fail("Please pick today or a later date."));

  if (b.mode === "hours") {
    if (b.from < open || b.to > close) return next(fail(`Hours must be between ${hourLabel(open)} and ${hourLabel(close)}.`));
    if (b.to - b.from < 1) return next(fail("Choose an end time at least one hour after the start time."));
  } else if (b.checkIn < open || b.checkIn >= close) {
    return next(fail(`Check-in must be between ${hourLabel(open)} and ${hourLabel(close)}.`));
  }

  const [start, end] = interval(venue, b);
  const sameDay = await Booking.find({ space: space._id, date: b.date, status: { $in: ACTIVE } });

  // The same person can't hold overlapping bookings on the same space.
  const overlaps = (x) => start < x.endHour && x.startHour < end;
  if (sameDay.some((x) => String(x.user) === req.currentUser.id && overlaps(x)))
    return next(fail("You already have a booking for this space at that time.", 409));
  // A room (not priced per guest) is a single resource: nobody else can overlap it.
  if (!space.pricedPerGuest && sameDay.some(overlaps))
    return next(fail("That time slot is already taken. Please choose another.", 409));

  const pending = space.requiresApproval;
  const total = priceFor(space, b);
  const arrival = arrivalText(b.date, start);

  let booking;
  for (let attempt = 0; attempt < 5 && !booking; attempt++) {
    try {
      booking = await Booking.create({
        code: `${pending ? "REQ" : "FD"}-${randomInt(1000, 10000)}-ALEX`, user: req.currentUser.id, space: space._id,
        date: b.date, mode: b.mode, duration: b.mode === "day" ? b.duration : undefined,
        startHour: start, endHour: end, guests: space.pricedPerGuest ? b.guests : 1, total, paymentMethod: b.paymentMethod,
        status: pending ? "pending" : "confirmed",
      });
    } catch (err) {
      if (err.code !== 11000) throw err; // only retry on a duplicate code
    }
  }
  if (!booking) return next(fail("Could not create the booking, please try again.", 500));

  await createNotification(req.currentUser.id, pending
    ? { type: "booking_requested", title: `Booking request sent: ${space.name}`, body: `You requested ${space.name} (${total} EGP) for ${arrival}. ${venue.host ?? "The host"} will review and confirm shortly.` }
    : { type: "booking_confirmed", title: `Your booking is confirmed: ${venue.name}`, body: `Your Workspace Booking (#${booking.code}) for ${arrival} in ${venue.area}, Alexandria is confirmed. Your Fast-Track QR pass is active.` });

  await booking.populate(populateSpace);
  res.status(201).json({ status: httpStateText[201], data: { booking: bookingDTO(booking) } });
});

const myBookings = catchAsync(async (req, res) => {
  const bookings = await Booking.find({ user: req.currentUser.id }).sort({ createdAt: -1 }).limit(100).populate(populateSpace);
  res.json({ status: httpStateText[200], data: { bookings: bookings.map(bookingDTO) } });
});

const cancelBooking = catchAsync(async (req, res, next) => {
  const booking = await Booking.findOne({ code: req.params.id, user: req.currentUser.id }).populate(populateSpace);
  if (!booking) return next(fail("Booking not found", 404));
  if (!ACTIVE.includes(booking.status)) return next(fail("This booking can't be canceled.", 409));

  const wasPending = booking.status === "pending";
  booking.status = "canceled";
  await booking.save();

  await createNotification(req.currentUser.id, {
    type: "booking_canceled",
    title: `Booking canceled: ${booking.space.venue.name}`,
    body: `You canceled ${booking.space.name} for ${arrivalText(booking.date, booking.startHour)}. ${wasPending ? "The payment authorization was released." : `Any payment of ${booking.total} EGP will be refunded to your original payment method.`}`,
  });
  res.json({ status: httpStateText[200], data: { booking: bookingDTO(booking) } });
});

export { createBooking, myBookings, cancelBooking };
