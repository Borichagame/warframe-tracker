// 게임사가 공개한 2025년 사용 통계에서 순위만 뽑아 usage.js를 만든다. 원본의 해시가 다르면 멈춘다.
// 사용: node tools/usage.mjs <WarframeUsageData2025.json>
// 원본: https://www.warframe.com/stats 의 Download JSON (https://www-static.warframe.com/repos/WarframeUsageData2025.json, 2026-01-23)
import fs from 'node:fs';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const SHA = '5b69c70660bdb59d7103a4328c94d1062bc089fe0b5eaa7c93408376c9728972', YEAR = 2025;
const root = fileURLToPath(new URL('..', import.meta.url)), stop = t => { console.error(t); process.exit(1); };
const b = fs.readFileSync(process.argv[2]); if (crypto.createHash('sha256').update(b).digest('hex') !== SHA) stop('원본 해시가 다릅니다. 멈춥니다.');
const raw = JSON.parse(b).ALL, box = { window: {} }; for (const f of ['frames', 'gear']) vm.runInNewContext(fs.readFileSync(root + f + '.js', 'utf8'), box);
const n = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), { WF_FRAMES, WF_GEAR } = box.window, MR = 36;
// 통계에서 둘로 나뉜 무기는 더한다
const D = raw.Melee, dark = ['Dark Split-Sword (Dual Swords)', 'Dark Split-Sword (Heavy Blade)']; D['Dark Split-Sword'] = {};
for (const k of dark) { for (const [r, v] of Object.entries(D[k])) D['Dark Split-Sword'][r] = (D['Dark Split-Sword'][r] || 0) + v; delete D[k]; }
const SLOT = [['워프레임', 'Warframe', WF_FRAMES.f.flat()], ...['Primary', 'Secondary', 'Melee'].map((k, i) => [['주무기', '보조무기', '근접'][i], k, WF_GEAR.w.flat().filter(f => f.c === i)])], u = {};
for (const [i, [, k, l]] of SLOT.entries()) {
  const all = Object.entries(raw[k]).filter(([x]) => !['Kitgun', 'Zaw'].includes(x)), our = new Map(l.map(f => [n(f.en), f.en])), at = {};
  for (const r of ['ALL', ...Array(MR + 1).keys()]) at[r] = all.filter(x => x[1][r] > 0).sort((a, b) => b[1][r] - a[1][r]).map(x => x[0]);
  SLOT[i].push(all.length);
  for (const [x, v] of all) { const en = our.get(n(x)); if (en) u[en] = [i, at.ALL.indexOf(x) + 1, +(v.ALL * 100).toPrecision(2), Array.from({ length: MR + 1 }, (_, r) => at[r].indexOf(x) + 1).join(' ')]; }
  console.log(k, l.length, '가운데 자료 없음', l.filter(f => !u[f.en]).length);
}
/* 미션별로 고르기: 통계가 아니라 2026년에 쓰인 공략 글에서 서로 겹친 추천만. 다른 글을 옮긴 글은 그 글과 겹친 것으로 세지 않는다 */
const S = [['Warframe Today', 'https://warframe.today/best-warframe-by-mission/'], ['GameTree', 'https://gametree.me/blog/warframe-tier-list/'], ['CustomTierList', 'https://www.customtierlist.com/blog/warframe-tier-list-best-frames-for-every-mission-type'], ['Of Zen and Computing', 'https://www.ofzenandcomputing.com/best-warframe-tier-list/']];
const m = [['생존', ['Saryn', 'Octavia']], ['방어', ['Saryn', 'Octavia']], ['첩보활동', ['Ivara', 'Loki']], ['구출', ['Loki', 'Ivara']], ['생포', ['Gauss']], ['집정관 사냥', ['Revenant']], ['아이돌론 사냥', ['Volt']], ['강철의 길', ['Saryn', 'Revenant']], ['자원 모으기', ['Nekros', 'Khora', 'Hydroid']]];
for (const x of m.flatMap(x => x[1])) if (!WF_FRAMES.f.some(g => g[0].en === x)) stop('없는 워프레임: ' + x);
fs.writeFileSync(root + 'usage.js', `// tools/usage.mjs가 만든 표. u: [칸, 순위, %, 마스터리 랭크 0~${MR}에서의 순위(0은 기록 없음)]. 원본: 워프레임 공식 ${YEAR}년 통계 (sha256-${SHA})\nwindow.WF_USE=${JSON.stringify({ y: YEAR, c: SLOT.map(x => [x[0], x[3]]), u, m, s: S })};\n`);
