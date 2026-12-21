// Shop details, set in Vercel's environment variables (names only here). Links stay hidden until they are filled in.
// VITE_WHATSAPP: digits with country code, e.g. 2348012345678. VITE_INSTAGRAM: handle. VITE_CONTACT_EMAIL. VITE_SITE_URL: the live address.
const env = import.meta.env || {}; // empty under plain Node (unit tests)
export const site = {
  name: "FoluModa",
  whatsapp: env.VITE_WHATSAPP || "",
  instagram: env.VITE_INSTAGRAM || "",
  email: env.VITE_CONTACT_EMAIL || "",
  // A full https:// link to the photo shown big on the home page (for example a photo in the R2 bucket). Empty = newest product photo.
  heroImage: /^https:\/\//.test(env.VITE_HERO_IMAGE || "") ? env.VITE_HERO_IMAGE : "",
  url: (env.VITE_SITE_URL || "").replace(/\/+$/, ""),
};

export const NIGERIAN_STATES = [
  "Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu",
  "FCT Abuja","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo",
  "Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara",
];
