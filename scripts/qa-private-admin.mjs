import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir, readFile, realpath, stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

// /admin/ is the shipped Firebase UI. Its SDK and data are isolated fixtures;
// application markup, event handlers, filtering and dialogs run unchanged.
// Never contact the production project or claim this validates deployed rules.
// The optional OIDC/SQL API is covered separately by tests/backend-*.test.mjs;
// it no longer has the former settings/export/account UI in this public entry.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server = createServer(async (req,res)=>{
  try {
    assert.equal(req.method,'GET');
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    assert.ok(/^\/(?:admin|assets|contact)\//.test(pathname));
    let file=resolve(root,'.'+pathname);
    assert.ok(file.startsWith(root+sep));
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    file=await realpath(file);
    assert.ok(file.startsWith(root+sep));
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(body);
  } catch {
    res.writeHead(404,{'Content-Type':'text/plain'});
    res.end('Not found');
  }
});

function installFixture(){
  const now=new Date().toISOString();
  const state={
    auth:{currentUser:null},adminUid:'fixture-admin',rejectLogin:false,
    signInUser:{uid:'fixture-admin',email:'admin@example.invalid'},
    authListeners:[],subscriptions:[],calls:{signIns:[],persistence:[],signOuts:0,updates:[],deletes:[]},
    data:{
      inquiries:[
        {id:'fixture-new',kind:'assessment',createdAt:now,status:'new',fields:{role:'교사',name:'테스트 교사',school:'가상중학교',email:'teacher@example.invalid',grade:'중학교',count:30,message:'<img src=x onerror="window.__adminQaXss=1">문의 내용',consent:true}},
        {id:'fixture-consulting',kind:'high',createdAt:now,status:'consulting',fields:{role:'교육기관 담당자',name:'테스트 담당자',school:'가상고등학교',email:'staff@example.invalid',message:'고등학교 캠프 문의',consent:true}}
      ],
      page_views:[
        {id:'view-1',createdAt:now,page:'home',sessionStart:true,channel:'chatgpt'},
        {id:'view-2',createdAt:now,page:'programs',sessionStart:false,channel:'chatgpt'}
      ]
    },
    setUser(user){this.auth.currentUser=user;for(const next of this.authListeners)next(user);},
    snapshot(name){
      const docs=this.data[name].map(record=>({id:record.id,data:()=>({...record,createdAt:{toDate:()=>new Date(record.createdAt)}})}));
      return {docs,size:docs.length,metadata:{fromCache:false}};
    },
    emit(name){for(const subscription of this.subscriptions){if(subscription.active&&subscription.ref.name===name)subscription.next(this.snapshot(name));}}
  };
  window.__cfinderAdminQa=state;
  // Forged local flags must not turn an anonymous Firebase session into an admin.
  localStorage.setItem('cfinder-admin-session',JSON.stringify({authenticated:true,user:{role:'admin'}}));
  sessionStorage.setItem('adminSession','authenticated');
  // Keep automated pointer interactions from enabling an audible notification.
  localStorage.setItem('cfinder-admin-sound','off');
}

const configModule="const f=window.__cfinderAdminQa;export const auth=f.auth,db={},adminUid=f.adminUid;";
const authModule=`
  const f=window.__cfinderAdminQa;
  export const browserSessionPersistence={type:'SESSION'};
  export function onAuthStateChanged(auth,next){f.authListeners.push(next);queueMicrotask(()=>next(auth.currentUser));return()=>{f.authListeners=f.authListeners.filter(item=>item!==next);};}
  export async function setPersistence(auth,persistence){f.calls.persistence.push(persistence.type);}
  export async function signInWithEmailAndPassword(auth,email,password){
    f.calls.signIns.push({email,passwordLength:password.length});
    if(f.rejectLogin)throw Object.assign(new Error('Fixture login rejected'),{code:'auth/invalid-credential'});
    f.setUser(f.signInUser);return {user:f.signInUser};
  }
  export async function signOut(){f.calls.signOuts++;f.setUser(null);}
`;
const firestoreModule=`
  const f=window.__cfinderAdminQa;
  function authorized(){if(f.auth.currentUser?.uid!==f.adminUid)throw Object.assign(new Error('Fixture access denied'),{code:'permission-denied'});}
  export const collection=(db,name)=>({name});
  export const query=(ref,...constraints)=>({...ref,constraints});
  export const orderBy=(field,direction)=>({kind:'orderBy',field,direction});
  export const where=(field,operator,value)=>({kind:'where',field,operator,value});
  export const limit=value=>({kind:'limit',value});
  export function onSnapshot(ref,...args){
    authorized();
    const offset=typeof args[0]==='function'?0:1;
    const subscription={ref,next:args[offset],fail:args[offset+1],active:true};
    f.subscriptions.push(subscription);
    queueMicrotask(()=>{if(subscription.active)subscription.next(f.snapshot(ref.name));});
    return()=>{subscription.active=false;};
  }
  export const doc=(db,name,id)=>({name,id});
  export const serverTimestamp=()=>({fixtureServerTimestamp:true});
  export async function updateDoc(ref,patch){
    authorized();f.calls.updates.push({ref,patch});
    const row=f.data[ref.name].find(item=>item.id===ref.id);
    if(!row)throw new Error('Fixture document missing');
    Object.assign(row,patch);f.emit(ref.name);
  }
  export async function deleteDoc(ref){
    authorized();f.calls.deletes.push(ref);
    f.data[ref.name]=f.data[ref.name].filter(item=>item.id!==ref.id);f.emit(ref.name);
  }
`;

let browser;
try {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin=new URL('http://127.0.0.1:'+server.address().port);
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await context.addInitScript(installFixture);
  const externalRequests=[];
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    let module;
    if(url.origin===origin.origin){
      if(url.pathname==='/assets/firebase.js')module=configModule;
      else return route.continue();
    } else if(url.origin==='https://www.gstatic.com'&&/^\/firebasejs\/[^/]+\/firebase-(?:auth|firestore)\.js$/.test(url.pathname)) {
      module=url.pathname.endsWith('/firebase-auth.js')?authModule:firestoreModule;
    } else {
      externalRequests.push(url.origin+url.pathname);
      return route.abort('blockedbyclient');
    }
    await route.fulfill({status:200,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:module});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const login=page.getByRole('button',{name:'로그인',exact:true});
  const nav=page.locator('.admin-frame aside nav');
  const submitLogin=async()=>{
    await page.getByLabel('이메일',{exact:true}).fill('admin@example.invalid');
    await page.getByLabel('비밀번호',{exact:true}).fill('synthetic-test-password');
    await login.click();
  };

  await page.goto(new URL('/admin/',origin).href);
  await login.waitFor();
  assert.equal(await page.getByLabel('비밀번호',{exact:true}).inputValue(),'');
  assert.equal(await nav.count(),0);
  assert.equal(await page.evaluate(()=>window.__cfinderAdminQa.subscriptions.length),0);

  await page.evaluate(()=>{window.__cfinderAdminQa.rejectLogin=true;});
  await submitLogin();
  await page.getByText('로그인에 실패했습니다. 이메일과 비밀번호를 확인해 주세요.').waitFor();
  assert.equal(await nav.count(),0);
  assert.equal(await page.evaluate(()=>window.__cfinderAdminQa.subscriptions.length),0);

  await page.evaluate(()=>{
    const f=window.__cfinderAdminQa;f.rejectLogin=false;f.signInUser={uid:'not-the-admin',email:'outsider@example.invalid'};
  });
  await submitLogin();
  await page.waitForFunction(()=>window.__cfinderAdminQa.calls.signOuts===1);
  await login.waitFor();
  assert.equal(await nav.count(),0);
  assert.equal(await page.evaluate(()=>window.__cfinderAdminQa.subscriptions.length),0,'unauthorized users must not read private collections');

  await page.evaluate(()=>{const f=window.__cfinderAdminQa;f.signInUser={uid:f.adminUid,email:'admin@example.invalid'};});
  await submitLogin();
  await page.getByRole('heading',{name:'대시보드',exact:true}).waitFor();
  await page.getByRole('cell',{name:'테스트 교사',exact:true}).waitFor();
  assert.deepEqual(await nav.getByRole('button').allTextContents(),['대시보드','방문 통계','문의 접수']);
  assert.deepEqual(await page.evaluate(()=>window.__cfinderAdminQa.calls.persistence),['SESSION','SESSION','SESSION']);
  assert.deepEqual(await page.evaluate(()=>window.__cfinderAdminQa.subscriptions.map(s=>({name:s.ref.name,limit:s.ref.constraints.find(c=>c.kind==='limit')?.value}))),[
    {name:'inquiries',limit:500},{name:'page_views',limit:10000}
  ]);
  assert.equal(await page.locator('.metrics article').filter({hasText:'오늘 방문 세션'}).locator('strong').innerText(),'1');
  assert.equal(await page.locator('.metrics article').filter({hasText:'오늘 페이지뷰'}).locator('strong').innerText(),'2');
  assert.equal(await page.locator('.metrics article').filter({hasText:'신규 문의'}).locator('strong').innerText(),'1');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile admin should not overflow the viewport');
  await mkdir('qa-artifacts',{recursive:true});
  await page.screenshot({path:'qa-artifacts/firebase-admin-mobile.png',fullPage:true});

  await nav.getByRole('button',{name:'방문 통계',exact:true}).click();
  await page.getByRole('heading',{name:'일별 방문 추이',exact:true}).waitFor();
  await page.getByRole('button',{name:'최근 30일',exact:true}).click();
  assert.equal(await page.locator('.analytics-day').count(),30);
  assert.equal(await page.locator('.acquisition-row strong').innerText(),'ChatGPT');

  await nav.getByRole('button',{name:'문의 접수',exact:true}).click();
  await page.getByLabel('검색',{exact:true}).fill('가상중학교');
  await page.getByRole('button',{name:'검색',exact:true}).click();
  assert.equal(await page.locator('tbody tr').count(),1);
  await page.getByRole('button',{name:'보기',exact:true}).click();
  const detail=page.locator('dialog.record-dialog');
  await detail.waitFor();
  assert.equal(await detail.locator('dd').filter({hasText:'<img src=x'}).innerText(),'<img src=x onerror="window.__adminQaXss=1">문의 내용');
  assert.equal(await detail.locator('img,script').count(),0,'inquiry content must remain escaped text');
  assert.equal(await page.evaluate(()=>window.__adminQaXss),undefined);
  // The wrapping status label includes its option text; select the form's named control.
  const consultation=detail.locator('#save-record');
  await consultation.locator('select[name="status"]').selectOption('confirmed');
  await consultation.locator('textarea[name="note"]').fill('  학교와 일정 확인  ');
  await consultation.getByRole('button',{name:'저장',exact:true}).click();
  await detail.waitFor({state:'detached'});
  await page.locator('tbody [data-state="confirmed"]').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.__cfinderAdminQa.calls.updates),[
    {ref:{name:'inquiries',id:'fixture-new'},patch:{status:'confirmed',note:'학교와 일정 확인',updatedAt:{fixtureServerTimestamp:true}}}
  ]);

  await page.getByRole('button',{name:'삭제',exact:true}).click();
  let popup=page.getByRole('dialog',{name:'문의를 삭제하시겠습니까?'});
  await popup.getByRole('button',{name:'취소',exact:true}).click();
  await popup.waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>window.__cfinderAdminQa.calls.deletes.length),0,'cancel must not delete an inquiry');
  await page.getByRole('button',{name:'삭제',exact:true}).click();
  popup=page.getByRole('dialog',{name:'문의를 삭제하시겠습니까?'});
  await popup.getByRole('button',{name:'삭제',exact:true}).click();
  await page.getByRole('dialog',{name:'문의가 삭제되었습니다.'}).getByRole('button',{name:'확인',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>window.__cfinderAdminQa.calls.deletes),[{name:'inquiries',id:'fixture-new'}]);
  await page.getByText('검색 결과가 없습니다.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'초기화',exact:true}).click();
  await page.getByRole('cell',{name:'테스트 담당자',exact:true}).waitFor();
  await page.setViewportSize({width:1280,height:900});
  await page.screenshot({path:'qa-artifacts/firebase-admin-inquiries.png',fullPage:true});

  // End-to-end UI regression: the real public contact form writes into the
  // isolated shared fixture, which emits the resulting snapshot to the logged-in
  // admin. No real credentials, private data, or production rules are involved.
  const contactContext=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  try {
    const contactPage=await contactContext.newPage();
    contactPage.setDefaultTimeout(15000);
    const forwarded=[];
    await contactPage.exposeFunction('__qaForwardInquiry',async ({name,payload})=>{
      assert.equal(name,'inquiries');
      assert.equal(payload.kind,'high');
      assert.equal(payload.status,'new');
      assert.equal(payload.source,'/contact/');
      assert.equal(payload.createdAt,'fixture-server-time');
      assert.equal(payload.fields.name,'QA 통합 문의');
      assert.equal(payload.fields.email,'qa@example.invalid');
      assert.equal(payload.fields.consent,true);
      assert.equal(payload.fields.count,'30');
      assert.equal(payload.fields.message,'통합 검증용 문의입니다.');
      forwarded.push(payload);
      assert.equal(forwarded.length,1,'only one synthetic inquiry must be written');
      await page.evaluate(record=>{
        const f=window.__cfinderAdminQa;
        f.data.inquiries.unshift({...record,id:'fixture-integrated',createdAt:new Date().toISOString()});
        f.emit('inquiries');
      },payload);
      return {id:'fixture-integrated'};
    });
    await contactContext.route('**/*',async route=>{
      const url=new URL(route.request().url());
      let body;
      if(url.origin===origin.origin){
        if(url.pathname==='/assets/firebase.js')body='export const db={};';
        else if(['/assets/firebase-visits.js','/assets/measurement.js'].includes(url.pathname))body='export {};';
        else return route.continue();
      }else if(url.origin==='https://www.gstatic.com'&&/^\/firebasejs\/[^/]+\/firebase-firestore\.js$/.test(url.pathname)){
        body='export const collection=(_db,name)=>({name});export const serverTimestamp=()=>"fixture-server-time";export const addDoc=(ref,payload)=>window.__qaForwardInquiry({name:ref.name,payload});';
      }else return route.abort('blockedbyclient');
      return route.fulfill({status:200,contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
    });
    await contactPage.goto(new URL('/contact/?camp=high#contact',origin).href,{waitUntil:'domcontentloaded'});
    await contactPage.locator('label:has(#inquiry-role-teacher)').click();
    await contactPage.locator('#inquiry-name').fill('QA 통합 문의');
    await contactPage.locator('#inquiry-school').fill('가상 QA 학교');
    await contactPage.locator('#inquiry-email').fill('qa@example.invalid');
    await contactPage.locator('#inquiry-grade').selectOption({label:'고등학생'});
    await contactPage.locator('#inquiry-count').fill('30');
    await contactPage.locator('#inquiry-message').fill('통합 검증용 문의입니다.');
    await contactPage.locator('#inquiry-consent').check();
    await contactPage.locator('#inquiry-form button[type=submit]').click();
    await contactPage.locator('#inquiry-success').waitFor({state:'visible'});
    assert.equal(await contactPage.locator('#inquiry-success-title').innerText(),'문의가 접수되었습니다.');
    assert.equal(forwarded.length,1);
    const notice=page.getByRole('dialog',{name:'새로운 문의가 접수되었습니다.'});
    await notice.waitFor({state:'visible'});
    assert.match(await notice.innerText(),/신규 문의 1건/);
    await page.screenshot({path:'qa-artifacts/inquiry-live-fixture-notification.png',fullPage:true});
    await notice.getByRole('button',{name:'문의 확인',exact:true}).click();
    await notice.waitFor({state:'detached'});
    const newRow=page.locator('tbody tr').filter({has:page.getByRole('cell',{name:'QA 통합 문의',exact:true})});
    await newRow.waitFor({state:'visible'});
    assert.match(await newRow.innerText(),/고등 캠프/);
    assert.equal(await newRow.locator('[data-state="new"]').count(),1);
    await newRow.getByRole('button',{name:'보기',exact:true}).click();
    const newDetail=page.locator('dialog.record-dialog');
    await newDetail.waitFor({state:'visible'});
    assert.match(await newDetail.innerText(),/통합 검증용 문의입니다\./);
    assert.match(await newDetail.innerText(),/qa@example\.invalid/);
    await page.screenshot({path:'qa-artifacts/inquiry-live-fixture-detail.png',fullPage:true});
    await newDetail.evaluate(el=>el.close());
    await newDetail.waitFor({state:'detached'});
    await newRow.getByRole('button',{name:'삭제',exact:true}).click();
    await page.getByRole('dialog',{name:'문의를 삭제하시겠습니까?'}).getByRole('button',{name:'삭제',exact:true}).click();
    await page.getByRole('dialog',{name:'문의가 삭제되었습니다.'}).getByRole('button',{name:'확인',exact:true}).click();
    await newRow.waitFor({state:'detached'});
    console.log('INQUIRY_TO_ADMIN_FIXTURE_PASS: public form -> acknowledged shared fixture -> realtime admin row and alert -> details -> cleanup.');
  } finally {
    await contactContext.close();
  }

  await page.getByRole('button',{name:'로그아웃',exact:true}).click();
  await login.waitFor();
  assert.equal(await nav.count(),0);
  assert.ok(await page.evaluate(()=>window.__cfinderAdminQa.subscriptions.every(s=>!s.active)),'logout must unsubscribe from private data');
  assert.equal(await page.getByText('테스트 담당자',{exact:true}).count(),0);

  await submitLogin();
  await page.getByRole('heading',{name:'문의 접수',exact:true}).waitFor();
  await page.getByRole('cell',{name:'테스트 담당자',exact:true}).waitFor();
  await page.evaluate(()=>window.__cfinderAdminQa.setUser(null));
  await login.waitFor();
  assert.equal(await nav.count(),0);
  assert.ok(await page.evaluate(()=>window.__cfinderAdminQa.subscriptions.every(s=>!s.active)),'auth revocation must unsubscribe from private data');
  assert.deepEqual(externalRequests,[],'browser QA must not call any live third-party service');
  assert.deepEqual(errors,[]);
  console.log('Firebase admin browser QA passed with isolated SDK fixtures (anonymous/denied login, UID gate, reads, filters, escaped details, save/delete dialogs, logout and revocation). Optional OIDC API coverage remains in backend tests.');
} finally {
  await browser?.close();
  if(server.listening)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
}
