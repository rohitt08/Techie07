<div align="center">
  <img src="frontend/public/assets/techie07-logo.png" alt="Techie07 Logo" width="92" />
  <h1>Techie07</h1>
  <p><strong>Zero-Leak Pay-to-Unlock Source Code &amp; Creator .ZIP Storefront</strong></p>
  <p>
    Built with Cloudflare Pages, Cloudflare Workers, Cloudflare R2, Cloudflare D1, Vite, TypeScript, Tailwind CSS v4, Three.js, and Razorpay India (UPI / Cards / Netbanking).
  </p>
</div>

---

## Highlights

- **Dark Creator Editorial UI:** `#050606` Midnight Black, `#F5F3EF` Frost White, `#C8FF00` Neon Lime, iOS 27 smoked glassmorphism, interactive Three.js 3D hero mascot, and 3D Coverflow showcase stage.
- **Pre-Purchase Transparency:** Locked File Tree Inspector shows exact internal folder paths, file sizes, and tech stack tags prior to checkout.
- **Zero-Leak Security Architecture:**
  - Paid `.zip` archives live exclusively inside a **private Cloudflare R2 bucket** (`₹0` egress fees) and never touch Git or `frontend/dist/`.
  - Canonical INR prices and R2 object keys are resolved server-side in [`backend/src/catalog.ts`](backend/src/catalog.ts).
  - Payment callbacks and `payment.captured` webhooks are verified using constant-time WebCrypto `HMAC-SHA256` (`crypto.subtle.timingSafeEqual`).
  - Downloads unlock via **15-minute (900s) AWS4-HMAC-SHA256 pre-signed R2 URLs** with forced `Content-Disposition: attachment`.
- **Unlocked Vault & Cross-Device Recovery:** Persists unlocked builds in `localStorage` with live countdowns, `receipt_token` re-mint recovery (capped at 5 links per order), and printable Non-GST receipts.
- **₹0 Fixed Monthly Hosting:** Runs within Cloudflare Pages, Workers, D1, and R2 free tiers plus Razorpay's pay-per-sale pricing.

---

## Project Architecture

```text
Techie07/
├── frontend/                   # Public Storefront UI (Vite + TypeScript + Tailwind v4 + Three.js -> Cloudflare Pages)
│   ├── public/                 # Techie07 logo, favicon, robots.txt, sitemap.xml
│   └── src/
│       ├── components/         # mascot3d.ts, carousel3d.ts, grid.ts, cardHelpers.ts, modals.ts
│       ├── data/catalog.ts     # Public catalog metadata & locked file trees
│       ├── lib/                # api.ts (Worker client), vaultStorage.ts
│       ├── styles/main.css     # Midnight Black + Neon Lime + iOS 27 glass tokens
│       └── main.ts             # Storefront shell & DOM mounting
│
├── backend/                    # Edge API & Cryptography (Cloudflare Worker + D1 + R2)
│   ├── migrations/             # D1 schema (0001_init_orders.sql)
│   ├── src/
│   │   ├── crypto/hmac.ts      # Constant-time WebCrypto HMAC-SHA256 & signed tokens
│   │   ├── storage/r2Sign.ts   # AWS4-HMAC-SHA256 15-min R2 pre-signed URL generator
│   │   ├── catalog.ts          # Authoritative INR prices (paise) & private R2 keys
│   │   └── index.ts            # API router (/api/catalog, /create-order, /verify-payment, /webhooks/razorpay, /recover-download)
│   ├── test/security.test.ts   # Cloudflare Workers runtime security & tamper test suite
│   ├── wrangler.jsonc          # D1 & R2 bindings (secrets stored only via `wrangler secret put`)
│   └── .dev.vars.example       # Local environment template
│
├── upload-zips/                # Gitignored folder where you place .zip files before uploading to R2
├── scripts/                    # Local automation (prepare-archives, seed-local, dev-runner)
└── docs/                       # Architecture & 6-phase setup guides
```

Detailed references:
- [Readable Architecture & Editing Map](docs/ARCHITECTURE.md)
- [6-Phase Build & Production Setup Guide](docs/6_PHASE_GUIDE.md)
- [Archive Staging Guide](upload-zips/README.md)

---

## Quick Local Start

```bash
# 1. Install dependencies
npm --prefix frontend install
npm --prefix backend install

# 2. (Optional) Generate starter sample .zip archives into upload-zips/
npm run prepare-archives

# 3. Migrate local D1 database & upload upload-zips/*.zip into local R2
npm run seed:local

# 4. Run frontend (http://127.0.0.1:5173) + backend (http://127.0.0.1:8787)
npm run dev
```

### Verification Commands

```bash
npm run typecheck   # TypeScript checks for frontend + backend
npm run test        # Security & integration tests inside Cloudflare workerd runtime
npm run build       # Production Vite bundle in frontend/dist/
```

---

## SEO & Search Indexing Setup

- Meta tags, Open Graph cards, canonical tag, and Schema.org `application/ld+json` structured data are configured in [`frontend/index.html`](frontend/index.html).
- Crawler directives and sitemap live in [`frontend/public/robots.txt`](frontend/public/robots.txt) and [`frontend/public/sitemap.xml`](frontend/public/sitemap.xml).
- When connecting a custom domain (for example `https://techie07.in`), update the canonical URL and sitemap `<loc>` URL before running `npm run build`, then submit `sitemap.xml` in Google Search Console.

---

## License

Released under the [MIT License](LICENSE).
