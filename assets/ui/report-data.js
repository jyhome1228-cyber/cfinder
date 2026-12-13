// These images are the existing, unmodified pages of the supplied sample PDF.
export const REPORT_BASENAME = 'cfinder-sample-high-v1-261123';
export const REPORT_PAGES = Object.freeze([
  {number: 1, title: '통합 진로 프로파일 및 흥미 분석'},
  {number: 2, title: '최상위 흥미 분야 및 적성 분석'},
  {number: 3, title: '가치관 분석 및 최종 진로 유형'}
]);
export const reportPdfHref = (root = './') => `${root}assets/reports/${REPORT_BASENAME}.pdf`;
export const reportPageSrc = (page, root = './') => `${root}assets/reports/${REPORT_BASENAME}-page-${page}.webp`;
