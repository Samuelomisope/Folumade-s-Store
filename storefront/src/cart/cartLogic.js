// Cart rules. Pure, so they can be tested. The server re-checks every price and stock level at checkout; nothing here is trusted.
export const MAX_PER_LINE = 10;

export const lineKey = (id, size, color) => `${id}|${size}|${color}`;

export function naira(amount) {
  return `₦${Math.round(Number(amount) || 0).toLocaleString("en-NG")}`;
}

export function cartReducer(items, action) {
  switch (action.type) {
    case "add": {
      const { product, size, color, qty = 1 } = action;
      const key = lineKey(product.id, size, color);
      const cap = Math.min(MAX_PER_LINE, product.stock ?? MAX_PER_LINE);
      const found = items.find((i) => i.key === key);
      if (found) return items.map((i) => (i.key === key ? { ...i, qty: Math.min(cap, i.qty + qty) } : i));
      return [...items, { key, id: product.id, size, color, qty: Math.min(cap, Math.max(1, qty)) }];
    }
    case "setQty": {
      const { key, qty, max = MAX_PER_LINE } = action;
      const next = Math.floor(Number(qty));
      if (!(next >= 1)) return items.filter((i) => i.key !== key);
      return items.map((i) => (i.key === key ? { ...i, qty: Math.min(next, max, MAX_PER_LINE) } : i));
    }
    case "remove":
      return items.filter((i) => i.key !== action.key);
    case "clear":
      return [];
    case "load":
      return sanitize(action.items);
    default:
      return items;
  }
}

/** Anything read back from storage is checked: unknown shapes are dropped. */
export function sanitize(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((i) => i && typeof i.id === "string" && typeof i.size === "string" && typeof i.color === "string" && Number.isInteger(i.qty) && i.qty >= 1)
    .map((i) => ({ key: lineKey(i.id, i.size, i.color), id: i.id, size: i.size, color: i.color, qty: Math.min(i.qty, MAX_PER_LINE) }));
}

/** Join cart lines with the catalogue. Lines whose product no longer exists are left out. */
export function detailed(items, find) {
  return items.map((i) => ({ ...i, product: find(i.id) })).filter((i) => i.product);
}

export const count = (items) => items.reduce((n, i) => n + i.qty, 0);
export const subtotal = (lines) => lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
