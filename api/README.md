# Folumade's Store API

Express + Postgres backend for the store: products with sizes/colours/stock, orders, delivery fees, owner login.
No secret is in the code. Every setting is an environment variable (names in `.env.example`).

## Set up (all free tiers)

1. **Database (Neon).** Create a project at neon.tech, copy the connection string. It becomes `DATABASE_URL` on Render.
2. **Photos (Cloudflare R2).** In the Cloudflare dashboard: R2 Object Storage → create a bucket (e.g. `folumade-photos`). In the bucket's Settings, give it a public address (a custom domain on Cloudflare is the proper way; the `r2.dev` address works for testing). Then R2 → Manage API tokens → Create API token with **Object Read & Write** on that bucket only. Cloudflare shows the Access Key ID and Secret Access Key once; paste them straight into Render. The account ID is on the R2 overview page. (Cloudinary still works as an alternative: set the `VITE_CLOUDINARY_*` names on Vercel and `CLOUDINARY_CLOUD_NAME` on Render.)
3. **Backend (Render).** New → Web Service from this repo, with *Root Directory* `api`. Build command `npm install`, start command `node src/server.js` (it applies database migrations on start). Set these environment variables in Render:
   - `DATABASE_URL`: from Neon
   - `JWT_SECRET`: a long random string (32+ characters)
   - `ALLOWED_ORIGINS`: the store address, e.g. `https://folumade-store.vercel.app` (comma-separate several)
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` (the bucket's public address, no trailing slash): from Cloudflare
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters): the owner's login
4. On the first start the server creates the owner login from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, so no shell is needed. Set `SEED_SAMPLES` to `true` to add six sample products when the shop is empty (you can remove the variable afterwards). To change the owner password later, change `ADMIN_PASSWORD` and redeploy.
   (`npm run seed:admin` and `npm run seed:samples` still work from a shell if you have one.)

Never paste these values into chat or commit them.

## Endpoints

Public: `GET /api/products`, `GET /api/products/:slug`, `GET /api/categories`, `GET /api/delivery-fees`, `POST /api/orders`.
Admin (Bearer token from `POST /api/admin/login`): `me`, `summary`, products CRUD (delete hides), orders list/detail, `PATCH /orders/:id/status`, delivery fees `GET/PUT`.

## Rules the server enforces

- Prices and delivery fees come from the database; the browser's numbers are ignored.
- Stock is taken when an order is marked **paid** and returned if a paid order is cancelled. Marking paid fails if stock ran out.
- Order status can only move forward: pending → paid → packed → shipped → delivered (cancel before shipping).
- Login: scrypt-hashed password, 5 attempts per 15 minutes per IP and email, 8-hour token. Orders: 10 per hour per IP.
- CORS only allows `ALLOWED_ORIGINS`. Product images must come from your R2 public address (or Cloudinary account). Uploads are owner-only, limited to JPEG/PNG/WebP up to 5 MB, and the file type is checked from the file's own bytes.

## Develop

`npm test` runs the tests against an in-memory Postgres (pglite). `npm run migrate` applies migrations to `DATABASE_URL`.

## Payments, email and discount codes (built, switched on by keys)

- **Discount codes:** the owner creates them in the admin page (percent or naira off, minimum order, total uses, last day). The server applies them to the items only. A use is reserved when the order is placed and released if the order is cancelled.
- **Paystack:** nothing happens until `PAYSTACK_SECRET_KEY` is set in Render. Then checkout sends the customer to Paystack. In the Paystack dashboard (Settings → API Keys & Webhooks) set the **webhook URL** to `https://<your-render-address>/api/webhooks/paystack`. The server checks the webhook signature, asks Paystack to confirm the payment, checks amount and currency match the order, and only then marks the order paid (once, even if the webhook repeats).
- **Email (Resend):** nothing is sent until `RESEND_API_KEY` and `MAIL_FROM` (a sender on a domain verified in Resend) are set. Customers get a confirmation and a shipped email; the owner (`ADMIN_EMAIL`) gets a new-order email and an alert if a paid order cannot be confirmed (for example, stock ran out).
- `SITE_URL` must be the storefront address so customers return to the right page after paying.
- Use Paystack **test** keys first and pay with a test card before switching to live keys.
