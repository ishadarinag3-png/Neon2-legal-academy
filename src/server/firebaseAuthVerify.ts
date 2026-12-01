import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface VerifiedLearner {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
}

export type VerifyIdTokenFn = (idToken: string) => Promise<VerifiedLearner>;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SECURE_TOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedProjectId: string | null = null;
let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiresAt = 0;

export function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;

  const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as { projectId?: unknown };
  if (typeof parsed.projectId !== 'string' || !parsed.projectId.trim()) {
    throw new Error('Firebase projectId is missing in firebase-applet-config.json');
  }
  cachedProjectId = parsed.projectId.trim();
  return cachedProjectId;
}

function decodeBase64UrlToBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, 'base64');
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 300;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 300;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return 300;
  return Math.min(seconds, 6 * 60 * 60);
}

async function fetchGoogleSecureTokenCerts(
  fetchImpl: typeof fetch = fetch
): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }

  const response = await fetchImpl(SECURE_TOKEN_CERTS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Could not fetch Google public certificates to verify sign-in token.');
  }

  const certs = (await response.json()) as Record<string, string>;
  const maxAgeSeconds = parseMaxAgeSeconds(response.headers.get('cache-control'));
  cachedCerts = certs;
  cachedCertsExpiresAt = now + maxAgeSeconds * 1000;
  return certs;
}

export async function verifyFirebaseIdToken(
  idToken: string,
  options?: {
    projectId?: string;
    fetchImpl?: typeof fetch;
    nowSeconds?: number;
  }
): Promise<VerifiedLearner> {
  const trimmed = idToken.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed authentication token.');
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(decodeBase64UrlToBuffer(encodedHeader).toString('utf8')) as Record<
      string,
      unknown
    >;
    payload = JSON.parse(decodeBase64UrlToBuffer(encodedPayload).toString('utf8')) as Record<
      string,
      unknown
    >;
  } catch {
    throw new Error('Invalid authentication token encoding.');
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Unsupported authentication token algorithm or key ID.');
  }

  const projectId = options?.projectId ?? getFirebaseProjectId();
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  const nowSeconds = options?.nowSeconds ?? Math.floor(Date.now() / 1000);
  const clockSkewSeconds = 300;

  if (payload.aud !== projectId) {
    throw new Error('Authentication token audience does not match this project.');
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error('Authentication token issuer does not match this project.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 128) {
    throw new Error('Authentication token subject (UID) is invalid.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds - clockSkewSeconds) {
    throw new Error('Authentication token has expired. Please sign in again.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSeconds + clockSkewSeconds) {
    throw new Error('Authentication token issued-at timestamp is invalid.');
  }
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSeconds + clockSkewSeconds) {
    throw new Error('Authentication time claim is invalid.');
  }

  const certs = await fetchGoogleSecureTokenCerts(options?.fetchImpl);
  const certPem = certs[header.kid];
  if (typeof certPem !== 'string' || !certPem.includes('BEGIN CERTIFICATE')) {
    throw new Error('Authentication token signing certificate was not found.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${encodedHeader}.${encodedPayload}`);
  verifier.end();

  const signatureBuffer = decodeBase64UrlToBuffer(encodedSignature);
  const isValid = verifier.verify(certPem, signatureBuffer);
  if (!isValid) {
    throw new Error('Authentication token signature verification failed.');
  }

  return {
    uid: payload.sub.trim(),
    email: typeof payload.email === 'string' ? payload.email : null,
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === 'string' ? payload.name : null,
  };
}

export function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}
