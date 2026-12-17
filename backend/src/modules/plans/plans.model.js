import mongoose from "mongoose";

// The member plan a user has *selected*. No billing exists yet, so this records intent only.
const memberPlanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    plan: { type: String, enum: ["payg", "flex", "nomad"], default: "flex" },
    billing: { type: String, enum: ["monthly", "annual"], default: "monthly" },
  },
  { timestamps: true, toJSON: { versionKey: false, transform: (d, r) => ({ plan: r.plan, billing: r.billing }) } },
);

export default mongoose.model("MemberPlan", memberPlanSchema);
