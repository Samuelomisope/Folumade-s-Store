import { useEffect, useState } from "react";
import { usePageMeta } from "../seo.js";
import { api, API_URL } from "../api.js";
import { Link } from "react-router-dom";
import { useCart } from "../cart/CartContext.jsx";
import { ProductImage } from "../components/ProductArt.jsx";
import { naira } from "../cart/cartLogic.js";
import { checkDetails } from "../cart/checkoutForm.js";
import { NIGERIAN_STATES } from "../data/site.js";

const EMPTY = { name: "", email: "", phone: "", address: "", city: "", state: "", note: "" };

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-2 block font-medium">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1.5 block text-sm underline decoration-wavy underline-offset-4">{error}</span>}
    </label>
  );
}
const input = "min-h-12 w-full border hairline bg-paper px-4 focus:border-moss";

export default function Checkout() {
  usePageMeta({ title: "Checkout", noindex: true });
  const { lines, subtotal, clear } = useCart();
  const [fees, setFees] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  const [placed, setPlaced] = useState(null);
  const [payOn, setPayOn] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [applied, setApplied] = useState("");
  const [codeMsg, setCodeMsg] = useState("");
  const [quote, setQuote] = useState(null);
  useEffect(() => {
    if (!API_URL) return;
    api("/api/payments/enabled").then((d) => setPayOn(d.enabled)).catch(() => {});
    api("/api/delivery-fees").then((d) => setFees(Object.fromEntries(d.fees.map((f) => [f.state, f.feeNaira])))).catch(() => {});
  }, []);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [checked, setChecked] = useState(false);
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })), "aria-invalid": Boolean(errors[key]) });

  const itemsPayload = lines.map((l) => ({ productId: l.id, size: l.size, color: l.color, qty: l.qty }));
  const itemsKey = JSON.stringify(itemsPayload);
  // Ask the server what the order costs, so the discount and delivery shown are the real ones.
  useEffect(() => {
    if (!API_URL || !form.state || !lines.length) { setQuote(null); return; }
    let stale = false;
    api("/api/orders/quote", { method: "POST", body: { items: JSON.parse(itemsKey), state: form.state, discountCode: applied } })
      .then((d) => { if (!stale) setQuote(d.quote); })
      .catch((e) => { if (!stale) { setQuote(null); if (applied) { setCodeMsg(e.message); setApplied(""); } } });
    return () => { stale = true; };
  }, [form.state, applied, itemsKey, lines.length]);
  const applyCode = () => {
    const c = codeInput.trim();
    if (!c) { setApplied(""); setCodeMsg(""); return; }
    setCodeMsg(""); setApplied(c);
  };
  const payNow = async (order, email) => {
    try { sessionStorage.setItem("folumade-last-order", JSON.stringify({ code: order.code, email })); } catch { /* ignore */ }
    const d = await api("/api/orders/pay", { method: "POST", body: { code: order.code, email } });
    window.location.assign(d.url);
  };

  if (placed) {
    return (
      <div className="mx-auto flex min-h-[70svh] max-w-3xl flex-col items-start justify-center gap-6 px-5 pt-24 md:px-10">
        <h1 className="font-display text-6xl italic leading-none">Order received.</h1>
        <p className="text-lg">Your order number is <strong>{placed.code}</strong>. Total: {naira(placed.totalNaira)} (delivery {naira(placed.deliveryNaira)}).</p>
        {payOn && <button type="button" className="bg-moss px-8 py-4 text-bone" disabled={busy} onClick={async () => { setBusy(true); setServerError(""); try { await payNow(placed, form.email.trim().toLowerCase()); } catch (e) { setServerError(e.message); setBusy(false); } }}>Pay {naira(placed.totalNaira)} now</button>}
        {serverError && <p role="alert" className="font-medium">{serverError}</p>}
        {!payOn && <p className="max-w-xl">Online payment is not switched on yet, so the shop will contact you on the phone number or email you gave to arrange payment. Keep your order number.</p>}
        <Link to="/shop" className="bg-moss px-8 py-4 text-bone">Keep shopping</Link>
      </div>
    );
  }
  if (!lines.length) {
    return (
      <div className="mx-auto flex min-h-[70svh] max-w-3xl flex-col items-start justify-center gap-6 px-5 pt-24 md:px-10">
        <h1 className="font-display text-6xl italic leading-none">Your cart is empty.</h1>
        <Link to="/shop" className="bg-moss px-8 py-4 text-bone">Browse the shop</Link>
      </div>
    );
  }
  const fee = API_URL && form.state ? fees[form.state] : undefined;
  const submit = async (e) => {
    e.preventDefault();
    const found = checkDetails(form);
    setErrors(found);
    setChecked(Object.keys(found).length === 0);
    if (!API_URL || Object.keys(found).length) return;
    setBusy(true); setServerError("");
    try {
      const { order } = await api("/api/orders", { method: "POST", body: { ...form, discountCode: applied, items: itemsPayload } });
      clear();
      setPlaced(order);
      if (payOn) await payNow(order, form.email.trim().toLowerCase());
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[88rem] px-5 pb-28 pt-32 md:px-10">
      <h1 className="font-display text-6xl italic leading-none md:text-8xl">Checkout</h1>
      <div className="mt-14 grid gap-14 lg:grid-cols-[1.2fr_0.8fr]">
        <form onSubmit={submit} noValidate className="space-y-6">
          <h2 className="font-display text-3xl italic">Delivery details</h2>
          <Field label="Full name" error={errors.name}><input className={input} autoComplete="name" {...bind("name")} /></Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Email" error={errors.email}><input className={input} type="email" autoComplete="email" {...bind("email")} /></Field>
            <Field label="Phone number" error={errors.phone}><input className={input} type="tel" autoComplete="tel" inputMode="tel" {...bind("phone")} /></Field>
          </div>
          <Field label="Delivery address" error={errors.address}><input className={input} autoComplete="street-address" {...bind("address")} /></Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="City or town" error={errors.city}><input className={input} autoComplete="address-level2" {...bind("city")} /></Field>
            <Field label="State" error={errors.state}>
              <select className={input} autoComplete="address-level1" {...bind("state")}>
                <option value="">Choose a state</option>
                {NIGERIAN_STATES.map((s) => (<option key={s} value={s}>{s}</option>))}
              </select>
            </Field>
          </div>
          <Field label="Note for the shop (optional)"><textarea className={`${input} min-h-24 py-3`} {...bind("note")} /></Field>
          <button type="submit" disabled={busy} className="bg-moss px-9 py-4 text-bone transition-colors hover:bg-moss-soft disabled:opacity-50">{API_URL ? (busy ? "Placing order…" : "Place order") : "Check my details"}</button>
          {serverError && <p role="alert" className="border hairline bg-paper p-5 font-medium">{serverError}</p>}
          {!API_URL && checked && (
            <p role="status" className="border hairline bg-paper p-5">
              Your details look good. Online payment is switched on once the shop connects its payment account, so you cannot pay on this page yet.
            </p>
          )}
        </form>

        <aside className="h-fit bg-paper p-6 md:p-8 lg:sticky lg:top-28" aria-label="Order summary">
          <h2 className="font-display text-3xl italic">Your order</h2>
          <ul className="mt-6 divide-y hairline">
            {lines.map((l) => (
              <li key={l.key} className="flex gap-4 py-4">
                <div className="h-24 w-20 shrink-0 overflow-hidden bg-bone-deep"><ProductImage product={l.product} className="h-full w-full" /></div>
                <div className="flex-1"><p className="font-display text-lg leading-snug">{l.product.name}</p><p className="text-sm opacity-70">{l.color}, {l.size}, quantity {l.qty}</p></div>
                <p>{naira(l.product.price * l.qty)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{naira(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd className="text-right">{fee !== undefined ? naira(fee) : "Shown once you choose your state"}</dd></div>
            {quote && quote.discountNaira > 0 && <div className="flex justify-between"><dt>Discount ({quote.discountCode})</dt><dd>−{naira(quote.discountNaira)}</dd></div>}
            {fee !== undefined && <div className="flex justify-between border-t hairline pt-2 font-medium"><dt>Total</dt><dd>{naira(quote ? quote.totalNaira : subtotal + fee)}</dd></div>}
          </dl>
          {API_URL && (
            <div className="mt-6">
              <label className="mb-2 block font-medium" htmlFor="discount">Discount code</label>
              <div className="flex gap-2"><input id="discount" className={input} value={codeInput} onChange={(e) => setCodeInput(e.target.value)} autoCapitalize="characters" /><button type="button" className="min-h-12 border hairline px-5 hover:border-moss" onClick={applyCode}>Apply</button></div>
              {codeMsg && <p role="alert" className="mt-2 text-sm">{codeMsg}</p>}
              {applied && quote?.discountNaira > 0 && <p role="status" className="mt-2 text-sm">Code applied.</p>}
              {applied && !form.state && <p className="mt-2 text-sm">Choose your state to apply the code.</p>}
            </div>
          )}
          {!payOn && <p className="mt-8 text-sm opacity-70">Online payment is not available yet. The shop will confirm payment with you after you place your order.</p>}
        </aside>
      </div>
    </div>
  );
}
