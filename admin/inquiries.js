export const ROLES=['교사','교육기관 담당자','학부모','기타'];
export const STATUSES=Object.freeze({new:'신규',consulting:'상담 중',confirmed:'도입 확정',closed:'종료'});
export function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const esc=escapeHtml;
export function validList(data){return data&&Array.isArray(data.items)&&data.items.every(x=>x&&typeof x.id==='string')&&(!data.nextCursor||typeof data.nextCursor==='string');}
export function formatDate(value){const date=new Date(value);return value&&!Number.isNaN(date.getTime())?new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(date):'—';}
export function listPath(kind,filters={}){if(!['inquiries','customers'].includes(kind))throw Error('Invalid collection');const q=new URLSearchParams({limit:'30'});if(filters.q?.trim())q.set('q',filters.q.trim().slice(0,120));if(ROLES.includes(filters.role))q.set('role',filters.role);if(kind==='inquiries'&&Object.hasOwn(STATUSES,filters.status))q.set('status',filters.status);if(filters.cursor)q.set('cursor',filters.cursor);return 'admin/'+kind+'?'+q.toString();}
export function renderRecords(kind,state){
 const isInquiry=kind==='inquiries',filters=state.filters||{},data=state.data;
 const option=(v,t,selected)=>'<option value="'+esc(v)+'" '+(selected?'selected':'')+'>'+esc(t)+'</option>';
 const search='<form class="record-filters" data-record-filter><label>검색<input name="q" value="'+esc(filters.q)+'" placeholder="이름, 학교·기관, 이메일" maxlength="120"></label><label>구분<select name="role">'+option('','전체',!filters.role)+ROLES.map(v=>option(v,v,filters.role===v)).join('')+'</select></label>'+(isInquiry?'<label>상태<select name="status">'+option('','전체',!filters.status)+Object.entries(STATUSES).map(([v,t])=>option(v,t,filters.status===v)).join('')+'</select></label>':'')+'<button type="submit">검색</button><button type="button" data-record-action="reset">초기화</button></form>';
 let body='';
 if(state.loading)body='<p role="status">불러오는 중입니다.</p>';
 else if(state.error)body='<p role="alert">'+esc(state.error)+'</p><button data-record-action="refresh">다시 시도</button>';
 else if(!data)body='<p>데이터를 아직 조회하지 않았습니다.</p>';
 else if(!data.items.length)body='<p>조회된 '+(isInquiry?'문의':'고객')+'가 없습니다.</p>';
 else {
 const headers=isInquiry?['접수일','구분','이름','학교·기관','상태','상세']:['구분','이름','학교·기관','이메일','문의 수','상세'];
 body='<div class="record-table-wrap"><table><thead><tr>'+headers.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+data.items.map(row=>{
 const cells=isInquiry?[formatDate(row.createdAt),row.role,row.name,row.school,STATUSES[row.status]||'—']:[row.role,row.name,row.school,row.email,Number.isSafeInteger(row.inquiryCount)&&row.inquiryCount>=0?row.inquiryCount:'—'];
 return '<tr>'+cells.map(x=>'<td>'+esc(x??'—')+'</td>').join('')+'<td><button data-record-id="'+esc(row.id)+'">보기</button></td></tr>';
 }).join('')+'</tbody></table></div>';
 }
 const pagination=data&&!state.loading&&!state.error?'<div class="record-pagination"><button data-record-action="first" '+(!filters.cursor?'disabled':'')+'>첫 페이지</button><button data-record-action="next" '+(!data.nextCursor?'disabled':'')+'>다음 페이지</button></div>':'';
 return '<section class="panel records-panel">'+search+body+pagination+'</section>';
}
export function renderDetail(kind,row){
 const fields=[['구분',row.role],['이름',row.name],['학교·기관',row.school],['이메일',row.email],['연락처',row.phone]];
 if(kind==='inquiries')fields.push(['접수일',formatDate(row.createdAt)],['대상 학교급',row.grade],['예상 인원',row.count],['상태',STATUSES[row.status]||'—'],['문의 내용',row.message]);
 else fields.push(['문의 수',row.inquiryCount],['최근 문의',formatDate(row.lastInquiryAt)]);
 return '<div class="record-detail"><div class="record-detail-head"><h2>'+ (kind==='inquiries'?'문의 상세':'고객 상세')+'</h2><button data-record-action="close">닫기</button></div><dl>'+fields.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v??'—')+'</dd></div>').join('')+'</dl></div>';
}
