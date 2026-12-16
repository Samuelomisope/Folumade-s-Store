// Order emails through Resend. With no RESEND_API_KEY every send is skipped, so the shop works without email.
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const naira = (n) => `₦${Number(n).toLocaleString("en-NG")}`;

export function createMailer({ apiKey, from, shopName = "Folumade's Store", ownerEmail, fetchImpl = fetch, log = console }) {
  async function send({ to, subject, html }) {
    if (!apiKey || !from || !to) return false;
    try {
      const res = await fetchImpl("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], subject, html }) });
      if (!res.ok) { log.error(`Email to ${to} failed with status ${res.status}`); return false; }
      return true;
    } catch (e) { log.error("Email failed:", e.message); return false; }
  }
  const lines = (o) => (o.items || []).map((i) => `<li>${esc(i.qty)} × ${esc(i.name)} (${esc(i.color)}, ${esc(i.size)}) — ${naira(i.unitPriceNaira * i.qty)}</li>`).join("");
  const summary = (o) => `<ul>${lines(o)}</ul><p>Subtotal ${naira(o.subtotalNaira)}${o.discountNaira ? ` · Discount −${naira(o.discountNaira)}` : ""} · Delivery ${naira(o.deliveryNaira)}<br><strong>Total ${naira(o.totalNaira)}</strong></p>`;
  return {
    enabled: Boolean(apiKey && from),
    async orderPaid(o) {
      await send({ to: o.email, subject: `${shopName}: order ${o.code} confirmed`, html: `<p>Hello ${esc(o.name)},</p><p>Thank you. We received your payment for order <strong>${esc(o.code)}</strong>.</p>${summary(o)}<p>We will deliver to ${esc(o.address)}, ${esc(o.city)}, ${esc(o.state)}. We will email you when it ships.</p>` });
      await send({ to: ownerEmail, subject: `New paid order ${o.code} (${naira(o.totalNaira)})`, html: `<p>${esc(o.name)}, ${esc(o.phone)}<br>${esc(o.address)}, ${esc(o.city)}, ${esc(o.state)}</p>${summary(o)}` });
    },
    async orderShipped(o) {
      await send({ to: o.email, subject: `${shopName}: order ${o.code} is on its way`, html: `<p>Hello ${esc(o.name)},</p><p>Your order <strong>${esc(o.code)}</strong> has been shipped to ${esc(o.city)}, ${esc(o.state)}.</p>` });
    },
    async alertOwner(subject, text) { await send({ to: ownerEmail, subject, html: `<p>${esc(text)}</p>` }); },
  };
}
