// 연월명리 — 만세력 계산
// 연주·월주는 태어난 '순간'으로(절기 기준), 일주·시주는 태어난 곳의 '시각'으로 정한다.
// lunar-javascript는 절기 시각을 중국 표준시(UTC+8)로 계산하므로, 한국 시각을 그대로 넣지 않고
// 세계시로 바꾼 뒤 UTC+8 시각으로 넣는다. (예: 2024년 입춘 = 한국 17:27, 중국 16:27)
import { Solar, Lunar } from './lunar.js';

export const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const GAN_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
export const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const ZHI_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
export const ZHI_ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

// 오행: 0 목, 1 화, 2 토, 3 금, 4 수
export const EL = ['wood', 'fire', 'earth', 'metal', 'water'];
export const EL_KO = ['목', '화', '토', '금', '수'];
export const EL_HAN = ['木', '火', '土', '金', '水'];
const GAN_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const ZHI_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
// 음양: 1 양, 0 음 (지지는 쓰임(정기) 기준: 子 음수(癸), 午 음화(丁), 巳 양화(丙), 亥 양수(壬))
const GAN_YANG = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0];
// 지장간: 여기 · 중기 · 정기 (마지막이 정기)
const HIDDEN = [
  ['壬', '癸'], ['癸', '辛', '己'], ['戊', '丙', '甲'], ['甲', '乙'],
  ['乙', '癸', '戊'], ['戊', '庚', '丙'], ['丙', '己', '丁'], ['丁', '乙', '己'],
  ['戊', '壬', '庚'], ['庚', '辛'], ['辛', '丁', '戊'], ['戊', '甲', '壬'],
];

export const TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
export const STAGES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
const STAGE_START = { 0: 11, 2: 2, 4: 2, 6: 5, 8: 8, 1: 6, 3: 9, 5: 9, 7: 0, 9: 3 }; // 장생 자리(지지 번호)

export const gi = (g) => GAN.indexOf(g);
export const zi = (z) => ZHI.indexOf(z);
export const ganEl = (g) => GAN_EL[gi(g)];
export const zhiEl = (z) => ZHI_EL[zi(z)];
export const hiddenOf = (z) => HIDDEN[zi(z)];
export const mainHidden = (z) => { const h = HIDDEN[zi(z)]; return h[h.length - 1]; };
export const ganKo = (g) => GAN_KO[gi(g)];
export const zhiKo = (z) => ZHI_KO[zi(z)];

// 일간 me 기준으로 천간 other의 십신
export function tenGod(me, other) {
  const a = ganEl(me), b = ganEl(other);
  const same = GAN_YANG[gi(me)] === GAN_YANG[gi(other)];
  const rel = (b - a + 5) % 5; // 0 같음, 1 내가 생함, 2 내가 극함, 3 나를 극함, 4 나를 생함
  const base = [0, 2, 4, 6, 8][rel];
  return TEN_GODS[base + (same ? 0 : 1)];
}

export function stage(dayGan, z) {
  const g = gi(dayGan);
  const start = STAGE_START[g];
  const n = GAN_YANG[g] ? (zi(z) - start + 12) % 12 : (start - zi(z) + 12) % 12;
  return STAGES[n];
}

// ── 시각 ───────────────────────────────────────
// 한국 시계 시각(그때의 서머타임·표준시 포함) → 세계시(ms). 브라우저의 시간대 자료(Asia/Seoul)를 쓴다.
const seoulFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
});
function seoulWall(ms) {
  const p = Object.fromEntries(seoulFmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
}
export function seoulToUtc(y, m, d, h, mi) {
  const wall = Date.UTC(y, m - 1, d, h, mi);
  let t = wall - 9 * 3600e3;
  for (let i = 0; i < 3; i++) t += wall - seoulWall(t);
  return t;
}
export function seoulOffsetMin(utcMs) { return Math.round((seoulWall(utcMs) - utcMs) / 60000); }

const parts = (ms) => {
  const d = new Date(ms);
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()];
};

export const CITIES = [
  ['서울', 126.98], ['인천', 126.70], ['수원', 127.03], ['춘천', 127.73], ['강릉', 128.90],
  ['대전', 127.38], ['세종', 127.29], ['청주', 127.49], ['전주', 127.15], ['광주', 126.85],
  ['대구', 128.60], ['포항', 129.37], ['울산', 129.31], ['부산', 129.08], ['창원', 128.68],
  ['제주', 126.53],
];

// ── 계산 ───────────────────────────────────────
// input: { calendar:'solar'|'lunar', leap, y, m, d, time:'HH:MM'|'' , gender:'m'|'f', lon, trueSolar, zi:'jo'|'ya', salBase:'both'|'year'|'day' }
export function compute(input) {
  let { y, m, d } = input;
  if (input.calendar === 'lunar') {
    const s = Lunar.fromYmd(y, input.leap ? -m : m, d).getSolar();
    y = s.getYear(); m = s.getMonth(); d = s.getDay();
  }
  const known = !!input.time;
  const [hh, mm] = known ? input.time.split(':').map(Number) : [12, 0];
  const utc = seoulToUtc(y, m, d, hh, mm);
  const clockOffset = seoulOffsetMin(utc); // 그때 한국 시계의 세계시 차이(분): 540, 510(1954~61), 600(서머타임)

  // 연주·월주·대운: 그 순간을 중국 표준시로 바꿔 넣는다
  const cn = parts(utc + 8 * 3600e3);
  const ecA = Solar.fromYmdHms(...cn).getLunar().getEightChar();

  // 일주·시주: 태어난 곳의 시각
  const localMin = input.trueSolar ? Math.round((input.lon || 127.5) * 4) : 540; // 경도 1도 = 4분
  const loc = parts(utc + localMin * 60000);
  const ecB = Solar.fromYmdHms(...loc).getLunar().getEightChar();
  ecB.setSect(input.zi === 'ya' ? 2 : 1);

  const pillars = {
    year: { gan: ecA.getYearGan(), zhi: ecA.getYearZhi() },
    month: { gan: ecA.getMonthGan(), zhi: ecA.getMonthZhi() },
    day: { gan: ecB.getDayGan(), zhi: ecB.getDayZhi() },
    hour: known ? { gan: ecB.getTimeGan(), zhi: ecB.getTimeZhi() } : null,
  };
  const me = pillars.day.gan;
  for (const [k, p] of Object.entries(pillars)) {
    if (!p) continue;
    p.key = k;
    p.ganGod = k === 'day' ? '일간' : tenGod(me, p.gan);
    p.zhiGod = tenGod(me, mainHidden(p.zhi));
    p.hidden = hiddenOf(p.zhi).map((g) => ({ gan: g, god: tenGod(me, g) }));
    p.stage = stage(me, p.zhi);
  }
  for (const p of Object.values(pillars)) {
    if (!p) continue;
    p.twelve = { year: twelveSal(pillars.year.zhi, p.zhi), day: twelveSal(pillars.day.zhi, p.zhi) };
  }

  // 오행 개수 (천간 + 지지 본래 오행)
  const count = [0, 0, 0, 0, 0];
  for (const p of Object.values(pillars)) {
    if (!p) continue;
    count[ganEl(p.gan)]++;
    count[zhiEl(p.zhi)]++;
  }

  // 대운
  let daewoon = [];
  let daewoonStart = null;
  try {
    const yun = ecA.getYun(input.gender === 'f' ? 0 : 1);
    daewoonStart = { years: yun.getStartYear(), months: yun.getStartMonth(), days: yun.getStartDay() };
    // 대운수: 절기까지의 날 수 ÷ 3을 반올림(딱 반이면 내림), 가장 작아도 1. 나이는 한국 나이(태어난 해 1세)로 적는다.
    const s0 = daewoonStart;
    const su = Math.max(1, s0.years + (s0.months > 6 || (s0.months === 6 && s0.days > 0) ? 1 : 0));
    daewoonStart.su = su;
    daewoon = yun.getDaYun(9).slice(1).map((dy, i) => {
      const gz = dy.getGanZhi();
      const age = su + i * 10;
      return { gan: gz[0], zhi: gz[1], age, year: y + age - 1, ganGod: tenGod(me, gz[0]), zhiGod: tenGod(me, mainHidden(gz[1])) };
    });
  } catch (e) { console.error(e); }

  const shinsal = findShinsal(pillars, input.salBase || 'both');

  const now = new Date();
  return {
    input, known, solar: { y, m, d }, utc, clockOffset, localMin,
    localTime: known ? `${String(loc[3]).padStart(2, '0')}:${String(loc[4]).padStart(2, '0')}` : '',
    lunarText: lunarLabel(y, m, d),
    pillars, me, count, daewoon, daewoonStart, shinsal,
    daewoonForward: daewoon.length > 0 && (gi(daewoon[0].gan) - gi(pillars.month.gan) + 10) % 10 === 1,
    age: now.getFullYear() - y + 1,
  };
}

function lunarLabel(y, m, d) {
  const l = Solar.fromYmd(y, m, d).getLunar();
  const lm = l.getMonth();
  return `${l.getYear()}년 ${lm < 0 ? '윤' : ''}${Math.abs(lm)}월 ${l.getDay()}일`;
}

// ── 신살 ───────────────────────────────────────
const SAMHAP = (z) => ['申子辰', '寅午戌', '巳酉丑', '亥卯未'].findIndex((g) => g.includes(z));
const DOHWA = ['酉', '卯', '午', '子'];
const YEOKMA = ['寅', '申', '亥', '巳'];
const HWAGAE = ['辰', '戌', '丑', '未'];
const CHEONEUL = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 辛: '寅午', 壬: '巳卯', 癸: '巳卯' };
const MUNCHANG = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
const YANGIN = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };
const BAEKHO = ['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'];
const GOEGANG = ['庚辰', '庚戌', '壬辰', '壬戌', '戊戌'];
const WONJIN = ['子未', '丑午', '寅酉', '卯申', '辰亥', '巳戌'];
const GWIMUN = ['子酉', '丑午', '寅未', '卯申', '辰亥', '巳戌'];
const isPair = (list, a, b) => list.some((p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));


const GEONROK = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
const AMROK = { 甲: '亥', 乙: '戌', 丙: '申', 丁: '未', 戊: '申', 己: '未', 庚: '巳', 辛: '辰', 壬: '寅', 癸: '丑' };
const HYEOPROK = { 甲: '丑卯', 乙: '寅辰', 丙: '辰午', 丁: '巳未', 戊: '辰午', 己: '巳未', 庚: '未酉', 辛: '申戌', 壬: '戌子', 癸: '亥丑' };
const GEUMYEO = { 甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未', 己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅' };
const TAEGUK = { 甲: '子午', 乙: '子午', 丙: '卯酉', 丁: '卯酉', 戊: '辰戌丑未', 己: '辰戌丑未', 庚: '寅亥', 辛: '寅亥', 壬: '巳申', 癸: '巳申' };
const CHEONBOK = { 甲: '酉', 乙: '申', 丙: '子', 丁: '亥', 戊: '卯', 己: '寅', 庚: '午', 辛: '巳', 壬: '午', 癸: '巳' };
const BOKSUNG = { 甲: '寅', 乙: '丑', 丙: '子', 丁: '酉', 戊: '申', 己: '未', 庚: '午', 辛: '巳', 壬: '辰', 癸: '卯' };
const CHEONJU = { 甲: '巳', 乙: '午', 丙: '巳', 丁: '午', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
const HAKDANG = { 甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯' };
const MUNGOK = { 甲: '亥', 乙: '子', 丙: '寅', 丁: '卯', 戊: '寅', 己: '卯', 庚: '巳', 辛: '午', 壬: '申', 癸: '酉' };
const GWANGWI = { 甲: '巳', 乙: '巳', 丙: '申', 丁: '申', 戊: '亥', 己: '亥', 庚: '寅', 辛: '寅', 壬: '申', 癸: '申' };
const HONGYEOM = { 甲: '午申', 乙: '午申', 丙: '寅', 丁: '未', 戊: '辰', 己: '辰', 庚: '戌', 辛: '酉', 壬: '子', 癸: '申' };
const BIIN = { 甲: '酉', 乙: '戌', 丙: '子', 丁: '丑', 戊: '子', 己: '丑', 庚: '卯', 辛: '辰', 壬: '午', 癸: '未' };
const GORAN = ['甲寅', '乙巳', '丁巳', '戊申', '辛亥'];
const CHEONDEOK = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚' };
const WOLDEOK = ['壬', '丙', '庚', '甲']; // 申子辰, 寅午戌, 巳酉丑, 亥卯未
export const SAL_ORDER = ['cheoneul', 'cheondeok', 'woldeok', 'taeguk', 'cheonbok', 'boksung', 'cheonju', 'munchang', 'mungok', 'hakdang', 'gwangwi',
  'geonrok', 'amrok', 'hyeoprok', 'geumyeo', 'dohwa', 'hongyeom', 'yeokma', 'hwagae', 'yangin', 'biin', 'baekho', 'goegang', 'hyeonchim', 'goran', 'wonjin', 'gwimun', 'gongmang'];

// 12신살: 기준 지지(연지·일지)의 삼합에서 겁살부터 한 칸씩
export const TWELVE = ['겁살', '재살', '천살', '지살', '년살', '월살', '망신살', '장성살', '반안살', '역마살', '육해살', '화개살'];
const TWELVE_START = ['巳', '亥', '寅', '申']; // 申子辰, 寅午戌, 巳酉丑, 亥卯未의 겁살
export function twelveSal(baseZhi, z) {
  const start = zi(TWELVE_START[SAMHAP(baseZhi)]);
  return TWELVE[(zi(z) - start + 12) % 12];
}

export const PILLAR_KO = { year: '연주', month: '월주', day: '일주', hour: '시주' };

export function findShinsal(pillars, base = 'both') {
  const list = Object.values(pillars).filter(Boolean);
  const me = pillars.day.gan;
  const out = []; // { id, at: [pillar keys], basis }
  const add = (id, at, basis) => {
    const ex = out.find((s) => s.id === id);
    if (ex) {
      at.forEach((a) => { if (!ex.at.includes(a)) ex.at.push(a); });
      if (!ex.basis.includes(basis)) ex.basis += ` / ${basis}`;
      return;
    }
    out.push({ id, at: [...at], basis });
  };

  // 도화·역마·화개: 연지·일지 삼합 기준
  const bases = base === 'year' ? ['year'] : base === 'day' ? ['day'] : ['year', 'day'];
  for (const b of bases) {
    const g = SAMHAP(pillars[b].zhi);
    const basis = `${PILLAR_KO[b].replace('주', '지')} ${zhiKo(pillars[b].zhi)}(${pillars[b].zhi}) 기준`;
    for (const p of list) {
      // 화개는 기준 지지 자신(辰戌丑未)도 센다. 도화·역마는 자기 자신이 될 수 없다.
      if (p.zhi === HWAGAE[g]) add('hwagae', [p.key], basis);
      if (p.key === b) continue;
      if (p.zhi === DOHWA[g]) add('dohwa', [p.key], basis);
      if (p.zhi === YEOKMA[g]) add('yeokma', [p.key], basis);
    }
  }
  for (const p of list) {
    if (CHEONEUL[me].includes(p.zhi)) add('cheoneul', [p.key], `일간 ${ganKo(me)}(${me}) 기준`);
    if (MUNCHANG[me] === p.zhi) add('munchang', [p.key], `일간 ${ganKo(me)}(${me}) 기준`);
    if (YANGIN[me] === p.zhi) add('yangin', [p.key], `일간 ${ganKo(me)}(${me}) 기준`);
    if (BAEKHO.includes(p.gan + p.zhi)) add('baekho', [p.key], '기둥의 간지로 봄');
  }
  for (const p of list) if (GOEGANG.includes(p.gan + p.zhi)) add('goegang', [p.key], '기둥의 간지로 봄');
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      if (isPair(WONJIN, list[i].zhi, list[j].zhi)) add('wonjin', [list[i].key, list[j].key], '두 지지의 짝으로 봄');
      if (isPair(GWIMUN, list[i].zhi, list[j].zhi)) add('gwimun', [list[i].key, list[j].key], '두 지지의 짝으로 봄');
    }
  }
  // 공망: 일주(그리고 연주)가 속한 순(旬)에서 빠진 두 지지
  for (const b of ['day', 'year']) {
    const bp = pillars[b];
    const kong = gongmang(bp.gan, bp.zhi);
    for (const p of list) {
      if (p.key !== b && kong.includes(p.zhi)) add('gongmang', [p.key], `${PILLAR_KO[b]} 기준 ${kong.map(zhiKo).join('·')}`);
    }
  }
  // ── 일간 기준 귀인·록 ──
  const byDay = (id, table) => {
    const t = table[me];
    if (!t) return;
    for (const p of list) if (t.includes(p.zhi)) add(id, [p.key], `일간 ${ganKo(me)}(${me}) 기준`);
  };
  byDay('geonrok', GEONROK);
  byDay('amrok', AMROK);
  byDay('hyeoprok', HYEOPROK);
  byDay('geumyeo', GEUMYEO);
  byDay('taeguk', TAEGUK);
  byDay('cheonbok', CHEONBOK);
  byDay('boksung', BOKSUNG);
  byDay('cheonju', CHEONJU);
  byDay('hakdang', HAKDANG);
  byDay('mungok', MUNGOK);
  byDay('gwangwi', GWANGWI);
  byDay('hongyeom', HONGYEOM);
  byDay('biin', BIIN);
  // 글자 모양 (현침: 甲·辛·卯·午·申)
  for (const p of list) {
    if ('甲辛'.includes(p.gan) || '卯午申'.includes(p.zhi)) add('hyeonchim', [p.key], '뾰족한 글자(甲·辛·卯·午·申)로 봄');
    if (GORAN.includes(p.gan + p.zhi)) add('goran', [p.key], '기둥의 간지로 봄');
  }
  // 월지 기준 천덕·월덕 (천간 또는 지지에 그 글자가 있으면)
  const mz = pillars.month.zhi;
  for (const [id, ch] of [['cheondeok', CHEONDEOK[mz]], ['woldeok', WOLDEOK[SAMHAP(mz)]]]) {
    for (const p of list) if (p.gan === ch || p.zhi === ch) add(id, [p.key], `월지 ${zhiKo(mz)}(${mz}) 기준 ${ch}`);
  }
  const order = SAL_ORDER;
  return out.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

export function gongmang(g, z) {
  const k = (zi(z) - gi(g) + 12) % 12;
  return [ZHI[(k + 10) % 12], ZHI[(k + 11) % 12]];
}
