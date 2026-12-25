import crypto from 'node:crypto';

const SESSION_COOKIE = 'sp_admin_session';
const STATE_COOKIE = 'sp_li_oauth_state';

function getSigningSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.BLOB_READ_WRITE_TOKEN || 'local-dev-ephemeral-secret';
}

export function isProductionHttps(request) {
  const proto = request.headers.get('x-forwarded-proto') || '';
  const url = request.url || '';
  return proto.includes('https') || url.startsWith('https://');
}

export function getAllowedAdminEmails() {
  const raw =
    process.env.ADMIN_ALLOWED_EMAILS ||
    'prasad.thorat_25uid@sanjivani.edu.in,saiprasadthorat29@gmail.com';
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function parseCookies(request) {
  const header = request.headers.get('cookie') || '';
  const out = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  });
  return out;
}

export function signPayload(payloadObj) {
  const data = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySignedPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getAdminSession(request) {
  const cookies = parseCookies(request);
  return verifySignedPayload(cookies[SESSION_COOKIE]);
}

export function makeSessionCookie(payload, isHttps, maxAgeSec = 86400 * 7) {
  const token = signPayload({ ...payload, exp: Date.now() + maxAgeSec * 1000 });
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(isHttps) {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function makeOAuthStateCookie(stateValue, isHttps) {
  const token = signPayload({ state: stateValue, exp: Date.now() + 600_000 });
  const parts = [
    `${STATE_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=600',
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function verifyOAuthStateCookie(request, incomingState) {
  const cookies = parseCookies(request);
  const parsed = verifySignedPayload(cookies[STATE_COOKIE]);
  if (!parsed || !parsed.state || !incomingState) return false;
  const a = Buffer.from(String(parsed.state));
  const b = Buffer.from(String(incomingState));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function clearOAuthStateCookie(isHttps) {
  const parts = [`${STATE_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function verifyPasscode(submitted) {
  const expected = process.env.ADMIN_PASSCODE || '';
  if (!expected || !submitted) return false;
  const a = Buffer.from(String(submitted));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function isValidSafeUrl(url) {
  if (!url) return true;
  const s = String(url).trim();
  if (s.startsWith('/') && !s.startsWith('//')) return true;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getLinkedInOAuthConfig(request) {
  const clientId = process.env.LINKEDIN_CLIENT_ID || '';
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET || '';
  const url = new URL(request.url);
  const origin = `${request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '')}://${request.headers.get('x-forwarded-host') || url.host}`;
  const redirectUri = process.env.LINKEDIN_REDIRECT_URI || `${origin}/api/linkedin/callback`;
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    redirectUri,
    origin,
  };
}
