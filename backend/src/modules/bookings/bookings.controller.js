import { randomInt } from "node:crypto";
import catchAsync from "../../middlewares/catchAsync.js";
import AppError from "../../errors/AppError.js";
import httpStateText from "../../utils/httpStateText.js";
import { SpaceType, Workspace } from "../workspaces/workspaces.model.js";
import Booking, { bookingDTO, populateSpaceType } from "./bookings.model.js";
import { createNotification } from "../notifications/notifications.service.js";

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
export const priceFor = (spaceType, b) =>
  (b.mode === "hours" ? spaceType.hourlyPrice * (b.to - b.from) : spaceType.dayPassPrice) * b.units;

const interval = (workspace, b) => (b.mode === "hours" ? [b.from, b.to] : [b.checkIn, workspace.closesAt]); // day pass: from check-in until closing

const createBooking = catchAsync(async (req, res, next) => {
  const b = req.body;
  const spaceType = await SpaceType.findById(b.spaceTypeId).populate("workspace");
  const workspace = spaceType?.workspace;
  if (!workspace || workspace.status !== "published") return next(fail("Space not found", 404));
  const open = workspace.opensAt, close = workspace.closesAt;

  if (b.date < cairoToday()) return next(fail("Please pick today or a later date."));

  if (b.mode === "hours") {
    if (b.from < open || b.to > close) return next(fail(`Hours must be between ${hourLabel(open)} and ${hourLabel(close)}.`));
    if (b.to - b.from < 1) return next(fail("Choose an end time at least one hour after the start time."));
  } else if (b.checkIn < open || b.checkIn >= close) {
    return next(fail(`Check-in must be between ${hourLabel(open)} and ${hourLabel(close)}.`));
  }
  if (b.units > spaceType.quantity) return next(fail(`This workspace has only ${spaceType.quantity} of these.`));

  const [start, end] = interval(workspace, b);
  const sameDay = await Booking.find({ spaceType: spaceType._id, date: b.date, status: { $in: ACTIVE } });
  const overlapping = sameDay.filter((x) => start < x.endHour && x.startHour < end);

  // The same person can't hold overlapping bookings on the same space type.
  if (overlapping.some((x) => String(x.user) === req.currentUser.id))
    return next(fail("You already have a booking for this space at that time.", 409));
  // There are only `quantity` of them.
  const taken = overlapping.reduce((n, x) => n + x.units, 0);
  if (taken + b.units > spaceType.quantity) {
    const left = spaceType.quantity - taken;
    return next(fail(left > 0 ? `Only ${left} left at that time. Please choose fewer or another time.` : "That time slot is fully booked. Please choose another.", 409));
  }

  const pending = !workspace.autoApprove;
  const total = priceFor(spaceType, b);
  const arrival = arrivalText(b.date, start);

  let booking;
  for (let attempt = 0; attempt < 5 && !booking; attempt++) {
    try {
      booking = await Booking.create({
        code: `${pending ? "REQ" : "FD"}-${randomInt(1000, 10000)}-ALEX`, user: req.currentUser.id, spaceType: spaceType._id,
        date: b.date, mode: b.mode, startHour: start, endHour: end, units: b.units, total, paymentMethod: b.paymentMethod,
        status: pending ? "pending" : "confirmed",
      });
    } catch (err) {
      if (err.code !== 11000) throw err; // only retry on a duplicate code
    }
  }
  if (!booking) return next(fail("Could not create the booking, please try again.", 500));

  await createNotification(req.currentUser.id, pending
    ? { type: "booking_requested", title: `Booking request sent: ${spaceType.name}`, body: `You requested ${spaceType.name} (${total} EGP) for ${arrival}. ${workspace.host ?? "The host"} will review and confirm shortly.` }
    : { type: "booking_confirmed", title: `Your booking is confirmed: ${workspace.name}`, body: `Your Workspace Booking (#${booking.code}) for ${arrival} in ${workspace.neighborhood}, Alexandria is confirmed. Your Fast-Track QR pass is active.` });

  await booking.populate(populateSpaceType);
  res.status(201).json({ status: httpStateText[201], data: { booking: bookingDTO(booking) } });
});

const myBookings = catchAsync(async (req, res) => {
  const bookings = await Booking.find({ user: req.currentUser.id }).sort({ createdAt: -1 }).limit(100).populate(populateSpaceType);
  res.json({ status: httpStateText[200], data: { bookings: bookings.map(bookingDTO) } });
});

const ownerBookings = catchAsync(async (req, res) => {
  // Get workspaces owned by the logged-in owner
  const workspaceIds = await Workspace.find({
    owner: req.currentUser.id,
  }).distinct("_id");

  // Get all space types that belong to these workspaces
  const spaceTypeIds = await SpaceType.find({
    workspace: { $in: workspaceIds },
  }).distinct("_id");

  // Get bookings for these space types
  const bookings = await Booking.find({
    spaceType: { $in: spaceTypeIds },
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("user", "firstName lastName email")
    .populate(populateSpaceType);

  const result = bookings.map((booking) => ({
    ...bookingDTO(booking),
    customer: booking.user
      ? {
          id: String(booking.user._id),
          firstName: booking.user.firstName,
          lastName: booking.user.lastName,
          email: booking.user.email,
        }
      : null,
  }));

  res.json({
    status: httpStateText[200],
    data: { bookings: result },
  });
});

const pendingOwnerBookings = catchAsync(async (req, res) => {
  const workspaceIds = await Workspace.find({
    owner: req.currentUser.id,
  }).distinct("_id");

  const spaceTypeIds = await SpaceType.find({
    workspace: { $in: workspaceIds },
  }).distinct("_id");

  const bookings = await Booking.find({
    spaceType: { $in: spaceTypeIds },
    status: "pending",
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("user", "firstName lastName email")
    .populate(populateSpaceType);

  const result = bookings.map((booking) => ({
    ...bookingDTO(booking),
    customer: booking.user
      ? {
          id: String(booking.user._id),
          firstName: booking.user.firstName,
          lastName: booking.user.lastName,
          email: booking.user.email,
        }
      : null,
  }));

  res.json({
    status: httpStateText[200],
    data: { bookings: result },
  });
});

const acceptBooking = catchAsync(async (req, res) => {
  const booking = await Booking.findOne({
    code: req.params.id,
  }).populate(populateSpaceType);

  if (!booking) {
    throw AppError.create(
      "Booking not found",
      404,
      httpStateText[404]
    );
  }

  const workspace = await Workspace.findOne({
    _id: booking.spaceType.workspace._id,
    owner: req.currentUser.id,
  });

  if (!workspace) {
    throw AppError.create(
      "You are not allowed to manage this booking",
      403,
      httpStateText[403]
    );
  }

  if (booking.status !== "pending") {
    throw AppError.create(
      "Only pending bookings can be accepted",
      409,
      httpStateText[409]
    );
  }

  booking.status = "confirmed";
  await booking.save();

  await createNotification(booking.user, {
    type: "booking_accepted",
    title: "Booking Accepted",
    body: `Your booking ${booking.code} has been accepted.`,
  });

  res.json({
    status: httpStateText[200],
    data: { booking: bookingDTO(booking) },
  });
});

const rejectBooking = catchAsync(async (req, res) => {
  const booking = await Booking.findOne({
    code: req.params.id,
  }).populate(populateSpaceType);

  if (!booking) {
    throw AppError.create(
      "Booking not found",
      404,
      httpStateText[404]
    );
  }

  const workspace = await Workspace.findOne({
    _id: booking.spaceType.workspace._id,
    owner: req.currentUser.id,
  });

  if (!workspace) {
    throw AppError.create(
      "You are not allowed to manage this booking",
      403,
      httpStateText[403]
    );
  }

  if (booking.status !== "pending") {
    throw AppError.create(
      "Only pending bookings can be rejected",
      409,
      httpStateText[409]
    );
  }

  booking.status = "declined";
  await booking.save();

  await createNotification(booking.user, {
    type: "booking_declined",
    title: "Booking Rejected",
    body: `Your booking ${booking.code} has been rejected.`,
  });

  res.json({
    status: httpStateText[200],
    data: { booking: bookingDTO(booking) },
  });
});

const cancelBooking = catchAsync(async (req, res, next) => {
  const booking = await Booking.findOne({ code: req.params.id, user: req.currentUser.id }).populate(populateSpaceType);
  if (!booking) return next(fail("Booking not found", 404));
  if (!ACTIVE.includes(booking.status)) return next(fail("This booking can't be canceled.", 409));

  const wasPending = booking.status === "pending";
  booking.status = "canceled";
  await booking.save();

  await createNotification(req.currentUser.id, {
    type: "booking_canceled",
    title: `Booking canceled: ${booking.spaceType.workspace.name}`,
    body: `You canceled ${booking.spaceType.name} for ${arrivalText(booking.date, booking.startHour)}. ${wasPending ? "The payment authorization was released." : `Any payment of ${booking.total} EGP will be refunded to your original payment method.`}`,
  });
  res.json({ status: httpStateText[200], data: { booking: bookingDTO(booking) } });
});

export { createBooking, myBookings, cancelBooking, ownerBookings , pendingOwnerBookings ,acceptBooking,  rejectBooking};