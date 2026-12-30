// 의뢰 이름과 보상표 bounty.js를 만든다. 원본 묶음의 sha512가 아래 값과 다르면 멈춘다. names.js를 먼저 만들어 둔다.
// 사용: node tools/bounty.mjs <warframe-public-export-plus-0.6.16.tgz>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const SRC = 'https://registry.npmjs.org/warframe-public-export-plus/-/warframe-public-export-plus-0.6.16.tgz';
const SHA512 = 'p2JQSgFkc+qDLDMcTg8AOhpBVQ+1B1eKdEIlP37GExeDsxXG5FFfy8iNEtuWyHu6YCTYLYiB9T10LB3UQ7Q+zA==';
const root = fileURLToPath(new URL('..', import.meta.url)), tgz = path.resolve(process.argv[2]);
if (crypto.createHash('sha512').update(fs.readFileSync(tgz)).digest('base64') !== SHA512) { console.error('원본 해시가 다릅니다. 멈춥니다.'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wfbounty-'));
execFileSync('tar', ['-xzf', path.basename(tgz), '-C', path.relative(path.dirname(tgz), tmp).replaceAll('\\', '/')], { cwd: path.dirname(tgz) });
const R = f => JSON.parse(fs.readFileSync(path.join(tmp, 'package', f + '.json'), 'utf8')), E = R('dict.en'), K = R('dict.ko');
const key = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
const box = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'names.js'), 'utf8'), box);
const names = box.window.WF_NAMES.item, rewards = R('ExportRewards'), endo = R('ExportFusionBundles'), cash = R('ExportCreditBundles'), miss = new Set();
const jobs = {}, items = [], at = {}, tables = {};
for (const v of Object.values(R('ExportBounties'))) if (E[v.name] && K[v.name]) jobs[E[v.name].toLowerCase()] = K[v.name];
// 보상 하나: [이름, 그림 열쇠, 적은 수, 많은 수]. 엔도와 크레딧은 묶음 대신 실제 양으로 적는다
for (const [k, stages] of Object.entries(rewards)) {
  const m = /^\/Lotus\/Types\/Game\/MissionDecks\/(?:(?:Eidolon|Venus|Zariman)JobMissionRewards|EntratiLabJobMissionReward|DeimosMissionRewards|1999MissionRewards(?=\/Tier))\/\w+$/.exec(k); if (!m) continue;
  const got = new Map();
  for (const r of stages.flat()) {
    const id = r.type.replace('/StoreItems/', '/'), alt = [id, r.type].find(x => endo[x] || cash[x]);
    let name = names[key(id)] || names[key(r.type)], pic = key(id), n = r.itemCount;
    if (alt && endo[alt]) { name = '엔도'; pic = 'endo'; n *= endo[alt].fusionPoints; }
    else if (alt && cash[alt]) { name = '크레딧'; pic = 'credits'; n *= cash[alt].credits; }
    if (!name) { miss.add(r.type); continue; }
    const g = got.get(name) || got.set(name, [pic, n, n]).get(name); g[1] = Math.min(g[1], n); g[2] = Math.max(g[2], n);
  }
  tables[k.split('/').slice(-2).join('/')] = [...got].map(([name, [pic, lo, hi]]) => { const i = at[name + pic] ??= items.push([name, pic]) - 1; return hi === 1 ? i : lo === hi ? [i, lo] : [i, lo, hi]; });
}
if (miss.size) console.log('이름이 없어 뺀 보상:', [...miss].join(' '));
const out = `/* tools/bounty.mjs가 만든 파일. 원본: ${SRC} (MIT, ${fs.readFileSync(path.join(tmp, 'package', 'LICENSE'), 'utf8').match(/Copyright.*/)[0].trim()}) sha512-${SHA512}. 이름의 권리는 Digital Extremes에 있음. */\nwindow.WF_BOUNTY=${JSON.stringify({ jobs, items, tables })};\n`;
fs.rmSync(tmp, { recursive: true });
fs.writeFileSync(path.join(root, 'bounty.js'), out);
const f = path.join(root, 'assets.json'), list = JSON.parse(fs.readFileSync(f, 'utf8'));
list['bounty.js'] = { sha256: crypto.createHash('sha256').update(out).digest('hex'), source: 'npm:warframe-public-export-plus@0.6.16 (sha512-' + SHA512 + ')에서 tools/bounty.mjs로 만듦' };
fs.writeFileSync(f, '{\n' + Object.entries(list).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log('의뢰', Object.keys(jobs).length, '보상표', Object.keys(tables).length, '물건', items.length, '크기', out.length);
