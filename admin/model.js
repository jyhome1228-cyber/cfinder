export const MENU=Object.freeze([['dashboard','대시보드'],['inquiries','도입 문의'],['customers','고객 관리'],['consultations','상담 관리'],['analytics','방문 통계'],['events','행동 분석'],['content','콘텐츠 관리'],['settings','사이트 설정'],['export','데이터 관리'],['accounts','관리자 설정']]);
export const METRICS=Object.freeze([['visitorsToday','오늘 방문자','명'],['inquiriesNew','신규 문의','건'],['consultationsOpen','상담 진행 중','건'],['adoptionsConfirmed','도입 확정','건']]);
export function metricValue(value){return Number.isSafeInteger(value)&&value>=0?new Intl.NumberFormat('ko-KR').format(value):'—';}
export function validAdminSession(session){return Boolean(session&&session.authenticated===true&&session.user&&session.user.role==='admin');}
export function endpoint(base,path){if(!base)throw Error('인증 서비스 미연결');const u=new URL(base);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('HTTPS 연결이 필요합니다.');return new URL(path,u.href.replace(/\/?$/,'/')).href;}
