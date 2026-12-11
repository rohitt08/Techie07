import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { env } from 'cloudflare:workers';
import { SELF } from 'cloudflare:test';
import { computeHmacSha256Hex } from '../src/crypto/hmac';

const TEST_RZP_SECRET = 'vitest_razorpay_secret';
const TEST_WEBHOOK_SECRET = 'vitest_webhook_secret';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS orders (
  order_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'PENDING',
  payment_id TEXT UNIQUE,
  buyer_email TEXT,
  receipt_token TEXT UNIQUE,
  download_count INTEGER NOT NULL DEFAULT 0,
  max_downloads INTEGER NOT NULL DEFAULT 5,
  created_at TEXT NOT NULL,
  paid_at TEXT
);
CREATE TABLE IF NOT EXISTS webhook_events (
  event_key TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL
);
`;

function mockRazorpayCreateOrder(orderId: string, expectedAmountPaise: number) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url === 'https://api.razorpay.com/v1/orders') {
      return new Response(
        JSON.stringify({ id: orderId, amount: expectedAmountPaise, currency: 'INR' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error(`Unexpected outbound fetch in test: ${url}`);
  });
}

describe('Techie07 Production Zero-Leak Security & Flow', () => {
  beforeAll(async () => {
    for (const stmt of SCHEMA_SQL.split(';').map((s) => s.trim()).filter(Boolean)) {
      await env.DB.prepare(stmt).run();
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ignores client price manipulation and enforces canonical INR price', async () => {
    mockRazorpayCreateOrder('order_RzpProd001', 100);

    const res = await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: 'pizza-bite',
        amount: 1,
        priceInr: 0,
      }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      orderId: string;
      amount: number;
      keyId: string;
      project: { priceInr: number };
    };
    expect(data.orderId).toBe('order_RzpProd001');
    expect(data.amount).toBe(100);
    expect(data.keyId).toBe('rzp_test_vitest_key');
    expect(data.project.priceInr).toBe(1);
  });

  it('rejects 1-char tampered HMAC signature with 401 and mints no R2 URL', async () => {
    mockRazorpayCreateOrder('order_RzpProd002', 49900);

    await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'saas-razorpay-kit' }),
    });

    const paymentId = 'pay_RzpProd002';
    const validSig = await computeHmacSha256Hex(`order_RzpProd002|${paymentId}`, TEST_RZP_SECRET);
    const tamperedSig = (validSig[0] === 'a' ? 'b' : 'a') + validSig.slice(1);

    const verifyRes = await SELF.fetch('https://example.com/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_RzpProd002',
        razorpay_payment_id: paymentId,
        razorpay_signature: tamperedSig,
      }),
    });

    expect(verifyRes.status).toBe(401);
    const body = (await verifyRes.json()) as { unlocked?: boolean; downloadUrl?: string };
    expect(body.unlocked).toBe(false);
    expect(body.downloadUrl).toBeUndefined();
  });

  it('mints 15-min AWS4-HMAC-SHA256 R2 pre-signed URL on valid payment and enforces 5-download cap', async () => {
    mockRazorpayCreateOrder('order_RzpProd003', 100);

    await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'pizza-bite' }),
    });

    const paymentId = 'pay_RzpProd003';
    const validSig = await computeHmacSha256Hex(`order_RzpProd003|${paymentId}`, TEST_RZP_SECRET);

    const verifyRes = await SELF.fetch('https://example.com/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_RzpProd003',
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
      }),
    });

    expect(verifyRes.status).toBe(200);
    const unlocked = (await verifyRes.json()) as {
      unlocked: boolean;
      downloadUrl: string;
      receiptToken: string;
      downloadCount: number;
      maxDownloads: number;
    };
    expect(unlocked.unlocked).toBe(true);
    expect(unlocked.downloadCount).toBe(1);
    expect(unlocked.maxDownloads).toBe(5);

    const r2Url = new URL(unlocked.downloadUrl);
    expect(r2Url.protocol).toBe('https:');
    expect(r2Url.hostname).toBe('24d64fd74166f1f7da9a2f60d1ba8f53.r2.cloudflarestorage.com');
    expect(r2Url.pathname).toBe('/techie07-private-archives/archives/Pizza-Bite.zip');
    expect(r2Url.searchParams.get('X-Amz-Algorithm')).toBe('AWS4-HMAC-SHA256');
    expect(r2Url.searchParams.get('X-Amz-Expires')).toBe('900');
    expect(r2Url.searchParams.get('response-content-disposition')).toBe('attachment; filename="Pizza-Bite.zip"');
    expect(r2Url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);

    for (let i = 2; i <= 5; i++) {
      const recRes = await SELF.fetch('https://example.com/api/recover-download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiptToken: unlocked.receiptToken }),
      });
      expect(recRes.status).toBe(200);
    }

    const overLimit = await SELF.fetch('https://example.com/api/recover-download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receiptToken: unlocked.receiptToken }),
    });
    expect(overLimit.status).toBe(429);
  });

  it('verifies Razorpay webhook HMAC and deduplicates replays idempotently', async () => {
    mockRazorpayCreateOrder('order_RzpProd004', 49900);

    await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'saas-razorpay-kit' }),
    });

    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_webhook_prod_004',
            order_id: 'order_RzpProd004',
            amount: 49900,
          },
        },
      },
    });
    const webhookSig = await computeHmacSha256Hex(webhookBody, TEST_WEBHOOK_SECRET);

    const badWh = await SELF.fetch('https://example.com/api/webhooks/razorpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': 'bad_sig' },
      body: webhookBody,
    });
    expect(badWh.status).toBe(401);

    const okWh = await SELF.fetch('https://example.com/api/webhooks/razorpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': webhookSig },
      body: webhookBody,
    });
    expect(okWh.status).toBe(200);

    const dupWh = await SELF.fetch('https://example.com/api/webhooks/razorpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': webhookSig },
      body: webhookBody,
    });
    expect(dupWh.status).toBe(200);
    const dupData = (await dupWh.json()) as { duplicate?: boolean };
    expect(dupData.duplicate).toBe(true);
  });
});
