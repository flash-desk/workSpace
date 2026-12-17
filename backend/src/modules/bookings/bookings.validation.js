import { z } from "zod";

const half = (n) => Number.isInteger(n * 2);

export const createBookingSchema = z
  .object({
    spaceId: z.string().trim().min(1).max(80), // the space's slug
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
    mode: z.enum(["day", "hours"]),
    duration: z.enum(["half", "full"]).optional(), // day mode
    checkIn: z.number().min(0).max(24).refine(half, "use whole or half hours").optional(), // day mode
    from: z.number().min(0).max(24).refine(half, "use whole or half hours").optional(), // hours mode
    to: z.number().min(0).max(24).refine(half, "use whole or half hours").optional(),
    guests: z.number().int().min(1).max(10).default(1),
    paymentMethod: z.enum(["card", "instapay", "desk"]),
  })
  .superRefine((b, ctx) => {
    if (b.mode === "day" && (!b.duration || b.checkIn === undefined))
      ctx.addIssue({ code: "custom", message: "duration and checkIn are required for a day booking", path: ["duration"] });
    if (b.mode === "hours" && (b.from === undefined || b.to === undefined))
      ctx.addIssue({ code: "custom", message: "from and to are required for an hourly booking", path: ["from"] });
  });

export const bookingIdParam = { params: z.object({ id: z.string().trim().regex(/^(FD|REQ)-\d{4}-ALEX$/, "invalid booking id") }) };
