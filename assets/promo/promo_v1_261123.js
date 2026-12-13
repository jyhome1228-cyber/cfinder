const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#promo-nav');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  navigation.classList.toggle('is-open', open);
}
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuButton.focus();
  }
});
window.matchMedia('(min-width: 951px)').addEventListener('change',()=>setMenu(false));
document.addEventListener('click',event=>{if(!event.target.closest('.site-header'))setMenu(false);});
function markCurrent(){for(const link of navigation.querySelectorAll('a')){if(link.getAttribute('aria-current')==='page')continue;if(link.getAttribute('href')===location.hash)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}}
window.addEventListener('hashchange',()=>{setMenu(false);markCurrent();});
markCurrent();

// Integration hook only. No analytics provider is loaded without an approved configuration.
// Event detail intentionally excludes form values, the URL, and query parameters.
function track(name, detail = {}) {
  document.dispatchEvent(new CustomEvent('cfinder:promotion', { detail: { event: name, page: 'about', ...detail } }));
}
document.querySelectorAll('[data-event]').forEach(link => {
  link.addEventListener('click', () => track(link.dataset.event));
});

const inquiryForm = document.querySelector('#inquiry-form');
if (inquiryForm) setupInquiry(inquiryForm);

function setupInquiry(inquiryForm) {
  const consent = document.querySelector('#inquiry-consent');
  const prepareButton = inquiryForm.querySelector('[type="submit"]');
  const draftPanel = document.querySelector('#inquiry-draft');
  const draftBody = document.querySelector('#draft-body');
  const copyStatus = document.querySelector('#copy-status');
  const inquiryParams = new URLSearchParams(location.search);
  const camp = inquiryParams.get('camp');
  const intent = inquiryParams.get('intent');
  const inquiryKind = camp === 'middle' ? 'MY A.I 진로캠프 운영' : camp === 'high' ? '대입은 전략이다 캠프 운영' : intent === 'program' ? '연계 진로교육 프로그램 운영' : '검사 구매 및 도입';
  const subject = '[C-Finder] ' + inquiryKind + ' 문의';
  const recipient = 'sajagaonda@gmail.com';
  let draftText = '';

  // Validate locally before the selected inquiry method handles the submission.
  const errorSummary = document.querySelector('#inquiry-errors');
  inquiryForm.noValidate = true;
  const directIntake = inquiryForm.dataset.intake === 'direct';
  prepareButton.disabled = directIntake && inquiryForm.dataset.intakeReady !== 'true';
  inquiryForm.addEventListener('cfinder:intake-ready', () => { prepareButton.disabled = false; });
  const roleGroup = inquiryForm.querySelector('#inquiry-role');
  const fields = ['role','name','email','phone','count','consent'];
  const fieldMessages = {
   role: '문의 구분을 선택해 주세요.',
   name: '이름을 입력해 주세요.',
   email: '올바른 이메일 주소를 입력해 주세요.',
   phone: '연락처는 숫자 7자리 이상으로 입력해 주세요.',
   count: '예상 인원은 1~100,000명 사이의 정수로 입력해 주세요.',
   consent: '문의 정보 제공에 동의해 주세요.'
  };
  function fieldError(name) {
   const field = inquiryForm.elements.namedItem(name);
   if(name==='consent') return field.checked?'':fieldMessages[name];
   const value=field.value.trim();
   if(name==='role'||name==='name') return value?'':fieldMessages[name];
   if(name==='email') return value&&field.validity.valid?'':fieldMessages[name];
   if(name==='phone') return !value||(/^[+\d\s()-]+$/.test(value)&&value.replace(/\D/g,'').length>=7&&value.length<=30)?'':fieldMessages[name];
   if(name==='count') return !field.validity.badInput&&(!value||(Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=100000))?'':fieldMessages[name];
   return '';
  }
  function fieldControl(name) {
   return name === 'role' ? roleGroup : inquiryForm.elements.namedItem(name);
  }
  function markField(name,message){
   const field=fieldControl(name);
   const id='inquiry-error-'+name;
   let note=document.getElementById(id);
   if(!note){note=document.createElement('p');note.id=id;note.className='cf-field-error';(field.closest('.field')||field.closest('.consent-area')).append(note);}
   note.textContent=message;note.hidden=!message;
   field.setAttribute('aria-invalid',String(Boolean(message)));
   const ids=(field.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!==id);
   if(message)ids.push(id);
   if(ids.length)field.setAttribute('aria-describedby',ids.join(' '));else field.removeAttribute('aria-describedby');
  }
  function updateErrorSummary(){
   const remaining=fields.filter(name=>fieldControl(name).getAttribute('aria-invalid')==='true');
   errorSummary.hidden=!remaining.length;
   errorSummary.textContent=remaining.length?'입력 내용을 확인해 주세요. ('+remaining.length+'개 항목)':'';
  }
  for(const name of fields){
   const field=fieldControl(name);
   const update=()=>{if(field.getAttribute('aria-invalid')==='true'){markField(name,fieldError(name));updateErrorSummary();}};
   field.addEventListener('input',update);field.addEventListener('change',update);
  }
  inquiryForm.addEventListener('submit', event => {
   event.preventDefault();
   for(const name of ['name','phone','email']){const field=inquiryForm.elements.namedItem(name);field.value=field.value.trim();}
   const invalid=[];
   for(const name of fields){const message=fieldError(name);markField(name,message);if(message)invalid.push(name);}
   updateErrorSummary();
   if(invalid.length){(invalid[0] === 'role' ? roleGroup.querySelector('input') : fieldControl(invalid[0])).focus();return;}
    if(inquiryForm.dataset.intake==='direct'){
      inquiryForm.dispatchEvent(new CustomEvent('cfinder:inquiry-valid'));
      return;
    }
    const data = new FormData(inquiryForm);
    const value = name => String(data.get(name) || '').trim();
    draftText = [
      'C-Finder ' + inquiryKind + '에 관해 문의드립니다.', '',
      `구분: ${value('role')}`, `이름: ${value('name')}`,
      `소속 학교·기관: ${value('school') || '미입력'}`,
      `연락처: ${value('phone') || '미입력'}`, `이메일: ${value('email')}`,
      `대상 학교급: ${value('grade') || '미정'}`,
      `예상 인원: ${value('count') ? `${value('count')}명` : '미정'}`,
      '', '문의 내용', value('message') || '신청 및 이용 방법을 안내해 주세요.'
    ].join('\n');
    draftBody.textContent = draftText;
    document.querySelector('#draft-mailto').href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draftText)}`;
    copyStatus.textContent = '';
    inquiryForm.hidden = true;
    draftPanel.hidden = false;
    draftPanel.focus({ preventScroll: true });
    draftPanel.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    track('inquiry_draft_prepared');
  });

  document.querySelector('#edit-inquiry').addEventListener('click', () => {
    draftPanel.hidden = true;
    inquiryForm.hidden = false;
    (inquiryForm.querySelector('[name=role]:checked') || inquiryForm.querySelector('[name=role]'))?.focus();
  });
  document.querySelector('#copy-draft').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`받는 사람: ${recipient}\n제목: ${subject}\n\n${draftText}`);
      copyStatus.textContent = '복사했습니다. 메일에 붙여넣어 전송해 주세요.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(draftBody);
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = '자동 복사가 지원되지 않습니다. 선택된 내용을 복사해 주세요.';
    }
  });
  document.querySelector('#draft-mailto').addEventListener('click', () => track('inquiry_mail_app_opened'));
}

const reachedDepths = new Set();
let scheduled = false;
function measureScroll() {
  const total = document.documentElement.scrollHeight - window.innerHeight;
  if (total > 0) {
    const depth = Math.min(100, ((window.scrollY + 2) / total) * 100);
    for (const milestone of [25, 50, 75, 100]) {
      if (depth >= milestone && !reachedDepths.has(milestone)) {
        reachedDepths.add(milestone);
        track('scroll_depth', { percent: milestone });
      }
    }
  }
  scheduled = false;
}
window.addEventListener('scroll', () => {
  if (!scheduled) { scheduled = true; requestAnimationFrame(measureScroll); }
}, { passive: true });
