import { Link } from "react-router-dom";
import { usePageMeta } from "../seo.js";

export default function NotFound() {
  usePageMeta({ title: "Page not found", noindex: true });
  return (
    <div className="mx-auto flex min-h-[70svh] max-w-3xl flex-col items-start justify-center gap-6 px-5 pt-24 md:px-10">
      <h1 className="font-display text-6xl italic leading-none md:text-8xl">Page not found.</h1>
      <p className="text-lg">The page you wanted does not exist or has moved.</p>
      <Link to="/shop" className="bg-moss px-8 py-4 text-bone">Back to the shop</Link>
    </div>
  );
}
