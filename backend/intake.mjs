import {randomUUID} from 'node:crypto';
import {OperationError} from './operations.mjs';
function check(ok,status=400){if(!ok)throw new OperationError(status,'문의 정보를 확인해 주세요.');}
function field(v,max){check(typeof v==='string'&&v.length<=max&&!v.includes('\0'));return v.trim()}
async function transaction(pool,fn){
 const db=await pool.connect();
 try{await db.query('BEGIN');const result=await fn(db);await db.query('COMMIT');return result}
 catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
export async function submit(pool,b,policy){
 check(policy&&b.consent===true&&b.policy===policy);
 const role=field(b.role,30),name=field(b.name,60),email=field(b.email,160);
 const grade=field(b.grade||'',30),count=b.count?Number(b.count):null;
 check(['교사','교육기관 담당자','학부모','기타'].includes(role)&&name&&/^[^\s@]+@[^\s@]+\.\S+$/.test(email));
 check(['','중학생','고등학생','중학생 · 고등학생'].includes(grade)&&(!b.count||Number.isInteger(count)&&count>=1&&count<=100000));
 const values=[randomUUID(),role,name,email,field(b.phone||'',30),field(b.school||'',100)];
 return transaction(pool,async db=>{
  await db.query('INSERT INTO customers(id,role,name,email,phone,school) VALUES($1,$2,$3,$4,$5,$6)',values);
  const id=randomUUID();
  await db.query('INSERT INTO inquiries(customer_id,role,name,email,phone,school,id,grade,count,message,consent_at,consent_version) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,now(),$11)',[...values,id,grade||null,count,field(b.message||'',1500),policy]);
  return {id};
 });
}
export async function list(db,q){
 const offset=Number(q.get('cursor')||0);check(Number.isSafeInteger(offset)&&offset>=0);
 const {rows}=await db.query(`SELECT id,role,name,school,status,created_at AS "createdAt" FROM inquiries
 WHERE ($1='' OR strpos(lower(concat_ws(' ',name,school,email)),lower($1))>0)
 AND ($2='' OR role=$2) AND ($3='' OR status=$3)
 ORDER BY created_at DESC,id LIMIT 31 OFFSET $4`,[field(q.get('q')||'',120),q.get('role')||'',q.get('status')||'',offset]);
 return {items:rows.slice(0,30),nextCursor:rows.length>30?String(offset+30):null};
}
export async function detail(db,id){
 const {rows:[row]}=await db.query(`SELECT id,role,name,email,school,phone,status,grade,count,message,created_at AS "createdAt",updated_at::text AS "updatedAt" FROM inquiries WHERE id=$1`,[id]);
 check(row,404);
 row.history=(await db.query('SELECT status,note,created_at AS "createdAt" FROM inquiry_history WHERE inquiry_id=$1 ORDER BY created_at DESC',[id])).rows;
 return row;
}
export async function change(pool,id,actor,b){
 check(actor&&['new','consulting','confirmed','closed'].includes(b.status));
 return transaction(pool,async db=>{
  const {rows:[old]}=await db.query('SELECT status FROM inquiries WHERE id=$1 AND updated_at::text=$2 FOR UPDATE',[id,b.expectedUpdatedAt]);
  check(old,409);
  await db.query('UPDATE inquiries SET status=$2,updated_at=clock_timestamp() WHERE id=$1',[id,b.status]);
  await db.query('INSERT INTO inquiry_history(inquiry_id,administrator_id,previous_status,status,note) VALUES($1,$2,$3,$4,$5)',[id,actor,old.status,b.status,field(b.note||'',1000)]);
  return detail(db,id);
 });
}
