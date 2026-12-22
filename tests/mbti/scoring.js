// AZIT : Star&Moon — AZIT MBTI 세부유형 검사 채점
import { ALL_ITEMS, AXES, AXIS_ORDER, FACETS, FACET_ORDER, EXTRAS, EXTRA_ORDER } from './items.js';

// 점수는 0~100(문항 평균을 옮긴 값). 0은 lo 글자, 100은 hi 글자 쪽이고, 50을 넘는지로 글자를 정한다.
// 집단 규준이 아니라 응답 척도에 묶은 기준점이다.
// 꼭 50이면 I, N, F, P로 둔다(이때는 언제나 '경계'로 함께 알려 준다).
const TIE = { ei: 'I', sn: 'N', tf: 'F', jp: 'P', at: 'T', ao: 'O', hc: 'H' };
// 경계 폭: 같은 사람이 다시 해도 점수는 문항 잡음만큼 움직인다(25/√문항 수: 20문항 약 6점, 6문항 약 10점)
export const NEAR_AXIS = 6;
export const NEAR_EXTRA = 9;
// 세부 특성은 4문항뿐이라 '어느 쪽에 가까운지'만 나눈다. 가운데 38~62는 '두 모습이 함께'
export const FACET_HI = 62;
export const FACET_LO = 38;

// 응답 점검 기준: 아래 두 값은 시뮬레이션으로 정했다(응답 방식마다 5천 명).
//  SPREAD_LIMIT 1.0: 같은 세부 특성 문항끼리의 흩어짐(역문항을 돌린 뒤 표준편차의 평균). 일관된 응답 0%, 무작위 98%, 반쯤 무작위 48% 걸림.
//  ACQ_LIMIT 1.2: 양쪽 글자 문항에 함께 "그렇다"를 고르는 정도. 일관된 응답과 무작위는 걸리지 않고, 내용과 상관없이 크게 기운 응답은 모두 걸림.
export const SPREAD_LIMIT = 1;
export const ACQ_LIMIT = 1.2;

const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const sdOf = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const to100 = (m) => Math.round(((m - 1) / 4) * 100);
const r2 = (x) => Math.round(x * 100) / 100;
const letterOf = (k, def, v) => (v > 50 ? def.hi : v < 50 ? def.lo : TIE[k]);

export function score(answers, meta = {}) {
  const raw = (it) => Number(answers[it.id]);
  const val = (it) => (it.r ? 6 - raw(it) : raw(it));
  const spreads = [];
  const acqs = [];
  const watch = (its) => {
    spreads.push(sdOf(its.map(val)));
    acqs.push(mean(its.filter((it) => !it.r).map(val)) - mean(its.filter((it) => it.r).map(val)));
  };

  const facets = {};
  FACET_ORDER.forEach((f) => {
    const its = ALL_ITEMS.filter((it) => it.facet === f);
    watch(its);
    const v = to100(mean(its.map(val)));
    const ax = AXES[FACETS[f].axis];
    facets[f] = { score: v, lean: v >= FACET_HI ? ax.hi : v <= FACET_LO ? ax.lo : 'mid' };
  });
  const axes = {};
  AXIS_ORDER.forEach((a) => {
    const v = to100(mean(ALL_ITEMS.filter((it) => it.axis === a).map(val)));
    axes[a] = { score: v, letter: letterOf(a, AXES[a], v), near: Math.abs(v - 50) < NEAR_AXIS };
  });
  const extras = {};
  EXTRA_ORDER.forEach((x) => {
    const its = ALL_ITEMS.filter((it) => it.extra === x);
    watch(its);
    const v = to100(mean(its.map(val)));
    extras[x] = { score: v, letter: letterOf(x, EXTRAS[x], v), near: Math.abs(v - 50) < NEAR_EXTRA };
  });

  const type = AXIS_ORDER.map((a) => axes[a].letter).join('');
  const rawAll = ALL_ITEMS.map(raw);
  const durationSec = Number(meta.durationSec || 0);
  return {
    type,
    type32: `${type}-${extras.at.letter}`,
    type64: `${type}-${extras.ao.letter}-${extras.hc.letter}`,
    axes,
    facets,
    extras,
    check: {
      rawMean: r2(mean(rawAll)),
      sd: r2(sdOf(rawAll)),
      spread: r2(mean(spreads)),
      acq: r2(mean(acqs)),
      extremeRatio: r2(rawAll.filter((v) => v === 1 || v === 5).length / rawAll.length),
      fast: durationSec > 0 && durationSec < ALL_ITEMS.length * 1.6,
    },
  };
}
