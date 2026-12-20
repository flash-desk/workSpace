import { z } from "zod";
import { SPACE_TYPES } from "./workspaces.model.js";

export const listWorkspacesSchema = {
  query: z.object({
    q: z.string().trim().max(80).optional(),
    type: z.enum(SPACE_TYPES).optional(),
    neighborhood: z.string().trim().max(40).optional(),
    amenities: z.string().trim().max(200).optional(), // comma separated, all must match
    minPrice: z.coerce.number().min(0).optional(), // day pass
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

// ---------- owner: create / update ----------
const half = (n) => Number.isInteger(n * 2);
const photoUrl = z.string().trim().max(500).refine((u) => /^(https?:\/\/|\/assets\/|\/uploads\/)/.test(u), "photo must be an image URL");

const spaceTypeInput = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i).optional(), // present = update this one, missing = new
  name: z.string().trim().min(2, "name is required").max(60),
  type: z.enum(SPACE_TYPES),
  capacity: z.number().int().min(1).max(500),
  quantity: z.number().int().min(1).max(500),
  hourlyPrice: z.number().min(0).max(100000),
  dayPassPrice: z.number().min(0).max(1000000),
});

const workspaceInput = z
  .object({
    name: z.string().trim().min(2, "name is required").max(80),
    description: z.string().trim().max(1000).default(""),
    status: z.enum(["published", "draft"]).default("published"),
    opensAt: z.number().min(0).max(24).refine(half, "use whole or half hours"),
    closesAt: z.number().min(0).max(24).refine(half, "use whole or half hours"),
    neighborhood: z.string().trim().min(1, "neighborhood is required").max(40),
    address: z.string().trim().min(3, "address is required").max(200),
    mapsLink: z.string().trim().url("must be a link").max(500).or(z.literal("")).optional(),
    location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
    amenities: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
    photos: z.array(photoUrl).max(8).default([]),
    autoApprove: z.boolean().default(true),
    spaceTypes: z.array(spaceTypeInput).min(1, "add at least one space type").max(10),
  })
  .superRefine((w, ctx) => {
    if (w.closesAt <= w.opensAt) ctx.addIssue({ code: "custom", path: ["closesAt"], message: "closing time must be after opening time" });
    if (w.status === "published" && w.photos.length === 0) ctx.addIssue({ code: "custom", path: ["photos"], message: "add at least one photo to publish" });
    const seen = new Set();
    w.spaceTypes.forEach((t, i) => {
      const k = t.name.toLowerCase();
      if (seen.has(k)) ctx.addIssue({ code: "custom", path: ["spaceTypes", i, "name"], message: "two space types have the same name" });
      seen.add(k);
    });
  });

export const workspaceBodySchema = { body: workspaceInput };
export const idParam = { params: z.object({ id: z.string().trim().min(1).max(80) }) }; // the workspace id is its slug
export const updateWorkspaceSchema = { params: idParam.params, body: workspaceInput };
