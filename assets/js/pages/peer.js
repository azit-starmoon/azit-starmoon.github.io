// AZIT : Star&Moon — 조하리의 창: 지인 답 (내담자가 보낸 부탁 링크)
// 로그인과 이름 없이 연다. 단어 40개마다 그 사람을 얼마나 잘 나타내는지 네 단계로 고르고 보낸다.
// 답은 1~12번 칸 중 빈칸에 한 번 들어간다(칸은 무작위). 이름, 관계, 답한 시각은 어디에도 남지 않는다.
// 지인은 내담자의 답과 결과를 볼 수 없다. 진행은 이 기기에만 저장했다가 보내면 지운다.
import { ready, isDemo, getPeerInvite, submitPeer, validToken, PEER_MIN, PEER_MAX } from '../backend.js';
import { brandHTML, esc } from '../ui.js';
import { dueText } from '../links.js';
import { WORDS, AREAS, AREA_ORDER, LEVELS } from '../../../tests/johari/items.js';

const app = document.getElementById('app');
const ptoken = new URLSearchParams(location.search).get('p') || '';
const KEY = `azit:peer:${ptoken}`;
const DONE = `azit:peer:done:${ptoken}`;
let inv = null;
let answers = {};

const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(answers)); } catch (e) { /* 저장소를 못 쓰면 이 화면에서만 */ } };
const isDone = () => { try { return !!localStorage.getItem(DONE); } catch (e) { return false; } };

function shell(inner) {
  app.innerHTML = `<div class="take-page"><div class="wrap take-wrap">
    <span class="brand take-brand">${brandHTML()}</span>
    ${inner}
  </div></div>`;
  if (isDemo) {
    const bar = document.createElement('div');
    bar.className = 'demo-bar';
    bar.textContent = '체험 모드예요. 보낸 답도 이 기기 안에만 저장돼요.';
    app.prepend(bar);
  }
  const h = app.querySelector('[data-focus]');
  if (h) h.focus({ preventScroll: true });
}

function gate(title, body) {
  document.title = `${title} | AZIT : Star&Moon`;
  shell(`<section class="take-card take-gate" aria-labelledby="pe-title">
    <h1 id="pe-title" tabindex="-1" data-focus>${esc(title)}</h1>
    <p class="take-lead">${esc(body)}</p>
  </section>`);
}

function thanks() {
  document.title = '답을 보냈어요 | AZIT : Star&Moon';
  shell(`<section class="take-card take-gate" aria-labelledby="pe-title">
    <h1 id="pe-title" tabindex="-1" data-focus>답을 보냈어요</h1>
    <p class="take-lead">${esc(inv.name)} 님을 위해 시간을 내 주셔서 고마워요. 보내 주신 답은 이름 없이 다른 분들의 답과 합쳐져서, ${PEER_MIN}명 이상이 모이면 ${esc(inv.name)} 님과 상담사님이 함께 봐요.</p>
  </section>`);
}

function intro() {
  document.title = '조하리의 창 응답 부탁 | AZIT : Star&Moon';
  const n = Object.keys(answers).length;
  shell(`<section class="take-card" aria-labelledby="pe-title">
    <p class="take-from">${esc(inv.name)} 님의 부탁</p>
    <h1 id="pe-title" tabindex="-1" data-focus>${esc(inv.name)} 님은 어떤 사람인가요?</h1>
    <p class="take-lead">${esc(inv.name)} 님이 상담에서 '내가 보는 나'와 '곁의 사람들이 보는 나'를 견줘 보는 조하리의 창을 하고 있어요. ${esc(inv.name)} 님을 떠올리며 단어 40개가 그분을 얼마나 잘 나타내는지 골라 주세요. 4분쯤 걸려요.</p>
    <ul class="take-peer-facts">
      <li>이름이나 ${esc(inv.name)} 님과의 관계를 묻지 않아요. 답한 시각도 남지 않아요.</li>
      <li>보내 주신 답은 다른 분들의 답과 합쳐져서, 단어마다 몇 명이 골랐는지만 보여요. ${PEER_MIN}명 이상이 답해야 결과가 열려요.</li>
      <li>그래서 누가 어떻게 답했는지는 ${esc(inv.name)} 님도 상담사님도 알 수 없어요. 편하게, 솔직하게 답해 주세요.</li>
    </ul>
    <p class="take-due">${esc(dueText(inv.expiresAt))}까지 답할 수 있어요</p>
    <button type="button" class="btn btn--block" data-start>${n ? `이어서 하기 (${n}/${WORDS.length})` : '시작하기'}</button>
  </section>`);
  app.querySelector('[data-start]').addEventListener('click', form);
}

function form() {
  document.title = `${inv.name} 님은 어떤 사람인가요? | AZIT : Star&Moon`;
  shell(`<section class="take-card pe-form" aria-labelledby="pe-title">
    <h1 id="pe-title" tabindex="-1" data-focus>${esc(inv.name)} 님을 떠올리며</h1>
    <p class="take-lead">단어마다 ${esc(inv.name)} 님을 얼마나 잘 나타내는지 골라 주세요. 되었으면 하는 모습이 아니라, 지금까지 곁에서 본 모습을 기준으로 해요.</p>
    ${AREA_ORDER.map((a) => `<fieldset class="pe-area"><legend>${esc(AREAS[a].name)}</legend>
      ${WORDS.filter((w) => w.area === a).map((w) => `<div class="pe-word" data-word="${w.id}" role="radiogroup" aria-labelledby="pw-${w.id}">
        <p class="pe-w" id="pw-${w.id}"><strong>${esc(w.word)}</strong><span>${esc(w.gloss)}</span></p>
        <div class="pe-opts">${LEVELS.map((l, v) => `<button type="button" role="radio" class="pe-opt" data-v="${v}" aria-checked="${answers[w.id] === v}">${esc(l)}</button>`).join('')}</div>
      </div>`).join('')}
    </fieldset>`).join('')}
    <div class="pe-foot">
      <p class="pe-count" data-count aria-live="polite"></p>
      <button type="button" class="btn btn--block" data-send>답 보내기</button>
    </div>
  </section>`);
  const count = () => {
    const n = WORDS.filter((w) => answers[w.id] !== undefined).length;
    app.querySelector('[data-count]').textContent = n < WORDS.length ? `${WORDS.length}개 중 ${n}개 답함` : '모두 답했어요. 보내 주세요.';
  };
  app.querySelector('.pe-form').addEventListener('click', (e) => {
    const b = e.target.closest('.pe-opt');
    if (!b) return;
    const row = b.closest('[data-word]');
    answers[row.dataset.word] = Number(b.dataset.v);
    row.querySelectorAll('.pe-opt').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    row.classList.remove('is-missing');
    save();
    count();
  });
  app.querySelector('[data-send]').addEventListener('click', send);
  count();
}

async function send(e) {
  const btn = e.currentTarget;
  const missing = WORDS.filter((w) => answers[w.id] === undefined);
  if (missing.length) {
    missing.forEach((w) => { const r = app.querySelector(`[data-word="${w.id}"]`); if (r) r.classList.add('is-missing'); });
    const first = app.querySelector(`[data-word="${missing[0].id}"]`);
    if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
    app.querySelector('[data-count]').textContent = `아직 답하지 않은 단어가 ${missing.length}개 있어요.`;
    return;
  }
  btn.disabled = true;
  btn.textContent = '보내는 중';
  try {
    await submitPeer(ptoken, Object.fromEntries(WORDS.map((w) => [w.id, answers[w.id]])));
    try { localStorage.setItem(DONE, '1'); localStorage.removeItem(KEY); } catch (err) { /* */ }
    thanks();
  } catch (err) {
    console.warn(err);
    if (err && err.message === 'full') {
      gate('답을 더 받을 수 없어요', `이미 ${PEER_MAX}명이 답했거나 응답 기한이 지났어요. 마음 써 주셔서 고마워요.`);
      return;
    }
    btn.disabled = false;
    btn.textContent = '다시 보내기';
    app.querySelector('[data-count]').textContent = '보내지 못했어요. 인터넷 연결을 확인한 뒤 다시 눌러 주세요. 답은 이 기기에 남아 있어요.';
  }
}

(async () => {
  await ready();
  const missing = '주소가 끝까지 복사되었는지 확인해 주세요. 그래도 열리지 않으면 부탁한 분께 링크를 다시 받아 주세요.';
  if (!validToken(ptoken)) return gate('링크를 찾을 수 없어요', missing);
  try { inv = await getPeerInvite(ptoken); } catch (e) { return gate('링크를 열지 못했어요', '인터넷 연결을 확인한 뒤 다시 열어 주세요.'); }
  if (!inv) return gate('링크를 찾을 수 없어요', missing);
  if (isDone()) return thanks();
  if (inv.cancelledAt) return gate('응답을 받지 않는 링크예요', '부탁한 분이 응답 받기를 멈췄어요. 마음 써 주셔서 고마워요.');
  if (Date.now() > (inv.expiresAt || 0)) return gate('응답 기한이 지났어요', `${dueText(inv.expiresAt)}까지 받던 링크예요. 마음 써 주셔서 고마워요.`);
  answers = Object.fromEntries(Object.entries(load()).filter(([k, v]) => WORDS.some((w) => w.id === k) && [0, 1, 2, 3].includes(v)));
  intro();
})();
