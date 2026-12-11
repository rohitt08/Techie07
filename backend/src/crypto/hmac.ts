const encoder = new TextEncoder();

export function toHex(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return toHex(digest);
}

export async function hmacSha256Bytes(keyBytes: Uint8Array, message: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(message));
  return new Uint8Array(sig);
}

export async function computeHmacSha256Hex(message: string, secret: string): Promise<string> {
  const bytes = await hmacSha256Bytes(encoder.encode(secret), message);
  return toHex(bytes);
}

/**
 * Constant-time string comparison using SHA-256 normalization + WebCrypto timingSafeEqual
 * so length differences never leak via early-return timing side-channels.
 */
export async function timingSafeEqualStrings(provided: string, expected: string): Promise<boolean> {
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

/**
 * Generates a cryptographically secure random URL-safe hex token.
 */
export function generateSecureHexToken(byteLength = 24): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

export interface LocalSignedTokenPayload {
  orderId: string;
  key: string;
  filename: string;
  exp: number;
}

export async function createLocalSignedDownloadToken(
  payload: LocalSignedTokenPayload,
  secret: string
): Promise<string> {
  const raw = JSON.stringify(payload);
  const encoded = btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const sig = await computeHmacSha256Hex(encoded, secret);
  return `${encoded}.${sig}`;
}

export async function verifyLocalSignedDownloadToken(
  token: string,
  secret: string
): Promise<{ valid: true; payload: LocalSignedTokenPayload } | { valid: false; reason: 'malformed' | 'bad_signature' | 'expired' }> {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'malformed' };
  }
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) {
    return { valid: false, reason: 'malformed' };
  }

  const expectedSig = await computeHmacSha256Hex(encoded, secret);
  const ok = await timingSafeEqualStrings(providedSig, expectedSig);
  if (!ok) {
    return { valid: false, reason: 'bad_signature' };
  }

  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
    const parsed = JSON.parse(atob(padded)) as LocalSignedTokenPayload;
    if (!parsed.key || !parsed.filename || typeof parsed.exp !== 'number') {
      return { valid: false, reason: 'malformed' };
    }
    if (Math.floor(Date.now() / 1000) > parsed.exp) {
      return { valid: false, reason: 'expired' };
    }
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: 'malformed' };
  }
}
