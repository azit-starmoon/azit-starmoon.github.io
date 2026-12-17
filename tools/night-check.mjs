// 숨은 방(night/) 빈칸 점검: 아직 채우지 않은 칸을 파일별로 알려 준다.
// 쓰는 법: node tools/night-check.mjs   (--all 을 붙이면 빈칸을 모두 나열)
import { TYPES, ITEMS } from '../night/data.js';
import { COPY } from '../night/copy.js';
import { READING } from '../night/reading.js';
import { TYPE_POSTS, ARTICLES } from '../night/blog.js';

const ALL = process.argv.includes('--all');
const empty = (v) => !String(v ?? '').trim();
const report = [];
function file(name, slots) {
  const miss = slots.filter(([, v]) => empty(v)).map(([k]) => k);
  report.push({ name, total: slots.length, miss });
}
// 글자 칸을 모두 찾아 [경로, 값]으로
function walk(o, path = '') {
  if (typeof o === 'string') return [[path, o]];
  if (Array.isArray(o)) return o.flatMap((x, i) => walk(x, `${path}[${i}]`));
  if (o && typeof o === 'object') return Object.entries(o).filter(([k]) => k !== 'page').flatMap(([k, x]) => walk(x, path ? `${path}.${k}` : k));
  return [];
}

file('data.js (문항·성향)', [
  ...TYPES.flatMap((t, i) => ['name', 'en', 'group', 'short', 'long', 'talk'].map((f) => [`성향 ${i + 1} ${t.key}.${f}`, t[f]])),
  ...ITEMS.map((it) => [`문항 ${it.id} (${it.type})`, it.text]),
]);
file('copy.js (화면 문구)', walk(COPY));
file('reading.js (성향별 해석)', Object.entries(READING).flatMap(([k, r]) => Object.entries(r).map(([f, v]) => [`${k}.${f}`, v])));
file('blog.js (가이드 글)', [...TYPE_POSTS, ...ARTICLES].flatMap((p) => ['title', 'summary', 'body'].map((f) => [`${p.slug}.${f}`, p[f]])));

let left = 0;
report.forEach((r) => {
  left += r.miss.length;
  console.log(`${r.miss.length ? '○' : '✓'} ${r.name}: ${r.total - r.miss.length} / ${r.total} 채움`);
  (ALL ? r.miss : r.miss.slice(0, 8)).forEach((m) => console.log(`    - ${m}`));
  if (!ALL && r.miss.length > 8) console.log(`    …외 ${r.miss.length - 8}개 (--all 로 모두 보기)`);
});
if (TYPES.length !== 27 || ITEMS.length !== 81) { console.log('성향 27·문항 81 개수가 맞지 않아요.'); process.exit(1); }
console.log(left ? `남은 빈칸 ${left}개` : '빈칸 없이 모두 채워졌어요.');
process.exit(left ? 1 : 0);
