// Disabled until the operator approves measurement, consent and a collection endpoint.
export const measurementConfig=Object.freeze({enabled:false,endpoint:''});
export const EVENTS=Object.freeze({report_preview:'결과지 미리보기',report_open:'PDF 열기',report_download:'PDF 다운로드 클릭',inquiry_click:'도입 문의 클릭',inquiry_draft_prepared:'문의 초안 작성',inquiry_mail_app_opened:'메일 앱 열기',type_open:'진로 유형 확인'});
export function eventPayload(event,page){if(!Object.hasOwn(EVENTS,event)||!['home','report','adoption'].includes(page))return null;return {event,page};}
