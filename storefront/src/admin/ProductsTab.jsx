import { useCallback, useEffect, useState } from "react";
import { CLOUD_NAME, UPLOAD_PRESET } from "../api.js";
import { naira } from "../cart/cartLogic.js";
import { shrinkImage } from "./resizeImage.js";
import { field, button, ghost } from "./Admin.jsx";

const blank = () => ({ name: "", blurb: "", details: "", category: "bags", priceNaira: "", images: [], isNew: true, active: true, variants: [{ size: "One size", color: "", stock: 1 }] });

// Photos are shrunk first. If Cloudinary names are set they go there directly; otherwise to the shop backend (Cloudflare R2).
async function upload(file, sendPhoto) {
  if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024) throw new Error("Choose a picture (JPEG, PNG or WebP) under 25 MB.");
  let blob;
  try { blob = await shrinkImage(file); } catch { throw new Error("That picture could not be read. Try another one."); }
  if (!CLOUD_NAME || !UPLOAD_PRESET) return sendPhoto(blob);
  const body = new FormData();
  body.append("file", blob); body.append("upload_preset", UPLOAD_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) throw new Error("The photo could not be uploaded. Try again.");
  return data.secure_url;
}

function Editor({ initial, categories, call, sendPhoto, onDone }) {
  const [p, setP] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setP((x) => ({ ...x, [k]: v }));
  const setVariant = (i, k, v) => setP((x) => ({ ...x, variants: x.variants.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));

  const addPhotos = async (files) => {
    setError(""); setBusy(true);
    try { const urls = []; for (const f of files) urls.push(await upload(f, sendPhoto)); setP((x) => ({ ...x, images: [...x.images, ...urls].slice(0, 8) })); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const save = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    const body = {
      name: p.name, blurb: p.blurb, details: p.details.split("\n").map((s) => s.trim()).filter(Boolean), category: p.category,
      priceNaira: Math.round(Number(p.priceNaira)), images: p.images, isNew: p.isNew, active: p.active,
      variants: p.variants.map((v) => ({ size: v.size.trim(), color: v.color.trim(), stock: Math.max(0, Math.round(Number(v.stock) || 0)) })),
    };
    try {
      if (p.id) await call(`/products/${p.id}`, { method: "PUT", body }); else await call("/products", { method: "POST", body });
      onDone();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="space-y-6 bg-paper p-6">
      <h2 className="font-display text-3xl italic">{p.id ? "Edit product" : "New product"}</h2>
      <label className="block"><span className="mb-2 block font-medium">Name</span><input className={field} value={p.name} onChange={(e) => set("name", e.target.value)} required /></label>
      <label className="block"><span className="mb-2 block font-medium">Short description</span><textarea className={`${field} min-h-24 py-3`} value={p.blurb} onChange={(e) => set("blurb", e.target.value)} /></label>
      <label className="block"><span className="mb-2 block font-medium">Details (one per line)</span><textarea className={`${field} min-h-24 py-3`} value={p.details} onChange={(e) => set("details", e.target.value)} /></label>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block"><span className="mb-2 block font-medium">Category</span><select className={field} value={p.category} onChange={(e) => set("category", e.target.value)}>{categories.map((c) => (<option key={c.id} value={c.id}>{c.label}</option>))}</select></label>
        <label className="block"><span className="mb-2 block font-medium">Price (₦)</span><input className={field} inputMode="numeric" value={p.priceNaira} onChange={(e) => set("priceNaira", e.target.value.replace(/\D/g, ""))} required /></label>
      </div>
      <fieldset>
        <legend className="mb-2 font-medium">Photos (first one is the main photo)</legend>
        <div className="flex flex-wrap gap-3">
          {p.images.map((u, i) => (
            <div key={u} className="relative h-28 w-24 bg-bone-deep"><img src={u} alt="" className="h-full w-full object-cover" />
              <button type="button" className="absolute right-1 top-1 bg-moss px-2 text-bone" aria-label="Remove photo" onClick={() => set("images", p.images.filter((_, j) => j !== i))}>×</button></div>
          ))}
        </div>
        <input className="mt-3" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || p.images.length >= 8} onChange={(e) => { addPhotos([...e.target.files]); e.target.value = ""; }} />
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-medium">Sizes, colours and stock</legend>
        <div className="space-y-3">
          {p.variants.map((v, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_6rem_auto] items-center gap-2">
              <input className={field} aria-label="Size" placeholder="Size" value={v.size} onChange={(e) => setVariant(i, "size", e.target.value)} required />
              <input className={field} aria-label="Colour" placeholder="Colour" value={v.color} onChange={(e) => setVariant(i, "color", e.target.value)} required />
              <input className={field} aria-label="In stock" inputMode="numeric" value={v.stock} onChange={(e) => setVariant(i, "stock", e.target.value.replace(/\D/g, ""))} />
              <button type="button" className={ghost} aria-label="Remove row" disabled={p.variants.length === 1} onClick={() => set("variants", p.variants.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
        </div>
        <button type="button" className={`${ghost} mt-3`} onClick={() => set("variants", [...p.variants, { size: "", color: "", stock: 1 }])}>Add a size or colour</button>
      </fieldset>
      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2"><input type="checkbox" checked={p.isNew} onChange={(e) => set("isNew", e.target.checked)} /> Show as new</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={p.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the shop</label>
      </div>
      {error && <p role="alert" className="font-medium underline decoration-wavy underline-offset-4">{error}</p>}
      <div className="flex gap-3"><button className={button} disabled={busy}>{busy ? "Working…" : "Save product"}</button><button type="button" className={ghost} onClick={onDone}>Cancel</button></div>
    </form>
  );
}

export default function ProductsTab({ call, sendPhoto, onChange }) {
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => { call("/products").then((d) => setProducts(d.products)).catch((e) => setError(e.message)); }, [call]);
  useEffect(load, [load]);
  useEffect(() => { fetch(`${import.meta.env.VITE_API_URL}/api/categories`).then((r) => r.json()).then((d) => setCategories(d.categories.map((c) => ({ id: c.slug, label: c.name })))).catch(() => {}); }, []);

  const edit = (p) => setEditing({ ...p, details: p.details.join("\n"), priceNaira: String(p.priceNaira) });
  const hide = async (p) => {
    if (!window.confirm(`Hide "${p.name}" from the shop? Old orders keep it.`)) return;
    try { await call(`/products/${p.id}`, { method: "DELETE" }); load(); onChange(); } catch (e) { setError(e.message); }
  };
  if (editing) return <Editor initial={editing} categories={categories} call={call} sendPhoto={sendPhoto} onDone={() => { setEditing(null); load(); onChange(); }} />;
  return (
    <div>
      <button className={button} onClick={() => setEditing(blank())}>Add a product</button>
      {error && <p role="alert" className="mt-4 font-medium">{error}</p>}
      {products && products.length === 0 && <p className="mt-8 text-lg">No products yet. Add your first one.</p>}
      <ul className="mt-6 divide-y hairline">
        {(products || []).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-4 py-4">
            <div className="h-20 w-16 shrink-0 bg-bone-deep">{p.images[0] && <img src={p.images[0]} alt="" className="h-full w-full object-cover" />}</div>
            <div className="min-w-48 flex-1"><p className="font-display text-xl">{p.name}{!p.active && <span className="ml-2 text-sm opacity-70">(hidden)</span>}</p>
              <p className="text-sm opacity-70">{naira(p.priceNaira)} · {p.variants.reduce((n, v) => n + v.stock, 0)} in stock</p></div>
            <button className={ghost} onClick={() => edit(p)}>Edit</button>
            {p.active && <button className={ghost} onClick={() => hide(p)}>Hide</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
