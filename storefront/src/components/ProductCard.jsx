import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ProductImage } from "./ProductArt.jsx";
import { naira } from "../cart/cartLogic.js";

/** A product tile. On hover the picture drifts and a quick-view bar rises, so the tile answers the pointer. */
export default function ProductCard({ product, className = "", tall = false }) {
  return (
    <motion.article layout className={className} whileHover="hover" initial="rest">
      <Link to={`/product/${product.id}`} className="group block">
        <div className={`relative overflow-hidden bg-bone-deep ${tall ? "aspect-[4/5.4]" : "aspect-[4/5]"}`}>
          <motion.div className="h-full w-full" variants={{ rest: { scale: 1 }, hover: { scale: 1.06 } }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
            <ProductImage product={product} className="h-full w-full" />
          </motion.div>
          {product.isNew && <span className="absolute left-2 top-2 bg-bone px-2 py-0.5 text-xs sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 font-medium text-moss">New</span>}
          {product.stock < 1 && <span className="absolute inset-x-0 bottom-0 bg-moss/90 py-2 text-center text-sm text-bone">Sold out</span>}
          <motion.span
            className="absolute inset-x-0 bottom-0 bg-moss py-3 text-center text-sm font-medium text-bone max-md:hidden"
            variants={{ rest: { y: "100%" }, hover: { y: 0 } }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            View piece
          </motion.span>
        </div>
        <div className="mt-3 flex flex-col gap-0.5 sm:mt-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <h3 className="font-display text-base leading-snug sm:text-xl">{product.name}</h3>
          <p className="shrink-0 text-sm sm:text-[0.95rem]">{naira(product.price)}</p>
        </div>
      </Link>
    </motion.article>
  );
}
