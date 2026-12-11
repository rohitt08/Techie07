# Techie07 — Readable Architecture Guide

**Techie07** is split into three clear top-level areas (**`frontend/`**, **`backend/`**, **`upload-zips/`**) plus **`docs/`**.

---

## 1. Folder Structure at a Glance

```text
Techie07/
├── frontend/                   # Public Web App (Vite + TypeScript + Tailwind v4 + Three.js -> Cloudflare Pages)
│   ├── public/
│   │   ├── assets/             # Techie07 logo (techie07-logo.png)
│   │   ├── favicon.png
│   │   ├── robots.txt          # Google crawler directives
│   │   └── sitemap.xml         # Sitemap for Google Search Console
│   └── src/
│       ├── components/         # UI modules:
│       │   ├── mascot3d.ts     # Hero 3D Three.js mascot + SVG fallback
│       │   ├── carousel3d.ts   # Interactive 3D Coverflow showcase
│       │   ├── grid.ts         # Filterable project cards & search grid
│       │   ├── cardHelpers.ts  # Shared status pills & action buttons
│       │   └── modals.ts       # File Tree Inspector, Razorpay Checkout, Vault, Recovery, Receipt modals
│       ├── data/catalog.ts     # Public catalog metadata, tags & locked file trees
│       ├── lib/                # api.ts (Worker HTTP client), vaultStorage.ts (localStorage TTL vault)
│       ├── styles/main.css     # Midnight Black (#050606), Neon Lime (#C8FF00), iOS 27 glass CSS
│       └── main.ts             # Page shell & event wiring
│
├── backend/                    # Production Edge API & Zero-Leak Security (Cloudflare Worker + D1 + R2)
│   ├── migrations/
│   │   └── 0001_init_orders.sql # D1 SQLite schema: orders & webhook_events
│   ├── src/
│   │   ├── crypto/hmac.ts      # WebCrypto constant-time HMAC-SHA256 & token generator
│   │   ├── storage/r2Sign.ts   # AWS4-HMAC-SHA256 15-min R2 pre-signed URL generator
│   │   ├── catalog.ts          # Server-side canonical INR prices (paise) & private R2 keys
│   │   ├── env-secrets.d.ts    # Production secret type declarations
│   │   └── index.ts            # Edge HTTP API router
│   ├── test/security.test.ts   # Automated Cloudflare Workers security & tamper tests
│   └── wrangler.jsonc          # Cloudflare D1 & R2 bindings (never stores secrets)
│
├── upload-zips/                # GITIGNORED Staging Folder for Paid .ZIP Files
│   └── README.md               # Drop your real .zip archives here & upload to R2
│
└── docs/                       # Architecture & 6-Phase Production Setup Guides
```

---

## 2. Where to Edit What

| Task | Exact File(s) |
| :--- | :--- |
| Change website name, hero text, or navbar | [frontend/src/main.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/main.ts) |
| Change colors, fonts, or glass styles | [frontend/src/styles/main.css](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/styles/main.css) |
| Swap website logo or favicon | [frontend/public/assets/techie07-logo.png](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/public/assets/techie07-logo.png) |
| Add/edit projects, prices, or file trees | [frontend/src/data/catalog.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/frontend/src/data/catalog.ts) **and** [backend/src/catalog.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/src/catalog.ts) |
| Store real `.zip` files before R2 upload | [upload-zips/README.md](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/upload-zips/README.md) |
| Change API routes, Razorpay, or rate limits | [backend/src/index.ts](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/src/index.ts) |
| Set Cloudflare D1 ID & allowed domains | [backend/wrangler.jsonc](file:///c:/Users/bicky/OneDrive/Desktop/Projects/Techie07/backend/wrangler.jsonc) |

---

## 3. Zero-Leak Pay-to-Unlock Data Flow

```text
[Buyer Browser (frontend/)]         [Edge API (backend/)]          [Razorpay]           [Private R2 (upload-zips/)]
           |                                   |                        |                            |
           |-- POST /api/create-order -------->|                        |                            |
           |   { projectId }                   |-- Lookup INR price     |                            |
           |                                   |-- Create Order ------->|                            |
           |<-- order_id + canonical amount ---|<-- order_id -----------|                            |
           |                                   |                        |                            |
           |-- Razorpay UPI / Card Modal ------------------------------>|                            |
           |<-- payment_id + signature ---------------------------------|                            |
           |                                   |                        |                            |
           |-- POST /api/verify-payment ------>|                        |                            |
           |   { order_id, payment_id, sig }   |-- Constant-time HMAC   |                            |
           |                                   |-- Mark PAID in D1      |                            |
           |                                   |-- Sign 15-min GET URL ----------------------------->|
           |<-- Signed URL + receipt_token ----|<-- Pre-signed URL (TTL 900s) -----------------------|
           |                                   |                        |                            |
           |-- Direct Browser Download (.zip) ------------------------------------------------------>|
```
