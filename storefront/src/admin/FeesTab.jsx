import { useEffect, useState } from "react";
import { field, button } from "./Admin.jsx";

export default function FeesTab({ call }) {
  const [fees, setFees] = useState(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { call("/delivery-fees").then((d) => setFees(d.fees)).catch((e) => setMsg(e.message)); }, [call]);
  const save = async () => {
    setMsg("");
    try { const d = await call("/delivery-fees", { method: "PUT", body: { fees: fees.map((f) => ({ state: f.state, feeNaira: Math.max(0, Math.round(Number(f.feeNaira) || 0)) })) } }); setFees(d.fees); setMsg("Saved."); }
    catch (e) { setMsg(e.message); }
  };
  if (!fees) return <p role="status">{msg || "Loading…"}</p>;
  return (
    <div>
      <p className="max-w-xl">What a customer pays for delivery, by state, in naira. Customers see this at checkout.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fees.map((f, i) => (
          <label key={f.state} className="flex items-center justify-between gap-3 bg-paper px-4 py-2">
            <span>{f.state}</span>
            <input className={`${field} max-w-32 text-right`} inputMode="numeric" value={f.feeNaira} onChange={(e) => setFees((all) => all.map((x, k) => (k === i ? { ...x, feeNaira: e.target.value.replace(/\D/g, "") } : x)))} />
          </label>
        ))}
      </div>
      <div className="mt-8 flex items-center gap-4"><button className={button} onClick={save}>Save fees</button>{msg && <span role="status">{msg}</span>}</div>
    </div>
  );
}
