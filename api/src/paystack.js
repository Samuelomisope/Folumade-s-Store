import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const BASE = "https://api.paystack.co";

/** True when `signature` is the HMAC-SHA512 of the raw request body made with the secret key (how Paystack signs webhooks). */
export function validSignature(rawBody, signature, secret) {
  if (!secret || !signature || !rawBody) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  const given = Buffer.from(String(signature), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export const newReference = (code) => `${code}-${randomBytes(4).toString("hex")}`;

/** Thin Paystack client. `fetchImpl` is injectable so tests never touch the network. Returns null when no key is configured. */
export function createPaystack(secret, fetchImpl = fetch) {
  if (!secret) return null;
  const call = async (path, init) => {
    const res = await fetchImpl(`${BASE}${path}`, { ...init, headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.status === false) throw new Error(data.message || `Paystack error ${res.status}`);
    return data.data;
  };
  return {
    initialize: ({ email, amountNaira, reference, callbackUrl }) =>
      call("/transaction/initialize", { method: "POST", body: JSON.stringify({ email, amount: amountNaira * 100, currency: "NGN", reference, callback_url: callbackUrl }) }),
    verify: (reference) => call(`/transaction/verify/${encodeURIComponent(reference)}`, { method: "GET" }),
  };
}
