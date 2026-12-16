export function filterProducts(list, category, sort) {
  const items = category ? list.filter((p) => p.category === category) : [...list];
  if (sort === "low") items.sort((a, b) => a.price - b.price);
  else if (sort === "high") items.sort((a, b) => b.price - a.price);
  else items.sort((a, b) => Number(b.isNew) - Number(a.isNew));
  return items;
}

const TONE_BY_COLOR = { forest: "moss", cream: "cream", ivory: "cream", sand: "sand" };
/** The picture tone that goes with a colour name, so choosing a colour changes the picture. */
export const toneForColor = (color, fallback) => TONE_BY_COLOR[String(color || "").toLowerCase()] || fallback;
