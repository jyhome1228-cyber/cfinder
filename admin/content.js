import {escapeHtml as esc,formatDate} from './inquiries.js';
// Official assessment definitions, RIASEC, scoring and price remain in version-controlled source.
export const CONTENT_FIELDS=Object.freeze({programs:'연계 교육프로그램 추가 소개',research:'개발 배경 및 협약 소개',announcement:'추가 공지 문구'});
export function validContent(data){return !!data&&Array.isArray(data.items)&&data.items.every(r=>r&&Object.hasOwn(CONTENT_FIELDS,r.key)&&typeof r.draft==='string'&&typeof r.version==='string'&&r.version.length>0&&r.draft.length<=4000)&&new Set(data.items.map(r=>r.key)).size===data.items.length;}
export function contentPayload(key,draft,version){if(!Object.hasOwn(CONTENT_FIELDS,key))throw Error('수정할 수 없는 항목입니다.');if(typeof draft!=='string'||draft.length>4000)throw Error('4,000자 이내로 작성해 주세요.');if(typeof version!=='string'||!version)throw Error('최신 내용을 다시 확인해 주세요.');return {draft:draft.trim(),expectedVersion:version};}
export function renderContent(state){
 if(state.loading)return '<section class="panel"><p role="status">콘텐츠를 불러오는 중입니다.</p></section>';
 if(state.error)return '<section class="panel"><p role="alert">'+esc(state.error)+'</p><button data-content-refresh>다시 시도</button></section>';
 const items=state.data?.items||[];
 return '<section class="panel"><h2>공식 검사 정보</h2><p>검사 소개 원문, 유형별 설명, 검사 수치 및 가격은 소스코드에서 검수합니다. 이 화면에서는 변경하지 않습니다.</p></section><section class="panel"><h2>추가 콘텐츠 초안</h2><p>공식 자료를 확인한 후 작성해 주세요. 초안 저장만으로는 홈페이지가 변경되지 않습니다.</p>'+(!state.data?'<p>콘텐츠 저장소 연동 전입니다.</p>':items.length?items.map(r=>'<form class="content-editor" data-content-form data-key="'+esc(r.key)+'" data-version="'+esc(r.version)+'"><label>'+CONTENT_FIELDS[r.key]+'<textarea name="draft" rows="5" maxlength="4000">'+esc(r.draft)+'</textarea></label><small>최근 수정: '+esc(formatDate(r.updatedAt))+'</small><button type="submit">초안 저장</button>'+(state.data.publishing?'<details><summary>현재 게시 문구</summary><pre data-live-copy>'+esc(r.published??'게시된 문구가 없습니다.')+'</pre></details><button type="button" data-publish="yes">저장한 초안 게시</button> <button type="button" data-publish="no">게시 내리기</button>':'')+'<p role="status" data-content-status></p></form>').join(''):'<p>등록된 콘텐츠가 없습니다.</p>')+'</section>';
}

