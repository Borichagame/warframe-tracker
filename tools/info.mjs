// 아이템을 눌렀을 때 나오는 상세 정보 info.js를 만든다. 원본의 해시가 다르면 멈춘다.
// 사용: node tools/info.mjs <warframe-public-export-plus-0.6.16.tgz> <공식 자료 폴더> <frames.mjs가 남긴 드롭 위치 파일>
// 공식 자료 주소: https://content.warframe.com/PublicExport/Manifest/ 뒤에 아래 F의 이름
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const SHA512 = 'p2JQSgFkc+qDLDMcTg8AOhpBVQ+1B1eKdEIlP37GExeDsxXG5FFfy8iNEtuWyHu6YCTYLYiB9T10LB3UQ7Q+zA==';
const F = {
  Upgrades_ko: ['ExportUpgrades_ko.json!00_5KNH7F7SgXrsB-FPMsPL-w', '2aa38355973b5402454e8356a192b8d6620ad38776d832d0b2c652ebfa86f68e'],
  Upgrades_en: ['ExportUpgrades_en.json!00_pPJa23Hb0rU0A6uQ9U2jGQ', '013f2bf1a4c0db5ab02c98ae68dbc4c8e47393a1396883d7639076223a6dd683'],
  RelicArcane_ko: ['ExportRelicArcane_ko.json!00_DlgYOQ14h5dsC4jYaiTVRA', '1bbe4d0a060817b7fc36d662ccea5928118ed0f2596809d01745fa08d25c3584'],
  RelicArcane_en: ['ExportRelicArcane_en.json!00_8WWOnOtqSRrycsMBE7SVqg', '3b7769284901587e81c120a957d2ce04b8639a5c483e0fbbae224e1695689e95'],
  Weapons_ko: ['ExportWeapons_ko.json!00_Ad546fB9vd55RPU8KdNHrg', '1b4808e5ca35c2a0b73e87a315a59a888a02747a564ae12b41bc3d78de13ddfa'],
  Weapons_en: ['ExportWeapons_en.json!00_CoKzz7lQN9Nam0+DQ4MuLQ', '627251fdfeada5b20dcbbbbf70d17e2cef42a8ed6e523f65e3c9a3ad22e131a3'],
  wf_ko: ['ExportWarframes_ko.json!00_OAXfvh+3vhEY-7o5YwRFnw', 'e7e6afabdefcf857b10842bd6c5b7f73cab93ccf472d57626018eab331f5d02e'],
  wf_en: ['ExportWarframes_en.json!00_-o+iVPTB1PNWoj1nuo00qw', '839464ac2e42883711431e950403ffda7f8136ae297c9cb644bf39284f6b6107'],
  res_ko: ['ExportResources_ko.json!00_TwDI-BNjt94nkRMEWP5e+w', 'f290200d7119edcaad73dbcc47977d8e18ab7bad777abcf6cd9da624dcfa1d6f'],
  res_en: ['ExportResources_en.json!00_caOBK2DVQxDnYmv-fT2d8Q', '69e35bf95c14f2f2e9a5a2fb3b23604f2965925f540c9528ac066423f7653d87'],
  Customs_en: ['ExportCustoms_en.json!00_30mMlqxK5a-VVP9Fw-DQCw', 'aeed91081f58180dcbd5124783365639488cd48ad86ad48f08de49792e0379d4'],
  Gear_en: ['ExportGear_en.json!00_qpt7NDCXJLc-Km1+pY4-Ow', 'b394bc7e33088fd32dfbdbba258852677eebadbaf59d7eaa96bed0d8c8f1ce94'],
  Flavour_en: ['ExportFlavour_en.json!00_9x+RLmOtG0+wbUqWSf4JTQ', 'eaea0c14fb942d44b0238f0f38870f04694bfa79021ad2e60753affa0aff645c'],
  Gear_ko: ['ExportGear_ko.json!00_MtgHAxlGsh5ZmIpPphyAGA', '4646c545a930725aef9e9e2d950bf87d8b2dde106d5a3d940f450cbdfc551986'],
  Flavour_ko: ['ExportFlavour_ko.json!00_pv02V4HqU4tsqVjECQQo8A', '133b44b88d126e00f5149cd9b322c741dfc2b2e14225a13667d19b93a8940332'],
  Customs_ko: ['ExportCustoms_ko.json!00_9OzCWQbrQfaVtdrsgXxGHg', 'c6333732ee2741f4a556720736c84c1f8f7de9b37928872b15fdd5af416850d8'],
};
const root = fileURLToPath(new URL('..', import.meta.url)), tgz = path.resolve(process.argv[2]), stop = t => { console.error(t); process.exit(1); };
const sum = (a, b, e) => crypto.createHash(a).update(b).digest(e);
if (sum('sha512', fs.readFileSync(tgz), 'base64') !== SHA512) stop('원본 해시가 다릅니다. 멈춥니다.');
const O = f => { const b = fs.readFileSync(path.join(process.argv[3], f + '.json')); if (sum('sha256', b, 'hex') !== F[f][1]) stop('원본 해시가 다릅니다: ' + f); return JSON.parse(b.toString('utf8').replace(/[\r\n]+/g, ' ')); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wfinfo-'));
execFileSync('tar', ['-xzf', path.basename(tgz), '-C', path.relative(path.dirname(tgz), tmp).replaceAll('\\', '/')], { cwd: path.dirname(tgz) });
const P = path.join(tmp, 'package'), R = f => JSON.parse(fs.readFileSync(path.join(P, f + '.json'), 'utf8')), E = R('dict.en'), K = R('dict.ko'), C = R('ExportRecipes');
const T = {}; for (const f of ['Resources', 'Customs', 'Flavour', 'Gear', 'Keys', 'Bundles', 'BoosterPacks', 'FusionBundles', 'Relics', 'Avionics', 'Sentinels', 'CreditBundles', 'Boosters', 'Virtuals', 'Upgrades', 'Arcanes', 'Weapons', 'RailjackWeapons', 'Warframes', 'Drones', 'Animals']) T[f] = R('Export' + f);
const LICENSE = fs.readFileSync(path.join(P, 'LICENSE'), 'utf8').match(/Copyright.*/)[0].trim(), RW = R('ExportRewards'), MSET = O('Upgrades_ko').ExportModSet; fs.rmSync(tmp, { recursive: true });
const box = { window: {} }; for (const f of ['data', 'materials', 'frames', 'gear', 'shops', 'icons', 'names', 'bounty']) vm.runInNewContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8'), box);
const { WF_DATA: D, WF_FRAMES, WF_GEAR, WF_SHOPS, WF_ICONS, WF_NAMES } = box.window, WH = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
const key = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
const clean = s => (s || '').replace(/<LINE_SEPARATOR>|\\n|\r\n|\n/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), st = s => s.replace('/StoreItems/', '/');
// 여러 줄인 효과는 줄을 살린다
const lines = s => (s || '').replace(/<LINE_SEPARATOR>|\\n|\r\n|\n/g, '\n').replace(/<[^>]+>/g, '').split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
const raw = f => { const b = fs.readFileSync(path.join(process.argv[3], f + '.json'), 'utf8'); return JSON.parse(b.replace(/\r?\n/g, '\\n')); }; // 글 안의 줄바꿈까지 그대로
const by = l => Object.fromEntries(l.map(x => [x.uniqueName, x]));
for (const f of Object.keys(F)) O(f);
const Uko = raw('Upgrades_ko'), Uen = raw('Upgrades_en'), Ako = raw('RelicArcane_ko'), Aen = raw('RelicArcane_en'), Wko = raw('Weapons_ko'), Wen = raw('Weapons_en'), Sko = raw('wf_ko'), Sen = raw('wf_en');

const out = {}, ty = [], tyAt = {}, put = (u, en, ko, type, desc, x = {}) => {
  en = clean(en); ko = clean(ko); if (!en || out[key(u)]) return; desc = clean(desc); if (/\|[A-Z_0-9]+\|/.test(desc)) desc = '';
  out[key(u)] = { u, e: en, ...(ko && ko !== en ? { k: ko } : {}), t: tyAt[type] ??= ty.push(type) - 1, ...(desc ? { d: desc } : {}), ...x };
};
/* 등급별 효과: 글이 같고 숫자만 다르면 글 하나에 바뀌는 숫자만 모은다 */
const NUM = /\d+(?:[.,]\d+)*/g;
function levels(l) {
  const a = (l || []).map(x => [...new Set(x.stats.flatMap(s => lines(s).split('\n')))].join('\n')); if (!a.length || !a.at(-1) || /\|[A-Z_0-9]+\|/.test(a.at(-1))) return {};
  if (a.every(x => x === a[0])) return { s: a[0] };
  if (a.every(x => x.replace(NUM, '#') === a[0].replace(NUM, '#'))) { const n = a.map(x => x.match(NUM)); const v = []; let i = 0; const s = a[0].replace(NUM, m => { const c = n.map(r => r[i]); i++; return c.every(x => x === m) ? m : `{${v.push(c) - 1}}`; }); return { s, v }; }
  return { l: a };
}
const POL = { AP_ATTACK: '마두라이', AP_DEFENSE: '바자린', AP_TACTIC: '나라몬', AP_POWER: '제누릭', AP_WARD: '유나이루', AP_PRECEPT: 'Penjaga', AP_UMBRA: '움브라', AP_UNIVERSAL: '공용', AP_ANY: '공용' };
const RAR = { COMMON: '커먼', UNCOMMON: '언커먼', RARE: '레어', LEGENDARY: '레전더리' };
const unPol = new Set();
const modSet = by(MSET);
function mod(x, en, type) {
  const pu = T.Upgrades[x.uniqueName] || T.Avionics[x.uniqueName] || {}, o = { r: RAR[x.rarity], ...levels(x.levelStats), f: x.fusionLimit };
  if (POL[x.polarity]) o.p = POL[x.polarity]; else unPol.add(x.polarity);
  if (x.compatName) o.c = clean(x.compatName); if (x.baseDrain) o.b = x.baseDrain; if (pu.tradable !== undefined) o.x = +pu.tradable;
  const set = x.modSet && modSet[x.modSet]; if (set?.stats) o.z = set.stats.map(s => lines(Array.isArray(s) ? s.join('\n') : s.stats?.join('\n') || s));
  put(x.uniqueName, en?.name || E[pu.name], x.name, type, Array.isArray(x.description) ? x.description.join(' ') : x.description, o);
}
{ const e = by(Uen.ExportUpgrades); for (const x of Uko.ExportUpgrades) mod(x, e[x.uniqueName], /\/Randomized\//.test(x.uniqueName) ? '리벤 모드' : /Aura/i.test(x.uniqueName) && x.baseDrain < 0 ? '오라 모드' : '모드'); }
{ const e = by(Uen.ExportAvionics); for (const x of Uko.ExportAvionics) mod(x, e[x.uniqueName], '레일잭 모드'); }
{ const e = by(Aen.ExportRelicArcane); for (const x of Ako.ExportRelicArcane) if (x.levelStats || x.rarity) put(x.uniqueName, e[x.uniqueName].name, x.name, '아케인', '', { r: RAR[x.rarity], ...levels(x.levelStats), f: (x.levelStats || []).length - 1, x: 1 }); }
/* 무기 */
const DT = ['충격', '관통', '베기', '화염', '냉기', '전기', '독성', '폭발', '방사능', '가스', '자성', '바이러스', '부식', '보이드', '타우'];
const r2 = n => +(+n).toFixed(2), pc = n => +(n * 100).toFixed(1) + '%', CAT = { LongGuns: '주무기', Pistols: '보조무기', Melee: '근접 무기', SpaceGuns: '아크윙 총기', SpaceMelee: '아크윙 근접 무기', SentinelWeapons: '동반자 무기', OperatorAmps: '앰프', CrewShipWeapons: '레일잭 무장', SpecialItems: '고유 무기' };
for (const f of ['ExportWeapons', 'ExportRailjackWeapons']) { const e = by(Wen[f]); for (const x of Wko[f]) {
  const melee = /Melee/.test(x.productCategory), v = [], a = (k, n) => { if (n !== undefined && n !== '' && n !== null) v.push([k, n]); };
  if (x.totalDamage) { a('피해', r2(x.totalDamage)); a('피해 종류', x.damagePerShot.map((n, i) => n && DT[i] ? `${DT[i]} ${r2(n)}` : '').filter(Boolean).join(', ')); a('크리티컬', `${pc(x.criticalChance)}, ${r2(x.criticalMultiplier)}배`); a('상태 이상', pc(x.procChance)); a(melee ? '공격 속도' : '연사 속도', r2(x.fireRate)); }
  if (!melee) { if (x.multishot > 1) a('멀티샷', x.multishot); a('발사 방식', x.trigger); a('탄창', x.magazineSize); a('재장전', x.reloadTime && r2(x.reloadTime) + '초'); a('정확도', x.accuracy && r2(x.accuracy)); }
  else { a('범위', x.range && r2(x.range) + 'm'); a('강공격 피해', x.heavyAttackDamage); a('슬라이드 공격 피해', x.slideAttack); }
  if (x.masteryReq) a('마스터리 랭크', x.masteryReq + ' 이상'); if (x.omegaAttenuation && !/Sentinel|Special|CrewShip|Amps/.test(x.productCategory)) a('리벤 성향', r2(x.omegaAttenuation));
  put(x.uniqueName, e[x.uniqueName].name, x.name, CAT[x.productCategory] || '무기', x.description, x.totalDamage ? { a: v } : {});
} }
{ const e = by(Sen.ExportWarframes), wp = T.Warframes; for (const x of Sko.ExportWarframes) { const cost = {}; for (const a of wp[x.uniqueName]?.abilities || []) cost[a.uniqueName] = a.energyRequiredToActivate; const pas = lines(x.passiveDescription);
  put(x.uniqueName, e[x.uniqueName].name, x.name, x.productCategory === 'SpaceSuits' ? '아크윙' : x.productCategory === 'MechSuits' ? '네크라메크' : '워프레임', x.description, { a: [['체력', x.health], ['실드', x.shield], ['방어력', x.armor], ['에너지', x.power], ['이동 속도', x.sprintSpeed], ...(x.masteryReq ? [['마스터리 랭크', x.masteryReq + ' 이상']] : [])], y: x.abilities.map(a => [clean(a.abilityName), /\|[A-Z]/.test(a.description) ? '' : clean(a.description), cost[a.abilityUniqueName] || 0]), ...(pas && !pas.includes('|') ? { q: pas } : {}) }); } }
/* 그 밖의 물건 */
const nm = u => { u = T.Resources[u] || T.Customs[u] ? u : st(u); const o = out[key(u)]; if (o) return o.k || o.e; const r = C[u]; if (r) { const n = nm(r.resultType); return n && n + ' 설계도'; } for (const f in T) { const v = T[f][u]; if (v?.name && K[v.name]) return clean(K[v.name]); } return ''; };
const KIND = { ShipDecorations: '오비터 장식', FusionTreasures: '아야탄 조각상', SupplyDrop: '보급품', Ships: '착륙선', CrewShipWeaponSkins: '레일잭 외형', WeaponSkins: '외형', AvatarImageItem: '글리프', Emote: '이모트', TitleItem: '아너리아', KubrowPetColor: '동반자 색', ColorPickerItem: '색상 팔레트', ShipExteriorSkinItem: '착륙선 외형', QuartersWallTattoo: '벽 장식', PoseSet: '포즈', NotePack: '만다코드 음원', UIBackground: '화면 배경', UICursor: '커서', UISounds: '효과음', UIStyle: '화면 테마', ActionFigureDiorama: '디오라마', VideoWallBackdropItem: '배경', VideoWallSoundscapeItem: '배경 음악' };
const skin = u => /Scarves|Syandana|Cape/i.test(u) ? '샨다나' : /Armor|Armour/i.test(u) ? '갑옷' : /Sigils?\//i.test(u) ? '시질' : /Effects|Ephemera/i.test(u) ? '이페메라' : /Emblem|Badge/i.test(u) ? '엠블럼' : /Helmet/i.test(u) ? '헬멧' : /Operator/i.test(u) ? '오퍼레이터 외형' : '외형';
for (const [f, t] of [['Sentinels', '동반자'], ['Resources', '재료'], ['Gear', '장비 아이템'], ['Relics', '성유물'], ['Bundles', '묶음'], ['BoosterPacks', '팩'], ['FusionBundles', '엔도'], ['CreditBundles', '크레딧'], ['Boosters', '부스터'], ['Drones', '채굴 드론'], ['Keys', '열쇠'], ['Customs', ''], ['Flavour', '']])
  for (const [u, v] of Object.entries(T[f])) {
    const x = {}, end = v.base?.split('/').pop(); let type = t || KIND[end] || (f === 'Customs' ? KIND[v.productCategory] === '외형' ? skin(u) : KIND[v.productCategory] : '꾸미기');
    if (f === 'Resources' && KIND[v.productCategory]) type = KIND[v.productCategory]; else if (f === 'Resources' && (v.deco || /Photobooth|Captura/i.test(u))) type = '장식';
    if (f === 'Sentinels' && v.health) x.a = [['체력', v.health], ['실드', v.shield], ['방어력', v.armor]].filter(a => a[1]);
    if (v.components) { const c = v.components.map(c => [nm(c.Item || c.typeName || c.ItemType || ''), c.Amount || c.purchaseQuantity || 1, c.Probability ? +(c.Probability * 100).toFixed(2) : 0]).filter(c => c[0]); const m = new Map(); for (const [n, q, p] of c) { const k = n + (q > 1 ? ' ×' + q : ''); m.set(k, (m.get(k) || 0) + p); } if (m.size) x.i = [...m].map(([n, p]) => p && f === 'BoosterPacks' ? [n, +p.toFixed(2)] : [n]); }
    if (f === 'Relics') { const q = { VPQ_BRONZE: 1 }[v.quality]; const l = [...new Map((RW[v.rewardManifest] || []).flat().map(i => [nm(i.type) + (i.itemCount > 1 ? ' ×' + i.itemCount : ''), i.rarity])).entries()].filter(i => i[0]); if (l.length) x.i = l.map(([n, r]) => [n, 0, RAR[r]]); if (!q) continue; put(u, `${v.era} ${v.category} Relic`, `${{ Lith: '리스', Meso: '메소', Neo: '네오', Axi: '액시', Requiem: '레퀴엠', Vanguard: '선발대' }[v.era] || v.era} ${v.category} 성유물`, type, K[v.description], x); continue; }
    put(u, E[v.name], K[v.name], type, K[v.description], x);
  }
// 묶음보다 새로운 물건은 공식 자료로 채운다
for (const [f, k, t] of [['res', 'ExportResources', '재료'], ['Customs', 'ExportCustoms', ''], ['Flavour', 'ExportFlavour', '꾸미기'], ['Gear', 'ExportGear', '장비 아이템']]) { const e = by(raw(f + '_en')[k]); for (const x of raw(f + '_ko')[k]) if (!T.Resources[x.uniqueName] && !T.Customs[x.uniqueName] && !T.Flavour[x.uniqueName] && !T.Gear[x.uniqueName]) put(x.uniqueName, e[x.uniqueName]?.name, x.name, /ShipDecos|Decoration/i.test(x.uniqueName) ? '오비터 장식' : /Photobooth|Captura/i.test(x.uniqueName) ? '장식' : t || skin(x.uniqueName), x.description); }
{ const e = by(Aen.ExportRelicArcane); for (const x of Ako.ExportRelicArcane) if (x.relicRewards && /Bronze$/.test(x.uniqueName)) put(x.uniqueName, e[x.uniqueName].name.replace(/ Intact$/i, ''), x.name.replace(/ (온전|손상되지 않은|온전한)$/, ''), '성유물', x.description, { i: x.relicRewards.map(i => [nm(i.rewardName) + (i.itemCount > 1 ? ' ×' + i.itemCount : ''), 0, RAR[i.rarity]]).filter(i => i[0]) }); }
// 공식 자료에는 없고 묶음에만 있는 것
for (const [u, v] of Object.entries(T.Upgrades)) if (!out[key(u)] && !/Randomized/.test(u)) mod({ ...v, uniqueName: u, name: K[v.name], description: K[v.description], compatName: v.compat ? nm(v.compat) : v.compatName, levelStats: null }, null, '모드');
for (const [u, v] of Object.entries(T.Weapons)) if (!out[key(u)]) put(u, E[v.name], K[v.name], CAT[v.productCategory] || (v.productCategory === 'DrifterMelee' ? '드리프터 무기' : '무기'), K[v.description]);
for (const [u, v] of Object.entries(T.Virtuals)) put(u, E[v.name], K[v.name], '묶음', K[v.description]);
const at = {}; for (const m of [...WF_FRAMES.m, ...WF_GEAR.m, ...WF_SHOPS.c]) if (m[3]) at[m[0]] ??= m[3];
/* 만드는 법과 얻는 곳. 쓰이는 것만 남긴다 */
const IC = WF_ICONS.m, need = new Set([...Object.keys(IC), ...WF_SHOPS.c.map(c => c[2]), ...WF_SHOPS.s.flatMap(s => s.g.flatMap(g => g.i.map(i => i[2])))]);
const ens = new Set([...D.syn.flatMap(s => s.offers.map(o => o[0])), ...Object.keys(D.items), ...WF_SHOPS.s.flatMap(s => s.g.flatMap(g => g.i.map(i => i[0])))]), low = n => n.toLowerCase().replace(/[’']/g, "'"), base = n => low(n).replace(/^[\d,]+ ?x /, '').replace(/ ?\((?!crew).*\)$/, '').replace(/ blueprint$/, '').replace(/ x\d+$/, ''), wantEn = new Set([...ens].flatMap(n => [low(n), base(n)]));
const page = {}; for (const [t, l] of [['frames', WF_FRAMES.f], ['weapons', WF_GEAR.w], ['modular', WF_GEAR.p], ['pets', WF_GEAR.c]]) for (const g of l) for (const f of g) page[f.en] ??= [t, g[0].en];
const back = {}; for (const [en, ko] of Object.entries(MODES())) back[en] = ko;
function MODES() { return { ...Object.fromEntries(Object.entries(WF_NAMES.mission).map(([k, v]) => [k, v])), 'the circuit': '순환로', rush: '러쉬', pursuit: '추격', arena: '아레나', excavation: '발굴', capture: '포획', rescue: '구출', sabotage: '사보타주' }; }
const HEAD = { 'The Icebind: Frozen Chests': '얼음의 결속, 얼어붙은 상자', 'The Icebind: Crested Frozen Chests': '얼음의 결속, 얼어붙은 상자 (Crested)', 'Kuva Siphon': '쿠바 사이펀', 'Arbitrations': '중재', 'Nightmare Mode Rewards': '나이트메어 미션', 'Derelict Vault': '데이모스 오로킨 금고', 'Duviri Full Experience': '두비리에서의 경험', 'Duviri Circuit': '두비리 순환로', 'Duviri Static Undercroft Portal': '두비리 지하실', 'Hard': '강철의 길 순환로', 'Convoy': '호송', 'Faceoff: Single Squad': '경합: 단독 분대', 'Faceoff: Squad VS Squad': '경합: 분대 VS 분대', 'Faceoff: Squad VS Squad (Winner)': '경합: 분대 VS 분대, 승리', 'The Descendia: Infernum 20 Triple Arcane Rewards': '디센디아 인페르넘 20' };
for (const [e, k] of [['Deep', '심층'], ['Temporal', '템포럴']]) for (const [a, b] of [['Silver', '은'], ['Gold', '금'], ['Legendary', '전설']]) HEAD[`${e} Archimedea ${a} Rewards`] = `${k} 아르키메디아, ${b} 등급 보상`;
const latin = new Set(), koHead = h => { const m = h.match(/^(.*?)( [A-C](?:·[A-C])* 로테이션)?$/); return HEAD[m[1]] ? HEAD[m[1]] + (m[2] || '') : koHead2(h); }, koHead2 = h => h.replace(/^([A-Za-z][A-Za-z' ]*?)(?= [A-C](?:·|\s|$)| 로테이션|$)/, m => back[m.toLowerCase()] || (latin.add(m), m));
const seen = new Map(), srcs = [], srcId = l => { const j = JSON.stringify(l); return seen.get(j) ?? (seen.set(j, srcs.push(l) - 1), srcs.length - 1); };
const recipeOf = {}; for (const [u, r] of Object.entries(C)) if (r.resultType && r.ingredients.length) recipeOf[r.resultType] ??= r;
const final = {}, idx = {}; let made = 0;
const rank = o => (/Beginner|Intermediate|\/Expert\/.*Beginner/.test(o.u) ? 5 : 0) + (/모드|아케인|무기|워프레임/.test(ty[o.t]) ? 0 : 1) + (/모드|아케인/.test(ty[o.t]) && !o.s && !o.l && !o.d ? .5 : 0);
const used = o => need.has(key(o.u)) || /모드|아케인|성유물/.test(ty[o.t]) || wantEn.has(low(o.e)) || !!page[o.e], wantKo = new Set(); // 쓰이는 물건의 재료와 내용물도 눌러 볼 수 있게 남긴다
for (let i = 0; i < 3; i++) for (const o of Object.values(out)) if (used(o) || wantKo.has(o.k || o.e)) for (const n of [...(o.i || []).map(x => x[0].replace(/ ×[\d,]+$/, '')), ...(recipeOf[o.u]?.ingredients || []).map(x => nm(x.ItemType))]) wantKo.add(n).add(n.replace(/ 설계도$/, ''));
for (const [k, o] of Object.entries(out)) {
  const isMod = /모드|아케인/.test(ty[o.t]); if (!used(o) && !wantKo.has(o.k || o.e)) continue;
  const x = { ...o }; delete x.u;
  const w = [...(WH[o.e] || []), ...(WH[o.e + ' Blueprint'] || []).map(l => l)].map(l => l[0] === 0 ? l : [koHead(l[0]), ...l.slice(1).map(x => typeof x === 'string' ? x.replace(/두비리, 보상 (\d+)단계(?:, 두비리, 보상 (\d+)단계)+/, m => '두비리, 보상 ' + m.match(/\d+/g).join('·') + '단계') : x)]).slice(0, 40); if (w.length && !/Beginner|Intermediate/.test(o.u)) x.w = srcId(w);
  if (at[o.e] && !box.window.WF_MAT[o.e]) x.h = at[o.e].replace(/^.* 발굴 미션$/, '발굴 미션'); // 설명 글의 행성 목록이 지금 노드와 달라서, 노드는 places.js가 보여 준다
  if (page[o.e] && !isMod) x.g = page[o.e]; const r = recipeOf[o.u];
  if (r && !x.g) { const m = r.ingredients.map(i => [nm(i.ItemType), i.ItemCount]); if (m.every(i => i[0])) { x.m = m; x.mc = r.buildPrice; x.mt = r.buildTime; if (r.num > 1) x.mn = r.num; made++; } }
  final[k] = x; const e = low(o.e); if (!(e in idx) || rank(o) < rank(out[idx[e]])) idx[e] = k;
}
const n = {}; for (const e of [...ens, ...Object.keys(page), ...WF_FRAMES.m.map(m => m[0]), ...WF_GEAR.m.map(m => m[0])]) { const k = idx[low(e)] || idx[base(e)] || idx[base(base(e))]; if (k) n[e] = k; }
const al = {}; for (const [u, r] of Object.entries(C)) if (r.resultType && final[key(r.resultType)] && !final[key(u)]) al[key(u)] = key(r.resultType);
const miss = [...ens].filter(e => !n[e]);
const js = `/* tools/info.mjs가 만든 파일. 원본: npm:warframe-public-export-plus@0.6.16 (MIT, ${LICENSE}) sha512-${SHA512}, 공식 Public Export(해시는 assets.json), warframe-drop-data. 글의 권리는 Digital Extremes에 있음. */\nwindow.WF_INFO=${JSON.stringify({ t: ty, i: final, n, a: al, w: srcs })};\n`;
fs.writeFileSync(path.join(root, 'info.js'), js);
const af = path.join(root, 'assets.json'), list = JSON.parse(fs.readFileSync(af, 'utf8'));
list['info.js'] = { sha256: sum('sha256', js, 'hex'), source: `npm:warframe-public-export-plus@0.6.16 (sha512-${SHA512}), warframe-drop-data(주소와 해시는 tools/frames.mjs), ${Object.values(F).map(([a, h]) => `https://content.warframe.com/PublicExport/Manifest/${a} (sha256-${h})`).join(', ')}에서 tools/info.mjs로 만듦` };
fs.writeFileSync(af, '{\n' + Object.entries(list).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n');
console.log('항목', Object.keys(final).length, '드롭', srcs.length, '제작', made, '크기', Buffer.byteLength(js), '아이콘만 있고 정보 없음', [...need].filter(k => k && !final[k] && !al[k]).length, '이름으로 못 찾음', miss.length, miss.slice(0, 90).join(', '));
console.log('모르는 극성', [...unPol].join(), '영문 미션', [...latin].join(' / '));
