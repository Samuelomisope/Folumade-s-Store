import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Monogram } from "./Logo.jsx";

const KEY = "folumade-intro-seen";
const seen = () => { try { return sessionStorage.getItem(KEY) === "1"; } catch { return true; } };

/** The opening moment: the monogram is written, then the green curtain lifts. Once per visit, skipped for reduced motion. */
export default function Preloader() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(() => !reduce && !seen());
  useEffect(() => {
    if (!show) return undefined;
    try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    const t = setTimeout(() => setShow(false), 1900);
    return () => clearTimeout(t);
  }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-moss text-bone" exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }} initial={{ clipPath: "inset(0 0 0% 0)" }} aria-hidden="true">
          <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}><Monogram size={150} draw /></motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
