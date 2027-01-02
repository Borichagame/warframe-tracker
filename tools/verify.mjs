// 외부에서 받은 파일이 assets.json의 해시와 같은지, 외부를 직접 참조하는 곳이 없는지 검사한다.
// 사용: node tools/verify.mjs          검사 (다르면 오류로 끝남)
//       node tools/verify.mjs --stamp  index.html의 ?v= 와 글꼴 integrity 갱신
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const hash = (f, a = 'sha256', e = 'hex') => crypto.createHash(a).update(fs.readFileSync(f)).digest(e);
const own = ['style.css', 'data.js', 'materials.js', 'images.js', 'names.js', 'icons.js', 'bounty.js', 'frames.js', 'gear.js', 'shops.js', 'info.js', 'usage.js', 'places.js', 'synth.js', 'tasks.js', 'live.js', 'wf.js', 'shop.js', 'item.js', 'app.js', 'find.js'], tables = ['names.js', 'icons.js', 'bounty.js', 'frames.js', 'gear.js', 'shops.js', 'info.js', 'usage.js'], bad = [];
let html = fs.readFileSync('index.html', 'utf8');
if (process.argv.includes('--stamp')) {
  for (const f of own) html = html.replace(new RegExp('"' + f.replace('.', '\\.') + '(\\?v=[0-9a-f]+)?"'), `"${f}?v=${hash(f).slice(0, 8)}"`);
  html = html.replace(/ integrity="[^"]*"/, ` integrity="sha384-${hash('fonts/pretendard.css', 'sha384', 'base64')}"`);
  for (const f of tables) html = html.replace(new RegExp(`("${f.replace('.', '\\.')}[^"]*" data-integrity=")[^"]*`), (_, a) => `${a}sha384-${hash(f, 'sha384', 'base64')}`);
  fs.writeFileSync('index.html', html);
}
const list = JSON.parse(fs.readFileSync('assets.json', 'utf8'));
for (const [f, a] of Object.entries(list)) {
  if (!fs.existsSync(f)) bad.push('없음: ' + f);
  else if (hash(f) !== a.sha256) bad.push('해시 다름: ' + f);
}
for (const d of ['img', 'fonts']) for (const f of fs.readdirSync(d, { recursive: true, withFileTypes: true }))
  if (f.isFile()) { const p = (f.parentPath + '/' + f.name).replaceAll('\\', '/'); if (!list[p]) bad.push('기록 없는 파일: ' + p); }
for (const f of own) if (!html.includes(`"${f}?v=${hash(f).slice(0, 8)}"`)) bad.push('버전 표시 다름: ' + f);
if (!html.includes('sha384-' + hash('fonts/pretendard.css', 'sha384', 'base64'))) bad.push('글꼴 integrity 다름');
for (const f of tables) if (!html.includes(`data-integrity="sha384-${hash(f, 'sha384', 'base64')}`)) bad.push('integrity 다름: ' + f);
// 실시간 정보는 이 주소 하나만 허용한다 (데이터 요청만)
const API = 'https://api.warframestat.us', csp = html.match(/Content-Security-Policy" content="([^"]*)"/)?.[1] ?? '';
if (csp !== `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; connect-src ${API}`) bad.push('CSP가 정해 둔 것과 다름');
for (const f of own) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bfetch\(([^,)]*)/g)) if (f !== 'live.js' || m[1] !== 'LIVE_URL') bad.push(`정해 두지 않은 외부 요청: ${f}: ${m[0]}`);
if (!fs.readFileSync('live.js', 'utf8').includes(`LIVE_URL = '${API}/`)) bad.push('실시간 주소가 다름');
for (const f of ['index.html', 'fonts/pretendard.css', ...own])
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:\bsrc=["']?|url\(["']?|<link[^>]*href="|@import\s+["']?|\bfetch\(["'`]|\bimport\(["'`])(?:https?:)?\/\/[^"')\s]+/g)) bad.push(`외부 참조: ${f}: ${m[0].slice(0, 90)}`);
if (bad.length) { console.error(bad.slice(0, 20).join('\n') + `\n문제 ${bad.length}개`); process.exit(1); }
console.log(`이상 없음: 파일 ${Object.keys(list).length}개 해시 일치, 외부 참조는 실시간 정보(${API})뿐`);
