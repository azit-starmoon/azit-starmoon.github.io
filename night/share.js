// 숨은 방 — 공유 링크로 연 결과 (로그인 없이, 기한 안에서만)
import { nightShareGet } from '../assets/js/backend.js';
import { COPY } from './copy.js';
import { fill, has } from './common.js';
import { renderResult } from './view.js';

const app = document.getElementById('app');
const S = COPY.share;

(async () => {
  app.innerHTML = '<div class="loading"><div class="moon"></div></div>';
  const token = new URLSearchParams(location.search).get('s');
  const s = await nightShareGet(token);
  if (!s) { app.innerHTML = `<div class="card center"><h1 class="title">${fill(S.title)}</h1><p class="lead">${fill(S.expired)}</p></div>`; return; }
  const until = new Date(s.expiresAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
  renderResult(app, s.scores, {
    mode: 'share',
    extraTop: `<p class="eyebrow">${fill(S.title)}</p><p class="note">${fill(S.note)} <small>(${until}까지)</small></p>`,
  });
  if (has(S.cta)) app.insertAdjacentHTML('beforeend', `<p class="note center">${fill(S.cta)}</p>`);
})();
