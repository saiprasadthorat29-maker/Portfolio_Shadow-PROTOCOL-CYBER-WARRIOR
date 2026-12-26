import {
  clearSessionCookie,
  getAdminSession,
  getAllowedAdminEmails,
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
        supabaseAuthConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY),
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
      const email = String(body.email || '').trim().toLowerCase();
      const secret = String(body.password || body.passcode || '');

      // 1. Supabase Email + Password Authentication when email is provided
      if (email && process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY) {
        const allowed = getAllowedAdminEmails();
        if (!allowed.includes(email)) {
          return Response.json({ error: 'This email is not authorized for Admin access.' }, { status: 403 });
        }

        const sbRes = await fetch(`${process.env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: {
            apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password: secret }),
        });
        const sbJson = await sbRes.json().catch(() => ({}));

        if (!sbRes.ok) {
          if (sbJson.error_code === 'email_not_confirmed') {
            return Response.json(
              {
                error:
                  'Supabase email not confirmed yet — check your inbox (saiprasadthorat29@gmail.com) and click the confirmation link, or sign in with your Admin Passcode directly.',
              },
              { status: 401 }
            );
          }
          // If Supabase password fails but ADMIN_PASSCODE matches, do not bypass unless no email or passcode-only mode
          return Response.json(
            { error: sbJson.msg || sbJson.error_description || 'Invalid Supabase login credentials.' },
            { status: 401 }
          );
        }

        const verifiedEmail = String(sbJson.user?.email || email).toLowerCase();
        if (!allowed.includes(verifiedEmail)) {
          return Response.json({ error: 'Account email does not match authorized admin list.' }, { status: 403 });
        }

        const cookie = makeSessionCookie({ via: 'supabase', email: verifiedEmail }, isHttps);
        return Response.json(
          { ok: true, authenticated: true, via: 'supabase' },
          { headers: { 'Set-Cookie': cookie } }
        );
      }

      // 2. Direct Server Admin Passcode Authentication
      if (!process.env.ADMIN_PASSCODE) {
        return Response.json(
          { error: 'ADMIN_PASSCODE is not configured on the server.' },
          { status: 503 }
        );
      }
      if (!verifyPasscode(secret)) {
        return Response.json({ error: 'Invalid admin passcode.' }, { status: 401 });
      }
      const cookie = makeSessionCookie({ via: 'passcode', email: 'saiprasadthorat29@gmail.com' }, isHttps);
      return Response.json(
        { ok: true, authenticated: true, via: 'passcode' },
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
