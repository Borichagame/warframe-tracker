'use strict';
// 승급 재료 설명. 이름: [무엇인지, 어디서(짧게), [얻는 방법...]]
// 출처: WARFRAME Wiki(CC BY-NC-SA 3.0)와 게임 내 한국어 설명을 바탕으로 새로 요약
window.WF_MAT = (() => {
  const voca = (n, t) => [`제작과 카비아 평판 교환에 쓰는 보이드어 석판 (${n})`, '데이모스 알브레히트의 연구실', ['연구실 미션 맵 곳곳에서 줍기 (추천: Nex 섬멸)', `피보나치의 ${t} 의뢰 보상`, '로이드에게서 8시간마다 1개 구매']];
  const plume = (rar, how) => [`홀드패스트 평판으로 바꾸는 보이드 천사의 깃털 (${rar})`, '자리만', [...how, '아르키메디안 욘타에게서 8시간마다 1개 구매']];
  const plumeMap = (rar, t) => plume(rar, ['자리만 미션 맵 곳곳에서 줍기 (추천: 할라코 외곽 섬멸)', `퀸의 티어 ${t} 의뢰 보상`]);
  const bond = (kind, t) => [`솔라리스 주민의 ${kind} 빚 문서`, '금성 오브 협곡 의뢰', [`유디코의 ${t}단계 의뢰 보상 (한 번에 2장)`, '포르투나의 티커에게서 구매']];
  const toroid = (place, spider) => ['복스 솔라리스와 퀼이 찾는 희귀 장치', `금성 오브 협곡 ${place}`, [`${place} 주변의 적 처치`, `${spider} 라크노이드 처치`, '오브 협곡 동굴에서 줍기']];
  const heist = (what, price, r) => [what, '금성 포르투나 리틀 덕', [`리틀 덕에게서 평판 ${price}에 구매 (복스 솔라리스 ${r}등급부터)`, '오브 협곡 강탈 의뢰 보상']];
  const matrix = (what, t, how) => [what, '데이모스 캠비온 퇴적지 격리 금고', [how, `티어 ${t} 격리 금고를 지키는 네크라메크 처치 (확정 드롭)`]];
  const hex = t => ['레티와 교환하면 헥스 평판을 주는 보물', '1999 홀바니아', ['홀바니아 미션 맵 곳곳에서 줍기 (끝이 정해진 미션 추천)', ...(t ? [`의뢰 게시판의 티어 ${t} 의뢰 보상`] : [])]];
  const holl = (what, how = '적 처치, 보관함 부수기') => [what, '1999 홀바니아', [how]];
  const fatherBp = (weapon, price, r) => [`${weapon} 부품의 설계도. 조립하지 않은 설계도 그대로 냅니다`, '데이모스 네크랄리스크 아버지', [`아버지에게서 평판 ${price}에 구매 (엔트라티 ${r}등급부터)`]];
  const mutagen = kind => [`${kind} 동반자를 만들 때 쓰는 돌연변이원의 설계도`, '데이모스 네크랄리스크 아들', ['아들에게서 평판 4,000에 구매 (엔트라티 3등급부터)']];
  const tag = kind => [`데이모스 야생동물 ${kind}의 포획 증표`, '데이모스 캠비온 퇴적지', [`${kind}를 마취 소총으로 산 채로 포획. 포획 품질에 따라 1~3개`]];
  const family = (who, how) => [`엔트라티 가족 ${who}의 신뢰를 나타내는 토큰`, '데이모스 네크랄리스크', [how, '캠비온 퇴적지에 드물게 떨어진 토큰 줍기']];
  const gem = ['희귀 보석 원석. 제련하지 않은 상태로 냅니다', '지구 아이돌론의 평원', ['파란 광맥 채굴. 어드밴스드 노잠 커터나 썬포인트 플라즈마 드릴 필요', '터스크 썸퍼 불 처치']];
  const bug = (how) => ['Cleaving Glaive 평판으로 바꾸는 곤충 표본', '타우 Perita', how];
  const card = (rank, lvl) => [`Fornax Alliance 평판으로 바꾸는 Portau 카드 (${rank})`, '타우 Fornax', [...(lvl ? [`Fornax 레벨 ${lvl} 의뢰 보상 (한 번에 4장)`] : []), 'Fornax 미션과 Nightwalk 중 줍기', 'Lastbloom Lounge의 Garvon에게서 하루 1장 구매']];
  const M = {
    'Salvage': ['난파선에서 나온 고가의 금속. 흔한 자원', '화성 · 목성 · 세드나', ['적 처치, 보관함 부수기', '추천: 목성 Cameria, 화성 Wahiba (생존)']],
    'Morphics': ['오로킨 기술로 보이는 무정형 고체. 희귀 자원', '수성 · 화성 · 포보스 · 유로파 · 명왕성', ['적 처치. 화성에서 더 잘 나옵니다', '일부 암살 미션 보스 처치', '추천: 화성 Hellas (섬멸), Wahiba (생존)']],
    'Forma': ['장비의 극성을 바꾸는 합금. 완성품을 냅니다', '보이드 성유물', ['보이드 균열에서 성유물을 열어 설계도 획득 후 주조소에서 제작', '마켓에서 완성품 구매 (20 플래티넘)', '나이트웨이브 보상으로 가끔 획득']],
    'Orokin Catalyst': ['무기의 모드 용량을 2배로 늘리는 아이템. 완성품을 냅니다', '나이트웨이브 상점', ['나이트웨이브 크레드 75로 구매', '출격 · 집정관 사냥 보상 설계도(각 2.5%)로 제작', '마켓에서 구매 (20 플래티넘)']],
    'Orokin Reactor': ['워프레임과 동반자의 모드 용량을 2배로 늘리는 아이템. 완성품을 냅니다', '나이트웨이브 상점', ['나이트웨이브 크레드 75로 구매', '출격 · 집정관 사냥 보상 설계도(각 2.5%)로 제작', '마켓에서 구매 (20 플래티넘)']],
    'Aya': ['바르지아에게서 프라임 성유물을 살 때 쓰는 재화', '보이드 미션 · 의뢰', ['보이드 미션과 오픈월드 의뢰 보상', '성유물 팩에서 가끔 획득']],
    'Alloy Plate': ['그리니어 갑옷에 쓰는 강철판. 흔한 자원', '금성 · 포보스 · 세레스 · 목성 · 명왕성 · 세드나', ['적 처치, 보관함 부수기', '추천: 세레스 Gabii · Draco (생존)']],
    'Gallium': ['전자기기와 에너지 무기에 쓰는 무른 금속. 희귀 자원', '화성 · 천왕성', ['적 처치, 일부 암살 미션 보스 처치', '추천: 화성 Hellas (섬멸), 천왕성 Titania (암살)']],
    'Circuits': ['여러 가지 전자부품. 조금 흔한 자원', '금성 · 세레스 · 쿠바 요새', ['적 처치, 보관함 부수기. 세레스에서 더 잘 나옵니다', '추천: 세레스 Gabii (생존), Seimeni (방어)']],
    'Control Module': ['코퍼스가 만든 로봇용 처리 장치. 희귀 자원', '유로파 · 해왕성 · 보이드', ['적 처치, 보관함 부수기. 보이드에서 더 잘 나옵니다', '추천: 보이드 Teshub (섬멸), Hepit (포획)']],
    'Polymer Bundle': ['코퍼스가 만든 플라스틱 소재. 조금 흔한 자원', '수성 · 금성 · 천왕성', ['적 처치, 보관함 부수기. 천왕성에서 더 잘 나옵니다', '추천: 천왕성 Assur · Ophelia (생존)']],
    'Detonite Ampule': ['클랜 도장의 화학 연구에 쓰는 그리니어 시료', '금성 · 지구 · 루아 · 세레스 · 토성 · 세드나', ['그리니어 지역에서 적 처치, 보관함 부수기', '추천: 토성 Piscinas, 세레스 Gabii (생존)']],
    'Ferrite': ['그리니어 공업용 합금 알갱이. 흔한 자원', '수성 · 지구 · 루아 · 해왕성 · 보이드', ['적 처치, 보관함 부수기', '추천: 수성 Apollodorus (생존), 보이드 Teshub (섬멸)']],
    'Fieldron Sample': ['클랜 도장의 에너지 연구에 쓰는 코퍼스 시료', '금성 · 화성 · 목성 · 유로파 · 해왕성 · 명왕성', ['적 처치, 보관함 부수기', '추천: 해왕성 Kelashin, 화성 Wahiba (생존)']],
    'Rubedo': ['에너지를 내뿜는 붉은 결정 광석. 조금 흔한 자원', '지구 · 루아 · 포보스 · 유로파 · 명왕성 · 세드나 · 보이드', ['적 처치, 보관함 부수기. 포보스와 유로파에서 더 잘 나옵니다', '추천: 포보스 Zeugma · Stickney (생존)']],
    'Plastids': ['나노 기계에 감염된 조직 덩어리. 조금 흔한 자원', '포보스 · 토성 · 천왕성 · 명왕성 · 에리스', ['적 처치, 보관함 부수기. 토성과 천왕성에서 더 잘 나옵니다', '추천: 천왕성 Assur · Ophelia, 토성 Piscinas (생존)']],
    'Neurodes': ['감염된 개체에서 나온 생체 센서. 희귀 자원', '지구 · 루아 · 에리스 · 데이모스', ['적 처치, 보관함 부수기', '추천: 데이모스 Magnacidium (암살), 지구 Tikal (발굴)']],
    'Orokin Ducats': ['보이드 상인 바로 키\'티어의 물건을 사는 화폐', '릴레이의 보이드 상인 키오스크', ['성유물에서 나온 프라임 부품과 설계도를 키오스크에서 판매. 보통 개당 15 · 45 · 100', '키오스크는 보이드 상인이 없을 때도 이용 가능']],
    'Nistlepod': ['니스틀브러쉬에 열리는 열매', '지구 아이돌론의 평원', ['평원의 높은 산악 지대에서 니스틀브러쉬 부수기 (한 그루에 5개)', '콘주의 의뢰 보상']],
    'Iradite': ['평원에서 나는 붉은 광물', '지구 아이돌론의 평원', ['평원의 낮은 지대에서 광석 덩어리를 공격해 부수기', '콘주의 의뢰 보상']],
    'Grokdrul': ['그리니어 제조업에 쓰는 독성 화학물질', '지구 아이돌론의 평원', ['평원의 그리니어 진지에 있는 드럼통 부수기', '콘주의 의뢰 보상']],
    'Maprico': ['껍질이 두꺼운 평원의 과일', '지구 아이돌론의 평원', ['평원의 키 작은 나무에서 채집', '콘주의 의뢰 보상']],
    'Tear Azurite': ['아주라이트 원석을 깎아 만든 보석', '지구 시터스 노인 숨바트', ['숨바트에게서 설계도 구매 (평판 500)', '아이돌론의 평원에서 아주라이트를 채굴해 주조소에서 제작 (원석 10개로 10개)']],
    'Fersteel Alloy': ['페로스 광석을 제련한 합금', '지구 시터스 노인 숨바트', ['숨바트에게서 설계도 구매 (평판 5,000, 오스트론 2등급부터)', '페로스 20 · 플라스티드 400 · 루비도 200으로 20개 제작']],
    'Pyrol': ['잘 부서지는 뿌연 금속 원석', '지구 아이돌론의 평원', ['빨간 광맥 채굴', '터스크 썸퍼 처치']],
    'Nyth': gem, 'Sentirum': gem,
    'Fish Scales': ['평원 물고기를 손질하면 나오는 비늘', '지구 시터스 하일루크', ['아이돌론의 평원에서 잡은 물고기를 하일루크에게서 해체', '트랄록과 노그처럼 큰 물고기가 많이 줍니다']],
    'Murkray Liver': ['머크레이 물고기의 간', '지구 시터스 하일루크', ['평원 바다에서 머크레이 미끼로 낚시 (시간 무관) 후 하일루크에게서 해체. 1마리에 1개', '터스크 썸퍼 처치']],
    'Norg Brain': ['노그 물고기의 뇌', '지구 시터스 하일루크', ['밤에 평원 호수에서 노그 미끼로 낚시 후 하일루크에게서 해체. 1마리에 1개', '터스크 썸퍼 처치']],
    'Cuthol Tendrils': ['컷홀 물고기의 독 촉수', '지구 시터스 하일루크', ['밤에 평원 연못에서 컷홀 낚시 후 하일루크에게서 해체. 1마리에 1개', '터스크 썸퍼 처치']],
    'Cetus Wisp': ['물가를 떠다니는 돌 생명체', '지구 아이돌론의 평원', ['호수와 바닷가에서 줍기. 밤에 더 많이 나타납니다', '퀼에게서 평판 2,000에 구매 (퀼 5등급)']],
    'Intact Sentient Core': ['센티언트의 동력핵. 가장 기본 등급', '지구 아이돌론의 평원 (밤)', ['밤의 평원에서 봄발리스트 처치 (확정 드롭)', '루아 등에서 배틀리스트 · 컨큘리스트 처치']],
    'Eidolon Shard': ['거대 아이돌론에게서 나오는 조각', '지구 아이돌론의 평원 (밤)', ['밤에 나타나는 아이돌론 처치 또는 포획', '테랄리스트 1개, 간툴리스트 3개, 하이드롤리스트 5개']],
    'Training Debt-Bond': bond('직업 교육', 1), 'Shelter Debt-Bond': bond('주거', 2), 'Medical Debt-Bond': bond('의료', 3), 'Advances Debt-Bond': bond('가불', 4), 'Familial Debt-Bond': bond('대물림된', 5),
    'Calda Toroid': toroid('기술 강화 연구단지', '사이토'), 'Vega Toroid': toroid('우주 공항', '마이트'), 'Sola Toroid': toroid('수익의 사원', '키타'),
    'Crisma Toroid': ['프로핏-테이커 오브가 남기는 토로이드', '금성 오브 협곡', ['강탈 의뢰 4단계에서 프로핏-테이커 오브 처치']],
    'Gyromag Systems': heist('고도와 자세를 조절하는 코퍼스 부품', '1,000', 1), 'Atmo Systems': heist('대기 조건을 견디게 하는 코퍼스 부품', '2,500', 2), 'Repeller Systems': heist('무거운 물건을 띄우는 반중력 부품', '5,000', 3),
    'Benign Infested Tumor': ['데이모스 물고기에서 나오는 감염 조직', '데이모스 네크랄리스크 딸', ['캠비온 퇴적지에서 잡은 물고기를 딸에게서 해체. 큰 물고기일수록 많이 나옵니다']],
    'Ferment Bladder': ['데이모스 물고기의 가스 주머니', '데이모스 네크랄리스크 딸', ['캠비온 퇴적지에서 잡은 물고기를 딸에게서 해체', '아쿠아펄모 · 오스티미르 · 비트리오스피나 등 8종에서만 나옵니다']],
    'Keratinos Blade Blueprint': fatherBp('클로 무기 케라티노스', '500', 0), 'Zymos Barrel Blueprint': fatherBp('권총 자이모스', '1,000', 1), 'Sepulcrum Barrel Blueprint': fatherBp('권총 세펄크럼', '2,000', 2), 'Trumna Barrel Blueprint': fatherBp('소총 트럼나', '2,500', 3),
    'Father Token': family('아버지', '아버지에게 캠비온 퇴적지의 자원을 건네고 교환'),
    'Daughter Token': family('딸', '딸에게 물고기 부산물을 건네고 교환'),
    'Mother Token': family('어머니', '어머니의 의뢰 완료'),
    'Son Token': family('아들', '아들에게 데이모스 야생동물 태그를 건네고 교환'),
    'Sly Vulpaphyla Tag': tag('슬라이 불파파일라'), 'Vizier Predasite Tag': tag('비지어 프레데사이트'),
    'Zarim Mutagen Blueprint': mutagen('불파파일라'), 'Arioli Mutagen Blueprint': mutagen('프레데사이트'),
    'Seriglass Shard': ['깨진 엔트라티 장치의 조각', '데이모스 네크랄리스크 할머니', ['할머니에게서 할머니 토큰 10개로 구매']],
    'Orokin Orientation Matrix': matrix('네크라메크의 균형과 이동을 돕는 장치', 1, '어머니의 격리 금고 의뢰 보상 (흔함)'),
    'Orokin Ballistics Matrix': matrix('네크라메크의 조준을 돕는 장치', 2, '어머니의 격리 금고 의뢰 보상'),
    'Orokin Animus Matrix': matrix('네크라메크의 판단을 돕는 장치', 3, '어머니의 격리 금고 의뢰 보상 (희귀)'),
    'Void Traces': ['성유물을 강화할 때 쓰는 물질', '보이드 균열', ['보이드 균열 미션에서 리액턴트 10개 모으기 (한 번에 6~30개)', '보유 상한: 마스터리 랭크 × 50 + 100']],
    'Shrill Voca': voca('흔함', '티어 1~2'), 'Bellow Voca': voca('조금 흔함', '티어 3~4'), 'Echo Voca': voca('희귀', '티어 5'),
    'Entrati Obols': ['엔트라티 가문의 옛 주화. 흔한 자원', '데이모스 알브레히트의 연구실', ['적 처치, 보관함 부수기', '추천: Persto (생존), Cambire (연금술)']],
    'Necracoil': ['보이드 에너지를 고전압으로 바꾸는 부품. 조금 흔한 자원', '데이모스 알브레히트의 연구실', ['적 처치, 보관함 부수기', '추천: Persto (생존), Cambire (연금술)']],
    'Stela': ['보이드의 힘이 깃든 비석. 희귀 자원', '데이모스 알브레히트의 연구실', ['맵에 숨은 속삭임 석관 열기 (확정 드롭)', 'Munio (거울상 방어)에서 보스핀 글리프 50개 모으기', '속삭임 적 처치 (낮은 확률)']],
    'Entrati Lanthorn': ['보이드의 위치를 비추는 의식용 등불. 희귀 자원', '데이모스 네트라셀 · 자리만', ['네트라셀 완료 (확정 드롭, 주간 횟수를 넘겨도 지급)', '그러즐링 처치 시 가끔 3개', '자리만 의뢰와 미션 보상']],
    'Voidgel Orb': ['중성으로 증류한 보이드 에너지. 조금 흔한 자원', '자리만', ['적 처치, 보관함 부수기', '추천: 할라코 외곽 (섬멸), 녹색 산책로 (기동 방어)']],
    'Thrax Plasm': ['트락스가 남기는 물질. 희귀 자원', '자리만', ['트락스 센츄리온 · 트락스 레가투스 처치. 적 레벨이 높을수록 많이 나옵니다', '추천: 투불 광장 (보이드 캐스케이드)']],
    'Voidplume Down': plumeMap('흔함', 1), 'Voidplume Vane': plumeMap('조금 흔함', 2), 'Voidplume Crest': plumeMap('희귀', 3),
    'Voidplume Quill': plume('의뢰 보상', ['퀸의 의뢰 보상 (티어에 따라 1~5개, 강철의 길 2~8개)', '맵에서 자리움 표창을 찾아 세팔론 멜리카에게 전달']),
    'Voidplume Pinion': plume('보이드 천사 드롭', ['잠자는 보이드 천사를 깨워 처치 (확정 드롭, 오로 작업장 제외 미션마다 1체)']),
    'Efervon Sample': holl('스칼드라가 쓰는 부식성 물질의 샘플. 흔한 자원', '적 처치, 보관함과 에퍼본 샘플 비축물 부수기'),
    'Höllvanian Pitchweave Fragment': holl('스칼드라 제복에 쓰는 내부식성 천. 흔한 자원'),
    'Experimental Arc-Relay': holl('홀바니아에서 만든 실험용 전자 장치. 조금 흔한 자원'),
    'Techrot Chitin': holl('테크병에 침식된 전자기기의 껍질. 흔한 자원'),
    'Techrot Motherboard': holl('테크병의 신경 중추 역할을 한 기판. 희귀 자원', '적 처치, 보관함 부수기. 테크병이 나오는 지하 구역 추천'),
    'The Countessa Comic': hex(1), 'On-lyne CD': hex(2), "Chuggin' Along Sixpack": hex(3), 'Mood Crystal': hex(4), 'Cheddar Crowns Cereal': hex(5), '35mm Film': hex(0),
    'Coleoptera Lashalus': bug(['암살을 뺀 Perita 미션의 A 보상 (약 7~9%)']),
    'Coprophage Feaster': bug(['암살을 뺀 Perita 미션의 A 보상 (약 7~9%)', '추천: Silica (Engineer Defense)']),
    'Blattodea Skitter': bug(['Perita 암살에서 Ancient Thumper 처치 (50%)', 'Perita 미션의 A · B 보상']),
    'Mantodea Imperatrix': bug(['Perita 암살에서 Ancient Thumper 처치 (50%)', 'Perita 미션의 A · B 보상']),
    'Apexis Gouger': bug(['Perita의 Convoy · Harvest · Sandstorm Survival에서 B 보상 (약 7.5%)']),
    'Vespidae Lashalus': bug(['강철의 길 Perita 암살에서 Ancient Thumper 처치 (확정 드롭)', 'Convoy · Harvest · Sandstorm Survival의 B · C 보상']),
    'Distilled Lashali': ['Perita의 퇴적물을 녹인 농축액', '타우 Perita', ['Lashali Essence 광맥 부수기', 'Sump 계열 적과 Ancient Thumper 처치']],
    'Fornax Alliance Joker Card': card('Joker'), 'Fornax Alliance Jack Card': card('Jack', '70~75'), 'Fornax Alliance Queen Card': card('Queen', '80~85'), 'Fornax Alliance King Card': card('King', '90~95'), 'Fornax Alliance Ace Card': card('Ace', '100~105'),
    'Chips': ['Fornax에서 널리 쓰는 화폐', '타우 Fornax', ['Mayhem · Racket · Spy 등 Fornax 미션 보상', 'Portau 카드 게임에서 따기']],
    'Sentient Vitalizer': ['센티언트용 휴대 동력원', '타우 Fornax', ['미션과 의뢰 중 Sentient Vitalizer 항아리 부수기']],
    'Lastbloom Signet': ['Lastbloom Lounge가 발행한 기념 증표', '타우 Fornax Lastbloom Lounge', ['Lastbloom Lounge에서 출발하거나 끝나는 미션 · 의뢰 · Nightwalk에서 증표 더미 부수기']],
    'Hydraulystic Fluid': ['Vehiculyst를 움직이는 윤활 액체', '타우 Fornax Elder Rustgarden', ['Elder Rustgarden에서 출발하거나 끝나는 미션 · 의뢰 · Nightwalk에서 전용 상자 부수기']],
    'Universal Amniotika': ['센티언트 생명체를 배양하는 액체', '타우 Fornax Manifold 90-BF', ['Manifold 90-BF에서 출발하거나 끝나는 미션 · 의뢰 · Nightwalk에서 전용 상자 부수기']],
    'Chimeric Distillate': ['센티언트의 신경 성장을 돕는 희귀 화합물', '타우 Fornax', ['Fornax 레벨 70~75, 80~85 의뢰 보상 (약 5%, 5~10개)', 'Fornax Drowner 계열 적 처치 (확률 미공개)']],
    'Hive-Drowned Core': ['검은 비에 잠식된 센티언트의 핵', '타우 Fornax', ['Hive-Drowned 적 처치', '추천: Fornax의 Void Cascade와 Survival']],
  };
  return M;
})();
