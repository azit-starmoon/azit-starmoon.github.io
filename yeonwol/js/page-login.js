// 연월명리 — 들어가기 (구글 로그인, 승인 요청)
// 계정과 승인은 AZIT : Star&Moon과 같은 것을 쓴다. 한쪽에서 승인받으면 양쪽 모두 열린다.
import { ready, onUser, accessStatus, sendRequest, cancelRequest, signIn, signOut, isDemo } from '../../assets/js/backend.js';
import { isInAppBrowser, escapeInApp, isIOS } from '../../assets/js/inapp.js';
import { esc, relock } from './shell.js';

const box = document.querySelector('[data-state]');
if (isDemo) {
  const bar = document.createElement('div');
  bar.className = 'yw-demo';
  bar.innerHTML = '체험 모드예요. 저장은 이 기기 안에서만 돼요. <a href="login.html?demo=0">체험 끝내기</a>';
  document.body.prepend(bar);
}

const next = (() => {
  const n = new URLSearchParams(location.search).get('next') || '';
  return /^(index|learn|match|data)\.html(\?[^#]*)?$/.test(n) ? n : 'index.html';
})();

const say = (t) => {
  let el = box.querySelector('[data-say]');
  if (!el) { el = document.createElement('p'); el.className = 'yw-gate-say'; el.dataset.say = ''; el.setAttribute('role', 'status'); box.appendChild(el); }
  el.textContent = t;
};
const fmt = (t) => { const d = new Date(t); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };

function loggedOut() {
  box.innerHTML = isDemo
    ? `<p class="yw-gate-note">구글 계정 없이 둘러볼 수 있어요. 저장은 이 기기 안에서만 돼요.</p>
      <button type="button" class="yw-btn yw-btn--block" data-act="login">체험 시작하기</button>`
    : `<p class="yw-gate-note">승인된 상담사만 들어올 수 있어요.<br>AZIT에서 쓰는 구글 계정으로 들어와 주세요.</p>
      <button type="button" class="yw-btn yw-btn--block" data-act="login">구글 계정으로 들어가기</button>`;
}
const who = (u) => `<p class="yw-gate-who">${esc(u.email || u.name)} <button type="button" class="yw-link" data-act="switch">다른 계정으로</button></p>`;

function requestForm(u) {
  box.innerHTML = `${who(u)}
    <h2 class="yw-gate-h">이용 승인이 필요해요</h2>
    <p class="yw-gate-note">이름과 소속을 적어 보내면 관리자가 확인한 뒤 열어 드려요.</p>
    <div class="yw-field"><label for="rq-name">이름</label><input id="rq-name" maxlength="20" autocomplete="name" value="${esc(u.name || '')}"></div>
    <div class="yw-field"><label for="rq-note">소속 또는 메모 <span class="yw-opt">(선택)</span></label><input id="rq-note" maxlength="60" placeholder="예: AZIT 상담팀"></div>
    <button type="button" class="yw-btn yw-btn--block" data-act="request">요청 보내기</button>`;
}
function pending(u, req) {
  box.innerHTML = `${who(u)}
    <h2 class="yw-gate-h">승인을 기다리고 있어요</h2>
    <p class="yw-gate-note">${esc(fmt(req.createdAt))}에 ${esc(req.name || '')} 이름으로 요청을 보냈어요. 승인되면 바로 들어올 수 있어요.</p>
    <button type="button" class="yw-btn yw-btn--block" data-act="recheck">다시 확인하기</button>
    <button type="button" class="yw-btn yw-btn--plain yw-btn--block" data-act="cancel">요청 취소</button>`;
}

let busy = false;
async function refresh() {
  if (busy) return;
  busy = true;
  try {
    await ready();
    const st = await accessStatus();
    if (!st.user) loggedOut();
    else if (st.approved) { location.replace(next); return; }
    else if (st.request) pending(st.user, st.request);
    else requestForm(st.user);
  } catch (e) {
    console.error(e);
    box.innerHTML = '<p class="yw-gate-note">연결이 원활하지 않아요. 잠시 뒤 다시 시도해 주세요.</p><button type="button" class="yw-btn yw-btn--block" data-act="recheck">다시 시도</button>';
  } finally { busy = false; }
}

async function login() {
  if (!isDemo && isInAppBrowser()) {
    if (escapeInApp()) return;
    box.innerHTML = `<h2 class="yw-gate-h">다른 브라우저에서 열어 주세요</h2>
      <p class="yw-gate-note">앱 안의 브라우저에서는 구글 로그인이 막혀 있어요. ${isIOS ? '메뉴에서 <b>Safari로 열기</b>를 누르거나' : '메뉴에서 <b>다른 브라우저로 열기</b>를 누르거나'} 아래 주소를 복사해 브라우저에 붙여 넣어 주세요.</p>
      <input class="yw-gate-url" readonly value="${esc(location.href)}" aria-label="이 화면 주소">`;
    return;
  }
  try { await signIn(); } catch (e) {
    console.error(e);
    say(e && e.code === 'auth/unauthorized-domain' ? '이 주소가 아직 로그인 허용 목록에 없어요. 담당자에게 알려 주세요.' : '들어가지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }
}

box.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const act = b.dataset.act;
  b.disabled = true;
  try {
    if (act === 'login') await login();
    else if (act === 'switch') { relock(); await signOut(); loggedOut(); }
    else if (act === 'request') {
      const name = box.querySelector('#rq-name').value.trim();
      const note = box.querySelector('#rq-note').value.trim();
      if (!name) { say('이름을 적어 주세요.'); return; }
      await sendRequest({ name, note });
      await refresh();
      say('요청을 보냈어요.');
    } else if (act === 'cancel') { await cancelRequest(); await refresh(); }
    else if (act === 'recheck') { await refresh(); if (box.querySelector('[data-act="recheck"]')) say('아직 승인 전이에요.'); }
  } catch (err) {
    console.error(err);
    say('처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  } finally { if (b.isConnected) b.disabled = false; }
});

document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
onUser(() => refresh());
refresh();
