// AZIT : Star&Moon — AZIT MBTI 세부유형 검사 정의
import { PART1, PART2, PART3, ALL_ITEMS, EXTRAS, LIKERT_SCALE } from './items.js';
import { score as scoreAll } from './scoring.js';
import { TYPES } from './content.js';
import { renderReport } from './report.js';

const how = '되고 싶은 모습이 아니라 평소의 내 모습을 골라 주세요. 오래 고민하기보다 처음 떠오르는 답이 대체로 정확해요. 키보드에서는 숫자 1~5로도 고를 수 있어요.';
const part = (id, title, short, summary, desc, items) => ({ id, kind: 'likert', title, short, summary, desc, how, count: items.length, scale: LIKERT_SCALE, items });
const exName = (x, l) => (l === EXTRAS[x].hi ? EXTRAS[x].hiName : EXTRAS[x].loName);

export default {
  id: 'mbti',
  version: '1.0',
  title: 'AZIT MBTI 세부유형 검사',
  intro: {
    kicker: 'AZIT : Star&Moon 검사',
    lead: '네 글자 유형에서 한 걸음 더 들어가, 같은 유형 안에서도 나는 어떤 모습인지 살펴보는 검사예요. MBTI의 네 지표를 바탕으로 AZIT에서 새로 만든 검사예요.',
    facts: [
      { dt: '문항', dd: `${ALL_ITEMS.length}개` },
      { dt: '소요 시간', dd: '약 14분' },
      { dt: '구성', dd: '3부' },
    ],
    gets: ['16유형', '세부 특성 20가지', '32유형(A/T)', '64유형(A/O, H/C)', '관계와 일', '작은 연습', '상담 메모'],
  },
  parts: [
    part('world', '사람과 세상을 만나는 나', '1부 만남', '어디에서 힘을 얻고 무엇이 먼저 보이는지 답해요', '평소에 사람을 만나고 새로운 것을 볼 때의 내 모습을 떠올려 주세요.', PART1),
    part('life', '정하고 살아가는 나', '2부 생활', '무엇을 기준으로 정하고 하루를 어떻게 보내는지 답해요', '무언가를 정할 때와 하루를 보낼 때의 내 모습을 떠올려 주세요.', PART2),
    part('mind', '마음, 결정, 표현', '3부 마음', '마음의 안정, 결정하는 속도, 표현의 온도를 답해요', '마지막 부분이에요. 요즘의 내 모습과 얼마나 비슷한지 골라 주세요.', PART3),
  ],
  score: (answers, meta) => scoreAll(answers, meta),
  summary: (s) => `${s.type} ${TYPES[s.type].name} (${exName('at', s.extras.at.letter)} ${s.extras.at.letter}, ${exName('ao', s.extras.ao.letter)} ${s.extras.ao.letter}, ${exName('hc', s.extras.hc.letter)} ${s.extras.hc.letter})`,
  glyph: (s) => s.type.slice(0, 2),
  render: renderReport,
};
