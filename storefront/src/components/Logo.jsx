import { motion } from "motion/react";

/** The FM monogram: a high-contrast F and M, drawn as paths so it needs no font. `draw` animates the last stroke being written. */
export function Monogram({ size = 40, draw = false, color = "currentColor" }) {
  const common = draw ? { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1.1, ease: "easeInOut" } } : {};
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 100 62" role="img" aria-label="FM monogram">
      <g fill={color}>
        <rect x="8" y="8" width="5.5" height="44" />
        <rect x="4" y="50.4" width="14" height="1.8" />
        <rect x="4" y="8" width="30" height="1.8" />
        <rect x="33" y="8" width="1.8" height="7" />
        <rect x="13.5" y="27" width="15" height="1.8" />
        <rect x="42" y="8" width="1.8" height="44" />
        <polygon points="42,8 48.5,8 67,52 60.5,52" />
        <rect x="82" y="8" width="5.5" height="44" />
        <rect x="38" y="50.4" width="10" height="1.8" />
        <rect x="78" y="50.4" width="14" height="1.8" />
        <rect x="38" y="8" width="10" height="1.8" />
        <rect x="78" y="8" width="14" height="1.8" />
      </g>
      <motion.path d="M66 52 L84 9" strokeWidth="1.8" stroke={color} fill="none" {...common} />
    </svg>
  );
}

export default function Logo({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <Monogram size={46} />
      <span className="font-display text-[1.35rem] leading-none italic tracking-tight">Folumade&rsquo;s Store</span>
    </span>
  );
}
