// NPC 상점의 품목과 값, 재화 얻는 곳 shops.js를 만든다. 마을 상인이 신디케이트 평판으로 파는 물건은 data.js의 보상 번호로 적는다. 플래티넘 상품은 뺀다. 원본의 해시가 다르면 멈춘다.
// 사용: node tools/shops.mjs <warframe-public-export-plus-0.6.16.tgz>   (frames.js와 gear.js를 먼저 만들어 둘 것)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const SHA512 = 'p2JQSgFkc+qDLDMcTg8AOhpBVQ+1B1eKdEIlP37GExeDsxXG5FFfy8iNEtuWyHu6YCTYLYiB9T10LB3UQ7Q+zA==';
const root = fileURLToPath(new URL('..', import.meta.url)), tgz = path.resolve(process.argv[2]), stop = t => { console.error(t); process.exit(1); };
if (crypto.createHash('sha512').update(fs.readFileSync(tgz)).digest('base64') !== SHA512) stop('원본 해시가 다릅니다. 멈춥니다.');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wfshops-'));
execFileSync('tar', ['-xzf', path.basename(tgz), '-C', path.relative(path.dirname(tgz), tmp).replaceAll('\\', '/')], { cwd: path.dirname(tgz) });
const P = path.join(tmp, 'package'), R = f => JSON.parse(fs.readFileSync(path.join(P, f + '.json'), 'utf8')), E = R('dict.en'), K = R('dict.ko'), V = R('ExportVendors'), C = R('ExportRecipes'), B = R('ExportBundles'), Y = R('ExportSyndicates'), all = {};
for (const f of fs.readdirSync(P)) if (/^Export.*\.json$/.test(f) && !/Vendors|Rewards|Images|Recipes|Codex|Challenges/.test(f)) { const o = R(f.slice(0, -5)); if (!Array.isArray(o)) for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') all[k] ??= v; }
const LICENSE = fs.readFileSync(path.join(P, 'LICENSE'), 'utf8').match(/Copyright.*/)[0].trim();
fs.rmSync(tmp, { recursive: true });
const box = { window: {} }; for (const f of ['frames.js', 'gear.js', 'data.js']) vm.runInNewContext(fs.readFileSync(path.join(root, f), 'utf8'), box);
const key = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
const clean = s => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), st = s => all[s] || C[s] ? s : s.replace('/StoreItems/', '/');
const WHERE = {}; for (const m of [...box.window.WF_FRAMES.m, ...box.window.WF_GEAR.m]) if (m[3]) WHERE[m[0]] ??= m[3];

/* 재화 얻는 곳: 게임 설명을 짧게 옮긴 것. 여기 없는 자원은 장비 화면의 재료 설명을 쓴다 */
const AT = {
  'Squad Health Restore (Large)': '신디케이트 보상의 설계도로 제작', Credits: '미션 보상, 아이템 판매', Aya: '보이드 미션, 오픈월드 의뢰, 성유물 팩', 'Vessel Capillaries': '데이모스 Armatus 교란 미션', Coprun: '아이돌론의 평원의 빨간 광맥', Amarast: '오브 협곡의 파란 광맥', Sentirum: '아이돌론의 평원의 파란 광맥', Xenorhast: '캠비온 퇴적지의 파란 병변', Tiametrite: '캠비온 퇴적지의 파란 병변, 격리 금고', 'Karkina Antenna': '시터스의 하일루크에게서 카르키나 물고기 해체', 'Beating Heartstrings': '무대 방어 미션 (홀바니아)', 'Mutalist Alad V Nav Coordinate': '인페스티드 발생 미션, 데이모스와 에리스의 자원 저장고', Fergolyte: '포르투나 아래의 지하 광산', 'Steel Essence': '강철의 길 급습 얼럿, 어콜라이트 처치', Atramentum: '폴리의 사냥 (베스퍼 릴레이), 아트라멘텀 풍선', 'Riven Sliver': '레벨 30 이상의 엑시무스 처치',
  'Orokin Ducats': '프라임 부품을 릴레이의 두캇 키오스크에서 교환', 'Entropic Kuva': '자리만 미션의 엔트로픽 엑시무스', 'Fate Pearl': '사야의 예지몽 (지구)', 'Cetus Wisp': '아이돌론의 평원 호숫가, 밤에 더 많음',
  'Vestigial Motes': '상승 미션 (천왕성 Brutus)', 'Anomaly Shard': '베일 프록시마의 센티언트 이상 현상 (레일잭)', Vosfor: '로이드의 장치에서 아케인 분해', 'Enigma Gyrum': '두비리 수수께끼 풀기', "Kullervo's Bane": '공포, 분노, 슬픔 나선의 두비리에서 쿨레르보 처치',
  'Pathos Clamp': '두비리에서 오로 용 처치', 'Scuttler Husk': '섬을 엮는 자 미션에서 오락시아 처치 (두비리)', 'Rania Crystal Fragment': '화성 Tyana Pass', 'Belric Crystal Fragment': '화성 Tyana Pass',
  'Emerald Talent': '쿠바의 마녀에서 료쿠 편 들기 (천왕성 프록시마)', 'Crimson Talent': '스코리아의 천사에서 비나 편 들기 (천왕성 프록시마)', 'Live Heartcell': '테크노사이트 코다 격파 (홀바니아)', 'Voidplume Pinion': '자리만',
  'Corrupted Holokey': '보이드 폭풍 (레일잭)', Stock: '칼의 주간 미션 (드리프터의 야영지)',
  Maphica: '디센디아의 상자와 보스 (다크 리프랙토리)', Ignia: '디센디아의 상자와 보스 (다크 리프랙토리)', 'Marks of Valiance': '페리타 반란 (다크 리프랙토리)', Servoris: '페리타 반란의 상자와 적 (다크 리프랙토리)', 'Lyroic Bridge': '페리타 반란의 헌훌루스 미션', 'Ren Hypercore': '페리타 반란의 닥톨리스트 미션', 'Ascaris Prime': '페리타 반란',
  "Amir's Shockwave Cred": '나이트웨이브 랭크 보상', 'Nakak Pearls': '도그 데이즈 미션', 'MOTHER TOKEN': '캠비온 퇴적지 의뢰', 'GRANDMOTHER TOKEN': '할머니의 부탁 들어주기 (재료 교환)', 'DAUGHTER TOKEN': '딸의 부탁 들어주기 (재료 교환)', 'FATHER TOKEN': '아버지의 부탁 들어주기 (재료 교환)', 'OTAK TOKEN': '오탁의 부탁 들어주기 (재료 교환)', 'SON TOKEN': '아들의 부탁 들어주기 (재료 교환)',
  'Animo Nav Beacon': '앰뷸라스 처치', 'Dominus Aureus': '작전 중 섬을 엮는 자 미션 (두비리)', 'Grotesque Splinter': '작전 중 Effervo (데이모스)', 'Volatile Motes': '작전 중 상승 미션', 'Phasic Cells': '오르픽스 베놈 작전 미션', Moonflesh: '작전 중 에리스의 인페스티드 노드', 'Scarlet Credits': '스칼렛 스피어 작전 전투', 'Nightmare Tatters': '작전 중 폴리의 사냥, 나이트메어 미션 (베스퍼 릴레이)',
  'Judgement Points': '라툼 아레나 (세드나 Nakki, Yam, Vodyanoi)', 'Nav Coordinate': '저장고', 'Lua Thrax Plasm': '루아의 유바리움, 서큘러스', 'Sola Toroid': '수익의 사원의 적과 키타 라크노이드 (오브 협곡)',
};
for (const n of ['TRAINING', 'SHELTER', 'MEDICAL', 'ADVANCES', 'FAMILIAL']) AT[n + ' DEBT-BOND'] = '오브 협곡 의뢰, 티커에게서 구매';
// 신디케이트 평판과 원본 자료에 없는 타우 재화
const REP = { ostron: '콘주의 의뢰, 물고기와 원석 교환 (시터스)', quills: '온코에게 센티언트 코어 교환 (시터스)', solaris: '유디코의 의뢰, 물고기·원석·차용증서 교환 (포르투나)', vox: '리틀 덕에게 토로이드 교환 (포르투나)', ventkids: 'K-드라이브 레이스와 묘기 (오브 협곡)', entrati: '어머니의 의뢰, 할머니에게 토큰 교환 (네크랄리스크)', necraloid: '로이드에게 오로킨 매트릭스 교환 (네크랄리스크)', cavia: '피보나치의 의뢰, 로이드에게 보카 교환 (해부의 성역)', holdfasts: '퀸의 의뢰, 욘타에게 보이드 깃털 교환 (크리살리스)', hex: '헥스 의뢰, 레티에게 헥스 보물 교환 (홀바니아 중앙 쇼핑몰)', glaive: '페리타 미션의 희귀 표본을 Catulast에게 교환', fornax: 'Fornax 의뢰, Garvon에게 Portau 카드 교환' };
const TAU = { Chips: ['칩', 'hufz0x', 'Fornax 미션 보상, Portau 카드 게임'], 'Distilled Lashali': ['증류된 라샬리', 'rgv20w', 'Perita의 Lashali Essence 광맥, Sump 계열 적과 Ancient Thumper 처치'] };
const REAL = { 'Stock (Kahl)': 'Stock' }, SYN = Object.fromEntries(box.window.WF_DATA.syn.map(s => [s.id, s]));
const cur = [], curAt = {}, noAt = new Set(), tagAt = u => /Deimos/.test(u) ? '캠비온 퇴적지 동물 보존 포획' : /Solaris/.test(u) ? '오브 협곡 동물 보존 포획' : '아이돌론의 평원 동물 보존 포획';
const parse = d => (clean(d).match(/획득 (?:가능 )?장소\s*:\s*(.+)$/)?.[1] || '').replace(/ 및 /g, ', ').replace(/\) (?=(?:의|을|를|에|내)(?: |$))/g, ')').split(/\. |\.$/)[0].replace(/ 내 (빨간|파란)색? ?광맥.*$/, '의 $1 광맥').replace(/ 내 파란색 (?:채광 )?병변.*$/, '의 파란 병변').replace(/ 내 (빨간|파란)색? /, '의 $1 ').replace(/에서 찾을 수 있습니다$|에서 획득 가능$|에게서 드롭$/, '');
const curId = u => curAt[u] ??= (() => {
  let v = all[u], en, ko, at, k = key(u);
  if (u === 'credits') { en = 'Credits'; ko = '크레딧'; k = 'credits'; }
  else if (C[u]) { const x = name(u); en = x.en; ko = x.ko; k = x.i; at = '장비 화면에서 확인'; }
  else if (v) { en = clean(E[v.name]); ko = clean(K[v.name]); } else stop('모르는 재화 ' + u);
  at ??= AT[en] || (/Fish\/Solaris/.test(u) ? '오브 협곡 낚시' : /AnimalTag/.test(u) ? tagAt(u) : /JuggernautPart/.test(u) ? '저거넛, 데이모스 저거넛 처치' : WHERE[en] || parse(K[v?.description]));
  if (!at) noAt.add(en + ' ' + u);
  return cur.push([en.replace(/^[A-Z][A-Z -]+$/, s => s.toLowerCase().replace(/(^|[ -])[a-z]/g, c => c.toUpperCase())), ko, k, at]) - 1;
})();

/* 품목 이름 */
const NAME = {
  DaxDuviriKatanaPlayerWeaponBundle: ['Syam', '시암', 'DaxDuviriKatanaPlayerWeapon'], DaxDuviriTwoHandedKatanaPlayerWeaponBundle: ['Azothane', '아조세인', 'DaxDuviriTwoHandedKatanaPlayerWeapon'], DaxDuviriPolearmSpearPlayerWeaponBundle: ['Edun', '에둔', 'DaxDuviriPolearmSpearPlayerWeapon'],
  DaxDuviriHammerPlayerWeaponBundle: ['Sampotes', '삼포테스', 'DaxDuviriHammerPlayerWeapon'], DaxDuviriMaceShieldPlayerWeaponBundle: ['Argo & Vel', '아르고 & 벨', 'DaxDuviriMaceShieldPlayerWeapon'],
  AshCrewedCaptainGenerator: ['Ryoku (Crew)', '승무원 료쿠'], GarudaCrewedCaptainGenerator: ['Vena (Crew)', '승무원 비나'], LatroxUneCrewedMemberGenerator: ['Latrox Une (Crew)', '승무원 라트록스 운'], JarkaLarCrewedMemberGenerator: ['Jarka Lar (Crew)', '승무원 Jarka Lar'],
  ZanurikGrimoireAntique: ['Zenurik Tektolyst Artifact', '제누릭 텍톨리스트 유물 (그리모어)'], NaramonBladeAntique: ['Naramon Tektolyst Artifact', '나라몬 텍톨리스트 유물 (검)'], MaduraiBowAntique: ['Madurai Tektolyst Artifact', '마두라이 텍톨리스트 유물 (활)'], UniaruHammerAntique: ['Unairu Tektolyst Artifact', '유나이루 텍톨리스트 유물 (해머)'], VazarinStaffAntique: ['Vazarin Tektolyst Artifact', '바자린 텍톨리스트 유물 (지팡이)'],
  RivenModPack: ['Riven Mod', '리벤 모드'], SyndicateVosforPack: ['Vosfor Cache', '보스퍼 저장고', 'DistillPoints'],
};
const byEnd = {}; for (const k in all) byEnd[k.split('/').pop()] ??= k;
const ROMAN = { ImmortalA: 'I', ImmortalB: 'II', ImmortalC: 'III', ImmortalD: 'IV' };
function name(u, deep = 0) {
  const end = u.split('/').pop(), fix = NAME[end]; if (fix) return { en: fix[0], ko: fix[1], i: fix[2] ? key(byEnd[fix[2]] || stop('없음 ' + fix[2])) : '' };
  if (C[u] && !C[u].name) { const r = C[u].resultType, x = name(r, deep + 1); return x && { en: x.en + ' Blueprint', ko: x.ko + ' 설계도', i: x.i }; }
  const v = all[u]; if (!v) return null;
  if (v.era) { const n = Object.entries(ROMAN).find(([k]) => u.includes(k)); return { en: `${v.era} ${n?.[1] || v.category} Relic`, ko: `${{ Requiem: '레퀴엠' }[v.era] || v.era} ${n?.[1] || v.category} 성유물`, i: key(u) }; }
  const en = clean(E[v.name]), ko = clean(K[v.name]); if (!en || !ko) return null;
  const e = v.fusionPoints && !/\d/.test(ko) ? ' ' + v.fusionPoints.toLocaleString('en-US') : '';
  return { en: en + e, ko: ko.replace(/^.*? (?=[적청황]색 집정관)/, '') + e, i: key(u) };
}

/* 상점: [id, 지역, 이름, 장소, 여는 조건, 아이콘(재화), [[소제목, 매니페스트, 고르기]...]] */
const RELAY = '릴레이·암시장', EVENT = '행사 때만 여는 상점';
const LIVE = [['baro', RELAY, '바로 키티어', '2주에 한 번 오는 릴레이', '', ['Orokin Ducats', 'Credits']], ['varzia', RELAY, '바르지아', '마루의 암시장 (화성)', '', ['Aya']]];
const SHOPS = [
  ['teshin', RELAY, '테신', '아무 릴레이', '강철의 길을 연 뒤', [['강철의 길 명예', 'TeshinHardModeVendorManifest']]],
  ['zorba', RELAY, '지망생 조르바', '아무 릴레이', '', [['', 'AspirantZorbaVendorManifest']]],
  ['honors', RELAY, '중재 명예', '아무 릴레이, 아비터즈 오브 헥시스 방', '', [['', '@hexis 105-157']]],
  ['ergo', RELAY, '에르고 글래스트', '아무 릴레이, 페린 시퀀스 방', '', [['테넷 근접 무기', '@perrin 104-108']]],
  ['hailuk', '지구', '하일루크', '시터스', '', [['낚시 도구, 미끼, 트로피', '@ostron 76-101']]],
  ['hok', '지구', '호크', '시터스', '', [['조우 부품과 아케인', '@ostron 0-38']]],
  ['suumbaat', '지구', '숨바트', '시터스', '', [['채광 도구, 설계도, 장식', '@ostron 39-75'], ['가져가면 평판을 주는 것', '=CetusSyndicate', /Gems/]]],
  ['onkko', '지구', '온코', '시터스, 오퍼레이터로만 입장', '퀘스트 ‘내면의 전쟁’ 뒤', [['', '@quills'], ['가져가면 평판을 주는 것', '=QuillsSyndicate']]],
  ['palladino', '지구', '팔라디노', '아이언 웨이크', '퀘스트 ‘해로우의 사슬’ 뒤', [['', 'IronwakeDondaVendorManifest']]],
  ['modbox', '지구', '모드 상자', '아이언 웨이크, 크레사 탈 근처', '퀘스트 ‘해로우의 사슬’ 뒤', [['손상된 모드 (Flawed)', 'IronwakeFlawedModVendorManifest']]],
  ['nakak', '지구', '나칵', '시터스', '', [['가면과 장식', 'MaskSalesmanManifest']]],
  ['koumei', '지구', "Koumei's Shrine", '시터스', '', [['', 'FiveFatesVendorManifest']]],
  ['teasonai', '지구', '마스터 티소나이', '시터스', '', [['동물 보존 도구와 본드 모드', '@ostron 102-116'], ['동물 플루프', 'Ostron/ConservationRewardsManifest'], ['동물과 유전자 키트', 'Ostron/PetVendorManifest']]],
  ['ordis', '지구', '오디스', '드리프터의 야영지', '', [['', 'AscensionVendorManifest']]],
  ['melica', '지구', '세팔론 멜리카', '유반의 산마루, 자리만 크리살리스', '', [['', 'MelicaVendorManifest']]],
  ['chipper', '지구', '치퍼', '드리프터의 야영지', '칼의 주둔지 2등급부터', [['', '@kahl']]],
  ['zuud', '금성', '루드 주드', '포르투나', '', [['키트건 부품과 아케인', '@solaris 0-31']]],
  ['legs', '금성', '렉스', '포르투나', '', [['모아 부품과 로보틱 무기', '@solaris 33-57']]],
  ['smokefinger', '금성', '스모크핑거', '포르투나', '', [['채광 도구, 설계도, 장식', '@solaris 32,105-128'], ['가져가면 평판을 주는 것', '=SolarisSyndicate', /Gems/]]],
  ['roky', '금성', '로키', '포르투나, 벤트키드 아지트', '', [['', '@ventkids']]],
  ['nightcap', '금성', '나이트캡', '포르투나', '퀘스트 ‘새로운 전쟁’ 뒤', [['', '@nightcap']]],
  ['ticker', '금성', '티커', '포르투나', '', [['장식', 'DebtTokenVendorRepossessionsManifest'], ['차용증서', 'DebtTokenVendorManifest', 'debt'], ['레일잭 승무원', 'RailjackCrewMemberVendorManifest', 'crew'], ['가져가면 평판을 주는 것', '=SolarisSyndicate', /DebtToken/]]],
  ['business', '금성', '비즈니스', '포르투나', '', [['낚시, 동물 보존 도구와 본드 모드', '@solaris 58-104'], ['동물 플루프', 'Solaris/ConservationRewardsManifest'], ['큰 물고기를 가져가면 평판을 주는 것', '=SolarisSyndicate', /Fish/]]],
  ['littleduck', '금성', '리틀 덕', '포르투나', '', [['앰프 부품, 아케인, 의상', '@vox'], ['바뀌는 물건', 'SentientInvasionManifest'], ['가져가면 평판을 주는 것', '=VoxSyndicate']]],
  ['father', '데이모스', '아버지', '네크랄리스크', '', [['무기, 네크라메크 부품, 라보스', '@entrati 0-36'], ['재료를 주고 받는 토큰', 'HivemindCommisionsManifestWeaponsmith', 'give']]],
  ['daughter', '데이모스', '딸', '네크랄리스크', '', [['낚시 도구, 미끼, 트로피', '@entrati 37-53'], ['재료를 주고 받는 토큰', 'HivemindCommisionsManifestFishmonger', 'give']]],
  ['otak', '데이모스', '오탁', '네크랄리스크', '', [['채광 설계도와 성유물 팩', '@entrati 98-108'], ['바뀌는 물건', 'OtakLastWishManifest'], ['재료를 주고 받는 토큰', 'HivemindCommisionsManifestProspector', 'give']]],
  ['grandmother', '데이모스', '할머니', '네크랄리스크', '', [['장식', 'EntratiFragmentVendorProductsManifest'], ['재료를 주고 받는 토큰', 'HivemindCommisionsManifestTokenVendor', 'give'], ['날마다 바뀌는 가족 토큰', 'HivemindTokenVendorManifest', 'give'], ['가져가면 평판을 주는 것', '=EntratiSyndicate']]],
  ['son', '데이모스', '아들', '네크랄리스크', '', [['동물 보존 도구, 인페스티드 동반자, 본드 모드', '@entrati 54-97'], ['동물 플루프', 'Deimos/ConservationRewardsManifest'], ['재료를 주고 받는 토큰', 'HivemindCommisionsManifestPetVendor', 'give']]],
  ['necraloid', '데이모스', '로이드 (네크랄로이드)', '네크랄리스크', '퀘스트 ‘내면의 전쟁’ 뒤', [['네크라메크와 무기', '@necraloid'], ['가져가면 평판을 주는 것', '=NecraloidSyndicate']]],
  ['bird3', '데이모스', '새 3호', '해부의 성역', '퀘스트 ‘벽 속의 속삭임’ 뒤', [['', '@cavia 0-50'], ['바뀌는 장식', 'EntratiLabVendorManifest']]],
  ['loid', '데이모스', '로이드', '해부의 성역', '', [['단테, 오노스, 루복스', '@cavia 51-63'], ['아케인', 'EntratiLabsArcaneShopManifest'], ['재료를 주고 받는 보카', 'EntratiLabsCommisionsManifest', 'give'], ['가져가면 평판을 주는 것', '=EntratiLabSyndicate']]],
  ['roathe', '데이모스', '로스', 'La Cathédrale', '퀘스트 ‘옛 평화’ 뒤', [['이그니아와 마피카', 'TriadPityVendorManifest'], ['용맹의 문장', 'TriadEventVendorManifest'], ['장식', 'TriadDecorationsVendorManifest'], ['아너리아', 'RoatheHonoriaVendorManifest']]],
  ['marie', '데이모스', '마리 르루', 'La Cathédrale', '퀘스트 ‘옛 평화’ 뒤', [['텍톨리스트 유물', 'TriadAntiqueVendorManifest'], ['날마다 바뀌는 교환', 'TriadExchangeVendorManifest']]],
  ['acrithis', '두비리·자리만', '아크리티스', '두비리, 자리만 도미존', '', [['바뀌는 물건', 'AcrithisVendorManifest'], ['쿨레르보의 파멸', 'AcrithisKullervoShopManifest'], ['에니그마 자이럼', 'AcrithisEnigmaGyrumShopManifest'], ['스커틀러 껍데기', 'DuviriMurmurPostEventVendorManifest']]],
  ['cave', '두비리·자리만', '방랑자 근접 무기', '두비리, 테신의 동굴', '', [['', 'DrifterWeaponsVendorManifest']]],
  ['yonta', '두비리·자리만', '아르키메디안 욘타', '자리만 크리살리스', '', [['보루나, 사로팡, 페리게일', '@holdfasts 28-43'], ['바뀌는 물건', 'Zariman/ArchimedeanVendorManifest'], ['재료를 주고 받는 보이드 깃털', 'ZarimanCommisionsManifestArchimedean', 'give'], ['가져가면 평판을 주는 것', '=ZarimanSyndicate']]],
  ['cavalero', '두비리·자리만', '카발레로', '자리만 크리살리스', '', [['인카논 무기, 아케인, 이페메라', '@holdfasts 0-27']]],
  ['hombask', '두비리·자리만', '홈바스크', '자리만 크리살리스', '', [['장식과 배경', '@holdfasts 44-203']]],
  ['eleanor', '홀바니아', '엘레노어', '홀바니아 중앙 쇼핑몰', '', [['아케인과 엘리멘탈 바이스', '@hex 0-8'], ['코다 무기', 'InfestedLichWeaponVendorManifest']]],
  ['amir', '홀바니아', '아미르', '홀바니아 중앙 쇼핑몰', '', [['무기, 사이트-09, 글리프', '@hex 43-65']]],
  ['quincy', '홀바니아', '퀸시', '홀바니아 중앙 쇼핑몰', '', [['스킨, 잉크, 글리프, 배경', '@hex 9-42']]],
  ['aoi', '홀바니아', '아오이', '홀바니아 중앙 쇼핑몰', '', [['소마코드 음악', '@hex 66-89']]],
  ['flare', '홀바니아', '플레어', '홀바니아 중앙 쇼핑몰, 라운드 테이블', '헥스 4등급부터', [['템플, 라이엇-848, 장식', '@hex 134-155']]],
  ['minerva', '홀바니아', '미네르바', '홀바니아 중앙 쇼핑몰, 라운드 테이블', '헥스 5등급부터', [['무기', '@hex 119-133']]],
  ['velimir', '홀바니아', '벨리미르', '홀바니아 중앙 쇼핑몰, 라운드 테이블', '헥스 5등급부터', [['가구와 장식', '@hex 90-118']]],
  ['kaya', '홀바니아', '카야', '홀바니아 중앙 쇼핑몰, 라운드 테이블', '헥스 5등급부터', [['아케인과 필리 팩', '@hex 156-161']]],
  ['neressh', '타우', 'Chief Neressh', 'Perita, World-Seeder Oasis', '퀘스트 ‘Tau’ 뒤', [['', '@glaive 0-34']]],
  ['catulast', '타우', '카튤라스트 (Catulast)', 'Perita, World-Seeder Oasis', '퀘스트 ‘Tau’ 뒤', [['', '@glaive 35-64']]],
  ['takkatamma', '타우', 'Takkatamma', 'Fornax, 마지막 꽃 라운지 (Lastbloom Lounge)', '퀘스트 ‘Tau’ 뒤', [['', '@fornax 0-5']]],
  ['garvon', '타우', '가르본 (Garvon)', 'Fornax, 마지막 꽃 라운지 (Lastbloom Lounge)', '퀘스트 ‘Tau’ 뒤', [['Portau 카드', '@fornax 17-21']]],
  ['vyathan', '타우', 'Vyathan', 'Fornax, 무수 90-BF (Manifold 90-BF)', '퀘스트 ‘Tau’ 뒤', [['', '@fornax 6-16']]],
  ['helamek', '타우', 'Helamek', 'Fornax, 장로 녹원 (Elder Rustgarden)', '퀘스트 ‘Tau’ 뒤', [['', '@fornax 22-94']]],
  ['hunhow', '천왕성', '헌하우', '폰티스 탑', '퀘스트 ‘옥빛의 그림자: 성좌들’ 뒤', [['', 'HunhowVendorManifest']]],
  ['nora', '오비터', '노라 나이트', '나이트웨이브', '', [['크레드 제공품', 'RadioLegionIntermission16VendorManifest']]],
  ['e-nakak', EVENT, '나칵', '시터스', '도그 데이즈', [['', 'WaterFightVendorManifest']]],
  ['e-ticker', EVENT, '티커', '포르투나', '스타 데이즈', [['', 'FortunaValentinesVendorManifest']]],
  ['e-dead', EVENT, '죽은 자의 날 상점', '네크랄리스크', '죽은 자의 날', [['', 'DeimosHalloweenVendorManifest']]],
  ['e-father', EVENT, '아버지', '네크랄리스크', '오르픽스 베놈', [['', 'MechSurvivalVendorManifest']]],
  ['e-ambulas', EVENT, '앰뷸라스 리본 상점', '', '앰뷸라스 리본', [['', 'AmbulasEventVendorManifest']]],
  ['e-claws', EVENT, '여덟 개의 발톱 상점', '', '작전 여덟 개의 발톱', [['', 'DuviriMurmurInvasionVendorManifest']]],
  ['e-cry', EVENT, '가고일의 외침 상점', '', '작전 가고일의 외침', [['', 'EntratiEventVendorManifest']]],
  ['e-belly', EVENT, '짐승의 뱃속 상점', '', '작전 짐승의 뱃속', [['', 'JadeShadowsEventVendorManifest'], ['클랜 보상', 'JadeShadowsEventClanManifest']]],
  ['e-tau', EVENT, '타우로 상점', '', '시대 작전 타우로', [['', 'RoadToTauEventVendorManifest']]],
  ['e-spear', EVENT, '스칼렛 스피어 상점', '', '스칼렛 스피어', [['', 'ScarletSpearManifest']]],
  ['e-atra', EVENT, '아트라멘텀 작전 상점', '', '작전 아트라멘텀', [['', 'ShadowgrapherEventVendorManifest']]],
];
const range = (id, n) => typeof n === 'number' ? [id, n] : n.minValue === n.maxValue ? [id, n.minValue] : [id, n.minValue, n.maxValue], skip = {}, icons = new Set();
const byName = n => n === 'Credits' ? curId('credits') : curId(Object.keys(all).find(k => clean(E[all[k].name]) === n) || stop('재화 없음 ' + n));
const rep = id => curAt['rep:' + id] ??= cur.push(['Standing:' + id, (SYN[id].ko || SYN[id].en) + ' 평판', 's:' + id, REP[id] || stop('평판 ' + id)]) - 1;
const offCur = (id, c) => !c ? rep(id) : TAU[c] ? curAt[c] ??= cur.push([c, ...TAU[c]]) - 1 : byName(REAL[c] || c);
// '@이름 범위': data.js의 그 신디케이트 보상 가운데 이 상인이 파는 것
const used = {};
function bySyn(t, m) {
  const [id, r] = m.split(' '), o = SYN[id].offers, l = (r || `0-${o.length - 1}`).split(',').flatMap(x => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
  for (const i of l) { if (!o[i]) stop(`보상 없음 ${id} ${i}`); if ((used[id] ??= new Set()).has(i)) stop(`두 번 ${id} ${i}`); used[id].add(i); }
  return { t, i: [], s: id, o: l, c: Object.fromEntries([...new Set(l.map(i => o[i][4] || ''))].map(c => [c, offCur(id, c)])) };
}
// '=이름': 가져가면 평판으로 바꿔 주는 것
function byGive(t, m, rx) { return { t, i: [], x: Y[m].medallions.filter(x => !/Universal/.test(x.itemType) && (!rx || rx.test(x.itemType))).map(x => [curId(x.itemType), x.standing]) }; }
const shops = SHOPS.map(([id, area, ko, at, need, secs]) => {
  const g = secs.map(([t, m, how]) => {
    if (m[0] === '@') return bySyn(t, m.slice(1), how);
    if (m[0] === '=') return byGive(t, m.slice(1), how);
    const l = Object.entries(V).filter(([k]) => k.endsWith('/' + m)); if (l.length !== 1) stop('매니페스트 ' + m + ' ' + l.length);
    const v = l[0][1], seen = new Map(), pool = new Map(); let n = 0;
    for (const i of v.items) if (i.numRandomItemPrices) { n = Math.max(n, i.numRandomItemPrices); for (const p of v.randomItemPricesPerBin[i.bin] || []) { const c = curId(p.type), o = pool.get(c), a = p.count.minValue, b = p.count.maxValue; pool.set(c, o ? [Math.min(o[0], a), Math.max(o[1], b)] : [a, b]); } }
    const items = v.items.map(i => {
      let u = st(i.storeItem), num = i.quantity; const task = /\/Tasks\//.test(u) && B[i.storeItem]?.components; if (task) { if (task.length !== 1) stop('묶음 ' + u); u = st(task[0].typeName); num *= task[0].purchaseQuantity; }
      const end = u.split('/').pop(), roll = v.isDynamic && !i.alwaysOffered ? 1 : 0;
      let x = how === 'debt' ? { en: 'Debt-Bond Bundle', ko: '차용증서 묶음', i: key('/Lotus/Types/Items/Solaris/DebtTokenA') } : how === 'crew' ? { en: 'Crew Member', ko: '승무원 고용', i: '' } : name(u);
      if (!x) { (skip[id] ??= []).push(end); return null; }
      if (i.platinum && !i.itemPrices && !i.credits) return null; // 플래티넘 상품은 넣지 않는다
      const price = [...(i.credits ? [range(curId('credits'), i.credits)] : []), ...(i.itemPrices || []).map(p => [curId(p.ItemType), p.ItemCount])];
      if (!price.length && !i.numRandomItemPrices) { (skip[id] ??= []).push('값 없음 ' + end); return null; }
      const h = i.durationHours; return [x.en, x.ko, x.i, num, price, i.numRandomItemPrices || 0, roll && h ? typeof h === 'number' ? [h, h] : [h.minValue, h.maxValue] : roll ? 1 : 0, i.purchaseLimit || 0];
    }).filter(Boolean);
    for (const x of items) { // 같은 물건이 여러 번 나오면 값의 범위로 묶는다
      const k = how && how !== 'give' ? x[0] : x[0] + '|' + x[3] + '|' + JSON.stringify(x[4]) + x[5], o = seen.get(k);
      if (o && how && how !== 'give') { const a = o[4][0], b = x[4][0]; if (a && b) o[4][0] = [a[0], Math.min(a[1], b[1]), Math.max(a[2] ?? a[1], b[2] ?? b[1])]; } else if (!o) seen.set(k, x);
    }
    const out = [...seen.values()]; for (const x of out) if (x[2]) icons.add(x[2]);
    return { t, i: out, ...(how === 'give' ? { n: 1 } : {}), ...(pool.size ? { r: [...pool].map(([c, [a, b]]) => [c, a, b]) } : {}) };
  });
  return { en: id, area, ko, at, need, g };
});
shops.unshift(...LIVE.map(([id, area, ko, at, need, l]) => ({ en: id, area, ko, at, need, g: [], live: l.map(byName) })));
for (const c of cur) if (c[2] !== 'credits' && !/^s:/.test(c[2])) icons.add(c[2]);
const js = `/* tools/shops.mjs가 만든 파일. 원본: npm:warframe-public-export-plus@0.6.16 (MIT, ${LICENSE}) sha512-${SHA512}. 이름의 권리는 Digital Extremes에 있음. */\nwindow.WF_SHOPS=${JSON.stringify({ s: shops, c: cur })};\n`;
fs.writeFileSync(path.join(root, 'shops.js'), js);
const f = path.join(root, 'assets.json'), list = JSON.parse(fs.readFileSync(f, 'utf8'));
list['shops.js'] = { sha256: crypto.createHash('sha256').update(js).digest('hex'), source: `npm:warframe-public-export-plus@0.6.16 (sha512-${SHA512})에서 tools/shops.mjs로 만듦` };
fs.writeFileSync(f, '{\n' + Object.entries(list).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n');
console.log('상점', shops.length, '품목', shops.reduce((n, s) => n + s.g.reduce((m, g) => m + g.i.length, 0), 0), '재화', cur.length, '아이콘', icons.size, '크기', js.length);
for (const id in used) { const n = SYN[id].offers.length - used[id].size; if (n && !['hexis', 'perrin'].includes(id)) stop(`상인이 없는 보상 ${id} ${n}`); }
console.log('뺀 품목', JSON.stringify(skip)); console.log('얻는 곳 없음', [...noAt].join(', '));
