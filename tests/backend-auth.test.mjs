import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { AuthError, createAdminAuth } from '../backend/auth.mjs';

const origin = 'https://cfinder.example';
const issuer = 'https://identity.example';
const redirectUri = origin + '/api/auth/callback';
const subject = 'test-admin-id';
const acr = 'urn:example:mfa';
const settings = {
  origin, issuer, redirectUri, clientId: 'cfinder-test', clientSecret: 'test-client-only',
  allowedSubjects: [subject], allowedAcrs: [acr],
};

function request(path, method = 'GET', headers = {}) {
  return new Request(origin + path, { method, headers });
}

function status(expected) {
  return error => error instanceof AuthError && error.status === expected;
}

test('administrator authentication requires HTTPS and explicit identity and MFA configuration', () => {
  assert.throws(() => createAdminAuth({ ...settings, allowedSubjects: [] }));
  assert.throws(() => createAdminAuth({ ...settings, allowedAcrs: [] }));
  assert.throws(() => createAdminAuth({ ...settings, issuer: 'http://identity.example' }));
  assert.throws(() => createAdminAuth({ ...settings, redirectUri: issuer + '/callback' }));
});

test('OIDC login, authorization, revocation and expiration use PostgreSQL state', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const pool = {
    query: (...args) => db.query(...args),
    connect: async () => ({ query: (...args) => db.query(...args), release() {} }),
  };
  await db.exec(await readFile(new URL('../backend/006-auth.sql', import.meta.url), 'utf8'));
  const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...keys.publicKey.export({ format: 'jwk' }), kid: 'test', alg: 'RS256' };
  const auth = createAdminAuth({ ...settings, pool });
  let interaction;
  let tokenRequests = 0;
  let claimsPatch = {};
  let signingKey = keys.privateKey;

  const signingInput = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    assert.equal(url.origin, issuer);
    if (url.pathname === '/.well-known/openid-configuration') {
      return Response.json({
        issuer, authorization_endpoint: issuer + '/authorize', token_endpoint: issuer + '/token',
        jwks_uri: issuer + '/keys', code_challenge_methods_supported: ['S256'],
        response_types_supported: ['code'], subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
      });
    }
    if (url.pathname === '/keys') return Response.json({ keys: [jwk] });
    assert.equal(url.pathname, '/token');
    tokenRequests++;
    const basicAuth = new Headers(options.headers).get('authorization');
    assert.ok(basicAuth.startsWith('Basic '));
    const credentials = Buffer.from(basicAuth.slice(6), 'base64').toString();
    assert.deepEqual(credentials.split(':').map(decodeURIComponent), [settings.clientId, settings.clientSecret]);
    const payload = new URLSearchParams(options.body);
    assert.equal(payload.get('redirect_uri'), redirectUri);
    assert.equal(payload.get('grant_type'), 'authorization_code');
    assert.equal(createHash('sha256').update(payload.get('code_verifier')).digest('base64url'),
      interaction.searchParams.get('code_challenge'));
    const now = Math.floor(Date.now() / 1000);
    const claims = { iss: issuer, sub: subject, aud: settings.clientId, iat: now, exp: now + 180,
      nonce: interaction.searchParams.get('nonce'), acr, email: 'admin@example.invalid', email_verified: true,
      ...claimsPatch };
    const inputBytes = signingInput({ alg: 'RS256', kid: 'test' }) + '.' + signingInput(claims);
    const signature = sign('sha256', Buffer.from(inputBytes), signingKey).toString('base64url');
    return Response.json({ access_token: 'test-access', token_type: 'Bearer', id_token: inputBytes + '.' + signature });
  });

  async function start() {
    const flow = await auth.begin(request('/api/auth/login', 'POST', { origin }));
    assert.match(flow.cookie, /Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=300/);
    interaction = new URL(flow.authorizationUrl);
    assert.equal(interaction.origin, issuer);
    assert.equal(interaction.searchParams.get('code_challenge_method'), 'S256');
    assert.equal(interaction.searchParams.get('acr_values'), acr);
    return request('/api/auth/callback?code=test-code&state=' + encodeURIComponent(interaction.searchParams.get('state')),
      'GET', { cookie: flow.cookie.split(';')[0] });
  }

  await assert.rejects(auth.begin(request('/api/auth/login', 'POST')), status(403));
  await assert.rejects(auth.session(request('/api/auth/session')), status(401));
  const callback = await start();
  await assert.rejects(auth.callback(new Request(callback.url)), status(400));
  assert.equal(tokenRequests, 0);
  const result = await auth.callback(callback);
  assert.match(result.cookies[0], /Max-Age=0$/);
  assert.match(result.cookies[1], /HttpOnly; Secure; SameSite=Lax; Max-Age=28800$/);
  await assert.rejects(auth.callback(callback), status(400));
  assert.equal(tokenRequests, 1);
  const cookie = result.cookies[1].split(';')[0];
  const session = await auth.session(request('/api/auth/session', 'GET', { cookie }));
  assert.deepEqual(session.user, { role: 'admin', email: 'admin@example.invalid' });
  assert.equal(session.authenticated, true);
  const mutate = (headers = {}) => request('/api/admin/settings', 'PUT', { cookie, ...headers });
  await assert.rejects(auth.authorize(mutate({ origin })), status(403));
  await assert.rejects(auth.authorize(mutate({ origin: issuer, 'x-csrf-token': session.csrfToken })), status(403));
  const credentials = { origin, 'x-csrf-token': session.csrfToken };
  assert.equal((await auth.authorize(mutate(credentials))).actor, JSON.stringify([issuer, subject]));
  const disallowed = createAdminAuth({ ...settings, pool, allowedSubjects: ['other-admin'] });
  await assert.rejects(disallowed.session(request('/api/auth/session', 'GET', { cookie })), status(401));
  assert.match((await auth.logout(request('/api/auth/logout', 'POST', { cookie, ...credentials }))).cookie, /Max-Age=0$/);
  await assert.rejects(auth.session(request('/api/auth/session', 'GET', { cookie })), status(401));

  claimsPatch = { acr: 'basic' };
  await assert.rejects(auth.callback(await start()), status(403));
  assert.equal((await db.query('SELECT count(*)::int AS n FROM admin_sessions')).rows[0].n, 0);
  claimsPatch = { sub: 'other' };
  await assert.rejects(auth.callback(await start()), status(403));
  claimsPatch = { nonce: 'unmatched' };
  await assert.rejects(auth.callback(await start()), status(401));
  claimsPatch = {};
  signingKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  await assert.rejects(auth.callback(await start()), status(401));
  signingKey = keys.privateKey;
  const expired = await start();
  await db.query("UPDATE admin_oidc_flows SET expires_at = now() - interval '1 second'");
  await assert.rejects(auth.callback(expired), status(400));
  const final = await auth.callback(await start());
  const oldCookie = final.cookies[1].split(';')[0];
  await db.query("UPDATE admin_sessions SET expires_at = now() - interval '1 second'");
  await assert.rejects(auth.session(request('/api/auth/session', 'GET', { cookie: oldCookie })), status(401));
  await start();
  assert.equal((await db.query('SELECT count(*)::int AS n FROM admin_sessions')).rows[0].n, 0);
});
