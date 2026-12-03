// Render the existing original PDF, never reconstruct report contents.
const pdfjsUrl = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
const workerUrl = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
const seen = new WeakSet();
const documents = new Map();
let engine;
async function getPdf(source){
  const url = new URL(source, document.baseURI).href;
  if (!documents.has(url)) {
    engine ||= import(pdfjsUrl).then(lib=>{lib.GlobalWorkerOptions.workerSrc=workerUrl;return lib;});
    documents.set(url, engine.then(lib=>lib.getDocument({url}).promise));
  }
  return documents.get(url);
}
async function renderSheet(sheet){
  if(seen.has(sheet))return;
  seen.add(sheet);
  try{
    const pdf=await getPdf(sheet.closest('[data-pdf-source]').dataset.pdfSource);
    const page=await pdf.getPage(Number(sheet.dataset.pdfPage));
    const base=page.getViewport({scale:1});
    const viewport=page.getViewport({scale:900/base.width});
    const canvas=sheet.querySelector('canvas');
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
    sheet.classList.add('is-rendered');
  }catch{sheet.classList.add('is-unavailable');sheet.querySelector('.cf-report-placeholder').textContent='PDF 열기';}
}
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){observer.unobserve(entry.target);renderSheet(entry.target);}}},{rootMargin:'400px'}):null;
function scan(){
  for(const sheet of document.querySelectorAll('[data-pdf-page]')){if(!seen.has(sheet)){if(observer)observer.observe(sheet);else renderSheet(sheet);}}
  for(const img of document.querySelectorAll('.cf-pair-art img')){if(img.dataset.bound)continue;img.dataset.bound='1';const fail=()=>img.parentElement.classList.add('is-unavailable');img.addEventListener('error',fail,{once:true});if(img.complete&&!img.naturalWidth)fail();}
}
scan();
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});

// Page viewer keeps the gallery and the visitor's scroll position intact.
const pdfPath='./assets/reports/cfinder-sample-high-v1-261123.pdf';
let viewer, current=1, zoom=1, trigger, revision=0;
function ensureViewer(){
 if(viewer)return viewer;
 viewer=document.createElement('dialog');
 viewer.className='cf-report-dialog';
 viewer.setAttribute('aria-labelledby','cf-report-dialog-title');
 viewer.innerHTML='<div class="cf-report-dialog-bar"><h2 id="cf-report-dialog-title">결과지 미리보기</h2><button type="button" data-report-action="close" aria-label="결과지 닫기">닫기</button></div><div class="cf-report-toolbar"><button type="button" data-report-action="prev">이전</button><span data-report-count aria-live="polite"></span><button type="button" data-report-action="next">다음</button><button type="button" data-report-action="out" aria-label="축소">−</button><span data-report-zoom></span><button type="button" data-report-action="in" aria-label="확대">+</button></div><div class="cf-report-stage"><p role="status" data-report-status></p><canvas aria-label="원본 PDF 페이지"></canvas></div><div class="cf-report-dialog-footer"><a data-report-original target="_blank" rel="noopener">PDF 열기</a><a href="'+pdfPath+'" download>PDF 다운로드</a></div>';
 document.body.append(viewer);
 viewer.addEventListener('close',()=>{revision++;if(trigger?.isConnected)trigger.focus({preventScroll:true});trigger=null;});
 viewer.addEventListener('click',event=>{
  const action=event.target.closest('[data-report-action]')?.dataset.reportAction;
  if(action==='close'){viewer.close();return;}
  if(action==='prev')current=Math.max(1,current-1);
  else if(action==='next')current=Math.min(3,current+1);
  else if(action==='out')zoom=Math.max(1,zoom-.25);
  else if(action==='in')zoom=Math.min(2,zoom+.25);
  else return;
  drawViewer();
 });
 viewer.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();current=Math.min(3,Math.max(1,current+(event.key==='ArrowRight'?1:-1)));drawViewer();}
 });
 return viewer;
}
async function drawViewer(){
 const token=++revision;
 const status=viewer.querySelector('[data-report-status]');
 const stage=viewer.querySelector('.cf-report-stage');
 const canvas=viewer.querySelector('canvas');
 const n=current;
 viewer.querySelector('[data-report-count]').textContent=n+' / 3';
 viewer.querySelector('[data-report-zoom]').textContent=Math.round(zoom*100)+'%';
 viewer.querySelector('[data-report-action="prev"]').disabled=n===1;
 viewer.querySelector('[data-report-action="next"]').disabled=n===3;
 viewer.querySelector('[data-report-action="out"]').disabled=zoom===1;
 viewer.querySelector('[data-report-action="in"]').disabled=zoom===2;
 viewer.querySelector('[data-report-original]').href=pdfPath+'#page='+n;
 canvas.hidden=true;
 status.hidden=false;status.textContent='결과지를 불러오는 중입니다.';
 stage.scrollTop=0;stage.scrollLeft=0;
 try{
  const pdf=await getPdf(pdfPath);
  const page=await pdf.getPage(n);
  const base=page.getViewport({scale:1});
  const viewport=page.getViewport({scale:1400/base.width});
  const temp=document.createElement('canvas');temp.width=Math.ceil(viewport.width);temp.height=Math.ceil(viewport.height);
  await page.render({canvasContext:temp.getContext('2d'),viewport}).promise;
  if(token!==revision||!viewer.open)return;
  canvas.width=temp.width;canvas.height=temp.height;canvas.getContext('2d').drawImage(temp,0,0);
  canvas.style.width=(zoom*100)+'%';canvas.hidden=false;status.hidden=true;
 }catch{
  if(token!==revision||!viewer.open)return;
  status.textContent='미리보기를 불러오지 못했습니다. PDF 열기 또는 다운로드를 이용해 주세요.';
 }
}
document.addEventListener('click',event=>{
 const link=event.target.closest('.cf-report-sheet');
 if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
 event.preventDefault();
 trigger=link;
 current=Number(link.querySelector('[data-pdf-page]')?.dataset.pdfPage)||1;zoom=1;
 ensureViewer().showModal();drawViewer();
});
