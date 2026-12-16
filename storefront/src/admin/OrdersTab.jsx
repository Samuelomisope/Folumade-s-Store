import { useCallback, useEffect, useState } from "react";
import { naira } from "../cart/cartLogic.js";
import { ghost, button } from "./Admin.jsx";

const NEXT = { pending: [["paid", "Mark as paid"]], paid: [["packed", "Mark as packed"]], packed: [["shipped", "Mark as shipped"]], shipped: [["delivered", "Mark as delivered"]], delivered: [], cancelled: [] };
const LABEL = { pending: "Waiting for payment", paid: "Paid", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
const FILTERS = [["", "All"], ["pending", "Waiting"], ["paid", "Paid"], ["packed", "Packed"], ["shipped", "Shipped"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];

export default function OrdersTab({ call, onChange }) {
  const [status, setStatus] = useState("");
  const [orders, setOrders] = useState(null);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => { call(`/orders${status ? `?status=${status}` : ""}`).then((d) => setOrders(d.orders)).catch((e) => setError(e.message)); }, [call, status]);
  useEffect(load, [load]);

  const show = async (o) => {
    if (open?.id === o.id) { setOpen(null); return; }
    try { setOpen((await call(`/orders/${o.id}`)).order); } catch (e) { setError(e.message); }
  };
  const move = async (id, to) => {
    if (to === "cancelled" && !window.confirm("Cancel this order? Stock for a paid order goes back on the shelf.")) return;
    setError("");
    try { const d = await call(`/orders/${id}/status`, { method: "PATCH", body: { status: to } }); setOpen(d.order); load(); onChange(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">{FILTERS.map(([id, l]) => (<button key={id} onClick={() => setStatus(id)} aria-pressed={status === id} className={`min-h-10 border px-4 ${status === id ? "border-moss bg-moss text-bone" : "hairline"}`}>{l}</button>))}</div>
      {error && <p role="alert" className="mt-4 font-medium underline decoration-wavy underline-offset-4">{error}</p>}
      {orders && orders.length === 0 && <p className="mt-10 text-lg">No orders here yet.</p>}
      <ul className="mt-6 divide-y hairline">
        {(orders || []).map((o) => (
          <li key={o.id} className="py-4">
            <button className="flex w-full flex-wrap items-center justify-between gap-3 text-left" onClick={() => show(o)} aria-expanded={open?.id === o.id}>
              <span><strong>{o.code}</strong> · {o.name} · {o.state}</span>
              <span>{naira(o.totalNaira)} · {LABEL[o.status]} · {new Date(o.createdAt).toLocaleDateString("en-NG")}</span>
            </button>
            {open?.id === o.id && (
              <div className="mt-4 grid gap-6 bg-paper p-5 md:grid-cols-2">
                <div>
                  <p className="font-medium">{open.name}</p>
                  <p><a className="underline" href={`tel:${open.phone}`}>{open.phone}</a> · <a className="underline" href={`mailto:${open.email}`}>{open.email}</a></p>
                  <p className="mt-2">{open.address}, {open.city}, {open.state}</p>
                  {open.note && <p className="mt-2 italic">Note: {open.note}</p>}
                </div>
                <div>
                  <ul>{open.items.map((i, k) => (<li key={k}>{i.qty} × {i.name} ({i.color}, {i.size}) — {naira(i.unitPriceNaira * i.qty)}</li>))}</ul>
                  <p className="mt-2">Subtotal {naira(open.subtotalNaira)} · Delivery {naira(open.deliveryNaira)} · <strong>Total {naira(open.totalNaira)}</strong></p>
                </div>
                <div className="flex flex-wrap gap-3 md:col-span-2">
                  {NEXT[open.status].map(([to, l]) => (<button key={to} className={button} onClick={() => move(open.id, to)}>{l}</button>))}
                  {["pending", "paid", "packed"].includes(open.status) && <button className={ghost} onClick={() => move(open.id, "cancelled")}>Cancel order</button>}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
