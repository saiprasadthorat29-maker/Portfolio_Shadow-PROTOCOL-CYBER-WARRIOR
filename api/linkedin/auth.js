import crypto from 'node:crypto';
import {
  getAdminSession,
  getLinkedInOAuthConfig,
  isProductionHttps,
  makeOAuthStateCookie,
} from '../_lib/security.js';

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const purpose = url.searchParams.get('purpose') || 'connect';
    const session = getAdminSession(request);

    if (!session && purpose !== 'admin_login') {
      return Response.json(
        { error: 'Admin authentication required before linking LinkedIn account.' },
        { status: 401 }
      );
    }

    const oauth = getLinkedInOAuthConfig(request);
    if (!oauth.configured) {
      const wantsJson = (request.headers.get('accept') || '').includes('application/json');
      if (wantsJson) {
        return Response.json(
          {
            error: 'LinkedIn Developer credentials (LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET) are not configured on the server.',
            requiredScopes: ['openid', 'profile', 'email'],
            redirectUri: oauth.redirectUri,
          },
          { status: 501 }
        );
      }
      return Response.redirect(`${oauth.origin}/?admin=1&li_error=not_configured`, 302);
    }

    const stateNonce = `${purpose}:${crypto.randomBytes(24).toString('hex')}`;
    const isHttps = isProductionHttps(request);
    const authUrl = new URL('https://www.linkedin.com/oauth/v2/authorization');
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('client_id', oauth.clientId);
    authUrl.searchParams.set('redirect_uri', oauth.redirectUri);
    authUrl.searchParams.set('state', stateNonce);
    authUrl.searchParams.set('scope', 'openid profile email');

    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl.toString(),
        'Set-Cookie': makeOAuthStateCookie(stateNonce, isHttps),
      },
    });
  } catch (err) {
    console.error('GET /api/linkedin/auth failed:', err);
    return Response.json({ error: 'Failed to initialize LinkedIn OAuth' }, { status: 500 });
  }
}
