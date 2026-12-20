import mongoose from "mongoose";
import { clientJSON } from "../../utils/toClient.js";

const { Schema } = mongoose;

export const SPACE_TYPES = ["Shared workspace", "Quiet pod", "Meeting room", "Private office"];

// A workspace is the whole place (like an apartment). It has rooms: see SpaceType.
const workspaceSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true }, // public id used in URLs
    owner: { type: Schema.Types.ObjectId, ref: "User", index: true }, // who manages it. Empty for the demo workspaces
    name: { type: String, required: true, trim: true },
    description: String,
    status: { type: String, enum: ["published", "draft"], default: "published", index: true },
    opensAt: { type: Number, default: 8 }, // hour of day, 0-24 (0 to 24 = open 24/7)
    closesAt: { type: Number, default: 22 },

    // location
    city: { type: String, default: "Alexandria" },
    neighborhood: { type: String, index: true },
    address: String,
    mapsLink: String,
    location: { _id: false, lat: { type: Number, min: -90, max: 90 }, lng: { type: Number, min: -180, max: 180 } },

    amenities: [String],
    photos: [String], // the first one is the cover
    autoApprove: { type: Boolean, default: true }, // true: bookings confirm instantly. false: the host must accept them.

    // shown on the cards
    host: String, // name of the person who runs it
    rating: { type: Number, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    offerBadge: String, // set = listed under "Special Offers", e.g. "20% Off Pass"
  },
  { timestamps: true, toJSON: clientJSON((doc, ret) => { delete ret.createdAt; delete ret.owner; }) },
);

// A kind of room inside a workspace, with how many of them there are and what they cost.
const spaceTypeSchema = new Schema(
  {
    workspace: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: SPACE_TYPES, required: true, index: true },
    capacity: { type: Number, required: true, min: 1 }, // people per unit
    quantity: { type: Number, required: true, min: 1 }, // how many units exist (14 desks, 2 boardrooms)
    hourlyPrice: { type: Number, required: true, min: 0 }, // EGP, per unit
    dayPassPrice: { type: Number, required: true, min: 0 },
  },
  { timestamps: true, toJSON: clientJSON((doc, ret) => { delete ret.createdAt; delete ret.workspace; }) },
);
spaceTypeSchema.index({ workspace: 1, name: 1 }, { unique: true });

const messageSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    workspace: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    text: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true },
);

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    workspace: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    items: [{ _id: false, itemId: String, name: String, price: Number, qty: Number, note: String }],
    total: { type: Number, required: true },
    deliverTo: { type: String, required: true, maxlength: 80 },
  },
  { timestamps: true },
);

export const Workspace = mongoose.model("Workspace", workspaceSchema);
export const SpaceType = mongoose.model("SpaceType", spaceTypeSchema);
export const Message = mongoose.model("Message", messageSchema);
export const Order = mongoose.model("Order", orderSchema);
