import { z } from "zod";
import { SPACE_TYPES } from "./spaces.model.js";

export const listVenuesSchema = {
  query: z.object({
    q: z.string().trim().max(80).optional(),
    type: z.enum(SPACE_TYPES).optional(),
    area: z.string().trim().max(40).optional(),
    amenities: z.string().trim().max(200).optional(), // comma separated, all must match
    minPrice: z.coerce.number().min(0).optional(), // per full day
    maxPrice: z.coerce.number().min(0).optional(),
  }),
};

export const slugParam = { params: z.object({ slug: z.string().trim().min(1).max(80) }) };

export const messageSchema = {
  params: slugParam.params,
  body: z.object({ text: z.string().trim().min(1, "message is required").max(1000) }),
};

export const orderSchema = {
  params: slugParam.params,
  body: z.object({
    items: z
      .array(z.object({ itemId: z.string().trim().min(1), qty: z.number().int().min(1).max(20), note: z.string().trim().max(120).optional() }))
      .min(1, "order is empty")
      .max(30),
    deliverTo: z.string().trim().min(1, "delivery spot is required").max(80),
  }),
};
