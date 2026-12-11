export interface CatalogFileEntry {
  path: string;
  size: string;
}

export interface ServerCatalogEntry {
  id: string;
  title: string;
  category: "Full-Stack Web" | "React & Next.js" | "Python & AI" | "SaaS Kits";
  version: string;
  size: string;
  filename: string;
  r2ObjectKey: string;
  priceInr: number;
  amountPaise: number;
  tagline: string;
  tags: string[];
  files: CatalogFileEntry[];
}

export const SERVER_CATALOG: Record<string, ServerCatalogEntry> = {
  "saas-razorpay-kit": {
    id: "saas-razorpay-kit",
    title: "Next.js 15 AI SaaS + Razorpay Credit Vault",
    category: "SaaS Kits",
    version: "v3.4",
    size: "24.6 MB",
    filename: "techie07-nextjs-ai-saas-v3.4.zip",
    r2ObjectKey: "archives/techie07-nextjs-ai-saas-v3.4.zip",
    priceInr: 499,
    amountPaise: 49900,
    tagline:
      "Production App Router SaaS with UPI credit top-ups, HMAC webhook verifier & Supabase RLS.",
    tags: ["Next.js 15", "TypeScript", "Razorpay", "Supabase"],
    files: [
      { path: "src/app/api/razorpay/verify/route.ts", size: "6.4 KB" },
      { path: "src/app/dashboard/credits/page.tsx", size: "14.2 KB" },
      { path: "src/lib/r2SignedDownloader.ts", size: "5.1 KB" },
      { path: "supabase/migrations/001_wallet_rls.sql", size: "4.8 KB" },
      { path: ".env.example", size: "1.1 KB" },
      { path: "package.json", size: "2.4 KB" },
      { path: "README.md", size: "8.9 KB" },
    ],
  },
  "webgl-3d-portfolio": {
    id: "webgl-3d-portfolio",
    title: "Three.js 3D Creator Stage & Glass UI Kit",
    category: "React & Next.js",
    version: "v2.1",
    size: "19.8 MB",
    filename: "techie07-threejs-creator-kit-v2.1.zip",
    r2ObjectKey: "archives/techie07-threejs-creator-kit-v2.1.zip",
    priceInr: 399,
    amountPaise: 39900,
    tagline:
      "Interactive 60fps WebGL mascot & coverflow stage with iOS 27 smoked glassmorphism components.",
    tags: ["React 19", "Three.js", "Tailwind CSS", "WebGL"],
    files: [
      { path: "src/components/MascotStage3D.tsx", size: "18.7 KB" },
      { path: "src/components/CoverflowCarousel.tsx", size: "12.5 KB" },
      { path: "src/styles/ios27-glass.css", size: "4.6 KB" },
      { path: ".env.example", size: "0.6 KB" },
      { path: "package.json", size: "2.1 KB" },
      { path: "README.md", size: "7.4 KB" },
    ],
  },
  "rag-citation-engine": {
    id: "rag-citation-engine",
    title: "Local-First RAG PDF Engine with Page Citations",
    category: "Python & AI",
    version: "v2.4",
    size: "16.2 MB",
    filename: "techie07-rag-pdf-citations-v2.4.zip",
    r2ObjectKey: "archives/techie07-rag-pdf-citations-v2.4.zip",
    priceInr: 349,
    amountPaise: 34900,
    tagline:
      "FastAPI + FAISS semantic document parser returning exact page & paragraph bounding citations.",
    tags: ["Python 3.12", "FastAPI", "FAISS", "React"],
    files: [
      { path: "api/core/hybrid_chunker.py", size: "9.8 KB" },
      { path: "api/core/citation_mapper.py", size: "11.3 KB" },
      { path: "src/components/SplitPdfViewer.tsx", size: "15.0 KB" },
      { path: ".env.example", size: "0.9 KB" },
      { path: "package.json", size: "1.9 KB" },
      { path: "README.md", size: "9.2 KB" },
    ],
  },
  "mern-digital-vault": {
    id: "mern-digital-vault",
    title: "MERN Pay-to-Unlock Digital Storefront",
    category: "Full-Stack Web",
    version: "v4.0",
    size: "28.4 MB",
    filename: "techie07-mern-pay-unlock-v4.0.zip",
    r2ObjectKey: "archives/techie07-mern-pay-unlock-v4.0.zip",
    priceInr: 599,
    amountPaise: 59900,
    tagline:
      "Complete creator digital marketplace with R2 signed URLs, receipts & UPI QR checkout.",
    tags: ["MongoDB", "Express", "React", "Cloudflare R2"],
    files: [
      { path: "server/controllers/webhookHmac.js", size: "7.2 KB" },
      { path: "server/services/mintSignedR2Url.js", size: "4.9 KB" },
      { path: "client/src/pages/VaultDrawer.jsx", size: "13.6 KB" },
      { path: ".env.example", size: "1.3 KB" },
      { path: "package.json", size: "2.8 KB" },
      { path: "README.md", size: "10.4 KB" },
    ],
  },
  "cloudflare-upi-gate": {
    id: "cloudflare-upi-gate",
    title: "Zero-Cost Cloudflare Worker UPI File Gate",
    category: "Full-Stack Web",
    version: "v1.6",
    size: "6.8 MB",
    filename: "techie07-cf-worker-upi-gate-v1.6.zip",
    r2ObjectKey: "archives/techie07-cf-worker-upi-gate-v1.6.zip",
    priceInr: 199,
    amountPaise: 19900,
    tagline:
      "Serverless edge worker on Cloudflare Free Tier that verifies Razorpay signatures & unlocks R2.",
    tags: ["Cloudflare Workers", "TypeScript", "R2", "UPI"],
    files: [
      { path: "src/index.ts", size: "8.4 KB" },
      { path: "src/crypto/verifyHmacSha256.ts", size: "3.7 KB" },
      { path: "wrangler.jsonc", size: "1.2 KB" },
      { path: ".env.example", size: "0.8 KB" },
      { path: "package.json", size: "1.7 KB" },
      { path: "README.md", size: "6.5 KB" },
    ],
  },
  "exam-proctor-realtime": {
    id: "exam-proctor-realtime",
    title: "Real-Time Coding Exam & Leaderboard Suite",
    category: "SaaS Kits",
    version: "v2.8",
    size: "21.3 MB",
    filename: "techie07-realtime-exam-v2.8.zip",
    r2ObjectKey: "archives/techie07-realtime-exam-v2.8.zip",
    priceInr: 449,
    amountPaise: 44900,
    tagline:
      "Timed assessment engine with anti-tab-switch telemetry, live rank sync & instant scorecards.",
    tags: ["Next.js", "Supabase Realtime", "Tailwind CSS"],
    files: [
      { path: "src/app/exam/[slug]/page.tsx", size: "16.8 KB" },
      { path: "src/hooks/useFocusTelemetry.ts", size: "5.5 KB" },
      { path: "supabase/rpc/grade_attempt.sql", size: "6.1 KB" },
      { path: ".env.example", size: "0.9 KB" },
      { path: "package.json", size: "2.3 KB" },
      { path: "README.md", size: "8.1 KB" },
    ],
  },
  "pizza-bite": {
    id: "pizza-bite",
    title: "Pizza Bite Full-Stack Food Ordering App",
    category: "Full-Stack Web",
    version: "v1.0",
    size: "7.6 MB",
    filename: "Pizza-Bite.zip",
    r2ObjectKey: "archives/Pizza-Bite.zip",
    priceInr: 1,
    amountPaise: 100, // Always priceInr * 100 (100 paise = ₹1)
    tagline:
      "Complete restaurant ordering storefront with cart, menu filters & checkout flow.",
    tags: ["React", "Node.js", "Tailwind CSS"],
    files: [
      { path: "README.md", size: "4.2 KB" },
      { path: ".env.example", size: "0.8 KB" },
      { path: "package.json", size: "1.9 KB" },
    ],
  },
};

export function getPublicCatalog() {
  return Object.values(SERVER_CATALOG).map(
    ({ r2ObjectKey: _omit, amountPaise: _omitPaise, ...publicItem }) =>
      publicItem,
  );
}
