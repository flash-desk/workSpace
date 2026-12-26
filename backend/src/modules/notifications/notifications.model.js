import mongoose from "mongoose";
import { clientJSON } from "../../utils/toClient.js";

// Icon, colour and buttons are decided by the client from `type`.
export const NOTIFICATION_TYPES = [
  "booking_confirmed",
  "booking_requested",
  "booking_canceled",
  "booking_accepted",
  "booking_declined",
  "order_placed",
];
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    isRead: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: clientJSON((doc, ret) => { delete ret.user; }),
  },
);
notificationSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
