import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // public id: FD-1234-ALEX, or REQ-1234-ALEX while waiting for approval
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    space: { type: mongoose.Schema.Types.ObjectId, ref: "Space", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    mode: { type: String, enum: ["day", "hours"], required: true },
    duration: { type: String, enum: ["half", "full"] }, // day bookings only
    startHour: { type: Number, required: true },
    endHour: { type: Number, required: true },
    guests: { type: Number, default: 1 },
    total: { type: Number, required: true }, // EGP, always computed by the server
    paymentMethod: { type: String, enum: ["card", "instapay", "desk"], required: true }, // no payment provider yet: just the choice
    status: { type: String, enum: ["confirmed", "pending", "canceled"], required: true },
  },
  { timestamps: true },
);
bookingSchema.index({ space: 1, date: 1, status: 1 });

// What the client gets. Needs space populated with its venue.
export const bookingDTO = (b) => ({
  id: b.code,
  status: b.status,
  date: b.date,
  mode: b.mode,
  duration: b.duration ?? null,
  startHour: b.startHour,
  endHour: b.endHour,
  guests: b.guests,
  total: b.total,
  paymentMethod: b.paymentMethod,
  createdAt: b.createdAt,
  space: { id: b.space.slug, name: b.space.name, type: b.space.type },
  venue: { id: b.space.venue.slug, name: b.space.venue.name, area: b.space.venue.area },
});

export const populateSpace = { path: "space", select: "slug name type venue", populate: { path: "venue", select: "slug name area" } };

export default mongoose.model("Booking", bookingSchema);
