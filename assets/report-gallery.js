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
  }catch{sheet.classList.add('is-unavailable');}
}
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){observer.unobserve(entry.target);renderSheet(entry.target);}}},{rootMargin:'400px'}):null;
function scan(){
  for(const sheet of document.querySelectorAll('[data-pdf-page]')){if(!seen.has(sheet)){if(observer)observer.observe(sheet);else renderSheet(sheet);}}
  for(const img of document.querySelectorAll('.cf-pair-art img')){if(img.dataset.bound)continue;img.dataset.bound='1';const fail=()=>img.parentElement.classList.add('is-unavailable');img.addEventListener('error',fail,{once:true});if(img.complete&&!img.naturalWidth)fail();}
}
scan();
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
