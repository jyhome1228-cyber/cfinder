import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = 'http://127.0.0.1:8000/';
const origin = new URL(base).origin;
const widths = [360, 390, 768, 1280, 1440];
const pdfPath = 'assets/reports/cfinder-sample-high-v1-261123.pdf';
await mkdir('qa-artifacts', { recursive: true });

// Exercise the real inquiry handler and validation. Only its remote database
// dependencies are replaced: no request in this suite can create a real inquiry.
const firestoreMock = [
  'export const collection = (_db, name) => ({name});',
  'export const serverTimestamp = () => "qa-server-time";',
  'export const addDoc = (reference, payload) => {',
  ' const qa = window.__qaIntake;',
  ' qa.calls.push({collection: reference.name, payload});',
  ' if (qa.mode === "reject") return Promise.reject({code:"permission-denied"});',
  ' if (qa.mode === "pending") return new Promise((resolve,reject) => {',
  '   qa.resolve = () => resolve({id:"qa-inquiry"});',
  '   qa.reject = () => reject({code:"unavailable"});',
  ' });',
  ' return Promise.resolve({id:"qa-inquiry"});',
  '};'
].join('\n');

async function isolateNetwork(context, controls = {}) {
  await context.addInitScript(() => {
    window.__qaIntake = {mode: 'success', calls: []};
  });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) {
      if (url.pathname === '/assets/firebase-visits.js' || url.pathname === '/assets/measurement.js') {
        return route.fulfill({contentType: 'application/javascript', body: 'export {};'});
      }
      if (url.pathname === '/assets/firebase.js') {
        return route.fulfill({contentType: 'application/javascript', body: 'export const db = {};'});
      }
      return route.continue();
    }
    if (url.hostname === 'www.gstatic.com' && /^\/firebasejs\/[^/]+\/firebase-firestore\.js$/.test(url.pathname)) {
      if (controls.failClient) return route.abort('failed');
      return route.fulfill({
        contentType: 'application/javascript',
        headers: {'Access-Control-Allow-Origin': '*'},
        body: firestoreMock
      });
    }
    // Preserve actual supplied character/photo assets when they are available.
    // All analytics, auth, database endpoints and other external scripts fail closed.
    if (url.hostname === 'nineworksdatabase.planus253.workers.dev' && request.resourceType() === 'image') {
      return route.continue();
    }
    return route.abort('blockedbyclient');
  });
}

async function fitsViewport(page, label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), label + ' document overflow');
}

async function screenshotFromTop(page, path, fullPage = true) {
  await page.evaluate(async () => {
    const heading = document.querySelector('#page-heading, h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({preventScroll: true});
    }
    window.scrollTo({top: 0, left: 0, behavior: 'instant'});
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.screenshot({path, fullPage});
}

function observeImages(page) {
  const network = new Map();
  page.on('response', response => {
    if (response.request().resourceType() === 'image') {
      network.set(response.url(), {status: response.status()});
    }
  });
  page.on('requestfailed', request => {
    if (request.resourceType() === 'image') {
      network.set(request.url(), {failure: request.failure()?.errorText});
    }
  });
  return network;
}

async function checkCampPhotos(page, imageNetwork, label) {
  const photos = page.locator('.camp-photo img');
  assert.equal(await photos.count(), 2);
  for (const image of await photos.all()) {
    const source = await image.evaluate(element => element.currentSrc || element.src);
    assert.equal(new URL(source).origin, origin, label + ' uses the locally preserved source photo');
    await image.scrollIntoViewIfNeeded();
    try {
      await image.evaluate(element => element.decode());
    } catch (error) {
      const state = await image.evaluate(element => ({complete: element.complete, width: element.naturalWidth, height: element.naturalHeight}));
      throw new Error(label + ' photo failed to decode: ' + source + ' ' + JSON.stringify({...state, ...imageNetwork.get(source)}), {cause: error});
    }
    assert.equal(await image.evaluate(element => element.complete && element.naturalWidth > 0 && element.naturalHeight > 0), true, label + ' decoded photo ' + source);
  }
}

async function appPage(page, path, label) {
  await page.goto(base + path, {waitUntil: 'domcontentloaded'});
  const pageName = path === '#report' ? 'report' : path === '#home' ? 'home' : path.split('/')[0];
  await page.locator('main.shell-' + pageName).waitFor();
  await page.locator('#page-heading').waitFor();
  await page.waitForFunction(() => document.activeElement.id === 'page-heading');
  await fitsViewport(page, label);
}

async function checkMenu(page, selector) {
  const toggle = page.locator(selector);
  if (await toggle.isVisible()) {
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await toggle.evaluate(element => document.activeElement === element), true);
  }
}

async function readyInquiry(page, query = '') {
  await page.goto(base + 'contact/' + query, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => document.querySelector('#inquiry-form')?.dataset.intakeReady === 'true');
  assert.equal(await page.locator('.form-submit').isEnabled(), true);
}

async function fillInquiry(page) {
  await page.locator('label:has(#inquiry-role-teacher)').click();
  await page.locator('#inquiry-name').fill('QA 문의 확인');
  await page.locator('#inquiry-email').fill('qa@example.com');
  await page.locator('#inquiry-consent').check();
}

async function awaitWrites(page, count) {
  await page.waitForFunction(expected => window.__qaIntake.calls.length === expected, count);
}

async function assertSuccess(page) {
  await page.locator('#inquiry-success').waitFor({state: 'visible'});
  assert.equal(await page.locator('#inquiry-success-title').innerText(), '문의가 접수되었습니다.');
  assert.equal(await page.locator('#inquiry-form').isVisible(), false);
  assert.equal(await page.locator('#inquiry-draft').isVisible(), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'inquiry-success');
}

async function previewLoaded(page, number) {
  const viewer = page.locator('.cf-report-dialog');
  await page.waitForFunction(() => {
    const stage = document.querySelector('.cf-report-stage');
    const image = document.querySelector('[data-report-image]');
    return stage?.getAttribute('aria-busy') === 'false' && image && !image.hidden && image.complete && image.naturalWidth > 0;
  });
  assert.equal(await viewer.locator('[data-report-count]').innerText(), number + ' / 3');
  assert.match(await viewer.locator('[data-report-image]').getAttribute('alt'), new RegExp(number + '페이지'));
  return viewer;
}

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--no-sandbox']
});

try {
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: {width, height: 900},
      reducedMotion: 'reduce',
      serviceWorkers: 'block'
    });
    const network = {failClient: false};
    await isolateNetwork(context, network);
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const imageNetwork = observeImages(page);
    const errors = [];
    page.on('pageerror', error => errors.push({url: page.url(), message: error.message, stack: error.stack}));

    try {
      await appPage(page, '#home', 'home ' + width);
      assert.equal(await page.locator('#cf-maintenance-notice').isVisible(), false);
      const heroImages = page.locator('.cf-hero-character .cf-cluster-member img');
      assert.equal(await heroImages.count(), 6);
      for (const image of await heroImages.all()) await image.evaluate(element=>element.decode());
      assert.equal(await page.locator('.cf-brand-cursor:visible').count(), 0);
      assert.equal(await page.locator('.cf-hero-character').evaluate(el=>el.getBoundingClientRect().width <= innerWidth),true);
      assert.ok(await page.evaluate(() => {
        const left = element => element.getBoundingClientRect().left + parseFloat(getComputedStyle(element).paddingLeft);
        const header = left(document.querySelector('.header-inner'));
        const main = left(document.querySelector('.shell'));
        const footer = left(document.querySelector('.cf-company-footer-inner'));
        return Math.abs(header - main) < 2 && Math.abs(main - footer) < 2;
      }), 'shared frame ' + width);
      assert.equal(await page.locator('.cf-home-links > a').count(), 4);
      assert.equal(await page.locator('#faq details').count(), 6);
      await page.locator('#faq summary').first().click();
      assert.equal(await page.locator('#faq details').first().getAttribute('open'), '');
      await checkMenu(page, '.cf-menu-toggle');
      if (await page.locator('.cf-menu-toggle').isVisible()) await page.locator('.cf-menu-toggle').click();
      await page.locator('#cf-main-nav').getByRole('link', {name: '진로 유형', exact: true}).click();
      await page.waitForURL(url => url.pathname === '/types/');
      await page.waitForFunction(() => document.activeElement.id === 'page-heading');
      assert.equal(await page.locator('#cf-main-nav [aria-current="page"]').innerText(), '진로 유형');
      assert.equal(await page.locator('.cf-menu-toggle').getAttribute('aria-expanded'), 'false');
      await fitsViewport(page, 'types ' + width);

      for (const code of ['R', 'I', 'A', 'S', 'E', 'C']) {
        const trigger = page.locator('[data-action="open-riasec"][data-type="' + code + '"]');
        await trigger.click();
        const dialog = page.locator('#cf-riasec-dialog');
        await dialog.waitFor({state: 'visible'});
        assert.equal(await dialog.locator('[data-riasec-jobs] li').count(), 5);
        assert.equal(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 2), true);
        await dialog.locator('[data-action="close-riasec"]').first().click();
        await dialog.waitFor({state: 'hidden'});
        assert.equal(await trigger.evaluate(element => document.activeElement === element), true);
      }
      await page.locator('[data-action="open-riasec"][data-type="R"]').click();
      await page.locator('[data-action="step-riasec"][data-step="1"]').click();
      assert.equal(await page.locator('#cf-riasec-title').innerText(), '탐구형');
      await page.keyboard.press('Escape');
      await page.locator('#cf-riasec-dialog').waitFor({state: 'hidden'});
      assert.equal(await page.evaluate(() => document.activeElement.dataset.type), 'R');

      await appPage(page, 'overview/', 'overview ' + width);
      assert.equal(await page.locator('.cf-integration-domains article').count(), 3);
      assert.equal(await page.locator('.cf-use-steps li').count(), 4);
      assert.equal(await page.locator('#cf-main-nav [aria-current="page"]').innerText(), '검사 소개');

      await appPage(page, 'programs/', 'programs ' + width);
      assert.equal(await page.locator('.cf-options > div').count(), 2);
      await checkCampPhotos(page, imageNetwork, 'programs ' + width);
      const highSteps = page.locator('.cf-options > div').nth(1).locator('.camp-sequence li');
      assert.equal(await highSteps.count(), 4);
      assert.equal(await highSteps.last().innerText(), '질의응답과 학습 동기부여');
      const tops = await highSteps.evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
      assert.ok(Math.abs(tops[0] - tops[1]) < 2 && Math.abs(tops[2] - tops[3]) < 2 && tops[2] > tops[0], 'high camp two rows ' + width);
      const photos = await page.locator('.camp-photo').evaluateAll(items => items.map(item => {
        const rect = item.getBoundingClientRect();
        return {width: rect.width, height: rect.height};
      }));
      for (const photo of photos) assert.ok(Math.abs(photo.width / photo.height - 16 / 9) < .02, 'camp photo ratio ' + width);
      for (const [index, id] of [[0, 317], [1, 318]]) {
        const card = page.locator('.cf-options > div').nth(index);
        assert.equal(await card.locator('.kit a').getAttribute('href'), 'https://q-shop.kr/shop_view/?idx=' + id);
        assert.equal(await card.locator('.kit a').getAttribute('target'), '_blank');
        assert.equal(await card.locator('.kit > span a').count(), 0);
        assert.match(await card.locator('.camp-fee').innerText(), /130,000원/);
        assert.match(await card.locator('.camp-fee').innerText(), /VAT 포함/);
      }
      await screenshotFromTop(page, 'qa-artifacts/programs-' + width + '.png');

      await appPage(page, 'research/', 'research ' + width);
      assert.equal((await page.locator('.cf-program-heading p').innerText()).replace(/\s+/g,' ').trim(), '사자가온다(주)는 대학 심리학 연구팀과 함께 학생을 위한 진로검사를 개발했습니다.');
      assert.match(await page.locator('.cf-research-sample').innerText(), /795/);
      assert.match(await page.locator('.cf-research-sample').innerText(), /400명/);
      assert.match(await page.locator('.cf-research-sample').innerText(), /395명/);
      assert.equal(await page.locator('.cf-credit img').evaluate(element => Math.round(element.getBoundingClientRect().height)), 52);

      await page.goto(base + '#results-preview', {waitUntil: 'domcontentloaded'});
      await page.locator('.cf-report-gallery').waitFor();
      const sheets = page.locator('.cf-report-sheet');
      assert.equal(await sheets.count(), 3);
      for (const image of await page.locator('.cf-report-paper img').all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(element => element.decode());
        assert.equal(await image.evaluate(element => element.naturalWidth > 0), true);
      }
      await fitsViewport(page, 'report gallery ' + width);
      await sheets.first().click();
      const viewer = await previewLoaded(page, 1);
      assert.equal(await viewer.locator('[data-report-action="prev"]').isDisabled(), true);
      assert.equal(await viewer.locator('[data-report-action="out"]').isDisabled(), true);
      await viewer.locator('[data-report-action="next"]').click();
      await previewLoaded(page, 2);
      await viewer.locator('[data-report-action="close"]').focus();
      await page.keyboard.press('ArrowRight');
      await previewLoaded(page, 3);
      assert.equal(await viewer.locator('[data-report-action="next"]').isDisabled(), true);
      await page.keyboard.press('ArrowLeft');
      await previewLoaded(page, 2);
      await viewer.locator('[data-report-action="in"]').click();
      await previewLoaded(page, 2);
      assert.equal(await viewer.locator('[data-report-zoom]').innerText(), '125%');
      await fitsViewport(page, 'zoomed report ' + width);
      await viewer.locator('[data-report-action="close"]').click();
      await viewer.waitFor({state: 'hidden'});
      assert.equal(await sheets.first().evaluate(element => document.activeElement === element), true);
      await sheets.last().click();
      await previewLoaded(page, 3);
      await page.keyboard.press('Escape');
      await viewer.waitFor({state: 'hidden'});
      await screenshotFromTop(page, 'qa-artifacts/home-' + width + '.png');

      await appPage(page, '#report', 'report page ' + width);
      assert.equal(await page.locator('.cf-pdf-pages img').count(), 3);
      for (const image of await page.locator('.cf-pdf-pages img').all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(element => element.decode());
      }
      const pdf = await page.request.get(base + pdfPath);
      assert.equal(pdf.status(), 200);
      assert.equal((await pdf.body()).subarray(0, 5).toString(), '%PDF-');

      await page.goto(base + 'about/#guide', {waitUntil: 'domcontentloaded'});
      await page.locator('.cf-adoption-hero').waitFor();
      assert.equal(await page.locator('.cf-adoption-links nav a').count(), 6);
      assert.equal(await page.locator('.cf-use-steps li').count(), 4);
      await fitsViewport(page, 'adoption ' + width);
      await checkMenu(page, '.menu-toggle');

      for (const [hash, destination] of Object.entries({
        '#overview': 'overview/', '#types': 'types/', '#programs': 'programs/',
        '#research': 'research/', '#guide': 'about/#guide',
        '#contact': 'contact/#contact', '#institutions': 'about/'
      })) {
        const expected = new URL(destination, base);
        expected.search = '?utm_source=qa';
        await page.goto(base + '?utm_source=qa' + hash, {waitUntil: 'commit'});
        await page.waitForURL(url => url.href === expected.href, {waitUntil: 'domcontentloaded'});
        await page.locator('main').waitFor();
        await fitsViewport(page, 'legacy ' + hash + ' ' + width);
      }
      await page.goto(base + '#start', {waitUntil: 'domcontentloaded'});
      await page.waitForURL(url => url.hash === '#home');
      assert.equal(await page.locator('[data-question]').count(), 0);

      await readyInquiry(page, '?intent=assessment#contact');
      await fitsViewport(page, 'inquiry ' + width);
      await checkMenu(page, '.menu-toggle');
      await page.locator('.form-submit').click();
      await page.locator('#inquiry-errors').waitFor({state: 'visible'});
      assert.equal(await page.locator('#inquiry-role').getAttribute('aria-invalid'), 'true');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'inquiry-role-teacher');
      assert.equal(await page.evaluate(() => window.__qaIntake.calls.length), 0);
      await fillInquiry(page);
      await page.locator('#inquiry-phone').fill('abc');
      await page.locator('#inquiry-count').fill('1.5');
      await page.locator('.form-submit').click();
      assert.equal(await page.locator('#inquiry-phone').getAttribute('aria-invalid'), 'true');
      assert.equal(await page.locator('#inquiry-count').getAttribute('aria-invalid'), 'true');
      assert.equal(await page.evaluate(() => window.__qaIntake.calls.length), 0);
      await page.locator('#inquiry-phone').fill('');
      await page.locator('#inquiry-count').fill('25');
      await page.locator('#inquiry-grade-toggle').click();
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('#inquiry-grade').inputValue(), '중학생 · 고등학생');
      assert.equal(await page.locator('#inquiry-grade-options').isVisible(), false);
      await page.evaluate(() => { window.__qaIntake.mode = 'pending'; });
      await page.locator('.form-submit').click();
      await awaitWrites(page, 1);
      assert.equal(await page.locator('#inquiry-form').getAttribute('aria-busy'), 'true');
      assert.equal(await page.locator('.form-submit').isDisabled(), true);
      assert.equal(await page.locator('#inquiry-name').isDisabled(), true);
      assert.equal(await page.locator('#inquiry-success').isVisible(), false);
      await page.evaluate(() => document.querySelector('#inquiry-form').requestSubmit());
      assert.equal(await page.evaluate(() => window.__qaIntake.calls.length), 1);
      const write = await page.evaluate(() => window.__qaIntake.calls[0]);
      assert.equal(write.collection, 'inquiries');
      assert.equal(write.payload.kind, 'assessment');
      assert.equal(write.payload.fields.grade, '중학생 · 고등학생');
      assert.equal(write.payload.fields.count, '25');
      assert.equal(write.payload.fields.consent, true);
      await page.evaluate(() => window.__qaIntake.resolve());
      await assertSuccess(page);
      await fitsViewport(page, 'inquiry success ' + width);
      await screenshotFromTop(page, 'qa-artifacts/contact-success-' + width + '.png');

      await readyInquiry(page, '?camp=high#contact');
      assert.equal(await page.locator('#inquiry-grade').inputValue(), '고등학생');
      assert.equal(await page.locator('#contact-price').innerText(), '130,000원');
      assert.match(await page.locator('#contact-price-detail').innerText(), /진단검사는 별도/);
      await fillInquiry(page);
      const originalMessage = await page.locator('#inquiry-message').inputValue();
      await page.evaluate(() => { window.__qaIntake.mode = 'reject'; });
      await page.locator('.form-submit').click();
      await awaitWrites(page, 1);
      await page.waitForFunction(() => !document.querySelector('.form-submit').disabled);
      const failure = await page.locator('#inquiry-submit-status').innerText();
      assert.match(failure, /완료하지 못했습니다/);
      assert.doesNotMatch(failure, /Firebase|Firestore|SDK|permission-denied|서버|오류 코드/i);
      assert.equal(await page.locator('#inquiry-name').inputValue(), 'QA 문의 확인');
      assert.equal(await page.locator('#inquiry-message').inputValue(), originalMessage);
      assert.equal(await page.locator('#inquiry-grade').inputValue(), '고등학생');
      assert.equal(await page.locator('#inquiry-success').isVisible(), false);
      assert.equal(await page.locator('#inquiry-alternative').isVisible(), true);
      await page.evaluate(() => { window.__qaIntake.mode = 'pending'; });
      await page.locator('.form-submit').click();
      await awaitWrites(page, 2);
      assert.equal(await page.evaluate(() => window.__qaIntake.calls[1].payload.kind), 'high');
      await page.evaluate(() => window.__qaIntake.resolve());
      await assertSuccess(page);

      for (const [query, kind, grade] of [
        ['?camp=middle#contact', 'middle', '중학생'],
        ['?intent=program#contact', 'program', '']
      ]) {
        await readyInquiry(page, query);
        assert.equal(await page.locator('#contact-price').innerText(), '130,000원');
        assert.equal(await page.locator('#inquiry-grade').inputValue(), grade);
        await fillInquiry(page);
        await page.locator('.form-submit').click();
        await assertSuccess(page);
        assert.equal(await page.evaluate(() => window.__qaIntake.calls.length), 1);
        assert.equal(await page.evaluate(() => window.__qaIntake.calls[0].payload.kind), kind);
        assert.equal(await page.evaluate(() => window.__qaIntake.calls[0].payload.fields.grade), grade);
      }

      if (width === 360) {
        network.failClient = true;
        await readyInquiry(page, '#contact');
        await fillInquiry(page);
        await page.locator('.form-submit').click();
        await page.waitForFunction(() => document.querySelector('#inquiry-submit-status').textContent.includes('완료하지 못했습니다'));
        assert.equal(await page.locator('.form-submit').isEnabled(), true);
        assert.equal(await page.locator('#inquiry-name').inputValue(), 'QA 문의 확인');
        assert.equal(await page.locator('#inquiry-success').isVisible(), false);
        assert.equal(await page.evaluate(() => window.__qaIntake.calls.length), 0);
        network.failClient = false;
      }
      if (width === 1440) {
        await readyInquiry(page, '#contact');
        await page.clock.install();
        await fillInquiry(page);
        await page.evaluate(() => { window.__qaIntake.mode = 'pending'; });
        await page.locator('.form-submit').click();
        await awaitWrites(page, 1);
        await page.clock.runFor(15100);
        assert.match(await page.locator('#inquiry-submit-status').innerText(), /접수 확인이 늦어지고 있습니다/);
        assert.equal(await page.locator('.form-submit').isDisabled(), true);
        assert.equal(await page.locator('#inquiry-success').isVisible(), false);
        await page.evaluate(() => document.querySelector('#inquiry-form').dispatchEvent(new CustomEvent('cfinder:inquiry-valid')));
        assert.equal(await page.evaluate(() => window.__qaIntake.calls.length), 1);
        await page.evaluate(() => window.__qaIntake.resolve());
        await assertSuccess(page);
      }
      assert.deepEqual(errors, [], 'uncaught page errors at ' + width);
      console.log('Public pages, previews, legacy links and isolated inquiry flows passed at ' + width + 'px');
    } catch (error) {
      await screenshotFromTop(page, 'qa-artifacts/failure-' + width + '.png').catch(() => {});
      throw error;
    } finally {
      await context.close();
    }
  }

  // Exercise normal-motion settings with actual navigation links.
  // Reduced-motion coverage above must not conceal errors in normal navigation.
  const motion = await browser.newContext({
    viewport: {width: 1280, height: 900},
    reducedMotion: 'no-preference',
    serviceWorkers: 'block'
  });
  await isolateNetwork(motion);
  await motion.addInitScript(() => {
    window.__qaPageRevealed = false;
    window.addEventListener('pagereveal', () => {
      window.__qaPageRevealed = true;
    });
  });
  const motionPage = await motion.newPage();
  motionPage.setDefaultTimeout(15000);
  const motionImages = observeImages(motionPage);
  const motionErrors = [];
  motionPage.on('pageerror', error => motionErrors.push({url: motionPage.url(), message: error.message, stack: error.stack}));
  try {
    await motionPage.goto(base,{waitUntil:'domcontentloaded'});
    await motionPage.locator('#brand-loader').waitFor({state:'detached'});
    const heroTeam=motionPage.locator('.cf-hero-team');
    const heroSpeech=heroTeam.locator('.cf-hero-speech-inner');
    for(const code of ['R','I','A','S','E','C']){
      const hit=heroTeam.locator('[data-action="introduce-hero-character"][data-character="'+code+'"]');
      await hit.click();
      assert.equal(await hit.getAttribute('aria-pressed'),'true');
      assert.equal(await heroSpeech.isVisible(),true);
      assert.equal(await heroTeam.locator('.cf-hero-speech').getAttribute('data-character'),code);
      assert.equal(await heroTeam.locator('.cf-character-hit[aria-pressed="true"]').count(),1);
      await heroSpeech.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
      const groupRect=await heroTeam.boundingBox(), speechRect=await heroSpeech.boundingBox();
      assert.ok(groupRect && speechRect);
      const lower=['A','S','C'].includes(code);
      assert.ok(lower ? speechRect.y>=groupRect.y+groupRect.height-2 : speechRect.y+speechRect.height<=groupRect.y+13, 'speech is outside the selected row: '+code);
      assert.ok(speechRect.x>=0 && speechRect.x+speechRect.width<=1280, 'speech fits the viewport: '+code);

    }
    await motionPage.keyboard.press('Escape');
    assert.equal(await heroSpeech.isVisible(),false);
    // Reset cursor color by opening a fresh document before its original checks.
    await motionPage.reload({waitUntil:'domcontentloaded'});
    await motionPage.mouse.move(180,220);
    const cursor=motionPage.locator('.cf-brand-cursor');
    await cursor.waitFor({state:'visible'});
    assert.equal(await cursor.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    await motionPage.mouse.click(180,220);
    assert.equal(await cursor.getAttribute('data-color-index'),'1');
    await motionPage.emulateMedia({reducedMotion:'reduce'});
    await cursor.waitFor({state:'hidden'});
    await motionPage.emulateMedia({reducedMotion:'no-preference'});
    await appPage(motionPage, 'overview/', 'normal-motion overview');
    await motionPage.waitForFunction(() => window.__qaPageRevealed && !document.activeViewTransition);
    for (const [name, destination] of [
      ['진로 유형', '/types/'], ['연계 프로그램', '/programs/'],
      ['개발 배경', '/research/'], ['도입 문의', '/contact/']
    ]) {
      await motionPage.locator('#cf-main-nav').getByRole('link', {name, exact: true}).click();
      await motionPage.waitForURL(url => url.pathname === destination, {waitUntil: 'domcontentloaded'});
      await motionPage.waitForFunction(() => window.__qaPageRevealed && !document.activeViewTransition);
      await fitsViewport(motionPage, 'normal-motion ' + destination);
      if (destination === '/contact/') {
        await motionPage.waitForFunction(() => document.querySelector('#inquiry-form')?.dataset.intakeReady === 'true');
        assert.equal(await motionPage.evaluate(() => window.__qaIntake.calls.length), 0);
      } else {
        await motionPage.waitForFunction(() => document.activeElement.id === 'page-heading');
      }
      if (destination === '/types/') {
        const gallery = motionPage.locator('.cf-character-gallery');
        await gallery.scrollIntoViewIfNeeded();
        await gallery.evaluate(el => { el.scrollIntoView({block:'center',behavior:'instant'}); });
        await motionPage.waitForFunction(() => document.querySelector('.cf-character-gallery')?.classList.contains('is-in-view'));
        const first = gallery.locator('.cf-letter-img').first();
        assert.equal(await first.evaluate(el=>getComputedStyle(el).animationName),'cfTypeGreeting');
        assert.equal(await first.evaluate(el=>getComputedStyle(el).animationIterationCount),'2');
        assert.equal(await gallery.locator('.cf-letter-img').nth(5).evaluate(el=>getComputedStyle(el).animationDelay),'0.45s');
        const pair = motionPage.locator('.cf-pair-layout');
        await pair.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await motionPage.waitForFunction(()=>document.querySelector('.cf-pair-layout')?.classList.contains('is-in-view'));
        assert.equal(await pair.locator('.cf-pair-code').evaluate(el=>getComputedStyle(el).animationName),'cfPairCode');
        await motionPage.emulateMedia({reducedMotion:'reduce'});
        assert.equal(await first.evaluate(el=>getComputedStyle(el).animationName),'none');
        assert.equal(await pair.locator('.cf-pair-code').evaluate(el=>getComputedStyle(el).animationName),'none');
        await motionPage.emulateMedia({reducedMotion:'no-preference'});
      }
      if (destination === '/programs/') await checkCampPhotos(motionPage, motionImages, 'normal-motion programs');
    }
    assert.deepEqual(motionErrors, [], 'uncaught page errors during normal-motion navigation');
    await screenshotFromTop(motionPage, 'qa-artifacts/contact-normal-motion.png');
    console.log('Normal-motion navigation passed four actual links without uncaught page errors.');
  } catch (error) {
    await screenshotFromTop(motionPage, 'qa-artifacts/failure-normal-motion.png').catch(() => {});
    throw error;
  } finally {
    await motion.close();
  }

  // Touch-first mobile verification with motion enabled (not just desktop resizing).
  for (const width of [360, 390, 768]) {
    const touch = await browser.newContext({
      viewport:{width,height:width===768?1024:844},
      deviceScaleFactor:2,isMobile:true,hasTouch:true,
      reducedMotion:'no-preference',serviceWorkers:'block'
    });
    await isolateNetwork(touch);
    const page = await touch.newPage();
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    try {
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await page.locator('#brand-loader').waitFor({state:'detached'});
      await fitsViewport(page,'touch home '+width);
      assert.equal(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches),true);
      const hero=page.locator('.cf-hero-character');
      assert.equal(await hero.locator('.cf-cluster-member img').count(),6);
      for(const img of await hero.locator('img').all()) await img.evaluate(el=>el.decode());
      const greetings={R:'현실형',I:'탐구형',A:'예술형',S:'사회형',E:'진취형',C:'관습형'};
      const speech=hero.locator('.cf-hero-speech-inner');
      assert.equal(await speech.isVisible(),false);
      for(const [code,name] of Object.entries(greetings)){
        const hit=hero.locator('[data-character="'+code+'"][data-action="introduce-hero-character"]');
        await hit.tap();
        assert.equal(await speech.locator('strong').innerText(),'안녕! 나는 '+name+'이야.');
        assert.equal(await hit.getAttribute('aria-pressed'),'true');
        assert.equal(await hero.locator('.cf-character-hit[aria-pressed="true"]').count(),1);
        assert.equal(await speech.isVisible(),true);
        await speech.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
        const groupRect=await hero.boundingBox(), bubbleRect=await speech.boundingBox();
        assert.ok(groupRect && bubbleRect && bubbleRect.y>=groupRect.y+groupRect.height-2,'touch speech is below group '+code);
        assert.ok(bubbleRect.x>=0 && bubbleRect.x+bubbleRect.width<=width+1,'touch speech fits viewport '+code);

        await fitsViewport(page,'touch greeting '+width+' '+code);
      }
      await hero.locator('[data-action="introduce-hero-character"][data-character="C"]').tap();
      assert.equal(await speech.isVisible(),false);
      assert.equal(await hero.locator('.cf-character-hit[aria-pressed="true"]').count(),0);
      assert.equal(await page.locator('.cf-brand-cursor:visible').count(),0);
      await page.goto(base+'types/',{waitUntil:'domcontentloaded'});
      const gallery=page.locator('.cf-character-gallery');
      await gallery.waitFor();
      await gallery.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForFunction(()=>document.querySelector('.cf-character-gallery')?.classList.contains('is-in-view'));
      const cards=gallery.locator('.cf-type-trigger');
      assert.equal(await cards.count(),6);
      assert.equal(await gallery.locator('.cf-letter-img').first().evaluate(el=>getComputedStyle(el).animationName),'cfTypeGreeting');
      assert.equal(await gallery.locator('.cf-letter-img').last().evaluate(el=>getComputedStyle(el).animationDelay),'0.45s');
      await fitsViewport(page,'touch gallery '+width);
      for(const card of await cards.all()) {
        await card.tap();
        const dialog=page.locator('#cf-riasec-dialog');
        await dialog.waitFor({state:'visible'});
        assert.equal(await dialog.locator('.cf-letter-img').evaluate(el=>getComputedStyle(el).animationName),'cfModalGreeting');
        assert.equal(await dialog.locator('[data-riasec-jobs] li').count(),5);
        assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
        await dialog.locator('[data-action="close-riasec"]').first().tap();
        await dialog.waitFor({state:'hidden'});
      }
      const pair=page.locator('.cf-pair-layout');
      await pair.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForFunction(()=>document.querySelector('.cf-pair-layout')?.classList.contains('is-in-view'));
      assert.equal(await pair.locator('.cf-pair-code').evaluate(el=>getComputedStyle(el).animationName),'cfPairCode');
      await fitsViewport(page,'touch pair '+width);
      await page.emulateMedia({reducedMotion:'reduce'});
      assert.equal(await gallery.locator('.cf-letter-img').first().evaluate(el=>getComputedStyle(el).animationName),'none');
      assert.equal(await pair.locator('.cf-pair-code').evaluate(el=>getComputedStyle(el).animationName),'none');
      assert.equal(await page.locator('.cf-brand-cursor:visible').count(),0);
      await screenshotFromTop(page,'qa-artifacts/types-touch-'+width+'.png');
      assert.deepEqual(errors,[]);
      console.log('Touch mobile motion, six dialogs, hero, pair and reduced-motion passed at '+width+'px');
    } finally {
      await touch.close();
    }
  }

  // Static public content remains useful without JavaScript. Full private admin
  // authentication/authorization is separately exercised by qa-private-admin.mjs.
  const noScript = await browser.newContext({javaScriptEnabled: false, viewport: {width: 390, height: 844}});
  await isolateNetwork(noScript);
  const staticPage = await noScript.newPage();
  for (const path of ['', 'overview/', 'types/']) {
    await staticPage.goto(base + path, {waitUntil: 'domcontentloaded'});
    assert.equal(await staticPage.locator('h1').count(), 1);
    assert.ok((await staticPage.locator('main').innerText()).length > 100);
    assert.equal(await staticPage.locator('.cf-company-footer').count(), 1);
    await fitsViewport(staticPage, 'no JavaScript ' + path);
  }
  await staticPage.goto(base + 'admin/', {waitUntil: 'domcontentloaded'});
  assert.equal(await staticPage.getByRole('heading', {name: '관리자 로그인'}).count(), 1);
  assert.match(await staticPage.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
  assert.equal(await staticPage.locator('.admin-frame').count(), 0);
  // Script-disabled documents do not run animation-frame callbacks.
  await staticPage.screenshot({path: 'qa-artifacts/admin-login.png'});
  await noScript.close();
  console.log('Public browser QA passed at five widths; all inquiry writes were in-memory mocks.');
} finally {
  await browser.close();
}
