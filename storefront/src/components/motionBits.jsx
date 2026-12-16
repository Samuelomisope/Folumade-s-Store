import { useRef } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";

const EASE = [0.22, 1, 0.36, 1];

/** An image that opens like a curtain when it scrolls into view. */
export function CurtainReveal({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const seen = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={reduce ? false : { clipPath: "inset(100% 0 0 0)" }}
      animate={seen || reduce ? { clipPath: "inset(0% 0 0 0)" } : undefined}
      transition={{ duration: 1.1, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** A headline whose lines rise out of a mask, one after the other. */
export function RiseLines({ lines, className = "", delay = 0, as: Tag = "h1" }) {
  const reduce = useReducedMotion();
  return (
    <Tag className={className}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.12em]">
          <motion.span
            className="block"
            initial={reduce ? false : { y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: delay + i * 0.12 }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** A sentence that darkens word by word as the visitor scrolls past it. */
export function ScrollWords({ text, className = "" }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <Word key={i} word={w} i={i} total={words.length} progress={scrollYProgress} reduce={reduce} />
      ))}
    </p>
  );
}
function Word({ word, i, total, progress, reduce }) {
  const opacity = useTransform(progress, [i / total, (i + 1) / total], [0.18, 1]);
  return <motion.span style={{ opacity: reduce ? 1 : opacity }} className="mr-[0.28em] inline-block">{word}</motion.span>;
}

/** Moves its child more slowly than the page, for depth. */
export function Parallax({ children, className = "", amount = 60 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [amount, -amount]);
  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.div style={{ y: reduce ? 0 : y, scale: 1.15 }} className="h-full w-full">{children}</motion.div>
    </div>
  );
}
