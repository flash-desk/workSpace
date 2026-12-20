
import mongoose from "mongoose";

const workspaceSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Workspace name is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    district: {
      type: String,
      required: [true, "District is required"],
      trim: true,
    },
    address: {
      type: String,
      required: [true, "Workspace address is required"],
      trim: true,
    },
    lat: {
      type: Number,
      default: null,
    },
    lng: {
      type: Number,
      default: null,
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    autoApprove: {
      type: Boolean,
      default: false,
    },
    avgRating: {
      type: Number,
      default: 0,
    },
    reviewsCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

workspaceSchema.index({ organizationId: 1 });

const Workspace = mongoose.model("Workspace", workspaceSchema);

export default Workspace;
