// AZIT : Star&Moon — 첫 화면 검사 카드 그림(엠블럼)과 첫 화면 달·별자리 그림
// 모두 같은 규칙으로 그린다: 분류별 옅은 바탕, 가운데 흰 달무리, 먹남색 선(2.4px, 둥근 끝), 분류 색 면, 금빛 별 한 점.
// viewBox는 200×120: 넓은 카드에서는 가로로 다 보이고, 휴대폰의 정사각 칸에서는 가운데(120×120)만 보이게 잘린다(slice).

const INK = '#2a3170';
const GOLD = '#f2b544';
const PAL = {
  self: { a: '#e8ebff', b: '#f5f1ff', soft: '#d9defb', acc: '#4b5bdb' },
  mind: { a: '#e2f4ec', b: '#f1f7fb', soft: '#c9eadb', acc: '#1a9f70' },
  relation: { a: '#fde8ef', b: '#f5eefd', soft: '#f6d1df', acc: '#c2477a' },
  growth: { a: '#fff1d2', b: '#fbf6ee', soft: '#fde3a6', acc: '#c98a12' },
};
const GROUP = {
  enneagram: 'self', mbti: 'self', bigfive: 'self', temperament: 'self', hsp: 'self',
  hspnow: 'mind', esteem: 'mind', emotion: 'mind', coping: 'mind', resilience: 'mind', rumination: 'mind',
  attachment: 'relation', interpersonal: 'relation', johari: 'relation', godattach: 'relation', differentiation: 'relation', schema: 'relation',
  strengths: 'growth', values: 'growth', career: 'growth', lifestory: 'growth',
};

const f1 = (n) => Math.round(n * 10) / 10;
const pt = (r, deg) => [f1(r * Math.cos((deg * Math.PI) / 180)), f1(r * Math.sin((deg * Math.PI) / 180))];
// 네 갈래 반짝이
const spark = (x, y, s, fill = GOLD, op = 1) =>
  `<path d="M${x} ${y - s}C${x + s * 0.18} ${y - s * 0.18} ${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y}C${x + s * 0.18} ${y + s * 0.18} ${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s}C${x - s * 0.18} ${y + s * 0.18} ${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y}C${x - s * 0.18} ${y - s * 0.18} ${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z" fill="${fill}" opacity="${op}"/>`;
// 다섯 모 별
const star5 = (x, y, r, fill = GOLD) => {
  const p = [];
  for (let i = 0; i < 10; i++) { const [px, py] = pt(i % 2 ? r * 0.45 : r, -90 + i * 36); p.push(`${f1(x + px)},${f1(y + py)}`); }
  return `<polygon points="${p.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
};

// 가운데(0,0) 기준, 반지름 36 안에 그린다. c = 분류 색
const DRAW = {
  enneagram: (c) => {
    const P = (k) => pt(30, -90 + 40 * (k % 9));
    const line = (seq) => seq.map((k, i) => `${i ? 'L' : 'M'}${P(k).join(' ')}`).join('') + 'Z';
    const dots = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<circle cx="${P(k)[0]}" cy="${P(k)[1]}" r="3.2" fill="${INK}"/>`).join('');
    return `<circle r="30" fill="${c.soft}" stroke="${INK}" stroke-width="2.4"/>
      <path d="${line([9, 3, 6])}${line([1, 4, 2, 8, 5, 7])}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" opacity=".75"/>
      ${dots}${star5(0, -30, 8)}`;
  },
  // 네 칸 창: 네 글자, 한 칸은 별
  mbti: (c) => `
    <rect x="-29" y="-29" width="58" height="58" rx="13" fill="#fff" stroke="${INK}" stroke-width="2.4"/>
    <path d="M-16 -29H0V0H-29V-16A13 13 0 0 1 -16 -29Z" fill="${c.soft}"/><path d="M0 0H29V16A13 13 0 0 1 16 29H0Z" fill="${c.acc}" fill-opacity=".28"/>
    <rect x="-29" y="-29" width="58" height="58" rx="13" fill="none" stroke="${INK}" stroke-width="2.4"/>
    <path d="M0 -29V29M-29 0H29" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="-14.5" cy="-14.5" r="5" fill="none" stroke="${INK}" stroke-width="2.2"/><path d="M-20 19L-14.5 9L-9 19Z" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M8 15C11 9 14 9 16 14S21 19 23 13" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>${star5(14.5, -14.5, 8)}`,
  bigfive: (c) => {
    const petals = [0, 1, 2, 3, 4].map((i) => `<ellipse cx="0" cy="-17" rx="10.5" ry="17" transform="rotate(${i * 72})" fill="${i === 0 ? c.acc : c.soft}" fill-opacity="${i === 0 ? 0.28 : 1}" stroke="${INK}" stroke-width="2.4"/>`).join('');
    return `${petals}<circle r="8.5" fill="${GOLD}" stroke="${INK}" stroke-width="2.2"/>`;
  },
  temperament: (c) => `
    ${[150, 180, 210, 120, 240].map((a) => { const [x1, y1] = pt(31, a); const [x2, y2] = pt(38, a); return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`; }).join('')}
    <path d="M0 -26A26 26 0 0 0 0 26Z" fill="${GOLD}"/>
    <path d="M0 -26A26 26 0 0 1 0 26Z" fill="${c.soft}"/>
    <path d="M0 -26A14 26 0 0 1 0 26" fill="${c.acc}" fill-opacity=".3"/>
    <circle r="26" fill="none" stroke="${INK}" stroke-width="2.4"/>
    <path d="M0 -26V26" stroke="${INK}" stroke-width="2"/>
    ${spark(28, -26, 5, GOLD)}`,
  hsp: (c) => `
    ${[12, 21, 30].map((r, i) => `<path d="M${-r * 0.5} ${-r * 0.87}A${r} ${r} 0 0 0 ${-r * 0.5} ${r * 0.87}M${r * 0.5} ${-r * 0.87}A${r} ${r} 0 0 1 ${r * 0.5} ${r * 0.87}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity="${1 - i * 0.25}" transform="translate(${0} 0)"/>`).join('')}
    <circle r="7" fill="${c.acc}" fill-opacity=".35" stroke="${INK}" stroke-width="2.2"/>
    ${spark(0, 0, 3.5, GOLD)}`,
  hspnow: (c) => `
    <ellipse cx="0" cy="26" rx="26" ry="6" fill="${c.soft}" stroke="${INK}" stroke-width="2" opacity=".9"/>
    <ellipse cx="0" cy="26" rx="13" ry="3" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".6"/>
    <path d="M0 -30C9 -16 16 -6 16 4A16 16 0 0 1 -16 4C-16 -6 -9 -16 0 -30Z" fill="${c.acc}" fill-opacity=".3" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-8 2A8 8 0 0 0 -2 12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  esteem: (c) => `
    <path d="M0 22L0 34M-9 34L9 34" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="0" cy="-6" rx="20" ry="27" fill="${c.soft}" stroke="${INK}" stroke-width="2.4"/>
    <ellipse cx="0" cy="-6" rx="14" ry="21" fill="#fff" fill-opacity=".7" stroke="none"/>
    ${star5(0, -7, 10)}
    <path d="M-9 -22L-5 -26" stroke="${c.acc}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`,
  emotion: (c) => `
    <path d="M0 30C-30 10 -34 -8 -26 -20C-18 -31 -4 -27 0 -16C4 -27 18 -31 26 -20C34 -8 30 10 0 30Z" fill="${c.soft}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-24 0C-17 -8 -11 -8 -5 0S7 8 13 0S21 -6 26 -2" fill="none" stroke="${c.acc}" stroke-width="2.6" stroke-linecap="round"/>
    ${spark(22, -26, 5)}`,
  coping: (c) => `
    <path d="M-32 0A32 30 0 0 1 32 0C26 -5 19 -5 14 0C9 -5 2 -5 0 0C-2 -5 -9 -5 -14 0C-19 -5 -26 -5 -32 0Z" fill="${c.soft}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M0 -30L0 -34M0 0L0 26A6 6 0 0 1 -12 26" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-14 0A14 26 0 0 1 0 -30A14 26 0 0 1 14 0" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".55"/>
    ${[[-30, 14], [24, 12], [30, 26], [-22, 28]].map(([x, y]) => `<path d="M${x} ${y}l-2 5" stroke="${c.acc}" stroke-width="2.4" stroke-linecap="round"/>`).join('')}`,
  resilience: (c) => `
    <path d="M-30 28C-18 22 18 22 30 28" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M0 26C0 10 2 -2 0 -14" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M0 -2C-6 -14 -20 -16 -26 -10C-20 -2 -8 0 0 -2Z" fill="${c.soft}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M0 -12C4 -26 18 -30 26 -24C20 -14 8 -10 0 -12Z" fill="${c.acc}" fill-opacity=".35" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    ${spark(16, -36, 5)}`,
  rumination: (c) => `
    <circle r="31" fill="${c.soft}" opacity=".55"/>
    <path d="M2 0A3 3 0 0 0 -4 0A7 7 0 0 0 10 0A11 11 0 0 0 -12 0A15 15 0 0 0 18 0A19 19 0 0 0 -20 0A23 23 0 0 0 26 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="26" cy="0" r="4.5" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>`,
  attachment: (c) => `
    <circle cx="-11" cy="0" r="20" fill="${c.soft}" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="11" cy="0" r="20" fill="${c.acc}" fill-opacity=".22" stroke="${INK}" stroke-width="2.4"/>
    <path d="M-11 -20A20 20 0 0 1 9 0" fill="none" stroke="${INK}" stroke-width="2.4"/>
    ${star5(0, -27, 6.5)}`,
  interpersonal: (c) => `
    <circle cx="-14" cy="-12" r="9" fill="${c.soft}" stroke="${INK}" stroke-width="2.4"/>
    <path d="M-30 24C-30 10 -22 4 -14 4S2 10 2 24" fill="${c.soft}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="16" cy="-8" r="8" fill="${c.acc}" fill-opacity=".3" stroke="${INK}" stroke-width="2.4"/>
    <path d="M3 26C3 13 9 7 16 7S29 13 29 26" fill="${c.acc}" fill-opacity=".3" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-4 -26C0 -30 6 -30 10 -26" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 4"/>`,
  johari: (c) => `
    <rect x="-28" y="-28" width="56" height="56" rx="6" fill="#fff" stroke="${INK}" stroke-width="2.4"/>
    <rect x="-24" y="-24" width="22" height="22" rx="2" fill="${GOLD}" opacity=".85"/>
    <rect x="2" y="-24" width="22" height="22" rx="2" fill="${c.soft}"/>
    <rect x="-24" y="2" width="22" height="22" rx="2" fill="${c.soft}" opacity=".7"/>
    <rect x="2" y="2" width="22" height="22" rx="2" fill="${c.acc}" fill-opacity=".22"/>
    <path d="M0 -28V28M-28 0H28" stroke="${INK}" stroke-width="2.4"/>`,
  godattach: (c) => `
    ${[-60, -90, -120, -35, -145].map((a) => { const [x1, y1] = pt(12, a); const [x2, y2] = pt(19, a); return `<path d="M${x1} ${y1 - 14}L${x2} ${y2 - 14}" stroke="${GOLD}" stroke-width="2.4" stroke-linecap="round"/>`; }).join('')}
    ${star5(0, -16, 7)}
    <path d="M-30 6C-24 22 -12 28 0 28S24 22 30 6C22 8 12 12 6 18C4 12 2 8 0 6C-2 8 -4 12 -6 18C-12 12 -22 8 -30 6Z" fill="${c.soft}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`,
  differentiation: (c) => `
    <circle cx="-13" cy="2" r="22" fill="${c.soft}" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="15" cy="-2" r="17" fill="${c.acc}" fill-opacity=".22" stroke="${INK}" stroke-width="2.4" stroke-dasharray="5 4"/>
    <circle cx="-13" cy="2" r="4" fill="${INK}"/>
    <circle cx="15" cy="-2" r="3.4" fill="${INK}" opacity=".7"/>`,
  schema: (c) => `
    <rect x="-24" y="-28" width="48" height="56" rx="10" fill="${c.soft}" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="0" cy="-6" r="8" fill="${INK}"/>
    <path d="M-4 -2L-7 14H7L4 -2Z" fill="${INK}"/>
    <path d="M-16 -20H-8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    ${spark(26, -28, 5)}`,
  strengths: (c) => `
    <path d="M-28 -10L-16 -26H16L28 -10L0 28Z" fill="${c.soft}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-28 -10H28M-16 -26L-8 -10L0 28L8 -10L16 -26M-8 -10L0 -26L8 -10" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M-8 -10L0 28L8 -10Z" fill="${GOLD}" opacity=".6"/>
    ${spark(-30, -30, 5)}`,
  values: (c) => `
    <circle r="29" fill="#fff" stroke="${INK}" stroke-width="2.4"/>
    <circle r="23" fill="${c.soft}" opacity=".7"/>
    ${[0, 90, 180, 270].map((a) => { const [x1, y1] = pt(23, a - 90); const [x2, y2] = pt(29, a - 90); return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`; }).join('')}
    <path d="M6 -6L-20 -20L-6 6Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M6 -6L20 20L-6 6Z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <circle r="3" fill="${INK}"/>`,
  career: (c) => `
    <path d="M-34 30L-8 -4L4 10L14 -2L34 30Z" fill="${c.soft}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-20 30C-12 22 -2 22 0 14S8 6 14 -2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5"/>
    <path d="M14 -2V-30" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M14 -30L30 -24L14 -18Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  lifestory: (c) => `
    <path d="M0 -16C-10 -22 -22 -24 -32 -22V22C-22 20 -10 22 0 28C10 22 22 20 32 22V-22C22 -24 10 -22 0 -16Z" fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M0 -16V28" stroke="${INK}" stroke-width="2"/>
    <path d="M-25 -10C-18 -11 -11 -10 -6 -7M-25 -1C-18 -2 -11 -1 -6 2M-25 8C-18 7 -11 8 -6 11" fill="none" stroke="${c.acc}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <path d="M16 -21V0L21 -5L26 0V-22" fill="${c.acc}" fill-opacity=".45" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    ${spark(10, -32, 5)}`,
};

export function emblem(id, { title = '' } = {}) {
  const draw = DRAW[id];
  if (!draw) return '';
  const g = GROUP[id] || 'self';
  const c = PAL[g];
  const uid = `em-${id}`;
  return `<svg class="emblem emblem--${g}" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${title}">
    <defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient></defs>
    <rect width="200" height="120" fill="url(#${uid})"/>
    <circle cx="100" cy="60" r="46" fill="#fff" opacity=".72"/>
    <circle cx="100" cy="60" r="54" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/>
    ${spark(36, 30, 4.5, c.acc, 0.45)}${spark(164, 88, 5, GOLD, 0.9)}${spark(170, 30, 3, c.acc, 0.4)}${spark(28, 90, 3, GOLD, 0.6)}
    <circle cx="150" cy="22" r="1.6" fill="${c.acc}" opacity=".5"/><circle cx="52" cy="104" r="1.4" fill="${c.acc}" opacity=".5"/>
    <g transform="translate(100 60)">${draw(c)}</g>
  </svg>`;
}

// 첫 화면 그림: 초승달과 여섯 별을 이은 별자리. 별은 천천히 반짝인다(움직임 줄이기 설정이면 멈춤).
export function heroMoon({ title = '달과 별자리' } = {}) {
  const stars = [[88, 300], [144, 262], [206, 290], [258, 240], [318, 262], [356, 206]];
  const path = stars.map((s, i) => `${i ? 'L' : 'M'}${s[0]} ${s[1]}`).join('');
  return `<svg class="hero-moon" viewBox="0 0 420 420" role="img" aria-label="${title}">
    <defs>
      <radialGradient id="hm-sky" cx="50%" cy="42%" r="58%"><stop offset="0" stop-color="#ffffff"/><stop offset=".62" stop-color="#eef0ff"/><stop offset="1" stop-color="#e2e6fd" stop-opacity="0"/></radialGradient>
      <linearGradient id="hm-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3a0"/><stop offset="1" stop-color="#f2b544"/></linearGradient>
      <mask id="hm-cut"><rect width="420" height="420" fill="#fff"/><circle cx="292" cy="110" r="74" fill="#000"/></mask>
    </defs>
    <circle cx="210" cy="210" r="206" fill="url(#hm-sky)"/>
    <circle cx="210" cy="210" r="168" fill="none" stroke="#c9cff0" stroke-width="1" stroke-dasharray="2 7"/>
    <circle cx="210" cy="210" r="124" fill="none" stroke="#dfe3fb" stroke-width="1"/>
    <g mask="url(#hm-cut)"><circle cx="250" cy="134" r="78" fill="url(#hm-moon)"/></g>
    <path d="${path}" fill="none" stroke="#4b5bdb" stroke-width="1.6" stroke-dasharray="1 6" stroke-linecap="round" opacity=".7"/>
    ${stars.map(([x, y], i) => `<g class="hm-star" style="--d:${i * 0.45}s">${i === 3 ? spark(x, y, 13, GOLD) : `<circle cx="${x}" cy="${y}" r="${i % 2 ? 5 : 6.5}" fill="#4b5bdb"/><circle cx="${x}" cy="${y}" r="${i % 2 ? 11 : 13}" fill="#4b5bdb" opacity=".12"/>`}</g>`).join('')}
    ${spark(96, 120, 7, '#4b5bdb', 0.35)}${spark(330, 300, 8, GOLD, 0.8)}${spark(140, 330, 5, '#4b5bdb', 0.3)}${spark(370, 250, 4, '#4b5bdb', 0.35)}
  </svg>`;
}
