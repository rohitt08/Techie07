export interface CatalogFileEntry {
  path: string;
  size: string;
}

export interface ServerCatalogEntry {
  id: string;
  title: string;
  category: "Ebooks" | "Claude" | "GitHub" | "Tool";
  version: string;
  size: string;
  filename: string;
  r2ObjectKey: string;
  externalUrl?: string;
  priceInr: number;
  originalPriceInr?: number;
  amountPaise: number;
  tagline: string;
  tags: string[];
  previewImages?: string[];
  files: CatalogFileEntry[];
}

export const SERVER_CATALOG: Record<string, ServerCatalogEntry> = {
  "gym-automation-kit": {
    id: "gym-automation-kit",
    title: "Gym Automation Complete Kit",
    category: "Ebooks",
    version: "Ebook + Kit",
    size: "15.7 MB",
    filename: "Gym-Automation-Complete-Kit.zip",
    r2ObjectKey: "archives/Gym-Automation-Complete-Kit.zip",
    priceInr: 149,
    originalPriceInr: 399,
    amountPaise: 14900,
    tagline:
      "Complete gym automation ebook, setup video, n8n workflows, Sheets aur WhatsApp templates.",
    tags: ["n8n", "WhatsApp", "Instant ZIP"],
    files: [
      { path: "Gym-Automation-Complete-Kit.zip (Unlocked after payment)", size: "15.7 MB" },
    ],
  },
  "ai-reel-studio-blueprint": {
    id: "ai-reel-studio-blueprint",
    title: "AI Reel Studio Blueprint",
    category: "Ebooks",
    version: "Ebook",
    size: "22 Pages",
    filename: "AI-Reel-Studio-Blueprint.pdf",
    r2ObjectKey: "archives/AI-Reel-Studio-Blueprint.pdf",
    priceInr: 49,
    originalPriceInr: 399,
    amountPaise: 4900,
    tagline:
      "22-page step-by-step Hinglish ebook - bina coding ke AI se reels banana seekho.",
    tags: ["22 Pages", "Hinglish", "Instant PDF"],
    files: [
      { path: "AI-Reel-Studio-Blueprint.pdf (Unlocked after payment)", size: "22 Pages" },
    ],
  },
};

export function getPublicCatalog() {
  return Object.values(SERVER_CATALOG).map(
    ({ r2ObjectKey: _omit, externalUrl: _omitExt, amountPaise: _omitPaise, ...publicItem }) =>
      publicItem,
  );
}
