import {escapeHtml as esc} from './inquiries.js';
import {metricValue} from './model.js';
export const PERIODS=Object.freeze([['day','오늘'],['week','최근 7일'],['month','최근 30일']]);
const num=v=>Number.isSafeInteger(v)&&v>=0;
export function analyticsPath(period){return 'admin/analytics?period='+ (PERIODS.some(([k])=>k===period)?period:'week');}
export function validAnalytics(d){return !!d&&typeof d==='object'&&['visits','pageviews','uniqueVisitors'].every(k=>d[k]===null||num(d[k]))&&Array.isArray(d.daily)&&d.daily.every(r=>r&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&num(r.visits)&&num(r.pageviews))&&Array.isArray(d.sources)&&d.sources.every(r=>r&&typeof r.label==='string'&&num(r.visits));}
function chart(rows){
 if(!rows.length)return '<p>집계된 날짜별 데이터가 없습니다.</p>';
 const max=Math.max(1,...rows.map(r=>r.visits));
 return '<div class="analytics-bars" role="img" aria-label="날짜별 방문 세션 수">'+rows.map(r=>'<div class="analytics-day"><span>'+metricValue(r.visits)+'</span><i style="height:'+Math.round(r.visits/max*100)+'%"></i><small>'+esc(r.date.slice(5))+'</small></div>').join('')+'</div><div class="record-table-wrap"><table><thead><tr><th scope="col">날짜</th><th scope="col">방문 세션</th><th scope="col">페이지뷰</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.date)+'</td><td>'+metricValue(r.visits)+'</td><td>'+metricValue(r.pageviews)+'</td></tr>').join('')+'</tbody></table></div>';
}
export function renderAnalytics(state){
 const d=state.data;
 const controls='<div class="analytics-period" aria-label="조회 기간">'+PERIODS.map(([key,label])=>'<button data-analytics-period="'+key+'" aria-pressed="'+String(state.period===key)+'">'+label+'</button>').join('')+'</div>';
 if(state.loading)return controls+'<section class="panel"><p role="status">통계를 불러오는 중입니다.</p></section>';
 if(state.error)return controls+'<section class="panel"><p role="alert">'+esc(state.error)+'</p><button data-analytics-period="'+esc(state.period)+'">다시 시도</button></section>';
 if(!d)return controls+'<section class="panel"><p>통계 데이터 연동 전입니다.</p></section>';
 return controls+'<div class="metrics analytics-metrics">'+[['visits','방문 세션'],['pageviews','페이지뷰'],['uniqueVisitors','순 방문자']].map(([key,label])=>'<article><p>'+label+'</p><strong>'+metricValue(d[key])+'</strong></article>').join('')+'</div><section class="panel"><h2>일별 방문 추이</h2>'+chart(d.daily)+'</section><section class="panel"><h2>유입 경로</h2>'+(d.sources.length?'<div class="record-table-wrap"><table><thead><tr><th scope="col">유입 경로</th><th scope="col">방문 세션</th></tr></thead><tbody>'+d.sources.map(r=>'<tr><td>'+esc(r.label)+'</td><td>'+metricValue(r.visits)+'</td></tr>').join('')+'</tbody></table></div>':'<p>집계된 유입 경로가 없습니다.</p>')+'</section><p class="analytics-note">한국시간 기준 · 순 방문자 수는 승인된 집계 방식이 제공되는 경우에만 표시됩니다.</p>';
}
