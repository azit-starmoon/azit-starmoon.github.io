// 연월명리 — 용어 풀이 팝업
// 설명 카드 안의 글에서 사주 용어(편관, 식신, 장생, 천을귀인 등)를 찾아 누를 수 있게 하고, 누르면 짧은 풀이를 띄운다.
import { TEN_GOD_INFO, STAGE_INFO, SHINSAL, TWELVE_INFO } from './content.js';
import { esc } from './shell.js';

const T = {};
const add = (k, sub, body) => { if (k && k.length >= 2 && !T[k]) T[k] = { sub, body }; };

Object.entries(TEN_GOD_INFO).forEach(([k, t]) => add(k, `십신 · ${t.group} · ${t.rel}`, `${t.key}. ${t.body}`));
Object.entries(STAGE_INFO).forEach(([k, v]) => add(k, '12운성', v));
Object.values(SHINSAL).forEach((s) => add(s.name, `신살 · ${s.han}`, `${s.old} ${s.now || ''}`.trim()));
Object.entries(TWELVE_INFO).forEach(([k, v]) => add(k, `12신살 · ${v.han}`, `${v.old} ${v.now}`));
[
  ['비겁', '십신 묶음', '비견과 겁재. 나와 같은 오행으로, 내 힘·자존심·형제·동료를 뜻해요.'],
  ['식상', '십신 묶음', '식신과 상관. 내가 낳는 오행으로, 표현·재능·말·자녀(여성)를 뜻해요.'],
  ['재성', '십신 묶음', '편재와 정재. 내가 다스리는 오행으로, 재물·현실 감각·성과·아버지, 남성에게는 아내를 뜻해요.'],
  ['관성', '십신 묶음', '편관과 정관. 나를 다스리는 오행으로, 직장·책임·규칙·명예, 여성에게는 남편을 뜻해요.'],
  ['인성', '십신 묶음', '편인과 정인. 나를 낳아 주는 오행으로, 배움·돌봄·어머니·문서를 뜻해요.'],
  ['일간', '사주의 중심', '태어난 날의 천간이에요. 사주의 주인인 \'나\'이고, 나머지 글자의 십신은 모두 일간을 기준으로 정해요.'],
  ['일주', '네 기둥', '태어난 날의 기둥이에요. 나 자신과 배우자 자리를 보여 줘요.'],
  ['월주', '네 기둥', '태어난 달의 기둥이에요. 부모·형제, 사회 환경과 청년기를 보여 주고, 월지는 계절이라 힘이 가장 커요.'],
  ['연주', '네 기둥', '태어난 해의 기둥이에요. 조상과 집안, 어린 시절을 보여 줘요.'],
  ['시주', '네 기둥', '태어난 시각의 기둥이에요. 자녀와 말년, 속마음을 보여 줘요.'],
  ['일지', '자리', '일주의 지지예요. 배우자 자리이자 내 속마음의 바탕이에요.'],
  ['월지', '자리', '월주의 지지예요. 태어난 계절이라 사주 전체의 힘을 가장 크게 좌우해요.'],
  ['연지', '자리', '연주의 지지, 곧 띠예요.'],
  ['천간', '글자', '하늘의 기운 열 가지(甲乙丙丁戊己庚辛壬癸)예요. 겉으로 드러나는 모습이에요.'],
  ['지지', '글자', '땅의 기운 열두 가지(子丑寅卯辰巳午未申酉戌亥)예요. 띠·달·시간을 정하고 속에 천간을 품어요.'],
  ['지장간', '글자', '지지 속에 숨어 있는 천간이에요. 겉으로 드러나지 않은 속뜻과 잠재력을 보여 줘요.'],
  ['십신', '관계', '일간과 다른 글자의 관계를 열 가지로 나눈 이름이에요(비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인).'],
  ['12운성', '기운의 세기', '일간의 기운이 각 지지에서 얼마나 살아 있는지를 사람의 일생(장생에서 양까지) 열두 단계에 빗댄 거예요.'],
  ['12신살', '신살', '연지나 일지를 기준으로 삼합의 흐름에 따라 붙는 열두 가지 살이에요(겁살·재살·천살·지살·년살·월살·망신살·장성살·반안살·역마살·육해살·화개살).'],
  ['신살', '특별한 기운', '글자의 짝에 따라 붙는 특별한 기운이에요. 귀인처럼 돕는 것과 살처럼 조심할 것이 있어요.'],
  ['오행', '다섯 기운', '목·화·토·금·수. 서로 낳고(상생) 누르는(상극) 관계로 돌아가요.'],
  ['상생', '오행의 관계', '낳아 주는 관계예요. 목→화→토→금→수→목.'],
  ['상극', '오행의 관계', '누르는 관계예요. 목→토→수→화→금→목.'],
  ['대운', '흐름', '10년마다 바뀌는 큰 운의 흐름이에요. 월주에서 이어져 나가요.'],
  ['세운', '흐름', '해마다 들어오는 운이에요. 그해의 간지로 봐요.'],
  ['대운수', '흐름', '첫 대운이 시작되는 나이예요.'],
  ['용신', '균형', '사주의 균형을 잡아 주는, 가장 필요한 오행이에요. 학파마다 잡는 법이 조금씩 달라요.'],
  ['신강', '일간의 힘', '일간을 돕는 글자가 많아 힘이 센 사주예요. 힘을 써서 흘려보낼 곳(식상·재성·관성)이 필요해요.'],
  ['신약', '일간의 힘', '일간을 돕는 글자가 적어 힘이 약한 사주예요. 받쳐 주는 기운(인성·비겁)이 필요해요.'],
  ['억부', '용신 잡는 법', '센 것은 덜고 약한 것은 돕는다는 기준이에요.'],
  ['조후', '용신 잡는 법', '태어난 계절의 춥고 더움을 맞춘다는 기준이에요. 겨울생은 화, 여름생은 수를 반겨요.'],
  ['천간합', '합', '두 천간이 짝을 이뤄 묶이는 관계예요(甲己·乙庚·丙辛·丁壬·戊癸). 강한 끌림을 뜻해요.'],
  ['육합', '합', '두 지지가 짝을 이뤄 묶이는 관계예요(子丑·寅亥·卯戌·辰酉·巳申·午未).'],
  ['삼합', '합', '세 지지가 모여 한 오행의 큰 힘을 이루는 관계예요(申子辰 수, 寅午戌 화, 巳酉丑 금, 亥卯未 목). 둘만 있으면 반합이에요.'],
  ['원진', '관계', '서로 미워하고 꺼리는 지지의 짝이에요. 가까울수록 서운함이 쌓이기 쉬워요.'],
  ['귀문', '관계', '예민함과 직관을 키우는 지지의 짝이에요. 신경이 날카로워지기 쉬워요.'],
  ['공망', '신살', '일주를 기준으로 비어 있는 두 지지예요. 그 자리의 일이 허전하거나 뜻대로 채워지지 않는다고 봐요.'],
  ['비화', '오행의 관계', '같은 오행끼리 만나는 관계예요. 친구처럼 나란히 서요.'],
].forEach(([k, sub, body]) => add(k, sub, body));

const KEYS = Object.keys(T).sort((a, b) => b.length - a.length);
const RE = new RegExp(KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const SKIP = 'button, a, h1, h2, h3, .yw-card-kicker, .yw-pop-k, .yw-glyph-big, input, select, .yw-term';

// root 안의 글에서 용어를 찾아 단추로 바꾼다. 같은 용어는 한 번만. self: 카드 제목(그 안의 용어는 건너뜀)
export function linkTerms(root, self = '') {
  const seen = new Set(self ? KEYS.filter((k) => self.includes(k)) : []);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement && !n.parentElement.closest(SKIP) && RE.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((n) => {
    const text = n.data;
    RE.lastIndex = 0;
    let m, last = 0, changed = false;
    const frag = document.createDocumentFragment();
    while ((m = RE.exec(text))) {
      if (seen.has(m[0])) continue;
      seen.add(m[0]);
      changed = true;
      frag.append(text.slice(last, m.index));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'yw-term';
      b.dataset.term = m[0];
      b.textContent = m[0];
      frag.append(b);
      last = m.index + m[0].length;
    }
    if (!changed) return;
    frag.append(text.slice(last));
    n.replaceWith(frag);
  });
  RE.lastIndex = 0;
}

let pop = null;
export function showTerm(word, from) {
  const t = T[word];
  if (!t) return;
  if (!pop) {
    pop = document.createElement('div');
    pop.className = 'yw-pop';
    pop.hidden = true;
    pop.innerHTML = '<div class="yw-pop-bg" data-pop-x></div><div class="yw-pop-card" role="dialog" aria-modal="true" aria-labelledby="yw-pop-t"><button type="button" class="yw-pop-x" data-pop-x aria-label="닫기">×</button><div data-pop-body></div></div>';
    pop.addEventListener('click', (e) => {
      if (e.target.closest('[data-pop-x]')) { hideTerm(); return; }
      const b = e.target.closest('[data-term]');
      if (b) showTerm(b.dataset.term, b);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop && !pop.hidden) { e.stopImmediatePropagation(); hideTerm(); } }, true);
    document.body.appendChild(pop);
  }
  pop._from = pop.hidden ? from : pop._from;
  const body = pop.querySelector('[data-pop-body]');
  body.innerHTML = `<p class="yw-pop-k">${esc(t.sub)}</p><h3 id="yw-pop-t">${esc(word)}</h3><p>${esc(t.body)}</p>`;
  linkTerms(body, word);
  pop.hidden = false;
  pop.querySelector('.yw-pop-x').focus();
}
export function hideTerm() {
  if (!pop || pop.hidden) return;
  pop.hidden = true;
  if (pop._from && pop._from.isConnected) pop._from.focus();
}
// 아무 데서나 data-term 단추를 누르면 풀이를 띄운다
document.addEventListener('click', (e) => {
  const b = e.target.closest('.yw-term');
  if (b && !b.closest('.yw-pop')) { e.stopPropagation(); showTerm(b.dataset.term, b); }
}, true);
