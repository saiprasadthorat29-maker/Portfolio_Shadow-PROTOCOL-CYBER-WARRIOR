import {
  clearOAuthStateCookie,
  getAdminSession,
  getAllowedAdminEmails,
  getLinkedInOAuthConfig,
  isProductionHttps,
  makeSessionCookie,
  verifyOAuthStateCookie,
} from '../_lib/security.js';
import {
  hasBlobStorage,
  loadPrivateAdminState,
  loadPublishedProfile,
  savePrivateAdminState,
} from '../_lib/store.js';

export async function GET(request) {
  const oauth = getLinkedInOAuthConfig(request);
  const isHttps = isProductionHttps(request);
  const clearState = clearOAuthStateCookie(isHttps);

  try {
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const errParam = url.searchParams.get('error');

    if (errParam) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${oauth.origin}/?admin=1&li_error=${encodeURIComponent(errParam)}`,
          'Set-Cookie': clearState,
        },
      });
    }

    if (!code || !state || !verifyOAuthStateCookie(request, state)) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${oauth.origin}/?admin=1&li_error=invalid_state`,
          'Set-Cookie': clearState,
        },
      });
    }

    if (!oauth.configured) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${oauth.origin}/?admin=1&li_error=not_configured`,
          'Set-Cookie': clearState,
        },
      });
    }

    // Exchange authorization code strictly on the server
    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: oauth.redirectUri,
        client_id: oauth.clientId,
        client_secret: oauth.clientSecret,
      }),
    });

    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson.access_token) {
      console.error('LinkedIn token exchange failed:', tokenJson);
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${oauth.origin}/?admin=1&li_error=token_exchange_failed`,
          'Set-Cookie': clearState,
        },
      });
    }

    const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const userInfo = await userRes.json().catch(() => ({}));
    if (!userRes.ok || !userInfo.sub) {
      console.error('LinkedIn /v2/userinfo failed:', userInfo);
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${oauth.origin}/?admin=1&li_error=userinfo_failed`,
          'Set-Cookie': clearState,
        },
      });
    }

    const existingSession = getAdminSession(request);
    const allowedEmails = getAllowedAdminEmails();
    const userEmail = String(userInfo.email || '').toLowerCase();

    if (!existingSession && (!userEmail || !allowedEmails.includes(userEmail))) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${oauth.origin}/?admin=1&li_error=unauthorized_account`,
          'Set-Cookie': clearState,
        },
      });
    }

    const nowIso = new Date().toISOString();
    const grantedScopes = String(tokenJson.scope || 'openid profile email').split(/[\s,]+/).filter(Boolean);

    if (hasBlobStorage()) {
      const adminState = await loadPrivateAdminState();
      const published = await loadPublishedProfile();

      adminState.linkedin = {
        ...adminState.linkedin,
        connected: true,
        accessToken: tokenJson.access_token,
        tokenExpiresAt: Date.now() + (Number(tokenJson.expires_in) || 5184000) * 1000,
        memberSub: userInfo.sub,
        name: userInfo.name || null,
        givenName: userInfo.given_name || null,
        familyName: userInfo.family_name || null,
        email: userInfo.email || null,
        picture: userInfo.picture || null,
        locale: typeof userInfo.locale === 'string' ? userInfo.locale : userInfo.locale?.country || null,
        scopesGranted: grantedScopes,
        lastSyncedAt: nowIso,
      };

      // Queue only OIDC-exposed fields as pending changes requiring admin approval
      const pending = [...(adminState.pendingChanges || [])];
      if (userInfo.name && (!published || published.branding?.playerName !== userInfo.name)) {
        const exists = pending.some((p) => p.field === 'branding.playerName' && p.newValue === userInfo.name);
        if (!exists) {
          pending.unshift({
            id: `chg-name-${Date.now()}`,
            field: 'branding.playerName',
            label: 'Full Name (LinkedIn OIDC profile)',
            source: 'LinkedIn OIDC API (/v2/userinfo)',
            oldValue: published?.branding?.playerName || 'Prasad Sudhir Thorat',
            newValue: userInfo.name,
            detectedAt: nowIso,
            status: 'pending',
          });
        }
      }
      if (userInfo.picture && (!published || published.branding?.linkedinPicture !== userInfo.picture)) {
        const exists = pending.some((p) => p.field === 'branding.linkedinPicture' && p.newValue === userInfo.picture);
        if (!exists) {
          pending.unshift({
            id: `chg-pic-${Date.now()}`,
            field: 'branding.linkedinPicture',
            label: 'LinkedIn Profile Photo URL (OIDC)',
            source: 'LinkedIn OIDC API (/v2/userinfo)',
            oldValue: published?.branding?.avatarUrl || '/assets/profile-avatar.jpg',
            newValue: userInfo.picture,
            detectedAt: nowIso,
            status: 'pending',
          });
        }
      }
      adminState.pendingChanges = pending.slice(0, 30);

      adminState.syncHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowIso,
          source: 'LinkedIn OAuth 2.0 (OIDC)',
          summary: `Connected & synced OIDC claims (${grantedScopes.join(', ')}). Headline, experience, education, skills & certs are not exposed by standard LinkedIn OIDC API and require export/manual sync.`,
          status: 'synced-oidc',
        },
        ...(adminState.syncHistory || []),
      ].slice(0, 40);

      await savePrivateAdminState(adminState);
    }

    const headers = new Headers({
      Location: `${oauth.origin}/?admin=1&li_status=connected`,
    });
    headers.append('Set-Cookie', clearState);
    if (!existingSession) {
      headers.append(
        'Set-Cookie',
        makeSessionCookie({ via: 'linkedin-oidc', email: userEmail }, isHttps)
      );
    }
    return new Response(null, { status: 302, headers });
  } catch (err) {
    console.error('GET /api/linkedin/callback failed:', err);
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${oauth.origin}/?admin=1&li_error=callback_exception`,
        'Set-Cookie': clearState,
      },
    });
  }
}
