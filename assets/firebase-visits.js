import {db} from './firebase.js';
import {addDoc,collection,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
// Store only a fixed channel label; never store a full URL, referrer, search query or identifier.
const allowed=['sms','kakao','naver','google','daum','bing','chatgpt','perplexity','gemini','claude','copilot','instagram','facebook','youtube','email','qr','other','direct','unknown'];
function classify(){
 const q=new URLSearchParams(location.search);
 const u=(q.get('utm_source')||'').toLowerCase(),m=(q.get('utm_medium')||'').toLowerCase();
 if(m==='sms'||u==='sms')return 'sms';
 if(m==='email'||u==='email')return 'email';
 if(m==='qr'||u==='qr')return 'qr';
 if(allowed.includes(u)&&!['direct','unknown'].includes(u))return u;
 if(u)return 'other';
 if(!document.referrer)return 'direct';
 try{
  const ref=new URL(document.referrer),h=ref.hostname.toLowerCase();
  if(ref.origin===location.origin||h==='cfinder.co.kr'||h==='www.cfinder.co.kr')return 'unknown';
  const host=(d)=>h===d||h.endsWith('.'+d);
  if(host('naver.com'))return 'naver';
  if(/^([a-z0-9-]+\.)*google\.(com|co\.kr|kr|co\.jp|co\.uk|de|fr|ca|com\.au)$/.test(h))return 'google';
  if(host('daum.net'))return 'daum';
  if(host('bing.com'))return 'bing';
  if(host('chatgpt.com')||host('chat.openai.com'))return 'chatgpt';
  if(host('perplexity.ai'))return 'perplexity';
  if(host('gemini.google.com'))return 'gemini';
  if(host('claude.ai'))return 'claude';
  if(host('copilot.microsoft.com'))return 'copilot';
  if(host('kakao.com')||host('kakaocorp.com')||host('kakao.link'))return 'kakao';
  if(host('instagram.com'))return 'instagram';
  if(host('facebook.com')||host('fb.com'))return 'facebook';
  if(host('youtube.com')||host('youtu.be'))return 'youtube';
  return 'other';
 }catch{return 'unknown';}
}
const p=location.pathname.replace(/index\.html$/,'').split('/').filter(Boolean).pop()||'home';
const page=['programs','research','about','contact','overview','types'].includes(p)?p:'home';
let sessionStart=false,channel='unknown';
try{
 sessionStart=!sessionStorage.getItem('cfinder:visit');
 if(sessionStart){channel=classify();}else{channel=sessionStorage.getItem('cfinder:channel')||'unknown';}
 if(!allowed.includes(channel))channel='unknown';
 sessionStorage.setItem('cfinder:visit','1');
 sessionStorage.setItem('cfinder:channel',channel);
}catch{channel=classify();}
const base={page,sessionStart,createdAt:serverTimestamp()};
// Existing page view rules remain usable until the separate channel field is approved.
addDoc(collection(db,'page_views'),{...base,channel}).catch(e=>{
 if(e.code==='permission-denied')return addDoc(collection(db,'page_views'),base).catch(()=>{});
});
