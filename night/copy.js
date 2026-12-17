// 숨은 방 — 화면 문구 (빈칸 양식)
// '' 안에 문장을 넣으세요. 빈칸은 화면에 '(빈칸)'으로 보여요.
// 단추 이름처럼 비워 두면 화면이 어색해지는 곳은 기본 문구를 넣어 두었어요. 바꿔도 돼요.
// {name} {en} {second} {third} {n} {left} {done} 같은 자리표는 화면에서 실제 값으로 바뀌어요.
// 줄을 바꾸려면 \n 을 넣으세요.

export const COPY = {
  // ── 첫 화면 ──
  intro: {
    eyebrow: '',
    title: '',
    subtitle: '',
    description: '',
    time: '',
    adult: '',
    disclaimer: '',
    start: '시작하기',
    resume: '이어서 하기 ({done}/81)',
    restart: '처음부터',
    last: '지난 결과 보기',
    guideLink: '성향 가이드',
  },
  about: { title: '', body: '' },
  preview: { title: '', button: '' }, // 27가지 성향 미리보기 (목록은 data.js의 이름·한 줄 설명)
  features: { title: '', items: ['', '', '', '', '', ''] },
  howto: { title: '', steps: ['', '', '', ''] },
  principles: { title: '' }, // 항목은 data.js의 SAFETY
  faq: {
    title: '',
    items: [
      ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''],
    ],
  },
  guide: { title: '' }, // 첫 화면 아래 가이드 글 링크 (blog.js의 앞 6편)

  // ── 문항 화면 ──
  test: {
    progressLabel: '',
    remaining: '{done}/81 · 약 {left}분 남음',
    complete: '{done}/81 · 완료',
    saveNote: '',
    ends: ['', '', ''], // 척도 아래 왼쪽·가운데·오른쪽
    prev: '이전',
    next: '다음',
    submit: '결과 보기',
    missing: 'Q{n}에 답해 주세요',
    loading: '',
  },
  // 문항 사이 안내 카드: page는 몇 쪽 위에 보일지(1~9)
  facts: [
    { page: 3, title: '', body: '' },
    { page: 5, title: '', body: '' },
    { page: 7, title: '', body: '' },
    { page: 9, title: '', body: '' },
  ],

  // ── 결과 화면 ──
  result: {
    title: '',
    topLabel: '',
    previewEyebrow: '',
    headline: '', // 예: {name} ({en}) 자리표를 쓸 수 있어요
    traitLabel: '',
    combo: '', // {second} {third} 자리표
    fullTitle: '',
    fullIncludes: ['', '', ''], // 전체 해석 소개 세 줄
    fullSections: ['', '', ''], // 전체 해석 세 단락의 제목 (reading.js의 why·pattern·caution)
    listTitle: '',
    listNote: '',
    more: '자세히',
    copyHead: '', // 복사한 글 첫 줄
    copyAll: '전체 복사',
    copyTop10: '상위 10개 복사',
    copied: '복사했어요',
    share: '7일 공유 링크 만들기',
    shareCopied: '',
    shareStop: '공유 링크 멈추기',
    shareStopped: '',
    again: '다시 하기',
    disclaimer: '',
  },

  // ── 공유 링크로 연 화면 ──
  share: { title: '', note: '', expired: '', cta: '' },

  // ── 가이드 글 ──
  blog: { title: '', intro: '', typesTitle: '', articlesTitle: '', back: '목록으로' },
};
