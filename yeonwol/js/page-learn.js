// 연월명리 — 개념 사전
import { enter, esc, EL_CLASS, openCard, stemCard, branchCard, elementCard, godCard, salCard, stageCard, pillarCard, twelveCard } from './common.js';
import { STEMS, BRANCHES, ELEMENTS, TEN_GOD_INFO, STAGE_INFO, SHINSAL, PILLAR_INFO, TWELVE_INFO } from './content.js';
import { SAL_ORDER } from './saju.js';

const TABS = [
  { id: 'el', name: '오행' },
  { id: 'stem', name: '천간' },
  { id: 'branch', name: '지지' },
  { id: 'god', name: '십신' },
  { id: 'sal', name: '신살' },
  { id: 'twelve', name: '12신살' },
  { id: 'stage', name: '12운성' },
  { id: 'pillar', name: '네 기둥' },
];

const tabs = document.querySelector('[data-tabs]');
const panel = document.querySelector('[data-panel]');

const tile = (attrs, big, title, sub, cls = '') =>
  `<button type="button" class="yw-tile ${cls}" ${attrs}><span class="yw-tile-big">${big}</span><span class="yw-tile-title">${title}</span><span class="yw-tile-sub">${sub}</span></button>`;

const PANELS = {
  el: () => `<p class="yw-panel-lead">세상을 이루는 다섯 기운이에요. 목은 화를, 화는 토를, 토는 금을, 금은 수를, 수는 목을 낳고(상생), 목은 토를, 토는 수를, 수는 화를, 화는 금을, 금은 목을 누릅니다(상극).</p>
    ${cycleSvg()}
    <div class="yw-grid">${Object.entries(ELEMENTS).map(([k, e]) => tile(`data-el="${k}"`, e.han, `${k} · ${esc(e.short)}`, `${e.season} · ${e.dir}`, EL_CLASS[k])).join('')}</div>`,
  stem: () => `<p class="yw-panel-lead">하늘의 기운 열 가지예요. 오행이 각각 양과 음으로 나뉘어 열이 돼요. 태어난 날의 천간(일간)이 사주의 주인인 '나'예요.</p>
    <div class="yw-grid">${Object.entries(STEMS).map(([g, s]) => tile(`data-stem="${g}"`, g, `${s.ko} · ${esc(s.image)}`, `${s.yang ? '양' : '음'}${s.el} · ${esc(s.key)}`, EL_CLASS[s.el])).join('')}</div>`,
  branch: () => `<p class="yw-panel-lead">땅의 기운 열두 가지예요. 띠와 달, 시간이 모두 지지로 정해져요. 지지 속에는 천간이 숨어 있는데 이를 지장간이라고 해요.</p>
    <div class="yw-grid">${Object.entries(BRANCHES).map(([z, b]) => tile(`data-branch="${z}"`, z, `${b.ko} · ${esc(b.animal)}`, `${b.el} · ${esc(b.time)}`, EL_CLASS[b.el])).join('')}</div>`,
  god: () => `<p class="yw-panel-lead">일간(나)과 다른 글자의 관계를 열 가지로 나눈 거예요. 같은 오행이면 비겁, 내가 낳으면 식상, 내가 누르면 재성, 나를 누르면 관성, 나를 낳으면 인성이고, 음양이 같은지에 따라 둘씩 나뉘어요.</p>
    <div class="yw-grid">${Object.entries(TEN_GOD_INFO).map(([k, t]) => tile(`data-god="${k}"`, k.slice(0, 1), `${k} <small>${t.group}</small>`, esc(t.key))).join('')}</div>`,
  sal: () => `<p class="yw-panel-lead">특정 글자의 조합에 붙이는 별칭이에요. 학파마다 기준이 조금씩 달라서, 연월명리는 어떤 기준으로 찾았는지 함께 적어요. 전통 풀이는 직설적으로 그대로 적고, 성향으로 읽는 풀이를 나란히 뒀어요.</p>
    <div class="yw-grid">${SAL_ORDER.map((id) => [id, SHINSAL[id]]).map(([id, s]) => tile(`data-sal="${id}"`, s.han.slice(0, 2), `${s.name}`, s.tone === 'good' ? '길신' : s.tone === 'hard' ? '흉살' : '길흉이 함께', `is-${s.tone}`)).join('')}</div>`,
  twelve: () => `<p class="yw-panel-lead">연지(또는 일지)가 속한 삼합을 기준으로 열두 지지에 차례로 붙이는 이름이에요. 겁살에서 시작해 화개살로 끝나요. 년살은 도화, 역마살·화개살은 신살의 역마·화개와 같아요.</p>
    <div class="yw-grid">${Object.entries(TWELVE_INFO).map(([k, t], i) => tile(`data-twelve="${k}"`, String(i + 1), `${k} <small>${esc(t.han)}</small>`, esc(t.now.split('.')[0]))).join('')}</div>`,
  stage: () => `<p class="yw-panel-lead">일간이 각 지지에서 얼마나 힘을 받는지를 사람의 한살이에 빗대어 열둘로 나눈 거예요.</p>
    <div class="yw-grid">${Object.keys(STAGE_INFO).map((k, i) => tile(`data-stage="${k}"`, String(i + 1), k, esc(STAGE_INFO[k].split('.')[0]))).join('')}</div>`,
  pillar: () => `<p class="yw-panel-lead">사주(四柱)는 네 기둥이라는 뜻이에요. 태어난 해·달·날·시를 각각 천간 하나와 지지 하나로 적어 모두 여덟 글자(팔자)가 돼요.</p>
    <div class="yw-grid">${Object.entries(PILLAR_INFO).map(([k, p]) => tile(`data-pillar="${k}"`, p.name.slice(0, 1), p.name, esc(p.age))).join('')}</div>`,
};

function cycleSvg() {
  const names = ['목', '화', '토', '금', '수'];
  const pts = names.map((_, i) => {
    const a = (-90 + i * 72) * Math.PI / 180;
    return [150 + 100 * Math.cos(a), 140 + 100 * Math.sin(a)];
  });
  const arrow = (a, b, cls) => {
    const [x1, y1] = a, [x2, y2] = b;
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    return `<line class="${cls}" x1="${x1 + ux * 30}" y1="${y1 + uy * 30}" x2="${x2 - ux * 32}" y2="${y2 - uy * 32}" marker-end="url(#${cls}-m)"/>`;
  };
  const gen = pts.map((p, i) => arrow(p, pts[(i + 1) % 5], 'yw-gen')).join('');
  const ctl = pts.map((p, i) => arrow(p, pts[(i + 2) % 5], 'yw-ctl')).join('');
  return `<figure class="yw-cycle"><svg viewBox="0 0 300 290" role="img" aria-label="오행 상생(바깥 원을 따라)과 상극(안쪽 별 모양) 그림">
    <defs><marker id="yw-gen-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2e9d5b"/></marker>
    <marker id="yw-ctl-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>
    ${gen}${ctl}
    ${pts.map(([x, y], i) => `<g class="yw-node ${EL_CLASS[names[i]]}"><circle cx="${x}" cy="${y}" r="26"/><text x="${x}" y="${y + 6}" text-anchor="middle">${ELEMENTS[names[i]].han}</text></g>`).join('')}
  </svg><figcaption><span class="yw-key-gen">초록 화살표</span> 상생 · <span class="yw-key-ctl">빨간 화살표</span> 상극</figcaption></figure>`;
}

function show(id) {
  tabs.querySelectorAll('[role=tab]').forEach((t) => {
    const on = t.dataset.tab === id;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  panel.innerHTML = `<div role="tabpanel" aria-label="${TABS.find((t) => t.id === id).name}">${PANELS[id]()}</div>`;
  history.replaceState(null, '', `#${id}`);
}

tabs.innerHTML = TABS.map((t) => `<button type="button" role="tab" data-tab="${t.id}">${t.name}</button>`).join('');
tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) show(b.dataset.tab); });
tabs.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const list = [...tabs.querySelectorAll('[role=tab]')];
  const i = list.findIndex((t) => t.getAttribute('aria-selected') === 'true');
  const n = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
  show(n.dataset.tab);
  n.focus();
});

panel.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.el) openCard(elementCard(b.dataset.el));
  else if (b.dataset.stem) openCard(stemCard(b.dataset.stem));
  else if (b.dataset.branch) openCard(branchCard(b.dataset.branch));
  else if (b.dataset.god) openCard(godCard(b.dataset.god));
  else if (b.dataset.sal) openCard(salCard(b.dataset.sal));
  else if (b.dataset.stage) openCard(stageCard(b.dataset.stage));
  else if (b.dataset.twelve) openCard(twelveCard(b.dataset.twelve));
  else if (b.dataset.pillar) openCard(pillarCard(b.dataset.pillar));
});

window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.some((t) => t.id === h)) show(h); });
const start = location.hash.slice(1);
show(TABS.some((t) => t.id === start) ? start : 'el');
enter('learn.html');
