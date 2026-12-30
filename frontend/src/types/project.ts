export type ProjectCategory =
  | 'All Drops'
  | 'Ebooks'
  | 'Claude'
  | 'GitHub'
  | 'Tool';

export interface ArchiveFileEntry {
  path: string;
  size: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: Exclude<ProjectCategory, 'All Drops'>;
  version: string;
  size: string;
  filename: string;
  priceInr: number;
  originalPriceInr?: number;
  tagline: string;
  tags: string[];
  files: ArchiveFileEntry[];
  pdfUrl?: string;
  externalUrl?: string;
  ctaLabel?: string;
  keyword?: string;
  isNew?: boolean;
  reelUrl?: string;
  previewImages?: string[];
}

export interface UnlockedVaultEntry {
  projectId: string;
  title: string;
  filename: string;
  size: string;
  orderId: string;
  paymentId: string;
  receiptToken: string;
  downloadUrl: string;
  amountInr: number;
  paidAt: string;
}

export interface CreateOrderResponse {
  orderId: string;
  amount: number;
  currency: 'INR';
  keyId: string;
  project: {
    id: string;
    title: string;
    filename: string;
    priceInr: number;
  };
}

export interface VerifyPaymentResponse {
  unlocked: boolean;
  projectId: string;
  orderId: string;
  paymentId: string;
  filename: string;
  downloadUrl: string;
  receiptToken: string;
  amountInr: number;
  paidAt: string;
}
