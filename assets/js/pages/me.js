import { mountHeader, mountFooter, esc, toast, modal, fmtDate, copyText } from '../ui.js';
import { listMyResults, deleteResult, createShare, revokeShare, resultUrl, personUrl, shareUrl } from '../backend.js';
import { TESTS, groupIds, codeOf } from '../registry.js';
import { personKey, fmtBirth, matchPerson } from '../examinee.js';
import { requireApproved } from '../guard.js';
import { requireUnlock, watchLock } from '../lock.js';
import { summaryOf } from '../summaries.js';
import { importLinks } from '../links.js';
import { createPicker } from '../pick.js';
import { savePdfs, PDF_MAX } from '../pdfsave.js';

const box = document.querySelector('[data-list]');
const title = (id) => (TESTS.find((t) => t.id === id) || {}).title || id;
// 목록 카드에는 작은 그림 대신 검사 약칭과 결과 요약을 보여 준다
// (한두 글자 그림은 어떤 검사인지도, 결과가 무엇인지도 알려 주지 못해서 뺐다)
const testLine = (id) => `${codeOf(id) ? `<span class="tcard-code">${esc(codeOf(id))}</span>` : ''}${esc(title(id))}`;
const view = { q: '', test: '', by: 'result' };
let list = [];
// 결과를 골라 결과지를 한 번에 PDF로 (결과별 보기의 체크 상자)
const picker = createPicker({ onChange: () => picker.paint(box) });
picker.wire(box);

(async () => {
  const st = await requireApproved();
  if (!st) return;
  await requireUnlock('result');
  watchLock('result');
  mountHeader('me');
  mountFooter();
  await load();
})();

async function load() {
  box.innerHTML = '<p class="loading">결과를 불러오고 있어요</p>';
  // 링크로 받은 답을 먼저 결과로 옮겨 둔다 (오래 걸리면 기다리지 않는다)
  const got = await Promise.race([importLinks().catch(() => ({ imported: 0 })), new Promise((r) => setTimeout(() => r({ imported: 0 }), 8000))]);
  if (got.imported) toast(`링크로 받은 검사 결과 ${got.imported}개를 옮겼어요.`, 4200);
  try {
    list = await listMyResults();
  } catch (e) {
    console.error(e);
    box.innerHTML = '<div class="empty"><p>결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p></div>';
    return;
  }
  if (!list.length) {
    box.innerHTML = `<div class="empty"><p>아직 전송된 검사 결과가 없어요. 첫 화면에서 검사를 시작해 보세요.</p><a class="btn" href="index.html#tests">검사 시작하기</a></div>`;
    return;
  }
  const tests = [...new Set(list.map((r) => r.testId))];
  box.innerHTML = `<div class="toolbar">
      <div class="seg" role="group" aria-label="보기 방식"><button type="button" data-by="result" aria-pressed="${view.by === 'result'}">결과별</button><button type="button" data-by="person" aria-pressed="${view.by === 'person'}">검사자별</button></div>
      <input class="input" type="search" placeholder="이름이나 생년월일로 찾기" value="${esc(view.q)}" data-q aria-label="검사자 이름이나 생년월일로 찾기">
      <select class="input" data-test aria-label="검사 고르기"><option value="">모든 검사</option>${groupIds(tests).map((g) => `<optgroup label="${esc(g.name)}">${g.tests.map((t) => `<option value="${esc(t)}" ${view.test === t ? 'selected' : ''}>${esc(title(t))}</option>`).join('')}</optgroup>`).join('')}</select>
      <span class="spacer"></span><span class="tag" data-count></span>
    </div>
    <p class="pick-line" data-pick-line ${view.by === 'person' ? 'hidden' : ''}><label class="pick-all"><input type="checkbox" data-pick-all> 보이는 결과 모두 고르기</label><span>골라서 결과지를 결과마다 PDF 파일로 받을 수 있어요</span></p>
    <ul class="record-list" data-rows></ul>`;
  box.querySelector('.seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-by]');
    if (!b || view.by === b.dataset.by) return;
    view.by = b.dataset.by;
    box.querySelectorAll('[data-by]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    box.querySelector('[data-pick-line]').hidden = view.by === 'person';
    drawRows();
  });
  box.querySelector('[data-q]').addEventListener('input', (e) => { view.q = e.target.value; drawRows(); });
  box.querySelector('[data-test]').addEventListener('change', (e) => { view.test = e.target.value; drawRows(); });
  box.querySelector('[data-rows]').addEventListener('click', onAction);
  drawRows();
}

function drawRows() {
  if (view.by === 'person') { drawPeople(); return; }
  const rows = list.filter((r) => (!view.test || r.testId === view.test) && matchPerson(r, view.q));
  box.querySelector('[data-count]').textContent = `${rows.length}건`;
  const ul = box.querySelector('[data-rows]');
  if (!rows.length) {
    ul.innerHTML = '<li class="muted-box">조건에 맞는 결과가 없어요.</li>';
    return;
  }
  ul.innerHTML = rows
    .map((r) => `<li class="record record--plain record--pick" data-rid="${esc(r.rid)}" data-pick-row>
      <label class="pick"><input type="checkbox" data-pick value="${esc(r.uid)}/${esc(r.rid)}" aria-label="${esc(r.name || '이름 없음')} 님 ${esc(title(r.testId))} 결과 고르기"></label>
      <div class="meta">
        <div class="rec-head"><strong>${esc(r.name || '이름 없음')}${r.birth ? `<span class="born">${esc(fmtBirth(r.birth))}</span>` : ''}</strong><span class="rec-when">${esc(fmtDate(r.createdAt, true))}</span></div>
        <p class="rec-test">${testLine(r.testId)}${r.via === 'link' ? '<span class="tag">링크로 받음</span>' : ''}${movedTag(r)}${r.shareToken ? '<span class="tag tag--brand">공유 중</span>' : ''}</p>
        <p class="rec-sum">${esc(summaryOf(r))}</p>
      </div>
      <div class="acts">
        <a class="btn btn--small" href="${resultUrl(r.uid, r.rid)}">결과지 보기</a>
        <button type="button" class="btn btn--ghost btn--small" data-act="share">${r.shareToken ? '공유 링크' : '공유하기'}</button>
        <button type="button" class="btn btn--text btn--small" data-act="delete">지우기</button>
      </div>
    </li>`)
    .join('');
  picker.paint(box);
}

// 담당자가 다른 상담사 계정에서 옮겨 준 결과
function movedTag(r) {
  const mv = Array.isArray(r.moves) ? r.moves[r.moves.length - 1] : null;
  return mv ? `<span class="tag" title="${esc(mv.fromName ? `${mv.fromName} 상담사님 계정에서 ` : '')}${esc(fmtDate(mv.at))}에 옮겨 왔어요">옮겨 받음</span>` : '';
}

// 검사자별: 이름과 생년월일이 같은 결과를 한 줄로 묶고, 종합 결과지로 보낸다
// (생년월일을 받기 전에 저장된 결과는 '생년월일 없음'으로 이름끼리 묶인다)
function drawPeople() {
  const ul = box.querySelector('[data-rows]');
  const people = new Map();
  list.forEach((r) => { const k = personKey(r); if (!people.has(k)) people.set(k, []); people.get(k).push(r); }); // 최신 결과부터 들어 있다
  const rows = [...people.values()].filter((rs) => (!view.test || rs.some((r) => r.testId === view.test)) && matchPerson(rs[0], view.q));
  box.querySelector('[data-count]').textContent = `${rows.length}명`;
  if (!rows.length) {
    ul.innerHTML = '<li class="muted-box">조건에 맞는 검사자가 없어요.</li>';
    return;
  }
  ul.innerHTML = rows
    .map((rs) => {
      const r = rs[0];
      const nm = r.name || '이름 없음';
      const ids = groupIds([...new Set(rs.map((x) => x.testId))]).flatMap((g) => g.tests);
      return `<li class="record record--plain record--person">
      <div class="meta"><strong>${esc(nm)}<span class="born">${r.birth ? esc(fmtBirth(r.birth)) : '생년월일 없음'}</span></strong><span>검사 ${ids.length}개${rs.length > ids.length ? `, 결과 ${rs.length}건` : ''}, <span class="nowrap">최근 ${esc(fmtDate(r.createdAt))}</span></span>
        <span class="person-codes">${ids.map((id) => `<span class="tcard-code" title="${esc(title(id))}">${esc(codeOf(id) || title(id))}</span>`).join('')}</span></div>
      <div class="acts"><a class="btn btn--small" href="${personUrl(r.uid, r.rid)}">종합 결과지</a><button type="button" class="btn btn--ghost btn--small" data-pdf-keys="${esc(rs.slice(0, PDF_MAX).map((x) => `${x.uid}/${x.rid}`).join(','))}" title="이 분의 결과지 ${Math.min(rs.length, PDF_MAX)}건을 결과마다 PDF 파일로">결과지 PDF</button></div>
    </li>`;
    })
    .join('');
}

async function onAction(e) {
  const pdf = e.target.closest('[data-pdf-keys]');
  if (pdf) { savePdfs(pdf.dataset.pdfKeys.split(',')); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const row = b.closest('[data-rid]');
  if (!row) return;
  const rid = row.dataset.rid;
  const rec = list.find((x) => x.rid === rid);
  if (b.dataset.act === 'share') {
    b.disabled = true;
    try {
      const tk = await createShare(rec.uid, rid);
      rec.shareToken = tk;
      const url = shareUrl(tk);
      const res = await modal({
        title: `${rec.name || ''} 님 결과 공유 링크`,
        body: `<p>이 링크를 받은 사람은 로그인하지 않아도 결과지를 볼 수 있어요. 공유를 멈추면 링크가 바로 막혀요.</p><div class="copy-row"><input class="input" readonly value="${esc(url)}" aria-label="공유 링크"><button type="button" class="btn btn--small" data-copy>복사</button></div>`,
        actions: [{ label: '공유 멈추기', value: 'revoke', danger: true }, { label: '닫기', value: 'close', primary: true }],
        onOpen: (root) => root.querySelector('[data-copy]').addEventListener('click', async () => toast((await copyText(url)) ? '링크를 복사했어요.' : '링크를 길게 눌러 복사해 주세요.')),
      });
      if (res === 'revoke') { await revokeShare(rec.uid, rid); rec.shareToken = null; toast('공유를 멈췄어요.'); }
      drawRows();
    } catch (err) { console.error(err); toast('공유 링크를 만들지 못했어요.'); }
    b.disabled = false;
  }
  if (b.dataset.act === 'delete') {
    const ok = await modal({
      title: '결과를 지울까요?',
      body: `<p>${esc(rec.name || '')} 님의 ${esc(title(rec.testId))} 결과를 지워요. 되돌릴 수 없고, 공유 링크도 함께 사라져요.</p>`,
      actions: [{ label: '취소', value: false }, { label: '지우기', value: true, primary: true, danger: true }],
    });
    if (!ok) return;
    try {
      await deleteResult(rec.uid, rid);
      list = list.filter((x) => x.rid !== rid);
      picker.picked.delete(`${rec.uid}/${rid}`);
      picker.sync();
      toast('결과를 지웠어요.');
      if (!list.length) load(); else drawRows();
    } catch (err) { console.error(err); toast('지우지 못했어요.'); }
  }
}
