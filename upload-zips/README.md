# `upload-zips/` — Private Digital Files Staging Folder

Place your **production `.zip` archives, `.pdf` guides/eBooks, or images (`.png`, `.jpg`, `.webp`)** inside this folder before uploading them to your private **Cloudflare R2** bucket (`techie07-private-archives`).

> **Zero-Leak Protection:** `.gitignore` ignores everything inside `upload-zips/*` (except this `README.md`) and ignores all `*.zip` files globally so paid files never get pushed to GitHub or deployed to Cloudflare Pages.

## Checklist (Before Uploading)
1. For source code `.zip`s, remove `node_modules/`, `.git/`, `.env`, and `__pycache__/`.
2. Match the exact `filename` and `r2ObjectKey` configured in:
   - `frontend/src/data/catalog.ts` (public display)
   - `backend/src/catalog.ts` (authoritative server prices & R2 object keys)

## Upload to Live Cloudflare R2 (`.zip`, `.pdf`, or image)
```bash
cd backend
npx wrangler r2 object put "techie07-private-archives/archives/<filename>" --file="../upload-zips/<filename>" --remote
```
