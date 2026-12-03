import {adminConfig} from './config.js';
import {MENU,METRICS,metricValue,validAdminSession,endpoint} from './model.js';
const root=document.getElementById('admin-root');
let session=null,csrf='',metrics=null,active='dashboard',busy=false;
const logo='<img src="../assets/brand/cfinder-official-logo.svg" alt="C-Finder" width="152" height="38">';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function request(path,options={}) {
 const headers={'Accept':'application/json',...(options.body?{'Content-Type':'application/json'}:{}),...(csrf?{'X-CSRF-Token':csrf}:{})};
 const response=await fetch(endpoint(adminConfig.apiBase,path),{credentials:'include',cache:'no-store',...options,headers});
 if(!response.ok)throw Error(response.status===401||response.status===403?'관리자 권한을 확인해 주세요.':'서버에 연결하지 못했습니다.');
 return response.json();
}
function login(message=''){
 const configured=Boolean(adminConfig.apiBase);
 root.innerHTML='<section class="login">'+logo+'<h1>관리자 로그인</h1><p>승인된 관리자 계정으로 로그인해 주세요.</p><form id="login-form"><label for="email">이메일</label><input id="email" type="email" autocomplete="username" required '+(configured?'':'disabled')+'><label for="password">비밀번호</label><input id="password" type="password" autocomplete="current-password" required '+(configured?'':'disabled')+'><button type="submit" '+(configured?'':'disabled')+'>로그인</button><p class="status" role="status">'+esc(message||(!configured?'인증 서비스 연결 전입니다. 관리자 로그인은 아직 사용할 수 없습니다.':''))+'</p></form><a href="../">홈페이지로 돌아가기</a></section>';
}
function dashboard(){
 if(!validAdminSession(session)){login();return;}
 const title=MENU.find(([id])=>id===active)?.[1]||'대시보드';
 root.innerHTML='<div class="admin-frame"><aside><a href="../">'+logo+'</a><nav aria-label="관리자 메뉴">'+MENU.map(([id,label])=>'<button data-menu="'+id+'" '+(id===active?'aria-current="page"':'')+'>'+label+'</button>').join('')+'</nav></aside><div class="admin-main"><header><strong>C-Finder 관리자</strong><div><span>'+esc(session.user.email)+'</span><button data-action="logout">로그아웃</button></div></header><section class="admin-content"><h1>'+title+'</h1>'+(active==='dashboard'?'<div class="metrics">'+METRICS.map(([id,label,unit])=>'<article><p>'+label+'</p><strong>'+metricValue(metrics?.[id])+'</strong><span>'+unit+'</span></article>').join('')+'</div><section class="panel"><h2>방문자 추이</h2><p>통계 연동 전에는 수치를 표시하지 않습니다.</p></section><section class="panel"><h2>최근 도입 문의</h2><p>문의 데이터 연동 예정</p></section>':'<section class="panel"><h2>'+title+'</h2><p>해당 기능은 데이터 연동 후 사용할 수 있습니다.</p></section>')+'</section></div></div>';
}
async function loadMetrics(){try{metrics=await request('admin/metrics');}catch{metrics=null;}if(validAdminSession(session))dashboard();}
root.addEventListener('submit',async event=>{
 if(event.target.id!=='login-form')return;event.preventDefault();if(busy||!adminConfig.apiBase)return;
 busy=true;const form=event.target;const button=form.querySelector('button');button.disabled=true;
 try{const data=await request('auth/login',{method:'POST',body:JSON.stringify({email:form.querySelector('#email').value.trim(),password:form.querySelector('#password').value})});if(!validAdminSession(data))throw Error('관리자 권한이 없습니다.');session=data;csrf=data.csrfToken||'';dashboard();await loadMetrics();}
 catch(error){session=null;login(error.message);}finally{busy=false;}
});
root.addEventListener('click',async event=>{
 const menu=event.target.closest('[data-menu]');if(menu&&validAdminSession(session)){active=menu.dataset.menu;dashboard();return;}
 if(event.target.closest('[data-action="logout"]')){try{await request('auth/logout',{method:'POST'});}catch{login('서버 로그아웃을 확인하지 못했습니다. 브라우저를 닫고 다시 시도해 주세요.');session=null;csrf='';metrics=null;return;}session=null;csrf='';metrics=null;login('로그아웃되었습니다.');}
});
async function init(){if(!adminConfig.apiBase){login();return;}try{const data=await request('auth/session');if(!validAdminSession(data)){login();return;}session=data;csrf=data.csrfToken||'';dashboard();await loadMetrics();}catch{login();}}
init();
