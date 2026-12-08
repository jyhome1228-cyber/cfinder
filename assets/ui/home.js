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
   <div class="lab-hero-actions"><a class="btn btn-primary lab-main-cta" href="./about/#contact">도입 문의</a><a class="btn btn-outline cf-hero-secondary" href="#report">결과지 보기</a></div><dl class="cf-hero-facts"><div><dt>검사 대상</dt><dd>중·고등학생</dd></div><div><dt>검사 시간</dt><dd>10분 이내</dd></div><div><dt>검사 및 결과지</dt><dd>3,000원 <small>/ 학생 1인</small></dd></div></dl>
 </section>
 <nav class="cf-quick-paths" aria-label="주요 이용 안내"><a href="#types"><strong>진로 유형</strong><span>RIASEC 6가지 기본 유형</span></a><a href="#results-preview"><strong>결과지 예시</strong><span>실제 고등학생용 결과지</span></a><a href="./about/#guide"><strong>학교·기관 도입</strong><span>검사 이용 방법 및 문의</span></a></nav>
 <section id="overview" class="cf-discovery cf-official-overview" aria-labelledby="cf-discovery-title"><div class="cf-official-copy"><h2 id="cf-discovery-title" class="lab-section-heading">흥미·적성·가치관 통합 검사</h2><strong class="cf-target">검사 대상 · 중학생 및 고등학생</strong><p>C-Finder는 홀랜드의 성격유형(RIASEC) 이론을 바탕으로 진로 탐색의 핵심인 흥미, 적성, 가치관을 하나의 검사로 통합하여 나만의 진로 프로파일을 제시하는 단축형 진로검사입니다.</p><p>10분 이내의 간편한 검사를 통해 자신의 진로 특성을 파악하고, RIASEC 유형과 세부 분석 결과를 바탕으로 나만의 진로 방향을 탐색할 수 있습니다.</p></div><div class="cf-analysis cf-analysis-integrated" aria-label="흥미 27개, 적성 13개, 가치관 9개 하위 요인을 통합하여 개인별 진로 프로파일 제공"><div class="cf-integration-visual" aria-hidden="true"><svg class="cf-integration-diagram" viewBox="0 0 480 360" xmlns="http://www.w3.org/2000/svg"><circle cx="240" cy="176" r="158" fill="none" stroke="#E4ECFB" stroke-width="1" stroke-dasharray="4 7"/><circle cx="174" cy="125" r="99" fill="#E6EFFF" stroke="#B7CDF9" stroke-width="1.5"/><circle cx="306" cy="125" r="99" fill="#D2E3FF" fill-opacity=".86" stroke="#A8C4FA" stroke-width="1.5"/><circle cx="240" cy="239" r="99" fill="#BBD3FF" fill-opacity=".74" stroke="#9DBCF6" stroke-width="1.5"/><g fill="#1749CF" text-anchor="middle" font-size="24" font-weight="700"><text x="142" y="108">흥미</text><text x="338" y="108">적성</text><text x="240" y="284">가치관</text></g><g fill="#315AAB" text-anchor="middle" font-size="15" font-weight="500"><text x="142" y="132">27개 요인</text><text x="338" y="132">13개 요인</text><text x="240" y="308">9개 요인</text></g><circle cx="240" cy="167" r="61" fill="#1957EF" stroke="white" stroke-width="4"/><g fill="white" text-anchor="middle"><text x="240" y="160" font-size="21" font-weight="750">C-Finder</text><text x="240" y="185" font-size="16" font-weight="550">통합 분석</text></g></svg></div><div class="cf-integration-copy"><div class="cf-integration-domains"><article><div class="cf-integration-label"><h3>흥미</h3></div><p>개인이 선호하거나 관심을 가지는 활동 및 직업 영역</p><div class="cf-integration-count"><strong>27</strong><span>개 하위 요인</span></div></article><article><div class="cf-integration-label"><h3>적성</h3></div><p>자신이 잘한다고 생각하거나 능력을 발휘할 수 있는 영역</p><div class="cf-integration-count"><strong>13</strong><span>개 하위 요인</span></div></article><article><div class="cf-integration-label"><h3>가치관</h3></div><p>개인의 직업 선택과 행동을 결정하는 신념과 기준</p><div class="cf-integration-count"><strong>9</strong><span>개 하위 요인</span></div></article></div><div class="cf-integration-result"><strong>개인별 진로 프로파일</strong><span><b>49개</b> 하위 요인</span></div></div></div><div class="cf-official-features" aria-label="C-Finder 주요 특징"><article><h3>학교급별 맞춤 검사</h3><p>중학생·고등학생별 맞춤 문항 구성</p></article><article><h3>10분 이내</h3><p>단축형(Short-form) 진로검사</p></article><article><h3>개인별 진로 프로파일</h3><p>흥미·적성·가치관 통합 분석</p></article><article><h3>최종 진로 유형</h3><p>RIASEC 유형 및 추천 직업 안내</p></article></div></section>
 <section id="types" class="lab-types" aria-labelledby="lab-types-title">
   <div class="lab-section-headline"><div><h2 id="lab-types-title" class="lab-section-heading">6가지 진로 유형</h2><p>Holland RIASEC 6가지 기본 유형</p></div><a href="#report">결과지 보기</a></div>
   <div class="lab-type-grid cf-character-gallery">${TYPES.map(typeCard).join('')}</div>
   ${typeDialog()}
 <section class="cf-combination cf-combination-editorial" aria-labelledby="cf-combination-title"><h3 id="cf-combination-title">최종 진로 유형</h3><p>C-Finder는 흥미·적성·가치관을 종합적으로 분석하여 RIASEC 6가지 유형별 점수를 산출합니다. 이 중 가장 높은 점수를 받은 두 가지 유형을 순서대로 조합하여 개인의 진로 특성을 나타내는 최종 진로 유형을 제공합니다.</p><div class="cf-pair-layout"><div class="cf-pair-visual" aria-label="고등학생용 샘플 결과지: 1순위 E 진취형 138점과 2순위 S 사회형 127점"><div class="cf-pair-item"><span class="cf-pair-art" aria-hidden="true"><img src="https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261124-024620-ca5705ec-2d8b-4299-baa2-360420d168e1-37f02b9f.webp" alt="" width="320" height="320" loading="lazy" decoding="async"><span class="cf-pair-fallback">E</span></span><span class="cf-pair-rank">1순위</span><strong>진취형</strong><span class="cf-pair-score">138점</span></div><span class="cf-pair-plus" aria-hidden="true">+</span><div class="cf-pair-item"><span class="cf-pair-art" aria-hidden="true"><img src="https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261124-024620-a26a0c82-950d-4b52-98c6-d2e180745b62-b9b060b7.webp" alt="" width="320" height="320" loading="lazy" decoding="async"><span class="cf-pair-fallback">S</span></span><span class="cf-pair-rank">2순위</span><strong>사회형</strong><span class="cf-pair-score">127점</span></div></div><div class="cf-pair-outcome"><span class="cf-pair-sample">고등학생용 결과지 예시</span><div class="cf-pair-code">ES</div><strong>설득하는 조력가</strong><p>다른 사람을 설득하고 이끌어 함께 목표를 달성하고 돕는 사람</p></div></div></section>
 </section>
 <section id="results-preview" class="lab-result-section cf-pdf-summary" aria-labelledby="lab-result-title"><div class="lab-section-headline"><div><h2 id="lab-result-title" class="lab-section-heading">실제 결과지 예시</h2><p>고등학생용 종합 분석 보고서 · 개인 식별정보 익명화</p></div></div><div class="cf-report-gallery" data-pdf-source="./assets/reports/cfinder-sample-high-v1-261123.pdf"><a class="cf-report-sheet" href="./assets/reports/cfinder-sample-high-v1-261123.pdf#page=1" target="_blank" rel="noopener" aria-label="1페이지 통합 진로 프로파일 및 흥미 분석 PDF 열기"><div class="cf-report-paper" data-pdf-page="1"><canvas aria-hidden="true"></canvas><span class="cf-report-placeholder">PDF 1페이지 열기</span></div><div class="cf-report-caption"><span>01</span><strong>통합 진로 프로파일 및 흥미 분석</strong></div></a><a class="cf-report-sheet" href="./assets/reports/cfinder-sample-high-v1-261123.pdf#page=2" target="_blank" rel="noopener" aria-label="2페이지 최상위 흥미 분야 및 적성 분석 PDF 열기"><div class="cf-report-paper" data-pdf-page="2"><canvas aria-hidden="true"></canvas><span class="cf-report-placeholder">PDF 2페이지 열기</span></div><div class="cf-report-caption"><span>02</span><strong>최상위 흥미 분야 및 적성 분석</strong></div></a><a class="cf-report-sheet" href="./assets/reports/cfinder-sample-high-v1-261123.pdf#page=3" target="_blank" rel="noopener" aria-label="3페이지 가치관 분석 및 최종 진로 유형 PDF 열기"><div class="cf-report-paper" data-pdf-page="3"><canvas aria-hidden="true"></canvas><span class="cf-report-placeholder">PDF 3페이지 열기</span></div><div class="cf-report-caption"><span>03</span><strong>가치관 분석 및 최종 진로 유형</strong></div></a></div><div class="cf-report-gallery-footer"><p>흥미·적성·가치관 영역별 세부 점수, 주요 요인 및 경향성, 최종 진로 유형과 추천 직업을 확인할 수 있습니다.</p><div class="cf-pdf-actions"><a class="cf-program-btn" href="#report">결과지 보기</a><a class="cf-program-btn cf-program-outline" href="./assets/reports/cfinder-sample-high-v1-261123.pdf" download="C-Finder_샘플결과지_v1_261123.pdf">PDF 다운로드</a></div></div></section>
 <section id="research" class="cf-research cf-research-editorial" aria-labelledby="cf-research-title"><div class="cf-program-heading"><h2 id="cf-research-title">검사 개발 배경</h2><p>사자가온다(주)는 대학 심리학 연구팀과 함께 학생을 위한 진로검사를 개발했습니다.</p></div><style>
.cf-credit,.cf-options>div{background:white;border:1px solid #dfe5f5;border-radius:12px;box-shadow:0 3px 12px #1738730a;padding:20px 24px;word-break:keep-all;line-height:1.65}
.cf-credit{display:flex;align-items:center;gap:22px;margin:22px 0 36px;grid-column:1/-1;text-align:left}
.cf-credit>b{display:grid;place-items:center;height:52px;min-width:150px;color:#173e88;border-right:1px solid #dfe5f5;padding-right:22px}
.cf-credit small,.cf-target{display:block;width:fit-content;background:#eef3ff;color:#2557e6;border-radius:50px;padding:3px 11px;font-weight:700;margin-bottom:8px}
.cf-target{margin:14px 0;font-size:15px}
.cf-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:22px;text-align:left}
.cf-options>div{--tone:#345fae;border-top:4px solid var(--tone)}
.cf-options>div+div{--tone:#bf3939}
.cf-options b,.cf-options a{color:var(--tone)}
.cf-options h4{font-size:20px;margin:10px 0}
.cf-options a{display:inline-block;margin-top:16px;text-decoration:underline}
#research .cf-research-details br{display:initial}
@media(max-width:700px){.cf-credit{align-items:flex-start;flex-direction:column;gap:10px}.cf-credit>b{border:0;min-width:0;padding:0}.cf-options{grid-template-columns:1fr}}
</style><div class="cf-credit"><b>아주대학교</b><div><small>공동개발</small><strong>아주대 심리학과 최윤영 교수님(측정평가연구센터)과 공동개발했습니다.</strong></div></div><div class="cf-research-story"><div class="cf-research-visual" aria-hidden="true"><svg viewBox="0 0 400 310" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="200" cy="155" r="115" stroke="#B4C9F3" stroke-dasharray="3 7"/><path d="M200 49 292 102 292 208 200 261 108 208 108 102Z" fill="#E4EDFF" stroke="#ABC5FA" stroke-width="1.5"/><path d="M200 49 200 261M108 102l184 106M292 102 108 208" stroke="#A5BFF0"/><circle cx="200" cy="155" r="60" fill="#1957EF"/><g stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M182 125h36v60h-36zM190 137h20M190 147h20M190 157h13M190 167h20"/></g><g fill="#1957EF"><circle cx="200" cy="49" r="10"/><circle cx="292" cy="208" r="10"/><circle cx="108" cy="208" r="10"/></g><g fill="#1957EF" font-size="17" font-weight="700" text-anchor="middle"><text x="200" y="24">이론</text><text x="327" y="229">측정</text><text x="73" y="229">현장</text></g></svg></div><div class="cf-research-details"><article><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="22"/><path d="M32 10v44M10 32h44M16 16l32 32M16 48l32-32"/><circle cx="32" cy="32" r="8" fill="white"/></svg><div><h3>Holland RIASEC 이론</h3><p>홀랜드의 성격유형(RIASEC) 이론을 바탕으로 흥미·적성·가치관을 통합 분석합니다.</p></div></article><article><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 51h40M16 45V29h8v16m6 0V19h8v26m6 0V11h8v34"/><path d="m13 20 10-7 9 2 16-9"/></svg><div><h3>예비조사와 통계 분석</h3><p>예비조사 결과를 측정평가 전문가와 함께 분석해 문항을 검토하고,<br>핵심 정보를 살펴볼 수 있는 단축형 검사로 구성했습니다.</p></div></article><article><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 18h48v30H8zM24 56h16M32 48v8M16 26h20M16 34h32"/><circle cx="46" cy="25" r="2"/></svg><div><h3>진로교사의 검토</h3><p>전국 진로진학교사 30명의 자문을 받아<br>학생들이 이해하기 쉬운 문항과 결과지로 다듬었습니다.</p></div></article></div></div><ol class="cf-research-timeline" aria-label="검사 개발 과정"><li><i aria-hidden="true"></i><span>이론 설계</span></li><li><i aria-hidden="true"></i><span>예비조사 및 통계 분석</span></li><li><i aria-hidden="true"></i><span>현장 교사 자문</span></li><li><i aria-hidden="true"></i><span>검사 및 결과지 구성</span></li></ol></section>
 <section id="programs" class="cf-programs cf-programs-editorial" aria-labelledby="cf-programs-title"><div class="cf-program-heading"><h2 id="cf-programs-title">연계 진로교육 프로그램</h2><p>C-Finder 진단검사 결과 해석 강의 및 연계 교육프로그램 운영이 가능합니다.</p></div><ol class="cf-education-flow" aria-label="진로교육 연계 과정"><li><div class="cf-education-icon"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="16" y="8" width="32" height="48" rx="3"/><path d="M24 20h16M24 28h16M24 36h10m-10 8h16"/></svg></div><strong>진단검사</strong><p>개인별 진로 프로파일 제공</p></li><li><div class="cf-education-icon"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 12h44v32H35l-12 9v-9H10z"/><path d="M18 22h28M18 30h19"/></svg></div><strong>결과 해석</strong><p>검사 결과 해석 및 자기 이해 활동</p></li><li><div class="cf-education-icon"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="11" y="16" width="28" height="39" rx="4" transform="rotate(-13 25 35)"/><rect x="27" y="9" width="28" height="39" rx="4" fill="white"/><path d="M34 19h14M34 27h14M34 35h9"/></svg></div><strong>직업·학과 탐색</strong><p>AI직업카드·AI학과카드 활용</p></li><li><div class="cf-education-icon"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="20" cy="20" r="8"/><circle cx="45" cy="20" r="8"/><path d="M6 48c0-12 6-18 14-18s14 6 14 18M31 48c0-12 6-18 14-18s13 6 13 18M6 48h52"/></svg></div><strong>진로·진학 멘토링</strong><p>개인별 진로 특성을 고려한 맞춤형 탐색 및 피드백</p></li></ol><div class="cf-education-tools"><article><div class="cf-tool-illustration"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="10" y="22" width="44" height="30" rx="4"/><path d="M23 22v-8h18v8M10 34h44M28 34v6h8v-6"/></svg></div><div><h3>AI직업카드</h3><p>검사 결과를 활용한 직업 탐색</p></div></article><article><div class="cf-tool-illustration"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 23 27-13 27 13-27 13zM17 30v17c9 7 21 7 30 0V30M56 25v18"/></svg></div><div><h3>AI학과카드</h3><p>흥미·적성·가치관을 활용한 학과 탐색</p></div></article></div><div class="cf-camp-editorial"><h3>우리 학교에 맞는 진로캠프를 골라보세요</h3><p>C-Finder 진단 결과를 중학교의 직업 탐색과 고등학교의 계열 선택에 활용합니다.</p><div class="cf-options"><div><b>중등 · MY A.I 진로캠프</b><h4>AI를 쓰는 법을 배우며, 나를 알아가는 진로캠프</h4>중1~3 · 학급 단위 · 6차시(3차시 압축 가능)<p>검사로 나의 진로 유형을 확인하고 AI로 미래 직업을 탐색합니다. 진로 로드맵과 10년 후의 모습을 발표하고 AI 윤리 선언을 작성합니다.</p>활용 교구 · 중등용 검사, AI직업카드(108개 직업), 활동지<br><a href="./about/#contact">중학교 캠프 운영 문의</a></div><div><b>고등 · 대입은 전략이다</b><h4>SKY 멘토와 함께 짜는 나만의 대입 전략</h4>고1~2 · 학급별 계열 멘토링 · 3차시(140분)<p>검사 결과로 관심 계열을 확인하고 SKY·KAIST 멘토와 진학 로드맵을 설계합니다. 고교학점제와 연계한 탐구 주제를 정하고 3개월 실천 목록을 작성합니다.</p>활용 교구 · 고등용 검사, AI학과카드(7개 계열 105개 학과), 4쪽 활동지<br><a href="./about/#contact">고등학교 캠프 운영 문의</a></div></div></div><div class="cf-program-contact"><a class="cf-program-btn" href="./about/#contact">프로그램 도입 문의</a></div></section>
 <section id="guide" class="cf-use-guide" aria-labelledby="lab-process-title"><h2 id="lab-process-title">검사 이용 방법</h2><ol class="cf-use-steps"><li><span>01</span><div><h3>도입 문의</h3><p>대상 학교급, 참여 인원, 희망 일정 확인</p></div></li><li><span>02</span><div><h3>운영 협의</h3><p>검사 참여 방법 및 결과 활용 범위 안내</p></div></li><li><span>03</span><div><h3>진단검사</h3><p>학교급별 맞춤 검사 진행 · 10분 이내</p></div></li><li><span>04</span><div><h3>결과지 제공</h3><p>개인별 진로 프로파일 확인</p></div></li></ol><a class="cf-guide-link" href="./about/#contact">도입 문의</a></section>
 <section class="cf-purchase" aria-labelledby="lab-cta-title"><div class="cf-purchase-main"><h2 id="lab-cta-title">검사 구매 및 도입 문의</h2><div class="cf-purchase-price"><strong>3,000원</strong><span>학생 1인당</span></div><p>검사 및 개인별 결과지 제공</p><a class="cf-program-btn" href="./about/#contact">도입 문의</a></div><dl class="cf-purchase-specs"><div><dt>대상</dt><dd>중학생 · 고등학생</dd></div><div><dt>검사 시간</dt><dd>10분 이내</dd></div><div><dt>검사 구성</dt><dd>학교급별 맞춤 문항</dd></div><div><dt>제공 결과</dt><dd>흥미·적성·가치관 분석 및 진로 유형</dd></div></dl></section>
 <section id="faq" class="lab-faq" aria-labelledby="lab-faq-title">
   <div class="lab-faq-intro"><h2 id="lab-faq-title" class="lab-section-heading">자주 묻는 질문</h2><a href="./about/#contact">도입 문의</a></div>
   <div class="lab-faq-list">
<details><summary>누가 검사할 수 있나요?</summary><div class="lab-faq-answer"><p>중학생과 고등학생이 대상입니다. 학교급에 맞는 문항으로 구성되어 있습니다.</p></div></details>
<details><summary>검사 시간은 얼마나 걸리나요?</summary><div class="lab-faq-answer"><p>10분 이내의 단축형 진로검사입니다.</p></div></details>
<details><summary>어떤 내용을 검사하나요?</summary><div class="lab-faq-answer"><p>흥미·적성·가치관을 통합 분석합니다. <a href="#overview">검사 소개</a>에서 자세한 내용을 확인할 수 있습니다.</p></div></details>
<details><summary>어떤 결과지를 받나요?</summary><div class="lab-faq-answer"><p>개인별 진로 프로파일, 영역별 세부 분석, 최종 진로 유형 및 추천 직업을 제공합니다. <a href="#results-preview">결과지 보기</a></p></div></details>
<details><summary>검사 비용은 얼마인가요?</summary><div class="lab-faq-answer"><p>학생 1인당 3,000원이며 검사 및 결과지가 포함됩니다.</p></div></details>
<details><summary>학교나 개인은 어떻게 신청하나요?</summary><div class="lab-faq-answer"><p>학교·기관 도입 및 개인 이용 방법은 <a href="./about/#contact">도입 문의</a>를 통해 확인할 수 있습니다.</p></div></details>
</div>
 </section>
 </div>`;
}
export function selectHomeDomain() {}
export function handleHomeTabKey() {}
