import { useCallback, useEffect, useState } from "react";
import { naira } from "../cart/cartLogic.js";
import { field, button, ghost } from "./Admin.jsx";

const blank = { code: "", kind: "percent", value: "10", minSubtotalNaira: "0", maxUses: "", expiresAt: "", active: true };
const describe = (c) => (c.kind === "percent" ? `${c.value}% off` : `${naira(c.value)} off`);

export default function DiscountsTab({ call }) {
  const [codes, setCodes] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => { call("/discount-codes").then((d) => setCodes(d.codes)).catch((e) => setError(e.message)); }, [call]);
  useEffect(load, [load]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault(); setError("");
    const body = {
      code: form.code, kind: form.kind, value: Number(form.value), minSubtotalNaira: Number(form.minSubtotalNaira) || 0,
      maxUses: form.maxUses ? Number(form.maxUses) : null, expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : null, active: form.active,
    };
    try { if (form.id) await call(`/discount-codes/${form.id}`, { method: "PUT", body }); else await call("/discount-codes", { method: "POST", body }); setForm(null); load(); }
    catch (err) { setError(err.message); }
  };
  const toggle = async (c) => {
    try { await call(`/discount-codes/${c.id}`, { method: "PUT", body: { code: c.code, kind: c.kind, value: c.value, minSubtotalNaira: c.minSubtotalNaira, maxUses: c.maxUses, expiresAt: c.expiresAt, active: !c.active } }); load(); }
    catch (err) { setError(err.message); }
  };
  const edit = (c) => setForm({ id: c.id, code: c.code, kind: c.kind, value: String(c.value), minSubtotalNaira: String(c.minSubtotalNaira), maxUses: c.maxUses ? String(c.maxUses) : "", expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : "", active: c.active });

  if (form) {
    return (
      <form onSubmit={save} className="max-w-xl space-y-5 bg-paper p-6">
        <h2 className="font-display text-3xl italic">{form.id ? "Edit code" : "New discount code"}</h2>
        <label className="block"><span className="mb-2 block font-medium">Code (what customers type)</span><input className={field} value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase())} required /></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block"><span className="mb-2 block font-medium">Type</span><select className={field} value={form.kind} onChange={(e) => set("kind", e.target.value)}><option value="percent">Percent off</option><option value="fixed">Naira off</option></select></label>
          <label className="block"><span className="mb-2 block font-medium">{form.kind === "percent" ? "Percent (1 to 90)" : "Amount (₦)"}</span><input className={field} inputMode="numeric" value={form.value} onChange={(e) => set("value", e.target.value.replace(/\D/g, ""))} required /></label>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <label className="block"><span className="mb-2 block font-medium">Minimum order (₦)</span><input className={field} inputMode="numeric" value={form.minSubtotalNaira} onChange={(e) => set("minSubtotalNaira", e.target.value.replace(/\D/g, ""))} /></label>
          <label className="block"><span className="mb-2 block font-medium">Total uses (blank = unlimited)</span><input className={field} inputMode="numeric" value={form.maxUses} onChange={(e) => set("maxUses", e.target.value.replace(/\D/g, ""))} /></label>
          <label className="block"><span className="mb-2 block font-medium">Last day (optional)</span><input className={field} type="date" value={form.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} /></label>
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Switched on</label>
        {error && <p role="alert" className="font-medium underline decoration-wavy underline-offset-4">{error}</p>}
        <div className="flex gap-3"><button className={button}>Save code</button><button type="button" className={ghost} onClick={() => { setForm(null); setError(""); }}>Cancel</button></div>
      </form>
    );
  }
  return (
    <div>
      <p className="max-w-xl">Customers type a code at checkout. The discount comes off the items, never the delivery fee.</p>
      <button className={`${button} mt-4`} onClick={() => setForm(blank)}>Create a code</button>
      {error && <p role="alert" className="mt-4 font-medium">{error}</p>}
      {codes && codes.length === 0 && <p className="mt-8 text-lg">No codes yet.</p>}
      <ul className="mt-6 divide-y hairline">
        {(codes || []).map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-4 py-4">
            <div className="min-w-48 flex-1"><p className="font-display text-xl">{c.code}{!c.active && <span className="ml-2 text-sm opacity-70">(off)</span>}</p>
              <p className="text-sm opacity-70">{describe(c)} · used {c.usedCount}{c.maxUses ? ` of ${c.maxUses}` : ""}{c.minSubtotalNaira ? ` · orders from ${naira(c.minSubtotalNaira)}` : ""}{c.expiresAt ? ` · until ${new Date(c.expiresAt).toLocaleDateString("en-NG")}` : ""}</p></div>
            <button className={ghost} onClick={() => edit(c)}>Edit</button>
            <button className={ghost} onClick={() => toggle(c)}>{c.active ? "Switch off" : "Switch on"}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
