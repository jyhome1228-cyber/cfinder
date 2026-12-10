// Temporary announcement; disable here when the revision is finished.
import {loadPublicSettings} from './config/site-settings.js?v=20261210-entry';
const settings=await loadPublicSettings();
const internalInquiry = location.pathname.includes('/about/') && location.hash === '#contact' &&
  document.referrer && new URL(document.referrer).origin === location.origin;
const enabled=settings.maintenanceEnabled && !internalInquiry;

const dialog = document.getElementById('cf-maintenance-notice');
let seen = false;

function showNotice() {
  if (!enabled || seen || !dialog || typeof dialog.showModal !== 'function' || dialog.open) return;
  dialog.showModal();
  seen = true;

}
if (enabled && !seen && dialog) {
  const start = () => {
    const loader = document.getElementById('brand-loader');
    if (!loader || loader.hidden) { showNotice(); return; }
    const observer = new MutationObserver(() => {
      if (!loader.isConnected || loader.hidden) { observer.disconnect(); showNotice(); }
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    window.setTimeout(() => { observer.disconnect(); showNotice(); }, 4500);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}

