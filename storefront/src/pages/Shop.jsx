import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useCatalogue } from "../data/CatalogueContext.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { usePageMeta } from "../seo.js";
import { filterProducts } from "../data/filter.js";

const SORTS = [
  { id: "new", label: "Newest first" },
  { id: "low", label: "Price, low to high" },
  { id: "high", label: "Price, high to low" },
];

export default function Shop() {
  const { products, categories: CATEGORIES, loading, error } = useCatalogue();
  const [params, setParams] = useSearchParams();
  usePageMeta({ title: "Shop", description: "Browse bags, clothing, shoes and accessories. Delivery to every state in Nigeria.", path: "/shop" });
  const category = CATEGORIES.some((c) => c.id === params.get("category")) ? params.get("category") : "";
  const sort = SORTS.some((s) => s.id === params.get("sort")) ? params.get("sort") : "new";
  const items = useMemo(() => filterProducts(products, category, sort), [products, category, sort]);
  const set = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const chip = (active) => `min-h-11 border px-5 text-[0.95rem] transition-colors ${active ? "border-moss bg-moss text-bone" : "hairline hover:border-moss"}`;

  return (
    <div className="mx-auto max-w-[88rem] px-5 pb-28 pt-32 md:px-10">
      <h1 className="font-display text-6xl italic leading-none md:text-8xl">{category ? CATEGORIES.find((c) => c.id === category).label : "All pieces"}</h1>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-b hairline pb-6">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button type="button" className={chip(!category)} aria-pressed={!category} onClick={() => set("category", "")}>All</button>
          {CATEGORIES.map((c) => (<button key={c.id} type="button" className={chip(category === c.id)} aria-pressed={category === c.id} onClick={() => set("category", c.id)}>{c.label}</button>))}
        </div>
        <label className="flex items-center gap-3 text-[0.95rem]">Sort by
          <select value={sort} onChange={(e) => set("sort", e.target.value === "new" ? "" : e.target.value)} className="min-h-11 border hairline bg-transparent px-3">
            {SORTS.map((s) => (<option key={s.id} value={s.id}>{s.label}</option>))}
          </select>
        </label>
      </div>
      <p className="mt-6 text-sm opacity-70" aria-live="polite">{items.length} piece{items.length === 1 ? "" : "s"}</p>
      <motion.div layout className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-14 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {items.map((p) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
              <ProductCard product={p} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {error && <p role="alert" className="mt-16 font-display text-3xl">{error}</p>}
      {loading && <p role="status" className="mt-16 font-display text-3xl">Loading…</p>}
      {!loading && !error && items.length === 0 && <p className="mt-16 font-display text-3xl">Nothing here yet. Try another category.</p>}
    </div>
  );
}
