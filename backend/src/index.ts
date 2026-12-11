import { getPublicCatalog, SERVER_CATALOG, type ServerCatalogEntry } from './catalog';
import {
  computeHmacSha256Hex,
  createLocalSignedDownloadToken,
  generateSecureHexToken,
  timingSafeEqualStrings,
  verifyLocalSignedDownloadToken,
} from './crypto/hmac';
import { generateR2PresignedGetUrl } from './storage/r2Sign';

interface OrderRow {
  order_id: string;
  project_id: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID';
  payment_id: string | null;
  buyer_email: string | null;
  receipt_token: string | null;
  download_count: number;
  max_downloads: number;
  created_at: string;
  paid_at: string | null;
}

function logJson(level: 'info' | 'warn' | 'error', message: string, meta: Record<string, unknown> = {}) {
  const line = JSON.stringify({ level, message, timestamp: new Date().toISOString(), ...meta });
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

function isPlaceholderSecret(val: string | undefined): boolean {
  return !val || val.trim() === '' || val.includes('replace_with') || val.includes('replace_me');
}

function isLocalHostname(requestUrl: string): boolean {
  try {
    const host = new URL(requestUrl).hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === 'example.com' || host === 'test';
  } catch {
    return false;
  }
}

function hasLiveRazorpayConfig(env: Env): boolean {
  return !isPlaceholderSecret(env.RAZORPAY_KEY_ID) && !isPlaceholderSecret(env.RAZORPAY_KEY_SECRET);
}

function hasRealR2PresignConfig(env: Env): boolean {
  return (
    !isPlaceholderSecret(env.R2_ACCOUNT_ID) &&
    !isPlaceholderSecret(env.R2_ACCESS_KEY_ID) &&
    !isPlaceholderSecret(env.R2_SECRET_ACCESS_KEY)
  );
}

function getCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowed = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Razorpay-Signature',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };

  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

function jsonResponse(
  data: unknown,
  status: number,
  request: Request,
  env: Env,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...getCorsHeaders(request, env),
      ...extraHeaders,
    },
  });
}

function getPaymentSigningSecret(env: Env, request: Request): string | null {
  if (hasLiveRazorpayConfig(env) && env.RAZORPAY_KEY_SECRET) {
    return env.RAZORPAY_KEY_SECRET;
  }
  if (env.ALLOW_DEV_MOCK_PAYMENTS === 'true' && isLocalHostname(request.url)) {
    return env.LOCAL_SIGNING_SECRET || 'techie07-local-dev-hmac-secret';
  }
  return null;
}

function getWebhookSigningSecret(env: Env, request: Request): string | null {
  if (!isPlaceholderSecret(env.RAZORPAY_WEBHOOK_SECRET) && env.RAZORPAY_WEBHOOK_SECRET) {
    return env.RAZORPAY_WEBHOOK_SECRET;
  }
  if (env.ALLOW_DEV_MOCK_PAYMENTS === 'true' && isLocalHostname(request.url)) {
    return env.LOCAL_SIGNING_SECRET || 'techie07-local-dev-hmac-secret';
  }
  return null;
}

async function mintSignedDownloadUrl(
  env: Env,
  request: Request,
  project: ServerCatalogEntry,
  orderId: string
): Promise<{ downloadUrl: string; expiresInSeconds: number }> {
  const ttl = Math.max(60, Math.min(900, Number(env.DOWNLOAD_TTL_SECONDS || 900)));

  if (hasRealR2PresignConfig(env)) {
    const downloadUrl = await generateR2PresignedGetUrl({
      accountId: env.R2_ACCOUNT_ID!,
      accessKeyId: env.R2_ACCESS_KEY_ID!,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
      bucketName: env.R2_BUCKET_NAME || 'techie07-private-archives',
      objectKey: project.r2ObjectKey,
      downloadFilename: project.filename,
      expiresInSeconds: ttl,
    });
    return { downloadUrl, expiresInSeconds: ttl };
  }

  // Local Wrangler / Miniflare R2 signed proxy token
  const localSecret = env.LOCAL_SIGNING_SECRET || 'techie07-local-dev-hmac-secret';
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const token = await createLocalSignedDownloadToken(
    {
      orderId,
      key: project.r2ObjectKey,
      filename: project.filename,
      exp,
    },
    localSecret
  );
  const reqUrl = new URL(request.url);
  const downloadUrl = `${reqUrl.origin}/api/local-r2-download?token=${encodeURIComponent(token)}`;
  return { downloadUrl, expiresInSeconds: ttl };
}

async function insertPendingOrder(
  env: Env,
  orderId: string,
  project: ServerCatalogEntry,
  buyerEmail: string | null,
  maxDownloads: number,
  nowIso: string
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO orders (order_id, project_id, amount, currency, status, buyer_email, download_count, max_downloads, created_at)
     VALUES (?, ?, ?, 'INR', 'PENDING', ?, 0, ?, ?)`
  )
    .bind(orderId, project.id, project.amountPaise, buyerEmail, maxDownloads, nowIso)
    .run();
}

async function handleCreateOrder(request: Request, env: Env): Promise<Response> {
  let body: { projectId?: unknown; buyerEmail?: unknown };
  try {
    body = (await request.json()) as { projectId?: unknown; buyerEmail?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
  }

  const projectId = typeof body.projectId === 'string' ? body.projectId.trim() : '';
  const project = SERVER_CATALOG[projectId];
  if (!project) {
    return jsonResponse({ error: 'Unknown projectId' }, 404, request, env);
  }

  const buyerEmail =
    typeof body.buyerEmail === 'string' && body.buyerEmail.includes('@')
      ? body.buyerEmail.trim().slice(0, 120)
      : null;

  const maxDownloads = Math.max(1, Number(env.MAX_DOWNLOADS_PER_ORDER || 5));
  const nowIso = new Date().toISOString();

  if (hasLiveRazorpayConfig(env)) {
    const authHeader = 'Basic ' + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: project.amountPaise,
        currency: 'INR',
        receipt: `t07_${Date.now()}`,
        notes: { projectId: project.id },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      logJson('error', 'razorpay_order_creation_failed', { status: rzpRes.status, projectId });
      return jsonResponse({ error: 'Payment gateway order creation failed', detail: errText.slice(0, 200) }, 502, request, env);
    }

    const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: 'INR' };

    await insertPendingOrder(env, rzpOrder.id, project, buyerEmail, maxDownloads, nowIso);

    logJson('info', 'order_created', { orderId: rzpOrder.id, projectId: project.id, mode: 'razorpay' });

    return jsonResponse(
      {
        orderId: rzpOrder.id,
        amount: project.amountPaise,
        currency: 'INR',
        keyId: env.RAZORPAY_KEY_ID,
        mode: 'razorpay',
        project: {
          id: project.id,
          title: project.title,
          filename: project.filename,
          priceInr: project.priceInr,
        },
      },
      200,
      request,
      env
    );
  }

  // Local Sandbox Mode (strictly gated)
  const signingSecret = getPaymentSigningSecret(env, request);
  if (!signingSecret) {
    return jsonResponse({ error: 'Razorpay credentials are not configured on this server' }, 503, request, env);
  }

  const orderId = `order_T07${generateSecureHexToken(6).toUpperCase()}`;
  const mockPaymentId = `pay_T07${generateSecureHexToken(6).toUpperCase()}`;
  const mockSignature = await computeHmacSha256Hex(`${orderId}|${mockPaymentId}`, signingSecret);

  await insertPendingOrder(env, orderId, project, buyerEmail, maxDownloads, nowIso);

  logJson('info', 'order_created', { orderId, projectId: project.id, mode: 'local_sandbox' });

  return jsonResponse(
    {
      orderId,
      amount: project.amountPaise,
      currency: 'INR',
      keyId: null,
      mode: 'local_sandbox',
      project: {
        id: project.id,
        title: project.title,
        filename: project.filename,
        priceInr: project.priceInr,
      },
      devMockAuth: {
        paymentId: mockPaymentId,
        signature: mockSignature,
      },
    },
    200,
    request,
    env
  );
}

async function handleVerifyPayment(request: Request, env: Env): Promise<Response> {
  let body: {
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
  }

  const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
  const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
  const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

  if (!orderId || !paymentId || !signature) {
    return jsonResponse({ error: 'Missing required payment verification fields' }, 400, request, env);
  }

  const signingSecret = getPaymentSigningSecret(env, request);
  if (!signingSecret) {
    return jsonResponse({ error: 'Verification secret unavailable' }, 503, request, env);
  }

  const order = await env.DB.prepare('SELECT * FROM orders WHERE order_id = ?').bind(orderId).first<OrderRow>();
  if (!order) {
    return jsonResponse({ error: 'Order not found' }, 404, request, env);
  }

  const project = SERVER_CATALOG[order.project_id];
  if (!project) {
    return jsonResponse({ error: 'Catalog item no longer exists' }, 404, request, env);
  }

  const expectedSignature = await computeHmacSha256Hex(`${orderId}|${paymentId}`, signingSecret);
  const validSignature = await timingSafeEqualStrings(signature, expectedSignature);

  if (!validSignature) {
    logJson('warn', 'signature_verification_failed', { orderId, paymentId });
    return jsonResponse({ error: 'Invalid payment signature', unlocked: false }, 401, request, env);
  }

  // Enforce idempotency against conflicting payment IDs
  if (order.payment_id && order.payment_id !== paymentId) {
    logJson('warn', 'payment_id_conflict', { orderId, existingPaymentId: order.payment_id, paymentId });
    return jsonResponse({ error: 'Order already settled with another payment ID' }, 409, request, env);
  }

  if (order.download_count >= order.max_downloads) {
    return jsonResponse(
      { error: `Maximum download links (${order.max_downloads}) reached for this order` },
      429,
      request,
      env
    );
  }

  const receiptToken = order.receipt_token || `t07_rcpt_${generateSecureHexToken(20)}`;
  const paidAt = order.paid_at || new Date().toISOString();

  const updated = await env.DB.prepare(
    `UPDATE orders
     SET status = 'PAID',
         payment_id = COALESCE(payment_id, ?),
         receipt_token = COALESCE(receipt_token, ?),
         paid_at = COALESCE(paid_at, ?),
         download_count = download_count + 1
     WHERE order_id = ? AND download_count < max_downloads
     RETURNING *`
  )
    .bind(paymentId, receiptToken, paidAt, orderId)
    .first<OrderRow>();

  if (!updated) {
    return jsonResponse({ error: 'Download entitlement exhausted for this order' }, 429, request, env);
  }

  const { downloadUrl, expiresInSeconds } = await mintSignedDownloadUrl(env, request, project, orderId);

  logJson('info', 'payment_verified_and_unlocked', {
    orderId,
    projectId: project.id,
    downloadCount: updated.download_count,
  });

  return jsonResponse(
    {
      unlocked: true,
      projectId: project.id,
      orderId: updated.order_id,
      paymentId: updated.payment_id || paymentId,
      filename: project.filename,
      downloadUrl,
      expiresInSeconds,
      receiptToken: updated.receipt_token,
      downloadCount: updated.download_count,
      maxDownloads: updated.max_downloads,
      amountInr: Math.round(updated.amount / 100),
      paidAt: updated.paid_at,
    },
    200,
    request,
    env
  );
}

async function handleRazorpayWebhook(request: Request, env: Env): Promise<Response> {
  const webhookSecret = getWebhookSigningSecret(env, request);
  if (!webhookSecret) {
    return jsonResponse({ error: 'Webhook secret not configured' }, 503, request, env);
  }

  const signatureHeader = request.headers.get('X-Razorpay-Signature') || '';
  if (!signatureHeader) {
    return jsonResponse({ error: 'Missing X-Razorpay-Signature header' }, 401, request, env);
  }

  // Razorpay webhooks are small bounded JSON payloads
  const rawBody = await request.text();
  const expectedSig = await computeHmacSha256Hex(rawBody, webhookSecret);
  const valid = await timingSafeEqualStrings(signatureHeader.trim(), expectedSig);

  if (!valid) {
    logJson('warn', 'webhook_signature_invalid');
    return jsonResponse({ error: 'Invalid webhook signature' }, 401, request, env);
  }

  let eventPayload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
        };
      };
    };
  };

  try {
    eventPayload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: 'Invalid webhook JSON' }, 400, request, env);
  }

  if (eventPayload.event !== 'payment.captured') {
    return jsonResponse({ ok: true, ignored: eventPayload.event || 'unknown' }, 200, request, env);
  }

  const entity = eventPayload.payload?.payment?.entity;
  const paymentId = entity?.id;
  const orderId = entity?.order_id;

  if (!paymentId || !orderId) {
    return jsonResponse({ error: 'Missing payment entity identifiers' }, 400, request, env);
  }

  const existingEvent = await env.DB.prepare('SELECT event_key FROM webhook_events WHERE event_key = ?')
    .bind(paymentId)
    .first<{ event_key: string }>();

  if (existingEvent) {
    return jsonResponse({ ok: true, duplicate: true }, 200, request, env);
  }

  const existingOrder = await env.DB.prepare('SELECT * FROM orders WHERE order_id = ?').bind(orderId).first<OrderRow>();
  if (!existingOrder) {
    return jsonResponse({ error: 'Order not found for webhook' }, 404, request, env);
  }

  if (typeof entity?.amount === 'number' && entity.amount !== existingOrder.amount) {
    logJson('error', 'webhook_amount_mismatch', { orderId, expected: existingOrder.amount, got: entity.amount });
    return jsonResponse({ error: 'Amount mismatch' }, 400, request, env);
  }

  const nowIso = new Date().toISOString();
  const receiptToken = existingOrder.receipt_token || `t07_rcpt_${generateSecureHexToken(20)}`;

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO webhook_events (event_key, order_id, event_type, received_at) VALUES (?, ?, 'payment.captured', ?)`
    ).bind(paymentId, orderId, nowIso),
    env.DB.prepare(
      `UPDATE orders
       SET status = 'PAID',
           payment_id = COALESCE(payment_id, ?),
           receipt_token = COALESCE(receipt_token, ?),
           paid_at = COALESCE(paid_at, ?)
       WHERE order_id = ?`
    ).bind(paymentId, receiptToken, nowIso, orderId),
  ]);

  logJson('info', 'webhook_payment_captured', { orderId, paymentId });
  return jsonResponse({ ok: true, orderId, status: 'PAID' }, 200, request, env);
}

async function handleRecoverDownload(request: Request, env: Env): Promise<Response> {
  let body: { receiptToken?: unknown };
  try {
    body = (await request.json()) as { receiptToken?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
  }

  const receiptToken = typeof body.receiptToken === 'string' ? body.receiptToken.trim() : '';
  if (!receiptToken) {
    return jsonResponse({ error: 'receiptToken is required' }, 400, request, env);
  }

  const order = await env.DB.prepare('SELECT * FROM orders WHERE receipt_token = ?')
    .bind(receiptToken)
    .first<OrderRow>();

  if (!order) {
    return jsonResponse({ error: 'Receipt token not found' }, 404, request, env);
  }

  if (order.status !== 'PAID') {
    return jsonResponse({ error: 'Order payment is not settled yet' }, 403, request, env);
  }

  if (order.download_count >= order.max_downloads) {
    return jsonResponse(
      { error: `Maximum download links (${order.max_downloads}) reached for this order` },
      429,
      request,
      env
    );
  }

  const project = SERVER_CATALOG[order.project_id];
  if (!project) {
    return jsonResponse({ error: 'Catalog item missing' }, 404, request, env);
  }

  const updated = await env.DB.prepare(
    `UPDATE orders
     SET download_count = download_count + 1
     WHERE order_id = ? AND download_count < max_downloads
     RETURNING *`
  )
    .bind(order.order_id)
    .first<OrderRow>();

  if (!updated) {
    return jsonResponse(
      { error: `Maximum download links (${order.max_downloads}) reached for this order` },
      429,
      request,
      env
    );
  }

  const { downloadUrl, expiresInSeconds } = await mintSignedDownloadUrl(env, request, project, order.order_id);

  logJson('info', 'download_recovered', {
    orderId: order.order_id,
    downloadCount: updated.download_count,
  });

  return jsonResponse(
    {
      unlocked: true,
      projectId: project.id,
      title: project.title,
      filename: project.filename,
      size: project.size,
      orderId: updated.order_id,
      paymentId: updated.payment_id || 'settled_via_webhook',
      receiptToken: updated.receipt_token,
      downloadUrl,
      expiresInSeconds,
      downloadCount: updated.download_count,
      maxDownloads: updated.max_downloads,
      amountInr: Math.round(updated.amount / 100),
      paidAt: updated.paid_at,
    },
    200,
    request,
    env
  );
}

async function handleLocalR2Download(request: Request, env: Env): Promise<Response> {
  // Never serve R2 files through the Worker if real S3 presigning is configured in production
  if (hasRealR2PresignConfig(env)) {
    return jsonResponse({ error: 'Direct pre-signed R2 URLs are enforced in production' }, 403, request, env);
  }

  const url = new URL(request.url);
  const token = url.searchParams.get('token') || '';
  const localSecret = env.LOCAL_SIGNING_SECRET || 'techie07-local-dev-hmac-secret';
  const verified = await verifyLocalSignedDownloadToken(token, localSecret);

  if (!verified.valid) {
    const msg = verified.reason === 'expired' ? 'Request has expired' : 'Access Denied';
    return jsonResponse({ error: msg }, 403, request, env);
  }

  const object = await env.ARCHIVES_BUCKET.get(verified.payload.key);
  if (!object || !object.body) {
    return jsonResponse({ error: 'Archive object missing from private R2 bucket' }, 404, request, env);
  }

  return new Response(object.body, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${verified.payload.filename}"`,
      'Cache-Control': 'no-store',
      ...getCorsHeaders(request, env),
    },
  });
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: getCorsHeaders(request, env),
      });
    }

    const url = new URL(request.url);

    try {
      if (request.method === 'GET' && url.pathname === '/api/health') {
        return jsonResponse(
          {
            ok: true,
            service: 'techie07-backend',
            mode: hasLiveRazorpayConfig(env) ? 'razorpay' : 'local_sandbox',
          },
          200,
          request,
          env
        );
      }

      if (request.method === 'GET' && url.pathname === '/api/catalog') {
        return jsonResponse({ projects: getPublicCatalog() }, 200, request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/create-order') {
        return await handleCreateOrder(request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/verify-payment') {
        return await handleVerifyPayment(request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/webhooks/razorpay') {
        return await handleRazorpayWebhook(request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/recover-download') {
        return await handleRecoverDownload(request, env);
      }

      if (request.method === 'GET' && url.pathname === '/api/local-r2-download') {
        return await handleLocalR2Download(request, env);
      }

      return jsonResponse({ error: 'Not found' }, 404, request, env);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      logJson('error', 'unhandled_worker_error', { path: url.pathname, error: msg });
      return jsonResponse({ error: 'Internal server error' }, 500, request, env);
    }
  },
} satisfies ExportedHandler<Env>;
