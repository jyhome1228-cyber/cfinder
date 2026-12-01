import { SAMPLE_REPORT } from './sample-report.js';
import { letterArt } from './letter-art.js';
import { escapeHtml as e } from './html.js';
// Verified against C-Finder 홍보페이지 기획서.docx, S4:
// 6 basic Holland categories and the intended clickable type introduction.
// Exact 6-category descriptive sentences are in C-finder_결과지 데이터.xlsx,
// which is not available in the current source workspace. Never invent them.
export const TYPES = Object.freeze([
  {code:'R',name:'현실형'},
  {code:'I',name:'탐구형'},
  {code:'A',name:'예술형'},
  {code:'S',name:'사회형'},
  {code:'E',name:'진취형'},
  {code:'C',name:'관습형'}
]);
function typeCard(type) {
  return `<button class="lab-type cf-type-trigger" type="button" data-action="open-riasec" data-type="${type.code}" aria-haspopup="dialog" aria-controls="cf-riasec-dialog" aria-label="${e(type.name)} 유형 소개 보기">
    <span class="lab-type-art">${letterArt(type.code)}</span><span class="lab-type-info"><span>RIASEC ${type.code}</span><strong class="cf-type-card-name">${e(type.name)}</strong><span class="cf-type-card-description">유형 소개 보기</span></span><span class="cf-type-card-more" aria-hidden="true">+</span>
  </button>`;
}
function typeDialog() {
  return `<dialog id="cf-riasec-dialog" class="cf-riasec-dialog" aria-labelledby="cf-riasec-title" aria-describedby="cf-riasec-description">
    <div class="cf-riasec-modal">
      <div class="cf-riasec-modal-bar"><span>HOLLAND RIASEC · 6유형</span><button type="button" data-action="close-riasec" class="cf-riasec-close" aria-label="유형 소개 닫기">×</button></div>
      <div class="cf-riasec-modal-top"><div class="cf-riasec-modal-art" data-riasec-art aria-hidden="true"></div><div class="cf-riasec-modal-heading"><span data-riasec-focus></span><h2 id="cf-riasec-title"></h2><p id="cf-riasec-description">C-Finder는 Holland 직업흥미 이론(RIASEC 6유형)에 기반합니다.</p></div></div>
      
      <div class="cf-riasec-type-index" aria-label="RIASEC 여섯 유형">${TYPES.map(type=>`<button type="button" data-action="switch-riasec" data-type="${type.code}" aria-label="${e(type.name)} 유형 보기"><span>${type.code}</span> ${e(type.name)}</button>`).join('')}</div>
      <div class="cf-riasec-modal-foot"><button type="button" data-action="close-riasec" class="cf-riasec-dismiss">닫기</button></div>
    </div>
  </dialog>`;
}
function riasecRows() {
 return SAMPLE_REPORT.riasec.map(([code,score,name])=>`<div class="lab-riasec-row"><span>${code} <small>${e(name)}</small></span><strong>${score}</strong></div>`).join('');
}
export function renderHome() {
 return `<div class="lab-home cf-editorial">
 <section class="lab-hero" aria-labelledby="page-heading">
   <div class="lab-hero-main">
     <p class="cf-hero-kicker">중·고등학생용 통합 진로검사</p><h1 id="page-heading" tabindex="-1">나를 발견하고,<br><span>나의 길을 찾다.</span></h1>
     <p class="lab-hero-description">흥미·적성·가치관을 하나로. 10분 이내에 나만의 진로 프로파일을 확인하세요.</p>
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
   <div class="lab-hero-actions"><a class="btn btn-primary lab-main-cta" href="./about/#contact">검사 구매 및 도입 문의</a><a class="btn btn-outline cf-hero-secondary" href="#report">결과지 예시 보기</a></div><dl class="cf-hero-facts"><div><dt>검사 대상</dt><dd>중·고등학생</dd></div><div><dt>검사 시간</dt><dd>10분 이내</dd></div><div><dt>검사 및 결과지</dt><dd>3,000원 <small>/ 학생 1인</small></dd></div></dl>
 </section>

 <section id="overview" class="cf-discovery" aria-labelledby="cf-discovery-title"><h2 id="cf-discovery-title" class="lab-section-heading">나를 발견하는 세 가지 단서</h2><p>좋아하는 일, 잘할 수 있다고 느끼는 일, 중요하게 생각하는 가치를 함께 살펴보세요.</p><div class="cf-discovery-grid"><article><span>INTEREST</span><h3>흥미</h3><p>어떤 활동을 할 때 즐겁고 더 알아보고 싶은지 살펴봐요.</p></article><article><span>APTITUDE</span><h3>적성</h3><p>내가 자신감을 느끼는 활동과 스스로 생각하는 강점을 찾아봐요.</p></article><article><span>VALUES</span><h3>가치관</h3><p>미래의 일과 생활에서 무엇을 중요하게 생각하는지 알아봐요.</p></article></div></section>
 <section id="types" class="lab-types" aria-labelledby="lab-types-title">
   <div class="lab-section-headline"><div><h2 id="lab-types-title" class="lab-section-heading">진로 유형 살펴보기</h2><p>Holland RIASEC 6가지 기본 유형</p></div><a href="#report">유형 결과 예시 →</a></div>
   <div class="lab-type-grid">${TYPES.map(typeCard).join('')}</div>
   ${typeDialog()}
 </section>
 <section id="results-preview" class="lab-result-section" aria-labelledby="lab-result-title">
   <div class="lab-section-headline"><div><h2 id="lab-result-title" class="lab-section-heading">결과 화면 예시</h2><p>고등학생용 샘플 보고서</p></div><a href="#report">상세 결과 보기 →</a></div>
   <div class="lab-result-card">
     <div class="lab-result-profile"><div class="cf-result-letters">${letterArt('E', 'result')}${letterArt('S', 'result')}</div><span class="lab-type-badge">ES</span><h3>설득하는 조력가</h3><p>${e(SAMPLE_REPORT.typeDescription)}</p><div class="lab-result-description"><strong>추천 직업</strong><span>여행기획자 · 연예인 매니저 · 캐스팅디렉터 외</span></div></div>
     <div class="lab-result-bars"><h4>상위 요인</h4><div class="lab-score-row"><span>흥미</span><strong>사무·회계</strong><em>5</em></div><div class="lab-score-row"><span>적성</span><strong>언어이해력</strong><em>5</em></div><div class="lab-score-row"><span>가치관</span><strong>사회적 인정</strong><em>12</em></div><small>각 영역의 점수 척도는 서로 다릅니다.</small></div>
     <div class="lab-radar"><h4>RIASEC 점수</h4><div class="lab-riasec-list">${riasecRows()}</div></div>
   </div>
   
 </section>
 <section id="guide" class="lab-process" aria-labelledby="lab-process-title">
   <div class="lab-section-headline lab-process-heading">
     <div><h2 id="lab-process-title" class="lab-section-heading">검사 이용 방법</h2><p>학교급별 검사 및 결과지 제공에 관한 사항은 도입 문의를 통해 안내받으실 수 있습니다.</p></div>
     <a href="./about/#contact">도입 문의 →</a>
   </div>
   <ol class="lab-process-flow">
     <li><span class="lab-process-index">01</span><div><strong>도입 문의</strong><p>중학생 · 고등학생</p></div></li>
     <li><span class="lab-process-index">02</span><div><strong>진단검사</strong><p>흥미·적성·가치관 통합 분석</p></div></li>
     <li><span class="lab-process-index">03</span><div><strong>결과지 제공</strong><p>개인별 진로 프로파일 확인</p></div></li>
   </ol>
   
 </section>
 <section class="lab-bottom-cta" aria-labelledby="lab-cta-title">
   <div class="lab-cta-heading"><div><h2 id="lab-cta-title">검사 구매 및 도입 문의</h2><p>학생 1인당 3,000원 · 검사 및 결과지 제공</p></div><a class="btn btn-primary" href="./about/#contact">도입 문의 <span aria-hidden="true">→</span></a></div>
   <div class="lab-audience-grid" aria-label="검사 대상"><div><strong>중학생용</strong><span>관심 분야와 적성 탐색</span></div><div><strong>고등학생용</strong><span>진로 유형과 직업 탐색</span></div></div>
 </section>
 <section id="faq" class="lab-faq" aria-labelledby="lab-faq-title">
   <div class="lab-faq-intro"><h2 id="lab-faq-title" class="lab-section-heading">자주 묻는 질문</h2><p>검사 이용부터 결과 확인, 학교 도입까지 안내합니다.</p><a href="./about/#contact">학교 도입 문의하기</a></div>
   <div class="lab-faq-list">
     <details><summary>누가 검사할 수 있나요?</summary><div class="lab-faq-answer"><p>C-Finder는 중학생과 고등학생의 진로 탐색을 위해 개발된 검사입니다. 학교급에 맞게 문항을 별도로 구성했습니다.</p></div></details>
     <details><summary>검사에는 얼마나 시간이 걸리나요?</summary><div class="lab-faq-answer"><p>정식 C-Finder는 흥미·적성·가치관을 한 번에 살펴보는 약 10분 단축형 검사로 기획됐습니다. 중학생용과 고등학생용이 별도로 구성됩니다.</p></div></details>
     <details><summary>어떤 내용을 검사하나요?</summary><div class="lab-faq-answer"><p>흥미는 좋아하고 관심을 느끼는 분야, 적성은 강점을 보이는 능력, 가치관은 일과 진로를 선택할 때 중요하게 생각하는 기준을 살펴봅니다.</p><p>제공된 고등학생용 샘플 보고서에는 흥미 27개, 적성 13개, 가치관 9개 하위 요인의 점수와 해석이 포함돼 있습니다. 이 수치는 문항 수가 아니라 분석 항목 수입니다.</p></div></details>
     <details><summary>검사를 마치면 어떤 결과를 볼 수 있나요?</summary><div class="lab-faq-answer"><p>정식 결과지 예시에는 학생의 통합 진로 프로파일, 흥미·적성·가치관 분석, Holland RIASEC 기반 최종 진로 유형, 유형의 특징 및 추천 직업이 담겨 있습니다.</p><p><a href="#report">샘플 결과지</a>에서 보고서 구성을 확인할 수 있습니다.</p></div></details>
     
     <details><summary>학교에서 한 학급이 함께 이용할 수 있나요?</summary><div class="lab-faq-answer"><p>학교 도입을 검토할 때 대상 학년과 학급 수, 예상 학생 수, PC·태블릿·모바일 이용 환경, 희망 일정을 함께 확인합니다.</p><p>학급별 검사 링크 발급, 담당교사 관리 화면, 결과 열람 방식 등 실제 운영 기능은 도입 조건에 따라 협의가 필요합니다.</p></div></details>
     <details><summary>학생 결과는 누가 확인할 수 있나요?</summary><div class="lab-faq-answer"><p>학생·교사·학부모가 각각 어떤 결과를 열람하고 공유할 수 있는지는 학교의 운영 방식과 개인정보 처리 기준에 따라 정해야 합니다.</p></div></details>
     <details><summary>학교 도입 비용과 신청 방법은 어떻게 되나요?</summary><div class="lab-faq-answer"><p>학교급, 참여 인원, 이용 목적, 희망 일정 등을 알려주시면 도입 방식과 비용을 확인할 수 있습니다. 검사 및 결과지 제공 비용은 학생 1인당 3,000원입니다.</p><p><a href="./about/#contact">학교 도입 문의하기</a>에서 문의 내용을 작성하고 메일로 전송할 수 있습니다. 문의 폼은 아직 자동 접수가 아닌 메일 작성 방식입니다.</p></div></details>
   </div>
 </section>
 </div>`;
}
export function selectHomeDomain() {}
export function handleHomeTabKey() {}
