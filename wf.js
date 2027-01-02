'use strict';
// 장비 체크리스트. 워프레임(헬민스 포함), 무기, 동반자가 같은 타일과 팝업을 쓴다
const WFT = { frames: ['워프레임', () => window.WF_FRAMES?.f, () => window.WF_FRAMES.m], weapons: ['무기', () => window.WF_GEAR?.w, () => window.WF_GEAR.m], modular: ['조합 무기', () => window.WF_GEAR?.p, () => window.WF_GEAR.m], pets: ['동반자', () => window.WF_GEAR?.c, () => window.WF_GEAR.m] };
const WFC = { weapons: ['주무기', '보조무기', '근접', '아크윙', '동반자 무기'], modular: ['앰프', '조우', '키트건'], pets: ['센티넬', '쿠브로·카밧', '불파파일라·프레데사이트', 'MOA·하운드'] };
const WFK = ['프리즘', '스캐폴드', '브레이스', '스트라이크', '그립', '링크', '챔버', '주무기 그립', '보조무기 그립', '로더', '완성품']; // 조합 무기의 부품 종류
const wfTab = (h = pageHash()) => h.match(/^#\/(frames|weapons|modular|pets|shop)(?:\/|$)/)?.[1];
const wfSel = { frames: { q: '', f: 'all', c: -1 }, weapons: { q: '', f: 'all', c: -1 }, modular: { q: '', f: 'all', c: -1 }, pets: { q: '', f: 'all', c: -1 } }; // 화면마다 따로 기억하는 검색과 거르기
let gearReady = null;
function loadGear() { // 무기와 동반자 표는 커서 그 화면을 열 때만 받는다
  return gearReady ??= new Promise(done => { const m = document.querySelector('meta[name=gear]'), s = document.createElement('script'); s.src = m.content; s.integrity = m.dataset.integrity; s.onload = s.onerror = () => { if (!window.WF_GEAR) gearReady = null; done(); }; document.head.append(s); });
}
let useReady = null, useDone = false; // 사용 통계는 없어도 화면은 그대로 쓸 수 있다
function loadUse() {
  return useReady ??= new Promise(done => { const m = document.querySelector('meta[name=usage]'), s = document.createElement('script'), end = () => { useDone = true; done(); }; if (!m) return end(); s.src = m.content; s.integrity = m.dataset.integrity; s.onload = s.onerror = end; document.head.append(s); });
}
/* 사용 순위. 많이·적게는 칸마다 위 20%와 아래 절반. 게임사 통계는 성능 평가가 아니므로 추천이라고 적지 않는다 */
const useOf = f => window.WF_USE && Object.hasOwn(window.WF_USE.u, f.en) ? window.WF_USE.u[f.en] : null, useAll = u => window.WF_USE.c[u[0]][1];
const useAt = u => +u[3].split(' ')[Math.min(36, state.mr)];
const useWord = u => u[1] <= useAll(u) * .2 ? '많이 쓰임' : u[1] > useAll(u) / 2 ? '적게 쓰임' : '';
const useBest = (g, at = u => u[1]) => g.map(f => [f, useOf(f)]).filter(x => x[1] && at(x[1])).sort((a, b) => at(a[1]) - at(b[1]))[0];
const useSell = g => g.filter(f => g.tab === 'weapons' && wfGet(f).n && !f.u && useOf(f) && useWord(useOf(f)) === '적게 쓰임'); // 가지고 있고, 적게 쓰이고, 다른 무기의 재료도 아닌 것
const useGood = g => g.tab === 'frames' && window.WF_USE ? window.WF_USE.m.filter(m => m[1].includes(g[0].en)).map(m => m[0]) : [];
function useTile(g) {
  const S = wfSel[g.tab], mine = S.s === 'mine', at = mine ? useAt : u => u[1], b = useBest(g, at), sell = S.f === 'sell' ? useSell(g).map(f => wfShort(f, g)) : [], up = g.filter(f => f.u);
  return (b ? `<small class="dim">사용 ${at(b[1])}위${g.length > 1 && b[0] !== g[0] ? ` (${esc(wfShort(b[0], g))})` : ''}</small>` : '') + (sell.length && g.length > 1 ? `<small>정리 후보: ${esc(sell.join('·'))}</small>` : '') + (up.length ? '<small class="go">다른 무기의 재료</small>' : '');
}
function useLine(g, f) {
  const u = useOf(f), good = useGood(g), y = window.WF_USE?.y, rows = [];
  if (u) rows.push([`${y}년 사용 순위`, `<b>${window.WF_USE.c[u[0]][0]} ${useAll(u)}개 중 ${u[1]}위</b>${useWord(u) ? `, ${useWord(u)}` : ''} <small>${u[2]}%</small>`], [`마스터리 랭크 ${state.mr > 30 ? '레전더리 ' + (state.mr - 30) : state.mr}에서`, useAt(u) ? `${useAt(u)}위` : '기록 없음']);
  else if (window.WF_USE && (g.tab === 'frames' || g.tab === 'weapons' && f.c < 3)) rows.push([`${y}년 사용 순위`, '자료 없음']);
  if (good.length) rows.push(['잘 맞는 미션', `${esc(good.join(', '))} <small>공략 글 추천</small>`]);
  return rows.length ? `<dl class="usg">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : '';
}
function useNote(t) { // 목록 아래에 출처
  const U = window.WF_USE, S = wfSel[t], out = (h, x) => `<a href="${h}" target="_blank" rel="noopener noreferrer">${x}</a>`; if (!U || !/^(frames|weapons)$/.test(t)) return '';
  return `<p class="foot">사용 순위는 ${out('https://www.warframe.com/stats', `워프레임 공식 ${U.y}년 통계`)}의 착용 시간 기준이며 성능 순위가 아닙니다.${t === 'frames' ? ` 잘 맞는 미션은 통계가 아니라 2026년 공략 글(${U.s.map(([n, h]) => out(h, n)).join(', ')})에서 겹친 추천입니다.` : ''}</p>`;
}
let wfKind = 0, wfFrom = false, wfOpen = null, wfGone = '', wfSpot = null; // wfSpot: 누른 링크가 있던 곳(본문, 오른쪽 목록)
const wfList = t => { const l = ICONS && WFT[t]?.[1](); if (l && !l[0].tab) for (const g of l) g.tab = t; return l || null; };
const wfMat = (g, i) => WFT[g.tab][2]()[i];
const INVKEY = /^[\p{L}\d][\p{L}\d '&.-]{0,50}$/u;
function normalizeWf(raw) {
  const out = {};
  for (const [k, v] of Object.entries(obj(raw)).slice(0, 1500)) {
    if (!INVKEY.test(k)) continue;
    const x = obj(v), r = { n: int(x.n, 0, 99), b: int(x.b, 0, 4095), k: int(x.k, 0, 4095) };
    if (x.fed === true) r.fed = true;
    if (r.n || r.b || r.k || r.fed) out[k] = r;
  }
  return out;
}
const wfGet = f => Object.hasOwn(state.wf, f.en) ? state.wf[f.en] : { n: 0, b: 0, k: 0 };
const wfSet = (f, fn) => { const r = { ...wfGet(f) }; fn(r); r.n = int(r.n, 0, 99); r.n || r.b || r.k || r.fed ? state.wf[f.en] = r : delete state.wf[f.en]; };
const bits = n => { let c = 0; for (; n; n &= n - 1) c++; return c; };
// 상태: [거르기 묶음, 글, 색]
// 모으는 중인 것: 이미 가진 장비의 프라임을 모을 때도 보이게 보유와 따로 센다
const wfProg = g => g.filter(f => f.b).map(f => [f, bits(wfGet(f).b), wfParts(f).length]).filter(x => x[1]).map(([f, n, all]) => `${g.length < 2 || (f === g[0] && !g.slice(1).some(x => wfGet(x).b)) ? '' : wfShort(f, g) + ' '}${all < 2 ? '설계도 있음' : `부품 ${n}/${all}`}`).join(', ');
function wfState(g) {
  if (g.tab !== 'frames') return g.some(f => wfGet(f).n) ? ['have', '보유', 'ok'] : ['none', '없음', 'dim'];
  const a = wfGet(g[0]), rest = g.slice(1).filter(f => wfGet(f).n), names = rest.map(f => f.ko.replace(g[0].ko + ' ', '')).join('·');
  if (a.fed) return a.n ? ['done', `먹였고 ${a.n}개 남음`, 'ok'] : rest.length ? ['done', `먹였고 ${names} 보유`, 'ok'] : ['lost', '먹였고 남은 것 없음', 'bad'];
  if (a.n > 1) return ['feed', `먹여도 ${a.n - 1}개 남음`, 'go'];
  if (a.n) return rest.length ? ['feed', `먹여도 ${names} 남음`, 'go'] : ['one', '하나뿐, 먹이면 안 남음', ''];
  if (rest.length) return ['one', `${names}만 보유, 먹일 일반형 없음`, ''];
  return ['none', '없음', 'dim'];
}
const wfShort = (f, g) => g[0] === f ? '일반' : f.ko.replace(g[0].ko, '').replace(/\s+/g, ' ').trim() || f.ko;
const wfParts = f => f.b ? [f.b, ...(f.p || [])] : [];
const wfMade = (f, r) => wfParts(f).every((p, i) => (i && p.t ? r.k : r.b) >> i & 1);
const GEARF = [['all', '전체'], ['none', '없음'], ['part', '모으는 중'], ['have', '보유']], WEAPF = [...GEARF, ['sell', '정리 후보'], ['up', '다른 무기의 재료']];
const wfFs = t => t === 'frames' ? WFF : t === 'weapons' && window.WF_USE ? WEAPF : GEARF;
const wfIs = (g, k) => k === 'sell' ? !!useSell(g).length : k === 'up' ? g.some(f => f.u) : k === 'part' ? !!wfProg(g) : wfState(g)[0] === k && (k !== 'none' || !wfProg(g));
const wfLine = g => { const s = wfState(g), p = wfProg(g); return [s[0] === 'none' && p ? '' : `<small class="${s[2]}">${s[1]}</small>`, p && `<small class="go">${p}</small>`]; };
const WFF = [['all', '전체'], ['none', '없음'], ['part', '모으는 중'], ['one', '하나뿐'], ['feed', '먹여도 됨'], ['done', '먹이고 보유'], ['lost', '먹이고 없음']];
const wfPic = f => `<span class="pic">${iconOf('m', f.i) ? `<img src="${esc(iconOf('m', f.i))}" alt="" loading="lazy" width="320" height="320">` : ''}</span>`;
const wfUrl = g => g.ranks ? '#/s/' + g.id : `#/${g.tab}/` + encodeURIComponent(g[0].en);
const wfStep = f => { const n = wfGet(f).n, e = esc(f.en); return `<span class="step" role="group" aria-label="${esc(f.ko)} 보유 수"><button data-act="wf-" data-id="${e}" aria-label="${esc(f.ko)} 하나 줄이기" ${n ? '' : 'disabled'}>−</button><b class="${n ? '' : 'dim'}">${n}</b><button data-act="wf+" data-id="${e}" aria-label="${esc(f.ko)} 하나 늘리기">+</button></span>`; };
const wfFed = (f, text) => `<label class="chk"><input type="checkbox" data-wfed="${esc(f.en)}" ${wfGet(f).fed ? 'checked' : ''} aria-label="${esc(f.ko)} 헬민스에 먹임"> ${text}</label>`;
const wfHave = g => `<ul class="have">${g.map((f, i) => `<li><span>${g.length < 2 ? '보유' : esc(wfShort(f, g))}</span>${wfStep(f)}</li>`).join('')}</ul>`;
function wfRows() {
  const t = wfTab(), S = wfSel[t], q = S.q.trim().toLowerCase(), l = wfList(t).filter(g => (S.c < 0 || g[0].c === S.c) && (S.f === 'all' || wfIs(g, S.f)) && (!q || g.some(f => (f.ko + ' ' + f.en).toLowerCase().includes(q)) || g[0].h?.includes(q)) && (!S.m || useGood(g).includes(S.m)));
  if (S.s && window.WF_USE) { const at = S.s === 'mine' ? useAt : u => u[1], r = new Map(l.map(g => [g, useBest(g, at)])), no = g => r.get(g) ? at(r.get(g)[1]) : 1e4; l.sort((a, b) => no(a) - no(b)); }
  if (!l.length) return `<p class="dim">조건에 맞는 ${WFT[t][0]}${t === 'frames' ? '이' : '가'} 없습니다.</p>`;
  const li = l => `<ul class="wfl${t === 'frames' ? '' : ' gear'}">${l.map(g => `<li><a href="${wfUrl(g)}" data-wfgo aria-haspopup="dialog">${wfPic(g[0])}<b>${esc(g[0].ko)}</b>${wfLine(g).join('')}${useTile(g)}</a>${wfHave(g)}${t === 'frames' ? wfFed(g[0], '헬민스에 먹임') : ''}</li>`).join('')}</ul>`;
  // 종류를 고르지 않았으면 종류별로 제목을 붙여 나눈다
  const by = (names, key) => names.map((x, k) => [x, l.filter(g => g[0][key] === k)]).filter(x => x[1].length).map(([x, l]) => `<h2 class="wfk">${key === 'k' ? WFC[t][l[0][0].c] + ' ' : ''}${x} <span class="num dim">${l.length}</span></h2>${li(l)}`).join('');
  const tip = S.f === 'sell' ? '<p class="dim">가지고 있지만 적게 쓰이고 다른 무기의 재료도 아닌 것입니다. 최대 레벨까지 키운 뒤에 팔면 마스터리 경험치는 그대로 남습니다.</p>' : '';
  return tip + (t === 'modular' ? by(WFK, 'k') : WFC[t] && S.c < 0 ? by(WFC[t], 'c') : li(l)) + useNote(t);
}
function frames() {
  const t = wfTab(), name = WFT[t][0], head = `<h1>${name}</h1>${tabs('장비', Object.entries(WFT).filter(([k]) => k !== 'shop').map(([k, [n]]) => ['#/' + k, n, k === t]))}`;
  const use = /^(frames|weapons)$/.test(t);
  if (!wfList(t) || use && !useDone) { Promise.all([loadNames(), t === 'frames' || loadGear(), use && loadUse()]).then(() => { if (wfTab() !== t) return; if (wfList(t)) render(); else { const p = document.getElementById('wfwait'); if (p) p.textContent = '목록을 받지 못했습니다. 인터넷 연결을 확인하고 새로고침하세요.'; } }); return head + '<p id="wfwait">받는 중입니다.</p>'; }
  const S = wfSel[t], all = wfList(t), n = {}, c = {}; for (const x of all) { c[x[0].c] = (c[x[0].c] || 0) + 1; if (S.c < 0 || x[0].c === S.c) { for (const [k] of wfFs(t)) if (k !== 'all' && wfIs(x, k)) n[k] = (n[k] || 0) + 1; n.all = (n.all || 0) + 1; } }
  const chips = (act, label, l, on) => `<div class="chips" role="group" aria-label="${label}">${l.map(([k, x, num]) => `<button data-act="${act}" data-id="${k}" aria-pressed="${on === k}">${x} <span class="num">${num || 0}</span></button>`).join('')}</div>`;
  const pick = (act, label, v, l) => `<label class="pick"><span>${label}</span><select data-act="${act}">${l.map(([k, x]) => `<option value="${k}" ${k === (v || '') ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
  return head + `<div class="filters wff"><input type="search" id="wq" value="${esc(S.q)}" placeholder="이름 검색 (한글/영문)" aria-label="${name} 검색">${WFC[t] ? chips('wfc', '종류', [[-1, '모든 종류', all.length], ...WFC[t].map((x, i) => [i, x, c[i]])], S.c) : ''}${chips('wff', '보유 상태', wfFs(t).map(([k, x]) => [k, x, n[k]]), S.f)}${use && window.WF_USE ? `<div class="row">${pick('wfsort', '순서', S.s, [['', '기본 순서'], ['all', '많이 쓰는 순'], ['mine', `내 마스터리 랭크(${state.mr > 30 ? 'L' + (state.mr - 30) : state.mr})에서 많이 쓰는 순`]])}${t === 'frames' ? pick('wfmis', '잘 맞는 미션', S.m, [['', '모든 미션'], ...window.WF_USE.m.map(m => [m[0], m[0]])]) : ''}</div>` : ''}</div><div id="wl">${wfRows()}</div>`;
}
const wfTime = s => { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.round(s % 3600 / 60); return [d && d + '일', h && h + '시간', m && m + '분'].filter(Boolean).join(' '); };
const WFRARE = ['25.33%', '11%', '2%'];
/* 얻는 곳의 행성과 장소: 글에서 찾아 사진과 함께 보여 준다. 사진표는 places.js */
const PLP = () => window.WF_PLACES?.p || {}, plImg = n => n ? `img/${n}.webp` : '';
const plNames = () => [...Object.keys(PLP()), '포르낙스'].sort((a, b) => b.length - a.length);
const plOf = n => PLP()[n] || PLP()[n.replace(/ 프록시마$/, '')]; // 프록시마는 그 행성의 사진
let plRx = null;
function plSplit(t) { // "금성 V Prime, Malva / 화성 War" 처럼 행성으로 시작하는 목록만. 아니면 null
  if (!window.WF_PLACES || !t || /[.] |(?<!사야|스코리아|쿠바|로스)의 |에서 /.test(t)) return null;
  plRx ??= new RegExp(`^(${plNames().filter(n => !/프록시마/.test(n)).join('|')}|베일)( 프록시마)?(?: \\(타우\\))?(?: (.+))?$`);
  const out = []; for (const x of t.split(/ \/ |, /)) { const m = plRx.exec(x); if (m) { const n = m[1] + (m[2] || ''), was = out.find(o => o[0] === n); was ? m[3] && was[1].push(m[3]) : out.push([n, m[3] ? [m[3]] : []]); } else if (out.length) out.at(-1)[1].push(x); else return null; }
  return out;
}
function plFind(t) { // 글 안에 나오는 장소와 행성: [이름, 있는 곳, 사진]
  if (!window.WF_PLACES || !t) return [];
  const s = window.WF_PLACES.s.filter(p => new RegExp(p[2]).test(t)).map(p => [p[0], p[1], p[3]]), out = [...s];
  for (const n of plNames()) if (PLP()[n] && !s.some(p => p[1].includes(n)) && !out.some(p => p[0] === n) && new RegExp(`(?:^|(?<!그라넘)[\\s(·,])${n}(?! (?:균열|폭풍|홍수|캐스케이드|상인|성유물|천사|깃털|웨이브))(?=$|[\\s,.)·]|의|에|와|과|는|을|를|나 )`).test(t)) out.push([n, '', PLP()[n]]);
  const at = p => { const i = t.indexOf(p[0]); return i < 0 ? 1e4 : i; }; // 글에 나온 차례대로
  return out.sort((a, b) => at(a) - at(b));
}
const plCard = ([n, at, img], photo = !Object.values(PLP()).includes(img)) => `<li class="${photo ? 'ph' : ''}">${img ? `<img src="${esc(plImg(img))}" alt="" loading="lazy" width="${photo ? 96 : 44}" height="${photo ? 64 : 44}">` : ''}<span><b>${esc(n)}</b>${at ? `<small>${esc(at)}</small>` : ''}</span></li>`;
const plChips = (t, seen) => { const nd = plNode(t), has = p => nd.rows.some(r => r[0].replace(/ 프록시마$/, '') === p[0].replace(/ 프록시마$/, '') || (r[0] === p[1] && Object.values(PLP()).includes(p[2]))), l = plFind(t).filter(p => !seen?.has(p[0]) && !has(p)); l.forEach(p => seen?.add(p[0])); return (l.length ? `<ul class="plc">${l.map(p => plCard(p)).join('')}</ul>` : '') + plNodes(nd); };
const plOnly = t => t.split(' · ').every(x => PLP()[x]); // 행성 이름뿐이면 사진 옆 이름으로 충분하다
const PLMAX = 6;
function plRows(l) { // 행성마다 한 칸: 사진, 행성 이름, 노드
  const li = x => plCard([/^(포르낙스|Perita)$/.test(x[0]) ? x[0] + ' (타우)' : x[0], x[1].join(', '), plOf(x[0])]), more = l.length > PLMAX ? l.slice(PLMAX) : [];
  return `<ul class="plc">${l.slice(0, l.length - more.length).map(li).join('')}</ul>${more.length ? `<details class="mi" data-shr><summary><span>다른 행성 ${more.length}곳 더 보기</span></summary><ul class="plc">${more.map(li).join('')}</ul></details>` : ''}`;
}
function wfWhere(s, seen) { // 출처 한 줄의 위치
  const l = s[0] === '적 처치' ? null : plSplit(s[1]); if (l) { const nd = plNode(s[0] + ' ' + s[1]); return plNodes({ rows: l.some(x => x[1].length) ? l : nd.rows.length ? nd.rows : l, note: nd.note }); }
  const syn = s[3] && SYN[s[3]], text = syn ? '' : s[1];
  return (text ? `<small>${esc(text)}</small>` : syn && s[1] ? `<small>${esc(s[1])}</small>` : '') + (syn ? plSyn(syn, seen) : s[0] === '적 처치' ? plBoss((s[1] || '').split(', ')) : plChips(s[0] + ' ' + s[1], seen));
}
// 미션 이름만 있는 글을 노드로 바꾼다: { rows, note }. 표는 places.js의 n
function plNode(t) {
  const rows = [], note = []; if (!window.WF_PLACES || !t) return { rows, note };
  for (const [rx, l, more, only] of window.WF_PLACES.n) if (new RegExp(rx).test(t)) {
    if (more) note.push(more);
    const near = only ? l.filter(x => t.includes(x[0].replace(/ 프록시마$/, ''))) : [];
    for (const [p, n] of near.length ? near : l) { const was = rows.find(r => r[0] === p); was ? was[1].push(...n.filter(x => !was[1].includes(x))) : rows.push([p, [...n]]); }
  }
  return { rows, note };
}
const plNodes = ({ rows, note }) => note.map(n => `<small>${esc(n)}</small>`).join('') + (rows.length ? plRows(rows) : '');
const plBoss = names => { const l = names.filter(n => window.WF_PLACES?.b[n]).map(n => [n, ...window.WF_PLACES.b[n]]), m = new Map(); for (const [n, p, nd] of l) m.set(p + nd, m.get(p + nd) || [p, nd, n]); return m.size ? `<ul class="plc">${[...m.values()].map(([p, nd, n]) => plCard([p, nd.includes(n) ? nd : `${nd} (${n})`, plOf(p)])).join('')}</ul>` : ''; };
// 타일 안에서는 좁으니 사진 없이 글로. 노드가 많으면 접어 둔다
const plTile = (at, en) => {
  if (!at) return '<p class="where dim">얻는 곳을 확인하지 못함</p>';
  const best = MAT[en]?.[2].map(t => /\((추천: .*)\)$/.exec(t)?.[1] || /^추천: .*$/.exec(t)?.[0]).find(Boolean), { rows } = plNode(at), l = (best ? `<small class="at">${esc(best)}</small>` : '') + rows.map(([p, n]) => `<small class="at"><b>${esc(p)}</b> ${esc(n.join(', '))}</small>`).join('');
  return `<p class="where">${esc(at.replace(/^.* 발굴 미션$/, '발굴 미션'))}</p>${rows.flatMap(r => r[1]).length > 6 ? `<details class="mi" data-shr><summary><span>노드 보기</span></summary>${l}</details>` : l}`;
};
const plSynAt = s => { const c = plFind(s.planet === '아무 릴레이' ? s.spot : s.place).filter(p => !PLP()[p[0]]).slice(0, 1); return c.length ? c : plFind(s.planet).slice(0, 1); };
const plSyn = (s, seen) => { const at = [s.planet, s.place.replace(/ \([A-Z][^)]*\)/, ''), s.spot].join(', '), l = plSynAt(s); return `<small>${esc(at)}</small>${l.filter(p => !seen?.has(p[0])).length ? `<ul class="plc">${l.map(p => { seen?.add(p[0]); return plCard(p); }).join('')}</ul>` : ''}`; };
function wfSrc(s, seen) {
  if (!(seen instanceof Set)) seen = null;
  if (s[0] !== 0) return `<li><b>${s[3] ? `<a href="#/s/${esc(s[3])}">${esc(s[0])}</a>` : esc(s[0])}</b>${s[2] ? ` <span class="num rate">${esc(s[2])}</span>` : ''}${wfWhere(s, seen)}</li>`;
  const list = l => l.map(([n, r]) => `<span class="rel r${r}">${itB(`n:${n} 성유물`, esc(n))} <small>${WFRARE[r]}</small></span>`).join('');
  return `<li>${s[1].length ? `<b>성유물</b> <span class="small dim">온전한 상태일 때 확률</span><p class="rels">${list(s[1])}</p>` : '<b>지금 나오는 성유물 없음</b><small>거래나 바르지아 교환으로 구함</small>'}${s[2].length ? `<details class="mi"><summary><span class="dim">지금 안 나오는 성유물 ${s[2].length}개</span></summary><p class="rels">${list(s[2])}</p></details>` : ''}</li>`;
}
const wfMats = (g, l) => l.map(([i, n]) => `${itB('k:' + wfMat(g, i)[2], esc(wfMat(g, i)[1]))} ${fmt(n)}`).join(', ');
// 한 곳에서 여러 임무로 나오면 장소를 되풀이하지 않고 묶는다
const wfSrcs = (l, seen = new Set()) => { const at = {}; for (const s of l) if (s[0] !== 0 && s[1] && !s[3]) (at[s[1]] ??= []).push(s); return l.map(s => { const g = s[0] !== 0 && !s[3] && at[s[1]]; return !g || g.length < 3 ? wfSrc(s, seen) : g[0] === s ? `<li>${plSplit(s[1]) ? plRows(plSplit(s[1])) : `<b>${esc(s[1])}</b>${plChips(s[1], seen)}`}<p class="rels">${g.map(x => `<span class="rel">${esc(x[0])} <small class="rate">${esc(x[2])}</small></span>`).join('')}</p></li>` : ''; }).join(''); };
const WFNO = '<li class="dim">얻는 곳을 확인하지 못했습니다.</li>';
function wfPart(g, f, p, i) { // i: 0은 본체 설계도, 1부터 부품
  const r = wfGet(f), box = (kind, t) => `<label class="chk"><input type="checkbox" data-wfp="${esc(f.en)}" data-i="${kind}${i}" ${r[kind] >> i & 1 ? 'checked' : ''} aria-label="${esc(p.n || '본체')} ${t}"> ${t}</label>`;
  return `<li class="${(i ? r.k : r.b) >> i & 1 ? 'got' : ''}"><div class="pt"><h3>${i ? esc(p.n) + (p.q > 1 ? ` <span class="num">×${p.q}</span>` : '') : g.tab === 'frames' || f.p ? '본체 설계도' : '설계도'}</h3><span class="row">${box('b', i && !p.t ? '구함' : i ? '설계도' : '구함')}${i && p.t ? box('k', '제작함') : ''}</span></div><ul class="src">${wfSrcs(p.s) || WFNO}</ul>${p.t ? `<p class="mk"><span>${i ? '제작' : '조립'}</span> ${[p.o?.map(o => `${esc(o)} 1`).join(', '), wfMats(g, p.m), `크레딧 ${fmt(p.c)}`].filter(Boolean).join(', ')} <span class="dim">(${wfTime(p.t)})</span></p>` : ''}</li>`;
}
function wfSum(g, f) { // 아직 만들지 않은 것만 더한다
  const r = wfGet(f), sum = new Map(); let cr = 0;
  wfParts(f).forEach((p, i) => { if (!p.t || (i && r.k >> i & 1)) return; const x = p.q || 1; cr += p.c * x; for (const [m, n] of p.m) sum.set(m, (sum.get(m) || 0) + n * x); });
  if (!sum.size) return '';
  const l = [...sum].map(([i, need]) => { const [en, ko, k, where] = wfMat(g, i), have = Object.hasOwn(state.inv, en) ? state.inv[en] : 0; return { en, ko, k, where, need, have, left: Math.max(0, need - have) }; }).sort((a, b) => !a.left - !b.left);
  const body = `<ul class="tiles mats">${l.map(x => `<li><div class="pic"><img src="${esc(iconOf('m', x.k))}" alt="" loading="lazy" width="96" height="96"></div><p class="nm">${itB('k:' + x.k, esc(x.ko))}</p>${plTile(x.where, x.en)}<div class="qty"><input type="number" min="0" value="${x.have}" data-inv="${esc(x.en)}" aria-label="${esc(x.ko)} 보유 수량" inputmode="numeric"><span class="num">/ ${fmt(x.need)}</span></div><p class="small ${x.left ? 'bad' : 'ok'}">${x.left ? fmt(x.left) + ' 부족' : '충분'}</p></li>`).join('')}</ul>`;
  return fold('wf-mat', 'panel', '남은 재료', `${l.filter(x => !x.left).length}/${l.length} 모음, 크레딧 ${fmt(cr)}`, body);
}
const wfBar = (name, g) => `<div class="wfbar"><div><h2 id="wfname">${esc(name)}</h2><p class="st">${wfLine(g).join(' ')}</p></div><button class="x" data-act="wfclose" aria-label="닫기">×</button></div>`;
const wfCount = (ps, r) => { const make = ps.reduce((m, p, i) => i && p.t ? m | 1 << i : m, 0); return `${bits(r.b & (1 << ps.length) - 1)}/${ps.length} 구함${make ? `, ${bits(r.k & make)}/${bits(make)} 제작` : ''}`; };
const wfDone = (f, r) => r.b || r.k ? `<div class="row"><button class="${wfMade(f, r) ? 'main' : ''}" data-act="wfmade" data-id="${esc(f.en)}">완성해서 보유에 추가</button></div>` : '';
const wfLink = (en, n) => { const g = wfList('weapons').find(g => g.some(f => f.en === en)), i = g.findIndex(f => f.en === en); return `<a href="${wfUrl(g)}" data-wfin="${i}">${esc(g[i].ko)}</a>${n ? ` ${n}개 필요` : ''}`; };
const wfInfo = f => `<p><button class="link" data-item="e:${esc(f.en)}" data-name="${esc(f.ko)}" aria-haspopup="dialog">${esc(f.ko)} 능력치와 설명</button></p>`;
function gearDetail(g) {
  const n = g[0], f = g[Math.min(wfKind, g.length - 1)], r = wfGet(f), ps = wfParts(f), sub = [f.en, WFC[g.tab][f.c] + (g.tab === 'modular' ? ' ' + WFK[f.k] : ''), f.r && `마스터리 랭크 ${f.r} 이상`].filter(Boolean).join(', ');
  let h = `${wfBar(f.ko, g)}<section class="wfh gear">${wfPic(f)}<div><p class="dim">${esc(sub)}</p>${wfInfo(f)}${useLine(g, f)}${wfHave(g)}</div></section>`;
  if (g.length > 1) h += `<div class="join kinds" role="group" aria-label="종류">${g.map((x, i) => `<button data-act="wfkind" data-id="${i}" aria-pressed="${x === f}" class="${x === f ? 'main' : ''}">${esc(wfShort(x, g))}</button>`).join('')}</div>`;
  if (f.s || !f.b) h += `<section class="panel"><h2>${f.b ? '완제품으로 얻는 곳' : '얻는 곳'}</h2><ul class="src">${wfSrcs(f.s || []) || WFNO}</ul>${f.z && !f.b ? `<p>${esc(f.z)}</p>` : ''}</section>`;
  if (f.b) h += fold('wf-part', 'panel', f.p ? '설계도와 부품' : '만드는 법', wfCount(ps, r), `<ul class="parts">${ps.map((p, i) => wfPart(g, f, p, i)).join('')}</ul>${f.z ? `<p>${esc(f.z)}</p>` : ''}${wfDone(f, r)}`);
  if (f.a) h += `<section class="panel"><h2>재료로 들어가는 무기</h2><ul class="src">${f.a.map(([en, k]) => { const have = wfGet({ en }).n; return `<li>${wfLink(en, k)} <span class="small ${have < k ? 'bad' : 'ok'}">${have < k ? `${have}개 보유, ${k - have}개 부족` : `${have}개 보유`}</span></li>`; }).join('')}</ul></section>`;
  if (f.b) h += wfSum(g, f);
  if (f.u) h += `<section class="panel"><h2>이 무기로 만드는 것</h2><ul class="src">${f.u.map(([en, k]) => `<li>${wfLink(en)}${k > 1 ? ` <span class="dim">${k}개 들어감</span>` : ''}</li>`).join('')}</ul></section>`;
  return h;
}
function wfDetail(g) {
  if (g.tab === 'shop') return shopDetail(g);
  if (g.tab !== 'frames') return gearDetail(g);
  const n = g[0], a = wfGet(n), kinds = g.filter(f => f.b || f.q), f = kinds[Math.min(wfKind, kinds.length - 1)], r = wfGet(f);
  const kind = x => x === n ? '일반' : x.ko.replace(n.ko + ' ', '');
  let h = `${wfBar(n.ko, g)}<section class="wfh">${wfPic(n)}<div><p class="dim">${esc(n.en)}</p>${wfInfo(f)}${useLine(g, f)}${wfHave(g)}<div class="feed">${wfFed(n, '헬민스에 먹임')}${!a.fed && a.n ? `<button data-act="wfeed" data-id="${esc(n.en)}">지금 하나 먹이기</button>` : ''}<p class="small"><span class="dim">헬민스 능력</span> ${esc(n.h)}</p></div></div></section>`;
  if (kinds.length > 1) h += `<div class="join kinds" role="group" aria-label="종류">${kinds.map((x, i) => `<button data-act="wfkind" data-id="${i}" aria-pressed="${x === f}" class="${x === f ? 'main' : ''}">${esc(kind(x))}</button>`).join('')}</div>`;
  if (f.q) return h + `<p>${esc(f.q)}</p>`;
  h += fold('wf-part', 'panel', '설계도와 부품', wfCount(wfParts(f), r), `<ul class="parts">${[f.b, ...f.p].map((p, i) => wfPart(g, f, p, i)).join('')}</ul>${wfDone(f, r)}`);
  return h + wfSum(g, f);
}
// 상세 팝업: 주소가 #/frames/이름 이면 열고, 아니면 닫는다. 뒤로 가기로도 닫힌다
const wfBox = document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'wfpop' }));
wfBox.setAttribute('aria-labelledby', 'wfname');
function wfPop(h) {
  let g = synAt(h) || null; if (!g) try { const t = wfTab(h), en = t && decodeURIComponent(h.slice(t.length + 3)); g = en && wfList(t)?.find(g => g[0].en === en); } catch { /* 잘못된 주소는 목록만 */ }
  const t = document.getElementById('toast');
  if (h !== wfGone) wfGone = '';
  if (!g || wfGone) return wfShut();
  const same = wfBox.open && wfOpen === g, y = same ? wfBox.scrollTop : 0, a = wfBox.contains(document.activeElement) ? document.activeElement : null;
  const mark = a && !t.contains(a) ? ['act', 'id', 'item', 'wfed', 'wfp', 'i', 'inv', 'mi', 'shop', 'view', 'gain', 'at', 'standing', 'daily', 'own', 'week', 'joined', 'synth'].filter(k => a.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(a.dataset[k])}"]`).join('') : '', sum = a?.closest('summary')?.parentElement.dataset.fold;
  if (!same) wfBox.replaceChildren(document.createElement('div'));
  const opened = same && [...wfBox.querySelectorAll('[data-shr]')].map(d => d.open); // 펼친 재료 목록은 체크해도 그대로
  wfBox.firstChild.innerHTML = g.ranks ? detail(g) : wfDetail(g); wfOpen = g; wfBox.classList.toggle('syn', !!g.ranks);
  if (g.ranks) { document.getElementById('q').value = filt.q; document.getElementById('fr').value = filt.r; document.getElementById('fo').checked = filt.o; fillOffers(); }
  if (opened) wfBox.querySelectorAll('[data-shr]').forEach((d, i) => { d.open = !!opened[i]; });
  if (!wfBox.open) wfBox.showModal();
  if (!same) wfBox.querySelector('.x').focus({ preventScroll: true });
  wfBox.append(t); // 팝업이 열려 있는 동안에도 알림과 되돌리기를 쓸 수 있게
  wfBox.scrollTop = y;
  if (same && a && !wfBox.contains(document.activeElement)) (mark && wfBox.querySelector(mark + ':not(:disabled)') || g.ranks && a.dataset.id && wfBox.querySelector(`button[data-id="${CSS.escape(a.dataset.id)}"]:not(:disabled)`) || sum && wfBox.querySelector(`[data-fold="${sum}"]>summary`) || wfBox.querySelector('.x')).focus({ preventScroll: true });
}
function wfShut() { // close 이벤트는 늦게 올 수 있어 기다리지 않고 바로 정리한다
  const g = wfOpen, from = wfFrom; if (!g) return; wfOpen = null; wfFrom = false;
  if (wfBox.open) wfBox.close();
  document.body.append(document.getElementById('toast'));
  if (location.hash === wfUrl(g)) { if (from) { wfGone = location.hash; history.back(); } else { history.replaceState(null, '', g.ranks ? synBase : '#/' + g.tab); render(); } }
  // 거르기 때문에 타일이 사라졌으면 고른 거르기 단추로
  const find = x => [...x.querySelectorAll('[data-wfgo], a[href^="#/s/"]')].find(a => a.getAttribute('href') === wfUrl(g));
  (wfSpot && find(wfSpot) || find(document) || document.querySelector('[data-act="wff"][aria-pressed="true"]'))?.focus({ preventScroll: true });
}
wfBox.addEventListener('click', e => { if (e.target === wfBox) wfShut(); }); // 바깥을 누르면 닫기
wfBox.addEventListener('cancel', e => { e.preventDefault(); wfShut(); }); // Esc
wfBox.addEventListener('close', () => { if (!wfBox.open) wfShut(); });
const wfFind = en => wfList(wfTab())?.flat().find(f => f.en === en);
document.addEventListener('click', e => {
  const to = e.target.closest('[data-wfgo], a[href^="#/s/"]');
  if (to && !e.ctrlKey && !e.metaKey && !e.shiftKey) { wfFrom = true; wfGone = ''; wfSpot = to.closest('#app, .side'); if (to.dataset.wfgo !== undefined) wfKind = 0; }
  const go = e.target.closest('[data-wfin]'); // 팝업 안에서 다른 무기로. 닫으면 바로 목록으로 돌아가게 기록을 쌓지 않는다
  if (go && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); wfKind = +go.dataset.wfin; history.replaceState(null, '', go.getAttribute('href')); render(); wfBox.scrollTop = 0; return wfBox.querySelector('.x').focus({ preventScroll: true }); }
  const b = e.target.closest('[data-act^=wf]'); if (!b) return; const f = wfFind(b.dataset.id);
  switch (b.dataset.act) {
    case 'wf+': case 'wf-': return change(() => wfSet(f, r => { r.n += b.dataset.act === 'wf+' ? 1 : -1; }));
    case 'wfclose': return wfShut();
    case 'wff': wfSel[wfTab()].f = b.dataset.id; return render();
    case 'wfc': wfSel[wfTab()].c = +b.dataset.id; return render();
    case 'wfkind': wfKind = +b.dataset.id; return render();
    case 'wfeed': return change(() => wfSet(f, r => { r.n--; r.fed = true; }), `${f.ko}: 헬민스에 먹였습니다`);
    case 'wfmade': return change(() => wfSet(f, r => { r.n++; r.b = r.k = 0; }), `${f.ko}: 1개를 보유에 추가했습니다`);
  }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.act === 'wfsort') { wfSel[wfTab()].s = t.value; render(); }
  else if (d.act === 'wfmis') { wfSel[wfTab()].m = t.value; render(); }
  else if (d.wfed) change(() => wfSet(wfFind(d.wfed), r => { if (t.checked) r.fed = true; else delete r.fed; }));
  else if (d.wfp) change(() => wfSet(wfFind(d.wfp), r => { const k = d.i[0], m = 1 << d.i.slice(1); if (t.checked) { r[k] |= m; if (k === 'k') r.b |= m; } else { r[k] &= ~m; if (k === 'b') r.k &= ~m; } })); // 만들었으면 설계도도 구한 것
});
document.addEventListener('input', e => { if (e.target.id === 'wq') { wfSel[wfTab()].q = e.target.value; document.getElementById('wl').innerHTML = wfTab() === 'shop' ? shopRows() : wfRows(); } });
