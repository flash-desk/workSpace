import { z } from "zod";

const half = (n) => Number.isInteger(n * 2);

export const createBookingSchema = z
  .object({
    spaceTypeId: z.string().regex(/^[a-f\d]{24}$/i, "invalid space type"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
    mode: z.enum(["day", "hours"]), // day = day pass
    checkIn: z.number().min(0).max(24).refine(half, "use whole or half hours").optional(), // day pass
    from: z.number().min(0).max(24).refine(half, "use whole or half hours").optional(), // hours
    to: z.number().min(0).max(24).refine(half, "use whole or half hours").optional(),
    units: z.number().int().min(1).max(20).default(1),
    paymentMethod: z.enum(["card", "instapay", "desk"]),
  })
  .superRefine((b, ctx) => {
    if (b.mode === "day" && b.checkIn === undefined)
      ctx.addIssue({ code: "custom", message: "checkIn is required for a day pass", path: ["checkIn"] });
    if (b.mode === "hours" && (b.from === undefined || b.to === undefined))
      ctx.addIssue({ code: "custom", message: "from and to are required for an hourly booking", path: ["from"] });
  });

export const bookingIdParam = { params: z.object({ id: z.string().trim().regex(/^(FD|REQ)-\d{4}-ALEX$/, "invalid booking id") }) };
