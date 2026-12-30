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
const MODE = { Survival: '생존', Defense: '방어', Assassination: '암살', Spy: '첩보', Disruption: '교란', Defection: '탈주', Caches: '캐시', Skirmish: '레일잭', Exterminate: '섬멸', 'Mobile Defense': '이동 방어', 'Infested Salvage': '인페스티드 인양', 'Shrine Defense': '신사 방어', Ascension: '상승', "Follie's Hunt": '폴리의 사냥', 'Void Flood': '보이드 홍수', 'Void Cascade': '보이드 범람', 'Void Armageddon': '보이드 대격전', 'Sanctuary Onslaught': '생츄어리 맹습', Interception: '요격' };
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
const nodeText = (pl, nd) => { const [p, n] = place(pl, nd); return pl === 'Sanctuary' ? '' : `${p} ${n}`; };
const ODD = {
  'Granum Void': ['그라넘 보이드 (기본)', ''], 'Extended Granum Void': ['그라넘 보이드 (확장)', ''], 'Nightmare Granum Void': ['그라넘 보이드 (악몽)', ''],
  'Phorid Assassination': ['포리드 암살', '인페스티드 침공이 난 행성에 나타남'], 'The Descendia: Roathe': ['디센디아의 로스', ''],
  'Duviri Murmur Invasion Rewards': ['섬을 엮는 자 미션 (두비리)', ''], 'Exploiter Orb': ['금성 오브 협곡의 익스플로이터 오브', ''], 'Void Fissure Corrupted Enemy': ['보이드 균열의 커럽티드 적', ''],
  'Orokin Storage Container': ['루아의 음악 퍼즐 방', '음판 퍼즐을 풀면 가운데 상자에서 나옴'],
};
const STORM = { Neptune: '해왕성', Pluto: '명왕성', 'Veil Proxima': '베일', Earth: '지구', Venus: '금성', Saturn: '토성' };
// 출처 한 줄: [무엇, 자세히, 확률]
function dropLines(name) {
  const out = [], g = new Map(), put = (k, head, where, ch, r) => { const x = g.get(k) || g.set(k, { head, where: [], ch: [], rot: [] }).get(k); if (r?.trim()) x.rot.push(r.trim()); if (where) x.where.push(where); x.ch.push(ch); };
  for (const [t, a, rot, ch, b, nd] of drops[name] || []) {
    if (/Steel Path|\(Hard\)/.test(a + nd)) continue;
    if (t === 'node') {
      const boss = a === 'Assassination' && BOSS[nd.replace(/ \(.*/, '')], r = rot && !/^-$/.test(rot) && a !== 'Caches' ? ' ' + rot : '';
      if (/\(Extra\)/.test(nd) && (drops[name] || []).some(x => x[5] === nd.replace(' (Extra)', ''))) continue;
      put(a + !!r, boss ? `${boss} 암살` : MODE[a] || stop('모르는 미션 ' + a), nodeText(b, nd), ch, r);
    } else if (t === 'job') {
      const lv = b.match(/(\d+) - (\d+)/); if (/Plague Star/.test(b)) { put('ps', '플레이그 스타 작전', '행사 기간에만', ch); continue; }
      const nar = /^Caliban/.test(name);
      put(a, nar ? `나르메르 의뢰` : a, `${nar ? a.split(' ')[0] + ' ' : ''}레벨 ${lv[1]}${lv[1] === lv[2] ? ' (강철의 길)' : '~' + lv[2]}`, ch);
    } else if (t === 'tau') put('tau', '포르낙스 의뢰', `${a}, 레벨 ${BR.level} (타우)`, ch);
    else if (/^Void Storm/.test(a)) put('storm', '보이드 폭풍 (레일잭 균열)', STORM[a.match(/\((.*)\)/)[1]] + ' 프록시마', ch);
    else if (/^Nokko/.test(a)) put('nokko', '포르투나 지하 광산 의뢰', '', ch, rot);
    else { const o = ODD[a] || stop('모르는 곳 ' + a); put(a, o[0] + (rot && !/Isle|섬을|그라넘/.test(o[0]) ? ` ${rot} 보상` : ''), o[1], ch); }
  }
  for (const { head, where, ch, rot } of g.values()) out.push([head + (rot.length ? ` ${uniq(rot).sort().join('·')} 보상` : ''), uniq(where).join(', '), pct(ch)]);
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
const matId = id => matAt[id] ??= (() => {
  const v = X[id] || stop('모르는 재료 ' + id), d = clean(K[v.description]), m = d.match(/획득 (?:가능 )?(?:장소|출처)\s*:\s*(.+)$/) || d.match(/([^.]*(?:구매|획득)할 수 있습니다\.?)$/);
  const special = { Forma: '균열의 성유물, 침공 보상, 마켓' }[E[v.name]];
  return mats.push([clean(E[v.name]), clean(K[v.name]), key(id), special || (m ? m[1].trim().replace(/^이 자원은 보이드에서 발견됩니다$/, '보이드').split(/\. |\.$/)[0].replace(/^라줄라이트 토로이드는 /, '').replace(/ 습득 아이템으로도 획득할 수 있습니다$| 획득할 수 있습니다$| 획득 가능$|에서 드롭됩니다$/, x => /습득/.test(x) ? ' 습득' : /드롭/.test(x) ? '' : ' 획득').replace(/설계도를 구매할 수 있습니다$/, '설계도 구매') : /만다코드/.test(K[v.name]) ? '퀘스트 ‘옥타비아의 찬가’' : MAT[clean(E[v.name])]?.[1] || '')]) - 1;
})();
const isPart = id => /\/WarframeRecipes\//.test(id) || /BardQuestSequencer/.test(id);

/* ---------- 프라임 ---------- */
const ERA = { Lith: '리스', Meso: '메소', Neo: '네오', Axi: '액시', Requiem: '레퀴엠', Vanguard: '선발대' }, dropped = JSON.stringify([J.missionRewards, J.transientRewards, J.cetusBountyRewards, J.solarisBountyRewards, J.deimosRewards, J.keyRewards]);
const relics = {}; for (const r of J.relics) if (r.state === 'Intact') for (const i of r.rewards) (relics[i.itemName] ??= []).push([r.tier, r.relicName, i.chance]);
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
      s.push([`${sy.ko || sy.en} ${cur} ${num(o[2])}${o[4] ? '개' : ''}`, sy.id === 'simaris' ? '퀘스트를 끝낸 뒤 다시 살 때' : rk ? `${o[3]}등급 ${rk.ko || rk.en}부터` : '', '', sy.id]);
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
const out = `/* tools/frames.mjs가 만든 파일. 원본: ${SRC} (MIT, ${LICENSE}) sha512-${SHA512}, ${DROP} (MIT, WFCD) sha256-${DROP256}, tools/official.json. 이름의 권리는 Digital Extremes에 있음. */\nwindow.WF_FRAMES=${JSON.stringify({ f: frames, m: mats })};\n`;
fs.writeFileSync(path.join(root, 'frames.js'), out);
const f = path.join(root, 'assets.json'), list = JSON.parse(fs.readFileSync(f, 'utf8'));
list['frames.js'] = { sha256: sum('sha256', out, 'hex'), source: `npm:warframe-public-export-plus@0.6.16 (sha512-${SHA512})와 ${DROP} (sha256-${DROP256}), 게임사 공식 자료(tools/official.json에 주소와 해시)에서 tools/frames.mjs로 만듦` };
fs.writeFileSync(f, '{\n' + Object.entries(list).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log('워프레임', frames.length, '재료', mats.length, '크기', out.length);
