import { getPublicCatalog, SERVER_CATALOG, type ServerCatalogEntry } from './catalog';
import {
  computeHmacSha256Hex,
  generateSecureHexToken,
  timingSafeEqualStrings,
} from './crypto/hmac';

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

const MAX_BODY_BYTES = 16 * 1024;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HEX_64_REGEX = /^[0-9a-f]{64}$/i;

function logJson(level: 'info' | 'warn' | 'error', message: string, meta: Record<string, unknown> = {}) {
  const line = JSON.stringify({ level, message, timestamp: new Date().toISOString(), ...meta });
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

function hasLiveRazorpayConfig(env: Env): boolean {
  return Boolean(env.RAZORPAY_KEY_ID?.trim() && env.RAZORPAY_KEY_SECRET?.trim());
}

function hasDownloadSigningSecret(env: Env): boolean {
  return Boolean(env.RAZORPAY_KEY_SECRET?.trim() || env.R2_SECRET_ACCESS_KEY?.trim());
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
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      ...getCorsHeaders(request, env),
      ...extraHeaders,
    },
  });
}

async function readBoundedText(
  request: Request,
  maxBytes: number = MAX_BODY_BYTES
): Promise<{ ok: true; text: string } | { ok: false; status: number; error: string }> {
  const lenHeader = request.headers.get('Content-Length');
  if (lenHeader && Number(lenHeader) > maxBytes) {
    return { ok: false, status: 413, error: 'Payload too large' };
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    return { ok: false, status: 413, error: 'Payload too large' };
  }
  return { ok: true, text };
}

function buildLifetimeDownloadUrl(request: Request, receiptToken: string): string {
  const origin = new URL(request.url).origin;
  return `${origin}/api/download?token=${encodeURIComponent(receiptToken)}`;
}

async function handleLifetimeDownload(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const receiptToken = (url.searchParams.get('token') || '').trim();

  if (!receiptToken || !receiptToken.startsWith('t07_rcpt_') || receiptToken.length > 128) {
    return jsonResponse({ error: 'Invalid download token' }, 403, request, env);
  }

  const order = await env.DB.prepare('SELECT * FROM orders WHERE receipt_token = ?')
    .bind(receiptToken)
    .first<OrderRow>();

  if (!order || order.status !== 'PAID') {
    return jsonResponse({ error: 'Order is not verified or unlocked' }, 403, request, env);
  }

  const project = SERVER_CATALOG[order.project_id];
  if (!project) {
    return jsonResponse({ error: 'Catalog item missing' }, 404, request, env);
  }

  if (project.externalUrl) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: project.externalUrl,
        'Cache-Control': 'private, no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
      },
    });
  }

  const obj = await env.ARCHIVES_BUCKET.get(project.r2ObjectKey);
  if (!obj) {
    return jsonResponse({ error: 'Archive unavailable in R2 storage' }, 404, request, env);
  }

function getContentTypeForFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.zip')) return 'application/zip';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.txt') || lower.endsWith('.md')) return 'text/plain; charset=utf-8';
  return 'application/octet-stream';
}

  const safeFilename = project.filename.replace(/["\r\n;/\\]/g, '_');
  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': getContentTypeForFilename(safeFilename),
      'Content-Disposition': `attachment; filename="${safeFilename}"`,
      'Content-Length': String(obj.size),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    },
  });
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
  if (!hasLiveRazorpayConfig(env) || !hasDownloadSigningSecret(env)) {
    return jsonResponse({ error: 'Payment or storage credentials are not configured on this server' }, 503, request, env);
  }

  const rawResult = await readBoundedText(request);
  if (!rawResult.ok) {
    return jsonResponse({ error: rawResult.error }, rawResult.status, request, env);
  }

  let body: { projectId?: unknown; buyerEmail?: unknown };
  try {
    body = JSON.parse(rawResult.text) as { projectId?: unknown; buyerEmail?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
  }

  const projectId = typeof body.projectId === 'string' ? body.projectId.trim() : '';
  if (!projectId || projectId.length > 64) {
    return jsonResponse({ error: 'Invalid projectId' }, 400, request, env);
  }

  const project = SERVER_CATALOG[projectId];
  if (!project) {
    return jsonResponse({ error: 'Unknown projectId' }, 404, request, env);
  }

  // Verify the paid .zip actually exists in R2 BEFORE creating a Razorpay charge order
  if (!project.externalUrl) {
    const archiveHead = await env.ARCHIVES_BUCKET.head(project.r2ObjectKey);
    if (!archiveHead) {
      logJson('error', 'archive_missing_in_r2', { projectId: project.id, r2ObjectKey: project.r2ObjectKey });
      return jsonResponse({ error: 'This project archive is currently unavailable' }, 503, request, env);
    }
  }

  const rawEmail = typeof body.buyerEmail === 'string' ? body.buyerEmail.trim() : '';
  const buyerEmail = rawEmail && rawEmail.length <= 120 && EMAIL_REGEX.test(rawEmail) ? rawEmail : null;

  const maxDownloads = Math.max(1, Number(env.MAX_DOWNLOADS_PER_ORDER || 5));
  const nowIso = new Date().toISOString();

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
      receipt: `t07_${Date.now()}_${generateSecureHexToken(4)}`,
      notes: { projectId: project.id },
    }),
  });

  if (!rzpRes.ok) {
    const errText = await rzpRes.text();
    logJson('error', 'razorpay_order_creation_failed', { status: rzpRes.status, projectId });
    return jsonResponse(
      { error: 'Payment gateway order creation failed', detail: errText.slice(0, 200) },
      502,
      request,
      env
    );
  }

  const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: 'INR' };

  await insertPendingOrder(env, rzpOrder.id, project, buyerEmail, maxDownloads, nowIso);

  logJson('info', 'order_created', { orderId: rzpOrder.id, projectId: project.id });

  return jsonResponse(
    {
      orderId: rzpOrder.id,
      amount: project.amountPaise,
      currency: 'INR',
      keyId: env.RAZORPAY_KEY_ID!,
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

async function handleVerifyPayment(request: Request, env: Env): Promise<Response> {
  if (!hasLiveRazorpayConfig(env) || !hasDownloadSigningSecret(env)) {
    return jsonResponse({ error: 'Server payment or storage secrets are not configured' }, 503, request, env);
  }

  const rawResult = await readBoundedText(request);
  if (!rawResult.ok) {
    return jsonResponse({ error: rawResult.error }, rawResult.status, request, env);
  }

  let body: {
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
  };
  try {
    body = JSON.parse(rawResult.text) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
  }

  const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
  const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
  const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

  if (!orderId || !paymentId || !signature || orderId.length > 64 || paymentId.length > 64) {
    return jsonResponse({ error: 'Missing or invalid payment verification fields' }, 400, request, env);
  }

  if (!HEX_64_REGEX.test(signature)) {
    return jsonResponse({ error: 'Invalid payment signature', unlocked: false }, 401, request, env);
  }

  const order = await env.DB.prepare('SELECT * FROM orders WHERE order_id = ?').bind(orderId).first<OrderRow>();
  if (!order) {
    return jsonResponse({ error: 'Order not found' }, 404, request, env);
  }

  const project = SERVER_CATALOG[order.project_id];
  if (!project) {
    return jsonResponse({ error: 'Catalog item no longer exists' }, 404, request, env);
  }

  const expectedSignature = await computeHmacSha256Hex(`${orderId}|${paymentId}`, env.RAZORPAY_KEY_SECRET!);
  const validSignature = await timingSafeEqualStrings(signature.toLowerCase(), expectedSignature);

  if (!validSignature) {
    logJson('warn', 'signature_verification_failed', { orderId, paymentId });
    return jsonResponse({ error: 'Invalid payment signature', unlocked: false }, 401, request, env);
  }

  if (order.payment_id && order.payment_id !== paymentId) {
    logJson('warn', 'payment_id_conflict', { orderId, existingPaymentId: order.payment_id, paymentId });
    return jsonResponse({ error: 'Order already settled with another payment ID' }, 409, request, env);
  }

  const receiptToken = order.receipt_token || `t07_rcpt_${generateSecureHexToken(20)}`;
  const paidAt = order.paid_at || new Date().toISOString();

  const updated = await env.DB.prepare(
    `UPDATE orders
     SET status = 'PAID',
         payment_id = COALESCE(payment_id, ?),
         receipt_token = COALESCE(receipt_token, ?),
         paid_at = COALESCE(paid_at, ?)
     WHERE order_id = ?
       AND (payment_id IS NULL OR payment_id = ?)
     RETURNING *`
  )
    .bind(paymentId, receiptToken, paidAt, orderId, paymentId)
    .first<OrderRow>();

  if (!updated || !updated.receipt_token) {
    return jsonResponse({ error: 'Order already settled with another payment ID' }, 409, request, env);
  }

  const downloadUrl = buildLifetimeDownloadUrl(request, updated.receipt_token);

  logJson('info', 'payment_verified_and_unlocked', {
    orderId,
    projectId: project.id,
  });

  return jsonResponse(
    {
      unlocked: true,
      projectId: project.id,
      orderId: updated.order_id,
      paymentId: updated.payment_id || paymentId,
      filename: project.filename,
      downloadUrl,
      receiptToken: updated.receipt_token,
      amountInr: Math.round(updated.amount / 100),
      paidAt: updated.paid_at,
    },
    200,
    request,
    env
  );
}

const WEBHOOK_MAX_BODY_BYTES = 256 * 1024;

async function handleRazorpayWebhook(request: Request, env: Env): Promise<Response> {
  const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return jsonResponse({ error: 'Webhook secret not configured' }, 503, request, env);
  }

  const signatureHeader = (request.headers.get('X-Razorpay-Signature') || '').trim();
  if (!signatureHeader) {
    return jsonResponse({ error: 'Missing X-Razorpay-Signature header' }, 401, request, env);
  }

  if (!HEX_64_REGEX.test(signatureHeader)) {
    return jsonResponse({ error: 'Invalid webhook signature' }, 401, request, env);
  }

  const rawResult = await readBoundedText(request, WEBHOOK_MAX_BODY_BYTES);
  if (!rawResult.ok) {
    return jsonResponse({ error: rawResult.error }, rawResult.status, request, env);
  }

  const expectedSig = await computeHmacSha256Hex(rawResult.text, webhookSecret);
  const valid = await timingSafeEqualStrings(signatureHeader.toLowerCase(), expectedSig);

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
    eventPayload = JSON.parse(rawResult.text);
  } catch {
    return jsonResponse({ error: 'Invalid webhook JSON' }, 400, request, env);
  }

  if (eventPayload.event !== 'payment.captured') {
    return jsonResponse({ ok: true, ignored: eventPayload.event || 'unknown' }, 200, request, env);
  }

  const entity = eventPayload.payload?.payment?.entity;
  const paymentId = typeof entity?.id === 'string' ? entity.id.trim() : '';
  const orderId = typeof entity?.order_id === 'string' ? entity.order_id.trim() : '';

  if (!paymentId || !orderId) {
    logJson('warn', 'webhook_missing_identifiers', { paymentId, orderId });
    return jsonResponse({ ok: true, ignored: 'missing_identifiers' }, 200, request, env);
  }

  const existingOrder = await env.DB.prepare('SELECT * FROM orders WHERE order_id = ?').bind(orderId).first<OrderRow>();
  if (!existingOrder) {
    logJson('warn', 'webhook_order_not_found', { orderId, paymentId });
    return jsonResponse({ ok: true, ignored: 'order_not_found' }, 200, request, env);
  }

  if (typeof entity?.amount === 'number' && entity.amount !== existingOrder.amount) {
    logJson('error', 'webhook_amount_mismatch', { orderId, expected: existingOrder.amount, got: entity.amount });
    return jsonResponse({ error: 'Amount mismatch' }, 400, request, env);
  }

  const nowIso = new Date().toISOString();
  const insertResult = await env.DB.prepare(
    `INSERT OR IGNORE INTO webhook_events (event_key, order_id, event_type, received_at) VALUES (?, ?, 'payment.captured', ?)`
  )
    .bind(paymentId, orderId, nowIso)
    .run();

  if ((insertResult.meta?.changes ?? 0) === 0) {
    return jsonResponse({ ok: true, duplicate: true }, 200, request, env);
  }

  const receiptToken = existingOrder.receipt_token || `t07_rcpt_${generateSecureHexToken(20)}`;
  await env.DB.prepare(
    `UPDATE orders
     SET status = 'PAID',
         payment_id = COALESCE(payment_id, ?),
         receipt_token = COALESCE(receipt_token, ?),
         paid_at = COALESCE(paid_at, ?)
     WHERE order_id = ?`
  )
    .bind(paymentId, receiptToken, nowIso, orderId)
    .run();

  logJson('info', 'webhook_payment_captured', { orderId, paymentId });
  return jsonResponse({ ok: true, orderId, status: 'PAID' }, 200, request, env);
}

async function handleRecoverDownload(request: Request, env: Env): Promise<Response> {
  if (!hasDownloadSigningSecret(env)) {
    return jsonResponse({ error: 'Download signing secret is not configured' }, 503, request, env);
  }

  const rawResult = await readBoundedText(request);
  if (!rawResult.ok) {
    return jsonResponse({ error: rawResult.error }, rawResult.status, request, env);
  }

  let body: { receiptToken?: unknown };
  try {
    body = JSON.parse(rawResult.text) as { receiptToken?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
  }

  const receiptToken = typeof body.receiptToken === 'string' ? body.receiptToken.trim() : '';
  if (!receiptToken || receiptToken.length > 128) {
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

  const project = SERVER_CATALOG[order.project_id];
  if (!project) {
    return jsonResponse({ error: 'Catalog item missing' }, 404, request, env);
  }

  const downloadUrl = buildLifetimeDownloadUrl(request, order.receipt_token || receiptToken);

  logJson('info', 'download_recovered', {
    orderId: order.order_id,
  });

  return jsonResponse(
    {
      unlocked: true,
      projectId: project.id,
      title: project.title,
      filename: project.filename,
      size: project.size,
      orderId: order.order_id,
      paymentId: order.payment_id || 'settled_via_webhook',
      receiptToken: order.receipt_token || receiptToken,
      downloadUrl,
      amountInr: Math.round(order.amount / 100),
      paidAt: order.paid_at,
    },
    200,
    request,
    env
  );
}

const RATE_LIMIT_BUCKETS = new Map<string, number[]>();

function checkRateLimit(
  request: Request,
  routeKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || 'local';
  const bucketKey = `${routeKey}:${ip}`;
  const now = Date.now();
  const cutoff = now - windowMs;

  const recent = (RATE_LIMIT_BUCKETS.get(bucketKey) || []).filter((ts) => ts > cutoff);
  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  RATE_LIMIT_BUCKETS.set(bucketKey, recent);

  // Opportunistic cleanup so map stays bounded under load
  if (RATE_LIMIT_BUCKETS.size > 1000) {
    for (const [k, list] of RATE_LIMIT_BUCKETS) {
      const kept = list.filter((ts) => ts > cutoff);
      if (kept.length === 0) RATE_LIMIT_BUCKETS.delete(k);
      else RATE_LIMIT_BUCKETS.set(k, kept);
    }
  }

  return { allowed: true };
}

let statsTableReady = false;

async function ensureStatsTable(env: Env): Promise<void> {
  if (statsTableReady) return;
  await env.DB.prepare(
    'CREATE TABLE IF NOT EXISTS site_stats (key TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0)'
  ).run();
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO site_stats (key, value) VALUES (?, 0)').bind('views'),
    env.DB.prepare('INSERT OR IGNORE INTO site_stats (key, value) VALUES (?, 0)').bind('visits'),
  ]);
  statsTableReady = true;
}

async function readSiteStats(env: Env): Promise<{ views: number; visits: number }> {
  await ensureStatsTable(env);
  const rows = await env.DB.prepare('SELECT key, value FROM site_stats WHERE key IN (?, ?)')
    .bind('views', 'visits')
    .all<{ key: string; value: number }>();

  let views = 0;
  let visits = 0;
  for (const row of rows.results || []) {
    if (row.key === 'views') views = Math.max(0, Number(row.value) || 0);
    if (row.key === 'visits') visits = Math.max(0, Number(row.value) || 0);
  }
  return { views, visits };
}

async function handleGetStats(request: Request, env: Env): Promise<Response> {
  const stats = await readSiteStats(env);
  return jsonResponse(stats, 200, request, env);
}

async function handleIncrementStat(request: Request, env: Env): Promise<Response> {
  const body = await readBoundedText(request);
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status, request, env);
  }

  let parsed: { metric?: unknown };
  try {
    parsed = JSON.parse(body.text) as { metric?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400, request, env);
  }

  const metric = parsed.metric;
  if (metric !== 'views' && metric !== 'visits') {
    return jsonResponse({ error: 'Invalid metric' }, 400, request, env);
  }

  await ensureStatsTable(env);
  await env.DB.prepare(
    'INSERT INTO site_stats (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1'
  )
    .bind(metric)
    .run();

  const stats = await readSiteStats(env);
  return jsonResponse(stats, 200, request, env);
}

function enforceRateLimit(
  request: Request,
  env: Env,
  routeKey: string,
  maxRequests: number,
  windowMs = 60_000
): Response | null {
  const result = checkRateLimit(request, routeKey, maxRequests, windowMs);
  if (result.allowed) return null;
  logJson('warn', 'rate_limit_exceeded', { route: routeKey, retryAfterSec: result.retryAfterSec });
  return jsonResponse(
    { error: 'Too many requests. Please try again shortly.' },
    429,
    request,
    env,
    { 'Retry-After': String(result.retryAfterSec) }
  );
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
            service: 'techie07backend',
            mode: 'production',
          },
          200,
          request,
          env
        );
      }

      if (request.method === 'GET' && url.pathname === '/api/catalog') {
        return jsonResponse({ projects: getPublicCatalog() }, 200, request, env);
      }

      if (request.method === 'GET' && url.pathname === '/api/stats') {
        const blocked = enforceRateLimit(request, env, 'stats_get', 30);
        if (blocked) return blocked;
        return await handleGetStats(request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/stats') {
        const blocked = enforceRateLimit(request, env, 'stats_post', 12);
        if (blocked) return blocked;
        return await handleIncrementStat(request, env);
      }

      if (request.method === 'GET' && url.pathname === '/api/download') {
        const blocked = enforceRateLimit(request, env, 'download', 30);
        if (blocked) return blocked;
        return await handleLifetimeDownload(request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/create-order') {
        const blocked = enforceRateLimit(request, env, 'create_order', 10);
        if (blocked) return blocked;
        return await handleCreateOrder(request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/verify-payment') {
        const blocked = enforceRateLimit(request, env, 'verify_payment', 20);
        if (blocked) return blocked;
        return await handleVerifyPayment(request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/webhooks/razorpay') {
        return await handleRazorpayWebhook(request, env);
      }

      if (request.method === 'POST' && url.pathname === '/api/recover-download') {
        const blocked = enforceRateLimit(request, env, 'recover_download', 15);
        if (blocked) return blocked;
        return await handleRecoverDownload(request, env);
      }

      return jsonResponse({ error: 'Not found' }, 404, request, env);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      logJson('error', 'unhandled_worker_error', { path: url.pathname, error: msg });
      return jsonResponse({ error: 'Internal server error' }, 500, request, env);
    }
  },
} satisfies ExportedHandler<Env>;
