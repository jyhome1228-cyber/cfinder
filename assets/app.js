import { resolveTenant, applyTenantTheme } from './config/tenants.js';
import { parseRoute } from './core/router.js';
import { legacyPublicDestination } from './core/public-routes.js';
import { renderView, pageTitle } from './ui/views.js?v=20261214-search';
import { selectHomeDomain, handleHomeTabKey, TYPES } from './ui/home.js?v=20261214-search';
import { letterArt } from './ui/letter-art.js';
import { CHARACTER_INTROS } from './ui/character-cluster.js?v=20261214-intro';

const app = document.querySelector('#app');
const defaultPageTitle = document.title;
const standalonePage = ['programs', 'research', 'overview', 'types'].includes(document.body.dataset.page) ? document.body.dataset.page : null;
const standaloneContent = standalonePage ? app.querySelector('.cf-editorial')?.outerHTML : null;
// Preserve a usable type label if an externally hosted letter image is unavailable.
document.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.hasAttribute('data-letter-asset')) {
    event.target.closest('.cf-letter')?.classList.add('is-fallback');
  }
  if (event.target instanceof HTMLImageElement && event.target.closest('.cf-pair-art')) {
    event.target.closest('.cf-pair-art').classList.add('is-unavailable');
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
  // Don't interrupt a return from an internal page.
  let alreadyShown = true;
  try {
    alreadyShown = sessionStorage.getItem('cfinder:brand-intro:v3') === 'seen';
  } catch { /* storage restricted; skip optional brand animation */ }
  const isHomeEntry = location.hash === '' || location.hash === '#home';
  const fromInternalPage = ['about/', 'contact/', 'programs/', 'research/', 'overview/', 'types/'].some(path =>
    document.referrer.startsWith(location.origin + location.pathname + path)
  );
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shouldPlay = isHomeEntry && !reducedMotion && !alreadyShown && !fromInternalPage;
  if (!shouldPlay) {
    introLoader.remove();
  } else {
    introLoader.hidden = false;
    try { sessionStorage.setItem('cfinder:brand-intro:v3', 'seen'); } catch { /* optional visual state */ }
    window.setTimeout(closeBrandIntro, 760);
  }
}

const tenant = resolveTenant('');
applyTenantTheme(tenant);
document.querySelector('meta[name="theme-color"]').content = tenant.primaryColor;
let renderedPage;
let revealObserver;
function setMenu(open){const button=app.querySelector('[data-action="toggle-menu"]');if(!button)return;button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');app.querySelector('#cf-main-nav')?.classList.toggle('is-open',open);}
function render() {
  const legacyDestination = !standalonePage && legacyPublicDestination(location.hash, location.search);
  if (legacyDestination) {
    location.replace(legacyDestination);
    return;
  }
  let route = standalonePage ? {page:standalonePage} : parseRoute(location.hash);
  if (!['home','report','programs','research','overview','types'].includes(route.page)) {
    history.replaceState(null, '', location.pathname + location.search + '#home');
    route = {page:'home'};
  }
  document.title = route.page === 'report' ? 'C-Finder | ' + pageTitle(route.page) : defaultPageTitle;
  const isNavigation = renderedPage !== undefined;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(renderedPage!==route.page){
  revealObserver?.disconnect();
  if (renderedPage === undefined && app.dataset.initialPage === route.page) {
    delete app.dataset.initialPage;
  } else {
    app.innerHTML = renderView(route, {tenant,standaloneContent});
  }
  for (const img of app.querySelectorAll('img[data-letter-asset], .cf-pair-art img')) {
    if (img.complete && !img.naturalWidth) {
      img.closest('.cf-letter')?.classList.add('is-fallback');
      img.closest('.cf-pair-art')?.classList.add('is-unavailable');
    }
  }
  renderedPage=route.page;
  if (isNavigation && !reduceMotion) {
    app.querySelector('main')?.animate(
      [{opacity: 0.55, transform: 'translateY(6px)'}, {opacity: 1, transform: 'translateY(0)'}],
      {duration: 240, easing: 'ease-out'}
    );
  }
  if ('IntersectionObserver' in window && !reduceMotion) {
    revealObserver = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) target.classList.add('is-in-view');
        if (isIntersecting || !target.isConnected) revealObserver.unobserve(target);
      }
    }, { threshold: 0.25 });
    for (const target of app.querySelectorAll('.cf-integration-diagram, .cf-sample-bar, .cf-research-timeline, .cf-program-method .cf-education-flow, .school-links dl, .cf-character-gallery, .cf-pair-layout')) {
      revealObserver.observe(target);
    }
  }
  app.querySelector('#cf-riasec-dialog')?.addEventListener('close', () => {
    if (lastRiasecTrigger?.isConnected) lastRiasecTrigger.focus({preventScroll:true});
    lastRiasecTrigger = null;
  });
  }
  setMenu(false);
  for(const link of app.querySelectorAll('#cf-main-nav a')){if(link.getAttribute('href')===location.hash)link.setAttribute('aria-current',route.page==='report'?'page':'location');else if (!standalonePage) link.removeAttribute('aria-current');}
  const anchor = ['overview','types','guide','results-preview','faq'].includes(location.hash.slice(1)) ? document.getElementById(location.hash.slice(1)) : null;
  if (anchor) { requestAnimationFrame(() => {const target=anchor.querySelector('h2,h3')||anchor;
    const align=(behavior = 'instant')=>{
      if(!target.isConnected)return;
      const header=document.querySelector('.site-header');
      const offset=header && ['fixed','sticky'].includes(getComputedStyle(header).position)?header.getBoundingClientRect().height:0;
      window.scrollTo({top:window.scrollY+target.getBoundingClientRect().top-offset-24,behavior});
    };
    const smooth = isNavigation && !reduceMotion;
    align(smooth ? 'smooth' : 'instant');
    if (!smooth) {
      const initial = window.scrollY;
      document.fonts?.ready.then(() => { if (Math.abs(window.scrollY - initial) < 2) align(); });
    }
    const heading=anchor.querySelector('h2,h3');if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}}); }
  else { window.scrollTo({top:0,behavior:'instant'}); app.querySelector('#page-heading')?.focus({preventScroll:true}); }
}
let lastRiasecTrigger = null;
function openRiasecType(code, trigger) {
  const type = TYPES.find(item => item.code === code);
  const dialog = app.querySelector('#cf-riasec-dialog');
  if (!type || !dialog || typeof dialog.showModal !== 'function') return;
  const opening = !dialog.open;
  if (opening) lastRiasecTrigger = trigger;
  dialog.dataset.currentType = code;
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
  if (opening) { dialog.showModal(); dialog.querySelector('#cf-riasec-title')?.focus({preventScroll:true}); }
  else dialog.querySelector('[data-action="switch-riasec"][aria-pressed="true"]')?.focus({preventScroll:true});
}

function clearHeroIntroduction(team) {
  const active = team.querySelector('.cf-character-hit[aria-pressed="true"]');
  active?.setAttribute('aria-pressed','false');
  team.querySelector('.cf-cluster-member.is-speaking')?.classList.remove('is-speaking');
  const speech = team.querySelector('.cf-hero-speech');
  speech?.removeAttribute('data-character');
  if (speech) {
    const inner=speech.querySelector('.cf-hero-speech-inner');
    inner.hidden=true;
    inner.querySelector('strong').textContent='';
    inner.querySelector('span').textContent='';
  }
}
function introduceHeroCharacter(button) {
  const team = button.closest('.cf-hero-team');
  const intro = CHARACTER_INTROS[button.dataset.character];
  if (!team || !intro) return;
  const wasActive = button.getAttribute('aria-pressed') === 'true';
  clearHeroIntroduction(team);
  if (wasActive) return;
  button.setAttribute('aria-pressed','true');
  button.closest('.cf-cluster-member').classList.add('is-speaking');
  const speech=team.querySelector('.cf-hero-speech');
  speech.dataset.character=button.dataset.character;
  const inner=speech.querySelector('.cf-hero-speech-inner');
  inner.hidden=false;
  inner.querySelector('strong').textContent='안녕! 나는 '+intro[0]+'이야.';
  inner.querySelector('span').textContent=intro[1];
}

app.addEventListener('click', event => {
  const toggle = event.target.closest('[data-action="toggle-menu"]');
  if (toggle) {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    return;
  }
  const menuLink = event.target.closest('#cf-main-nav a');
  if (menuLink) {
    setMenu(false);
    if (!event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
        menuLink.hash && menuLink.href === location.href) {
      event.preventDefault();
      render();
      return;
    }
  }
  const typeTrigger = event.target.closest('button[data-action="open-riasec"]');
  if (typeTrigger && (standalonePage === 'types' || (!standalonePage && parseRoute(location.hash).page === 'home'))) {
    openRiasecType(typeTrigger.dataset.type, typeTrigger);
    return;
  }
  const typeSwitch = event.target.closest('button[data-action="switch-riasec"]');
  if (typeSwitch && app.querySelector('#cf-riasec-dialog')?.open) {
    openRiasecType(typeSwitch.dataset.type, lastRiasecTrigger);
    return;
  }
  const step = event.target.closest('[data-action="step-riasec"]');
  if (step) {
    const dialog=app.querySelector('#cf-riasec-dialog');
    const index=TYPES.findIndex(t=>t.code===dialog?.dataset.currentType);
    if (dialog?.open && index>=0) openRiasecType(TYPES[(index+Number(step.dataset.step)+TYPES.length)%TYPES.length].code,lastRiasecTrigger);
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
  const character = event.target.closest('button[data-action="introduce-hero-character"]');
  if (character) {
    introduceHeroCharacter(character);
    return;
  }
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === 'home-domain') selectHomeDomain(app, button.dataset.domain);
});
app.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    const team=app.querySelector('.cf-hero-team:has(.cf-character-hit[aria-pressed="true"])');
    if (team) { clearHeroIntroduction(team); }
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

document.addEventListener('click',event=>{if(!event.target.closest('.site-header'))setMenu(false);});
window.matchMedia('(min-width: 951px)').addEventListener('change',()=>setMenu(false));
window.addEventListener('hashchange', render);
render();
