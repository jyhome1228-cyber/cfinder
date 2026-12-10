import { letterArt } from './letter-art.js';
import { escapeHtml as e } from './html.js';
// Official type descriptions from the client's latest revision request.
export const TYPES = Object.freeze([
  {
    "code": "R",
    "name": "현실형",
    "trait": "직접 몸으로 체험하며 눈에 보이는 결과물을 만들어내는 과정을 선호하는 유형",
    "activity": "직접 몸을 움직이고 도구나 기계를 다루는 활동: 기계 조작 및 설계, 신체 활동, 사물 정비 및 수리, 동식물 재배, 현장 실무 수행",
    "jobs": [
      "자동차정비원",
      "전기·전자공학시험원",
      "조경원",
      "공예원",
      "드론 전문가"
    ]
  },
  {
    "code": "I",
    "name": "탐구형",
    "trait": "궁금한 원리를 논리적으로 분석하며 새로운 지식을 찾아가는 과정을 선호하는 유형",
    "activity": "지적 호기심을 바탕으로 깊이 생각하고 분석하는 활동: 학술적 연구 및 조사, 데이터 분석 및 통계 처리, 실험 및 관찰, 이론 수립 및 검증 활동",
    "jobs": [
      "인공지능연구원",
      "생물학연구원",
      "정보보호전문가",
      "천문학연구원",
      "의사"
    ]
  },
  {
    "code": "A",
    "name": "예술형",
    "trait": "자유롭게 상상하며 자신만의 생각을 독창적인 방식으로 표현하는 활동을 선호하는 유형",
    "activity": "자유롭고 창의적인 아이디어를 예술이나 결과물로 표현하는 활동: 예술적 창작(미술/음악/문학), 아이디어 기획 및 연출, 감정 표현 및 디자인 작업",
    "jobs": [
      "웹툰작가",
      "패션디자이너",
      "영화감독",
      "작곡가",
      "사진작가"
    ]
  },
  {
    "code": "S",
    "name": "사회형",
    "trait": "타인의 마음에 공감하며 서로 돕고 함께 성장하는 활동을 선호하는 유형",
    "activity": "사람들과 어울리며 타인을 가르치고 도와주는 활동: 상담 및 심리 지지, 교육 서비스 제공, 봉사활동 및 사회 공헌, 정서적 소통과 중재 활동",
    "jobs": [
      "교사",
      "사회복지사",
      "상담전문가",
      "간호사",
      "언어치료사"
    ]
  },
  {
    "code": "E",
    "name": "진취형",
    "trait": "주도적으로 목표를 세우고 사람들과 함께 성취를 이루는 과정을 선호하는 유형",
    "activity": "사람들을 이끌고 목표를 달성하기 위해 설득하고 관리하는 활동: 프로젝트 관리 및 경영, 전략적 협상 및 설득, 의사 결정 주도, 경제적·사회적 영향력 확보 활동",
    "jobs": [
      "창업가",
      "마케팅전문가",
      "상품기획자",
      "경영기획사무원",
      "외교관"
    ]
  },
  {
    "code": "C",
    "name": "관습형",
    "trait": "정해진 규칙에 따라 정보를 정확하게 분류하고 관리하는 방식을 선호하는 유형",
    "activity": "정해진 규칙과 원칙에 따라 자료를 정리하고 점검하는 활동: 자료의 체계적 기록 및 분류, 문서 검토 및 보고서 작성, 회계 및 예산 관리, 데이터 처리 지원",
    "jobs": [
      "회계사",
      "세무사",
      "은행원",
      "기록물관리사",
      "데이터베이스운영·관리자"
    ]
  }
]);
function typeCard(type) {
  return `<button class="lab-type cf-type-trigger" type="button" data-action="open-riasec" data-type="${type.code}" aria-haspopup="dialog" aria-controls="cf-riasec-dialog" aria-label="${e(type.name)} 유형 소개 보기">
    <span class="lab-type-art">${letterArt(type.code, 'gallery')}</span><span class="lab-type-info"><strong class="cf-type-card-name">${e(type.name)}</strong><span class="cf-gallery-more" aria-hidden="true">+</span></span>
  </button>`;
}
function typeDialog() {
  return `<dialog id="cf-riasec-dialog" class="cf-riasec-dialog" aria-labelledby="cf-riasec-title" aria-describedby="cf-riasec-description">
    <div class="cf-riasec-modal">
      <div class="cf-riasec-modal-bar"><span>RIASEC 기본 유형</span><button type="button" data-action="close-riasec" class="cf-riasec-close" aria-label="유형 소개 닫기">×</button></div>
      <div class="cf-riasec-type-index" aria-label="RIASEC 여섯 유형">${TYPES.map(type=>`<button type="button" data-action="switch-riasec" data-type="${type.code}" aria-label="${e(type.name)} 유형 보기"><span>${type.code}</span> ${e(type.name)}</button>`).join('')}</div><div class="cf-riasec-modal-top"><div class="cf-riasec-modal-art" data-riasec-art aria-hidden="true"></div><div class="cf-riasec-modal-heading"><span data-riasec-focus></span><h2 id="cf-riasec-title" tabindex="-1"></h2><span class="cf-riasec-trait-label">핵심 성향</span><p id="cf-riasec-description"></p></div></div>
      
      <div class="cf-riasec-modal-body"><section><h3>선호 활동</h3><p data-riasec-activity></p></section><section class="cf-riasec-explore"><h3>관련 직업</h3><ul class="cf-riasec-job-list" data-riasec-jobs></ul></section></div>
      <div class="cf-riasec-modal-foot"><button type="button" class="cf-type-prev" data-action="step-riasec" data-step="-1">이전 유형</button><button type="button" class="cf-type-next" data-action="step-riasec" data-step="1">다음 유형</button><button type="button" data-action="close-riasec" class="cf-riasec-dismiss">닫기</button></div>
    </div>
  </dialog>`;
}

export function renderHome() {
 return `<div class="lab-home cf-editorial">
 <section class="lab-hero" aria-labelledby="page-heading">
   <div class="lab-hero-main">
     <p class="cf-hero-kicker">중·고등학생용 통합 진로검사</p><h1 id="page-heading" tabindex="-1">나를 발견하고,<br><span>나의 길을 찾다.</span></h1>
     <p class="lab-hero-description">흥미·적성·가치관을 통합 분석하여 개인별 진로 프로파일을 제공합니다.</p>
     <div class="lab-hero-actions"><a class="btn btn-primary lab-main-cta" href="./about/?intent=assessment#contact">검사 도입 문의</a><a class="btn btn-outline cf-hero-secondary" href="#report">결과지 보기</a></div>
   </div>
   <div class="cf-hero-letter cf-hero-visual">
     <span class="cf-hero-glow" aria-hidden="true"></span><span class="cf-impact-orb cf-impact-one" aria-hidden="true"></span><span class="cf-impact-orb cf-impact-two" aria-hidden="true"></span><span class="cf-impact-orb cf-impact-three" aria-hidden="true"></span>
     <span class="cf-hero-spark cf-hero-spark-one" aria-hidden="true"></span>
     <span class="cf-hero-spark cf-hero-spark-two" aria-hidden="true"></span>
     <span class="cf-hero-spark cf-hero-spark-three" aria-hidden="true"></span>
     <button class="cf-hero-character" type="button" data-action="play-hero-character" aria-label="C-Finder 캐릭터와 인사하기">
       ${letterArt('C', 'hero', true)}
       <span class="cf-hero-reaction" role="status" aria-live="polite" aria-atomic="true"></span>
     </button>
   </div>
   <dl class="cf-hero-facts"><div><dt>검사 대상</dt><dd>중·고등학생</dd></div><div><dt>검사 시간</dt><dd>10분 이내</dd></div><div><dt>검사 및 결과지</dt><dd>3,000원 <small>/ 학생 1인</small></dd></div></dl>
 </section>
 <nav class="cf-quick-paths" aria-label="주요 이용 안내"><a href="#types"><strong>진로 유형</strong><span>RIASEC 6가지 기본 유형</span></a><a href="#results-preview"><strong>결과지 예시</strong><span>실제 고등학생용 결과지</span></a><a href="./about/#guide"><strong>학교·기관 도입</strong><span>검사 이용 방법 및 문의</span></a></nav>
 <section id="cf-purpose" class="cf-purpose" aria-labelledby="cf-purpose-title"><style>
/* Dec 9 feedback: use the existing editorial scale and palette. */
.cf-editorial .cf-purpose{box-sizing:border-box;width:100%;padding:clamp(24px,3.2vw,44px);background:#f4f7ff;border-radius:12px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);align-items:center;gap:clamp(24px,4vw,56px);word-break:keep-all;overflow-wrap:break-word;text-align:left}
.cf-purpose>div{min-width:0}
.cf-purpose h2{font-size:var(--cf-section-title,28px);line-height:1.38;letter-spacing:-.035em;margin:0;color:var(--cf-ink,#191919);font-weight:730}
.cf-purpose h2 span{display:block;color:#1957ef;margin-top:12px}
.cf-purpose p{font-size:var(--cf-body,16px);line-height:1.75;margin:0;color:#242424}
.cf-purpose p+p{margin-top:10px}
@media(max-width:850px){.cf-editorial .cf-purpose{grid-template-columns:minmax(0,1fr);gap:20px}}
@media(max-width:480px){.cf-editorial .cf-purpose{padding:22px 18px;gap:16px}.cf-purpose h2 span{margin-top:8px}}
</style><div><h2 id="cf-purpose-title">좋아하는 것, 잘하는 것, 중요하게 생각하는 것.<span>진로를 고를 때 모두 살펴보고 있나요?</span></h2></div><div><p>C-Finder는 영역별로 검사를 따로 받는 번거로움과 긴 검사 시간의 부담을 줄이기 위해 개발했습니다. 흥미·적성·가치관을 한 번에 살펴보고, 결과를 학교 진로교육과 개인별 상담에 활용할 수 있습니다.</p></div></section>
 <section id="overview" class="cf-discovery cf-official-overview" aria-labelledby="cf-discovery-title"><div class="cf-official-copy"><h2 id="cf-discovery-title" class="lab-section-heading">흥미·적성·가치관 통합 검사</h2><strong class="cf-target">검사 대상 · 중학생 및 고등학생</strong><p>C-Finder는 홀랜드의 성격유형(RIASEC) 이론을 바탕으로 흥미·적성·가치관을 통합 분석합니다.<br>RIASEC 유형과 49개 하위 요인의 분석 결과를 통해 개인별 진로 프로파일을 제공합니다.</p></div><div class="cf-analysis cf-analysis-integrated" aria-label="흥미 27개, 적성 13개, 가치관 9개 하위 요인을 통합하여 개인별 진로 프로파일 제공"><div class="cf-integration-visual" aria-hidden="true"><svg class="cf-integration-diagram" viewBox="0 0 480 360" xmlns="http://www.w3.org/2000/svg"><circle cx="240" cy="176" r="158" fill="none" stroke="#E4ECFB" stroke-width="1" stroke-dasharray="4 7"/><circle cx="174" cy="125" r="99" fill="#E6EFFF" stroke="#B7CDF9" stroke-width="1.5"/><circle cx="306" cy="125" r="99" fill="#D2E3FF" fill-opacity=".86" stroke="#A8C4FA" stroke-width="1.5"/><circle cx="240" cy="239" r="99" fill="#BBD3FF" fill-opacity=".74" stroke="#9DBCF6" stroke-width="1.5"/><g fill="#1749CF" text-anchor="middle" font-size="24" font-weight="700"><text x="142" y="108">흥미</text><text x="338" y="108">적성</text><text x="240" y="284">가치관</text></g><g fill="#315AAB" text-anchor="middle" font-size="15" font-weight="500"><text x="142" y="132">27개</text><text x="338" y="132">13개</text><text x="240" y="308">9개</text></g><circle cx="240" cy="167" r="61" fill="#1957EF" stroke="white" stroke-width="4"/><g fill="white" text-anchor="middle"><text x="240" y="160" font-size="21" font-weight="750">C-Finder</text><text x="240" y="185" font-size="16" font-weight="550">통합 분석</text></g></svg></div><div class="cf-integration-copy"><div class="cf-integration-domains"><article><div class="cf-integration-label"><h3>흥미</h3></div><p>개인이 선호하거나 관심을 가지는 활동 및 직업 영역</p><div class="cf-integration-count"><strong>27</strong></div></article><article><div class="cf-integration-label"><h3>적성</h3></div><p>자신이 잘한다고 생각하거나 능력을 발휘할 수 있는 영역</p><div class="cf-integration-count"><strong>13</strong></div></article><article><div class="cf-integration-label"><h3>가치관</h3></div><p>개인의 직업 선택과 행동을 결정하는 신념과 기준</p><div class="cf-integration-count"><strong>9</strong></div></article></div><div class="cf-integration-result"><strong>개인별 진로 프로파일</strong><span><b>49개</b> 하위 요인</span></div></div></div><div class="cf-official-features" aria-label="C-Finder 주요 특징"><article><h3>학교급별 맞춤 검사</h3><p>중학생·고등학생별 맞춤 문항 구성</p></article><article><h3>10분 이내</h3><p>단축형(Short-form) 진로검사</p></article><article><h3>개인별 진로 프로파일</h3><p>흥미·적성·가치관 통합 분석</p></article><article><h3>최종 진로 유형</h3><p>RIASEC 유형 및 추천 직업 안내</p></article></div></section>
 <section id="types" class="lab-types" aria-labelledby="lab-types-title">
   <div class="lab-section-headline"><div><h2 id="lab-types-title" class="lab-section-heading">6가지 진로 유형</h2><p>Holland RIASEC 6가지 기본 유형</p></div><a href="#report">결과지 보기</a></div>
   <div class="lab-type-grid cf-character-gallery">${TYPES.map(typeCard).join('')}</div>
   ${typeDialog()}
 <section class="cf-combination cf-combination-editorial" aria-labelledby="cf-combination-title"><h3 id="cf-combination-title">최종 진로 유형</h3><p>C-Finder는 흥미·적성·가치관을 종합적으로 분석하여 RIASEC 6가지 유형별 점수를 산출합니다. 이 중 가장 높은 점수를 받은 두 가지 유형을 순서대로 조합하여 개인의 진로 특성을 나타내는 최종 진로 유형을 제공합니다.</p><div class="cf-pair-layout"><div class="cf-pair-visual" aria-label="고등학생용 샘플 결과지: 1순위 E 진취형 138점과 2순위 S 사회형 127점"><div class="cf-pair-item"><span class="cf-pair-art" aria-hidden="true"><img src="https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261124-024620-ca5705ec-2d8b-4299-baa2-360420d168e1-37f02b9f.webp" alt="" width="320" height="320" loading="lazy" decoding="async"><span class="cf-pair-fallback">E</span></span><span class="cf-pair-rank">1순위</span><strong>진취형</strong><span class="cf-pair-score">138점</span></div><span class="cf-pair-plus" aria-hidden="true">+</span><div class="cf-pair-item"><span class="cf-pair-art" aria-hidden="true"><img src="https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261124-024620-a26a0c82-950d-4b52-98c6-d2e180745b62-b9b060b7.webp" alt="" width="320" height="320" loading="lazy" decoding="async"><span class="cf-pair-fallback">S</span></span><span class="cf-pair-rank">2순위</span><strong>사회형</strong><span class="cf-pair-score">127점</span></div></div><div class="cf-pair-outcome"><span class="cf-pair-sample">고등학생용 결과지 예시</span><div class="cf-pair-code">ES</div><strong>설득하는 조력가</strong><p>다른 사람을 설득하고 이끌어 함께 목표를 달성하고 돕는 사람</p></div></div></section>
 </section>
 <section id="results-preview" class="lab-result-section cf-pdf-summary" aria-labelledby="lab-result-title"><div class="lab-section-headline"><div><h2 id="lab-result-title" class="lab-section-heading">실제 결과지 예시</h2><p>고등학생용 종합 분석 보고서 · 개인 식별정보 익명화</p></div></div><div class="cf-report-gallery" data-pdf-source="./assets/reports/cfinder-sample-high-v1-261123.pdf"><a class="cf-report-sheet" href="./assets/reports/cfinder-sample-high-v1-261123.pdf#page=1" target="_blank" rel="noopener" aria-label="1페이지 통합 진로 프로파일 및 흥미 분석 PDF 열기"><div class="cf-report-paper" data-pdf-page="1"><canvas aria-hidden="true"></canvas><span class="cf-report-placeholder">PDF 1페이지 열기</span></div><div class="cf-report-caption"><span>01</span><strong>통합 진로 프로파일 및 흥미 분석</strong></div></a><a class="cf-report-sheet" href="./assets/reports/cfinder-sample-high-v1-261123.pdf#page=2" target="_blank" rel="noopener" aria-label="2페이지 최상위 흥미 분야 및 적성 분석 PDF 열기"><div class="cf-report-paper" data-pdf-page="2"><canvas aria-hidden="true"></canvas><span class="cf-report-placeholder">PDF 2페이지 열기</span></div><div class="cf-report-caption"><span>02</span><strong>최상위 흥미 분야 및 적성 분석</strong></div></a><a class="cf-report-sheet" href="./assets/reports/cfinder-sample-high-v1-261123.pdf#page=3" target="_blank" rel="noopener" aria-label="3페이지 가치관 분석 및 최종 진로 유형 PDF 열기"><div class="cf-report-paper" data-pdf-page="3"><canvas aria-hidden="true"></canvas><span class="cf-report-placeholder">PDF 3페이지 열기</span></div><div class="cf-report-caption"><span>03</span><strong>가치관 분석 및 최종 진로 유형</strong></div></a></div><div class="cf-report-gallery-footer"><p>흥미·적성·가치관 영역별 세부 점수, 주요 요인 및 경향성, 최종 진로 유형과 추천 직업을 확인할 수 있습니다.</p><div class="cf-pdf-actions"><a class="cf-program-btn" href="#report">결과지 보기</a><a class="cf-program-btn cf-program-outline" href="./assets/reports/cfinder-sample-high-v1-261123.pdf" download="C-Finder_샘플결과지_v1_261123.pdf">PDF 다운로드</a></div></div></section>
 <section id="research" class="cf-research cf-research-editorial" aria-labelledby="cf-research-title"><div class="cf-program-heading"><h2 id="cf-research-title">검사 개발 배경</h2></div><style>
 .school-links{grid-column:1/-1;margin-top:36px;text-align:left;word-break:keep-all}.school-links dl{display:grid;grid-template-columns:1fr 1fr;line-height:1.6}.school-links dt,.school-links dd{margin:0;padding:14px 0;border-bottom:1px solid #e3e8f1}.school-links dt{font-weight:650}
@media(max-width:700px){.school-links dl{display:block}.school-links dt{border:0;padding-bottom:0}.school-links dd{padding-top:4px}}
.cf-credit{background:white;border:1px solid #dfe5f5;border-radius:12px;box-shadow:0 3px 12px #1738730a;padding:20px 24px;word-break:keep-all;line-height:1.65}
.cf-credit{display:flex;align-items:center;gap:22px;margin:22px 0 36px;grid-column:1/-1;text-align:left}
.cf-credit>b{display:grid;place-items:center;height:52px;min-width:150px;color:#173e88;border-right:1px solid #dfe5f5;padding-right:22px}
.cf-credit small,.cf-target{display:block;width:fit-content;background:#eef3ff;color:#2557e6;border-radius:50px;padding:3px 11px;font-weight:700;margin-bottom:8px}
.cf-target{margin:14px 0;font-size:15px}
#research .cf-research-details br{display:initial}
@media(max-width:700px){.cf-credit{align-items:flex-start;flex-direction:column;gap:10px}.cf-credit>b{border:0;min-width:0;padding:0}}

#research .school-links{margin-top:clamp(40px,5vw,72px);padding:0;text-align:left}
#research .school-links dl{margin:18px 0 0;padding:0}
#research .school-links dt{color:#163976}
#research .school-links dd:last-child,#research .school-links dt:last-of-type{border:0}
</style><div class="cf-credit"><b><img src="https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261208-052452-1000022452-c7cac055.webp" alt="아주대학교" width="52" height="52" style="display:block;width:52px;height:52px;object-fit:contain"></b><div><small>공동개발</small><strong>아주대 심리학과 최윤영 교수님(측정평가연구센터)과 공동개발했습니다.</strong></div></div><style>
#research .cf-development-path{margin:clamp(38px,5vw,64px) 0 0;padding:0;text-align:left;word-break:keep-all}
#research .cf-development-path h3{font-size:var(--cf-sub-title,20px);font-weight:700;line-height:1.45;color:var(--cf-ink,#191919);margin:0 0 24px}
#research .cf-development-path .cf-research-timeline{margin:0;padding:0}
#research .cf-development-path .cf-research-timeline li{font-size:15px;line-height:1.5;overflow-wrap:break-word}
@media(max-width:540px){#research .cf-development-path{margin-top:36px}#research .cf-development-path .cf-research-timeline{grid-template-columns:minmax(0,1fr);gap:0}#research .cf-development-path .cf-research-timeline li{display:grid;grid-template-columns:14px minmax(0,1fr);align-items:start;text-align:left;gap:12px;padding:0 0 18px;font-size:14px}#research .cf-development-path .cf-research-timeline li:last-child{padding-bottom:0}#research .cf-development-path .cf-research-timeline li:before{left:6px;right:auto;top:6px;bottom:-6px;border-top:0;border-left:1px solid #b9c9e9}#research .cf-development-path .cf-research-timeline li:last-child:before{display:none}#research .cf-development-path .cf-research-timeline i{box-sizing:border-box;margin-top:3px}}
#research .cf-research-summary{margin:0 0 24px;text-align:left;word-break:keep-all}
#research .cf-research-summary h3{font-size:var(--cf-sub-title,20px);line-height:1.45;letter-spacing:-.025em;font-weight:700;margin:0 0 8px;color:var(--cf-ink,#191919)}
#research .cf-research-summary p{font-size:var(--cf-body,16px);margin:0;line-height:1.75;color:#242424}
#research .cf-research-data{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:clamp(18px,3vw,40px);align-items:stretch;text-align:left;word-break:keep-all}
#research .cf-research-sample{box-sizing:border-box;background:#f4f7ff;border-radius:12px;padding:clamp(22px,3vw,36px);display:flex;flex-direction:column;justify-content:center;min-width:0}
#research .cf-research-sample p{margin:0;color:#242424;font-size:var(--cf-body,16px);font-weight:650}
#research .cf-research-total{display:block;color:#1957ef;font-size:clamp(48px,5.5vw,68px);font-weight:750;line-height:1.15;letter-spacing:-.045em;font-variant-numeric:tabular-nums;margin:10px 0 24px}
#research .cf-research-total small{font-size:22px;margin-left:4px;font-weight:650}
#research .cf-sample-bar{height:12px;display:flex;overflow:hidden;border-radius:6px;background:#a8c5ff}
#research .cf-sample-bar span{width:50.314465%;background:#1957ef}
#research .cf-sample-labels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}
#research .cf-sample-labels div:last-child{text-align:right}
#research .cf-sample-labels strong{display:block;color:var(--cf-ink,#191919);font-size:22px;line-height:1.45;font-variant-numeric:tabular-nums}
#research .cf-sample-labels span{font-size:14px;color:#242424;display:inline-flex;align-items:center;gap:6px}
#research .cf-sample-labels span:before{content:'';width:9px;height:9px;flex:none;border-radius:2px;background:#1957ef}
#research .cf-sample-labels div:last-child span:before{background:#a8c5ff}
#research .cf-research-methods{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 30px}
#research .cf-research-methods article{border:0;border-radius:0;padding:0;background:transparent;min-width:0}
#research .cf-research-methods h3{font-size:var(--cf-sub-title,20px);line-height:1.45;font-weight:700;color:var(--cf-ink,#191919);letter-spacing:-.025em;margin:0 0 8px}
#research .cf-research-methods p{font-size:var(--cf-body,16px);line-height:1.75;color:#242424;margin:0;overflow-wrap:break-word}
@media(max-width:850px){#research .cf-research-data{grid-template-columns:minmax(0,1fr);gap:22px}}
@media(max-width:540px){#research .cf-research-sample{padding:22px 18px}#research .cf-research-methods{grid-template-columns:minmax(0,1fr);gap:20px}}
</style><div class="cf-research-summary"><h3>검사 시간은 짧게, 개발 과정은 체계적으로.</h3><p>C-Finder는 진로 이론과 선행연구, 현직 진로교사의 의견, 중·고등학생 대상 예비검사 및 통계 분석을 바탕으로 개발되었습니다.</p></div><div class="cf-research-data"><div class="cf-research-sample"><p>중·고등학생 대상 예비검사</p><strong class="cf-research-total">795<small>명</small></strong><div class="cf-sample-bar" aria-hidden="true"><span></span></div><div class="cf-sample-labels"><div><span>중학생</span><strong>400명</strong></div><div><span>고등학생</span><strong>395명</strong></div></div></div><div class="cf-research-methods"><article><h3>Holland RIASEC 이론</h3><p>홀랜드의 성격유형 이론과 선행연구를 바탕으로 흥미·적성·가치관을 통합 분석합니다.</p></article><article><h3>현직 진로교사 FGI</h3><p>하위 요인 및 문항 타당성, 용어 적합성, 적용 용이성 검토</p></article><article><h3>학교급별 맞춤 문항 개발</h3><p>중학생·고등학생의 어휘 수준 및 난이도 차이 반영</p></article><article><h3>통계적 문항 분석</h3><p>기술통계, 난이도, 변별도, 내적 신뢰도 분석을 통한 최종 문항 선정</p></article></div></div><div class="cf-development-path"><h3>검사 개발 과정</h3><ol class="cf-research-timeline" aria-label="검사 개발 과정"><li><i aria-hidden="true"></i><span>이론 설계</span></li><li><i aria-hidden="true"></i><span>예비조사 및 통계 분석</span></li><li><i aria-hidden="true"></i><span>현장 교사 자문</span></li><li><i aria-hidden="true"></i><span>검사 및 결과지 구성</span></li></ol></div><div class="school-links"><h3>학교와 함께하는 진로교육</h3><p>사자가온다(주)는 학교와 업무협약(MOU)을 맺고 학교별 교육 목표에 맞춰 진로교육을 운영합니다.</p><dl><dt>서울대학교사범대학부설초등학교</dt><dd>디지털 기반 진로교육</dd><dt>석문중학교</dt><dd>청소년 진로 탐색과 기업가정신 교육</dd><dt>동국대학교사범대학부속홍제중학교</dt><dd>AI 기반 진로·진학 교육</dd><dt>인항고등학교</dt><dd>진로 탐색과 지속가능발전목표 연계 교육</dd><dt>대광고등학교</dt><dd>기업가정신 교육</dd></dl></div></section>
 <section id="cf-field-use" class="cf-field-use" aria-labelledby="cf-field-use-title"><style>
.cf-editorial .cf-field-use{width:100%;word-break:keep-all;overflow-wrap:break-word}
#cf-field-use .cf-field-heading{text-align:left;margin-bottom:24px}
#cf-field-use h2{font-size:var(--cf-section-title,28px);line-height:1.38;letter-spacing:-.035em;color:var(--cf-ink,#191919);margin:0 0 12px;font-weight:730}
#cf-field-use .cf-field-heading p{font-size:var(--cf-body,16px);line-height:1.75;color:#242424;margin:0}
#cf-field-use .cf-field-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(12px,1.5vw,20px)}
#cf-field-use article{box-sizing:border-box;display:grid;grid-template-columns:1fr;align-content:start;min-width:0;background:#f4f7ff;border:0;border-radius:12px;padding:clamp(18px,2.2vw,28px);text-align:left}
#cf-field-use .cf-field-icon{display:grid;place-items:center;width:44px;height:44px;background:white;border-radius:10px;color:#1957ef;margin-bottom:16px}
#cf-field-use .cf-field-icon svg{width:26px;height:26px}
#cf-field-use article h3{font-size:var(--cf-sub-title,20px);font-weight:700;line-height:1.45;color:var(--cf-ink,#191919);margin:0 0 8px}
#cf-field-use article strong{font-size:var(--cf-body,16px);line-height:1.5;color:#1957ef;margin-bottom:8px;font-weight:650}
#cf-field-use article p{font-size:var(--cf-body,16px);line-height:1.75;color:#242424;margin:0}
@media(max-width:850px){#cf-field-use article{padding:18px}}
@media(max-width:700px){#cf-field-use .cf-field-heading{margin-bottom:18px}#cf-field-use .cf-field-grid{grid-template-columns:minmax(0,1fr);gap:10px}#cf-field-use article{grid-template-columns:44px minmax(0,1fr);column-gap:14px;row-gap:5px}#cf-field-use .cf-field-icon{grid-row:1/4;margin:0}#cf-field-use article h3,#cf-field-use article strong{margin:0}}
</style><div class="cf-field-heading"><h2 id="cf-field-use-title">학생의 자기 이해부터 교사의 진로상담까지.</h2><p>C-Finder는 학생 스스로 자신의 진로 특성을 이해하고, 교사가 학생별 진로상담 및 진로교육을 진행할 수 있도록 지원합니다.</p></div><div class="cf-field-grid"><article><div class="cf-field-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg></div><h3>학생</h3><strong>자기주도적 진로 탐색</strong><p>흥미·적성·가치관과 직업 선호 경향을 확인하고 스스로 진로 방향을 탐색합니다.</p></article><article><div class="cf-field-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M6 8h12M6 12h8"/></svg></div><h3>진로교사</h3><strong>개인별 진로상담</strong><p>짧은 시간 내에 학생의 핵심 진로 정보를 파악하고 개인별 진로상담의 기초자료로 활용합니다.</p></article><article><div class="cf-field-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m2 10 10-7 10 7M4 9v12h16V9M9 21v-6h6v6"/><path d="M9 10h6"/></svg></div><h3>학교 및 교육기관</h3><strong>심층 상담 및 진로교육 연계</strong><p>추가 탐색과 지원이 필요한 영역을 파악하고 후속 교육을 계획하는 데 활용합니다.</p></article></div></section>
 <section id="guide" class="cf-use-guide" aria-labelledby="lab-process-title"><h2 id="lab-process-title">검사 이용 방법</h2><ol class="cf-use-steps"><li><span>01</span><div><h3>도입 문의</h3><p>대상 학교급, 참여 인원, 희망 일정 확인</p></div></li><li><span>02</span><div><h3>운영 협의</h3><p>검사 참여 방법 및 결과 활용 범위 안내</p></div></li><li><span>03</span><div><h3>진단검사</h3><p>학교급별 맞춤 검사 진행 · 10분 이내</p></div></li><li><span>04</span><div><h3>결과지 제공</h3><p>개인별 진로 프로파일 확인</p></div></li></ol><a class="cf-guide-link" href="./about/?intent=assessment#contact">검사 도입 문의</a></section>
 <section class="cf-purchase" aria-labelledby="lab-cta-title"><div class="cf-purchase-main"><h2 id="lab-cta-title">검사 구매 및 도입 안내</h2><div class="cf-purchase-price"><strong>3,000원</strong><span>학생 1인당</span></div><p>검사 및 개인별 결과지 제공</p><a class="cf-program-btn" href="./about/?intent=assessment#contact">검사 구매 및 도입 문의</a></div><dl class="cf-purchase-specs"><div><dt>대상</dt><dd>중학생 · 고등학생</dd></div><div><dt>검사 시간</dt><dd>10분 이내</dd></div><div><dt>검사 구성</dt><dd>학교급별 맞춤 문항</dd></div><div><dt>제공 결과</dt><dd>흥미·적성·가치관 분석 및 진로 유형</dd></div></dl></section>
 <section id="faq" class="lab-faq" aria-labelledby="lab-faq-title">
   <div class="lab-faq-intro"><h2 id="lab-faq-title" class="lab-section-heading">자주 묻는 질문</h2><a href="./about/?intent=assessment#contact">검사 도입 문의</a></div>
   <div class="lab-faq-list">
<details><summary>누가 검사할 수 있나요?</summary><div class="lab-faq-answer"><p>C-Finder는 중학생과 고등학생을 대상으로 합니다. 중등용과 고등용은 학교급에 맞는 문항으로 구성되어 있으며, 검사 결과는 중학교의 직업 탐색이나 고등학교의 계열 선택을 위한 참고 자료로 활용할 수 있습니다.</p></div></details>
<details><summary>검사 시간은 얼마나 걸리나요?</summary><div class="lab-faq-answer"><p>C-Finder 검사는 10분 이내에 마칠 수 있습니다. 학교에서 단체로 진행할 경우, 검사 시간과 별도로 참여 방법을 안내하고 검사 후 결과를 읽어 보는 시간을 마련할 수 있습니다.</p></div></details>
<details><summary>어떤 내용을 검사하나요?</summary><div class="lab-faq-answer"><p>좋아하는 활동과 관심 분야를 보는 흥미, 잘한다고 느끼는 영역을 살펴보는 적성, 직업을 선택할 때 중요하게 여기는 기준인 가치관을 함께 분석합니다. 세 영역의 구성은 <a href="#overview">검사 소개</a>에서 확인할 수 있습니다.</p></div></details>
<details><summary>어떤 결과지를 받나요?</summary><div class="lab-faq-answer"><p>개인별 결과지에는 흥미·적성·가치관의 세부 점수와 주요 요인, 최종 진로 유형 및 추천 직업이 담깁니다. <a href="#results-preview">결과지 예시</a>에서 각 영역이 어떻게 표시되고 최종 유형으로 어떻게 이어지는지 확인할 수 있습니다.</p></div></details>
<details><summary>검사 비용은 얼마인가요?</summary><div class="lab-faq-answer"><p>검사 비용은 학생 1인당 3,000원이며, 검사와 학생별 결과지 제공이 포함됩니다. 학교나 기관에서 단체 검사를 계획 중이라면 <a href="./about/?intent=assessment#contact">도입 문의</a>에서 참여 인원과 희망 일정을 알려주세요.</p></div></details>
<details><summary>학교나 개인은 어떻게 신청하나요?</summary><div class="lab-faq-answer"><p>학교나 기관은 대상 학교급, 참여 인원, 희망 일정을 적어 문의해 주세요. 개인 이용을 원하시면 학생의 학교급과 이용 목적을 남겨주세요. 문의는 <a href="./about/#contact">도입 문의</a>에서 작성할 수 있습니다.</p></div></details>
</div>
 </section>
 </div>`;
}
export function selectHomeDomain() {}
export function handleHomeTabKey() {}
