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
  const limits={role:20,name:60,school:100,phone:30,email:160,grade:30,count:6,message:1500,kind:20};
  if(Object.entries(limits).some(([k,n])=>typeof payload[k]!=='string'||payload[k].length>n)||!['교사','교육기관 담당자','학부모','기타'].includes(payload.role)||!payload.name||!/^[^@ ]+@[^@ ]+$/.test(payload.email)){
   status.textContent='입력 항목을 확인해 주세요. 이름, 이메일, 구분은 필수이며 입력 길이를 초과할 수 없습니다.';return;
  }
  if(!ref||lastPayload!==serialized){ref=doc(collection(db,'inquiries'));lastPayload=serialized;}
  busy=true;button.disabled=true;button.textContent='접수 중입니다…';status.textContent='';
  try{
   await setDoc(ref,{...payload,consent:true,status:'new',createdAt:serverTimestamp()});
   sent=true;form.hidden=true;done.hidden=false;form.reset();done.focus({preventScroll:true});done.scrollIntoView({block:'center',behavior:'instant'});
  }catch(e){const code=String(e?.code||'unknown').replace(/^firestore\//,'');
   console.warn('C-Finder inquiry write failed:',{code,project:db.app.options.projectId,collection:'inquiries',fields:Object.keys(payload).concat(['consent','status','createdAt'])});
   status.textContent=code==='permission-denied'?'문의 저장 권한을 확인하지 못했습니다. 이메일로 문의해 주세요. (permission-denied)':code==='unavailable'?'서버 연결이 불안정합니다. 접수 여부를 담당자에게 확인해 주세요. (unavailable)':'문의 접수를 확인하지 못했습니다. 오류 코드: '+code;
   const fallback=document.createElement('a');fallback.href='mailto:sajagaonda@gmail.com?subject='+encodeURIComponent('[C-Finder] 문의 접수')+'&body='+encodeURIComponent(['구분: '+payload.role,'이름: '+payload.name,'소속: '+payload.school,'연락처: '+payload.phone,'이메일: '+payload.email,'학교급: '+payload.grade,'예상 인원: '+payload.count,'문의 유형: '+payload.kind,'문의 내용: '+payload.message].join('\n'));fallback.textContent=' 이메일로 문의';status.append(fallback);}
  finally{busy=false;button.disabled=sent;button.textContent='문의 접수하기';}
 });
}
