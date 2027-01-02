"""시마리스 일일 신디시스 타겟과 나오는 노드 표 synth.js를 만든다. 원본 묶음의 해시가 다르거나, 노드의 미션 종류가 적어 둔 것과 달라졌으면 멈춘다.
이름, 행성, 미션, 레벨은 공식 자료에서 가져온다. 어느 노드에 나오는지는 공식 자료에 없어 플레이어 기록을 보고 골랐다:
https://steamcommunity.com/sharedfiles/filedetails/?id=666483447
사용: python -I -X utf8 tools/synth.py <warframe-public-export-plus-0.6.16.tgz>"""
import base64, hashlib, io, json, os, sys, tarfile
SHA512 = 'p2JQSgFkc+qDLDMcTg8AOhpBVQ+1B1eKdEIlP37GExeDsxXG5FFfy8iNEtuWyHu6YCTYLYiB9T10LB3UQ7Q+zA=='
raw = open(sys.argv[1], 'rb').read()
if base64.b64encode(hashlib.sha512(raw).digest()).decode() != SHA512: sys.exit('원본 해시가 다릅니다. 멈춥니다.')
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
tar = tarfile.open(fileobj=io.BytesIO(raw))
R = lambda f: json.load(tar.extractfile(f'package/{f}.json'))
EN, KO = R('dict.en'), R('dict.ko')
# 타겟: 추천 노드가 맨 앞. 끝의 ?는 기록이 적은 것
T = {
  '그리니어': {'Arid Eviscerator': 'Ara', 'Ballista': 'Lex Mantle', 'Bombard': 'Lex Nuovo Ker', 'Butcher': 'Mantle Elion Rusalka', 'Commander': 'Telesto', 'Drahk Master': 'Cassini Anthe',
    'Eviscerator': 'Lex Ara Ker', 'Guardsman': 'Lex Nuovo Ludi', 'Heavy Gunner': 'Lex Rusalka Elion', 'Hellion': 'Ara Lex', 'Lancer': 'Pantheon Cassini', 'Napalm': 'Cassini Naga', 'Scorch': 'Cassini Anthe Dione',
    'Scorpion': 'Lex Cassini Numa', 'Seeker': 'Lex', 'Shield Lancer': 'Cassini Elion', 'Trooper': 'Mantle Cassini Numa'},
  '코퍼스': {'Anti MOA': 'Baal Zeipel ?', 'Crewman': 'Copernicus ?', 'Elite Crewman': 'Copernicus Zeipel', 'Fusion MOA': 'Abaddon Galatea Kokabiel', 'MOA': 'Venera Linea E_Gate', 'Nullifier Crewman': 'Abaddon Orias Regna'},
  '인페스티드': {'Ancient Disruptor': 'Isos Tikal Terminus', 'Ancient Healer': 'Hepit ?', 'Boiler': 'Isos Horend Cholistan', 'Brood Mother': 'Isos Tikal', 'Charger': 'Isos Terminus', 'Crawler': 'Isos Tikal Brugia',
    'Leaper': 'Isos Tikal', 'Runner': 'Saxis Phlegyas ?', 'Swarm-Mutalist MOA': 'Isos Brugia'},
  '커럽티드': {'Corrupted Ancient': 'Hepit Stribog', 'Corrupted Bombard': 'Oxomoco Marduk', 'Corrupted Butcher': 'Hepit Teshub', 'Corrupted Crewman': 'Hepit Teshub', 'Corrupted Heavy Gunner': 'Hepit Ukko',
    'Corrupted Lancer': 'Hepit Ukko', 'Corrupted Nullifier': 'Oxomoco Marduk'},
}
TYPE = dict(CAPTURE='Ara Lex Mantle Elion Cassini Copernicus Abaddon Galatea Venera Isos Horend Hepit Ukko', EXTERMINATION='Telesto Pantheon Baal E_Gate Saxis Phlegyas Oxomoco Teshub', RESCUE='Nuovo Anthe Naga Numa Zeipel Linea Orias Regna Brugia',
  SABOTAGE='Ker Rusalka Kokabiel Terminus Stribog Marduk', INTEL='Dione', RETRIEVAL='Ludi', EXCAVATE='Tikal Cholistan')
type_ = {n.replace('_', ' '): 'MT_' + t for t, l in TYPE.items() for n in l.split()}
node = {}
for r in R('ExportRegions').values():
    n = EN.get(r['name'], '')
    if n in type_ and r['systemIndex'] < 30: node.setdefault(n, []).append(r)
bad = [f'{n}: {[r["missionType"] for r in node.get(n, [])]}' for n, t in type_.items() if [r['missionType'] for r in node.get(n, [])] != [t]]
if bad: sys.exit('노드가 바뀌었습니다: ' + ', '.join(bad))
name = {}
for v in R('ExportEnemies')['avatars'].values():
    if v.get('icon'): name.setdefault(EN.get(v['name'], '').lower().replace('swarm mutalist', 'swarm-mutalist'), KO.get(v['name']))
names = list(type_); at = {n: i for i, n in enumerate(names)}
out = {'t': [], 'n': [[n, KO[node[n][0]['systemName']], KO[node[n][0]['missionName']], node[n][0]['minEnemyLevel'], node[n][0]['maxEnemyLevel']] for n in names]}
for g, l in T.items():
    rows = []
    for en, s in l.items():
        if not name.get(en.lower()): sys.exit('이름 없음: ' + en)
        s = s.split(); few = '?' in s
        rows.append([en, name[en.lower()], [at[x.replace('_', ' ')] for x in s if x != '?'], *([1] if few else [])])
    out['t'].append([g, sorted(rows, key=lambda r: r[1])])
js = ('/* tools/synth.py가 만든 파일. 시마리스 신디시스 타겟과 나오는 노드. t: [무리, [[영문, 한글, [노드 번호, 추천이 먼저], 기록이 적으면 1]]], n: [노드, 행성, 미션, 레벨] */\nwindow.WF_SYNTH=' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\n').encode()
open('synth.js', 'wb').write(js)
a = json.load(open('assets.json', encoding='utf8'))
a['synth.js'] = {'sha256': hashlib.sha256(js).hexdigest(), 'source': f'npm:warframe-public-export-plus@0.6.16 (sha512-{SHA512})에서 tools/synth.py로 만듦'}
open('assets.json', 'w', encoding='utf8', newline='').write('{\n' + ',\n'.join(json.dumps(k) + ': ' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in a.items()) + '\n}\n')
print('타겟', sum(len(r) for _, r in out['t']), '노드', len(names), '크기', len(js))
