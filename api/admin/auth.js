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

export async function GET(request) {
  try {
    const session = getAdminSession(request);
    const oauth = getLinkedInOAuthConfig(request);
    const adminState = session && hasBlobStorage() ? await loadPrivateAdminState() : null;

    return Response.json({
      authenticated: Boolean(session),
      adminUser: session ? { email: session.email || 'admin', via: session.via || 'passcode' } : null,
      capabilities: {
        passcodeConfigured: Boolean(process.env.ADMIN_PASSCODE),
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
      if (!process.env.ADMIN_PASSCODE) {
        return Response.json(
          { error: 'ADMIN_PASSCODE is not configured on the server.' },
          { status: 503 }
        );
      }
      if (!verifyPasscode(body.passcode)) {
        return Response.json({ error: 'Invalid admin passcode.' }, { status: 401 });
      }
      const cookie = makeSessionCookie({ via: 'passcode', email: 'prasad.thorat_25uid@sanjivani.edu.in' }, isHttps);
      return Response.json(
        { ok: true, authenticated: true },
        {
          headers: {
            'Set-Cookie': cookie,
          },
        }
      );
    }

    return Response.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/admin/auth failed:', err);
    return Response.json({ error: 'Authentication request failed' }, { status: 500 });
  }
}
