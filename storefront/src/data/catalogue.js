import { toneForColor } from "./filter.js";

const ART = { bags: "tote", clothing: "dress", shoes: "sandal", accessories: "scarf" };
const uniq = (list) => [...new Set(list)];

/** Turns a product from the API into the shape the storefront components already use. */
export function fromApi(p) {
  const variants = p.variants || [];
  const colors = uniq(variants.map((v) => v.color));
  return {
    id: p.slug, name: p.name, category: p.category, price: p.priceNaira, blurb: p.blurb, details: p.details, isNew: p.isNew,
    art: ART[p.category] || "tote", tone: toneForColor(colors[0], "sand"),
    sizes: uniq(variants.map((v) => v.size)), colors,
    stock: variants.reduce((n, v) => n + v.stock, 0), variants,
    image: p.images?.[0] || "", images: p.images || [],
  };
}

/** The product shown big on the home page: the newest one that has a real photo, else the first sample, else nothing. */
export function pickHero(products) {
  return products.find((p) => p.image) || products.find((p) => p.id === "ife-tote") || products[0] || null;
}

/** How many of one size and colour are left, or the product's total if either is not chosen yet. */
export function stockFor(product, size, color) {
  if (!product.variants) return product.stock;
  if (!size || !color) return product.stock;
  const v = product.variants.find((x) => x.size === size && x.color === color);
  return v ? v.stock : 0;
}
