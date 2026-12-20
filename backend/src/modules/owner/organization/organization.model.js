
import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Organization name is required"],
      trim: true,
    },
    taxId: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      enum: ["pending", "verified", "suspended"],
      default: "pending",
    },
  },
  { timestamps: true }
);

organizationSchema.index({ ownerId: 1 });

const Organization = mongoose.model("Organization", organizationSchema);

export default Organization;
