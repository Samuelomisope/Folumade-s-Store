import { Link } from "react-router-dom";
import { Monogram } from "./Logo.jsx";
import { site } from "../data/site.js";

export default function Footer() {
  const wa = site.whatsapp ? `https://wa.me/${site.whatsapp.replace(/\D/g, "")}` : "";
  const ig = site.instagram ? `https://instagram.com/${site.instagram.replace(/^@/, "")}` : "";
  return (
    <footer className="bg-moss text-bone">
      <div className="mx-auto grid max-w-[88rem] gap-14 px-5 py-20 md:grid-cols-[1.4fr_1fr_1fr] md:px-10">
        <div>
          <Monogram size={84} />
          <p className="font-display mt-6 max-w-sm text-3xl italic leading-tight">Pieces you will reach for first.</p>
        </div>
        <nav aria-label="Shop" className="flex flex-col">
          <p className="mb-2 font-medium">Shop</p>
          <Link to="/shop" className="inline-flex min-h-11 items-center">All pieces</Link>
          <Link to="/shop?category=bags" className="inline-flex min-h-11 items-center">Bags</Link>
          <Link to="/shop?category=clothing" className="inline-flex min-h-11 items-center">Clothing</Link>
          <Link to="/shop?category=shoes" className="inline-flex min-h-11 items-center">Shoes</Link>
          <Link to="/shop?category=accessories" className="inline-flex min-h-11 items-center">Accessories</Link>
        </nav>
        <div className="flex flex-col">
          <p className="mb-2 font-medium">Talk to us</p>
          {wa && <a className="inline-flex min-h-11 items-center" href={wa} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>}
          {ig && <a className="inline-flex min-h-11 items-center" href={ig} target="_blank" rel="noopener noreferrer">Instagram</a>}
          {site.email && <a className="inline-flex min-h-11 items-center" href={`mailto:${site.email}`}>{site.email}</a>}
          {!wa && !ig && !site.email && <p className="opacity-70">Contact details are added soon.</p>}
          <p className="mt-4 opacity-70">We deliver to every state in Nigeria.</p>
        </div>
      </div>
      <div className="border-t border-bone/15 px-5 py-6 text-sm opacity-70 md:px-10"><div className="mx-auto max-w-[88rem]">&copy; {new Date().getFullYear()} Folumade&rsquo;s Store</div></div>
    </footer>
  );
}
