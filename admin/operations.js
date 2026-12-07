import {escapeHtml as esc,formatDate,ROLES,STATUSES} from './inquiries.js';
import {normalizeSettings} from '../assets/config/site-settings.js';
export function validSettings(d){try{return typeof d.version==='string'&&!!d.version&&!!normalizeSettings(d);}catch{return false;}}
export function settingsPayload(d,version){if(!version||typeof version!=='string')throw Error('최신 설정을 다시 확인해 주세요.');return {...normalizeSettings(d),expectedVersion:version};}
export function renderSettings(state){if(state.loading)return '<section class="panel"><p role="status">설정을 불러오는 중입니다.</p></section>';if(state.error)return '<section class="panel"><p role="alert">'+esc(state.error)+'</p><button data-ops-refresh>다시 시도</button></section>';const d=state.data;if(!d)return '<section class="panel"><p>설정 서버 미연결</p></section>';return '<section class="panel"><h2>사이트 운영 설정</h2><form class="content-editor" data-settings-form data-version="'+esc(d.version)+'"><label class="check-line"><input type="checkbox" name="maintenance" '+(d.maintenanceEnabled?'checked':'')+'> 수정 중 안내 팝업 표시</label>'+[['middleUrl','중학생용 검사 URL'],['highUrl','고등학생용 검사 URL'],['purchaseUrl','구매 URL']].map(([key,label])=>'<label>'+label+'<input name="'+key+'" type="url" maxlength="2048" value="'+esc(d[key])+'" placeholder="https://"></label>').join('')+'<p>공식 확인된 주소만 입력해 주세요. 서버에서 공개 설정 적용을 승인해야 방문자에게 표시됩니다.</p><button type="submit">설정 저장</button><p role="status" data-ops-status></p></form></section>';}
const cols=[['createdAt','접수일'],['role','구분'],['name','이름'],['school','학교·기관'],['grade','학교급'],['count','예상 인원'],['status','상태']];
export function csvCell(value){let s=String(value??'');if(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
export function exportCsv(items,includeContact=false){if(!Array.isArray(items)||items.length>10000)throw Error('내보내기 범위를 줄여 주세요.');const columns=includeContact?[...cols,['email','이메일'],['phone','연락처']]:cols;return '\uFEFF'+[columns.map(c=>csvCell(c[1])).join(','),...items.map(row=>columns.map(([k])=>csvCell(k==='status'?STATUSES[row[k]]||'':k==='createdAt'?formatDate(row[k]):row[k])).join(','))].join('\r\n');}
export function renderExport(){return '<section class="panel"><h2>문의 내역 다운로드</h2><form class="content-editor" data-export-form><label>시작일<input type="date" name="from" required></label><label>종료일<input type="date" name="to" required></label><label class="check-line"><input type="checkbox" name="contact"> 연락처·이메일 포함 (업무상 필요한 경우만)</label><p>Excel에서 열 수 있는 UTF-8 CSV입니다. 상담 메모와 문의 본문은 내보내지 않습니다.</p><button type="submit">CSV 다운로드</button><p role="status" data-ops-status></p></form></section>';}
function calendarDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) {
    throw Error('날짜를 확인해 주세요.');
  }
  const date = new Date(value + 'T00:00:00.000Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw Error('날짜를 확인해 주세요.');
  }
  return date.getTime() / 86_400_000;
}

export function exportPayload(from, to, includeContact) {
  const days = calendarDay(to) - calendarDay(from) + 1;
  if (days < 1 || days > 366) {
    throw Error('시작일과 종료일을 포함해 최대 366일까지 선택해 주세요.');
  }
  if (typeof includeContact !== 'boolean') {
    throw Error('연락처 포함 여부를 확인해 주세요.');
  }
  return {from, to, includeContact};
}
export function renderAccount(session){return '<section class="panel"><h2>현재 관리자 계정</h2><p>'+esc(session.user.email)+'</p><p>권한: 관리자</p></section><section class="panel"><h2>보안 설정</h2><p>관리자 추가·삭제, 비밀번호 변경, 다중 인증은 인증 서비스에서 관리합니다. 비밀번호를 이 페이지에 저장하지 않습니다.</p><button data-action="logout">로그아웃</button></section>';}
