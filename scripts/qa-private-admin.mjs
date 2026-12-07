import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import { PGlite } from '@electric-sql/pglite';
import { AuthError } from '../backend/auth.mjs';
import { createAdminServer } from '../backend/server.mjs';

const db = new PGlite();
const origin = new URL('http://127.0.0.1');
const provider = createServer((_req, res) => {
  res.writeHead(303, {Location: new URL('/api/auth/callback', origin).href});
  res.end();
});
let loggedIn = false;
let nativePostOrigin;
const sessionCookie = 'qa-session=active';
const cookie = value => value + '; Path=/; HttpOnly; SameSite=Lax';
const hasCookie = (req, value) => (req.headers.get('cookie') || '').split('; ').includes(value);
function checkSession(req) {
  if (!loggedIn || !hasCookie(req, sessionCookie)) throw new AuthError(401, '테스트 세션이 만료되었습니다.');
}
function checkWrite(req) {
  if (req.headers.get('origin') !== origin.origin || req.headers.get('x-csrf-token') !== 'qa-csrf') {
    throw new AuthError(403, '브라우저 요청을 확인할 수 없습니다.');
  }
}

// Only the identity provider and session clock are fixtures. Navigation, cookies, API and SQL are real.
const auth = {
  begin(req) {
    nativePostOrigin = req.headers.get('origin');
    if (nativePostOrigin !== origin.origin) throw new AuthError(403, '로그인 요청 출처를 확인해 주세요.');
    return {authorizationUrl: 'http://127.0.0.1:' + provider.address().port, cookie: cookie('qa-flow=started')};
  },
  callback(req) {
    if (!hasCookie(req, 'qa-flow=started')) throw new AuthError(401, '로그인을 다시 시작해 주세요.');
    loggedIn = true;
    return {cookies: [cookie('qa-flow=; Max-Age=0'), cookie(sessionCookie)]};
  },
  session(req) {
    checkSession(req);
    return {authenticated: true, user: {role: 'admin', email: 'qa@example.invalid'}, csrfToken: 'qa-csrf'};
  },
  authorize(req) {
    checkSession(req);
    if (req.method !== 'GET') checkWrite(req);
    return {actor: 'browser-qa'};
  },
  logout(req) {
    this.authorize(req);
    loggedIn = false;
    return {cookie: cookie('qa-session=; Max-Age=0')};
  }
};
const query = db.query.bind(db);
const pool = {query, connect: async () => ({query, release() {}})};
const server = createAdminServer({pool, auth, origin, allowedHosts: new Set(['school.example']), publishSettings: true});
let browser;
try {
  for (const file of ['schema.sql', '004-operations.sql', '005-initialize-settings.sql']) {
    await db.exec(await readFile(new URL('../backend/' + file, import.meta.url), 'utf8'));
  }
  await db.exec(`
    WITH customer AS (
      INSERT INTO customers (role, name, email) VALUES ('교사','브라우저 테스트','qa@example.invalid') RETURNING id
    ) INSERT INTO inquiries (customer_id, role, name, email, consent_at, consent_version, created_at)
      SELECT id, '교사', '브라우저 테스트', 'qa@example.invalid', now(), 'fixture', '2026-12-06 15:00:00Z' FROM customer;
    INSERT INTO inquiries (customer_id, role, name, email, consent_at, consent_version, created_at)
      SELECT id, '교사', '집계 테스트', 'qa@example.invalid', now(), 'fixture', '2026-12-08 00:00:00Z'
      FROM customers CROSS JOIN generate_series(1, 10000);
  `);
  await Promise.all([provider, server].map(async listener => {
    listener.listen(0, '127.0.0.1');
    await once(listener, 'listening');
  }));
  origin.port = String(server.address().port);
  browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined});
  const page = await browser.newPage({viewport: {width: 390, height: 844}});
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const login = page.getByRole('button', {name: '조직 계정으로 로그인'});
  const nav = page.getByRole('navigation', {name: '관리자 메뉴'});
  const settings = page.getByRole('textbox', {name: '중학생용 검사 URL'});

  await page.goto(new URL('/api/auth/callback', origin).href);
  await page.getByText('로그인하지 못했습니다.', {exact: false}).waitFor();
  assert.equal(new URL(page.url()).search, '');
  await page.reload();
  await login.waitFor();
  assert.equal(await page.locator('input').count(), 0);
  assert.equal(await page.getByText('관리자 권한을 확인해 주세요.', {exact: false}).count(), 0);
  await Promise.all([page.waitForResponse(response => response.url().endsWith('/api/auth/login')), login.click()]);
  assert.equal(nativePostOrigin, origin.origin, 'native login POST must include the browser origin');
  await settings.waitFor();
  assert.deepEqual(await nav.getByRole('button').allTextContents(), ['사이트 설정', '데이터 관리', '관리자 설정']);

  const savedUrl = 'https://school.example/middle';
  await page.getByLabel('수정 중 안내 팝업 표시').uncheck();
  await settings.fill('https://unapproved.example/middle');
  await page.getByRole('button', {name: '설정 저장'}).click();
  await page.getByText('허용된 도메인의 HTTPS 주소만 저장할 수 있습니다.', {exact: false}).waitFor();
  await settings.fill(savedUrl);
  await page.getByRole('button', {name: '설정 저장'}).click();
  await page.getByText('설정을 저장했습니다.', {exact: false}).waitFor();
  const snapshot = await page.request.get(new URL('/api/settings', origin).href);
  assert.deepEqual(await snapshot.json(), {maintenanceEnabled: false, middleUrl: savedUrl, highUrl: '', purchaseUrl: ''});
  await page.reload();
  await settings.waitFor();
  assert.equal(await settings.inputValue(), savedUrl);
  await mkdir('qa-artifacts', {recursive: true});
  await page.screenshot({path: 'qa-artifacts/private-admin-settings.png', fullPage: true});

  await nav.getByRole('button', {name: '데이터 관리'}).click();
  await page.getByLabel('시작일').fill('2026-12-07');
  await page.getByLabel('종료일').fill('2026-12-08');
  await page.getByRole('button', {name: 'CSV 다운로드'}).click();
  await page.getByText('조회 결과가 10,000건을 넘습니다.', {exact: false}).waitFor();
  await page.getByLabel('종료일').fill('2026-12-07');
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', {name: 'CSV 다운로드'}).click()
  ]);
  assert.equal(download.suggestedFilename(), 'cfinder-inquiries-2026-12-07-2026-12-07.csv');
  const csv = await readFile(await download.path(), 'utf8');
  assert.match(csv, /브라우저 테스트/);
  assert.doesNotMatch(csv, /qa@example.invalid/);

  await nav.getByRole('button', {name: '관리자 설정'}).click();
  await page.getByRole('heading', {name: '현재 관리자 계정'}).waitFor();
  await page.locator('header').getByRole('button', {name: '로그아웃'}).click();
  await page.getByText('로그아웃되었습니다.').waitFor();
  assert.equal((await page.context().cookies()).some(item => item.name === 'qa-session'), false);
  await login.click();
  await settings.waitFor();
  loggedIn = false;
  await nav.getByRole('button', {name: '사이트 설정'}).click();
  await page.getByText('로그인이 만료되었습니다.', {exact: false}).waitFor();
  assert.equal(await nav.count(), 0);
  assert.deepEqual(errors, []);
  console.log('Private admin browser QA passed (native login, settings, public snapshot, CSV, logout and expiry).');
} finally {
  await browser?.close();
  await Promise.all([server, provider].filter(listener => listener.listening).map(listener =>
    new Promise(resolve => {listener.close(resolve); listener.closeAllConnections();})));
  await db.close();
}
