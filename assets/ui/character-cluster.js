// A shared arrangement of the six supplied, unmodified RIASEC illustrations.
export const CLUSTER_CODES = Object.freeze(['R','I','A','S','E','C']);
export function characterCluster(root = './') {
  return `<span class="cf-character-cluster" aria-hidden="true">${CLUSTER_CODES.map(code=>`<span class="cf-cluster-member cf-member-${code}"><img src="${root}assets/characters/${code}.webp" alt="" width="1254" height="1254" decoding="async"></span>`).join('')}</span>`;
}

 
// Conversational introductions paraphrase the approved RIASEC type descriptions.
export const CHARACTER_INTROS = Object.freeze({
  "R": [
    "현실형",
    "직접 만들고 몸으로 경험하는 걸 좋아해!"
  ],
  "I": [
    "탐구형",
    "궁금한 원리를 분석하고 알아가는 걸 좋아해!"
  ],
  "A": [
    "예술형",
    "자유롭게 상상하고 나만의 생각을 표현하는 걸 좋아해!"
  ],
  "S": [
    "사회형",
    "사람들과 함께하고 서로 돕는 걸 좋아해!"
  ],
  "E": [
    "진취형",
    "목표를 세우고 사람들과 함께 이루는 걸 좋아해!"
  ],
  "C": [
    "관습형",
    "규칙에 따라 꼼꼼하게 정리하고 관리하는 걸 좋아해!"
  ]
});
export function interactiveCharacterCluster(root = './') {
  return `<span class="cf-character-cluster" role="group" aria-label="진로 유형 캐릭터 소개">${CLUSTER_CODES.map(code=>`<span class="cf-cluster-member cf-member-${code}"><img src="${root}assets/characters/${code}.webp" alt="" width="1254" height="1254" decoding="async"><button type="button" class="cf-character-hit" data-action="introduce-hero-character" data-character="${code}" aria-label="${CHARACTER_INTROS[code][0]} ${code} 소개 보기" aria-pressed="false" aria-controls="cf-hero-speech"></button></span>`).join('')}</span>`;
}
