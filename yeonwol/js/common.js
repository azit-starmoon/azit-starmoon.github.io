// 연월명리 — 공통 (글자 카드). 바깥 틀과 출입 확인은 shell.js에 있다.
import { esc } from './shell.js';
import { linkTerms } from './terms.js';
import { STEMS, BRANCHES, ELEMENTS, TEN_GOD_INFO, STAGE_INFO, SHINSAL, PILLAR_INFO, TWELVE_INFO } from './content.js';

export { enter, esc } from './shell.js';
export const EL_CLASS = { 목: 'el-wood', 화: 'el-fire', 토: 'el-earth', 금: 'el-metal', 수: 'el-water' };

// ── 글자 카드 (아래에서 올라오는 설명) ──────────────
let sheet = null;
function ensureSheet() {
  if (sheet) return sheet;
  sheet = document.createElement('div');
  sheet.className = 'yw-sheet';
  sheet.hidden = true;
  sheet.innerHTML = `<div class="yw-sheet-backdrop" data-close></div>
    <div class="yw-sheet-card" role="dialog" aria-modal="true" aria-labelledby="yw-sheet-title">
      <button type="button" class="yw-sheet-x" data-close aria-label="닫기">×</button>
      <div data-body></div>
    </div>`;
  sheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closeCard(); return; }
    const b = e.target.closest('button');
    if (b && b.dataset.sal) openCard(salCard(b.dataset.sal), true);
    else if (b && b.dataset.twelve) openCard(twelveCard(b.dataset.twelve), true);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });
  document.body.appendChild(sheet);
  return sheet;
}
let lastFocus = null;
export function openCard(html, inner = false) {
  const s = ensureSheet();
  if (!inner) lastFocus = document.activeElement;
  s.querySelector('.yw-sheet-card').scrollTop = 0;
  const body = s.querySelector('[data-body]');
  body.innerHTML = html;
  const title = body.querySelector('#yw-sheet-title');
  linkTerms(body, title ? title.textContent : '');
  s.hidden = false;
  document.documentElement.classList.add('yw-sheet-open');
  requestAnimationFrame(() => s.classList.add('is-open'));
  s.querySelector('.yw-sheet-x').focus();
}
export function closeCard() {
  if (!sheet || sheet.hidden) return;
  sheet.classList.remove('is-open');
  document.documentElement.classList.remove('yw-sheet-open');
  setTimeout(() => { sheet.hidden = true; }, 180);
  if (lastFocus) lastFocus.focus();
}

const facts = (rows) => `<dl class="yw-facts">${rows.filter((r) => r[1]).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;

const josa = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 ? '이' : '가'; };

// 자리(기둥) 이야기: 어느 기둥의 천간/지지인지
function placeBlock(key, part, god) {
  if (!key) return '';
  const p = PILLAR_INFO[key];
  const t = god && TEN_GOD_INFO[god];
  const where = `${p.name} ${part}`;
  const line = t
    ? `${p.people}의 자리이자 ${p.age}를 보여 주는 곳에 <strong>${esc(god)}</strong>${josa(god)} 있어요. 이 시기와 관계에서 ${esc(t.key.replace(/ · /g, ', '))}의 모습이 두드러지기 쉬워요.`
    : `${esc(p.body)}`;
  return `<div class="yw-card-place"><p class="yw-card-kicker">이 자리에서는 · ${esc(where)}</p><p>${line}</p></div>`;
}

function salChips(list) {
  if (!list || !list.length) return '';
  return `<div class="yw-card-sub"><p class="yw-card-kicker">이 기둥의 신살</p><div class="yw-chip-row">${list.map((x) => `<button type="button" class="yw-sal-chip is-${SHINSAL[x.id].tone}" data-sal="${x.id}">${esc(SHINSAL[x.id].name)}</button>`).join('')}</div></div>`;
}

// ctx: { key, pillar, sals }
export function stemCard(g, god, ctx = {}) {
  const s = STEMS[g];
  const e = ELEMENTS[s.el];
  return `<p class="yw-card-kicker">천간 · ${s.yang ? '양' : '음'}의 ${s.el}${ctx.key ? ` · ${esc(PILLAR_INFO[ctx.key].name)}` : ''}</p>
    <h2 id="yw-sheet-title" class="yw-card-title"><span class="yw-glyph-big ${EL_CLASS[s.el]}">${g}</span>${s.ko} · ${esc(s.image)}</h2>
    <p class="yw-card-key">${esc(s.key)}</p>
    <p>${esc(s.body)}</p>
    ${facts([['오행', `${s.el}(${e.han}) · ${e.short}`], ['음양', s.yang ? '양: 드러나고 뻗는 쪽' : '음: 모으고 다듬는 쪽'], ['계절', e.season]])}
    ${god === '일간' ? '<p class="yw-note">이 글자가 일간, 곧 사주의 주인인 \'나\'예요. 나머지 글자의 십신은 모두 이 글자를 기준으로 정해져요.</p>' : placeBlock(ctx.key, '천간', god)}
    ${god && god !== '일간' ? godBlock(god) : ''}`;
}

export function branchCard(z, p, ctx = {}) {
  const b = BRANCHES[z];
  const tw = p && p.twelve ? `<div class="yw-card-sub"><p class="yw-card-kicker">12신살</p>
      ${[['연지 기준', p.twelve.year], ['일지 기준', p.twelve.day]].map(([k, n]) => `<p><button type="button" class="yw-link" data-twelve="${esc(n)}">${esc(n)}</button> <small>${k}</small> · ${esc(TWELVE_INFO[n].now)}</p>`).join('')}</div>` : '';
  return `<p class="yw-card-kicker">지지 · ${b.el} · ${esc(b.animal)}${ctx.key ? ` · ${esc(PILLAR_INFO[ctx.key].name)}` : ''}</p>
    <h2 id="yw-sheet-title" class="yw-card-title"><span class="yw-glyph-big ${EL_CLASS[b.el]}">${z}</span>${b.ko} · ${esc(b.animal)}</h2>
    <p class="yw-card-key">${esc(b.key)}</p>
    <p>${esc(b.body)}</p>
    ${facts([['계절(달)', b.month], ['시간', b.time], ['지장간', p ? p.hidden.map((h) => `${h.gan}(${STEMS[h.gan].ko}, ${h.god})`).join(' · ') : ''], ['12운성', p ? p.stage : '']])}
    ${p ? placeBlock(ctx.key, '지지', p.zhiGod) : ''}
    ${p ? godBlock(p.zhiGod, '지지 속 정기(본기)로 본 십신') : ''}
    ${p ? `<p class="yw-note"><strong>12운성 ${esc(p.stage)}</strong> · ${esc(STAGE_INFO[p.stage])}</p>` : ''}
    ${tw}
    ${salChips(ctx.sals)}`;
}

function godBlock(god, label = '십신') {
  const t = TEN_GOD_INFO[god];
  return `<div class="yw-card-sub"><p class="yw-card-kicker">${esc(label)}</p>
    <h3>${esc(god)} <small>${esc(t.group)}</small></h3>
    <p class="yw-card-key">${esc(t.key)}</p><p>${esc(t.body)}</p>
    ${facts([['관계', t.rel], ['사람', t.people]])}
    ${t.good ? `<p class="yw-note"><strong>강점</strong> ${esc(t.good)}</p><p class="yw-note"><strong>살필 점</strong> ${esc(t.care)}</p>` : ''}</div>`;
}

export function godCard(god) {
  const t = TEN_GOD_INFO[god];
  return `<p class="yw-card-kicker">십신 · ${esc(t.group)}</p>
    <h2 id="yw-sheet-title" class="yw-card-title">${esc(god)}</h2>
    <p class="yw-card-key">${esc(t.key)}</p><p>${esc(t.body)}</p>
    ${facts([['관계', t.rel], ['사람', t.people]])}
    ${t.good ? `<p class="yw-note"><strong>강점</strong> ${esc(t.good)}</p><p class="yw-note"><strong>살필 점</strong> ${esc(t.care)}</p>` : ''}`;
}

export function twelveCard(name, where = '') {
  const t = TWELVE_INFO[name];
  return `<p class="yw-card-kicker">12신살</p>
    <h2 id="yw-sheet-title" class="yw-card-title">${esc(name)} <small>${esc(t.han)}</small></h2>
    ${where ? `<p class="yw-sal-where">${esc(where)}</p>` : ''}
    <div class="yw-sal-old"><p class="yw-card-kicker">전통 풀이</p><p>${esc(t.old)}</p></div>
    <div class="yw-sal-now"><p class="yw-card-kicker">성향으로 읽기</p><p>${esc(t.now)}</p></div>
    <p class="yw-note"><strong>찾는 법</strong> 연지(또는 일지)가 속한 삼합(申子辰·寅午戌·巳酉丑·亥卯未)을 기준으로, 겁살부터 재살·천살·지살·년살·월살·망신살·장성살·반안살·역마살·육해살·화개살 순서로 열두 지지에 이름을 붙여요.</p>`;
}

export function elementCard(name) {
  const e = ELEMENTS[name];
  return `<p class="yw-card-kicker">오행</p>
    <h2 id="yw-sheet-title" class="yw-card-title"><span class="yw-glyph-big ${EL_CLASS[name]}">${e.han}</span>${name} · ${esc(e.short)}</h2>
    <p>${esc(e.body)}</p>
    ${facts([['계절', e.season], ['방향', e.dir], ['색', e.color], ['몸', e.organ], ['생하는 것', `${name}생${e.gen}`], ['극하는 것', `${name}극${e.ctrl}`]])}
    <p class="yw-note"><strong>많을 때</strong> ${esc(e.many)}</p>
    <p class="yw-note"><strong>적을 때</strong> ${esc(e.few)}</p>`;
}

export function salCard(id, hit) {
  const s = SHINSAL[id];
  return `<p class="yw-card-kicker">신살 · ${s.tone === 'good' ? '길신' : s.tone === 'hard' ? '흉살' : '길흉이 함께'}</p>
    <h2 id="yw-sheet-title" class="yw-card-title">${esc(s.name)} <small>${esc(s.han)}</small></h2>
    ${hit ? `<p class="yw-sal-where">${esc(hit)}</p>` : ''}
    <div class="yw-sal-old"><p class="yw-card-kicker">전통 풀이</p><p>${esc(s.old)}</p></div>
    <div class="yw-sal-now"><p class="yw-card-kicker">성향으로 읽기</p><p>${esc(s.now)}</p></div>
    <p class="yw-note"><strong>찾는 법</strong> ${esc(s.how)}</p>`;
}

export function stageCard(name) {
  return `<p class="yw-card-kicker">12운성</p><h2 id="yw-sheet-title" class="yw-card-title">${esc(name)}</h2><p>${esc(STAGE_INFO[name])}</p>
    <p class="yw-note">12운성은 일간이 각 지지에서 얼마나 힘을 받는지를 사람의 한살이(태어나 자라고 늙고 다시 태어남)에 빗댄 거예요.</p>`;
}

export function pillarCard(key) {
  const p = PILLAR_INFO[key];
  return `<p class="yw-card-kicker">기둥</p><h2 id="yw-sheet-title" class="yw-card-title">${esc(p.name)}</h2><p>${esc(p.body)}</p>
    ${facts([['시기', p.age], ['사람', p.people]])}`;
}
