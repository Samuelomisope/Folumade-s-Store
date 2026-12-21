import { useCallback, useEffect, useState } from "react";
import { usePageMeta } from "../seo.js";
import { api, API_URL, ApiError } from "../api.js";
import { naira } from "../cart/cartLogic.js";
import ProductsTab from "./ProductsTab.jsx";
import OrdersTab from "./OrdersTab.jsx";
import DiscountsTab from "./DiscountsTab.jsx";
import FeesTab from "./FeesTab.jsx";

const TOKEN_KEY = "folumade-admin-token";
const read = () => { try { return sessionStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } };

export const field = "min-h-12 w-full border hairline bg-paper px-4 focus:border-moss";
export const button = "min-h-11 bg-moss px-6 text-bone transition-colors hover:bg-moss-soft disabled:opacity-50";
export const ghost = "min-h-11 border hairline px-5 transition-colors hover:border-moss disabled:opacity-50";

function Login({ onToken }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const d = await api("/api/admin/login", { method: "POST", body: { email, password } });
      try { sessionStorage.setItem(TOKEN_KEY, d.token); } catch { /* ignore */ }
      onToken(d.token);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-md px-5 pb-24 pt-40">
      <h1 className="font-display text-5xl italic">Shop admin</h1>
      <form onSubmit={submit} className="mt-10 space-y-5">
        <label className="block"><span className="mb-2 block font-medium">Email</span><input className={field} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="block"><span className="mb-2 block font-medium">Password</span><input className={field} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p role="alert" className="font-medium underline decoration-wavy underline-offset-4">{error}</p>}
        <button className={`${button} w-full`} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}

const TABS = [["orders", "Orders"], ["products", "Products"], ["discounts", "Discount codes"], ["delivery", "Delivery fees"]];

export default function Admin() {
  usePageMeta({ title: "Admin", noindex: true });
  const [token, setToken] = useState(read);
  const [tab, setTab] = useState("orders");
  const [summary, setSummary] = useState(null);

  const signOut = useCallback(() => { try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } setToken(""); }, []);
  // Every admin request goes through here, so an expired sign-in sends the owner back to the login page.
  const call = useCallback(async (path, opts = {}) => {
    try { return await api(`/api/admin${path}`, { ...opts, token }); }
    catch (e) { if (e instanceof ApiError && e.status === 401) signOut(); throw e; }
  }, [token, signOut]);

  // Photos go to the shop backend as raw bytes (it stores them in R2). Same sign-out rule as other admin calls.
  const sendPhoto = useCallback(async (blob) => {
    let res;
    try { res = await fetch(`${API_URL}/api/admin/uploads`, { method: "POST", headers: { "Content-Type": blob.type, Authorization: `Bearer ${token}` }, body: blob }); }
    catch { throw new Error("Could not reach the shop. Check your connection and try again."); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) signOut();
    if (!res.ok) throw new Error(data.error || "The photo could not be uploaded. Try again.");
    return data.url;
  }, [token, signOut]);

  const loadSummary = useCallback(() => { call("/summary").then(setSummary).catch(() => {}); }, [call]);
  useEffect(() => { if (token) loadSummary(); }, [token, loadSummary, tab]);

  if (!API_URL) return <div className="mx-auto max-w-xl px-5 pt-40"><h1 className="font-display text-4xl italic">Admin is not connected</h1><p className="mt-4">Set VITE_API_URL to the shop backend address, then redeploy.</p></div>;
  if (!token) return <Login onToken={setToken} />;

  return (
    <div className="mx-auto max-w-[88rem] px-5 pb-28 pt-28 md:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-5xl italic md:text-6xl">Shop admin</h1>
        <button className={ghost} onClick={signOut}>Sign out</button>
      </div>
      {summary && (
        <dl className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="bg-paper p-5"><dt className="text-sm opacity-70">Waiting for payment</dt><dd className="font-display text-3xl">{summary.counts.pending || 0}</dd></div>
          <div className="bg-paper p-5"><dt className="text-sm opacity-70">To pack and ship</dt><dd className="font-display text-3xl">{(summary.counts.paid || 0) + (summary.counts.packed || 0)}</dd></div>
          <div className="bg-paper p-5"><dt className="text-sm opacity-70">Paid sales</dt><dd className="font-display text-3xl">{naira(summary.paidRevenueNaira)}</dd></div>
          <div className="bg-paper p-5"><dt className="text-sm opacity-70">Running low</dt><dd className="font-display text-3xl">{summary.lowStock.length}</dd></div>
        </dl>
      )}
      <div className="mt-10 flex gap-2 border-b hairline pb-4" role="tablist">
        {TABS.map(([id, label]) => (<button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-11 border px-5 ${tab === id ? "border-moss bg-moss text-bone" : "hairline"}`}>{label}</button>))}
      </div>
      <div className="mt-8">
        {tab === "orders" && <OrdersTab call={call} onChange={loadSummary} />}
        {tab === "products" && <ProductsTab call={call} sendPhoto={sendPhoto} onChange={loadSummary} />}
        {tab === "discounts" && <DiscountsTab call={call} />}
        {tab === "delivery" && <FeesTab call={call} />}
      </div>
    </div>
  );
}
