import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { renderHome, renderOverview, renderTypes, TYPES } from '../assets/ui/home.js';
import { renderSampleReport } from '../assets/ui/sample-report.js';
import { renderView } from '../assets/ui/views.js';
import { legacyPublicDestination } from '../assets/core/public-routes.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const text = html => html
  .replace(/<(?:style|script)\b[^>]*>[\s\S]*?<\/(?:style|script)>/gi, '')
  .replace(/<br\b[^>]*>|<\/(?:p|h[1-6]|li|div|section|article|dt|dd)>/gi, ' ')
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
const home = renderHome(), overview = renderOverview(), types = renderTypes(), report = renderSampleReport();
const about = read('about/index.html'), contact = read('contact/index.html');
const programs = read('programs/index.html'), research = read('research/index.html'), app = read('assets/app.js');
const tenant = { logoText: 'C-Finder', isPreview: false };

test('approved assessment facts remain on their public pages', () => {
  for (const phrase of ['중학생', '고등학생', '10분 이내', '3,000원', '검사 및 결과 PDF 제공']) {
    assert.ok(text(home).includes(phrase), phrase);
  }
  for (const phrase of ['홀랜드의 성격유형(RIASEC)', '흥미·적성·가치관',
    '개인이 선호하거나 관심을 가지는 활동 및 직업 영역',
    '자신이 잘한다고 생각하거나 능력을 발휘할 수 있는 영역',
    '개인의 직업 선택과 행동을 결정하는 신념과 기준', '49개']) {
    assert.ok(text(overview).includes(phrase), phrase);
  }
  for (const count of [27, 13, 9]) assert.ok(overview.includes('<strong>' + count + '</strong>'));
  assert.match(overview, /cf-integration-diagram/);
  assert.match(overview, /cf-integration-result/);
});

test('six approved types and five related jobs are available on the type page', () => {
  assert.deepEqual(TYPES.map(type => type.code), ['R', 'I', 'A', 'S', 'E', 'C']);
  for (const type of TYPES) {
    assert.ok(type.trait && type.activity);
    assert.equal(type.jobs.length, 5);
    assert.equal(new Set(type.jobs).size, 5);
  }
  assert.equal((types.match(/data-action="open-riasec"/g) || []).length, 6);
  assert.equal((types.match(/cf-letter--gallery/g) || []).length, 6);
  assert.match(types, /cf-character-gallery/);
  assert.match(types, /data-action="step-riasec"/);
  assert.match(types, /id="cf-riasec-title" tabindex="-1"/);
  assert.match(app, /jobs\.replaceChildren/);
});

test('the approved ES example is distinct from the home navigation', () => {
  for (const phrase of ['138점', '127점', 'ES', '설득하는 조력가',
    '다른 사람을 설득하고 이끌어 함께 목표를 달성하고 돕는 사람']) {
    assert.ok(text(types).includes(phrase), phrase);
  }
  assert.match(types, /cf-pair-layout/);
  assert.match(types, /고등학생용 결과지 예시/);
  assert.doesNotMatch(home, /id="types"|id="overview"|class="cf-options"/);
  for (const path of ['overview/', 'types/', 'programs/', 'research/']) {
    assert.ok(home.includes('href="./' + path + '"'), path);
  }
});

test('retired assessment entry points and scoring modules stay out of the public runtime', () => {
  for (const html of [home, overview, types, report, about, read('assets/ui/views.js')]) {
    assert.doesNotMatch(html, /href="(?:\.\.\/)?#start"|대학생용|49항목 비공식|data-action="select-grade"/);
  }
  assert.doesNotMatch(app, /import .*core\/assessment|import .*core\/storage|window\.print\(/);
});

test('shared navigation resolves to dedicated pages and current page semantics', () => {
  for (const page of ['home', 'overview', 'types', 'report', 'programs', 'research']) {
    const html = renderView({ page }, { tenant, standaloneContent: '<section>본문</section>' });
    const nav = html.match(/<nav id="cf-main-nav"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(nav, page);
    const base = new URL(page === 'home' || page === 'report' ? '/' : '/' + page + '/', 'https://cfinder.co.kr');
    const destinations = [...nav.matchAll(/href="([^"]+)"/g)].map(match => new URL(match[1], base).href);
    assert.deepEqual(destinations, [
      'https://cfinder.co.kr/overview/', 'https://cfinder.co.kr/types/', 'https://cfinder.co.kr/#report',
      'https://cfinder.co.kr/programs/', 'https://cfinder.co.kr/research/', 'https://cfinder.co.kr/contact/#contact'
    ]);
    if (page !== 'home') assert.match(nav, /aria-current="page"/);
  }
});

test('old public deep links preserve query parameters when moving to dedicated pages', () => {
  const routes = {
    '#overview': './overview/', '#types': './types/', '#programs': './programs/',
    '#research': './research/', '#guide': './about/#guide', '#contact': './contact/#contact',
    '#institutions': './about/'
  };
  for (const [hash, destination] of Object.entries(routes)) {
    assert.equal(legacyPublicDestination(hash), destination);
    const expected = new URL(destination, 'https://cfinder.co.kr/');
    expected.search = '?utm_source=qa&camp=high';
    assert.equal(new URL(legacyPublicDestination(hash, '?utm_source=qa&camp=high'), 'https://cfinder.co.kr/').href, expected.href);
  }
  for (const hash of ['', '#home', '#report', '#results-preview', '#faq', '#unknown']) {
    assert.equal(legacyPublicDestination(hash), null, hash);
  }
});

test('the client supplied PDF and all three original page images remain intact', () => {
  const pdf = readFileSync(new URL('../assets/reports/cfinder-sample-high-v1-261123.pdf', import.meta.url));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.equal(createHash('sha256').update(pdf).digest('hex'), 'c67ee4a0b817476de8e65780fa68881a7a28c83e0b9cc699f308a29229115ffc');
  assert.doesNotMatch(report, /<object|<iframe/);
  for (let page = 1; page <= 3; page++) {
    const path = 'assets/reports/cfinder-sample-high-v1-261123-page-' + page + '.webp';
    const image = readFileSync(new URL('../' + path, import.meta.url));
    assert.equal(image.subarray(0, 4).toString(), 'RIFF');
    assert.equal(image.subarray(8, 12).toString(), 'WEBP');
    assert.ok(report.includes(path), 'report ' + path);
    assert.ok(home.includes(path), 'gallery ' + path);
    assert.ok(home.includes('cfinder-sample-high-v1-261123.pdf#page=' + page));
  }
  assert.match(report, /download=/);
  assert.match(report, /개인 식별정보 익명화/);
  assert.match(report, /href="#results-preview"/);
});

test('gallery navigation and image preview do not depend on an external PDF runtime', () => {
  assert.equal((home.match(/class="cf-report-sheet"/g) || []).length, 3);
  const gallery = read('assets/report-gallery.js');
  assert.match(gallery, /cf-report-dialog/);
  for (const action of ['prev', 'next', 'in', 'out', 'close']) {
    assert.ok(gallery.includes('data-report-action="' + action + '"'), action);
  }
  assert.match(gallery, /미리보기를 불러오지 못했습니다/);
  assert.doesNotMatch(gallery, /pdfjs-dist|pdf\.getPage|page\.render\(/);
});

test('research restores the requested introduction and keeps documented evidence', () => {
  assert.ok(text(research).includes('사자가온다(주)는 대학 심리학 연구팀과 함께 학생을 위한 진로검사를 개발했습니다.'));
  for (const phrase of ['795', '400명', '395명', '현직 진로교사 FGI',
    '통계적 문항 분석', '학교와 함께하는 진로교육',
    '아주대 심리학과 최윤영 교수님(측정평가연구센터)과 공동개발했습니다.']) {
    assert.ok(text(research).includes(phrase), phrase);
  }
  for (const marker of ['cf-research-data', 'cf-research-timeline', 'cf-credit', 'school-links']) assert.ok(research.includes(marker));
  assert.match(research, /id="page-heading"[^>]*tabindex="-1"/);
  assert.match(research, /rel="canonical" href="https:\/\/cfinder\.co\.kr\/research\/"/);
});

test('camp V5 preserves scope, exact prices, teaching steps and tool destinations', () => {
  assert.match(programs, /rel="canonical" href="https:\/\/cfinder\.co\.kr\/programs\/"/);
  assert.match(programs, /id="page-heading"[^>]*tabindex="-1"/);
  assert.equal((text(programs).match(/C-Finder 진단검사 후, 결과를 해석하는 강의로 이어지는/g) || []).length, 2);
  assert.equal((programs.match(/차시당 130,000원<\/strong>/g) || []).length, 2);
  assert.equal((programs.match(/<small>VAT 포함<\/small>/g) || []).length, 2);
  assert.doesNotMatch(programs, /교구몰 보기|학생 1인당 3,000원/);
  const sequences = [...programs.matchAll(/<ol class="camp-sequence">([\s\S]*?)<\/ol>/g)];
  assert.equal(sequences.length, 2);
  assert.equal((sequences[0][1].match(/<li>/g) || []).length, 6);
  assert.equal((sequences[1][1].match(/<li>/g) || []).length, 4);
  assert.match(text(sequences[1][1]), /질의응답과 학습 동기부여/);
  for (const [id, label] of [[317, 'AI직업카드'], [318, 'AI학과카드']]) {
    const links = [...programs.matchAll(/<a\b([^>]+)>([\s\S]*?)<\/a>/g)]
      .filter(match => match[1].includes('https://q-shop.kr/shop_view/?idx=' + id));
    assert.equal(links.length, 2);
    for (const link of links) {
      assert.match(link[1], /target="_blank"/);
      assert.match(link[1], /rel="noopener noreferrer"/);
      assert.ok(text(link[2]).includes(label));
    }
  }
  assert.equal((programs.match(/<span>활동지<small>/g) || []).length, 2);
  for (const phrase of ['AI 이해와 자기 이해', 'AI 도구 활용', 'AI 리터러시·윤리',
    'SKY·KAIST 멘토 30명', '학교가 고른 계열로 학급별 멘토 배정', '고교학점제 탐구 주제 연계']) {
    assert.ok(text(programs).includes(phrase), phrase);
  }
  for (const href of ['../contact/?camp=middle#contact', '../contact/?camp=high#contact', '../contact/?intent=program#contact']) {
    assert.ok(programs.includes('href="' + href + '"'));
  }
  for (const [name, sha256] of [
    ['camp-middle.webp', '3bade60da8158d8cba56d14bf9c51f1a25664dfc743818a17d44a1136cf1a673'],
    ['camp-high.webp', '918c082b1a8aeed8ebcbd977b09d0beec621e6b9e6ec89113add04202f0babab']
  ]) {
    assert.ok(programs.includes('src="../assets/programs/' + name + '"'));
    const photo = readFileSync(new URL('../assets/programs/' + name, import.meta.url));
    assert.equal(createHash('sha256').update(photo).digest('hex'), sha256, name + ' preserves the supplied image');
  }
});

test('adoption guide retains four operating steps and six working detail links', () => {
  assert.match(about, /cf-adoption-hero/);
  assert.match(about, /id="guide"/);
  for (const html of [overview, about]) {
    const steps = html.match(/<ol class="cf-use-steps">([\s\S]*?)<\/ol>/)?.[1];
    assert.ok(steps);
    assert.equal((steps.match(/<li>/g) || []).length, 4);
  }
  const links = about.match(/<nav aria-label="검사 상세 정보">([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(links);
  assert.equal((links.match(/<a /g) || []).length, 6);
  for (const href of ['../overview/', '../types/', '../#results-preview', '../programs/', '../research/']) {
    assert.ok(links.includes('href="' + href + '"'), href);
  }
  assert.match(about, /학생 1인당 3,000원/);
  assert.doesNotMatch(about, /id="inquiry-form"|class="cf-integration-diagram"|class="cf-report-gallery"/);
  assert.match(about, /href="\.\.\/contact\/#contact"/);
});

test('direct inquiry has validation, success, recoverable failure and camp context', () => {
  assert.match(contact, /id="inquiry-form" data-intake="direct"/);
  assert.match(contact, /id="inquiry-errors"/);
  assert.match(contact, /연락처 \(선택\)/);
  assert.match(contact, /교육기관 담당자/);
  assert.match(contact, /id="inquiry-success"[^>]*hidden/);
  assert.match(contact, /문의가 접수되었습니다\./);
  assert.match(contact, /id="inquiry-submit-status"[^>]*role="status"/);
  assert.match(contact, /id="inquiry-alternative"/);
  assert.match(contact, /진로캠프 운영비이며, C-Finder 진단검사는 별도입니다\./);
  const validation = read('assets/promo/promo_v1_261123.js'), intake = read('assets/firebase-intake.js');
  assert.match(validation, /aria-invalid/);
  assert.match(validation, /inquiryForm\.noValidate = true/);
  assert.match(validation, /cfinder:inquiry-valid/);
  assert.match(intake, /await addDoc/);
  assert.match(intake, /문의 접수를 완료하지 못했습니다/);
  assert.match(intake, /중복 접수를 막기 위해 잠시 기다려 주세요/);
  assert.doesNotMatch(text(contact), /Firebase|파이어베이스|SDK|Firestore/);
});

test('home FAQ and adoption structured answers match their visible answers', () => {
  assert.equal((home.match(/<details>/g) || []).length, 6);
  for (const [visible, document, count] of [[home, read('index.html'), 6], [about, about, 13]]) {
    const data = [...document.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
    const faq = data.find(item => item['@type'] === 'FAQPage');
    assert.ok(faq);
    assert.equal(faq.mainEntity.length, count);
    const details = [...visible.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/g)].map(match => match[1]);
    for (const item of faq.mainEntity) {
      const detail = details.find(fragment => text(fragment.match(/<summary>([\s\S]*?)<\/summary>/)?.[1] || '') === item.name);
      assert.ok(detail, item.name);
      assert.ok(text(detail).includes(text(item.acceptedAnswer.text)), item.name + ' answer');
    }
  }
});

test('shared operator footer and content frame remain consistent', () => {
  for (const html of [read('assets/ui/views.js'), about, contact]) {
    for (const phrase of ['cf-company-footer', '720-88-01853', '위든타워 201호', 'sajagaonda@gmail.com']) assert.ok(html.includes(phrase), phrase);
  }
  const css = read('assets/design-refinement.css');
  assert.match(css, /--cf-frame-width:\s*1440px/);
  assert.match(css, /--cf-frame-gutter/);
  assert.match(about, /<main id="main" tabindex="-1">/);
  assert.match(contact, /<main id="main" tabindex="-1">/);
});

test('public entry HTML contains usable content before JavaScript runs', () => {
  for (const [path, phrases] of [
    ['index.html', ['나를 발견하고,', 'cf-purpose', '실제 결과지 예시']],
    ['overview/index.html', ['검사 소개', 'cf-integration-diagram', '49개']],
    ['types/index.html', ['진로 유형', '현실형', '관습형', 'cf-combination']]
  ]) {
    const html = read(path);
    for (const phrase of phrases) assert.ok(html.includes(phrase), path + ': ' + phrase);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, path);
  }
});


test('approved December 14 identity is shared without replacing the RIASEC C character', () => {
  const logo = read('assets/brand/cfinder-official-logo.svg');
  const mark = read('assets/brand/cfinder-official-mark.svg');
  const loader = read('assets/brand/cfinder-loader.svg');
  const shape = mark.match(/<path d="([^"]+)"/)?.[1];
  assert.ok(shape && logo.includes(shape) && loader.includes(shape));
  assert.ok(logo.includes('viewBox="0 0 164.36 43.39"'));
  assert.ok(logo.includes('#214ff2') && mark.includes('#214ff2'));
  assert.equal((home.match(/class="cf-cluster-member cf-member-/g) || []).length, 6);
  for (const code of ['R','I','A','S','E','C']) assert.ok(home.includes('./assets/characters/' + code + '.webp'));
  assert.ok(types.includes('20261124-024618-0c11e54c-dd03-4f52-9700-318ed54c609f-a6a74dbc.webp'));
});


test('new share image is a 1200 by 630 PNG and all public pages use it', () => {
  const image = readFileSync(new URL('../assets/share/cfinder-social-team-20261214.png', import.meta.url));
  assert.deepEqual(image.subarray(0,8), Buffer.from([137,80,78,71,13,10,26,10]));
  assert.equal(image.readUInt32BE(16),1200);
  assert.equal(image.readUInt32BE(20),630);
  for (const path of ['index.html','overview/index.html','types/index.html','programs/index.html','research/index.html','about/index.html','contact/index.html']) {
    assert.ok(read(path).includes('https://cfinder.co.kr/assets/share/cfinder-social-team-20261214.png'), path);
  }
});


test('six original illustrations and dedicated brand icon are present in the hero and intro', () => {
  for (const code of ['R','I','A','S','E','C']) {
    const asset = readFileSync(new URL('../assets/characters/' + code + '.webp', import.meta.url));
    assert.equal(asset.subarray(0,4).toString(), 'RIFF');
    assert.equal(asset.subarray(8,12).toString(), 'WEBP');
    assert.ok(read('share-card/index.html').includes('../assets/characters/' + code + '.webp'));
  }
  const html = read('index.html');
  assert.equal((html.match(/class="cf-cluster-member cf-member-/g) || []).length,12);
  assert.match(read('assets/brand/cfinder-favicon.svg'), /viewBox="0 0 64 64"/);
  assert.match(read('assets/brand-experience.css'), /pointer-events:none!important/);
  assert.match(read('assets/brand-experience.js'), /event.pointerType/);
});

test('RIASEC motions are scoped to artwork, staggered, finite and motion-preference aware', () => {
  const css = read('assets/brand-experience.css');
  const app = read('assets/app.js');
  assert.match(app, /\.cf-character-gallery, \.cf-pair-layout/);
  assert.match(css, /\.cf-character-gallery\.is-in-view/);
  assert.match(css, /cfTypeGreeting 2\.15s[^;]+ 2;/);
  assert.match(css, /cfPairGreeting 850ms/);
  assert.match(css, /cfModalGreeting 520ms/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /animation:none!important/);
});

test('hero introductions use six separate accessible buttons without changing the group art', () => {
  assert.equal((home.match(/data-action="introduce-hero-character"/g)||[]).length,6);
  assert.equal((home.match(/aria-controls="cf-hero-speech"/g)||[]).length,6);
  assert.match(home,/id="cf-hero-speech"[^>]*aria-live="polite"/);
  assert.match(read('assets/app.js'), /function introduceHeroCharacter/);
  assert.match(read('assets/brand-experience.css'), /cfCharacterHello/);
});

test('hero speech keeps bottom-row introductions below the characters', () => {
  const css = read('assets/brand-experience.css');
  assert.match(css, /\.cf-hero-speech:is\(\[data-character="A"\],\[data-character="S"\],\[data-character="C"\]\)\{\s*bottom:auto;top:calc\(100% \+ 2px\)/);
  assert.match(css, /On stacked layouts keep all introductions beneath the group/);
});


test('main introduction follows the approved four semantic lines', () => {
  const intro = home.match(/<p>C-Finder는 영역별로 검사를 따로 받는 번거로움과[\s\S]*?<\/p>/)?.[0];
  assert.ok(intro);
  const lines=intro.replace(/^<p>|<\/p>$/g,'').split('<br class="cf-copy-break"> ').map(line=>line.replace(/<[^>]+>/g,''));
  assert.deepEqual(lines,[
    'C-Finder는 영역별로 검사를 따로 받는 번거로움과',
    '긴 검사 시간의 부담을 줄이기 위해 개발했습니다.',
    '흥미·적성·가치관을 한 번에 살펴보고,',
    '결과를 학교 진로교육과 개인별 상담에 활용할 수 있습니다.'
  ]);
  assert.match(read('assets/design-refinement.css'), /@media\(max-width:1199px\)\{\s*body #main \.cf-copy-break\{display:none\}/);
});


test('public SEO entities and visible page answers agree, with verified URLs and protected utility pages', () => {
  const paths=['index.html','overview/index.html','types/index.html','research/index.html','programs/index.html','about/index.html','contact/index.html'];
  const expected={'overview/index.html':3,'types/index.html':7,'research/index.html':3,'programs/index.html':3};
  const titles=new Set(), descriptions=new Set();
  for(const path of paths){
    const html=read(path), url='https://cfinder.co.kr/'+path.replace('index.html','');
    const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(title && description); titles.add(title);descriptions.add(description);
    assert.ok(html.includes('rel="canonical" href="'+url+'"'));
    const data=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
    const entities=data.flatMap(x=>x['@graph']||[]);
    assert.ok(entities.some(x=>x['@id']===url+'#webpage'));
    if(path!=='index.html')assert.ok(entities.some(x=>x['@type']==='BreadcrumbList'));
    if(expected[path]){
      const schema=data.find(x=>x['@type']==='FAQPage');
      assert.equal(schema.mainEntity.length,expected[path]);
      for(const item of schema.mainEntity){
        const details=[...html.matchAll(/<details><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)];
        assert.ok(details.some(m=>text(m[1])===item.name && text(m[2])===item.acceptedAnswer.text));
      }
    }
    assert.ok(read('sitemap.xml').includes('<loc>'+url+'</loc>'));
  }
  assert.equal(titles.size,7);assert.equal(descriptions.size,7);
  assert.match(read('index.html'),/name="naver-site-verification"/);
  assert.match(read('robots.txt'),/Disallow: \/admin\//);
  assert.match(read('share-card/index.html'),/name="robots" content="noindex,follow"/);
});
