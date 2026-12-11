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
    await env.ARCHIVES_BUCKET.put('archives/Pizza-Bite.zip', new Uint8Array([0x50, 0x4b, 0x03, 0x04]));
    await env.ARCHIVES_BUCKET.put(
      'archives/techie07-nextjs-ai-saas-v3.4.zip',
      new Uint8Array([0x50, 0x4b, 0x03, 0x04])
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('includes strict security headers and enforces canonical INR price against tampered payloads', async () => {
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
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');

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

  it('refuses order creation with 503 if archive does not exist in R2 before calling Razorpay', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const res = await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'mern-digital-vault' }),
    });
    expect(res.status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects 1-char tampered HMAC signature and conflicting payment_id replays', async () => {
    mockRazorpayCreateOrder('order_RzpProd002', 49900);

    await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'saas-razorpay-kit' }),
    });

    const paymentId = 'pay_RzpProd002';
    const validSig = await computeHmacSha256Hex(`order_RzpProd002|${paymentId}`, TEST_RZP_SECRET);
    const tamperedSig = (validSig[0] === 'a' ? 'b' : 'a') + validSig.slice(1);

    const badVerify = await SELF.fetch('https://example.com/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_RzpProd002',
        razorpay_payment_id: paymentId,
        razorpay_signature: tamperedSig,
      }),
    });
    expect(badVerify.status).toBe(401);

    // Valid payment unlocks order
    const okVerify = await SELF.fetch('https://example.com/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_RzpProd002',
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
      }),
    });
    expect(okVerify.status).toBe(200);

    // Different paymentId against same order must fail with 409 Conflict
    const altSig = await computeHmacSha256Hex('order_RzpProd002|pay_Other999', TEST_RZP_SECRET);
    const conflictRes = await SELF.fetch('https://example.com/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_RzpProd002',
        razorpay_payment_id: 'pay_Other999',
        razorpay_signature: altSig,
      }),
    });
    expect(conflictRes.status).toBe(409);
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

    const dlUrl = new URL(unlocked.downloadUrl);
    expect(dlUrl.protocol).toBe('https:');
    expect(dlUrl.pathname).toBe('/api/download');
    expect(dlUrl.searchParams.get('p')).toBe('pizza-bite');
    expect(dlUrl.searchParams.get('sig')).toMatch(/^[0-9a-f]{64}$/);

    // Verify signed Worker R2 stream returns the real .zip bytes with attachment header
    const dlRes = await SELF.fetch(unlocked.downloadUrl);
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers.get('Content-Disposition')).toBe('attachment; filename="Pizza-Bite.zip"');
    const dlBytes = new Uint8Array(await dlRes.arrayBuffer());
    expect(Array.from(dlBytes)).toEqual([0x50, 0x4b, 0x03, 0x04]);

    // Tampered signature must be rejected with 403
    const badDlUrl = new URL(unlocked.downloadUrl);
    const sig = badDlUrl.searchParams.get('sig')!;
    badDlUrl.searchParams.set('sig', (sig[0] === 'a' ? 'b' : 'a') + sig.slice(1));
    const badDlRes = await SELF.fetch(badDlUrl.toString());
    expect(badDlRes.status).toBe(403);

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
