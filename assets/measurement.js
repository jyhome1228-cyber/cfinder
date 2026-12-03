import {measurementConfig,eventPayload} from './config/measurement.js';
// No network requests, cookies or browser identifiers until explicit consent and approved configuration.
function track(event){
 if(!measurementConfig.enabled||!measurementConfig.endpoint)return;
 // Consent provider is deliberately not wired until policy approval. Fail closed.
 if(document.documentElement.dataset.measurementConsent!=='granted')return;
 const page=location.pathname.endsWith('/about/')||location.pathname.endsWith('/about/index.html')?'adoption':location.hash==='#report'?'report':'home';
 const payload=eventPayload(event,page);if(!payload)return;
 try{const url=new URL(measurementConfig.endpoint);if(url.protocol!=='https:')return;fetch(url.href,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{});}catch{}
}
document.addEventListener('click',event=>{
 const a=event.target.closest('a'),type=event.target.closest('[data-action="open-riasec"]');
 if(type){track('type_open');return;}
 if(!a)return;
 const href=a.getAttribute('href')||'';
 if(a.hasAttribute('download')&&href.includes('.pdf'))track('report_download');
 else if(a.matches('.cf-report-sheet'))track('report_preview');
 else if(href.includes('.pdf'))track('report_open');
 else if(href==='#report'||href.endsWith('/#report')||href.endsWith('#results-preview'))track('report_preview');
 else if(href.endsWith('#contact'))track('inquiry_click');
});
document.addEventListener('cfinder:promotion',event=>{if(['inquiry_draft_prepared','inquiry_mail_app_opened'].includes(event.detail?.event))track(event.detail.event);});
