// 연월명리 — 공통 (출입 확인, 머리말, 글자 카드)
// 로그인·승인·검사 코드 잠금은 AZIT : Star&Moon 것을 그대로 쓴다.
import { ready, accessStatus, onUser, signOut, isDemo, myRole, ROLE_NAME } from '../../assets/js/backend.js';
import { requireUnlock, relockAll, reveal } from '../../assets/js/lock.js';
import { STEMS, BRANCHES, ELEMENTS, TEN_GOD_INFO, STAGE_INFO, SHINSAL, PILLAR_INFO, TWELVE_INFO } from './content.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const EL_CLASS = { 목: 'el-wood', 화: 'el-fire', 토: 'el-earth', 금: 'el-metal', 수: 'el-water' };

const LOGIN = new URL('../../login.html', import.meta.url).href;

// 승인된 상담사만. 아니면 AZIT 로그인 화면으로 보냈다가 이 화면으로 돌아온다.
export async function enter(page) {
  await ready();
  const st = await accessStatus();
  if (!st.user || !st.approved) {
    location.replace(`${LOGIN}?next=${encodeURIComponent(`yeonwol/${page}`)}`);
    return null;
  }
  onUser((u) => { if (u === null) location.replace(LOGIN); });
  mountHeader(page, st);
  await requireUnlock('test', {
    name: st.member && st.member.name,
    links: [{ href: '../index.html', text: 'AZIT 검사실로' }],
  });
  reveal();
  return st;
}

function mountHeader(page, st) {
  const h = document.createElement('header');
  h.className = 'site-header yw-header';
  h.innerHTML = `<div class="wrap header-inner">
    <a class="brand yw-brand" href="index.html" aria-label="연월명리 처음으로">
      <span class="yw-seal" aria-hidden="true">命</span>
      <span class="yw-brand-text"><span class="yw-brand-word">연월명리</span><span class="yw-brand-sub">AZIT 산하</span></span>
    </a>
    <nav class="site-nav" aria-label="주 메뉴">
      <a href="index.html" ${page === 'index.html' ? 'aria-current="page"' : ''}>사주<span class="yw-wide"> 보기</span></a>
      <a href="learn.html" ${page === 'learn.html' ? 'aria-current="page"' : ''}>개념<span class="yw-wide"> 사전</span></a>
      <a href="../index.html" aria-label="AZIT 검사실">AZIT</a>
    </nav>
    <div class="account" data-account></div>
  </div>`;
  document.body.prepend(h);
  if (isDemo) {
    const bar = document.createElement('div');
    bar.className = 'demo-bar';
    bar.innerHTML = '체험 모드예요. 로그인이 이 기기 안에서만 동작해요. <a href="../login.html?demo=0">체험 끝내기</a>';
    h.after(bar);
  }
  const acc = h.querySelector('[data-account]');
  const u = st.user;
  const initial = esc((u.name || '?').trim().charAt(0));
  acc.innerHTML = `<button type="button" class="avatar-btn" aria-haspopup="true" aria-expanded="false" aria-label="${esc(u.name)} 계정 메뉴">${
    u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : initial}</button>
    <div class="account-menu" data-open="false">
      <div class="who"><strong>${esc(u.name)}</strong><span>${esc(u.email)}</span><em class="role-chip" data-role hidden></em></div>
      <a href="../index.html">AZIT 검사실</a>
      <button type="button" data-logout>로그아웃</button>
    </div>`;
  const btn = acc.querySelector('.avatar-btn');
  const menu = acc.querySelector('.account-menu');
  btn.addEventListener('click', () => {
    const open = menu.dataset.open !== 'true';
    menu.dataset.open = String(open);
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-account]')) { menu.dataset.open = 'false'; btn.setAttribute('aria-expanded', 'false'); }
  });
  acc.querySelector('[data-logout]').addEventListener('click', async () => {
    relockAll();
    await signOut();
    location.href = LOGIN;
  });
  myRole().then((role) => {
    const chip = acc.querySelector('[data-role]');
    if (!role) return;
    chip.textContent = ROLE_NAME[role];
    chip.dataset.role = role;
    chip.hidden = false;
  }).catch(() => {});

  const f = document.createElement('footer');
  f.className = 'site-footer';
  f.innerHTML = '<div class="wrap"><p><strong>연월명리</strong> · AZIT : Star&amp;Moon 산하</p><p style="margin-top:6px">사주의 구조를 함께 읽고 배우는 곳</p></div>';
  document.body.appendChild(f);
}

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
  s.querySelector('[data-body]').innerHTML = html;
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
