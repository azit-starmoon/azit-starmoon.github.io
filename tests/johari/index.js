// AZIT : Star&Moon — 조하리의 창 정의
// 링크로만 하는 검사: 내담자가 링크에서 나를 나타내는 정도를 답하고, 지인 부탁 링크로 지인 3명 이상이 답하면 결과가 열린다.
// score(answers, { peers }): peers는 지인 답 목록(사람마다 { jw01: 0~3, ... }). 채점은 상담사 기기에서만 한다(assets/js/links.js).
import { ITEMS, LIKERT_SCALE } from './items.js';
import { score as scoreAll } from './scoring.js';
import { renderReport } from './report.js';

export default {
  id: 'johari',
  version: '1.0',
  title: '조하리의 창',
  linkOnly: true,
  intro: {
    kicker: 'AZIT : Star&Moon 검사',
    lead: '내가 보는 나와 곁의 사람들이 보는 나를 단어 40개로 견줘 보는 검사예요. 나도 답하고, 나를 잘 아는 지인 몇 분께도 이름 없이 답을 부탁해요. 두 답을 합쳐 열린 창, 보이지 않는 창, 숨겨진 창, 미지의 창으로 나눠 봐요.',
    facts: [
      { dt: '단어', dd: `${ITEMS.length}개` },
      { dt: '소요 시간', dd: '약 4분' },
      { dt: '지인', dd: '3명 이상' },
    ],
    gets: ['네 개의 창', '나와 지인의 생각이 다른 단어', '지인들 사이에 엇갈린 단어', '영역별로 보기', '단어별 자세히', '상담 메모'],
  },
  parts: [
    {
      id: 'self',
      kind: 'likert',
      title: '내가 보는 나',
      short: '나',
      summary: '단어마다 나를 얼마나 잘 나타내는지 답해요',
      desc: '단어마다 지금의 나를 얼마나 잘 나타내는지 골라 주세요. 되고 싶은 모습이 아니라, 평소 사람들 사이에서의 내 모습을 기준으로 해요.',
      how: '오래 고민하기보다 처음 떠오르는 답이 대체로 정확해요. 키보드에서는 숫자 1~4로도 고를 수 있어요.',
      count: ITEMS.length,
      scale: LIKERT_SCALE,
      items: ITEMS,
    },
  ],
  score: (answers, meta) => scoreAll(answers, meta),
  summary: (s) => {
    const c = (s && s.counts) || {};
    return `열린 창 ${c.open || 0}, 보이지 않는 창 ${c.blind || 0}, 숨겨진 창 ${c.hidden || 0} (지인 ${(s && s.n) || 0}명)`;
  },
  glyph: (s) => String(((s && s.counts) || {}).open || 0),
  render: renderReport,
};
