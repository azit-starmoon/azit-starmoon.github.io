// AZIT : Star&Moon — 결과 고르기 → 결과지를 결과마다 PDF 파일로 (검사 결과 목록과 관리 화면이 함께 쓴다)
// 고른 결과는 '계정/결과번호' 키로 모아 두고, 화면 아래 띠의 'PDF로 받기'를 누르면 이 화면에서 바로 파일로 내려받는다(pdfsave.js).
import { savePdfs, PDF_MAX } from './pdfsave.js';

export function createPicker({ onChange } = {}) {
  const picked = new Set();
  const bar = document.createElement('div');
  bar.className = 'pick-bar no-print';
  bar.hidden = true;
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', '고른 결과');
  bar.innerHTML = `<div class="pick-bar-in">
    <p class="pick-n" aria-live="polite" data-pick-n></p>
    <button type="button" class="btn btn--ghost btn--small" data-pick-clear>고르기 풀기</button>
    <button type="button" class="btn btn--small" data-pick-print>PDF로 받기</button>
  </div>`;
  document.body.appendChild(bar);
  const nEl = bar.querySelector('[data-pick-n]');
  const go = bar.querySelector('[data-pick-print]');

  function sync() {
    const n = picked.size;
    bar.hidden = !n;
    document.body.classList.toggle('has-pick-bar', n > 0);
    const over = n > PDF_MAX;
    nEl.innerHTML = over ? `<strong>${n}건</strong> 골랐어요 <span>한 번에 ${PDF_MAX}건까지 받을 수 있어요</span>` : `<strong>${n}건</strong> 골랐어요`;
    go.disabled = over;
    if (onChange) onChange(picked);
  }
  bar.querySelector('[data-pick-clear]').addEventListener('click', () => { picked.clear(); sync(); });
  go.addEventListener('click', () => {
    if (!picked.size || picked.size > PDF_MAX) return;
    savePdfs([...picked]);
  });

  // 목록 안의 체크 상자를 고른 상태에 맞춘다 (다시 그린 뒤, 모두 고르기·풀기 뒤)
  function paint(root) {
    if (!root) return;
    const boxes = [...root.querySelectorAll('input[data-pick]')];
    boxes.forEach((c) => {
      c.checked = picked.has(c.value);
      const row = c.closest('[data-pick-row]');
      if (row) row.classList.toggle('is-picked', c.checked);
    });
    const all = root.querySelector('input[data-pick-all]');
    if (all) {
      const n = boxes.filter((c) => c.checked).length;
      all.checked = boxes.length > 0 && n === boxes.length;
      all.indeterminate = n > 0 && n < boxes.length;
      all.disabled = !boxes.length;
    }
  }

  // root 안의 체크 상자와 '모두 고르기'를 잇는다 (root는 다시 그려도 그대로인 바깥 상자)
  function wire(root) {
    root.addEventListener('change', (e) => {
      const c = e.target;
      if (!(c instanceof HTMLInputElement)) return;
      if (c.hasAttribute('data-pick')) {
        if (c.checked) picked.add(c.value); else picked.delete(c.value);
      } else if (c.hasAttribute('data-pick-all')) {
        root.querySelectorAll('input[data-pick]').forEach((x) => { if (c.checked) picked.add(x.value); else picked.delete(x.value); });
      } else return;
      paint(root);
      sync();
    });
  }

  return { picked, sync, paint, wire, bar };
}
