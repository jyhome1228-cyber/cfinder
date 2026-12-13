import { REPORT_BASENAME, REPORT_PAGES } from './ui/report-data.js';

// Preview the supplied PDF's existing page images without a CDN script or PDF worker.
const pdfUrl = new URL('./reports/' + REPORT_BASENAME + '.pdf', import.meta.url).href;
const imageUrl = number => new URL('./reports/' + REPORT_BASENAME + '-page-' + number + '.webp', import.meta.url).href;
let viewer, current = 1, zoom = 1, trigger, revision = 0;

function previewState(img) {
  const paper = img.closest('.cf-report-paper');
  if (!paper || !img.complete) return;
  const unavailable = !img.naturalWidth;
  paper.classList.toggle('is-unavailable', unavailable);
  img.hidden = unavailable;
  const fallback = paper.querySelector('.cf-report-placeholder');
  if (fallback) fallback.hidden = !unavailable;
}
for (const event of ['load', 'error']) {
  document.addEventListener(event, ({target}) => {
    if (target instanceof HTMLImageElement) previewState(target);
  }, true);
}
document.querySelectorAll('.cf-report-paper img').forEach(previewState);

function ensureViewer() {
  if (viewer) return viewer;
  viewer = document.createElement('dialog');
  viewer.className = 'cf-report-dialog';
  viewer.setAttribute('aria-labelledby', 'cf-report-dialog-title');
  viewer.innerHTML = '<div class="cf-report-dialog-bar"><h2 id="cf-report-dialog-title">결과지 미리보기</h2><button type="button" data-report-action="close" aria-label="결과지 닫기">닫기</button></div>'
    + '<div class="cf-report-toolbar"><button type="button" data-report-action="prev" aria-label="이전 페이지">이전</button><span data-report-count aria-live="polite" aria-atomic="true"></span><button type="button" data-report-action="next" aria-label="다음 페이지">다음</button><button type="button" data-report-action="out" aria-label="축소">−</button><span data-report-zoom></span><button type="button" data-report-action="in" aria-label="확대">+</button></div>'
    + '<div class="cf-report-stage" aria-busy="false"><p role="status" data-report-status></p><img data-report-image width="1273" height="1800" alt="" hidden></div>'
    + '<div class="cf-report-dialog-footer"><a data-report-original target="_blank" rel="noopener">원본 PDF 열기</a><a href="' + pdfUrl + '" download="C-Finder_샘플결과지_v1_261123.pdf">PDF 다운로드</a></div>';
  document.body.append(viewer);
  viewer.addEventListener('close', () => {
    revision++;
    if (trigger?.isConnected) trigger.focus({preventScroll: true});
    trigger = null;
  });
  viewer.addEventListener('click', event => {
    const action = event.target.closest('[data-report-action]')?.dataset.reportAction;
    if (action === 'close') { viewer.close(); return; }
    if (action === 'prev') current = Math.max(1, current - 1);
    else if (action === 'next') current = Math.min(REPORT_PAGES.length, current + 1);
    else if (action === 'out') zoom = Math.max(1, zoom - .25);
    else if (action === 'in') zoom = Math.min(2, zoom + .25);
    else {
      if (event.target === viewer) {
        const r = viewer.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
      }
      return;
    }
    drawViewer();
  });
  viewer.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      current = Math.min(REPORT_PAGES.length, Math.max(1, current + (event.key === 'ArrowRight' ? 1 : -1)));
      drawViewer();
    }
  });
  return viewer;
}

async function drawViewer() {
  const token = ++revision;
  const number = current;
  const status = viewer.querySelector('[data-report-status]');
  const stage = viewer.querySelector('.cf-report-stage');
  const image = viewer.querySelector('[data-report-image]');
  viewer.querySelector('[data-report-count]').textContent = number + ' / ' + REPORT_PAGES.length;
  viewer.querySelector('[data-report-zoom]').textContent = Math.round(zoom * 100) + '%';
  viewer.querySelector('[data-report-action="prev"]').disabled = number === 1;
  viewer.querySelector('[data-report-action="next"]').disabled = number === REPORT_PAGES.length;
  viewer.querySelector('[data-report-action="out"]').disabled = zoom === 1;
  viewer.querySelector('[data-report-action="in"]').disabled = zoom === 2;
  viewer.querySelector('[data-report-original]').href = pdfUrl + '#page=' + number;
  stage.setAttribute('aria-busy', 'true');
  stage.scrollTop = 0;
  stage.scrollLeft = 0;
  image.hidden = true;
  status.hidden = false;
  status.textContent = '결과지를 불러오는 중입니다.';
  try {
    const preview = new Image();
    preview.src = imageUrl(number);
    await preview.decode();
    if (token !== revision || !viewer.open) return;
    image.src = preview.src;
    image.alt = '고등학생용 샘플 결과지 ' + number + '페이지. ' + REPORT_PAGES[number - 1].title;
    image.style.width = zoom * 100 + '%';
    image.hidden = false;
    status.hidden = true;
    stage.setAttribute('aria-busy', 'false');
  } catch {
    if (token !== revision || !viewer.open) return;
    stage.setAttribute('aria-busy', 'false');
    status.textContent = '미리보기를 불러오지 못했습니다. 원본 PDF 열기 또는 다운로드를 이용해 주세요.';
  }
}

document.addEventListener('click', event => {
  const link = event.target.closest('.cf-report-sheet');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  event.preventDefault();
  trigger = link;
  current = Number(link.querySelector('[data-pdf-page]')?.dataset.pdfPage) || 1;
  zoom = 1;
  const dialog = ensureViewer();
  if (!dialog.open) dialog.showModal();
  drawViewer();
});
window.addEventListener('hashchange', () => { if (viewer?.open) viewer.close(); });
