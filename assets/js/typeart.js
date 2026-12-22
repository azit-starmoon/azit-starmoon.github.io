// AZIT : Star&Moon — 결과지 유형 그림 (핀터레스트에서 고른 수채 일러스트를 종이 톤으로 보정, 출처는 assets/img/types/CREDITS.md)
// 그림 파일: assets/img/types/<검사>/<유형>.webp (4:5 비율)
const base = new URL('../img/types/', import.meta.url).href;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function typeArt(test, key, { alt = '', cls = '', eager = false } = {}) {
  return `<img class="type-art${cls ? ` ${cls}` : ''}" src="${base}${encodeURIComponent(test)}/${encodeURIComponent(key)}.webp" alt="${esc(alt)}" width="480" height="600" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

// 새 그림을 차례로 넣는 동안, 그림이 있는 유형만 그림 표지로 보여 준다(없는 유형은 예전 표지 그대로).
const READY = {
  godattach: ['secure', 'anxious', 'avoidant', 'fearful'],
  schema: ['d1', 'd5'],
  career: ['s', 'i'],
};
export function hasArt(test, key) {
  const r = READY[test];
  return !r || r.includes(key);
}
