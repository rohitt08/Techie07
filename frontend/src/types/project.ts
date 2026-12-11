export type ProjectCategory =
  | 'All Drops'
  | 'Full-Stack Web'
  | 'React & Next.js'
  | 'Python & AI'
  | 'SaaS Kits';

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
  tagline: string;
  tags: string[];
  files: ArchiveFileEntry[];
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
  expiresAt: number;
  amountInr: number;
  downloadCount: number;
  maxDownloads: number;
  paidAt: string;
}

export interface CreateOrderResponse {
  orderId: string;
  amount: number;
  currency: 'INR';
  keyId: string | null;
  mode: 'razorpay' | 'local_sandbox';
  project: {
    id: string;
    title: string;
    filename: string;
    priceInr: number;
  };
  devMockAuth?: {
    paymentId: string;
    signature: string;
  };
}

export interface VerifyPaymentResponse {
  unlocked: boolean;
  projectId: string;
  orderId: string;
  paymentId: string;
  filename: string;
  downloadUrl: string;
  expiresInSeconds: number;
  receiptToken: string;
  downloadCount: number;
  maxDownloads: number;
  amountInr: number;
  paidAt: string;
}
