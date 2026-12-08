// 연월명리 — 새 버전 받기
// GitHub Pages는 파일을 10분쯤 브라우저에 담아 두어서, 고친 직후에는 예전 화면 파일이 쓰일 수 있다.
// version.json을 캐시 없이 읽어 이 기기가 본 버전과 다르면 연월명리 파일을 새로 받아 두고,
// 지금 화면이 담아 둔 예전 파일로 그려졌으면 한 번 다시 연다(주소의 # 뒤도 그대로).
const SEEN = 'yw:version';
const ONCE = 'yw:version:reloaded';
const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
const set = (s, k, v) => { try { s.setItem(k, v); } catch (e) { /* 저장소를 못 쓰는 환경 */ } };

function fromCache() {
  try {
    const list = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
      .filter((e) => e.name.startsWith(location.origin) && (e.entryType === 'navigation' || /\.(js|css|html)(\?|$)/.test(e.name)));
    if (!list.length || list.some((e) => typeof e.transferSize !== 'number')) return true;
    return list.some((e) => e.transferSize === 0 && e.decodedBodySize > 0);
  } catch (e) { return true; }
}

(async () => {
  try {
    const r = await fetch(new URL('../version.json', location.href), { cache: 'no-store' });
    const { v, files } = await r.json();
    if (!v || get(localStorage, SEEN) === v) return;
    const mine = (files || []).filter((f) => f.startsWith('yeonwol/') || /assets\/js\/(backend|config|inapp)\.js$/.test(f));
    await Promise.race([
      Promise.all(mine.map((f) => fetch(new URL(`../${f}`, location.href), { cache: 'reload' }).then((x) => x.arrayBuffer()).catch(() => {}))),
      new Promise((ok) => setTimeout(ok, 12000)),
    ]);
    set(localStorage, SEEN, v);
    if (fromCache() && get(sessionStorage, ONCE) !== v) {
      set(sessionStorage, ONCE, v);
      location.reload();
    }
  } catch (e) { /* 확인하지 못해도 화면은 그대로 쓴다 */ }
})();
