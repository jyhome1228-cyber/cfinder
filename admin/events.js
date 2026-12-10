import {EVENTS,FAQ_QUESTIONS} from '../assets/config/measurement.js';
import {PERIODS} from './analytics.js';
import {metricValue} from './model.js';
import {escapeHtml as esc} from './inquiries.js';
const num=v=>Number.isSafeInteger(v)&&v>=0;
export function eventsPath(period){return 'admin/events?period='+(PERIODS.some(([k])=>k===period)?period:'week');}
export function validEvents(data){return !!data&&Array.isArray(data.items)&&data.items.every(r=>r&&Object.hasOwn(EVENTS,r.event)&&num(r.count))&&new Set(data.items.map(r=>r.event)).size===data.items.length
 && (data.questions===undefined || (Array.isArray(data.questions) && data.questions.every(r=>r&&Object.hasOwn(FAQ_QUESTIONS[r.page]||{},r.question)&&num(r.opens)&&num(r.inquiryClicks))));}
function renderQuestions(rows) {
 if (!rows?.length) return '<section class="panel"><h2>FAQ별 행동</h2><p>집계된 질문별 데이터가 없습니다.</p></section>';
 const body=rows.map(({page,question,opens,inquiryClicks})=>'<tr><td>'+ (page==='home'?'메인':'학교·기관 도입') +'</td><td>'+esc(FAQ_QUESTIONS[page][question])+'</td><td>'+metricValue(opens)+'</td><td>'+metricValue(inquiryClicks)+'</td></tr>').join('');
 return '<section class="panel"><h2>FAQ별 행동</h2><div class="record-table-wrap"><table><thead><tr><th scope="col">페이지</th><th scope="col">질문</th><th scope="col">열람</th><th scope="col">열람 후 문의 클릭</th></tr></thead><tbody>'+body+'</tbody></table></div></section>';
}
export function renderEvents(state){
 const controls='<div class="analytics-period" aria-label="조회 기간">'+PERIODS.map(([key,label])=>'<button data-events-period="'+key+'" aria-pressed="'+String(state.period===key)+'">'+label+'</button>').join('')+'</div>';
 if(state.loading)return controls+'<section class="panel"><p role="status">행동 데이터를 불러오는 중입니다.</p></section>';
 if(state.error)return controls+'<section class="panel"><p role="alert">'+esc(state.error)+'</p><button data-events-period="'+esc(state.period)+'">다시 시도</button></section>';
 const counts=new Map((state.data?.items||[]).map(r=>[r.event,r.count]));
 return controls+'<section class="panel"><h2>주요 사용자 행동</h2><div class="record-table-wrap"><table><thead><tr><th scope="col">행동</th><th scope="col">발생 횟수</th></tr></thead><tbody>'+Object.entries(EVENTS).map(([k,label])=>'<tr><td>'+label+'</td><td>'+metricValue(counts.get(k))+'</td></tr>').join('')+'</tbody></table></div><p class="analytics-note">클릭과 메일 앱 열기는 실제 접수 또는 발송 완료가 아닙니다. 사용자별 중복 행동이 포함될 수 있습니다.</p></section>'+renderQuestions(state.data?.questions);
}
