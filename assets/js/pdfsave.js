// AZIT : Star&Moon — 고른 결과지를 결과마다 PDF 파일 하나씩, 지금 화면에서 바로 내려받는다
// (검사 결과 목록·관리 화면의 'PDF로 받기', 검사자별 '결과지 PDF'가 함께 쓴다)
//
// 하는 일
//  1. 보이지 않는 작은 창(pdf-frame.html, 가로 820px)에 결과지를 한 건씩 그린다. 화면 크기와 상관없이 늘 같은 모양으로 그려진다.
//  2. 문단·카드·그림이 쪽 경계에서 잘리지 않게 자를 자리를 고르고, 쪽마다 그림으로 찍어(html2canvas) A4 PDF로 묶는다(pdfdoc.js).
//  3. 다 만들면 내려받는다.
//     - 컴퓨터: 파일마다 차례로 내려받는다(브라우저가 '여러 파일 다운로드'를 한 번 물어볼 수 있다).
//     - 아이폰·아이패드: 사파리는 이어서 내려받기를 막으므로 '파일 N개 저장하기' 한 번으로 공유 창을 열어 '파일에 저장'으로 한꺼번에 저장한다.
//     - 안드로이드: '모두 받기'로 차례로 내려받고, 공유 창도 함께 쓸 수 있다.
//     어느 쪽이든 창에 파일 목록이 남아서, 안 받아진 파일은 하나씩 눌러 받을 수 있다.
// 볼 수 있는 결과만 그리고(결과지와 같은 권한), 못 연 건은 창에 알린다. 결과지 내용은 기기 밖으로 보내지 않는다.
import { finishReport } from './toc.js';
import { esc } from './ui.js';
import { getResult } from './backend.js';
import { TESTS, groupIds, loadTest, codeOf } from './registry.js';
import { normName } from './examinee.js';
import { isIOS, isAndroid } from './inapp.js';
import { buildPdf, PDF_BOX } from './pdfdoc.js';

export const PDF_MAX = 30;
const FRAME_W = 820; // 결과지를 그리는 너비(px)
const PAGE_H = Math.floor(FRAME_W * (PDF_BOX.h / PDF_BOX.w)); // 한 쪽에 들어가는 높이(px)
const ORDER = new Map(groupIds(TESTS.map((t) => t.id)).flatMap((g) => g.tests).map((id, i) => [id, i]));
const KEY = /^[\w-]{1,128}\/[\w-]{1,64}$/;

let h2cLoading = null;
function loadHtml2canvas() {
  if (window.html2canvas) return Promise.resolve(window.html2canvas);
  if (!h2cLoading) {
    h2cLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = new URL('../vendor/html2canvas-pro.min.js', import.meta.url).href;
      s.onload = () => (window.html2canvas ? resolve(window.html2canvas) : reject(new Error('html2canvas 없음')));
      s.onerror = () => { h2cLoading = null; reject(new Error('html2canvas를 불러오지 못했어요')); };
      document.head.appendChild(s);
    });
  }
  return h2cLoading;
}

function openFrame() {
  return new Promise((resolve, reject) => {
    const f = document.createElement('iframe');
    f.className = 'pdf-frame';
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.title = '결과지 PDF 만들기';
    f.style.cssText = `position:fixed;left:-${FRAME_W + 400}px;top:0;width:${FRAME_W}px;height:1200px;border:0;visibility:hidden;pointer-events:none;`;
    f.onload = () => resolve(f);
    f.onerror = () => reject(new Error('결과지 틀을 열지 못했어요'));
    f.src = new URL('../../pdf-frame.html', import.meta.url).href;
    document.body.appendChild(f);
  });
}

const frames2 = (win) => new Promise((r) => win.requestAnimationFrame(() => win.requestAnimationFrame(r)));

// 파일 이름: 이름_검사_날짜.pdf (파일 이름에 못 쓰는 글자는 뺀다)
function fileName(it, used) {
  const d = new Date(it.rec.createdAt || Date.now());
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const base = `${it.rec.name || '이름 없음'}_${it.def.title}_${day}`.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  let name = `${base}.pdf`;
  for (let n = 2; used.has(name); n++) name = `${base} (${n}).pdf`;
  used.add(name);
  return name;
}

// 쪽을 자를 자리: 한 쪽 높이를 넘지 않으면서, 쪽 높이의 절반보다 작은 덩어리(문단·카드·그림·표 줄)가 걸치지 않는 곳
export function pageCuts(sheet, pageH = PAGE_H) {
  const top0 = sheet.getBoundingClientRect().top;
  const total = Math.ceil(sheet.getBoundingClientRect().height);
  const boxes = [];
  sheet.querySelectorAll('*').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!(r.height > 0 && r.width > 0 && r.height < pageH * 0.5)) return;
    // 제목은 아래 내용과 떨어지지 않게 (제목만 쪽 끝에 남지 않게) 아래로 조금 더 붙여 본다
    const head = /^H[1-4]$/.test(el.tagName) || el.classList.contains('rsec-title');
    boxes.push([r.top - top0, r.bottom - top0 + (head ? 140 : 0)]);
  });
  const cuts = [0];
  let y = 0;
  while (total - y > pageH) {
    const floor = y + pageH * 0.4; // 이보다 위로는 올리지 않는다 (덩어리가 너무 커서 빈 쪽이 생기지 않게)
    let c = y + pageH;
    for (let moved = true; moved;) {
      moved = false;
      for (const [a, b] of boxes) {
        if (a < c - 0.5 && b > c + 0.5 && a >= floor) { c = a; moved = true; }
      }
    }
    c = Math.max(Math.floor(c), Math.floor(y + 1));
    cuts.push(c);
    y = c;
  }
  cuts.push(total);
  return cuts;
}

// 결과지 한 건을 틀에 그려 PDF Blob으로
async function makeOne(frame, h2c, it, scale, isCancelled) {
  const win = frame.contentWindow;
  const doc = frame.contentDocument;
  const root = doc.querySelector('[data-pdf-root]');
  root.innerHTML = '<div class="pdf-sheet" data-sheet></div>';
  const sheet = root.firstElementChild;
  it.def.render(sheet, it.rec, { shared: false, rid: it.rid });
  finishReport(sheet, { shared: false, pdf: true, test: it.rec.testId });
  const code = codeOf(it.rec.testId);
  const dc = sheet.querySelector('.cover-top .doc');
  if (code && dc && !dc.querySelector('.doc-code')) dc.insertAdjacentHTML('afterbegin', `<span class="doc-code">${esc(code)}</span>`);
  try { await doc.fonts.ready; } catch (e) { /* 글꼴 정보를 못 읽는 환경 */ }
  await frames2(win);
  // 틀의 높이를 결과지에 맞춰야 아래쪽까지 그려진다
  const H = Math.ceil(sheet.getBoundingClientRect().height);
  frame.style.height = `${H + 40}px`;
  await frames2(win);
  const cuts = pageCuts(sheet);
  const sheetTop = sheet.getBoundingClientRect().top + win.scrollY;
  const pages = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    if (isCancelled()) return null;
    const h = cuts[i + 1] - cuts[i];
    if (h < 2) continue;
    const canvas = await h2c(sheet, {
      backgroundColor: '#ffffff', scale, logging: false, useCORS: true,
      x: 0, y: sheetTop + cuts[i], width: FRAME_W, height: h,
      windowWidth: FRAME_W, windowHeight: H + 40, scrollX: 0, scrollY: 0,
    });
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.8));
    pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: canvas.width, h: canvas.height });
    canvas.width = 0; canvas.height = 0; // 메모리 바로 비우기 (특히 휴대폰)
  }
  root.innerHTML = '';
  return buildPdf(pages, { title: `${it.rec.name || '이름 없음'} 님 ${it.def.title} 결과지 | AZIT : Star&Moon` });
}

function download(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function downloadAll(files) {
  for (let i = 0; i < files.length; i++) {
    download(files[i]);
    if (i < files.length - 1) await wait(450); // 너무 붙여 내려받으면 브라우저가 뒤엣것을 빠뜨린다
  }
}
function canShareFiles(files) {
  try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files })); } catch (e) { return false; }
}

// 진행 창
function openDialog() {
  const back = document.createElement('div');
  back.className = 'modal-backdrop pdf-dialog';
  back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="pdf-title">
    <h2 id="pdf-title">결과지 PDF 만들기</h2>
    <div class="modal-body" data-pdf-body></div>
    <div class="modal-actions" data-pdf-acts></div>
  </div>`;
  document.body.appendChild(back);
  return {
    back,
    body: back.querySelector('[data-pdf-body]'),
    acts: back.querySelector('[data-pdf-acts]'),
    title: back.querySelector('#pdf-title'),
    close: () => back.remove(),
  };
}

let busy = false;

// keys: '계정/결과번호' 목록
export async function savePdfs(rawKeys) {
  if (busy) return;
  const keys = [...new Set((rawKeys || []).filter((k) => KEY.test(k)))].slice(0, PDF_MAX);
  if (!keys.length) return;
  busy = true;
  const dlg = openDialog();
  let cancelled = false;
  let frame = null;
  const onKey = (e) => { if (e.key === 'Escape') { cancelled = true; finish(); } };
  const finish = () => { document.removeEventListener('keydown', onKey); if (frame) frame.remove(); frame = null; dlg.close(); busy = false; };
  document.addEventListener('keydown', onKey);
  const setActs = (html) => { dlg.acts.innerHTML = html; };
  const progress = (text, done, total) => {
    dlg.body.innerHTML = `<p class="pdf-now" aria-live="polite">${text}</p>
      <div class="pdf-meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${total ? Math.round((done / total) * 100) : 0}%"></i></div>
      <p class="modal-sub">결과지마다 PDF 파일 하나씩 만들어요. 다 만들 때까지 이 화면을 닫지 말아 주세요.</p>`;
  };
  setActs('<button type="button" class="btn btn--ghost btn--small" data-pdf-cancel>그만두기</button>');
  dlg.acts.querySelector('[data-pdf-cancel]').addEventListener('click', () => { cancelled = true; finish(); });
  progress('결과지를 불러오고 있어요', 0, keys.length);

  try {
    const [h2c, loaded] = await Promise.all([
      loadHtml2canvas(),
      Promise.all(keys.map(async (key) => {
        const [uid, rid] = key.split('/');
        let rec = null;
        try { rec = await getResult(uid, rid); } catch (e) { rec = null; }
        if (!rec || !rec.testId) return null;
        const def = await loadTest(rec.testId).catch(() => null);
        return def ? { uid, rid, rec, def } : null;
      })),
    ]);
    if (cancelled) return;
    const items = loaded.filter(Boolean);
    const missed = loaded.length - items.length;
    if (!items.length) {
      dlg.title.textContent = '결과지를 열 수 없어요';
      dlg.body.innerHTML = '<p>고른 결과가 지워졌거나, 다른 상담사에게 옮겨졌거나, 이 계정으로는 볼 수 없는 결과예요.</p>';
      setActs('<button type="button" class="btn btn--small" data-pdf-close>닫기</button>');
      dlg.acts.querySelector('[data-pdf-close]').addEventListener('click', finish);
      return;
    }
    // 순서: 검사자 가나다순(같은 이름은 생년월일순), 그 안에서 첫 화면의 검사 순서, 같은 검사는 먼저 한 것부터
    items.sort((a, b) => normName(a.rec.name).localeCompare(normName(b.rec.name), 'ko')
      || String(a.rec.birth || '').localeCompare(String(b.rec.birth || ''))
      || (ORDER.has(a.rec.testId) ? ORDER.get(a.rec.testId) : 999) - (ORDER.has(b.rec.testId) ? ORDER.get(b.rec.testId) : 999)
      || (a.rec.createdAt || 0) - (b.rec.createdAt || 0));

    frame = await openFrame();
    if (cancelled) return;
    const mobile = isIOS || isAndroid || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
    const scale = mobile ? 1.6 : 2;
    const used = new Set();
    const files = [];
    const failed = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      progress(`<strong>${i + 1} / ${items.length}</strong> ${esc(it.rec.name || '이름 없음')} 님 · ${esc(it.def.title)}`, i, items.length);
      try {
        const blob = await makeOne(frame, h2c, it, scale, () => cancelled);
        if (cancelled) return;
        if (blob) files.push(new File([blob], fileName(it, used), { type: 'application/pdf' }));
      } catch (err) {
        console.error('결과지 PDF', it.uid, it.rid, err);
        failed.push(it);
      }
    }
    if (frame) { frame.remove(); frame = null; }
    if (cancelled) return;
    showDone(dlg, files, { missed, failed, finish, setActs, mobile });
  } catch (err) {
    console.error(err);
    if (cancelled) return;
    if (frame) { frame.remove(); frame = null; }
    dlg.title.textContent = 'PDF를 만들지 못했어요';
    dlg.body.innerHTML = '<p>인터넷 연결을 확인하고 다시 눌러 주세요. 같은 일이 계속되면 결과지를 하나씩 열어 \'PDF로 저장\'을 써 주세요.</p>';
    setActs('<button type="button" class="btn btn--small" data-pdf-close>닫기</button>');
    dlg.acts.querySelector('[data-pdf-close]').addEventListener('click', finish);
  }
}

function showDone(dlg, files, { missed, failed, finish, setActs, mobile }) {
  const n = files.length;
  const notes = [];
  if (missed) notes.push(`${missed}건은 열 수 없어 뺐어요(지워졌거나 다른 상담사에게 옮겨졌을 수 있어요).`);
  if (failed.length) notes.push(`${failed.map((it) => `${esc(it.rec.name || '이름 없음')} 님 ${esc(it.def.title)}`).join(', ')}은(는) 만들지 못했어요. 결과지 화면에서 따로 저장해 주세요.`);
  if (!n) {
    dlg.title.textContent = 'PDF를 만들지 못했어요';
    dlg.body.innerHTML = `<p>${notes.join(' ') || '다시 한 번 눌러 주세요.'}</p>`;
    setActs('<button type="button" class="btn btn--small" data-pdf-close>닫기</button>');
    dlg.acts.querySelector('[data-pdf-close]').addEventListener('click', finish);
    return;
  }
  const share = mobile && canShareFiles(files);
  const ios = isIOS || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  // 아이폰: 공유 창의 '파일에 저장'이 가장 확실하다. 안드로이드·컴퓨터: 차례로 내려받기
  const primary = share && (ios || !isAndroid) ? 'share' : 'download';
  dlg.title.textContent = `PDF ${n}개를 만들었어요`;
  const how = primary === 'share'
    ? `<strong>파일 ${n}개 저장하기</strong>를 누르고, 뜨는 창에서 <strong>파일에 저장</strong>을 고르면 한꺼번에 저장돼요. 카카오톡 같은 앱으로 바로 보낼 수도 있어요.`
    : mobile
      ? `<strong>모두 받기</strong>를 누르면 차례로 내려받아요. 여러 파일을 받을지 물어보면 <strong>허용</strong>을 눌러 주세요.`
      : `차례로 내려받고 있어요. 브라우저가 여러 파일을 받을지 물어보면 <strong>허용</strong>을 눌러 주세요.`;
  dlg.body.innerHTML = `<p>${how}</p>
    ${notes.length ? `<p class="pdf-note">${notes.join(' ')}</p>` : ''}
    <p class="modal-sub">안 받아진 파일이 있으면 아래에서 하나씩 눌러 받을 수 있어요.</p>
    <ul class="pdf-files">${files.map((f, i) => `<li><span>${esc(f.name)}</span><button type="button" class="btn btn--ghost btn--small" data-pdf-one="${i}">받기</button></li>`).join('')}</ul>`;
  const btns = [];
  if (primary === 'share') btns.push(`<button type="button" class="btn btn--small" data-pdf-share>파일 ${n}개 저장하기</button>`);
  if (primary === 'download' && mobile) btns.push(`<button type="button" class="btn btn--small" data-pdf-all>모두 받기</button>`);
  if (primary === 'download' && share) btns.push(`<button type="button" class="btn btn--ghost btn--small" data-pdf-share>공유하기</button>`);
  btns.unshift('<button type="button" class="btn btn--ghost btn--small" data-pdf-close>닫기</button>');
  setActs(btns.join(''));
  dlg.acts.querySelector('[data-pdf-close]').addEventListener('click', finish);
  dlg.back.querySelectorAll('[data-pdf-one]').forEach((b) => b.addEventListener('click', () => download(files[Number(b.dataset.pdfOne)])));
  const all = dlg.acts.querySelector('[data-pdf-all]');
  if (all) all.addEventListener('click', () => downloadAll(files));
  const sh = dlg.acts.querySelector('[data-pdf-share]');
  if (sh) {
    sh.addEventListener('click', async () => {
      try {
        await navigator.share({ files, title: n === 1 ? files[0].name : `결과지 PDF ${n}개` });
      } catch (e) {
        if (e && e.name === 'AbortError') return; // 창을 그냥 닫음
        console.warn('공유', e);
        downloadAll(files);
      }
    });
    sh.focus();
  } else if (all) all.focus();
  else dlg.acts.querySelector('[data-pdf-close]').focus();
  if (!mobile) downloadAll(files);
}

