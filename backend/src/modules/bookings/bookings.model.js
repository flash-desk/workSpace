import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // public id: FD-1234-ALEX, or REQ-1234-ALEX while waiting for approval
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    spaceType: { type: mongoose.Schema.Types.ObjectId, ref: "SpaceType", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    mode: { type: String, enum: ["day", "hours"], required: true }, // day = day pass
    startHour: { type: Number, required: true },
    endHour: { type: Number, required: true },
    units: { type: Number, default: 1, min: 1 }, // how many desks / rooms
    total: { type: Number, required: true }, // EGP, always computed by the server
    paymentMethod: { type: String, enum: ["card", "instapay", "desk"], required: true }, // no payment provider yet: just the choice
status: {
  type: String,
  enum: ["confirmed", "pending", "canceled", "declined"],
  required: true
},  },
  { timestamps: true },
);
bookingSchema.index({ spaceType: 1, date: 1, status: 1 });

// What the client gets. Needs `spaceType` populated with its workspace.
export const bookingDTO = (b) => ({
  id: b.code,
  status: b.status,
  date: b.date,
  mode: b.mode,
  startHour: b.startHour,
  endHour: b.endHour,
  units: b.units,
  total: b.total,
  paymentMethod: b.paymentMethod,
  createdAt: b.createdAt,
  spaceType: { id: String(b.spaceType._id), name: b.spaceType.name, type: b.spaceType.type },
  workspace: { id: b.spaceType.workspace.slug, name: b.spaceType.workspace.name, neighborhood: b.spaceType.workspace.neighborhood },
});

export const populateSpaceType = { path: "spaceType", select: "name type workspace", populate: { path: "workspace", select: "slug name neighborhood" } };

export default mongoose.model("Booking", bookingSchema);
