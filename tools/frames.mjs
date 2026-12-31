// 워프레임의 설계도·부품 얻는 곳과 제작 재료 frames.js를 만든다. 원본의 해시가 아래 값과 다르면 멈춘다.
// 사용: node tools/frames.mjs <warframe-public-export-plus-0.6.16.tgz> <warframe-drop-data의 all.json>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const SRC = 'https://registry.npmjs.org/warframe-public-export-plus/-/warframe-public-export-plus-0.6.16.tgz';
const SHA512 = 'p2JQSgFkc+qDLDMcTg8AOhpBVQ+1B1eKdEIlP37GExeDsxXG5FFfy8iNEtuWyHu6YCTYLYiB9T10LB3UQ7Q+zA==';
const DROP = 'https://raw.githubusercontent.com/WFCD/warframe-drop-data/6e95fef8c4aa2f083688d0e3aefa3ea1ffd7b264/data/all.json';
const DROP256 = '8a7379db7cd5b79bbad6d15a342c636580bb1840521da2d28fddf2bec5b0e9fd';
const root = fileURLToPath(new URL('..', import.meta.url)), tgz = path.resolve(process.argv[2]), raw = fs.readFileSync(process.argv[3]);
const sum = (a, b, e) => crypto.createHash(a).update(b).digest(e), stop = t => { console.error(t); process.exit(1); };
if (sum('sha512', fs.readFileSync(tgz), 'base64') !== SHA512 || sum('sha256', raw, 'hex') !== DROP256) stop('원본 해시가 다릅니다. 멈춥니다.');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wfframes-'));
execFileSync('tar', ['-xzf', path.basename(tgz), '-C', path.relative(path.dirname(tgz), tmp).replaceAll('\\', '/')], { cwd: path.dirname(tgz) });
const R = f => JSON.parse(fs.readFileSync(path.join(tmp, 'package', f + '.json'), 'utf8')), E = R('dict.en'), K = R('dict.ko'), J = JSON.parse(raw);
const [W, C, RG, RW, V, KY, X, A, DJ] = ['Warframes', 'Recipes', 'Regions', 'Rewards', 'Vendors', 'Keys', 'Resources', 'Abilities', 'DojoRecipes'].map(f => R('Export' + f));
// 묶음보다 새로운 워프레임은 공식 자료에서 뽑아 둔 official.json으로 채운다. 묶음에 이미 들어왔으면 멈춰서 지우게 한다
const NEW = JSON.parse(fs.readFileSync(new URL('official.json', import.meta.url), 'utf8')), BR = NEW.brysko;
const say = (en, ko) => { const k = 'official/' + en; E[k] = en; K[k] = ko; return k; };
for (const [u, w] of Object.entries(NEW.warframes)) { if (W[u]) stop('묶음에 이미 있음, official.json에서 뺄 것: ' + w.en); W[u] = { name: say(w.en, w.ko), productCategory: 'Suits', variantType: / Prime$/.test(w.en) ? 'VT_PRIME' : 'VT_NORMAL', abilities: [] }; }
for (const [u, r] of Object.entries(NEW.recipes)) C[u] = { ...r, excludeFromMarket: true };
for (const [u, r] of Object.entries(NEW.resources)) X[u] = { name: say(r.en, r.ko), description: say(r.en + ' where', '획득 장소: ' + r.where) };
const R2 = (l => f => l[f])(Object.fromEntries(['ExportWeapons', 'ExportSentinels', 'ExportEnemies', 'ExportSyndicates'].map(f => [f, R(f)])));
const LICENSE = fs.readFileSync(path.join(tmp, 'package', 'LICENSE'), 'utf8').match(/Copyright.*/)[0].trim();
fs.rmSync(tmp, { recursive: true });
const box = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8'), box);
vm.runInNewContext(fs.readFileSync(path.join(root, 'materials.js'), 'utf8'), box);
const SYN = box.window.WF_DATA.syn, MAT = box.window.WF_MAT;
const key = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
const clean = s => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), st = s => s.replace('/StoreItems/', '/'), num = n => n.toLocaleString('en-US'), uniq = l => [...new Set(l)];
const recipe = {}; for (const [k, v] of Object.entries(C)) (recipe[v.resultType] ??= []).push(k);
const PART = [[/Helmet/, 'Neuroptics', '뉴로옵틱스'], [/Chassis/, 'Chassis', '섀시'], [/Systems/, 'Systems', '시스템']];
const SEQ = Object.keys(E).filter(k => /Bard.*Sequencer.*Name/i.test(k)).map(k => K[k])[0];

/* ---------- 드롭표 ---------- */
const MODE = { Survival: '생존', Defense: '방어', Assassination: '암살', Spy: '첩보', Disruption: '교란', Defection: '탈주', Caches: '캐시', Skirmish: '레일잭', Exterminate: '섬멸', 'Mobile Defense': '이동 방어', 'Infested Salvage': '인페스티드 인양', 'Shrine Defense': '신사 방어', Ascension: '상승', "Follie's Hunt": '폴리의 사냥', 'Void Flood': '보이드 홍수', 'Void Cascade': '보이드 범람', 'Void Armageddon': '보이드 대격전', 'Sanctuary Onslaught': '생츄어리 맹습', Interception: '요격', Conclave: '콘클레이브', 'Legacyte Harvest': '레가사이트 수확', Alchemy: '연금술', 'The Perita Rebellion': '페리타 반란', Racket: 'Racket', Mayhem: 'Mayhem', Normal: '순환로' };
const PLANET = { 'Eris Mortem': 'Eris', Sanctuary: '' }, nodes = {};
for (const v of Object.values(RG)) if (E[v.name]) (nodes[E[v.name].toLowerCase()] ??= []).push([E[v.systemName], K[v.systemName], K[v.name], v]);
const lost = new Set();
const place = (pl, nd) => {
  const b = nd.replace(/ \((Extra|Caches|Hard)\)/g, ''), l = nodes[b.toLowerCase()] || [], p = PLANET[pl] ?? pl;
  const hit = l.find(x => x[0] === p) || l.find(x => x[0]?.startsWith(p)) || (l.length === 1 ? l[0] : null);
  if (hit) return [hit[1], hit[2], hit[3]];
  lost.add(pl + '/' + nd); return [K[Object.values(RG).find(x => E[x.systemName] === p)?.systemName] || p, b];
};
const drops = {}, add = (n, ...x) => (drops[n.replace(/^1X /, '')] ??= []).push(x);
for (const [pl, o] of Object.entries(J.missionRewards)) for (const [nd, m] of Object.entries(o)) for (const [rot, l] of Object.entries(Array.isArray(m.rewards) ? { '': m.rewards } : m.rewards)) for (const i of l) add(i.itemName, 'node', m.gameMode, rot, i.chance, pl, nd);
for (const t of J.transientRewards) for (const i of t.rewards) add(i.itemName, 'other', t.objectiveName, i.rotation || '', i.chance);
for (const b of J.blueprintLocations) for (const e of b.enemies) add(b.itemName, 'enemy', e.enemyName, '', e.chance * e.enemyBlueprintDropChance / 100);
const JOB = { cetusBountyRewards: '시터스 의뢰', solarisBountyRewards: '포르투나 의뢰', deimosRewards: '네크랄리스크 의뢰', zarimanRewards: '자리만 의뢰', entratiLabRewards: '카비아 의뢰', hexRewards: '헥스 의뢰' };
for (const [k, t] of Object.entries(JOB)) for (const b of J[k]) for (const [rot, l] of Object.entries(b.rewards)) for (const i of l || []) add(i.itemName, 'job', t, rot, i.chance, b.bountyLevel);
for (const [k, hub] of Object.entries(BR.bounty)) for (const c of BR.chance) add(`Brysko ${k} Blueprint`, 'tau', hub, '', c);
const pct = l => { const a = Math.min(...l), b = Math.max(...l), f = n => +n.toFixed(2); return a === b ? f(a) + '%' : `${f(a)}~${f(b)}%`; };
const BOSS = { Fossa: '자칼', Oro: '베이 헥', War: '레크 크릴', Themisto: '알라드 V', Tethys: '사가스 럭 장군', Titania: '틸 레거', Psamathe: '하이에나 무리', Hades: '앰뷸라스', Exta: '레크 크릴과 캡틴 보어', Merrow: '켈라 드 싸임', Naamah: '랩터', Iliad: '서전트', Magnacidium: '레펜티스', 'The Ropalolyst': '로팔로리스트' };
const nodeText = (pl, nd) => { if (pl === 'Fornax') return '포르낙스 (타우)' + (/ To /.test(nd) ? ' ' + nd.replace(' To ', ' → ').replaceAll('90-Bf', '90-BF') : ''); if (pl === 'Duviri' && /^Endless/.test(nd)) return `두비리 순환로, 보상 ${nd.match(/\d+/)?.[0] ?? '반복'}단계`; if (/Dark Refractory/.test(pl)) { const n = { 'Recall: Hunhullus': '회상: 헌훌루스', 'Recall: Dactolyst': '회상: 닥톨리스트', 'Recall: Vanguard': '회상: 선발대', 'The Guilty': '죄인' }[nd]; return '데이모스' + (n ? ' ' + n : ''); } if (/Legacyte/.test(nd)) return '홀바니아 레가사이트 수확'; const [p, n] = place(pl, nd); return pl === 'Sanctuary' ? (/Elite/.test(nd) ? '엘리트 생츄어리 맹습' : '생츄어리 맹습') : `${p} ${n}`; };
const ODD = {
  'Fomorian Sabotage': ['발로르 포모리안 파괴', '행사 기간에만'], Razorback: ['레이저백 처치', '행사 기간에만'],
  'Granum Void': ['그라넘 보이드 (기본)', ''], 'Extended Granum Void': ['그라넘 보이드 (확장)', ''], 'Nightmare Granum Void': ['그라넘 보이드 (악몽)', ''],
  'Phorid Assassination': ['포리드 암살', '인페스티드 침공이 난 행성에 나타남'], 'The Descendia: Roathe': ['디센디아의 로스', ''],
  'Duviri Murmur Invasion Rewards': ['섬을 엮는 자 미션 (두비리)', ''], 'Exploiter Orb': ['금성 오브 협곡의 익스플로이터 오브', ''], 'Void Fissure Corrupted Enemy': ['보이드 균열의 커럽티드 적', ''],
  'Orokin Storage Container': ['루아의 음악 퍼즐 방', '음판 퍼즐을 풀면 가운데 상자에서 나옴'],
};
const STORM = { Neptune: '해왕성', Pluto: '명왕성', 'Veil Proxima': '베일', Earth: '지구', Venus: '금성', Saturn: '토성' };
// 출처 한 줄: [무엇, 자세히, 확률]
// 장소 묶기: '금성 프록시마 A, 금성 프록시마 B' -> '금성 프록시마 A, B'
const joinAt = l => { const g = new Map(); for (const x of l) { const [, p, n] = x.match(/^(\S+ 프록시마|\S+) ([A-Z].*)$/) || [0, x, '']; (g.get(p) || g.set(p, []).get(p)).push(n); } return [...g].map(([p, n]) => (p + ' ' + n.join(', ')).trim()).join(' / '); };
const spots = l => l.some(x => /^(\S+ 프록시마|\S+) [A-Z]/.test(x)) ? joinAt(l) : l.join(', ');
function dropLines(name, gear) {
  const out = [], g = new Map(), put = (k, head, where, ch, r) => { const x = g.get(k) || g.set(k, { head, where: [], ch: [], rot: [] }).get(k); if (r?.trim()) x.rot.push(r.trim()); if (where) x.where.push(where); x.ch.push(ch); };
  for (const [t, a, rot, ch, b, nd] of drops[name] || []) {
    if (/Steel Path|\(Hard\)/.test(a + nd) || (gear && /Hallowed Flame/.test(a))) continue;
    if (t === 'node') {
      const boss = a === 'Assassination' && BOSS[nd.replace(/ \(.*/, '')], r = rot && !/^-$/.test(rot) && a !== 'Caches' ? ' ' + rot : '';
      if (/\(Extra\)/.test(nd) && (drops[name] || []).some(x => x[5] === nd.replace(' (Extra)', ''))) continue;
      put(a + !!r, boss ? `${boss} 암살` : MODE[a] || (gear ? (soft.add('미션 ' + a + ' ' + b + '/' + nd), a) : stop('모르는 미션 ' + a)), nodeText(b, nd), ch, r);
    } else if (t === 'job') {
      const lv = b.match(/(\d+) - (\d+)/); if (/Plague Star/.test(b)) { put('ps', '플레이그 스타 작전', '행사 기간에만', ch); continue; }
      const nar = /^Caliban/.test(name);
      put(a, nar ? `나르메르 의뢰` : a, `${nar ? a.split(' ')[0] + ' ' : ''}레벨 ${lv[1]}${lv[1] === lv[2] ? ' (강철의 길)' : '~' + lv[2]}`, ch);
    } else if (t === 'tau') put('tau', '포르낙스 의뢰', `${a}, 레벨 ${BR.level} (타우)`, ch);
    else if (/^Void Storm/.test(a)) put('storm', '보이드 폭풍 (레일잭 균열)', STORM[a.match(/\((.*)\)/)[1]] + ' 프록시마', ch);
    else if (/^Nokko/.test(a)) put('nokko', '포르투나 지하 광산 의뢰', '', ch, rot);
    else if (gear && t === 'enemy') { const n = enemyKo[a.toLowerCase()]; if (!n) soft.add('적 ' + a); put('enemy', '적 처치', n || a, ch); }
    else { const o = ODD[a] || (gear ? (soft.add(a), [a, '']) : stop('모르는 곳 ' + a)); put(a, o[0] + (rot && !/Isle|섬을|그라넘/.test(o[0]) ? ` ${rot} 로테이션` : ''), o[1], ch); }
  }
  for (const { head, where, ch, rot } of g.values()) out.push([head + (rot.length ? ` ${uniq(rot).sort().join('·')} 로테이션` : ''), ((l) => gear && head === '적 처치' && l.length > 5 ? `${spots(l.slice(0, 4))} 외 ${l.length - 4}종` : spots(l))(uniq(where)), pct(ch)]);
  return out;
}

/* ---------- 상인, 퀘스트, 연구소 ---------- */
const SHOP = { OtakLastWishManifest: '오탁 (네크랄리스크)', AcrithisKullervoShopManifest: '아크리티스 (두비리)', DuviriMurmurPostEventVendorManifest: '아크리티스 (두비리)', AspirantZorbaVendorManifest: '지망생 조르바 (릴레이)', HunhowVendorManifest: '헌하우', MelicaVendorManifest: '세팔론 멜리카 (자리만)', Temple1999VendorManifest: '플레어 (홀바니아)', NightcapVendorManifest: '나이트캡 (포르투나)', AscensionVendorManifest: '', FiveFatesVendorManifest: '', TriadPityVendorManifest: '' };
const shop = {};
for (const [k, v] of Object.entries(V)) { const n = k.split('/').pop(); if (n in SHOP) for (const i of v.items) if (i.itemPrices?.length) (shop[st(i.storeItem)] ??= []).push([`${i.itemPrices.map(p => `${clean(K[X[p.ItemType].name])} ${num(p.ItemCount)}개`).join(' + ')}로 교환`, SHOP[n], '']); }
const quest = {};
for (const [k, o] of Object.entries(KY)) {
  const ids = uniq(JSON.stringify(o).match(/\/Lotus\/(?:StoreItems\/)?Types\/Recipes\/WarframeRecipes\/\w+/g) || []).map(st), dir = k.split('/').slice(0, -1).join('/');
  const chain = o.chainStages ? o : Object.entries(KY).find(([x, y]) => y.chainStages && x.startsWith(dir + '/'))?.[1];
  if (/GrendelKey/.test(k)) { for (const id of ids) quest[id] = [`‘${K[o.name]}’ 미션 (유로파)`, '로케이터는 아비터즈 오브 헥시스에게서 바이터스 에센스 25개로 교환', '']; continue; }
  if (chain && K[chain.name]) for (const id of ids) quest[id] ??= [`퀘스트 ‘${K[chain.name]}’`, '', ''];
}
for (const u of Object.keys(NEW.recipes)) if (/BryskoBlueprint$/.test(u)) quest[u] = [`퀘스트 ‘${BR.quest}’`, '', ''];
const LAB = n => n === 'Yareli' ? '벤트키드 맞춤 연구소' : n === 'Dagath' ? '다가스 할로우' : '텐노 연구소';
const synOffer = {}; for (const s of SYN) for (const o of s.offers) (synOffer[o[0]] ??= []).push([s, o]);
const JUNCTION = { Neuroptics: '천왕성', Chassis: '해왕성', Systems: '명왕성' };

/* ---------- 재료 ---------- */
const mats = [], matAt = {};
const tidy = t => t.replace(/\s+/g, ' ').replace(/\) (?=(?:의|을|를|에|에서|에게서|내)(?: |$))/g, ')').replace(/^크리스마 토로이드는 /, '')
  .replace(/^시터스 \(지구\)의 어부 하일루크를 통해 (.+?)(?:를|을|나) 해체.*$/, '시터스의 하일루크에게서 $1 해체').replace(/^지구 시터스 하일루크$/, '시터스의 하일루크에게서 물고기 해체')
  .replace(/^포르투나 \(금성\) ?(?:의|내) 비즈니스를 통해서? (.+?)(?:를|나) 분해.*$/, '포르투나의 비즈니스에게서 $1 분해')
  .replace(/^네크랄리스크 \(데이모스\)의 딸을 통해 다음과 같은 .*?: ?(.+)$/, (_, l) => `네크랄리스크의 딸에게서 ${l.trim().split(' ').join(', ')} 해체`)
  .replace(/^네크랄리스크 \(데이모스\)의 딸을 통해 (.+?)(?:를|나) 해체.*$/, '네크랄리스크의 딸에게서 $1 해체')
  .replace(/^금성의 포르투나에 있는 /, '포르투나의 ').replace(/^지구의 시터스에 있는 (?:노인 )?/, '시터스의 ').replace(/^데이모스의 네크랄리스크에 있는 /, '네크랄리스크의 ')
  .replace(/^지구 내 (.+)$/, '$1 (지구)').replace(/^1999 \(홀바니아\)$/, '홀바니아 (1999)').replace('제공품에서 획득', '제공품')
  .replace(/^밤 시간의 아이돌론의 평원 \(지구\)의 봄발리스트 및 루아 및 베일 프록시마의 센티언트.*$/, '밤의 아이돌론의 평원에 나오는 봄발리스트, 루아와 베일 프록시마의 센티언트')
  .replace(/^밤 시간 동안 지구 아이돌론의 평원을 배회하는 아이돌론.*$/, '밤의 아이돌론의 평원에 나오는 아이돌론').replace(/^지구 아이돌론의 평원 \(밤\)$/, '밤의 아이돌론의 평원 (지구)')
  .replace(/^캠비온 퇴적지 \(데이모스\)의 격리 금고 의뢰에서 발견되는 적 네크라메크.*$/, '캠비온 퇴적지 격리 금고 의뢰의 적 네크라메크, 또는 퀘스트 ‘내면의 전쟁’ 뒤 네크랄리스크의 로이드에게서 구매')
  .replace(' 처치 시 보상으로 지급', ' 처치').replace('먹이 먹이기', '먹이 주기').replace(/(처치|완료)하여 획득$/, '$1').replace(/에게 코덱스 스캐너를 사용하여 획득$/, '을 코덱스 스캐너로 스캔')
  .replace(/^섬을 엮는 자 미션 \(두비리\) 도중 속삭임들.*$/, '섬을 엮는 자 미션의 속삭임 (두비리)').replace(/^깜박이는 특수 아이콘.*뮤렉스 함선 \(레일잭\)$/, '깜박이는 아이콘이 뜬 베일 프록시마 노드의 뮤렉스 함선')
  .replace(/^페리타 반란 \(다크 리프랙토리\) 미션/, '다크 리프랙토리 내 페리타 반란 미션').replace('상자 및 적들', '상자와 적들').replace('유닛 및 ', '유닛, 또는 ')
  .replace(/에게서 획득$|에서 습득$/, '').replace(/ 및 /g, ', ');
const matId = id => matAt[id] ??= (() => {
  const v = X[id] || stop('모르는 재료 ' + id), d = clean(K[v.description]), m = d.match(/획득 (?:가능 )?(?:장소|출처)\s*:\s*(.+)$/) || d.match(/([^.]*(?:구매|획득)할 수 있습니다\.?)$/);
  const special = { Forma: '성유물, 침공 보상, 마켓' }[E[v.name]];
  return mats.push([clean(E[v.name]), clean(K[v.name]), key(id), tidy(special || (m ? m[1].trim().replace(/^이 자원은 보이드에서 발견됩니다$/, '보이드').split(/\. |\.$/)[0].replace(/^라줄라이트 토로이드는 /, '').replace(/ 습득 아이템으로도 획득할 수 있습니다$| 획득할 수 있습니다$| 획득 가능$|에서 드롭됩니다$/, x => /습득/.test(x) ? ' 습득' : /드롭/.test(x) ? '' : ' 획득').replace(/설계도를 구매할 수 있습니다$/, '설계도 구매') : /만다코드/.test(K[v.name]) ? '퀘스트 ‘옥타비아의 찬가’' : MAT[clean(E[v.name])]?.[1] || ''))]) - 1;
})();
const isPart = id => /\/WarframeRecipes\//.test(id) || /BardQuestSequencer/.test(id);

/* ---------- 프라임 ---------- */
const ERA = { Lith: '리스', Meso: '메소', Neo: '네오', Axi: '액시', Requiem: '레퀴엠', Vanguard: '선발대' }, dropped = JSON.stringify([J.missionRewards, J.transientRewards, J.cetusBountyRewards, J.solarisBountyRewards, J.deimosRewards, J.keyRewards]);
const relics = {}; for (const r of J.relics) if (r.state === 'Intact' && r.relicName) for (const i of r.rewards) (relics[i.itemName] ??= []).push([r.tier, r.relicName, i.chance]);
const RARE = c => c > 20 ? 0 : c > 5 ? 1 : 2;
function relicLines(name) {
  const l = (relics[name] || relics[name.replace(/ Blueprint$/, '')] || []).map(([t, n, c]) => [(ERA[t] || stop('모르는 성유물 ' + t)) + ' ' + n, RARE(c), dropped.includes(`"${t} ${n} Relic"`) ? 1 : 0]);
  if (!l.length) return [];
  return [[0, l.filter(x => x[2]).map(x => [x[0], x[1]]), l.filter(x => !x[2]).map(x => [x[0], x[1]])]];
}

/* ---------- 묶기 ---------- */
const gap = [], frames = [];
function part(id, frame, kind, result) { // 설계도 하나: {b: 이름, s: 출처, m: 재료, c: 크레딧, t: 초}
  const r = C[id], en = clean(E[W[frame].name]), full = kind ? `${en} ${kind} Blueprint` : `${en} Blueprint`, s = [];
  if (W[frame].variantType === 'VT_NORMAL') {
    if (!kind && !r.excludeFromMarket) s.push([`마켓에서 ${num(r.creditsCost)} 크레딧`, '', '']);
    if (DJ.research[id]) s.push([`클랜 도장 ${LAB(en)}`, `복제 비용 ${num(DJ.research[id].replicatePrice)} 크레딧`, '']);
    if (quest[id]) s.push(quest[id]);
    if (en === 'Chroma' && kind) s.push([`${JUNCTION[kind]} 교차점 과제`, '', '']);
    if (en === 'Vauban' && kind) s.push(['나이트웨이브 크레드 25개로 교환', '크레드 제공품', '']);
    s.push(...dropLines(full));
    for (const [sy, o] of synOffer[full] || synOffer[full.replace(' Blueprint', kind ? '' : ' Blueprint')] || []) {
      const cur = o[4] ? o[4] === 'Stock (Kahl)' ? '스톡' : box.window.WF_DATA.cur[o[4]] || o[4] : '평판';
      const rk = o[3] != null && sy.ranks.find(x => x.r === o[3]);
      s.push([`${sy.ko || sy.en} ${cur} ${num(o[2])}${o[4] ? '개' : ''}`, sy.id === 'simaris' ? '퀘스트를 끝낸 뒤 다시 살 때' : rk && o[3] > 0 ? `${o[3]}등급 ${rk.ko || rk.en} 이상` : '', '', sy.id]);
    }
    if (!(synOffer[full])) s.push(...(shop[id] || []));
    if (!s.length) { // 드롭표에 이름이 없는 암살 미션
      const src = Object.values(RG).find(x => x.rewardManifests.some(m => JSON.stringify(RW[m] || '').includes(id.replace('/Types/', '/StoreItems/Types/'))));
      if (src) s.push([K[src.name], K[src.systemName], pct([src.rewardManifests.flatMap(m => (RW[m] || []).flat()).find(x => st(x.type) === id).probability * 100])]);
    }
  } else s.push(...relicLines(full));
  if (!s.length) gap.push(full);
  const m = r.ingredients.filter(i => !isPart(i.ItemType)).map(i => [matId(i.ItemType), i.ItemCount]);
  return { s, m, c: r.buildPrice, t: r.buildTime };
}
const base = {};
for (const [id, v] of Object.entries(W)) {
  if (v.productCategory !== 'Suits') continue;
  const en = clean(E[v.name]), ko = clean(K[v.name]), rid = recipe[id]?.[0], fam = en.replace(/ (Prime|Umbra)$/, ''), kind = / Prime$/.test(en) ? 'p' : / Umbra$/.test(en) ? 'u' : 'n';
  const f = { en, ko, i: key(id) };
  const ab = Object.values(C).filter(r => r.secretIngredientAction === 'SIA_WARFRAME_ABILITY' && r.secretIngredients?.some(x => x.ItemType === id)).map(r => {
    const a = v.abilities?.find(a => (a.uniqueName || a) === r.resultType) || A[r.resultType]; return a && clean(K[a.name]); }).filter(Boolean);
  if (en === 'Brysko') ab.push(NEW.warframes[id].abilities[BR.helminth]);
  if (kind === 'n') { if (!ab.length) stop('헬민스 능력 없음 ' + en); f.h = ab.join(' 또는 '); }
  if (rid && kind !== 'u') {
    f.b = part(rid, id, '');
    f.p = [];
    for (const g of C[rid].ingredients.filter(i => isPart(i.ItemType))) {
      const q = recipe[g.ItemType]?.[0];
if (!q) stop('모르는 부품 ' + g.ItemType);
      if (/BardQuestSequencer/.test(q)) { const r = C[q], n = K[(X[g.ItemType] || KY[g.ItemType] || {}).name] || SEQ; f.p.push({ s: [quest[rid]], m: r.ingredients.map(i => [matId(i.ItemType), i.ItemCount]), c: r.buildPrice, t: r.buildTime, n }); continue; }
      const k = PART.find(x => x[0].test(q));
      if (en === 'Chroma' && /VOLT/.test(q)) { f.p.push({ ...part(q, Object.keys(W).find(x => E[W[x].name] === 'Volt'), k[1]), n: '볼트 ' + k[2] }); continue; } // 크로마는 다른 워프레임의 부품도 재료로 쓴다
      if (k) { const o = part(q, id, k[1]); o.n = k[2];
        const other = C[q].ingredients.filter(i => isPart(i.ItemType)); if (other.length) o.o = other.map(i => { const y = PART.find(x => x[0].test(i.ItemType)); return clean(K[(Object.values(W).find(w => E[w.name] && i.ItemType.toLowerCase().includes('/' + E[w.name].toLowerCase() + y[0].source.toLowerCase())) || stop('다른 부품 ' + i.ItemType)).name]) + ' ' + y[2]; });
        f.p.push(o); continue; }
      if (!/Anim(a|us)/.test(q)) stop('모르는 부품 ' + en + ' ' + q + ' ' + g.ItemType);
      // 이쿼녹스는 낮·밤 두 벌
      const side = /Anima/.test(q) ? '애니마' : '애니머스', sen = /Anima/.test(q) ? 'Anima' : 'Animus';
      f.half = 1;
      const mk = (qq, n) => { const r = C[qq], src = Object.entries(RG).find(([, x]) => x.rewardManifests.some(m => JSON.stringify(RW[m] || '').includes(qq.replace('/Types/', '/StoreItems/Types/')))) , pr = src && src[1].rewardManifests.flatMap(m => RW[m].flat()).find(x => st(x.type) === qq)?.probability;
        const s = kind === 'p' ? [] : src ? [[`${BOSS[E[src[1].name]]} 암살`, `${K[src[1].systemName]} ${K[src[1].name]}`, pct([pr * 100])]] : []; if (!s.length) gap.push(qq);
        return { s, m: r.ingredients.filter(i => !isPart(i.ItemType)).map(i => [matId(i.ItemType), i.ItemCount]), c: r.buildPrice, t: r.buildTime, n }; };
      for (const i of C[q].ingredients.filter(i => isPart(i.ItemType))) { const qq = recipe[i.ItemType][0]; f.p.push(mk(qq, side + ' ' + PART.find(x => x[0].test(qq))[2])); }
      f.p.push(mk(q, side));
    }
    const ord = n => n.startsWith('볼트') || n.startsWith('애니머스') ? 10 : 0, od2 = n => ['뉴로옵틱스', '섀시', '시스템'].findIndex(x => n.endsWith(x)); f.p.sort((a, b) => ord(a.n) - ord(b.n) || (od2(a.n) + 4) % 4 - (od2(b.n) + 4) % 4);
  } else if (kind === 'u') f.q = '퀘스트 ‘희생’을 끝내면 완성된 채로 받음'; else f.q = '파운더 전용이라 지금은 얻을 수 없음';
  (base[fam] ??= {})[kind] = f;
}
for (const [k, v] of Object.entries(base)) { if (!v.n) stop('기본형 없음 ' + k); frames.push([v.n, ...(v.p ? [v.p] : []), ...(v.u ? [v.u] : [])]); }
frames.sort((a, b) => a[0].ko.localeCompare(b[0].ko, 'ko'));
if (gap.length) console.log('출처를 못 찾음:', gap.join(', ')); if (lost.size) console.log('지도에 없는 곳을 쓴 수', lost.size);
const out = `/* tools/frames.mjs가 만든 파일. 원본: ${SRC} (MIT, ${LICENSE}) sha512-${SHA512}, ${DROP} (MIT, WFCD) sha256-${DROP256}, tools/official.json. 이름의 권리는 Digital Extremes에 있음. */\nwindow.WF_FRAMES=${JSON.stringify({ f: frames, m: mats })};\n`, frameLen = mats.length;
fs.writeFileSync(path.join(root, 'frames.js'), out);

/* ---------- 무기와 동반자 (gear.js) ---------- */
const frameMats = mats.splice(0); for (const k of Object.keys(matAt)) delete matAt[k];
const G = R2('ExportWeapons'), ST = R2('ExportSentinels'), soft = new Set();
for (const [u, w] of Object.entries(NEW.weapons)) { if (G[u]) stop('묶음에 이미 있음: ' + w.en); G[u] = { name: say(w.en, w.ko), productCategory: w.cat, masteryReq: w.mr, variantType: / Prime$/.test(w.en) ? 'VT_PRIME' : 'VT_NORMAL', excludeFromMarket: true, totalDamage: 1 }; }
for (const [u, r] of Object.entries(NEW.parts)) X[u] = { name: say(r.en, r.ko) };
const nameOf = id => (G[id] || ST[id] || X[id] || W[id])?.name, enOf = id => clean(E[nameOf(id)]), koOf = id => clean(K[nameOf(id)]);
const EVENT = /^(DeimosHalloween|DuviriMurmurInvasion|EntratiEvent|FortunaValentines|JadeShadowsEvent|MechSurvival|RoadToTauEvent|ScarletSpear|WaterFight|TriadEvent)/;
const SHOP2 = { OtakLastWish: '오탁 (네크랄리스크)', AcrithisKullervoShop: '아크리티스 (두비리)', DuviriMurmurPostEvent: '아크리티스 (두비리)', AspirantZorba: '지망생 조르바 (릴레이)', Hunhow: '헌하우', Melica: '세팔론 멜리카 (자리만)', PerrinSequenceWeapon: '에르고 글래스트 (릴레이)', Temple1999: '플레어 (홀바니아)', Nightcap: '나이트캡 (포르투나)', InfestedLichWeapon: '엘레노어 (홀바니아)', ArchimedeanVoidEclipse: '욘타 (자리만)' };
const shop2 = {}, evt = {};
for (const [k, v] of Object.entries(V)) {
  const n = k.split('/').pop().replace(/(Vendor)?Manifest$/, ''); if (/^Chipper|^RadioLegionIntermission(?!16)/.test(n)) continue;
  for (const i of v.items) if (i.itemPrices?.length && i.itemPrices.every(p => X[p.ItemType])) {
    const nw = /^RadioLegion/.test(n), t = i.itemPrices.map(p => `${nw ? '나이트웨이브 크레드' : clean(K[X[p.ItemType].name])} ${num(p.ItemCount)}개`).join(' + ') + '로 교환';
    if (EVENT.test(n)) (evt[st(i.storeItem)] ??= []).push([t, '행사 기간에만', '']); else (shop2[st(i.storeItem)] ??= []).push([t, nw ? '크레드 제공품, 돌아가며 나옴' : SHOP2[n] || '', '']);
  }
}
const quest2 = {};
for (const [k, o] of Object.entries(KY)) if (o.chainStages && K[o.name]) { const dir = k.split('/').slice(0, -1).join('/'); for (const [x, y] of Object.entries(KY)) if (x === k || (!y.chainStages && x.startsWith(dir + '/') && dir.split('/').length > 5)) for (const id of JSON.stringify(y).match(/\/Lotus\/(?:StoreItems\/)?(?:Types\/Recipes|Weapons|Types\/Sentinels)\/[\w/]+/g) || []) quest2[st(id)] ??= [`퀘스트 ‘${clean(K[o.name])}’`, '', '']; }
const labOf = (id, r) => { const s = JSON.stringify([r?.ingredients, DJ.research[id]?.ingredients]); return /ChemComponent|ChemFragment/.test(s) ? '화학 연구소' : /EnergyComponent|EnergyFragment/.test(s) ? '에너지 연구소' : /BioComponent|BioFragment/.test(s) ? '생물 연구소' : '연구소'; };
const synLines = names => { const out = []; for (const [sy, o] of names.flatMap(n => synOffer[n] || [])) { const cur = o[4] ? o[4] === 'Stock (Kahl)' ? '스톡' : box.window.WF_DATA.cur[o[4]] || o[4] : '평판', rk = o[3] != null && sy.ranks.find(x => x.r === o[3]); out.push([`${sy.ko || sy.en} ${cur} ${num(o[2])}${o[4] ? '개' : ''}`, rk && o[3] > 0 ? `${o[3]}등급 ${rk.ko || rk.en} 이상` : '', '', sy.id]); } return out; };
const enemyKo = {}; for (const v of Object.values(R2('ExportEnemies').avatars || R2('ExportEnemies'))) if (v?.name && E[v.name] && K[v.name]) enemyKo[clean(E[v.name]).toLowerCase()] = clean(K[v.name]);
const evts = k => { const l = evt[k] || []; return l.length < 2 ? l : [['행사 상점', uniq(l.map(x => x[0].replace(/ [\d,]+개로 교환$/, ''))).join(', ') + ' 중 그 행사의 재화로 교환', '']]; };
const looks = names => names.flatMap(n => dropLines(n, 1));
const bpName = n => [n + ' Blueprint'], relicOr = n => relicLines(n + ' Blueprint');
const uniqS = l => { const seen = new Set(), bySyn = l.filter(x => x[3]).map(x => x[0]); return l.filter(x => !(/로 교환$/.test(x[0]) && bySyn.some(b => b.endsWith(x[0].replace('로 교환', ''))))).filter(x => { const k = JSON.stringify(x); return !seen.has(k) && seen.add(k); }); };
const fav = {}; for (const v of Object.values(R2('ExportSyndicates'))) for (const f of v.favours || []) if (K[v.name]) fav[st(f.storeItem)] ??= [`${clean(K[v.name])} 평판 ${num(f.standingCost)}`, '', ''];
// 자료에 얻는 곳이 없어 따로 확인한 것
const BARO = ["바로 키'티어", '릴레이에 올 때 물건에 있으면 두캇과 크레딧으로 구매', ''], FOUND = {
  'Machete Wraith': BARO, 'Viper Wraith': BARO, 'Supra Vandal': BARO, 'Glaxion Vandal': BARO, 'Vulkar Wraith': BARO,
  Zylok: ['지난 행사 보상', '지금은 얻을 수 없음', ''], Mausolon: ['네크라메크(보이드리그, 본위도우)를 만들면 딸려 옴', '', ''], Skiajati: ['퀘스트 ‘희생’', '', ''],
  'Skana Prime': ['파운더 전용', '지금은 얻을 수 없음', ''], 'Lato Prime': ['파운더 전용', '지금은 얻을 수 없음', ''],
  ...Object.fromEntries(['Dex Furis', 'Dex Sybaris', 'Dex Dakra', 'Dex Nikana'].map(n => [n, ['워프레임 기념일 선물', '행사 기간에만', '']])), Cinta: ['두비리의 수수께끼 퍼즐 보상', '', ''],
};
const PARTY = /\/Mechs\/|\/WeaponParts\/|\/SentinelRecipes\/|\/ArchwingRecipes\//;
const INVADE = /^(Karak Wraith|Latron Wraith|Strun Wraith|Twin Vipers Wraith|Dera Vandal|Snipetron Vandal|Sheev)\b/;
const noSrc = [];
function gear(id, v, cat) {
  const en = clean(E[v.name]), rid = (recipe[id] || []).find(r => !C[r].ingredients.some(i => i.ItemType === id)) , r = C[rid], prime = / Prime$/.test(en) && relicOr(en).length, o = { en, ko: clean(K[v.name]), i: key(id) };
  if (v.masteryReq) o.r = v.masteryReq;
  let whole = [];
  if (!v.excludeFromMarket && v.creditsCost > 1 && !prime) whole.push([`마켓에서 완제품 ${num(v.creditsCost)} 크레딧`, '', '']);
  whole.push(...synLines([en]), ...(shop2[id] || []), ...looks([en]), ...(quest2[id] ? [quest2[id]] : []));
  if (/^Kuva /.test(en)) whole.push(['쿠바 리치 처치', '리치가 들고 있던 무기를 받음', '']);
  if (/^Tenet /.test(en) && !whole.length && !shop2[rid]) whole.push(['파보스의 자매 처치', '자매가 들고 있던 무기를 받음', '']);
  if (/^(Prisma|Mara) /.test(en) && !whole.length) whole.push(["바로 키'티어", '릴레이에 올 때 물건에 있으면 두캇과 크레딧으로 구매', '']);
  const owner = Object.values(ST).filter(s => s.defaultWeapon === id).map(s => clean(K[s.name])); if (owner.length) whole.push([`${uniq(owner).join(', ')}에 딸려 옴`, '', '']);
  if (r && !(whole.length && !r.ingredients.length)) {
    const s = [];
    if (!r.excludeFromMarket && r.creditsCost) s.push([`마켓에서 ${num(r.creditsCost)} 크레딧`, '', '']);
    if (DJ.research[rid]) s.push([`클랜 도장 ${labOf(rid, r)}`, `복제 비용 ${num(DJ.research[rid].replicatePrice)} 크레딧`, '']);
    if (quest2[rid]) s.push(quest2[rid]);
    s.push(...(prime ? relicOr(en) : []), ...looks(bpName(en)), ...synLines(bpName(en)), ...(shop2[rid] || []));
    if (INVADE.test(en)) s.push(['침공 보상', '', '']);
    if (!s.length) s.push(...whole.splice(0));
    if (!s.length) s.push(...(evt[rid] ? evts(rid) : evts(id)));
    const parts = r.ingredients.filter(i => PARTY.test(i.ItemType) && !G[i.ItemType]), arms = {};
    for (const i of r.ingredients) if (G[i.ItemType]) arms[enOf(i.ItemType)] = (arms[enOf(i.ItemType)] || 0) + i.ItemCount;
    o.b = { s: uniqS(s), m: r.ingredients.filter(i => !parts.includes(i) && !G[i.ItemType]).map(i => [matId(i.ItemType), i.ItemCount]), c: r.buildPrice, t: r.buildTime };
    if (Object.keys(arms).length) o.a = Object.entries(arms);
    o.p = parts.map(i => {
      const pn = enOf(i.ItemType), q = recipe[i.ItemType]?.[0], pr = C[q], x = { s: [], n: koOf(i.ItemType).replace(o.ko + ' ', '') };
      if (i.ItemCount > 1) x.q = i.ItemCount;
      if (DJ.research[q]) x.s.push([`클랜 도장 ${labOf(q, pr)}`, `복제 비용 ${num(DJ.research[q].replicatePrice)} 크레딧`, '']);
      for (const y of [q, i.ItemType]) if (y) { if (quest2[y]) x.s.push(quest2[y]); x.s.push(...(shop2[y] || [])); }
      x.s.push(...relicLines(pn + ' Blueprint'), ...looks(pr ? bpName(pn) : [pn]), ...synLines([pn, ...bpName(pn)]));
      if (!x.s.length && pr && !pr.excludeFromMarket && pr.creditsCost) x.s.push([`마켓에서 ${num(pr.creditsCost)} 크레딧`, '', '']);
      if (INVADE.test(en)) x.s.push(['침공 보상', '', '']);
      if (!x.s.length) x.s.push(...(evt[q] ? evts(q) : evts(i.ItemType)));
      if (!x.s.length) { const y = fav[q] || quest2[rid] || (FOUND[en] ?? null); if (y) x.s.push(y); else if (en === 'Keratinos') x.s.push(...synLines(['Keratinos Blade Blueprint'])); }
      x.s = uniqS(x.s); if (!x.s.length) noSrc.push(pn);
      if (pr) Object.assign(x, { m: pr.ingredients.map(i => [matId(i.ItemType), i.ItemCount]), c: pr.buildPrice, t: pr.buildTime });
      return x;
    });
    if (!o.p.length) delete o.p;
    if (!o.b.s.length && (fav[rid] || FOUND[en])) o.b.s.push(fav[rid] || FOUND[en]);
    if (!o.b.s.length) noSrc.push(en + ' 설계도');
  } else if (!whole.length && r) whole.push(...(shop2[rid] || []), ...evts(rid));
  if (!whole.length && !o.b) whole.push(...evts(id));
  if (!whole.length && !o.b && v.platinumCost && !v.excludeFromMarket) whole.push([`마켓에서 플래티넘 ${num(v.platinumCost)}`, '', '']);
  if (!whole.length && !o.b && FOUND[en]) whole.push(FOUND[en]);
  if (whole.length) o.s = uniqS(whole); else if (!o.b) noSrc.push(en);
  return o;
}
const TYPE = { LongGuns: 0, Pistols: 1, Melee: 2, SpaceGuns: 3, SpaceMelee: 3, SentinelWeapons: 4, DrifterMelee: 2 }, arms = new Map();
for (const [id, v] of Object.entries(G).sort((a, b) => (a[1].productCategory === 'DrifterMelee') - (b[1].productCategory === 'DrifterMelee'))) {
  if (!(v.productCategory in TYPE) || v.partType || !E[v.name] || v.totalDamage === undefined) continue;
  const en = clean(E[v.name]); if (arms.has(en) || / \(Melee\)$/.test(en)) continue;
  const o = gear(id, v); o.c = TYPE[v.productCategory]; arms.set(en, o);
}
const VAR = [/ (Prime|Vandal|Wraith)$/, /^(Prisma|Mara|Kuva|Tenet|Dex|Vaykor|Telos|Secura|Synoid|Sancti|Rakta|Carmine|Ceti|Coda) /, /^MK1-/];
const group = m => { const fam = new Map(); for (const [en, o] of m) { let b = en; for (const rx of VAR) if (rx.test(b) && m.has(b.replace(rx, ''))) { b = b.replace(rx, ''); break; } (fam.get(b) || fam.set(b, []).get(b)).push(o); } return [...fam].map(([b, l]) => l.sort((x, y) => (y.en === b) - (x.en === b) || / Prime$/.test(y.en) - / Prime$/.test(x.en))).sort((a, b) => a[0].ko.localeCompare(b[0].ko, 'ko')); };

// 동반자. 펫의 얻는 방법은 공식 안내(https://www.warframe.com/ko/news/companions-guide)를 간추린 것
const pets = new Map(), pet = (id, c, x) => { const en = enOf(id); if (!pets.has(en)) pets.set(en, { en, ko: koOf(id), i: key(id), ...x, c }); };
for (const [id, v] of Object.entries(ST)) if (v.productCategory === 'Sentinels') { const o = gear(id, { ...v, creditsCost: 0 }); o.c = 0; pets.set(o.en, o); }
const mat1 = (rx, n) => [matId(Object.keys(X).find(k => rx.test(k)) || stop('재료 없음 ' + rx)), n], CORE = '인큐베이터 파워 코어 1개 필요. 설계도는 마켓';
const sent = Object.entries(ST).filter(([, v]) => v.productCategory === 'KubrowPets');
for (const [id] of sent) {
  if (/Charger/.test(id)) pet(id, 1, { s: [['쿠브로 알을 부화시킬 때 ‘낭종 흡수’ 선택', '다 자란 헬민스 낭종이 있는 워프레임이 필요하고, 낭종은 7일 동안 자람', '']] });
  else if (/KubrowPet\//.test(id)) pet(id, 1, { s: [['쿠브로 알 부화', '지구 숲의 야생 쿠브로 굴을 부수면 나옴. 품종은 무작위', ''], ['인큐베이터', '퀘스트 ‘쿠브로의 울음소리’ 보상. ' + CORE, '']] });
  else if (/VampireCatbrow/.test(id)) pet(id, 1, { s: [['바스카 카밧에게 감염된 카밧의 각인 두 개로 배양', '밤의 에이돌론 평원에 카밧을 데려가 바스카 카밧에게 감염시키고 각인을 만듦. 두 번 반복', ''], ['인큐베이터', '카밧 인큐베이터 업그레이드와 ' + CORE, '']] });
  else if (/CatbrowPet\//.test(id)) pet(id, 1, { s: [['카밧 유전자 코드로 배양', '데이모스 오로킨 폐함선(Horend, Phlegyas, Formido)의 야생 카밧을 스캔. 품종은 무작위', ''], ['카밧 인큐베이터 업그레이드', '클랜 도장 텐노 연구소 또는 히에카 마스터 처치', ''], ['인큐베이터', CORE, '']] });
  else { const vu = /Vulpine|Horned|Armored/.test(id), n = vu ? '불파파일라' : '프레데사이트'; pet(id, 2, { s: [[`캠비온 퇴적지에서 약해진 ${n} 구조`, `퀘스트 ‘데이모스의 심장’을 끝낸 뒤 ${n} 에코 루어로 추적`, ''], ['네크랄리스크의 아들에게서 회복', '항원과 돌연변이원을 하나씩 제작해 두어야 함', ''], ...synLines([(vu ? 'Vulpaphyla' : 'Predasite') + ' Echo-Lure']).map(x => [`${n} 에코 루어: ${x[0]}`, ...x.slice(1)])] }); }
}
const head = (rx, c, s, note) => { for (const id of uniq(Object.keys({ ...X, ...G }).filter(k => rx.test(k)))) { const q = recipe[id]?.[0], r = C[q], en = enOf(id); pet(id, c, { b: { s: [...synLines([en + ' Blueprint']), ...s], m: r.ingredients.map(i => [matId(i.ItemType), i.ItemCount]), c: r.buildPrice, t: r.buildTime }, z: note }); } };
head(/\/MoaPetHead\w+$/, 3, [], '조립할 때 코어, 자이로, 브라켓도 하나씩 필요합니다. 모두 포르투나의 렉스가 팝니다.');
head(/\/ZanukaPetPartHead[A-C]$/, 3, [['파보스의 자매 처치', '완성된 하운드 하나와 무작위 부품 설계도를 받음', '']], '조립할 때 코어, 브라켓, 스태빌라이저도 하나씩 필요합니다.');
// 조합 무기. 부품 하나하나를 담는다. [무기, 부품, 조립하는 곳과 함께 필요한 부품]
const AMP = `앰프는 프리즘, 스캐폴드, 브레이스를 하나씩 모아 시터스의 온코나 포르투나의 리틀 덕에게서 조립합니다.`, ZAW = '조우는 스트라이크, 그립, 링크를 하나씩 모아 시터스의 호크에게서 조립합니다.', KIT = '키트건은 챔버, 그립, 로더를 하나씩 모아 조립합니다. 그립에 따라 주무기나 보조무기가 됩니다.';
const MODP = { LWPT_AMP_OCULUS: [0, 0, AMP], LWPT_AMP_CORE: [0, 1, AMP], LWPT_AMP_BRACE: [0, 2, AMP], LWPT_BLADE: [1, 3, ZAW], LWPT_HILT: [1, 4, ZAW], LWPT_HILT_WEIGHT: [1, 5, ZAW], LWPT_GUN_BARREL: [2, 6, KIT], LWPT_GUN_PRIMARY_HANDLE: [2, 7, KIT], LWPT_GUN_SECONDARY_HANDLE: [2, 8, KIT], LWPT_GUN_CLIP: [2, 9, KIT] };
const mods = new Map(), rankOf = o => Math.max(-1, ...(synOffer[o.en + ' Blueprint'] || []).map(([, x]) => (x[3] ?? 0) * 1e6 + x[2]));
for (const [id, v] of Object.entries(G)) {
  if (!MODP[v.partType] || /PvPVariant/.test(id) || !E[v.name]) continue;
  const [c, k, z] = MODP[v.partType], o = gear(id, { ...v, creditsCost: 0, platinumCost: 0 });
  if (mods.has(o.en) || arms.has(o.en) || pets.has(o.en)) stop('이름 겹침 ' + o.en);
  if (/^Mote /.test(o.en)) { o.s = [['퀼의 온코를 처음 만나면 받음', '퀘스트 ‘내면의 전쟁’을 끝낸 뒤 시터스. 세 부품이 조립된 모트 앰프로 받음', '', 'quills']]; noSrc.splice(noSrc.indexOf(o.en), 1); }
  if (/^Plague /.test(o.en)) o.b.s = o.b.s.map(([a]) => [a, '플레이그 스타 행사 기간에만', '']);
  if (o.b) o.b.s = o.b.s.filter(x => !/^콘클레이브/.test(x[0])); // 콘클레이브 전용 부품(PvPVariant)일 수 있어 뺀다
  mods.set(o.en, Object.assign(o, { c, k, z }));
}
{ const o = arms.get('Sirocco') || gear(...Object.entries(G).find(([, v]) => E[v.name] === 'Sirocco')); mods.set(o.en, Object.assign(o, { c: 0, k: 10 })); }
const ml = [...mods.values()].sort((a, b) => a.k - b.k || rankOf(a) - rankOf(b) || a.ko.localeCompare(b.ko, 'ko')).map(o => [o]);
const wl = group(arms), cl = group(pets), used = {};
for (const o of arms.values()) for (const [en, n] of o.a || []) (used[en] ??= []).push([o.en, n]);
for (const o of arms.values()) if (used[o.en]) o.u = used[o.en];
console.log('무기', arms.size, '묶음', wl.length, '동반자', pets.size, '묶음', cl.length, '조합 부품', ml.length, '재료', mats.length, '\n출처 없음', noSrc.length, noSrc.join(', '), '\n모르는 곳', [...soft].join(', '));
const gOut = `/* tools/frames.mjs가 만든 파일. 원본은 frames.js와 같음. 이름의 권리는 Digital Extremes에 있음. */\nwindow.WF_GEAR=${JSON.stringify({ w: wl, c: cl, p: ml, m: mats })};\n`;
fs.writeFileSync(path.join(root, 'gear.js'), gOut);
const f = path.join(root, 'assets.json'), list = JSON.parse(fs.readFileSync(f, 'utf8'));
list['gear.js'] = list['frames.js'] = { source: `npm:warframe-public-export-plus@0.6.16 (sha512-${SHA512})와 ${DROP} (sha256-${DROP256}), 게임사 공식 자료(tools/official.json에 주소와 해시)에서 tools/frames.mjs로 만듦` };
for (const [k, t] of [['frames.js', out], ['gear.js', gOut]]) list[k] = { sha256: sum('sha256', t, 'hex'), ...list[k] };
fs.writeFileSync(f, '{\n' + Object.entries(list).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log('워프레임', frames.length, '재료', frameLen, '크기', out.length, gOut.length);
/* ---------- 상세 정보(info.mjs)가 쓸 드롭 위치. 셋째 인자로 준 파일에 남긴다 ---------- */
if (process.argv[4]) {
  const was = soft.size, where = {};
  for (const n of Object.keys(drops)) { const l = dropLines(n, 1); if (l.length) where[n] = l; }
  for (const n of Object.keys(relics)) { const l = relicLines(n); if (l.length) where[n] = [...(where[n] || []), ...l]; }
  for (const m of J.modLocations) { // 모드는 어느 적에게서 몇 %인지
    const l = m.enemies.map(e => [enemyKo[e.enemyName.toLowerCase()] || e.enemyName, e.chance * e.enemyModDropChance / 100]).sort((a, b) => b[1] - a[1]), by = new Map(); for (const [n, c] of l) if (!by.has(n)) by.set(n, c);
    (where[m.modName] ??= []).unshift(['적 처치', '', '', [...by].slice(0, 8).map(([n, c]) => [n, +c.toFixed(c < .1 ? 3 : 2)]), Math.max(0, by.size - 8)]);
  }
  for (const i of J.sortieRewards) (where[i.itemName] ??= []).push(['출격 보상', '', +i.chance.toFixed(2) + '%']);
  for (const r of J.resourceByAvatar) for (const i of r.items) { if (i.chance == null) continue; const w = where[i.item] ??= []; let x = w.find(x => x[0] === '적 처치' && x[3]); if (!x) w.push(x = ['적 처치', '', '', [], 0]); const n = enemyKo[r.source.toLowerCase()] || r.source; if (!x[3].some(e => e[0] === n)) x[3].push([n, +i.chance.toFixed(2)]); }
  for (const l of Object.values(where)) for (const x of l) if (x[3] && x[3].length > 8) { x[3].sort((a, b) => b[1] - a[1]); x[4] += x[3].length - 8; x[3].length = 8; }
  fs.writeFileSync(process.argv[4], JSON.stringify(where)); console.log('드롭 위치', Object.keys(where).length, '새로 모르는 곳', [...soft].slice(was).join(', '));
}
