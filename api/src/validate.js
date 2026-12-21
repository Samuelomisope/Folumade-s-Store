import { z } from "zod";
import { HttpError, NIGERIAN_STATES } from "./rules.js";

export function parse(schema, data) {
  const r = schema.safeParse(data);
  if (!r.success) {
    const i = r.error.issues[0];
    throw new HttpError(400, `${i.path.join(".") || "request"}: ${i.message}`);
  }
  return r.data;
}

export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(160), password: z.string().min(1).max(200) });

const variant = z.object({
  size: z.string().trim().min(1).max(20),
  color: z.string().trim().min(1).max(30),
  stock: z.number().int().min(0).max(100000),
});

/** Where product photos may come from: our Cloudinary account and our R2 public address. */
export const imagePrefixes = (config) => [
  ...(config.cloudinaryCloud ? [`https://res.cloudinary.com/${config.cloudinaryCloud}/`] : []),
  ...(config.r2?.publicUrl ? [`${config.r2.publicUrl}/`] : []),
];

export const productSchema = (prefixes) =>
  z.object({
    name: z.string().trim().min(2).max(120),
    blurb: z.string().trim().max(500).default(""),
    details: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
    category: z.string().trim().min(1).max(40),
    priceNaira: z.number().int().min(0).max(100000000),
    images: z.array(z.string().url().max(500).refine((u) => prefixes.some((p) => u.startsWith(p)), "Images must be uploaded through the admin page")).max(8).default([]),
    isNew: z.boolean().default(false),
    active: z.boolean().default(true),
    variants: z.array(variant).min(1).max(60).refine((v) => new Set(v.map((x) => `${x.size}|${x.color}`.toLowerCase())).size === v.length, "Each size and colour can appear only once"),
  });

export const codeSchema = z.object({
  code: z.string().trim().min(3).max(30),
  kind: z.enum(["percent", "fixed"]),
  value: z.number().int().min(1).max(10000000),
  minSubtotalNaira: z.number().int().min(0).max(100000000).default(0),
  maxUses: z.number().int().min(1).max(1000000).nullable().default(null),
  expiresAt: z.string().datetime().nullable().default(null),
  active: z.boolean().default(true),
}).refine((c) => c.kind !== "percent" || c.value <= 90, { message: "A percentage discount can be at most 90", path: ["value"] });

export const statusSchema = z.object({ status: z.enum(["pending", "paid", "packed", "shipped", "delivered", "cancelled"]) });
export const feesSchema = z.object({ fees: z.array(z.object({ state: z.enum(NIGERIAN_STATES), feeNaira: z.number().int().min(0).max(1000000) })).min(1).max(40) });
