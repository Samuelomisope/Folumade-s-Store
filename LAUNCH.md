# Launch checklist

Do these in order. Environment variable values are set only in Render and Vercel, never in chat or in the code.

## 1. Deploy (free addresses first)
1. Neon database, Render backend (root `api`), Vercel storefront (root `storefront`). Steps in `api/README.md`.
2. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and (once) `SEED_SAMPLES=true` in Render; the server creates the owner login and samples on start.
3. Vercel variables: `VITE_API_URL` (Render address), `VITE_SITE_URL` (the Vercel address for now), `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, and when known `VITE_WHATSAPP` (digits with 234, e.g. 2348012345678), `VITE_INSTAGRAM`, `VITE_CONTACT_EMAIL`. Redeploy after changing any of them.
4. Render variables: `ALLOWED_ORIGINS` and `SITE_URL` must both be the storefront address exactly (no trailing slash).

## 2. Fill the shop
- Sign in at `/admin`, replace the six samples with real products and photos (or edit the samples).
- Check delivery fees for every state.
- Make a discount code to test with.

## 3. Test like a customer (on your own phone, on mobile data and Wi-Fi)
- Browse, pick a size and colour, add to cart, place an order to your own address.
- Check the order appears in `/admin`, and that the order status buttons work.
- With Paystack **test** keys and a test card: pay, return to the site, see "Payment received", see stock go down, and confirm the emails arrive (check spam).
- Try a sold-out item and an invalid discount code.

## 4. Payments and email go live
- Paystack: client creates the account, completes business verification, then sets the live secret key in Render (`PAYSTACK_SECRET_KEY`). Webhook URL: `https://<render-address>/api/webhooks/paystack`.
- Resend: verify the sending domain, then set `RESEND_API_KEY` and `MAIL_FROM` in Render.
- Make one small real payment and confirm everything, then refund it from Paystack.

## 5. Custom domain
1. Buy the domain (a `.com` or `.com.ng`) from a registrar the client trusts.
2. Vercel → Project → Settings → Domains → add it, and add the DNS records Vercel shows at the registrar.
3. Update `VITE_SITE_URL` (Vercel) and `ALLOWED_ORIGINS` + `SITE_URL` (Render) to the new address and redeploy both.
4. Add the sending domain in Resend if emails should come from it.

## 6. Be found
- Google Search Console: add the site, then submit `https://<domain>/sitemap.xml` (it lists the shop and every visible product as of the last deploy; redeploy after adding many products).
- Share the link in WhatsApp and Instagram to check the preview card looks right (it shows the shop name and a green FM card; products share the same card).

## Things to know
- **Free hosting sleeps.** A free Render service goes to sleep after a quiet period, so the first visit can take up to about a minute. A free uptime monitor that pings `https://<render-address>/health` every 10 minutes keeps it awake; a paid plan removes the problem. Check the current free-tier limits before launch, as they change.
- **Backups.** Confirm what backup and restore the database plan includes before real orders arrive.
- **Policies.** Add delivery times, returns and a privacy notice written by the shop owner. The site does not invent them.
- **Stock** is reduced when an order is marked paid, not when it is placed.
- **Security.** Turn on two-step sign-in for GitHub, Render, Vercel, Neon, Cloudinary, Paystack and the email account. Use a long unique admin password.
