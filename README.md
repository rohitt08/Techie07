<div align="center">
  <img src="frontend/public/assets/techie07-logo.png" alt="Techie07 Logo" width="92" />
  <h1>Techie07</h1>
  <p><strong>Zero-Leak Pay-to-Unlock Source Code &amp; Creator .ZIP Storefront</strong></p>
  <p>
    Built for online production deployment on Cloudflare Pages, Cloudflare Workers, Cloudflare R2, Cloudflare D1, Vite, TypeScript, Tailwind CSS v4, and Razorpay India.
  </p>
</div>

---

## Highlights

- **Dark Workbench UI:** Stepped graphite surfaces (`#0D0F12`, `#13161B`, `#1B1F26`), crisp `IBM Plex Sans` + `JetBrains Mono` typography, restrained `#B8F227` signal accent, interactive code-glyph hero canvas + live archive preview, and responsive coverflow showcase stage.
- **Pre-Purchase Transparency:** Locked File Tree Inspector shows exact internal folder paths, file sizes, and tech stack tags prior to checkout.
- **Zero-Leak Security Architecture:**
  - Paid `.zip` archives live exclusively inside a **private Cloudflare R2 bucket** (`₹0` egress fees) and never touch Git or `frontend/dist/`.
  - Canonical INR prices and R2 object keys are resolved server-side in [`backend/src/catalog.ts`](backend/src/catalog.ts).
  - Razorpay Checkout orders and `payment.captured` webhooks are verified using constant-time WebCrypto `HMAC-SHA256` (`crypto.subtle.timingSafeEqual`).
  - Downloads unlock via **15-minute (900s) AWS4-HMAC-SHA256 pre-signed R2 URLs** with forced `Content-Disposition: attachment`.
- **Unlocked Vault & Cross-Device Recovery:** Persists unlocked builds in `localStorage` with live countdowns, `receipt_token` re-mint recovery (capped at 5 links per order), and printable Non-GST receipts.

---

## Project Architecture

```text
Techie07/
├── frontend/                   # Public Storefront UI (Vite + TypeScript + Tailwind v4 -> Cloudflare Pages)
│   ├── public/                 # Techie07 logo, favicon, _headers (CSP/security), robots.txt, sitemap.xml
│   └── src/
│       ├── components/         # glyphStage.ts, projectVisuals.ts, icons.ts, carousel3d.ts, grid.ts, cardHelpers.ts, modals.ts
│       ├── data/catalog.ts     # Public catalog metadata & locked file trees
│       ├── lib/                # api.ts (Worker client), vaultStorage.ts
│       ├── styles/main.css     # Dark graphite ramp, tabular numbers, & accessibility tokens
│       └── main.ts             # Storefront shell, live hero preview & event wiring
│
├── backend/                    # Production Edge API & Cryptography (Cloudflare Worker + D1 + R2)
│   ├── migrations/             # D1 schema (0001_init_orders.sql)
│   ├── src/
│   │   ├── crypto/hmac.ts      # Constant-time WebCrypto HMAC-SHA256 & token generation
│   │   ├── storage/r2Sign.ts   # AWS4-HMAC-SHA256 15-min R2 pre-signed URL generator
│   │   ├── catalog.ts          # Authoritative INR prices (paise) & private R2 keys
│   │   └── index.ts            # Edge API router (/api/catalog, /create-order, /verify-payment, /webhooks/razorpay, /recover-download)
│   ├── test/security.test.ts   # Cloudflare Workers runtime security test suite
│   └── wrangler.jsonc          # D1 & R2 bindings (secrets stored only via `wrangler secret put`)
│
├── upload-zips/                # Gitignored folder where you stage .zip files before uploading to R2
└── docs/                       # Architecture & 6-phase cloud deployment guides
```

Detailed references:
- [Readable Architecture & Editing Map](docs/ARCHITECTURE.md)
- [6-Phase Production Setup Guide](docs/6_PHASE_GUIDE.md)
- [Archive Staging Guide](upload-zips/README.md)

---

## Cloud Deployment Quickstart

```bash
# 1. Install dependencies
npm --prefix frontend install
npm --prefix backend install

# 2. Verify types, security tests & frontend build
npm run typecheck
npm run test
npm run build

# 3. Upload private .zip to Cloudflare R2 & deploy backend + secrets
cd backend
npx wrangler r2 object put "techie07-private-archives/archives/<filename>.zip" --file="../upload-zips/<filename>.zip" --remote
npm run db:migrate:remote
npm run deploy
npx wrangler secret put R2_ACCOUNT_ID
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
npx wrangler secret put RAZORPAY_KEY_ID
npx wrangler secret put RAZORPAY_KEY_SECRET
npx wrangler secret put RAZORPAY_WEBHOOK_SECRET

# 4. Build & deploy frontend to Cloudflare Pages
# (Create frontend/.env.production with VITE_API_BASE_URL=https://<your-worker-url>)
cd ..
npm run deploy:frontend
```

---

## License

Released under the [MIT License](LICENSE).
