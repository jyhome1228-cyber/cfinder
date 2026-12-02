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
    <span class="lab-type-art">${letterArt(type.code)}</span><span class="lab-type-info"><span>RIASEC ${type.code}</span><strong class="cf-type-card-name">${e(type.name)}</strong><span class="cf-type-card-description">유형 소개 보기</span></span><span class="cf-type-card-more" aria-hidden="true">+</span>
  </button>`;
}
function typeDialog() {
  return `<dialog id="cf-riasec-dialog" class="cf-riasec-dialog" aria-labelledby="cf-riasec-title" aria-describedby="cf-riasec-description">
    <div class="cf-riasec-modal">
      <div class="cf-riasec-modal-bar"><span>HOLLAND RIASEC · 6유형</span><button type="button" data-action="close-riasec" class="cf-riasec-close" aria-label="유형 소개 닫기">×</button></div>
      <div class="cf-riasec-modal-top"><div class="cf-riasec-modal-art" data-riasec-art aria-hidden="true"></div><div class="cf-riasec-modal-heading"><span data-riasec-focus></span><h2 id="cf-riasec-title"></h2><span class="cf-riasec-trait-label">핵심 성향</span><p id="cf-riasec-description"></p></div></div>
      
      <div class="cf-riasec-modal-body"><section><h3>선호 활동</h3><p data-riasec-activity></p></section><section class="cf-riasec-explore"><h3>관련 직업</h3><ul class="cf-riasec-job-list" data-riasec-jobs></ul></section></div><div class="cf-riasec-type-index" aria-label="RIASEC 여섯 유형">${TYPES.map(type=>`<button type="button" data-action="switch-riasec" data-type="${type.code}" aria-label="${e(type.name)} 유형 보기"><span>${type.code}</span> ${e(type.name)}</button>`).join('')}</div>
      <div class="cf-riasec-modal-foot"><button type="button" data-action="close-riasec" class="cf-riasec-dismiss">닫기</button></div>
    </div>
  </dialog>`;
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

 <section id="overview" class="cf-discovery cf-official-overview" aria-labelledby="cf-discovery-title"><div class="cf-official-copy"><h2 id="cf-discovery-title" class="lab-section-heading">나를 이해하는 세 가지 단서</h2><p>C-Finder는 홀랜드의 성격유형(RIASEC) 이론을 바탕으로 진로 탐색의 핵심인 흥미, 적성, 가치관을 하나의 검사로 통합하여 나만의 진로 프로파일을 제시하는 단축형 진로검사입니다.</p><p>10분 이내의 간편한 검사를 통해 자신의 진로 특성을 파악하고, RIASEC 유형과 세부 분석 결과를 바탕으로 나만의 진로 방향을 탐색할 수 있습니다.</p></div><div class="cf-analysis" aria-label="흥미 27개, 적성 13개, 가치관 9개 하위 요인을 통합하여 개인별 진로 프로파일 제공"><div class="cf-analysis-domains"><article class="cf-analysis-card cf-analysis-interest"><div class="cf-analysis-top"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx='24' cy='24' r='15'/><path d='m24 12 3 9 9 3-9 3-3 9-3-9-9-3 9-3z'/></svg><span>INTEREST</span></div><h3>흥미</h3><p>개인이 선호하거나 관심을 가지는 활동 및 직업 영역</p><div class="cf-analysis-count"><strong>27</strong><span>개 하위 요인</span></div></article><article class="cf-analysis-card cf-analysis-aptitude"><div class="cf-analysis-top"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d='M8 35 19 24l8 8L40 12M29 12h11v11'/></svg><span>APTITUDE</span></div><h3>적성</h3><p>자신이 잘한다고 생각하거나 능력을 발휘할 수 있는 영역</p><div class="cf-analysis-count"><strong>13</strong><span>개 하위 요인</span></div></article><article class="cf-analysis-card cf-analysis-values"><div class="cf-analysis-top"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d='m24 7 16 17-16 17L8 24Z'/><path d='m18 24 4 4 9-10'/></svg><span>VALUES</span></div><h3>가치관</h3><p>개인의 직업 선택과 행동을 결정하는 신념과 기준</p><div class="cf-analysis-count"><strong>9</strong><span>개 하위 요인</span></div></article></div><div class="cf-analysis-connector" aria-hidden="true"><i></i><i></i><i></i><b></b></div><div class="cf-analysis-output"><div><span>통합 분석</span><strong>개인별 진로 프로파일</strong></div><div class="cf-analysis-total"><strong>49개</strong><span>하위 요인</span></div></div><p class="cf-analysis-note">세 가지 영역을 종합적으로 살펴봄으로써 자신에 대한 이해를 높이고, 나에게 맞는 진로 방향을 탐색할 수 있습니다. 49개는 결과지의 하위 요인 수이며 검사 문항 수와는 다릅니다.</p></div><div class="cf-official-features" aria-label="C-Finder 주요 특징"><article><h3>학교급별 맞춤 검사</h3><p>중학생·고등학생별 맞춤 문항 구성</p></article><article><h3>10분 이내</h3><p>단축형(Short-form) 진로검사</p></article><article><h3>개인별 진로 프로파일</h3><p>흥미·적성·가치관 통합 분석</p></article><article><h3>최종 진로 유형</h3><p>RIASEC 유형 및 추천 직업 안내</p></article></div></section>
 <section id="types" class="lab-types" aria-labelledby="lab-types-title">
   <div class="lab-section-headline"><div><h2 id="lab-types-title" class="lab-section-heading">진로 유형 살펴보기</h2><p>Holland RIASEC 6가지 기본 유형 · 유형별 핵심 성향과 선호 활동, 관련 직업</p></div><a href="#report">유형 결과 예시 →</a></div>
   <div class="lab-type-grid">${TYPES.map(typeCard).join('')}</div>
   ${typeDialog()}
 <section class="cf-combination" aria-labelledby="cf-combination-title"><h3 id="cf-combination-title">기본 유형에서 최종 진로 유형으로</h3><p>C-Finder는 흥미·적성·가치관을 종합적으로 분석하여 RIASEC 6가지 유형별 점수를 산출합니다. 이 중 가장 높은 점수를 받은 두 가지 유형을 순서대로 조합하여 개인의 진로 특성을 나타내는 최종 진로 유형을 제공합니다.</p><div class="cf-combination-example"><p class="cf-combination-label">고등학생용 결과지 예시</p><div class="cf-combination-flow"><div class="cf-combination-input"><div><span>1순위</span><strong>E · 진취형</strong><small>138점</small></div><span class="cf-combination-plus" aria-hidden="true">+</span><div><span>2순위</span><strong>S · 사회형</strong><small>127점</small></div></div><span class="cf-combination-arrow" aria-hidden="true">→</span><div class="cf-combination-result"><span>최종 진로 유형</span><strong>ES · 설득하는 조력가</strong><p>다른 사람을 설득하고 이끌어 함께 목표를 달성하고 돕는 사람</p></div></div></div></section>
 </section>
 <section id="results-preview" class="lab-result-section cf-pdf-summary" aria-labelledby="lab-result-title"><div class="lab-section-headline"><div><h2 id="lab-result-title" class="lab-section-heading">실제 결과지 예시</h2><p>고등학생용 종합 분석 보고서 · 공개용 샘플</p></div></div><div class="cf-pdf-summary-body"><div><h3>검사가 끝나면 이런 결과를 받아요</h3><p>흥미·적성·가치관 영역별 세부 점수, 주요 요인 및 경향성, 최종 진로 유형과 추천 직업을 확인할 수 있습니다.</p><div class="cf-pdf-actions"><a class="cf-program-btn" href="#report">전체 결과지 미리보기</a><a class="cf-program-btn cf-program-outline" href="./assets/reports/cfinder-sample-high-v1-261123.pdf" download="C-Finder_샘플결과지_v1_261123.pdf">PDF 다운로드</a></div></div><ol><li>통합 진로 프로파일 및 흥미 분석</li><li>최상위 흥미 분야 및 적성 분석</li><li>가치관 분석 및 최종 진로 유형</li></ol></div></section>
 <section id="research" class="cf-research" aria-labelledby="cf-research-title"><div class="cf-program-heading"><p class="cf-program-eyebrow">RESEARCH &amp; DEVELOPMENT</p><h2 id="cf-research-title">연구와 교육 현장을 바탕으로</h2><p>사자가온다(주)는 심리학 연구팀과 함께 학생을 위한 진로검사를 개발했습니다.</p></div><div class="cf-research-grid"><article><span>이론</span><h3>Holland RIASEC 이론</h3><p>홀랜드의 성격유형(RIASEC) 이론을 바탕으로 흥미·적성·가치관을 통합 분석합니다.</p></article><article><span>측정</span><h3>예비조사와 통계 분석</h3><p>예비조사 결과를 분석해 문항을 검토하고, 핵심 정보를 살펴볼 수 있는 단축형 검사로 구성했습니다.</p></article><article><span>현장</span><h3>진로교사의 검토</h3><p>현직 진로교사의 자문을 받아 학생들이 이해하기 쉬운 문항과 결과지로 다듬었습니다.</p></article></div><div class="cf-research-process" aria-label="검사 개발 과정"><span>이론 설계</span><span>예비조사 및 통계 분석</span><span>현장 교사 자문</span><span>검사 및 결과지 구성</span></div></section>
 <section id="programs" class="cf-programs" aria-labelledby="cf-programs-title"><div class="cf-program-heading"><p class="cf-program-eyebrow">CAREER EDUCATION</p><h2 id="cf-programs-title">자기 이해에서 진로 탐색까지</h2><p>C-Finder 진단검사 결과 해석 강의 및 연계 교육프로그램 운영이 가능합니다.</p></div><ol class="cf-program-flow"><li><span>01</span><strong>진단검사</strong><p>개인별 진로 프로파일 제공</p></li><li><span>02</span><strong>결과 해석</strong><p>검사 결과 해석 및 자기 이해 활동</p></li><li><span>03</span><strong>직업·학과 탐색</strong><p>AI직업카드·AI학과카드 활용</p></li><li><span>04</span><strong>진로·진학 멘토링</strong><p>개인별 진로 특성을 고려한 맞춤형 탐색 및 피드백</p></li></ol><div class="cf-program-tools"><article><h3>AI직업카드</h3><p>검사 결과를 바탕으로 직업을 탐색하는 연계 교육 콘텐츠</p></article><article><h3>AI학과카드</h3><p>흥미·적성·가치관을 바탕으로 학과를 탐색하는 연계 교육 콘텐츠</p></article></div><h3 class="cf-program-school-title">학교급별 맞춤형 진로캠프</h3><div class="cf-program-camps"><article><span>중등</span><h3>MY A.I 진로캠프</h3><p>중학생 대상 진로교육 프로그램</p></article><article><span>고등</span><h3>대입은 전략이다</h3><p>고등학생 대상 진로·진학 교육프로그램</p></article></div><div class="cf-program-contact"><p>자세한 교육프로그램 구성 및 운영에 관한 사항은 도입 문의를 통해 안내받으실 수 있습니다.</p><a class="cf-program-btn" href="./about/#contact">프로그램 도입 문의</a></div></section>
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
     <details><summary>검사에는 얼마나 시간이 걸리나요?</summary><div class="lab-faq-answer"><p>C-Finder는 흥미·적성·가치관을 통합하여 10분 이내의 간편한 진로 탐색을 목표로 개발된 단축형(Short-form) 진로검사입니다. 중학생용과 고등학생용이 별도로 구성됩니다.</p></div></details>
     <details><summary>어떤 내용을 검사하나요?</summary><div class="lab-faq-answer"><p>흥미는 개인이 선호하거나 관심을 가지는 활동 및 직업 영역, 적성은 자신이 잘한다고 생각하거나 능력을 발휘할 수 있는 영역, 가치관은 개인의 직업 선택과 행동을 결정하는 신념과 기준입니다.</p><p>제공된 고등학생용 샘플 보고서에는 흥미 27개, 적성 13개, 가치관 9개 하위 요인의 점수와 해석이 포함돼 있습니다. 이 수치는 문항 수가 아니라 분석 항목 수입니다.</p></div></details>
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
