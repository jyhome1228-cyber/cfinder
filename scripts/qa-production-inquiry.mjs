import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';

const origin='https://cfinder.co.kr';
const marker='QA 문의 테스트 '+(process.env.GITHUB_RUN_ID||'manual');
if(process.env.CFINDER_ONE_TEST!=='yes'||!process.env.GITHUB_RUN_ID||process.env.GITHUB_RUN_ATTEMPT!=='1'){
  throw Error('Only the explicitly authorized first CI attempt may submit a production inquiry.');
}
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  // Avoid contaminating visitor metrics. All inquiry/Firebase requests are real.
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin===origin&&['/assets/firebase-visits.js','/assets/measurement.js'].includes(u.pathname))return route.fulfill({contentType:'application/javascript',body:'export {};'});
    return route.continue();
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(25000);
  const warnings=[];
  page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('C-Finder inquiry submission failed'))warnings.push(m.text().slice(0,180));});
  const response=await page.goto(origin+'/contact/?intent=assessment#contact',{waitUntil:'domcontentloaded',timeout:45000});
  assert.ok(response?.ok(),'live contact page responds successfully');
  assert.equal(new URL(page.url()).origin,origin);
  await page.locator('#inquiry-form[data-intake-ready="true"]').waitFor({state:'visible'});
  await page.locator('label:has(#inquiry-role-other)').click();
  await page.locator('#inquiry-name').fill(marker);
  await page.locator('#inquiry-school').fill('QA 테스트 (실제 기관 아님)');
  await page.locator('#inquiry-email').fill('qa@example.invalid');
  await page.locator('#inquiry-message').fill('홈페이지 문의 접수 및 관리자 수신 확인용 자동 테스트입니다. 답변하지 마시고 확인 후 삭제해 주세요.');
  await page.locator('#inquiry-consent').check();
  console.log('PRODUCTION_TEST_MARKER='+marker);
  // Exactly one click; no retries even if acknowledgement is uncertain.
  await page.locator('#inquiry-form button[type=submit]').click();
  try{
    await page.waitForFunction(()=>!document.querySelector('#inquiry-success')?.hidden||document.querySelector('#inquiry-submit-status')?.textContent.includes('문의 접수를 완료하지 못했습니다'),{},{timeout:45000});
    assert.equal(await page.locator('#inquiry-success').isVisible(),true,'real Firebase write did not reach success');
    assert.equal(await page.locator('#inquiry-success-title').innerText(),'문의가 접수되었습니다.');
    assert.equal(await page.locator('#inquiry-form').isVisible(),false);
    console.log('PRODUCTION_INQUIRY_ACKNOWLEDGED='+marker);
    console.log('Admin production read is not performed without authorized credentials; synthetic record remains for administrator verification/deletion.');
  }catch(error){
    console.log('PRODUCTION_INQUIRY_NOT_CONFIRMED; do not retry automatically. '+warnings.join('; '));
    throw error;
  }finally{
    await mkdir('qa-artifacts',{recursive:true});
    await page.screenshot({path:'qa-artifacts/production-inquiry.png',fullPage:true}).catch(()=>{});
  }
}finally{await browser.close();}
