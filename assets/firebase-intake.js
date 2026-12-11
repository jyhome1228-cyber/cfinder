import {db} from './firebase.js';
import {doc,collection,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
const form=document.querySelector('#inquiry-form'),panel=document.querySelector('#inquiry-draft');
if(form&&panel){
 const section=document.createElement('section');
 section.innerHTML='<h3>온라인 문의 접수</h3><p>사자가온다(주)는 문의 답변 및 상담을 위해 입력하신 정보를 저장합니다. 정보 제공을 거부할 수 있으며, 이 경우 온라인 접수는 이용할 수 없습니다.</p><label><input type="checkbox"> 문의 처리 목적의 개인정보 저장에 동의합니다.</label><button type="button" class="button primary" disabled>온라인 문의 접수</button><p role="status" aria-live="polite"></p>';
 panel.querySelector('.draft-actions').before(section);
 const check=section.querySelector('input'),button=section.querySelector('button'),status=section.querySelector('[role=status]');
 let ref,payload,busy=false,sent=false;
 form.addEventListener('submit',()=>{if(!form.hidden||busy||sent)return;const data=new FormData(form);const value=k=>String(data.get(k)||'').trim();const p=new URLSearchParams(location.search);payload=Object.fromEntries(['role','name','school','phone','email','grade','count','message'].map(k=>[k,value(k)]));payload.kind=p.get('camp')==='middle'?'middle':p.get('camp')==='high'?'high':p.get('intent')==='program'?'program':'assessment';ref=doc(collection(db,'inquiries'));check.checked=false;button.disabled=true;status.textContent='';});
 check.onchange=()=>button.disabled=!check.checked||busy||sent;
 button.onclick=async()=>{if(!payload||!check.checked||busy||sent)return;busy=true;button.disabled=true;check.disabled=true;const edit=document.querySelector('#edit-inquiry');edit.disabled=true;status.textContent='접수 중입니다.';try{await setDoc(ref,{...payload,consent:true,status:'new',createdAt:serverTimestamp()});sent=true;status.textContent='접수 완료. 접수번호: '+ref.id;panel.querySelector('.draft-actions').hidden=true;edit.hidden=true;form.reset();}catch(e){status.textContent='접수 여부를 확인하지 못했습니다. 이메일로 문의하시거나 담당자에게 확인해 주세요.';}finally{busy=false;button.disabled=sent||!check.checked;check.disabled=sent;edit.disabled=false;}};
 panel.querySelector('#draft-title').textContent='문의 내용 확인';panel.querySelector('.draft-instruction').textContent='온라인 접수 또는 이메일 전송 중 한 가지를 선택해 주세요. 이메일은 메일 앱에서 전송해야 합니다.';
}
