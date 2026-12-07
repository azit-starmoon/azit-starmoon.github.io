// AZIT : Star&Moon — 받은 검사 (상담사가 보낸 링크로 혼자 하는 검사)
// 로그인과 잠금 없이 연다. 링크에 적힌 검사를 차례로 하고, 답은 이 기기에 저장해 두었다가 끝나면 보낸다.
// 결과는 여기서 보여 주지 않는다. 링크를 만든 상담사가 사이트를 열 때 채점해서 함께 보며 안내한다.
import { ready, isDemo, getInvite, inviteSubmittedAt, submitInvite, inviteTests, validToken, getPeerInvite, peerUrl, shareUrl, PEER_TEST, PEER_MIN } from '../backend.js';
import { loadTest, getTestMeta } from '../registry.js';
import { runTest } from '../runner.js';
import { brandHTML, esc, toast, copyText } from '../ui.js';
import { dueText, dueLong } from '../links.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const token = params.get('k') || '';
const testId = params.get('t') || '';
const resume = params.get('resume');
const home = `take.html?k=${encodeURIComponent(token)}`;

// 이 기기에서 보낸 검사 (연결이 느려도 목록에 바로 '보냄'이 보이게)
const DONE = `azit:link:done:${token}`;
const readDone = () => { try { return new Set(JSON.parse(localStorage.getItem(DONE) || '[]')); } catch (e) { return new Set(); } };
const writeDone = (set) => { try { localStorage.setItem(DONE, JSON.stringify([...set])); } catch (e) { /* 저장소를 못 쓰면 계정 기록만 본다 */ } };

let view = ''; // 'landing' 받은 검사 목록, 'run' 검사 중
let ctx = null; // { inv, order, done, peerInv }
const sentHere = new Set(); // 이 화면에서 답을 보낸 검사

// 서버에 낸 시각이 있는 검사를 done에 더한다 (링크가 열려 있는 동안 남아 있다)
async function serverDone(ids, done) {
  await Promise.all(ids.map(async (id) => {
    if (done.has(id)) return;
    const at = await inviteSubmittedAt(token, id).catch(() => null);
    if (at) done.add(id);
  }));
}

// 이미 보낸 검사의, 이 기기에 남은 진행 기록을 지운다
function dropProgress(id) {
  const pre = `azit:link:${token}:${id}:`;
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(pre)) keys.push(k); }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* 저장소를 못 쓰는 환경 */ }
}

function demoBar() {
  if (!isDemo) return;
  const bar = document.createElement('div');
  bar.className = 'demo-bar';
  bar.textContent = '체험 모드예요. 보낸 답도 이 기기 안에만 저장돼요.';
  app.prepend(bar);
}

function shell(inner) {
  app.innerHTML = `<div class="take-page"><div class="wrap take-wrap">
    <a class="brand take-brand" href="${home}" aria-label="받은 검사 목록">${brandHTML()}</a>
    ${inner}
  </div></div>`;
  demoBar();
  const h = app.querySelector('[data-focus]');
  if (h) h.focus({ preventScroll: true });
}

function gate(title, body) {
  document.title = `${title} | AZIT : Star&Moon`;
  shell(`<section class="take-card take-gate" aria-labelledby="take-title">
    <h1 id="take-title" tabindex="-1" data-focus>${esc(title)}</h1>
    <p class="take-lead">${esc(body)}</p>
  </section>`);
}

// 이 기기에 남은 진행: 답한 문항 수
function progressOf(id) {
  const pre = `azit:link:${token}:${id}:`;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(pre)) continue;
      const v = JSON.parse(localStorage.getItem(k) || 'null');
      if (v && v.answers) return Object.keys(v.answers).length;
    }
  } catch (e) { /* 저장소를 못 읽는 환경 */ }
  return 0;
}

function landing(inv, order, done, already = '') {
  document.title = '받은 검사 | AZIT : Star&Moon';
  const left = order.filter((id) => !done.has(id));
  const all = !left.length;
  const mins = left.reduce((s, id) => s + ((getTestMeta(id) || {}).minutes || 0), 0);
  shell(`<section class="take-card" aria-labelledby="take-title">
    <p class="take-from">${esc(inv.ownerName)} 상담사님이 보낸 검사</p>
    <h1 id="take-title" tabindex="-1" data-focus>${esc(inv.name)} 님, ${all ? (order.includes(PEER_TEST) ? '1단계를 마쳤어요' : '모두 마쳤어요') : '반가워요'}</h1>
    ${already ? `<p class="take-notice" role="status"><strong>${esc((getTestMeta(already) || {}).title || '')}</strong>: 이미 답을 보낸 검사예요. 같은 검사는 한 번만 보낼 수 있어요.</p>` : ''}
    <p class="take-lead">${order.includes(PEER_TEST)
      ? (all ? "'내가 보는 나'를 잘 받았어요. 이제 아래 '지인에게 부탁하기'로 나를 잘 아는 분들께 부탁해 주세요." : "조하리의 창은 두 단계예요. 먼저 단어 40개가 나를 얼마나 잘 나타내는지 답하고, 그다음 나를 잘 아는 분들께 같은 단어로 답을 부탁해요.")
      : all
      ? `보내 주신 답은 ${esc(inv.ownerName)} 상담사님께 잘 전해졌어요. 결과는 상담사님이 함께 보며 안내해 드려요. 고마워요.`
      : '아래 검사를 차례로 해 주세요. 정답은 없어요. 요즘의 나에게 가까운 쪽을 편하게 고르면 돼요. 결과는 상담사님이 함께 보며 안내해 드려요.'}</p>
    ${all ? '' : `<p class="take-due">${esc(dueText(inv.expiresAt))}까지 열려 있어요 · 남은 검사 ${left.length}개, 약 ${mins}분</p>`}
    <ol class="take-list">${order.map((id, i) => {
      const m = getTestMeta(id) || { title: id, items: 0, minutes: 0 };
      const isDone = done.has(id);
      const n = isDone ? 0 : progressOf(id);
      const first = id === left[0];
      return `<li class="${isDone ? 'is-done' : ''}" data-test="${esc(id)}">
        <span class="n" aria-hidden="true">${isDone ? '✓' : i + 1}</span>
        <div class="t"><strong>${id === PEER_TEST ? '1단계 · 내가 보는 나' : esc(m.title)}</strong><span>${isDone ? '답을 보냈어요. 다시 할 수 없어요' : `${m.items}${m.linkOnly ? '단어' : '문항'} · 약 ${m.minutes}분${n ? ` · ${n}${m.linkOnly ? '단어' : '문항'}까지 답함` : ''}`}</span></div>
        ${isDone ? '<span class="tag take-sent">보냄<span class="sr-only"> (답을 보낸 검사)</span></span>'
          : `<a class="btn btn--small${first ? '' : ' btn--ghost'}" href="${home}&amp;t=${encodeURIComponent(id)}">${n ? '이어서 하기' : '시작하기'}</a>`}
      </li>`;
    }).join('')}</ol>
    ${all ? '' : '<p class="take-note">답할 때마다 이 기기에 저장돼요. 중간에 나가도 이 링크를 다시 열면 이어서 할 수 있어요.</p>'}
  </section>
  ${peerCard(inv, order)}`);
  wirePeer(inv);
}

// 조하리의 창: 지인에게 부탁할 링크와 열린 결과
function peerMessage(inv, pinv) {
  return [
    '[AZIT : Star&Moon] 조하리의 창 응답 부탁',
    '',
    `안녕하세요, ${inv.name}입니다.`,
    "상담에서 '내가 보는 나'와 '다른 사람이 보는 나'를 견줘 보는 조하리의 창을 하고 있어요.",
    '저를 떠올리며 단어 40개에 답해 주실 수 있을까요? 4분쯤 걸려요.',
    '',
    '※ 이름은 묻지 않아요. 누가 어떻게 답했는지는 저도 상담사님도 알 수 없어요.',
    `※ ${dueLong(pinv.expiresAt)}까지 답할 수 있어요.`,
    '',
    peerUrl(inv.peer),
  ].join('\n');
}

function peerCard(inv, order) {
  if (!inv.peer || !order.includes(PEER_TEST)) return '';
  const pinv = ctx && ctx.peerInv;
  if (inv.share) {
    return `<section class="take-card take-peer" aria-labelledby="tp-h">
      <h2 id="tp-h">조하리의 창 결과가 열렸어요</h2>
      <p class="take-lead">지인 ${PEER_MIN}명 이상이 답해서 결과가 열렸어요. 상담 시간에 상담사님과 함께 보며 이야기 나눠요. 지인이 더 답하면 결과도 함께 바뀌어요.</p>
      <a class="btn btn--block" href="${esc(shareUrl(inv.share))}">조하리의 창 결과 보기</a>
    </section>`;
  }
  if (!pinv) return '';
  const open = !pinv.cancelledAt && Date.now() <= (pinv.expiresAt || 0);
  if (open && !(ctx.done && ctx.done.has(PEER_TEST))) {
    // 먼저 내가 보는 나를 답하고, 그다음에 지인에게 부탁한다
    return `<section class="take-card take-peer take-peer--wait" aria-labelledby="tp-h">
      <p class="take-step">2단계</p>
      <h2 id="tp-h">지인에게 부탁하기</h2>
      <p class="take-lead">먼저 위의 '내가 보는 나'를 답해 주세요. 답을 보내면 여기에서 나를 잘 아는 분들께 부탁 링크를 보낼 수 있어요.</p>
    </section>`;
  }
  if (!open) {
    return `<section class="take-card take-peer" aria-labelledby="tp-h">
      <h2 id="tp-h">조하리의 창 지인 응답이 끝났어요</h2>
      <p class="take-lead">${esc(dueText(pinv.expiresAt))}까지 받은 지인 답으로 결과를 만들어요. 결과가 열리면 이 화면에 '결과 보기'가 생겨요.</p>
    </section>`;
  }
  const canShare = typeof navigator.share === 'function';
  return `<section class="take-card take-peer" aria-labelledby="tp-h">
    <p class="take-step">2단계</p>
    <h2 id="tp-h">지인에게 부탁하기</h2>
    <p class="take-lead">조하리의 창은 나를 잘 아는 분 <strong>${PEER_MIN}명 이상</strong>이 답해야 결과가 열려요. 가족, 친구, 동료처럼 나를 잘 아는 분들께 아래 링크를 보내 주세요. 많을수록 정확해져요(최대 12명).</p>
    <ul class="take-peer-facts">
      <li>지인에게 이름이나 나와의 관계를 묻지 않아요.</li>
      <li>결과에는 단어마다 몇 명이 골랐는지만 보여요. 한 사람씩의 답은 보이지 않아요.</li>
      <li>지인은 내 답이나 결과를 볼 수 없어요.</li>
    </ul>
    <p class="take-due">지인 응답은 ${esc(dueText(pinv.expiresAt))}까지 받아요</p>
    <div class="take-peer-acts">
      ${canShare ? '<button type="button" class="btn btn--block" data-peer-share>지인에게 보내기 (카카오톡 등)</button>' : ''}
      <button type="button" class="btn btn--block ${canShare ? 'btn--ghost' : ''}" data-peer-copy>부탁 글과 링크 복사</button>
    </div>
  </section>`;
}

function wirePeer(inv) {
  const pinv = ctx && ctx.peerInv;
  if (!pinv) return;
  const text = () => peerMessage(inv, pinv);
  const sh = app.querySelector('[data-peer-share]');
  if (sh) sh.addEventListener('click', async () => {
    try { await navigator.share({ text: text() }); } catch (e) { if (e && e.name !== 'AbortError') toast('공유 창을 열지 못했어요. 글과 링크를 복사해서 보내 주세요.', 4200); }
  });
  const cp = app.querySelector('[data-peer-copy]');
  if (cp) cp.addEventListener('click', async () => {
    toast((await copyText(text())) ? '부탁 글과 링크를 복사했어요. 카카오톡이나 문자에 붙여 넣어 보내 주세요.' : '복사하지 못했어요. 잠시 후 다시 해 주세요.', 4200);
  });
}

(async () => {
  await ready();
  if (!validToken(token)) return gate('링크를 찾을 수 없어요', '주소가 끝까지 복사되었는지 확인해 주세요. 그래도 열리지 않으면 상담사님께 새 링크를 받아 주세요.');
  let inv = null;
  try { inv = await getInvite(token); } catch (e) { return gate('링크를 열지 못했어요', '인터넷 연결을 확인한 뒤 다시 열어 주세요.'); }
  if (!inv) return gate('링크를 찾을 수 없어요', '주소가 끝까지 복사되었는지 확인해 주세요. 그래도 열리지 않으면 상담사님께 새 링크를 받아 주세요.');
  if (inv.cancelledAt) return gate('보내기를 멈춘 링크예요', '상담사님께 새 링크를 받아 주세요.');
  if (Date.now() > (inv.expiresAt || 0)) return gate('기한이 지난 링크예요', `${dueText(inv.expiresAt)}까지 열려 있던 링크예요. 상담사님께 새 링크를 받아 주세요.`);
  const order = inviteTests(inv).filter((id) => (getTestMeta(id) || {}).status === 'open');
  if (!order.length) return gate('열 수 있는 검사가 없어요', '상담사님께 다시 확인해 주세요.');

  // 다른 기기에서 이미 보낸 검사도 '보냄'으로 (낸 시각만 읽을 수 있다)
  const done = readDone();
  await serverDone(order, done);
  writeDone(done);
  done.forEach(dropProgress);
  let peerInv = null;
  if (inv.peer && order.includes(PEER_TEST)) peerInv = await getPeerInvite(inv.peer).catch(() => null);
  ctx = { inv, order, done, peerInv };

  if (testId && order.includes(testId) && !done.has(testId)) {
    const def = await loadTest(testId);
    if (def) {
      document.title = `${def.title} | AZIT : Star&Moon`;
      view = 'run';
      await runTest(def, app, {
        ownerName: inv.ownerName,
        resume: resume === null ? undefined : resume,
        link: {
          token, invite: inv, tests: order, done,
          submit: (id, payload) => submitInvite(token, id, payload),
          submittedAt: (id) => inviteSubmittedAt(token, id),
          // here=false: 이 화면에서 보낸 게 아니라 다른 창·기기에서 보낸 걸 알게 된 것
          markDone: (id, here = true) => { if (here && id) sentHere.add(id); writeDone(done); },
        },
      });
      demoBar();
      return;
    }
  }
  // 이미 보낸 검사를 다시 열면(예전 화면의 '시작하기', 뒤로 가기 등) 목록에 그 사실을 알린다
  const already = testId && done.has(testId) ? testId : '';
  if (testId) { try { history.replaceState(null, '', home); } catch (e) { /* */ } }
  view = 'landing';
  landing(inv, order, done, already);
})();

// 뒤로 가기로 돌아오면 브라우저가 예전 화면을 그대로 꺼내 보여 준다(그때는 아직 '시작하기'였다).
// 그래서 다시 보이게 될 때마다 보낸 검사를 다시 확인한다: 목록이면 고쳐 그리고, 검사 중인데 그 검사를 이미 다른 곳에서 보냈으면 목록으로 보낸다
let checking = null;
let checkedAt = 0;
function recheck(force = false) {
  if (!ctx || checking || (!force && Date.now() - checkedAt < 4000)) return checking;
  checkedAt = Date.now();
  checking = (async () => {
    const { inv, order } = ctx;
    if (view === 'landing') {
      const done = new Set([...ctx.done, ...readDone()]);
      await serverDone(order, done);
      if (order.some((id) => done.has(id) !== ctx.done.has(id))) {
        ctx.done = done;
        writeDone(done);
        done.forEach(dropProgress);
        landing(inv, order, done);
      }
    } else if (view === 'run' && testId && !sentHere.has(testId)) {
      const at = readDone().has(testId) || (await inviteSubmittedAt(token, testId).catch(() => null));
      if (at) location.replace(`${home}&t=${encodeURIComponent(testId)}`);
    }
  })().finally(() => { checking = null; });
  return checking;
}
window.addEventListener('pageshow', (e) => { if (e.persisted) recheck(true); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') recheck(); });
