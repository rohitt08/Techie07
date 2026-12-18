import type {
  CreateOrderResponse,
  ProjectItem,
  VerifyPaymentResponse,
} from '../types/project';

export function buildApiUrl(path: string): string {
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
  return `${base}${path}`;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchServerCatalog(): Promise<ProjectItem[]> {
  const res = await fetch(buildApiUrl('/api/catalog'), { method: 'GET' });
  const data = await parseJsonOrThrow<{ projects: ProjectItem[] }>(res);
  return data.projects;
}

export async function createServerOrder(
  projectId: string,
  buyerEmail?: string
): Promise<CreateOrderResponse> {
  const res = await fetch(buildApiUrl('/api/create-order'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, buyerEmail }),
  });
  return parseJsonOrThrow<CreateOrderResponse>(res);
}

export async function verifyServerPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<VerifyPaymentResponse> {
  const res = await fetch(buildApiUrl('/api/verify-payment'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<VerifyPaymentResponse>(res);
}

export async function recoverServerDownload(receiptToken: string): Promise<
  VerifyPaymentResponse & {
    title: string;
    size: string;
  }
> {
  const res = await fetch(buildApiUrl('/api/recover-download'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ receiptToken }),
  });
  return parseJsonOrThrow(res);
}

export function triggerArchiveDownload(downloadUrl: string, filename: string): void {
  let parsed: URL;
  try {
    parsed = new URL(downloadUrl);
  } catch {
    throw new Error('Invalid download URL');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Insecure download protocol rejected');
  }
  const link = document.createElement('a');
  link.href = parsed.toString();
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
