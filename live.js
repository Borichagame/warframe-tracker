'use strict';
/* 상인·얼럿: 커뮤니티가 운영하는 warframestat.us에서 실시간으로 받는다.
   내용이 계속 바뀌어 해시를 미리 기록할 수 없는 유일한 외부 정보라서, 대신
   - index.html의 CSP에서 이 주소의 데이터 요청만 허용하고 (스크립트, 이미지, 글꼴은 여전히 차단)
   - 필요한 항목만 형식을 확인해 꺼내고, 화면에는 반드시 esc()를 거친 글자로만 넣는다. */
const LIVE_URL = 'https://api.warframestat.us/pc/?language=ko', LIVE_EVERY = 120e3;
let live = null, liveErr = false, liveBusy = false, liveTry = 0, fisMode = 'normal', NAMES = null, ICONS = null, BOUNTY = null, namesReady = null, periods = null;
const liveNeeded = () => /^#\/(live|todo)(\/|$)/.test(pageHash()) || onJobs();
const JOBSYN = { Ostrons: 'ostron', 'Solaris United': 'solaris', Entrati: 'entrati' };
const FACTIONS = { 'Steel Meridian': 'steel', 'Arbiters of Hexis': 'hexis', 'Cephalon Suda': 'suda', 'Perrin Sequence': 'perrin', 'Red Veil': 'veil', 'New Loka': 'loka' };

/* ---------- 받아서 확인하기 ---------- */
const txt = v => typeof v === 'string' ? v.slice(0, 160) : '';
const lst = v => Array.isArray(v) ? v.slice(0, 200).map(obj) : [];
const when = v => { const t = Date.parse(txt(v)); return Number.isFinite(t) ? t : 0; };
const lid = v => /^[\w:-]{1,60}$/.test(txt(v)) ? v : '';
const cnt = v => Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0;
function cleanLive(j) {
  j = obj(j); const at = when(j.timestamp); if (!at || !Array.isArray(j.alerts)) throw Error('형식이 다름');
  const span = x => ({ from: when(x.activation), to: when(x.expiry) });
  const reward = r => { r = obj(r); return [...lst(r.countedItems).map(i => ({ id: txt(i.uniqueName), en: txt(i.type), n: cnt(i.count) })), ...(Array.isArray(r.items) ? r.items.slice(0, 20).map(i => ({ id: '', en: txt(i), n: 1 })) : []), ...(cnt(r.credits) ? [{ id: '', en: '크레딧', n: cnt(r.credits) }] : [])]; };
  const trader = x => { x = obj(x); return { ...span(x), at: txt(x.location), items: lst(x.inventory).map(i => ({ id: txt(i.uniqueName), en: txt(i.item), a: cnt(i.ducats), b: cnt(i.credits) })) }; };
  const steps = l => lst(l).map(m => ({ type: txt(m.missionType) || txt(m.type), node: txt(m.node), mod: txt(m.modifier) }));
  const run = x => { x = obj(x); return { ...span(x), steps: steps(lst(x.variants).length ? x.variants : x.missions) }; };
  const lab = k => { const a = lst(j.archimedeas).find(a => txt(a.typeKey).replace(/[ _]/g, '') === k) || {}; return { ...span(a), steps: steps(a.missions) }; };
  const steel = obj(j.steelPath), nw = obj(j.nightwave), cyc = x => { x = obj(x); return { to: when(x.expiry), state: txt(x.state) }; };
  return {
    at, sortie: run(j.sortie), archon: run(j.archonHunt), deep: lab('CTLAB'), temporal: lab('CTHEX'),
    missions: lst(j.syndicateMissions).filter(s => Object.hasOwn(FACTIONS, txt(s.syndicateKey)) && Array.isArray(s.nodes) && s.nodes.length).map(s => ({ ...span(s), syn: FACTIONS[s.syndicateKey], nodes: s.nodes.slice(0, 12).map(txt).filter(Boolean) })),
    jobs: lst(j.syndicateMissions).filter(s => Object.hasOwn(JOBSYN, txt(s.syndicateKey))).flatMap(s => lst(s.jobs).map(b => ({ ...span(s), syn: JOBSYN[s.syndicateKey], en: txt(b.type), table: txt(b.uniqueName).split('/').slice(-2).join('/'), lv: Array.isArray(b.enemyLevels) ? b.enemyLevels.slice(0, 2).map(cnt) : [], xp: Array.isArray(b.standingStages) ? b.standingStages.slice(0, 10).map(cnt) : [], mr: cnt(b.minMR), sky: txt(b.timeBound), vault: b.isVault === true, room: txt(b.locationTag) }))),
    alerts: lst(j.alerts).map(a => { const m = obj(a.mission); return { ...span(a), id: lid(a.id), node: txt(m.node), type: txt(m.type), who: txt(m.faction), lo: cnt(m.minEnemyLevel), hi: cnt(m.maxEnemyLevel), reward: reward(m.reward) }; }),
    invasions: lst(j.invasions).map(i => ({ id: lid(i.id), end: i.completed === true, node: txt(i.node), pct: Number.isFinite(i.completion) ? Math.min(100, Math.max(0, i.completion)) : 0, sides: [obj(i.attacker), obj(i.defender)].map(s => ({ who: txt(s.faction), reward: reward(s.reward) })) })),
    baro: lst(j.voidTraders).length ? lst(j.voidTraders).map(trader) : j.voidTrader ? [trader(j.voidTrader)] : [], varzia: trader(j.vaultTrader),
    darvo: lst(j.dailyDeals).map(d => ({ ...span(d), id: txt(d.uniqueName), en: txt(d.item), was: cnt(d.originalPrice), now: cnt(d.salePrice), off: cnt(d.discount), all: cnt(d.total), sold: cnt(d.sold) })),
    teshin: { ...span(steel), en: txt(obj(steel.currentReward).name), cost: cnt(obj(steel.currentReward).cost) },
    fissures: lst(j.fissures).map(f => ({ ...span(f), tier: txt(f.tier), no: cnt(f.tierNum), type: txt(f.missionType), node: txt(f.node), mode: f.isStorm === true ? 'storm' : f.isHard === true ? 'hard' : 'normal' })),
    cycles: { cetus: cyc(j.cetusCycle), vallis: cyc(j.vallisCycle), cambion: cyc(j.cambionCycle), duviri: cyc(j.duviriCycle) },
    circuit: lst(obj(j.duviriCycle).choices).map(c => ({ kind: txt(c.category), names: Array.isArray(c.choices) ? c.choices.slice(0, 10).map(txt) : [] })),
    acts: lst(nw.activeChallenges).map(a => ({ ...span(a), id: txt(a.id).replace(/^\d+/, '').toLowerCase(), title: txt(a.title), desc: txt(a.desc), rep: cnt(a.reputation), kind: a.isDaily === true ? 0 : a.isElite === true ? 2 : 1 })),
  };
}
function loadNames() { // 이름표와 그림표는 이 화면들에서만 필요해서 그때 불러온다. 기록된 해시와 다르면 브라우저가 실행하지 않는다
  return namesReady ??= new Promise(done => {
    let n = 0; const all = document.querySelectorAll('meta[name=table]'), end = () => { if (++n < all.length) return; NAMES = window.WF_NAMES || null; ICONS = window.WF_ICONS || null; BOUNTY = window.WF_BOUNTY || null; if (!NAMES || !ICONS || !BOUNTY || !window.WF_FRAMES) namesReady = null; done(); };
    if (!all.length) return done();
    for (const m of all) { const s = document.createElement('script'); s.src = m.content; s.integrity = m.dataset.integrity; s.onload = s.onerror = end; document.head.append(s); }
  });
}
async function refreshLive(byHand) {
  if (liveBusy || !liveNeeded() || (!byHand && (document.hidden || Date.now() - liveTry < LIVE_EVERY))) return;
  liveBusy = true; liveTry = Date.now();
  try {
    const [r] = await Promise.all([fetch(LIVE_URL, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) }), loadNames()]);
    if (!r.ok) throw Error(r.status);
    live = cleanLive(await r.json()); liveErr = false;
  } catch { liveErr = true; }
  liveBusy = false; softRender();
  if (byHand) toast(liveErr ? '정보를 받지 못했습니다. 잠시 뒤 다시 해 보세요.' : '새로 받았습니다.');
}
function softRender() { // 글을 적는 중이면 지워지지 않게 다음으로 미룬다
  if (synAt()) return jobsRefresh();
  const a = document.activeElement;
  if (!liveNeeded() || (a?.closest('[data-taskadd]') && a.value)) return;
  if (pressing) { renderLater = true; return; }
  const f = a && app.contains(a) ? a.matches('summary') ? `[data-fold="${a.parentElement.dataset.fold}"]>summary` : a.matches('a') ? `a[href="${CSS.escape(a.getAttribute('href'))}"]` : '' : '';
  render(); if (f) app.querySelector(f)?.focus({ preventScroll: true });
}

/* ---------- 이름과 시간 ---------- */
const nameKey = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); }; // tools/names.mjs의 key와 같아야 한다
const pickName = (t, k) => NAMES && Object.hasOwn(NAMES[t], k) ? NAMES[t][k] : '';
const itemKo = i => pickName('item', nameKey(i.id)) || pickName('item', nameKey(i.id.replace('/StoreItems/', '/'))) || i.en;
/* 그림: 사이트에 담아 둔 것만 쓴다. 없으면 빈 칸 */
const icon = n => ICONS && n !== undefined && ICONS.f[n] ? `img/${ICONS.f[n]}.webp` : '';
const iconOf = (t, k) => icon(ICONS && Object.hasOwn(ICONS[t], k) ? ICONS[t][k] : undefined);
const itemPic = i => iconOf('m', nameKey(i.id)) || iconOf('m', nameKey(i.id.replace('/StoreItems/', '/'))) || (i.en === '크레딧' ? iconOf('t', 'credits') : '');
const pic = (src, cls = '') => `<span class="pic sm ${cls}">${src ? `<img src="${esc(src)}" alt="" width="48" height="48">` : ''}</span>`;
const lowKey = s => s.toLowerCase().replaceAll('_', ' ');
const typeKo = s => pickName('mission', lowKey(s)) || ({ 'convoy defense': '호송 방어' })[lowKey(s)] || s;
const sideKo = s => pickName('faction', lowKey(s === 'Infested' ? 'Infestation' : s)) || (/^FC_/.test(s) ? '' : s);
function nodeKo(s) { // "Bode (Ceres)" → "세레스, Bode"
  const m = /^(.*) \(([^)]+)\)$/.exec(s);
  return m ? `${pickName('planet', m[2]) || m[2]}, ${m[1]}` : /^TauNode/.test(s) ? '타우' : s;
}
const plainKo = s => pickName('plain', s) || s;
const rewardKo = l => l.map(i => `${itB(itPath(i), esc(itemKo(i)))}${i.n > 1 ? `&nbsp;<span class="num amt">${fmt(i.n)}</span>` : ''}`).map((t, n, a) => `<span class="it">${t}${n < a.length - 1 ? ',' : ''}</span>`).join(' ');
const agoText = m => m >= 60 ? `${m / 60 | 0}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`;
function untilHtml(t) { // 4일 13시간 53분 29초. 목록에서는 하루 넘게 남은 것만 두 줄
  const s = Math.max(0, Math.ceil((t - Date.now()) / 1e3)), d = s / 86400 | 0, h = s % 86400 / 3600 | 0, m = s % 3600 / 60 | 0, u = (n, w) => `${n}<i>${w}</i>`;
  return (d || h ? `<span${d ? ' class="d"' : ''}>${d ? u(d, '일') + ' ' : ''}${u(h, '시간')}</span> ` : '') + `<span>${d || h || m ? u(m, '분') + ' ' : ''}${u(s % 60, '초')}</span>`;
}
const untilTag = t => `<b class="left" data-until="${t}">${untilHtml(t)}</b>`;
const untilBox = (t, label) => `<span class="when">${untilTag(t)}<small>${label}</small></span>`;
const dateKo = t => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });
const STEEL = { 'Umbra Forma Blueprint': '움브라 포르마 설계도', '50,000 Kuva': '쿠바 50,000', '3x Forma': '포르마 3개', '30,000 Endo': '엔도 30,000', 'Kitgun Riven Mod': '키트건 리벤 모드', 'Zaw Riven Mod': '조우 리벤 모드', 'Rifle Riven Mod': '라이플 리벤 모드', 'Shotgun Riven Mod': '샷건 리벤 모드' };
const isOn = (x, now = Date.now()) => x.from <= now && x.to > now;

/* 할 일 목록에 붙는 이번 내용 */
function taskNote(id) {
  if (!live) return '';
  const pick = k => (live.circuit.find(c => c.kind === k)?.names || []).map(n => itB('e:' + n, esc(plainKo(n)))).join(', ');
  return { circuit: () => pick('normal'), circuithard: () => pick('hard'), teshin: () => isOn(live.teshin) && live.teshin.en ? `이번 주 ${itB('e:' + live.teshin.en, esc(STEEL[live.teshin.en] || live.teshin.en))}, 에센스 ${live.teshin.cost}` : '' }[id]?.() || '';
}

/* 오늘의 노드: 출격, 집정관 사냥, 아르키메디아, 신디케이트 미션 */
const MOD = { 'energy reduction': '에너지 감소', 'eximus stronghold': '엑시무스 거점', 'low gravity': '저중력', 'augmented enemy armor': '적 방어력 강화', 'augmented enemy shields': '적 실드 강화', 'enhanced enemy shields': '적 실드 강화', 'enemy physical enhancement': '적 물리 강화', 'enemy elemental enhancement': '적 속성 강화', 'environmental hazard': '환경', 'environmental effect': '환경', 'weapon restriction': '무기 제한',
  impact: '충격', puncture: '관통', slash: '베기', heat: '화염', cold: '냉기', electricity: '전기', toxin: '독성', magnetic: '자성', blast: '폭발', radiation: '방사능', gas: '가스', corrosive: '부식', viral: '바이러스', 'radiation pockets': '방사능 구역', 'electromagnetic anomalies': '자기장 이상', 'dense fog': '짙은 안개', fire: '화재', 'extreme cold': '혹한', 'cryogenic leakage': '냉각수 누출',
  'assault rifle only': '라이플만', 'bow only': '활만', 'melee only': '근접 무기만', 'pistol only': '보조 무기만', 'shotgun only': '샷건만', 'sniper only': '저격총만' };
const modKo = s => s.split(': ').map(p => MOD[p.toLowerCase()] || p).join(': ');
function taskSteps(id) {
  if (!live) return '';
  if (id === 'syndmission') return live.missions.filter(m => isOn(m) && active(SYN[m.syn])).map(m => `<div class="steps"><p>${esc(nm(SYN[m.syn]))}, 오늘 나올 수 있는 곳</p><p class="nodes">${m.nodes.map(n => `<span>${esc(nodeKo(n))}</span>`).join('')}</p></div>`).join('') || '<p class="steps dim">팩션 신디케이트를 진행 중에 추가하면 오늘 노드가 나옵니다.</p>';
  const r = { sortie: live.sortie, archon: live.archon, deep: live.deep, temporal: live.temporal }[id];
  return r && isOn(r) && r.steps.length ? `<ol class="steps">${r.steps.map(s => `<li><b>${esc(typeKo(s.type))}</b><span>${[s.node && esc(nodeKo(s.node)), s.mod && esc(modKo(s.mod))].filter(Boolean).join('<br>')}</span></li>`).join('')}</ol>` : '';
}
/* ---------- 신디케이트 화면의 의뢰 ----------
   오스트론, 솔라리스 연합, 엔트라티, 네크랄로이드는 지금 나온 의뢰를, 나머지는 바뀌지 않는 단계별 보상표를 보여 준다 */
const FIXED = { cavia: 'EntratiLabJobMissionReward/Tier?TableRewards', holdfasts: 'ZarimanJobMissionRewards/Tier?Table#Rewards', hex: '1999MissionRewards/Tier?BountyRewards' };
const TOKEN = 100, openJob = new Set(); // 어머니 토큰 1개 = 평판 100
const jobSyn = () => synAt(), onJobs = () => ['ostron', 'solaris', 'entrati', 'necraloid'].includes(synAt()?.id);
const jobName = b => b.vault ? `격리 금고 ${/^Chamber[A-Z]$/.test(b.room) ? b.room.slice(-1) + ' 챔버' : ''}`.trim() : BOUNTY && Object.hasOwn(BOUNTY.jobs, b.en.toLowerCase()) ? BOUNTY.jobs[b.en.toLowerCase()] : b.en;
function jobGoods(k) {
  const l = BOUNTY && Object.hasOwn(BOUNTY.tables, k) ? BOUNTY.tables[k] : [];
  return l.length ? `<ul class="gifts">${l.map(r => { const [i, lo = 1, hi = lo] = [].concat(r), [name, p] = BOUNTY.items[i]; return `<li>${pic(iconOf(p === 'endo' || p === 'credits' ? 't' : 'm', p))}<span>${itB(p === 'endo' || p === 'credits' ? '' : 'k:' + p, esc(name))}${hi > 1 ? ` <span class="num">${lo < hi ? fmt(lo) + '~' : ''}${fmt(hi)}</span>` : ''}</span></li>`; }).join('')}</ul>` : '<p class="dim">보상 정보가 없습니다.</p>';
}
const jobRow = (id, name, sub, right, body) => `<details class="job" data-job="${esc(id)}" ${openJob.has(id) ? 'open' : ''}><summary><span><b>${esc(name)}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right}</summary><div>${body}</div></details>`;
function jobsBody(s) {
  if (FIXED[s.id]) {
    if (!BOUNTY) return '<p>받는 중입니다.</p>';
    const l = [...'ABCDEF'].map(c => [FIXED[s.id].replace('?', c).replace('#', ''), FIXED[s.id].replace('?', c).replace('#', 'A')].find(k => Object.hasOwn(BOUNTY.tables, k))).filter(Boolean);
    return (s.id === 'holdfasts' ? `<p>난이도에 따라 ${itB('e:Voidplume Quill', esc(itemName('Voidplume Quill')))} 1~5개를 받습니다. 1개를 교환하면 평판 2,500입니다.</p>` : '<p class="dim">의뢰별 평판은 확인된 수치가 없어 보상만 적었습니다.</p>') + l.map((k, n) => jobRow(s.id + n, `${n + 1}단계 의뢰`, '', '', jobGoods(k))).join('');
  }
  if (!live || !BOUNTY) return liveErr ? '<p>정보를 받지 못했습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 열어 보세요.</p>' : '<p>받는 중입니다.</p>';
  const syn = s.id === 'necraloid' ? 'entrati' : s.id, l = live.jobs.filter(b => b.syn === syn && isOn(b) && (s.id !== 'necraloid' || b.vault)).sort((a, b) => a.vault - b.vault || !!a.sky - !!b.sky || a.lv[0] - b.lv[0]); if (!l.length) return '<p>새 의뢰를 기다리는 중입니다.</p>';
  return `<p class="reset"><span>의뢰가 바뀌기까지</span>${untilTag(l[0].to)}</p>` + l.map((b, n) => {
    const sum = b.xp.reduce((a, x) => a + x, 0), tok = syn === 'entrati', hard = b.lv[0] >= 100, name = jobName(b);
    const sub = [hard ? '강철의 길' : b.lv.length > 1 ? `레벨 ${b.lv[0]}-${b.lv[1]}` : '', b.mr ? `마스터리 ${b.mr} 이상` : '', b.sky === 'day' ? '아이돌론 평원이 낮일 때' : b.sky === 'night' ? '아이돌론 평원이 밤일 때' : ''].filter(Boolean).join(' · ');
    const right = `<span class="rep"><b class="num">${tok ? `${fmt(sum)}개` : fmt(sum)}</b><small>${tok ? '어머니 토큰' : '평판'}</small></span>`;
    const steps = `<p class="small dim">단계별 ${b.xp.map(fmt).join(' · ')}${tok ? `, 모두 교환하면 평판 ${fmt(sum * TOKEN)}` : left(s) ? `, 오늘 한도까지 ${Math.ceil(left(s) / sum)}회` : ', 오늘 한도를 채웠습니다'}</p>`;
    return jobRow(`${s.id}:${b.en}:${b.lv[0]}`, name, sub, right, (sum ? steps : '') + jobGoods(b.table) + (tok || !sum ? '' : `<button data-act="jobdone" data-n="${sum}" data-i="job${n}" aria-label="${esc(name)} 완료, 평판 ${fmt(sum)} 추가">완료, 평판 ${fmt(sum)} 추가</button>`));
  }).join('');
}
const jobsState = s => FIXED[s.id] ? !!BOUNTY + '' : [!!BOUNTY, liveErr && !live, live?.jobs.filter(b => isOn(b)).map(b => b.to + b.en)].join();
let jobsShown = '';
function jobsPanel(s) { // 신디케이트 화면을 그릴 때 부른다
  if (!FIXED[s.id] && !['ostron', 'solaris', 'entrati', 'necraloid'].includes(s.id)) return '';
  if (!BOUNTY) loadNames().then(jobsRefresh);
  jobsShown = jobsState(s);
  return fold('d-jobs', 'panel jobs', s.id === 'necraloid' ? '격리 금고 의뢰' : '의뢰', '', `<div id="jobs">${jobsBody(s)}</div>`);
}
function jobsRefresh() { // 화면의 다른 입력을 건드리지 않게 의뢰 부분만, 내용이 달라졌을 때만 바꾼다
  const s = jobSyn(), box = document.getElementById('jobs'); if (!s || !box) return;
  const now = jobsState(s); if (now === jobsShown) return;
  const had = box.contains(document.activeElement); jobsShown = now; box.innerHTML = jobsBody(s);
  if (had) box.closest('details').querySelector('summary').focus({ preventScroll: true });
}
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.job && d.isConnected) d.open ? openJob.add(d.dataset.job) : openJob.delete(d.dataset.job); }, true);

/* 할 일의 '기간 한정'에 넣을 것 */
const alertAt = a => [nodeKo(a.node), typeKo(a.type), sideKo(a.who)].filter(Boolean).map(esc).join(' · ') + (a.hi ? ` · 레벨 ${a.lo}-${a.hi}` : '');
const firstPic = l => pic(l.map(itemPic).find(Boolean));
function onceList() {
  if (!live) return [];
  const now = Date.now(), l = [];
  for (const a of live.alerts) if (a.id && isOn(a, now)) l.push({ kind: 'alert', id: 'alert:' + a.id, name: rewardKo(a.reward) || '얼럿', note: alertAt(a), to: a.to, label: '남음', pic: firstPic(a.reward) });
  for (const b of live.baro) if (isOn(b, now)) l.push({ kind: 'baro', id: 'baro:' + b.from, name: '바로 키티어', note: esc(nodeKo(b.at)), to: b.to, label: '뒤 떠남', pic: pic(iconOf('t', 'baro'), 'who1') });
  for (const i of live.invasions) if (i.id && !i.end) l.push({ kind: 'invasion', id: 'invasion:' + i.id, name: `침공, ${esc(nodeKo(i.node))}`, note: i.sides.filter(s => s.reward.length).map(s => `${esc(sideKo(s.who))} 편 ${rewardKo(s.reward)}`).join('<br>'), to: 0, pic: firstPic(i.sides.flatMap(s => s.reward)) });
  for (const d of live.darvo) if (isOn(d, now) && d.sold < d.all) l.push({ kind: 'darvo', id: 'darvo:' + d.from, name: `다르보 할인, ${itB(itPath(d), esc(itemKo(d)))}`, note: `플래티넘 ${fmt(d.now)} (${d.off}% 할인)`, to: d.to, label: '뒤 바뀜', pic: firstPic([d]) });
  return l;
}

/* ---------- 화면 ---------- */
/* 지역: [아이디, 이름, 행성, { 상태: [이름, 이어지는 시간(초)] }]. 상태는 적힌 순서대로 돌아온다 */
const CYCLES = [['cetus', '아이돌론 평원', '지구', { day: ['낮', 6000], night: ['밤', 3000] }], ['vallis', '오브 협곡', '금성', { warm: ['따뜻함', 400], cold: ['추움', 1200] }], ['cambion', '캠비온 퇴적지', '데이모스', { fass: ['파스', 6000], vome: ['봄', 3000] }], ['duviri', '두비리', '보이드', { joy: ['기쁨', 7200], anger: ['분노', 7200], envy: ['질투', 7200], sorrow: ['슬픔', 7200], fear: ['공포', 7200] }]];
const SKY = { day: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>', night: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>', warm: '<path d="M12 2.5c1 4 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.500 1.500-4 2.500-5 .3 1.800 1 2.500 1.800 3C11.500 8.500 10.500 5.500 12 2.500Z"/>', cold: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9.500 3.500 12 6l2.500-2.500M9.500 20.500 12 18l2.500 2.500"/>' };
function cycleNow(c, w, now) { // 새 정보를 받기 전에 상태가 바뀌어도 이어서 계산한다
  const k = Object.keys(w); let n = k.indexOf(c.state), to = c.to; if (n < 0) return null;
  for (let i = 0; to <= now && i < 500; i++) { n = (n + 1) % k.length; to += w[k[n]][1] * 1e3; }
  return to > now ? { id: k[n], name: w[k[n]][0], next: w[k[(n + 1) % k.length]][0], to } : null;
}
const TIER = { Lith: '리스', Meso: '메소', Neo: '네오', Axi: '액시', Requiem: '레퀴엠', Omnia: '옴니아' };
function livePage() {
  const now = Date.now(), old = live ? Math.floor((now - live.at) / 60e3) : 0, at = pageHash().split('/')[2], tab = ['trade', 'fissure', 'wave'].includes(at) ? at : 'now';
  const head = `<div class="head"><h1>상인·얼럿</h1><span class="row"><span class="dim small">${live ? `${new Date(live.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} 기준` : ''}</span><button class="link" data-act="livenow">새로고침</button>${viewBtns('live')}</span></div>`;
  const foot = '<p class="foot">정보: <a href="https://docs.warframestat.us" target="_blank" rel="noopener">warframestat.us (새 창)</a>, 커뮤니티가 운영합니다. PC 기준이고, 이 화면을 보는 동안 2분마다 새로 받습니다.</p>';
  if (!live) return head + (liveErr ? '<p>정보를 받지 못했습니다. 인터넷 연결을 확인하고 새로고침을 눌러 보세요.</p>' : '<p>받는 중입니다.</p>') + foot;
  const warn = liveErr || old > 20 ? `<p class="bad notice">${liveErr ? '새 정보를 받지 못했습니다. ' : ''}${old > 1 ? `${agoText(old)} 전 정보라 지금과 다를 수 있습니다.` : ''}</p>` : '';
  const list = (l, cls = '') => `<ul class="info ${cls} ${tile.live ? 'tile' : ''}">${l.join('')}</ul>`, none = t => `<p class="dim">${t}</p>`;
  const row = (img, name, lines, until = '', cls = '') => `<li class="${cls}">${img}<div><b>${name}</b>${lines.map(t => `<span>${t}</span>`).join('')}</div>${until}</li>`;

  const cycles = `<section class="cyc" aria-label="지역별 현재 상태"><ul>${CYCLES.filter(([k]) => live.cycles[k].to).map(([k, n, planet, w]) => { const c = cycleNow(live.cycles[k], w, now);
    const img = c && SKY[c.id] ? `<span class="pic sm sky"><svg viewBox="0 0 24 24" aria-hidden="true">${SKY[c.id]}</svg></span>` : k === 'duviri' ? pic(iconOf('t', k)) : `<span class="pic sm">${emblem(SYN[{ cetus: 'ostron', vallis: 'solaris', cambion: 'entrati' }[k]])}</span>`;
    return `<li${c ? ` class="c-${c.id}"` : ''}>${img}<div><p class="at">${planet}, ${n}</p><p class="now">${c ? c.name : '확인 중'}</p>${c ? `<p class="next">${untilTag(c.to)} 뒤 ${c.next}</p>` : ''}</div></li>`; }).join('')}</ul></section>`;
  const al = live.alerts.filter(a => isOn(a, now)).sort((a, b) => a.to - b.to), inv = [...live.invasions].sort((a, b) => a.end - b.end), going = inv.filter(i => !i.end).length;
  const bar2 = i => { const a = i.end ? Math.round(i.pct) : Math.min(99, Math.max(1, Math.round(i.pct))), n = i.sides.map(s => esc(sideKo(s.who))), f = i.sides.map(s => ({ Grineer: 'f-gri', Corpus: 'f-cor', Infested: 'f-inf', Infestation: 'f-inf' })[s.who] || 'f-etc');
    return `<p class="vs"><span class="${f[0]}">${n[0]} <b class="num">${a}%</b></span><span class="${f[1]}"><b class="num">${100 - a}%</b> ${n[1]}</span></p><div class="vsbar ${f[1]}" aria-hidden="true"><i class="${f[0]}" style="width:${a}%"></i></div>`; };
  const war = i => `<li class="inv ${i.end ? 'end' : ''}"><p class="row sp"><b>${esc(nodeKo(i.node))}</b>${i.end ? '<span>끝남</span>' : ''}</p>${bar2(i)}<div class="gives">${i.sides.map(s => s.reward.length ? `<div>${firstPic(s.reward)}<span>${rewardKo(s.reward)}</span></div>` : '<div><span class="dim">보상 없음</span></div>').join('')}</div></li>`;

  const goods = (l, a, b) => { const price = i => [i.a ? `${a} <b class="num">${fmt(i.a)}</b>` : '', i.b ? `${b} <b class="num">${fmt(i.b)}</b>` : ''].filter(Boolean);
    return tile.live ? `<ul class="tiles goods">${l.map(i => `<li><div class="pic">${itemPic(i) ? `<img src="${esc(itemPic(i))}" alt="" loading="lazy" width="96" height="96">` : '이미지 없음'}</div><p class="nm">${itB(itPath(i), esc(itemKo(i)))}</p><p class="small dim">${price(i).join('<br>')}</p></li>`).join('')}</ul>` : `<ul class="info two">${l.map(i => row(pic(itemPic(i)), itB(itPath(i), esc(itemKo(i))), [price(i).join(', ')])).join('')}</ul>`; };
  const who = (k, name, lines, until) => `<ul class="info">${row(pic(iconOf('t', k), 'who1'), name, lines, until)}</ul>`;
  const page = {
    now: () => `<section class="panel"><h2>얼럿</h2>${al.length ? list(al.map(a => row(firstPic(a.reward), rewardKo(a.reward) || '보상 정보 없음', [alertAt(a)], untilBox(a.to, '남음'))), 'two') : none('지금은 얼럿이 없습니다.')}</section><section class="panel"><h2>침공</h2>${inv.length ? `<ul class="info two wars">${inv.map(war).join('')}</ul>` : none('지금은 침공이 없습니다.')}</section>`,
    trade: () => {
      const visits = live.baro.filter(b => b.to > now), v = live.varzia, dv = live.darvo.filter(d => isOn(d, now));
      const baro = visits.map((b, n) => { const here = isOn(b, now); return fold('l-baro' + (n || ''), 'panel', '바로 키티어', here ? '지금 와 있음' : '', who('baro', esc(nodeKo(b.at)), [dateKo(b.from), `~ ${dateKo(b.to)}`], untilBox(here ? b.to : b.from, here ? '뒤 떠남' : '뒤 도착')) + (here ? b.items.length ? goods(b.items, '두캇', '크레딧') : none('상품 목록이 아직 올라오지 않았습니다.') : '')); }).join('') || fold('l-baro', 'panel', '바로 키티어', '', none('다음 방문 정보가 아직 없습니다.'));
      const darvo = `<section class="panel"><h2>다르보 할인</h2>${dv.length ? `<ul class="info">${dv.map(d => row(pic(itemPic(d) || iconOf('t', 'darvo')), itB(itPath(d), esc(itemKo(d))), [`플래티넘 ${fmt(d.now)} (정가 ${fmt(d.was)}, ${d.off}% 할인)`, d.sold < d.all ? `${fmt(d.all - d.sold)}개 남음` : '다 팔림'], untilBox(d.to, '뒤 바뀜'), d.sold < d.all ? '' : 'end')).join('')}</ul>` : none('지금은 할인이 없습니다.')}</section>`;
      const teshin = `<section class="panel"><h2>테신, 이번 주 보상</h2>${isOn(live.teshin, now) && live.teshin.en ? who('teshin', itB('e:' + live.teshin.en, esc(STEEL[live.teshin.en] || live.teshin.en)), [`스틸 에센스 ${live.teshin.cost}`], untilBox(live.teshin.to, '뒤 바뀜')) : none('정보가 없습니다.')}</section>`;
      return `${baro}<div class="cols">${darvo}${teshin}</div>${isOn(v, now) ? fold('l-varzia', 'panel', '바르지아', `상품 ${v.items.length}개`, who('varzia', esc(nodeKo(v.at).replace("Maroo's Bazaar", '마루의 암시장')), [], untilBox(v.to, '뒤 바뀜')) + goods(v.items, '리갈 아야', '아야')) : ''}`; },
    fissure: () => { const l = live.fissures.filter(f => f.mode === fisMode && isOn(f, now)).sort((a, b) => a.no - b.no || a.to - b.to);
      return `<section class="panel"><h2 class="sr">보이드 균열</h2><div class="join" role="group" aria-label="균열 종류">${[['normal', '일반'], ['hard', '강철의 길'], ['storm', '레일잭']].map(([k, t]) => `<button data-act="fis" data-i="${k}" aria-pressed="${fisMode === k}" class="${fisMode === k ? 'main' : ''}">${t}</button>`).join('')}</div>${l.length ? list(l.map(f => row(pic(iconOf('t', f.tier)), `${esc(TIER[f.tier] || f.tier)} · ${esc(typeKo(f.type))}`, [esc(nodeKo(f.node))], untilBox(f.to, '남음'))), 'two') : none('지금은 없습니다.')}</section>`; },
    wave: () => { const text = a => pickName('act', a.id) || pickName('act', a.id.replace(/\d+$/, '')) || [a.title, a.desc], l = live.acts.filter(a => isOn(a, now)).sort((a, b) => a.kind - b.kind || a.to - b.to);
      const part = (t, l) => { const same = l.length > 1 && l.every(a => a.to === l[0].to); return `<section class="panel"><h2>${t}</h2>${same ? `<p class="reset"><span>바뀌기까지</span>${untilTag(l[0].to)}</p>` : ''}${l.length ? list(l.map(a => { const [n, d] = text(a); return row(pic(iconOf('a', a.id) || iconOf('a', a.id.replace(/\d+$/, ''))), esc(d || n), [`${a.kind === 2 ? '엘리트 · ' : ''}${esc(n)} · 평판 ${fmt(a.rep)}`], same ? '' : untilBox(a.to, '남음')); })) : none('지금은 도전이 없습니다.')}</section>`; };
      return `<div class="cols">${part('일일 도전', l.filter(a => !a.kind))}${part('주간 도전', l.filter(a => a.kind))}</div>`; },
  }[tab]();
  return `${head}${warn}${cycles}${tabs('상인·얼럿', [['#/live', '얼럿·침공', tab === 'now', al.length + going], ['#/live/trade', '상인', tab === 'trade'], ['#/live/fissure', '보이드 균열', tab === 'fissure'], ['#/live/wave', '나이트웨이브', tab === 'wave']])}${page}${foot}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'jobdone') { const s = jobSyn(), n = +b.dataset.n; if (s && n) change(() => gain(s, n)); }
  if (b.dataset.act === 'livenow') refreshLive(true);
  if (b.dataset.act === 'fis') { fisMode = b.dataset.i; render(); }
});
/* 남은 시간은 글자만 바꾸고, 끝난 항목이 생기거나 할 일 기간이 바뀌면 다시 그린다 */
setInterval(() => {
  if (!liveNeeded()) return;
  let ended = false; const p = allPeriods();
  document.querySelectorAll('[data-until]').forEach(n => { const t = untilHtml(+n.dataset.until); if (n.innerHTML !== t) { n.innerHTML = t; if (+n.dataset.until <= Date.now()) ended = true; } });
  if (ended || (periods && periods !== p)) softRender();
  periods = p; refreshLive();
}, 1000);
