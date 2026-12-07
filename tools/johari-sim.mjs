// 조하리의 창 모의 실험: 단어마다 실제 성향(T)을 두고, 나와 지인이 잡음과 각자의 후함을 얹어 4단계로 답한다고 흉내 낸다.
// 지인이 아는 나(열린 창+보이지 않는 창) 판정이 실제 성향의 위쪽 절반과 얼마나 맞는지, 각자 평균과 견주는 기준과 단순 기준(지인 절반 이상이 꽤 이상)을 견주고,
// 같은 사람에게 다른 지인 묶음이 답했을 때 판정이 얼마나 그대로인지 본다. 실행: node tools/johari-sim.mjs (모형 가정에 따른 값이라 실제 응답으로 다시 봐야 한다)
const S = await import('../tests/johari/scoring.js');
const I = await import('../tests/johari/items.js');
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const g = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const cut = (z) => (z < -0.8 ? 0 : z < 0.1 ? 1 : z < 0.9 ? 2 : 3);
function sim(npeers, lenSd) {
  const T = {}; I.WORDS.forEach((w) => { T[w.id] = g(); });
  const mkPeer = () => { const L = g() * lenSd; const a = {}; I.WORDS.forEach((w) => { a[w.id] = cut(T[w.id] + 0.8 * g() + L + 0.4); }); return a; };
  const Ls = g() * lenSd; const self = {}; I.WORDS.forEach((w) => { self[w.id] = cut(T[w.id] + 0.8 * g() + Ls + 0.4) + 1; });
  const peers = Array.from({ length: npeers }, mkPeer);
  const peers2 = Array.from({ length: npeers }, mkPeer);
  const s = S.score(self, { peers }); const s2 = S.score(self, { peers: peers2 });
  let hit = 0, rawHit = 0, same = 0;
  I.WORDS.forEach((w) => {
    const truth = T[w.id] > 0;
    const oth = ['open', 'blind'].includes(s.words[w.id].q);
    if (oth === truth) hit++;
    const raw = s.words[w.id].a >= 50; if (raw === truth) rawHit++;
    const o2 = ['open', 'blind'].includes(s2.words[w.id].q); if (o2 === oth) same++;
  });
  return { hit: hit / 40, rawHit: rawHit / 40, same: same / 40, counts: s.counts };
}
for (const lenSd of [0.3, 0.7]) for (const n of [3, 5, 8]) {
  let a = 0, b = 0, c = 0; const q = { open: 0, blind: 0, hidden: 0, unknown: 0 }; const N = 2000;
  for (let i = 0; i < N; i++) { const r = sim(n, lenSd); a += r.hit; b += r.rawHit; c += r.same; Object.keys(q).forEach((k) => { q[k] += r.counts[k]; }); }
  console.log(`후함 차이 ${lenSd}, 지인 ${n}명: 각자 평균 기준 일치 ${(a / N * 100).toFixed(1)}%, 단순 기준 ${(b / N * 100).toFixed(1)}%, 다른 지인 묶음으로 다시 해도 같은 판정 ${(c / N * 100).toFixed(1)}% | 평균 칸 수 ${Object.entries(q).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(', ')}`);
}
