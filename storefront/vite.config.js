import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Puts the live address into the share-preview tags (they must be absolute links). Set VITE_SITE_URL in Vercel.
export default defineConfig(({ mode }) => {
  const siteUrl = (loadEnv(mode, process.cwd(), "VITE_").VITE_SITE_URL || "").replace(/\/+$/, "");
  const shareTags = { name: "share-tags", transformIndexHtml: { order: "pre", handler: (html) => html.replaceAll("__SITE_URL__", siteUrl) } };
  return { plugins: [react(), tailwindcss(), shareTags] };
});
