// Compatibility entry for cached admin HTML.
import('./firebase-admin.js?v=20261211-final').catch(e=>{const p=document.querySelector('#admin-root .login p');if(p)p.textContent='인증 모듈을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.';console.error(e);});
