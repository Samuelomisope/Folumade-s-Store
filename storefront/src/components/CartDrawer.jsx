import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useCart } from "../cart/CartContext.jsx";
import { ProductImage } from "./ProductArt.jsx";
import { naira } from "../cart/cartLogic.js";

export default function CartDrawer() {
  const { open, closeCart, lines, subtotal, setQty, remove } = useCart();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, closeCart]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-moss/45" onClick={closeCart} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside role="dialog" aria-modal="true" aria-label="Your cart" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-bone shadow-2xl" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
            <div className="flex h-20 items-center justify-between border-b hairline px-6">
              <h2 className="font-display text-2xl italic">Your cart</h2>
              <button type="button" onClick={closeCart} className="min-h-11 px-2 text-[0.95rem]">Close</button>
            </div>
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-start justify-center gap-5 px-6">
                <p className="font-display text-3xl leading-tight">Your cart is empty.</p>
                <Link to="/shop" onClick={closeCart} className="bg-moss px-7 py-3.5 text-bone">Browse the shop</Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y hairline overflow-y-auto px-6">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <motion.li key={l.key} layout exit={{ opacity: 0, x: 40 }} className="flex gap-4 py-5">
                        <div className="h-28 w-22 shrink-0 overflow-hidden bg-bone-deep"><ProductImage product={l.product} className="h-full w-full" /></div>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="font-display text-lg leading-snug">{l.product.name}</p>
                          <p className="mt-1 text-sm opacity-70">{l.color}, {l.size}</p>
                          <div className="mt-auto flex items-center justify-between">
                            <div className="flex items-center border hairline">
                              <button type="button" className="min-h-10 min-w-10" aria-label={`Fewer ${l.product.name}`} onClick={() => setQty(l.key, l.qty - 1, l.product.stock)}>−</button>
                              <span className="w-8 text-center" aria-live="polite">{l.qty}</span>
                              <button type="button" className="min-h-10 min-w-10" aria-label={`More ${l.product.name}`} onClick={() => setQty(l.key, l.qty + 1, l.product.stock)} disabled={l.qty >= Math.min(10, l.product.stock)}>+</button>
                            </div>
                            <p>{naira(l.product.price * l.qty)}</p>
                          </div>
                          <button type="button" onClick={() => remove(l.key)} className="mt-2 self-start text-sm underline underline-offset-4 opacity-70">Remove</button>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="border-t hairline px-6 py-6">
                  <div className="flex items-baseline justify-between"><span>Subtotal</span><span className="font-display text-2xl">{naira(subtotal)}</span></div>
                  <p className="mt-1 text-sm opacity-70">Delivery is added at checkout.</p>
                  <Link to="/checkout" onClick={closeCart} className="mt-5 block bg-moss py-4 text-center text-bone transition-colors hover:bg-moss-soft">Go to checkout</Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
