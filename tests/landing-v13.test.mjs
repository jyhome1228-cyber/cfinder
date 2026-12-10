import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderHome,TYPES } from '../assets/ui/home.js';
import { renderSampleReport } from '../assets/ui/sample-report.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const home=renderHome(), report=renderSampleReport(), about=read('about/index.html'), contact=read('contact/index.html'), programs=read('programs/index.html'), research=read('research/index.html'), app=read('assets/app.js');
test('official public facts and analysis counts',()=>{for(const h of [home]){for(const word of ['10분 이내','3,000','홀랜드의 성격유형(RIASEC)','개인이 선호하거나 관심을 가지는 활동 및 직업 영역','자신이 잘한다고 생각하거나 능력을 발휘할 수 있는 영역','개인의 직업 선택과 행동을 결정하는 신념과 기준','<strong>27</strong>','<strong>13</strong>','<strong>9</strong>','49개','다른 사람을 설득하고 이끌어 함께 목표를 달성하고 돕는 사람'])assert.ok(h.includes(word),word);}});
test('six official types and five related jobs per type',()=>{assert.deepEqual(TYPES.map(t=>t.code),['R','I','A','S','E','C']);for(const t of TYPES){assert.ok(t.trait);assert.ok(t.activity);assert.equal(t.jobs.length,5);}assert.equal((home.match(/data-action="open-riasec"/g)||[]).length,6);assert.ok(app.includes('jobs.replaceChildren'));});
test('retired assessment has no entry or runtime imports',()=>{for(const h of [home,report,about,read('assets/ui/views.js')])assert.doesNotMatch(h,/href="(?:\.\.\/)?#start"|대학생용|49항목 비공식|data-action="select-grade"/);assert.doesNotMatch(app,/import .*core\/assessment|import .*core\/storage|window\.print\(/);assert.ok(app.includes("!['home','report','programs','research'].includes(route.page)"));});
test('original PDF and three browser-independent report pages',()=>{const pdf=readFileSync(new URL('../assets/reports/cfinder-sample-high-v1-261123.pdf',import.meta.url));assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert.equal(pdf.length,402530);assert.doesNotMatch(report,/<object|<iframe/);for(let page=1;page<=3;page++){const path=`assets/reports/cfinder-sample-high-v1-261123-page-${page}.webp`;assert.ok(report.includes(path));const image=readFileSync(new URL("../"+path,import.meta.url));assert.equal(image.subarray(8,12).toString(),"WEBP");}assert.match(report,/download=/);assert.match(report,/개인 식별정보 익명화/);});
test('navigation section IDs and real inquiry destination',()=>{for(const id of ['overview','types','results-preview','guide','faq'])assert.ok(home.includes('id="'+id+'"'),id);assert.doesNotMatch(about,/id="inquiry-form"/);assert.match(about,/href="..\/contact\/#contact"/);assert.match(contact,/id="contact"/);assert.match(contact,/id="inquiry-form"/);assert.match(contact,/메일 앱에서 전송을 완료해 주세요/);});

test('integrated infographic and six original character gallery cards',()=>{for(const h of [home]){assert.ok(h.includes('cf-integration-diagram'));assert.ok(h.includes('cf-integration-result'));assert.doesNotMatch(h,/class="cf-analysis-domains"/);}assert.ok(home.includes('cf-character-gallery'));assert.equal((home.match(/cf-letter--gallery/g)||[]).length,6);});

test('D05–D06: original ES assets and three linked PDF pages',()=>{for(const h of [home]){assert.ok(h.includes('cf-pair-layout'));assert.ok(h.includes('138점'));assert.ok(h.includes('127점'));assert.equal((h.match(/data-pdf-page="[123]"/g)||[]).length,3);for(let i=1;i<=3;i++)assert.ok(h.includes('cfinder-sample-high-v1-261123.pdf#page='+i));}});

test('research and camp content each have a dedicated page',()=>{
 for(const marker of ['cf-research-data','cf-research-timeline','cf-credit','school-links'])assert.ok(research.includes(marker),marker);
 assert.doesNotMatch(home,/id="programs"|id="research"|class="cf-options"/);
 assert.match(programs,/rel="canonical" href="https:\/\/cfinder\.co\.kr\/programs\/"/);
 for(const marker of ['cf-education-flow','cf-education-tools','cf-options','?camp=middle#contact','?camp=high#contact','MY A.I 진로캠프','대입은 전략이다','AI직업카드','AI학과카드'])assert.ok(programs.includes(marker),marker);
});

test('D09–D10 guide and price',()=>{for(const h of [home,about]){assert.ok(h.includes('cf-use-guide'));assert.ok(h.includes('3,000원'));}assert.ok(home.includes('검사 및 개인별 결과지 제공'));assert.ok(home.includes('class="cf-purchase"'));});

test('UX01–02: concise actions and operator footer',()=>{const views=read('assets/ui/views.js');for(const h of [home,about]){assert.doesNotMatch(h,/나를 이해하는 세 가지 단서|실제 개인 점수와 무관한 구성 예시|C-Finder가 살피는 것/);}for(const h of [views,about]){assert.ok(h.includes('cf-company-footer'));assert.ok(h.includes('720-88-01853'));assert.ok(h.includes('위든타워 201호'));assert.ok(h.includes('sajagaonda@gmail.com'));}assert.match(contact,/메일 앱에서 전송을 완료해 주세요/);});

test('UX03–04: distinct adoption page links back to complete landing content',()=>{assert.doesNotMatch(home,/class="cf-quick-paths"/);assert.ok(about.includes('cf-adoption-hero'));for(const id of ['overview','types','results-preview']){assert.ok(about.includes('../#'+id));assert.ok(home.includes('id="'+id+'"'));}assert.ok(about.includes('../programs/'));assert.ok(about.includes('../research/'));assert.doesNotMatch(about,/class="cf-integration-diagram"|class="cf-pair-layout"|class="cf-report-gallery"|class="cf-research-story"/);assert.match(about,/학생 1인당 3,000원/);assert.match(about,/id="guide"/);assert.match(contact,/id="contact"/);});

test('UX05–06: modal navigation and original PDF viewer',()=>{assert.match(home,/data-action="step-riasec"/);assert.match(home,/id="cf-riasec-title" tabindex="-1"/);const script=read('assets/report-gallery.js');assert.match(script,/cf-report-dialog/);assert.match(script,/page\.render/);assert.match(script,/미리보기를 불러오지 못했습니다/);assert.match(report,/href="#results-preview"/);});

test('UX07–08: visible form errors, optional phone and concise FAQ',()=>{assert.match(contact,/id="inquiry-errors"/);assert.match(contact,/연락처 \(선택\)/);assert.match(contact,/아직 발송되지 않았습니다/);assert.match(contact,/교육기관 담당자/);const script=read('assets/promo/promo_v1_261123.js');assert.match(script,/function markField/);assert.match(script,/aria-invalid/);assert.match(script,/inquiryForm.noValidate = true/);assert.equal((home.match(/<details>/g)||[]).length,6);const faq=JSON.parse(about.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);assert.equal(faq.mainEntity.length,13);for(const item of faq.mainEntity){assert.ok(about.includes('<summary>'+item.name+'</summary>'));assert.ok(about.includes('<p>'+item.acceptedAnswer.text+'</p>'));}});

test('UX09–12 shared frame and navigation',()=>{const css=read('assets/design-refinement.css');assert.match(css,/--cf-frame-width:1440px/);assert.match(css,/--cf-frame-gutter/);assert.match(app,/renderedPage!==route.page/);assert.match(app,/aria-current/);assert.match(about,/<main id="main" tabindex="-1">/);});
