// The shop's rules, as plain functions so they can be tested without a database. The server never trusts a price or total from the browser.
import { randomInt } from "node:crypto";

export const NIGERIAN_STATES = [
  "Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu",
  "FCT Abuja","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo",
  "Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara",
];

export const MAX_LINES = 20;
export const MAX_QTY = 10;

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

/** Customer details: returns the cleaned values or throws a 400 that names the problem. */
export function checkCustomer(body) {
  const c = {
    name: clean(body?.name, 100), email: clean(body?.email, 160).toLowerCase(), phone: clean(body?.phone, 20).replace(/[\s-]/g, ""),
    address: clean(body?.address, 250), city: clean(body?.city, 80), state: clean(body?.state, 40), note: clean(body?.note, 500),
  };
  if (c.name.length < 2) throw new HttpError(400, "Enter your full name.");
  if (!/^\S+@\S+\.\S+$/.test(c.email)) throw new HttpError(400, "Enter a valid email address.");
  if (!/^(\+234|234|0)[789][01]\d{8}$/.test(c.phone)) throw new HttpError(400, "Enter a Nigerian mobile number, for example 08012345678.");
  if (c.address.length < 8) throw new HttpError(400, "Enter the full delivery address, with street and area.");
  if (!c.city) throw new HttpError(400, "Enter your city or town.");
  if (!NIGERIAN_STATES.includes(c.state)) throw new HttpError(400, "Choose your state.");
  return c;
}

/** Cart lines from the browser: only product, size, colour and quantity are read. Same variant twice is merged. */
export function checkLines(items) {
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, "Your cart is empty.");
  if (items.length > MAX_LINES) throw new HttpError(400, `A single order can have at most ${MAX_LINES} items.`);
  const merged = new Map();
  for (const raw of items) {
    const productId = clean(raw?.productId, 64), size = clean(raw?.size, 20), color = clean(raw?.color, 30);
    const qty = Number(raw?.qty);
    if (!productId || !size || !color || !Number.isInteger(qty) || qty < 1) throw new HttpError(400, "One of the cart items is not valid.");
    const key = `${productId}|${size}|${color}`;
    merged.set(key, { productId, size, color, qty: Math.min(MAX_QTY, (merged.get(key)?.qty || 0) + qty) });
  }
  return [...merged.values()];
}

/** Prices the order from the database's own prices. `found` maps a line key to {product, variant}. */
export function priceOrder(lines, found, fee) {
  let subtotal = 0;
  const items = lines.map((l) => {
    const hit = found.get(`${l.productId}|${l.size}|${l.color}`);
    if (!hit || !hit.product.active) throw new HttpError(409, "One of the items in your cart is no longer available. Remove it and try again.");
    if (hit.variant.stock < l.qty) {
      throw new HttpError(409, hit.variant.stock > 0
        ? `Only ${hit.variant.stock} of ${hit.product.name} (${l.color}, ${l.size}) left.`
        : `${hit.product.name} (${l.color}, ${l.size}) is sold out.`);
    }
    subtotal += hit.product.price_naira * l.qty;
    return { productId: hit.product.id, variantId: hit.variant.id, name: hit.product.name, size: l.size, color: l.color, unit: hit.product.price_naira, qty: l.qty };
  });
  return { items, subtotal, delivery: fee, total: subtotal + fee };
}

/** Works out a discount in whole naira, or throws a 400 that tells the customer why the code does not work. `row` is the discount_code row. */
export function computeDiscount(row, subtotal, now = new Date()) {
  if (!row || !row.active) throw new HttpError(400, "That discount code is not valid.");
  if (row.expires_at && new Date(row.expires_at) <= now) throw new HttpError(400, "That discount code has expired.");
  if (row.max_uses != null && row.used_count >= row.max_uses) throw new HttpError(400, "That discount code has been fully used.");
  if (subtotal < row.min_subtotal) throw new HttpError(400, `This code needs an order of at least ₦${row.min_subtotal.toLocaleString("en-NG")}.`);
  const raw = row.kind === "percent" ? Math.floor((subtotal * row.value) / 100) : row.value;
  return Math.min(raw, subtotal);
}

export const cleanCode = (v) => String(v ?? "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 30);

export const STATUS_FLOW = {
  pending: ["paid", "cancelled"],
  paid: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
export const canMove = (from, to) => (STATUS_FLOW[from] || []).includes(to);

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function orderCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_CHARS[randomInt(CODE_CHARS.length)];
  return `FS-${s}`;
}

export function slugify(name) {
  const base = String(name).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return base || "product";
}
