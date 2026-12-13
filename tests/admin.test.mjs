import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {metricValue,validAdminSession,endpoint,MENU} from '../admin/model.js';
import {adminConfig} from '../admin/config.js';
import {listPath,validList,renderRecords,renderDetail,formatDate,escapeHtml,STATUSES} from '../admin/inquiries.js';

// The optional OIDC backend model remains covered here and by backend-*.test.mjs.
// The public /admin/ entry now uses Firebase; it does not consume this apiBase.
test('unconfigured optional admin API remains locked',()=>{assert.equal(adminConfig.apiBase,'');assert.equal(validAdminSession(null),false);assert.equal(validAdminSession({authenticated:true,user:{role:'user'}}),false);assert.equal(validAdminSession({authenticated:true,user:{role:'admin'}}),true);assert.throws(()=>endpoint('','auth/session'));assert.throws(()=>endpoint('http://example.com','auth/session'));});
test('no fictional statistics',()=>{assert.equal(metricValue(null),'—');assert.equal(metricValue(undefined),'—');assert.equal(metricValue(0),'0');assert.equal(metricValue(1234),'1,234');assert.equal(MENU.length,10);});

const firebaseAdminSource = readFileSync(new URL('../admin/firebase-admin.js',import.meta.url),'utf8');

test('current and cached admin entries load the same Firebase UI without a preset password',()=>{
  for(const file of ['../admin/index.html','../admin/admin.js']){
    assert.match(readFileSync(new URL(file,import.meta.url),'utf8'),/import\(["']\.\/firebase-admin\.js\?/);
  }
  assert.doesNotMatch(firebaseAdminSource,/<input\b[^>]*type=["']password["'][^>]*\bvalue\s*=/i);
  const storageCalls = [...firebaseAdminSource.matchAll(/(?:localStorage|sessionStorage)\.(?:getItem|setItem)\(\s*(['"])(.*?)\1/g)];
  assert.ok(storageCalls.length > 0, 'the optional sound preference may be stored');
  assert.ok(storageCalls.every(match=>match[2]==='cfinder-admin-sound'), 'application storage must not be an authentication flag');
});

// Run the shipped module with SDK boundaries and a minimal DOM replaced, not the
// authentication branch itself. No Firebase service or real account is contacted.
function firebaseAdminHarness(){
  const listeners = new Map(), subscriptions = [], calls = [], storageReads = [];
  const root = {innerHTML:'',querySelector:()=>null,addEventListener:(type,listener)=>listeners.set(type,listener)};
  const auth = {currentUser:null};
  let authChanged;
  const context = {
    auth,db:{},adminUid:'fixture-admin',esc:escapeHtml,formatDate,STATUSES,
    document:{querySelector:()=>root,querySelectorAll:()=>[],addEventListener:()=>{},activeElement:null},
    window:{addEventListener:()=>{}},location:{hash:''},setTimeout,
    localStorage:{getItem:key=>{storageReads.push(key);return '{"authenticated":true,"role":"admin"}';},setItem:()=>{}},
    onAuthStateChanged:(_auth,next)=>{authChanged=next;},
    signOut:async()=>{calls.push('signOut');auth.currentUser=null;},
    setPersistence:async(_auth,persistence)=>{calls.push(['persistence',persistence]);},
    browserSessionPersistence:'session',
    signInWithEmailAndPassword:async(_auth,email,password)=>{calls.push(['signIn',email,password]);},
    collection:(_db,name)=>({name}),query:(ref,...constraints)=>({...ref,constraints}),
    orderBy:(...values)=>({kind:'order',values}),where:(...values)=>({kind:'where',values}),limit:value=>({kind:'limit',value}),
    onSnapshot:(ref)=>{const subscription={ref,active:true};subscriptions.push(subscription);return()=>{subscription.active=false;};},
    doc:()=>{},updateDoc:()=>{},deleteDoc:()=>{},serverTimestamp:()=>{}
  };
  runInNewContext(firebaseAdminSource.replace(/^import .*;\s*$/gm,''),context,{timeout:1000,filename:'firebase-admin.js'});
  return {root,auth,calls,storageReads,subscriptions,listeners,emitAuth(user){auth.currentUser=user;authChanged(user);}};
}

test('Firebase admin starts locked and rejects a signed-in user without the configured UID',()=>{
  const h=firebaseAdminHarness();
  assert.equal(h.subscriptions.length,0);
  h.emitAuth(null);
  assert.match(h.root.innerHTML,/관리자 로그인/);
  assert.doesNotMatch(h.root.innerHTML,/admin-frame/);
  h.emitAuth({uid:'not-the-admin',email:'outsider@example.invalid'});
  assert.equal(h.subscriptions.length,0,'an unauthorized identity must never subscribe to private collections');
  assert.deepEqual(h.calls,['signOut']);
  assert.match(h.root.innerHTML,/관리자 권한이 없습니다/);
  assert.deepEqual(h.storageReads,['cfinder-admin-sound']);
});

test('login requests session persistence but waits for authenticated UID before loading private data',async()=>{
  const h=firebaseAdminHarness();
  h.emitAuth(null);
  const button={disabled:false};
  await h.listeners.get('submit')({preventDefault(){},target:{id:'fb-login',querySelector:()=>button,email:{value:'admin@example.invalid'},password:{value:'synthetic-test-password'}}});
  assert.deepEqual(h.calls,[['persistence','session'],['signIn','admin@example.invalid','synthetic-test-password']]);
  assert.equal(h.subscriptions.length,0,'a resolved sign-in call alone must not grant dashboard access');
  assert.equal(button.disabled,false);
  h.emitAuth({uid:'fixture-admin',email:'admin@example.invalid'});
  assert.deepEqual(h.subscriptions.map(s=>s.ref.name),['inquiries','page_views']);
  assert.match(h.root.innerHTML,/admin-frame/);
  h.emitAuth(null);
  assert.ok(h.subscriptions.every(s=>!s.active),'revocation must stop all private subscriptions');
  assert.match(h.root.innerHTML,/관리자 로그인/);
  assert.doesNotMatch(h.root.innerHTML,/admin-frame|admin@example\.invalid/);
});

test('Firestore rule source keeps private access UID-scoped and unknown paths denied',()=>{
  const config=readFileSync(new URL('../assets/firebase.js',import.meta.url),'utf8');
  const rules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
  const uid=config.match(/adminUid\s*=\s*["']([^"']+)["']/)?.[1];
  assert.ok(uid,'the configured administrator UID must be explicit');
  const guard=rules.match(/function isAdmin\(\)\s*\{([^}]+)\}/)?.[1]||'';
  assert.match(guard,/request\.auth\s*!=\s*null/);
  assert.ok(guard.includes("request.auth.uid == '"+uid+"'"),'client and checked-in rule administrator IDs must agree');
  assert.match(rules,/allow read, update, delete:\s*if isAdmin\(\);/);
  assert.match(rules,/allow read, delete:\s*if isAdmin\(\);/);
  assert.match(rules,/match \/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;/);
  // This source regression check does not claim that these rules are deployed.
});
test('inquiry/customer filtering and safe server paths',()=>{assert.match(listPath('inquiries',{role:'교사',status:'new',q:'학교'}),/status=new/);assert.doesNotMatch(listPath('customers',{status:'new'}),/status=/);assert.throws(()=>listPath('../auth'));assert.equal(validList({items:[]}),true);assert.equal(validList({items:[{}]}),false);});
test('empty, loading, unavailable and escaped records are distinct',()=>{assert.match(renderRecords('inquiries',{data:{items:[]}}),/조회된 문의가 없습니다/);assert.match(renderRecords('customers',{loading:true}),/불러오는 중/);assert.match(renderRecords('customers',{error:'연결 실패'}),/연결 실패/);assert.doesNotMatch(renderDetail('inquiries',{name:'<script>alert(1)</script>'}),/<script>/);assert.equal(formatDate('bad'),'—');});

import {consultationPayload,renderConsultation} from '../admin/inquiries.js';import {analyticsPath,validAnalytics,renderAnalytics} from '../admin/analytics.js';
test('consultation requires valid status and server version',()=>{assert.deepEqual(consultationPayload('consulting',' 메모 ','v1'),{status:'consulting',note:'메모',expectedUpdatedAt:'v1'});assert.throws(()=>consultationPayload('other','','v1'));assert.throws(()=>consultationPayload('new','',''));assert.throws(()=>consultationPayload('new','x'.repeat(1001),'v1'));assert.doesNotMatch(renderConsultation({id:'a',history:[{note:'<script>x</script>'}]}),/<script>/);});
test('analytics distinguishes unavailable from zero and escapes sources',()=>{const d={visits:0,pageviews:0,uniqueVisitors:null,daily:[],sources:[{label:'<img onerror=x>',visits:0}]};assert.ok(validAnalytics(d));assert.equal(validAnalytics({...d,visits:-1}),false);assert.match(analyticsPath('month'),/month$/);assert.match(renderAnalytics({period:'week'}),/연동 전/);assert.match(renderAnalytics({period:'week',data:d}),/—/);assert.doesNotMatch(renderAnalytics({period:'week',data:d}),/<img onerror/);});

import {eventsPath,validEvents,renderEvents} from '../admin/events.js';import {validContent,contentPayload,renderContent} from '../admin/content.js';import {measurementConfig,eventPayload} from '../assets/config/measurement.js';
test('event measurement fails closed and rejects unknown payloads',()=>{assert.equal(measurementConfig.enabled,false);assert.equal(measurementConfig.endpoint,'');assert.equal(eventPayload('unknown','home'),null);assert.deepEqual(eventPayload('type_open','home'),{event:'type_open',page:'home'});assert.match(eventsPath('week'),/week$/);assert.equal(validEvents({items:[{event:'type_open',count:0}]}),true);assert.equal(validEvents({items:[{event:'unknown',count:1}]}),false);assert.match(renderEvents({period:'week'}),/—/);});
test('content drafts protect official fields and escape untrusted data',()=>{assert.throws(()=>contentPayload('price','1','v'));assert.throws(()=>contentPayload('programs','x',''));assert.deepEqual(contentPayload('programs',' hello ','v'),{draft:'hello',expectedVersion:'v'});const d={items:[{key:'research',draft:'</textarea><script>x</script>',version:'v'}]};assert.ok(validContent(d));assert.doesNotMatch(renderContent({data:d}),/<script>/);});

import {validSettings,settingsPayload,csvCell,exportCsv,exportPayload,renderAccount} from '../admin/operations.js';import {DEFAULT_SETTINGS,publicSettingsEndpoint,safeExternalUrl} from '../assets/config/site-settings.js';
test('settings require version and HTTPS, public maintenance defaults to off',()=>{assert.equal(publicSettingsEndpoint,'');assert.equal(DEFAULT_SETTINGS.maintenanceEnabled,false);assert.ok(validSettings({...DEFAULT_SETTINGS,version:'v1'}));assert.throws(()=>safeExternalUrl('javascript:alert(1)'));assert.throws(()=>safeExternalUrl('https://a:b@example.com'));assert.throws(()=>settingsPayload(DEFAULT_SETTINGS,''));assert.equal(settingsPayload(DEFAULT_SETTINGS,'v').expectedVersion,'v');});
test('CSV neutralizes formula cells and omits contact by default',()=>{assert.equal(csvCell('=1+1'),'"\'=1+1"');assert.equal(csvCell('a"b'),'"a""b"');const rows=[{name:'=cmd',email:'private@example.com',phone:'010',message:'private memo',status:'new'}];const csv=exportCsv(rows);assert.ok(csv.startsWith('\uFEFF'));assert.doesNotMatch(csv,/private@example.com|private memo/);assert.match(exportCsv(rows,true),/private@example.com/);assert.throws(()=>exportPayload('2026-12-03','2026-01-01',false));assert.doesNotMatch(renderAccount({user:{email:'<script>x</script>'}}),/<script>/);});

test('export dates must be valid calendar days with at most 366 days inclusive', () => {
  for (const [from, to] of [
    ['2024-02-29', '2024-02-29'],
    ['2024-01-01', '2024-12-31'],
    ['2025-01-01', '2026-01-01']
  ]) {
    assert.deepEqual(exportPayload(from, to, false), {from, to, includeContact: false});
  }

  for (const [from, to] of [
    ['2024-01-01', '2025-01-01'],
    ['2026-02-29', '2026-03-01'],
    ['2024-02-01', '2024-02-30'],
    ['2026-02-01', '2026-01-31'],
    ['0000-01-01', '0000-01-01'],
    [['2026-01-01'], '2026-01-01']
  ]) {
    assert.throws(() => exportPayload(from, to, true));
  }
});

test('export contacts require an explicit boolean', () => {
  const day = '2026-12-07';
  assert.equal(exportPayload(day, day, true).includeContact, true);
  for (const value of ['true', 'false', 1, null, undefined]) {
    assert.throws(() => exportPayload(day, day, value));
  }
});
