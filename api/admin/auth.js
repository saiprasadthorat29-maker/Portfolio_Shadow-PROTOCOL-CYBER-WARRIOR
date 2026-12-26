import {
  clearSessionCookie,
  getAdminSession,
  getLinkedInOAuthConfig,
  isProductionHttps,
  makeSessionCookie,
  verifyPasscode,
} from '../_lib/security.js';
import {
  hasBlobStorage,
  loadPrivateAdminState,
  sanitizeAdminStateForClient,
} from '../_lib/store.js';
import { getSupabaseServerConfig, signInSupabaseAdmin } from '../_lib/supabase.js';

export async function GET(request) {
  try {
    const session = getAdminSession(request);
    const oauth = getLinkedInOAuthConfig(request);
    const sb = getSupabaseServerConfig();
    const adminState = session && hasBlobStorage() ? await loadPrivateAdminState() : null;

    return Response.json({
      authenticated: Boolean(session && session.role === 'admin'),
      adminUser: session ? { via: session.via || 'supabase', role: session.role || 'admin' } : null,
      capabilities: {
        passcodeConfigured: Boolean(process.env.ADMIN_PASSCODE),
        supabaseAuthConfigured: sb.configured,
        linkedinOAuthConfigured: oauth.configured,
        linkedinRedirectUri: oauth.redirectUri,
        blobStorageConfigured: hasBlobStorage(),
        supportedOidcScopes: ['openid', 'profile', 'email'],
        supportedOidcFields: ['sub', 'name', 'given_name', 'family_name', 'picture', 'locale', 'email', 'email_verified'],
        restrictedOrUnavailableViaStandardApi: [
          'headline',
          'about',
          'experience',
          'education',
          'skills',
          'certifications',
          'projects',
          'achievements',
        ],
      },
      adminState: sanitizeAdminStateForClient(adminState),
    });
  } catch (err) {
    console.error('GET /api/admin/auth failed:', err);
    return Response.json({ error: 'Auth status check failed' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const isHttps = isProductionHttps(request);
    const body = await request.json().catch(() => ({}));

    if (body.action === 'logout') {
      return Response.json(
        { ok: true, authenticated: false },
        {
          headers: {
            'Set-Cookie': clearSessionCookie(isHttps),
          },
        }
      );
    }

    if (body.action === 'login') {
      const secret = String(body.password || body.passcode || '');
      if (!secret) {
        return Response.json({ error: 'Password is required.' }, { status: 400 });
      }

      // 1. Primary Role-Based Supabase Auth (using server-held admin email, zero email exposed to UI)
      const sbResult = await signInSupabaseAdmin(secret);
      if (sbResult.ok && sbResult.accessToken) {
        const cookie = makeSessionCookie(
          {
            via: 'supabase',
            role: 'admin',
            uid: sbResult.userId,
            sbToken: sbResult.accessToken,
          },
          isHttps
        );
        return Response.json(
          { ok: true, authenticated: true, via: 'supabase', role: 'admin' },
          { headers: { 'Set-Cookie': cookie } }
        );
      }

      // 2. Server Passcode Fallback (still checks ADMIN_PASSCODE securely with timingSafeEqual)
      if (process.env.ADMIN_PASSCODE && verifyPasscode(secret)) {
        const cookie = makeSessionCookie({ via: 'passcode', role: 'admin' }, isHttps);
        return Response.json(
          { ok: true, authenticated: true, via: 'passcode', role: 'admin' },
          { headers: { 'Set-Cookie': cookie } }
        );
      }

      return Response.json(
        { error: sbResult.error || 'Invalid admin password.' },
        { status: sbResult.status || 401 }
      );
    }

    return Response.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/admin/auth failed:', err);
    return Response.json({ error: 'Authentication request failed' }, { status: 500 });
  }
}
