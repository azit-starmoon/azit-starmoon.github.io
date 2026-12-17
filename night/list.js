// 숨은 방 — 담당자 보기: 남은 결과 모아 보기
import { ready, isOwner, nightList, nightDelete } from '../assets/js/backend.js';
import { esc, top, toast } from './common.js';
import { renderResult, rank } from './view.js';

const app = document.getElementById('app');
let items = [];

async function main() {
  app.innerHTML = '<div class="loading"><div class="moon"></div></div>';
  await ready();
  if (!(await isOwner())) { location.replace('./'); return; }
  try { items = await nightList(); } catch (e) { console.error(e); app.innerHTML = '<p class="note">결과를 불러오지 못했어요. 보안 규칙이 게시됐는지 확인해 주세요.</p>'; return; }
  list();
}

function when(t) { return new Date(t).toLocaleString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }

function list() {
  app.innerHTML = `
    <p class="eyebrow"><a href="./">← 돌아가기</a></p>
    <h1 class="title">남은 결과 <small>${items.length}건</small></h1>
    ${items.length ? `<ul class="rlist">${items.map((r) => { const [a, b, c] = rank(r.scores || {}); return `<li><button type="button" data-id="${esc(r.id)}">
      <span class="when">${esc(when(r.createdAt))}</span><span class="by">${esc(r.byName || '')}</span>
      <span class="tops">${[a, b, c].filter(Boolean).map((x) => `${esc(x.name)} <b>${x.score}%</b>`).join(' · ')}</span></button></li>`; }).join('')}</ul>` : '<p class="note">아직 남은 결과가 없어요.</p>'}`;
  app.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => open(b.dataset.id)));
  top();
}

function open(id) {
  const r = items.find((x) => x.id === id);
  renderResult(app, r.scores || {}, {
    mode: 'owner',
    date: `${when(r.createdAt)} · ${r.byName || ''}`,
    extraTop: '<p class="eyebrow"><a href="#" data-back>← 목록</a></p>',
    actions: '<button class="btn btn--ghost danger" data-del>이 결과 지우기</button>',
  });
  app.querySelector('[data-back]').addEventListener('click', (e) => { e.preventDefault(); list(); });
  app.querySelector('[data-del]').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (!btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = '한 번 더 누르면 지워져요'; return; }
    btn.disabled = true;
    try { await nightDelete(id); items = items.filter((x) => x.id !== id); toast('지웠어요'); list(); } catch (err) { console.error(err); btn.disabled = false; toast('지우지 못했어요'); }
  });
  top();
}

main();
