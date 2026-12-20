// 숨은 방 — 성향 그림 (Microsoft Fluent Emoji, MIT 라이선스 — night/img/LICENSE-fluent-emoji.txt)
// 그림 파일은 night/img/<key>.svg. 그림이 없는 성향은 빈 문자열을 돌려줘서 자리 없이 그려진다.
const KEYS = new Set([
  'dominant', 'submissive', 'switch', 'master_mistress', 'slave', 'sadist', 'masochist', 'degrader', 'degradee',
  'rigger', 'rope_bunny', 'brat_tamer', 'brat', 'primal_hunter', 'primal_prey', 'owner', 'pet',
  'voyeur', 'exhibitionist', 'non_monogamist', 'experimentalist', 'service_top', 'service_bottom', 'vanilla',
]);
const base = new URL('./img/', import.meta.url).href;
export const hasArt = (key) => KEYS.has(key);
// 목록의 작은 그림(type-art--ic)은 그림이 없을 때도 같은 너비의 빈자리를 둬서 이름 줄을 맞춘다.
export const art = (key, cls = 'type-art') => {
  if (KEYS.has(key)) return `<img class="${cls}" src="${base}${key}.svg" alt="" width="120" height="120" loading="lazy" decoding="async">`;
  return /type-art--ic/.test(cls) ? `<span class="${cls}" aria-hidden="true"></span>` : '';
};
