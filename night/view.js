// 숨은 방 — 결과 화면 그리기 (내 결과, 담당자 보기, 공유 링크가 함께 쓴다)
import { TYPES, tier } from './data.js';
import { COPY } from './copy.js';
import { READING } from './reading.js';
import { TYPE_POSTS } from './blog.js';
import { art } from './art.js';
import { esc, fill, fmt, has, toast, copyText } from './common.js';

const R = COPY.result;
const byKey = Object.fromEntries(TYPES.map((t) => [t.key, t]));

export function rank(scores) {
  const rows = TYPES.map((t) => ({ ...t, score: Number(scores[t.key]) || 0 })).sort((a, b) => b.score - a.score);
  let rk = 0;
  rows.forEach((x, i) => { if (i === 0 || x.score !== rows[i - 1].score) rk = i + 1; x.rank = rk; });
  return rows;
}

const para = (t) => (has(t) ? String(t).split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') : '<p><span class="blank">(빈칸)</span></p>');
const postOf = (key) => TYPE_POSTS.find((p) => p.type === key);

// opts: { mode: 'self' | 'owner' | 'share', date, onShare(scores) → {url, stop()}, extraTop(html), actions(html) }
export function renderResult(el, scores, opts = {}) {
  const rows = rank(scores);
  const [a, b, c] = rows;
  const rd = READING[a.key] || {};
  const v = { name: a.name, en: a.en, second: b ? `${b.name} (${b.en})` : '', third: c ? `${c.name} (${c.en})` : '' };
  const full = opts.mode !== 'share';
  el.innerHTML = `
    ${opts.extraTop || ''}
    ${opts.date ? `<p class="eyebrow">${esc(opts.date)}</p>` : ''}
    <h1 class="title">${fill(R.title)}</h1>
    <section class="card halo">
      ${art(a.key, 'type-art type-art--hero')}
      <p class="rank">${fill(R.topLabel)}</p>
      <h2 class="top-name">${esc(a.name)}</h2><p class="en">${esc(a.en)}${a.group ? ` · ${esc(a.group)}` : ''}</p>
      <p class="score">${a.score}<small>%</small></p>
      <p class="short">${fill(a.short)}</p>
    </section>
    <section class="card">
      <p class="eyebrow">${fill(R.previewEyebrow)}</p>
      <h2>${fill(R.headline, v)}</h2>
      <div class="prose">${para(rd.lead)}</div>
      <p class="trait"><span>${fill(R.traitLabel)}</span> <b>${fill(rd.trait)}</b></p>
      <p class="combo">${fill(R.combo, v)}</p>
    </section>
    ${full ? `<section class="card full">
      <h2>${fill(R.fullTitle)}</h2>
      <ul class="includes">${R.fullIncludes.map((t) => `<li>${fill(t)}</li>`).join('')}</ul>
      ${['why', 'pattern', 'caution'].map((k, i) => `<div class="full-sec"><h3>${fill(R.fullSections[i])}</h3><div class="prose">${para(rd[k])}</div></div>`).join('')}
    </section>` : ''}
    <section class="card">
      <h2>${fill(R.listTitle)}</h2>
      <p class="note">${fill(R.listNote)}</p>
      <ul class="list">${rows.map((x) => { const t = tier(x.score); const post = postOf(x.key); return `<li class="${t.cls}">
        <span class="pct">${x.score}%</span><span class="nm">${art(x.key, 'type-art type-art--ic')}${esc(x.name)} <small>${esc(x.en)}</small><em>${esc(t.label)}</em></span>
        <span class="tb"><i style="width:${Math.max(x.score, 2)}%"></i></span>
        <span class="more">${fill(x.short)}${full && post ? ` <a href="blog.html?p=${encodeURIComponent(post.slug)}">${esc(R.more)} →</a>` : ''}</span></li>`; }).join('')}</ul>
    </section>
    <div class="row">
      <button class="btn btn--ghost" data-copy="all">${esc(R.copyAll)}</button>
      <button class="btn btn--ghost" data-copy="10">${esc(R.copyTop10)}</button>
      ${opts.onShare ? `<button class="btn" data-share>${esc(R.share)}</button>` : ''}
      ${opts.actions || ''}
    </div>
    <p class="share-out" data-share-out hidden></p>
    <p class="note foot">${fill(R.disclaimer)}</p>
    <p class="note foot credit-link"><a href="credits.html">그림 출처</a></p>`;

  el.querySelectorAll('.list li').forEach((li) => li.addEventListener('click', (e) => { if (!e.target.closest('a')) li.classList.toggle('open'); }));
  el.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
    const list = btn.dataset.copy === '10' ? rows.slice(0, 10) : rows;
    const txt = [...(has(R.copyHead) ? [R.copyHead, ''] : []), ...list.map((x) => `${x.score}% ${x.name} (${x.en})`)].join('\n');
    toast((await copyText(txt)) ? R.copied : '복사하지 못했어요');
  }));
  const sb = el.querySelector('[data-share]');
  if (sb) {
    const out = el.querySelector('[data-share-out]');
    sb.addEventListener('click', async () => {
      sb.disabled = true;
      try {
        const s = await opts.onShare(scores);
        const ok = await copyText(s.url);
        out.hidden = false;
        out.innerHTML = `<input readonly value="${esc(s.url)}" aria-label="공유 링크"> <button class="btn btn--ghost" data-stop>${esc(R.shareStop)}</button>`;
        out.querySelector('input').addEventListener('focus', (e) => e.target.select());
        out.querySelector('[data-stop]').addEventListener('click', async (e) => {
          e.target.disabled = true;
          try { await s.stop(); out.hidden = true; sb.disabled = false; toast(has(R.shareStopped) ? R.shareStopped : '공유를 멈췄어요'); } catch (err) { console.error(err); e.target.disabled = false; toast('멈추지 못했어요'); }
        });
        toast(ok ? (has(R.shareCopied) ? R.shareCopied : '링크를 복사했어요') : '링크를 만들었어요');
      } catch (err) {
        console.error(err); sb.disabled = false; toast('공유 링크를 만들지 못했어요');
      }
    });
  }
  return rows;
}
