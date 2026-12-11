import {adminConfig} from './config.js';
import {MENU,METRICS,metricValue,validAdminSession,endpoint} from './model.js';
import {listPath,validList,renderRecords,renderDetail,consultationPayload} from './inquiries.js';
import {analyticsPath,validAnalytics,renderAnalytics} from './analytics.js';
import {eventsPath,validEvents,renderEvents} from './events.js';
import {validContent,contentPayload,renderContent} from './content.js';
import {validSettings,settingsPayload,renderSettings,renderExport,exportPayload,exportCsv,renderAccount} from './operations.js';
const root=document.getElementById('admin-root');
const menuItems = Array.isArray(adminConfig.sections)
  ? MENU.filter(([id]) => adminConfig.sections.includes(id))
  : MENU;
const initialSection = menuItems[0]?.[0];
let opsState={data:null,loading:false,error:''},opsRevision=0,authEpoch=0;
let eventState={period:'week',data:null,loading:false,error:''},contentState={data:null,loading:false,error:''},extraRevision=0;
let analyticsState={period:'week',data:null,loading:false,error:''},analyticsRevision=0;
let recordState={filters:{},data:null,loading:false,error:''},recordRevision=0,recordTrigger=null;
let session=null,csrf='',metrics=null,active=initialSection,busy=false;
const logo='<img src="../assets/brand/cfinder-official-logo.svg" alt="C-Finder" width="152" height="38">';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function request(path,options={}) {
 const epoch=authEpoch;
 const method=(options.method||'GET').toUpperCase();
 if(!['GET','HEAD'].includes(method)&&path!=='auth/login'&&!csrf)throw Error('보안 인증을 다시 확인해 주세요.');
 const headers={'Accept':'application/json',...(options.body?{'Content-Type':'application/json'}:{}),...(csrf?{'X-CSRF-Token':csrf}:{})};
 let response;
 try {
   response=await fetch(endpoint(adminConfig.apiBase,path),{credentials:'include',cache:'no-store',redirect:'error',...options,headers});
 } catch {
   throw Error('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
 }
 if(epoch!==authEpoch)throw Error('세션이 변경되었습니다.');
 if(path==='auth/session' && response.status===401) return null;
 if(response.status===401||response.status===403){
   const message = response.status===403 ? '이 계정의 관리자 권한을 확인해 주세요.'
     : path==='auth/login' ? '이메일과 비밀번호를 확인해 주세요.' : '로그인이 만료되었습니다. 다시 로그인해 주세요.';
   if(path!=='auth/session' && path!=='auth/login') login(message);
   throw Error(message);
 }
 if(response.status===400){
   if(path==='admin/settings') throw Error('입력한 주소를 확인해 주세요. 허용된 도메인의 HTTPS 주소만 저장할 수 있습니다.');
   if(path==='admin/export/inquiries') throw Error('조회 기간을 확인한 뒤 다시 시도해 주세요.');
   throw Error('입력한 내용을 확인해 주세요.');
 }
 if(path==='admin/export/inquiries' && response.status===422) throw Error('조회 결과가 10,000건을 넘습니다. 기간을 줄여 다시 다운로드해 주세요.');
 if(response.status===409)throw Error('다른 변경 사항이 있습니다. 다시 조회해 주세요.');
 if(!response.ok)throw Error('서버에 연결하지 못했습니다.');
 const data = response.status===204 ? null : await response.json();
 if(epoch!==authEpoch)throw Error('세션이 변경되었습니다.');
 return data;
}
function login(message=''){
 authEpoch++;opsRevision++;opsState={data:null,loading:false,error:''};active=initialSection;
 session=null;csrf='';metrics=null;
 extraRevision++;eventState={period:'week',data:null,loading:false,error:''};contentState={data:null,loading:false,error:''};
 analyticsRevision++;analyticsState={period:'week',data:null,loading:false,error:''};
 recordRevision++;recordState={filters:{},data:null,loading:false,error:''};
 const configured=Boolean(adminConfig.apiBase);
 if(!configured){
   root.innerHTML='<section class="login">'+logo+'<h1>사이트 관리</h1><p>운영 계정 연결을 준비하고 있습니다. 방문자 통계와 문의 접수 화면을 미리 살펴보세요.</p><a href="./preview.html" style="display:block;text-align:center;background:#1957ef;color:white;padding:12px;border-radius:8px;margin:20px 0">관리자 화면 미리보기</a><a href="../">홈페이지로 돌아가기</a></section>';
   return;
 }
 const status = esc(message || (!configured ? '인증 서비스 연결 전입니다. 관리자 로그인은 아직 사용할 수 없습니다.' : ''));
 const statusLine = status ? '<p class="status" role="status">'+status+'</p>' : '';
 const form = configured && adminConfig.loginMode==='oidc'
   ? '<form id="oidc-login-form" method="post" action="'+esc(endpoint(adminConfig.apiBase,'auth/login'))+'"><button type="submit">조직 계정으로 로그인</button>'+statusLine+'</form>'
   : '<form id="login-form"><label for="email">이메일</label><input id="email" type="email" autocomplete="username" required '+(configured?'':'disabled')+'><label for="password">비밀번호</label><input id="password" type="password" autocomplete="current-password" required '+(configured?'':'disabled')+'><button type="submit" '+(configured?'':'disabled')+'>로그인</button>'+statusLine+'</form>';
 root.innerHTML='<section class="login">'+logo+'<h1>관리자 로그인</h1><p>승인된 관리자 계정으로 로그인해 주세요.</p>'+form+'<a href="../">홈페이지로 돌아가기</a></section>';
}
function recordKind(){return active==='consultations'?'inquiries':active;}
function isRecordPage(){return ['inquiries','customers','consultations'].includes(active);}
function dashboard(){
 if(!validAdminSession(session)){login();return;}
 const title=menuItems.find(([id])=>id===active)?.[1]||'대시보드';
 root.innerHTML='<div class="admin-frame"><aside><a href="../">'+logo+'</a><nav aria-label="관리자 메뉴">'+menuItems.map(([id,label])=>'<button data-menu="'+id+'" '+(id===active?'aria-current="page"':'')+'>'+label+'</button>').join('')+'</nav></aside><div class="admin-main"><header><strong>C-Finder 관리자</strong><div><span>'+esc(session.user.email)+'</span><button data-action="logout">로그아웃</button></div></header><section class="admin-content"><h1>'+title+'</h1>'+(active==='dashboard'?'<div class="metrics">'+METRICS.map(([id,label,unit])=>'<article><p>'+label+'</p><strong>'+metricValue(metrics?.[id])+'</strong><span>'+unit+'</span></article>').join('')+'</div><section class="panel"><div class="dashboard-panel-head"><h2>방문자 추이</h2><button data-menu="analytics">통계 보기</button></div><p>방문 세션과 페이지뷰를 기간별로 확인합니다.</p></section><section class="panel"><div class="dashboard-panel-head"><h2>문의 접수</h2><button data-menu="inquiries">문의 목록</button></div><p>접수 내역과 상담 상태를 확인합니다.</p></section>':isRecordPage()?renderRecords(recordKind(),recordState):active==='analytics'?renderAnalytics(analyticsState):active==='events'?renderEvents(eventState):active==='content'?renderContent(contentState):active==='settings'?renderSettings(opsState):active==='export'?renderExport():active==='accounts'?renderAccount(session):'<section class="panel"><h2>'+title+'</h2><p>해당 기능은 데이터 연동 후 사용할 수 있습니다.</p></section>')+'</section></div></div>';
}
async function loadRecords(filters={}){
 if(!validAdminSession(session)||!isRecordPage())return;
 const kind=recordKind(),page=active,revision=++recordRevision;
 recordState={filters,data:null,loading:true,error:''};dashboard();
 try{const data=await request(listPath(kind,filters));if(!validList(data))throw Error('데이터 형식을 확인해 주세요.');if(revision!==recordRevision||!validAdminSession(session)||active!==page)return;recordState={filters,data,loading:false,error:''};}
 catch(error){if(revision!==recordRevision||!validAdminSession(session)||active!==page)return;recordState={filters,data:null,loading:false,error:error.message};}
 dashboard();
}
async function openRecord(id,button){
 if(!validAdminSession(session)||!isRecordPage())return;
 const kind=recordKind(),page=active,revision=recordRevision;button.disabled=true;
 try{const row=await request('admin/'+kind+'/'+encodeURIComponent(id));if(revision!==recordRevision||!validAdminSession(session)||active!==page)return;if(!row||row.id!==id)throw Error('상세 데이터를 확인해 주세요.');
 const d=document.createElement('dialog');d.className='record-dialog';d.setAttribute('aria-label',kind==='inquiries'?'문의 상세':'고객 상세');d.innerHTML=renderDetail(kind,row);root.append(d);recordTrigger=button;d.addEventListener('close',()=>{d.remove();if(recordTrigger?.isConnected)recordTrigger.focus();recordTrigger=null;});d.showModal();
 }catch(error){if(validAdminSession(session)&&revision===recordRevision&&active===page){recordState.error=error.message;dashboard();}}finally{if(button.isConnected)button.disabled=false;}
}
async function loadAnalytics(period='week'){
 if(!validAdminSession(session)||active!=='analytics')return;
 const revision=++analyticsRevision;analyticsState={period,data:null,loading:true,error:''};dashboard();
 try{const data=await request(analyticsPath(period));if(!validAnalytics(data))throw Error('통계 데이터 형식을 확인해 주세요.');if(revision!==analyticsRevision||active!=='analytics'||!validAdminSession(session))return;analyticsState={period,data,loading:false,error:''};}
 catch(error){if(revision!==analyticsRevision||active!=='analytics'||!validAdminSession(session))return;analyticsState={period,data:null,loading:false,error:error.message};}
 dashboard();
}
async function saveConsultation(form){
 if(!validAdminSession(session))return;
 const status=form.querySelector('[data-consultation-status]'),button=form.querySelector('button[type="submit"]'),dialog=form.closest('dialog'),id=form.dataset.id,revision=recordRevision;
 if(button.disabled)return;
 if(!csrf){status.textContent='보안 인증을 다시 확인해 주세요.';return;}
 button.disabled=true;status.textContent='저장 중입니다.';
 try{
 const data=new FormData(form);const payload=consultationPayload(String(data.get('status')),String(data.get('note')),form.dataset.version);
 const row=await request('admin/inquiries/'+encodeURIComponent(id)+'/consultation',{method:'POST',body:JSON.stringify(payload)});
 if(!validAdminSession(session)||revision!==recordRevision||!dialog?.isConnected)return;
 if(!row||row.id!==id||row.status!==payload.status||typeof row.updatedAt!=='string'||!row.updatedAt||!Array.isArray(row.history))throw Error('저장 결과를 확인하지 못했습니다. 다시 조회해 주세요.');
 dialog.innerHTML=renderDetail('inquiries',row);dialog.querySelector('[data-consultation-status]').textContent='저장했습니다.';
 const list=recordState.data;if(list){list.items=list.items.map(item=>item.id===id?{...item,status:row.status}:item).filter(item=>!recordState.filters.status||item.status===recordState.filters.status);}
 const closeRefresh=()=>{if(validAdminSession(session)&&isRecordPage())loadRecords(recordState.filters);};dialog.addEventListener('close',closeRefresh,{once:true});
 }catch(error){if(status.isConnected)status.textContent=error.message;}finally{if(button.isConnected)button.disabled=false;}
}
async function loadExtra(kind,period='week'){
 if(!validAdminSession(session)||active!==kind||!['events','content'].includes(kind))return;
 const revision=++extraRevision;
 const set=state=>{if(kind==='events')eventState={period,...state};else contentState=state;};
 set({data:null,loading:true,error:''});dashboard();
 try{const data=await request(kind==='events'?eventsPath(period):'admin/content');if(!(kind==='events'?validEvents(data):validContent(data)))throw Error('데이터 형식을 확인해 주세요.');if(revision!==extraRevision||active!==kind||!validAdminSession(session))return;set({data,loading:false,error:''});}
 catch(error){if(revision!==extraRevision||active!==kind||!validAdminSession(session))return;set({data:null,loading:false,error:error.message});}
 dashboard();
}
async function saveContent(form){
 if(!validAdminSession(session)||active!=='content')return;
 const button=form.querySelector('button[type="submit"]'),status=form.querySelector('[data-content-status]'),revision=extraRevision;
 if(button.disabled)return;if(!csrf){status.textContent='보안 인증을 다시 확인해 주세요.';return;}
 button.disabled=true;status.textContent='저장 중입니다.';
 try{
 const payload=contentPayload(form.dataset.key,String(new FormData(form).get('draft')),form.dataset.version);
 const row=await request('admin/content/'+encodeURIComponent(form.dataset.key)+'/draft',{method:'PUT',body:JSON.stringify(payload)});
 if(!validAdminSession(session)||active!=='content'||revision!==extraRevision||!form.isConnected)return;
 if(!validContent({items:[row]})||row.key!==form.dataset.key||row.draft!==payload.draft)throw Error('저장 결과를 확인하지 못했습니다.');
 form.dataset.version=row.version;form.querySelector('textarea').value=row.draft;
 if(contentState.data)contentState.data.items=contentState.data.items.map(r=>r.key===row.key?{...r,...row}:r);
 status.textContent='초안을 저장했습니다. 공개된 홈페이지에는 반영되지 않습니다.';
 }catch(error){if(status.isConnected)status.textContent=error.message;}finally{if(button.isConnected)button.disabled=false;}
}
async function loadSettings(){
 if(!validAdminSession(session)||active!=='settings')return;
 const rev=++opsRevision;opsState={data:null,loading:true,error:''};dashboard();
 try{const d=await request('admin/settings');if(!validSettings(d))throw Error('설정 형식을 확인해 주세요.');if(rev!==opsRevision||active!=='settings'||!validAdminSession(session))return;opsState={data:d,loading:false,error:''};}
 catch(e){if(rev!==opsRevision||active!=='settings'||!validAdminSession(session))return;opsState={data:null,loading:false,error:e.message};}dashboard();
}
async function saveSettings(form){
 if(!validAdminSession(session)||active!=='settings')return;
 const button=form.querySelector('button[type="submit"]'),status=form.querySelector('[data-ops-status]'),rev=opsRevision;if(button.disabled)return;button.disabled=true;
 try{const data=new FormData(form);const payload=settingsPayload({maintenanceEnabled:data.has('maintenance'),middleUrl:String(data.get('middleUrl')).trim(),highUrl:String(data.get('highUrl')).trim(),purchaseUrl:String(data.get('purchaseUrl')).trim()},form.dataset.version);
 const row=await request('admin/settings',{method:'PUT',body:JSON.stringify(payload)});if(rev!==opsRevision||!validAdminSession(session)||!form.isConnected)return;if(!validSettings(row)||row.maintenanceEnabled!==payload.maintenanceEnabled||['middleUrl','highUrl','purchaseUrl'].some(k=>row[k]!==payload[k]))throw Error('저장 결과를 확인하지 못했습니다.');
 opsState.data=row;form.dataset.version=row.version;status.textContent='설정을 저장했습니다. 공개 사이트 적용 여부는 별도 확인해 주세요.';
 }catch(e){if(status.isConnected)status.textContent=e.message;}finally{if(button.isConnected)button.disabled=false;}
}
async function downloadExport(form){
 if(!validAdminSession(session)||active!=='export')return;
 const button=form.querySelector('button[type="submit"]'),status=form.querySelector('[data-ops-status]'),rev=opsRevision;if(button.disabled)return;button.disabled=true;
 try{const data=new FormData(form);const payload=exportPayload(String(data.get('from')),String(data.get('to')),data.has('contact'));
 const result=await request('admin/export/inquiries',{method:'POST',body:JSON.stringify(payload)});if(rev!==opsRevision||!validAdminSession(session)||!form.isConnected)return;if(!result||!Array.isArray(result.items)||result.truncated!==false)throw Error('전체 조회 결과를 확인하지 못했습니다. 기간을 줄여 주세요.');
 const blob=new Blob([exportCsv(result.items,payload.includeContact)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='cfinder-inquiries-'+payload.from+'-'+payload.to+'.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent=result.items.length+'건 다운로드를 요청했습니다.';
 }catch(e){if(status.isConnected)status.textContent=e.message;}finally{if(button.isConnected)button.disabled=false;}
}
async function loadMetrics(){try{metrics=await request('admin/metrics');}catch{metrics=null;}if(validAdminSession(session)&&active==='dashboard')dashboard();}
root.addEventListener('submit',async event=>{
 if(event.target.matches('[data-settings-form]')){event.preventDefault();await saveSettings(event.target);return;}
 if(event.target.matches('[data-export-form]')){event.preventDefault();await downloadExport(event.target);return;}
 if(event.target.matches('[data-content-form]')){event.preventDefault();await saveContent(event.target);return;}
 if(event.target.matches('[data-consultation-form]')){event.preventDefault();await saveConsultation(event.target);return;}
 if(event.target.matches('[data-record-filter]')){event.preventDefault();const data=new FormData(event.target);await loadRecords({q:String(data.get('q')||''),role:String(data.get('role')||''),status:String(data.get('status')||'')});return;}
 if(event.target.id!=='login-form')return;event.preventDefault();if(busy||!adminConfig.apiBase)return;
 busy=true;const form=event.target;const button=form.querySelector('button');button.disabled=true;
 try{const data=await request('auth/login',{method:'POST',body:JSON.stringify({email:form.querySelector('#email').value.trim(),password:form.querySelector('#password').value})});await enterSession(data);}
 catch(error){session=null;login(error.message);}finally{busy=false;}
});
root.addEventListener('click',async event=>{
 const action=event.target.closest('[data-publish]');
 if(action){
  const form=action.form,key=form.dataset.key,visible=action.dataset.publish==='yes';
  const current=contentState.data?.items.find(x=>x.key===key);
  const status=form.querySelector('[data-content-status]');
  if(!current||!validAdminSession(session)||form.querySelector('button:disabled'))return;
  if(visible&&(!current.draft||form.elements.draft.value.trim()!==current.draft)){
   status.textContent='게시할 문구를 입력하고 먼저 초안을 저장해 주세요.';return;
  }
  if(!confirm(visible?'다음 문구를 공개하시겠습니까?\n\n'+current.draft:'게시된 문구를 내리시겠습니까? 저장한 초안은 유지됩니다.'))return;
  const buttons=form.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
  try{
   const row=await request('admin/content/'+key+'/publication',{method:'PUT',body:JSON.stringify({visible,expectedVersion:current.version})});
   if(!form.isConnected)return;
   Object.assign(current,row);form.dataset.version=row.version;
   form.querySelector('[data-live-copy]').textContent=row.published??'게시된 문구가 없습니다.';
   status.textContent=visible?'게시했습니다.':'게시를 내렸습니다.';
  }catch(error){status.textContent=error.message}finally{buttons.forEach(b=>b.disabled=false)}
  return;
 }
 const menu=event.target.closest('[data-menu]');
 if(menu){await openSection(menu.dataset.menu);return;}
 if(event.target.closest('[data-ops-refresh]')){await loadSettings();return;}
 const eventPeriod=event.target.closest('[data-events-period]');if(eventPeriod){await loadExtra('events',eventPeriod.dataset.eventsPeriod);return;}
 if(event.target.closest('[data-content-refresh]')){await loadExtra('content');return;}
 const period=event.target.closest('[data-analytics-period]');if(period){await loadAnalytics(period.dataset.analyticsPeriod);return;}
 const record=event.target.closest('[data-record-id]');if(record){await openRecord(record.dataset.recordId,record);return;}
 const control=event.target.closest('[data-record-action]');if(control){const action=control.dataset.recordAction;if(action==='close'){control.closest('dialog')?.close();return;}if(action==='reset')await loadRecords();else if(action==='first')await loadRecords({...recordState.filters,cursor:''});else if(action==='next'&&recordState.data?.nextCursor)await loadRecords({...recordState.filters,cursor:recordState.data.nextCursor});else if(action==='refresh')await loadRecords(recordState.filters);return;}
 if(event.target.closest('[data-action="logout"]')){
   try {await request('auth/logout',{method:'POST'});login('로그아웃되었습니다.');}
   catch {if(session) login('서버 로그아웃을 확인하지 못했습니다. 브라우저를 닫고 다시 시도해 주세요.');}
 }
});
async function openSection(id) {
  if (!validAdminSession(session) || !menuItems.some(([key]) => key === id)) return;
  recordRevision++;
  analyticsRevision++;
  extraRevision++;
  opsRevision++;
  active = id;
  if (isRecordPage()) await loadRecords(active === 'consultations' ? {status:'consulting'} : {});
  else if (active === 'analytics') await loadAnalytics();
  else if (['events','content'].includes(active)) await loadExtra(active);
  else if (active === 'settings') await loadSettings();
  else dashboard();
}

async function enterSession(data) {
  if (!validAdminSession(data)) throw Error('이 계정의 관리자 권한을 확인해 주세요.');
  if (!initialSection) throw Error('이 계정에서 사용할 수 있는 관리자 메뉴가 없습니다.');
  session = data;
  csrf = data.csrfToken || '';
  await openSection(initialSection);
  if (initialSection === 'dashboard') await loadMetrics();
}

window.addEventListener('pageshow', event => {
  if (event.persisted) {
    login();
    init();
  }
});

async function init() {
  if (!adminConfig.apiBase) {login(); return;}
  const url = new URL(window.location.href);
  if (adminConfig.loginMode === 'oidc' && url.searchParams.get('login') === 'failed') {
    url.searchParams.delete('login');
    history.replaceState(history.state, '', url);
    login('로그인하지 못했습니다. 승인된 조직 계정으로 다시 시도해 주세요.');
    return;
  }
  const epoch = authEpoch;
  try {
    const data = await request('auth/session');
    if (!data) {login(); return;}
    await enterSession(data);
  } catch (error) {
    if (epoch === authEpoch) login(error.message);
  }
}
init();

