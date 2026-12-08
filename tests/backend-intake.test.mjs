import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {submit,list,detail,change} from '../backend/intake.mjs';
test('runtime intake, consent, filtering, consultation history and stale edits',async t=>{
 const db=new PGlite();t.after(()=>db.close());
 for(const f of ['schema','002-consultation-analytics','003-events-content','004-operations','005-initialize-settings','006-auth','007-runtime-access','008-inquiries','009-drafts','010-publication']){
  if(f.startsWith('007'))await db.exec('CREATE ROLE cfinder_admin_runtime');
  await db.exec(await readFile(new URL('../backend/'+f+'.sql',import.meta.url),'utf8'));
 }
 await db.exec('SET ROLE cfinder_admin_runtime');
 const pool={connect:async()=>({query:db.query.bind(db),release(){}})};
 const {drafts,saveDraft}=await import('../backend/drafts.mjs');
 const first=await drafts(db);assert.equal(first.items.length,3);
 const body={draft:'캠프 안내',expectedVersion:first.items.find(x=>x.key==='programs').version};
 assert.equal((await saveDraft(db,'programs','operator',body)).draft,body.draft);
 await assert.rejects(saveDraft(db,'programs','operator',body),e=>e.status===409);
 await assert.rejects(saveDraft(db,'price','operator',body),e=>e.status===400);
 const {publish,publicCopy}=await import('../backend/drafts.mjs');
 assert.deepEqual((await publicCopy(db)).items,[]);
 const saved=(await drafts(db,true)).items.find(x=>x.key==='programs');
 const published=await publish(db,'programs','operator',{visible:true,expectedVersion:saved.version});
 const next=await saveDraft(db,'programs','operator',{draft:'비공개 수정',expectedVersion:published.version});
 assert.deepEqual((await publicCopy(db)).items,[{key:'programs',text:body.draft}]);
 await assert.rejects(publish(db,'programs','operator',{visible:false,expectedVersion:published.version}),e=>e.status===409);
 await publish(db,'programs','operator',{visible:false,expectedVersion:next.version});
 assert.deepEqual((await publicCopy(db)).items,[]);
 const input={role:'교사',name:'예시',school:'테스트중',email:'a@example.org',policy:'v1',consent:true};
 await assert.rejects(submit(pool,{...input,consent:false},'v1'));
 await assert.rejects(submit(pool,input,'v2'));
 const {id}=await submit(pool,input,'v1');
 assert.equal((await list(db,new URLSearchParams('q=테스트&status=new'))).items[0].id,id);
 const row=await detail(db,id);
 const edit={expectedUpdatedAt:row.updatedAt,status:'consulting',note:'일정 협의'};
 assert.equal((await change(pool,id,'operator',edit)).history[0].note,edit.note);
 await assert.rejects(change(pool,id,'operator',edit),e=>e.status===409);
});


