// 연월명리 — 내 사주함 (사주 보기와 궁합이 함께 쓴다)
// 계정에 저장하고, 계정 저장이 안 되면 이 기기에 두었다가 다음에 옮긴다.
import { saveSaju, listSaju, deleteSaju, sajuKey, currentUser } from '../../assets/js/backend.js';

const localKey = () => `yw:saju:local:${(currentUser() || {}).uid || 'anon'}`;
const readLocal = () => { try { return JSON.parse(localStorage.getItem(localKey()) || '{}'); } catch (e) { return {}; } };
const writeLocal = (v) => { try { localStorage.setItem(localKey(), JSON.stringify(v)); } catch (e) { /* 저장소를 못 쓰는 환경 */ } };

// true: 계정에 저장, false: 이 기기에 저장
export async function keep(rec) {
  try {
    await saveSaju(rec);
    return true;
  } catch (e) {
    console.warn('사주함 계정 저장 실패, 이 기기에 저장', e);
    const loc = readLocal();
    loc[sajuKey(rec)] = { ...rec, savedAt: Date.now() };
    writeLocal(loc);
    return false;
  }
}

// { list, localOnly }
export async function loadSaved() {
  let remote = [];
  let remoteOk = true;
  try { remote = await listSaju(); } catch (e) { remoteOk = false; }
  const loc = readLocal();
  if (remoteOk && Object.keys(loc).length) {
    try {
      for (const r of Object.values(loc)) await saveSaju(r);
      writeLocal({});
      remote = await listSaju();
    } catch (e) { /* 아직 계정 저장이 안 됨 */ }
  }
  const left = readLocal();
  const map = new Map(remote.map((x) => [x.id, x]));
  Object.entries(left).forEach(([id, x]) => { if (!map.has(id)) map.set(id, { id, ...x, local: true }); });
  const list = [...map.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  return { list, localOnly: Object.keys(left).length };
}

export async function forget(x) {
  if (x.local) { const loc = readLocal(); delete loc[x.id]; writeLocal(loc); return; }
  await deleteSaju(x.id);
}

export const idOf = (rec) => sajuKey(rec);
export const pad2 = (n) => String(n).padStart(2, '0');
export const birthText = (x) => `${x.y}.${pad2(x.m)}.${pad2(x.d)}${x.calendar === 'lunar' ? `(음${x.leap ? '·윤' : ''})` : ''}`;
