import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createAdminServer } from '../backend/server.mjs';
import { AuthError } from '../backend/auth.mjs';

test('private HTTP entry points, disabled public settings and protected writes', async t => {
  const rejectAnonymous = () => { throw new AuthError(401, '로그인이 필요합니다.'); };
  const auth = {
    session: rejectAnonymous,
    callback: rejectAnonymous,
    authorize: rejectAnonymous,
  };
  const server = createAdminServer({pool: null, auth, origin: 'https://admin.example', allowedHosts: new Set()});
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = (path, options) => fetch(base + path, {redirect: 'manual', ...options});

  const page = await call('/admin/');
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('referrer-policy'), 'same-origin');
  assert.match(await page.text(), /관리자 로그인/);
  const config = await call('/admin/config.js');
  assert.match(await config.text(), /loginMode:'oidc'/);
  for (const path of ['/backend/server.mjs', '/api/settings']) {
    assert.equal((await call(path)).status, 404);
  }
  assert.equal((await call('/api/auth/login')).status, 405);
  for (const [path, method] of [['/api/auth/session','GET'], ['/api/admin/settings','PUT'], ['/api/admin/export/inquiries','POST']]) {
    const response = await call(path, {method});
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  const callback = await call('/api/auth/callback');
  assert.equal(callback.status, 303);
  assert.equal(callback.headers.get('location'), '/admin/?login=failed');
  assert.equal(callback.headers.get('referrer-policy'), 'no-referrer');

  auth.authorize = () => ({actor: 'test-admin'});
  const save = (body, type = 'application/json') => call('/api/admin/settings', {
    method: 'PUT', body, headers: {'Content-Type': type},
  });
  assert.equal((await save('x', 'text/plain')).status, 415);
  assert.equal((await save('[')).status, 400);
  assert.equal((await save('[]')).status, 400);
  assert.equal((await save('a'.repeat(32769))).status, 413);
});
