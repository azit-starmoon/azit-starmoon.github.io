// 히든 페이지(검사 코드 0329) — 성인 친밀감 성향 체크
// ▶ 빈칸 양식: 문장은 운영 쪽(민우 님·콘텐츠 담당자)이 '' 안에 직접 채운다.
//   빈칸은 화면에 '(빈칸)'으로 보인다. 남은 빈칸 수는 `node tools/night-check.mjs`로 확인한다.

export const SCALE = [
  { v: 1, label: '전혀 아니에요' },
  { v: 2, label: '아니에요' },
  { v: 3, label: '조금 아니에요' },
  { v: 4, label: '반반이에요' },
  { v: 5, label: '조금 그래요' },
  { v: 6, label: '그래요' },
  { v: 7, label: '아주 그래요' },
];

// ─── 성향 27가지 ───
// key·pairs(잘 맞는 짝)는 프로그램이 쓰는 값이라 그대로 두세요.
// name: 성향 이름 / en: 영문 이름 / group: 갈래 / short: 한 줄 설명 / long: 결과 풀이 / talk: 함께 나눠 볼 이야기
export const TYPES = [
  { // 1. 도미넌트
    key: 'dominant', pairs: ['submissive', 'slave', 'brat'],
    name: '도미넌트', en: 'Dominant', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 2. 서브미시브
    key: 'submissive', pairs: ['dominant', 'master_mistress'],
    name: '서브미시브', en: 'Submissive', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 3. 스위치
    key: 'switch', pairs: ['switch'],
    name: '스위치', en: 'Switch', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 4. 마스터/미스트레스
    key: 'master_mistress', pairs: ['slave', 'submissive'],
    name: '마스터/미스트레스', en: 'Master/Mistress', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 5. 슬레이브
    key: 'slave', pairs: ['master_mistress', 'dominant'],
    name: '슬레이브', en: 'Slave', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 6. 사디스트
    key: 'sadist', pairs: ['masochist'],
    name: '사디스트', en: 'Sadist', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 7. 마조히스트
    key: 'masochist', pairs: ['sadist'],
    name: '마조히스트', en: 'Masochist', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 8. 디그레이더
    key: 'degrader', pairs: ['degradee'],
    name: '디그레이더', en: 'Degrader', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 9. 디그레이디
    key: 'degradee', pairs: ['degrader'],
    name: '디그레이디', en: 'Degradee', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 10. 리거
    key: 'rigger', pairs: ['rope_bunny'],
    name: '리거', en: 'Rigger', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 11. 로프 버니
    key: 'rope_bunny', pairs: ['rigger'],
    name: '로프 버니', en: 'Rope Bunny', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 12. 브랫 테이머
    key: 'brat_tamer', pairs: ['brat'],
    name: '브랫 테이머', en: 'Brat Tamer', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 13. 브랫
    key: 'brat', pairs: ['brat_tamer'],
    name: '브랫', en: 'Brat', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 14. 프라이멀 헌터
    key: 'primal_hunter', pairs: ['primal_prey'],
    name: '프라이멀 헌터', en: 'Primal Hunter', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 15. 프라이멀 프레이
    key: 'primal_prey', pairs: ['primal_hunter'],
    name: '프라이멀 프레이', en: 'Primal Prey', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 16. 오너
    key: 'owner', pairs: ['pet'],
    name: '오너', en: 'Owner', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 17. 펫
    key: 'pet', pairs: ['owner'],
    name: '펫', en: 'Pet', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 18. 대디/마미
    key: 'daddy_mommy', pairs: ['little'],
    name: '대디/마미', en: 'Daddy/Mommy', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 19. 리틀
    key: 'little', pairs: ['daddy_mommy'],
    name: '리틀', en: 'Little', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 20. 에이지플레이어
    key: 'ageplayer', pairs: ['ageplayer', 'daddy_mommy', 'little'],
    name: '에이지플레이어', en: 'Ageplayer', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 21. 보이어
    key: 'voyeur', pairs: ['exhibitionist'],
    name: '보이어', en: 'Voyeur', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 22. 엑시비셔니스트
    key: 'exhibitionist', pairs: ['voyeur'],
    name: '엑시비셔니스트', en: 'Exhibitionist', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 23. 비독점 지향
    key: 'non_monogamist', pairs: ['non_monogamist'],
    name: '비독점 지향', en: 'Non-monogamist', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 24. 탐험가
    key: 'experimentalist', pairs: ['experimentalist'],
    name: '탐험가', en: 'Experimentalist', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 25. 서비스 탑
    key: 'service_top', pairs: ['service_bottom'],
    name: '서비스 탑', en: 'Service Top', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 26. 서비스 바텀
    key: 'service_bottom', pairs: ['service_top'],
    name: '서비스 바텀', en: 'Service Bottom', group: '',
    short: '',
    long: '',
    talk: '',
  },
  { // 27. 바닐라
    key: 'vanilla', pairs: ['vanilla'],
    name: '바닐라', en: 'Vanilla', group: '',
    short: '',
    long: '',
    talk: '',
  },
];

// ─── 문항 81개 ───
// 성향마다 3문항. 문항 번호(id)는 1~81로 고정이고, 성향 순서는 위 TYPES와 같아요.
const ITEM_TEXT = [
  // 도미넌트 (dominant) — 문항 1~3
  ['', '', ''],
  // 서브미시브 (submissive) — 문항 4~6
  ['', '', ''],
  // 스위치 (switch) — 문항 7~9
  ['', '', ''],
  // 마스터/미스트레스 (master_mistress) — 문항 10~12
  ['', '', ''],
  // 슬레이브 (slave) — 문항 13~15
  ['', '', ''],
  // 사디스트 (sadist) — 문항 16~18
  ['', '', ''],
  // 마조히스트 (masochist) — 문항 19~21
  ['', '', ''],
  // 디그레이더 (degrader) — 문항 22~24
  ['', '', ''],
  // 디그레이디 (degradee) — 문항 25~27
  ['', '', ''],
  // 리거 (rigger) — 문항 28~30
  ['', '', ''],
  // 로프 버니 (rope_bunny) — 문항 31~33
  ['', '', ''],
  // 브랫 테이머 (brat_tamer) — 문항 34~36
  ['', '', ''],
  // 브랫 (brat) — 문항 37~39
  ['', '', ''],
  // 프라이멀 헌터 (primal_hunter) — 문항 40~42
  ['', '', ''],
  // 프라이멀 프레이 (primal_prey) — 문항 43~45
  ['', '', ''],
  // 오너 (owner) — 문항 46~48
  ['', '', ''],
  // 펫 (pet) — 문항 49~51
  ['', '', ''],
  // 대디/마미 (daddy_mommy) — 문항 52~54
  ['', '', ''],
  // 리틀 (little) — 문항 55~57
  ['', '', ''],
  // 에이지플레이어 (ageplayer) — 문항 58~60
  ['', '', ''],
  // 보이어 (voyeur) — 문항 61~63
  ['', '', ''],
  // 엑시비셔니스트 (exhibitionist) — 문항 64~66
  ['', '', ''],
  // 비독점 지향 (non_monogamist) — 문항 67~69
  ['', '', ''],
  // 탐험가 (experimentalist) — 문항 70~72
  ['', '', ''],
  // 서비스 탑 (service_top) — 문항 73~75
  ['', '', ''],
  // 서비스 바텀 (service_bottom) — 문항 76~78
  ['', '', ''],
  // 바닐라 (vanilla) — 문항 79~81
  ['', '', ''],
];

export const ITEMS = ITEM_TEXT.flatMap((three, t) => three.map((text, i) => ({ id: t * 3 + i + 1, type: TYPES[t].key, text })));

// ─── 결과 아래 '어떤 성향이든 지켜요' (제목, 내용) ───
export const SAFETY = [
  ['합의', '무엇을, 어디까지 할지 시작 전에 서로 말로 확인해요. 한 번의 동의가 다음에도 이어지는 건 아니에요.'],
  ['멈춤 신호', '"그만" 같은 말이 놀이의 일부가 될 수 있다면, 놀이와 상관없는 멈춤 말과 손짓을 따로 정해요.'],
  ['위험 알기', '해 보려는 것의 위험을 미리 알아보고, 둘 다 그 위험을 알고 받아들일 때만 시작해요.'],
  ['마무리 돌봄', '끝난 뒤에는 몸과 마음을 살피며 다정한 시간을 가져요. 하루 이틀 뒤에도 안부를 나누면 좋아요.'],
  ['언제든 다시', '점수는 지금의 끌림일 뿐이에요. 마음이 바뀌면 언제든 다시 이야기하고 멈춰도 괜찮아요.'],
];

// ─── 점수 구간 이름 (채점 기준 문구) ───
export function tier(score) {
  if (score >= 80) return { label: '아주 뚜렷해요', cls: 't5' };
  if (score >= 60) return { label: '뚜렷해요', cls: 't4' };
  if (score >= 40) return { label: '중간이에요', cls: 't3' };
  if (score >= 20) return { label: '약해요', cls: 't2' };
  return { label: '거의 없어요', cls: 't1' };
}

// ─── 채점: 성향 점수 = (세 문항 합 - 3) / 18 × 100 (0~100) ───
export function score(answers) {
  const out = TYPES.map((t) => {
    const vals = ITEMS.filter((it) => it.type === t.key).map((it) => answers[it.id]);
    const sum = vals.reduce((a, b) => a + b, 0);
    return { ...t, score: Math.round(((sum - 3) / 18) * 1000) / 10 };
  });
  out.sort((a, b) => b.score - a.score);
  let rank = 0;
  out.forEach((r, i) => { if (i === 0 || r.score !== out[i - 1].score) rank = i + 1; r.rank = rank; });
  return out;
}
