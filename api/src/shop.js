// Database work for the catalogue and orders. All money is whole naira.
import { HttpError, priceOrder, canMove, orderCode, slugify, checkCustomer, checkLines, computeDiscount, cleanCode } from "./rules.js";

const productSelect = `
  SELECT p.id, p.slug, p.name, p.blurb, p.details, c.id AS category, p.price_naira, p.images, p.is_new, p.active,
         COALESCE(json_agg(json_build_object('id', v.id, 'size', v.size, 'color', v.color, 'stock', v.stock) ORDER BY v.id) FILTER (WHERE v.id IS NOT NULL), '[]') AS variants
  FROM product p JOIN category c ON c.id = p.category_id LEFT JOIN variant v ON v.product_id = p.id`;

const shape = (r) => ({ id: r.id, slug: r.slug, name: r.name, blurb: r.blurb, details: r.details, category: r.category, priceNaira: r.price_naira, images: r.images, isNew: r.is_new, active: r.active, variants: r.variants });

export async function listProducts(db, { category, includeInactive } = {}) {
  const where = [], params = [];
  if (!includeInactive) where.push("p.active");
  if (category) { params.push(category); where.push(`c.id = $${params.length}`); }
  const { rows } = await db.query(`${productSelect} ${where.length ? "WHERE " + where.join(" AND ") : ""} GROUP BY p.id, c.id ORDER BY p.created_at DESC, p.id DESC`, params);
  return rows.map(shape);
}

export async function getProduct(db, key, { includeInactive } = {}) {
  const { rows } = await db.query(`${productSelect} WHERE (p.slug = $1 OR p.id::text = $1) ${includeInactive ? "" : "AND p.active"} GROUP BY p.id, c.id`, [String(key)]);
  return rows[0] ? shape(rows[0]) : null;
}

export async function listCategories(db) {
  return (await db.query("SELECT id AS slug, label AS name FROM category ORDER BY sort")).rows;
}

export async function deliveryFees(db) {
  return (await db.query("SELECT state, fee_naira FROM delivery_zone ORDER BY state")).rows.map((r) => ({ state: r.state, feeNaira: r.fee_naira }));
}

export async function saveFees(db, fees) {
  await db.tx(async (c) => {
    for (const f of fees) await c.query("INSERT INTO delivery_zone (state, fee_naira) VALUES ($1,$2) ON CONFLICT (state) DO UPDATE SET fee_naira = EXCLUDED.fee_naira", [f.state, f.feeNaira]);
  });
}

async function categoryId(c, slug) {
  const r = await c.query("SELECT id FROM category WHERE id = $1", [slug]);
  if (!r.rows[0]) throw new HttpError(400, "category: unknown category");
  return r.rows[0].id;
}

async function uniqueSlug(c, name, ignoreId) {
  const base = slugify(name);
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const r = await c.query("SELECT id FROM product WHERE slug = $1 AND ($2::uuid IS NULL OR id <> $2)", [slug, ignoreId ?? null]);
    if (!r.rows.length) return slug;
  }
  throw new HttpError(409, "Could not make a unique link for this product name.");
}

export async function createProduct(db, d) {
  const id = await db.tx(async (c) => {
    const cat = await categoryId(c, d.category);
    const slug = await uniqueSlug(c, d.name);
    const r = await c.query("INSERT INTO product (slug,name,blurb,details,category_id,price_naira,images,is_new,active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id", [slug, d.name, d.blurb, d.details, cat, d.priceNaira, d.images, d.isNew, d.active]);
    for (const v of d.variants) await c.query("INSERT INTO variant (product_id,size,color,stock) VALUES ($1,$2,$3,$4)", [r.rows[0].id, v.size, v.color, v.stock]);
    return r.rows[0].id;
  });
  return getProduct(db, id, { includeInactive: true });
}

export async function updateProduct(db, id, d) {
  const found = await db.tx(async (c) => {
    const cur = await c.query("SELECT id, name, slug FROM product WHERE id = $1 FOR UPDATE", [id]);
    if (!cur.rows[0]) return false;
    const cat = await categoryId(c, d.category);
    const slug = cur.rows[0].name === d.name ? cur.rows[0].slug : await uniqueSlug(c, d.name, id);
    await c.query("UPDATE product SET slug=$2,name=$3,blurb=$4,details=$5,category_id=$6,price_naira=$7,images=$8,is_new=$9,active=$10,updated_at=now() WHERE id=$1", [id, slug, d.name, d.blurb, d.details, cat, d.priceNaira, d.images, d.isNew, d.active]);
    // Variants: update stock for existing size/colour, add new ones, remove ones no longer listed (order history keeps its own copy of the details).
    const existing = (await c.query("SELECT id, size, color FROM variant WHERE product_id = $1", [id])).rows;
    const key = (s, col) => `${s}|${col}`.toLowerCase();
    const keep = new Set();
    for (const v of d.variants) {
      const hit = existing.find((e) => key(e.size, e.color) === key(v.size, v.color));
      if (hit) { keep.add(hit.id); await c.query("UPDATE variant SET size=$2,color=$3,stock=$4 WHERE id=$1", [hit.id, v.size, v.color, v.stock]); }
      else await c.query("INSERT INTO variant (product_id,size,color,stock) VALUES ($1,$2,$3,$4)", [id, v.size, v.color, v.stock]);
    }
    for (const e of existing) if (!keep.has(e.id)) await c.query("DELETE FROM variant WHERE id = $1", [e.id]);
    return true;
  });
  return found ? getProduct(db, id, { includeInactive: true }) : null;
}

/** "Delete" hides the product from the shop but keeps it for old orders. */
export async function archiveProduct(db, id) {
  const r = await db.query("UPDATE product SET active = false, updated_at = now() WHERE id = $1 RETURNING id", [id]);
  return r.rows.length > 0;
}

/** Prices a cart from the database: items, discount, delivery. Used for both the checkout preview and the real order. */
async function priceCart(c, body, { needCustomer }) {
  const customer = needCustomer ? checkCustomer(body) : null;
  const state = needCustomer ? customer.state : body.state;
  const lines = checkLines(body.items);
  const found = new Map();
  for (const l of lines) {
    const p = await c.query("SELECT id, name, price_naira, active FROM product WHERE (slug = $1 OR id::text = $1)", [l.productId]);
    if (!p.rows[0]) continue;
    const v = await c.query("SELECT id, stock FROM variant WHERE product_id = $1 AND lower(size) = lower($2) AND lower(color) = lower($3)", [p.rows[0].id, l.size, l.color]);
    if (v.rows[0]) found.set(`${l.productId}|${l.size}|${l.color}`, { product: p.rows[0], variant: v.rows[0] });
  }
  let fee = 0;
  if (state) {
    const row = (await c.query("SELECT fee_naira FROM delivery_zone WHERE state = $1", [state])).rows[0];
    if (!row) throw new HttpError(400, "We cannot deliver to that state yet.");
    fee = row.fee_naira;
  }
  const priced = priceOrder(lines, found, fee);
  const code = cleanCode(body.discountCode);
  let discount = 0, codeRow = null;
  if (code) {
    codeRow = (await c.query("SELECT * FROM discount_code WHERE code = $1", [code])).rows[0];
    discount = computeDiscount(codeRow, priced.subtotal);
  }
  return { customer, priced, discount, codeRow, total: priced.subtotal - discount + priced.delivery };
}

export async function quoteOrder(db, body) {
  const q = await db.tx((c) => priceCart(c, body, { needCustomer: false }));
  return { subtotalNaira: q.priced.subtotal, discountNaira: q.discount, deliveryNaira: q.priced.delivery, totalNaira: q.total, discountCode: q.codeRow?.code || null };
}

export async function createOrder(db, body) {
  return db.tx(async (c) => {
    const { customer, priced, discount, codeRow, total } = await priceCart(c, body, { needCustomer: true });
    if (codeRow) {
      // Reserve the use now, so two customers cannot both take the last use of a code.
      const r = await c.query("UPDATE discount_code SET used_count = used_count + 1 WHERE id = $1 AND (max_uses IS NULL OR used_count < max_uses) RETURNING id", [codeRow.id]);
      if (!r.rows.length) throw new HttpError(400, "That discount code has been fully used.");
    }
    let order;
    for (let i = 0; i < 5 && !order; i++) {
      const code = orderCode();
      if ((await c.query("SELECT 1 FROM customer_order WHERE code = $1", [code])).rows.length) continue;
      order = (await c.query(
        "INSERT INTO customer_order (code,status,name,email,phone,address,city,state,note,subtotal_naira,delivery_naira,total_naira,discount_code,discount_naira) VALUES ($1,'pending',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id, code",
        [code, customer.name, customer.email, customer.phone, customer.address, customer.city, customer.state, customer.note, priced.subtotal, priced.delivery, total, codeRow?.code ?? null, discount],
      )).rows[0];
    }
    if (!order) throw new HttpError(500, "Could not create the order. Try again.");
    for (const it of priced.items) await c.query("INSERT INTO order_item (order_id,product_id,variant_id,name,size,color,unit_price_naira,qty) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [order.id, it.productId, it.variantId, it.name, it.size, it.color, it.unit, it.qty]);
    return { code: order.code, subtotalNaira: priced.subtotal, discountNaira: discount, deliveryNaira: priced.delivery, totalNaira: total, status: "pending" };
  });
}

const orderShape = (o, items) => ({
  id: o.id, code: o.code, status: o.status, name: o.name, email: o.email, phone: o.phone, address: o.address, city: o.city, state: o.state, note: o.note,
  subtotalNaira: o.subtotal_naira, discountNaira: o.discount_naira, discountCode: o.discount_code, deliveryNaira: o.delivery_naira, totalNaira: o.total_naira, createdAt: o.created_at, paidAt: o.paid_at,
  ...(items ? { items: items.map((i) => ({ name: i.name, size: i.size, color: i.color, unitPriceNaira: i.unit_price_naira, qty: i.qty })) } : {}),
});

export async function listOrders(db, status) {
  const r = await db.query(`SELECT * FROM customer_order ${status ? "WHERE status = $1" : ""} ORDER BY created_at DESC, id DESC LIMIT 200`, status ? [status] : []);
  return r.rows.map((o) => orderShape(o));
}

export async function getOrder(db, id) {
  const o = (await db.query("SELECT * FROM customer_order WHERE id = $1", [id])).rows[0];
  if (!o) return null;
  const items = (await db.query("SELECT * FROM order_item WHERE order_id = $1 ORDER BY id", [id])).rows;
  return orderShape(o, items);
}

/** Moves an order along its allowed path. Stock is taken when it becomes paid and put back if a paid order is cancelled. */
export async function moveOrder(db, id, to) {
  const done = await db.tx(async (c) => {
    const o = (await c.query("SELECT id, status, stock_taken FROM customer_order WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!o) return null;
    if (!canMove(o.status, to)) throw new HttpError(409, `An order that is ${o.status} cannot be changed to ${to}.`);
    const items = (await c.query("SELECT variant_id, qty, name FROM order_item WHERE order_id = $1", [id])).rows;
    if (to === "paid" && !o.stock_taken) {
      for (const it of items) {
        if (!it.variant_id) throw new HttpError(409, `${it.name} no longer exists, so this order cannot be marked paid.`);
        const r = await c.query("UPDATE variant SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING id", [it.variant_id, it.qty]);
        if (!r.rows.length) throw new HttpError(409, `Not enough stock left for ${it.name}.`);
      }
      await c.query("UPDATE customer_order SET stock_taken = true, paid_at = now() WHERE id = $1", [id]);
    }
    if (to === "cancelled" && o.stock_taken) {
      for (const it of items) if (it.variant_id) await c.query("UPDATE variant SET stock = stock + $2 WHERE id = $1", [it.variant_id, it.qty]);
      await c.query("UPDATE customer_order SET stock_taken = false WHERE id = $1", [id]);
    }
    if (to === "cancelled") await c.query("UPDATE discount_code SET used_count = GREATEST(used_count - 1, 0) WHERE code = (SELECT discount_code FROM customer_order WHERE id = $1)", [id]);
    await c.query("UPDATE customer_order SET status = $2 WHERE id = $1", [id, to]);
    return true;
  });
  return done ? getOrder(db, id) : null;
}

/** Finds an order by its code. The email must match, so codes alone do not reveal anyone's order. */
export async function findOrderByCode(db, code, email) {
  const o = (await db.query("SELECT id, email FROM customer_order WHERE code = $1", [String(code).toUpperCase()])).rows[0];
  if (!o || o.email !== String(email || "").trim().toLowerCase()) return null;
  return getOrder(db, o.id);
}

export async function setPaymentRef(db, id, ref) {
  await db.query("UPDATE customer_order SET payment_ref = $2 WHERE id = $1", [id, ref]);
}

export async function findOrderByRef(db, ref) {
  const o = (await db.query("SELECT id FROM customer_order WHERE payment_ref = $1", [ref])).rows[0];
  return o ? getOrder(db, o.id) : null;
}

export async function summary(db) {
  const counts = (await db.query("SELECT status, count(*)::int AS n FROM customer_order GROUP BY status")).rows;
  const revenue = (await db.query("SELECT COALESCE(sum(total_naira),0)::bigint AS t FROM customer_order WHERE stock_taken OR status IN ('shipped','delivered')")).rows[0].t;
  const low = (await db.query("SELECT p.name, v.size, v.color, v.stock FROM variant v JOIN product p ON p.id = v.product_id WHERE p.active AND v.stock <= 2 ORDER BY v.stock, p.name LIMIT 20")).rows;
  return { counts: Object.fromEntries(counts.map((r) => [r.status, r.n])), paidRevenueNaira: Number(revenue), lowStock: low };
}

const codeShape = (r) => ({ id: r.id, code: r.code, kind: r.kind, value: r.value, minSubtotalNaira: r.min_subtotal, maxUses: r.max_uses, usedCount: r.used_count, expiresAt: r.expires_at, active: r.active });

export async function listCodes(db) {
  return (await db.query("SELECT * FROM discount_code ORDER BY created_at DESC")).rows.map(codeShape);
}

export async function saveCode(db, id, d) {
  const code = cleanCode(d.code);
  if (code.length < 3) throw new HttpError(400, "code: use at least 3 letters or numbers.");
  const vals = [code, d.kind, d.value, d.minSubtotalNaira, d.maxUses ?? null, d.expiresAt ?? null, d.active];
  try {
    const r = id
      ? await db.query("UPDATE discount_code SET code=$2,kind=$3,value=$4,min_subtotal=$5,max_uses=$6,expires_at=$7,active=$8 WHERE id=$1 RETURNING *", [id, ...vals])
      : await db.query("INSERT INTO discount_code (code,kind,value,min_subtotal,max_uses,expires_at,active) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *", vals);
    return r.rows[0] ? codeShape(r.rows[0]) : null;
  } catch (e) {
    if (String(e.message).includes("unique") || String(e.message).includes("duplicate")) throw new HttpError(409, "A code with that name already exists.");
    throw e;
  }
}
