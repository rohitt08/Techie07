import { beforeAll, describe, expect, it } from 'vitest';
import { env } from 'cloudflare:workers';
import { SELF } from 'cloudflare:test';
import { computeHmacSha256Hex } from '../src/crypto/hmac';
import { generateR2PresignedGetUrl } from '../src/storage/r2Sign';

const TEST_SECRET = 'vitest-hmac-secret-key';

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

describe('Techie07 Zero-Leak Pay-to-Unlock Security & Flow', () => {
  beforeAll(async () => {
    for (const stmt of SCHEMA_SQL.split(';').map((s) => s.trim()).filter(Boolean)) {
      await env.DB.prepare(stmt).run();
    }
    await env.ARCHIVES_BUCKET.put(
      'archives/techie07-nextjs-ai-saas-v3.4.zip',
      new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00])
    );
    await env.ARCHIVES_BUCKET.put(
      'archives/techie07-cf-worker-upi-gate-v1.6.zip',
      new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00])
    );
  });

  it('ignores client price manipulation and enforces canonical INR price', async () => {
    const res = await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: 'saas-razorpay-kit',
        amount: 100, // tampered client price!
        priceInr: 1,
      }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { orderId: string; amount: number; project: { priceInr: number } };
    expect(data.amount).toBe(49900);
    expect(data.project.priceInr).toBe(499);
  });

  it('rejects 1-char tampered HMAC signature with 401 and mints no download URL', async () => {
    const createRes = await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'saas-razorpay-kit' }),
    });
    const order = (await createRes.json()) as {
      orderId: string;
      devMockAuth: { paymentId: string; signature: string };
    };

    const origSig = order.devMockAuth.signature;
    const tamperedSig = (origSig[0] === 'a' ? 'b' : 'a') + origSig.slice(1);

    const verifyRes = await SELF.fetch('https://example.com/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: order.orderId,
        razorpay_payment_id: order.devMockAuth.paymentId,
        razorpay_signature: tamperedSig,
      }),
    });

    expect(verifyRes.status).toBe(401);
    const body = (await verifyRes.json()) as { unlocked?: boolean; downloadUrl?: string };
    expect(body.unlocked).toBe(false);
    expect(body.downloadUrl).toBeUndefined();
  });

  it('unlocks on valid HMAC-SHA256, serves private R2 zip with attachment header, and enforces 5-download limit', async () => {
    const createRes = await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'cloudflare-upi-gate' }),
    });
    const order = (await createRes.json()) as {
      orderId: string;
      devMockAuth: { paymentId: string; signature: string };
    };

    const verifyRes = await SELF.fetch('https://example.com/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: order.orderId,
        razorpay_payment_id: order.devMockAuth.paymentId,
        razorpay_signature: order.devMockAuth.signature,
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

    // Real signed download succeeds with attachment disposition
    const dlRes = await SELF.fetch(unlocked.downloadUrl);
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers.get('Content-Disposition')).toContain('attachment; filename="techie07-cf-worker-upi-gate-v1.6.zip"');

    // Tampered download token returns 403
    const badDl = await SELF.fetch(unlocked.downloadUrl + 'tamper');
    expect(badDl.status).toBe(403);

    // Recover 4 more times (total 5), then 6th attempt returns 429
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
    const createRes = await SELF.fetch('https://example.com/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 'saas-razorpay-kit' }),
    });
    const order = (await createRes.json()) as { orderId: string; amount: number };

    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_webhook_test_001',
            order_id: order.orderId,
            amount: order.amount,
          },
        },
      },
    });
    const webhookSig = await computeHmacSha256Hex(webhookBody, TEST_SECRET);

    // Reject bad webhook signature
    const badWh = await SELF.fetch('https://example.com/api/webhooks/razorpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': 'bad_sig' },
      body: webhookBody,
    });
    expect(badWh.status).toBe(401);

    // Accept valid webhook
    const okWh = await SELF.fetch('https://example.com/api/webhooks/razorpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': webhookSig },
      body: webhookBody,
    });
    expect(okWh.status).toBe(200);

    // Duplicate replay is marked duplicate idempotently
    const dupWh = await SELF.fetch('https://example.com/api/webhooks/razorpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': webhookSig },
      body: webhookBody,
    });
    expect(dupWh.status).toBe(200);
    const dupData = (await dupWh.json()) as { duplicate?: boolean };
    expect(dupData.duplicate).toBe(true);
  });

  it('mints AWS4-HMAC-SHA256 R2 pre-signed URLs with 900s expiry and forced attachment header', async () => {
    const signedUrl = await generateR2PresignedGetUrl({
      accountId: 'acc123456789',
      accessKeyId: 'r2key_test',
      secretAccessKey: 'r2secret_test',
      bucketName: 'techie07-private-archives',
      objectKey: 'archives/techie07-nextjs-ai-saas-v3.4.zip',
      downloadFilename: 'techie07-nextjs-ai-saas-v3.4.zip',
      expiresInSeconds: 900,
      now: new Date('2026-12-10T12:00:00.000Z'),
    });

    const parsed = new URL(signedUrl);
    expect(parsed.protocol).toBe('https:');
    expect(parsed.hostname).toBe('acc123456789.r2.cloudflarestorage.com');
    expect(parsed.searchParams.get('X-Amz-Algorithm')).toBe('AWS4-HMAC-SHA256');
    expect(parsed.searchParams.get('X-Amz-Expires')).toBe('900');
    expect(parsed.searchParams.get('response-content-disposition')).toBe(
      'attachment; filename="techie07-nextjs-ai-saas-v3.4.zip"'
    );
    expect(parsed.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('rejects expired local R2 signed download tokens with 403 Request has expired', async () => {
    const res = await SELF.fetch(
      'https://example.com/api/local-r2-download?token=' +
        encodeURIComponent(
          await (async () => {
            const { createLocalSignedDownloadToken } = await import('../src/crypto/hmac');
            return createLocalSignedDownloadToken(
              {
                orderId: 'order_expired',
                key: 'archives/techie07-nextjs-ai-saas-v3.4.zip',
                filename: 'techie07-nextjs-ai-saas-v3.4.zip',
                exp: Math.floor(Date.now() / 1000) - 60,
              },
              TEST_SECRET
            );
          })()
        )
    );
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: string };
    expect(body.error).toContain('expired');
  });
});
