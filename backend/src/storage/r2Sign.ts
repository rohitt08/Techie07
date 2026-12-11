import { hmacSha256Bytes, sha256Hex, toHex } from '../crypto/hmac';

const encoder = new TextEncoder();

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

function encodeS3Path(path: string): string {
  return path
    .split('/')
    .map((segment) => encodeRfc3986(segment))
    .join('/');
}

export interface R2PresignOptions {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  objectKey: string;
  downloadFilename: string;
  expiresInSeconds?: number;
  now?: Date;
}

/**
 * Generates an AWS Signature Version 4 (AWS4-HMAC-SHA256) pre-signed GET URL
 * for a strictly private Cloudflare R2 bucket, forcing `attachment` download headers.
 */
export async function generateR2PresignedGetUrl(opts: R2PresignOptions): Promise<string> {
  const ttl = Math.max(60, Math.min(900, opts.expiresInSeconds ?? 900));
  const now = opts.now ?? new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const region = 'auto';
  const service = 's3';
  const host = `${opts.accountId}.r2.cloudflarestorage.com`;
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const cleanKey = opts.objectKey.replace(/^\/+/, '');
  const canonicalUri = `/${encodeRfc3986(opts.bucketName)}/${encodeS3Path(cleanKey)}`;

  const safeFilename = opts.downloadFilename.replace(/["\r\n;/\\]/g, '_');

  const queryEntries: Array<[string, string]> = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${opts.accessKeyId}/${credentialScope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(ttl)],
    ['X-Amz-SignedHeaders', 'host'],
    ['response-content-disposition', `attachment; filename="${safeFilename}"`],
  ];

  queryEntries.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const canonicalQueryString = queryEntries
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join('&');

  const canonicalHeaders = `host:${host}\n`;
  const canonicalRequest = [
    'GET',
    canonicalUri,
    canonicalQueryString,
    canonicalHeaders,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const hashedCanonicalRequest = await sha256Hex(canonicalRequest);
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, hashedCanonicalRequest].join('\n');

  const kDate = await hmacSha256Bytes(encoder.encode(`AWS4${opts.secretAccessKey}`), dateStamp);
  const kRegion = await hmacSha256Bytes(kDate, region);
  const kService = await hmacSha256Bytes(kRegion, service);
  const kSigning = await hmacSha256Bytes(kService, 'aws4_request');
  const signatureBytes = await hmacSha256Bytes(kSigning, stringToSign);
  const signature = toHex(signatureBytes);

  return `https://${host}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
}
