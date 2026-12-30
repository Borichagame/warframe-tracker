"""얻는 곳에 붙는 행성과 장소의 공식 사진을 받아 img/에 담고 places.js를 만든다.
원본 묶음은 sha512, 이미지는 게임사가 목록에 적어 둔 내용 해시(MD5)로 확인하고, 다르면 멈춘다.
사용: python -I -X utf8 tools/places.py <warframe-public-export-plus-0.6.16.tgz>   (Pillow 필요)"""
import base64, hashlib, io, json, os, re, sys, tarfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
SHA512 = 'p2JQSgFkc+qDLDMcTg8AOhpBVQ+1B1eKdEIlP37GExeDsxXG5FFfy8iNEtuWyHu6YCTYLYiB9T10LB3UQ7Q+zA=='
HOST, TAG = 'https://content.warframe.com/PublicExport', 'tools/places.py'
raw = open(sys.argv[1], 'rb').read()
if base64.b64encode(hashlib.sha512(raw).digest()).decode() != SHA512: sys.exit('원본 해시가 다릅니다. 멈춥니다.')
CACHE = os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), 'icons')
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
I = json.load(tarfile.open(fileobj=io.BytesIO(raw)).extractfile('package/ExportImages.json'))
S = '/Lotus/Interface/Icons/StoreIcons/'
T = lambda n: S + f'ShipDecos/PlanetTrophy/{n}TrophyBronze.png'
C = lambda n: S + f'Captura/{n}.png'
# 행성. 이름은 드롭 위치와 재료 설명에 쓰인 것과 같아야 한다
PLANET = {'수성': 'Mercury', '금성': 'Venus', '지구': 'Earth', '루아': 'Lua', '화성': 'Mars', '포보스': 'Phobos', '데이모스': 'Deimos', '세레스': 'Ceres', '목성': 'Jupiter', '유로파': 'Europa', '토성': 'Saturn', '천왕성': 'Uranus',
  '해왕성': 'Neptune', '명왕성': 'Pluto', '세드나': 'Sedna', '에리스': 'Eris', '보이드': 'Void', '쿠바 요새': 'KuvaFortress', '자리만': 'Zariman', '두비리': 'Duviri', '홀바니아': '1999', 'Perita': 'Perita', '베일 프록시마': 'DeepSpace'}
# 장소: [이름, 있는 곳, 글에서 찾을 말(정규식), 사진]. 위에 있는 것부터 맞춰 본다
PLACE = [
  ['스틸 메리디안 개리슨', '릴레이 동쪽 윙', '스틸 메리디안 개리슨', C('CressasGarrison')],
  ['아비터 재판소', '릴레이 동쪽 윙', '아비터 재판소', C('ArbitersTribunal')],
  ['수다의 데이터스케이프', '릴레이 동쪽 윙', '수다의 데이터스케이프', C('CephalonSudasDatascape')],
  ['페린 시퀀스 회의실', '릴레이 서쪽 윙', '페린 시퀀스 회의실', C('ErgosBoardroom')],
  ['레드 베일 바인딩', '릴레이 서쪽 윙', '레드 베일 바인딩', C('RedVeilBlinding')],
  ['뉴 로카 안식처', '릴레이 서쪽 윙', '뉴 로카 안식처', C("NewLokaAmaryn'sRetreat")],
  ['홀바니아', '', '템포럴 아르키메디아', T('1999')],
  ['다크 리프랙토리', '데이모스', '다크 리프랙토리|페리타 반란|디센디아', T('Deimos')],
  ['아이돌론의 평원', '지구', '아이돌론(?:의)? 평원|(?:^|[^가-힣])평원', C('PlainsOfEidolonLandscape')],
  ['시터스', '지구', '시터스|콘주|하일루크|숨바트', C('CetusTown')],
  ['드리프터의 야영지', '지구', "드리프터의 야영지|Drifter's Camp", C('DrifterCamp')],
  ['아이언 웨이크', '지구', '아이언 웨이크', C('IronwakeHub')],
  ['지하 광산', '금성, 포르투나 아래', '지하 광산', C('DeepminesColony')],
  ['오브 협곡', '금성', '오브 협곡|익스플로이터', C('VallisLandscape')],
  ['포르투나', '금성', '포르투나|유디코|리틀 덕', C('FortunaTown')],
  ['캠비온 퇴적지', '데이모스', '캠비온|격리 금고', C('DeimosCambionDriftLandscape')],
  ['네크랄리스크', '데이모스', '네크랄리스크', C('DeimosNecarliskHub')],
  ['해부의 성역', '데이모스', '해부의 성역|카비아|피보나치', C('Entrati/HubLabMITW')],
  ['알브레히트의 연구실', '데이모스', '알브레히트의 연구실|연구실 미션|심층 아르키메디아|네트라셀', C('Entrati/Archive')],
  ['오로킨 금고', '데이모스', '오로킨 금고', C('OrokinDerelicPlaza')],
  ['오로킨 폐함선', '데이모스', '오로킨 폐함선', C('OrokinDerelicPlaza')],
  ['크리살리스', '자리만', '크리살리스|자리만 의뢰', C('Zariman/ZarParkHub')],
  ['도미존', '자리만', '도미존', C('Zariman/ZarApartment')],
  ['테신의 동굴', '두비리', '테신의 동굴', C('Duviri/DuviriTeshinsCave')],
  ['두비리 지하실', '두비리', '지하실|순환로', C('Duviri/DuviriArenaTown')],
  ['쿨레르보의 요새', '두비리', '쿨레르보', C('Duviri/DuviriIsleSignatureDungeon')],
  ['섬을 엮는 자의 섬', '두비리', '섬을 엮는 자', C('Duviri/DuviriIsleCapJ')],
  ['중앙 쇼핑몰', '홀바니아', '중앙 쇼핑몰|헥스 의뢰|의뢰 게시판', C('1999/VaniaConMallStargla')],
  ['폰티스 탑', '천왕성 프록시마', '폰티스 탑', C('JS2Hub')],
  ['유반의 산마루', '', '유반의 산마루|얼음의 결속', C('TWWMountainPeakHub')],
  ['La Cathédrale', '', 'La Cathédrale', C('Tau/OldPeace/PhotoboothTileTauOldPeaceCathedral1799ProtoframeRoom')],
  ['베스퍼 릴레이', '금성', '베스퍼 릴레이|폴리의 사냥', C('MuseHub')],
  ['릴레이', '수성, 금성, 지구, 토성, 명왕성', '아무 릴레이|2주에 한 번 오는', C('HydroidRelay')],
  ['생츄어리', '릴레이, 세팔론 시마리스', '생[츄추]어리', C('SimarisOnslaught')],
  ['그라넘 보이드', '코퍼스 함선에서 입장', '그라넘 보이드', C('GranumVoidPurgatory')],
]
CUT = {'1999': .57} # 저절로 못 찾는 것만 비율로
def cut(im, n): # 받침대와 만나는 가장 좁은 줄에서 자른다
    w, h = im.size; a = im.getchannel('A').point(lambda v: 255 * (v > 90))
    row = [sum(1 for v in a.crop((0, y, w, y + 1)).tobytes() if v) for y in range(h)]
    return int(h * CUT[n]) if n in CUT else min(range(int(h * .45), int(h * .88)), key=lambda y: (row[y], y))
use = {k: T(v) for k, v in PLANET.items()} | {p[0]: p[3] for p in PLACE}
def get(ic):
    h = I[ic]['contentHash']; f = os.path.join(CACHE, h + ic[-4:])
    b = open(f, 'rb').read() if os.path.exists(f) else urllib.request.urlopen(urllib.request.Request(f'{HOST}{ic}!{h}', headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
    if '00_' + base64.b64encode(hashlib.md5(b).digest()).decode().rstrip('=').replace('/', '-') != h: raise SystemExit('해시 다름: ' + ic)
    if not os.path.exists(f): open(f, 'wb').write(b)
    im = Image.open(io.BytesIO(b)).convert('RGBA'); size = im.size
    if '/Captura/' in ic: # 장소 사진은 3:2로 가운데를 자른다
        w, h2 = im.size; t = min(h2, w * 2 // 3); im = im.crop(((w - t * 3 // 2) // 2, (h2 - t) // 2, (w + t * 3 // 2) // 2, (h2 + t) // 2)); im.thumbnail((240, 160), Image.LANCZOS)
    else: # 행성 모형은 받침대를 잘라 낸다
        im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox()); n = re.search(r'/(\w+?)Trophy', ic).group(1); im = im.crop((0, 0, im.size[0], cut(im, n))); im = im.crop(im.getbbox()); im.thumbnail((160, 160), Image.LANCZOS)
    o = io.BytesIO(); im.save(o, 'WEBP', quality=80, method=6); return ic, o.getvalue(), size
with ThreadPoolExecutor(8) as x: got = {ic: (b, s) for ic, b, s in x.map(get, sorted(set(use.values())))}
assets = json.load(open('assets.json', encoding='utf8'))
for f in [f for f, a in assets.items() if TAG in a['source']]:
    del assets[f]
    if f.startswith('img/') and os.path.exists(f): os.remove(f)
name = {}
for ic, (b, s) in got.items():
    h = hashlib.sha256(b).hexdigest(); name[ic] = h[:16]; open(f'img/{h[:16]}.webp', 'wb').write(b)
    assets.setdefault(f'img/{h[:16]}.webp', {'sha256': h, 'source': f'{HOST}{ic}!{I[ic]["contentHash"]} ({TAG}로 줄임)'})
js = json.dumps({'p': {k: name[T(v)] for k, v in PLANET.items()}, 's': [[n, at, rx, name[ic]] for n, at, rx, ic in PLACE]}, ensure_ascii=False, separators=(',', ':'))
out = f'/* {TAG}가 만든 파일. 행성과 장소의 사진. 원본 주소는 assets.json. 이미지의 권리는 Digital Extremes에 있음. */\nwindow.WF_PLACES={js};\n'.encode()
open('places.js', 'wb').write(out)
assets['places.js'] = {'sha256': hashlib.sha256(out).hexdigest(), 'source': f'npm:warframe-public-export-plus@0.6.16 (sha512-{SHA512})에서 {TAG}로 만듦'}
open('assets.json', 'w', encoding='utf8', newline='').write('{\n' + ',\n'.join(json.dumps(k) + ': ' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in assets.items()) + '\n}\n')
print('사진', len(got), sum(len(b) for b, s in got.values()), {s for b, s in got.values()})
