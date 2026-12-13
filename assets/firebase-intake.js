// Attach the form handler before loading the optional network client.
// A failed CDN request must leave a visible, recoverable inquiry flow.
const form = document.querySelector('#inquiry-form');
const done = document.querySelector('#inquiry-success');

if (form && done && form.dataset.intake === 'direct') setupDirectInquiry();

function setupDirectInquiry() {
  const button = form.querySelector('[type="submit"]');
  const status = document.querySelector('#inquiry-submit-status');
  const alternative = document.querySelector('#inquiry-alternative');
  let busy = false;
  let sent = false;
  let clientPromise;

  function loadClient() {
    if (!clientPromise) {
      clientPromise = Promise.all([
        import('./firebase.js'),
        import('https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js')
      ]).then(([{ db }, client]) => ({ db, ...client })).catch(error => {
        clientPromise = undefined;
        throw error;
      });
    }
    return clientPromise;
  }

  async function readyClient() {
    let timeout;
    try {
      // A timeout here cannot create an inquiry: no write has started yet.
      return await Promise.race([
        loadClient(),
        new Promise((_, reject) => {
          timeout = window.setTimeout(() => reject(new Error('client-unavailable')), 12000);
        })
      ]);
    } finally {
      window.clearTimeout(timeout);
    }
  }

  form.dataset.intakeReady = 'true';
  form.dispatchEvent(new CustomEvent('cfinder:intake-ready'));

  form.addEventListener('cfinder:inquiry-valid', async () => {
    if (busy || sent || !form.elements.consent.checked) return;
    const data = new FormData(form);
    const value = key => String(data.get(key) || '').trim();
    const params = new URLSearchParams(location.search);
    const payload = Object.fromEntries(['role', 'name', 'school', 'phone', 'email', 'grade', 'count', 'message'].map(key => [key, value(key)]));
    payload.kind = params.get('camp') === 'middle' ? 'middle' : params.get('camp') === 'high' ? 'high' : params.get('intent') === 'program' ? 'program' : 'assessment';
    const limits = { role: 20, name: 60, school: 100, phone: 30, email: 160, grade: 30, count: 6, message: 1500, kind: 20 };
    const validCount = !payload.count || (Number.isInteger(Number(payload.count)) && Number(payload.count) >= 1 && Number(payload.count) <= 100000);
    if (Object.entries(limits).some(([key, limit]) => payload[key].length > limit) ||
        !['교사', '교육기관 담당자', '학부모', '기타'].includes(payload.role) || !payload.name ||
        !form.elements.email.validity.valid || !payload.email || !validCount) {
      status.textContent = '입력 항목을 확인해 주세요. 이름, 이메일, 구분은 필수이며 입력 길이를 초과할 수 없습니다.';
      return;
    }
    if (navigator.onLine === false) {
      status.textContent = '인터넷 연결을 확인한 뒤 다시 접수해 주세요. 입력하신 내용은 유지됩니다.';
      return;
    }
    if (payload.count) payload.count = String(Number(payload.count));

    busy = true;
    button.disabled = true;
    button.textContent = '접수 중입니다…';
    form.setAttribute('aria-busy', 'true');
    status.textContent = '';
    if (alternative) alternative.hidden = true;
    const controls = Array.from(form.elements).filter(control => control !== button);
    const disabledStates = controls.map(control => control.disabled);
    controls.forEach(control => { control.disabled = true; });
    let pendingNotice;
    try {
      const { db, addDoc, collection, serverTimestamp } = await readyClient();
      // Keep a single write in flight. A slow acknowledgement is not a failed
      // submission, so never start a second write after the display timeout.
      pendingNotice = window.setTimeout(() => {
        status.textContent = '접수 확인이 늦어지고 있습니다. 중복 접수를 막기 위해 잠시 기다려 주세요.';
        if (alternative) alternative.hidden = false;
      }, 15000);
      const { kind, ...fields } = payload;
      await addDoc(collection(db, 'inquiries'), {
        kind, fields: { ...fields, consent: true }, source: '/contact/', status: 'new', createdAt: serverTimestamp()
      });
      sent = true;
      form.hidden = true;
      done.hidden = false;
      form.reset();
      done.focus({ preventScroll: true });
      done.scrollIntoView({ block: 'center', behavior: 'instant' });
    } catch (error) {
      console.warn('C-Finder inquiry submission failed:', String(error?.code || error?.message || 'unknown'));
      status.textContent = '문의 접수를 완료하지 못했습니다. 입력하신 내용은 유지됩니다. 잠시 후 다시 시도해 주세요.';
      if (alternative) alternative.hidden = false;
    } finally {
      window.clearTimeout(pendingNotice);
      busy = false;
      form.removeAttribute('aria-busy');
      controls.forEach((control, index) => { control.disabled = disabledStates[index]; });
      button.disabled = sent;
      button.textContent = sent ? '접수 완료' : '문의 접수하기';
    }
  });
}
