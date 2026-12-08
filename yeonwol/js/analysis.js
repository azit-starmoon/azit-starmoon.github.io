// 연월명리 — 나에게 부족한 것과 채우는 법, 궁합
// 간단한 억부(신강·신약)와 조후(계절의 춥고 더움)로 도움이 되는 오행을 고른다.
// 학파마다 용신을 잡는 법이 다르므로, 화면에는 '간단한 기준'이라고 밝혀 둔다.
import { EL_KO, ganEl, zhiEl, tenGod, mainHidden, ZHI, zhiKo, ganKo } from './saju.js';

// 오행 이름 뒤 조사: 목·금은 받침이 있다
export const ig = (n) => n + ('목금'.includes(n) ? '이' : '가');
export const ro = (n) => n + ('목금'.includes(n) ? '으로' : '로');

const GEN = (e) => (e + 1) % 5; // e가 생하는 오행
const MOTHER = (e) => (e + 4) % 5; // e를 생하는 오행
const CTRL = (e) => (e + 2) % 5; // e가 극하는 오행
const KILLER = (e) => (e + 3) % 5; // e를 극하는 오행

// 자리별 무게: 월지(계절)가 가장 크고, 일지가 그다음
const WEIGHT = { year: [1, 1], month: [1, 3], day: [0, 1.5], hour: [1, 1] };

export function strength(r) {
  const me = ganEl(r.me);
  let help = 0, total = 0;
  const helpEl = [me, MOTHER(me)];
  for (const [k, p] of Object.entries(r.pillars)) {
    if (!p) continue;
    const [wg, wz] = WEIGHT[k];
    if (wg) { total += wg; if (helpEl.includes(ganEl(p.gan))) help += wg; }
    total += wz; if (helpEl.includes(zhiEl(p.zhi))) help += wz;
  }
  const ratio = total ? help / total : 0.5;
  const level = ratio >= 0.62 ? '신강' : ratio >= 0.5 ? '조금 신강' : ratio > 0.38 ? '조금 신약' : '신약';
  return { ratio, level, strong: ratio >= 0.5 };
}

// 도움이 되는 오행(용신 후보)과 그 까닭
export function needs(r) {
  const me = ganEl(r.me);
  const st = strength(r);
  const c = r.count;
  const out = []; // { el, why }
  const push = (el, why) => { if (!out.some((x) => x.el === el)) out.push({ el, why }); };

  // 조후: 겨울(亥子丑)에 태어나면 화, 여름(巳午未)에 태어나면 수
  const mz = r.pillars.month.zhi;
  if ('亥子丑'.includes(mz)) push(1, `겨울(${zhiKo(mz)}월)에 태어나 차가운 사주라 따뜻한 화 기운이 필요해요.`);
  if ('巳午未'.includes(mz)) push(4, `여름(${zhiKo(mz)}월)에 태어나 뜨거운 사주라 식혀 주는 수 기운이 필요해요.`);

  if (st.strong) {
    // 힘이 넘치면 빼 주는 쪽(식상·재성·관성) 가운데 적은 것
    const cands = [GEN(me), CTRL(me), KILLER(me)].sort((a, b) => c[a] - c[b]);
    push(cands[0], `일간의 힘이 센 편이라(${st.level}) 기운을 써서 흘려보내는 ${ig(EL_KO[cands[0]])} 균형을 잡아 줘요.`);
  } else {
    // 힘이 약하면 돕는 쪽. 관성이 많으면 인성, 재성이 많으면 비겁, 식상이 많으면 인성
    const mother = MOTHER(me);
    const pick = c[CTRL(me)] > c[KILLER(me)] ? me : mother;
    push(pick, `일간의 힘이 약한 편이라(${st.level}) ${pick === me ? '같은 기운으로 어깨를 받쳐 주는' : '나를 낳아 주고 채워 주는'} ${ig(EL_KO[pick])} 힘이 돼요.`);
    push(pick === me ? mother : me, `${EL_KO[pick === me ? mother : me]}도 일간을 도와줘요.`);
  }
  // 원국에 아예 없는 오행
  const missing = c.map((n, i) => (n === 0 ? i : null)).filter((x) => x !== null);
  const over = c.map((n, i) => (n >= 3 ? i : null)).filter((x) => x !== null);
  return { st, list: out.slice(0, 3), missing, over };
}

// 오행별 생활 속 보완
export const FILL = [
  { color: '초록·청색', dir: '동쪽', time: '아침, 봄', act: '산책, 식물 기르기, 새 계획 세우기, 아침 운동', food: '푸른 채소, 신맛', space: '나무 가구와 화분을 둔 방', people: '새로운 시작을 함께하는 사람' },
  { color: '빨강·주황', dir: '남쪽', time: '한낮, 여름', act: '햇볕 쬐기, 노래·발표처럼 드러내는 활동, 사람 만나기', food: '따뜻한 음식, 쓴맛', space: '밝은 조명과 햇빛이 드는 자리', people: '마음을 밝게 해 주는 사람' },
  { color: '노랑·황토', dir: '가운데(집)', time: '환절기', act: '규칙적인 생활, 텃밭·흙 만지기, 기록 정리, 집 가꾸기', food: '곡식, 단맛', space: '정돈되고 안정된 공간', people: '든든하게 곁을 지켜 주는 사람' },
  { color: '흰색·금색', dir: '서쪽', time: '저녁, 가을', act: '정리정돈, 운동으로 몸 단련, 규칙 세우고 지키기, 악기', food: '매운맛, 뿌리채소', space: '깔끔하고 비운 공간, 금속 소품', people: '분명하게 기준을 잡아 주는 사람' },
  { color: '검정·남색', dir: '북쪽', time: '밤, 겨울', act: '충분한 잠, 명상·기도, 독서와 공부, 물가 걷기, 수영', food: '검은콩·해조류, 짠맛', space: '조용하고 아늑한 공간', people: '깊이 들어 주는 사람' },
];

// ── 궁합 ───────────────────────────────────────
const pair = (list, a, b) => list.some((p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
const HAP6 = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
const CHUNG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const HYEONG = ['寅巳', '巳申', '寅申', '丑戌', '戌未', '丑未', '子卯'];
const SELF_HYEONG = '辰午酉亥';
const PA = ['子酉', '丑辰', '寅亥', '卯午', '巳申', '未戌'];
const HAE = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'];
const WONJIN = ['子未', '丑午', '寅酉', '卯申', '辰亥', '巳戌'];
const GWIMUN = ['子酉', '丑午', '寅未', '卯申', '辰亥', '巳戌'];
const SAMHAP = ['申子辰', '寅午戌', '巳酉丑', '亥卯未'];
const GANHAP = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];

export function branchRel(a, b) {
  const out = [];
  if (pair(HAP6, a, b)) out.push({ t: '육합', good: true, text: '서로 끌어당겨 하나로 묶이는 관계예요. 자연스럽게 편안해요.' });
  if (a !== b && SAMHAP.some((g) => g.includes(a) && g.includes(b))) out.push({ t: '삼합(반합)', good: true, text: '같은 목표를 향해 힘을 모으는 관계예요. 함께 일할 때 잘 맞아요.' });
  if (pair(CHUNG, a, b)) out.push({ t: '충', good: false, text: '정반대 기운이 부딪히는 관계예요. 끌림도 크지만 다툼과 변화가 잦아요.' });
  if (pair(HYEONG, a, b) || (a === b && SELF_HYEONG.includes(a))) out.push({ t: '형', good: false, text: '서로를 다듬으려다 상처를 주기 쉬운 관계예요. 잔소리와 통제를 조심해요.' });
  if (pair(PA, a, b)) out.push({ t: '파', good: false, text: '작은 일로 금이 가기 쉬운 관계예요. 약속을 잘 지키는 것이 중요해요.' });
  if (pair(HAE, a, b)) out.push({ t: '해', good: false, text: '모르는 사이 서운함이 쌓이는 관계예요. 속마음을 자주 나누면 좋아요.' });
  if (pair(WONJIN, a, b)) out.push({ t: '원진', good: false, text: '가까울수록 까닭 없이 밉고 서운한 마음이 생기기 쉬운 관계예요.' });
  if (pair(GWIMUN, a, b)) out.push({ t: '귀문', good: false, text: '서로의 예민함을 건드리기 쉬운 관계예요. 쉬는 시간을 존중해 주세요.' });
  if (a === b && !SELF_HYEONG.includes(a)) out.push({ t: '같은 글자', good: true, text: '같은 기운이라 서로를 잘 이해해요. 다만 비슷한 약점도 함께 가져요.' });
  return out;
}

// 이름 뒤 조사
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 ? (c % 28 ? a : b) : b); };

function relText(key, a, b) {
  switch (key) {
    case 'same': return '두 사람의 일간이 같은 오행이에요. 친구처럼 편하고 말이 잘 통하지만, 서로 양보하지 않으면 경쟁이 되기 쉬워요.';
    case 'aGen': return `${jo(a, '이', '가')} ${jo(b, '을', '를')} 낳아 주는(생하는) 관계예요. ${jo(a, '이', '가')} 베풀고 ${jo(b, '이', '가')} 받는 흐름이라, ${jo(a, '이', '가')} 지치지 않게 ${jo(b, '이', '가')} 고마움을 자주 표현해 주면 좋아요.`;
    case 'bGen': return relText('aGen', b, a);
    case 'aCtrl': return `${jo(a, '이', '가')} ${jo(b, '을', '를')} 누르는(극하는) 관계예요. ${jo(a, '이', '가')} 이끌고 ${jo(b, '이', '가')} 따르는 모양이라, ${jo(a, '이', '가')} 통제하려 들면 ${jo(b, '이', '가')} 답답해할 수 있어요.`;
    default: return relText('aCtrl', b, a);
  }
}

// A, B: compute() 결과. a, b: 화면에 쓸 이름
export function match(A, B, a = '첫째 분', b = '둘째 분') {
  const ea = ganEl(A.me), eb = ganEl(B.me);
  const d = (eb - ea + 5) % 5;
  const relKey = d === 0 ? 'same' : d === 1 ? 'aGen' : d === 4 ? 'bGen' : d === 2 ? 'aCtrl' : 'bCtrl';
  const ganHap = pair(GANHAP, A.me, B.me);
  const day = branchRel(A.pillars.day.zhi, B.pillars.day.zhi);
  const year = branchRel(A.pillars.year.zhi, B.pillars.year.zhi);
  const nA = needs(A), nB = needs(B);
  // 서로 채워 주는 오행: 내게 필요한 오행을 상대가 2개 이상 가졌는지
  const gives = (need, other) => need.list.filter((x) => other.count[x.el] >= 2).map((x) => EL_KO[x.el]);
  const fillA = gives(nA, B), fillB = gives(nB, A);
  const good = [], care = [];
  if (ganHap) good.push(`두 사람의 일간 ${A.me}(${ganKo(A.me)})과 ${B.me}(${ganKo(B.me)})이 천간합이에요. 처음부터 강하게 끌리는 인연으로 봐요.`);
  if (relKey === 'aGen' || relKey === 'bGen') good.push('일간끼리 서로 낳아 주는 상생 관계라 기본 결이 부드러워요.');
  if (relKey === 'same') good.push('일간이 같은 오행이라 생각의 결이 비슷해요.');
  if (relKey === 'aCtrl' || relKey === 'bCtrl') care.push('일간끼리 한쪽이 누르는 상극 관계예요. 결정권을 나누어 갖는 연습이 필요해요.');
  if (fillA.length) good.push(`${a}에게 필요한 ${fillA.join('·')} 기운을 ${jo(b, '이', '가')} 넉넉히 가졌어요. ${b} 곁에서 ${jo(a, '이', '가')} 편안해지기 쉬워요.`);
  if (fillB.length) good.push(`${b}에게 필요한 ${fillB.join('·')} 기운을 ${jo(a, '이', '가')} 넉넉히 가졌어요. ${a} 곁에서 ${jo(b, '이', '가')} 편안해지기 쉬워요.`);
  if (!fillA.length && !fillB.length) care.push('서로에게 필요한 기운을 상대가 넉넉히 갖고 있지는 않아요. 각자 스스로 채우는 습관이 관계를 지켜 줘요.');
  day.forEach((x) => (x.good ? good : care).push(`배우자 자리(일지) ${x.t} — ${x.text}`));
  year.forEach((x) => (x.good ? good : care).push(`띠(연지) ${x.t} — ${x.text}`));
  return {
    rel: relText(relKey, a, b), relKey, ganHap,
    godAB: tenGod(A.me, B.me), godBA: tenGod(B.me, A.me),
    day, year, fillA, fillB, nA, nB, good, care,
  };
}

// ── 궁합 자세히 ─────────────────────────────────
const KEYS4 = ['year', 'month', 'day', 'hour'];

// 두 원국의 여덟 글자를 모두 맞대어 천간합과 지지 관계를 찾는다
export function crossRel(A, B) {
  const stems = [], branches = [];
  for (const ka of KEYS4) {
    const pa = A.pillars[ka];
    if (!pa) continue;
    for (const kb of KEYS4) {
      const pb = B.pillars[kb];
      if (!pb) continue;
      if (pair(GANHAP, pa.gan, pb.gan)) stems.push({ ka, kb, a: pa.gan, b: pb.gan });
      branchRel(pa.zhi, pb.zhi).filter((x) => x.t !== '같은 글자').forEach((x) => branches.push({ ka, kb, a: pa.zhi, b: pb.zhi, ...x }));
    }
  }
  const w = (x) => (x.ka === 'day' ? 2 : 0) + (x.kb === 'day' ? 2 : 0) + (x.ka === 'month' || x.kb === 'month' ? 1 : 0);
  branches.sort((x, y) => w(y) - w(x));
  stems.sort((x, y) => w(y) - w(x));
  return { stems, branches };
}

// 원국 전체로 서로 생해 주는지: 내 많은 기운이 상대에게 필요한 기운을 낳거나(생) 그대로 채워 주는지, 누르는지
export function mutual(A, B, nB) {
  const out = [];
  const top = A.count.map((n, i) => [n, i]).filter(([n]) => n >= 2).sort((x, y) => y[0] - x[0]).map(([, i]) => i);
  nB.list.forEach(({ el }) => {
    if (A.count[el] >= 2) out.push({ kind: 'give', el, from: el });
    else {
      const mom = top.find((t) => (t + 1) % 5 === el);
      if (mom !== undefined) out.push({ kind: 'gen', el, from: mom });
    }
    const killer = top.find((t) => (t + 2) % 5 === el);
    if (killer !== undefined && A.count[killer] >= 3) out.push({ kind: 'press', el, from: killer });
  });
  return out;
}

const GZ_G = '甲乙丙丁戊己庚辛壬癸', GZ_Z = '子丑寅卯辰巳午未申酉戌亥';
// 올해부터 몇 해: 그해 지지가 두 사람의 일지와 맺는 관계
export function yearFlow(A, B, from, n = 5) {
  return Array.from({ length: n }, (_, i) => from + i).map((y) => {
    const g = GZ_G[(y - 4) % 10], z = GZ_Z[(y - 4) % 12];
    return {
      y, g, z,
      a: branchRel(z, A.pillars.day.zhi).filter((x) => ['육합', '삼합(반합)', '충', '형', '원진'].includes(x.t)),
      b: branchRel(z, B.pillars.day.zhi).filter((x) => ['육합', '삼합(반합)', '충', '형', '원진'].includes(x.t)),
      ga: tenGod(A.me, g), gb: tenGod(B.me, g),
    };
  });
}
