import {OperationError} from './operations.mjs';
const fields='key,draft,version,updated_at AS "updatedAt"';
export async function drafts(db,enabled=false){
 if(enabled)return {publishing:true,items:(await db.query('SELECT '+fields+',published FROM content_drafts ORDER BY key')).rows};
 return {items:(await db.query('SELECT '+fields+' FROM content_drafts ORDER BY key')).rows};
}
export async function saveDraft(db,key,actor,body){
 if(!actor||!['programs','research','announcement'].includes(key)||typeof body.draft!=='string'||body.draft.length>4000||body.draft.includes('\0')||typeof body.expectedVersion!=='string'||!body.expectedVersion)
  throw new OperationError(400,'입력 내용을 확인해 주세요.');
 const result=await db.query('UPDATE content_drafts SET draft=$1,updated_by=$2,version=gen_random_uuid(),updated_at=now() WHERE key=$3 AND version::text=$4 RETURNING '+fields,[body.draft.trim(),actor,key,body.expectedVersion]);
 if(!result.rows.length)throw new OperationError(409,'최신 초안을 다시 확인해 주세요.');
 return result.rows[0];
}


export async function publicCopy(db){
 const {rows}=await db.query('SELECT key,published AS text FROM content_drafts WHERE published IS NOT NULL ORDER BY key');
 return {items:rows};
}
export async function publish(db,key,actor,body){
 if(!actor||!['programs','research','announcement'].includes(key)||typeof body.visible!=='boolean'||typeof body.expectedVersion!=='string')
  throw new OperationError(400,'게시 정보를 확인해 주세요.');
 const {rows}=await db.query(`UPDATE content_drafts SET published=CASE WHEN $1 THEN draft ELSE NULL END,
 published_at=now(),published_by=$2,version=gen_random_uuid()
 WHERE key=$3 AND version::text=$4 AND (NOT $1 OR trim(draft)<>'')
 RETURNING key,draft,version,updated_at AS "updatedAt",published`,[body.visible,actor,key,body.expectedVersion]);
 if(!rows.length)throw new OperationError(409,'최신 초안과 내용을 확인해 주세요.');
 return rows[0];
}
