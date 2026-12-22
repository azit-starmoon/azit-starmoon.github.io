// AZIT : Star&Moon — 결과지 목차
import { markChapters } from './chapters.js';
// 지금 읽고 있는 부분을 목차에 표시하고, 목차 줄만 옆으로 밀어서 그 항목이 보이게 한다.
// scrollIntoView는 쓰지 않는다: 화면 위에 붙어 있는(sticky) 목차에 쓰면 화면 전체를 함께 끌어당겨서,
// 스크롤로 다음 부분에 닿을 때마다 화면이 제자리로 돌아가는 문제가 생긴다.
export function wireToc(el) {
  const nav = el.querySelector('.toc-inner');
  const links = Array.from(el.querySelectorAll('.toc a'));
  if (!nav || !links.length) return;
  const pairs = links
    .map((a) => [a, el.querySelector(`[id="${a.getAttribute('href').slice(1)}"]`)])
    .filter(([, sec]) => sec);
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = null;

  const show = (a) => {
    if (a === current) return;
    if (current) current.removeAttribute('aria-current');
    current = a;
    if (!a) return;
    a.setAttribute('aria-current', 'true');
    const box = nav.getBoundingClientRect();
    const r = a.getBoundingClientRect();
    const delta = r.left + r.width / 2 - (box.left + box.width / 2);
    if (Math.abs(delta) > 4) nav.scrollTo({ left: nav.scrollLeft + delta, behavior: calm ? 'auto' : 'smooth' });
  };

  // 화면 위쪽 35% 선을 지난 마지막 부분이 '지금 읽는 부분'. 맨 아래에 닿으면 마지막 부분.
  const pick = () => {
    ticking = false;
    const line = window.innerHeight * 0.35;
    let active = null;
    for (const [a, sec] of pairs) {
      if (!a.isConnected || !sec.isConnected || !sec.offsetParent) continue; // 지운 칸, 접힌 칸은 건너뜀
      if (sec.getBoundingClientRect().top <= line) active = a;
      else break;
    }
    const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (bottom && active) { const last = pairs.filter(([a, sec]) => a.isConnected && sec.isConnected && sec.offsetParent).pop(); if (last) active = last[0]; }
    show(active);
  };
  let ticking = false;
  // 휴대폰: 내려 읽는 동안은 목차 줄을 비켜 두고, 조금이라도 올리면 다시 보여 준다(화면 위 14%를 돌려준다)
  const toc = el.querySelector('.toc');
  const narrow = window.matchMedia ? window.matchMedia('(max-width: 600px)') : { matches: false };
  let lastY = window.scrollY;
  const tuck = () => {
    const y = window.scrollY;
    if (!toc) return;
    if (!narrow.matches || y < 240) toc.classList.remove('toc--away');
    else if (y > lastY + 6) toc.classList.add('toc--away');
    else if (y < lastY - 6) toc.classList.remove('toc--away');
    if (Math.abs(y - lastY) > 6) lastY = y;
  };
  window.addEventListener('scroll', tuck, { passive: true });
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(pick);
  }, { passive: true });
  window.addEventListener('resize', pick, { passive: true });
  pick();
}

// 접힌 '점수와 근거'를 열고 닫는다. 목차에서 접힌 칸을 누르면 먼저 연다.
export function wireEvidence(el) {
  const box = el.querySelector('[data-evidence]');
  if (!box || box.dataset.wired) return;
  box.dataset.wired = '1';
  const btn = box.querySelector('[data-evidence-toggle]');
  const set = (open) => {
    if (open) box.removeAttribute('data-collapsed'); else box.setAttribute('data-collapsed', '');
    if (btn) { btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? '접기' : '펼쳐 보기'; }
  };
  if (btn) btn.addEventListener('click', () => set(box.hasAttribute('data-collapsed')));
  el.querySelectorAll('.toc a').forEach((a) => a.addEventListener('click', () => {
    const t = el.querySelector(`[id="${a.getAttribute('href').slice(1)}"]`);
    if (t && box.contains(t) && box.hasAttribute('data-collapsed')) set(true);
  }));
}

// 모든 결과지 공통 마무리: 위로 카드는 언제나 맨 끝, 공유 화면(받는 분)에는 상담사용 응답 점검을 빼고 보여 준다 (PDF는 표지 '응답' 칸만 뺌)
export function finishReport(el, ctx) {
  const report = el.querySelector('.report');
  if (!report) return;
  if (ctx.shared) el.querySelectorAll('#r-check, .toc a[href="#r-check"]').forEach((n) => n.remove());
  // 표지 '응답 확인 필요' 칸은 상담사 화면에만. 받는 분이 보는 공유 화면과 PDF에서는 뺀다.
  if (ctx.shared || ctx.pdf) {
    el.querySelectorAll('.cover-facts > div').forEach((d) => { if ((d.querySelector('dt') || {}).textContent === '응답') d.remove(); });
  }
  // 위로 카드는 언제나 맨 끝(접어 둔 '점수와 근거'보다도 뒤). 위로의 말로 끝나게.
  const closing = report.querySelector('.closing');
  if (closing) report.appendChild(closing);
  markChapters(report, ctx.test);
  // 휴대폰에서는 표지의 어려운 낱말 칸(날개·본능 등)을 '한눈에 보기' 아래로 내린다(넓은 화면은 표지 그대로)
  const art = el.querySelector('.cover-hero--art');
  const facts = art && el.querySelector('.cover .cover-facts');
  const sum = report.querySelector('#r-summary');
  if (facts && sum && !report.querySelector('.cover-facts--after')) {
    const copy = facts.cloneNode(true);
    copy.classList.add('cover-facts--after');
    facts.classList.add('cover-facts--cover');
    sum.appendChild(copy);
  }
  wireEvidence(el);
}

