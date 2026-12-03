// Temporary announcement; disable here when the revision is finished.
import {loadPublicSettings} from './config/site-settings.js';
const settings=await loadPublicSettings();
const enabled=settings.maintenanceEnabled;
const key = 'cfinder:maintenance-notice:20261202';
const dialog = document.getElementById('cf-maintenance-notice');
let seen = false;
try { seen = sessionStorage.getItem(key) === 'seen'; } catch {}
function showNotice() {
  if (!enabled || seen || !dialog || typeof dialog.showModal !== 'function' || dialog.open) return;
  dialog.showModal();
  seen = true;
  try { sessionStorage.setItem(key, 'seen'); } catch {}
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
