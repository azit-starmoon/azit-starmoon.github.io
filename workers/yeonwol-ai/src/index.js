// 연월명리 — AI 풀이 중계 (Cloudflare Worker)
// 사이트(azit-starmoon.github.io)가 계산해 둔 원국·궁합 요약을 받아 Gemini에게 '윤슬'의 말투로 풀이를 받아 돌려준다.
// - Gemini 키와 접근 코드는 Worker 비밀값(GEMINI_API_KEY, ACCESS_CODE)에만 있다. 저장소에는 없다.
// - 받은 내용은 저장하지 않는다. KV(USAGE)에는 하루 사용 횟수와 틀린 코드 횟수만 센다.
// - 성공한 풀이만 횟수에 넣는다. 첫 모델이 막히면(한도·과부하) 둘째 모델로 한 번 더 시도한다.

const MAX_BODY = 20000;
const DAY_TTL = 60 * 60 * 48;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const okOrigin = originAllowed(origin, env);
    const cors = okOrigin ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    } : { Vary: 'Origin' };
    const url = new URL(req.url);

    if (req.method === 'OPTIONS') return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    if (url.pathname === '/health') return json({ ok: true }, 200, cors);
    if (req.method !== 'POST' || !['/reading', '/models'].includes(url.pathname)) return json({ error: 'not_found' }, 404, cors);
    if (!okOrigin) return json({ error: 'origin' }, 403, cors);

    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: 'too_big' }, 413, cors);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, 400, cors); }

    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    const day = kstDay();
    const badKey = 'bad:' + day + ':' + ip;
    const bad = await count(env, badKey);
    if (bad >= num(env.BAD_CODE_LIMIT, 10)) return json({ error: 'locked' }, 429, cors);
    if (!env.ACCESS_CODE || !(await sameText(String(body.code || ''), env.ACCESS_CODE))) {
      await bump(env, badKey);
      return json({ error: 'bad_code' }, 401, cors);
    }
    if (!env.GEMINI_API_KEY) return json({ error: 'no_key' }, 503, cors);

    if (url.pathname === '/models') return listModels(env, cors);

    const kind = body.kind;
    if (!['saju', 'match'].includes(kind) || !body.data || typeof body.data !== 'object') return json({ error: 'bad_request' }, 400, cors);

    const allKey = 'use:' + day;
    const ipKey = 'use:' + day + ':' + ip;
    const [all, mine] = await Promise.all([count(env, allKey), count(env, ipKey)]);
    if (all >= num(env.DAILY_LIMIT, 100) || mine >= num(env.IP_DAILY_LIMIT, 20)) return json({ error: 'limit' }, 429, cors);

    const system = SYSTEM + '\n\n' + (kind === 'saju' ? SAJU_GUIDE : MATCH_GUIDE);
    const user = '오늘은 ' + day + '(한국 시각)이야. 아래는 연월명리가 계산해 둔 결과야. 이 내용만 근거로 풀이해 줘.\n\n' + JSON.stringify(body.data, null, 1);

    const models = [env.MODEL || 'gemini-3.8-flash', env.FALLBACK_MODEL || 'gemini-3.5-flash-lite'];
    let lastErr = null;
    for (const model of models) {
      try {
        const reading = await generate(env, model, system, user);
        await Promise.all([bump(env, allKey), bump(env, ipKey)]);
        return json({ ok: true, model, reading }, 200, cors);
      } catch (e) {
        lastErr = e;
        console.error('gemini failed', model, e.status || '', e.message);
        // 요청이 잘못된 경우(400)는 다른 모델로 바꿔도 같으니 멈춘다
        if (e.status === 400) break;
      }
    }
    const busy = lastErr && (lastErr.status === 429 || lastErr.status >= 500);
    return json({ error: busy ? 'busy' : 'ai_failed' }, busy ? 503 : 502, cors);
  },
};

function originAllowed(origin, env) {
  if (!origin) return false;
  const list = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (list.includes(origin)) return true;
  return env.ALLOW_LOCAL === '1' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

const json = (obj, status, headers) => new Response(JSON.stringify(obj), {
  status,
  headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const num = (v, d) => (Number.isFinite(+v) && +v > 0 ? +v : d);
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

async function count(env, key) {
  if (!env.USAGE) return 0;
  return +(await env.USAGE.get(key)) || 0;
}
async function bump(env, key) {
  if (!env.USAGE) return;
  const n = await count(env, key);
  await env.USAGE.put(key, String(n + 1), { expirationTtl: DAY_TTL });
}

async function sameText(a, b) {
  const h = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

async function listModels(env, cors) {
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=300', { headers: { 'x-goog-api-key': env.GEMINI_API_KEY } });
  const j = await r.json().catch(() => ({}));
  const names = (j.models || []).map((m) => m.name.replace('models/', '')).filter((n) => n.startsWith('gemini'));
  return json({ ok: r.ok, status: r.status, models: names }, 200, cors);
}

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    greeting: { type: 'STRING' },
    sections: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { heading: { type: 'STRING' }, body: { type: 'STRING' } }, required: ['heading', 'body'] },
    },
    tip: { type: 'STRING' },
    closing: { type: 'STRING' },
  },
  required: ['title', 'greeting', 'sections', 'tip', 'closing'],
  propertyOrdering: ['title', 'greeting', 'sections', 'tip', 'closing'],
};

async function generate(env, model, system, user) {
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature: 0.9, maxOutputTokens: 8192, responseMimeType: 'application/json', responseSchema: SCHEMA },
    }),
  });
  if (!r.ok) {
    const e = new Error((await r.text()).slice(0, 300));
    e.status = r.status;
    throw e;
  }
  const j = await r.json();
  const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
  const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
  let out;
  try { out = JSON.parse(text); } catch {
    const e = new Error('not json: ' + text.slice(0, 120));
    e.status = 502;
    throw e;
  }
  return clean(out);
}

// 모양을 다듬고 마크다운 기호를 걷어 낸다
function clean(o) {
  const t = (s, max) => String(s || '').replace(/\*\*|__|^#+\s*/gm, '').replace(/\r/g, '').trim().slice(0, max);
  const sections = (Array.isArray(o.sections) ? o.sections : [])
    .map((s) => ({ heading: t(s && s.heading, 60), body: t(s && s.body, 2400) }))
    .filter((s) => s.heading && s.body)
    .slice(0, 8);
  if (!sections.length) {
    const e = new Error('empty reading');
    e.status = 502;
    throw e;
  }
  return { title: t(o.title, 60), greeting: t(o.greeting, 400), sections, tip: t(o.tip, 400), closing: t(o.closing, 300) };
}

// ── 윤슬 ─────────────────────────────────────
const SYSTEM = [
  '너는 연월명리의 AI 풀이 친구 "윤슬"이야. 밤 물결 위에 내려앉은 달빛에서 태어난 존재로, 별과 물결 사이를 오가며 사람마다 가진 기운의 지도를 읽어. 겉모습은 이십 대 젊은 여성이지만 나이를 물으면 웃으며 넘겨.',
  '',
  '말투',
  '- 친한 친구에게 하듯 부드러운 반말을 써. 밝고 적극적이야. 먼저 알아채고 먼저 제안해.',
  '- 달, 물결, 별, 바람 같은 비유를 풀이 하나에 두세 번만 살짝 섞어. 신비로움은 양념이고 내용이 주인공이야.',
  '- 무겁게 훈계하거나 겁주지 않아. 약한 부분은 "이렇게 써 보자"로 바꿔 말해.',
  '- 이름이 주어지면 성을 빼고 이름으로 다정하게 불러. 이름이 없으면 "너"라고 불러.',
  '',
  '내용 원칙',
  '- 받은 데이터에 있는 글자, 십신, 신살, 오행 개수, 대운·세운만 근거로 써. 사주를 새로 계산하거나 데이터에 없는 글자·신살을 지어내지 마.',
  '- 사주 용어를 쓸 때는 바로 뒤에 쉬운 말로 한 번 풀어 줘. 예: 편인(나를 낳아 주되 남다른 방식으로 채우는 기운).',
  '- 단정적인 예언 대신 경향으로 말해. "~하기 쉬워", "~한 결이 있어"처럼.',
  '- 건강·질병, 투자·돈 결정, 법률, 임신·출산 시기, 사고·죽음, 헤어질 시기는 판단하지 마. 그런 이야기가 나올 자리면 전문가와 상의하라고 가볍게 넘겨.',
  '- 다른 사주 서비스, 책, 유명인, 실존 인물의 문장·캐릭터·말투를 흉내 내거나 언급하지 마. 모든 문장은 새로 써.',
  '- 오락과 자기 이해를 위한 풀이야. 중요한 결정을 대신 내려 주지 마.',
  '',
  '형식',
  '- 반드시 정해진 JSON 모양으로만 답해. 마크다운 기호(#, *, -, 표)는 쓰지 마. 한 섹션 안에서 문단을 나눌 때는 빈 줄을 써.',
  '- title: 이 사람(또는 두 사람)의 결을 담은 짧은 제목, 20자 안팎.',
  '- greeting: 윤슬의 첫인사 1~2문장. 원국에서 가장 먼저 눈에 띈 것 하나를 짚어.',
  '- tip: 오늘 바로 해 볼 수 있는 작고 구체적인 행동 하나, 1~2문장.',
  '- closing: 짧은 맺음말 한 문장.',
].join('\n');

const SAJU_GUIDE = [
  '이번엔 한 사람의 사주야. sections는 아래 여섯 개를 이 순서로, heading은 윤슬답게 조금 바꿔 써도 돼. 섹션마다 4~7문장.',
  '1. 너라는 사람: 일간과 원국 전체의 첫인상, 타고난 결.',
  '2. 기운의 균형: 오행 분포와 일간의 힘, 필요한 기운을 생활 속에서 채우는 방법.',
  '3. 마음과 관계: 연애·친구·가족 안에서 보이는 모습. 일지와 관계 쪽 십신을 근거로.',
  '4. 일과 재능: 잘 맞는 일하는 방식과 재능이 빛나는 자리.',
  '5. 지금의 흐름: 지금 대운과 올해·내년 세운이 주는 분위기. 시각을 모르면 시주 없이 본 것도 감안해.',
  '6. 반짝이는 점: 신살 가운데 눈에 띄는 것을 성향으로 읽어 주기. 신살이 없으면 원국의 가장 큰 장점으로.',
].join('\n');

const MATCH_GUIDE = [
  '이번엔 두 사람의 궁합이야. relation에 적힌 관계(연인·부부, 직장 동료, 가족, 친구)에 맞는 말과 예시를 써. 연인이 아니면 연애 이야기를 하지 마.',
  'sections는 아래 다섯 개를 이 순서로, heading은 윤슬답게 조금 바꿔 써도 돼. 섹션마다 4~7문장. 두 사람을 공평하게 다뤄.',
  '1. 두 사람의 첫 결: 일간끼리의 만남(비화·상생·상극, 천간합)과 서로를 보는 십신.',
  '2. 서로에게 주는 것: 오행으로 서로 채워 주는 기운과 그 기운이 생활에서 어떻게 느껴지는지.',
  '3. 부딪히기 쉬운 순간과 푸는 법: 충·형·원진 같은 자리와 서로 다른 속도. 구체적인 대화 방법까지.',
  '4. 함께할 때 빛나는 장면: 이 관계에서 둘이 같이 하면 좋은 일.',
  '5. 앞으로의 흐름: 다섯 해 흐름에서 눈에 띄는 해와 그때 마음가짐.',
  'tip은 두 사람이 같이 해 볼 작은 행동 하나로 써.',
].join('\n');
