import {db} from './firebase.js';
import {doc,collection,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
const form=document.querySelector('#inquiry-form'),done=document.querySelector('#inquiry-success');
if(form&&done&&form.dataset.intake==='direct'){
 const button=form.querySelector('[type=submit]'),status=document.querySelector('#inquiry-submit-status');
 let busy=false,sent=false,ref=null,lastPayload='';
 form.addEventListener('cfinder:inquiry-valid',async()=>{
  if(busy||sent||!form.elements.consent.checked)return;
  const data=new FormData(form),value=k=>String(data.get(k)||'').trim(),p=new URLSearchParams(location.search);
  const payload=Object.fromEntries(['role','name','school','phone','email','grade','count','message'].map(k=>[k,value(k)]));
  payload.kind=p.get('camp')==='middle'?'middle':p.get('camp')==='high'?'high':p.get('intent')==='program'?'program':'assessment';
  if(payload.count)payload.count=String(Number(payload.count));
  const serialized=JSON.stringify(payload);
  if(!ref||lastPayload!==serialized){ref=doc(collection(db,'inquiries'));lastPayload=serialized;}
  busy=true;button.disabled=true;button.textContent='접수 중입니다…';status.textContent='';
  try{
   await setDoc(ref,{...payload,consent:true,status:'new',createdAt:serverTimestamp()});
   sent=true;form.hidden=true;done.hidden=false;form.reset();done.focus({preventScroll:true});done.scrollIntoView({block:'center',behavior:'instant'});
  }catch(e){const code=String(e?.code||'unknown').replace(/^firestore\//,'');
   console.warn('C-Finder inquiry write failed:',code);
   status.textContent=code==='permission-denied'?'문의 저장 권한을 확인하지 못했습니다. 이메일로 문의해 주세요. (permission-denied)':code==='unavailable'?'서버 연결이 불안정합니다. 접수 여부를 담당자에게 확인해 주세요. (unavailable)':'문의 접수를 확인하지 못했습니다. 오류 코드: '+code;
   const fallback=document.createElement('a');fallback.href='mailto:sajagaonda@gmail.com';fallback.textContent=' 이메일로 문의';status.append(fallback);}
  finally{busy=false;button.disabled=sent;button.textContent='문의 접수하기';}
 });
}
