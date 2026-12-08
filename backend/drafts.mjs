import {OperationError} from './operations.mjs';
const fields='key,draft,version,updated_at AS "updatedAt"';
export async function drafts(db){
 return {items:(await db.query('SELECT '+fields+' FROM content_drafts ORDER BY key')).rows};
}
export async function saveDraft(db,key,actor,body){
 if(!actor||!['programs','research','announcement'].includes(key)||typeof body.draft!=='string'||body.draft.length>4000||body.draft.includes('\0')||typeof body.expectedVersion!=='string'||!body.expectedVersion)
  throw new OperationError(400,'입력 내용을 확인해 주세요.');
 const result=await db.query('UPDATE content_drafts SET draft=$1,updated_by=$2,version=gen_random_uuid(),updated_at=now() WHERE key=$3 AND version::text=$4 RETURNING '+fields,[body.draft.trim(),actor,key,body.expectedVersion]);
 if(!result.rows.length)throw new OperationError(409,'최신 초안을 다시 확인해 주세요.');
 return result.rows[0];
}
