import { resolveTenant, applyTenantTheme } from './config/tenants.js';
import { parseRoute } from './core/router.js';
import { renderView, pageTitle } from './ui/views.js';
import { selectHomeDomain, handleHomeTabKey, TYPES } from './ui/home.js';
import { letterArt } from './ui/letter-art.js';

const app = document.querySelector('#app');
// Preserve a usable type label if an externally hosted letter image is unavailable.
document.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.hasAttribute('data-letter-asset')) {
    event.target.closest('.cf-letter')?.classList.add('is-fallback');
  }
}, true);
const introLoader = document.querySelector('#brand-loader');
function closeBrandIntro() {
  if (!introLoader || !introLoader.isConnected || introLoader.classList.contains('is-leaving')) return;
  introLoader.classList.add('is-leaving');
  window.setTimeout(() => introLoader.remove(), 240);
}
if (introLoader) {
  // A full brand intro is a first-home-visit experience, not a loading gate.
  // Don't interrupt a route change from About or a return from the assessment.
  let alreadyShown = true;
  try {
    alreadyShown = sessionStorage.getItem('cfinder:brand-intro:v2') === 'seen';
  } catch { /* storage restricted; skip optional brand animation */ }
  const isHomeEntry = location.hash === '' || location.hash === '#home';
  const fromAbout = document.referrer.startsWith(location.origin + location.pathname + 'about/');
  const forceReplay = new URLSearchParams(location.search).get('intro') === 'replay';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shouldPlay = isHomeEntry && !reducedMotion && (forceReplay || (!alreadyShown && !fromAbout));
  if (!shouldPlay) {
    introLoader.remove();
  } else {
    introLoader.hidden = false;
    try { sessionStorage.setItem('cfinder:brand-intro:v2', 'seen'); } catch { /* optional visual state */ }
    const finishTimer = window.setTimeout(closeBrandIntro, 3580);
    introLoader.querySelector('.cfinder-intro-skip')?.addEventListener('click', () => {
      window.clearTimeout(finishTimer);
      closeBrandIntro();
    });
  }
}
let reportMotionObserver = null;
let prePrintOpenDetails = [];
function setupReportMotion() {
  reportMotionObserver?.disconnect();
  reportMotionObserver = null;
  if (parseRoute(location.hash).page !== 'report') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const sections = [...app.querySelectorAll('.sr-section')];
  reportMotionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('sr-in-view');
      reportMotionObserver?.unobserve(entry.target);
    }
  }, { threshold: 0.1, rootMargin: '0px 0px 30px 0px' });
  sections.forEach(section => {
    section.classList.add('sr-motion-ready');
    reportMotionObserver.observe(section);
  });
}
function expandPrintableReport() {
  if (parseRoute(location.hash).page !== 'report') return;
  prePrintOpenDetails = [...app.querySelectorAll('.sr-page details:not([open])')];
  prePrintOpenDetails.forEach(details => { details.open = true; });
  app.querySelectorAll('.sr-section').forEach(section => section.classList.add('sr-in-view'));
}
function restorePrintableReport() {
  prePrintOpenDetails.forEach(details => { if (details.isConnected) details.open = false; });
  prePrintOpenDetails = [];
}
window.addEventListener('beforeprint', expandPrintableReport);
window.addEventListener('afterprint', restorePrintableReport);

const tenant = resolveTenant(location.search);
applyTenantTheme(tenant);
document.querySelector('meta[name="theme-color"]').content = tenant.primaryColor;
function render() {
  let route = parseRoute(location.hash);
  if (!['home','report','institutions'].includes(route.page)) {
    history.replaceState(null, '', location.pathname + location.search + '#home');
    route = {page:'home'};
  }
  document.title = 'C-Finder | ' + pageTitle(route.page);
  app.innerHTML = renderView(route, {tenant});
  setupReportMotion();
  app.querySelector('#cf-riasec-dialog')?.addEventListener('close', () => {
    if (lastRiasecTrigger?.isConnected) lastRiasecTrigger.focus({preventScroll:true});
    lastRiasecTrigger = null;
  });
  const anchor = ['overview','types','guide','results-preview','faq'].includes(location.hash.slice(1)) ? document.getElementById(location.hash.slice(1)) : null;
  if (anchor) { requestAnimationFrame(() => anchor.scrollIntoView({block:'start',behavior:'instant'})); }
  else { window.scrollTo({top:0,behavior:'instant'}); app.querySelector('#page-heading')?.focus({preventScroll:true}); }
}
let lastRiasecTrigger = null;
function openRiasecType(code, trigger) {
  const type = TYPES.find(item => item.code === code);
  const dialog = app.querySelector('#cf-riasec-dialog');
  if (!type || !dialog || typeof dialog.showModal !== 'function') return;
  if (!dialog.open) {
    lastRiasecTrigger = trigger;
    dialog.showModal();
  }
  dialog.querySelector('[data-riasec-art]').innerHTML = letterArt(type.code, 'modal', true);
  dialog.querySelector('[data-riasec-focus]').textContent = `RIASEC ${type.code}`;
  dialog.querySelector('#cf-riasec-title').textContent = type.name;
  dialog.querySelector('#cf-riasec-description').textContent = type.trait;
  dialog.querySelector('[data-riasec-activity]').textContent = type.activity;
  const jobs = dialog.querySelector('[data-riasec-jobs]');
  jobs.replaceChildren(...type.jobs.map(job => {
    const item = document.createElement('li');
    item.textContent = job;
    return item;
  }));
  dialog.scrollTop = 0;
  dialog.querySelectorAll('[data-action="switch-riasec"]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.type === type.code));
  });
  dialog.querySelector('[data-action="close-riasec"]')?.focus();
}

app.addEventListener('click', event => {
  const toggle = event.target.closest('[data-action="toggle-menu"]');
  if (toggle) {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    app.querySelector('#cf-main-nav')?.classList.toggle('is-open', open);
    return;
  }
  if (event.target.closest('#cf-main-nav a')) {
    const menu = app.querySelector('[data-action="toggle-menu"]');
    menu?.setAttribute('aria-expanded','false');
    menu?.setAttribute('aria-label','메뉴 열기');
    app.querySelector('#cf-main-nav')?.classList.remove('is-open');
  }
  const typeTrigger = event.target.closest('button[data-action="open-riasec"]');
  if (typeTrigger && parseRoute(location.hash).page === 'home') {
    openRiasecType(typeTrigger.dataset.type, typeTrigger);
    return;
  }
  const typeSwitch = event.target.closest('button[data-action="switch-riasec"]');
  if (typeSwitch && app.querySelector('#cf-riasec-dialog')?.open) {
    openRiasecType(typeSwitch.dataset.type, lastRiasecTrigger);
    return;
  }
  const typeDismiss = event.target.closest('button[data-action="close-riasec"]');
  if (typeDismiss) {
    typeDismiss.closest('dialog')?.close();
    return;
  }
  const backdrop = event.target;
  if (backdrop instanceof HTMLDialogElement && backdrop.id === 'cf-riasec-dialog') {
    const rect = backdrop.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) backdrop.close();
    return;
  }
  const character = event.target.closest('button[data-action="play-hero-character"]');
  if (character && parseRoute(location.hash).page === 'home') {
    const reaction = character.querySelector('.cf-hero-reaction');
    if (reaction) reaction.textContent = '반가워요!';
    character.classList.remove('is-reacting');
    // Restart a short reaction each time, including on touch and keyboard activation.
    void character.offsetWidth;
    character.classList.add('is-reacting');
    return;
  }
  const printButton = event.target.closest('button[data-action="print-sample-report"]');
  if (printButton && parseRoute(location.hash).page === 'report') {
    window.print();
    return;
  }
  const reportJump = event.target.closest('button[data-sr-scroll]');
  if (reportJump && parseRoute(location.hash).page === 'report') {
    const target = app.querySelector('#' + reportJump.dataset.srScroll);
    if (!target) return;
    app.querySelectorAll('button[data-sr-scroll]').forEach(button => {
      if (button === reportJump) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    return;
  }
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === 'home-domain') selectHomeDomain(app, button.dataset.domain);
});
app.addEventListener('animationend', event => {
  if (event.target instanceof HTMLButtonElement &&
      event.target.matches('[data-action="play-hero-character"]') &&
      event.animationName === 'cfHeroTap') {
    event.target.classList.remove('is-reacting');
  }
});

app.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    const menu = app.querySelector('[data-action="toggle-menu"][aria-expanded="true"]');
    if (menu) {menu.click(); menu.focus();}
  }
  handleHomeTabKey(event, app);
});

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  const main = document.querySelector('#main');
  main?.focus();
  main?.scrollIntoView({ block: 'start' });
});

window.addEventListener('hashchange', render);
render();
