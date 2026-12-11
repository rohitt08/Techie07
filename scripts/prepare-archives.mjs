import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'upload-zips');

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = Buffer.from(entry.name, 'utf8');
    const dataBytes = Buffer.from(entry.content, 'utf8');
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const localHeader = Buffer.alloc(30 + nameBytes.length);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x0021, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(size, 18);
    localHeader.writeUInt32LE(size, 22);
    localHeader.writeUInt16LE(nameBytes.length, 26);
    localHeader.writeUInt16LE(0, 28);
    nameBytes.copy(localHeader, 30);

    localChunks.push(localHeader, dataBytes);

    const centralHeader = Buffer.alloc(46 + nameBytes.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x0021, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(size, 20);
    centralHeader.writeUInt32LE(size, 24);
    centralHeader.writeUInt16LE(nameBytes.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    nameBytes.copy(centralHeader, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralDirSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, eocd]);
}

const ARCHIVES = [
  {
    id: 'saas-razorpay-kit',
    title: 'Next.js 15 AI SaaS + Razorpay Credit Vault',
    version: 'v3.4',
    filename: 'techie07-nextjs-ai-saas-v3.4.zip',
    tags: ['Next.js 15', 'TypeScript', 'Razorpay', 'Supabase'],
    files: [
      'src/app/api/razorpay/verify/route.ts',
      'src/app/dashboard/credits/page.tsx',
      'src/lib/r2SignedDownloader.ts',
      'supabase/migrations/001_wallet_rls.sql',
    ],
  },
  {
    id: 'webgl-3d-portfolio',
    title: 'Three.js 3D Creator Stage & Glass UI Kit',
    version: 'v2.1',
    filename: 'techie07-threejs-creator-kit-v2.1.zip',
    tags: ['React 19', 'Three.js', 'Tailwind CSS', 'WebGL'],
    files: [
      'src/components/MascotStage3D.tsx',
      'src/components/CoverflowCarousel.tsx',
      'src/styles/ios27-glass.css',
    ],
  },
  {
    id: 'rag-citation-engine',
    title: 'Local-First RAG PDF Engine with Page Citations',
    version: 'v2.4',
    filename: 'techie07-rag-pdf-citations-v2.4.zip',
    tags: ['Python 3.12', 'FastAPI', 'FAISS', 'React'],
    files: [
      'api/core/hybrid_chunker.py',
      'api/core/citation_mapper.py',
      'src/components/SplitPdfViewer.tsx',
    ],
  },
  {
    id: 'mern-digital-vault',
    title: 'MERN Pay-to-Unlock Digital Storefront',
    version: 'v4.0',
    filename: 'techie07-mern-pay-unlock-v4.0.zip',
    tags: ['MongoDB', 'Express', 'React', 'Cloudflare R2'],
    files: [
      'server/controllers/webhookHmac.js',
      'server/services/mintSignedR2Url.js',
      'client/src/pages/VaultDrawer.jsx',
    ],
  },
  {
    id: 'cloudflare-upi-gate',
    title: 'Zero-Cost Cloudflare Worker UPI File Gate',
    version: 'v1.6',
    filename: 'techie07-cf-worker-upi-gate-v1.6.zip',
    tags: ['Cloudflare Workers', 'TypeScript', 'R2', 'UPI'],
    files: ['src/index.ts', 'src/crypto/verifyHmacSha256.ts', 'wrangler.jsonc'],
  },
  {
    id: 'exam-proctor-realtime',
    title: 'Real-Time Coding Exam & Leaderboard Suite',
    version: 'v2.8',
    filename: 'techie07-realtime-exam-v2.8.zip',
    tags: ['Next.js', 'Supabase Realtime', 'Tailwind CSS'],
    files: ['src/app/exam/[slug]/page.tsx', 'src/hooks/useFocusTelemetry.ts', 'supabase/rpc/grade_attempt.sql'],
  },
];

fs.mkdirSync(OUT_DIR, { recursive: true });
const checksums = {};

for (const item of ARCHIVES) {
  const entries = [
    {
      name: 'README.md',
      content: `# ${item.title} (${item.version})\n\nOfficial Techie07 Verified Archive (${item.filename})\nStack: ${item.tags.join(', ')}\n\n## Setup\n1. Copy .env.example to .env\n2. Run npm install\n3. Run npm run dev\n`,
    },
    {
      name: '.env.example',
      content: `APP_NAME=${item.id}\nRAZORPAY_KEY_ID=rzp_test_replace\nRAZORPAY_KEY_SECRET=replace_me\n`,
    },
    {
      name: 'LICENSE',
      content: `MIT License\n\nCopyright (c) 2026 Techie07\nPermitted for personal and commercial project builds.\n`,
    },
    {
      name: 'package.json',
      content: JSON.stringify(
        {
          name: item.id,
          version: item.version.replace(/^v/, '') + '.0',
          private: true,
          scripts: { dev: 'echo "Start local server"', build: 'echo "Build project"' },
          license: 'MIT',
        },
        null,
        2
      ),
    },
    ...item.files.map((filePath) => ({
      name: filePath,
      content: `// Techie07 Starter Module: ${filePath}\n// Archive: ${item.filename}\nexport const ARCHIVE_ID = "${item.id}";\n`,
    })),
  ];

  const zipBuf = buildZipBuffer(entries);
  const outPath = path.join(OUT_DIR, item.filename);
  fs.writeFileSync(outPath, zipBuf);

  const sha256 = crypto.createHash('sha256').update(zipBuf).digest('hex');
  checksums[item.filename] = { sha256, bytes: zipBuf.length };
  console.log(`Prepared ${item.filename} (${zipBuf.length} bytes, sha256=${sha256.slice(0, 12)}...)`);
}

fs.writeFileSync(path.join(OUT_DIR, 'checksums.sha256.json'), JSON.stringify(checksums, null, 2));
console.log(`\nAll ${ARCHIVES.length} archives written to gitignored upload-zips/.`);
