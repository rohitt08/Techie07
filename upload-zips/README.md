# `upload-zips/` — Private Project Archives Staging Folder

Drop your **production `.zip` archives** inside this folder before uploading them to your private **Cloudflare R2** bucket (`techie07-private-archives`).

> **Zero-Leak Protection:** `.gitignore` ignores everything inside `upload-zips/*` (except this `README.md`) and ignores all `*.zip` files globally, so paid source code never gets pushed to GitHub or deployed to Cloudflare Pages.

## Archive Hygiene Checklist (Before Zipping)
1. Remove `node_modules/`, `.git/`, `.env`, and `__pycache__/`.
2. Include `README.md`, `.env.example`, and `LICENSE` at the root of each `.zip`.
3. Match the exact filenames and internal file trees configured in:
   - `frontend/src/data/catalog.ts` (public display)
   - `backend/src/catalog.ts` (authoritative server prices & R2 object keys)

## Upload Commands

### Option A: Seed Local Testing Storage (Miniflare D1 + Local R2)
```bash
# Optional: generate 6 starter sample .zip files first
npm run prepare-archives

# Upload everything in upload-zips/*.zip into local R2 + migrate local D1
npm run seed:local
```

### Option B: Upload Real Archives to Live Cloudflare R2
```bash
cd backend
npx wrangler r2 object put "techie07-private-archives/archives/<filename>.zip" --file="../upload-zips/<filename>.zip" --remote
```
