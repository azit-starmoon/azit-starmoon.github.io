// 연월명리 — 바깥 틀 (출입 확인, 잠금, 머리말, 아래 메뉴, 꼬리말)
// AZIT : Star&Moon과는 화면도 구조도 따로 간다. 함께 쓰는 것은 계정(구글 로그인·승인)과 저장소뿐이고,
// 그래서 AZIT 쪽에서는 화면 없는 backend.js·config.js만 가져온다.
import { ready, accessStatus, signOut, isDemo, myRole, ROLE_NAME } from '../../assets/js/backend.js';
import { useAccount } from './box.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const AZIT_HOME = '../index.html';
const PAGES = [
  { href: 'index.html', name: '사주', long: '사주 보기', mark: '命' },
  { href: 'match.html', name: '궁합', long: '궁합 보기', mark: '緣' },
  { href: 'learn.html', name: '사전', long: '개념 사전', mark: '書' },
];

export function reveal() { document.documentElement.classList.remove('booting'); }
setTimeout(reveal, 8000);

// 계정 없이도 들어온다. 시작할 때 사용자 코드만 묻는다.
// 승인된 계정으로 들어와 있으면 환영 인사를 하고, 그 계정의 사주함에도 함께 남긴다.
export async function enter(page) {
  let st = { user: null, approved: false };
  try {
    // 계정 확인이 늦어도(연결 문제) 화면은 열리게 한다
    st = await Promise.race([ready().then(() => accessStatus()), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 6000))]);
  } catch (e) { console.warn('계정 확인 실패, 계정 없이 열어요', e); }
  const member = !!(st.user && st.approved);
  useAccount(member);
  st.isOwner = !!(member && st.owner);
  if (page === 'data.html' && !st.isOwner) { location.replace('index.html'); return null; }
  mountChrome(page, st, member);
  await unlock(member ? ((st.member && st.member.name) || st.user.name) : null, member);
  reveal();
  return st;
}

function mountChrome(page, st, member) {
  const pages = st.isOwner ? [...PAGES, { href: 'data.html', name: '자료', long: '데이터 관리', mark: '錄' }] : PAGES;
  const h = document.createElement('header');
  h.className = 'yw-top';
  h.innerHTML = `<div class="yw-dancheong" aria-hidden="true"></div>
    <div class="yw-top-in">
      <a class="yw-brand" href="index.html" aria-label="연월명리 처음으로">
        <span class="yw-seal" aria-hidden="true"><span>延</span><span>月</span></span>
        <span class="yw-brand-text"><strong>연월명리</strong><small>AZIT 산하</small></span>
      </a>
      <nav class="yw-nav" aria-label="연월명리 메뉴">${pages.map((p) => `<a href="${p.href}" ${p.href === page ? 'aria-current="page"' : ''}><i aria-hidden="true">${p.mark}</i>${p.long}</a>`).join('')}</nav>
      ${member ? `<button type="button" class="yw-me-btn" data-acct aria-haspopup="dialog">${esc((st.user.name || '나').trim().charAt(0))}<span class="sr-only"> 계정</span></button>` : ''}
    </div>`;
  document.body.prepend(h);
  if (isDemo) {
    const bar = document.createElement('div');
    bar.className = 'yw-demo';
    bar.innerHTML = '체험 모드예요. 저장은 이 기기 안에서만 돼요. <a href="login.html?demo=0">체험 끝내기</a>';
    h.after(bar);
  }

  // 휴대폰에서는 아래쪽 탭으로 옮겨 다닌다
  const tab = document.createElement('nav');
  tab.className = 'yw-tabbar';
  tab.setAttribute('aria-label', '연월명리 아래 메뉴');
  tab.innerHTML = pages.map((p) => `<a href="${p.href}" ${p.href === page ? 'aria-current="page"' : ''}><i aria-hidden="true">${p.mark}</i><span>${p.name}</span></a>`).join('')
    + (member ? '<button type="button" data-acct><i aria-hidden="true">我</i><span>계정</span></button>' : '');
  tab.style.gridTemplateColumns = `repeat(${pages.length + (member ? 1 : 0)}, 1fr)`;
  document.body.appendChild(tab);

  const f = document.createElement('footer');
  f.className = 'yw-foot';
  f.innerHTML = `<div class="yw-foot-in">
      <p class="yw-foot-brand"><span class="yw-seal yw-seal--s" aria-hidden="true"><span>延</span><span>月</span></span> 연월명리</p>
      <p>사주의 결을 함께 읽고 배우는 곳</p>
    </div>
    <div class="yw-foot-end"><a href="${AZIT_HOME}">AZIT : Star&amp;Moon 검사실로 가기</a></div>`;
  document.body.appendChild(f);

  if (!member) return;
  // 계정 창
  const acct = document.createElement('div');
  acct.className = 'yw-acct';
  acct.hidden = true;
  acct.innerHTML = `<div class="yw-acct-bg" data-x></div>
    <div class="yw-acct-card" role="dialog" aria-modal="true" aria-labelledby="yw-acct-t">
      <p class="yw-acct-k">계정</p>
      <h2 id="yw-acct-t">${esc(st.member && st.member.name ? st.member.name : st.user.name)}</h2>
      <p class="yw-acct-mail">${esc(st.user.email || '')}</p>
      <p class="yw-acct-role" data-role hidden></p>
      <button type="button" class="yw-btn yw-btn--line yw-btn--block" data-out>로그아웃</button>
      <button type="button" class="yw-btn yw-btn--plain yw-btn--block" data-x>닫기</button>
    </div>`;
  document.body.appendChild(acct);
  const open = () => { acct.hidden = false; acct.querySelector('[data-out]').focus(); };
  const close = () => { acct.hidden = true; };
  document.querySelectorAll('[data-acct]').forEach((b) => b.addEventListener('click', open));
  acct.addEventListener('click', async (e) => {
    if (e.target.closest('[data-x]')) return close();
    if (e.target.closest('[data-out]')) {
      relock();
      try { await signOut(); } catch (err) { console.error(err); }
      location.href = 'index.html';
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !acct.hidden) close(); });
  myRole().then((role) => {
    if (!role) return;
    const el = acct.querySelector('[data-role]');
    el.textContent = ROLE_NAME[role];
    el.hidden = false;
  }).catch(() => {});
}

// ── 화면 잠금 ─────────────────────────────────
// 시작할 때 묻는 연월명리 사용자 코드(AZIT 검사 코드와 다름). 번호는 'azit-starmoon:yeonwol:<번호>'의 SHA-256 값으로만 둔다.
const CODE_HASH = 'a4ebf43e6cafd3c87b2b2181e88b48a7db9189141c864219910e0e36b9216abf';
const DEMO_CODE = '0000';
const LKEY = isDemo ? 'yw:demo:code' : 'yw:code';
const FKEY = `${LKEY}:fail`;
const MAX_AGE = 12 * 3600e3;
const read = (st, k) => { try { return JSON.parse(st.getItem(k) || 'null'); } catch (e) { return null; } };
const write = (st, k, v) => { try { if (v == null) st.removeItem(k); else st.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장소를 못 쓰면 매번 묻는다 */ } };
export function relock() { write(sessionStorage, LKEY, null); }
const isOpen = () => { const s = read(sessionStorage, LKEY); return !!s && Date.now() - s.at < MAX_AGE; };

async function digest(code) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`azit-starmoon:yeonwol:${code}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function unlock(name, member) {
  if (isOpen()) return Promise.resolve();
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'yw-lock';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'yw-lock-t');
    root.innerHTML = `<div class="yw-dancheong" aria-hidden="true"></div>
      <div class="yw-lock-card">
        <span class="yw-seal yw-seal--l" aria-hidden="true"><span>延</span><span>月</span></span>
        <h1 id="yw-lock-t" tabindex="-1">${member ? `${esc(name)} 선생님, 어서 오세요` : '연월명리에 오신 것을 환영해요'}</h1>
        <p>${member ? '사용자 코드 네 자리를 누르면 연월명리가 열려요.' : '안내받은 사용자 코드 네 자리를 입력해 주세요.'}${isDemo ? ` <strong>체험 모드에서는 ${DEMO_CODE}이에요.</strong>` : ''}</p>
        <div class="yw-lock-dots" data-dots aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <p class="yw-lock-msg" data-msg role="status" aria-live="polite"></p>
        <div class="yw-keypad" role="group" aria-label="사용자 코드 입력">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-k="${n}">${n}</button>`).join('')}
          <span></span><button type="button" data-k="0">0</button><button type="button" data-k="del" aria-label="한 자리 지우기">←</button>
        </div>
        ${member ? '<button type="button" class="yw-lock-out" data-out>다른 계정으로 로그인</button>' : ''}
      </div>`;
    const dots = root.querySelector('[data-dots]');
    const msg = root.querySelector('[data-msg]');
    let code = '';
    let busy = false;
    const paint = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i < code.length));
    const coolLeft = () => { const f = read(localStorage, FKEY); return f && f.until ? Math.max(0, f.until - Date.now()) : 0; };
    const tick = () => {
      const left = coolLeft();
      if (!left) { if (busy === 'cool') { busy = false; msg.textContent = ''; } return; }
      busy = 'cool';
      msg.textContent = `다섯 번 틀렸어요. ${Math.ceil(left / 1000)}초 뒤에 다시 눌러 주세요.`;
      setTimeout(tick, 1000);
    };
    async function submit() {
      busy = true;
      let ok = false;
      try { ok = isDemo ? code === DEMO_CODE : (await digest(code)) === CODE_HASH; } catch (e) { msg.textContent = '이 브라우저에서는 잠금을 풀 수 없어요. 크롬이나 사파리로 열어 주세요.'; }
      if (ok) {
        write(sessionStorage, LKEY, { at: Date.now() });
        write(localStorage, FKEY, null);
        document.removeEventListener('keydown', onKey);
        muted.forEach((el) => el.removeAttribute('inert'));
        document.documentElement.classList.remove('yw-locked');
        root.remove();
        resolve();
        return;
      }
      const f = read(localStorage, FKEY) || { n: 0 };
      f.n = (f.n || 0) + 1;
      if (f.n >= 5) { f.n = 0; f.until = Date.now() + 30e3; }
      write(localStorage, FKEY, f);
      dots.classList.add('is-err');
      msg.textContent = '번호가 맞지 않아요.';
      setTimeout(() => { code = ''; dots.classList.remove('is-err'); paint(); busy = false; tick(); }, 500);
    }
    const press = (k) => {
      if (busy || coolLeft()) return;
      if (k === 'del') { code = code.slice(0, -1); paint(); return; }
      if (code.length >= 4) return;
      code += k; paint();
      if (code.length === 4) submit();
    };
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); press('del'); }
    };
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.out != null) { try { await signOut(); } catch (err) { console.error(err); } location.href = 'login.html'; return; }
      if (b.dataset.k) press(b.dataset.k);
    });
    const muted = [...document.body.children];
    muted.forEach((el) => el.setAttribute('inert', ''));
    document.documentElement.classList.add('yw-locked');
    document.body.appendChild(root);
    document.addEventListener('keydown', onKey);
    reveal();
    root.querySelector('h1').focus({ preventScroll: true });
    tick();
  });
}
