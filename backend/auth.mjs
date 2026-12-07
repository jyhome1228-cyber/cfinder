import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import * as oidc from 'openid-client';

const FLOW_COOKIE = '__Host-cfinder-login';
const SESSION_COOKIE = '__Host-cfinder-session';
const FLOW_SECONDS = 300;
const SESSION_SECONDS = 8 * 60 * 60;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export class AuthError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function cookie(name, value, seconds) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`;
}

function readCookie(request, name) {
  const entries = (request.headers.get('cookie') || '').split(';')
    .map(entry => entry.trim()).filter(entry => entry.startsWith(name + '='));
  if (entries.length !== 1) return null;
  const value = entries[0].slice(name.length + 1);
  return TOKEN.test(value) ? value : null;
}

function tokenHash(token, purpose) {
  return createHash('sha256').update(purpose + ':' + token).digest('base64url');
}

function approvedValues(values) {
  if (!Array.isArray(values) || !values.length ||
      values.some(value => typeof value !== 'string' || !value.trim() || value !== value.trim())) {
    throw Error('An explicit administrator subject and MFA ACR allowlist are required.');
  }
  return new Set(values);
}

function httpsUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw Error('Expected a trusted HTTPS URL without credentials, query or fragment.');
  }
  return url;
}

export function createAdminAuth({ pool, origin, issuer, clientId, clientSecret, redirectUri, allowedSubjects, allowedAcrs }) {
  const issuerUrl = httpsUrl(issuer);
  if (httpsUrl(origin).origin !== origin || httpsUrl(redirectUri).origin !== origin || !clientId || !clientSecret) {
    throw Error('Invalid administrator OIDC client or browser origin.');
  }
  const subjects = approvedValues(allowedSubjects);
  const acrs = approvedValues(allowedAcrs);
  let discovery;

  async function provider() {
    if (!discovery) {
      discovery = oidc.discovery(issuerUrl, clientId, clientSecret, oidc.ClientSecretBasic(), {
        timeout: 5, execute: [oidc.enableNonRepudiationChecks],
      }).then(config => {
        if (config.serverMetadata().issuer !== issuer) throw Error();
        return config;
      }).catch(() => {
        discovery = undefined;
        throw new AuthError(503, '인증 서비스에 연결하지 못했습니다.');
      });
    }
    return discovery;
  }

  function assertOrigin(request) {
    if (new URL(request.url).origin !== origin || request.headers.get('origin') !== origin) {
      throw new AuthError(403, '요청 출처를 확인해 주세요.');
    }
  }

  async function begin(request) {
    if (request.method !== 'POST') throw new AuthError(405, 'POST 요청이 필요합니다.');
    assertOrigin(request);
    const config = await provider();
    const browserToken = randomBytes(32).toString('base64url');
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const verifier = oidc.randomPKCECodeVerifier();
    const challenge = await oidc.calculatePKCECodeChallenge(verifier);
    const authorizationUrl = oidc.buildAuthorizationUrl(config, {
      redirect_uri: redirectUri, response_type: 'code', scope: 'openid email',
      state, nonce, code_challenge: challenge, code_challenge_method: 'S256',
      acr_values: [...acrs].join(' '),
    });
    if (authorizationUrl.protocol !== 'https:') throw new AuthError(503, '인증 서비스 주소를 확인해 주세요.');

    const previous = readCookie(request, FLOW_COOKIE);
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      // Serialize the small number of logins so the pending-flow cap holds across server instances.
      await db.query('LOCK TABLE admin_oidc_flows IN SHARE ROW EXCLUSIVE MODE');
      await db.query('DELETE FROM admin_oidc_flows WHERE expires_at <= now() OR browser_hash = $1',
        [previous ? tokenHash(previous, 'flow') : null]);
      await db.query('DELETE FROM admin_sessions WHERE expires_at <= now()');
      const inserted = await db.query(`
        INSERT INTO admin_oidc_flows (browser_hash, state, nonce, verifier, expires_at)
        SELECT $1, $2, $3, $4, now() + $5 * interval '1 second'
        WHERE (SELECT count(*) FROM admin_oidc_flows) < 256
        RETURNING browser_hash`, [tokenHash(browserToken, 'flow'), state, nonce, verifier, FLOW_SECONDS]);
      if (!inserted.rows.length) throw new AuthError(429, '잠시 후 다시 로그인해 주세요.');
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally {
      db.release();
    }
    return { authorizationUrl: authorizationUrl.href, cookie: cookie(FLOW_COOKIE, browserToken, FLOW_SECONDS) };
  }

  async function callback(request) {
    const url = new URL(request.url);
    const state = url.searchParams.getAll('state');
    const browserToken = readCookie(request, FLOW_COOKIE);
    if (request.method !== 'GET' || url.origin + url.pathname !== redirectUri || url.hash ||
        !browserToken || state.length !== 1 || !state[0] || state[0].length > 128) {
      throw new AuthError(400, '로그인을 다시 시작해 주세요.');
    }
    const flow = await pool.query(`
      DELETE FROM admin_oidc_flows
      WHERE browser_hash = $1 AND state = $2 AND expires_at > now()
      RETURNING state, nonce, verifier`, [tokenHash(browserToken, 'flow'), state[0]]);
    const pending = flow.rows[0];
    if (!pending) throw new AuthError(400, '로그인을 다시 시작해 주세요.');

    const config = await provider();
    let claims;
    try {
      const result = await oidc.authorizationCodeGrant(config, url, {
        expectedState: pending.state, expectedNonce: pending.nonce, pkceCodeVerifier: pending.verifier,
      });
      claims = result.claims();
    } catch {
      throw new AuthError(401, '인증을 완료하지 못했습니다. 다시 로그인해 주세요.');
    }
    if (!claims || claims.iss !== issuer || !subjects.has(claims.sub) || !acrs.has(claims.acr)) {
      throw new AuthError(403, '승인된 관리자 계정과 다중 인증이 필요합니다.');
    }
    const email = claims.email_verified === true && typeof claims.email === 'string' ? claims.email : '';
    const token = randomBytes(32).toString('base64url');
    const previous = readCookie(request, SESSION_COOKIE);
    await pool.query(`
      WITH revoked AS (DELETE FROM admin_sessions WHERE token_hash = $1)
      INSERT INTO admin_sessions (token_hash, issuer, subject, acr, email, expires_at)
      VALUES ($2, $3, $4, $5, $6, now() + $7 * interval '1 second')`, [
      previous ? tokenHash(previous, 'session') : null,
      tokenHash(token, 'session'), issuer, claims.sub, claims.acr, email, SESSION_SECONDS,
    ]);
    return { cookies: [cookie(FLOW_COOKIE, '', 0), cookie(SESSION_COOKIE, token, SESSION_SECONDS)] };
  }

  async function identity(request) {
    const token = readCookie(request, SESSION_COOKIE);
    if (!token || new URL(request.url).origin !== origin) throw new AuthError(401, '관리자 로그인이 필요합니다.');
    const result = await pool.query(`
      SELECT issuer, subject, email, acr FROM admin_sessions
      WHERE token_hash = $1 AND expires_at > now()`, [tokenHash(token, 'session')]);
    const row = result.rows[0];
    if (!row || row.issuer !== issuer || !subjects.has(row.subject) || !acrs.has(row.acr)) {
      throw new AuthError(401, '관리자 로그인이 필요합니다.');
    }
    return { row, token, csrfToken: tokenHash(token, 'csrf') };
  }

  async function session(request) {
    if (request.method !== 'GET') throw new AuthError(405, 'GET 요청이 필요합니다.');
    const { row, csrfToken } = await identity(request);
    return { authenticated: true, user: { role: 'admin', email: row.email }, csrfToken };
  }

  async function authorize(request) {
    const { row, csrfToken } = await identity(request);
    if (!['GET', 'HEAD'].includes(request.method)) {
      assertOrigin(request);
      const supplied = request.headers.get('x-csrf-token') || '';
      if (!TOKEN.test(supplied) || !timingSafeEqual(Buffer.from(csrfToken), Buffer.from(supplied))) {
        throw new AuthError(403, '보안 인증을 다시 확인해 주세요.');
      }
    }
    return { actor: JSON.stringify([row.issuer, row.subject]), email: row.email };
  }

  async function logout(request) {
    if (request.method !== 'POST') throw new AuthError(405, 'POST 요청이 필요합니다.');
    await authorize(request);
    const token = readCookie(request, SESSION_COOKIE);
    await pool.query('DELETE FROM admin_sessions WHERE token_hash = $1', [tokenHash(token, 'session')]);
    return { cookie: cookie(SESSION_COOKIE, '', 0) };
  }

  return { begin, callback, session, authorize, logout };
}
