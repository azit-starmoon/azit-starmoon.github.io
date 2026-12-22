// AZIT : Star&Moon — AZIT MBTI 세부유형 검사 그림
// typeScene: 네 글자가 만드는 풍경. 글자마다 풍경의 한 부분이 바뀌어 열여섯 장이 모두 다르다.
//   E 불 켜진 집 여러 채 / I 불 켜진 집 한 채 · S 들꽃이 핀 들판 / N 별자리가 뜬 하늘
//   T 뾰족한 산 / F 둥근 언덕 · J 곧은 길 / P 굽은 길
// poleRow: 양쪽 글자 사이의 자리를 보여 주는 눈금
import { esc } from '../../assets/js/ui.js';

export const SCENE_KEY = {
  E: '불 켜진 집 여러 채', I: '불 켜진 집 한 채', S: '들꽃이 핀 들판', N: '별자리가 뜬 하늘',
  T: '뾰족한 산', F: '둥근 언덕', J: '곧은 길', P: '굽이진 길',
};

const star = (x, y, s, fill = '#f2b544') => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="${fill}"/>`;
const house = (x, y, k = 1, roof = '#c2677f') => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-22" y="-30" width="44" height="34" rx="3" fill="#fffaf0"/><path d="M-29 -28L0 -54L29 -28Z" fill="${roof}" stroke="${roof}" stroke-width="4" stroke-linejoin="round"/><rect x="-14" y="-21" width="12" height="13" rx="2" fill="#f7c655"/><rect x="5" y="-19" width="11" height="23" rx="2" fill="#8d95c9"/></g>`;
const flower = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0V20" stroke="#4f8a70" stroke-width="2.6" stroke-linecap="round"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-6" r="4.6" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="3.6" fill="#f2b544"/></g>`;

export function typeScene(type, { alt = '' } = {}) {
  const [e, s, t, j] = String(type);
  const night = s === 'N';
  const id = `mbs-${type}`;
  const sky = night ? ['#3b4590', '#8f8fd0', '#f3d3d6'] : ['#a9c8f2', '#dfe6fb', '#fdeedd'];
  const heaven = night
    ? `<path d="M318 70a34 34 0 1 0 22 52a28 28 0 1 1 -22 -52Z" fill="#fbe3a2"/>
       <path d="M58 150L104 92L158 118L206 66L238 128" fill="none" stroke="#e6e8ff" stroke-width="1.8" stroke-dasharray="1 6" stroke-linecap="round"/>
       ${[[58, 150, 9], [104, 92, 13], [158, 118, 8], [206, 66, 12], [238, 128, 9]].map(([x, y, r]) => star(x, y, r, '#ffe9ad')).join('')}
       ${[[40, 60], [142, 44], [270, 40], [360, 190], [290, 182], [90, 200]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff" opacity=".85"/>`).join('')}`
    : `<circle cx="300" cy="102" r="40" fill="#fbd578"/><circle cx="300" cy="102" r="56" fill="#fbd578" opacity=".25"/>
       <g fill="#fff" opacity=".9"><path d="M62 118a18 18 0 0 1 32 -11a22 22 0 0 1 40 8a15 15 0 0 1 2 30H66a14 14 0 0 1 -4 -27Z"/><path transform="translate(-60 6)" d="M190 172a12 12 0 0 1 22 -7a15 15 0 0 1 27 6a10 10 0 0 1 1 20H193a10 10 0 0 1 -3 -19Z" opacity=".8"/></g>`;
  const far = night ? '#7d84c4' : '#a6b7e2';
  const mid = night ? '#5f6bb0' : '#86a3d6';
  const land = t === 'T'
    ? `<path d="M-10 340L74 214L128 286L206 178L292 300L340 238L410 330V400H-10Z" fill="${far}"/><path d="M206 178L178 217L197 212L208 224L222 210L236 220Z M74 214L56 241L72 236L84 243L92 238Z M340 238L324 259L340 254L354 259Z" fill="#fff" opacity=".9"/><path d="M-10 366L110 284L196 350L300 276L410 356V420H-10Z" fill="${mid}"/>`
    : `<path d="M-10 320C50 236 130 232 190 300C244 220 340 214 410 300V400H-10Z" fill="${far}"/><path d="M-10 360C60 292 150 292 214 348C280 296 350 296 410 344V420H-10Z" fill="${mid}"/>`;
  const field = night ? ['#74a08f', '#5c8a7a'] : ['#a8d3a2', '#8cc291'];
  const ground = `<path d="M-10 372C90 338 300 338 410 372V510H-10Z" fill="${field[0]}"/><path d="M-10 440C110 412 290 414 410 446V510H-10Z" fill="${field[1]}" opacity=".7"/>`;
  const road = j === 'J'
    ? `<path d="M190 366L210 366L262 510H138Z" fill="#fbeed3"/><path d="M200 384V398M200 414V434M200 454V482" stroke="#d9bf8c" stroke-width="4" stroke-linecap="round"/>`
    : `<path d="M203 362C262 376 262 394 204 408C130 426 118 446 192 510H300C190 462 214 442 262 424C318 402 300 368 212 361Z" fill="#fbeed3"/>`;
  const homes = e === 'E'
    ? `${house(92, 388, 0.86, '#d98a5f')}${house(146, 374, 0.68, '#7a86cf')}${house(270, 374, 0.72, '#c2677f')}${house(330, 392, 0.92, '#5f9c86')}`
    : `${house(300, 392, 1.12)}<circle cx="362" cy="366" r="20" fill="#4f8a70"/><rect x="359" y="380" width="6" height="20" rx="2" fill="#7a5a48"/>`;
  const bloom = night ? '' : [[36, 452, '#f29ab2', 1.1], [70, 474, '#fff', 1], [104, 446, '#f6c3d2', 0.9], [318, 462, '#f29ab2', 1.1], [352, 440, '#fff', 0.9], [372, 474, '#f6c3d2', 1.15], [28, 420, '#fff', 0.75]].map((f) => flower(...f)).join('');
  return `<svg class="type-art mb-scene" viewBox="0 0 400 500" role="img" aria-label="${esc(alt || `${type} 풍경 그림`)}" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".5" stop-color="${sky[1]}"/><stop offset=".76" stop-color="${sky[2]}"/></linearGradient></defs>
    <rect width="400" height="500" fill="url(#${id})"/>${heaven}${land}${ground}${road}${homes}${bloom}</svg>`;
}

// 양쪽 이름 사이 눈금. v는 0(왼쪽)~100(오른쪽). 점은 양 끝에서 잘리지 않게 안쪽으로 조금 당긴다.
export function poleRow({ lo, hi, v, side, label }) {
  const x = 3 + Math.max(0, Math.min(100, Number(v) || 0)) * 0.94;
  const from = Math.min(50, x);
  return `<div class="mb-pole" role="img" aria-label="${esc(label)}">
    <span class="mb-end${side === 'lo' ? ' is-on' : ''}">${esc(lo)}</span><span class="mb-end mb-end--hi${side === 'hi' ? ' is-on' : ''}">${esc(hi)}</span>
    <span class="mb-track"><i class="mb-mid"></i><i class="mb-fill" style="left:${from.toFixed(1)}%;width:${Math.abs(x - 50).toFixed(1)}%"></i><i class="mb-dot" style="left:${x.toFixed(1)}%"></i></span>
  </div>`;
}
