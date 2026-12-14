import { renderHome, renderOverview, renderTypes } from './home.js?v=20261214-search';
import { renderSampleReport } from './sample-report.js?v=20261214-final';
import { escapeHtml as e } from './html.js';

const PAGE_TITLES = {home:'진로검사 소개',overview:'검사 소개',types:'진로 유형',report:'결과지 미리보기',programs:'연계 진로교육 프로그램',research:'검사 개발 배경',};

export function pageTitle(page) { return PAGE_TITLES[page] || PAGE_TITLES.home; }

function finderMark(root, className = 'brand-mark') {
  return `<img class="${className}" src="${root}assets/brand/cfinder-official-mark.svg?v=20261214-brand" alt="" width="30" height="30" aria-hidden="true">`;
}

function header(route, tenant, root) {
  const homeAnchor = root === '../' ? root : '';
  return `<header class="site-header"><div class="header-inner">
    <a class="brand" href="${homeAnchor}#home" aria-label="${e(tenant.logoText)} 처음으로">
      ${tenant.isPreview
        ? `${finderMark(root)}<span>${e(tenant.logoText)}</span><span class="co-brand">with C-Finder</span>`
        : `<img class="brand-wordmark" src="${root}assets/brand/cfinder-official-logo.svg?v=20261214-brand" alt="C-Finder" width="152" height="38">`}
      
    </a>
    <button class="cf-menu-toggle" type="button" aria-expanded="false" aria-controls="cf-main-nav" data-action="toggle-menu" aria-label="메뉴 열기"><span class="cf-menu-lines" aria-hidden="true"><i></i><i></i></span></button><nav id="cf-main-nav" class="main-nav" aria-label="주 메뉴"><a href="${root}overview/" ${route.page === 'overview' ? 'aria-current="page"' : ''}>검사 소개</a><a href="${root}types/" ${route.page === 'types' ? 'aria-current="page"' : ''}>진로 유형</a><a href="${homeAnchor}#report" ${route.page === 'report' ? 'aria-current="page"' : ''}>결과지 예시</a><a href="${root}programs/" ${route.page === 'programs' ? 'aria-current="page"' : ''}>연계 프로그램</a><a href="${root}research/" ${route.page === 'research' ? 'aria-current="page"' : ''}>개발 배경</a><a class="cf-nav-cta" href="${root}contact/#contact">도입 문의</a></nav>
  </div></header>`;
}

function footer(root) { return `<footer class="cf-company-footer"><div class="cf-company-footer-inner"><div class="cf-company-footer-top"><a href="${root}#home" aria-label="C-Finder 홈"><img src="${root}assets/brand/cfinder-official-logo.svg?v=20261214-brand" alt="C-Finder" width="130" height="33" loading="lazy"></a><nav aria-label="하단 메뉴"><a href="${root}overview/">검사 소개</a><a href="${root}#report">결과지 예시</a><a href="${root}about/#guide">도입 안내</a><a href="${root}contact/#contact">도입 문의</a><a href="https://sjgod.kr" target="_blank" rel="noopener noreferrer">운영사 홈페이지</a></nav></div><div class="cf-company-footer-info"><strong>사자가온다(주)</strong><div class="cf-company-footer-line"><span>사업자등록번호 720-88-01853</span><a href="mailto:sajagaonda@gmail.com">sajagaonda@gmail.com</a></div><p>본사: 경기도 성남시 수정구 금토로 80번길 56, 위든타워 201호</p><p>서울지사: 서울특별시 광진구 광나루로19길 23, 가온누리1 203호</p></div><p class="cf-company-copyright">© 사자가온다(주). All rights reserved.</p></div></footer>`; }

function report() {
  return renderSampleReport();
}

export function renderView(route, context) {
  const views = {home:renderHome,report,overview:renderOverview,types:renderTypes};
  const standalone = route.page === 'programs' || route.page === 'research';
  const root = standalone || ['overview','types'].includes(route.page) ? '../' : './';
  const content = standalone ? context.standaloneContent : (views[route.page] || renderHome)(context);
  return header(route, context.tenant, root)
    + `<main id="main" class="shell shell-${route.page}${standalone || ['overview','types'].includes(route.page) ? ' shell-home' : ''}" tabindex="-1">${content}</main>`
    + footer(root);
}
