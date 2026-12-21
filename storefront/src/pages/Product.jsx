import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useCatalogue } from "../data/CatalogueContext.jsx";
import { stockFor } from "../data/catalogue.js";
import { toneForColor } from "../data/filter.js";
import { ProductImage } from "../components/ProductArt.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { useCart } from "../cart/CartContext.jsx";
import { naira } from "../cart/cartLogic.js";
import NotFound from "./NotFound.jsx";
import { usePageMeta, useJsonLd, productJsonLd } from "../seo.js";
import { site } from "../data/site.js";

function Details({ items }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-y hairline">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-14 w-full items-center justify-between text-left">
        <span className="font-medium">Details</span><span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="list-disc space-y-2 overflow-hidden pl-5">
            {items.map((d) => (<li key={d}>{d}</li>))}
            <li className="list-none pb-4" aria-hidden="true" />
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Product() {
  const { id } = useParams();
  const { products, byId, loading } = useCatalogue();
  const product = byId(id);
  const { add } = useCart();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  usePageMeta({ title: product?.name, description: product?.blurb, image: product?.image, path: `/product/${id}`, noindex: !product });
  useJsonLd(productJsonLd(product));

  useEffect(() => { if (product) { setSize(product.sizes.length === 1 ? product.sizes[0] : ""); setColor(product.colors[0]); setQty(1); setError(""); } }, [product]);
  if (loading) return <div className="mx-auto max-w-[88rem] px-5 pt-40 md:px-10" role="status">Loading…</div>;
  if (!product) return <NotFound />;

  const tone = toneForColor(color, product.tone);
  const left = stockFor(product, size, color);
  const soldOut = product.stock < 1 || (Boolean(size) && left < 1);
  const submit = () => {
    if (!size) { setError("Choose a size first."); return; }
    setError("");
    add({ ...product, stock: left }, size, color, qty);
  };
  const more = products.filter((p) => p.id !== product.id && p.category === product.category).concat(products.filter((p) => p.id !== product.id && p.category !== product.category)).slice(0, 3);
  const pill = (active) => `min-h-11 min-w-11 border px-4 transition-colors ${active ? "border-moss bg-moss text-bone" : "hairline hover:border-moss"}`;

  return (
    <div className="mx-auto max-w-[88rem] px-5 pb-28 pt-28 md:px-10">
      <nav aria-label="Breadcrumb" className="mb-8 text-sm opacity-70"><Link to="/shop" className="underline underline-offset-4">Shop</Link> / {product.name}</nav>
      <div className="grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-16">
        <div className="grid grid-cols-[1fr] gap-4 md:grid-cols-2">
          <AnimatePresence mode="wait">
            <motion.div key={tone} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="aspect-[4/5] max-h-[68svh] w-full overflow-hidden bg-bone-deep md:col-span-2 md:max-h-none">
              <ProductImage product={product} tone={tone} className="h-full w-full" />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="md:sticky md:top-28 md:self-start">
          <h1 className="font-display text-5xl italic leading-[1.02] md:text-6xl">{product.name}</h1>
          <p className="mt-4 text-2xl">{naira(product.price)}</p>
          <p className="mt-6 max-w-md text-lg leading-relaxed">{product.blurb}</p>

          <fieldset className="mt-8"><legend className="mb-3 font-medium">Colour: {color}</legend>
            <div className="flex flex-wrap gap-2">{product.colors.map((c) => (<button key={c} type="button" className={pill(color === c)} aria-pressed={color === c} onClick={() => setColor(c)}>{c}</button>))}</div>
          </fieldset>
          <fieldset className="mt-6"><legend className="mb-3 font-medium">Size</legend>
            <div className="flex flex-wrap gap-2">{product.sizes.map((s) => (<button key={s} type="button" className={pill(size === s)} aria-pressed={size === s} onClick={() => { setSize(s); setError(""); }}>{s}</button>))}</div>
          </fieldset>
          <div className="mt-6 flex items-center gap-4">
            <span className="font-medium">Quantity</span>
            <div className="flex items-center border hairline">
              <button type="button" className="min-h-11 min-w-11" aria-label="Fewer" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span className="w-8 text-center" aria-live="polite">{qty}</span>
              <button type="button" className="min-h-11 min-w-11" aria-label="More" onClick={() => setQty((q) => Math.min(Math.min(10, left), q + 1))}>+</button>
            </div>
          </div>
          {error && <p role="alert" className="mt-4 text-sm font-medium underline decoration-wavy underline-offset-4">{error}</p>}
          <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={submit} disabled={soldOut} className="mt-8 block w-full bg-moss py-4 text-bone transition-colors hover:bg-moss-soft disabled:opacity-50">
            {soldOut ? "Sold out" : "Add to cart"}
          </motion.button>
          <div className="mt-8"><Details items={product.details} /></div>
          {site.whatsapp && <p className="mt-4 text-sm"><a className="underline underline-offset-4" href={`https://wa.me/${site.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello, I have a question about ${product.name}`)}`} target="_blank" rel="noopener noreferrer">Ask about this piece on WhatsApp</a></p>}
          <p className="mt-6 text-sm opacity-70">Delivery to every state in Nigeria. The fee is shown at checkout.</p>
        </div>
      </div>
      <section className="mt-28">
        <h2 className="font-display mb-10 text-4xl italic md:text-5xl">You may also like</h2>
        <div className="grid gap-x-6 gap-y-14 sm:grid-cols-3">{more.map((p) => (<ProductCard key={p.id} product={p} />))}</div>
      </section>
    </div>
  );
}
