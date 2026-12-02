import { renderHome } from './home.js';
import { renderSampleReport } from './sample-report.js';
import { escapeHtml as e } from './html.js';

const PAGE_TITLES = {home:'진로검사 소개',report:'결과지 미리보기',};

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
    <button class="cf-menu-toggle" type="button" aria-expanded="false" aria-controls="cf-main-nav" data-action="toggle-menu" aria-label="메뉴 열기">메뉴 <span aria-hidden="true">☰</span></button><nav id="cf-main-nav" class="main-nav" aria-label="주 메뉴"><a href="#overview">검사 소개</a><a href="#types">진로 유형</a><a href="#report" ${route.page === 'report' ? 'aria-current="page"' : ''}>결과지 예시</a><a href="#programs">연계 프로그램</a><a href="#research">개발 배경</a><a class="cf-nav-cta" href="./about/#contact">도입 문의</a></nav>
  </div></header>`;
}

function footer(tenant) {
  return `<footer class="site-footer"><div class="footer-inner">
    <div class="footer-top cf-footer-grid">
      <a class="footer-brand" href="#home" aria-label="C-Finder 메인으로"><img src="./assets/brand/cfinder-official-logo.svg" alt="C-Finder" width="130" height="33" loading="lazy"></a><p class="cf-footer-tagline">나를 발견하고, 나의 길을 찾다.<br>흥미·적성·가치관 통합 진로검사</p>
      <nav class="footer-nav" aria-label="하단 메뉴"><div><strong>C-Finder</strong><a href="#overview">검사 소개</a><a href="#types">진로 유형</a><a href="#report">결과지 예시</a></div><div><strong>학교 및 기관</strong><a href="#programs">연계 프로그램</a><a href="#guide">이용 안내</a><a href="./about/#contact">구매 및 도입 문의</a><a href="#research">개발 배경</a></div><div><strong>고객 지원</strong><a href="#faq">자주 묻는 질문</a><a href="mailto:sajagaonda@gmail.com">이메일 문의</a><a href="https://sjgod.kr" target="_blank" rel="noopener noreferrer">운영사 홈페이지</a></div></nav>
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

export function renderView(route, context) {
  const views = {home:renderHome,report};
  const content = (views[route.page] || renderHome)(context);
  return header(route, context.tenant)
    + `<main id="main" class="shell shell-${route.page}" tabindex="-1">${content}</main>`
    + footer(context.tenant);
}
