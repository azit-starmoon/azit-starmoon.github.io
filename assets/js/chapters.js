// AZIT : Star&Moon — 결과지 장 묶음
// 01~15 같은 장 번호 대신, 검사마다 내용에 맞는 이름으로 장을 크게 묶는다.
// [묶음 이름, 이 묶음이 시작하는 칸 후보(앞에서부터 처음 있는 칸)]
// 칸이 네 개뿐인 짧은 결과지(요즘의 섬세함, 생각 습관)는 묶지 않는다.
const NEXT = '앞으로의 걸음';
export const CHAPTERS = {
  enneagram: [['나는 이런 사람', ['summary']], ['관계와 일', ['love', 'work']], [NEXT, ['growth']]],
  attachment: [['나의 애착 유형', ['summary']], ['관계 속에서', ['relations', 'pattern']], [NEXT, ['growth']]],
  godattach: [['하나님과 나의 관계', ['summary']], ['사람과의 애착과 함께', ['both']], ['믿음의 걸음', ['practice']]],
  bigfive: [['다섯 가지 성격', ['summary']], ['나만의 결', ['styles', 'facets']], [NEXT, ['growth']]],
  career: [['나의 흥미', ['summary']], ['어울리는 일', ['shape', 'jobs']], [NEXT, ['growth']]],
  coping: [['나의 대처 방식', ['summary']], ['상황 속에서', ['fit']], [NEXT, ['practice']]],
  differentiation: [['나의 자기분화', ['summary']], ['관계와 가족', ['style', 'family']], [NEXT, ['practice']]],
  emotion: [['지금의 감정 조절', ['summary']], ['감정을 다루는 법', ['strategies', 'steps']]],
  esteem: [['나의 자존감', ['summary']], ['나를 대하는 방식', ['self', 'bases']], [NEXT, ['practice']]],
  hsp: [['나의 섬세함', ['summary']], ['요즘의 나와 맞는 환경', ['state', 'env']], [NEXT, ['growth']]],
  interpersonal: [['관계 속의 나', ['summary']], [NEXT, ['growth']]],
  johari: [['네 개의 창', ['summary']], ['나와 다른 사람의 눈', ['gaps', 'areas', 'words']], [NEXT, ['growth']]],
  lifestory: [['내 이야기', ['summary']], ['이야기의 결과 의미', ['themes', 'meaning']], ['다음 장으로', ['next', 'practice']]],
  resilience: [['나의 회복탄력성', ['summary']], ['기대는 곳', ['anchor']], [NEXT, ['practice']]],
  schema: [['마음속 규칙', ['summary']], ['규칙이 움직이는 방식', ['detail', 'coping']], [NEXT, ['growth']]],
  strengths: [['나의 강점', ['summary']], ['강점 쓰는 법', ['use']], [NEXT, ['growth']]],
  temperament: [['기질과 성품', ['summary']], ['둘의 만남', ['meet']], [NEXT, ['practice']]],
  mbti: [['나의 유형', ['summary']], ['관계와 일에서', ['relwork']], [NEXT, ['practice']], ['세부 특성 자세히', ['facets']]],
  values: [['내가 소중히 여기는 것', ['summary']], ['가치가 부딪힐 때', ['conflict']], [NEXT, ['growth']]],
};
// 상담 메모·응답 점검은 상담사 화면에만 있다. 있으면 따로 묶는다.
const COUNSEL = ['상담사가 볼 부분', ['counsel', 'check']];

export function markChapters(report, test) {
  if (!report || report.querySelector('.rch')) return;
  const list = CHAPTERS[test];
  if (!list) return;
  const used = new Set();
  for (const [name, ids] of [...list, COUNSEL]) {
    const sec = ids.map((id) => report.querySelector(`:scope > #r-${id}`)).find((n) => n && !used.has(n));
    if (!sec) continue;
    used.add(sec);
    sec.insertAdjacentHTML('beforebegin', `<div class="rch${name === COUNSEL[0] ? ' rch--counsel' : ''}" role="presentation"><span class="rch-title">${name}</span></div>`);
  }
}
