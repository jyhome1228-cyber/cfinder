import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const base='http://127.0.0.1:8000/';
await mkdir('qa-artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const width of [360,390,768,1280,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'#home');await page.locator('#page-heading').waitFor();const notice=page.locator('#cf-maintenance-notice');await notice.waitFor({state:'visible'});await notice.getByRole('button',{name:'확인'}).click();await notice.waitFor({state:'hidden'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'home overflow '+width);
  if(width<=760){await page.locator('.cf-menu-toggle').click();assert.equal(await page.locator('.cf-menu-toggle').getAttribute('aria-expanded'),'true');}
  await page.locator('#cf-main-nav a[href="#types"]').click();await page.waitForURL(/#types$/);
  for(const code of ['R','I','A','S','E','C']){await page.locator('[data-action="open-riasec"][data-type="'+code+'"]').click();const d=page.locator('#cf-riasec-dialog');await d.waitFor({state:'visible'});assert.equal(await d.locator('[data-riasec-jobs] li').count(),5);await d.locator('[data-action="close-riasec"]').first().click();await d.waitFor({state:'hidden'});}
  await page.locator('[data-action="open-riasec"][data-type="R"]').click();await page.locator('[data-action="step-riasec"][data-step="1"]').click();assert.equal(await page.locator('#cf-riasec-title').innerText(),'탐구형');await page.keyboard.press('Escape');await page.locator('#cf-riasec-dialog').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>document.activeElement.dataset.type),'R');
  await page.goto(base+'#guide');await page.locator('.cf-use-guide').waitFor();assert.equal(await page.locator('.cf-use-steps li').count(),4);assert.ok(await page.locator('.cf-purchase').isVisible());await page.goto(base+'#results-preview');await page.locator('.cf-report-gallery').waitFor();assert.equal(await page.locator('.cf-report-sheet').count(),3);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'gallery overflow '+width);await page.locator('.cf-report-sheet').first().click();const viewer=page.locator('.cf-report-dialog');await viewer.waitFor({state:'visible'});assert.equal(await viewer.locator('[data-report-count]').innerText(),'1 / 3');await viewer.locator('[data-report-action="next"]').click();assert.equal(await viewer.locator('[data-report-count]').innerText(),'2 / 3');await viewer.locator('[data-report-action="in"]').click();assert.equal(await viewer.locator('[data-report-zoom]').innerText(),'125%');await viewer.locator('[data-report-action="close"]').click();await viewer.waitFor({state:'hidden'});await page.screenshot({path:'qa-artifacts/home-'+width+'.png',fullPage:true});
  await page.goto(base+'#start');await page.waitForURL(/#home$/);assert.equal(await page.locator('[data-question]').count(),0);
  await page.goto(base+'#report');await page.locator('.cf-pdf-viewer').waitFor();const pdf=await page.request.get(base+'assets/reports/cfinder-sample-high-v1-261123.pdf');assert.equal(pdf.status(),200);assert.equal((await pdf.body()).subarray(0,5).toString(),'%PDF-');
  await page.goto(base+'about/#guide');await page.locator('.cf-adoption-hero').waitFor();assert.equal(await page.locator('.cf-adoption-links nav a').count(),6);assert.equal(await page.locator('.cf-use-steps li').count(),4);await page.goto(base+'about/#contact');await page.locator('#inquiry-form').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'about overflow '+width);
  await page.locator('#inquiry-role').selectOption({label:'교사'});await page.locator('#inquiry-name').fill('QA 테스트');await page.locator('#inquiry-phone').fill('01000000000');await page.locator('#inquiry-email').fill('qa@example.com');await page.locator('#inquiry-consent').check();await page.locator('.form-submit').click();await page.locator('#inquiry-draft').waitFor({state:'visible'});assert.match(await page.locator('#draft-mailto').getAttribute('href'),/^mailto:sajagaonda@gmail.com/);assert.deepEqual(errors,[]);await page.screenshot({path:'qa-artifacts/about-'+width+'.png',fullPage:true});await context.close();
 }
 console.log('Landing browser QA passed at five viewport widths');
}finally{await browser.close();}
