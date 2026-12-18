// 연월명리 — 사주 보기
import { enter, esc, EL_CLASS, openCard, stemCard, branchCard, elementCard, salCard, stageCard, pillarCard, godCard, twelveCard } from './common.js';
import { compute, CITIES, EL_KO, PILLAR_KO, ganEl, zhiEl, zi, ganKo, zhiKo, ZHI_ANIMAL, tenGod, mainHidden, stage } from './saju.js';
import { STEMS, SHINSAL, ELEMENTS } from './content.js';
import { keep, loadSaved, forget, birthText, idOf } from './box.js';
import { needBlock } from './need-view.js';
import { portraitBlock, timelineBlock } from './portrait.js';
import { aiPanes, mountAi, sajuData } from './ai-view.js';

const form = document.querySelector('[data-form]');
const out = document.querySelector('[data-result]');
const err = document.querySelector('[data-error]');
let current = null;

// 출생지
const sel = form.querySelector('[data-cities]');
sel.innerHTML = CITIES.map(([n, lon]) => `<option value="${lon}">${n}</option>`).join('') + '<option value="127.5">기타 (경도 127.5도로 봐요)</option>';

form.addEventListener('change', (e) => {
  if (e.target.name === 'calendar') form.querySelector('[data-leap]').hidden = form.calendar.value !== 'lunar';
  if (e.target.name === 'unknown') form.time.disabled = e.target.checked;
  if (current && ['trueSolar', 'zi', 'salBase'].includes(e.target.name)) run(false);
});

// 숫자만 넣어도 보기 좋게
form.birth.addEventListener('input', () => {
  const d = form.birth.value.replace(/\D/g, '').slice(0, 8);
  form.birth.value = d.length > 6 ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}` : d.length > 4 ? `${d.slice(0, 4)}.${d.slice(4)}` : d;
});
form.time.addEventListener('input', () => {
  const d = form.time.value.replace(/\D/g, '').slice(0, 4);
  form.time.value = d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
});

function readForm() {
  const b = form.birth.value.replace(/\D/g, '');
  if (b.length !== 8) return { error: '생년월일을 8자리로 넣어 주세요. 예: 19900515' };
  const y = +b.slice(0, 4), m = +b.slice(4, 6), d = +b.slice(6, 8);
  if (y < 1900 || y > 2100) return { error: '1900년부터 2100년 사이로 넣어 주세요.' };
  if (m < 1 || m > 12 || d < 1 || d > 31) return { error: '날짜를 다시 확인해 주세요.' };
  const cal = form.calendar.value;
  if (cal === 'solar') {
    const t = new Date(Date.UTC(y, m - 1, d));
    if (t.getUTCMonth() !== m - 1) return { error: '없는 날짜예요. 다시 확인해 주세요.' };
  }
  let time = '';
  if (!form.unknown.checked) {
    const t = form.time.value.replace(/\D/g, '');
    if (t.length !== 4) return { error: '태어난 시각을 4자리로 넣어 주세요. 예: 1430 (모르면 \'시각을 몰라요\'를 눌러 주세요)' };
    const hh = +t.slice(0, 2), mm = +t.slice(2);
    if (hh > 23 || mm > 59) return { error: '시각을 다시 확인해 주세요. 00:00부터 23:59까지예요.' };
    time = `${t.slice(0, 2)}:${t.slice(2)}`;
  }
  return {
    name: form.name.value.trim(),
    gender: form.gender.value,
    calendar: cal,
    leap: cal === 'lunar' && form.leap.checked,
    y, m, d, time,
    lon: +form.city.value,
    city: form.city.selectedOptions[0].textContent,
    trueSolar: form.trueSolar.checked,
    zi: form.zi.value,
    salBase: form.salBase.value,
  };
}

form.addEventListener('submit', (e) => { e.preventDefault(); run(true); });

function run(scroll, save = scroll) {
  const inp = readForm();
  if (inp.error) { err.textContent = inp.error; return; }
  err.textContent = '';
  try {
    current = compute(inp);
  } catch (e2) {
    console.error(e2);
    err.textContent = '계산하지 못했어요. 날짜를 다시 확인해 주세요. (음력 윤달이 없는 달일 수 있어요)';
    return;
  }
  render(current);
  out.hidden = false;
  const ml = out.querySelector('[data-match-link]');
  if (ml) ml.href = `match.html?a=${encodeURIComponent(idOf(inp))}`;
  if (save) remember(inp, current);
  if (scroll) out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

const ORDER = ['hour', 'day', 'month', 'year'];

function glyph(ch, el, attrs) {
  return `<button type="button" class="yw-glyph ${EL_CLASS[el]}" ${attrs}><span class="yw-han">${ch}</span><span class="yw-ko">${ch in STEMS ? ganKo(ch) : zhiKo(ch)}<i>${el}</i></span></button>`;
}

function render(r) {
  const p = r.pillars;
  const inp = r.input;
  const me = STEMS[r.me];
  const offsetNote = r.clockOffset === 600 ? '서머타임 기간이라 1시간을 빼서 봤어요.' : r.clockOffset === 510 ? '그 시기 표준시(UTC+8:30)에 맞춰 봤어요.' : '';
  const timeLine = r.known
    ? `${inp.time} 출생${inp.trueSolar ? ` · ${esc(inp.city)} 경도 보정 후 ${r.localTime}` : ''}${offsetNote ? ` · ${offsetNote}` : ''}`
    : '태어난 시각을 몰라서 시주 없이 여섯 글자로 봤어요.';

  // 원국표: 행 단위로 그려서 네 기둥의 칸 높이가 늘 같게 한다
  const cells = (label, fn, cls = '') => `<div class="yw-cell yw-cell--label ${cls}">${label}</div>${ORDER.map((k) => {
    const x = p[k];
    const me = k === 'day' ? ' is-me' : '';
    return `<div class="yw-cell ${cls}${me}${x ? '' : ' is-empty'}">${x ? fn(x, k) : (cls === 'yw-r-glyph' ? '<div class="yw-glyph yw-glyph--empty">?</div>' : '')}</div>`;
  }).join('')}`;
  const salsOf = (k) => r.shinsal.filter((s) => s.at.includes(k));
  const chartRows = [
    `<div class="yw-cell yw-cell--label yw-r-head"></div>${ORDER.map((k) => `<div class="yw-cell yw-r-head${k === 'day' ? ' is-me is-top' : ''}"><button type="button" class="yw-col-head" data-pillar="${k}">${PILLAR_KO[k]}</button></div>`).join('')}`,
    cells('십신', (x) => `<button type="button" class="yw-god" data-god="${esc(x.ganGod)}" ${x.ganGod === '일간' ? 'disabled' : ''}>${esc(x.ganGod === '일간' ? '나 (일간)' : x.ganGod)}</button>`),
    cells('천간', (x, k) => glyph(x.gan, EL_KO[ganEl(x.gan)], `data-stem="${x.gan}" data-p="${k}" aria-label="${PILLAR_KO[k]} 천간 ${ganKo(x.gan)}"`), 'yw-r-glyph'),
    cells('지지', (x, k) => glyph(x.zhi, EL_KO[zhiEl(x.zhi)], `data-branch="${x.zhi}" data-p="${k}" aria-label="${PILLAR_KO[k]} 지지 ${zhiKo(x.zhi)}"`), 'yw-r-glyph'),
    cells('십신', (x) => `<button type="button" class="yw-god" data-god="${esc(x.zhiGod)}">${esc(x.zhiGod)}</button>`),
    cells('지장간', (x) => `<div class="yw-hidden">${x.hidden.map((h) => `<span class="${EL_CLASS[EL_KO[ganEl(h.gan)]]}">${h.gan}</span>`).join('')}</div>`),
    cells('12운성', (x) => `<button type="button" class="yw-stage" data-stage="${esc(x.stage)}">${esc(x.stage)}</button>`),
    cells('12신살', (x, k) => `<div class="yw-twelve"><button type="button" data-twelve="${esc(x.twelve.year)}" data-tw-where="${PILLAR_KO[k]} · 연지 기준">${esc(x.twelve.year)}</button><button type="button" data-twelve="${esc(x.twelve.day)}" data-tw-where="${PILLAR_KO[k]} · 일지 기준">${esc(x.twelve.day)}</button></div>`),
    cells('신살', (x, k) => `<div class="yw-sals">${salsOf(k).map((s) => `<button type="button" class="yw-sal-chip is-${SHINSAL[s.id].tone}" data-sal="${s.id}">${esc(SHINSAL[s.id].name)}</button>`).join('')}</div>`, 'yw-r-sal is-bottom'),
  ].join('');

  // 오행 분포
  const total = r.count.reduce((a, b) => a + b, 0);
  const maxC = Math.max(...r.count, 1);
  const bars = r.count.map((c, i) => {
    const name = EL_KO[i];
    return `<button type="button" class="yw-el-row" data-el="${name}">
      <span class="yw-el-name ${EL_CLASS[name]}">${ELEMENTS[name].han} ${name}</span>
      <span class="yw-el-track"><span class="yw-el-fill ${EL_CLASS[name]}" style="width:${(c / maxC) * 100}%"></span></span>
      <span class="yw-el-num">${c}</span></button>`;
  }).join('');
  const missing = r.count.map((c, i) => (c === 0 ? EL_KO[i] : null)).filter(Boolean);
  const strong = r.count.map((c, i) => (c >= 3 ? EL_KO[i] : null)).filter(Boolean);
  const elNote = [
    strong.length ? `${strong.join('·')} 기운이 많아요(${strong.map((n) => r.count[EL_KO.indexOf(n)]).join('·')}개). ${ELEMENTS[strong[0]].many}` : '',
    missing.length ? `${missing.join('·')} 기운이 원국에 없어요. ${ELEMENTS[missing[0]].few}` : '',
  ].filter(Boolean).join(' ');

  // 신살 목록
  const salList = r.shinsal.length
    ? r.shinsal.map((s) => {
      const info = SHINSAL[s.id];
      return `<li><button type="button" class="yw-sal-item is-${info.tone}" data-sal="${s.id}">
        <span class="yw-sal-name">${esc(info.name)} <small>${esc(info.han)}</small></span>
        <span class="yw-sal-at">${s.at.map((a) => PILLAR_KO[a]).join(' · ')} · ${esc(s.basis)}</span>
        <span class="yw-sal-old-line">${esc(info.old)}</span></button></li>`;
    }).join('')
    : '<li class="yw-empty">이 원국에는 연월명리가 보는 신살이 붙지 않았어요.</li>';

  // 대운
  const dw = r.daewoon.length ? `<section class="yw-block" aria-labelledby="dw-t">
      <div class="yw-block-head"><h2 id="dw-t">대운</h2><p>10년마다 바뀌는 큰 흐름이에요. ${r.daewoonStart ? `대운수 ${r.daewoonStart.su}, ${r.daewoonForward ? '순행' : '역행'}. 나이는 한국 나이예요.` : ''}</p></div>
      <div class="yw-dw" role="list">${r.daewoon.map((d) => {
        const now = r.age >= d.age && r.age < d.age + 10;
        return `<div class="yw-dw-col${now ? ' is-now' : ''}" role="listitem">
          <span class="yw-dw-age">${d.age}세${now ? ' · 지금' : ''}</span>
          <button type="button" class="yw-dw-god" data-god="${esc(d.ganGod)}">${esc(d.ganGod)}</button>
          ${glyph(d.gan, EL_KO[ganEl(d.gan)], `data-stem="${d.gan}" aria-label="대운 천간 ${ganKo(d.gan)}"`)}
          ${glyph(d.zhi, EL_KO[zhiEl(d.zhi)], `data-branch="${d.zhi}" aria-label="대운 지지 ${zhiKo(d.zhi)}"`)}
          <button type="button" class="yw-dw-god" data-god="${esc(d.zhiGod)}">${esc(d.zhiGod)}</button>
          <span class="yw-dw-year">${d.year}년~</span></div>`;
      }).join('')}</div>
    </section>` : '';

  // 세운: 올해 앞뒤 해의 간지 (입춘부터 그해로 봐요)
  const thisYear = new Date().getFullYear();
  const GZ_G = '甲乙丙丁戊己庚辛壬癸', GZ_Z = '子丑寅卯辰巳午未申酉戌亥';
  const sewoon = Array.from({ length: 10 }, (_, i) => thisYear - 2 + i).map((yy) => {
    const g = GZ_G[(yy - 4) % 10], z = GZ_Z[(yy - 4) % 12];
    return { yy, g, z, gg: tenGod(r.me, g), zg: tenGod(r.me, mainHidden(z)), st: stage(r.me, z) };
  });
  const sw = `<section class="yw-block" aria-labelledby="sw-t">
      <div class="yw-block-head"><h2 id="sw-t">세운</h2><p>해마다 들어오는 기운이에요. 그해 입춘부터 바뀌어요.</p></div>
      <div class="yw-dw" role="list">${sewoon.map((x) => `<div class="yw-dw-col${x.yy === thisYear ? ' is-now' : ''}" role="listitem">
          <span class="yw-dw-age">${x.yy}${x.yy === thisYear ? ' · 올해' : ''}</span>
          <button type="button" class="yw-dw-god" data-god="${esc(x.gg)}">${esc(x.gg)}</button>
          ${glyph(x.g, EL_KO[ganEl(x.g)], `data-stem="${x.g}" aria-label="${x.yy}년 천간 ${ganKo(x.g)}"`)}
          ${glyph(x.z, EL_KO[zhiEl(x.z)], `data-branch="${x.z}" aria-label="${x.yy}년 지지 ${zhiKo(x.z)}"`)}
          <button type="button" class="yw-dw-god" data-god="${esc(x.zg)}">${esc(x.zg)}</button>
          <button type="button" class="yw-dw-god" data-stage="${esc(x.st)}">${esc(x.st)}</button></div>`).join('')}</div>
    </section>`;

  out.innerHTML = `<div class="yw-wrap">
    <div class="yw-who">
      <h2 class="yw-who-name">${inp.name ? `${esc(inp.name)} 님의 원국` : '원국'}</h2>
      <p class="yw-who-line">${inp.gender === 'f' ? '여성' : '남성'} · 양력 ${r.solar.y}.${String(r.solar.m).padStart(2, '0')}.${String(r.solar.d).padStart(2, '0')} · 음력 ${esc(r.lunarText)} · ${ZHI_ANIMAL[zi(p.year.zhi)]}띠</p>
      <p class="yw-who-line">${esc(timeLine)}</p>
      <p class="yw-save-state" data-save-state role="status"></p>
    </div>

    <div class="yw-chart" role="group" aria-label="사주 원국표">${chartRows}</div>
    <p class="yw-tip">글자, 십신, 12운성, 신살을 누르면 설명이 열려요. 12신살은 위가 연지 기준, 아래가 일지 기준이에요.</p>

    ${aiPanes(`${portraitBlock(r)}

    <section class="yw-block" aria-labelledby="me-t">
      <div class="yw-block-head"><h2 id="me-t">나 · 일간 ${r.me} ${me.ko}</h2><p>사주의 주인인 일간은 ${me.yang ? '양' : '음'}의 ${me.el}, ${esc(me.image)}예요.</p></div>
      <button type="button" class="yw-me-card ${EL_CLASS[me.el]}" data-stem="${r.me}" data-p="day">
        <span class="yw-me-han">${r.me}</span>
        <span><strong>${esc(me.key)}</strong><br>${esc(me.body)}</span>
      </button>
    </section>

    <section class="yw-block" aria-labelledby="el-t">
      <div class="yw-block-head"><h2 id="el-t">오행 분포</h2><p>여덟 글자(천간과 지지의 본래 오행)를 셌어요.${r.known ? '' : ' 시주가 없어 여섯 글자예요.'}</p></div>
      <div class="yw-el">${bars}</div>
      ${elNote ? `<p class="yw-el-note">${esc(elNote)}</p>` : ''}
    </section>

    ${needBlock(r)}

    <section class="yw-block" aria-labelledby="sal-t">
      <div class="yw-block-head"><h2 id="sal-t">신살</h2><p>전통 풀이를 그대로 적었어요. 눌러 보면 성향으로 읽는 풀이도 함께 볼 수 있어요.</p></div>
      <ul class="yw-sal-list">${salList}</ul>
    </section>

    ${timelineBlock(r)}
    ${dw}
    ${sw}`)}

    <div class="yw-again"><button type="button" class="yw-btn yw-btn--line" data-again>다른 사주 보기</button> <a class="yw-btn yw-btn--soft" href="match.html" data-match-link>이 사주로 궁합 보기</a></div>
  </div>`;
  mountAi(out, { kind: 'saju', data: sajuData(r) });
}

out.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || !current) return;
  if (b.dataset.again != null) { window.scrollTo({ top: 0, behavior: 'smooth' }); form.birth.focus(); return; }
  if (b.dataset.stem) {
    const k = b.dataset.p;
    const p = k ? current.pillars[k] : null;
    return openCard(stemCard(b.dataset.stem, p ? p.ganGod : null, { key: k }));
  }
  if (b.dataset.branch) {
    const k = b.dataset.p;
    const p = k ? current.pillars[k] : null;
    return openCard(branchCard(b.dataset.branch, p, { key: k, sals: k ? current.shinsal.filter((s) => s.at.includes(k)) : [] }));
  }
  if (b.dataset.god) return openCard(godCard(b.dataset.god));
  if (b.dataset.twelve) return openCard(twelveCard(b.dataset.twelve, b.dataset.twWhere || ''));
  if (b.dataset.stage) return openCard(stageCard(b.dataset.stage));
  if (b.dataset.el) return openCard(elementCard(b.dataset.el));
  if (b.dataset.pillar) return openCard(pillarCard(b.dataset.pillar));
  if (b.dataset.sal) {
    const s = current.shinsal.find((x) => x.id === b.dataset.sal);
    return openCard(salCard(b.dataset.sal, s ? `${s.at.map((a) => PILLAR_KO[a]).join(' · ')}에 있어요 · ${s.basis}` : ''));
  }
});

// ── 내 사주함 ──────────────────────────────────
// 조회하면 바로 계정에 저장한다(같은 사람은 덮어씀). 계정 저장이 안 되면(보안 규칙 게시 전 등) 이 기기에 남겨 두었다가 다음에 옮긴다.
const box = {
  list: document.querySelector('[data-box-list]'),
  count: document.querySelector('[data-box-count]'),
  search: document.querySelector('[data-box-search]'),
  note: document.querySelector('[data-box-note]'),
};
let saved = [];
let editing = null; // '고치기'로 고치는 중인 사주함 원국

const editBar = document.createElement('div');
editBar.className = 'yw-editbar';
editBar.hidden = true;
form.prepend(editBar);
function startEdit(x) {
  editing = x;
  fillForm(x);
  editBar.innerHTML = `<p><b>${esc(x.name || '이름 없음')}</b> 님의 원국을 고치는 중이에요. 고칠 곳을 바꾸고 아래 <b>원국표 그리기</b>를 누르면 사주함의 원국이 새것으로 바뀌어요.</p><button type="button" class="yw-editbar-x" data-edit-cancel>그만두기</button>`;
  editBar.hidden = false;
  form.classList.add('is-editing');
  form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  (x.time ? form.birth : form.unknown).focus({ preventScroll: true });
}
function stopEdit() {
  editing = null;
  editBar.hidden = true;
  form.classList.remove('is-editing');
}
editBar.addEventListener('click', (e) => { if (e.target.closest('[data-edit-cancel]')) stopEdit(); });

async function remember(inp, r) {
  const p = r.pillars;
  const rec = { ...inp, chart: ['hour', 'day', 'month', 'year'].map((k) => (p[k] ? p[k].gan + p[k].zhi : '')).filter(Boolean).join(' ') };
  delete rec.error;
  const replaces = editing && editing.id;
  const res = await keep(rec, { replaces });
  stopEdit();
  const ml = out.querySelector('[data-match-link]');
  if (ml) ml.href = `match.html?a=${encodeURIComponent(res.id)}`;
  const st = document.querySelector('[data-save-state]');
  if (st) {
    st.textContent = replaces ? '사주함의 원국을 고쳐 두었어요.'
      : res.status === 'replaced' ? '같은 사람의 예전 원국을 이 원국으로 바꿔 두었어요.'
      : res.status === 'kept' ? '사주함에는 시각까지 넣은 원국이 이미 있어서 그대로 두었어요.'
      : '사주함에 넣어 두었어요.';
  }
  loadBox();
}

async function loadBox() {
  const r = await loadSaved();
  saved = r.list;
  drawBox();
}

function drawBox() {
  const q = box.search.value.trim().replace(/[.\s-]/g, '');
  const list = saved.filter((x) => !q || (x.name || '').includes(q) || `${x.y}${String(x.m).padStart(2, '0')}${String(x.d).padStart(2, '0')}`.includes(q));
  box.count.textContent = saved.length ? `${saved.length}명` : '';
  box.search.hidden = saved.length < 4;
  if (!saved.length) { box.list.innerHTML = '<li class="yw-empty">아직 저장된 사주가 없어요. 원국표를 그리면 여기에 자동으로 모여요.</li>'; return; }
  box.list.innerHTML = list.map((x) => `<li class="yw-box-item">
      <button type="button" class="yw-box-open" data-open="${esc(x.id)}">
        <strong>${esc(x.name || '이름 없음')}</strong>
        <span>${x.gender === 'f' ? '여' : '남'} · ${esc(birthText(x))} · ${esc(x.time || '시각 모름')}</span>
        <span class="yw-box-chart">${esc(x.chart || '')}</span>
      </button>
      <button type="button" class="yw-box-edit" data-edit="${esc(x.id)}" aria-label="${esc(x.name || '이 사주')} 고치기">고치기</button>
      <button type="button" class="yw-box-del" data-del="${esc(x.id)}" aria-label="${esc(x.name || '이 사주')} 지우기">×</button>
    </li>`).join('') || '<li class="yw-empty">찾는 사주가 없어요.</li>';
}

function fillForm(x) {
  form.name.value = x.name || '';
  form.gender.value = x.gender;
  form.calendar.value = x.calendar;
  form.querySelector('[data-leap]').hidden = x.calendar !== 'lunar';
  form.leap.checked = !!x.leap;
  form.birth.value = `${x.y}.${String(x.m).padStart(2, '0')}.${String(x.d).padStart(2, '0')}`;
  form.unknown.checked = !x.time;
  form.time.disabled = !x.time;
  form.time.value = x.time || '';
  if (x.lon) form.city.value = String(x.lon);
  if (x.trueSolar !== undefined) form.trueSolar.checked = !!x.trueSolar;
  if (x.zi) form.zi.value = x.zi;
  if (x.salBase) form.salBase.value = x.salBase;
}

box.search.addEventListener('input', drawBox);
box.list.addEventListener('click', async (e) => {
  const o = e.target.closest('[data-open]');
  const d = e.target.closest('[data-del]');
  const ed = e.target.closest('[data-edit]');
  if (ed) {
    const x = saved.find((s) => s.id === ed.dataset.edit);
    if (x) startEdit(x);
    return;
  }
  if (o) {
    const x = saved.find((s) => s.id === o.dataset.open);
    if (!x) return;
    stopEdit();
    fillForm(x);
    run(true, false);
    return;
  }
  if (d) {
    const x = saved.find((s) => s.id === d.dataset.del);
    if (!x || !confirmDelete(d)) return;
    try { await forget(x); } catch (err) { console.error(err); }
    loadBox();
  }
});
// 한 번 더 눌러야 지워지게 (실수 방지, 브라우저 확인 창은 쓰지 않음)
function confirmDelete(btn) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1';
  btn.textContent = '지우기';
  btn.classList.add('is-armed');
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = '×'; btn.classList.remove('is-armed'); } }, 3000);
  return false;
}

// 여러 사람을 한 번에 사주함에 넣는 링크: index.html#import=<base64url(JSON 배열)>
// 주소의 # 뒤는 서버로 가지 않고, 넣은 뒤 바로 지운다.
async function importFromHash() {
  const m = location.hash.match(/^#import=([A-Za-z0-9_-]+)=*$/);
  if (!m) return 0;
  history.replaceState(null, '', location.pathname + location.search);
  let list = [];
  try {
    const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    list = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0))));
  } catch (e) { console.error(e); return 0; }
  let n = 0;
  for (let x of Array.isArray(list) ? list.slice(0, 200) : []) {
    // 짧은 꼴: [이름, 성별, 연, 월, 일, 시각]
    if (Array.isArray(x)) x = { name: x[0], gender: x[1], y: x[2], m: x[3], d: x[4], time: x[5] };
    const rec = {
      name: String(x.name || '').slice(0, 20), gender: x.gender === 'm' ? 'm' : 'f',
      calendar: x.calendar === 'lunar' ? 'lunar' : 'solar', leap: !!x.leap,
      y: +x.y, m: +x.m, d: +x.d, time: /^\d\d:\d\d$/.test(x.time || '') ? x.time : '',
      lon: +x.lon || 127.5, city: x.city || '기타 (경도 127.5도로 봐요)', trueSolar: x.trueSolar !== false,
      zi: x.zi === 'ya' ? 'ya' : 'jo', salBase: ['day', 'year'].includes(x.salBase) ? x.salBase : 'both',
    };
    try {
      const p = compute(rec).pillars;
      rec.chart = ['hour', 'day', 'month', 'year'].map((k) => (p[k] ? p[k].gan + p[k].zhi : '')).filter(Boolean).join(' ');
      await keep(rec);
      n++;
    } catch (e) { console.warn('넣지 못한 사주', e); }
  }
  return n;
}

enter('index.html').then(async (st) => {
  if (!st) return;
  const added = await importFromHash();
  if (added) { box.note.textContent = `사주함에 ${added}명을 넣었어요.`; document.querySelector('[data-box]').open = true; }
  // 데이터 관리 화면에서 '원국 보기'로 들어오면(#view=) 사주함에 넣지 않고 그려만 본다
  const vm = location.hash.match(/^#view=([A-Za-z0-9_-]+)=*$/);
  if (vm) {
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const b = atob(vm[1].replace(/-/g, '+').replace(/_/g, '/'));
      fillForm(JSON.parse(new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)))));
      run(true, false);
    } catch (e) { console.error(e); }
  }
  loadBox().then(() => {
    // 궁합 화면 등에서 ?open=<id>로 들어오면 그 사주를 바로 연다
    const id = new URLSearchParams(location.search).get('open');
    const x = id && saved.find((s) => s.id === id);
    if (x) { fillForm(x); run(true, false); }
  });
});
