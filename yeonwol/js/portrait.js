// 연월명리 — 원국 종합 풀이 (어떤 사람인지, 장단점, 어려워했을 것, 하면 좋을 것·피할 것, 잘 맞는 일, 관계, 지금 대운)
// 일간, 일간의 힘, 십신 묶음의 많고 적음, 월지·일지, 지금 대운을 함께 읽는다.
import { needs, FILL } from './analysis.js';
import { STEMS, TEN_GOD_INFO } from './content.js';
import { EL_KO, ganEl, zhiEl, zhiKo, tenGod, mainHidden } from './saju.js';
import { esc } from './shell.js';

export const GROUP_OF = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
const GROUPS = ['비겁', '식상', '재성', '관성', '인성'];

// 묶음별 풀이: many(많을 때), none(없거나 아주 적을 때)
const G = {
  비겁: {
    trait: '내 힘으로 서려는 사람',
    many: {
      look: '자존심과 주체성이 강해요. 남에게 기대기보다 스스로 해내려 하고, 한번 정한 건 밀고 나가요. 동료·형제·친구가 삶의 큰 몫을 차지해요.',
      pros: ['독립심과 추진력', '어려울수록 버티는 뚝심', '동료를 챙기는 의리'],
      cons: ['고집이 세고 남의 조언을 잘 듣지 않음', '경쟁심 때문에 가까운 사람과 부딪힘', '돈이 모이기보다 나가기 쉬움(나눠 주거나 같이 쓰기)'],
      hard: ['누구에게도 기대지 못하고 혼자 다 짊어졌을 거예요.', '가까운 사람과 주도권 싸움이 잦았을 수 있어요.', '돈을 모으려 해도 이상하게 새어 나가는 경험을 했을 수 있어요.'],
      do: ['혼자 하는 일보다 믿을 만한 사람과 역할을 나누어 하기', '돈은 자동 저축처럼 손이 닿지 않는 곳에 묶어 두기', '이기고 지는 것보다 같이 가는 목표 세우기'],
      avoid: ['보증, 동업 계약을 서류 없이 하기', '자존심 때문에 도움을 거절하기', '사람들 앞에서 지지 않으려고 무리하기'],
      work: '스스로 결정권을 갖는 일(자영업, 프리랜서, 운동·현장, 팀을 이끄는 자리)',
    },
    none: { hard: ['내 편이 없다고 느끼거나, 자기 주장을 끝까지 하기 어려웠을 수 있어요.'], do: ['함께 운동하거나 모임에 꾸준히 나가 내 편을 만들기', '"나는 이렇게 생각해"를 하루 한 번 말해 보기'] },
  },
  식상: {
    trait: '표현하고 만들어 내는 사람',
    many: {
      look: '생각과 감정을 밖으로 꺼내는 힘이 커요. 말재주, 손재주, 아이디어가 많고 틀에 갇히는 걸 답답해해요.',
      pros: ['표현력·창의력·말솜씨', '사람을 즐겁게 하는 재치', '가르치고 돌보는 능력'],
      cons: ['말이 앞서 실수하거나 윗사람과 부딪힘', '하고 싶은 게 많아 마무리가 약함', '감정이 그대로 드러남'],
      hard: ['규칙과 위계가 강한 곳에서 숨이 막혔을 거예요.', '말 한마디로 오해를 사거나 손해를 본 일이 있었을 수 있어요.', '시작한 일이 많지만 끝낸 일이 적다는 아쉬움이 있었을 수 있어요.'],
      do: ['글·말·작품으로 꾸준히 표현하는 통로 두기', '할 일을 세 개만 골라 끝까지 마치기', '중요한 말은 하룻밤 자고 나서 하기'],
      avoid: ['화가 난 상태에서 메시지 보내기', '윗사람 앞에서 공개적으로 반박하기', '한꺼번에 여러 일 벌이기'],
      work: '말과 표현이 일이 되는 분야(교육, 상담, 강의, 디자인, 콘텐츠, 요리, 영업)',
    },
    none: { hard: ['속마음을 밖으로 꺼내는 게 어려워 혼자 삭였을 수 있어요.'], do: ['일기, 노래, 그림처럼 안에 있는 걸 내보내는 습관 만들기', '감정을 한 단어로라도 말해 보기'] },
  },
  재성: {
    trait: '현실을 다스리고 결과를 만드는 사람',
    many: {
      look: '현실 감각이 뛰어나고 계산이 빨라요. 돈, 시간, 사람을 관리하고 성과를 눈에 보이게 만드는 데 강해요.',
      pros: ['실속 있게 결과를 내는 힘', '돈과 기회를 알아보는 눈', '사람을 두루 사귀는 사교성'],
      cons: ['일과 돈에 매여 쉬지 못함', '사람을 쓸모로 보는 듯한 오해를 받음', '욕심이 커지면 무리한 투자를 함'],
      hard: ['늘 책임질 일이 많아 몸과 마음이 지쳤을 거예요.', '가족·연인에게 돈과 시간을 쓰느라 정작 자기는 뒷전이었을 수 있어요.', '일이 잘되다가도 크게 벌인 뒤 수습하느라 애먹은 적이 있었을 수 있어요.'],
      do: ['수입의 일부를 나를 위해 쓰는 예산으로 따로 두기', '큰 결정은 숫자로 적어 보고 하루 묵히기', '쉬는 날을 일정표에 먼저 적어 두기'],
      avoid: ['한 번에 크게 거는 투자', '쉬지 않고 일 늘리기', '관계를 손익으로 따지는 말투'],
      work: '숫자와 성과가 보이는 일(사업, 금융, 유통, 기획, 관리, 영업)',
    },
    none: { hard: ['돈 관리나 현실적인 계획 세우기가 막막했을 수 있어요.'], do: ['가계부나 지출 앱으로 한 달 돈의 흐름 보기', '목표를 날짜와 숫자로 쪼개 적기'] },
  },
  관성: {
    trait: '책임과 규칙 속에서 자리를 지키는 사람',
    many: {
      look: '책임감이 강하고 규칙과 질서를 중요하게 여겨요. 맡은 일은 끝까지 하고, 남의 눈과 평가를 많이 의식해요.',
      pros: ['성실함과 책임감', '조직에서 신뢰받는 태도', '위기에서 원칙을 지키는 힘'],
      cons: ['스스로를 너무 몰아붙임', '남의 평가에 쉽게 흔들림', '긴장을 풀지 못해 몸이 먼저 아픔'],
      hard: ['늘 잘해야 한다는 압박 속에 살아왔을 거예요.', '윗사람·조직·가족의 기대 때문에 하고 싶은 걸 미뤘을 수 있어요.', '쉬어도 쉬는 것 같지 않은 피로를 자주 느꼈을 수 있어요.'],
      do: ['"이 정도면 충분해"라고 스스로 끝을 정하기', '몸을 푸는 운동(요가, 걷기, 스트레칭) 꾸준히', '믿을 만한 사람에게 부담을 털어놓기'],
      avoid: ['모든 부탁을 다 들어주기', '실수 하나로 자신을 오래 탓하기', '쉬는 날에도 일 연락 받기'],
      work: '체계와 책임이 분명한 일(공직, 대기업, 법·행정, 의료, 군·경, 관리직)',
    },
    none: { hard: ['스스로 규칙을 세우고 지키기, 꾸준히 한 곳에 머물기가 어려웠을 수 있어요.'], do: ['하루 일과를 정해 지켜 보기', '마감과 약속을 스스로 만들어 두기'] },
  },
  인성: {
    trait: '배우고 생각하며 채우는 사람',
    many: {
      look: '생각이 깊고 배우는 걸 좋아해요. 마음이 여리고 직관이 좋으며, 사랑과 인정을 받을 때 힘을 얻어요.',
      pros: ['깊은 이해력과 직관', '배우고 가르치는 능력', '사람을 품는 따뜻함'],
      cons: ['생각이 많아 실행이 늦음', '남에게 기대거나 의존하기 쉬움', '혼자 상처를 오래 품음'],
      hard: ['생각만 많고 몸이 따라 주지 않는 답답함을 겪었을 거예요.', '누군가의 인정과 돌봄을 기다리다 서운했던 적이 많았을 수 있어요.', '시작하기 전 준비만 오래 하다 기회를 놓친 적이 있었을 수 있어요.'],
      do: ['생각한 것 중 하나를 오늘 바로 해 보기(작게라도)', '배운 것을 누군가에게 설명하며 정리하기', '몸을 쓰는 활동으로 머리를 쉬게 하기'],
      avoid: ['완벽히 준비될 때까지 미루기', '혼자 상상으로 상대 마음을 단정하기', '받기만 하는 관계에 머물기'],
      work: '배우고 연구하고 돌보는 일(교육, 연구, 상담, 종교, 의료·복지, 글쓰기)',
    },
    none: { hard: ['쉬거나 도움을 받는 게 어색해서 스스로를 돌보지 못했을 수 있어요.'], do: ['배움의 시간과 잠을 일부러 챙기기', '도움을 받으면 고맙다고 받아들이는 연습'] },
  },
};

const STRENGTH_TEXT = {
  strong: { look: '일간의 힘이 센 편이라 자기 뜻대로 밀고 나가는 힘이 있어요.', hard: '힘이 넘치는데 쓸 곳이 없으면 답답하고 고집스러워 보였을 수 있어요.', do: '넘치는 힘을 일·운동·봉사처럼 밖으로 쓰는 통로를 꼭 두세요.' },
  weak: { look: '일간의 힘이 약한 편이라 주변의 흐름과 사람의 영향을 많이 받아요.', hard: '남에게 맞추느라 내 몫을 챙기지 못하고 쉽게 지쳤을 수 있어요.', do: '잘 쉬고 잘 배우며 나를 지지해 주는 사람 곁에 머무세요.' },
};

// 일지 십신으로 본 가까운 관계
const NEAR = {
  비겁: '가까운 사람과 친구처럼 동등한 관계를 원해요. 서로 간섭하지 않는 거리가 필요해요.',
  식상: '가까운 사람에게 표현하고 챙겨 주는 걸 좋아해요. 다만 내 방식대로 돌보려 하면 잔소리가 돼요.',
  재성: '가까운 사람을 책임지고 지키려 해요. 현실적인 배려가 크지만 통제로 느껴지지 않게 조심하세요.',
  관성: '가까운 관계에서도 예의와 책임을 중요하게 여겨요. 긴장을 내려놓는 시간이 필요해요.',
  인성: '가까운 사람에게 이해받고 보살핌 받기를 원해요. 받은 만큼 표현하면 관계가 깊어져요.',
};

function groupCount(r) {
  const c = Object.fromEntries(GROUPS.map((g) => [g, 0]));
  for (const [k, p] of Object.entries(r.pillars)) {
    if (!p) continue;
    if (k !== 'day' && GROUP_OF[p.ganGod]) c[GROUP_OF[p.ganGod]] += 1;
    if (GROUP_OF[p.zhiGod]) c[GROUP_OF[p.zhiGod]] += k === 'month' ? 1.5 : 1;
  }
  return c;
}

const ul = (arr) => `<ul>${arr.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
const uniq = (arr) => [...new Set(arr)];

export function portraitBlock(r) {
  const me = STEMS[r.me];
  const n = needs(r);
  const c = groupCount(r);
  const sorted = [...GROUPS].sort((a, b) => c[b] - c[a]);
  const many = sorted.filter((g) => c[g] >= 2.5).slice(0, 2);
  if (!many.length) many.push(sorted[0]);
  const none = GROUPS.filter((g) => c[g] === 0);
  const S = STRENGTH_TEXT[n.st.strong ? 'strong' : 'weak'];
  const dayGroup = r.pillars.day && GROUP_OF[r.pillars.day.zhiGod];
  const main = G[many[0]];

  // 월지와 일지가 충·형이면 사회와 가정 사이의 긴장
  const mz = r.pillars.month.zhi, dz = r.pillars.day.zhi;
  const CH = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
  const homeWork = CH.some((p) => (p[0] === mz && p[1] === dz) || (p[0] === dz && p[1] === mz));

  const pros = uniq([...me.key.split(' · ').map((k) => `${k}(${me.image}다운 모습)`), ...many.flatMap((g) => G[g].many.pros)]);
  const cons = uniq(many.flatMap((g) => G[g].many.cons));
  const hard = uniq([...many.flatMap((g) => G[g].many.hard), ...none.flatMap((g) => G[g].none.hard), S.hard,
    ...(homeWork ? [`월지 ${mz}(${zhiKo(mz)})와 일지 ${dz}(${zhiKo(dz)})가 충이라, 밖의 일과 집안·가까운 관계 사이에서 자주 마음이 갈라졌을 수 있어요.`] : []),
    ...n.missing.map((e) => `${EL_KO[e]} 기운이 원국에 없어서 ${({ 0: '새로 시작하고 계획을 세우는 일', 1: '마음을 드러내고 열정을 표현하는 일', 2: '한곳에 뿌리내리고 꾸준히 쌓는 일', 3: '맺고 끊고 결정하는 일', 4: '쉬고 생각을 깊이 하는 일' })[e]}이 상대적으로 어려웠을 수 있어요.`)]);
  const doList = uniq([...many.flatMap((g) => G[g].many.do), ...none.flatMap((g) => G[g].none.do), S.do,
    ...n.list.slice(0, 1).map((x) => `가장 필요한 ${EL_KO[x.el]} 기운 채우기: ${FILL[x.el].act}`)]);
  const avoid = uniq([...many.flatMap((g) => G[g].many.avoid), ...(homeWork ? ['일 때문에 가족과의 약속을 자꾸 미루기'] : [])]);

  // 지금 대운
  const dw = r.daewoon.find((d) => r.age >= d.age && r.age < d.age + 10);
  const dwText = dw ? (() => {
    const gg = GROUP_OF[dw.ganGod], zg = GROUP_OF[dw.zhiGod];
    const helps = n.list.some((x) => x.el === ganEl(dw.gan)) || n.list.some((x) => x.el === EL_KO.indexOf(EL_KO[ganEl(dw.gan)]));
    return `지금은 ${dw.age}세부터 이어지는 ${dw.gan}${dw.zhi} 대운이에요. 천간은 ${dw.ganGod}(${gg}), 지지는 ${dw.zhiGod}(${zg})의 기운이라 ${esc(TEN_GOD_INFO[dw.ganGod].key)}의 일이 겉으로, ${esc(TEN_GOD_INFO[dw.zhiGod].key)}의 일이 삶의 바탕으로 들어와요.${helps ? ' 필요한 기운이 들어오는 시기라 힘을 받기 좋아요.' : ''}`;
  })() : '';

  return `<section class="yw-block" aria-labelledby="pt-t">
    <div class="yw-block-head"><h2 id="pt-t">종합 풀이</h2><p>일간, 일간의 힘, 많고 적은 십신, 월지·일지, 지금 대운을 함께 읽었어요.</p></div>
    <div class="yw-portrait">
      <p class="yw-pt-one"><b>한마디로</b> ${esc(me.image)} 같은 ${esc(me.el)}의 일간, ${esc(main.trait)}이에요. (${esc(n.st.level)} · ${many.map((g) => `${g} 많음`).join(' · ')}${none.length ? ` · ${none.join('·')} 없음` : ''})</p>
      <div class="yw-pt-sec"><h3>이런 사람이에요</h3>
        <p>${esc(me.body)}</p>
        <p>${esc(S.look)} ${many.map((g) => esc(G[g].many.look)).join(' ')}</p>
      </div>
      <div class="yw-pt-two">
        <div class="yw-pt-sec is-good"><h3>장점</h3>${ul(pros)}</div>
        <div class="yw-pt-sec is-hard"><h3>단점</h3>${ul(cons)}</div>
      </div>
      <div class="yw-pt-sec is-past"><h3>그동안 어려워했을 것</h3>${ul(hard)}</div>
      <div class="yw-pt-two">
        <div class="yw-pt-sec is-good"><h3>하면 좋을 것</h3>${ul(doList)}</div>
        <div class="yw-pt-sec is-hard"><h3>피하면 좋을 것</h3>${ul(avoid)}</div>
      </div>
      <div class="yw-pt-sec"><h3>잘 맞는 일과 환경</h3><p>${many.map((g) => esc(G[g].many.work)).join(' / ')}</p></div>
      ${dayGroup ? `<div class="yw-pt-sec"><h3>가까운 관계에서는</h3><p>배우자 자리(일지)에 ${esc(r.pillars.day.zhiGod)}${/[인관신견]$/.test(r.pillars.day.zhiGod) ? '이' : '가'} 있어요. ${esc(NEAR[dayGroup])}</p></div>` : ''}
      ${dwText ? `<div class="yw-pt-sec"><h3>지금 지나는 시기</h3><p>${dwText}</p></div>` : ''}
    </div>
  </section>`;
}


// ── 시기별 풀이 (대운·세운) ─────────────────────────
// 그 시기에 들어오는 십신 묶음의 주제, 필요한 기운인지, 원국의 일지·월지와 부딪히거나 묶이는지로 읽는다.
const PERIOD = {
  비겁: { theme: '독립·경쟁·동료', good: '스스로 서고 동료와 힘을 모으기 좋아요. 독립이나 새 출발을 하기 쉬워요.', hard: '경쟁과 비교에 시달리거나, 형제·친구 일로 돈이 나가기 쉬워요.' },
  식상: { theme: '표현·재능·새로운 시도', good: '재능을 드러내고 하고 싶은 걸 펼치기 좋아요. 창작, 강의, 새 일에 기회가 와요.', hard: '윗사람·조직과 부딪히거나 말 때문에 오해를 사기 쉬워요. 일을 바꾸고 싶은 마음이 커져요.' },
  재성: { theme: '돈·일·현실 성과', good: '수입과 성과가 눈에 보이고, 일을 크게 벌일 기회가 와요.', hard: '일과 돈 걱정에 쉬지 못하고, 지출이나 무리한 투자로 애먹기 쉬워요.' },
  관성: { theme: '직장·책임·명예', good: '자리를 잡고 인정받기 좋아요. 취업, 승진, 맡는 역할이 커져요.', hard: '책임과 압박이 커지고 몸이 지치기 쉬워요. 윗사람이나 규칙 때문에 마음고생할 수 있어요.' },
  인성: { theme: '배움·문서·돌봄', good: '공부, 자격, 계약·집 문서에 좋은 흐름이 와요. 도와주는 사람을 만나기 쉬워요.', hard: '생각만 많아지고 실행이 늦어지거나, 누군가에게 기대며 기회를 놓치기 쉬워요.' },
};
const LOVE = { m: '재성', f: '관성' }; // 이성 인연으로 보는 십신

const CH6 = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const HAP6 = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
const pastly = (t) => t.replace(/쉬워요/g, '쉬웠을 수 있어요').replace(/커져요/g, '커졌을 수 있어요').replace(/와요/g, '왔을 수 있어요');
const isPair = (list, a, b) => list.some((p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));

function periodRead(r, n, gan, zhi, ganGod, zhiGod) {
  const gg = GROUP_OF[ganGod], zg = GROUP_OF[zhiGod];
  const needEls = n.list.map((x) => x.el);
  const helpful = needEls.includes(ganEl(gan)) || needEls.includes(zhiEl(zhi));
  const events = [];
  const dz = r.pillars.day.zhi, mz = r.pillars.month.zhi;
  if (isPair(CH6, zhi, dz)) events.push('일지와 충: 이사, 관계의 큰 변화, 가까운 사람과의 갈등이 생기기 쉬워요.');
  if (isPair(CH6, zhi, mz)) events.push('월지와 충: 직장·학교·사는 환경이 크게 바뀌기 쉬워요.');
  if (isPair(HAP6, zhi, dz)) events.push('일지와 합: 마음이 맞는 인연이 들어오거나 관계가 가까워지기 쉬워요.');
  if (LOVE[r.input.gender] && zg === LOVE[r.input.gender]) events.push('이성 인연의 기운이 들어와 연애·결혼 이야기가 나오기 쉬워요.');
  return { gg, zg, helpful, events };
}

export function timelineBlock(r) {
  const n = needs(r);
  const now = r.age;
  const dws = r.daewoon.filter((d) => d.age <= 80);
  if (!dws.length) return '';
  const rows = dws.map((d) => {
    const x = periodRead(r, n, d.gan, d.zhi, d.ganGod, d.zhiGod);
    const past = now >= d.age + 10, cur = now >= d.age && now < d.age + 10;
    const P1 = PERIOD[x.gg], P2 = PERIOD[x.zg];
    const lines = past
      ? [`${P2.theme}의 시기였어요. ${x.helpful ? '필요한 기운이 들어와 비교적 힘을 받았을 시기예요.' : `어려웠을 수 있는 것: ${pastly(P2.hard)}`}`, `겉으로는 ${P1.theme}의 일이 많았을 수 있어요.`]
      : [`${P2.theme}의 시기예요. ${x.helpful ? `필요한 기운이 들어와 힘을 받기 좋아요. ${P2.good}` : `${P2.good} 다만 ${P2.hard}`}`, `겉으로는 ${P1.theme}의 일이 두드러질 수 있어요.`];
    return `<li class="${cur ? 'is-now' : past ? 'is-past' : ''}">
      <div class="yw-tl-head"><b>${d.age}~${d.age + 9}세</b><span>${d.year}~${d.year + 9}년</span><em>${d.gan}${d.zhi}</em>${cur ? '<i>지금</i>' : ''}</div>
      <div class="yw-tl-body"><p class="yw-tl-gods">${esc(d.ganGod)} · ${esc(d.zhiGod)}${x.helpful ? ' · 도움이 되는 기운' : ''}</p>${[...lines, ...(past ? x.events.map(pastly) : x.events)].map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    </li>`;
  }).join('');

  const thisYear = new Date().getFullYear();
  const GZ_G = '甲乙丙丁戊己庚辛壬癸', GZ_Z = '子丑寅卯辰巳午未申酉戌亥';
  const years = Array.from({ length: 10 }, (_, i) => thisYear - 3 + i).map((y) => {
    return { y, g: GZ_G[(y - 4) % 10], z: GZ_Z[(y - 4) % 12] };
  });
  return `<section class="yw-block" aria-labelledby="tl-t">
    <div class="yw-block-head"><h2 id="tl-t">시기별 흐름</h2><p>10년마다 바뀌는 대운으로, 지나온 시기에 무엇이 어려웠을지와 앞으로 어떤 일이 있기 쉬운지를 흐름으로 읽었어요. 단정이 아니라 그런 기운이 들어오는 때라는 뜻이에요.</p></div>
    <ul class="yw-tl">${rows}</ul>
    ${yearsBlock(r, n, years)}
  </section>`;
}

function yearsBlock(r, n, years) {
  const thisYear = new Date().getFullYear();
  return `<h3 class="yw-tl-sub">해마다 (최근 세 해와 앞으로 여섯 해)</h3><ul class="yw-tl yw-tl--years">${years.map(({ y, g, z }) => {
    const gg = tenGod(r.me, g), zgod = tenGod(r.me, mainHidden(z));
    const x = periodRead(r, n, g, z, gg, zgod);
    const past = y < thisYear;
    const P = PERIOD[x.zg];
    const main = past ? `${P.theme}의 해였어요. ${x.helpful ? '비교적 힘을 받았을 해예요.' : pastly(P.hard)}` : `${P.theme}의 해예요. ${x.helpful ? P.good : P.hard}`;
    return `<li class="${y === thisYear ? 'is-now' : past ? 'is-past' : ''}"><div class="yw-tl-head"><b>${y}</b><em>${g}${z}</em>${y === thisYear ? '<i>올해</i>' : ''}</div>
      <div class="yw-tl-body"><p class="yw-tl-gods">${esc(gg)} · ${esc(zgod)}</p><p>${esc(main)}</p>${x.events.map((t) => `<p>${esc(past ? pastly(t) : t)}</p>`).join('')}</div></li>`;
  }).join('')}</ul>`;
}
