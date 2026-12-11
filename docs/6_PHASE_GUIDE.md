# Techie07 — 6-Phase Production Setup Guide

This guide covers all **6 phases** of **Techie07** for live online deployment on **Cloudflare Pages + Workers + D1 + Private R2 + Razorpay India**.

---

## Phase 1: Brand Identity, Repo Hygiene & Cloud Accounts
- **Zero-Leak Exclusions:** [.gitignore](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/.gitignore) blocks `*.zip`, `upload-zips/*`, and `frontend/.env.*`.
- **Brand Assets:** Transparent logo and favicon live in [techie07-logo.png](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/public/assets/techie07-logo.png) and [favicon.png](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/public/favicon.png).
- **Cloud Accounts:**
  1. **Cloudflare R2:** Create private bucket `techie07-private-archives` (Public Access **Disabled**) and generate an **Object Read only** API token (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`).
  2. **Razorpay India:** Complete KYC, activate UPI/Cards/Netbanking, and generate `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET`.

## Phase 2: Design System, Hero Stage & 3D Mascot
- **Styles & Glass Tokens:** [main.css](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/styles/main.css) defines `#050606` Midnight Black, `#F5F3EF` Frost White, `#C8FF00` Neon Lime, iOS 27 smoked glassmorphism, and `@media (prefers-reduced-motion: reduce)` support.
- **Navbar, Hero & 3D Mascot:** [main.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/main.ts) and [mascot3d.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/mascot3d.ts).

## Phase 3: 3D Coverflow Stage, Project Grid & Locked File Tree Inspector
- **3D Archive Stage:** [carousel3d.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/carousel3d.ts).
- **Catalog & Filters:** [grid.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/grid.ts) and [frontend/src/data/catalog.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/data/catalog.ts).
- **Locked File Tree Inspector:** [modals.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/modals.ts).

## Phase 4: Cloudflare Edge Backend, D1 Ledger & Zero-Leak Cryptography
- **D1 Schema:** [0001_init_orders.sql](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/migrations/0001_init_orders.sql).
- **Server Allowlist:** [backend/src/catalog.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/src/catalog.ts).
- **Cryptography & R2 Pre-Signing:** [hmac.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/src/crypto/hmac.ts) + [r2Sign.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/src/storage/r2Sign.ts).
- **Production D1 Setup:**
  ```bash
  cd backend
  npx wrangler d1 create techie07_orders
  # Paste database_id into backend/wrangler.jsonc
  npm run cf-typegen
  npm run db:migrate:remote
  ```

## Phase 5: Upload `.zip`s to Private R2 & Wire Live Razorpay Checkout
1. **Upload `.zip` Archives from `upload-zips/` to Live R2:**
   ```bash
   cd backend
   npx wrangler r2 object put "techie07-private-archives/archives/<filename>.zip" --file="../upload-zips/<filename>.zip" --remote
   ```
2. **Checkout & Recovery:** [api.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/lib/api.ts), [vaultStorage.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/lib/vaultStorage.ts), and [modals.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/components/modals.ts) integrate live Razorpay Checkout, persistent `localStorage` Vault with `15:00` TTL countdowns, `receipt_token` cross-device recovery, and printable receipts.

## Phase 6: Security Testing & Production Deployment
1. **Run Typechecks, Security Suite & Build:**
   ```bash
   npm run typecheck
   npm run test
   npm run build
   ```
2. **Deploy Backend & Bind All 6 Production Secrets:**
   ```bash
   cd backend
   npm run deploy
   npx wrangler secret put R2_ACCOUNT_ID
   npx wrangler secret put R2_ACCESS_KEY_ID
   npx wrangler secret put R2_SECRET_ACCESS_KEY
   npx wrangler secret put RAZORPAY_KEY_ID
   npx wrangler secret put RAZORPAY_KEY_SECRET
   npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
   ```
   Point Razorpay Dashboard → *Webhooks* (`payment.captured`) to `https://<your-worker-url>/api/webhooks/razorpay`.
3. **Deploy Frontend to Cloudflare Pages:**
   - Create `frontend/.env.production` (gitignored) with `VITE_API_BASE_URL=https://<your-worker-url>`.
   - Update `ALLOWED_ORIGINS` in [wrangler.jsonc](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/wrangler.jsonc) if using a custom domain.
   - Run:
     ```bash
     npm run deploy:frontend
     ```
