// AZIT : Star&Moon — 조하리의 창 결과지
// 표지 → 요약 → 네 개의 창 → 생각이 다른 단어 → 영역별로 보기 → 단어별 자세히 → 성장 방향 → 상담 메모 → 응답 점검.
// 지인 한 사람씩의 답은 어디에도 없다. 단어마다 몇 명이 어느 칸을 골랐는지만 보여 준다.
import { esc, fmtDate, resultCode } from '../../assets/js/ui.js';
import { typeArt } from '../../assets/js/typeart.js';
import { wireToc } from '../../assets/js/toc.js';
import { starGlyph } from '../../assets/js/charts.js';
import { WORD, WORDS, AREAS, AREA_ORDER, SHORT_LEVELS } from './items.js';
import { MIN_PEERS } from './scoring.js';
import { QUADS, QUAD_ORDER, seenLine, fitLine, GROWTH, COUNSEL_Q, COUNSEL_GENERAL, CLOSING } from './content.js';
import { windowChart } from './chart.js';

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const list = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []).filter((id) => WORD[id]);
const lvl = (v) => SHORT_LEVELS[Math.max(0, Math.min(3, Math.round(num(v))))];

function section(id, title, lead, body, cls = '') {
  return `<section class="rsec ${cls}" id="r-${id}" aria-labelledby="r-${id}-t">
    <h2 class="rsec-title" id="r-${id}-t">${esc(title)}</h2>
    ${lead ? `<p class="rsec-lead">${lead}</p>` : ''}
    ${body}
  </section>`;
}

export function renderReport(el, rec, ctx = {}) {
  const s = rec.scores || {};
  const name = rec.name || '검사자';
  const showCounsel = !ctx.shared;
  const n = num(s.n);
  const W = s.words || {};
  const w = (id) => W[id] || { s: 0, m: 0, g: 0, a: 0, sd: 0, c: [0, 0, 0, 0] };
  const quad = Object.fromEntries(QUAD_ORDER.map((q) => [q, list((s.quad || {})[q])]));
  const counts = Object.fromEntries(QUAD_ORDER.map((q) => [q, quad[q].length]));
  const C = s.check || {};
  const careful = !!C.selfFlat || num(C.peerFlat) > 0 || !!C.fast;
  const chip = (id, q = '') => `<span class="jw-chip${q ? ` jw-chip--${q}` : ''}">${esc(WORD[id].word)}</span>`;
  const dist = (id) => {
    const c = [0, 1, 2, 3].map((k) => num((w(id).c || [])[k]));
    return `<span class="jw-dist" aria-label="${esc(c.map((x, k) => `${SHORT_LEVELS[k]} ${x}명`).join(', '))}">${c.map((x, k) => `<span class="jw-d jw-d--${k}${x ? '' : ' is-zero'}"><b>${x}</b><i>${SHORT_LEVELS[k]}</i></span>`).join('')}</span>`;
  };

  // ── 표지 ─────────────────────────────────────
  const cover = `<header class="sky cover">
    <div class="col">
      <div class="cover-top"><span class="doc">조하리의 창 결과지</span><span class="cover-when">${esc(fmtDate(rec.createdAt))}${ctx.rid ? `<br>결과 코드 ${esc(resultCode(ctx.rid))}` : ''}</span></div>
      <div class="cover-hero cover-hero--art johari-art-hero">
        <figure class="cover-art">
          <div class="cover-art-frame">${typeArt('johari', 'main', { alt: `${'내가 보는 나, 곁의 사람이 보는 나'} 그림`, eager: true })}</div>
          <figcaption>
            <p class="cover-name hsp-kicker"><strong>${esc(name)}</strong> 님과 지인 ${n}명이 함께 본 모습</p>
            <h1 class="cover-headline">내가 보는 나, 곁의 사람이 보는 나</h1>
            <p class="hsp-tag">40개 단어를 네 개의 창으로 나눴어요</p>
          </figcaption>
        </figure>
        <div class="cover-figure cover-figure--side jw-cover-fig">${windowChart(counts, { size: 280 })}</div>
      </div>
      <dl class="cover-facts">
        <div><dt>답한 지인</dt><dd>${n}명<small>이름 없이 답함</small></dd></div>
        <div><dt>열린 창</dt><dd>${counts.open}<small>단어</small></dd></div>
        <div><dt>보이지 않는 창</dt><dd>${counts.blind}<small>단어</small></dd></div>
        <div><dt>숨겨진 창</dt><dd>${counts.hidden}<small>단어</small></dd></div>
      </dl>
    </div>
  </header>`;

  const tocItems = [
    ['summary', '요약'],
    ['windows', '네 개의 창'],
    ['gaps', '생각이 다른 단어'],
    ['areas', '영역별로 보기'],
    ['words', '단어별 자세히'],
    ['growth', '성장 방향'],
    ...(showCounsel ? [['counsel', '상담 메모']] : []),
    ['check', '응답 점검'],
  ];
  const toc = `<nav class="toc no-print" aria-label="결과지 목차"><div class="toc-inner">${tocItems.map(([id, label]) => `<a href="#r-${id}">${esc(label)}</a>`).join('')}</div></nav>`;

  // ── 요약 ─────────────────────────────────────
  const paras = [];
  if (!n) paras.push('아직 답한 지인이 없어서 내가 본 나만 담겨 있어요. 지인 답이 모이면 네 개의 창이 채워져요.');
  else {
    if (n < MIN_PEERS) paras.push(`답한 지인이 ${n}명이라 결과가 한두 사람의 생각에 크게 기울 수 있어요.`);
    paras.push(`${esc(name)} 님과 지인 ${n}명이 단어 40개에 매긴 답을 합쳐 네 개의 창으로 나눴어요. 열린 창 ${counts.open}개, 보이지 않는 창 ${counts.blind}개, 숨겨진 창 ${counts.hidden}개, 미지의 창 ${counts.unknown}개예요.`);
    if (quad.open.length) paras.push(`나도 알고 지인도 아는 모습은 ${quad.open.slice(0, 4).map((id) => `<strong>${esc(WORD[id].word)}</strong>`).join(', ')}이에요.`);
    if (quad.blind.length) paras.push(`지인들은 보는데 내가 덜 의식한 모습은 ${quad.blind.slice(0, 4).map((id) => `<strong>${esc(WORD[id].word)}</strong>`).join(', ')}이에요. 이번 결과에서 가장 새로 배울 것이 많은 자리예요.`);
    paras.push(esc(seenLine(num(s.seenShare))));
    paras.push(esc(fitLine(num(s.fit))));
  }
  const summary = section('summary', '요약', '', `<div class="summary-box prose">${paras.map((p) => `<p>${p}</p>`).join('')}</div>`);

  // ── 네 개의 창 ────────────────────────────────
  const cards = QUAD_ORDER.map((q) => {
    const Q = QUADS[q];
    const ids = quad[q];
    return `<article class="jw-card jw-card--${q}">
      <div class="hd"><i style="background:${Q.color}" aria-hidden="true"></i><h3>${esc(Q.name)}</h3><span class="cnt">${ids.length}개</span></div>
      <p class="jw-tag">${esc(Q.tag)}</p>
      <div class="jw-chips">${ids.length ? ids.map((id) => chip(id, q)).join('') : '<span class="jw-none">이 창에 들어온 단어가 없어요</span>'}</div>
      <p>${esc(Q.text)}</p>
      <p class="jw-ask"><strong>생각해 볼 질문</strong> ${esc(Q.ask)}</p>
    </article>`;
  }).join('');
  const windows = section(
    'windows',
    '네 개의 창',
    '내가 \'꽤\' 이상으로 답하고 내 평균보다 높게 본 단어는 내가 아는 나, 지인 절반 이상이 \'꽤\' 이상으로 답하고 지인들이 각자의 평균보다 높게 본 단어는 지인이 아는 나로 나눴어요. 사람마다 점수를 후하게 주는 정도가 달라서, 각자의 평균과 견줘 읽어요.',
    `<div class="jw-win"><div class="jw-win-fig">${windowChart(counts, { size: 300 })}</div></div><div class="jw-cards">${cards}</div>`
  );

  // ── 생각이 다른 단어 ──────────────────────────
  const up = list(s.up);
  const down = list(s.down);
  const split = list(s.split);
  const gapRow = (id) => `<li class="jw-gap"><span class="wd">${esc(WORD[id].word)}<small>${esc(WORD[id].gloss)}</small></span>
      <span class="me"><em>나</em>${esc(SHORT_LEVELS[num(w(id).s)])}</span>${dist(id)}</li>`;
  const gapBody = !n ? '<p class="jw-none">지인 답이 모이면 보여요.</p>' : `
    <h3 class="rsub">지인이 나보다 더 높게 본 단어</h3>
    ${up.length ? `<ul class="jw-gaps">${up.map(gapRow).join('')}</ul>` : '<p class="jw-none">나와 지인의 생각이 크게 다른 단어가 없어요.</p>'}
    <h3 class="rsub">내가 지인보다 더 높게 본 단어</h3>
    ${down.length ? `<ul class="jw-gaps">${down.map(gapRow).join('')}</ul>` : '<p class="jw-none">나와 지인의 생각이 크게 다른 단어가 없어요.</p>'}
    ${split.length ? `<h3 class="rsub">지인들 사이에 생각이 엇갈린 단어</h3>
    <p class="jw-note">누구는 '아주', 누구는 '전혀'에 가깝게 답한 단어예요. 사람이나 자리에 따라 다르게 보이는 모습일 수 있어요.</p>
    <ul class="jw-gaps">${split.map(gapRow).join('')}</ul>` : ''}`;
  const gaps = section('gaps', '생각이 다른 단어', '나와 지인이 각자의 평균과 견줘 한 칸 가까이 다르게 본 단어예요. 숫자는 지인 몇 명이 그 칸을 골랐는지예요.', gapBody);

  // ── 영역별로 보기 ─────────────────────────────
  const A = s.areas || {};
  const areaRows = AREA_ORDER.map((a) => {
    const v = A[a] || {};
    const self = num(v.self);
    const peer = num(v.peer);
    return `<li class="jw-area">
      <span class="nm"><i style="background:${AREAS[a].color}" aria-hidden="true"></i>${esc(AREAS[a].name)}<small>열린 창 ${num(v.open)}개</small></span>
      <span class="jw-bars">
        <span class="row"><em>나</em><span class="track"><span class="fill fill--me" style="width:${self}%"></span></span><b>${self}</b></span>
        ${n ? `<span class="row"><em>지인</em><span class="track"><span class="fill fill--peer" style="width:${peer}%"></span></span><b>${peer}</b></span>` : ''}
      </span>
    </li>`;
  }).join('');
  const areas = section('areas', '영역별로 보기', '영역마다 여덟 단어에 매긴 답의 평균이에요(\'전혀\' 0, \'아주\' 100). 나와 지인의 막대 길이가 다른 영역에 이야기할 거리가 있어요.', `<ul class="jw-areas">${areaRows}</ul>`);

  // ── 단어별 자세히 ─────────────────────────────
  const qOf = (id) => w(id).q || QUAD_ORDER.find((q) => quad[q].includes(id)) || 'unknown';
  const wordGroups = AREA_ORDER.map((a) => `<h3 class="rsub">${esc(AREAS[a].name)}</h3>
    <ul class="jw-words">${WORDS.filter((x) => x.area === a).map((x) => {
      const q = qOf(x.id);
      return `<li><span class="wd">${esc(x.word)}<small>${esc(x.gloss)}</small></span>
        <span class="me"><em>나</em>${esc(SHORT_LEVELS[num(w(x.id).s)])}</span>
        ${n ? dist(x.id) : ''}
        <span class="jw-q jw-q--${q}">${esc(QUADS[q].name)}</span></li>`;
    }).join('')}</ul>`).join('');
  const words = section('words', '단어별 자세히', n ? `단어마다 내 답과, 지인 ${n}명이 어느 칸을 골랐는지예요. 지인 평균은 ${esc(lvl(num(C.peerMean, 1) - 1))} 쪽이에요.` : '단어마다 내 답이에요.', wordGroups);

  // ── 성장 방향 ────────────────────────────────
  const growth = section(
    'growth',
    '성장 방향',
    '조하리의 창은 나를 조금 더 보여 주고(숨겨진 창 열기), 피드백을 조금 더 들으면서(보이지 않는 창 열기) 열린 창을 넓혀 가는 도구예요.',
    `<ol class="practice-list">${GROWTH.map((x) => `<li><span><strong>${esc(x.t)}</strong> ${esc(x.d)}</span></li>`).join('')}</ol>
    <div class="closing sky">${starGlyph()}<p>${esc(CLOSING)}</p><small>${esc(name)} 님의 조하리의 창 결과지</small></div>`
  );

  // ── 상담 메모 (공유 링크에서는 빠짐) ──────────
  let counsel = '';
  if (showCounsel) {
    const watch = [];
    if (counts.blind >= 10) watch.push('보이지 않는 창이 넓어요. 피드백이 한꺼번에 많이 들어오면 부담이 될 수 있으니, 받아들이기 쉬운 강점 쪽 단어부터 함께 봐 주세요.');
    if (counts.hidden >= 10) watch.push('숨겨진 창이 넓어요. 드러내지 않는 까닭(조심스러움, 거절에 대한 걱정, 보여 줄 자리가 없음 등)을 서두르지 않고 살펴 주세요.');
    if (num(s.fit) < 0.2 && n) watch.push('나와 지인이 매긴 높낮이가 많이 달라요. 어느 쪽이 맞는지 가리기보다, 서로 다르게 보는 까닭을 이야기로 풀어 주세요.');
    if (careful) watch.push('응답 점검에서 확인이 필요한 부분이 있어요. 아래 응답 점검을 함께 봐 주세요.');
    watch.push(COUNSEL_GENERAL);
    counsel = section(
      'counsel',
      '상담에서 함께 볼 것',
      '상담사님이 이 결과로 이야기를 나눌 때 참고할 메모예요. 공유 링크로 여는 결과지에는 보이지 않아요.',
      `<div class="counsel-box">
        <h3 class="counsel-h">열어 볼 질문</h3>
        <ul class="check-list">${COUNSEL_Q.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
        <h3 class="counsel-h">함께 볼 것</h3>
        <ul class="check-list check-list--soft">${watch.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>`,
      'counsel'
    );
  }

  // ── 응답 점검 ────────────────────────────────
  const notes = [];
  if (C.selfFlat) notes.push('내 답이 거의 모든 단어에 같은 칸이라, 내가 아는 나가 고르게 나뉘지 않았을 수 있어요.');
  else notes.push('내 답은 단어마다 고르게 나뉘었어요.');
  if (num(C.peerFlat)) notes.push(`지인 ${num(C.peerFlat)}명은 거의 모든 단어에 같은 칸을 골랐어요. 그 답은 단어 사이의 높낮이를 거의 담지 못해요.`);
  else if (n) notes.push('지인들의 답도 단어마다 고르게 나뉘었어요.');
  if (C.fast) notes.push('단어 수에 비해 아주 빠르게 답했어요. 단어를 충분히 읽었는지 함께 확인해 주세요.');
  if (n) notes.push('지인 답은 이름 없이 받아서, 같은 사람이 두 번 답했는지는 알 수 없어요.');
  const secs = Number(rec.durationSec || 0);
  const check = section(
    'check',
    '응답 점검',
    '결과를 읽을 때 함께 보면 좋은 응답의 특징이에요.',
    `<dl class="metrics">
      <div class="metric"><dt>답한 지인</dt><dd>${n}명</dd></div>
      <div class="metric"><dt>내 평균 (1~4)</dt><dd>${num(C.selfMean).toFixed(2)}</dd></div>
      <div class="metric"><dt>지인 평균 (1~4)</dt><dd>${n ? num(C.peerMean).toFixed(2) : '-'}</dd></div>
      <div class="metric"><dt>나와 지인의 닮음</dt><dd>${n ? num(s.fit).toFixed(2) : '-'}</dd></div>
    </dl>
    <ul class="check-list">${notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${secs ? `<p class="final-note">내 답에 걸린 시간은 ${secs < 90 ? `${Math.round(secs)}초예요` : `약 ${Math.round(secs / 60)}분이에요`}.</p>` : ''}`
  );

  el.innerHTML = `${cover}${toc}<div class="report col">${summary}${windows}${gaps}${areas}${words}${growth}${counsel}${check}</div>`;
  wireToc(el);
}
