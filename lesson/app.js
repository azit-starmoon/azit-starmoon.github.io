// 교안 방(lesson/): 교안을 모으고, 성구 주소를 눌러 본문을 보고, 팁과 예시를 덧붙인다.
// 교안은 lessons/items, 팁·예시·메모는 lessons/notes 에 남고 담당자 계정만 읽고 쓴다.
import { ready as loginReady, isOwner, lessonWatch, lessonWrite } from '../assets/js/backend.js';
import { Refs, BOOKS } from './refs.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// 새 교안을 적을 때 보여 주는 제안. 직접 적은 주제와 상황이 늘 앞에 온다.
const CLOTH = ['#6e2a22', '#23493a', '#27395a', '#7a5320', '#4a2b3f', '#3c4a2a', '#59311d', '#2c4a52']; // 책 천 색
const TOPICS = ['하나님', '예수님', '성령', '말씀', '기도', '믿음', '사랑', '구원', '예배', '전도', '교회'];
const SITUATIONS = ['새신자', '낙심될 때', '아플 때', '관계가 힘들 때', '시험을 만날 때', '가정', '진로', '슬픔을 겪을 때'];

let ready = false;                      // ready: 저장된 목록을 한 번 받은 뒤에만 참
let lessons = [], notes = [];
const pick = { topics: '', situations: '' };
let route = 'home', editing = null, noteEdit = null, drafts = {};
try { drafts = JSON.parse(localStorage.getItem('azit:lesson:drafts')) || {}; } catch { /* 이 기기에 초안을 못 둔다 */ }
const keepDrafts = () => { try { localStorage.setItem('azit:lesson:drafts', JSON.stringify(drafts)); } catch { /* 위와 같음 */ } };

/* ── 글 속 성구 ── */
const refBtn = (r) => `<button type="button" class="ref" data-ref="${esc(r.label)}" aria-expanded="false">${esc(r.text)}</button>`;
function inline(s, ctx) {
  let out = '', i = 0;
  for (const r of Refs.find(s, ctx)) {
    out += esc(s.slice(i, r.start)) + (r.bad ? `<span class="badref" title="개역한글 본문에 없는 주소예요">${esc(r.text)}</span>` : refBtn(r));
    i = r.end;
  }
  return out + esc(s.slice(i));
}
const rich1 = (s, ctx) => inline(s, ctx)
  .replace(/\((<button[^>]*>[^<]*<\/button>)\)/g, '<span class="nw">($1)</span>') // 여는 괄호만 줄 끝에 남지 않게
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const row = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
// 글 모양. 줄 맨 앞의 표시로 정한다. 빈 줄은 문단 나눔
//   # 제목   ## 작은 제목   - 목록   > 요 3:16 접어 둔 성구 본문   -> 이름: 설명 순서 그림   | 가 | 나 | 표   ? 질문  = 답
// 제목 끝의 (새로 씀)은 정리하며 새로 쓴 부분이라는 표시가 된다.
function rich(s) {
  const lines = String(s ?? '').replace(/\r/g, '').split('\n'), ctx = {};
  let out = '', para = [], m;
  const flush = () => { if (para.length) out += `<p>${rich1(para.join('\n'), ctx)}</p>`; para = []; };
  // i 줄부터 같은 모양이 이어지는 줄을 모은다
  const run = (i, re) => { const r = []; for (let x; i < lines.length && (x = re.exec(lines[i])); i++) r.push(x); return r; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let r;
    if (!l.trim()) flush();
    else if ((m = /^\s*(#{1,3})\s*(.+)/.exec(l))) {
      flush();
      const h = m[1].length === 1 ? 'h2' : 'h3', added = /\s*\(새로 씀\)\s*$/;
      out += `<${h}>${rich1(m[2].replace(added, ''), ctx)}${added.test(m[2]) ? ' <small class="added">새로 쓴 부분</small>' : ''}</${h}>`;
    } else if ((r = run(i, /^\s*[-•]\s+(.+)/)).length) { flush(); out += `<ul>${r.map((x) => `<li>${rich1(x[1], ctx)}</li>`).join('')}</ul>`; i += r.length - 1; }
    else if ((r = run(i, /^->\s*([^:]+):\s*(.+)/)).length) { flush(); out += `<ol class="steps">${r.map((x) => `<li><b>${rich1(x[1], ctx)}</b><span>${rich1(x[2], ctx)}</span></li>`).join('')}</ol>`; i += r.length - 1; }
    else if ((r = run(i, /^\|.+\|\s*$/)).length > 1) {
      flush();
      const [head, ...body] = r.map((x) => row(x[0]));
      out += `<table><thead><tr>${head.map((c) => `<th scope="col">${rich1(c, ctx)}</th>`).join('')}</tr></thead><tbody>${body.map((cs) => `<tr>${cs.map((c, k) => (k ? `<td data-h="${esc(head[k])}">${rich1(c, ctx)}</td>` : `<th scope="row">${rich1(c, ctx)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
      i += r.length - 1;
    } else if ((m = /^\?\s+(.+)/.exec(l))) {
      flush();
      const a = run(i + 1, /^=\s+(.+)/); i += a.length;
      out += a.length ? `<details class="qa"><summary>${rich1(m[1], ctx)}</summary><p>${a.map((x) => rich1(x[1], ctx)).join('<br>')}</p></details>` : `<p>${rich1(m[1], ctx)}</p>`;
    } else if ((r = run(i, /^>\s*(.+)/)).length) {
      flush(); i += r.length - 1;
      // 이어진 성구는 한 묶음으로 접어 둔다. 주소로 읽지 못한 줄은 적힌 그대로 보인다
      const vs = r.map((x) => [x[1], Refs.exact(x[1])]), good = vs.filter(([, v]) => v && !v.bad);
      if (good.length) out += `<details class="verse"><summary><span>성구 보기 <small>${good.map(([t]) => esc(t)).join(', ')}</small></span></summary>${good.map(([, v]) => `<div data-v="${esc(v.label)}"><b>${esc(v.label)}</b><p></p></div>`).join('')}</details>`;
      para.push(...vs.filter(([, v]) => !v || v.bad).map(([t]) => t));
    }
    else para.push(l);
  }
  flush();
  return out;
}
// 성구 본문은 늘 본문 파일에서 가져와 채운다
function fillVerses(el) {
  el.querySelectorAll('[data-v]').forEach(async (q) => {
    const r = Refs.exact(q.dataset.v), p = q.querySelector('p');
    try { const vs = versesOf(await book(r.b), r); p.innerHTML = vs.map((x) => `${vs.length > 1 ? `<sup>${x[1]}</sup>` : ''}${esc(x[2])}`).join(' '); } catch { p.textContent = '본문을 불러오지 못했어요. 인터넷 연결을 확인하고 페이지를 새로 열어 주세요.'; }
  });
}
// 공부하기 쉽게 정리한 교안은 아래쪽에 원문을 함께 둔다
const ORIGIN = /^=== 원문 ===$/m;
const parts = (l) => { const [study, ...o] = (l.body || '').split(ORIGIN); return { study, origin: o.join('').trim() }; };
const uniq = (rs) => [...new Map(rs.filter((r) => !r.bad).map((r) => [r.label, r])).values()];
const refsOf = (l, text = parts(l).study) => uniq([...Refs.find(l.refs || ''), ...Refs.find(text)]);

/* ── 성구 창 ── */
const books = {};
const book = (b) => (books[b] ??= fetch(`bible/${String(b + 1).padStart(2, '0')}.json`)
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .catch((e) => { delete books[b]; throw e; }));
const inSeg = ([c, v], [c1, v1, c2, v2]) => c * 1000 + v >= c1 * 1000 + v1 && c * 1000 + v <= c2 * 1000 + v2;
const versesOf = (rows, r) => r.segs.flatMap((g) => rows.filter((x) => x[1] && inSeg(x, g)));
let shown = null, whole = false, opener = null;

async function openRef(label, from) {
  const r = Refs.exact(label);
  if (!r) return;
  shown = r; whole = false; opener = from;
  await drawPanel();
  $('p-title').focus({ preventScroll: true });
}
async function drawPanel() {
  const r = shown;
  document.querySelectorAll('.ref').forEach((b) => b.setAttribute('aria-expanded', b.dataset.ref === r.label));
  $('panel').hidden = false; document.body.classList.add('open');
  $('p-title').textContent = r.label;
  const unit = r.b === 18 ? '편' : '장';
  $('p-chap').textContent = whole ? '이 구절만 보기' : `이 ${unit} 전체 보기`;
  $('p-chap').setAttribute('aria-pressed', whole);
  let rows;
  try { rows = await book(r.b); } catch {
    if (shown === r) $('p-body').innerHTML = '<p>성경 본문을 불러오지 못했어요. 인터넷 연결을 확인하고 성구를 다시 눌러 주세요.</p>';
    return;
  }
  if (shown !== r) return;
  const hit = (x) => x[1] && r.segs.some((g) => inSeg(x, g));
  const chaps = new Set(r.segs.flatMap(([a, , z]) => Array.from({ length: z - a + 1 }, (_, i) => a + i)));
  const list = rows.filter((x) => (whole ? chaps.has(x[0]) : hit(x) || (!x[1] && hit([x[0], 1]))));
  let c = 0;
  $('p-body').innerHTML = list.map((x) => {
    const head = chaps.size > 1 && x[0] !== c ? `<h3>${x[0]}${unit}</h3>` : '';
    c = x[0];
    return head + (x[1] ? `<p${whole && hit(x) ? ' class="hit"' : ''}><sup>${x[1]}</sup>${esc(x[2])}</p>` : `<em>${esc(x[2])}</em>`);
  }).join('');
  const h = whole && $('p-body').querySelector('.hit');
  $('p-body').scrollTop = h ? h.offsetTop - $('p-body').offsetTop - 60 : 0;
}
function closePanel() {
  if ($('panel').hidden) return;
  $('panel').hidden = true; document.body.classList.remove('open'); shown = null;
  document.querySelectorAll('.ref').forEach((b) => b.setAttribute('aria-expanded', false));
  if (opener?.isConnected) opener.focus({ preventScroll: true });
}
$('p-close').onclick = closePanel;
$('p-chap').onclick = () => { whole = !whole; drawPanel(); };
$('p-copy').onclick = async () => {
  const r = shown;
  try {
    const vs = versesOf(await book(r.b), r);
    await navigator.clipboard.writeText(`${vs.map((x) => (vs.length > 1 ? `${x[1]} ${x[2]}` : x[2])).join('\n')}\n(${r.label}, 개역한글)`);
    toast('구절을 복사했어요.');
  } catch { toast('복사하지 못했어요. 본문을 길게 눌러 직접 복사해 주세요.'); }
};
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
document.addEventListener('click', (e) => { const b = e.target.closest('.ref'); if (b) openRef(b.dataset.ref, b); });

/* ── 알림 ── */
let toastT;
function toast(msg, undo) {
  const t = $('toast'); clearTimeout(toastT);
  t.textContent = msg; t.hidden = false;
  if (undo) { const b = document.createElement('button'); b.className = 'link'; b.textContent = '되돌리기'; b.onclick = () => { t.hidden = true; undo(); }; t.append(b); }
  toastT = setTimeout(() => { t.hidden = true; }, undo ? 10000 : 3500);
}
const alertBar = (msg) => { $('alert').textContent = msg; $('alert').hidden = !msg; };
// work: { 'items/아이디': 값 또는 null(지우기) }. 모두 되거나 모두 안 된다. 실패하면 false 를 돌려주고 적은 글은 그대로 둔다.
async function save(work) {
  if (!ready) { toast('아직 저장소에 연결되지 않았어요. 적은 글은 지워지지 않으니 잠시 뒤 다시 눌러 주세요.'); return false; }
  let late;
  const slow = new Promise((_, no) => { late = setTimeout(() => no(new Error('slow')), 12000); });
  try { await Promise.race([lessonWrite(work), slow]); return true; } catch (e) {
    console.error(e);
    toast(e.message === 'slow' ? '인터넷 연결이 느려 아직 저장을 확인하지 못했어요. 적은 글은 그대로 있으니 잠시 뒤 다시 눌러 주세요.'
      : /permission/i.test(`${e.code} ${e.message}`) ? '저장하지 못했어요. 글이 너무 길거나 저장 규칙이 아직 게시되지 않았어요.' : '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
    return false;
  } finally { clearTimeout(late); }
}

/* ── 첫 화면 ── */
const day = (t) => (t ? new Date(t).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '');
const tags = (l) => `<div class="tags">${(l.topics || []).map((t) => `<span>${esc(t)}</span>`).join('')}${(l.situations || []).map((t) => `<span class="sit">${esc(t)}</span>`).join('')}</div>`;
const notesOf = (id) => notes.filter((n) => n.lesson === id).sort((a, b) => a.createdAt - b.createdAt);
const tally = (k) => { const m = new Map(); lessons.forEach((l) => (l[k] || []).forEach((t) => m.set(t, (m.get(t) || 0) + 1))); return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')); };

function drawHome() {
  const q = $('q').value.trim(), ref = q && Refs.exact(q);
  for (const k in pick) if (pick[k] && !lessons.some((l) => (l[k] || []).includes(pick[k]))) pick[k] = '';
  $('filters').innerHTML = [['topics', '주제'], ['situations', '상황']].map(([k, n]) => {
    const t = tally(k);
    return t.length ? `<div class="fil"><b>${n}</b><div>${t.map(([x, c]) => `<button type="button" data-k="${k}" data-v="${esc(x)}" aria-pressed="${pick[k] === x}">${esc(x)} <i>${c}</i></button>`).join('')}</div></div>` : '';
  }).join('');
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = lessons.filter((l) => {
    for (const k in pick) if (pick[k] && !(l[k] || []).includes(pick[k])) return false;
    if (!q) return true;
    const ns = notesOf(l.id);
    if (ref && !ref.bad) return [...refsOf(l, l.body || ''), ...ns.flatMap((n) => Refs.find(n.text).filter((r) => !r.bad))].some((r) => Refs.overlap(r, ref));
    const hay = [l.title, l.summary, l.body, l.refs, ...(l.topics || []), ...(l.situations || []), ...ns.map((n) => n.text)].join('\n').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const narrowed = q || pick.topics || pick.situations;
  $('count').textContent = !ready && !lessons.length ? '교안을 불러오고 있어요' : !lessons.length ? '첫 교안을 기다리고 있어요'
    : ref && !ref.bad ? `${ref.label}이 들어간 교안 ${list.length}개` : narrowed ? `찾은 교안 ${list.length}개` : `모든 교안 ${list.length}개`;
  // 책장은 아래 목록과 같은 교안을 책등으로 보여 준다. 읽어 주는 기기와 키보드는 목록을 쓴다
  const shelfTopics = tally('topics').map((x) => x[0]);
  $('books').innerHTML = list.map((l) => {
    const k = shelfTopics.indexOf(l.topics?.[0]), len = parts(l).study.length, h = [...l.title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
    return `<a class="book" tabindex="-1" href="#l-${esc(l.id)}" title="${esc(l.title)}" style="--c:${CLOTH[(k + CLOTH.length) % CLOTH.length]};--w:${Math.min(62, 40 + Math.round(len / 500))}px;--h:${178 + (h % 6) * 7}px"><span>${esc(l.title.replace(/\s*\(.*\)$/, ''))}</span></a>`;
  }).join('');
  $('list').innerHTML = list.map((l) => {
    const n = notesOf(l.id).length;
    return `<a class="card" href="#l-${esc(l.id)}">${tags(l)}<h3>${esc(l.title)}</h3>${l.summary ? `<p>${esc(l.summary)}</p>` : ''}<p class="meta">근거성구 ${refsOf(l).length}개${n ? `, 팁과 예시 ${n}개` : ''}</p></a>`;
  }).join('') || (!ready ? '' : lessons.length
    ? '<div class="empty"><h3>맞는 교안이 아직 없어요</h3><p>다른 낱말로 찾아보거나 고른 주제와 상황을 풀어 보세요.</p><button type="button" class="btn ghost" id="clear">전체 보기</button></div>'
    : '<div class="empty"><h3>교안을 붙여넣으면 여기에 모여요</h3><p>글 속에 적힌 성구 주소는 저절로 찾아서 눌러 볼 수 있게 바꿔 드려요. 주제와 상황을 함께 적으면 그 이름으로 골라 볼 수 있어요.</p><div class="row"><a class="btn" href="#new">첫 교안 넣기</a></div></div>');
}
async function drawQuick() {
  const q = $('q').value.trim(), r = q && Refs.exact(q), box = $('qverse');
  if (!r) { box.innerHTML = q ? `<a href="#s-${encodeURIComponent(q)}">성경에서 '${esc(q)}' 찾기</a>` : ''; return; }
  if (r.bad) { box.textContent = `${BOOKS[r.b][0]}에 없는 장이나 절이에요.`; return; }
  let html;
  try {
    const vs = versesOf(await book(r.b), r);
    html = `${esc(vs.slice(0, 3).map((x) => x[2]).join(' '))}${vs.length > 3 ? ' …' : ''}<br>${refBtn({ ...r, text: r.label })}`;
  } catch { html = '성경 본문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'; }
  if ($('q').value.trim() === q) box.innerHTML = html;
}
$('q').oninput = () => { drawHome(); drawQuick(); };
$('filters').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const { k, v } = b.dataset;
  pick[k] = pick[k] === v ? '' : v; drawHome();
  [...$('filters').querySelectorAll('button')].find((x) => x.dataset.k === k && x.dataset.v === v)?.focus();
};
$('list').onclick = (e) => { if (e.target.id === 'clear') { $('q').value = ''; pick.topics = pick.situations = ''; drawQuick(); drawHome(); } };

/* ── 파일에서 가져오기 ── */
// 파일: { "lessons": [{ id, title, topics, situations, summary, body, refs }] }. 이미 있는 교안은 방에서 고친 적이 없을 때만(만든 때 = 고친 때) 새 내용으로 바꾸고, 고친 교안은 그대로 둔다.
$('pickfile').onclick = () => $('file').click();
$('file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  const str = (x, n) => (typeof x === 'string' && x.length <= n ? x : x === undefined ? '' : null);
  const list = (x) => (x === undefined ? [] : Array.isArray(x) && x.every((t) => t && str(t, 40)) ? x : null);
  let all;
  try {
    all = JSON.parse(await f.text()).lessons.map((l) => ({ id: l.id, title: str(l.title, 120), topics: list(l.topics), situations: list(l.situations), summary: str(l.summary, 200), body: str(l.body, 200000), refs: str(l.refs, 5000) }));
    if (!all.length || all.some((l) => !/^[\w-]{1,40}$/.test(l.id) || !l.title || Object.values(l).includes(null))) throw new Error('shape');
  } catch (x) { console.error(x); toast('교안 모음 파일이 아니거나 내용이 맞지 않아요. 가져온 교안은 없어요.'); return; }
  if (!ready) { await save({}); return; } // 목록을 받기 전에는 겹치는 교안을 가릴 수 없다
  const had = (l) => lessons.find((x) => x.id === l.id), same = (l, x) => ['title', 'summary', 'body', 'refs'].every((k) => (x[k] || '') === l[k]) && ['topics', 'situations'].every((k) => (x[k] || []).join() === l[k].join());
  const now = Date.now(), old = all.map(had), edited = old.filter((x) => x && x.createdAt !== x.updatedAt).length;
  const fresh = all.filter((l, i) => !old[i] || (old[i].createdAt === old[i].updatedAt && !same(l, old[i])));
  if (!fresh.length) { toast(edited ? `새로 넣을 교안이 없어요. 직접 고치신 ${edited}개는 그대로 두었어요.` : '파일 속 교안이 모두 이미 있어요. 바꾼 것은 없어요.'); return; }
  if (await save(Object.assign({}, ...fresh.map((l, i) => put('items', { ...l, createdAt: now - i, updatedAt: now - i }))))) {
    toast(`교안 ${fresh.length}개를 가져왔어요.${edited ? ` 직접 고치신 ${edited}개는 그대로 두었어요.` : ''}`, () => save(Object.assign({}, ...fresh.map((l) => { const x = old.find((o) => o?.id === l.id); return x ? put('items', x) : { [`items/${l.id}`]: null }; }))));
  }
};

/* ── 교안 읽기 ── */
const current = () => lessons.find((l) => `l-${l.id}` === route || `edit-${l.id}` === route);
function drawLesson() {
  const l = current();
  $('notesec').hidden = !l;
  if (!l) { $('lesson').innerHTML = ready ? '<h1>교안을 찾지 못했어요</h1><p>지워졌거나 주소가 바뀐 교안이에요.</p><a class="btn" href="#home">교안 목록 보기</a>' : '<p>교안을 불러오고 있어요.</p>'; return; }
  const rs = refsOf(l), { study, origin } = parts(l), open = $('lesson').querySelector('.origin')?.open;
  $('lesson').innerHTML = `${tags(l)}<h1>${esc(l.title)}</h1>${l.summary ? `<p class="sum">${esc(l.summary)}</p>` : ''}
    <div class="row"><a class="btn ghost small" href="#edit-${esc(l.id)}">고치기</a><button type="button" class="btn ghost small danger" id="del">지우기</button></div>
    <div class="text">${rich(study)}</div>
    ${rs.length ? `<details class="refs"><summary>근거성구 ${rs.length}개 모아 보기</summary><div>${rs.map((r) => refBtn({ ...r, text: r.label })).join('')}</div></details>` : ''}
    ${origin ? `<details class="origin"${open ? ' open' : ''}><summary>원문 보기</summary><div class="text">${rich(origin)}</div></details>` : ''}`;
  const hs = [...$('lesson').querySelectorAll('.text h2')].filter((h) => !h.closest('.origin'));
  if (origin && hs.length > 3) {
    const nav = document.createElement('details');
    nav.className = 'toc'; nav.innerHTML = `<summary>차례</summary><ol>${hs.map((h, i) => `<li><button type="button" class="link" data-to="${i}">${esc(h.firstChild.textContent)}</button></li>`).join('')}</ol>`;
    nav.onclick = (e) => { const h = hs[e.target.dataset.to]; if (h) { nav.open = false; h.tabIndex = -1; h.focus({ preventScroll: true }); h.scrollIntoView(); } };
    $('lesson').querySelector('.text').before(nav);
  }
  fillVerses($('lesson'));
}
function drawNotes() {
  const l = current(); if (!l || noteEdit) return; // 고치는 중인 글은 다시 그리지 않는다
  const ns = notesOf(l.id);
  $('notes').innerHTML = ns.map((n) => `<div class="note" data-id="${esc(n.id)}"><header><b>${esc(n.kind)}</b><time>${esc(day(n.createdAt))}</time><button type="button" class="link" data-act="edit">고치기</button><button type="button" class="link" data-act="del">지우기</button></header><div class="text">${rich(n.text)}</div></div>`).join('')
    || '<p>아직 덧붙인 내용이 없어요.</p>';
}
$('lesson').onclick = async (e) => {
  if (e.target.id !== 'del') return;
  const l = current(), ns = notesOf(l.id);
  if (!await save({ [`items/${l.id}`]: null, ...Object.fromEntries(ns.map((n) => [`notes/${n.id}`, null])) })) return;
  location.hash = 'home';
  toast(`'${l.title}' 교안을 지웠어요.`, () => save(Object.assign(put('items', l), ...ns.map((n) => put('notes', n)))));
};
const put = (col, { id, ...data }) => ({ [`${col}/${id}`]: data });
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let noteId = newId(), formId = newId(); // 느린 연결에서 다시 눌러도 같은 글이 둘로 늘지 않게, 저장된 뒤에만 새로 만든다
$('noteform').onsubmit = async (e) => {
  e.preventDefault();
  const l = current(), text = $('notetext').value.trim(), kind = document.querySelector('[name=kind]:checked').value;
  if (!l || !text) { $('notetext').focus(); return; }
  const b = e.submitter || $('noteform').querySelector('.btn'); b.disabled = true;
  if (await save(put('notes', { id: noteId, lesson: l.id, kind, text, createdAt: Date.now() }))) {
    noteId = newId(); $('notetext').value = ''; delete drafts[`note-${l.id}`]; keepDrafts(); toast(`${kind} 하나를 덧붙였어요.`);
  }
  b.disabled = false;
};
$('notetext').oninput = () => { drafts[`note-${current()?.id}`] = $('notetext').value; keepDrafts(); };
$('notes').onclick = async (e) => {
  const act = e.target.dataset.act, el = e.target.closest('.note'), n = el && notes.find((x) => x.id === el.dataset.id);
  if (!act) return;
  if (act === 'cancel') { noteEdit = null; drawNotes(); return; }
  if (!n) return;
  if (act === 'del') { if (await save({ [`notes/${n.id}`]: null })) { noteEdit = null; drawNotes(); toast(`${n.kind}을(를) 지웠어요.`.replace('팁을(를)', '팁을').replace('예시을(를)', '예시를').replace('메모을(를)', '메모를'), () => save(put('notes', n))); } }
  if (act === 'edit') {
    noteEdit = null; drawNotes(); noteEdit = n.id;
    const box = [...$('notes').children].find((x) => x.dataset.id === n.id).querySelector('.text');
    box.innerHTML = `<label class="sr" for="noteedit">${esc(n.kind)} 고치기</label><textarea id="noteedit" rows="4"></textarea><div class="row"><button type="button" class="btn small" data-act="save">저장</button><button type="button" class="btn ghost small" data-act="cancel">취소</button></div>`;
    $('noteedit').value = n.text; $('noteedit').focus();
  }
  if (act === 'save') {
    const text = $('noteedit').value.trim(); if (!text) return;
    if (await save(put('notes', { ...n, text, updatedAt: Date.now() }))) { noteEdit = null; drawNotes(); }
  }
};

/* ── 교안 쓰기 ── */
const F = ['title', 'topics', 'situations', 'summary', 'body', 'refs'];
const split = (s) => [...new Set(s.split(/[,\n，]/).map((x) => x.trim().replace(/^#/, '')).filter(Boolean))];
function openForm() {
  const l = route === 'new' ? null : current();
  if (route !== 'new' && !l) { $('edithead').textContent = ready ? '교안을 찾지 못했어요' : '교안을 불러오고 있어요'; $('form').hidden = true; return; }
  editing = route; $('form').hidden = false;
  $('edithead').textContent = l ? '교안 고치기' : '새 교안';
  $('cancel').href = l ? `#l-${l.id}` : '#home';
  const d = drafts[route];
  F.forEach((k) => { const v = d ? d[k] : l?.[k]; $(`f-${k}`).value = Array.isArray(v) ? v.join(', ') : v ?? ''; });
  $('drafted').textContent = d ? '저장하지 않은 글을 이어서 보여 드려요.' : '';
  sugg(); found();
}
function sugg() {
  for (const [k, base] of [['topics', TOPICS], ['situations', SITUATIONS]]) {
    const on = split($(`f-${k}`).value);
    $(`s-${k}`).innerHTML = [...new Set([...tally(k).map((x) => x[0]), ...base])].map((t) => `<button type="button" data-t="${esc(t)}" aria-pressed="${on.includes(t)}">${esc(t)}</button>`).join('');
  }
}
for (const k of ['topics', 'situations']) $(`s-${k}`).onclick = (e) => {
  const t = e.target.dataset.t; if (!t) return;
  const on = split($(`f-${k}`).value);
  $(`f-${k}`).value = (on.includes(t) ? on.filter((x) => x !== t) : [...on, t]).join(', ');
  drafted(); sugg(); [...$(`s-${k}`).children].find((b) => b.dataset.t === t)?.focus();
};
function found() {
  const extra = $('f-refs').value, all = [...Refs.find(extra), ...Refs.find($('f-body').value)];
  const good = uniq(all), bad = [...new Set(all.filter((r) => r.bad).map((r) => r.text))];
  let rest = '', i = 0;
  for (const r of Refs.find(extra)) { rest += `${extra.slice(i, r.start)} `; i = r.end; }
  rest = (rest + extra.slice(i)).replace(/[\s,;.()·/]+/g, ' ').trim();
  $('found').innerHTML = (good.length ? `<p>찾은 성구 ${good.length}개: ${good.map((r) => refBtn({ ...r, text: r.label })).join(', ')}</p>` : '')
    + (bad.length ? `<p class="warn">개역한글 본문에 없는 주소예요: ${esc(bad.join(', '))}</p>` : '')
    + (rest ? `<p class="warn">성구 주소로 읽지 못한 부분이에요: ${esc(rest)}</p>` : '');
}
const drafted = () => { drafts[route] = Object.fromEntries(F.map((k) => [k, $(`f-${k}`).value])); keepDrafts(); };
$('form').oninput = (e) => { drafted(); if (/topics|situations/.test(e.target.id)) sugg(); if (/body|refs/.test(e.target.id)) found(); };
$('cancel').onclick = () => { const k = route, d = drafts[k]; delete drafts[k]; keepDrafts(); editing = null; if (d) toast('쓰던 글을 닫았어요.', () => { drafts[k] = d; keepDrafts(); editing = null; if (route === k) openForm(); else location.hash = k; }); };
$('form').onsubmit = async (e) => {
  e.preventDefault();
  const title = $('f-title').value.trim(), old = route === 'new' ? null : current(), was = route;
  if (!title) { $('f-title').focus(); return; }
  const l = { ...old, id: old?.id || formId, title, topics: split($('f-topics').value), situations: split($('f-situations').value), summary: $('f-summary').value.trim(), body: $('f-body').value.trim(), refs: $('f-refs').value.trim(), createdAt: old?.createdAt || Date.now(), updatedAt: Date.now() };
  const b = $('form').querySelector('.row .btn'); b.disabled = true;
  if (await save(put('items', l))) { if (!old) formId = newId(); delete drafts[was]; keepDrafts(); editing = null; location.hash = `l-${l.id}`; toast('교안을 저장했어요.'); }
  b.disabled = false;
};

/* ── 성경 읽기와 찾기 ── */
// 주소: #bible 읽던 곳, #b-책-장[-절[-절]] 읽기(책은 1부터), #s-찾을말 찾기
const OLD = 39, PAGE = 100;   // 구약 권수, 한 번에 보여 줄 결과 수
const chapUnit = (b) => (b === 18 ? '편' : '장');
let lastRead = [0, 1];
try {
  const x = JSON.parse(localStorage.getItem('azit:lesson:bible'));
  if (Refs.last(x[0], x[1])) lastRead = x;
} catch { /* 처음 읽거나 이 기기에 못 남긴다 */ }
const opts = (from, to) => BOOKS.slice(from, to).map((x, i) => `<option value="${from + i}">${x[0]}</option>`).join('');
$('b-book').innerHTML = `<optgroup label="구약">${opts(0, OLD)}</optgroup><optgroup label="신약">${opts(OLD, 66)}</optgroup>`;
const toChapter = (b, c) => { location.hash = `b-${b + 1}-${c}`; };
$('b-book').onchange = () => toChapter(+$('b-book').value, 1);
$('b-chap').onchange = () => toChapter(+$('b-book').value, +$('b-chap').value);
$('bform').onsubmit = (e) => {
  e.preventDefault();
  const q = $('bq').value.trim(), r = q && Refs.exact(q);
  if (!q) { $('bq').focus(); return; }
  if (!r) { location.hash = `s-${encodeURIComponent(q)}`; $('bq').blur(); return; }
  if (r.bad) { toast(`${BOOKS[r.b][0]}에 없는 장이나 절이에요.`); return; }
  const [c, v, c2, v2] = r.segs[0], end = c2 > c ? Refs.last(r.b, c) : v2, all = v === 1 && end === Refs.last(r.b, c);
  location.hash = `b-${r.b + 1}-${c}${all ? '' : `-${v}-${end}`}`; $('bq').blur();
};
async function drawChapter(at) {
  let [, b, c, v, v2] = /^b-(\d+)-(\d+)(?:-(\d+)(?:-(\d+))?)?$/.exec(at)?.map(Number) || [0, lastRead[0] + 1, lastRead[1]];
  b -= 1;
  if (!BOOKS[b] || !Refs.last(b, c)) [b, c, v] = [...lastRead, 0];
  const name = BOOKS[b][0], n = BOOKS[b][3].length, u = chapUnit(b);
  lastRead = [b, c];
  try { localStorage.setItem('azit:lesson:bible', JSON.stringify(lastRead)); } catch { /* 이 기기에 못 남긴다 */ }
  $('b-chapter').hidden = false; $('b-search').hidden = true;
  $('b-book').value = b;
  $('b-chap').innerHTML = Array.from({ length: n }, (_, i) => `<option value="${i + 1}">${i + 1}${u}</option>`).join('');
  $('b-chap').value = c;
  $('b-title').textContent = `${name} ${c}${u}`;
  const link = (el, x, y) => { el.hidden = !BOOKS[x]; if (BOOKS[x]) { el.href = `#b-${x + 1}-${y}`; el.textContent = `${x === b ? '' : `${BOOKS[x][0]} `}${y}${chapUnit(x)}`; } };
  if (c > 1) link($('b-prev'), b, c - 1); else link($('b-prev'), b - 1, BOOKS[b - 1]?.[3].length);
  if (c < n) link($('b-next'), b, c + 1); else link($('b-next'), b + 1, 1);
  $('b-text').innerHTML = '<p>본문을 불러오고 있어요.</p>';
  let rows;
  try { rows = await book(b); } catch { if (route === at) $('b-text').innerHTML = '<p>성경 본문을 불러오지 못했어요. 인터넷 연결을 확인하고 페이지를 새로 열어 주세요.</p>'; return; }
  if (route !== at) return;
  $('b-text').innerHTML = rows.filter((x) => x[0] === c).map((x) => (x[1]
    ? `<p${v && x[1] >= v && x[1] <= (v2 || v) ? ' class="hit"' : ''}>${refBtn({ label: `${name} ${c}:${x[1]}`, text: x[1] })} ${esc(x[2])}</p>` : `<em>${esc(x[2])}</em>`)).join('');
  $('b-text').querySelector('.hit')?.scrollIntoView({ block: 'center' });
}

let hitSet = { q: '', hits: [] }, showing = PAGE;
const searchTop = {};         // 구절을 읽고 돌아왔을 때 보던 자리
async function drawSearch(at) {
  let q = at.slice(2);
  try { q = decodeURIComponent(q); } catch { /* 주소가 깨졌으면 적힌 그대로 찾는다 */ }
  $('b-chapter').hidden = true; $('b-search').hidden = false; $('bq').value = q;
  if (hitSet.q !== q) {
    $('b-count').textContent = '성경에서 찾고 있어요'; $('b-hits').innerHTML = ''; $('b-more').hidden = true; $('b-where').hidden = true;
    let all;
    try { all = await Promise.all(BOOKS.map((_, i) => book(i))); } catch { if (route === at) $('b-count').textContent = '성경 본문을 다 불러오지 못했어요. 인터넷 연결을 확인하고 다시 찾아 주세요.'; return; }
    if (route !== at) return;
    const words = q.split(/\s+/).filter(Boolean);
    hitSet = { q, words, hits: words.length ? all.flatMap((rows, b) => rows.filter((x) => x[1] && words.every((w) => x[2].includes(w))).map((x) => [b, ...x])) : [] };
    showing = PAGE;
    const by = new Map(); hitSet.hits.forEach(([b]) => by.set(b, (by.get(b) || 0) + 1));
    const sum = (f) => hitSet.hits.filter(([b]) => f(b)).length;
    $('b-where').innerHTML = `<option value="all">성경 전체 (${hitSet.hits.length})</option><option value="old">구약 (${sum((b) => b < OLD)})</option><option value="new">신약 (${sum((b) => b >= OLD)})</option>${[...by].map(([b, k]) => `<option value="${b}">${BOOKS[b][0]} (${k})</option>`).join('')}`;
  }
  drawHits();
  scrollTo(0, searchTop[at] || 0);
}
function drawHits() {
  const { q, words, hits } = hitSet, w = $('b-where').value;
  const list = hits.filter(([b]) => (w === 'all' ? true : w === 'old' ? b < OLD : w === 'new' ? b >= OLD : b === +w));
  const re = words.length && new RegExp([...words].sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  const mark = (s) => { let out = '', i = 0; for (const m of s.matchAll(re)) { out += `${esc(s.slice(i, m.index))}<mark>${esc(m[0])}</mark>`; i = m.index + m[0].length; } return out + esc(s.slice(i)); };
  $('b-where').hidden = !hits.length;
  $('b-count').textContent = hits.length ? `'${q}' 구절 ${list.length.toLocaleString('ko-KR')}개` : `'${q}' 구절을 찾지 못했어요`;
  $('b-hits').innerHTML = list.slice(0, showing).map(([b, c, v, t]) => `<li><a href="#b-${b + 1}-${c}-${v}"><b>${BOOKS[b][0]} ${c}:${v}</b>${mark(t)}</a></li>`).join('')
    || '<li class="none">개역한글 본문에 적힌 말로 찾아요. 낱말을 줄이거나 옛 말투로 바꿔 보세요. 예: 하셨느니라, 가라사대</li>';
  $('b-more').hidden = list.length <= showing;
}
$('b-where').onchange = () => { showing = PAGE; drawHits(); };
$('b-more').onclick = () => { const n = showing; showing += PAGE; drawHits(); $('b-hits').children[n]?.querySelector('a').focus(); };
$('b-hits').onclick = (e) => { if (e.target.closest('a')) searchTop[route] = scrollY; };

/* ── 화면 바꾸기 ── */
function draw() {
  const view = /^(bible$|b-|s-)/.test(route) ? 'bible' : /^l-/.test(route) ? 'read' : route === 'new' || /^edit-/.test(route) ? 'edit' : 'home';
  for (const v of ['home', 'read', 'edit', 'bible']) $(`v-${v}`).hidden = v !== view;
  if (view === 'home') drawHome();
  if (view === 'read') { drawLesson(); drawNotes(); }
  if (view === 'edit' && editing !== route) openForm();
  if (shown) document.querySelectorAll('.ref').forEach((b) => b.setAttribute('aria-expanded', b.dataset.ref === shown.label));
}
function go() {
  const r = location.hash.slice(1) || 'home';
  if (r !== route) { closePanel(); editing = null; noteEdit = null; }
  route = r; draw();
  if (/^l-/.test(r)) $('notetext').value = drafts[`note-${r.slice(2)}`] || '';
  scrollTo(0, 0);
  if (/^s-/.test(r)) drawSearch(r); else if (/^b(ible$|-)/.test(r)) drawChapter(r);
}
addEventListener('hashchange', go);

const rows = (o) => Object.entries(o || {}).map(([id, x]) => ({ ...x, id }));
async function connect() {
  const slow = setTimeout(() => alertBar('저장된 교안을 아직 불러오지 못했어요. 연결되면 저절로 나타나요.'), 10000);
  try {
    await loginReady();
    if (!(await isOwner())) { location.replace('../'); return; } // 우선 담당자 혼자 쓰는 방
  } catch (e) { console.error(e); clearTimeout(slow); alertBar('로그인을 확인하지 못했어요. 인터넷 연결을 확인하고 페이지를 새로 열어 주세요.'); return; }
  lessonWatch((v) => {
    lessons = rows(v?.items).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    notes = rows(v?.notes);
    ready = true; clearTimeout(slow); alertBar(''); draw();
  }, (e) => {
    console.error(e); clearTimeout(slow); ready = false;
    alertBar(/permission/i.test(`${e.code} ${e.message}`)
      ? '교안 저장소가 아직 열리지 않았어요. Firebase 콘솔에 새 보안 규칙을 게시한 뒤 페이지를 새로 열어 주세요. 성구 찾기는 지금도 쓸 수 있어요.'
      : '저장소와 연결이 끊겼어요. 페이지를 새로 열어 주세요. 쓰던 글은 이 기기에 남아 있어요.');
    if (route === 'home') $('count').textContent = '교안을 불러오지 못했어요';
  });
}
go(); connect();
