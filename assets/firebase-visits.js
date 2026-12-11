import {db} from './firebase.js';
import {addDoc,collection,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
const p=location.pathname.replace(/index\.html$/,'').split('/').filter(Boolean).pop()||'home';
const page=['programs','research','about','contact','overview','types'].includes(p)?p:'home';
let sessionStart=false;
try{sessionStart=!sessionStorage.getItem('cfinder:visit');sessionStorage.setItem('cfinder:visit','1');}catch{}
addDoc(collection(db,'page_views'),{page,sessionStart,createdAt:serverTimestamp()}).catch(()=>{});
