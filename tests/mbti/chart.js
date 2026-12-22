// AZIT : Star&Moon — AZIT MBTI 세부유형 검사 그림
// poleRow: 양쪽 글자 사이의 자리를 보여 주는 눈금
import { esc } from '../../assets/js/ui.js';

// 양쪽 이름 사이 눈금. v는 0(왼쪽)~100(오른쪽). 점은 양 끝에서 잘리지 않게 안쪽으로 조금 당긴다.
export function poleRow({ lo, hi, v, side, label }) {
  const x = 3 + Math.max(0, Math.min(100, Number(v) || 0)) * 0.94;
  const from = Math.min(50, x);
  return `<div class="mb-pole" role="img" aria-label="${esc(label)}">
    <span class="mb-end${side === 'lo' ? ' is-on' : ''}">${esc(lo)}</span><span class="mb-end mb-end--hi${side === 'hi' ? ' is-on' : ''}">${esc(hi)}</span>
    <span class="mb-track"><i class="mb-mid"></i><i class="mb-fill" style="left:${from.toFixed(1)}%;width:${Math.abs(x - 50).toFixed(1)}%"></i><i class="mb-dot" style="left:${x.toFixed(1)}%"></i></span>
  </div>`;
}
