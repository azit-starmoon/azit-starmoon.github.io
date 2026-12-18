// 연월명리 — AI 해석 탭 (윤슬)
// 사주 보기·궁합 결과 위에 [기존 해석 | AI 해석] 탭을 두고, AI 탭에서 '풀이 받기'를 누를 때만 중계 Worker(workers/yeonwol-ai)를 부른다.
// 보내는 것: 이 파일이 만든 계산 요약(원국 글자·십신·신살·오행·대운·세운, 이름). 생년월일과 태어난 시각은 보내지 않는다.
// 받은 풀이는 이 기기(localStorage)에만 남기고, 같은 원국을 다시 열면 바로 보여 준다.
import { esc } from './shell.js';
import { EL_KO, ganEl, zhiEl, ganKo, zhiKo, tenGod, mainHidden, stage, PILLAR_KO } from './saju.js';
import { STEMS, SHINSAL } from './content.js';
import { needs, match, crossRel, mutual, yearFlow } from './analysis.js';
import { GROUP_OF } from './portrait.js';
import { KINDS } from './match-content.js';

export const AI_URL = 'https://yeonwol-ai.azit-starmoon.workers.dev';
const TAB = 'yw:ai:tab';
const CODE = 'yw:ai:code';
const AGREE = 'yw:ai:agree';
const CACHE = 'yw:ai:v1:';
const INDEX = 'yw:ai:v1:index';
const KEEP_MAX = 40;

const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const set = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* 저장소를 못 쓰는 환경 */ } };

// ── 보낼 내용 ─────────────────────────────────
const ORDER = ['year', 'month', 'day', 'hour'];
const GZ_G = '甲乙丙丁戊己庚辛壬癸', GZ_Z = '子丑寅卯辰巳午未申酉戌亥';
const gz = (g, z) => `${g}${z}(${ganKo(g)}${zhiKo(z)})`;
const dayMaster = (r) => { const s = STEMS[r.me]; return `${r.me}(${ganKo(r.me)}) · ${s.yang ? '양' : '음'}의 ${s.el} · ${s.image}`; };
const elCount = (r) => Object.fromEntries(EL_KO.map((n, i) => [n, r.count[i]]));
const pillarOf = (p, k) => ({
  자리: PILLAR_KO[k],
  간지: gz(p.gan, p.zhi),
  천간: `${p.gan} ${EL_KO[ganEl(p.gan)]} · ${p.ganGod}`,
  지지: `${p.zhi} ${EL_KO[zhiEl(p.zhi)]} · ${p.zhiGod}`,
  지장간: p.hidden.map((h) => `${h.gan}(${h.god})`).join(' '),
  십이운성: p.stage,
});
const yearOf = (r, yy) => {
  const g = GZ_G[(yy - 4) % 10], z = GZ_Z[(yy - 4) % 12];
  return { 해: yy, 간지: gz(g, z), 천간십신: tenGod(r.me, g), 지지십신: tenGod(r.me, mainHidden(z)), 십이운성: stage(r.me, z) };
};
const dwOf = (d) => d && { 나이: `${d.age}~${d.age + 9}세`, 간지: gz(d.gan, d.zhi), 천간십신: d.ganGod, 지지십신: d.zhiGod };

export function sajuData(r) {
  const p = r.pillars;
  const n = needs(r);
  const groups = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
  ORDER.forEach((k) => {
    if (!p[k]) return;
    if (p[k].ganGod !== '일간') groups[GROUP_OF[p[k].ganGod]]++;
    groups[GROUP_OF[p[k].zhiGod]]++;
  });
  const i = r.daewoon.findIndex((d) => r.age >= d.age && r.age < d.age + 10);
  const now = new Date().getFullYear();
  return {
    이름: r.input.name || null,
    성별: r.input.gender === 'f' ? '여성' : '남성',
    나이: `${r.age}세(한국 나이)`,
    시각: r.known ? '태어난 시각까지 넣음' : '시각 모름, 시주 없이 여섯 글자로 봄',
    일간: dayMaster(r),
    원국: ORDER.filter((k) => p[k]).map((k) => pillarOf(p[k], k)),
    오행개수: elCount(r),
    일간의힘: n.st.level,
    필요한기운: n.list.map((x) => `${EL_KO[x.el]}: ${x.why}`),
    없는오행: n.missing.map((e) => EL_KO[e]),
    많은오행: n.over.map((e) => EL_KO[e]),
    십신묶음개수: groups,
    신살: r.shinsal.map((s) => `${SHINSAL[s.id].name}(${s.at.map((a) => PILLAR_KO[a]).join('·')})`),
    지금대운: i >= 0 ? dwOf(r.daewoon[i]) : null,
    다음대운: i >= 0 ? dwOf(r.daewoon[i + 1]) || null : dwOf(r.daewoon[0]) || null,
    올해: yearOf(r, now),
    내년: yearOf(r, now + 1),
  };
}

const person = (r, name) => ({
  이름: name,
  성별: r.input.gender === 'f' ? '여성' : '남성',
  나이: `${r.age}세(한국 나이)`,
  일간: dayMaster(r),
  원국: ORDER.filter((k) => r.pillars[k]).map((k) => `${PILLAR_KO[k]} ${gz(r.pillars[k].gan, r.pillars[k].zhi)}`).join(', ') + (r.known ? '' : ' (시각 모름)'),
  오행개수: elCount(r),
  일간의힘: needs(r).st.level,
  필요한기운: needs(r).list.map((x) => EL_KO[x.el]),
});

// A, B: compute() 결과. an, bn: 화면에 쓰는 이름. kind: KINDS의 id
export function matchData(A, B, an, bn, kind) {
  const m = match(A, B, an, bn);
  const cr = crossRel(A, B);
  const rel = {
    same: '비화: 두 일간이 같은 오행',
    aGen: `상생: ${an}의 일간이 ${bn}의 일간을 생해 줌`,
    bGen: `상생: ${bn}의 일간이 ${an}의 일간을 생해 줌`,
    aCtrl: `상극: ${an}의 일간이 ${bn}의 일간을 극함(이끄는 쪽)`,
    bCtrl: `상극: ${bn}의 일간이 ${an}의 일간을 극함(이끄는 쪽)`,
  }[m.relKey];
  const flow = (giver, taker, G, list) => list.map((x) => (x.kind === 'give'
    ? `${taker}에게 필요한 ${EL_KO[x.el]} 기운을 ${giver} 쪽이 ${G.count[x.el]}개 가짐(채워 줌)`
    : x.kind === 'gen'
      ? `${giver}에게 많은 ${EL_KO[x.from]} 기운이 ${taker}에게 필요한 ${EL_KO[x.el]} 기운을 낳아 줌(생)`
      : `${giver}에게 많은 ${EL_KO[x.from]} 기운이 ${taker}에게 필요한 ${EL_KO[x.el]} 기운을 누름(극)`));
  return {
    관계: KINDS.find((x) => x.id === kind).name,
    첫째: person(A, an),
    둘째: person(B, bn),
    일간의만남: {
      흐름: rel,
      천간합: m.ganHap ? `${A.me}${B.me} 천간합` : '없음',
      [`${an}에게 ${bn}의 일간은`]: m.godAB,
      [`${bn}에게 ${an}의 일간은`]: m.godBA,
    },
    오행주고받기: [...flow(an, bn, A, mutual(A, B, m.nB)), ...flow(bn, an, B, mutual(B, A, m.nA))],
    천간끼리합: cr.stems.map((x) => `${an}의 ${PILLAR_KO[x.ka]} ${x.a} · ${bn}의 ${PILLAR_KO[x.kb]} ${x.b}`),
    지지끼리관계: cr.branches.slice(0, 10).map((x) => `${an}의 ${PILLAR_KO[x.ka]} ${x.a} · ${bn}의 ${PILLAR_KO[x.kb]} ${x.b}: ${x.t}(${x.good ? '당김' : '부딪힘'})`),
    다섯해: yearFlow(A, B, new Date().getFullYear(), 5).map((x) => ({
      해: x.y,
      간지: gz(x.g, x.z),
      [an]: [`${x.ga}의 해`, ...x.a.map((r) => `일지와 ${r.t}`)].join(', '),
      [bn]: [`${x.gb}의 해`, ...x.b.map((r) => `일지와 ${r.t}`)].join(', '),
    })),
  };
}

// ── 탭 ───────────────────────────────────────
// baseHtml: 지금까지의 해석 화면. 탭 두 개와 두 칸을 만들어 돌려준다.
export function aiPanes(baseHtml) {
  return `<div class="yw-tabs" role="tablist" aria-label="풀이 고르기" data-ai-tabs>
      <button type="button" role="tab" id="yw-tab-base" aria-controls="yw-pane-base" aria-selected="true" data-tab="base">기존 해석</button>
      <button type="button" role="tab" id="yw-tab-ai" aria-controls="yw-pane-ai" aria-selected="false" tabindex="-1" data-tab="ai"><span class="yw-tab-moon" aria-hidden="true"></span>AI 해석 <small>윤슬</small></button>
    </div>
    <div class="yw-pane" id="yw-pane-base" role="tabpanel" aria-labelledby="yw-tab-base" data-pane="base">${baseHtml}</div>
    <div class="yw-pane yw-ai" id="yw-pane-ai" role="tabpanel" aria-labelledby="yw-tab-ai" data-pane="ai" hidden></div>`;
}

// root: aiPanes()를 그려 넣은 결과 영역. kind: 'saju' | 'match'. data: sajuData()·matchData()의 결과
export function mountAi(root, { kind, data }) {
  const tabs = root.querySelector('[data-ai-tabs]');
  const pane = root.querySelector('[data-pane="ai"]');
  if (!tabs || !pane) return;
  const ctx = { kind, data, pane, key: null, shown: false };
  const select = (t, focus) => {
    tabs.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === t;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    root.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== t; });
    set(TAB, t);
    if (t === 'ai' && !ctx.shown) { ctx.shown = true; open(ctx); }
  };
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) select(b.dataset.tab); });
  tabs.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const cur = tabs.querySelector('[aria-selected="true"]').dataset.tab;
    select(e.key === 'Home' ? 'base' : e.key === 'End' ? 'ai' : cur === 'ai' ? 'base' : 'ai', true);
  });
  pane.addEventListener('submit', (e) => { e.preventDefault(); start(ctx, e.target); });
  pane.addEventListener('click', (e) => { if (e.target.closest('[data-ai-again]')) ask(ctx); });
  select(get(TAB) === 'ai' ? 'ai' : 'base');
}

async function keyOf(ctx) {
  if (ctx.key) return ctx.key;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ctx.kind + '|' + JSON.stringify(ctx.data)));
  ctx.key = CACHE + [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
  return ctx.key;
}

async function open(ctx) {
  let saved = null;
  try { saved = JSON.parse(get(await keyOf(ctx)) || 'null'); } catch (e) { saved = null; }
  if (saved && saved.reading) paintReading(ctx, saved); else paintIntro(ctx);
}

function paintIntro(ctx, msg = '') {
  const agreed = get(AGREE) === '1';
  const code = get(CODE);
  const hello = ctx.kind === 'saju'
    ? '안녕, 난 윤슬이야. 네 여덟 글자, 나랑 같이 펼쳐 볼래? 기존 해석이랑은 또 다른 결로 읽어 줄게.'
    : '두 사람의 지도가 나란히 놓였네. 어디서 물결이 반짝이고 어디서 부딪히는지, 내가 같이 읽어 줄게.';
  ctx.pane.innerHTML = `<div class="yw-ai-card">
      <div class="yw-ai-who"><span class="yw-ai-orb" aria-hidden="true"></span><div><p class="yw-ai-name">윤슬</p><p class="yw-ai-role">달빛 물결에서 온 풀이 친구 · AI</p></div></div>
      <p class="yw-ai-say">${hello}</p>
      <form class="yw-ai-form" data-ai-form novalidate>
        <ul class="yw-ai-notes">
          <li>원국 글자·십신·신살 같은 계산 결과와 이름(넣었을 때)만 Google Gemini로 보내요. 생년월일과 태어난 시각은 보내지 않아요.</li>
          <li>무료 등급으로 쓰고 있어서 Google이 보낸 내용을 서비스 개선에 쓸 수 있어요.</li>
          <li>받은 풀이는 이 기기에만 남아요. 중계 서버에는 저장하지 않아요.</li>
          <li>AI가 쓴 오락용 풀이예요. 틀린 말이 섞일 수 있으니 기존 해석과 함께 가볍게 봐 주세요.</li>
        </ul>
        ${agreed ? '' : '<label class="yw-check"><input type="checkbox" name="agree"> 위 내용을 확인했어요</label>'}
        ${code ? '' : '<div class="yw-field"><label for="yw-ai-code">AI 접근 코드</label><input id="yw-ai-code" name="code" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="안내받은 코드"></div>'}
        <p class="yw-error" data-ai-err role="alert">${esc(msg)}</p>
        <button type="submit" class="yw-btn yw-btn--soft yw-btn--block">윤슬에게 풀이 받기</button>
      </form>
    </div>`;
}

function start(ctx, f) {
  const err = f.querySelector('[data-ai-err]');
  if (f.agree && !f.agree.checked) { err.textContent = '안내를 읽고 \'확인했어요\'에 표시해 주세요.'; return; }
  if (f.code) {
    const c = f.code.value.replace(/\D/g, '');
    if (c.length < 4) { err.textContent = '안내받은 AI 접근 코드를 넣어 주세요.'; f.code.focus(); return; }
    set(CODE, c);
  }
  set(AGREE, '1');
  ask(ctx);
}

const WAIT = ['물결 위에 여덟 글자를 띄우는 중이야', '오행의 결을 하나씩 짚어 보는 중이야', '달빛에 대운을 비춰 보는 중이야', '거의 다 읽었어, 조금만'];
const WAIT_M = ['두 지도를 나란히 펼치는 중이야', '서로 주고받는 기운을 짚어 보는 중이야', '다섯 해의 물결을 비춰 보는 중이야', '거의 다 읽었어, 조금만'];

async function ask(ctx) {
  const code = get(CODE);
  if (!code || get(AGREE) !== '1') { paintIntro(ctx); return; }
  const lines = ctx.kind === 'saju' ? WAIT : WAIT_M;
  ctx.pane.innerHTML = `<div class="yw-ai-card yw-ai-wait" aria-busy="true">
      <span class="yw-ai-orb is-busy" aria-hidden="true"></span>
      <p class="yw-ai-say" data-ai-wait role="status">${lines[0]}…</p>
      <p class="yw-ai-sub">보통 10~30초쯤 걸려요. 이 탭을 떠나도 괜찮아요.</p>
    </div>`;
  let n = 0;
  const timer = setInterval(() => {
    const el = ctx.pane.querySelector('[data-ai-wait]');
    if (!el) { clearInterval(timer); return; }
    n = Math.min(n + 1, lines.length - 1);
    el.textContent = lines[n] + '…';
  }, 6000);
  const stop = new AbortController();
  const late = setTimeout(() => stop.abort(), 90000);
  let res, body = {};
  try {
    res = await fetch(AI_URL + '/reading', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, kind: ctx.kind, data: ctx.data }),
      signal: stop.signal,
    });
    body = await res.json().catch(() => ({}));
  } catch (e) {
    console.warn('AI 풀이 요청 실패', e);
    res = null;
  } finally {
    clearInterval(timer);
    clearTimeout(late);
  }
  if (!ctx.pane.isConnected) return;
  if (res && res.ok && body.reading) {
    const saved = { at: Date.now(), model: body.model, reading: body.reading };
    keep(await keyOf(ctx), saved);
    paintReading(ctx, saved);
    return;
  }
  const why = body.error;
  if (why === 'bad_code') { set(CODE, null); paintIntro(ctx, 'AI 접근 코드가 맞지 않아요. 다시 넣어 주세요.'); return; }
  const msg = !res ? '윤슬에게 닿지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'
    : why === 'locked' ? '코드를 여러 번 틀려서 오늘은 잠겼어요. 내일 다시 해 주세요.'
      : why === 'limit' ? '오늘 받을 수 있는 풀이를 다 썼어요. 내일 다시 와 줘요.'
        : why === 'busy' ? '윤슬이 지금 너무 바빠요(무료 사용량이 잠깐 찼어요). 1~2분 뒤에 다시 눌러 주세요.'
          : why === 'no_key' ? 'AI 연결 준비가 아직 덜 됐어요. 관리자에게 알려 주세요.'
            : '풀이를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.';
  paintIntro(ctx, msg);
}

function keep(key, saved) {
  set(key, JSON.stringify(saved));
  let idx = [];
  try { idx = JSON.parse(get(INDEX) || '[]'); } catch (e) { idx = []; }
  idx = [key, ...idx.filter((k) => k !== key)];
  idx.slice(KEEP_MAX).forEach((k) => set(k, null));
  set(INDEX, JSON.stringify(idx.slice(0, KEEP_MAX)));
}

const paras = (s) => String(s || '').split(/\n\s*\n|\n/).map((t) => t.trim()).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('');

function paintReading(ctx, saved) {
  const r = saved.reading;
  const d = new Date(saved.at);
  const when = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  ctx.pane.innerHTML = `<article class="yw-ai-read">
      <header class="yw-ai-head"><span class="yw-ai-orb" aria-hidden="true"></span><div><p class="yw-ai-kicker">윤슬의 풀이</p><h3>${esc(r.title || '윤슬이 읽은 지도')}</h3></div></header>
      ${r.greeting ? `<p class="yw-ai-greet">${esc(r.greeting)}</p>` : ''}
      ${(r.sections || []).map((s) => `<section class="yw-ai-sec"><h4>${esc(s.heading)}</h4>${paras(s.body)}</section>`).join('')}
      ${r.tip ? `<div class="yw-ai-tip"><b>오늘의 작은 한 걸음</b><p>${esc(r.tip)}</p></div>` : ''}
      ${r.closing ? `<p class="yw-ai-close">${esc(r.closing)}</p>` : ''}
      <footer class="yw-ai-foot"><span>${when}에 받은 풀이 · 이 기기에 저장됨</span><button type="button" class="yw-btn yw-btn--line" data-ai-again>새로 받기</button></footer>
      <p class="yw-ai-disc">AI(Google Gemini)가 연월명리의 계산 결과를 바탕으로 쓴 오락용 풀이예요. 같은 원국도 받을 때마다 표현이 달라질 수 있어요.</p>
    </article>`;
}
