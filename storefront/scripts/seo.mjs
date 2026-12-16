// Runs after the build. Writes dist/robots.txt and dist/sitemap.xml using the live address and the current products.
// If the address is not set, or the shop backend cannot be reached, it still writes the pages that never change.
import { writeFile } from "node:fs/promises";

const site = (process.env.VITE_SITE_URL || "").replace(/\/+$/, "");
const api = (process.env.VITE_API_URL || "").replace(/\/+$/, "");
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));

const robots = ["User-agent: *", "Disallow: /admin", "Disallow: /checkout", "Disallow: /order/", ...(site ? [`Sitemap: ${site}/sitemap.xml`] : [])].join("\n") + "\n";
await writeFile("dist/robots.txt", robots);

if (!site) {
  console.log("VITE_SITE_URL is not set: robots.txt written, sitemap.xml skipped.");
} else {
  const paths = ["/", "/shop"];
  if (api) {
    try {
      const res = await fetch(`${api}/api/products`, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`status ${res.status}`);
      for (const p of (await res.json()).products) paths.push(`/product/${p.slug}`);
    } catch (e) { console.warn("Could not read products for the sitemap:", e.message); }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${esc(site + p)}</loc></url>`).join("\n")}\n</urlset>\n`;
  await writeFile("dist/sitemap.xml", xml);
  console.log(`sitemap.xml written with ${paths.length} pages.`);
}
