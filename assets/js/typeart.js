// AZIT : Star&Moon — 결과지 유형 그림 (Microsoft Fluent Emoji, MIT 라이선스 — assets/img/types/LICENSE-fluent-emoji.txt)
// 그림 파일: assets/img/types/<검사>/<유형>.svg
const base = new URL('../img/types/', import.meta.url).href;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function typeArt(test, key, { alt = '', cls = '' } = {}) {
  return `<img class="type-art${cls ? ` ${cls}` : ''}" src="${base}${encodeURIComponent(test)}/${encodeURIComponent(key)}.svg" alt="${esc(alt)}" width="120" height="120" loading="lazy" decoding="async">`;
}
