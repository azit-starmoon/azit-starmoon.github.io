// 연월명리 — '나에게 부족한 것과 채우는 법' 화면 조각
import { needs, FILL, ro } from './analysis.js';
import { EL_KO, ganEl } from './saju.js';
import { ELEMENTS } from './content.js';
import { esc } from './shell.js';

const EL_CLASS = ['el-wood', 'el-fire', 'el-earth', 'el-metal', 'el-water'];

// 일간에게 그 오행이 무엇인지 (십신 묶음)
export const ROLE = [
  { name: '비겁', what: '나와 같은 기운, 곧 내 힘과 동료', do: '혼자 버티기보다 믿을 만한 동료와 함께하고, 몸의 체력을 기르는 일이 힘이 돼요. 내 몫과 내 생각을 분명히 말하는 연습도 도움이 돼요.' },
  { name: '식상', what: '내가 낳는 기운, 곧 표현과 재능', do: '말하고 쓰고 만들고 가르치며 속에 쌓인 것을 밖으로 내보내세요. 취미나 창작이 숨통이 돼요.' },
  { name: '재성', what: '내가 다스리는 기운, 곧 현실 감각과 재물·성과', do: '목표를 숫자와 기한으로 쪼개고, 돈과 시간을 기록하며 관리해 보세요. 손에 잡히는 결과를 만드는 일이 균형을 잡아 줘요.' },
  { name: '관성', what: '나를 다스리는 기운, 곧 책임과 규칙·직장', do: '규칙적인 일과와 맡은 역할을 갖는 것이 좋아요. 약속과 마감이 오히려 흩어진 힘을 모아 줘요.' },
  { name: '인성', what: '나를 낳아 주는 기운, 곧 배움과 돌봄·쉼', do: '배우고 읽고 기도하며 채우는 시간, 돌봄을 받는 시간을 일부러 챙기세요. 충분한 잠이 기본이에요.' },
];
export const roleOf = (me, el) => ROLE[(el - me + 5) % 5];

export function needBlock(r) {
  const n = needs(r);
  const me = ganEl(r.me);
  const pct = Math.round(n.st.ratio * 100);
  const cards = n.list.map((x, i) => {
    const name = EL_KO[x.el];
    const f = FILL[x.el];
    const role = roleOf(me, x.el);
    return `<article class="yw-need ${EL_CLASS[x.el]}">
      <header class="yw-need-head">
        <span class="yw-need-han">${ELEMENTS[name].han}</span>
        <div><p class="yw-need-rank">${i === 0 ? '가장 필요한 기운' : '함께 채우면 좋은 기운'}</p>
        <h3>${name} 기운 <small>${role.name} · ${esc(role.what)}</small></h3></div>
      </header>
      <p class="yw-need-why">${esc(x.why)}</p>
      <p class="yw-need-do"><b>이렇게 해 주세요</b> ${esc(role.do)}</p>
      <dl class="yw-need-fill">
        <div><dt>해 보면 좋은 일</dt><dd>${esc(f.act)}</dd></div>
        <div><dt>곁에 두면 좋은 사람</dt><dd>${esc(f.people)}</dd></div>
        <div><dt>머물면 좋은 곳</dt><dd>${esc(f.space)}</dd></div>
        <div><dt>색</dt><dd>${esc(f.color)}</dd></div>
        <div><dt>방향 · 때</dt><dd>${esc(f.dir)} · ${esc(f.time)}</dd></div>
        <div><dt>음식</dt><dd>${esc(f.food)}</dd></div>
      </dl>
    </article>`;
  }).join('');

  const notes = [];
  n.over.forEach((e) => {
    const name = EL_KO[e];
    const out = (e + 1) % 5;
    notes.push(`<li><b class="${EL_CLASS[e]}">${name} 많음 (${r.count[e]}개)</b> ${esc(ELEMENTS[name].many)} 넘치는 ${name} 기운은 ${ro(EL_KO[out])} 흘려보내면 순해져요. 예를 들면 ${esc(FILL[out].act.split(',')[0])}.</li>`);
  });
  n.missing.forEach((e) => {
    const name = EL_KO[e];
    notes.push(`<li><b class="${EL_CLASS[e]}">${name} 없음</b> ${esc(ELEMENTS[name].few)}</li>`);
  });

  return `<section class="yw-block" aria-labelledby="need-t">
    <div class="yw-block-head"><h2 id="need-t">나에게 부족한 것과 채우는 법</h2>
      <p>일간의 힘(억부)과 태어난 계절(조후)로 간단히 골랐어요. 학파마다 용신을 잡는 법이 조금씩 달라서, 상담에서는 큰 방향으로 읽어 주세요.</p></div>
    <div class="yw-gauge" role="img" aria-label="일간의 힘 ${n.st.level}, 돕는 기운 ${pct}%">
      <div class="yw-gauge-top"><span>일간의 힘</span><strong>${n.st.level}</strong></div>
      <div class="yw-gauge-bar"><i style="left:${Math.min(97, Math.max(3, pct))}%"></i></div>
      <div class="yw-gauge-ends"><span>신약 · 기댈 힘이 필요</span><span>신강 · 쓸 곳이 필요</span></div>
    </div>
    <div class="yw-needs">${cards}</div>
    ${notes.length ? `<ul class="yw-need-notes">${notes.join('')}</ul>` : ''}
  </section>`;
}
