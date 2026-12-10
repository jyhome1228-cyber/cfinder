const reportPath = './assets/reports/cfinder-sample-high-v1-261123';
const pdf = reportPath + '.pdf';
const pageDescriptions = [
  '종합 진로 프로파일과 흥미 분석',
  '흥미·적성 분석 결과',
  '가치관 분석과 최종 진로 유형',
];

function renderReportPage(description, index) {
  const page = index + 1;
  return `<li><img src="${reportPath}-page-${page}.webp"
    width="1273" height="1800" loading="${index === 0 ? 'eager' : 'lazy'}" decoding="async"
    alt="고등학생용 샘플 결과지 ${page}페이지. ${description}"></li>`;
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
      ${pageDescriptions.map(renderReportPage).join('')}
    </ol>
    <div class="cf-pdf-actions">
      <a class="cf-program-btn cf-program-outline" href="#results-preview">결과지 목록</a>
      <a class="cf-program-btn cf-program-outline" href="./contact/#contact">도입 문의</a>
    </div>
  </section>`;
}
