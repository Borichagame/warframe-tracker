// 게임사의 공식 자료(Public Export)에서 warframe-public-export-plus에 아직 없는 워프레임과 무기만 뽑아 official.json을 만든다.
// 사용: node tools/official.mjs <받은 파일 폴더>. 파일 이름은 아래 F의 앞쪽, 주소는 HOST/뒤쪽. 해시가 다르면 멈춘다.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const HOST = 'https://content.warframe.com/PublicExport', NEW = ['Brysko', 'Kullervo Prime'], NEWW = ['Vitrica Prime', 'Rauta Prime', 'Dabormu', 'Rain & Shine', 'Vondar'];
const F = {
  'rec.json': ['ExportRecipes_en.json!00_pMwi+8-0wKYeOrAXqp72qw', '998e6cb0bd1cf5f8e9c1ff9f85292f33483523432b679fc60daee6a97f0b0eff'],
  'res_en.json': ['ExportResources_en.json!00_caOBK2DVQxDnYmv-fT2d8Q', '69e35bf95c14f2f2e9a5a2fb3b23604f2965925f540c9528ac066423f7653d87'],
  'res_ko.json': ['ExportResources_ko.json!00_TwDI-BNjt94nkRMEWP5e+w', 'f290200d7119edcaad73dbcc47977d8e18ab7bad777abcf6cd9da624dcfa1d6f'],
  'wf_en.json': ['ExportWarframes_en.json!00_-o+iVPTB1PNWoj1nuo00qw', '839464ac2e42883711431e950403ffda7f8136ae297c9cb644bf39284f6b6107'],
  'wf_ko.json': ['ExportWarframes_ko.json!00_OAXfvh+3vhEY-7o5YwRFnw', 'e7e6afabdefcf857b10842bd6c5b7f73cab93ccf472d57626018eab331f5d02e'],
  'Keys_ko.json': ['ExportKeys_ko.json!00_HrxCIkXT0BM0kR2GOYwSYg', '7595f11727b850193ed4fd2865625055353e234acd67de82090130727b0f0d06'],
  'Weapons_en.json': ['ExportWeapons_en.json!00_CoKzz7lQN9Nam0+DQ4MuLQ', '627251fdfeada5b20dcbbbbf70d17e2cef42a8ed6e523f65e3c9a3ad22e131a3'],
  'Weapons_ko.json': ['ExportWeapons_ko.json!00_Ad546fB9vd55RPU8KdNHrg', '1b4808e5ca35c2a0b73e87a315a59a888a02747a564ae12b41bc3d78de13ddfa'],
  'man_Q.json': ['ExportManifest.json!00_ehMKQnsEgivLa9zKMNr0HQ', 'f5094baef2765ee4a9c629d8fee53b75f199c4d7398281d0fd912e4ff57e421a'],
};
const src = {}, stop = t => { console.error(t); process.exit(1); };
const P = (f, k) => { const b = fs.readFileSync(path.join(process.argv[2], f)), h = crypto.createHash('sha256').update(b).digest('hex'); if (h !== F[f][1]) stop('원본 해시가 다릅니다: ' + f); src[`${HOST}/Manifest/${F[f][0]}`] = 'sha256-' + h; return Object.fromEntries(JSON.parse(b.toString('utf8').replace(/[\x00-\x1f]/g, ' '))[k].map(x => [x.uniqueName, x])); };
const rec = P('rec.json', 'ExportRecipes'), re = P('res_en.json', 'ExportResources'), rk = P('res_ko.json', 'ExportResources'), we = P('wf_en.json', 'ExportWarframes'), wk = P('wf_ko.json', 'ExportWarframes'), ge = P('Weapons_en.json', 'ExportWeapons'), gk = P('Weapons_ko.json', 'ExportWeapons'), keys = P('Keys_ko.json', 'ExportKeys'), man = P('man_Q.json', 'Manifest');
const out = { warframes: {}, weapons: {}, parts: {}, recipes: {}, resources: {}, icons: {} };
const icon = u => { const [p, h] = man[u].textureLocation.split('!'); out.icons[u] = [p, h]; };
const add = t => { for (const r of Object.values(rec)) if (r.resultType === t) {
  out.recipes[r.uniqueName] = { resultType: t, buildPrice: r.buildPrice, buildTime: r.buildTime, ingredients: r.ingredients.map(({ ItemType, ItemCount }) => ({ ItemType, ItemCount })) };
  for (const i of r.ingredients) if (/\/WarframeRecipes\//.test(i.ItemType)) add(i.ItemType); else if (/\/WeaponParts\//.test(i.ItemType)) { out.parts[i.ItemType] = { en: re[i.ItemType].name, ko: rk[i.ItemType].name }; add(i.ItemType); } else if (/\/Tau/.test(i.ItemType)) { // 타우 재료는 묶음에 없을 수 있다
    out.resources[i.ItemType] = { en: re[i.ItemType].name, ko: rk[i.ItemType].name, where: rk[i.ItemType].description.replace(/\s+/g, ' ').trim().match(/획득 위치: (.+)$|([^.]+)에(?:서|게서) 획득할 수 있습니다\. \(타우\)$/).slice(1).find(Boolean).trim().replace(/( \(타우\))?$/, ' (타우)') }; icon(i.ItemType); }
} };
for (const [u, w] of Object.entries(we)) if (NEW.includes(w.name)) { out.warframes[u] = { en: w.name, ko: wk[u].name, abilities: wk[u].abilities.map(a => a.abilityName) }; icon(u); add(u); }
for (const [u, w] of Object.entries(ge)) if (NEWW.includes(w.name)) { out.weapons[u] = { en: w.name, ko: gk[u].name, cat: w.productCategory, mr: w.masteryReq }; icon(u); add(u); }
if (Object.keys(out.weapons).length !== NEWW.length || Object.keys(out.warframes).length !== NEW.length) stop('못 찾은 워프레임이 있습니다.');
// 자료에 없고 글로만 공개된 것
const notes = 'https://www.warframe.com/en/patch-notes/pc/45-0-0', table = 'https://www.warframe.com/droptables (2026-12-16)';
out.brysko = { helminth: 0, quest: keys['/Lotus/Types/Keys/TauFornaxQuest/TauFornaxQuestKeyChain'].name, bounty: { Neuroptics: 'Lastbloom Lounge', Systems: 'Manifold 90-BF', Chassis: 'Elder Rustgarden' }, level: '55~90', chance: [13.16, 13.89], source: [notes, table] };
fs.writeFileSync(fileURLToPath(new URL('official.json', import.meta.url)), JSON.stringify({ source: src, ...out }, null, 1) + '\n');
console.log(Object.values(out.warframes), Object.values(out.resources), Object.keys(out.recipes).length);
