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
      "Complete restaurant ordering storefront with cart, menu filters & checkout flow",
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
