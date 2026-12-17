import mongoose from "mongoose";
import { clientJSON } from "../../utils/toClient.js";

const { Schema } = mongoose;

export const SPACE_TYPES = ["Hot Desk", "Coworking", "Meeting Room", "Private Office"];

// A venue is a place (a building). People book its spaces.
const venueSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true }, // public id used in URLs
    name: { type: String, required: true, trim: true },
    description: String,
    address: String,
    area: { type: String, index: true },
    location: { _id: false, lat: Number, lng: Number },
    photo: String,
    amenities: [String],
    rating: { type: Number, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    host: String, // name of the person who runs it
    opensAt: { type: Number, default: 8 }, // hour of day, 0-24
    closesAt: { type: Number, default: 22 },
  },
  { timestamps: true, toJSON: clientJSON((doc, ret) => { delete ret.createdAt; }) },
);

// A space is the thing you book: a desk, a room, a suite.
const spaceSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    venue: { type: Schema.Types.ObjectId, ref: "Venue", required: true, index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: SPACE_TYPES, required: true, index: true },
    zone: String, // where in the venue, e.g. "3rd Floor"
    description: String,
    photos: [String], // first one is the cover
    pricePerHour: { type: Number, required: true, min: 0 },
    priceHalfDay: { type: Number, required: true, min: 0 },
    priceFullDay: { type: Number, required: true, min: 0 },
    pricedPerGuest: { type: Boolean, default: true }, // true: price x guests (desks). false: flat (rooms)
    requiresApproval: { type: Boolean, default: false }, // true: the host must accept the booking
    offerBadge: String, // set = shown in "Special Offers", e.g. "20% Off Pass"
  },
  { timestamps: true, toJSON: clientJSON((doc, ret) => { delete ret.createdAt; }) },
);

const messageSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    space: { type: Schema.Types.ObjectId, ref: "Space", required: true },
    text: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true },
);

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    space: { type: Schema.Types.ObjectId, ref: "Space", required: true },
    items: [{ _id: false, itemId: String, name: String, price: Number, qty: Number, note: String }],
    total: { type: Number, required: true },
    deliverTo: { type: String, required: true, maxlength: 80 },
  },
  { timestamps: true },
);

export const Venue = mongoose.model("Venue", venueSchema);
export const Space = mongoose.model("Space", spaceSchema);
export const Message = mongoose.model("Message", messageSchema);
export const Order = mongoose.model("Order", orderSchema);
