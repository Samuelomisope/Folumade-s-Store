// Six sample products. In Phase 2 these come from the shop's admin page. `image` (a URL) replaces the drawn placeholder.
export const CATEGORIES = [
  { id: "bags", label: "Bags" },
  { id: "clothing", label: "Clothing" },
  { id: "shoes", label: "Shoes" },
  { id: "accessories", label: "Accessories" },
];

export const products = [
  { id: "ife-tote", name: "Ifé structured tote", category: "bags", price: 68000, art: "tote", tone: "moss", sizes: ["One size"], colors: ["Forest", "Cream"], stock: 8, isNew: true,
    blurb: "A roomy tote with a firm base that holds its shape. Fits a laptop, a lunch and a change of shoes.",
    details: ["Faux leather with a soft lining", "Inner zip pocket and phone slip", "35 cm wide, 28 cm tall, 12 cm deep"] },
  { id: "zuri-crossbody", name: "Zuri mini crossbody", category: "bags", price: 42000, art: "crossbody", tone: "sand", sizes: ["One size"], colors: ["Cream", "Forest"], stock: 12, isNew: false,
    blurb: "Small enough for the essentials, with an adjustable strap you can wear on the shoulder or across.",
    details: ["Magnetic flap closure", "Adjustable gold-tone strap", "22 cm wide, 15 cm tall"] },
  { id: "amara-slip", name: "Amara satin slip dress", category: "clothing", price: 55000, art: "dress", tone: "cream", sizes: ["S", "M", "L", "XL"], colors: ["Forest", "Ivory"], stock: 15, isNew: true,
    blurb: "A bias-cut slip dress that falls softly and moves with you. Wear it alone or under a blazer.",
    details: ["Satin with a soft sheen", "Adjustable straps", "Midi length, true to size"] },
  { id: "ronke-set", name: "Rónkẹ linen set", category: "clothing", price: 72000, art: "set", tone: "mist", sizes: ["S", "M", "L", "XL"], colors: ["Sand", "Forest"], stock: 10, isNew: false,
    blurb: "A relaxed linen shirt and wide-leg trousers, sold together, made for hot days and long lunches.",
    details: ["Breathable linen blend", "Elasticated waist with pockets", "Machine wash cold"] },
  { id: "sade-sandals", name: "Sadé block-heel sandals", category: "shoes", price: 48000, art: "sandal", tone: "moss", sizes: ["37", "38", "39", "40", "41"], colors: ["Cream", "Forest"], stock: 14, isNew: false,
    blurb: "A 6 cm block heel with a padded footbed, steady enough to wear from morning to evening.",
    details: ["Soft padded insole", "Adjustable ankle strap", "Heel height 6 cm"] },
  { id: "tola-scarf", name: "Tolá silk scarf", category: "accessories", price: 18000, art: "scarf", tone: "sand", sizes: ["One size"], colors: ["Forest", "Cream"], stock: 20, isNew: true,
    blurb: "A printed silk-feel scarf for the neck, the hair or the handle of a bag.",
    details: ["90 cm by 90 cm", "Hand-rolled edges", "Dry clean or hand wash"] },
];

export const byId = (id) => products.find((p) => p.id === id) || null;
