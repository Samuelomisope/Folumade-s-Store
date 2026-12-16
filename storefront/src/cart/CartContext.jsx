import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { useCatalogue } from "../data/CatalogueContext.jsx";
import { cartReducer, count, detailed, subtotal } from "./cartLogic.js";

const Ctx = createContext(null);
const KEY = "folumade-cart-v1";

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

export function CartProvider({ children }) {
  const { byId } = useCatalogue();
  const [items, dispatch] = useReducer(cartReducer, []);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { dispatch({ type: "load", items: read() }); setLoaded(true); }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage may be blocked */ }
  }, [items, loaded]);

  const add = useCallback((product, size, color, qty = 1) => { dispatch({ type: "add", product, size, color, qty }); setOpen(true); }, []);
  const value = useMemo(() => {
    const lines = detailed(items, byId);
    return {
      items, lines, count: count(lines), subtotal: subtotal(lines), open,
      openCart: () => setOpen(true), closeCart: () => setOpen(false), add,
      setQty: (key, qty, max) => dispatch({ type: "setQty", key, qty, max }),
      remove: (key) => dispatch({ type: "remove", key }),
      clear: () => dispatch({ type: "clear" }),
    };
  }, [items, open, add, byId]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => useContext(Ctx);
