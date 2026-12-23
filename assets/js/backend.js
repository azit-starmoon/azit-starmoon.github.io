// AZIT : Star&Moon — 로그인과 저장소
// Firebase(구글 로그인 + Realtime Database)를 쓰고, 설정이 없거나 ?demo=1 이면
// 이 기기 안에서만 동작하는 체험 모드로 같은 기능을 흉내 낸다.
import { FIREBASE, FIREBASE_SDK, OWNER_EMAIL } from './config.js';

const DEMO_FLAG = 'azit:demo';
const DEMO_DB = 'azit:demo:db';
const DEMO_USER = 'azit:demo:user';
// 체험 모드의 계정 단계: owner(담당자, 기본), admin(관리자), member(상담사), user(승인 전)
const DEMO_ROLE = 'azit:demo:role';
const DEMO_ROLES = ['owner', 'admin', 'member', 'user'];

(() => {
  try {
    const q = new URLSearchParams(location.search);
    const p = q.get('demo');
    if (p === '1') localStorage.setItem(DEMO_FLAG, '1');
    if (p === '0') localStorage.removeItem(DEMO_FLAG);
    const r = q.get('demorole');
    if (r === 'owner') localStorage.removeItem(DEMO_ROLE);
    else if (DEMO_ROLES.includes(r)) localStorage.setItem(DEMO_ROLE, r);
  } catch (e) { /* 저장소를 못 쓰는 환경 */ }
})();

function demoRole() {
  try {
    const r = localStorage.getItem(DEMO_ROLE);
    return DEMO_ROLES.includes(r) ? r : 'owner';
  } catch (e) { return 'owner'; }
}

function readFlag() {
  try { return localStorage.getItem(DEMO_FLAG) === '1'; } catch (e) { return false; }
}

export const MODE = !FIREBASE || readFlag() ? 'demo' : 'firebase';
export const isDemo = MODE === 'demo';

let fb = null;
let user; // undefined = 아직 모름, null = 로그아웃
const listeners = new Set();
let readyPromise = null;

function emit() { listeners.forEach((cb) => { try { cb(user); } catch (e) { console.error(e); } }); }

function normalize(u) {
  if (!u) return null;
  return {
    uid: u.uid,
    name: u.displayName || (u.email ? u.email.split('@')[0] : '이름 없음'),
    email: u.email || '',
    photo: u.photoURL || '',
  };
}

// ── Realtime Database가 돌려주는 모양 ────────────────
// null·빈 배열·빈 객체는 저장되지 않는다(안이 비면 그 칸이 통째로 사라진다).
// 배열은 번호 키로 저장되었다가, 키가 모두 번호이고 절반 넘게 차 있으면 배열로 돌아온다(빈 자리는 비어 있음).
// Firebase SDK의 val()과 같은 규칙이다. 체험 모드 저장소도 이 모양을 따라서, 실제에서만 생기던 문제가
// 체험 모드와 점검(tools/smoke.py)에서 먼저 드러나게 한다.
export function rtdbShape(v) {
  if (v === null || v === undefined) return undefined;
  if (typeof v !== 'object') return v;
  const entries = (Array.isArray(v) ? v.map((x, i) => [String(i), x]) : Object.entries(v))
    .map(([k, x]) => [k, rtdbShape(x)])
    .filter(([, x]) => x !== undefined);
  if (!entries.length) return undefined;
  if (entries.every(([k]) => /^(0|[1-9]\d*)$/.test(k))) {
    const max = Math.max(...entries.map(([k]) => Number(k)));
    if (max < 2 * entries.length) {
      const arr = [];
      entries.forEach(([k, x]) => { arr[Number(k)] = x; });
      return arr;
    }
  }
  return Object.fromEntries(entries);
}

// ── 체험 모드 저장소 ───────────────────────────────
function demoRead() {
  try { return JSON.parse(localStorage.getItem(DEMO_DB) || '{}'); } catch (e) { return {}; }
}
function demoWrite(tree) { localStorage.setItem(DEMO_DB, JSON.stringify(tree)); }
function parts(path) { return path.split('/').filter(Boolean); }
function demoGet(path) {
  let node = demoRead();
  for (const k of parts(path)) {
    if (node == null || typeof node !== 'object') return null;
    node = node[k];
  }
  const v = rtdbShape(node);
  return v === undefined ? null : v;
}
function demoSet(path, value) {
  const tree = demoRead();
  const ks = parts(path);
  let node = tree;
  for (let i = 0; i < ks.length - 1; i++) {
    if (node[ks[i]] == null || typeof node[ks[i]] !== 'object') node[ks[i]] = {};
    node = node[ks[i]];
  }
  const last = ks[ks.length - 1];
  const v = value === null || value === undefined ? undefined : rtdbShape(JSON.parse(JSON.stringify(value)));
  if (v === undefined) delete node[last];
  else node[last] = v;
  demoWrite(tree);
}
function pushKey() {
  // Firebase push 키처럼 시간순으로 정렬되는 20자 키
  const chars = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
  let now = Date.now();
  let out = '';
  for (let i = 0; i < 8; i++) { out = chars.charAt(now % 64) + out; now = Math.floor(now / 64); }
  const rnd = crypto.getRandomValues(new Uint8Array(12));
  for (let i = 0; i < 12; i++) out += chars.charAt(rnd[i] % 64);
  return out;
}

// ── 초기화 ────────────────────────────────────────
export function ready() {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    await null; // 아래의 emit()이 readyPromise가 정해진 뒤에 돌도록 한 박자 미룬다
    if (MODE === 'firebase') {
      const [A, F, D] = await Promise.all([
        import(`${FIREBASE_SDK}firebase-app.js`),
        import(`${FIREBASE_SDK}firebase-auth.js`),
        import(`${FIREBASE_SDK}firebase-database.js`),
      ]);
      const app = A.initializeApp(FIREBASE);
      const auth = F.getAuth(app);
      const db = D.getDatabase(app);
      fb = { auth, db, F, D };
      F.getRedirectResult(auth).catch(() => {});
      await new Promise((resolve) => {
        let first = true;
        F.onAuthStateChanged(auth, (u) => {
          user = normalize(u);
          if (user) touchUser().catch(() => {});
          emit();
          if (first) { first = false; resolve(); }
        });
      });
    } else {
      try { user = JSON.parse(localStorage.getItem(DEMO_USER) || 'null'); } catch (e) { user = null; }
      emit();
    }
  })();
  return readyPromise;
}

export function currentUser() { return user || null; }

export function onUser(cb) {
  listeners.add(cb);
  if (user !== undefined) cb(user);
  return () => listeners.delete(cb);
}

// ── 로그인 ────────────────────────────────────────
// 팝업 차단을 피하려고, 버튼을 누른 그 순간에 바로 팝업을 연다 (앞에 await를 두지 않는다)
export function signIn() {
  if (MODE === 'demo') {
    user = { uid: 'demo-user', name: '체험 사용자', email: 'demo@azit.local', photo: '' };
    localStorage.setItem(DEMO_USER, JSON.stringify(user));
    emit();
    return Promise.resolve(user);
  }
  if (!fb) return ready().then(() => signIn());
  const { auth, F } = fb;
  const provider = new F.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return F.signInWithPopup(auth, provider)
    .then((res) => normalize(res.user))
    .catch(async (e) => {
      const code = e && e.code;
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment' || code === 'auth/web-storage-unsupported') {
        await F.signInWithRedirect(auth, provider);
        return null;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
      throw e;
    });
}

export async function signOut() {
  await ready();
  if (MODE === 'demo') {
    localStorage.removeItem(DEMO_USER);
    user = null;
    emit();
    return;
  }
  await fb.F.signOut(fb.auth);
}

// ── 데이터 기본 동작 ──────────────────────────────
async function dbGet(path) {
  await ready();
  if (MODE === 'demo') return demoGet(path);
  const snap = await fb.D.get(fb.D.ref(fb.db, path));
  return snap.exists() ? snap.val() : null;
}
async function dbSet(path, value) {
  await ready();
  if (MODE === 'demo') return demoSet(path, value);
  // Firebase는 undefined가 섞인 값을 통째로 거부하니, 저장 전에 한 번 걸러 낸다
  const clean = value === null || typeof value !== 'object' ? value : JSON.parse(JSON.stringify(value));
  return fb.D.set(fb.D.ref(fb.db, path), clean);
}
async function dbRemove(path) {
  await ready();
  if (MODE === 'demo') return demoSet(path, null);
  return fb.D.remove(fb.D.ref(fb.db, path));
}
// 여러 자리를 한 번에 쓴다: 모두 되거나 모두 안 된다(값이 null이면 그 자리를 지운다). 자리마다 보안 규칙을 따로 본다
async function dbUpdate(updates) {
  await ready();
  if (MODE === 'demo') { Object.entries(updates).forEach(([p, v]) => demoSet(p, v)); return; }
  return fb.D.update(fb.D.ref(fb.db), JSON.parse(JSON.stringify(updates))); // undefined는 빼고 null(지우기)은 남긴다
}
function newKey(path) {
  if (MODE === 'demo') return pushKey();
  return fb.D.push(fb.D.ref(fb.db, path)).key;
}

function requireUser() {
  if (!user) throw new Error('로그인이 필요해요.');
  return user;
}

async function touchUser() {
  if (!user) return;
  await dbSet(`users/${user.uid}`, { name: user.name, email: user.email, photo: user.photo || '', updatedAt: Date.now() });
}

// ── 계정 단계 ─────────────────────────────────────
// 담당자(owner) > 관리자(admin) > 상담사(member)
//  담당자: config.js의 OWNER_EMAIL 계정 하나. 모든 기능 (관리자 지정, 다른 계정 결과 공유·지우기, 생년월일 넣기, CSV, 문항 분석)
//  관리자: 담당자가 지정(admins). 상담사 승인·거절·승인 취소, 모든 결과 보기
//  상담사: 담당자나 관리자가 승인(members). 검사 진행, 내 계정의 결과 보기·공유·지우기
// 화면에서 나누고, 데이터베이스 보안 규칙(firebase/database.rules.json)도 같은 선을 지킨다(콘솔에 게시해야 적용).
// 규칙은 담당자를 구글 계정 주소(auth.token.email, 확인된 이메일)로 알아본다. 규칙을 고치면 node tools/rules-check.mjs로 확인.
export const ROLE_NAME = { owner: '담당자', admin: '관리자', member: '상담사' };

export async function isOwner() {
  await ready();
  if (!user) return false;
  if (MODE === 'demo') return demoRole() === 'owner';
  return !!OWNER_EMAIL && String(user.email || '').toLowerCase() === OWNER_EMAIL.toLowerCase();
}

// 관리 화면을 쓸 수 있는지 (관리자이거나 담당자)
export async function isAdmin() {
  await ready();
  if (!user) return false;
  if (MODE === 'demo') return demoRole() === 'owner' || demoRole() === 'admin';
  if (await isOwner()) return true;
  try { return (await dbGet(`admins/${user.uid}`)) === true; } catch (e) { return false; }
}

export async function isUserAdmin(uid) {
  if (MODE === 'demo') return uid === (user && user.uid) && demoRole() === 'admin';
  try { return (await dbGet(`admins/${uid}`)) === true; } catch (e) { return false; }
}

// 관리자로 지정된 계정들 { uid: true } (못 읽으면 빈 목록)
export async function listAdmins() {
  if (MODE === 'demo') return user && demoRole() === 'admin' ? { [user.uid]: true } : {};
  try { return (await dbGet('admins')) || {}; } catch (e) { return {}; }
}

export async function setUserAdmin(uid, on) {
  requireUser();
  if (!(await isOwner())) throw new Error('관리자 지정은 담당자만 할 수 있어요.');
  if (on) await dbSet(`admins/${uid}`, true);
  else await dbRemove(`admins/${uid}`);
}

// 다른 계정의 결과를 바꾸는 일(공유, 지우기, 생년월일 넣기)은 담당자만
async function requireOwnOrOwner(uid) {
  const u = requireUser();
  if (uid !== u.uid && !(await isOwner())) throw new Error('다른 계정의 결과는 담당자만 바꿀 수 있어요.');
}

// ── 승인된 상담사 ─────────────────────────────────
async function safeGet(path) {
  try { return await dbGet(path); } catch (e) { return null; }
}

async function myMember() {
  const m = await safeGet(`members/${user.uid}`);
  if (m || MODE !== 'demo' || demoRole() !== 'member') return m;
  return { name: user.name, email: user.email, approvedAt: 0 }; // 체험 모드의 승인된 상담사
}

// 화면 머리의 계정 메뉴에 보여 줄 단계
export async function myRole() {
  await ready();
  if (!user) return null;
  if (await isOwner()) return 'owner';
  if (await isAdmin()) return 'admin';
  return (await myMember()) ? 'member' : null;
}

// 지금 로그인한 계정이 사이트를 쓸 수 있는지. role: owner | admin | member | null(승인 전)
// admin은 관리 화면을 쓸 수 있는지(관리자 또는 담당자), owner는 담당자인지
export async function accessStatus() {
  await ready();
  if (!user) return { user: null, role: null, owner: false, admin: false, member: null, request: null, approved: false };
  const [owner, admin, member, request] = await Promise.all([isOwner(), isAdmin(), myMember(), safeGet(`requests/${user.uid}`)]);
  const role = owner ? 'owner' : admin ? 'admin' : member ? 'member' : null;
  return { user, role, owner, admin, member, request, approved: !!role };
}

export function greetingName(status) {
  return (status && status.member && status.member.name) || (user && user.name) || '';
}

export async function sendRequest({ name, note }) {
  const u = requireUser();
  const data = { name: String(name || '').slice(0, 30), email: u.email || '', note: String(note || '').slice(0, 100), createdAt: Date.now() };
  await dbSet(`requests/${u.uid}`, data);
  return data;
}

export async function cancelRequest() {
  const u = requireUser();
  await dbRemove(`requests/${u.uid}`);
}

export async function listRequests() {
  return (await dbGet('requests')) || {};
}

export async function listMembers() {
  return (await dbGet('members')) || {};
}

async function requireStaff() {
  requireUser();
  if (!(await isAdmin())) throw new Error('관리자나 담당자만 할 수 있어요.');
}

export async function approveMember(uid, info = {}) {
  const u = requireUser();
  await requireStaff();
  await dbSet(`members/${uid}`, {
    name: String(info.name || '').trim().slice(0, 30) || '상담사',
    email: info.email || '',
    note: String(info.note || '').trim().slice(0, 100),
    approvedAt: Date.now(),
    approvedBy: u.uid,
  });
  await dbRemove(`requests/${uid}`);
}

// 승인된 상담사의 이름과 소속 고치기 (관리자 계정의 정보는 담당자만, 보안 규칙도 같다)
export async function updateMember(uid, { name, note } = {}) {
  const u = requireUser();
  await requireStaff();
  if (!(await isOwner()) && (await isUserAdmin(uid))) throw new Error('관리자 계정의 정보는 담당자만 고칠 수 있어요.');
  const cur = await dbGet(`members/${uid}`);
  if (!cur) throw new Error('승인된 상담사가 아니에요.');
  const clean = String(name || '').trim().slice(0, 30);
  if (!clean) throw new Error('이름을 적어 주세요.');
  await dbSet(`members/${uid}`, { ...cur, name: clean, note: String(note || '').trim().slice(0, 100), updatedAt: Date.now(), updatedBy: u.uid });
}

// 상담사 계정 정보 (내 계정이 아니면 담당자와 관리자만 읽을 수 있다. 못 읽으면 null)
export async function getMember(uid) {
  try { return await dbGet(`members/${uid}`); } catch (e) { return null; }
}

export async function rejectRequest(uid) {
  await requireStaff();
  await dbRemove(`requests/${uid}`);
}

// 관리자는 상담사의 승인만 취소할 수 있고, 관리자 계정의 승인은 담당자만 취소한다
export async function revokeMember(uid) {
  await requireStaff();
  if (!(await isOwner()) && (await isUserAdmin(uid))) throw new Error('관리자 계정의 승인은 담당자만 취소할 수 있어요.');
  await dbRemove(`members/${uid}`);
}

// ── 결과 ──────────────────────────────────────────
// ── 진행 중인 검사 (상담사 계정에 임시 저장) ─────────
// 건너뛴 문항(null)은 Firebase가 지워 버리므로 0으로 바꿔 저장하고, 읽을 때 되돌린다. (실제 응답에는 0이 없다)
const draftKey = (id) => String(id).replace(/[.#$[\]/]/g, '-');
const encodeAnswers = (a) => Object.fromEntries(Object.entries(a || {}).map(([k, v]) => [k, v === null ? 0 : v]));
const decodeAnswers = (a) => Object.fromEntries(Object.entries(a || {}).map(([k, v]) => [k, v === 0 ? null : v]));

export async function saveDraft(id, data) {
  const u = requireUser();
  await dbSet(`drafts/${u.uid}/${draftKey(id)}`, { ...data, answers: encodeAnswers(data.answers) });
}

export async function listDrafts() {
  await ready();
  if (!user) return [];
  const v = (await dbGet(`drafts/${user.uid}`)) || {};
  return Object.values(v).filter((d) => d && d.answers).map((d) => ({ ...d, answers: decodeAnswers(d.answers) }));
}

export async function deleteDraft(id) {
  await ready();
  if (!user) return;
  await dbRemove(`drafts/${user.uid}/${draftKey(id)}`);
}

// 이 진행이 아직 계정에 있는지: 마지막으로 저장한 시각, 없으면 null (다른 창·기기에서 끝냈거나 지웠다)
export async function draftSavedAt(id) {
  await ready();
  if (!user) return null;
  const v = await dbGet(`drafts/${user.uid}/${draftKey(id)}/savedAt`);
  return typeof v === 'number' ? v : null;
}

// ── 연월명리 사주함 (yeonwol/) ─────────────────────────
// 상담사가 조회한 원국의 입력값을 계정에 남긴다. 같은 사람(이름·생년월일·시각·성별·달력)이면 같은 키라서 덮어쓴다.
const SAJU_FIELDS = ['name', 'gender', 'calendar', 'leap', 'y', 'm', 'd', 'time', 'lon', 'city', 'trueSolar', 'zi', 'salBase', 'chart'];
export function sajuKey(r) {
  const raw = `${r.name || ''}|${r.gender}|${r.calendar}|${r.leap ? 1 : 0}|${r.y}-${r.m}-${r.d}|${r.time || ''}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `s${(h >>> 0).toString(36)}`;
}
export async function saveSaju(rec) {
  const u = requireUser();
  const clean = Object.fromEntries(SAJU_FIELDS.filter((k) => rec[k] !== undefined && rec[k] !== '').map((k) => [k, rec[k]]));
  clean.name = String(clean.name || '').slice(0, 30);
  if (clean.city) clean.city = String(clean.city).slice(0, 20);
  const key = sajuKey(clean);
  await dbSet(`saju/${u.uid}/${key}`, { ...clean, savedAt: Date.now() });
  return key;
}
// 연월명리를 계정 없이 쓸 때도 조회한 원국을 담당자에게 모은다(sajuLog). 아무나 새로 쓸 수 있고, 같은 키는 덮어쓰지 못하며, 읽기는 담당자만.
export async function logSaju(rec) {
  const clean = Object.fromEntries(SAJU_FIELDS.filter((k) => rec[k] !== undefined && rec[k] !== '').map((k) => [k, rec[k]]));
  clean.name = String(clean.name || '').slice(0, 30);
  if (clean.city) clean.city = String(clean.city).slice(0, 20);
  const key = sajuKey(clean);
  await dbSet(`sajuLog/${key}`, { ...clean, savedAt: Date.now() });
  return key;
}
// 담당자: 모인 원국 전체 보기와 지우기
export async function listSajuLog() {
  await ready();
  const v = (await dbGet('sajuLog')) || {};
  return Object.entries(v).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}
export async function deleteSajuLog(id) {
  requireUser();
  await dbRemove(`sajuLog/${id}`);
}
export async function listSaju() {
  await ready();
  if (!user) return [];
  const v = (await dbGet(`saju/${user.uid}`)) || {};
  return Object.entries(v).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}
export async function deleteSaju(id) {
  const u = requireUser();
  await dbRemove(`saju/${u.uid}/${id}`);
}

// 결과 키는 저장한 시각 순서로 늘어서는 push 키다(앞 8자가 시각). 그래서 색인 없이 키만으로
// '어느 시각 이후에 저장한 결과'를 잘라 읽을 수 있다. timeKey는 그 시각에 해당하는 8자 키.
const KEY_CHARS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
export function timeKey(ts) {
  let n = Math.max(0, Math.floor(Number(ts) || 0));
  let out = '';
  for (let i = 0; i < 8; i++) { out = KEY_CHARS.charAt(n % 64) + out; n = Math.floor(n / 64); }
  return out;
}

// 내 계정의 결과 가운데 키가 from 이상인 것 (from: timeKey로 만든 시각 키, 또는 앞서 읽은 결과 키)
export async function listMyResultsFrom(from) {
  const u = requireUser();
  await ready();
  if (MODE === 'demo') {
    const tree = demoGet(`results/${u.uid}`) || {};
    return Object.entries(tree).filter(([rid]) => rid >= from).map(([rid, r]) => ({ uid: u.uid, rid, ...r }));
  }
  const { D, db } = fb;
  const snap = await D.get(D.query(D.ref(db, `results/${u.uid}`), D.orderByKey(), D.startAt(from)));
  const out = [];
  snap.forEach((c) => { out.push({ uid: u.uid, rid: c.key, ...c.val() }); }); // 참을 돌려주면 forEach가 멈추니 값을 돌려주지 않는다
  return out;
}

// opts.rid, opts.createdAt: 링크로 받은 검사를 옮길 때 (같은 답을 두 번 옮기지 않게 키를 정해 두고, 낸 시각을 남긴다)
export async function saveResult(record, opts = {}) {
  const u = requireUser();
  await ready();
  const rid = opts.rid || newKey(`results/${u.uid}`);
  const data = { ...record, uid: u.uid, email: u.email, createdAt: opts.createdAt || Date.now() };
  await dbSet(`results/${u.uid}/${rid}`, data);
  return { uid: u.uid, rid };
}

export async function getResult(uid, rid) {
  return dbGet(`results/${uid}/${rid}`);
}

// 담당자: 생년월일 없이 저장된 예전 결과에 생년월일을 넣는다 (저장된 결과를 고치는 건 담당자만)
export async function setResultBirth(uid, rid, birth) {
  requireUser();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birth || ''))) throw new Error('생년월일 형식이 아니에요.');
  if (!(await isOwner())) throw new Error('담당자만 할 수 있어요.');
  await dbSet(`results/${uid}/${rid}/birth`, birth);
}

export async function listMyResults() {
  const u = requireUser();
  const tree = (await dbGet(`results/${u.uid}`)) || {};
  return Object.entries(tree)
    .map(([rid, r]) => ({ uid: u.uid, rid, ...r }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// 한 상담사 계정의 결과 (내 계정이 아니면 관리자만 읽을 수 있다)
export async function listResultsOf(uid) {
  const u = requireUser();
  if (!uid || uid === u.uid) return listMyResults();
  const tree = (await dbGet(`results/${uid}`)) || {};
  return Object.entries(tree)
    .map(([rid, r]) => ({ uid, rid, ...r }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function listAllResults() {
  const tree = (await dbGet('results')) || {};
  const out = [];
  Object.entries(tree).forEach(([uid, byRid]) => {
    Object.entries(byRid || {}).forEach(([rid, r]) => out.push({ uid, rid, ...r }));
  });
  return out.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function listUsers() {
  return (await dbGet('users')) || {};
}

export async function deleteResult(uid, rid) {
  await requireOwnOrOwner(uid);
  const rec = await dbGet(`results/${uid}/${rid}`);
  if (rec && rec.shareToken) {
    try { await dbRemove(`shares/${rec.shareToken}`); } catch (e) { /* 이미 지워짐 */ }
  }
  await dbRemove(`results/${uid}/${rid}`);
}

// 담당자: 결과를 다른 상담사 계정으로 옮긴다(그 상담사의 '검사 결과'와 종합 결과지로 간다).
// 결과 번호는 그대로 두고 새 계정에 쓰면서 원래 자리를 지우는데, 두 자리를 한 번에 써서 중간에 끊겨도 결과가 사라지거나 둘로 남지 않는다.
// 결과 안의 상담사 표시(uid, 이메일, 이름)도 새 상담사로 바꾸고, 누구에게서 언제 옮겼는지 moves에 남긴다.
// 공유 링크는 주소를 그대로 두고 새 상담사가 멈출 수 있게 다시 쓴다(보안 규칙상 공유는 고쳐 쓸 수 없어 지우고 같은 주소로 새로 쓴다).
// to: { uid, name, email }. 돌려주는 것: { share } — '' 공유 없음, 'kept' 링크 그대로, 'stuck' 링크는 열리지만 예전 상담사 이름으로 남음, 'lost' 링크가 닫힘
export async function moveResult(fromUid, rid, { to, fromName = '' } = {}) {
  const u = requireUser();
  if (!(await isOwner())) throw new Error('결과의 상담사는 담당자만 바꿀 수 있어요.');
  const toUid = to && to.uid;
  if (!toUid || toUid === fromUid) throw new Error('받을 상담사를 골라 주세요.');
  const rec = await dbGet(`results/${fromUid}/${rid}`);
  if (!rec) throw new Error('결과를 찾을 수 없어요. 이미 옮겼거나 지웠을 수 있어요.');
  if (await dbGet(`results/${toUid}/${rid}`)) throw new Error('받을 상담사 계정에 같은 결과가 이미 있어요.');
  const moves = (Array.isArray(rec.moves) ? rec.moves : Object.values(rec.moves || {})).filter(Boolean).slice(-9);
  moves.push({ from: fromUid, fromName: String(fromName || rec.ownerName || '').slice(0, 30), to: toUid, toName: String(to.name || '').slice(0, 30), at: Date.now(), by: u.uid });
  const next = { ...rec, uid: toUid, email: to.email || '', ownerName: String(to.name || rec.ownerName || '').slice(0, 30), moves };
  await dbUpdate({ [`results/${toUid}/${rid}`]: next, [`results/${fromUid}/${rid}`]: null });
  if (!rec.shareToken) return { share: '' };
  const path = `shares/${rec.shareToken}`;
  try {
    const sh = await dbGet(path);
    if (!sh) { await dbSet(`results/${toUid}/${rid}/shareToken`, null); return { share: '' }; }
    if (sh.ownerUid !== toUid) {
      await dbRemove(path);
      await dbSet(path, { ...sh, ownerUid: toUid, createdBy: u.uid });
    }
    return { share: 'kept' };
  } catch (e) {
    console.warn('공유 링크 옮기기', e);
    const still = await dbGet(path).catch(() => null);
    if (still) return { share: still.ownerUid === toUid ? 'kept' : 'stuck' };
    await dbSet(`results/${toUid}/${rid}/shareToken`, null).catch(() => {});
    return { share: 'lost' };
  }
}

// ── 공유 링크 ────────────────────────────────────
function newToken() {
  const chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rnd = crypto.getRandomValues(new Uint8Array(24));
  let out = '';
  for (let i = 0; i < 24; i++) out += chars.charAt(rnd[i] % chars.length);
  return out;
}

export async function createShare(uid, rid) {
  const u = requireUser();
  await requireOwnOrOwner(uid);
  const rec = await getResult(uid, rid);
  if (!rec) throw new Error('결과를 찾을 수 없어요.');
  if (rec.shareToken) {
    const existing = await dbGet(`shares/${rec.shareToken}`);
    if (existing) return rec.shareToken;
  }
  const token = newToken();
  const payload = {
    testId: rec.testId,
    version: rec.version || '',
    name: rec.name || '',
    createdAt: rec.createdAt || Date.now(),
    scores: rec.scores,
  };
  await dbSet(`shares/${token}`, { ownerUid: uid, resultId: rid, createdBy: u.uid, createdAt: Date.now(), payload });
  await dbSet(`results/${uid}/${rid}/shareToken`, token);
  return token;
}

export async function revokeShare(uid, rid) {
  await requireOwnOrOwner(uid);
  const rec = await getResult(uid, rid);
  if (rec && rec.shareToken) {
    await dbRemove(`shares/${rec.shareToken}`);
    await dbSet(`results/${uid}/${rid}/shareToken`, null);
  }
}

export async function getShare(token) {
  if (!/^[A-Za-z0-9]{20,64}$/.test(token || '')) return null;
  return dbGet(`shares/${token}`);
}

export function shareUrl(token) {
  return new URL(`result.html?s=${encodeURIComponent(token)}`, location.href).href;
}

export function resultUrl(uid, rid) {
  return `result.html?u=${encodeURIComponent(uid)}&r=${encodeURIComponent(rid)}`;
}

// 종합 결과지: 그 검사자의 결과 한 건을 기준으로 연다 (주소에 이름을 넣지 않는다)
export function personUrl(uid, rid) {
  return `person.html?u=${encodeURIComponent(uid)}&r=${encodeURIComponent(rid)}`;
}

// ── 검사 링크 (내담자에게 보내서 혼자 답하게 하는 검사) ──────────
// invites/{토큰}            링크를 연 사람이 읽는 것: 보낸 상담사 이름, 받는 분 이름, 검사 목록, 기한. 토큰을 아는 사람만 읽는다
// submissions/{토큰}/{검사}  내담자가 낸 답. 링크가 열려 있는 동안 검사마다 한 번만 쓸 수 있고, 링크를 만든 상담사만 읽는다
// inviteIndex/{계정}/{토큰}  상담사가 보낸 링크 목록. 생년월일처럼 링크에 싣지 않는 것은 여기에만 둔다
// 채점은 상담사가 사이트를 열 때 그 기기에서 한다(links.js). 그래서 내담자가 점수를 꾸며 넣을 수 없다.
export const INVITE_DAYS = 7;
export const validToken = (t) => /^[A-Za-z0-9]{20,40}$/.test(String(t || ''));
// 링크의 검사 차례: 링크(invites)는 order와 tests 표, 보낸 목록(inviteIndex)은 tests 글자로 적혀 있다
export const inviteTests = (inv) => {
  if (!inv) return [];
  const list = String(inv.order || (typeof inv.tests === 'string' ? inv.tests : '')).split(',').filter(Boolean);
  return inv.tests && typeof inv.tests === 'object' ? list.filter((id) => inv.tests[id] === true) : list;
};

export async function createInvite({ name, birth = '', tests = [], bundle = '', ownerName = '' }) {
  const u = requireUser();
  const clean = String(name || '').trim().slice(0, 20);
  if (!clean) throw new Error('받는 분 이름을 적어 주세요.');
  let list = [...new Set(tests)].filter(Boolean).slice(0, 6);
  if (!list.length) throw new Error('보낼 검사를 골라 주세요.');
  if (list.includes(PEER_TEST)) list = [PEER_TEST]; // 조하리의 창은 다른 검사와 함께 보내지 않는다
  const token = newToken();
  const now = Date.now();
  // 7일 뒤 그날 밤 23시 59분까지 열어 둔다(안내문의 '○월 ○일까지'가 그날 하루 내내 맞게). 규칙은 8일 안쪽만 받는다
  // 조하리의 창 링크는 내 답과 지인 답을 모두 3일 안에 받는다(링크와 지인 부탁 링크의 기한이 같다)
  const end = new Date(now + (list.includes(PEER_TEST) ? PEER_DAYS : INVITE_DAYS) * 864e5);
  end.setHours(23, 59, 59, 0);
  const expiresAt = end.getTime();
  const owner = String(ownerName || u.name || '').trim().slice(0, 30) || '상담사';
  const order = list.join(',');
  // 조하리의 창: 지인에게 보낼 부탁 링크를 따로 만든다(주소가 달라서 지인은 내담자 링크·결과를 볼 수 없다)
  const peer = list.includes(PEER_TEST) ? newToken() : '';
  const peerExpiresAt = peer ? expiresAt : 0;
  await dbSet(`inviteIndex/${u.uid}/${token}`, {
    name: clean, ...(birth ? { birth } : {}), tests: order, ...(bundle ? { bundle } : {}), ownerName: owner, createdAt: now, expiresAt,
    ...(peer ? { peer, peerExpiresAt } : {}),
  });
  try {
    if (peer) await dbSet(`peerInvites/${peer}`, { uid: u.uid, ownerName: owner, name: clean, min: PEER_MIN, createdAt: now, expiresAt: peerExpiresAt });
    await dbSet(`invites/${token}`, {
      uid: u.uid, ownerName: owner, name: clean, needBirth: !birth, tests: Object.fromEntries(list.map((id) => [id, true])), order, createdAt: now, expiresAt,
      ...(peer ? { peer } : {}),
    });
  } catch (e) {
    if (peer) await dbRemove(`peerInvites/${peer}`).catch(() => {});
    await dbRemove(`inviteIndex/${u.uid}/${token}`).catch(() => {});
    throw e;
  }
  return { token, expiresAt, ...(peer ? { peer, peerExpiresAt } : {}) };
}

// 내담자: 링크 읽기 (로그인 없이)
export async function getInvite(token) {
  if (!validToken(token)) return null;
  return dbGet(`invites/${token}`);
}

// 내담자: 이 검사를 이미 냈는지 (낸 시각, 없으면 null). 답은 못 읽고 낸 시각만 읽을 수 있다
export async function inviteSubmittedAt(token, testId) {
  if (!validToken(token)) return null;
  const v = await dbGet(`submissions/${token}/${testId}/submittedAt`);
  return typeof v === 'number' ? v : null;
}

// 내담자: 답 내기 (검사마다 한 번). 건너뛴 문항(null)은 0으로 바꿔 저장한다
export async function submitInvite(token, testId, data) {
  if (!validToken(token)) throw new Error('링크가 올바르지 않아요.');
  if (MODE === 'demo') {
    // 체험 모드도 보안 규칙과 같이: 열린 링크에 적힌 검사 자리에, 검사마다 한 번만 쓸 수 있다
    const inv = demoGet(`invites/${token}`);
    const open = inv && !inv.cancelledAt && inv.expiresAt > Date.now() && inv.tests && inv.tests[testId] === true;
    if (!open || demoGet(`submissions/${token}/${testId}`)) throw new Error('PERMISSION_DENIED: 체험 모드에서 보안 규칙과 같이 막았어요.');
  }
  await dbSet(`submissions/${token}/${testId}`, { ...data, answers: encodeAnswers(data.answers) });
}

// 상담사: 내가 보낸 링크
export async function listMyInvites() {
  const u = requireUser();
  const tree = (await dbGet(`inviteIndex/${u.uid}`)) || {};
  return Object.entries(tree).map(([token, v]) => ({ token, ...v })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// 상담사: 내 링크로 들어온 답 (아직 옮기지 않은 것)
export async function readSubmissions(token) {
  if (!validToken(token)) return {};
  const v = (await dbGet(`submissions/${token}`)) || {};
  return Object.fromEntries(Object.entries(v).map(([id, s]) => [id, { ...s, answers: decodeAnswers(s.answers) }]));
}

export async function dropSubmission(token, testId) {
  if (!validToken(token)) return;
  await dbRemove(`submissions/${token}/${testId}`);
}

// 상담사: 닫힌 링크(기한이 지났거나 멈춘 것)에 남은 답을 모두 지운다
export async function dropSubmissions(token) {
  if (!validToken(token)) return;
  await dbRemove(`submissions/${token}`);
}

// 상담사: 보낸 링크 기록 고치기 (patch의 키는 'got/emotion'처럼 그 아래 자리)
export async function markInvite(token, patch) {
  const u = requireUser();
  if (!validToken(token)) return;
  for (const [k, v] of Object.entries(patch)) await dbSet(`inviteIndex/${u.uid}/${token}/${k}`, v);
}

// 상담사: 보내기 멈추기 (링크를 열면 '멈춘 링크'라고 나온다)
export async function cancelInvite(token) {
  const u = requireUser();
  if (!validToken(token)) return;
  const now = Date.now();
  const peer = await dbGet(`invites/${token}/peer`).catch(() => null);
  await dbSet(`invites/${token}/cancelledAt`, now);
  await dbSet(`inviteIndex/${u.uid}/${token}/cancelledAt`, now);
  if (validToken(peer)) await dbSet(`peerInvites/${peer}/cancelledAt`, now).catch(() => {});
}

// 상담사: 목록에서 지우기 (남은 답 → 링크 → 목록 차례로. 링크가 먼저 사라지면 답을 지울 권한을 확인할 수 없다)
export async function removeInvite(token) {
  const u = requireUser();
  if (!validToken(token)) return;
  const peer = await dbGet(`invites/${token}/peer`).catch(() => null);
  if (validToken(peer)) {
    await dbRemove(`peers/${peer}`).catch(() => {});
    await dbRemove(`peerInvites/${peer}`).catch(() => {});
  }
  await dbRemove(`submissions/${token}`).catch(() => {});
  await dbRemove(`invites/${token}`).catch(() => {});
  await dbRemove(`inviteIndex/${u.uid}/${token}`);
}

export function inviteUrl(token) {
  return new URL(`take.html?k=${encodeURIComponent(token)}`, location.href).href;
}

// ── 조하리의 창: 지인 부탁 링크 ──────────────────────
// peerInvites/{지인 토큰}  지인이 여는 것: 내담자 이름, 상담사 이름, 기한. 토큰을 아는 사람만 읽는다
// peers/{지인 토큰}/{1~12}  지인 답. 빈칸에 한 번씩만 쓸 수 있고, 이름·관계·시각은 넣을 칸이 없다. 링크를 만든 상담사만 읽는다
// 칸 번호는 무작위로 골라서 답한 차례가 남지 않는다. 지인은 칸을 읽을 수 없어서 빈칸이 나올 때까지 차례로 써 본다
export const PEER_TEST = 'johari';
export const PEER_DAYS = 3;
export const PEER_MIN = 3;
export const PEER_MAX = 12;

export async function getPeerInvite(ptoken) {
  if (!validToken(ptoken)) return null;
  return dbGet(`peerInvites/${ptoken}`);
}

// 지인: 답 내기. 돌려주는 것: true(냄). 칸이 모두 찼거나 링크가 닫혔으면 'full' 오류
export async function submitPeer(ptoken, answers) {
  if (!validToken(ptoken)) throw new Error('링크가 올바르지 않아요.');
  const slots = Array.from({ length: PEER_MAX }, (_, i) => i + 1);
  const rnd = crypto.getRandomValues(new Uint32Array(slots.length));
  slots.sort((a, b) => rnd[a - 1] - rnd[b - 1]);
  let last = null;
  for (const slot of slots) {
    try {
      if (MODE === 'demo') {
        // 체험 모드도 보안 규칙과 같이: 열린 지인 링크의 빈칸에만 쓴다
        const inv = demoGet(`peerInvites/${ptoken}`);
        const open = inv && !inv.cancelledAt && inv.expiresAt > Date.now();
        if (!open || demoGet(`peers/${ptoken}/${slot}`)) throw new Error('PERMISSION_DENIED: 체험 모드에서 보안 규칙과 같이 막았어요.');
      }
      await dbSet(`peers/${ptoken}/${slot}`, { v: '1.0', answers });
      return true;
    } catch (e) {
      last = e;
      if (!/permission/i.test(String((e && (e.code || e.message)) || ''))) throw e; // 연결 문제는 바로 알린다
    }
  }
  const err = new Error('full');
  err.cause = last;
  throw err;
}

// 상담사: 지인 답 (사람마다 answers만, 칸 번호는 버린다)
export async function readPeers(ptoken) {
  if (!validToken(ptoken)) return [];
  const v = (await dbGet(`peers/${ptoken}`)) || {};
  return Object.values(v).filter((x) => x && x.answers).map((x) => x.answers);
}

export async function dropPeers(ptoken) {
  if (!validToken(ptoken)) return;
  await dbRemove(`peers/${ptoken}`);
}

// 상담사: 내담자 링크에 결과 공유 토큰을 적는다(내담자가 링크를 다시 열면 '결과 보기'가 보인다)
export async function setInviteShare(token, share) {
  if (!validToken(token)) return;
  await dbSet(`invites/${token}/share`, share);
}

// 상담사: 링크로 만든 결과를 새로 모인 답으로 다시 쓴다. 결과는 한 번 쓰면 고칠 수 없어서 지우고 같은 자리에 다시 쓴다.
// 공유 링크가 있으면 같은 주소 그대로 내용만 바꾼다
export async function rewriteResult(rid, record, createdAt) {
  const u = requireUser();
  const old = await getResult(u.uid, rid);
  const share = old && old.shareToken;
  await dbRemove(`results/${u.uid}/${rid}`);
  await saveResult(record, { rid, createdAt });
  if (share) {
    const payload = { testId: record.testId, version: record.version || '', name: record.name || '', createdAt, scores: record.scores };
    await dbRemove(`shares/${share}`).catch(() => {});
    await dbSet(`shares/${share}`, { ownerUid: u.uid, resultId: rid, createdBy: u.uid, createdAt: Date.now(), payload });
    await dbSet(`results/${u.uid}/${rid}/shareToken`, share);
  }
}

export function peerUrl(ptoken) {
  return new URL(`peer.html?p=${encodeURIComponent(ptoken)}`, location.href).href;
}

// ── 숨은 방(night/) ─────────────────────────────
// nightResults/{rid}  담당자만 읽는다. 승인된 계정은 자기 이름(by)으로 새로 쓰기만 한다
// nightShares/{토큰}   공유 링크. 기한(expiresAt) 안에서만 누구나 읽는다. 만든 사람이나 담당자가 멈춘다
export const NIGHT_SHARE_DAYS = 7;

export async function nightSave({ scores, answers }) {
  await ready();
  const u = requireUser();
  const member = await safeGet(`members/${u.uid}`);
  const rid = newKey('nightResults');
  await dbSet(`nightResults/${rid}`, { by: u.uid, byName: (member && member.name) || u.name || '', createdAt: Date.now(), scores, answers });
  return rid;
}

export async function nightList() {
  requireUser();
  if (!(await isOwner())) throw new Error('담당자만 볼 수 있어요.');
  const all = (await dbGet('nightResults')) || {};
  return Object.entries(all).map(([id, r]) => ({ id, ...r })).sort((a, b) => b.createdAt - a.createdAt);
}

export async function nightGet(rid) {
  requireUser();
  return dbGet(`nightResults/${rid}`);
}

export async function nightDelete(rid) {
  requireUser();
  if (!(await isOwner())) throw new Error('담당자만 지울 수 있어요.');
  await dbRemove(`nightResults/${rid}`);
}

export async function nightShare(scores) {
  await ready();
  const u = requireUser();
  const token = newToken();
  const now = Date.now();
  await dbSet(`nightShares/${token}`, { createdBy: u.uid, createdAt: now, expiresAt: now + NIGHT_SHARE_DAYS * 864e5, scores });
  return { token, expiresAt: now + NIGHT_SHARE_DAYS * 864e5 };
}

export async function nightShareGet(token) {
  if (!/^[A-Za-z0-9]{20,40}$/.test(token || '')) return null;
  try {
    const s = await dbGet(`nightShares/${token}`);
    return s && s.expiresAt > Date.now() ? s : null;
  } catch (e) { return null; } // 기한이 지나면 규칙이 읽기를 막는다
}

export async function nightShareStop(token) {
  requireUser();
  await dbRemove(`nightShares/${token}`);
}

// ── 교안 방(lesson/) ─────────────────────────────
// lessons/items/{id} 교안, lessons/notes/{id} 교안에 덧붙인 팁·예시·메모. 담당자만 읽고 쓴다
let lessonDemo = null;
export async function lessonWatch(cb, onError) {
  await ready();
  if (MODE === 'demo') { lessonDemo = () => cb(demoGet('lessons')); lessonDemo(); return; }
  fb.D.onValue(fb.D.ref(fb.db, 'lessons'), (s) => cb(s.val()), onError);
}
// changes: { 'items/아이디': 값 또는 null(지우기) }. 모두 되거나 모두 안 된다
export async function lessonWrite(changes) {
  requireUser();
  await dbUpdate(Object.fromEntries(Object.entries(changes).map(([k, v]) => [`lessons/${k}`, v])));
  if (lessonDemo) lessonDemo();
}
