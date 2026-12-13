import { REPORT_PAGES, reportPdfHref, reportPageSrc } from './report-data.js';
const pdf = reportPdfHref();

function renderReportPage({number, title}, index) {
  return `<li><img src="${reportPageSrc(number)}"
    width="1273" height="1800" loading="${index === 0 ? 'eager' : 'lazy'}" decoding="async"
    alt="고등학생용 샘플 결과지 ${number}페이지. ${title}"></li>`;
}

export function renderSampleReport() {
  return `<section class="cf-pdf-page" aria-labelledby="page-heading">
    <div class="cf-pdf-heading">
      <h1 id="page-heading" class="cf-page-title" tabindex="-1">실제 결과지 예시</h1>
      <p>고등학생용 결과지 예시 · 개인 식별정보 익명화</p>
    </div>
    <div class="cf-pdf-actions">
      <a class="cf-program-btn" href="${pdf}" target="_blank" rel="noopener">PDF 열기</a>
      <a class="cf-program-btn cf-program-outline" href="${pdf}" download="C-Finder_샘플결과지_v1_261123.pdf">PDF 다운로드</a>
    </div>
    <ol class="cf-pdf-pages" aria-label="고등학생용 샘플 결과지 3페이지">
      ${REPORT_PAGES.map(renderReportPage).join('')}
    </ol>
    <div class="cf-pdf-actions">
      <a class="cf-program-btn cf-program-outline" href="#results-preview">결과지 목록</a>
      <a class="cf-program-btn cf-program-outline" href="./contact/#contact">도입 문의</a>
    </div>
  </section>`;
}
