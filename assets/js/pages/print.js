// AZIT : Star&Moon — 결과지 여러 건을 한 번에 PDF로 (검사 결과 목록·관리 화면에서 골라서 온다)
// 고른 결과지를 한 화면에 이어 그리고, 인쇄할 때는 결과지마다 새 쪽에서 시작한다.
// 브라우저의 인쇄 창에서 'PDF로 저장'을 고르면 고른 결과지가 파일 하나로 저장된다(결과지 한 장을 저장할 때와 같은 방식).
// 주소에는 이름 없이 '계정/결과번호'만 들어간다. 볼 수 있는 결과만 그리고(결과지와 같은 잠금·권한), 못 연 건은 위에 알린다.
import { mountHeader, mountFooter, esc, fmtDate } from '../ui.js';
import { getResult, getMember, PRINT_MAX } from '../backend.js';
import { requireApproved } from '../guard.js';
import { requireUnlock, watchLock } from '../lock.js';
import { TESTS, groupIds, loadTest, codeOf } from '../registry.js';
import { normName, personKey } from '../examinee.js';

const box = document.querySelector('[data-print]');
const q = new URLSearchParams(location.search);
const KEY = /^[\w-]{1,128}\/[\w-]{1,64}$/;
const keys = [...new Set((q.get('k') || '').split(',').map((s) => s.trim()).filter((s) => KEY.test(s)))].slice(0, PRINT_MAX);
const back = q.get('from') === 'admin' ? 'admin.html' : 'me.html';
const backLabel = q.get('from') === 'admin' ? '관리로 돌아가기' : '검사 결과 목록으로';
// 결과지 순서: 검사자별로 모으고, 그 안에서는 첫 화면의 검사 순서, 같은 검사는 먼저 한 것부터
const ORDER = new Map(groupIds(TESTS.map((t) => t.id)).flatMap((g) => g.tests).map((id, i) => [id, i]));

function gate(title, text) {
  box.innerHTML = `<div class="wrap"><div class="gate"><h1>${esc(title)}</h1><p>${esc(text)}</p><a class="btn" href="${back}">${esc(backLabel)}</a></div></div>`;
}

// 결과지를 그리다 오류가 나면 그 결과지 자리에만 안내를 남긴다 (원인은 콘솔에)
function draw(def, el, rec, rid) {
  try {
    def.render(el, rec, { shared: false, rid });
    const code = codeOf(rec.testId);
    const doc = el.querySelector('.cover-top .doc');
    if (code && doc && !doc.querySelector('.doc-code')) doc.insertAdjacentHTML('afterbegin', `<span class="doc-code">${esc(code)}</span>`);
  } catch (err) {
    console.error(err);
    el.innerHTML = '<div class="wrap"><div class="gate"><h2>이 결과지는 그리지 못했어요</h2><p>결과는 그대로 저장되어 있어요. 결과지 화면에서 따로 열어 저장해 주세요.</p></div></div>';
  }
}

// 인쇄 창의 기본 파일 이름이 되는 제목
function titleFor(items) {
  const names = [...new Set(items.map((it) => it.rec.name || '이름 없음'))];
  const head = names.length === 1 ? `${names[0]} 님의 결과지` : `${names[0]} 님 외 ${names.length - 1}명의 결과지`;
  return `${head} ${items.length}건 | AZIT : Star&Moon`;
}

async function printNow() {
  try { await document.fonts.ready; } catch (e) { /* 글꼴 정보를 못 읽는 환경 */ }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.print();
}

(async () => {
  const st = await requireApproved();
  if (!st) return;
  await requireUnlock('result');
  watchLock('result');
  mountHeader('me');
  mountFooter();
  if (!keys.length) { gate('고른 결과가 없어요', '검사 결과 목록에서 저장할 결과를 골라 주세요.'); return; }

  const loaded = await Promise.all(keys.map(async (key) => {
    const [uid, rid] = key.split('/');
    let rec = null;
    try { rec = await getResult(uid, rid); } catch (e) { rec = null; }
    if (!rec || !rec.testId) return null;
    const def = await loadTest(rec.testId).catch(() => null);
    return def ? { uid, rid, rec, def } : null;
  }));
  const items = loaded.filter(Boolean);
  const missed = loaded.length - items.length;
  if (!items.length) { gate('결과지를 열 수 없어요', '고른 결과가 지워졌거나, 다른 상담사에게 옮겨졌거나, 이 계정으로는 볼 수 없는 결과예요.'); return; }

  // 검사자 순서: 이름 가나다순, 같은 이름은 생년월일순
  items.sort((a, b) => normName(a.rec.name).localeCompare(normName(b.rec.name), 'ko')
    || String(a.rec.birth || '').localeCompare(String(b.rec.birth || ''))
    || (ORDER.has(a.rec.testId) ? ORDER.get(a.rec.testId) : 999) - (ORDER.has(b.rec.testId) ? ORDER.get(b.rec.testId) : 999)
    || (a.rec.createdAt || 0) - (b.rec.createdAt || 0));
  const people = new Set(items.map((it) => personKey(it.rec))).size;
  const others = items.filter((it) => it.uid !== st.user.uid);
  const acct = others.length && st.admin ? await Promise.all([...new Set(others.map((it) => it.uid))].map(async (uid) => [uid, await getMember(uid)])) : [];
  const counselor = new Map(acct.map(([uid, m]) => [uid, (m && m.name) || '']));

  document.title = titleFor(items);
  box.innerHTML = `<section class="print-bar no-print" aria-labelledby="print-title"><div class="wrap print-bar-in">
      <div class="print-head">
        <h1 class="print-title" id="print-title">결과지 ${items.length}건${people > 1 ? `, ${people}명` : ''}</h1>
        <p>인쇄 창에서 <strong>PDF로 저장</strong>을 고르면 파일 하나로 저장돼요. 결과지마다 새 쪽에서 시작해요.${missed ? ` <span class="print-missed">${missed}건은 열 수 없어 뺐어요(지워졌거나 다른 상담사에게 옮겨졌을 수 있어요).</span>` : ''}</p>
      </div>
      <div class="print-acts"><a class="btn btn--text btn--small" href="${back}">${esc(backLabel)}</a><button type="button" class="btn btn--small" data-print-now>PDF로 저장</button></div>
    </div></section>
    <div class="print-items">${items.map((it, i) => `<article class="print-item" aria-label="${i + 1}번째 결과지">
      <p class="print-label no-print"><span class="n">${i + 1} / ${items.length}</span><strong>${esc(it.rec.name || '이름 없음')}</strong>${esc(it.def.title)}<span class="when">${esc(fmtDate(it.rec.createdAt))}</span>${counselor.get(it.uid) ? `<span class="who">${esc(counselor.get(it.uid))} 상담사</span>` : ''}</p>
      <div data-body></div>
    </article>`).join('')}</div>`;
  const bodies = box.querySelectorAll('.print-item [data-body]');
  items.forEach((it, i) => draw(it.def, bodies[i], it.rec, it.rid));
  box.querySelector('[data-print-now]').addEventListener('click', () => window.print());
  // 목록에서 'PDF로 저장'을 눌러 왔으니 다 그리면 인쇄 창을 한 번 연다 (?auto=0이면 열지 않는다)
  if (q.get('auto') !== '0') printNow();
})();
