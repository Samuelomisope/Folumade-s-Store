import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { usePageMeta } from "../seo.js";
import { useCatalogue } from "../data/CatalogueContext.jsx";
import ProductArt, { ProductImage } from "../components/ProductArt.jsx";
import { site } from "../data/site.js";
import { pickHero } from "../data/catalogue.js";
import ProductCard from "../components/ProductCard.jsx";
import Marquee from "../components/Marquee.jsx";
import { CurtainReveal, Parallax, RiseLines, ScrollWords } from "../components/motionBits.jsx";
import { naira } from "../cart/cartLogic.js";

function SpinningBadge() {
  const text = "Delivered across Nigeria  ·  Delivered across Nigeria  ·  ";
  return (
    <div className="absolute -right-3 top-10 h-32 w-32 md:-right-10 md:h-40 md:w-40" aria-hidden="true">
      <svg viewBox="0 0 200 200" className="spin-slow h-full w-full">
        <defs><path id="circ" d="M100,100 m-76,0 a76,76 0 1,1 152,0 a76,76 0 1,1 -152,0" /></defs>
        <circle cx="100" cy="100" r="98" fill="#efe8da" />
        <text fontSize="15.5" fill="#1e3a2f" fontFamily="Instrument Sans" letterSpacing="2.4"><textPath href="#circ">{text}</textPath></text>
      </svg>
      <span className="font-display absolute inset-0 grid place-items-center text-4xl italic">FM</span>
    </div>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  const { products } = useCatalogue();
  const hero = pickHero(products);
  const bigPhoto = site.heroImage || hero?.image || "";
  return (
    <section className="mx-auto grid min-h-[100svh] max-w-[88rem] items-center gap-10 px-5 pb-16 pt-28 md:grid-cols-[1.1fr_0.9fr] md:gap-6 md:px-10">
      <div>
        <RiseLines
          delay={0.2}
          lines={["Pieces you will", "reach for first."]}
          className="font-display text-[clamp(3.1rem,8.4vw,7.6rem)] font-medium italic leading-[0.95] tracking-tight"
        />
        <motion.p initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8 }} className="mt-8 max-w-md text-lg leading-relaxed">
          Bags, clothes and finishing touches, chosen to be worn often and delivered to every state in Nigeria.
        </motion.p>
        <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.8 }} className="mt-10 flex flex-wrap items-center gap-6">
          <Link to="/shop" className="group relative overflow-hidden bg-moss px-9 py-4 text-bone">
            <span className="relative z-10">Shop the collection</span>
            <span className="absolute inset-0 origin-left scale-x-0 bg-moss-soft transition-transform duration-500 group-hover:scale-x-100" />
          </Link>
          <Link to="/shop?category=bags" className="inline-flex min-h-11 items-center underline underline-offset-[6px]">See the bags</Link>
        </motion.div>
      </div>

      <div className="relative mx-auto w-full max-w-md md:max-w-none">
        <motion.div initial={reduce ? false : { clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} transition={{ delay: 0.35, duration: 1.4, ease: [0.22, 1, 0.36, 1] }} className="aspect-[4/5.2] w-full overflow-hidden rounded-t-[999px] bg-moss">
          <Parallax amount={40} className="h-full w-full">
            {bigPhoto
              ? <img src={bigPhoto} alt="" className="h-full w-full scale-110 object-cover" fetchPriority="high" />
              : <ProductArt kind="tote" tone="moss" className="h-full w-full" label="" />}
          </Parallax>
        </motion.div>
        <SpinningBadge />
        <motion.div animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} className="absolute -bottom-5 left-4 md:-left-8">
          {hero && <Link to={`/product/${hero.id}`} className="flex items-center gap-4 bg-bone px-5 py-4 shadow-[0_20px_50px_-20px_rgba(30,58,47,.5)]">
            <span className="block h-14 w-11 overflow-hidden bg-bone-deep"><ProductImage product={hero} className="h-full w-full" /></span>
            <span><span className="font-display block text-lg leading-tight">{hero.name}</span><span className="text-sm">{naira(hero.price)}</span></span>
          </Link>}
        </motion.div>
      </div>
    </section>
  );
}

function Arrivals() {
  const { products } = useCatalogue();
  const picks = products.slice(0, 6);
  return (
    <section className="mx-auto max-w-[88rem] px-5 py-28 md:px-10">
      <div className="mb-14 flex items-end justify-between gap-6">
        <h2 className="font-display max-w-xl text-5xl italic leading-[1.02] md:text-7xl">New this week</h2>
        <Link to="/shop" className="hidden underline underline-offset-[6px] md:block">View everything</Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-16 lg:grid-cols-3">
        {picks.map((p, i) => (
          <CurtainReveal key={p.id} delay={(i % 3) * 0.1} className={i % 3 === 1 ? "lg:mt-16" : i % 3 === 2 ? "lg:mt-32" : ""}>
            <ProductCard product={p} tall={i % 2 === 0} />
          </CurtainReveal>
        ))}
      </div>
    </section>
  );
}

function Categories() {
  const { categories: CATEGORIES } = useCatalogue();
  const kinds = { bags: ["tote", "sand"], clothing: ["dress", "mist"], shoes: ["sandal", "moss"], accessories: ["scarf", "cream"] };
  return (
    <section className="bg-bone-deep py-28">
      <div className="mx-auto max-w-[88rem] px-5 md:px-10">
        <h2 className="font-display mb-14 max-w-2xl text-5xl italic leading-[1.02] md:text-7xl">Find your piece</h2>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          {CATEGORIES.map((c, i) => (
            <Link key={c.id} to={`/shop?category=${c.id}`} className="group block">
              <CurtainReveal delay={i * 0.08}>
                <div className="aspect-[3/4.4] overflow-hidden rounded-t-[999px]">
                  <div className="h-full w-full transition-transform duration-[900ms] ease-out group-hover:scale-110"><ProductArt kind={(kinds[c.id] || ["tote", "sand"])[0]} tone={(kinds[c.id] || ["tote", "sand"])[1]} className="h-full w-full" label={c.label} /></div>
                </div>
              </CurtainReveal>
              <p className="font-display mt-4 text-2xl italic">{c.label}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Statement() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-36 md:px-10">
      <ScrollWords className="font-display text-4xl leading-[1.15] md:text-6xl" text="Every piece is chosen to be worn often, styled easily and kept for years. Nothing loud, nothing rushed." />
    </section>
  );
}

function Closing() {
  return (
    <section className="bg-moss text-bone">
      <div className="mx-auto flex max-w-[88rem] flex-col items-start gap-8 px-5 py-28 md:flex-row md:items-end md:justify-between md:px-10">
        <h2 className="font-display max-w-2xl text-5xl italic leading-[1.02] md:text-7xl">Something for every day of the week.</h2>
        <Link to="/shop" className="border border-bone px-9 py-4 transition-colors hover:bg-bone hover:text-moss">Shop now</Link>
      </div>
    </section>
  );
}

export default function Home() {
  usePageMeta({ path: "/" });
  return (<><Hero /><Marquee /><Arrivals /><Categories /><Statement /><Closing /></>);
}
