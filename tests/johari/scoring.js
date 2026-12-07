// AZIT : Star&Moon — 조하리의 창 채점
// 내담자 답(1~4)과 지인 답(0~3, 사람마다 40단어)을 합쳐 단어마다 네 칸 중 하나로 나눈다.
// 채점은 링크를 만든 상담사의 기기에서만 한다(links.js). 지인 한 사람씩의 답은 결과에 남기지 않고, 단어마다 합친 값만 남긴다.
//
// 사람마다 점수를 후하게 주는 정도가 달라서(누구는 대부분 '꽤', 누구는 대부분 '조금'), 각자 매긴 점수를 그 사람의 40단어 평균과 견줘 읽는다.
//   - 내가 아는 나: 나는 '꽤' 이상이고, 내 평균 이상인 단어
//   - 지인이 아는 나: 지인 절반 이상이 '꽤' 이상이고, 지인들이 각자의 평균보다 높게 본 단어(평균과의 차이를 지인끼리 평균 낸 값이 0 이상)
//   열린 창 = 둘 다, 보이지 않는 창 = 지인만, 숨겨진 창 = 나만, 미지의 창 = 둘 다 아님.
// 차이: (지인이 각자 평균보다 높게 본 정도) - (내가 내 평균보다 높게 본 정도). 0.75 이상이면 '지인이 더 높게 본 단어'.
//   0.75는 4단계에서 한 칸 가까운 차이다(제 기준, 응답이 쌓이면 다시 본다).
// 엇갈림: 지인 3명 이상에서 지인 점수의 표준편차가 1.0 이상인 단어(한 사람은 '아주', 다른 사람은 '전혀'에 가까움).
import { WORDS, AREA_ORDER } from './items.js';

export const MIN_PEERS = 3;
export const GAP = 0.75;
export const SPLIT = 1.0;
export const FLAT_SD = 0.35; // 40단어에 거의 같은 답

const r2 = (v) => Math.round(v * 100) / 100;
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length); };
const to100 = (v) => Math.round((v / 3) * 100);

// 지인 답 한 사람 분: 40단어 모두 0~3이어야 쓴다
export function cleanPeer(raw) {
  const a = raw && raw.answers ? raw.answers : raw;
  if (!a || typeof a !== 'object') return null;
  const out = {};
  for (const w of WORDS) {
    const v = a[w.id];
    if (![0, 1, 2, 3].includes(v)) return null;
    out[w.id] = v;
  }
  return out;
}

export function score(answers = {}, meta = {}) {
  const self = {};
  WORDS.forEach((w) => { const v = Number(answers[w.id]); self[w.id] = Number.isFinite(v) ? Math.max(0, Math.min(3, v - 1)) : 0; });
  const peers = (meta.peers || []).map(cleanPeer).filter(Boolean);
  const n = peers.length;
  const selfVals = WORDS.map((w) => self[w.id]);
  const selfMean = mean(selfVals);
  const peerMeans = peers.map((p) => mean(WORDS.map((w) => p[w.id])));

  const words = {};
  const quad = { open: [], blind: [], hidden: [], unknown: [] };
  WORDS.forEach((w) => {
    const s = self[w.id];
    const sDev = s - selfMean;
    const vals = peers.map((p) => p[w.id]);
    const m = mean(vals);
    const pDev = mean(peers.map((p, i) => p[w.id] - peerMeans[i]));
    const agree = n ? vals.filter((v) => v >= 2).length / n : 0;
    const c = [0, 1, 2, 3].map((k) => vals.filter((v) => v === k).length);
    const selfHi = s >= 2 && sDev >= 0;
    const othHi = n > 0 && agree >= 0.5 && pDev >= 0;
    const q = selfHi && othHi ? 'open' : othHi ? 'blind' : selfHi ? 'hidden' : 'unknown';
    words[w.id] = { s, m: r2(m), g: r2(pDev - sDev), a: Math.round(agree * 100), sd: r2(sd(vals)), c, q };
    quad[q].push(w.id);
  });

  // 칸 안의 차례: 그 칸을 가장 잘 보여 주는 단어부터
  const W = words;
  const key = {
    open: (id) => W[id].s + W[id].m,
    blind: (id) => W[id].g * 2 + W[id].m,
    hidden: (id) => -W[id].g * 2 + W[id].s,
    unknown: (id) => -(W[id].s + W[id].m),
  };
  Object.keys(quad).forEach((q) => quad[q].sort((a, b) => key[q](b) - key[q](a)));

  const ids = WORDS.map((w) => w.id);
  const up = ids.filter((id) => n && W[id].g >= GAP).sort((a, b) => W[b].g - W[a].g).slice(0, 6);
  const down = ids.filter((id) => n && W[id].g <= -GAP).sort((a, b) => W[a].g - W[b].g).slice(0, 6);
  const split = ids.filter((id) => n >= MIN_PEERS && W[id].sd >= SPLIT).sort((a, b) => W[b].sd - W[a].sd).slice(0, 6);

  const areas = {};
  AREA_ORDER.forEach((a) => {
    const list = WORDS.filter((w) => w.area === a).map((w) => w.id);
    areas[a] = {
      self: to100(mean(list.map((id) => W[id].s))),
      peer: n ? to100(mean(list.map((id) => W[id].m))) : 0,
      open: list.filter((id) => W[id].q === 'open').length,
    };
  });

  // 열린 정도: 지인이 아는 나 가운데 나도 아는 비율, 내가 아는 나 가운데 지인도 아는 비율
  const othKnown = quad.open.length + quad.blind.length;
  const selfKnown = quad.open.length + quad.hidden.length;
  // 나와 지인이 단어마다 같은 쪽으로 보는 정도: 두 사람 평균에서 뺀 값끼리의 상관(-1~1)
  let fit = 0;
  if (n) {
    const xs = ids.map((id) => self[id] - selfMean);
    const ys = ids.map((id) => mean(peers.map((p, i) => p[id] - peerMeans[i])));
    const sx = Math.sqrt(xs.reduce((s, x) => s + x * x, 0));
    const sy = Math.sqrt(ys.reduce((s, y) => s + y * y, 0));
    fit = sx && sy ? r2(xs.reduce((s, x, i) => s + x * ys[i], 0) / (sx * sy)) : 0;
  }

  const durationSec = Number(meta.durationSec) || 0;
  return {
    n,
    ready: n >= MIN_PEERS,
    words,
    quad,
    counts: { open: quad.open.length, blind: quad.blind.length, hidden: quad.hidden.length, unknown: quad.unknown.length },
    up, down, split,
    areas,
    seenShare: othKnown ? Math.round((quad.open.length / othKnown) * 100) : 0,
    sharedShare: selfKnown ? Math.round((quad.open.length / selfKnown) * 100) : 0,
    fit,
    check: {
      selfMean: r2(selfMean + 1),
      selfSd: r2(sd(selfVals)),
      selfFlat: sd(selfVals) < FLAT_SD,
      peerMean: n ? r2(mean(peerMeans) + 1) : 0,
      peerFlat: peerMeans.length ? peers.filter((p) => sd(WORDS.map((w) => p[w.id])) < FLAT_SD).length : 0,
      fast: durationSec > 0 && durationSec < 60,
    },
  };
}
