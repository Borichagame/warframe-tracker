"""할 일과 상인·얼럿에 쓰는 공식 이미지를 받아 img/에 담고 icons.js를 만든다.
원본 묶음은 sha512, 이미지는 게임사가 목록에 적어 둔 내용 해시(MD5)로 확인하고, 다르면 멈춘다.
사용: python -I -X utf8 tools/icons.py <warframe-public-export-plus-0.6.16.tgz>   (Pillow 필요)"""
import base64, hashlib, io, json, os, re, sys, tarfile, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
SHA512 = 'p2JQSgFkc+qDLDMcTg8AOhpBVQ+1B1eKdEIlP37GExeDsxXG5FFfy8iNEtuWyHu6YCTYLYiB9T10LB3UQ7Q+zA=='
HOST, TAG = 'https://content.warframe.com/PublicExport', 'tools/icons.py'
raw = open(sys.argv[1], 'rb').read()
if base64.b64encode(hashlib.sha512(raw).digest()).decode() != SHA512: sys.exit('원본 해시가 다릅니다. 멈춥니다.')
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
tar = tarfile.open(fileobj=io.BytesIO(raw))
R = lambda f: json.load(tar.extractfile(f'package/{f}.json'))
I, E = R('ExportImages'), R('dict.en')
NEW = json.load(open('tools/official.json', encoding='utf8')) # 묶음에 아직 없는 워프레임과 재료
for p, h in NEW['icons'].values(): I[p] = {'contentHash': h}
def find(icon):
    for k in (icon, (icon or '')[:-4] + '.jpg'):
        if I.get(k, {}).get('contentHash'): return k
def key(s):  # live.js의 nameKey와 같아야 한다
    x = 2166136261
    for c in s: x = (x ^ ord(c)) * 16777619 & 0xffffffff
    r = ''
    while x: x, d = divmod(x, 36); r = '0123456789abcdefghijklmnopqrstuvwxyz'[d] + r
    return r or '0'
item, act, own = {}, {}, {}
GJ = json.loads(re.search(r'window\.WF_GEAR=(.*);\s*$', open('gear.js', encoding='utf8').read()).group(1)) # 무기와 동반자 화면
GMAT, GEAR = {m[2] for m in GJ['m']}, {o['i'] for g in GJ['w'] + GJ['c'] + GJ['p'] for o in g}
SHOP = set() # 상점 화면의 품목과 재화 열쇠
for g in json.loads(re.search(r'window\.WF_SHOPS=(.*);\s*$', open('shops.js', encoding='utf8').read()).group(1))['s']: SHOP |= {i[2] for x in g['g'] for i in x['i']}
SHOP |= {c[2] for c in json.loads(re.search(r'window\.WF_SHOPS=(.*);\s*$', open('shops.js', encoding='utf8').read()).group(1))['c']}
SPECIAL = re.compile(r"VoidTrader|Baro|Prisma|Prime|Ki'?teer", re.I)
PICK = {'Weapons': None, 'Warframes': None, 'Sentinels': None, 'Arcanes': None, 'Relics': re.compile('Bronze$'), 'Bundles': re.compile('MegaPrimeVault'),
        'Resources': re.compile(r'MiscItems|/Research/|Recipes/|TauPerita|HighMoon|' + SPECIAL.pattern, re.I), 'Customs': SPECIAL, 'Flavour': SPECIAL, 'Gear': SPECIAL, 'Upgrades': re.compile('/Expert/')}
for f, rx in PICK.items():
    for k, v in R('Export' + f).items():
        ic = find(v.get('icon'))
        if ic and (not rx or key(k) in GMAT or key(k) in GEAR or rx.search(k) or (f != 'Relics' and (rx.search(ic) or rx.search(E.get(v.get('name'), ''))))): item[k] = ic
for k, v in R('ExportRecipes').items():
    if k not in item and v.get('resultType') in item: item[k] = item[v['resultType']]
# 의뢰 보상
JOBS = re.compile(r'/MissionDecks/(?:(?:Eidolon|Venus|Zariman)JobMissionRewards|EntratiLabJobMissionReward|DeimosMissionRewards|1999MissionRewards/Tier\w+$)')
rew = {r['type'].replace('/StoreItems/', '/') for k, v in R('ExportRewards').items() if JOBS.search(k) for s in v for r in s}
for f in ('Resources', 'Upgrades', 'Weapons', 'Gear', 'Customs', 'Flavour'):
    for k, v in R('Export' + f).items():
        if k in rew and k not in item and find(v.get('icon')): item[k] = find(v['icon'])
# 워프레임 제작 재료
rec = R('ExportRecipes'); made = {}
for v in rec.values(): made.setdefault(v['resultType'], v)
todo, seen = [k for k, v in R('ExportWarframes').items() if v.get('productCategory') == 'Suits'], set()
while todo:
    for i in made.get(todo.pop(), {}).get('ingredients', []):
        t = i['ItemType']
        if t not in seen: seen.add(t); todo += [t] if re.search('/WarframeRecipes/|BardQuestSequencer', t) else []
for f in ('Resources', 'Gear'):
    for k, v in R('Export' + f).items():
        if k in seen and k not in item and find(v.get('icon')): item[k] = find(v['icon'])
for k, (p, h) in NEW['icons'].items(): item[k] = p
for f in [n[8:-5] for n in tar.getnames() if re.match(r'package/Export\w+\.json$', n) and not re.search('Vendors|Rewards|Images|Recipes|Codex|Challenges', n)]: # 상점 품목
    d = R(f)
    for k, v in d.items() if isinstance(d, dict) else ():
        if isinstance(v, dict) and k not in item and key(k) in SHOP and find(v.get('icon')): item[k] = find(v['icon'])
for k, v in R('ExportNightwave')['challenges'].items():
    ic = find(v.get('icon'))
    if ic: act[k.split('/')[-1].lower()] = ic
P = '/Lotus/Interface/Icons/'; S = P + 'StoreIcons/'; G = '/Lotus/Interface/Graphics/Helminth/ArchonShards/ArchonShard'
OWN = dict(sortie=P + 'Episodes/Hardcore/Sortie.png', nwday=P + 'Player/NoraNightGlyphB.png', nwweek=P + 'Player/NoraNightGlyphB.png', incursion=S + 'Currency/SteelEssence.png',
  focus=S + 'Operator/FocusLenses/FocusLensMadurai.png', simaris=P + 'Player/Syndicates/CephalonSimarisAvatar.png', archon=P + 'Episodes/Hardcore/ArchonHunter.png',
  netracell=S + 'MiscItems/WeaponsArcaneMelee.png', deep=G + 'AmarMythicGlow.png', temporal=G + 'BorealMythicGlow.png', circuit=S + 'Resources/Duviri/DuviriWyrmsoul.png',
  circuithard=P + 'Episodes/Hardcore/CompleteSteelPathMissions.png', descendia=P + 'Player/StarDaysRoatheGlyph.png', calendar=P + 'Player/1999Aoi.png', maroo=P + 'Player/GlyphComic05.png',
  clem=P + 'Player/GlyphClem.png', teshin=P + 'Player/VEDTeshin.png', palladino=S + 'Consumables/RivenFragment.png', bird3=P + 'Player/EventGlyphCaviaBirdThree.png',
  yonta=S + 'Resources/Zariman/ZarimanDogTagRare.png', acrithis=S + 'Captura/Duviri/DuviriDragonArena.png', syndicate=P + 'Episodes/Weekly/SyndicateDailies.png',
  baro=P + 'Player/BaroKiteerAvatar.png', varzia=S + 'MarketBundles/MegaPrimeVault/Varzia.png', darvo=S + 'ShipDecos/Bobbleheads/BobbleheadDarvo.png',
  duviri=S + 'Cosmetics/Sigils/DuviriDragonSigil.png', Omnia=P + 'Episodes/Weekly/UnlockRelics.png', credits=S + 'Currency/GenericCreditIcon.png', endo=R('ExportFusionBundles')['/Lotus/Upgrades/Mods/FusionBundles/RareFusionBundle']['icon'],
  syndmission=P + 'Episodes/Weekly/SyndicateDailies.png', firstwin=S + 'Currency/GenericCreditIcon.png', kim=P + 'Player/AmirPixelGlyph.png', tauincursion=S + 'Resources/Tau/TwelveResourceCurrencyItem.png',
  acrithisday=S + 'Captura/Duviri/DuviriDragonArena.png', marie=P + 'Player/TennobaumMarieGlyph.png', descendiahard=P + 'Player/StarDaysRoatheGlyph.png', icebind=S + 'PlayerShip/Railjack/HoodOrnament/CryobellHoodOrnament.png',
  invigoration=S + 'Resources/CraftingComponents/InfestedFoundryArchonShardUpgradeFeatureItem.png', eximus=S + 'Gear/Spawners/SurgeEximusBall.png', clan=S + 'Cosmetics/Sigils/ClanSigilBasic.png', kaya=S + 'Resources/1999Wf/PixChip.png',
  natahgasa=S + 'Resources/CraftingComponents/OmegaForma.png', catulast=S + 'Currency/Aya.png', kuvashop=S + 'Resources/EntropicKuva.png', kdrive=S + 'Hoverboard/Scrawl/HoverboardStickerA.png', ticker=P + 'Player/StarDaysTicker2023512.png',
  otak=P + 'Player/Xmas20Otak.png', grandmother=P + 'Player/Xmas20GMother.png', son=P + 'Player/Xmas20Son.png', father=P + 'Player/Xmas20Father.png', loid=S + 'ShipDecos/Posters/LoidPortrait.png', hunhow=S + 'Resources/Quests/HunhowTrinket.png',
  eleanor=P + 'Player/EleanorAccoladeGlyph.png', ordis=P + 'Player/ConqueraOrdisGlyph.png', littleduck=P + 'Player/CommunityLittleDuckGraffitiGlyph.png', business=P + 'Syndicates/FactionSigilBusiness.png', koumei=P + 'Player/KoumeiAvatarBright.png',
  zorba=S + 'Cosmetics/Syandanas/ZorbaScarf.png', melica=S + 'Captura/Zariman/ZarMelicaLab.png',
  hailuk=S + 'ShipDecos/Bobbleheads/BobbleheadOstHaiLuk.png', hok=S + 'ShipDecos/Bobbleheads/BobbleheadOstHok.png', cavalero=P + 'Player/CommunityCavaleroGraffitiGlyph.png', daughter=P + 'Player/Xmas20Daughter.png',
  aoi=P + 'Player/AoiPixelGlyph.png', quincy=P + 'Player/QuincyPixelGlyph.png', flare=P + 'Player/FlarePixelGlyph.png', minerva=P + 'Player/MinervaPixelGlyph.png', velimir=P + 'Player/VelimirPixelGlyph.png', kayaface=P + 'Player/KayaPixelGlyph.png')
for n, ic in OWN.items():
    if find(ic): own[n] = find(ic)
    else: print('이미지 없음:', n, [k for k in I if 'redit' in k and 'contentHash' in I[k]][:12] if n == 'credits' else ic)
for v in R('ExportRelics').values():
    if v.get('era') and find(v.get('icon')): own.setdefault(v['era'], find(v['icon']))
BIG = {item[k] for k, v in R('ExportWarframes').items() if v.get('productCategory') == 'Suits' and k in item} | {NEW['icons'][k][0] for k in NEW['warframes']} # 워프레임 화면에서 크게 보여 준다
GEAR = {ic for k, ic in item.items() if key(k) in GEAR} # 타일 크기에 맞춘다
def get(ic):
    want = I[ic]['contentHash']; cache = os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])) if os.path.isabs(sys.argv[1]) else '.', 'icons', want + ic[-4:])
    b = open(cache, 'rb').read() if os.path.exists(cache) else None
    for n in range(3):
        if b is not None: break
        try: b = urllib.request.urlopen(urllib.request.Request(f'{HOST}{ic}!{want}', headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
        except OSError:
            if n == 2: raise
            time.sleep(1 + n)
    if '00_' + base64.b64encode(hashlib.md5(b).digest()).decode().rstrip('=').replace('/', '-') != want: raise SystemExit('해시 다름: ' + ic)
    if not os.path.exists(cache): os.makedirs(os.path.dirname(cache), exist_ok=True); open(cache, 'wb').write(b)
    px = 320 if ic in BIG else 256 if ic in GEAR else 112; small = f'{cache[:-4]}.{px}.webp' # 줄인 결과도 남겨 두고 다시 쓴다
    if os.path.exists(small): return ic, open(small, 'rb').read()
    im = Image.open(io.BytesIO(b)).convert('RGBA'); im.thumbnail((px, px), Image.LANCZOS)
    o = io.BytesIO(); im.save(o, 'WEBP', quality=78, method=6); open(small, 'wb').write(o.getvalue()); return ic, o.getvalue()
need = sorted({*item.values(), *act.values(), *own.values()}); print('이미지', len(need), flush=True)
with ThreadPoolExecutor(16) as x: got = list(x.map(get, need))
assets = json.load(open('assets.json', encoding='utf8'))
for f in [f for f, a in assets.items() if TAG in a['source']]:
    del assets[f]
    if f.startswith('img/') and os.path.exists(f): os.remove(f)
files, idx, size = [], {}, 0
for ic, b in got:
    h = hashlib.sha256(b).hexdigest(); n = h[:16]
    if n not in files: files.append(n); size += len(b); open(f'img/{n}.webp', 'wb').write(b)
    idx[ic] = files.index(n)
    assets.setdefault(f'img/{n}.webp', {'sha256': h, 'source': f'{HOST}{ic}!{I[ic]["contentHash"]} ({TAG}로 줄임)'})
m = {}
for k, ic in item.items():
    if m.setdefault(key(k), idx[ic]) != idx[ic]: sys.exit('키 충돌 ' + k)
js = json.dumps({'f': files, 'm': m, 'a': {k: idx[v] for k, v in act.items()}, 't': {k: idx[v] for k, v in own.items()}}, separators=(',', ':'), ensure_ascii=False)
out = f'/* {TAG}가 만든 파일. img/의 webp 이름(내용의 SHA-256 앞 16자리)과 쓰는 곳. 원본 주소는 assets.json. 이미지의 권리는 Digital Extremes에 있음. */\nwindow.WF_ICONS={js};\n'.encode()
open('icons.js', 'wb').write(out)
assets['icons.js'] = {'sha256': hashlib.sha256(out).hexdigest(), 'source': f'npm:warframe-public-export-plus@0.6.16 (sha512-{SHA512})에서 {TAG}로 만듦'}
open('assets.json', 'w', encoding='utf8', newline='').write('{\n' + ',\n'.join(json.dumps(k) + ': ' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in assets.items()) + '\n}\n')
print('파일', len(files), f'{size / 1e6:.1f}MB', 'icons.js', len(out))
