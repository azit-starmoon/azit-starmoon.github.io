// AZIT : Star&Moon — 검사 안내장
// 검사 카드의 '안내장'을 누르면 뜨는 한 장짜리 안내: 질문형 제목 + STEP 1(이럴 때) · STEP 2(답하기) · STEP 3(알게 되는 것, 그림 세 칸).
// 새 검사를 열 때 GUIDES 에 한 칸을 더하면 된다(그림은 아래 ICON, SCENE 에서 골라 씀).
import { esc } from './ui.js';
import { TESTS } from './registry.js';

/* ---------- 작은 그림 (모두 60×60) ---------- */
const C = { brand: '#4b5bdb', soft: '#dfe3fb', tint: '#f1f3fb', star: '#f2b544', ink: '#555c7b', ink3: '#868ca7', violet: '#8b7bd8', coral: '#e98a6b', pink: '#e46f9b', sky: '#4fa3c7', green: '#1f8a5a', mint: '#def3e8', peach: '#ffeede', rose: '#fde3ec', lav: '#e4e8fb', orange: '#f0a36b', blue: '#7c89e6' };
const svg = (inner, vb = '0 0 60 60') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${inner}</svg>`;
const starPath = (x, y, r = 9, fill = C.star) => {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); }
  return `<path d="${d}Z" fill="${fill}"/>`;
};
const T = (x, y, s, fill, size = 9, w = 700, anchor = 'start') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;

const ICON = {
  // 네 칸 지도(애착·자존감·생각 모양): hl = 별이 놓일 칸 0~3
  quad: (hl = 0) => svg(`<rect x="4" y="4" width="25" height="25" rx="6" fill="${C.peach}"/><rect x="31" y="4" width="25" height="25" rx="6" fill="${C.rose}"/>
    <rect x="4" y="31" width="25" height="25" rx="6" fill="${C.mint}"/><rect x="31" y="31" width="25" height="25" rx="6" fill="${C.lav}"/>
    ${(() => { const [x, y] = [[17, 17], [43, 17], [17, 43], [43, 43]][hl]; return `<circle cx="${x}" cy="${y}" r="8" fill="#fff" stroke="${C.star}" stroke-width="1.5"/>${starPath(x, y, 5.5)}`; })()}`),
  // 두 막대
  bars: (a = '불안', b = '회피', pa = 38, pb = 17) => svg(`${T(4, 17, a, '#b0601c')}<rect x="4" y="21" width="52" height="7" rx="3.5" fill="${C.tint}"/><rect x="4" y="21" width="${pa}" height="7" rx="3.5" fill="${C.orange}"/>
    ${T(4, 41, b, '#3846bd')}<rect x="4" y="45" width="52" height="7" rx="3.5" fill="${C.tint}"/><rect x="4" y="45" width="${pb}" height="7" rx="3.5" fill="${C.blue}"/>`),
  // 네 갈래 막대(기대는 곳 등)
  bars4: (labels = ['인정', '성취', '외모', '관계'], v = [44, 30, 18, 36]) => svg(labels.map((l, i) => `${T(3, 12 + i * 13, l, C.ink, 7.5)}<rect x="22" y="${6 + i * 13}" width="34" height="7" rx="3.5" fill="${C.tint}"/><rect x="22" y="${6 + i * 13}" width="${v[i] * 0.77}" height="7" rx="3.5" fill="${[C.violet, C.coral, C.pink, C.sky][i]}"/>`).join('')),
  // 관계별 지도
  rel: (ls = ['엄마', '연인', '친구', '아빠']) => {
    const pts = [[30, 8, 3], [52, 30, 1.2], [30, 52, 2], [8, 30, 0.8]];
    return svg(`${pts.map(([x, y, s]) => `<line x1="30" y1="30" x2="${x}" y2="${y}" stroke="#a9b2f0" stroke-width="${s * 1.4}" ${s < 1.5 ? 'stroke-dasharray="2 2"' : ''}/>`).join('')}
      ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#fff" stroke="#c7cdf5"/>${T(x, y + 2.5, ls[i], C.ink, 6, 500, 'middle')}`).join('')}
      <circle cx="30" cy="30" r="9" fill="${C.star}"/>${starPath(30, 30, 5, '#fff')}`);
  },
  gauge: (label = '높음', color = C.violet) => svg(`<path d="M8 42 A22 22 0 0 1 52 42" fill="none" stroke="${C.tint}" stroke-width="8" stroke-linecap="round"/>
    <path d="M8 42 A22 22 0 0 1 46 26" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/>
    <line x1="30" y1="42" x2="44" y2="29" stroke="#1f2544" stroke-width="2.5" stroke-linecap="round"/><circle cx="30" cy="42" r="3.5" fill="#1f2544"/>${T(30, 56, label, C.ink, 8.5, 700, 'middle')}`),
  battery: (label = '요즘 상태') => svg(`<rect x="8" y="18" width="40" height="24" rx="6" fill="#fff" stroke="${C.ink}" stroke-width="2"/><rect x="49" y="25" width="4" height="10" rx="2" fill="${C.ink}"/>
    <rect x="12" y="22" width="11" height="16" rx="3" fill="${C.coral}"/><path d="M33 22 l-5 9 h6 l-4 8" fill="none" stroke="${C.star}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${T(30, 54, label, C.ink, 8.5, 700, 'middle')}`),
  house: () => svg(`<path d="M10 30 L30 12 L50 30" fill="none" stroke="${C.sky}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="16" y="28" width="28" height="20" rx="3" fill="#e6f3f8"/><path d="M30 46 c-6 -4 -7 -10 0 -14 c7 4 6 10 0 14z" fill="${C.green}" opacity=".8"/><circle cx="47" cy="12" r="5" fill="${C.star}" opacity=".8"/>`),
  family: () => svg(`<path d="M8 28 L30 10 L52 28" fill="none" stroke="${C.sky}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="20" cy="33" r="5" fill="${C.violet}"/><path d="M12 52 q8 -14 16 0z" fill="${C.violet}"/>
    <circle cx="40" cy="33" r="5" fill="${C.pink}"/><path d="M32 52 q8 -14 16 0z" fill="${C.pink}"/>
    <circle cx="30" cy="40" r="3.6" fill="${C.star}"/><path d="M24.5 53 q5.5 -10 11 0z" fill="${C.star}"/>`),
  // 아홉 점 별자리
  ennea: () => {
    const p = [...Array(9)].map((_, i) => { const a = (i * 40 - 90) * Math.PI / 180; return [30 + 22 * Math.cos(a), 30 + 22 * Math.sin(a)]; });
    return svg(`<circle cx="30" cy="30" r="22" fill="none" stroke="${C.soft}" stroke-width="1.5"/>
      <path d="M${p[0][0]} ${p[0][1]} L${p[3][0]} ${p[3][1]} L${p[6][0]} ${p[6][1]}Z" fill="none" stroke="#a9b2f0" stroke-width="1.2"/>
      ${p.map(([x, y], i) => i === 3 ? `<circle cx="${x}" cy="${y}" r="7" fill="${C.star}"/>${starPath(x, y, 4.5, '#fff')}` : `<circle cx="${x}" cy="${y}" r="3.2" fill="${C.brand}" opacity=".75"/>`).join('')}`);
  },
  heartShield: () => svg(`<path d="M30 8 L48 15 V30 C48 42 40 49 30 53 C20 49 12 42 12 30 V15Z" fill="${C.lav}" stroke="#a9b2f0" stroke-width="1.5"/>
    <path d="M30 41 C22 35 19 31 19 27 a5.5 5.5 0 0 1 11 -1 a5.5 5.5 0 0 1 11 1 C41 31 38 35 30 41z" fill="${C.pink}"/>`),
  upDown: () => svg(`<path d="M20 48 V14 M12 22 L20 12 L28 22" fill="none" stroke="${C.green}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M40 12 V46 M32 38 L40 48 L48 38" fill="none" stroke="${C.coral}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${T(20, 58, '성장', C.green, 7.5, 700, 'middle')}${T(40, 58, '스트레스', C.coral, 7.5, 700, 'middle')}`, '0 0 60 60'),
  // 다섯 꼭짓점 별 모양
  star5: () => {
    const v = [0.95, 0.6, 0.8, 0.85, 0.45];
    const pt = (i, r) => { const a = (i * 72 - 90) * Math.PI / 180; return [30 + r * Math.cos(a), 31 + r * Math.sin(a)]; };
    const out = [0, 1, 2, 3, 4].map((i) => pt(i, 24)), sh = v.map((r, i) => pt(i, 24 * r));
    return svg(`<path d="M${out.map((p) => p.join(' ')).join(' L')}Z" fill="none" stroke="${C.soft}" stroke-width="1.5"/>
      <path d="M${sh.map((p) => p.join(' ')).join(' L')}Z" fill="${C.brand}" fill-opacity=".22" stroke="${C.brand}" stroke-width="2" stroke-linejoin="round"/>
      ${sh.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${['#6250d6', '#1a9f70', '#e0602c', '#2a78d6', '#d55181'][i]}"/>`).join('')}`);
  },
  histo: () => svg([0, 1, 2, 3, 4, 5].map((i) => { const h = [26, 38, 18, 32, 44, 22][i]; return `<rect x="${6 + i * 8.4}" y="${50 - h}" width="6" height="${h}" rx="3" fill="${[C.violet, C.brand, C.sky, C.green, C.star, C.pink][i]}"/>`; }).join('') + `<line x1="4" y1="52" x2="56" y2="52" stroke="${C.soft}" stroke-width="1.5"/>`),
  chat: () => svg(`<rect x="5" y="10" width="32" height="20" rx="8" fill="${C.brand}" opacity=".85"/><path d="M12 30 l-2 7 l8 -7" fill="${C.brand}" opacity=".85"/>
    <rect x="22" y="28" width="32" height="20" rx="8" fill="${C.star}"/><path d="M47 48 l2 7 l-8 -7" fill="${C.star}"/>
    <circle cx="14" cy="20" r="2" fill="#fff"/><circle cx="21" cy="20" r="2" fill="#fff"/><circle cx="28" cy="20" r="2" fill="#fff"/>`),
  // 여덟 방향 원형 + 기우는 방향 화살표
  octa: () => {
    const p = [...Array(8)].map((_, i) => { const a = (i * 45 - 90) * Math.PI / 180; return [30 + 22 * Math.cos(a), 30 + 22 * Math.sin(a)]; });
    return svg(`<circle cx="30" cy="30" r="22" fill="${C.tint}" stroke="${C.soft}" stroke-width="1.5"/>${p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#a9b2f0"/>`).join('')}
      <path d="M30 30 L44 16" stroke="${C.coral}" stroke-width="3" stroke-linecap="round"/><path d="M38 14 L45.5 14.5 L46 22" fill="none" stroke="${C.coral}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="30" r="3.5" fill="#1f2544"/>`);
  },
  scale: () => svg(`<path d="M30 10 V50 M20 50 H40" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/><path d="M10 18 H50" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M10 18 L4 32 H16Z M50 18 L44 32 H56Z" fill="none" stroke="#a9b2f0" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M4 32 a6 4 0 0 0 12 0Z" fill="${C.violet}"/><path d="M44 32 a6 4 0 0 0 12 0Z" fill="${C.star}"/><circle cx="30" cy="10" r="3" fill="${C.ink}"/>`),
  window4: () => svg(`<rect x="6" y="6" width="48" height="48" rx="8" fill="#fff" stroke="${C.ink}" stroke-width="2"/><path d="M30 6 V54 M6 30 H54" stroke="${C.ink}" stroke-width="2"/>
    <rect x="8" y="8" width="20" height="20" rx="5" fill="#fff6d9"/><rect x="32" y="8" width="20" height="20" rx="5" fill="${C.rose}"/><rect x="8" y="32" width="20" height="20" rx="5" fill="${C.lav}"/><rect x="32" y="32" width="20" height="20" rx="5" fill="#ececf2"/>
    ${starPath(18, 18, 5)}`),
  eyes2: () => svg(`<circle cx="18" cy="20" r="7" fill="#fff" stroke="${C.violet}" stroke-width="2"/><path d="M6 44 q12 -18 24 0" fill="#fff" stroke="${C.violet}" stroke-width="2"/>
    <circle cx="42" cy="20" r="7" fill="#fff" stroke="${C.pink}" stroke-width="2"/><path d="M30 44 q12 -18 24 0" fill="#fff" stroke="${C.pink}" stroke-width="2"/>
    <rect x="14" y="48" width="32" height="9" rx="4.5" fill="${C.star}"/>${T(30, 55, '단어', '#fff', 7, 700, 'middle')}`),
  sprout: () => svg(`<path d="M30 52 V28" stroke="${C.green}" stroke-width="3" stroke-linecap="round"/><path d="M30 34 C18 34 12 26 12 18 C24 18 30 24 30 34Z" fill="#7cc6a0"/>
    <path d="M30 28 C30 18 38 10 50 10 C50 22 42 28 30 28Z" fill="${C.green}" opacity=".85"/><path d="M16 52 H44" stroke="#c7a27a" stroke-width="3" stroke-linecap="round"/>`),
  rose: () => {
    const v = [0.4, 0.9, 0.55, 0.7, 0.3, 0.85, 0.5, 0.65, 0.35, 0.95, 0.45, 0.6];
    return svg(`<circle cx="30" cy="30" r="24" fill="${C.tint}"/>${v.map((r, i) => { const a = (i * 30 - 90) * Math.PI / 180, L = 6 + 18 * r; return `<line x1="30" y1="30" x2="${30 + L * Math.cos(a)}" y2="${30 + L * Math.sin(a)}" stroke="${r > 0.6 ? C.pink : '#a9b2f0'}" stroke-width="4" stroke-linecap="round"/>`; }).join('')}<circle cx="30" cy="30" r="4" fill="#fff"/>`);
  },
  shield: () => svg(`<path d="M30 6 L50 13 V29 C50 42 41 50 30 54 C19 50 10 42 10 29 V13Z" fill="${C.lav}" stroke="${C.blue}" stroke-width="2"/><path d="M21 30 l6 6 l12 -13" fill="none" stroke="${C.brand}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`),
  pen: () => svg(`<rect x="8" y="10" width="30" height="40" rx="5" fill="#fff" stroke="#c7cdf5" stroke-width="2"/><path d="M14 22 H32 M14 30 H28 M14 38 H24" stroke="${C.soft}" stroke-width="3" stroke-linecap="round"/>
    <path d="M30 44 L48 18 L54 22 L36 48 L29 50Z" fill="${C.star}"/><path d="M48 18 L54 22" stroke="#c98a12" stroke-width="2"/>`),
  flower: (n = 4, v) => {
    const cols = [C.violet, C.coral, C.pink, C.sky, C.green, C.star, C.blue, C.orange, '#7cc6a0'];
    v = v || [...Array(n)].map((_, i) => [0.9, 0.6, 0.8, 0.95, 0.7, 0.55, 0.85, 0.65, 0.75][i]);
    return svg(`${v.map((r, i) => { const L = 22 * r; return `<ellipse cx="30" cy="${30 - L / 2}" rx="${Math.max(3.4, 14 / n * 2.1 * r)}" ry="${L / 2}" fill="${cols[i % cols.length]}" opacity=".78" transform="rotate(${i * 360 / n} 30 30)"/>`; }).join('')}
      <circle cx="30" cy="30" r="5.5" fill="#fff" stroke="${C.star}" stroke-width="1.5"/>${starPath(30, 30, 3.4)}`);
  },
  heartPlus: () => svg(`<path d="M30 50 C14 39 8 31 8 23 a11 11 0 0 1 22 -3 a11 11 0 0 1 22 3 C52 31 46 39 30 50z" fill="#ffd9e4"/>
    <path d="M30 22 V40 M21 31 H39" stroke="${C.pink}" stroke-width="4" stroke-linecap="round"/>`),
  heartHand: () => svg(`<path d="M30 36 C20 29 16 24 16 19 a7 7 0 0 1 14 -2 a7 7 0 0 1 14 2 C44 24 40 29 30 36z" fill="${C.pink}"/>
    <path d="M6 44 C14 40 20 42 26 46 H38 a3 3 0 0 1 0 6 H22 M38 49 L50 42 a3 3 0 0 1 4 4 L40 56 H14 L6 52" fill="#ffe7d6" stroke="#d9a27e" stroke-width="1.6" stroke-linejoin="round"/>`),
  calendar: () => svg(`<rect x="8" y="12" width="44" height="40" rx="7" fill="#fff" stroke="${C.ink}" stroke-width="2"/><path d="M8 22 H52" stroke="${C.ink}" stroke-width="2"/><path d="M19 8 V16 M41 8 V16" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M14 44 L24 36 L32 40 L46 28" fill="none" stroke="${C.brand}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="46" cy="28" r="3" fill="${C.star}"/>`),
  podium: () => svg(`<rect x="22" y="26" width="16" height="28" rx="3" fill="${C.star}"/><rect x="6" y="34" width="16" height="20" rx="3" fill="#c7cdf5"/><rect x="38" y="40" width="16" height="14" rx="3" fill="#f4c9a8"/>
    ${T(30, 44, '1', '#fff', 11, 800, 'middle')}${T(14, 48, '2', '#fff', 10, 800, 'middle')}${T(46, 51, '3', '#fff', 9, 800, 'middle')}${starPath(30, 15, 8)}`),
  wheel: (n = 12) => svg(`${[...Array(n)].map((_, i) => { const a0 = (i * 360 / n - 90) * Math.PI / 180, a1 = ((i + 1) * 360 / n - 90 - 3) * Math.PI / 180, r = [24, 16, 20, 14, 22, 18][i % 6];
    return `<path d="M30 30 L${30 + r * Math.cos(a0)} ${30 + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${30 + r * Math.cos(a1)} ${30 + r * Math.sin(a1)}Z" fill="${[C.violet, C.sky, C.green, C.star, C.pink, C.coral][i % 6]}" opacity="${i < 2 || i === 6 ? 0.95 : 0.5}"/>`; }).join('')}<circle cx="30" cy="30" r="4" fill="#fff"/>`),
  gem: () => svg(`<path d="M16 14 H44 L54 26 L30 52 L6 26Z" fill="#dfe3fb" stroke="${C.brand}" stroke-width="2" stroke-linejoin="round"/><path d="M6 26 H54 M22 14 L30 26 L38 14 M18 26 L30 52 L42 26" fill="none" stroke="${C.brand}" stroke-width="1.4" stroke-linejoin="round"/>
    ${starPath(49, 10, 5)}`),
  hex: (labels) => {
    const p = [...Array(6)].map((_, i) => { const a = (i * 60 - 90) * Math.PI / 180; return [30 + 23 * Math.cos(a), 31 + 23 * Math.sin(a)]; });
    const v = [0.55, 0.85, 0.95, 0.75, 0.6, 0.4];
    const s = p.map(([x, y], i) => [30 + (x - 30) * v[i], 31 + (y - 31) * v[i]]);
    return svg(`<path d="M${p.map((q) => q.join(' ')).join(' L')}Z" fill="${C.tint}" stroke="${C.soft}" stroke-width="1.5"/>
      <path d="M${s.map((q) => q.join(' ')).join(' L')}Z" fill="${C.sky}" fill-opacity=".3" stroke="${C.sky}" stroke-width="2" stroke-linejoin="round"/>
      ${labels ? p.map(([x, y], i) => T(30 + (x - 30) * 1.0, 31 + (y - 31) * 1.0 + 3, labels[i], C.ink, 7, 800, 'middle')).join('') : ''}`);
  },
  briefcase: () => svg(`<rect x="8" y="20" width="44" height="30" rx="6" fill="${C.coral}" opacity=".85"/><path d="M22 20 V14 a4 4 0 0 1 4 -4 h8 a4 4 0 0 1 4 4 V20" fill="none" stroke="${C.ink}" stroke-width="2.5"/>
    <path d="M8 32 H52" stroke="#fff" stroke-width="2" opacity=".7"/><rect x="26" y="29" width="8" height="7" rx="2" fill="#fff"/>`),
  compass: () => svg(`<circle cx="30" cy="30" r="22" fill="#fff" stroke="${C.ink}" stroke-width="2"/><path d="M30 12 L35 30 L30 48 L25 30Z" fill="none"/><path d="M30 12 L35 30 H25Z" fill="${C.coral}"/><path d="M30 48 L25 30 H35Z" fill="#c7cdf5"/><circle cx="30" cy="30" r="3" fill="${C.ink}"/>`),
  steps: () => svg(`${[0, 1, 2, 3].map((i) => `<rect x="${6 + i * 12}" y="${44 - i * 10}" width="12" height="${12 + i * 10}" rx="2" fill="${[C.lav, '#cfd5f7', '#b7c0f2', C.blue][i]}"/>`).join('')}${starPath(48, 14, 6)}`),
  loop: () => svg(`<path d="M12 30 c0 -12 14 -14 18 -6 c4 8 -10 12 -12 4 c-2 -6 6 -10 12 -6" fill="none" stroke="${C.pink}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M32 40 C40 40 42 30 50 28" fill="none" stroke="${C.green}" stroke-width="2.6" stroke-linecap="round"/><path d="M45 24 L51 27.5 L47 33" fill="none" stroke="${C.green}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    ${T(18, 54, '곱씹기', C.pink, 7.5, 700, 'middle')}${T(44, 54, '돌아보기', C.green, 7.5, 700, 'middle')}`),
  moveArrow: () => svg(`<ellipse cx="18" cy="24" rx="12" ry="9" fill="#ece8fb"/><path d="M12 24 c2 -5 8 -5 10 0 s-8 5 -6 0" fill="none" stroke="${C.violet}" stroke-width="2" stroke-linecap="round"/>
    <path d="M30 30 C36 36 40 38 46 38" fill="none" stroke="${C.brand}" stroke-width="2.4" stroke-dasharray="3 3" stroke-linecap="round"/><path d="M42 33 L48 38 L42 43" fill="none" stroke="${C.brand}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M40 54 c0 -8 6 -12 12 -12 c0 8 -6 12 -12 12z" fill="#7cc6a0"/>`),
  seed: () => svg(`<path d="M10 44 H50" stroke="#c7a27a" stroke-width="3" stroke-linecap="round"/><path d="M10 44 q20 14 40 0" fill="#f3e3cf"/>
    <ellipse cx="30" cy="34" rx="8" ry="10" fill="#d9a27e"/><path d="M30 26 C30 18 36 14 42 14 C42 20 37 24 30 26" fill="#7cc6a0"/>${starPath(16, 16, 5)}`),
  tree: () => svg(`<rect x="27" y="34" width="6" height="18" rx="3" fill="#c7a27a"/><circle cx="30" cy="24" r="16" fill="#7cc6a0"/><circle cx="20" cy="28" r="9" fill="${C.green}" opacity=".7"/><circle cx="40" cy="28" r="9" fill="${C.green}" opacity=".7"/>
    <circle cx="25" cy="18" r="2.4" fill="${C.star}"/><circle cx="36" cy="22" r="2.4" fill="${C.star}"/>`),
  circles2: (gap = 8) => svg(`<circle cx="${30 - gap}" cy="28" r="15" fill="${C.violet}" opacity=".45"/><circle cx="${30 + gap}" cy="28" r="15" fill="${C.star}" opacity=".55"/>
    ${T(30 - gap - 3, 31, '나', '#3d2f8f', 9, 800, 'middle')}${T(30 + gap + 3, 31, '너', '#8a5a00', 9, 800, 'middle')}<path d="M10 52 H50" stroke="${C.soft}" stroke-width="2" stroke-linecap="round"/>`),
  book: () => svg(`<path d="M30 16 C24 12 14 12 8 14 V48 C14 46 24 46 30 50 C36 46 46 46 52 48 V14 C46 12 36 12 30 16Z" fill="#fff" stroke="${C.violet}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M30 16 V50" stroke="${C.violet}" stroke-width="2"/><path d="M13 22 H25 M13 29 H25 M35 22 H47 M35 29 H44" stroke="${C.soft}" stroke-width="2.4" stroke-linecap="round"/><path d="M40 12 V30 l3 -3 l3 3 V12" fill="${C.pink}"/>`),
  sparkle: () => svg(`<path d="M12 46 L22 30 L32 38 L48 14" fill="none" stroke="#c7cdf5" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="22" cy="30" r="4" fill="${C.sky}"/><circle cx="32" cy="38" r="4" fill="${C.pink}"/>${starPath(48, 14, 9)}`),
  nextPage: () => svg(`<rect x="8" y="12" width="28" height="38" rx="4" fill="#fff" stroke="#c7cdf5" stroke-width="2"/><path d="M14 22 H30 M14 29 H28 M14 36 H24" stroke="${C.soft}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M38 31 H52 M46 25 L52 31 L46 37" fill="none" stroke="${C.brand}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>${starPath(48, 14, 5)}`),
  pair: () => svg(`<rect x="3" y="14" width="25" height="25" rx="5" fill="${C.mint}"/><rect x="32" y="14" width="25" height="25" rx="5" fill="${C.mint}"/>
    <circle cx="13" cy="24" r="5" fill="#fff" stroke="${C.star}" stroke-width="1.4"/>${starPath(13, 24, 3.2)}<circle cx="47" cy="28" r="5" fill="#fff" stroke="${C.violet}" stroke-width="1.4"/><path d="M47 22 V34 M43 26 H51" stroke="${C.violet}" stroke-width="1.6"/>
    ${T(15.5, 50, '사람', C.ink, 7.5, 700, 'middle')}${T(44.5, 50, '하나님', C.ink, 7.5, 700, 'middle')}`),
  triCircle: () => svg(`<circle cx="30" cy="20" r="13" fill="${C.violet}" opacity=".5"/><circle cx="20" cy="37" r="13" fill="${C.sky}" opacity=".5"/><circle cx="40" cy="37" r="13" fill="${C.star}" opacity=".6"/>
    ${T(30, 17, '조절', '#3d2f8f', 6.5, 800, 'middle')}${T(16, 42, '관계', '#1d5d78', 6.5, 800, 'middle')}${T(44, 42, '긍정', '#8a5a00', 6.5, 800, 'middle')}`),
  fork: () => svg(`<path d="M30 54 V32 M30 32 L14 14 M30 32 L46 14" stroke="#c7cdf5" stroke-width="6" stroke-linecap="round"/>
    <path d="M30 54 V32 L46 14" fill="none" stroke="${C.brand}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="46" cy="14" r="5" fill="${C.star}"/><circle cx="14" cy="14" r="4" fill="${C.soft}"/>`),
};

/* ---------- STEP 1 장면 (110×96) ---------- */
const scene = (inner) => `<svg viewBox="0 0 110 96" aria-hidden="true" focusable="false">${inner}</svg>`;
const person = (x, y, c) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${c}" stroke-width="2"/><path d="M${x - 16} ${y + 38} q16 -22 32 0" fill="#fff" stroke="${c}" stroke-width="2"/>`;
const SCENE = {
  people: () => scene(`${person(34, 40, '#c9bdf0')}${person(80, 40, '#f3b6c9')}<path d="M44 56 C60 30, 50 80, 62 52 S 58 40, 70 58" fill="none" stroke="#8b7bd8" stroke-width="2" stroke-linecap="round"/>${T(57, 22, '?', '#8b7bd8', 16, 500, 'middle')}`),
  waves: () => scene(`${person(55, 44, '#c9bdf0')}${[[20, 22], [92, 26], [16, 60], [96, 62], [55, 12]].map(([x, y], i) => `<path d="M${x - 7} ${y} q3.5 -6 7 0 t7 0" fill="none" stroke="${[C.coral, C.sky, C.pink, C.violet, C.star][i]}" stroke-width="2" stroke-linecap="round"/>`).join('')}<path d="M30 38 l6 3 M80 38 l-6 3" stroke="#c9bdf0" stroke-width="2" stroke-linecap="round"/>`),
  cloud: () => scene(`${person(40, 52, '#c9bdf0')}<path d="M58 34 a10 10 0 0 1 4 -19 a12 12 0 0 1 22 -2 a10 10 0 0 1 8 19z" fill="#ece8fb"/><circle cx="56" cy="40" r="3" fill="#ece8fb"/><circle cx="51" cy="45" r="2" fill="#ece8fb"/>
    <path d="M66 24 c4 -8 14 -6 12 0 s-12 6 -8 0 s10 -4 12 2" fill="none" stroke="${C.violet}" stroke-width="2" stroke-linecap="round"/>`),
  heavy: () => scene(`${person(55, 50, '#c9bdf0')}<path d="M36 26 a9 9 0 0 1 6 -14 a11 11 0 0 1 20 -2 a9 9 0 0 1 10 16z" fill="#d7dbe9"/>
    ${[44, 54, 64].map((x) => `<path d="M${x} 32 l-2 6" stroke="${C.sky}" stroke-width="2" stroke-linecap="round"/>`).join('')}`),
  road: () => scene(`<path d="M55 92 V58 L28 30 M55 58 L82 30" fill="none" stroke="#dfe3fb" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="55" cy="74" r="7" fill="#fff" stroke="#c9bdf0" stroke-width="2"/>${starPath(28, 22, 7)}<circle cx="82" cy="22" r="6" fill="${C.sky}" opacity=".7"/>${T(55, 18, '?', '#8b7bd8', 16, 500, 'middle')}`),
  mirror: () => scene(`${person(34, 40, '#c9bdf0')}<rect x="62" y="16" width="34" height="66" rx="17" fill="#eef2ff" stroke="#c7cdf5" stroke-width="2"/>
    <circle cx="79" cy="40" r="9" fill="none" stroke="#c9bdf0" stroke-width="1.6" stroke-dasharray="3 3"/><path d="M68 68 q11 -16 22 0" fill="none" stroke="#c9bdf0" stroke-width="1.6" stroke-dasharray="3 3"/>${starPath(90, 22, 5)}`),
  pray: () => scene(`${person(55, 50, '#c9bdf0')}<circle cx="55" cy="14" r="9" fill="${C.star}" opacity=".35"/><circle cx="55" cy="14" r="5" fill="${C.star}"/>
    ${[-50, -25, 0, 25, 50].map((a) => { const r = a * Math.PI / 180; return `<line x1="${55 + 12 * Math.sin(r)}" y1="${14 + 12 * Math.cos(r)}" x2="${55 + 18 * Math.sin(r)}" y2="${14 + 18 * Math.cos(r)}" stroke="${C.star}" stroke-width="2" stroke-linecap="round"/>`; }).join('')}`),
  family: () => scene(`<path d="M18 40 L55 12 L92 40" fill="none" stroke="${C.sky}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${person(38, 52, '#c9bdf0')}${person(74, 52, '#f3b6c9')}
    <path d="M50 66 q5 -6 10 0" fill="none" stroke="#8b7bd8" stroke-width="2" stroke-linecap="round"/>`),
};
const sheet = () => scene(`<rect x="24" y="14" width="62" height="72" rx="10" fill="#fff" stroke="#c7cdf5" stroke-width="2"/>
  ${[0, 1, 2, 3].map((i) => `<circle cx="36" cy="${30 + i * 14}" r="3.5" fill="${i < 3 ? '#4b5bdb' : '#dfe3fb'}"/><rect x="45" y="${28 + i * 14}" width="${30 - i * 4}" height="4" rx="2" fill="#dfe3fb"/>`).join('')}`);

/* ---------- 검사별 안내 ---------- */
// q: 질문형 제목, when: STEP 1, how: STEP 2 한 줄, tiles: STEP 3 [그림, 이름(두 줄은 \n)]
export const GUIDES = {
  enneagram: { q: '나를 움직이는 마음은 무엇일까요?', scene: 'mirror', when: '왜 늘 비슷한 선택을 하는지, 나를 움직이는 마음이 궁금할 때', how: '평소의 나에 가까운 쪽을 고르고, 2부에서는 가까운 유형끼리 견줘요',
    tiles: [[ICON.ennea(), '나의\n핵심 유형'], [ICON.heartShield(), '두려움과\n바라는 것'], [ICON.upDown(), '성장과\n스트레스 방향']] },
  bigfive: { q: '나라는 사람은 어떤 모양일까요?', scene: 'mirror', when: '내 성격을 치우침 없이 고르게 한번 보고 싶을 때', how: '나를 설명하는 문장에 얼마나 맞는지 답해요',
    tiles: [[ICON.star5(), '다섯 영역\n성격 모양'], [ICON.histo(), '하위 요인\n30가지'], [ICON.chat(), '관계와\n일하는 모습']] },
  attachment: { q: '가까운 사람 앞에서, 나는 어떻게 되나요?', scene: 'people', when: '가까워질수록 불안해지거나, 괜히 한 발 물러서게 될 때', how: '관계에서 내가 느끼는 마음에 솔직하게 답해요',
    tiles: [[ICON.quad(0), '내 애착\n유형'], [ICON.bars(), '두 마음의\n세기'], [ICON.rel(), '관계마다\n다른 나']] },
  interpersonal: { q: '관계에서 왜 자꾸 같은 일이 생길까요?', scene: 'people', when: '사람 사이에서 비슷한 어려움이 되풀이될 때', how: '관계에서 겪는 어려움에 얼마나 해당하는지 답해요',
    tiles: [[ICON.octa(), '내가 기우는\n방향'], [ICON.gauge('어려움', C.coral), '관계의\n어려움 정도'], [ICON.scale(), '맞은편에서\n빌려 올 힘']] },
  johari: { q: '다른 사람 눈에 나는 어떻게 보일까요?', scene: 'mirror', when: '내가 아는 나와 곁의 사람들이 보는 나가 궁금할 때', how: '받는 분이 먼저 답하고, 지인 3명 이상이 이름 없이 답해요',
    tiles: [[ICON.window4(), '네 개의\n창'], [ICON.eyes2(), '나와 지인이\n다르게 본 단어'], [ICON.sprout(), '성장\n방향']] },
  schema: { q: '내 마음엔 어떤 규칙이 숨어 있을까요?', scene: 'cloud', when: '머리로는 아는데 마음이 같은 자리에서 자꾸 걸려 넘어질 때', how: '오래 익숙한 생각과 느낌에 얼마나 맞는지 답해요',
    tiles: [[ICON.rose(), '18가지\n규칙 지도'], [ICON.shield(), '건드려질 때\n대처 방식'], [ICON.pen(), '규칙을\n새로 쓰는 법']] },
  hsp: { q: '나는 남들보다 더 많이 느끼는 사람일까요?', scene: 'waves', when: '소리, 빛, 사람의 기분이 유난히 크게 와닿을 때', how: '평소의 나와 요즘의 나를 나눠서 답해요',
    tiles: [[ICON.gauge(), '얼마나\n섬세한지'], [ICON.battery(), '요즘\n지쳐 있는지'], [ICON.house(), '나에게\n맞는 환경']] },
  hspnow: { q: '요즘 나는 얼마나 지쳐 있을까요?', scene: 'heavy', when: '요즘 부쩍 지칠 때, 또는 한 달에 한 번 마음을 점검할 때', how: '최근 2주를 떠올리며 답해요',
    tiles: [[ICON.battery('부담'), '부담\n신호'], [ICON.heartPlus(), '회복\n자원'], [ICON.calendar(), '지난번과\n달라진 점']] },
  strengths: { q: '내가 이미 가진 좋은 힘은 무엇일까요?', scene: 'mirror', when: '자신감이 떨어졌을 때, 나의 좋은 점을 찾고 싶을 때', how: '나를 설명하는 문장에 얼마나 맞는지 답해요',
    tiles: [[ICON.podium(), '대표 강점\n다섯 가지'], [ICON.wheel(12), '24강점\n바퀴'], [ICON.sprout(), '강점을\n쓰는 법']] },
  values: { q: '나는 무엇을 가장 소중히 여길까요?', scene: 'road', when: '중요한 선택 앞에서 무엇을 기준으로 삼을지 막막할 때', how: '짧은 글 속 사람이 나와 얼마나 닮았는지 답해요',
    tiles: [[ICON.gem(), '핵심 가치\n세 가지'], [ICON.wheel(10), '열 가지\n가치 원형'], [ICON.scale(), '서로 당기는\n가치']] },
  career: { q: '나는 어떤 일에 마음이 끌릴까요?', scene: 'road', when: '진로나 일의 방향을 고민할 때', how: '해 보고 싶은 활동과 마음이 가는 일터에 답해요',
    tiles: [[ICON.hex(['R', 'I', 'A', 'S', 'E', 'C']), '세 글자\n흥미 코드'], [ICON.briefcase(), '어울리는\n직업'], [ICON.compass(), '탐색\n실천']] },
  emotion: { q: '나는 감정을 얼마나 잘 다룰까요?', scene: 'waves', when: '감정이 한꺼번에 몰려와 어찌할 줄 모를 때', how: '감정을 다루는 내 모습과 힘들 때 하는 일에 답해요',
    tiles: [[ICON.hex(), '감정을 다루는\n여섯 갈래 힘'], [ICON.scale(), '자주 쓰는\n조절 전략'], [ICON.steps(), '감정이 몰릴 때\n여섯 단계']] },
  coping: { q: '힘든 일이 생기면 나는 어떻게 버틸까요?', scene: 'heavy', when: '스트레스 앞에서 늘 같은 방식으로만 버티는 것 같을 때', how: '대처 방식에 답하고, 여섯 상황에서 반응 순서를 골라요',
    tiles: [[ICON.flower(8), '여덟 가지\n대처 꽃잎'], [ICON.scale(), '세 무리의\n균형'], [ICON.fork(), '상황에 맞게\n바꾸는 힘']] },
  resilience: { q: '넘어졌을 때 나는 다시 일어설 수 있을까요?', scene: 'heavy', when: '어려운 일을 겪은 뒤 다시 힘을 내고 싶을 때', how: '나를 설명하는 문장에 얼마나 맞는지 답해요',
    tiles: [[ICON.flower(9), '아홉 요인\n꽃잎 지도'], [ICON.triCircle(), '세 영역의\n힘'], [ICON.sprout(), '힘을 키우는\n연습']] },
  rumination: { q: '머릿속 생각이 나를 돕고 있을까요?', scene: 'cloud', when: '같은 생각이 계속 맴돌아 마음이 무거울 때', how: '생각이 머물 때의 내 모습에 답해요',
    tiles: [[ICON.quad(1), '생각의\n네 모양'], [ICON.loop(), '곱씹기와\n돌아보기'], [ICON.moveArrow(), '맴도는 생각을\n옮기는 연습']] },
  esteem: { q: '나는 나를 어떻게 바라보고 있을까요?', scene: 'mirror', when: '스스로가 작게 느껴지거나, 남의 인정에 마음이 흔들릴 때', how: '나를 보는 마음, 대하는 방식, 기대는 곳에 답해요',
    tiles: [[ICON.quad(2), '자존감\n지도'], [ICON.heartHand(), '나를\n대하는 방식'], [ICON.bars4(), '자존감이\n기대는 곳']] },
  temperament: { q: '타고난 나와 자라 온 나는 어떻게 다를까요?', scene: 'mirror', when: '타고난 성향과 살아오며 만든 모습을 나눠 보고 싶을 때', how: '나를 설명하는 문장에 얼마나 맞는지 답해요',
    tiles: [[ICON.seed(), '타고난\n기질 네 가지'], [ICON.tree(), '자라 온\n성품 세 가지'], [ICON.circles2(9), '기질과 성품의\n만남']] },
  lifestory: { q: '내 삶은 어떤 이야기로 쓰이고 있을까요?', scene: 'road', when: '삶의 의미를 다시 찾고 싶거나, 큰 변화를 지나고 있을 때', how: '삶의 의미에 답하고, 내 삶의 장면을 글로 적어요(건너뛸 수 있어요)',
    tiles: [[ICON.book(), '내 삶의\n장'], [ICON.sparkle(), '빛났던 장면과\n전환점'], [ICON.nextPage(), '다음 장의\n주제']] },
  differentiation: { q: '가까운 사람 사이에서, 나는 나로 서 있나요?', scene: 'family', when: '가족이나 가까운 사람의 감정에 자꾸 휩쓸릴 때', how: '가족과 가까운 사람 사이의 내 모습에 답해요',
    tiles: [[ICON.circles2(), '나와 가까운\n사람의 거리'], [ICON.gauge('분화'), '나로 서는\n힘(분화 지수)'], [ICON.family(), '가족\n장면']] },
  godattach: { q: '하나님과 나는 어떤 거리에서 지낼까요?', scene: 'pray', when: '하나님이 멀게 느껴지거나, 신앙생활 속에서 불안할 때', how: '하나님과의 관계에서 느끼는 마음에 답해요',
    tiles: [[ICON.quad(2), '신앙 애착\n유형'], [ICON.bars(), '불안과\n회피'], [ICON.pair(), '사람과의 애착과\n함께 보기']] },
};

export const hasGuide = (id) => !!GUIDES[id];

const br = (s) => esc(s).replace(/\n/g, '<br>');

// 안내장 열기. 반환값: 시작하기를 눌렀으면 true
export function openGuide(id, { startHref } = {}) {
  const g = GUIDES[id];
  const t = TESTS.find((x) => x.id === id);
  if (!g || !t) return Promise.resolve(false);
  const unit = t.linkOnly ? '단어' : '문항';
  const href = startHref || (t.linkOnly ? `send.html?t=${id}` : `test.html?t=${id}`);
  const go = t.linkOnly ? '링크로 보내기' : '이 검사 시작하기';
  return new Promise((resolve) => {
    const back = document.createElement('div');
    back.className = 'modal-backdrop gd-back';
    back.innerHTML = `<div class="modal gd" role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="gd-q">
      <button type="button" class="gd-x" data-gd-close aria-label="안내장 닫기">✕</button>
      <div class="gd-hero">
        <p class="gd-name">${t.code ? `<span class="tcard-code">${esc(t.code)}</span>` : ''}<span>${esc(t.title)}</span></p>
        <h2 id="gd-q">${esc(g.q)}</h2>
      </div>
      <div class="gd-body">
        <div class="gd-st"><div class="gd-pic gd-pic--1">${(SCENE[g.scene] || SCENE.mirror)()}</div>
          <div><p class="gd-step">STEP 1 · 이럴 때</p><p class="gd-big">${esc(g.when)}</p></div></div>
        <div class="gd-st"><div class="gd-pic gd-pic--2">${sheet()}</div>
          <div><p class="gd-step">STEP 2 · 답하기</p><p class="gd-big">${t.items}${unit} · 약 ${t.minutes}분</p><p class="gd-sub">${esc(g.how)}</p></div></div>
        <div class="gd-s3"><p class="gd-step">STEP 3 · 이런 걸 알게 돼요</p>
          <ul class="gd-grid">${g.tiles.map(([ic, label]) => `<li><span class="gd-ic">${ic}</span><strong>${br(label)}</strong></li>`).join('')}</ul></div>
        <a class="btn gd-go" href="${esc(href)}">${go}</a>
      </div>
    </div>`;
    const prevFocus = document.activeElement;
    const close = (v) => {
      document.removeEventListener('keydown', onKey);
      back.remove();
      document.documentElement.classList.remove('gd-open');
      if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true });
      resolve(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(false); };
    back.addEventListener('click', (e) => {
      if (e.target === back || e.target.closest('[data-gd-close]')) close(false);
      else if (e.target.closest('.gd-go')) { document.removeEventListener('keydown', onKey); resolve(true); }
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(back);
    document.documentElement.classList.add('gd-open');
    back.querySelector('.modal.gd').focus({ preventScroll: true });
  });
}
