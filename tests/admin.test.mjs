import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {metricValue,validAdminSession,endpoint,MENU} from '../admin/model.js';import {adminConfig} from '../admin/config.js';test('unconfigured admin remains locked',()=>{assert.equal(adminConfig.apiBase,'');assert.equal(validAdminSession(null),false);assert.equal(validAdminSession({authenticated:true,user:{role:'user'}}),false);assert.equal(validAdminSession({authenticated:true,user:{role:'admin'}}),true);assert.throws(()=>endpoint('','auth/session'));assert.throws(()=>endpoint('http://example.com','auth/session'));});test('no fictional statistics',()=>{assert.equal(metricValue(null),'—');assert.equal(metricValue(undefined),'—');assert.equal(metricValue(0),'0');assert.equal(metricValue(1234),'1,234');assert.equal(MENU.length,10);});test('login has no hardcoded credential or local storage auth',()=>{const js=readFileSync(new URL('../admin/admin.js',import.meta.url),'utf8');assert.doesNotMatch(js,/localStorage|sessionStorage/);assert.match(js,/credentials:'include'/);assert.match(js,/validAdminSession/);});
import {listPath,validList,renderRecords,renderDetail,formatDate} from '../admin/inquiries.js';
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
