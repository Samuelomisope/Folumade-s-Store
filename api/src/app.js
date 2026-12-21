import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { z } from "zod";
import { verifyPassword, signToken, readToken } from "./auth.js";
import { HttpError } from "./rules.js";
import { parse, loginSchema, productSchema, imagePrefixes, statusSchema, feesSchema, codeSchema } from "./validate.js";
import * as shop from "./shop.js";
import { createPaystack, validSignature, newReference } from "./paystack.js";
import { createMailer } from "./mail.js";
import { createR2, MAX_UPLOAD_BYTES } from "./storage.js";

const uuid = z.string().uuid();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
// A dummy hash so a wrong email takes about as long as a wrong password.
const DUMMY = "scrypt$00000000000000000000000000000000$" + "00".repeat(64);

export function createApp({ db, config, paystack = createPaystack(config.paystackSecret), mailer = createMailer({ apiKey: config.resendKey, from: config.mailFrom, ownerEmail: config.adminEmail }), storage = createR2(config.r2 || {}) }) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({
    origin(origin, cb) { cb(null, !origin || config.allowedOrigins.includes(origin)); },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }));
  // The raw body is kept because Paystack signs it; the signature is checked against these exact bytes.
  app.use(express.json({ limit: "100kb", verify: (req, _res, buf) => { req.rawBody = buf; } }));

  const limiter = (windowMs, limit, message) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { error: message } });
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email || "").toLowerCase()}`,
    message: { error: "Too many sign-in attempts. Wait 15 minutes and try again." },
  });
  const orderLimit = limiter(60 * 60 * 1000, 10, "Too many orders from this connection. Try again later.");
  const readLimit = limiter(60 * 1000, 120, "Too many requests. Slow down.");
  const adminLimit = limiter(60 * 1000, 300, "Too many requests. Slow down.");

  app.get("/health", (_req, res) => res.json({ ok: true }));

  // ---- Public
  app.get("/api/products", readLimit, wrap(async (req, res) => {
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    res.json({ products: await shop.listProducts(db, { category }) });
  }));
  app.get("/api/products/:key", readLimit, wrap(async (req, res) => {
    const p = await shop.getProduct(db, req.params.key);
    if (!p) throw new HttpError(404, "Product not found.");
    res.json({ product: p });
  }));
  app.get("/api/categories", readLimit, wrap(async (_req, res) => res.json({ categories: await shop.listCategories(db) })));
  app.get("/api/delivery-fees", readLimit, wrap(async (_req, res) => res.json({ fees: await shop.deliveryFees(db) })));
  app.post("/api/orders/quote", readLimit, wrap(async (req, res) => res.json({ quote: await shop.quoteOrder(db, req.body || {}) })));
  app.post("/api/orders", orderLimit, wrap(async (req, res) => res.status(201).json({ order: await shop.createOrder(db, req.body || {}) })));

  // ---- Payments
  const notify = (order, to) => { // fire and forget: an email problem must never undo a payment
    const task = to === "paid" ? mailer.orderPaid(order) : to === "shipped" ? mailer.orderShipped(order) : null;
    task?.catch((e) => console.error("Email error:", e.message));
  };
  app.get("/api/payments/enabled", readLimit, (_req, res) => res.json({ enabled: Boolean(paystack) }));
  app.post("/api/orders/pay", orderLimit, wrap(async (req, res) => {
    if (!paystack) throw new HttpError(503, "Online payment is not available yet.");
    const order = await shop.findOrderByCode(db, req.body?.code, req.body?.email);
    if (!order) throw new HttpError(404, "Order not found.");
    if (order.status !== "pending") throw new HttpError(409, "This order is not waiting for payment.");
    const reference = newReference(order.code);
    let init;
    try {
      init = await paystack.initialize({ email: order.email, amountNaira: order.totalNaira, reference, callbackUrl: `${config.siteUrl}/order/${order.code}` });
    } catch (e) { console.error("Paystack initialize failed:", e.message); throw new HttpError(502, "Could not start the payment. Try again."); }
    await shop.setPaymentRef(db, order.id, reference);
    res.json({ url: init.authorization_url });
  }));
  app.get("/api/orders/lookup", readLimit, wrap(async (req, res) => {
    const o = await shop.findOrderByCode(db, String(req.query.code || ""), String(req.query.email || ""));
    if (!o) throw new HttpError(404, "Order not found.");
    res.json({ order: { code: o.code, status: o.status, totalNaira: o.totalNaira } });
  }));
  app.post("/api/webhooks/paystack", wrap(async (req, res) => {
    if (!paystack || !validSignature(req.rawBody, req.headers["x-paystack-signature"], config.paystackSecret)) throw new HttpError(401, "Invalid signature.");
    const evt = req.body;
    if (evt?.event === "charge.success") {
      const ref = evt.data?.reference;
      const order = ref ? await shop.findOrderByRef(db, String(ref)) : null;
      if (order && order.status === "pending") {
        // Ask Paystack directly rather than trusting the webhook body: status, amount and currency must all match.
        const tx = await paystack.verify(ref);
        if (tx.status === "success" && tx.currency === "NGN" && tx.amount === order.totalNaira * 100) {
          try { notify(await shop.moveOrder(db, order.id, "paid"), "paid"); }
          catch (e) {
            console.error("Paid order could not be confirmed:", order.code, e.message);
            await mailer.alertOwner(`Payment received but order ${order.code} needs attention`, `Paystack reports payment for ${order.code}, but the order could not be marked paid (${e.message}). Check stock and refund or fix it by hand.`).catch(() => {});
          }
        } else console.error("Payment check mismatch for", order.code);
      }
    }
    res.json({ received: true });
  }));

  // ---- Admin
  app.post("/api/admin/login", loginLimit, wrap(async (req, res) => {
    const { email, password } = parse(loginSchema, req.body);
    const admin = (await db.query("SELECT id, email, password_hash FROM admin_user WHERE email = $1", [email])).rows[0];
    const ok = await verifyPassword(password, admin ? admin.password_hash : DUMMY);
    if (!admin || !ok) throw new HttpError(401, "Wrong email or password.");
    res.json({ token: signToken(admin, config.jwtSecret), email: admin.email });
  }));

  const admin = express.Router();
  admin.use(adminLimit);
  admin.use((req, _res, next) => {
    (async () => {
      const claims = readToken(req.headers.authorization, config.jwtSecret);
      if (!claims) throw new HttpError(401, "Please sign in.");
      const row = (await db.query("SELECT id, email FROM admin_user WHERE id = $1", [claims.sub])).rows[0];
      if (!row) throw new HttpError(401, "Please sign in.");
      req.admin = row;
    })().then(() => next(), next);
  });
  const id = (req) => parse(uuid, req.params.id);
  const productBody = (req) => parse(productSchema(imagePrefixes(config)), req.body);

  // Photos arrive as raw image bytes (not JSON). The server checks the real file type and size, then stores it in R2.
  admin.post("/uploads", express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: MAX_UPLOAD_BYTES }), wrap(async (req, res) => {
    if (!storage) throw new HttpError(503, "Photo storage is not set up yet.");
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) throw new HttpError(415, "Send a JPEG, PNG or WebP picture.");
    const url = await storage.putImage(req.body);
    if (!url) throw new HttpError(415, "That file is not a JPEG, PNG or WebP picture.");
    res.status(201).json({ url });
  }));
  admin.get("/me", (req, res) => res.json({ email: req.admin.email }));
  admin.get("/summary", wrap(async (_req, res) => res.json(await shop.summary(db))));
  admin.get("/products", wrap(async (_req, res) => res.json({ products: await shop.listProducts(db, { includeInactive: true }) })));
  admin.post("/products", wrap(async (req, res) => res.status(201).json({ product: await shop.createProduct(db, productBody(req)) })));
  admin.put("/products/:id", wrap(async (req, res) => {
    const p = await shop.updateProduct(db, id(req), productBody(req));
    if (!p) throw new HttpError(404, "Product not found.");
    res.json({ product: p });
  }));
  admin.delete("/products/:id", wrap(async (req, res) => {
    if (!(await shop.archiveProduct(db, id(req)))) throw new HttpError(404, "Product not found.");
    res.json({ ok: true });
  }));
  admin.get("/orders", wrap(async (req, res) => {
    const status = typeof req.query.status === "string" ? parse(statusSchema, { status: req.query.status }).status : undefined;
    res.json({ orders: await shop.listOrders(db, status) });
  }));
  admin.get("/orders/:id", wrap(async (req, res) => {
    const o = await shop.getOrder(db, id(req));
    if (!o) throw new HttpError(404, "Order not found.");
    res.json({ order: o });
  }));
  admin.patch("/orders/:id/status", wrap(async (req, res) => {
    const { status } = parse(statusSchema, req.body);
    const o = await shop.moveOrder(db, id(req), status);
    if (!o) throw new HttpError(404, "Order not found.");
    notify(o, status);
    res.json({ order: o });
  }));
  admin.get("/delivery-fees", wrap(async (_req, res) => res.json({ fees: await shop.deliveryFees(db) })));
  admin.put("/delivery-fees", wrap(async (req, res) => {
    await shop.saveFees(db, parse(feesSchema, req.body).fees);
    res.json({ fees: await shop.deliveryFees(db) });
  }));
  admin.get("/discount-codes", wrap(async (_req, res) => res.json({ codes: await shop.listCodes(db) })));
  admin.post("/discount-codes", wrap(async (req, res) => res.status(201).json({ code: await shop.saveCode(db, null, parse(codeSchema, req.body)) })));
  admin.put("/discount-codes/:id", wrap(async (req, res) => {
    const c = await shop.saveCode(db, id(req), parse(codeSchema, req.body));
    if (!c) throw new HttpError(404, "Code not found.");
    res.json({ code: c });
  }));
  app.use("/api/admin", admin);

  app.use("/api", (_req, _res, next) => next(new HttpError(404, "Not found.")));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid request." });
    if (err?.type === "entity.too.large") return res.status(413).json({ error: "Request too large." });
    console.error("Unhandled error:", err?.message);
    res.status(500).json({ error: "Something went wrong on our side. Try again." });
  });
  return app;
}
