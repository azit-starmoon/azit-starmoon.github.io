// AZIT : Star&Moon — AZIT MBTI 세부유형 검사 결과지
// 읽는 순서: 표지(그림·네 글자·한 줄) → 한눈에 보기 → 나는 이런 OOOO예요 → 덧붙는 세 가지 → 관계와 일 → 연습 → 세부 특성 20가지 → 상담 메모 → 점수와 근거(접힘) → 위로 카드
import { esc, fmtDate, resultCode } from '../../assets/js/ui.js';
import { wireToc } from '../../assets/js/toc.js';
import { starGlyph } from '../../assets/js/charts.js';
import { ALL_ITEMS, AXES, AXIS_ORDER, LETTER, FACETS, FACET_ORDER, EXTRAS, EXTRA_ORDER } from './items.js';
import { SPREAD_LIMIT, ACQ_LIMIT } from './scoring.js';
import { TYPES, LETTER_TEXT, FACET_TEXT, EXTRA_TEXT, MIX, COUNSEL_AXIS, COUNSEL_GENERAL, CLOSING } from './content.js';
import { typeScene, poleRow, SCENE_KEY } from './chart.js';

// 유형 끝 글자는 늘 J(제이)나 P(피)라 받침이 없다: '예요', '라도', '로'가 그대로 맞다.
const sideOf = (def, letter) => (letter === def.hi ? 'hi' : 'lo');
const other = (def, letter) => (letter === def.hi ? def.lo : def.hi);
const extraName = (x, letter) => (letter === EXTRAS[x].hi ? EXTRAS[x].hiName : EXTRAS[x].loName);
// 글자 쪽으로 기운 정도: 50~100
const pull = (v) => Math.round(50 + Math.abs(v - 50));

function section(id, title, lead, body, cls = '') {
  return `<section class="rsec ${cls}" id="r-${id}" aria-labelledby="r-${id}-t">
    <h2 class="rsec-title" id="r-${id}-t">${esc(title)}</h2>
    ${lead ? `<p class="rsec-lead">${lead}</p>` : ''}
    ${body}
  </section>`;
}

const axisRow = (s, a) => {
  const def = AXES[a];
  const r = s.axes[a];
  return poleRow({ lo: `${def.lo} ${LETTER[def.lo]}`, hi: `${def.hi} ${LETTER[def.hi]}`, v: r.score, side: sideOf(def, r.letter), label: `${def.name}: ${LETTER[r.letter]} 쪽 ${pull(r.score)}` });
};

export function renderReport(el, rec, ctx = {}) {
  const s = rec.scores;
  const name = rec.name || '검사자';
  const showCounsel = !ctx.shared;
  const T = TYPES[s.type];
  const C = s.check;
  const careful = C.spread >= SPREAD_LIMIT || Math.abs(C.acq) >= ACQ_LIMIT || C.sd < 0.5;
  const nearAxes = AXIS_ORDER.filter((a) => s.axes[a].near);
  const nearExtras = EXTRA_ORDER.filter((x) => s.extras[x].near);
  const strongest = [...AXIS_ORDER].sort((a, b) => Math.abs(s.axes[b].score - 50) - Math.abs(s.axes[a].score - 50))[0];

  // 네 글자와 다른 쪽으로 기운 세부 특성(나만의 결)과, 네 글자다운 모습이 뚜렷한 세부 특성
  const byPull = [...FACET_ORDER].sort((a, b) => Math.abs(s.facets[b].score - 50) - Math.abs(s.facets[a].score - 50));
  const own = byPull.filter((f) => s.facets[f].lean !== 'mid' && s.facets[f].lean !== s.axes[FACETS[f].axis].letter);
  const typical = byPull.filter((f) => s.facets[f].lean === s.axes[FACETS[f].axis].letter);

  // ── 표지 ─────────────────────────────────────
  const chips = `<ul class="mb-chips">${EXTRA_ORDER.map((x) => `<li>${esc(extraName(x, s.extras[x].letter))}<b>${s.extras[x].letter}</b></li>`).join('')}</ul>`;
  const cover = `<header class="sky cover">
    <div class="col">
      <div class="cover-top"><span class="doc">AZIT MBTI 세부유형 검사 결과지</span><span class="cover-when">${esc(fmtDate(rec.createdAt))}${ctx.rid ? `<br>결과 코드 ${esc(resultCode(ctx.rid))}` : ''}</span></div>
      <div class="cover-hero cover-hero--art">
        <figure class="cover-art">
          <div class="cover-art-frame">${typeScene(s.type, { alt: `${s.type} 풍경: ${[...s.type].map((l) => SCENE_KEY[l]).join(', ')}` })}</div>
          <figcaption>
            <p class="cover-name"><strong>${esc(name)}</strong> 님은</p>
            <h1 class="cover-type mb-type">${esc(s.type)}</h1>
            <p class="mb-nick">${esc(T.name)}</p>
            <p class="cover-tagline">${esc(T.tag)}</p>
          </figcaption>
        </figure>
        <div class="cover-figure cover-figure--side mb-side">${AXIS_ORDER.map((a) => axisRow(s, a)).join('')}</div>
      </div>
      <dl class="cover-facts">
        <div><dt>32유형으로는</dt><dd>${esc(s.type32)}<small>${esc(extraName('at', s.extras.at.letter))}</small></dd></div>
        <div><dt>64유형으로는</dt><dd>${esc(s.type64)}<small>${esc(extraName('ao', s.extras.ao.letter))}, ${esc(extraName('hc', s.extras.hc.letter))}</small></dd></div>
        <div><dt>가장 뚜렷한 글자</dt><dd>${s.axes[strongest].letter}<small>${LETTER[s.axes[strongest].letter]}</small></dd></div>
      </dl>
    </div>
  </header>`;

  const tocItems = [
    ['summary', '한눈에 보기'],
    ['mine', '나만의 결'],
    ['extra', '마음·결정·표현'],
    ['relwork', '관계와 일'],
    ['practice', '작은 연습'],
    ['facets', '세부 특성'],
    ...(showCounsel ? [['counsel', '상담 메모']] : []),
    ['axes', '네 지표 점수'],
    ['check', '응답 점검'],
  ];
  const toc = `<nav class="toc no-print" aria-label="결과지 목차"><div class="toc-inner">${tocItems.map(([id, label]) => `<a href="#r-${id}">${esc(label)}</a>`).join('')}</div></nav>`;

  // ── 한눈에 보기 ──────────────────────────────
  const nearText = nearAxes.map((a) => `${AXES[a].lo}와 ${AXES[a].hi}`).join(', ');
  const summary = section('summary', '한눈에 보기', '', `<div class="summary-box prose">
      <p>${esc(T.text)}</p>
      <dl class="cp-facts"><div><dt>나의 힘</dt><dd>${esc(T.power)}</dd></div><div><dt>살필 점</dt><dd>${esc(T.care)}</dd></div></dl>
      ${nearAxes.length ? `<p class="mb-near"><strong>${esc(nearText)}의 경계에 있어요.</strong> 두 모습이 비슷하게 있어서 상황에 따라 다르게 보이고, 다시 검사하면 글자가 바뀔 수 있어요. ${esc(nearAxes.map((a) => s.type.replace(s.axes[a].letter, other(AXES[a], s.axes[a].letter))).join(', '))} 설명도 함께 읽어 보세요.</p>` : ''}
    </div>
    <p class="mb-scene-key">표지 풍경은 네 글자로 그렸어요. ${[...s.type].map((l) => `${esc(SCENE_KEY[l])}(${l})`).join(', ')}이에요.</p>`);

  // ── 나만의 결 ────────────────────────────────
  const li = (f) => {
    const L = s.facets[f].lean;
    return `<li><span class="mb-own-k">${esc(FACETS[f].name)}</span><p>${esc(FACET_TEXT[f][L])}</p></li>`;
  };
  const ownTop = own.slice(0, 4);
  const typTop = typical.slice(0, ownTop.length ? 3 : 5);
  const mine = section(
    'mine',
    `나는 이런 ${s.type}예요`,
    ownTop.length ? `같은 ${esc(s.type)}라도 모습은 저마다 달라요. ${esc(name)} 님에게서 두드러진 모습이에요.` : `${esc(name)} 님은 네 글자와 세부 특성이 대체로 같은 방향이에요. 그 가운데 두드러진 모습이에요.`,
    `${ownTop.length ? `<h3 class="rsub">${esc(s.type)}이지만, 나는 조금 달라요</h3><ul class="mb-own mb-own--diff">${ownTop.map(li).join('')}</ul>` : ''}
     ${typTop.length ? `<h3 class="rsub">${esc(s.type)}다운 모습이 뚜렷해요</h3><ul class="mb-own">${typTop.map(li).join('')}</ul>` : ''}
     ${!ownTop.length && !typTop.length ? '<p>세부 특성 대부분이 가운데에 있어요. 한쪽으로 기울기보다 상황에 맞춰 두 모습을 고르게 쓰는 편이에요.</p>' : ''}`
  );

  // ── 덧붙는 세 가지 ───────────────────────────
  const mixKey = `${s.extras.at.letter}${s.extras.ao.letter}`;
  const extraCards = EXTRA_ORDER.map((x) => {
    const r = s.extras[x];
    const def = EXTRAS[x];
    const tx = EXTRA_TEXT[x];
    const t = tx[r.letter];
    return `<article class="cp-card">
      <p class="mb-own-k">${esc(def.name)}</p>
      <h3 class="mb-ex-h">${esc(extraName(x, r.letter))} <b>${r.letter}</b></h3>
      <p>${esc(t.short)}${r.near ? ` 다만 가운데에 가까워서 '${esc(extraName(x, other(def, r.letter)))}'의 모습도 함께 있어요.` : ''}</p>
      ${poleRow({ lo: def.loName, hi: def.hiName, v: r.score, side: sideOf(def, r.letter), label: `${def.name}: ${extraName(x, r.letter)} 쪽 ${pull(r.score)}` })}
      <dl class="cp-facts"><div><dt>힘</dt><dd>${esc(t.plus)}</dd></div><div><dt>살필 점</dt><dd>${esc(t.care)}</dd></div></dl>
    </article>`;
  }).join('');
  const extra = section(
    'extra',
    '마음, 결정, 표현의 모습',
    `네 글자에 덧붙는 세 가지예요. 이 글자들을 붙여 <span class="mb-nb">${esc(s.type32)}</span>, <span class="mb-nb">${esc(s.type64)}</span>라고 불러요.`,
    `<div class="domain-read mb-mix">${chips}<p>${esc(MIX[mixKey])}</p></div><div class="cp-cards mb-ex">${extraCards}</div>`
  );

  // ── 관계와 일 ────────────────────────────────
  const relwork = section('relwork', '관계와 일에서의 나', '', `<div class="cp-cards">
      <article class="cp-card"><h3>가까운 관계에서</h3><p>${esc(T.rel)}</p></article>
      <article class="cp-card"><h3>일할 때</h3><p>${esc(T.work)}</p></article>
      <article class="cp-card"><h3>지쳤을 때의 신호</h3><p>${esc(T.stress)}</p></article>
    </div>`);

  // ── 작은 연습 ────────────────────────────────
  const practice = section(
    'practice',
    '나를 돌보는 작은 연습',
    '하나만 골라 이번 주에 해 보세요.',
    `<ol class="practice-list">
      <li><span><strong>${esc(T.name)}의 연습</strong> ${esc(T.tip)}</span></li>
      <li><span><strong>${esc(extraName('ao', s.extras.ao.letter))} 돌보기</strong> ${esc(EXTRA_TEXT.ao[s.extras.ao.letter].care)}</span></li>
      <li><span><strong>반대 글자 빌려 쓰기</strong> ${esc(BORROW[s.axes[strongest].letter])}</span></li>
    </ol>
    <div class="closing sky">${starGlyph()}<p>${esc(CLOSING)}</p><small>${esc(name)} 님의 AZIT MBTI 세부유형 검사 결과지</small></div>`
  );

  // ── 세부 특성 20가지 ─────────────────────────
  const facetGroups = AXIS_ORDER.map((a) => {
    const def = AXES[a];
    const r = s.axes[a];
    const rows = FACET_ORDER.filter((f) => FACETS[f].axis === a).map((f) => {
      const x = s.facets[f];
      const tx = FACET_TEXT[f];
      const mark = x.lean === 'mid' ? '<em class="mb-tag">두 모습이 함께</em>' : x.lean !== r.letter ? '<em class="mb-tag mb-tag--own">나만의 결</em>' : '';
      return `<li><div class="mb-f-h"><h4>${esc(FACETS[f].name)}</h4>${mark}</div>
        <p>${esc(tx[x.lean])}</p>
        ${poleRow({ lo: tx.poles[0], hi: tx.poles[1], v: x.score, side: x.lean === 'mid' ? '' : sideOf(def, x.lean), label: `${FACETS[f].name}: ${x.lean === 'mid' ? '두 모습이 함께' : tx.poles[x.lean === def.hi ? 1 : 0]}` })}</li>`;
    }).join('');
    return `<article class="mb-group"><header><span class="mb-letter" aria-hidden="true">${r.letter}</span><div><h3>${esc(LETTER[r.letter])} ${r.letter}</h3><p>${esc(LETTER_TEXT[r.letter])}</p></div></header><ul class="mb-facets">${rows}</ul></article>`;
  }).join('');
  const facets = section('facets', '세부 특성 20가지', '네 글자를 다섯 가지씩 더 자세히 나누어 봤어요. 점이 가까운 쪽이 지금의 내 모습이에요.', facetGroups);

  // ── 상담 메모 (공유 링크에서는 빠짐) ──────────
  let counsel = '';
  if (showCounsel) {
    const qs = [`결과를 읽으면서 "맞아, 이게 나야" 싶었던 곳은 어디인가요?`, T.ask];
    if (own.length) qs.push(`${FACETS[own[0]].name}에서는 네 글자와 다른 모습이 나왔어요. 언제부터 그런 모습이 있었나요?`);
    const watch = nearAxes.map((a) => COUNSEL_AXIS[a]);
    if (s.extras.at.score >= 75) watch.push('마음이 쉽게 흔들리고 스스로를 자주 걱정한다고 답했어요. 요즘 잠은 잘 자는지, 걱정이 일상을 힘들게 하는지 살펴 주세요.');
    if (s.extras.at.score >= 65 && s.extras.hc.score <= 35) watch.push('마음은 섬세한데 표현은 담담한 편이에요. 겉으로 괜찮아 보여도 속으로 힘들 수 있으니 천천히 물어봐 주세요.');
    if (careful) watch.push('응답 점검에서 확인이 필요한 부분이 있어요. 글자를 단정하기보다 실제 경험과 맞는지 함께 확인해 주세요.');
    watch.push(COUNSEL_GENERAL);
    counsel = section(
      'counsel',
      '상담에서 함께 볼 것',
      '상담사님이 이 결과로 이야기를 나눌 때 참고할 메모예요. 공유 링크로 여는 결과지에는 보이지 않아요.',
      `<div class="counsel-box">
        <h3 class="counsel-h">열어 볼 질문</h3>
        <ul class="check-list">${qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
        <h3 class="counsel-h">함께 살펴볼 것</h3>
        <ul class="check-list check-list--soft">${watch.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>`,
      'counsel'
    );
  }

  // ── 점수와 근거 (접힘) ───────────────────────
  const axesSec = section(
    'axes',
    '네 지표 점수',
    '숫자는 그 글자 쪽으로 기운 정도예요. 50이면 꼭 가운데, 100이면 한쪽으로 모두 기운 거예요. 능력이나 좋고 나쁨을 뜻하지 않아요.',
    `<div class="cp-group mb-axes">${AXIS_ORDER.map((a) => `<div><p class="mb-ax-h"><strong>${s.axes[a].letter} ${LETTER[s.axes[a].letter]} ${pull(s.axes[a].score)}</strong><span>${esc(AXES[a].what)}</span></p>${axisRow(s, a)}</div>`).join('')}</div>`
  );
  const notes = [];
  if (C.sd < 0.5) notes.push('거의 모든 문장에 같은 답을 골라서, 결과가 실제 모습을 충분히 담지 못했을 수 있어요.');
  if (C.spread >= SPREAD_LIMIT) notes.push('같은 특성을 묻는 문장끼리 응답이 크게 엇갈려요. 문장을 빠르게 넘겼거나, 상황에 따라 모습이 많이 달라지는 편일 수 있어요.');
  else notes.push('같은 특성을 묻는 문장끼리 응답이 고르게 이어졌어요.');
  if (C.acq >= ACQ_LIMIT) notes.push("서로 반대되는 문장에도 함께 '그렇다'를 고른 곳이 많아요. 글자를 해석할 때 함께 고려해 주세요.");
  else if (C.acq <= -ACQ_LIMIT) notes.push("서로 반대되는 문장에도 함께 '아니다'를 고른 곳이 많아요. 글자를 해석할 때 함께 고려해 주세요.");
  if (nearExtras.length) notes.push(`${nearExtras.map((x) => EXTRAS[x].name).join(', ')} 점수는 가운데에 가까워서, 붙는 글자가 바뀔 수 있어요.`);
  if (C.fast) notes.push('문항 수에 비해 아주 빠르게 답했어요. 문장을 충분히 읽었는지 함께 확인해 주세요.');
  const minutes = rec.durationSec ? Math.max(1, Math.round(rec.durationSec / 60)) : null;
  const check = section(
    'check',
    '응답 점검',
    `결과를 읽을 때 함께 보면 좋은 응답의 특징이에요. ${ALL_ITEMS.length}문항 모두로 살펴봤어요.`,
    `<dl class="metrics">
      <div class="metric"><dt>평균 응답 (1~5)</dt><dd>${Number(C.rawMean || 0).toFixed(2)}</dd></div>
      <div class="metric"><dt>양 끝 응답</dt><dd>${Math.round((C.extremeRatio || 0) * 100)}%</dd></div>
      <div class="metric"><dt>같은 특성 일관성</dt><dd>${C.spread >= SPREAD_LIMIT || C.sd < 0.5 ? '확인 필요' : '일관됨'}</dd></div>
      <div class="metric"><dt>한쪽 치우침</dt><dd>${Math.abs(C.acq) >= ACQ_LIMIT ? '있음' : '없음'}</dd></div>
    </dl>
    <ul class="check-list">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
    ${minutes ? `<p class="final-note">검사에 걸린 시간은 약 ${minutes}분이에요.</p>` : ''}`
  );
  const evidence = `<section class="evidence" data-evidence data-collapsed>
    <div class="evidence-head"><h2 class="evidence-title">점수와 근거</h2><p class="evidence-lead">${esc(s.type)}로 읽은 까닭을 점수로 보여 드려요.</p><button type="button" class="btn btn--ghost evidence-toggle" data-evidence-toggle aria-expanded="false">펼쳐 보기</button></div>
    <div class="evidence-body">${axesSec}${check}</div>
  </section>`;

  el.innerHTML = `${cover}${toc}<div class="report col mb-report">${summary}${mine}${extra}${relwork}${practice}${facets}${counsel}${evidence}</div>`;
  wireToc(el);
}

// 가장 뚜렷한 글자의 반대쪽 힘을 작게 빌려 쓰는 연습
const BORROW = {
  E: '하루에 10분, 휴대폰도 사람도 없이 혼자 있는 시간을 가져 보세요.',
  I: '편한 사람 한 명에게 오늘 있었던 일을 먼저 이야기해 보세요.',
  S: '익숙한 일 하나를 골라 "다르게 하면 어떨까?" 하고 떠올려 보세요.',
  N: '산책하면서 눈에 보이는 것 다섯 가지를 천천히 살펴보세요.',
  T: '의견을 말하기 전에 상대가 어떤 마음일지 한 문장으로 먼저 말해 보세요.',
  F: '망설여지는 일 하나를 골라 좋은 점과 아쉬운 점을 종이에 나누어 적어 보세요.',
  J: '쉬는 날 하루는 두 시간쯤 아무 계획 없이 비워 두세요.',
  P: '이번 주에 할 일 하나를 골라 끝낼 날을 달력에 적어 보세요.',
};
