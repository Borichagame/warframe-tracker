// 한국어 이름표 names.js를 만든다. 원본 묶음의 sha512가 아래 값과 다르면 멈춘다.
// 사용: node tools/names.mjs <warframe-public-export-plus-0.6.16.tgz>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const SRC = 'https://registry.npmjs.org/warframe-public-export-plus/-/warframe-public-export-plus-0.6.16.tgz';
const SHA512 = 'p2JQSgFkc+qDLDMcTg8AOhpBVQ+1B1eKdEIlP37GExeDsxXG5FFfy8iNEtuWyHu6YCTYLYiB9T10LB3UQ7Q+zA==';
const root = fileURLToPath(new URL('..', import.meta.url)), tgz = path.resolve(process.argv[2]);
if (crypto.createHash('sha512').update(fs.readFileSync(tgz)).digest('base64') !== SHA512) { console.error('원본 해시가 다릅니다. 멈춥니다.'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wfnames-'));
execFileSync('tar', ['-xzf', path.basename(tgz), '-C', path.relative(path.dirname(tgz), tmp).replaceAll('\\', '/')], { cwd: path.dirname(tgz) });
const R = f => JSON.parse(fs.readFileSync(path.join(tmp, 'package', f + '.json'), 'utf8')), E = R('dict.en'), K = R('dict.ko');
const clean = s => s.replace(/<[^>]+>|\|(?:NO_)?COLOR\|/g, '').replace(/\s+/g, ' ').trim();
// live.js의 nameKey와 같아야 한다
const key = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
const all = {}, item = {}, put = (k, v) => { all[k] = clean(v); const h = key(k); if (item[h] && item[h] !== all[k]) throw Error('키 충돌 ' + k); item[h] = all[k]; };
for (const f of ['Customs', 'Flavour', 'Weapons', 'Warframes', 'Upgrades', 'Resources', 'Gear', 'Bundles', 'Sentinels', 'Arcanes', 'BoosterPacks', 'FusionBundles', 'Boosters'])
  for (const [k, v] of Object.entries(R('Export' + f))) if (v.name && K[v.name]) put(k, K[v.name]);
for (const [k, v] of Object.entries(R('ExportRecipes'))) if (!all[k] && all[v.resultType]) put(k, all[v.resultType] + ' 설계도');
const era = { Lith: '리스', Meso: '메소', Neo: '네오', Axi: '액시', Requiem: '레퀴엠' };
for (const [k, v] of Object.entries(R('ExportRelics'))) if (/Bronze$/.test(k) && era[v.era]) put(k, `${era[v.era]} ${v.category} 성유물`);
const plain = {}; // 영어 이름 → 한국어 (순환로의 워프레임과 무기)
for (const f of ['Warframes', 'Weapons']) for (const v of Object.values(R('Export' + f))) { const e = E[v.name], k = K[v.name]; if (e && k && e !== k && !/Prime|Wraith|Vandal|Prisma|Kuva|Tenet|Coda|<|\|/.test(e)) plain[clean(e)] = clean(k); }
const mission = {}, faction = {}, planet = {}, act = {}, low = s => s.toLowerCase().replaceAll('_', ' ');
for (const [k, v] of Object.entries(R('ExportMissionTypes'))) if (K[v.name]) { mission[low(k.slice(3))] = K[v.name]; mission[low(E[v.name])] = K[v.name]; }
for (const w of ['Skirmish', 'Volatile', 'Orphix', 'Convoy Defense', 'Hijack', 'Crossfire']) { const k = Object.keys(E).find(k => /\/Missions?\/|Mission|Railjack/.test(k) && E[k].toLowerCase() === w.toLowerCase() && K[k]); if (k) mission[low(w)] = K[k]; else console.log('번역 없음:', w); }
for (const [k, v] of Object.entries(R('ExportFactions'))) if (K[v.name]) { faction[low(k)] = K[v.name]; faction[low(E[v.name])] = K[v.name]; }
for (const v of Object.values(R('ExportRegions'))) if (E[v.systemName] && K[v.systemName]) planet[E[v.systemName].replace(' Proxima', '')] ??= K[v.systemName].replace(' 프록시마', '');
for (const [k, v] of Object.entries(R('ExportNightwave').challenges)) if (K[v.name]) act[k.split('/').pop().toLowerCase()] = [clean(K[v.name]), clean((K[v.description] || '').replace(/\|COUNT\|/g, v.required))];
fs.writeFileSync(path.join(root, 'names.js'), `/* tools/names.mjs가 만든 파일. 원본: ${SRC} (MIT, ${fs.readFileSync(path.join(tmp, 'package', 'LICENSE'), 'utf8').match(/Copyright.*/)[0].trim()}) sha512-${SHA512}. 이름의 권리는 Digital Extremes에 있음. */\nwindow.WF_NAMES=${JSON.stringify({ item, plain, mission, faction, planet, act })};\n`);
fs.rmSync(tmp, { recursive: true });
const f = path.join(root, 'assets.json'), list = JSON.parse(fs.readFileSync(f, 'utf8'));
list['names.js'] = { sha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'names.js'))).digest('hex'), source: 'npm:warframe-public-export-plus@0.6.16 (sha512-' + SHA512 + ')에서 tools/names.mjs로 만듦' };
fs.writeFileSync(f, '{\n' + Object.entries(list).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log('이름', Object.keys(item).length, '도전', Object.keys(act).length);
