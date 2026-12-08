// Only enable on a dedicated origin with the intake API mounted at /api/inquiries.
const form=document.querySelector('#inquiry-form');
if(form?.dataset.intake==='enabled')setup().catch(()=>{}); // Email remains available.
async function setup(){
 const url='/api/inquiries';
 const response=await fetch(url,{cache:'no-store',redirect:'error',credentials:'omit'});
 if(!response.ok)return;
 const {policy}=await response.json();
 if(typeof policy!=='string'||!policy.trim())return;
 const panel=document.querySelector('#inquiry-draft');
 const section=document.createElement('section');
 section.innerHTML='<h3>온라인 문의 접수</h3><p style="white-space:pre-line"></p><label><input type="checkbox"> 문의 처리에 필요한 정보 수집 및 저장에 동의합니다.</label><br><button type="button" class="button primary" disabled>온라인으로 접수하기</button><p role="status"></p>';
 panel.querySelector('.draft-actions').before(section);
 panel.querySelector('#draft-title').textContent='문의 내용 확인';
 panel.querySelector('.draft-instruction').textContent='온라인 접수 또는 이메일 중 한 가지 방법을 선택해 주세요. 이메일은 메일 앱에서 전송을 완료해 주세요.';
 document.querySelector('#contact-data-note').textContent='입력 내용을 확인한 뒤 온라인 접수 또는 이메일 전송을 선택할 수 있습니다.';
 form.querySelector('.consent label').lastChild.textContent=' 문의에 입력 정보를 포함하는 데 동의합니다. (필수)';
 section.querySelector('p').textContent=policy;
 const consent=section.querySelector('input'),button=section.querySelector('button'),status=section.querySelector('[role=status]');
 let payload,busy=false,sent=false;
 form.addEventListener('submit',()=>{
   if(!form.hidden)return;
   payload=Object.fromEntries(new FormData(form));sent=false;consent.checked=false;consent.disabled=false;button.disabled=true;status.textContent='';
 });
 consent.onchange=()=>{button.disabled=busy||sent||!consent.checked};
 button.onclick=async()=>{
   if(!payload||busy||sent||!consent.checked)return;
   busy=true;button.disabled=consent.disabled=true;
   const edit=document.querySelector('#edit-inquiry');edit.disabled=true;
   status.textContent='접수 중입니다.';
   try{
     const r=await fetch(url,{method:'POST',credentials:'omit',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,consent:true,policy}),signal:AbortSignal.timeout(15000)});
     if(r.status!==201)throw Error();
     const {id}=await r.json();if(!id)throw Error();
     sent=true;status.textContent='접수가 완료되었습니다. 이메일은 따로 보내지 않으셔도 됩니다. 접수번호 '+id;
   }catch{status.textContent='접수 여부를 확인하지 못했습니다. 중복 전송 전 담당자에게 확인해 주세요.'}
   finally{busy=false;edit.disabled=false;consent.disabled=sent;button.disabled=sent||!consent.checked}
 };
}
