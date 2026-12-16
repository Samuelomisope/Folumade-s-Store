import { useEffect } from "react";
import { site } from "./data/site.js";

const DEFAULT_DESC = "Bags, clothes and finishing touches, delivered across Nigeria.";

function setMeta(selector, create, value) {
  let el = document.head.querySelector(selector);
  if (!el) { el = create(); document.head.appendChild(el); }
  el.setAttribute("content", value);
}
const metaName = (n) => () => Object.assign(document.createElement("meta"), { name: n });
const metaProp = (p) => () => { const m = document.createElement("meta"); m.setAttribute("property", p); return m; };

/** Sets the page title, description and canonical link. `noindex` keeps a page (cart, checkout, admin, not-found) out of search. */
export function usePageMeta({ title, description = DEFAULT_DESC, image, path, noindex = false }) {
  useEffect(() => {
    const full = title ? `${title} | ${site.name}` : site.name;
    document.title = full;
    setMeta('meta[name="description"]', metaName("description"), description);
    setMeta('meta[property="og:title"]', metaProp("og:title"), full);
    setMeta('meta[property="og:description"]', metaProp("og:description"), description);
    if (image) setMeta('meta[property="og:image"]', metaProp("og:image"), image);
    setMeta('meta[name="robots"]', metaName("robots"), noindex ? "noindex, nofollow" : "index, follow");
    let link = document.head.querySelector('link[rel="canonical"]');
    if (site.url && path !== undefined) {
      if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.appendChild(link); }
      link.href = `${site.url}${path}`;
    } else link?.remove();
  }, [title, description, image, path, noindex]);
}

/** Product structured data so search engines can show price and stock. Removed when the page closes. */
export function productJsonLd(p) {
  if (!p) return null;
  return {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.blurb,
    ...(p.images?.length ? { image: p.images } : {}),
    offers: { "@type": "Offer", priceCurrency: "NGN", price: String(p.price), availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", ...(site.url ? { url: `${site.url}/product/${p.id}` } : {}) },
  };
}

export function useJsonLd(data) {
  useEffect(() => {
    if (!data) return undefined;
    const el = document.createElement("script");
    el.type = "application/ld+json"; el.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
    document.head.appendChild(el);
    return () => el.remove();
  }, [JSON.stringify(data)]); // eslint-disable-line react-hooks/exhaustive-deps
}
