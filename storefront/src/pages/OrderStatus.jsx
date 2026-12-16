import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePageMeta } from "../seo.js";
import { api } from "../api.js";
import { naira } from "../cart/cartLogic.js";

const read = () => { try { return JSON.parse(sessionStorage.getItem("folumade-last-order") || "null"); } catch { return null; } };

export default function OrderStatus() {
  usePageMeta({ title: "Your order", noindex: true });
  const { code } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const saved = read();
  const email = saved && saved.code === code ? saved.email : "";

  useEffect(() => {
    if (!email) return undefined;
    let stop = false;
    const look = async (n) => {
      try {
        const d = await api(`/api/orders/lookup?code=${encodeURIComponent(code)}&email=${encodeURIComponent(email)}`);
        if (stop) return;
        setOrder(d.order); setTries(n);
        // Paystack tells the server a moment after the customer returns, so check a few times.
        if (d.order.status === "pending" && n < 8) setTimeout(() => look(n + 1), 3000);
      } catch (e) { if (!stop) setError(e.message); }
    };
    look(0);
    return () => { stop = true; };
  }, [code, email]);

  const paid = order && order.status !== "pending" && order.status !== "cancelled";
  return (
    <div className="mx-auto flex min-h-[70svh] max-w-3xl flex-col items-start justify-center gap-6 px-5 pt-28 md:px-10">
      {!email && <><h1 className="font-display text-5xl italic">Order {code}</h1><p>Open this page on the device you ordered from to see its status, or contact the shop with your order number.</p></>}
      {email && !order && !error && <p role="status">Checking your payment…</p>}
      {error && <p role="alert">{error}</p>}
      {paid && <><h1 className="font-display text-6xl italic leading-none">Payment received.</h1><p className="text-lg">Order <strong>{order.code}</strong> ({naira(order.totalNaira)}) is confirmed. We will email you when it ships.</p></>}
      {order?.status === "pending" && <><h1 className="font-display text-5xl italic leading-none">Waiting for payment</h1><p className="max-w-xl">{tries >= 8 ? "We have not received the payment yet. If you were charged, it can take a few minutes. Contact the shop with your order number " : "Confirming your payment… Order number "}<strong>{order.code}</strong>.</p></>}
      {order?.status === "cancelled" && <h1 className="font-display text-5xl italic leading-none">This order was cancelled.</h1>}
      <Link to="/shop" className="bg-moss px-8 py-4 text-bone">Keep shopping</Link>
    </div>
  );
}
