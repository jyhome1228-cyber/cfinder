// A shared arrangement of the six supplied, unmodified RIASEC illustrations.
export const CLUSTER_CODES = Object.freeze(['R','I','A','S','E','C']);
export function characterCluster(root = './') {
  return `<span class="cf-character-cluster" aria-hidden="true">${CLUSTER_CODES.map(code=>`<span class="cf-cluster-member cf-member-${code}"><img src="${root}assets/characters/${code}.webp" alt="" width="1254" height="1254" decoding="async"></span>`).join('')}</span>`;
}
