// AZIT : Star&Moon — 결과지 유형 그림 (핀터레스트에서 고른 수채 일러스트를 종이 톤으로 보정, 출처는 assets/img/types/CREDITS.md)
// 그림 파일: assets/img/types/<검사>/<유형>.webp (4:5 비율)
const base = new URL('../img/types/', import.meta.url).href;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function typeArt(test, key, { alt = '', cls = '', eager = false } = {}) {
  return `<img class="type-art${cls ? ` ${cls}` : ''}" src="${base}${encodeURIComponent(test)}/${encodeURIComponent(key)}.webp" alt="${esc(alt)}" width="480" height="600" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
