
import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Workspace name must be at least 3 characters")
    .max(100, "Workspace name is too long"),

  description: z.string().trim().max(1000).optional(),

  district: z.string().trim().min(2, "District is required"),

  address: z.string().trim().min(5, "Valid address is required"),

  lat: z.number().optional(),

  lng: z.number().optional(),

  amenities: z.array(z.string().trim().min(1)).optional(),

  images: z.array(z.string().trim().min(1)).optional(),

  autoApprove: z.boolean().optional(),
});

export const updateWorkspaceSchema = z
  .object({
    name: z.string().trim().min(3).max(100).optional(),

    description: z.string().trim().max(1000).optional(),

    district: z.string().trim().min(2).optional(),

    address: z.string().trim().min(5).optional(),

    lat: z.number().nullable().optional(),

    lng: z.number().nullable().optional(),

    amenities: z.array(z.string().trim().min(1)).optional(),

    images: z.array(z.string().trim().min(1)).optional(),

    autoApprove: z.boolean().optional(),

    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );
