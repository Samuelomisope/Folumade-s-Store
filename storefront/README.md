# Folumade's Store

Storefront for Folumade's Store: React, Vite, Tailwind and Motion. Phase 1 of 4 (design and storefront).

```
npm install
npm run dev      # http://localhost:5173
npm test         # cart, checkout form and catalogue rules
npm run build
```

## Where things are
- `src/data/products.js`: the six sample products. Phase 2 replaces this file with the admin page's database. Add `image: "https://..."` to a product to show a real photo instead of the drawn placeholder.
- `src/data/site.js`: shop WhatsApp number, Instagram handle and email. Links stay hidden until they are filled in.
- `src/index.css`: the two colours (cream and deep green) and the two fonts (Bodoni Moda, Instrument Sans).
- `src/cart/`: cart rules and checkout form checks, with tests.

## Not built yet
Payments, orders, stock, the admin page and delivery fees by state (Phases 2 and 3). The checkout page checks the customer's details but cannot take payment.


## Connecting to the backend (Phase 2)

Set these in Vercel → Project → Settings → Environment Variables, then redeploy:

- `VITE_API_URL`: the Render backend address (no trailing slash). Without it the site shows the six sample products and checkout only checks details.
- `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET`: for photo uploads in the admin page (the preset must be *unsigned*).

The owner signs in at `/admin` with the email and password set on the backend. Until payments are added, placing an order creates a "waiting for payment" order that the owner sees in the admin page.
