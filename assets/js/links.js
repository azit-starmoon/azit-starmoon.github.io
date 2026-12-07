// AZIT : Star&Moon — 검사 링크: 상담사 쪽
// 내담자가 링크로 낸 답(submissions)은, 링크를 만든 상담사가 사이트를 열 때 이 기기에서 채점해서
// 그 상담사의 결과(results)로 옮긴다. 결과 키는 '낸 시각 + 링크·검사에서 나온 글자'로 정해서
// 두 기기에서 함께 옮겨도 결과가 두 번 생기지 않는다(결과는 한 번 쓰면 고칠 수 없다).
// 옮긴 답은 링크가 열려 있는 동안 그대로 둔다. 받는 분 화면이 다른 기기에서도 그 검사를 '보냄'으로 보여 주고(낸 시각만 읽힌다),
// 검사마다 한 번만 쓸 수 있는 자리라서 같은 검사를 다시 낼 수도 없다. 기한이 지나거나 멈춘 링크는 남은 답을 한꺼번에 지운다.
import {
  currentUser, listMyInvites, readSubmissions, dropSubmissions, markInvite, saveResult, getResult, timeKey, inviteTests, inviteUrl,
  PEER_TEST, PEER_MIN, readPeers, dropPeers, createShare, setInviteShare, rewriteResult,
} from './backend.js';
import { loadTest, getTestMeta } from './registry.js';

const KEY_CHARS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
const KEEP_AFTER = 30 * 864e5; // 기한이 지나고 30일이 넘은 링크는 더 확인하지 않는다

async function resultKey(token, testId, at) {
  const buf = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`azit-link:${token}:${testId}`)));
  let tail = '';
  for (let i = 0; i < 12; i++) tail += KEY_CHARS.charAt(buf[i] % 64);
  return timeKey(at) + tail;
}

// 낸 답을 검사 정의에 맞춰 다시 고른다: 문항마다 그 형식에 맞는 답만 받고, 하나라도 빠지거나 어긋나면 ok=false
export function cleanAnswers(def, raw) {
  const src = raw || {};
  const used = {};
  let ok = true;
  def.parts.forEach((p) => {
    const items = p.items || p.build(src);
    items.forEach((it) => {
      const v = src[it.id];
      if (v === null && p.skippable) { used[it.id] = null; return; }
      if (p.kind === 'likert') {
        if (p.scale.some((s) => s.value === v)) used[it.id] = v; else ok = false;
      } else if (p.kind === 'pair') {
        if ([2, 1, -1, -2].includes(v)) used[it.id] = v; else ok = false;
      } else if (p.kind === 'rank') {
        const keys = it.options.map((o) => o.key);
        if (Array.isArray(v) && v.length === keys.length && keys.every((k) => v.includes(k))) used[it.id] = v.slice(); else ok = false;
      } else if (p.kind === 'text') {
        const max = it.max || p.max || 800;
        if (v === undefined || v === null) used[it.id] = ''; // 비워 둔 글은 저장소에 남지 않는다
        else if (typeof v === 'string' && v.length <= max) used[it.id] = v;
        else ok = false;
      } else ok = false;
    });
  });
  return { used, ok };
}

// 보낸 링크 한 건의 형편
export function inviteState(inv, now = Date.now()) {
  const tests = inviteTests(inv);
  const got = inv.got || {};
  const n = tests.filter((id) => got[id]).length;
  if (tests.length && n === tests.length) return { key: 'done', n, total: tests.length };
  if (inv.cancelledAt) return { key: 'cancelled', n, total: tests.length };
  if (now > (inv.expiresAt || 0)) return { key: 'expired', n, total: tests.length };
  return { key: 'open', n, total: tests.length };
}

let running = null;
// 들어온 답을 결과로 옮긴다. 돌려주는 것: 옮긴 수와 옮긴 결과 목록
export function importLinks() {
  if (running) return running;
  running = (async () => {
    const u = currentUser();
    const out = { imported: 0, items: [] };
    if (!u) return out;
    const now = Date.now();
    let list = [];
    try { list = await listMyInvites(); } catch (e) { return out; }
    for (const inv of list) {
      const tests = inviteTests(inv);
      const got = inv.got || {};
      const closed = !!inv.cancelledAt || now > (inv.expiresAt || 0);
      const allGot = tests.length > 0 && tests.every((id) => got[id]);
      // 조하리의 창: 지인 답을 정리하기 전까지는 다 옮긴 링크도 다시 본다(지인이 더 답하면 결과를 새로 쓴다)
      const peerLive = !!inv.peer && tests.includes(PEER_TEST) && !inv.peerCleared;
      if ((closed ? inv.cleared : allGot) && !peerLive) continue; // 열린 링크는 다 옮겼으면 끝, 닫힌 링크는 정리했으면 끝
      if (!allGot && !peerLive && now - (inv.expiresAt || 0) > KEEP_AFTER) continue;
      let subs = {};
      try { subs = await readSubmissions(inv.token); } catch (e) { continue; }
      let pending = 0; // 이번에 옮기지 못해 다음에 다시 볼 답
      if (peerLive) {
        try {
          const r = await linkJohari(inv, subs[PEER_TEST], { now, closed, u });
          if (r.item) { out.imported++; out.items.push(r.item); got[PEER_TEST] = r.item.rid; }
          if (r.pending) pending++;
        } catch (e) {
          pending++;
          console.warn('조하리의 창 옮기기', e);
        }
      }
      for (const [testId, sub] of Object.entries(subs)) {
        if (!tests.includes(testId) || got[testId] || testId === PEER_TEST) continue;
        const def = await loadTest(testId).catch(() => null);
        if (!def) { pending++; continue; }
        const { used, ok } = cleanAnswers(def, sub.answers);
        if (!ok) { await markInvite(inv.token, { [`bad/${testId}`]: true }).catch(() => {}); continue; }
        try {
          const durationSec = Math.max(0, Math.min(3 * 3600, Math.round(Number(sub.durationSec) || 0)));
          const scores = def.score(used, { durationSec });
          const at = Math.min(now, Math.max(inv.createdAt || 0, Number(sub.submittedAt) || now));
          const birth = inv.birth || (typeof sub.birth === 'string' ? sub.birth : '');
          const record = {
            testId, version: def.version, name: inv.name || sub.name || '이름 없음', ...(birth ? { birth } : {}),
            ownerName: inv.ownerName || u.name || '', answers: used, scores, summary: def.summary(scores),
            glyph: def.glyph ? String(def.glyph(scores) || '').slice(0, 2) : '', durationSec, via: 'link',
          };
          const rid = await resultKey(inv.token, testId, at);
          if (!(await getResult(u.uid, rid).catch(() => null))) {
            try { await saveResult(record, { rid, createdAt: at }); } catch (e) {
              if (!(await getResult(u.uid, rid).catch(() => null))) throw e; // 다른 기기가 먼저 옮겼으면 괜찮다
            }
          }
          await markInvite(inv.token, { [`got/${testId}`]: rid });
          got[testId] = rid;
          out.imported++;
          out.items.push({ token: inv.token, testId, rid, name: record.name });
        } catch (e) {
          pending++;
          console.warn('링크 결과 옮기기', testId, e);
        }
      }
      if (closed && !pending) {
        try {
          await dropSubmissions(inv.token);
          await markInvite(inv.token, { cleared: now });
        } catch (e) { console.warn('닫힌 링크의 답 정리', e); }
      }
    }
    return out;
  })().finally(() => { running = null; });
  return running;
}

// 조하리의 창 한 건: 내담자 답과 지인 답(3명 이상)을 합쳐 결과를 만들고, 지인이 더 답하면 같은 자리에 다시 쓴다.
// 결과가 생기면 공유 링크를 만들어 내담자 링크에 적는다(내담자가 링크를 다시 열면 '결과 보기'로 본다).
// 지인 링크가 닫히고(3일) 결과가 정해지면, 또는 내담자 링크까지 닫히면 지인 답을 지운다. 결과에는 단어마다 합친 값만 남는다.
//  돌려주는 것: { item: 새로 만든 결과, pending: 다음에 다시 볼 것 }
async function linkJohari(inv, sub, { now, closed, u }) {
  const pt = inv.peer;
  const peerClosed = !!inv.cancelledAt || now > (inv.peerExpiresAt || 0);
  const peers = await readPeers(pt);
  const n = peers.length;
  if (n !== (inv.jn || 0)) await markInvite(inv.token, { jn: n }).catch(() => {});
  const def = await loadTest(PEER_TEST).catch(() => null);
  if (!def) return { pending: true };
  const got = inv.got || {};
  let item = null;
  const build = (answers, durationSec, birth) => {
    const scores = def.score(answers, { durationSec, peers });
    return {
      testId: PEER_TEST, version: def.version, name: inv.name || (sub && sub.name) || '이름 없음', ...(birth ? { birth } : {}),
      ownerName: inv.ownerName || u.name || '', answers, scores, summary: def.summary(scores),
      glyph: def.glyph ? String(def.glyph(scores) || '').slice(0, 2) : '', durationSec, via: 'link',
    };
  };
  if (!got[PEER_TEST]) {
    if (sub && n >= PEER_MIN) {
      const { used, ok } = cleanAnswers(def, sub.answers);
      if (!ok) { await markInvite(inv.token, { [`bad/${PEER_TEST}`]: true }).catch(() => {}); return {}; }
      const durationSec = Math.max(0, Math.min(3 * 3600, Math.round(Number(sub.durationSec) || 0)));
      const at = Math.min(now, Math.max(inv.createdAt || 0, Number(sub.submittedAt) || now));
      const record = build(used, durationSec, inv.birth || (typeof sub.birth === 'string' ? sub.birth : ''));
      const rid = await resultKey(inv.token, PEER_TEST, at);
      if (!(await getResult(u.uid, rid).catch(() => null))) {
        try { await saveResult(record, { rid, createdAt: at }); } catch (e) {
          if (!(await getResult(u.uid, rid).catch(() => null))) throw e;
        }
      }
      // 상담사와 내담자가 함께 보는 결과: 공유 링크를 만들어 내담자 링크에 적는다
      try {
        const share = await createShare(u.uid, rid);
        await setInviteShare(inv.token, share);
      } catch (e) { console.warn('조하리의 창 공유 링크', e); }
      await markInvite(inv.token, { [`got/${PEER_TEST}`]: rid, jdone: n });
      item = { token: inv.token, testId: PEER_TEST, rid, name: record.name };
    }
  } else if (n > (inv.jdone || 0)) {
    const rid = got[PEER_TEST];
    const old = await getResult(u.uid, rid).catch(() => null);
    if (old) { // 다른 상담사에게 옮긴 결과는 그대로 둔다
      const answers = (sub && cleanAnswers(def, sub.answers).used) || old.answers || {};
      await rewriteResult(rid, { ...build(answers, old.durationSec || 0, old.birth || ''), ownerName: old.ownerName || inv.ownerName || '' }, old.createdAt || now);
    }
    await markInvite(inv.token, { jdone: n });
  }
  const made = !!(got[PEER_TEST] || item);
  if (peerClosed && (made || closed)) {
    await dropPeers(pt);
    await markInvite(inv.token, { peerCleared: now });
    return { item };
  }
  return { item, pending: !peerClosed && !!sub && !made };
}

// 받는 분께 보낼 글
const DAY = ['일', '월', '화', '수', '목', '금', '토'];
export const dueText = (ts) => { const d = new Date(ts); return `${d.getMonth() + 1}월 ${d.getDate()}일(${DAY[d.getDay()]})`; };
export function inviteMinutes(tests) {
  return tests.reduce((s, id) => s + ((getTestMeta(id) || {}).minutes || 0), 0);
}
export const dueLong = (ts) => { const d = new Date(ts); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일(${DAY[d.getDay()]})`; };

// 받는 분께 보내는 안내문(문자·카카오톡 공통). 기관 공지 형식: 머리말, 인사와 보낸 사람, 항목별 안내, 유의 사항
//  org: 상담사의 소속(승인할 때 적은 소속, 예: AZIT 상담팀). 없으면 이름만 쓴다
// 조하리의 창 링크의 안내문: 1단계 내가 보는 나, 2단계 지인에게 부탁하기
export function johariMessage({ name, ownerName, org = '', expiresAt, token }) {
  const who = ownerName ? `${org ? `${org} ` : ''}${ownerName} 상담사입니다.` : `${org || 'AZIT : Star&Moon'}입니다.`;
  return [
    '[AZIT : Star&Moon] 조하리의 창 안내',
    '',
    `${name} 님, 안녕하세요.`,
    who,
    "상담에 앞서 '내가 보는 나'와 '곁의 사람들이 보는 나'를 견줘 보는 조하리의 창에 함께해 주시기를 부탁드립니다.",
    '',
    '■ 진행 순서',
    '1. 내가 보는 나: 단어 40개가 나를 얼마나 잘 나타내는지 답합니다 (약 4분)',
    "2. 지인에게 부탁하기: 답을 마치면 나오는 '지인에게 부탁하기'로 나를 잘 아는 분 3명 이상께 링크를 보내 주세요",
    '',
    '■ 응답 기한',
    `${dueLong(expiresAt)}까지 (지인 응답 포함)`,
    '',
    '■ 시작하기',
    '아래 링크를 누르시면 바로 시작하실 수 있습니다.',
    inviteUrl(token),
    '',
    '※ 회원가입이나 로그인은 필요하지 않습니다.',
    '※ 지인께는 이름이나 관계를 묻지 않으며, 결과에는 여러 분의 답을 합친 값만 보입니다.',
    '※ 지인 3명 이상이 답하면 결과가 열리고, 같은 링크에서 결과를 보실 수 있습니다. 상담 시간에 함께 살펴보겠습니다.',
    '',
    '감사합니다.',
  ].join('\n');
}

export function inviteMessage({ name, ownerName, org = '', tests, expiresAt, token }) {
  if (tests.includes(PEER_TEST)) return johariMessage({ name, ownerName, org, expiresAt, token });
  const rows = tests.map((id, i) => {
    const m = getTestMeta(id) || { title: id, items: 0, minutes: 0 };
    return `${i + 1}. ${m.title} (${m.items}${m.linkOnly ? '단어' : '문항'}, 약 ${m.minutes}분)`;
  });
  const who = ownerName ? `${org ? `${org} ` : ''}${ownerName} 상담사입니다.` : `${org || 'AZIT : Star&Moon'}입니다.`;
  return [
    '[AZIT : Star&Moon] 심리검사 안내',
    '',
    `${name} 님, 안녕하세요.`,
    who,
    '상담에 앞서 아래 심리검사에 응해 주시기를 부탁드립니다.',
    '',
    `■ 검사 항목 (총 ${tests.length}종, 약 ${inviteMinutes(tests)}분)`,
    ...rows,
    '',
    '■ 응시 기한',
    `${dueLong(expiresAt)}까지`,
    '',
    '■ 응시 방법',
    '아래 링크를 누르시면 바로 시작하실 수 있습니다.',
    inviteUrl(token),
    '',
    '※ 회원가입이나 로그인은 필요하지 않습니다.',
    '※ 응답은 자동으로 저장되며, 같은 기기에서 링크를 다시 여시면 이어서 하실 수 있습니다.',
    '※ 정답이 없는 검사이니, 평소의 모습에 가깝게 편안히 응답해 주세요.',
    '※ 응답은 담당 상담사에게 전달되며, 결과는 상담 시간에 함께 살펴보겠습니다.',
    '',
    '감사합니다.',
  ].join('\n');
}
