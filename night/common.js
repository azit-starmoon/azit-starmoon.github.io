// 숨은 방 — 공통 도구
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (t, v = {}) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
// 빈칸이면 (빈칸) 표시, 아니면 글(줄바꿈 살림)
export const fill = (t, v) => (String(t || '').trim() ? esc(fmt(t, v)).replace(/\n/g, '<br>') : '<span class="blank">(빈칸)</span>');
export const has = (t) => !!String(t || '').trim();

// 가이드 글 본문: 빈 줄로 문단, '## ' 소제목, '- ' 목록
export function md(text) {
  if (!has(text)) return '<p><span class="blank">(빈칸)</span></p>';
  return String(text).trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split('\n');
    if (lines.every((l) => /^\s*-\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${esc(l.replace(/^\s*-\s+/, ''))}</li>`).join('')}</ul>`;
    if (/^##\s+/.test(lines[0])) return `<h3>${esc(lines[0].replace(/^##\s+/, ''))}</h3>${lines.length > 1 ? `<p>${lines.slice(1).map(esc).join('<br>')}</p>` : ''}`;
    return `<p>${lines.map(esc).join('<br>')}</p>`;
  }).join('');
}

export function toast(t) {
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = t; el.setAttribute('role', 'status');
  document.body.appendChild(el); setTimeout(() => el.remove(), 2400);
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* 복사 못 함 */ }
    ta.remove(); return ok;
  }
}

export const top = () => window.scrollTo(0, 0);
