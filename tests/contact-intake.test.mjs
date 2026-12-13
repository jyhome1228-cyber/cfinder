import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Execute the real page handler with an isolated form and network client. This
// checks acknowledgement, failure and retry behavior without writing inquiries.
const source = (await readFile(new URL('../assets/firebase-intake.js', import.meta.url), 'utf8'))
  .replace(/\bimport\(/g, 'loadModule(');

function harness({ search = '', offline = false, clientFailure = false, clientPending = false } = {}) {
  const values = { role: '교사', name: '문의 검증', school: '', phone: '', email: 'qa@example.com', grade: '중학생', count: '100', message: '검사 운영 문의', consent: 'on' };
  const elements = Object.entries(values).map(([name, value]) => ({ name, value, disabled: false, checked: name === 'consent', validity: { valid: true } }));
  for (const element of elements) elements[element.name] = element;
  const button = { disabled: false, textContent: '문의 접수하기' };
  elements.push(button);
  const listeners = new Map();
  const form = {
    dataset: { intake: 'direct' }, elements, hidden: false, attributes: {},
    querySelector: () => button,
    addEventListener: (name, handler) => listeners.set(name, handler),
    dispatchEvent: event => listeners.get(event.type)?.(event),
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    reset() { for (const element of elements) { if (element.name) element.value = ''; } }
  };
  const status = { textContent: '' }, alternative = { hidden: true };
  const done = { hidden: true, focused: false, focus() { this.focused = true; }, scrollIntoView() {} };
  const nodes = { '#inquiry-form': form, '#inquiry-success': done, '#inquiry-submit-status': status, '#inquiry-alternative': alternative };
  const writes = [], timers = new Map();
  let timerId = 0, loadCount = 0, resolveWrite, rejectWrite;
  const firestore = {
    collection: () => ({}), serverTimestamp: () => 'mock-time',
    addDoc: (_, payload) => {
      writes.push(payload);
      return new Promise((resolve, reject) => { resolveWrite = resolve; rejectWrite = reject; });
    }
  };
  const scope = {
    document: { querySelector: selector => nodes[selector] },
    location: { search }, navigator: { onLine: !offline }, URLSearchParams,
    FormData: class { constructor(target) { this.target = target; } get(name) { return this.target.elements[name]?.value; } },
    CustomEvent: class { constructor(type) { this.type = type; } },
    console: { warn() {} },
    window: { setTimeout(handler, delay) { const id = ++timerId; timers.set(id, { handler, delay }); return id; }, clearTimeout(id) { timers.delete(id); } },
    loadModule: async specifier => {
      loadCount++;
      if (clientFailure) throw new Error('network failure');
      if (clientPending) return new Promise(() => {});
      return specifier === './firebase.js' ? { db: {} } : firestore;
    }
  };
  vm.runInNewContext(source, scope);
  return {
    form, done, button, status, alternative, writes, timers,
    submit: () => listeners.get('cfinder:inquiry-valid')(),
    acknowledge: () => resolveWrite({ id: 'mock-id' }),
    reject: () => rejectWrite({ code: 'permission-denied' }),
    fireTimer(delay) { const entry = [...timers].find(([, timer]) => timer.delay === delay); assert.ok(entry, `timer ${delay} exists`); timers.delete(entry[0]); entry[1].handler(); },
    get loadCount() { return loadCount; }
  };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('only an acknowledged inquiry opens success; duplicate submissions stay single-flight', async () => {
  const state = harness();
  const submission = state.submit();
  await flush();
  assert.equal(state.writes.length, 1);
  assert.equal(state.done.hidden, true);
  assert.equal(state.button.disabled, true);
  assert.equal(state.form.elements.name.disabled, true);
  await state.submit();
  assert.equal(state.writes.length, 1);
  state.acknowledge(); await submission;
  assert.equal(state.done.hidden, false);
  assert.equal(state.done.focused, true);
  assert.equal(state.form.hidden, true);
  assert.equal(state.form.elements.name.disabled, false);
  await state.submit();
  assert.equal(state.writes.length, 1);
});

test('failed writes keep entered values and allow a new attempt with plain language', async () => {
  const state = harness({ search: '?camp=high' });
  const first = state.submit(); await flush(); state.reject(); await first;
  assert.equal(state.done.hidden, true);
  assert.equal(state.form.elements.name.value, '문의 검증');
  assert.equal(state.form.elements.name.disabled, false);
  assert.equal(state.button.disabled, false);
  assert.equal(state.alternative.hidden, false);
  assert.doesNotMatch(state.status.textContent, /Firebase|서버|권한|오류 코드|permission-denied|unavailable|SDK/i);
  const retry = state.submit(); await flush();
  assert.equal(state.writes.length, 2);
  assert.equal(state.writes[1].kind, 'high');
  state.acknowledge(); await retry;
  assert.equal(state.done.hidden, false);
});

test('a slow acknowledgement shows guidance without unlocking a duplicate write', async () => {
  const state = harness(); const submission = state.submit(); await flush();
  state.fireTimer(15000);
  assert.match(state.status.textContent, /접수 확인이 늦어지고 있습니다/);
  assert.equal(state.button.disabled, true);
  assert.equal(state.done.hidden, true);
  await state.submit(); assert.equal(state.writes.length, 1);
  state.acknowledge(); await submission;
  assert.equal(state.done.hidden, false);
  assert.equal(state.timers.size, 0);
});

test('client load failure and timeout do not submit and leave a recoverable form', async () => {
  for (const options of [{ clientFailure: true }, { clientPending: true }]) {
    const state = harness(options); const submission = state.submit(); await flush();
    if (options.clientPending) state.fireTimer(12000);
    await submission;
    assert.equal(state.writes.length, 0);
    assert.equal(state.done.hidden, true);
    assert.equal(state.form.hidden, false);
    assert.equal(state.button.disabled, false);
    assert.equal(state.form.elements.email.value, 'qa@example.com');
    assert.match(state.status.textContent, /입력하신 내용은 유지됩니다/);
  }
});

test('offline and invalid enquiries never start a write', async () => {
  const offline = harness({ offline: true }); await offline.submit();
  assert.equal(offline.loadCount, 0); assert.equal(offline.writes.length, 0);
  assert.match(offline.status.textContent, /인터넷 연결/);
  const invalid = harness(); invalid.form.elements.count.value = '0'; await invalid.submit();
  assert.equal(invalid.loadCount, 0); assert.equal(invalid.writes.length, 0);
  assert.equal(invalid.done.hidden, true);
});

test('the original assessment and middle/high camp intents are retained in the inquiry', async () => {
  for (const [search, kind] of [['', 'assessment'], ['?intent=program', 'program'], ['?camp=middle', 'middle'], ['?camp=high', 'high']]) {
    const state = harness({ search }); const submission = state.submit(); await flush();
    assert.equal(state.writes[0].kind, kind);
    assert.equal(state.writes[0].fields.consent, true);
    assert.equal(state.writes[0].fields.count, '100');
    state.acknowledge(); await submission;
  }
});
