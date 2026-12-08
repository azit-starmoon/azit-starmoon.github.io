// 연월명리 — 데이터 관리 (담당자만)
// sajuLog에 모인 원국 전체를 보고, 찾고, CSV로 내려받고, 지운다.
import { enter, esc } from './common.js';
import { listSajuLog, deleteSajuLog } from '../../assets/js/backend.js';
import { birthText, syncAll, pickBest } from './box.js';

const table = document.querySelector('[data-table]');
const q = document.querySelector('[data-q]');
const count = document.querySelector('[data-count]');
let rows = [];
let tidied = 0; // 같은 사람이라 정리한 이전 원국 수

const when = (t) => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const b64 = (o) => { const bytes = new TextEncoder().encode(JSON.stringify(o)); let s = ''; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ymd = (x) => `${x.y}${String(x.m).padStart(2, '0')}${String(x.d).padStart(2, '0')}`;

function draw() {
  const k = q.value.trim().replace(/[.\s-]/g, '');
  const list = rows.filter((x) => !k || (x.name || '').includes(k) || ymd(x).includes(k));
  count.textContent = `모두 ${rows.length}명${k ? ` · 찾은 ${list.length}명` : ''}${tidied ? ` · 같은 사람의 이전 원국 ${tidied}개는 정리했어요` : ''}`;
  if (!rows.length) { table.innerHTML = '<p class="yw-empty" style="padding:16px">아직 모인 원국이 없어요.</p>'; return; }
  table.innerHTML = `<table class="yw-table"><thead><tr><th>모인 때</th><th>이름</th><th>성별</th><th>생년월일</th><th>시각</th><th>원국</th><th></th></tr></thead><tbody>${list.map((x) => `<tr>
      <td>${esc(when(x.savedAt))}</td><td>${esc(x.name || '이름 없음')}</td><td>${x.gender === 'f' ? '여' : '남'}</td>
      <td>${esc(birthText(x))}</td><td>${esc(x.time || '모름')}</td><td class="yw-han-cell">${esc(x.chart || '')}</td>
      <td><a class="yw-btn yw-btn--line" href="index.html#view=${b64(x)}">원국 보기</a> <button type="button" class="yw-btn yw-btn--plain" data-del="${esc(x.id)}">지우기</button></td>
    </tr>`).join('')}</tbody></table>`;
}

table.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-del]');
  if (!b) return;
  if (!b.dataset.armed) {
    b.dataset.armed = '1'; b.textContent = '정말 지우기';
    setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = '지우기'; } }, 3000);
    return;
  }
  b.disabled = true;
  try { await deleteSajuLog(b.dataset.del); rows = rows.filter((x) => x.id !== b.dataset.del); draw(); } catch (err) { console.error(err); b.textContent = '지우지 못했어요'; }
});
q.addEventListener('input', draw);

document.querySelector('[data-csv]').addEventListener('click', () => {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['모인 때', '이름', '성별', '달력', '윤달', '생년월일', '시각', '출생지', '원국'].map(cell).join(',')]
    .concat(rows.map((x) => [when(x.savedAt), x.name, x.gender === 'f' ? '여' : '남', x.calendar === 'lunar' ? '음력' : '양력', x.leap ? '윤달' : '', `${x.y}.${x.m}.${x.d}`, x.time || '모름', x.city || '', x.chart || ''].map(cell).join(',')));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `연월명리-모인원국-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

enter('data.html').then(async (st) => {
  if (!st) return;
  await syncAll();
  try {
    // 이름과 생년월일이 같은 사람은 시각이 있는 것, 그다음 나중 것 하나만 남기고 나머지는 지운다
    const { keep, drop } = pickBest(await listSajuLog());
    rows = keep;
    const done = await Promise.all(drop.map((x) => deleteSajuLog(x.id).then(() => 1, (e) => { console.warn(e); return 0; })));
    tidied = done.reduce((a, b) => a + b, 0);
  } catch (e) {
    console.error(e);
    table.innerHTML = '<p class="yw-empty" style="padding:16px">불러오지 못했어요. Firebase 보안 규칙을 최신으로 게시했는지 확인해 주세요.</p>';
    return;
  }
  draw();
});
