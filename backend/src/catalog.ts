export interface CatalogFileEntry {
  path: string;
  size: string;
}

export interface ServerCatalogEntry {
  id: string;
  title: string;
  category: "Website" | "Claude" | "GitHub" | "Tool" | "Editing";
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

export const SERVER_CATALOG: Record<string, ServerCatalogEntry> = {};

export function getPublicCatalog() {
  return Object.values(SERVER_CATALOG).map(
    ({ r2ObjectKey: _omit, amountPaise: _omitPaise, ...publicItem }) =>
      publicItem,
  );
}
