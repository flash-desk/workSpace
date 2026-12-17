import express from "express";
import { z } from "zod";
import authenticate from "../../middlewares/authenticate.js";
import validate from "../../middlewares/validate.js";
import catchAsync from "../../middlewares/catchAsync.js";
import httpStateText from "../../utils/httpStateText.js";
import MemberPlan from "./plans.model.js";

const router = express.Router();
router.use(authenticate);

const updateSchema = z
  .object({ plan: z.enum(["payg", "flex", "nomad"]).optional(), billing: z.enum(["monthly", "annual"]).optional() })
  .refine((b) => b.plan || b.billing, { message: "plan or billing is required" });

router.get("/me", catchAsync(async (req, res) => {
  const doc = await MemberPlan.findOne({ user: req.currentUser.id });
  res.json({ status: httpStateText[200], data: { memberPlan: doc ? doc.toJSON() : { plan: "flex", billing: "monthly" } } });
}));

router.put("/me", validate(updateSchema), catchAsync(async (req, res) => {
  const doc = await MemberPlan.findOneAndUpdate(
    { user: req.currentUser.id },
    { $set: req.body },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  res.json({ status: httpStateText[200], data: { memberPlan: doc.toJSON() } });
}));

export default router;
