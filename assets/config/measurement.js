// Disabled until the operator approves measurement, consent and a collection endpoint.
export const measurementConfig=Object.freeze({enabled:false,endpoint:''});
export const EVENTS=Object.freeze({report_preview:'결과지 미리보기',report_open:'PDF 열기',report_download:'PDF 다운로드 클릭',inquiry_click:'도입 문의 클릭',inquiry_draft_prepared:'문의 초안 작성',inquiry_mail_app_opened:'메일 앱 열기',type_open:'진로 유형 확인',faq_open:'FAQ 열람',faq_inquiry_click:'FAQ 이후 도입 문의 클릭'});
export const FAQ_QUESTIONS = {
  "home": {
    "audience": "누가 검사할 수 있나요?",
    "duration": "검사 시간은 얼마나 걸리나요?",
    "coverage": "어떤 내용을 검사하나요?",
    "report": "어떤 결과지를 받나요?",
    "price": "검사 비용은 얼마인가요?",
    "apply": "학교나 개인은 어떻게 신청하나요?"
  },
  "adoption": {
    "school-levels": "중학생용과 고등학생용 진로검사는 어떻게 다른가요?",
    "riasec-types": "C-Finder의 RIASEC 진로 유형은 무엇인가요?",
    "report-reading": "C-Finder 결과지는 어떻게 읽나요?",
    "overview": "C-Finder는 어떤 진로검사인가요?",
    "development": "C-Finder는 누가 개발했고, 어떤 과정을 거쳤나요?",
    "time-cost": "검사 시간과 비용은 얼마인가요?",
    "career-programs": "진로검사 결과를 상담이나 학교 진로캠프에 어떻게 활용하나요?",
    "class-assessment": "학급 단위 진로검사를 하려면 무엇을 준비해야 하나요?",
    "individual": "개인도 신청할 수 있나요?",
    "report-access": "학생 결과는 누가 확인할 수 있나요?",
    "privacy": "학생 개인정보는 어떻게 처리하나요?",
    "counseling": "진로상담이나 학교생활기록부에 활용할 수 있나요?",
    "retest": "재검사가 가능한가요?"
  }
};

export function faqQuestionId(page, label) {
  return Object.entries(FAQ_QUESTIONS[page] || {}).find(([, question]) => question === label)?.[0];
}

export function eventPayload(event, page, question) {
  if (!Object.hasOwn(EVENTS, event) || !['home', 'report', 'adoption'].includes(page)) return null;
  if (event.startsWith('faq_')) {
    if (!Object.hasOwn(FAQ_QUESTIONS[page] || {}, question)) return null;
    return {event, page, question};
  }
  return {event, page};
}
