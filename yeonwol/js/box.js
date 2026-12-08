// 연월명리 — 내 사주함 (사주 보기와 궁합이 함께 쓴다)
// 계정 없이도 쓴다. 조회한 원국은
//  1) 이 기기(localStorage)에 늘 남기고,
//  2) 담당자에게 한 번만 모으고(sajuLog, 같은 사람은 다시 보내지 않음),
//  3) 승인된 계정으로 들어와 있으면 그 계정의 사주함(saju/{uid})에도 남긴다.
import { saveSaju, listSaju, deleteSaju, logSaju, sajuKey, currentUser } from '../../assets/js/backend.js';

const DEVICE = 'yw:saju:device';
const SENT = 'yw:saju:sent';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장소를 못 쓰는 환경 */ } };

let member = false; // 승인된 계정으로 들어와 있는지 (shell이 알려 준다)
export function useAccount(on) { member = !!on; }

export const idOf = (rec) => sajuKey(rec);

export async function keep(rec) {
  const id = idOf(rec);
  const dev = read(DEVICE);
  dev[id] = { ...rec, savedAt: Date.now() };
  write(DEVICE, dev);
  const sent = read(SENT);
  if (!sent[id]) {
    // 이미 모인 사람이면 규칙이 덮어쓰기를 막는다. 어느 쪽이든 다시 보내지 않게 표시한다.
    const mark = () => { const s = read(SENT); s[id] = 1; write(SENT, s); };
    logSaju(rec).then(mark, (e) => { if (/permission/i.test(String((e && (e.code || e.message)) || ''))) mark(); });
  }
  if (member) { try { await saveSaju(rec); } catch (e) { console.warn('계정 사주함 저장 실패', e); } }
  return id;
}

// { list }
export async function loadSaved() {
  const map = new Map(Object.entries(read(DEVICE)).map(([id, x]) => [id, { id, ...x }]));
  // 예전에 계정 저장이 막혀 이 기기에 남겨 둔 것도 함께 보여 준다
  const uid = (currentUser() || {}).uid;
  if (uid) Object.entries(read(`yw:saju:local:${uid}`)).forEach(([id, x]) => { if (!map.has(id)) map.set(id, { id, ...x }); });
  if (member) {
    try {
      (await listSaju()).forEach((x) => { const d = map.get(x.id); map.set(x.id, { ...x, ...(d || {}), id: x.id, inAccount: true }); });
    } catch (e) { /* 계정 사주함을 못 읽어도 기기 것은 보여 준다 */ }
  }
  const list = [...map.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  return { list };
}

export async function forget(x) {
  const dev = read(DEVICE); delete dev[x.id]; write(DEVICE, dev);
  const uid = (currentUser() || {}).uid;
  if (uid) { const k = `yw:saju:local:${uid}`; const l = read(k); if (l[x.id]) { delete l[x.id]; write(k, l); } }
  if (member && x.inAccount) await deleteSaju(x.id);
}

export const pad2 = (n) => String(n).padStart(2, '0');
export const birthText = (x) => `${x.y}.${pad2(x.m)}.${pad2(x.d)}${x.calendar === 'lunar' ? `(음${x.leap ? '·윤' : ''})` : ''}`;
