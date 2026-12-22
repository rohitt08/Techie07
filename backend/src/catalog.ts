export interface CatalogFileEntry {
  path: string;
  size: string;
}

export interface ServerCatalogEntry {
  id: string;
  title: string;
  category: "Resources" | "Claude" | "GitHub" | "Tool" | "Editing";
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
  "stickman-video-pack": {
    id: "stickman-video-pack",
    title: "Viral Stickman Video Pack",
    category: "Resources",
    version: "v1.0",
    size: "9:16 Pack",
    filename: "stickman-video-pack",
    r2ObjectKey: "",
    externalUrl:
      "https://drive.google.com/drive/folders/1RoMSBlsGbYmp_eRQJJa3Rsrea9qOtNtz?usp=drive_link",
    priceInr: 99,
    originalPriceInr: 999,
    amountPaise: 9900,
    tagline:
      "Ready-to-post 9:16 cartoon stickman clips with instant access after payment.",
    tags: ["9:16 Reels", "HD Clips", "Instant"],
    previewImages: [
      "/assets/previews/stickman-1.webp",
      "/assets/previews/stickman-2.webp",
      "/assets/previews/stickman-3.webp",
    ],
    files: [{ path: "Private Link (Unlocked after payment)", size: "Instant" }],
  },
};

export function getPublicCatalog() {
  return Object.values(SERVER_CATALOG).map(
    ({ r2ObjectKey: _omit, externalUrl: _omitExt, amountPaise: _omitPaise, ...publicItem }) =>
      publicItem,
  );
}
