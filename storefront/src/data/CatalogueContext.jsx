import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, API_URL } from "../api.js";
import { CATEGORIES, products as samples } from "./products.js";
import { fromApi } from "./catalogue.js";

const Ctx = createContext(null);

export function CatalogueProvider({ children }) {
  const live = Boolean(API_URL);
  const [state, setState] = useState(live ? { loading: true, error: "", products: [], categories: CATEGORIES } : { loading: false, error: "", products: samples, categories: CATEGORIES });

  useEffect(() => {
    if (!live) return undefined;
    let cancelled = false;
    Promise.all([api("/api/products"), api("/api/categories")])
      .then(([p, c]) => { if (!cancelled) setState({ loading: false, error: "", products: p.products.map(fromApi), categories: c.categories.map((x) => ({ id: x.slug, label: x.name })) }); })
      .catch((e) => { if (!cancelled) setState((s) => ({ ...s, loading: false, error: e.message })); });
    return () => { cancelled = true; };
  }, [live]);

  const value = useMemo(() => ({ ...state, live, byId: (id) => state.products.find((p) => p.id === id) || null }), [state, live]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCatalogue = () => useContext(Ctx);
