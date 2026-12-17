// 히든 페이지 — 응답과 결과는 이 기기 안에만 남는다(서버로 보내지 않음)
import { SCALE, TYPES, ITEMS, SAFETY, tier, score } from './data.js';

const app = document.getElementById('app');
const K = { ans: 'azit:night:answers', order: 'azit:night:order', page: 'azit:night:page', last: 'azit:night:last' };
const PER = 9;
const PAGES = Math.ceil(ITEMS.length / PER);
const byKey = Object.fromEntries(TYPES.map((t) => [t.key, t]));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (v) => (v ? esc(v) : '<span class="blank">(빈칸)</span>');
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 진행 */ } };
const top = () => window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });

const FACTS = {
  2: '혼자만 낯선 마음이 아니에요. 여러 나라의 조사에서 성인 상당수가 이런 놀이에 한 번쯤 관심을 가져 봤다고 답했어요.',
  4: '한 역할만 고를 필요는 없어요. 이끌기와 맡기기를 오가는 사람도 많아요.',
  6: '점수가 높다고 꼭 해 봐야 하는 건 아니에요. 상상으로만 즐기는 것도 하나의 모양이에요.',
  8: '어떤 성향이든 가장 중요한 건 합의와 멈춤 신호예요. 끝나면 결과 아래에서 함께 정리해 드릴게요.',
};

let answers = get(K.ans, {});
let order = get(K.order, null);
let page = get(K.page, 0);

function toast(t) {
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = t; el.setAttribute('role', 'status');
  document.body.appendChild(el); setTimeout(() => el.remove(), 2400);
}

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function intro() {
  const n = Object.keys(answers).length;
  const last = get(K.last, null);
  app.innerHTML = `
    <p class="eyebrow">AZIT · HIDDEN ROOM</p>
    <h1>나의 친밀감 성향 지도</h1>
    <p class="lead">81개 문장에 답하면, 친밀한 관계에서 내가 끌리는 27가지 성향을 점수로 보여 드려요. 정답은 없어요. 떠오르는 대로 솔직하게 골라 주세요.</p>
    <div class="facts"><div><b>81</b><span>문항</span></div><div><b>27</b><span>성향</span></div><div><b>10분</b><span>안팎</span></div></div>
    <div class="card">
      <p>이 방의 답과 결과는 <b>이 기기 안에만</b> 남아요. 상담사 계정이나 서버로 보내지 않아요.</p>
      <label class="check"><input type="checkbox" data-adult> <span>만 19세 이상 성인이고, 성인을 위한 내용에 동의해요.</span></label>
      <div class="row">
        <button class="btn" data-start disabled>${n ? `이어서 하기 (${n}/81)` : '시작하기'}</button>
        ${n ? '<button class="btn btn--ghost" data-reset>처음부터</button>' : ''}
        ${last ? '<button class="btn btn--ghost" data-last>지난 결과 보기</button>' : ''}
      </div>
      <p class="note">재미와 자기 이해를 위한 체크예요. 점수는 지금의 끌림을 보여 줄 뿐, 무엇을 해야 한다는 뜻이 아니에요.</p>
    </div>`;
  const adult = app.querySelector('[data-adult]');
  const startBtn = app.querySelector('[data-start]');
  adult.addEventListener('change', () => { startBtn.disabled = !adult.checked; });
  startBtn.addEventListener('click', () => {
    if (!order) { order = shuffle(ITEMS.map((i) => i.id)); set(K.order, order); }
    test();
  });
  app.querySelector('[data-reset]')?.addEventListener('click', () => {
    if (!adult.checked) { toast('먼저 성인 확인에 체크해 주세요'); return; }
    answers = {}; order = shuffle(ITEMS.map((i) => i.id)); page = 0;
    set(K.ans, answers); set(K.order, order); set(K.page, 0); test();
  });
  app.querySelector('[data-last]')?.addEventListener('click', () => result(get(K.last, null)));
}

function test() {
  const ids = order.slice(page * PER, page * PER + PER);
  const done = Object.keys(answers).length;
  const left = Math.ceil(((81 - done) * 8) / 60);
  app.innerHTML = `
    <div class="progress"><div class="bar"><i style="width:${(done / 81) * 100}%"></i></div>
      <p><span>${page + 1} / ${PAGES} 쪽</span><span>${done}/81 · ${done === 81 ? '다 답했어요' : `약 ${left}분 남았어요`}</span></p></div>
    ${FACTS[page] ? `<div class="fact">${esc(FACTS[page])}</div>` : ''}
    ${ids.map((id, i) => {
      const it = ITEMS.find((x) => x.id === id);
      return `<div class="q" data-q="${id}"><h3><small>Q${page * PER + i + 1}</small>${fill(it.text)}</h3>
        <div class="scale" role="radiogroup" aria-label="${esc(it.text)}">${SCALE.map((s) => `<button type="button" role="radio" aria-checked="${answers[id] === s.v}" aria-label="${s.label}" data-v="${s.v}" class="${answers[id] === s.v ? 'on' : ''}"></button>`).join('')}</div>
        <div class="ends"><span>전혀 아니에요</span><span>반반</span><span>아주 그래요</span></div></div>`;
    }).join('')}
    <div class="row" style="justify-content:space-between">
      <button class="btn btn--ghost" data-prev>${page === 0 ? '처음 화면' : '이전'}</button>
      <button class="btn" data-next>${page === PAGES - 1 ? '결과 보기' : '다음'}</button>
    </div>`;
  app.querySelectorAll('.q').forEach((q) => {
    q.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      const id = +q.dataset.q;
      answers[id] = +b.dataset.v; set(K.ans, answers);
      q.querySelectorAll('button').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
      q.classList.remove('miss');
      const d = Object.keys(answers).length;
      app.querySelector('.progress i').style.width = `${(d / 81) * 100}%`;
      app.querySelector('.progress p span:last-child').textContent = `${d}/81 · ${d === 81 ? '다 답했어요' : `약 ${Math.ceil(((81 - d) * 8) / 60)}분 남았어요`}`;
      const nextQ = q.nextElementSibling;
      if (nextQ && nextQ.classList.contains('q') && !answers[+nextQ.dataset.q]) nextQ.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
  app.querySelector('[data-prev]').addEventListener('click', () => {
    if (page === 0) { intro(); top(); return; }
    page--; set(K.page, page); test(); top();
  });
  app.querySelector('[data-next]').addEventListener('click', () => {
    const miss = ids.findIndex((id) => !answers[id]);
    if (miss >= 0) {
      const el = app.querySelector(`[data-q="${ids[miss]}"]`);
      el.classList.add('miss'); el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast(`Q${page * PER + miss + 1}에 답해 주세요`); return;
    }
    if (page < PAGES - 1) { page++; set(K.page, page); test(); top(); return; }
    const r = { at: Date.now(), scores: Object.fromEntries(score(answers).map((x) => [x.key, x.score])) };
    set(K.last, r); set(K.ans, null); set(K.order, null); set(K.page, null);
    answers = {}; order = null; page = 0;
    result(r);
  });
}

function result(r) {
  const rows = TYPES.map((t) => ({ ...t, score: r.scores[t.key] })).sort((a, b) => b.score - a.score);
  let rk = 0;
  rows.forEach((x, i) => { if (i === 0 || x.score !== rows[i - 1].score) rk = i + 1; x.rank = rk; });
  const [a, b, c] = rows;
  const tied = rows.filter((x) => x.rank === 1).length;
  const pairNames = a.pairs.map((k) => byKey[k].name).join(', ');
  const date = new Date(r.at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  app.innerHTML = `
    <p class="eyebrow">${esc(date)}의 결과</p>
    <h1>나의 친밀감 성향 지도</h1>
    <div class="card top">
      <p class="rank">${tied > 1 ? `공동 1위 · ${tied}가지` : '가장 높은 성향'}</p>
      <h2>${esc(a.name)}</h2><p class="en">${esc(a.en)} · ${fill(a.group)}</p>
      <p class="score">${a.score}%</p>
      <p class="short">${fill(a.short)}</p>
    </div>
    <div class="card">
      <h2>${esc(a.name)} 성향이 가장 높게 나왔어요</h2>
      <p class="lead" style="margin-top:0">${fill(a.long)}</p>
      <p class="talk"><b>잘 맞는 짝</b> · ${esc(pairNames)}</p>
      <p class="talk"><b>함께 나눠 볼 이야기</b> · ${fill(a.talk)}</p>
    </div>
    <div class="mini">
      ${[b, c].map((x, i) => `<div class="card"><b>${x.rank === 1 ? '공동 1위' : `${x.rank}위`} ${esc(x.name)}</b><span class="s">${x.score}%</span><p>${fill(x.short)}</p></div>`).join('')}
    </div>
    <div class="card">
      <h2>27가지 성향 전체</h2>
      <p class="note" style="margin:0 0 10px">성향마다 따로 계산해서 합이 100이 되지 않아요. 눌러 보면 풀이가 열려요.</p>
      <ul class="list">${rows.map((x) => { const t = tier(x.score); return `<li class="${t.cls}"><span class="pct">${x.score}%</span><span class="nm">${esc(x.name)}<small>${esc(t.label)}</small></span><span class="tb"><i style="width:${Math.max(x.score, 2)}%"></i></span><span class="more">${fill(x.long)}<br><b>나눠 볼 이야기</b> · ${fill(x.talk)}</span></li>`; }).join('')}</ul>
    </div>
    <div class="card">
      <h2>어떤 성향이든 지켜요</h2>
      <ul class="list safety">${SAFETY.map(([h, t]) => `<li><b>${esc(h)}</b>${esc(t)}</li>`).join('')}</ul>
    </div>
    <div class="row">
      <button class="btn" data-copy>상위 10개 복사</button>
      <button class="btn btn--ghost" data-again>다시 하기</button>
      <button class="btn btn--ghost" data-wipe>이 기기에서 기록 지우기</button>
    </div>
    <p class="note">재미와 자기 이해를 위한 체크예요. 진단이 아니고, 어떤 활동에 대한 동의도 아니에요.</p>`;
  app.querySelectorAll('.list:not(.safety) li').forEach((li) => li.addEventListener('click', () => li.classList.toggle('open')));
  app.querySelector('[data-copy]').addEventListener('click', async () => {
    const txt = ['나의 친밀감 성향 지도', '', ...rows.slice(0, 10).map((x) => `${x.score}% ${x.name} (${x.en})`)].join('\n');
    try { await navigator.clipboard.writeText(txt); toast('복사했어요'); } catch (e) { toast('복사하지 못했어요'); }
  });
  app.querySelector('[data-again]').addEventListener('click', () => { intro(); top(); });
  app.querySelector('[data-wipe]').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (!btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = '한 번 더 누르면 지워져요'; return; }
    Object.values(K).forEach((k) => set(k, null));
    answers = {}; order = null; page = 0;
    toast('기록을 지웠어요'); intro(); top();
  });
  top();
}

intro();
