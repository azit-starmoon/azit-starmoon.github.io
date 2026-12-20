// 숨은 방 — 첫 화면, 문항, 결과
import { SCALE, TYPES, ITEMS, SAFETY, score } from './data.js';
import { COPY } from './copy.js';
import { ARTICLES } from './blog.js';
import { esc, fill, fmt, has, toast, top } from './common.js';
import { renderResult } from './view.js';
import { art } from './art.js';
import { ready, currentUser, isOwner, nightSave, nightShare, nightShareStop } from '../assets/js/backend.js';

const app = document.getElementById('app');
const K = { ans: 'azit:night:answers', order: 'azit:night:order', page: 'azit:night:page', last: 'azit:night:last' };
const PER = 9;
const PAGES = Math.ceil(ITEMS.length / PER);
const I = COPY.intro;
const T = COPY.test;
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 진행 */ } };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let answers = get(K.ans, {});
let order = get(K.order, null);
let page = get(K.page, 0);
const sec = (title, inner, cls = '') => `<section class="card ${cls}"><h2>${fill(title)}</h2>${inner}</section>`;

function intro() {
  const n = Object.keys(answers).length;
  const last = get(K.last, null);
  app.innerHTML = `
    <header class="hero">
      <p class="eyebrow">${fill(I.eyebrow)}</p>
      <h1 class="title">${fill(I.title)}</h1>
      <p class="subtitle">${fill(I.subtitle)}</p>
      <p class="lead">${fill(I.description)}</p>
      <p class="time">${fill(I.time)}</p>
      <label class="check"><input type="checkbox" data-adult> <span>${fill(I.adult)}</span></label>
      <div class="row center">
        <button class="btn btn--glow" data-start disabled>${esc(n ? fmt(I.resume, { done: n }) : I.start)}</button>
        ${n ? `<button class="btn btn--ghost" data-reset>${esc(I.restart)}</button>` : ''}
        ${last ? `<button class="btn btn--ghost" data-last>${esc(I.last)}</button>` : ''}
      </div>
      <p class="note">${fill(I.disclaimer)}</p>
      <p class="hero-links"><a href="blog.html">${esc(I.guideLink)}</a><span data-owner-link></span></p>
    </header>
    ${sec(COPY.about.title, `<p class="prose">${fill(COPY.about.body)}</p>`)}
    ${sec(COPY.preview.title, `<details class="preview"><summary>${fill(COPY.preview.button)}</summary><ul class="plain">${TYPES.map((t) => `<li>${art(t.key, 'type-art type-art--ic')}<span><b>${esc(t.name)}</b> <small>${esc(t.en)}</small> — ${fill(t.short)}</span></li>`).join('')}</ul></details>`)}
    ${sec(COPY.features.title, `<ul class="dots">${COPY.features.items.map((x) => `<li>${fill(x)}</li>`).join('')}</ul>`)}
    ${sec(COPY.howto.title, `<ol class="steps">${COPY.howto.steps.map((x) => `<li>${fill(x)}</li>`).join('')}</ol>`)}
    ${sec(COPY.principles.title, `<ul class="plain principles">${SAFETY.map(([h, t]) => `<li><b>${fill(h)}</b> ${fill(t)}</li>`).join('')}</ul>`)}
    ${sec(COPY.faq.title, COPY.faq.items.map(([q, a]) => `<details class="faq"><summary>${fill(q)}</summary><p>${fill(a)}</p></details>`).join(''))}
    ${sec(COPY.guide.title, `<ul class="plain links">${ARTICLES.slice(0, 6).map((p) => `<li><a href="blog.html?p=${encodeURIComponent(p.slug)}">${fill(p.title)}</a></li>`).join('')}</ul>`)}`;
  const adult = app.querySelector('[data-adult]');
  const startBtn = app.querySelector('[data-start]');
  adult.addEventListener('change', () => { startBtn.disabled = !adult.checked; });
  startBtn.addEventListener('click', () => {
    if (!order) { order = shuffle(ITEMS.map((i) => i.id)); set(K.order, order); }
    test(); top();
  });
  app.querySelector('[data-reset]')?.addEventListener('click', () => {
    if (!adult.checked) { adult.focus(); adult.closest('.check').classList.add('miss'); return; }
    answers = {}; order = shuffle(ITEMS.map((i) => i.id)); page = 0;
    set(K.ans, answers); set(K.order, order); set(K.page, 0); test(); top();
  });
  app.querySelector('[data-last]')?.addEventListener('click', () => { showResult(get(K.last, null)); });
  isOwner().then((own) => {
    const slot = app.querySelector('[data-owner-link]');
    if (own && slot) slot.innerHTML = ' · <a href="list.html">담당자 보기</a>';
  }).catch(() => {});
}

function progressText(done) {
  return done === 81 ? fmt(T.complete, { done }) : fmt(T.remaining, { done, left: Math.ceil(((81 - done) * 8) / 60) });
}

function test() {
  const ids = order.slice(page * PER, page * PER + PER);
  const done = Object.keys(answers).length;
  const fact = COPY.facts.find((f) => f.page === page + 1);
  app.innerHTML = `
    <div class="progress"><p class="pl">${fill(T.progressLabel)}</p><div class="bar"><i style="width:${(done / 81) * 100}%"></i></div>
      <p class="pt"><span>${page + 1} / ${PAGES}</span><span data-pt>${esc(progressText(done))}</span></p></div>
    <p class="note save-note">${fill(T.saveNote)}</p>
    ${fact ? `<aside class="fact"><b>${fill(fact.title)}</b><p>${fill(fact.body)}</p></aside>` : ''}
    ${ids.map((id, i) => {
      const it = ITEMS.find((x) => x.id === id);
      return `<div class="q" data-q="${id}"><h3><small>Q${page * PER + i + 1}</small>${fill(it.text)}</h3>
        <div class="scale" role="radiogroup" aria-label="${esc(it.text)}">${SCALE.map((s) => `<button type="button" role="radio" aria-checked="${answers[id] === s.v}" aria-label="${esc(s.label)}" title="${esc(s.label)}" data-v="${s.v}" class="${answers[id] === s.v ? 'on' : ''}"></button>`).join('')}</div>
        <div class="ends"><span>${fill(T.ends[0])}</span><span>${fill(T.ends[1])}</span><span>${fill(T.ends[2])}</span></div></div>`;
    }).join('')}
    <div class="row between">
      <button class="btn btn--ghost" data-prev ${page === 0 ? 'disabled' : ''}>${esc(T.prev)}</button>
      <button class="btn btn--glow" data-next>${esc(page === PAGES - 1 ? T.submit : T.next)}</button>
    </div>`;
  app.querySelectorAll('.q').forEach((q) => {
    q.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      answers[+q.dataset.q] = +b.dataset.v; set(K.ans, answers);
      q.querySelectorAll('button').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
      q.classList.remove('miss');
      const d = Object.keys(answers).length;
      app.querySelector('.progress i').style.width = `${(d / 81) * 100}%`;
      app.querySelector('[data-pt]').textContent = progressText(d);
      const nextQ = q.nextElementSibling;
      if (nextQ && nextQ.classList.contains('q') && !answers[+nextQ.dataset.q]) nextQ.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
  app.querySelector('[data-prev]').addEventListener('click', () => { if (page > 0) { page--; set(K.page, page); test(); top(); } });
  app.querySelector('[data-next]').addEventListener('click', () => {
    const miss = ids.findIndex((id) => !answers[id]);
    if (miss >= 0) {
      const el = app.querySelector(`[data-q="${ids[miss]}"]`);
      el.classList.add('miss'); el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast(fmt(T.missing, { n: page * PER + miss + 1 })); return;
    }
    if (page < PAGES - 1) { page++; set(K.page, page); test(); top(); return; }
    finish();
  });
}

async function finish() {
  const scores = Object.fromEntries(score(answers).map((x) => [x.key, x.score]));
  const kept = { ...answers };
  app.innerHTML = `<div class="loading"><div class="moon"></div><p>${fill(T.loading)}</p></div>`; top();
  const saving = (async () => { try { await ready(); if (currentUser()) await nightSave({ scores, answers: kept }); } catch (e) { console.error(e); } })();
  await Promise.all([saving, new Promise((r) => setTimeout(r, 2200))]);
  const rec = { at: Date.now(), scores };
  set(K.last, rec); set(K.ans, null); set(K.order, null); set(K.page, null);
  answers = {}; order = null; page = 0;
  showResult(rec);
}

function showResult(rec) {
  const date = new Date(rec.at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  renderResult(app, rec.scores, {
    mode: 'self', date,
    onShare: async (scores) => {
      await ready();
      if (!currentUser()) throw new Error('로그인이 필요해요');
      const s = await nightShare(scores);
      return { url: new URL(`s.html?s=${s.token}`, location.href).href, stop: () => nightShareStop(s.token) };
    },
    actions: `<button class="btn btn--ghost" data-again>${esc(COPY.result.again)}</button>`,
  });
  app.querySelector('[data-again]').addEventListener('click', () => { intro(); top(); });
  top();
}

intro();
