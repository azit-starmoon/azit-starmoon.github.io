// 연월명리 — 궁합 보기
// 사주함에 넣어 둔 두 사람을 골라 일간의 관계, 서로 채워 주는 기운, 일지·연지의 합충을 함께 읽는다.
import { enter, esc, EL_CLASS, openCard, stemCard, branchCard, godCard, elementCard } from './common.js';
import { compute, EL_KO, ganEl, zhiEl, ganKo, zhiKo, PILLAR_KO } from './saju.js';
import { TEN_GOD_INFO, ELEMENTS } from './content.js';
import { match } from './analysis.js';
import { roleOf } from './need-view.js';
import { loadSaved, birthText } from './box.js';

const pick = document.querySelector('[data-pick]');
const out = document.querySelector('[data-result]');
let saved = [];
let cur = null; // { A, B, an, bn }

const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };
const label = (x) => `${x.name || '이름 없음'} · ${x.gender === 'f' ? '여' : '남'} · ${birthText(x)}`;
const ORDER = ['hour', 'day', 'month', 'year'];
const tile = (ch, isStem, attrs = '') => {
  const el = EL_KO[isStem ? ganEl(ch) : zhiEl(ch)];
  return `<button type="button" class="yw-mini ${EL_CLASS[el]}" ${isStem ? `data-stem="${ch}"` : `data-branch="${ch}"`} ${attrs} aria-label="${isStem ? ganKo(ch) : zhiKo(ch)}">${ch}</button>`;
};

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
      <p class="yw-error" data-error role="alert"></p>
      <button type="submit" class="yw-btn yw-btn--block">궁합 보기</button>
    </form>`;
  const f = pick.querySelector('[data-form]');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (f.a.value === f.b.value) { f.querySelector('[data-error]').textContent = '서로 다른 두 사람을 골라 주세요.'; return; }
    f.querySelector('[data-error]').textContent = '';
    history.replaceState(null, '', `?a=${encodeURIComponent(f.a.value)}&b=${encodeURIComponent(f.b.value)}`);
    show(saved.find((x) => x.id === f.a.value), saved.find((x) => x.id === f.b.value), true);
  });
  if (q.get('a') && q.get('b') && a !== b) show(saved.find((x) => x.id === a), saved.find((x) => x.id === b), false);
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

function show(xa, xb, scroll) {
  let A, B;
  try { A = compute(xa); B = compute(xb); } catch (e) { console.error(e); out.innerHTML = '<div class="yw-wrap"><p class="yw-error">계산하지 못했어요. 사주함의 생년월일을 확인해 주세요.</p></div>'; out.hidden = false; return; }
  const an = xa.name || '첫째 분', bn = xb.name || '둘째 분';
  cur = { A, B };
  const m = match(A, B, an, bn);
  const ea = ganEl(A.me), eb = ganEl(B.me);
  const word = { same: '비화', aGen: '상생', bGen: '상생', aCtrl: '상극', bCtrl: '상극' }[m.relKey];
  const arrow = { same: '＝', aGen: '→', bGen: '←', aCtrl: '→', bCtrl: '←' }[m.relKey];

  // 오행 견주기 (가운데에서 양쪽으로)
  const maxC = Math.max(...A.count, ...B.count, 1);
  const bars = EL_KO.map((n, i) => `<div class="yw-vs-row">
      <span class="yw-vs-bar yw-vs-bar--l"><i class="${EL_CLASS[n]}" style="width:${(A.count[i] / maxC) * 100}%"></i><b>${A.count[i]}</b></span>
      <button type="button" class="yw-vs-el ${EL_CLASS[n]}" data-el="${n}">${ELEMENTS[n].han}<small>${n}</small></button>
      <span class="yw-vs-bar"><i class="${EL_CLASS[n]}" style="width:${(B.count[i] / maxC) * 100}%"></i><b>${B.count[i]}</b></span>
    </div>`).join('');

  const needLine = (who, n, other, otherName, fills) => `<div class="yw-give">
      <p class="yw-give-who">${esc(who)}에게 필요한 기운</p>
      <p class="yw-give-els">${n.list.map((x) => `<span class="yw-give-el ${EL_CLASS[EL_KO[x.el]]}${fills.includes(EL_KO[x.el]) ? ' is-on' : ''}">${ELEMENTS[EL_KO[x.el]].han} ${EL_KO[x.el]}<small>${esc(otherName)} ${other.count[x.el]}개</small></span>`).join('')}</p>
      <p class="yw-give-say">${fills.length ? `${esc(otherName)} 곁에 있으면 ${fills.join('·')} 기운을 자연스럽게 얻어요.` : `${esc(otherName)}에게서 넉넉히 얻기는 어려워요. 스스로 채우는 습관이 필요해요.`}</p>
    </div>`;

  const rel = (list, place) => (list.length
    ? list.map((x) => `<li class="${x.good ? 'is-good' : 'is-hard'}"><b>${esc(x.t)}</b> ${esc(x.text)}</li>`).join('')
    : `<li class="is-plain"><b>특별한 합충 없음</b> ${place}끼리 서로 크게 당기거나 부딪히지 않는 무난한 사이예요.</li>`);

  const ga = TEN_GOD_INFO[m.godAB], gb = TEN_GOD_INFO[m.godBA];
  out.innerHTML = `<div class="yw-wrap">
    <div class="yw-pair">${mini(A, an)}<span class="yw-pair-knot" aria-hidden="true">緣</span>${mini(B, bn)}</div>

    <section class="yw-block" aria-labelledby="m1">
      <div class="yw-block-head"><h2 id="m1">두 일간의 만남</h2><p>사주의 주인끼리 어떤 오행 관계인지가 궁합의 바탕이에요.</p></div>
      <div class="yw-panel yw-meet">
        <div class="yw-meet-row">
          ${tile(A.me, true, 'data-p="day"')}
          <span class="yw-meet-rel"><b>${word}</b><i>${arrow}</i>${m.ganHap ? '<em>천간합</em>' : ''}</span>
          ${tile(B.me, true, 'data-p="day"')}
        </div>
        <p class="yw-meet-names"><span>${esc(an)} · ${EL_KO[ea]}</span><span>${esc(bn)} · ${EL_KO[eb]}</span></p>
        <p>${esc(m.rel)}</p>
        <ul class="yw-meet-gods">
          <li><button type="button" class="yw-link" data-god="${esc(m.godAB)}">${esc(m.godAB)}</button> ${esc(an)}에게 ${esc(jo(bn, '은', '는'))} ${esc(ga.group)}의 기운(${esc(roleOf(ea, eb).what)})이에요. ${esc(ga.key)}의 모습으로 다가와요.</li>
          <li><button type="button" class="yw-link" data-god="${esc(m.godBA)}">${esc(m.godBA)}</button> ${esc(bn)}에게 ${esc(jo(an, '은', '는'))} ${esc(gb.group)}의 기운(${esc(roleOf(eb, ea).what)})이에요. ${esc(gb.key)}의 모습으로 다가와요.</li>
        </ul>
      </div>
    </section>

    <section class="yw-block" aria-labelledby="m2">
      <div class="yw-block-head"><h2 id="m2">서로 채워 주는 기운</h2><p>내게 필요한 오행을 상대가 넉넉히(2개 이상) 가졌는지 봤어요.</p></div>
      <div class="yw-panel">
        <div class="yw-vs-head"><span>${esc(an)}</span><span></span><span>${esc(bn)}</span></div>
        ${bars}
      </div>
      <div class="yw-gives">${needLine(an, m.nA, B, bn, m.fillA)}${needLine(bn, m.nB, A, an, m.fillB)}</div>
    </section>

    <section class="yw-block" aria-labelledby="m3">
      <div class="yw-block-head"><h2 id="m3">배우자 자리와 띠</h2><p>일지는 가장 가까운 사람의 자리, 연지는 띠와 집안의 결이에요.</p></div>
      <div class="yw-panel">
        <p class="yw-rel-k">일지 ${A.pillars.day.zhi}(${zhiKo(A.pillars.day.zhi)}) · ${B.pillars.day.zhi}(${zhiKo(B.pillars.day.zhi)})</p>
        <ul class="yw-rel">${rel(m.day, '일지')}</ul>
        <p class="yw-rel-k">연지 ${A.pillars.year.zhi}(${zhiKo(A.pillars.year.zhi)}) · ${B.pillars.year.zhi}(${zhiKo(B.pillars.year.zhi)})</p>
        <ul class="yw-rel">${rel(m.year, '연지')}</ul>
      </div>
    </section>

    <section class="yw-block" aria-labelledby="m4">
      <div class="yw-block-head"><h2 id="m4">한눈에 정리</h2></div>
      <div class="yw-sum">
        <div class="yw-sum-col is-good"><h3>잘 맞는 점</h3><ul>${m.good.map((t) => `<li>${esc(t)}</li>`).join('') || '<li>두드러지게 당기는 점은 적어요. 함께 쌓아 가는 시간이 인연을 만들어요.</li>'}</ul></div>
        <div class="yw-sum-col is-hard"><h3>조심할 점</h3><ul>${m.care.map((t) => `<li>${esc(t)}</li>`).join('') || '<li>크게 부딪히는 자리는 보이지 않아요.</li>'}</ul></div>
      </div>
    </section>

    <div class="yw-again"><a class="yw-btn yw-btn--line" href="index.html?open=${encodeURIComponent(xa.id)}">${esc(an)} 원국 보기</a><a class="yw-btn yw-btn--line" href="index.html?open=${encodeURIComponent(xb.id)}">${esc(bn)} 원국 보기</a></div>
  </div>`;
  out.hidden = false;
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
