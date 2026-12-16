# Folumade's Store

One repository, two apps:

- `storefront/` — the shop website and admin page (React, Vite, Tailwind). Deploy on **Vercel** with *Root Directory* set to `storefront`.
- `api/` — the backend (Express, Postgres). Deploy on **Render** with *Root Directory* set to `api`.

Setup steps, environment variable names and test commands are in `api/README.md` and `storefront/README.md`.
No secret keys are stored in this repository; they are set only in Render and Vercel.
