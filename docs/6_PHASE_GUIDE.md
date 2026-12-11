# Techie07 — 6-Phase Build & Production Setup Guide

This guide covers all **6 phases** of **Techie07**—both how each layer works and the exact setup commands for local testing and live Cloudflare + Razorpay deployment.

---

## Phase 1: Brand Identity, Repo Hygiene & Folder Structure
**Goal:** Enforce zero-leak Git rules before any archive or secret exists, integrate the **Techie07** logo, and organize the workspace into **`frontend/`**, **`backend/`**, and **`upload-zips/`**.

- **Zero-Leak Exclusions:** [.gitignore](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/.gitignore) blocks `*.zip`, `upload-zips/*`, `backend/.dev.vars`, and `.env*`.
- **Brand Assets:** Transparent logo and favicon live in [techie07-logo.png](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/public/assets/techie07-logo.png) and [favicon.png](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/public/favicon.png).
- **Cloud Accounts (Live Setup):**
  1. Create a free Cloudflare account, enable **R2**, create private bucket `techie07-private-archives` (Public Access **OFF**), and create an **Object Read** R2 API token (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`).
  2. Sign up on **Razorpay India** (Individual/Freelancer KYC), enable UPI/Cards/Netbanking, and generate `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET`.

## Phase 2: Design System, Hero Stage & 3D Mascot
**Goal:** Build the `#050606` Midnight Black, `#F5F3EF` Frost White, `#C8FF00` Neon Lime, and iOS 27 smoked glassmorphism interface.

- **Styles & Glass Tokens:** [main.css](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/styles/main.css) defines `backdrop-filter: blur(28px) saturate(180%)`, glowing horizon domes, and `@media (prefers-reduced-motion: reduce)` support.
- **Navbar & Hero:** [main.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/main.ts) renders the floating **Techie07** header, `Anton` two-tone `PROJECTS` display headline, editorial flanks, and **Unlocked Vault** badge.
- **3D WebGL Mascot:** [mascot3d.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/mascot3d.ts) drives the interactive Three.js mascot with pointer tracking and SVG fallback.

## Phase 3: 3D Coverflow Stage, Project Grid & Locked File Tree Inspector
**Goal:** Let buyers inspect projects in 3D, filter by stack/keyword, and verify internal archive contents before paying.

- **3D Archive Stage:** [carousel3d.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/carousel3d.ts) provides a `1400px` 3D Coverflow carousel with pointer drag, click-to-focus, and Left/Right arrow navigation.
- **Catalog & Filters:** [grid.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/grid.ts) and [frontend/src/data/catalog.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/data/catalog.ts) power category chips and live keyword search.
- **Locked File Tree Inspector:** [modals.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/modals.ts) displays internal archive paths, sizes, and `LOCKED`/`UNLOCKED` status badges before checkout.

## Phase 4: Cloudflare Edge Backend, D1 Ledger & Zero-Leak Cryptography
**Goal:** Enforce canonical INR pricing, constant-time HMAC-SHA256 verification, and 15-minute R2 pre-signed URLs inside `backend/`.

- **D1 Schema:** [0001_init_orders.sql](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/migrations/0001_init_orders.sql) creates `orders` (`receipt_token`, `download_count`, `max_downloads = 5`) and `webhook_events` idempotency tracking.
- **Server Allowlist:** [backend/src/catalog.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/src/catalog.ts) resolves canonical INR paise prices and private `r2ObjectKey` paths on the server.
- **Cryptography & R2 Pre-Signing:** [hmac.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/src/crypto/hmac.ts) uses SHA-256 + `crypto.subtle.timingSafeEqual`; [r2Sign.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/src/storage/r2Sign.ts) generates AWS4-HMAC-SHA256 900s pre-signed URLs with forced `attachment` disposition headers.
- **Local vs. Production D1 Setup:**
  ```bash
  # Local D1 migration
  npm --prefix backend run db:migrate:local

  # Production D1 setup
  cd backend
  npx wrangler d1 create techie07_orders
  # Paste the returned database_id into backend/wrangler.jsonc
  npm run cf-typegen
  npm run db:migrate:remote
  ```

## Phase 5: Archive Preparation, Checkout Wiring, Vault & Receipt Recovery
**Goal:** Stage clean `.zip` files in `upload-zips/`, wire checkout to `backend/`, persist unlocks, and support cross-device recovery + printable receipts.

- **Prepare & Seed Local Archives:**
  ```bash
  # Optional: generate starter .zip bundles into upload-zips/
  npm run prepare-archives

  # Apply local D1 migrations + upload upload-zips/*.zip to local R2
  npm run seed:local

  # Launch frontend (5173) + backend (8787) together
  npm run dev
  ```
- **Checkout & Vault:** [api.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/lib/api.ts), [vaultStorage.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/lib/vaultStorage.ts), and [modals.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/modals.ts) integrate Razorpay Checkout (`checkout.razorpay.com/v1/checkout.js` with `#C8FF00` theme), `localStorage` Vault persistence with live `15:00` TTL timers, cross-device `receipt_token` recovery (`POST /api/recover-download`), and printable **Non-GST Payment Receipts**.
- **Upload Production `.zip`s to Live R2:**
  ```bash
  cd backend
  npx wrangler r2 object put "techie07-private-archives/archives/<filename>.zip" --file="../upload-zips/<filename>.zip" --remote
  ```

## Phase 6: Security Testing & Production Deployment
**Goal:** Prove zero-leak security inside `workerd` and deploy `backend/` + `frontend/`.

1. **Verify TypeScript, Security Suite & Production Build:**
   ```bash
   npm run typecheck
   npm run test
   npm run build
   ```
   [security.test.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/test/security.test.ts) validates price-tamper immunity, `401` signature tamper rejection, R2 `.zip` streaming with `attachment` headers, `5`-download cap (`429`), webhook idempotency, AWS4 R2 URL generation, and expired token rejection (`403`).
2. **Bind Production Secrets & Deploy Backend:**
   ```bash
   cd backend
   npx wrangler secret put RAZORPAY_KEY_ID
   npx wrangler secret put RAZORPAY_KEY_SECRET
   npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
   npx wrangler secret put R2_ACCOUNT_ID
   npx wrangler secret put R2_ACCESS_KEY_ID
   npx wrangler secret put R2_SECRET_ACCESS_KEY
   npm run deploy
   ```
   Configure Razorpay Dashboard → *Webhooks* (`payment.captured`) to `https://<your-worker-url>/api/webhooks/razorpay` and trim localhost URLs from `ALLOWED_ORIGINS` in [wrangler.jsonc](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/wrangler.jsonc).
3. **Deploy Frontend to Cloudflare Pages:**
   ```bash
   # Set VITE_API_BASE_URL=https://<your-worker-url> in frontend/.env.production (gitignored)
   npm run build
   npx wrangler pages deploy frontend/dist --project-name=techie07
   ```
