// 숨은 방 — 가이드 글 목록과 본문
import { TYPE_POSTS, ARTICLES } from './blog.js';
import { COPY } from './copy.js';
import { esc, fill, md, top } from './common.js';
import { TYPES } from './data.js';
import { art } from './art.js';

const app = document.getElementById('app');
const B = COPY.blog;
const all = [...TYPE_POSTS, ...ARTICLES];
const typeName = (k) => (TYPES.find((t) => t.key === k) || {}).name || '';

function render() {
  const slug = new URLSearchParams(location.search).get('p');
  const post = slug && all.find((p) => p.slug === slug);
  if (post) {
    app.innerHTML = `
      <p class="eyebrow"><a href="blog.html">← ${esc(B.back)}</a></p>
      ${post.type ? `${art(post.type, 'type-art type-art--post')}<p class="eyebrow">${esc(typeName(post.type))}</p>` : ''}
      <h1 class="title">${fill(post.title)}</h1>
      <article class="card prose article">${md(post.body)}</article>
      <p class="row"><a class="btn btn--ghost" href="./">처음 화면</a></p>`;
    document.title = post.title || 'AZIT : Star&Moon';
  } else {
    const item = (p) => `<li><a href="blog.html?p=${encodeURIComponent(p.slug)}">${p.type ? art(p.type, 'type-art type-art--ic') : ''}<b>${fill(p.title)}</b>${p.type ? ` <small>${esc(typeName(p.type))}</small>` : ''}<span>${fill(p.summary)}</span></a></li>`;
    app.innerHTML = `
      <p class="eyebrow"><a href="./">← 처음 화면</a></p>
      <h1 class="title">${fill(B.title)}</h1>
      <p class="lead">${fill(B.intro)}</p>
      <section class="card"><h2>${fill(B.typesTitle)}</h2><ul class="posts">${TYPE_POSTS.map(item).join('')}</ul></section>
      <section class="card"><h2>${fill(B.articlesTitle)}</h2><ul class="posts">${ARTICLES.map(item).join('')}</ul></section>`;
  }
  top();
}
render();
