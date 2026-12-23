#!/usr/bin/env node
// AZIT : Star&Moon — 데이터베이스 보안 규칙 점검 (계정 단계별로 읽기·쓰기가 막히고 열리는지)
//
//   node tools/rules-check.mjs                       firebase/database.rules.json을 점검
//   node tools/rules-check.mjs --rules 다른규칙.json    다른 규칙 파일을 점검
//
// 담당자·관리자·상담사·승인 전·로그인 안 함 계정이 자리마다 읽고 쓸 수 있는지를, 아래 CASES에 적어 둔 답과 비교한다.
// 규칙을 고친 뒤 Firebase 콘솔에 게시하기 전에 돌려 본다. 하나라도 어긋나면 종료 코드 1.
//
// Firebase 에뮬레이터가 아니라, 규칙의 뜻을 따라 만든 근사 평가기다.
//  - .read / .write: 뿌리부터 그 자리까지 내려가며 하나라도 참이면 허락(아래로 이어진다)
//  - .validate: 쓰는 자리와 그 위 자리, 새 값 아래 자리마다 값이 있을 때만 확인(이어지지 않는다)
//  - root는 쓰기 전, newData는 쓴 뒤 모습. null·빈 묶음은 저장되지 않는다
//  - 식을 계산하다 오류가 나면 거짓
import { readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const args = process.argv.slice(2);
const ri = args.indexOf('--rules');
const RULES_FILE = ri >= 0 ? new URL(args[ri + 1], `file://${process.cwd()}/`) : new URL('firebase/database.rules.json', ROOT);
const RULES_TEXT = readFileSync(RULES_FILE, 'utf8');
const RULES = JSON.parse(RULES_TEXT).rules;
const { OWNER_EMAIL } = await import(new URL('assets/js/config.js', ROOT));

// ── 데이터 스냅샷 ──
const clone = (v) => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));
function at(tree, path) {
  let n = tree;
  for (const k of path) {
    if (n === null || n === undefined || typeof n !== 'object') return null;
    n = n[k];
  }
  return n === undefined ? null : n;
}
function prune(v) {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'object') return v;
  const out = {};
  Object.entries(v).forEach(([k, x]) => { const p = prune(x); if (p !== null) out[k] = p; });
  return Object.keys(out).length ? out : null;
}
function setAt(tree, path, value) {
  if (!path.length) return prune(clone(value));
  const t = clone(tree) || {};
  let n = t;
  for (let i = 0; i < path.length - 1; i++) {
    if (n[path[i]] === null || n[path[i]] === undefined || typeof n[path[i]] !== 'object') n[path[i]] = {};
    n = n[path[i]];
  }
  const last = path[path.length - 1];
  if (value === null || value === undefined) delete n[last];
  else n[last] = clone(value);
  return prune(t) || {};
}
class Snap {
  constructor(v) { this.v = v === undefined ? null : v; }
  child(p) { return new Snap(at(this.v, String(p).split('/').filter(Boolean))); }
  exists() { return this.v !== null; }
  val() { return this.v; }
  hasChild(k) { return this.child(k).exists(); }
  hasChildren(keys) {
    if (this.v === null || typeof this.v !== 'object') return false;
    return (keys || Object.keys(this.v)).every((k) => this.v[k] !== undefined && this.v[k] !== null);
  }
  isString() { return typeof this.v === 'string'; }
  isNumber() { return typeof this.v === 'number'; }
  isBoolean() { return typeof this.v === 'boolean'; }
}

// ── 규칙 계산 ──
const NOW = Date.now();
// 규칙 문자열 함수 matches(정규식)를 자바스크립트에서도 쓸 수 있게 한다
if (!String.prototype.matches) Object.defineProperty(String.prototype, 'matches', { value(re) { return re.test(String(this)); } });
function evalRule(expr, ctx) {
  if (expr === true || expr === false) return expr;
  const names = Object.keys(ctx);
  try {
    // eslint-disable-next-line no-new-func
    return Boolean(new Function(...names, `return (${expr});`)(...names.map((n) => ctx[n])));
  } catch (e) {
    return false;
  }
}
// 자리마다 맞는 규칙 마디와 $변수
function chainOf(path) {
  const chain = [{ node: RULES, vars: {} }];
  let node = RULES;
  let vars = {};
  for (const k of path) {
    let next = null;
    if (node) {
      if (node[k] !== undefined && !k.startsWith('.')) next = node[k];
      else {
        const dv = Object.keys(node).find((key) => key.startsWith('$'));
        if (dv) { next = node[dv]; vars = { ...vars, [dv]: k }; }
      }
    }
    node = next;
    chain.push({ node, vars });
  }
  return chain;
}
function canRead(auth, tree, path) {
  const chain = chainOf(path);
  for (let i = 0; i < chain.length; i++) {
    const { node, vars } = chain[i];
    if (!node) break;
    if (node['.read'] !== undefined && evalRule(node['.read'], { auth, root: new Snap(tree), data: new Snap(at(tree, path.slice(0, i))), now: NOW, ...vars })) return true;
  }
  return false;
}
function validateDown(node, vars, path, newTree, tree, auth) {
  const nd = at(newTree, path);
  if (nd === null || typeof nd !== 'object') return true;
  for (const k of Object.keys(nd)) {
    let child = node[k] !== undefined && !k.startsWith('.') ? node[k] : null;
    let cvars = vars;
    if (!child) {
      const dv = Object.keys(node).find((key) => key.startsWith('$'));
      if (dv) { child = node[dv]; cvars = { ...vars, [dv]: k }; }
    }
    if (!child) continue;
    const p = [...path, k];
    const v = at(newTree, p);
    if (v !== null && child['.validate'] !== undefined
      && !evalRule(child['.validate'], { auth, root: new Snap(tree), data: new Snap(at(tree, p)), newData: new Snap(v), now: NOW, ...cvars })) return false;
    if (!validateDown(child, cvars, p, newTree, tree, auth)) return false;
  }
  return true;
}
function canWrite(auth, tree, path, value) {
  const newTree = setAt(tree, path, value);
  const chain = chainOf(path);
  let granted = false;
  for (let i = 0; i < chain.length && !granted; i++) {
    const { node, vars } = chain[i];
    if (!node) break;
    const p = path.slice(0, i);
    if (node['.write'] !== undefined && evalRule(node['.write'], { auth, root: new Snap(tree), data: new Snap(at(tree, p)), newData: new Snap(at(newTree, p)), now: NOW, ...vars })) granted = true;
  }
  if (!granted) return false;
  for (let i = 0; i < chain.length; i++) {
    const { node, vars } = chain[i];
    if (!node) break;
    const p = path.slice(0, i);
    const nd = at(newTree, p);
    if (nd !== null && node['.validate'] !== undefined
      && !evalRule(node['.validate'], { auth, root: new Snap(tree), data: new Snap(at(tree, p)), newData: new Snap(nd), now: NOW, ...vars })) return false;
  }
  const last = chain[chain.length - 1];
  return last.node ? validateDown(last.node, last.vars, path, newTree, tree, auth) : true;
}

// ── 점검할 상황 ──
const TOKEN = 'AbCdEfGhJkMnPqRsTuVw2345';
const MOVEDTOK = 'MoVeDtOkAbCdEfGhJkMnPq23'; // 담당자가 결과를 옮기면서 새 상담사 것으로 다시 쓴 공유 링크
const NEWTOK = 'ZyXwVuTsRqPnMkJhGfEd9876';
const WHO = {
  owner: { uid: 'own', token: { email: OWNER_EMAIL, email_verified: true } },
  fake: { uid: 'fake', token: { email: OWNER_EMAIL, email_verified: false } },
  admin: { uid: 'adm', token: { email: 'adm@example.com', email_verified: true } },
  member: { uid: 'mem', token: { email: 'mem@example.com', email_verified: true } },
  member2: { uid: 'mem2', token: { email: 'mem2@example.com', email_verified: true } },
  pending: { uid: 'req', token: { email: 'req@example.com', email_verified: true } },
  anon: null,
};
const rec = (extra = {}) => ({ testId: 'temperament', createdAt: NOW, scores: { a: 1 }, name: '검사자', ...extra });
const draft = () => ({ testId: 't', version: '1', sid: 's', answers: { q1: 1 }, savedAt: NOW });
const share = (ownerUid, createdBy, rid) => ({ ownerUid, resultId: rid, createdBy, createdAt: NOW, payload: { testId: 'temperament', scores: { a: 1 } } });
const member = (name) => ({ name, approvedAt: NOW });
// 담당자(own)는 관리자 목록에도 승인 목록에도 없다: 이메일만으로 담당자가 되는지 본다
const TREE = {
  admins: { adm: true, adm2: true },
  members: { mem: member('상담1'), mem2: member('상담2'), adm2: member('관리2') },
  requests: { req: { name: '요청', email: 'req@example.com', createdAt: NOW } },
  users: { own: { name: '담당', email: OWNER_EMAIL, updatedAt: NOW }, adm: { name: '관리', updatedAt: NOW }, mem: { name: '상담1', updatedAt: NOW } },
  results: { mem: { r1: rec({ shareToken: TOKEN }) }, mem2: { r2: rec(), r5: rec({ shareToken: MOVEDTOK, moves: [{ from: 'mem', to: 'mem2', at: NOW, by: 'own' }] }) }, adm: { r3: rec() }, own: { r4: rec() } },
  shares: { [TOKEN]: share('mem', 'mem', 'r1'), [MOVEDTOK]: share('mem2', 'own', 'r5') },
  drafts: { mem: { d1: draft() } },
};

// 검사 링크: 상담1(mem)이 보낸 링크 셋 (열린 것, 기한 지난 것, 멈춘 것). 열린 링크로 스트레스 대처 방식 답이 하나 들어와 있다
const INV = 'InVtAbCdEfGhJkMnPqRs2345';
const EXP = 'ExPiReDaBcDeFgHjKmNpQr23';
const CAN = 'CaNcElLeDaBcDeFgHjKmNp23';
const NEWINV = 'NeWiNvAbCdEfGhJkMnPqRs67';
const invite = (uid, extra = {}) => ({ uid, ownerName: '상담1', name: '내담자', needBirth: true, tests: { coping: true, emotion: true }, order: 'coping,emotion', createdAt: NOW - 1000, expiresAt: NOW + 7 * 864e5, ...extra });
const sub = (testId, extra = {}) => ({ testId, version: '1.0', answers: { q1: 3, q2: 0, r1: ['away', 'act', 'heart'], t1: '적은 글' }, name: '내담자', birth: '1990-01-01', durationSec: 300, submittedAt: NOW - 1000, ...extra });
const sent = () => ({ name: '내담자', tests: 'coping,emotion', createdAt: NOW, expiresAt: NOW + 7 * 864e5 });
TREE.invites = { [INV]: invite('mem'), [EXP]: invite('mem', { createdAt: NOW - 9 * 864e5, expiresAt: NOW - 2 * 864e5 }), [CAN]: invite('mem', { cancelledAt: NOW }) };
TREE.submissions = { [INV]: { coping: sub('coping') } };
TREE.inviteIndex = { mem: { [INV]: sent() } };

// 조하리의 창: 내담자 링크(INV)와 따로 쓰는 지인 링크 셋(열린 것, 기한 지난 것, 멈춘 것). 열린 지인 링크 1번 칸에 답이 하나 있다
const PT = 'PeErAbCdEfGhJkMnPqRs2345';
const PEXP = 'PeExPiReDaBcDeFgHjKm2345';
const PCAN = 'PeCaNcElLeDaBcDeFgHj2345';
const NEWPT = 'PeNeWaBcDeFgHjKmNpQr6789';
const peerInv = (uid, extra = {}) => ({ uid, ownerName: '상담1', name: '내담자', min: 3, createdAt: NOW - 1000, expiresAt: NOW + 3 * 864e5, ...extra });
const peerAns = (extra = {}) => ({ v: '1.0', answers: { jw1: ['a3', 'a5'], jw2: ['b1', 'b7'] }, ...extra });
TREE.invites[INV].peer = PT;
TREE.peerInvites = { [PT]: peerInv('mem'), [PEXP]: peerInv('mem', { createdAt: NOW - 5 * 864e5, expiresAt: NOW - 2 * 864e5 }), [PCAN]: peerInv('mem', { cancelledAt: NOW }) };
TREE.peers = { [PT]: { 1: peerAns() } };

// 숨은 방(night/): 결과는 담당자만 읽고, 승인된 계정은 자기 이름으로 새로 쓰기만 한다. 공유는 기한 안에서만 누구나 읽는다
const NR = 'NightRes0001';
const NS = 'NiGhTsHaReAbCdEfGhJk2345';
const NSX = 'NiGhTeXpIrEdAbCdEfGh2345';
const NSN = 'NiGhTnEwAbCdEfGhJkMn2345';
const nres = (by, extra = {}) => ({ by, byName: '상담1', createdAt: NOW, scores: { dominant: 50 }, ...extra });
const nshare = (by, extra = {}) => ({ createdBy: by, createdAt: NOW, expiresAt: NOW + 7 * 864e5, scores: { dominant: 50 }, ...extra });
TREE.nightResults = { [NR]: nres('mem') };
TREE.nightShares = { [NS]: nshare('mem'), [NSX]: nshare('mem', { createdAt: NOW - 9 * 864e5, expiresAt: NOW - 2 * 864e5 }) };

// 교안 방(lesson/): 교안과 덧붙인 글은 담당자만 읽고 쓴다
const lesson = (extra = {}) => ({ title: '교안', topics: ['사랑'], situations: ['새신자'], summary: '', body: '요 3:16', refs: '', createdAt: NOW, updatedAt: NOW, ...extra });
const lnote = (extra = {}) => ({ lesson: 'l1', kind: '팁', text: '덧붙임', createdAt: NOW, ...extra });
TREE.lessons = { items: { l1: lesson() }, notes: { n1: lnote() } };

// [설명, 누구, 읽기/쓰기, 자리, (쓸 값), 기대]
const CASES = [
  ['담당자: 모든 결과 보기', 'owner', 'read', 'results', true],
  ['담당자: 승인 목록·요청·사용자·관리자 목록 보기', 'owner', 'read', ['members', 'requests', 'users', 'admins'], true],
  ['담당자: 관리자 지정', 'owner', 'write', 'admins/mem', true, true],
  ['담당자: 관리자 해제', 'owner', 'write', 'admins/adm', null, true],
  ['담당자: 상담사 승인', 'owner', 'write', 'members/req', member('요청'), true],
  ['담당자: 관리자 계정의 승인 취소', 'owner', 'write', 'members/adm2', null, true],
  ['담당자: 상담사 이름·소속 고치기', 'owner', 'write', 'members/mem', { ...member('김상담'), note: 'AZIT 상담팀' }, true],
  ['담당자: 관리자 계정 이름·소속 고치기', 'owner', 'write', 'members/adm2', { ...member('김관리'), note: 'AZIT 상담팀' }, true],
  ['담당자: 다른 계정 결과에 생년월일 넣기', 'owner', 'write', 'results/mem/r1/birth', '1996-10-13', true],
  ['담당자: 다른 계정 결과 지우기', 'owner', 'write', 'results/mem2/r2', null, true],
  ['담당자: 다른 계정 결과 공유 표시', 'owner', 'write', 'results/mem2/r2/shareToken', NEWTOK, true],
  ['담당자: 다른 계정 결과 공유 링크 만들기', 'owner', 'write', `shares/${NEWTOK}`, share('mem2', 'own', 'r2'), true],
  ['담당자: 남이 만든 공유 링크 멈추기', 'owner', 'write', `shares/${TOKEN}`, null, true],
  // 결과의 상담사 바꾸기: 새 계정에 같은 번호로 쓰고 원래 자리를 지운 뒤(한 번에), 공유 링크를 같은 주소로 새 상담사 것으로 다시 쓴다
  ['담당자: 결과를 다른 상담사 계정으로 옮기기', 'owner', 'write', [['results/mem2/r1', rec({ uid: 'mem2', shareToken: TOKEN, moves: [{ from: 'mem', fromName: '상담1', to: 'mem2', toName: '상담2', at: NOW, by: 'own' }] })], ['results/mem/r1', null]], true],
  ['담당자: 옮긴 결과의 공유 링크를 새 상담사 것으로 다시 쓰기', 'owner', 'write', [[`shares/${TOKEN}`, null], [`shares/${TOKEN}`, share('mem2', 'own', 'r1')]], true],
  ['담당자: 공유 링크를 지우지 않고 고쳐 쓰기', 'owner', 'write', `shares/${TOKEN}/ownerUid`, 'mem2', false],
  ['담당자: 내 결과 저장 (승인 목록에 없어도)', 'owner', 'write', 'results/own/new', rec(), true],
  ['담당자: 내 진행 저장', 'owner', 'write', 'drafts/own/d', draft(), true],
  ['같은 주소지만 이메일 확인 안 됨: 모든 결과', 'fake', 'read', 'results', false],
  ['같은 주소지만 이메일 확인 안 됨: 관리자 지정', 'fake', 'write', 'admins/fake', true, false],

  ['관리자: 모든 결과 보기', 'admin', 'read', 'results', true],
  ['관리자: 다른 계정 결과 하나 보기', 'admin', 'read', 'results/mem/r1', true],
  ['관리자: 승인 목록·요청·사용자·관리자 목록 보기', 'admin', 'read', ['members', 'requests', 'users', 'admins'], true],
  ['관리자: 상담사 승인', 'admin', 'write', 'members/req', member('요청'), true],
  ['관리자: 요청 지우기 (승인 뒤, 거절)', 'admin', 'write', 'requests/req', null, true],
  ['관리자: 상담사 승인 취소', 'admin', 'write', 'members/mem', null, true],
  ['관리자: 관리자 계정의 승인 취소', 'admin', 'write', 'members/adm2', null, false],
  ['관리자: 상담사 이름·소속 고치기', 'admin', 'write', 'members/mem', { ...member('김상담'), note: 'AZIT 상담팀' }, true],
  ['관리자: 관리자 계정 이름·소속 고치기', 'admin', 'write', 'members/adm2', { ...member('김관리'), note: 'AZIT 상담팀' }, false],
  ['관리자: 이름 없는 승인 기록 만들기', 'admin', 'write', 'members/mem', { approvedAt: NOW, note: 'AZIT 상담팀' }, false],
  ['관리자: 관리자 지정', 'admin', 'write', 'admins/mem', true, false],
  ['관리자: 자기 관리자 해제', 'admin', 'write', 'admins/adm', null, false],
  ['관리자: 다른 계정 결과에 생년월일 넣기', 'admin', 'write', 'results/mem/r1/birth', '1996-10-13', false],
  ['관리자: 다른 계정 결과 지우기', 'admin', 'write', 'results/mem2/r2', null, false],
  ['관리자: 다른 계정 결과 공유 표시', 'admin', 'write', 'results/mem2/r2/shareToken', NEWTOK, false],
  ['관리자: 다른 계정 결과 공유 링크 만들기', 'admin', 'write', `shares/${NEWTOK}`, share('mem2', 'adm', 'r2'), false],
  ['관리자: 남이 만든 공유 링크 멈추기', 'admin', 'write', `shares/${TOKEN}`, null, false],
  ['관리자: 결과를 다른 상담사 계정으로 옮기기', 'admin', 'write', [['results/mem2/r1', rec({ uid: 'mem2', shareToken: TOKEN, moves: [{ from: 'mem', fromName: '상담1', to: 'mem2', toName: '상담2', at: NOW, by: 'own' }] })], ['results/mem/r1', null]], false],
  ['관리자: 다른 상담사 결과를 내 계정으로 옮기기', 'admin', 'write', [['results/adm/r2', rec({ uid: 'adm' })], ['results/mem2/r2', null]], false],
  ['관리자: 내 결과 저장 (승인 목록에 없어도)', 'admin', 'write', 'results/adm/new', rec(), true],
  ['관리자: 내 결과 지우기', 'admin', 'write', 'results/adm/r3', null, true],
  ['관리자: 내 결과 공유 표시와 링크', 'admin', 'write', [['results/adm/r3/shareToken', NEWTOK], [`shares/${NEWTOK}`, share('adm', 'adm', 'r3')]], true],
  ['관리자: 내 진행 저장', 'admin', 'write', 'drafts/adm/d', draft(), true],

  ['상담사: 모든 결과 보기', 'member', 'read', 'results', false],
  ['상담사: 내 결과 보기', 'member', 'read', 'results/mem', true],
  ['상담사: 다른 상담사 결과 보기', 'member', 'read', 'results/mem2', false],
  ['상담사: 결과 저장', 'member', 'write', 'results/mem/new', rec(), true],
  ['상담사: 내 결과 지우기', 'member', 'write', 'results/mem/r1', null, true],
  ['상담사: 저장된 내 결과 고치기', 'member', 'write', 'results/mem/r1/birth', '1990-01-01', false],
  ['상담사: 남의 계정에 결과 저장', 'member', 'write', 'results/mem2/new', rec(), false],
  ['상담사: 내 결과 공유 표시와 링크', 'member', 'write', [['results/mem/r1/shareToken', NEWTOK], [`shares/${NEWTOK}`, share('mem', 'mem', 'r1')]], true],
  ['상담사: 내 공유 링크 멈추기', 'member', 'write', `shares/${TOKEN}`, null, true],
  ['상담사: 남의 결과 공유 링크 만들기', 'member', 'write', `shares/${NEWTOK}`, share('mem2', 'mem', 'r2'), false],
  ['상담사: 내 결과를 다른 상담사 계정으로 옮기기', 'member', 'write', [['results/mem2/r1', rec({ uid: 'mem2', shareToken: TOKEN, moves: [{ from: 'mem', fromName: '상담1', to: 'mem2', toName: '상담2', at: NOW, by: 'own' }] })], ['results/mem/r1', null]], false],
  ['상담사: 다른 상담사에게 옮겨 간 공유 링크 멈추기', 'member', 'write', `shares/${MOVEDTOK}`, null, false],
  ['옮겨 받은 상담사: 옮겨 온 결과 보기', 'member2', 'read', 'results/mem2/r5', true],
  ['옮겨 받은 상담사: 옮겨 온 결과의 공유 링크 멈추기', 'member2', 'write', [['results/mem2/r5/shareToken', null], [`shares/${MOVEDTOK}`, null]], true],
  ['옮겨 받은 상담사: 옮겨 온 결과 지우기', 'member2', 'write', 'results/mem2/r5', null, true],
  ['상담사: 승인 목록 보기', 'member', 'read', 'members', false],
  ['상담사: 내 승인 기록 보기', 'member', 'read', 'members/mem', true],
  ['상담사: 다른 사람 승인', 'member', 'write', 'members/req', member('요청'), false],
  ['상담사: 내 이름·소속 고치기', 'member', 'write', 'members/mem', { ...member('바꾼이름'), note: '다른 소속' }, false],
  ['상담사: 관리자 지정', 'member', 'write', 'admins/mem', true, false],
  ['상담사: 내 진행 저장', 'member', 'write', 'drafts/mem/d2', draft(), true],
  ['상담사: 남의 진행 보기', 'member', 'read', 'drafts/mem2', false],
  ['상담사: 연월명리 사주 저장', 'member', 'write', 'saju/mem/s1', { name: '홍길동', gender: 'f', calendar: 'solar', y: 1990, m: 5, d: 15, time: '14:30', savedAt: 1 }, true],
  ['상담사: 연월명리 사주함 보기', 'member', 'read', 'saju/mem', true],
  ['상담사: 남의 사주함 보기', 'member', 'read', 'saju/mem2', false],
  ['상담사: 남의 사주함에 쓰기', 'member', 'write', 'saju/mem2/s1', { name: '홍길동', gender: 'f', calendar: 'solar', y: 1990, m: 5, d: 15, time: '14:30', savedAt: 1 }, false],
  ['상담사: 모르는 칸 넣어 저장', 'member', 'write', 'saju/mem/s2', { ...{ name: '홍길동', gender: 'f', calendar: 'solar', y: 1990, m: 5, d: 15, time: '14:30', savedAt: 1 }, memo: 'x' }, false],
  ['담당자: 연월명리 사주 저장', 'owner', 'write', 'saju/own/s1', { name: '홍길동', gender: 'f', calendar: 'solar', y: 1990, m: 5, d: 15, time: '14:30', savedAt: 1 }, true],

  ['승인 전: 결과 저장', 'pending', 'write', 'results/req/new', rec(), false],
  ['승인 전: 진행 저장', 'pending', 'write', 'drafts/req/d', draft(), false],
  ['승인 전: 연월명리 사주 저장', 'pending', 'write', 'saju/req/s1', { name: '홍길동', gender: 'f', calendar: 'solar', y: 1990, m: 5, d: 15, savedAt: 1 }, false],
  ['승인 전: 승인 요청 보내기', 'pending', 'write', 'requests/req', { name: '요청', email: 'req@example.com', createdAt: NOW }, true],
  ['승인 전: 승인 요청에 다른 칸 넣기', 'pending', 'write', 'requests/req', { name: '요청', email: 'req@example.com', createdAt: NOW, role: 'admin' }, false],
  ['승인 전: 요청 목록 보기', 'pending', 'read', 'requests', false],
  ['승인 전: 스스로 승인', 'pending', 'write', 'members/req', member('요청'), false],
  ['승인 전: 스스로 관리자', 'pending', 'write', 'admins/req', true, false],
  ['승인 전: 내가 관리자인지 보기', 'pending', 'read', 'admins/req', true],

  ['로그인 안 함: 연월명리 원국 모으기', 'anon', 'write', 'sajuLog/s1', { name: '홍길동', gender: 'f', calendar: 'solar', y: 1990, m: 5, d: 15, time: '14:30', savedAt: 1 }, true],
  ['로그인 안 함: 모은 원국 보기', 'anon', 'read', 'sajuLog', false],
  ['로그인 안 함: 모르는 칸 넣어 모으기', 'anon', 'write', 'sajuLog/s1', { ...{ name: '홍길동', gender: 'f', calendar: 'solar', y: 1990, m: 5, d: 15, time: '14:30', savedAt: 1 }, memo: 'x' }, false],
  ['상담사: 모은 원국 보기', 'member', 'read', 'sajuLog', false],
  ['담당자: 모은 원국 보기', 'owner', 'read', 'sajuLog', true],
  ['담당자: 모은 원국 지우기', 'owner', 'write', 'sajuLog/s1', null, true],
  ['상담사: 모은 원국 지우기', 'member', 'write', 'sajuLog/s1', null, false],
  ['로그인 안 함: 공유 링크 보기', 'anon', 'read', `shares/${TOKEN}`, true],
  ['로그인 안 함: 결과 보기', 'anon', 'read', 'results/mem/r1', false],
  ['로그인 안 함: 공유 링크 만들기', 'anon', 'write', `shares/${NEWTOK}`, share('mem', 'mem', 'r1'), false],

  ['상담사: 검사 링크 만들기', 'member', 'write', `invites/${NEWINV}`, invite('mem'), true],
  ['상담사: 다른 계정 이름으로 검사 링크 만들기', 'member', 'write', `invites/${NEWINV}`, invite('mem2'), false],
  ['상담사: 기한이 8일 넘는 검사 링크', 'member', 'write', `invites/${NEWINV}`, invite('mem', { expiresAt: NOW + 9 * 864e5 }), false],
  ['상담사: 검사 링크에 다른 칸 넣기', 'member', 'write', `invites/${NEWINV}`, { ...invite('mem'), email: 'mem@example.com' }, false],
  ['상담사: 보낸 링크 목록에 넣기', 'member', 'write', `inviteIndex/mem/${NEWINV}`, sent(), true],
  ['상담사: 보낸 링크 목록 보기', 'member', 'read', 'inviteIndex/mem', true],
  ['상담사: 남의 보낸 링크 목록 보기', 'member', 'read', 'inviteIndex/mem2', false],
  ['상담사: 내 링크로 들어온 답 보기', 'member', 'read', `submissions/${INV}`, true],
  ['상담사: 옮긴 답 지우기', 'member', 'write', `submissions/${INV}/coping`, null, true],
  ['상담사: 들어온 답 고치기', 'member', 'write', `submissions/${INV}/coping/answers/q1`, 1, false],
  ['상담사: 내 링크 보내기 멈추기', 'member', 'write', `invites/${INV}/cancelledAt`, NOW, true],
  ['상담사: 내 링크를 남의 계정으로 넘기기', 'member', 'write', `invites/${INV}/uid`, 'mem2', false],
  ['상담사: 내 링크 지우기 (남은 답 → 링크 → 목록)', 'member', 'write', [[`submissions/${INV}`, null], [`invites/${INV}`, null], [`inviteIndex/mem/${INV}`, null]], true],
  ['관리자: 남의 링크로 들어온 답 보기', 'admin', 'read', `submissions/${INV}`, false],
  ['관리자: 남의 링크 멈추기', 'admin', 'write', `invites/${INV}/cancelledAt`, NOW, false],
  ['담당자: 남의 링크 지우기', 'owner', 'write', [[`submissions/${INV}`, null], [`invites/${INV}`, null]], true],
  ['승인 전: 검사 링크 만들기', 'pending', 'write', `invites/${NEWINV}`, invite('req'), false],
  ['로그인 안 함: 검사 링크 보기', 'anon', 'read', `invites/${INV}`, true],
  ['로그인 안 함: 검사 링크 목록 보기', 'anon', 'read', 'invites', false],
  ['로그인 안 함: 검사 링크 고치기', 'anon', 'write', `invites/${INV}/tests/schema`, true, false],
  ['로그인 안 함: 링크로 답 내기', 'anon', 'write', `submissions/${INV}/emotion`, sub('emotion'), true],
  ['로그인 안 함: 같은 검사 두 번 내기', 'anon', 'write', `submissions/${INV}/coping`, sub('coping'), false],
  ['로그인 안 함: 링크에 없는 검사 내기', 'anon', 'write', `submissions/${INV}/schema`, sub('schema'), false],
  ['로그인 안 함: 기한 지난 링크로 내기', 'anon', 'write', `submissions/${EXP}/emotion`, sub('emotion'), false],
  ['로그인 안 함: 멈춘 링크로 내기', 'anon', 'write', `submissions/${CAN}/emotion`, sub('emotion'), false],
  ['로그인 안 함: 없는 링크로 내기', 'anon', 'write', `submissions/${NEWINV}/emotion`, sub('emotion'), false],
  ['로그인 안 함: 답에 점수 칸 넣기', 'anon', 'write', `submissions/${INV}/emotion`, sub('emotion', { scores: { a: 99 } }), false],
  ['로그인 안 함: 앞날 시각으로 내기', 'anon', 'write', `submissions/${INV}/emotion`, sub('emotion', { submittedAt: NOW + 864e5 }), false],
  ['로그인 안 함: 답 한 칸만 넣기', 'anon', 'write', `submissions/${INV}/emotion/answers/q1`, 1, false],
  ['로그인 안 함: 들어온 답 보기', 'anon', 'read', `submissions/${INV}/coping`, false],
  ['로그인 안 함: 냈는지 보기 (낸 시각만)', 'anon', 'read', `submissions/${INV}/coping/submittedAt`, true],
  ['로그인 안 함: 들어온 답 지우기', 'anon', 'write', `submissions/${INV}/coping`, null, false],
  ['로그인 안 함: 보낸 링크 목록 보기', 'anon', 'read', 'inviteIndex/mem', false],

  ['상담사: 지인 링크 만들기', 'member', 'write', `peerInvites/${NEWPT}`, peerInv('mem'), true],
  ['상담사: 다른 계정 이름으로 지인 링크 만들기', 'member', 'write', `peerInvites/${NEWPT}`, peerInv('mem2'), false],
  ['상담사: 최소 인원 2명인 지인 링크', 'member', 'write', `peerInvites/${NEWPT}`, peerInv('mem', { min: 2 }), false],
  ['상담사: 지인 링크에 다른 칸 넣기', 'member', 'write', `peerInvites/${NEWPT}`, { ...peerInv('mem'), token: INV }, false],
  ['상담사: 내 지인 링크 기한 늘리기(8일 안쪽)', 'member', 'write', `peerInvites/${PT}/expiresAt`, NOW + 6 * 864e5, true],
  ['상담사: 내 지인 링크 기한 8일 넘게 늘리기', 'member', 'write', `peerInvites/${PT}/expiresAt`, NOW + 9 * 864e5, false],
  ['상담사: 내 지인 링크로 들어온 답 보기', 'member', 'read', `peers/${PT}`, true],
  ['상담사: 지인 답 모두 지우기', 'member', 'write', `peers/${PT}`, null, true],
  ['상담사: 내담자 링크에 지인 링크·결과 공유 적기', 'member', 'write', [[`invites/${INV}/peer`, PT], [`invites/${INV}/share`, NEWTOK]], true],
  ['관리자: 남의 지인 답 보기', 'admin', 'read', `peers/${PT}`, false],
  ['승인 전: 지인 링크 만들기', 'pending', 'write', `peerInvites/${NEWPT}`, peerInv('req'), false],
  ['로그인 안 함: 지인 링크 보기', 'anon', 'read', `peerInvites/${PT}`, true],
  ['로그인 안 함: 지인 링크 목록 보기', 'anon', 'read', 'peerInvites', false],
  ['로그인 안 함: 지인 답 내기(빈칸)', 'anon', 'write', `peers/${PT}/7`, peerAns(), true],
  ['로그인 안 함: 이미 찬 칸에 내기', 'anon', 'write', `peers/${PT}/1`, peerAns(), false],
  ['로그인 안 함: 13번 칸에 내기(12명까지)', 'anon', 'write', `peers/${PT}/13`, peerAns(), false],
  ['로그인 안 함: 칸 이름을 바꿔 내기', 'anon', 'write', `peers/${PT}/07`, peerAns(), false],
  ['로그인 안 함: 기한 지난 지인 링크로 내기', 'anon', 'write', `peers/${PEXP}/2`, peerAns(), false],
  ['로그인 안 함: 멈춘 지인 링크로 내기', 'anon', 'write', `peers/${PCAN}/2`, peerAns(), false],
  ['로그인 안 함: 없는 지인 링크로 내기', 'anon', 'write', `peers/${NEWPT}/2`, peerAns(), false],
  ['로그인 안 함: 지인 답에 이름 넣기', 'anon', 'write', `peers/${PT}/8`, peerAns({ name: '엄마' }), false],
  ['로그인 안 함: 지인 답에 시각 넣기', 'anon', 'write', `peers/${PT}/8`, peerAns({ submittedAt: NOW }), false],
  ['로그인 안 함: 지인 답 보기', 'anon', 'read', `peers/${PT}`, false],
  ['로그인 안 함: 지인 답 한 칸 보기', 'anon', 'read', `peers/${PT}/1`, false],
  ['로그인 안 함: 지인 답 지우기', 'anon', 'write', `peers/${PT}/1`, null, false],
  ['로그인 안 함: 내담자 링크에 공유 토큰 적기', 'anon', 'write', `invites/${INV}/share`, NEWTOK, false],
  ['숨은 방: 담당자가 결과 목록 보기', 'owner', 'read', 'nightResults', true],
  ['숨은 방: 담당자가 결과 지우기', 'owner', 'write', `nightResults/${NR}`, null, true],
  ['숨은 방: 확인 안 된 담당자 주소로 결과 보기', 'fake', 'read', 'nightResults', false],
  ['숨은 방: 관리자가 결과 목록 보기', 'admin', 'read', 'nightResults', false],
  ['숨은 방: 상담사가 결과 목록 보기', 'member', 'read', 'nightResults', false],
  ['숨은 방: 상담사가 결과 한 건 보기', 'member', 'read', `nightResults/${NR}`, false],
  ['숨은 방: 상담사가 새 결과 남기기', 'member', 'write', 'nightResults/NightRes0002', nres('mem'), true],
  ['숨은 방: 관리자가 새 결과 남기기', 'admin', 'write', 'nightResults/NightRes0002', nres('adm'), true],
  ['숨은 방: 남의 이름으로 결과 남기기', 'member', 'write', 'nightResults/NightRes0002', nres('mem2'), false],
  ['숨은 방: 상담사가 남은 결과 고쳐 쓰기', 'member', 'write', `nightResults/${NR}`, nres('mem', { scores: { dominant: 99 } }), false],
  ['숨은 방: 상담사가 결과 지우기', 'member', 'write', `nightResults/${NR}`, null, false],
  ['숨은 방: 승인 전 계정이 결과 남기기', 'pending', 'write', 'nightResults/NightRes0002', nres('req'), false],
  ['숨은 방: 로그인 안 함이 결과 남기기', 'anon', 'write', 'nightResults/NightRes0002', nres('mem'), false],
  ['숨은 방: 로그인 안 함이 공유 보기', 'anon', 'read', `nightShares/${NS}`, true],
  ['숨은 방: 로그인 안 함이 기한 지난 공유 보기', 'anon', 'read', `nightShares/${NSX}`, false],
  ['숨은 방: 로그인 안 함이 공유 목록 보기', 'anon', 'read', 'nightShares', false],
  ['숨은 방: 상담사가 공유 만들기', 'member', 'write', `nightShares/${NSN}`, nshare('mem'), true],
  ['숨은 방: 기한 8일 넘는 공유 만들기', 'member', 'write', `nightShares/${NSN}`, nshare('mem', { expiresAt: NOW + 30 * 864e5 }), false],
  ['숨은 방: 남의 이름으로 공유 만들기', 'member', 'write', `nightShares/${NSN}`, nshare('mem2'), false],
  ['숨은 방: 상담사가 내 공유 멈추기', 'member', 'write', `nightShares/${NS}`, null, true],
  ['숨은 방: 다른 상담사가 공유 멈추기', 'member2', 'write', `nightShares/${NS}`, null, false],
  ['숨은 방: 담당자가 공유 멈추기', 'owner', 'write', `nightShares/${NS}`, null, true],
  ['숨은 방: 공유 고쳐 쓰기', 'member', 'write', `nightShares/${NS}/expiresAt`, NOW + 60 * 864e5, false],
  ['숨은 방: 로그인 안 함이 공유 만들기', 'anon', 'write', `nightShares/${NSN}`, nshare('mem'), false],
  ['교안: 담당자가 모두 보기', 'owner', 'read', 'lessons', true],
  ['교안: 담당자가 새 교안 저장', 'owner', 'write', 'lessons/items/l2', lesson(), true],
  ['교안: 담당자가 교안 고치기', 'owner', 'write', 'lessons/items/l1', lesson({ title: '고침' }), true],
  ['교안: 담당자가 교안 지우기', 'owner', 'write', 'lessons/items/l1', null, true],
  ['교안: 담당자가 팁 덧붙이기', 'owner', 'write', 'lessons/notes/n2', lnote(), true],
  ['교안: 제목 없는 교안', 'owner', 'write', 'lessons/items/l2', lesson({ title: '' }), false],
  ['교안: 모르는 갈래로 덧붙이기', 'owner', 'write', 'lessons/notes/n2', lnote({ kind: '기타' }), false],
  ['교안: 담당자가 한꺼번에 비우기', 'owner', 'write', 'lessons', null, false],
  ['교안: 확인 안 된 담당자 주소로 보기', 'fake', 'read', 'lessons', false],
  ['교안: 관리자가 보기', 'admin', 'read', 'lessons', false],
  ['교안: 상담사가 보기', 'member', 'read', 'lessons/items/l1', false],
  ['교안: 상담사가 저장', 'member', 'write', 'lessons/items/l2', lesson(), false],
  ['교안: 로그인 안 함이 보기', 'anon', 'read', 'lessons', false],
  ['교안: 로그인 안 함이 덧붙이기', 'anon', 'write', 'lessons/notes/n2', lnote(), false],
];

const split = (p) => p.split('/').filter(Boolean);
let bad = 0;
const lines = [];
if (!RULES_TEXT.includes(`'${OWNER_EMAIL}'`)) {
  bad++;
  lines.push(`✗ 담당자 주소: assets/js/config.js의 OWNER_EMAIL(${OWNER_EMAIL})이 규칙에 없어요`);
}
for (const [label, who, op, where, ...rest] of CASES) {
  const want = rest[rest.length - 1];
  const auth = WHO[who];
  let got;
  if (op === 'read') {
    got = (Array.isArray(where) ? where : [where]).every((p) => canRead(auth, TREE, split(p)));
  } else {
    // 여러 자리를 차례로 쓰는 일(공유 표시 → 링크)은 앞의 쓰기가 반영된 상태에서 다음을 본다
    const steps = Array.isArray(where) ? where : [[where, rest[0]]];
    let tree = TREE;
    got = true;
    for (const [p, v] of steps) {
      if (!canWrite(auth, tree, split(p), v)) { got = false; break; }
      tree = setAt(tree, split(p), v);
    }
  }
  const ok = got === want;
  if (!ok) bad++;
  lines.push(`${ok ? '✓' : '✗'} ${label} — ${got ? '됨' : '막힘'}${ok ? '' : ` (기대: ${want ? '됨' : '막힘'})`}`);
}
console.log(lines.join('\n'));
console.log(bad ? `\n어긋난 곳 ${bad}개` : `\n모두 ${CASES.length}개 상황이 기대와 같아요`);
process.exit(bad ? 1 : 0);
