// AZIT : Star&Moon — 처음 쓰는 상담사를 위한 사용 안내 (첫 화면)
// 계정마다 처음 한 번만 저절로 열린다. 본 표시는 계정(users/{uid}/tour)과 이 기기 두 곳에 적어서,
// 다른 기기에서 로그인해도 다시 뜨지 않고, 계정 칸을 못 읽는 때에도 같은 기기에서 거듭 뜨지 않는다.
// 계정 메뉴의 '사용 안내'(index.html?tour=1)로 언제든 다시 볼 수 있다.
import { esc } from './ui.js';
import { tourSeen, markTourSeen, currentUser } from './backend.js';

// 안내 내용이 크게 바뀌어 모두에게 다시 보여 줄 때만 올린다
export const TOUR_VERSION = 1;
const localKey = (uid) => `azit:tour:${uid}`;

const ICON = {
  hello: '<path d="M16 4.5l2.6 6.1 6.6.6-5 4.4 1.5 6.5L16 18.7l-5.7 3.4 1.5-6.5-5-4.4 6.6-.6z"/>',
  start: '<rect x="6" y="5" width="20" height="23" rx="3"/><path d="M11 5V3.5h10V5M11 13h10M11 18h10M11 23h6"/>',
  save: '<path d="M7 5h15l4 4v17a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M11 5v6h9V5M10 27v-8h12v8"/>',
  link: '<path d="M13.5 18.5l5-5"/><path d="M15 9.5l2-2a5 5 0 0 1 7 7l-2 2M17 22.5l-2 2a5 5 0 0 1-7-7l2-2"/>',
  result: '<path d="M6 26h20"/><rect x="8" y="15" width="4" height="9" rx="1"/><rect x="14" y="8" width="4" height="16" rx="1"/><rect x="20" y="12" width="4" height="12" rx="1"/>',
  lock: '<rect x="7" y="14" width="18" height="13" rx="3"/><path d="M11 14v-3a5 5 0 0 1 10 0v3M16 19v3"/>',
  admin: '<circle cx="12" cy="11" r="4"/><path d="M4.5 25c.8-4.2 3.8-6.5 7.5-6.5s6.7 2.3 7.5 6.5"/><path d="M21 15.5l2 2 4-4.5"/>',
  done: '<circle cx="16" cy="16" r="11"/><path d="M11 16.5l3.4 3.4 6.6-7"/>',
};

function steps(role, name) {
  const who = name ? `${esc(name)} 상담사님` : '상담사님';
  const list = [
    { icon: 'hello', title: `반갑습니다, ${who}!`,
      body: '<p>AZIT : Star&amp;Moon은 상담사님이 검사를 진행하고, 결과를 상담사님 계정으로 모아 보는 검사실이에요.</p><p>처음 쓰실 때 알아 두면 좋은 것만 짧게 안내해 드릴게요.</p>' },
    { icon: 'start', title: '검사 시작하기',
      body: '<p>첫 화면 <strong>검사 시작하기</strong>에서 추천 묶음이나 분류 탭을 고른 뒤 검사를 눌러요. 검사할 분의 <strong>이름과 생년월일</strong>을 적으면 바로 시작돼요.</p><p>한 계정으로 여러 분을 검사할 수 있어요. 생년월일은 이름이 같은 분을 구분하는 데만 써요.</p>',
      tip: '<strong>추천 묶음</strong>으로 시작하면 한 검사가 끝날 때 묶음의 다음 검사로 바로 이어져요.' },
    { icon: 'save', title: '검사하는 동안',
      body: '<p>답할 때마다 자동으로 저장돼요. 멈춘 검사는 첫 화면 <strong>이어서 할 검사</strong>에서 이어 가고, 휴대폰에서 하다가 PC에서 이어도 돼요.</p><p>검사가 끝나면 검사자에게는 결과 대신 <strong>검사 결과가 전송되었습니다</strong> 안내만 보여요.</p>',
      tip: '기기를 검사자에게 건네도 결과는 보이지 않아요. 결과는 상담사님이 따로 열어 봐요.' },
    { icon: 'link', title: '링크로 보내기',
      body: '<p>멀리 계신 분께는 <strong>링크 보내기</strong>에서 검사를 골라 링크를 만들고, 카톡이나 문자로 보내요. 받는 분은 로그인 없이 혼자 답하고, 결과는 상담사님 계정으로 들어와요.</p><p>링크는 만든 날부터 7일째 되는 날 밤까지 열려 있어요.</p>',
      tip: '<strong>조하리의 창</strong>은 링크로만 보내요. 받는 분이 먼저 답한 뒤 지인에게 부탁하고, 지인 3명 이상이 답하면 결과가 만들어져요(기한 3일).' },
    { icon: 'result', title: '검사 결과 보기',
      body: '<p><strong>검사 결과</strong>에서 결과 잠금 번호를 넣으면 목록이 열려요. 검사자 이름으로 찾아 결과지를 열어요.</p><p>한 분이 여러 검사를 했다면 <strong>검사자별</strong> 보기의 <strong>종합 결과지</strong>로 한 장에 모아 볼 수 있어요. 공유 링크를 만들거나 PDF로 저장할 수도 있어요.</p>' },
    { icon: 'lock', title: '두 가지 잠금',
      body: '<p><strong>검사 코드</strong>는 검사 목록을, <strong>결과 잠금 번호</strong>는 결과를 지켜요.</p><p>검사 화면에 들어가는 순간 결과 잠금이 다시 걸려서, 검사자에게 기기를 건네도 다른 분의 결과가 보이지 않아요. 15분 동안 쓰지 않아도 다시 잠겨요.</p>',
      tip: '두 번호는 상담팀에서 따로 안내해 드려요.' },
  ];
  if (role === 'admin' || role === 'owner') {
    list.push({ icon: 'admin', title: role === 'owner' ? '담당자 계정이에요' : '관리자 계정이에요',
      body: `<p>머리의 <strong>관리</strong>에서 승인 요청을 확인해요. 요청이 오면 숫자가 뜨고, 이름과 소속을 확인해 승인하거나 거절해요.</p><p>모든 상담사의 검사 결과도 관리 화면에서 볼 수 있어요.${role === 'owner' ? ' 담당자는 관리자 지정, 결과의 상담사 바꾸기, CSV와 문항 분석까지 할 수 있어요.' : ''}</p>` });
  }
  list.push({ icon: 'done', title: '준비가 끝났어요',
    body: '<p>이제 첫 검사를 시작해 보세요.</p><p>이 안내는 오른쪽 위 계정 메뉴의 <strong>사용 안내</strong>에서 언제든 다시 볼 수 있어요.</p>' });
  return list;
}

// 이 계정이 안내를 이미 봤는지 (계정 칸 또는 이 기기)
async function seen(uid) {
  try { if (Number(localStorage.getItem(localKey(uid))) >= TOUR_VERSION) return true; } catch (e) { /* 기기 저장소 없음 */ }
  try {
    const v = await tourSeen();
    return !!v && Number(v.v) >= TOUR_VERSION;
  } catch (e) { return false; }
}

function remember(uid) {
  try { localStorage.setItem(localKey(uid), String(TOUR_VERSION)); } catch (e) { /* 기기 저장소 없음 */ }
  markTourSeen(TOUR_VERSION).catch(() => {});
}

// 첫 화면에서 부른다: ?tour=1이면 다시 보기, 아니면 처음 한 번만
export async function maybeShowTour({ role, name } = {}) {
  const u = currentUser();
  if (!u) return;
  let again = false;
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('tour') === '1') {
      again = true;
      q.delete('tour');
      const rest = q.toString();
      history.replaceState(null, '', location.pathname + (rest ? `?${rest}` : '') + location.hash);
    }
  } catch (e) { /* 주소를 못 고쳐도 안내는 연다 */ }
  if (!again && await seen(u.uid)) return;
  // 열자마자 '봤음'으로 적는다: 중간에 창을 닫아도 다음에 저절로 다시 뜨지 않게 (다시 보기는 계정 메뉴에서)
  remember(u.uid);
  openTour(steps(role, name));
}

function openTour(list) {
  let i = 0;
  const back = document.createElement('div');
  back.className = 'tour-backdrop';
  back.innerHTML = `<div class="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
    <button type="button" class="tour-skip" data-tour="skip">건너뛰기</button>
    <div class="tour-icon" aria-hidden="true" data-tour-icon></div>
    <p class="tour-count" data-tour-count></p>
    <h2 id="tour-title" data-tour-title></h2>
    <div class="tour-body" id="tour-body" data-tour-body></div>
    <div class="tour-dots" aria-hidden="true">${list.map(() => '<span></span>').join('')}</div>
    <div class="tour-actions">
      <button type="button" class="btn btn--ghost btn--small" data-tour="prev">이전</button>
      <button type="button" class="btn btn--small" data-tour="next">다음</button>
    </div>
  </div>`;
  const $ = (s) => back.querySelector(s);
  const prevFocus = document.activeElement;
  const draw = () => {
    const s = list[i];
    const last = i === list.length - 1;
    $('[data-tour-icon]').innerHTML = `<svg viewBox="0 0 32 32">${ICON[s.icon] || ''}</svg>`;
    $('[data-tour-count]').textContent = `${i + 1} / ${list.length}`;
    $('[data-tour-title]').innerHTML = s.title;
    $('[data-tour-body]').innerHTML = s.body + (s.tip ? `<p class="tour-tip">${s.tip}</p>` : '');
    back.querySelectorAll('.tour-dots span').forEach((d, k) => { d.dataset.on = String(k === i); });
    $('[data-tour="prev"]').hidden = i === 0;
    $('[data-tour="skip"]').hidden = last;
    $('[data-tour="next"]').textContent = last ? '시작하기' : '다음';
    $('.tour').scrollTop = 0;
  };
  const close = () => {
    document.removeEventListener('keydown', onKey);
    back.remove();
    document.documentElement.classList.remove('tour-open');
    if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true });
  };
  const go = (d) => {
    if (i + d >= list.length) return close();
    i = Math.max(0, i + d);
    draw();
    $('[data-tour="next"]').focus();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft' && i > 0) go(-1);
  };
  back.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tour]');
    if (!b) return;
    if (b.dataset.tour === 'skip') close();
    else go(b.dataset.tour === 'next' ? 1 : -1);
  });
  // 휴대폰에서 옆으로 밀어 넘기기
  let x0 = null;
  back.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  back.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) < 60) return;
    if (dx < 0 && i < list.length - 1) go(1);
    else if (dx > 0 && i > 0) go(-1);
  }, { passive: true });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(back);
  document.documentElement.classList.add('tour-open');
  draw();
  $('[data-tour="next"]').focus();
}
