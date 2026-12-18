// 연월명리 — 궁합 보기
// 사주함의 두 사람과 관계(연인·직장 동료·가족·친구)를 골라, 일간의 흐름·십신·여덟 글자의 합충·서로 채워 주는 오행·
// 갈등과 푸는 법·앞으로 다섯 해의 흐름을 관계에 맞춰 풀어 준다.
import { enter, esc, EL_CLASS, openCard, stemCard, branchCard, godCard, elementCard } from './common.js';
import { compute, EL_KO, ganEl, zhiEl, ganKo, zhiKo, PILLAR_KO } from './saju.js';
import { TEN_GOD_INFO, ELEMENTS } from './content.js';
import { match, crossRel, mutual, yearFlow } from './analysis.js';
import { roleOf } from './need-view.js';
import { loadSaved, birthText } from './box.js';
import { aiPanes, mountAi, matchData } from './ai-view.js';
import { J, KINDS, FLOW, GOD_REL, PERSON, POS, POS_G, BRANCH_TIP, CONFLICT, CLASH_FIX, YEAR_TEXT } from './match-content.js';

const pick = document.querySelector('[data-pick]');
const out = document.querySelector('[data-result]');
let saved = [];
let cur = null;

const label = (x) => `${x.name || '이름 없음'} · ${x.gender === 'f' ? '여' : '남'} · ${birthText(x)}`;
const ORDER = ['hour', 'day', 'month', 'year'];
const tile = (ch, isStem, attrs = '') => {
  const el = EL_KO[isStem ? ganEl(ch) : zhiEl(ch)];
  return `<button type="button" class="yw-mini ${EL_CLASS[el]}" ${isStem ? `data-stem="${ch}"` : `data-branch="${ch}"`} ${attrs} aria-label="${isStem ? ganKo(ch) : zhiKo(ch)}">${ch}</button>`;
};
const li = (arr) => arr.map((t) => `<li>${esc(t)}</li>`).join('');
const kindOf = () => { const k = new URLSearchParams(location.search).get('k'); return KINDS.some((x) => x.id === k) ? k : 'love'; };
const kindSeg = (k) => `<fieldset class="yw-kinds"><legend>두 사람의 관계</legend>${KINDS.map((x) => `<label><input type="radio" name="kind" value="${x.id}" ${x.id === k ? 'checked' : ''}><span>${x.name}</span></label>`).join('')}</fieldset>`;
const setQuery = (a, b, k) => history.replaceState(null, '', `?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}&k=${k}`);

function drawPick() {
  if (saved.length < 2) {
    pick.innerHTML = `<div class="yw-panel yw-panel--quiet"><p>궁합은 사주함에 있는 두 사람으로 봐요. 지금 사주함에는 ${saved.length}명이 있어요.</p>
      <p style="margin-top:10px"><a class="yw-btn" href="index.html">사주 보기에서 원국 그리기</a></p></div>`;
    return;
  }
  const q = new URLSearchParams(location.search);
  const a = saved.some((x) => x.id === q.get('a')) ? q.get('a') : saved[0].id;
  const b = saved.some((x) => x.id === q.get('b')) ? q.get('b') : (saved.find((x) => x.id !== a) || {}).id;
  const opts = (sel) => saved.map((x) => `<option value="${esc(x.id)}" ${x.id === sel ? 'selected' : ''}>${esc(label(x))}</option>`).join('');
  pick.innerHTML = `<form class="yw-panel yw-pick" data-form>
      <div class="yw-pick-row">
        <label class="yw-pick-one"><span class="yw-pick-k">첫째 사람</span><select name="a">${opts(a)}</select></label>
        <span class="yw-pick-knot" aria-hidden="true">緣</span>
        <label class="yw-pick-one"><span class="yw-pick-k">둘째 사람</span><select name="b">${opts(b)}</select></label>
      </div>
      ${kindSeg(kindOf())}
      <p class="yw-error" data-error role="alert"></p>
      <button type="submit" class="yw-btn yw-btn--block">궁합 보기</button>
    </form>`;
  const f = pick.querySelector('[data-form]');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (f.a.value === f.b.value) { f.querySelector('[data-error]').textContent = '서로 다른 두 사람을 골라 주세요.'; return; }
    f.querySelector('[data-error]').textContent = '';
    setQuery(f.a.value, f.b.value, f.kind.value);
    show(saved.find((x) => x.id === f.a.value), saved.find((x) => x.id === f.b.value), f.kind.value, true);
  });
  if (q.get('a') && q.get('b') && a !== b) show(saved.find((x) => x.id === a), saved.find((x) => x.id === b), kindOf(), false);
}

function mini(r, name) {
  const p = r.pillars;
  return `<div class="yw-mchart">
    <p class="yw-mchart-name">${esc(name)}</p>
    <div class="yw-mchart-grid">
      ${ORDER.map((k) => `<span class="yw-mchart-k">${PILLAR_KO[k].slice(0, 1)}</span>`).join('')}
      ${ORDER.map((k) => (p[k] ? tile(p[k].gan, true, k === 'day' ? 'data-me' : '') : '<span class="yw-mini yw-mini--empty">?</span>')).join('')}
      ${ORDER.map((k) => (p[k] ? tile(p[k].zhi, false) : '<span class="yw-mini yw-mini--empty">?</span>')).join('')}
    </div>
  </div>`;
}

const FILL_HINT = { 목: '산책이나 새 계획 함께 세우기', 화: '햇볕 아래 함께 움직이고 웃는 시간', 토: '규칙적인 식사와 집에서 보내는 편안한 시간', 금: '함께 정리하고 운동하기', 수: '조용히 깊은 대화를 나누는 밤' };
const fillHint = (els) => [...new Set(els)].map((e) => FILL_HINT[e]).join(', ');

function show(xa, xb, kind, scroll) {
  let A, B;
  try { A = compute(xa); B = compute(xb); } catch (e) { console.error(e); out.innerHTML = '<div class="yw-wrap"><p class="yw-error">계산하지 못했어요. 사주함의 생년월일을 확인해 주세요.</p></div>'; out.hidden = false; return; }
  cur = { xa, xb };
  const an = xa.name || '첫째 분', bn = xb.name || '둘째 분';
  const m = match(A, B, an, bn);
  const ea = ganEl(A.me), eb = ganEl(B.me);
  const kname = KINDS.find((x) => x.id === kind).name;

  // 일간 흐름: 주는 쪽·이끄는 쪽을 앞에 둔다
  const shape = m.relKey === 'same' ? 'same' : /Gen/.test(m.relKey) ? 'gen' : 'ctrl';
  const [p1, p2] = m.relKey === 'bGen' || m.relKey === 'bCtrl' ? [bn, an] : [an, bn];
  const F = FLOW[shape];
  const FK = F[kind];
  const call = (v) => (typeof v === 'function' ? v(p1, p2) : v);
  const word = { same: '비화', gen: '상생', ctrl: '상극' }[shape];
  const arrow = { same: '＝', aGen: '→', bGen: '←', aCtrl: '→', bCtrl: '←' }[m.relKey];

  // 원국 전체로 서로 생해 주는지
  const cr = crossRel(A, B);
  const muA = mutual(B, A, m.nA); // B가 A에게
  const muB = mutual(A, B, m.nB); // A가 B에게
  const muLine = (giver, taker, G, list) => list.map((x) => {
    const need = EL_KO[x.el], from = EL_KO[x.from];
    if (x.kind === 'give') return `<li class="is-good"><b>채워 줌</b> ${esc(J(taker).ege)} 필요한 ${need} 기운을 ${esc(J(giver).i)} ${G.count[x.el]}개나 가졌어요. 곁에 있기만 해도 ${esc(J(taker).i)} 편안해지기 쉬워요.</li>`;
    if (x.kind === 'gen') return `<li class="is-good"><b>생해 줌</b> ${esc(J(giver).i)} 많이 가진 ${from} 기운이 ${esc(J(taker).ege)} 필요한 ${need} 기운을 낳아 줘요(${from}생${need}). 직접 주지 않아도 ${esc(giver)} 곁에서 ${esc(J(taker).i)} 살아나요.</li>`;
    return `<li class="is-hard"><b>눌러 버림</b> ${esc(J(giver).i)} 많이 가진 ${from} 기운이 ${esc(J(taker).ege)} 필요한 ${need} 기운을 눌러요(${from}극${need}). ${esc(giver)}의 기세가 셀 때 ${esc(J(taker).i)} 위축되기 쉬우니 속도를 맞춰 주세요.</li>`;
  }).join('');
  const muHtml = muLine(an, bn, A, muB) + muLine(bn, an, B, muA);

  const maxC = Math.max(...A.count, ...B.count, 1);
  const bars = EL_KO.map((n, i) => `<div class="yw-vs-row">
      <span class="yw-vs-bar yw-vs-bar--l"><i class="${EL_CLASS[n]}" style="width:${(A.count[i] / maxC) * 100}%"></i><b>${A.count[i]}</b></span>
      <button type="button" class="yw-vs-el ${EL_CLASS[n]}" data-el="${n}">${ELEMENTS[n].han}<small>${n}</small></button>
      <span class="yw-vs-bar"><i class="${EL_CLASS[n]}" style="width:${(B.count[i] / maxC) * 100}%"></i><b>${B.count[i]}</b></span>
    </div>`).join('');
  const needChips = (who, n, other, otherName, fills) => `<div class="yw-give">
      <p class="yw-give-who">${esc(J(who).ege)} 필요한 기운</p>
      <p class="yw-give-els">${n.list.map((x) => `<span class="yw-give-el ${EL_CLASS[EL_KO[x.el]]}${fills.includes(EL_KO[x.el]) ? ' is-on' : ''}">${ELEMENTS[EL_KO[x.el]].han} ${EL_KO[x.el]}<small>${esc(otherName)} ${other.count[x.el]}개</small></span>`).join('')}</p>
    </div>`;

  // 여덟 글자 맞대기
  const stemList = cr.stems.length
    ? cr.stems.map((x) => `<li class="is-good"><b>천간합 ${x.a}${x.b}</b> ${esc(an)}의 ${POS_G[x.ka]} ${x.a}(${ganKo(x.a)})와 ${esc(bn)}의 ${POS_G[x.kb]} ${x.b}(${ganKo(x.b)})가 합해요. ${x.ka === 'day' && x.kb === 'day' ? '일간끼리의 합이라 처음부터 강하게 끌려요.' : x.ka === 'day' || x.kb === 'day' ? '한 사람의 중심이 상대의 한 면에 끌리는 모양이에요.' : '겉으로 드러나는 모습끼리 잘 어울려요.'}</li>`).join('')
    : '<li class="is-plain"><b>천간합 없음</b> 겉모습끼리 강하게 끌리는 합은 없어요. 시간을 두고 쌓아 가는 사이예요.</li>';
  const brList = cr.branches.length
    ? cr.branches.slice(0, 10).map((x) => `<li class="${x.good ? 'is-good' : 'is-hard'}"><b>${esc(x.t)} ${x.a}${x.b}</b> ${esc(an)}의 ${POS[x.ka]} · ${esc(bn)}의 ${POS[x.kb]}. ${esc(x.text)} ${x.ka === 'day' || x.kb === 'day' ? esc(BRANCH_TIP[kind][x.good ? 'good' : 'bad']) : ''}</li>`).join('')
    : '<li class="is-plain"><b>지지 합충 없음</b> 크게 당기거나 부딪히는 자리가 없는 무난한 사이예요.</li>';

  // 갈등과 푸는 법
  const clashTypes = [...new Set(cr.branches.filter((x) => !x.good && (x.ka === 'day' || x.kb === 'day' || x.ka === 'month' || x.kb === 'month')).map((x) => x.t))];
  const conflicts = [...CONFLICT[shape](p1, p2), ...clashTypes.filter((t) => CLASH_FIX[t]).map((t) => ({ ...CLASH_FIX[t], tag: t }))];

  // 앞으로 다섯 해
  const yf = yearFlow(A, B, new Date().getFullYear(), 5);
  const yRow = (x) => {
    const lines = [];
    x.a.forEach((r) => lines.push(`${esc(an)} 일지와 ${r.t}: ${YEAR_TEXT[r.t]}`));
    x.b.forEach((r) => lines.push(`${esc(bn)} 일지와 ${r.t}: ${YEAR_TEXT[r.t]}`));
    if (!lines.length) lines.push('두 사람의 일지와 크게 부딪히거나 묶이는 것이 없는 무난한 해예요.');
    return `<li><div class="yw-yr-head"><b>${x.y}</b><span>${tile(x.g, true)}${tile(x.z, false)}</span></div>
      <div class="yw-yr-body"><p class="yw-yr-gods">${esc(an)}에게 ${esc(x.ga)} · ${esc(bn)}에게 ${esc(x.gb)}의 해</p>${lines.map((t) => `<p>${t}</p>`).join('')}</div></li>`;
  };

  // 서로 대하는 법
  const ga = TEN_GOD_INFO[m.godAB], gb = TEN_GOD_INFO[m.godBA];
  const PA = PERSON[ea], PB = PERSON[eb];
  const treat = (from, to, P, extra) => `<div class="yw-treat">
      <h3>${esc(J(from).i)} ${esc(J(to).eul)} 대할 때</h3>
      <p class="yw-treat-style">${esc(to)} 님의 일간은 ${P.el} 기운. ${esc(P.style)}</p>
      <ul>${li([...extra, ...P.treat])}</ul>
      <p class="yw-treat-hurt"><b>상처가 되는 것</b> ${esc(P.hurt)}</p>
    </div>`;
  const abList = call(FK.ab), baList = call(FK.ba);
  const [abFor, baFor] = p1 === an ? [abList, baList] : [baList, abList];
  const fills = [...new Set([...m.fillA, ...m.fillB])];

  out.innerHTML = `<div class="yw-wrap">
    <div class="yw-pair">${mini(A, an)}<span class="yw-pair-knot" aria-hidden="true">緣</span>${mini(B, bn)}</div>
    <form class="yw-kind-bar" data-kind>${kindSeg(kind)}</form>

    ${aiPanes(`<section class="yw-block" aria-labelledby="m1">
      <div class="yw-block-head"><h2 id="m1">두 일간의 만남</h2><p>${esc(kname)} 사이로 읽었어요. 위에서 관계를 바꾸면 풀이도 바뀌어요.</p></div>
      <div class="yw-panel yw-meet">
        <div class="yw-meet-row">
          ${tile(A.me, true, 'data-p="day"')}
          <span class="yw-meet-rel"><b>${word}</b><i>${arrow}</i>${m.ganHap ? '<em>천간합</em>' : ''}</span>
          ${tile(B.me, true, 'data-p="day"')}
        </div>
        <p class="yw-meet-names"><span>${esc(an)} · ${EL_KO[ea]}</span><span>${esc(bn)} · ${EL_KO[eb]}</span></p>
        <h3 class="yw-meet-head">${esc(call(F.head))}</h3>
        <p>${esc(F.core(p1, p2))}</p>
        <ul class="yw-meet-gods">
          <li><button type="button" class="yw-link" data-god="${esc(m.godAB)}">${esc(m.godAB)}</button> ${esc(GOD_REL[ga.group][kind](an, bn))} <small>(${esc(roleOf(ea, eb).what)})</small></li>
          <li><button type="button" class="yw-link" data-god="${esc(m.godBA)}">${esc(m.godBA)}</button> ${esc(GOD_REL[gb.group][kind](bn, an))} <small>(${esc(roleOf(eb, ea).what)})</small></li>
        </ul>
      </div>
    </section>

    <section class="yw-block" aria-labelledby="m2">
      <div class="yw-block-head"><h2 id="m2">이 조합에 필요한 것 · 피해야 할 것</h2></div>
      <div class="yw-sum">
        <div class="yw-sum-col is-good"><h3>필요한 것</h3><ul>${li(call(FK.need))}${fills.length ? `<li>서로 채워 주는 기운(${fills.join('·')})을 살리는 시간: ${esc(fillHint(fills))}</li>` : ''}</ul></div>
        <div class="yw-sum-col is-hard"><h3>피해야 할 것</h3><ul>${li(call(FK.avoid))}${clashTypes.filter((t) => CLASH_FIX[t]).map((t) => `<li>${esc(t)}의 자리가 있어요. ${esc(CLASH_FIX[t].when)}</li>`).join('')}</ul></div>
      </div>
    </section>

    <section class="yw-block" aria-labelledby="m3">
      <div class="yw-block-head"><h2 id="m3">서로를 어떻게 생각하고 대하면 좋을까</h2><p>일간의 흐름과 상대 일간의 오행으로 풀었어요.</p></div>
      <div class="yw-treats">${treat(an, bn, PB, abFor)}${treat(bn, an, PA, baFor)}</div>
    </section>

    <section class="yw-block" aria-labelledby="m4">
      <div class="yw-block-head"><h2 id="m4">서로 생해 주는 기운</h2><p>원국 전체의 오행으로, 내게 필요한 기운을 상대가 채워 주거나 낳아 주는지(생), 오히려 누르는지(극) 봤어요.</p></div>
      <div class="yw-panel">
        <div class="yw-vs-head"><span>${esc(an)}</span><span></span><span>${esc(bn)}</span></div>
        ${bars}
      </div>
      <div class="yw-gives">${needChips(an, m.nA, B, bn, m.fillA)}${needChips(bn, m.nB, A, an, m.fillB)}</div>
      <ul class="yw-rel" style="margin-top:12px">${muHtml || '<li class="is-plain"><b>직접 채워 주는 흐름은 적어요</b> 각자 필요한 기운을 생활 속에서 스스로 채우면 관계가 한결 편해져요.</li>'}</ul>
    </section>

    <section class="yw-block" aria-labelledby="m5">
      <div class="yw-block-head"><h2 id="m5">여덟 글자 맞대 보기</h2><p>두 사람의 천간끼리, 지지끼리 모두 견줘 합과 충을 찾았어요. 일지·월지에 걸린 것일수록 크게 느껴져요.</p></div>
      <div class="yw-panel">
        <p class="yw-rel-k">천간</p><ul class="yw-rel">${stemList}</ul>
        <p class="yw-rel-k">지지</p><ul class="yw-rel">${brList}</ul>
      </div>
    </section>

    <section class="yw-block" aria-labelledby="m6">
      <div class="yw-block-head"><h2 id="m6">갈등이 생기기 쉬운 순간과 푸는 법</h2></div>
      <ul class="yw-conf">${conflicts.map((c) => `<li><p class="yw-conf-when"><b>이럴 때</b>${c.tag ? ` <em>${esc(c.tag)}</em>` : ''} ${esc(c.when)}</p><p class="yw-conf-fix"><b>이렇게 풀어요</b> ${esc(c.fix)}</p></li>`).join('')}</ul>
    </section>

    <section class="yw-block" aria-labelledby="m7">
      <div class="yw-block-head"><h2 id="m7">앞으로 다섯 해의 흐름</h2><p>해마다 들어오는 기운이 두 사람의 일지(가까운 관계의 자리)와 맺는 관계예요. 그해 입춘부터 바뀌어요.</p></div>
      <ul class="yw-yrs">${yf.map(yRow).join('')}</ul>
    </section>

    <section class="yw-block" aria-labelledby="m8">
      <div class="yw-block-head"><h2 id="m8">한눈에 정리</h2></div>
      <div class="yw-sum">
        <div class="yw-sum-col is-good"><h3>잘 맞는 점</h3><ul>${li(m.good) || '<li>두드러지게 당기는 점은 적어요. 함께 쌓아 가는 시간이 인연을 만들어요.</li>'}</ul></div>
        <div class="yw-sum-col is-hard"><h3>조심할 점</h3><ul>${li(m.care) || '<li>크게 부딪히는 자리는 보이지 않아요.</li>'}</ul></div>
      </div>
    </section>`)}

    <div class="yw-again"><a class="yw-btn yw-btn--line" href="index.html?open=${encodeURIComponent(xa.id)}">${esc(an)} 원국 보기</a><a class="yw-btn yw-btn--line" href="index.html?open=${encodeURIComponent(xb.id)}">${esc(bn)} 원국 보기</a></div>
  </div>`;
  out.hidden = false;
  mountAi(out, { kind: 'match', data: matchData(A, B, an, bn, kind) });
  out.querySelector('[data-kind]').addEventListener('change', (e) => {
    const k = e.target.value;
    setQuery(xa.id, xb.id, k);
    const pf = pick.querySelector('[data-form]');
    if (pf) pf.kind.value = k;
    const y = window.scrollY;
    show(xa, xb, k, false);
    window.scrollTo(0, y);
  });
  if (scroll) out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

out.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || !cur) return;
  if (b.dataset.stem) return openCard(stemCard(b.dataset.stem, b.dataset.p ? '일간' : null));
  if (b.dataset.branch) return openCard(branchCard(b.dataset.branch, null));
  if (b.dataset.god) return openCard(godCard(b.dataset.god));
  if (b.dataset.el) return openCard(elementCard(b.dataset.el));
});

enter('match.html').then(async (st) => {
  if (!st) return;
  pick.innerHTML = '<p class="yw-empty">사주함을 불러오는 중이에요</p>';
  saved = (await loadSaved()).list;
  drawPick();
});
