import { renderHome } from './home.js';
import { renderSampleReport } from './sample-report.js';
import { escapeHtml as e } from './html.js';

const PAGE_TITLES = {home:'진로검사 소개',report:'결과지 미리보기',institutions:'기관 도입'};

export function pageTitle(page) { return PAGE_TITLES[page] || PAGE_TITLES.home; }

function finderMark(className = 'brand-mark') {
  return `<img class="${className}" src="./assets/brand/cfinder-official-mark.svg" alt="" width="30" height="30" aria-hidden="true">`;
}

function header(route, tenant) {
  return `<header class="site-header"><div class="header-inner">
    <a class="brand" href="#home" aria-label="${e(tenant.logoText)} 처음으로">
      ${tenant.isPreview
        ? `${finderMark()}<span>${e(tenant.logoText)}</span><span class="co-brand">with C-Finder</span>`
        : '<img class="brand-wordmark" src="./assets/brand/cfinder-official-logo.svg" alt="C-Finder" width="152" height="38">'}
      
    </a>
    <button class="cf-menu-toggle" type="button" aria-expanded="false" aria-controls="cf-main-nav" data-action="toggle-menu" aria-label="메뉴 열기">메뉴 <span aria-hidden="true">☰</span></button><nav id="cf-main-nav" class="main-nav" aria-label="주 메뉴"><a href="#overview">검사 소개</a><a href="#types">진로 유형</a><a href="#report" ${route.page === 'report' ? 'aria-current="page"' : ''}>결과지 예시</a><a href="#programs">연계 프로그램</a><a href="#guide">이용 안내</a><a class="cf-nav-cta" href="./about/#contact">도입 문의</a></nav>
  </div></header>`;
}

function footer(tenant) {
  return `<footer class="site-footer"><div class="footer-inner">
    <div class="footer-top cf-footer-grid">
      <a class="footer-brand" href="#home" aria-label="C-Finder 메인으로"><img src="./assets/brand/cfinder-official-logo.svg" alt="C-Finder" width="130" height="33" loading="lazy"></a><p class="cf-footer-tagline">나를 이해하는 첫걸음, C-Finder.<br>흥미와 강점, 나만의 가치를 발견하세요.</p>
      <nav class="footer-nav" aria-label="하단 메뉴"><div><strong>C-Finder</strong><a href="#overview">검사 소개</a><a href="#types">진로 유형</a><a href="#report">결과지 예시</a></div><div><strong>학교 및 기관</strong><a href="#programs">연계 프로그램</a><a href="#guide">이용 안내</a><a href="./about/#contact">구매 및 도입 문의</a><a href="./about/#research">개발 및 협력</a></div><div><strong>고객 지원</strong><a href="#faq">자주 묻는 질문</a><a href="mailto:sajagaonda@gmail.com">이메일 문의</a><a href="https://sjgod.kr" target="_blank" rel="noopener noreferrer">운영사 홈페이지</a></div></nav>
    </div>
    <div class="footer-bottom"><div>
      <div class="footer-information"><span>운영 사자가온다(주)</span><span>사업자등록번호 720-88-01853</span><a href="mailto:sajagaonda@gmail.com">sajagaonda@gmail.com</a><a href="https://sjgod.kr" target="_blank" rel="noopener noreferrer">사자가온다 홈페이지</a></div>
      
      <p class="footer-notice">© 사자가온다(주)${tenant.isPreview ? ` · ${e(tenant.organizationName)} 화면 예시` : ''}</p>
    </div></div>
  </div></footer>`;
}

function report() {
  return renderSampleReport();
}

function institutions({ tenant }) {
  const previewUrl = `${location.pathname}?org=sample#home`;
  const publicUrl = `${location.pathname}#home`;
  return `<div class="institution-hero"><section class="page-intro institution-intro"><h1 id="page-heading" tabindex="-1">기관용 검사 화면</h1><p class="page-description">기관명·색상·안내 문구를 적용하는 화면 예시입니다.</p><a class="btn btn-primary" href="${e(tenant.isPreview ? publicUrl : previewUrl)}">${tenant.isPreview ? 'C-Finder 기본 화면 보기' : '기관용 화면 체험하기'}</a></section>
      <div class="institution-brand-sheet" aria-label="기관별 브랜드 설정 예시"><div class="brand-sheet-label"><span>기관 화면 설정</span><span>적용 예시</span></div>
        <div class="brand-sheet-row"><span class="brand-sheet-swatch" aria-hidden="true"></span><div><strong>C-Finder</strong></div></div>
        <div class="brand-sheet-row is-organization"><span class="brand-sheet-swatch" aria-hidden="true"></span><div><strong>샘플 진로교육센터</strong></div></div>
        
      </div>
    </div>
    <div class="institution-grid"><section class="institution-card"><h2>공통 검사 흐름</h2><p>기관별 설정에도 검사 진행 방식은 같습니다.</p><ul class="feature-list"><li>다니는 학교에 맞는 검사 선택</li><li>흥미 · 적성 · 가치관 문항 응답</li><li>응답 검토와 결과 확인</li><li>모바일과 PC에서 같은 흐름</li></ul></section><section class="institution-card"><h2>기관별 설정</h2><p>기관명·색상·안내 문구를 변경할 수 있습니다.</p><ul class="feature-list"><li>기관 이름과 브랜드 색상</li><li>학생에게 전하는 안내 문구</li><li>기관별 검사 시작 주소</li></ul></section></div>
    <section class="institution-next"><div><h2>기관 운영 항목</h2><a class="text-link" href="./about/#contact">기관 도입 문의하기</a></div><dl><div><dt>학생 참여 방식</dt><dd>기관에서 학생에게 검사를 안내하고 참여시키는 방법</dd></div><div><dt>결과 열람 범위</dt><dd>학생과 담당자가 각각 확인할 수 있는 정보</dd></div><div><dt>기관 운영 화면</dt><dd>검사 진행 현황과 기관 보고서의 구성</dd></div></dl></section>`;
}

export function renderView(route, context) {
  const views = {home:renderHome,report,institutions};
  const content = (views[route.page] || renderHome)(context);
  return header(route, context.tenant)
    + `<main id="main" class="shell shell-${route.page}" tabindex="-1">${content}</main>`
    + footer(context.tenant);
}
