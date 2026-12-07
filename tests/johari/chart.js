// AZIT : Star&Moon — 조하리의 창 그림 (SVG 문자열)
// 왼쪽 열은 내가 아는 나, 위쪽 줄은 지인이 아는 나. 칸을 가르는 선은 단어 수에 따라 움직인다
// (내가 아는 단어가 많을수록 왼쪽 열이 넓고, 지인이 아는 단어가 많을수록 위쪽 줄이 높다). 읽기 쉽게 25~75% 안에서만 움직인다.
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NAMES = { open: '열린 창', blind: '보이지 않는 창', hidden: '숨겨진 창', unknown: '미지의 창' };
const COLORS = { open: '#2a78d6', blind: '#eb6834', hidden: '#1baf7a', unknown: '#8a8fa8' };
let uid = 0;

export function windowChart(counts = {}, { size = 300, labels = true, title = '' } = {}) {
  const c = { open: 0, blind: 0, hidden: 0, unknown: 0, ...counts };
  const total = c.open + c.blind + c.hidden + c.unknown || 1;
  const clamp = (v) => Math.max(0.25, Math.min(0.75, v));
  const fx = clamp((c.open + c.hidden) / total);
  const fy = clamp((c.open + c.blind) / total);
  const padL = labels ? 26 : 4;
  const padT = labels ? 24 : 4;
  const S = size - padL - 4;
  const x0 = padL;
  const y0 = padT;
  const mx = x0 + S * fx;
  const my = y0 + S * fy;
  const cells = [
    ['open', x0, y0, mx - x0, my - y0],
    ['blind', mx, y0, x0 + S - mx, my - y0],
    ['hidden', x0, my, mx - x0, y0 + S - my],
    ['unknown', mx, my, x0 + S - mx, y0 + S - my],
  ];
  const cid = `jw-clip-${++uid}`;
  const body = cells.map(([k, x, y, w, h]) => {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const big = Math.min(w, h) > 70;
    return `<rect class="jw-cell jw-cell--${k}" x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${COLORS[k]}" fill-opacity="${k === 'unknown' ? 0.12 : 0.16}"/>
      <text class="jw-num" x="${f1(cx)}" y="${f1(cy + (labels && big ? 2 : 8))}" text-anchor="middle" fill="${COLORS[k]}">${c[k]}</text>
      ${labels ? `<text class="jw-name" x="${f1(cx)}" y="${f1(cy + (big ? 22 : 20))}" text-anchor="middle">${NAMES[k]}</text>` : ''}`;
  }).join('');
  const W = padL + S + 4;
  const H = padT + S + 4;
  return `<svg class="jw" viewBox="0 0 ${f1(W)} ${f1(H)}" role="img" aria-label="${esc(title || `조하리의 창: 열린 창 ${c.open}, 보이지 않는 창 ${c.blind}, 숨겨진 창 ${c.hidden}, 미지의 창 ${c.unknown}`)}">
    <title>${esc(title || '조하리의 창')}</title>
    <clipPath id="${cid}"><rect x="${x0}" y="${y0}" width="${f1(S)}" height="${f1(S)}" rx="12"/></clipPath>
    <rect class="jw-bg" x="${x0}" y="${y0}" width="${f1(S)}" height="${f1(S)}" rx="12"/>
    <g clip-path="url(#${cid})">${body}</g>
    <line class="jw-line" x1="${f1(mx)}" y1="${y0}" x2="${f1(mx)}" y2="${f1(y0 + S)}"/>
    <line class="jw-line" x1="${x0}" y1="${f1(my)}" x2="${f1(x0 + S)}" y2="${f1(my)}"/>
    <rect class="jw-frame" x="${x0}" y="${y0}" width="${f1(S)}" height="${f1(S)}" rx="12"/>
    ${labels ? `<text class="jw-ax" x="${f1((x0 + mx) / 2)}" y="${f1(y0 - 8)}" text-anchor="middle">내가 아는 나</text>
    <text class="jw-ax" x="${f1((mx + x0 + S) / 2)}" y="${f1(y0 - 8)}" text-anchor="middle">내가 모르는 나</text>
    <text class="jw-ax" x="${f1(x0 - 9)}" y="${f1((y0 + my) / 2)}" text-anchor="middle" transform="rotate(-90 ${f1(x0 - 9)} ${f1((y0 + my) / 2)})">지인이 아는 나</text>
    <text class="jw-ax" x="${f1(x0 - 9)}" y="${f1((my + y0 + S) / 2)}" text-anchor="middle" transform="rotate(-90 ${f1(x0 - 9)} ${f1((my + y0 + S) / 2)})">지인이 모르는 나</text>` : ''}
  </svg>`;
}
