// 숨은 방(night/) 빈칸 점검: 아직 채우지 않은 칸을 모두 알려 준다.
// 쓰는 법: node tools/night-check.mjs
import { TYPES, ITEMS } from '../night/data.js';

const miss = [];
TYPES.forEach((t, i) => {
  ['name', 'en', 'group', 'short', 'long', 'talk'].forEach((f) => { if (!String(t[f] || '').trim()) miss.push(`성향 ${i + 1} ${t.key}.${f}`); });
});
ITEMS.forEach((it) => { if (!it.text.trim()) miss.push(`문항 ${it.id} (${it.type})`); });
if (TYPES.length !== 27) miss.push(`성향 수가 27이 아니에요: ${TYPES.length}`);
if (ITEMS.length !== 81) miss.push(`문항 수가 81이 아니에요: ${ITEMS.length}`);
const total = 27 * 6 + 81;
console.log(`채운 칸 ${total - miss.length} / ${total}`);
if (miss.length) { console.log(`남은 빈칸 ${miss.length}개:`); miss.slice(0, 40).forEach((m) => console.log(' -', m)); if (miss.length > 40) console.log(`  …외 ${miss.length - 40}개`); process.exit(1); }
console.log('빈칸 없이 모두 채워졌어요.');
