import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import Logo from "./Logo.jsx";
import { useCart } from "../cart/CartContext.jsx";

const NAV = [
  { to: "/shop", label: "Shop all" },
  { to: "/shop?category=bags", label: "Bags" },
  { to: "/shop?category=clothing", label: "Clothing" },
  { to: "/shop?category=shoes", label: "Shoes" },
];

export default function Header() {
  const { count, openCart } = useCart();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const { scrollY } = useScroll();
  const location = useLocation();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 240 && !menu);
    setSolid(y > 24);
  });
  useEffect(() => setMenu(false), [location.pathname, location.search]);
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menu]);

  return (
    <>
      <motion.header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${menu ? "bg-transparent text-bone" : solid ? "bg-bone/92 backdrop-blur-md border-b hairline" : "bg-transparent"}`}
        animate={{ y: hidden ? "-100%" : 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mx-auto flex h-20 max-w-[88rem] items-center justify-between px-5 md:px-10">
          <Link to="/" aria-label="Folumade's Store, home"><Logo /></Link>
          <nav aria-label="Main" className="hidden items-center gap-10 md:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end className="group relative py-1 text-[0.95rem]">
                {n.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-moss transition-transform duration-500 group-hover:scale-x-100" />
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" onClick={openCart} className="relative flex min-h-11 items-center gap-2 px-3 text-[0.95rem]" aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}>
              Cart
              <motion.span key={count} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }} className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs ${menu ? "bg-bone text-moss" : "bg-moss text-bone"}`}>
                {count}
              </motion.span>
            </button>
            <button type="button" onClick={() => setMenu((m) => !m)} className="grid min-h-11 min-w-11 place-items-center md:hidden" aria-expanded={menu} aria-label={menu ? "Close menu" : "Open menu"}>
              <span className="relative block h-3.5 w-6">
                <span className={`absolute left-0 h-px w-6 bg-current transition-all duration-300 ${menu ? "top-1.5 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 h-px w-6 bg-current transition-all duration-300 ${menu ? "top-1.5 -rotate-45" : "top-3"}`} />
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-30 bg-moss text-bone md:hidden" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <nav aria-label="Mobile" className="flex h-full flex-col justify-center gap-5 px-8 pt-16">
              {NAV.map((n, i) => (
                <motion.div key={n.to} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.07, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                  <Link to={n.to} className="font-display text-5xl italic">{n.label}</Link>
                </motion.div>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
