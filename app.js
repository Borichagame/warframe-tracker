'use strict';
const D = window.WF_DATA, MAT = window.WF_MAT, KEY = 'wf-syndicate-tracker-v1', FACTION = 'faction';
const imgUrl = f => 'img/' + f + (f.includes('.') ? '' : '.png');
for (const s of D.syn) s.offers.forEach((o, i) => { const n = window.WF_IMG.m[s.id][i]; o[5] = imgUrl(window.WF_IMG.f[n]); o[6] = window.WF_IMG.lt.includes(n); }); // o[5]: 이미지, o[6]: 검은 그림
const matImg = k => imgUrl(window.WF_MATIMG[k]);
const SYN = Object.fromEntries(D.syn.map(s => [s.id, s]));
const app = document.getElementById('app');
// 신디케이트(#/s/이름)는 보던 화면 위에 팝업으로 뜬다. 그동안 뒤에 그릴 화면의 주소
let synBase = '#/';
const synAt = (h = location.hash) => h.startsWith('#/s/') ? SYN[h.slice(4)] : undefined, pageHash = () => synAt() ? synBase : location.hash;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Number(n).toLocaleString('ko-KR');
const int = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.trunc(Number(v)) || 0));
const nm = s => s.ko || s.en;
const itemName = n => D.items[n] || n;
const curName = c => c ? (D.cur[c] || c) : '평판';
const dayKey = () => new Date().toISOString().slice(0, 10);
const weekKey = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
const offKey = (s, o) => s.id + '|' + o[0] + '|' + o[2] + '|' + o[4];

/* ---------- 상태 ---------- */
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
function normalize(raw) {
  raw = obj(raw);
  const st = { v: 1, mr: int(raw.mr ?? 0, 0, 40), day: typeof raw.day === 'string' ? raw.day : dayKey(), daily: {}, syn: {}, inv: {}, own: {}, relations: raw.relations !== false };
  for (const s of D.syn) {
    const r = obj(obj(raw.syn)[s.id]), lv = s.ranks.map(x => x.r);
    const rank = lv.length ? int(r.rank ?? Math.max(0, lv[0]), lv[0], lv.at(-1)) : 0;
    const x = { rank, standing: 0, hide: !!r.hide, joined: !!r.joined || rank !== 0, week: typeof r.week === 'string' ? r.week : '', shroom: int(r.shroom, 0, 16) };
    if (typeof r.on === 'boolean') x.on = r.on;
    if (r.up === false) x.up = false;
    x.standing = int(r.standing, ...range(s, x)); st.syn[s.id] = x;
  }
  for (const k of [FACTION, ...D.syn.map(s => s.id)]) st.daily[k] = int(obj(raw.daily)[k], 0, 1e6);
  for (const [k, v] of Object.entries(obj(raw.inv))) if ((k in D.items || INVKEY.test(k)) && v > 0) st.inv[k] = int(v, 0, 1e9);
  const keys = new Set(D.syn.flatMap(s => s.offers.map(o => offKey(s, o))));
  const old = k => k.split('|').filter((_, i) => i !== 2).join('|').toLowerCase(), now = new Map([...keys].map(k => [old(k), k])); // 값이 고쳐진 보상도 보유 표시를 이어받는다
  for (const k of Object.keys(obj(raw.own))) { const n = keys.has(k) ? k : now.get(old(k)); if (n) st.own[n] = 1; }
  st.todo = normalizeTodo(raw.todo);
  st.wf = normalizeWf(raw.wf);
  st.shop = normalizeShop(raw.shop);
  return st;
}
let state, undoState = null, storageOK = true, pressing = false, renderLater = false;
function load() { try { state = normalize(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { state = normalize({}); } rollover(); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageOK = true; }
  catch { if (storageOK) toast('브라우저 저장소에 저장하지 못했습니다. 설정에서 백업 파일을 받아 두세요.'); storageOK = false; }
}
function rollover() {
  if (state.day === dayKey()) return false;
  state.day = dayKey(); for (const k in state.daily) state.daily[k] = 0;
  save(); return true;
}
function change(fn, msg) {
  rollover(); undoState = JSON.stringify(state);
  const extra = fn(); save(); pressing ? renderLater = true : render(); if (msg || extra) toast(extra || msg, true);
}

/* ---------- 평판 계산 ---------- */
const cap = () => 16000 + state.mr * 500;
const pool = s => s.cat === 'faction' ? FACTION : s.id;
const left = s => Math.max(0, cap() - state.daily[pool(s)]);
// 진행 중: 직접 정했으면 그대로, 아니면 기록이 있는지로 판단 (칼의 주둔지는 1등급에서 시작)
const active = s => { const x = state.syn[s.id]; return x.on ?? (s.id === 'kahl' ? x.rank > 1 || !!x.week : x.joined || x.rank > 0 || x.shroom > 0 || (s.cat !== 'faction' && x.standing > 0)); };
const maxRank = s => s.ranks.length ? s.ranks.at(-1).r : 0;
function range(s, x) {
  if (s.mode) return [0, 0];
  if (s.cap) return [0, s.cap];
  if (x.rank === -2) return [-44000, 0];
  if (x.rank === -1) return [-22000, 0];
  return [x.rank === 0 && s.cat === 'faction' ? -5000 : 0, D.max[x.rank]];
}
function shift(s, n) { // 등급 최저치 아래로 내려가면 강등
  const x = state.syn[s.id]; let v = x.standing + n;
  for (;;) {
    const [lo, hi] = range(s, x);
    if (v < lo && s.cat === 'faction' && x.rank > -2) { v -= lo; x.rank--; x.joined = true; v += range(s, x)[1]; continue; }
    x.standing = Math.min(hi, Math.max(lo, v)); return;
  }
}
function gain(s, n, free) {
  const x = state.syn[s.id], room = range(s, x)[1] - x.standing;
  let real = Math.min(n, free ? Infinity : left(s));
  if (real <= 0) return '오늘 한도를 이미 채웠습니다.';
  if (room <= 0) return '현재 등급의 평판이 가득 찼습니다. 먼저 승급하세요.';
  real = Math.min(real, room);
  x.on = true; shift(s, real); if (!free) state.daily[pool(s)] += real;
  let t = `${nm(s)} +${fmt(real)}` + (real < n ? ' (한도까지만 반영)' : '');
  if (s.rel && state.relations) {
    [[0, .5], [1, -.5], [2, -1]].forEach(([i, m]) => shift(SYN[s.rel[i]], Math.trunc(real * m)));
    t += ', 관계 신디케이트도 반영';
  }
  return t;
}
/** 다음 승급 단계. null이면 최고 등급 */
function next(s) {
  const x = state.syn[s.id];
  if (!s.ranks.length || s.mode) return null;
  if (x.rank < 0) { const c = s.neg[x.rank]; return { join: false, items: c.items, money: c.money, need: 0, to: x.rank + 1, label: `${x.rank}등급 벗어나기` }; }
  const zero = s.ranks.find(r => r.r === 0);
  if (!x.joined && zero && zero.money) return { join: true, items: zero.items, money: zero.money, need: null, to: 0, label: '가입' };
  const r = s.ranks.find(r => r.r === x.rank + 1);
  return r ? { join: false, items: r.items, money: r.money, note: r.note, need: D.max[x.rank], to: r.r, label: `${r.r}등급 「${r.ko || r.en}」 승급` } : null;
}
const have = (i) => (state.inv[i[0]] || 0) >= i[1];
function ready(s, n = next(s)) { return !!n && (n.need === null || state.syn[s.id].standing >= n.need) && n.items.every(have); }
function rankUp(s) {
  const n = next(s), x = state.syn[s.id]; if (!ready(s, n)) return;
  change(() => {
    for (const [k, c] of n.items) { state.inv[k] -= c; if (!state.inv[k]) delete state.inv[k]; }
    if (n.join) x.joined = true; else { x.rank = n.to; x.standing = 0; }
  }, `${nm(s)}: ${n.label} 완료`);
}
/** 하루 한도를 매일 채울 때 남은 등급마다 며칠 뒤인지. 오늘 남은 한도부터 쓴다. [등급(null이면 가득), 남은 평판, 날수] */
function daysTo(s) {
  const x = state.syn[s.id]; if (s.mode || x.rank < 0) return [];
  const out = [], put = r => out.push([r, need, need <= 0 ? -1 : Math.ceil(Math.max(0, need - left(s)) / cap())]);
  let need = range(s, x)[1] - x.standing;
  if (!s.cap) for (const r of s.ranks.filter(r => r.r > x.rank)) { put(r); need += D.max[r.r]; }
  put(null); return out;
}
const dayAt = n => new Date(Date.parse(dayKey() + 'T00:00:00Z') + n * 864e5).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
function etaTable(s) {
  const l = daysTo(s); if (!l.length) return '';
  return `<table class="eta"><caption>하루 한도를 매일 채우면${s.cat === 'faction' ? ' <small>한도를 모두 이곳에 쓸 때</small>' : ''}</caption><thead><tr><th>등급</th><th class="r">남은 평판</th><th class="r">걸리는 시간</th></tr></thead><tbody>${l.map(([r, need, d]) => `<tr><th scope="row">${r ? `${r.r} ${esc(r.ko || r.en)}` : '평판 가득'}</th><td class="r num">${fmt(Math.max(0, need))}</td><td class="r">${d < 0 ? `<b class="ok">${r ? '지금 승급 가능' : '다 채움'}</b>` : d ? `<b>${d}일 뒤</b> <span class="dim">${dayAt(d)}</span>` : '<b>오늘</b>'}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- 접기 상태 (기록과 따로 저장, 백업에는 넣지 않음) ---------- */
const UIKEY = 'wf-syndicate-ui-v1';
let closed; try { closed = new Set(JSON.parse(localStorage.getItem(UIKEY) || '[]')); } catch { closed = new Set(); }
if (localStorage.getItem(UIKEY) === null && matchMedia('(max-width:860px)').matches) closed.add('side'); // 좁은 화면에서는 등급 목록을 접어 둔다
function setFold(id, open) {
  if (open === !closed.has(id)) return;
  open ? closed.delete(id) : closed.add(id);
  try { localStorage.setItem(UIKEY, JSON.stringify([...closed])); } catch { /* 접기 상태는 잃어도 된다 */ }
}
const fold = (id, cls, title, sub, body, attr = '') => `<details class="fold ${cls}" data-fold="${id}" ${attr} ${closed.has(id) ? '' : 'open'}><summary><h2>${title}</h2><span class="sub">${sub}</span></summary><div class="in">${body}</div></details>`;
// 줄 보기의 재료 칸: 이미지와 설명
const matCell = (k, body) => `<div class="item mt"><span class="pic"><img src="${esc(matImg(k))}" alt="" loading="lazy" width="56" height="56"></span><div>${body}</div></div>`;

/* ---------- 목록/타일 보기 (화면마다 따로 기억) ---------- */
const VIEWKEY = 'wf-syndicate-view-v1', tile = { offer: false, mat: false, todo: false, live: false, shop: true };
const VIEWS = [['offer', '보상'], ['mat', '승급 재료'], ['todo', '할 일'], ['live', '상인·얼럿'], ['shop', '상점 물건']];
try { const v = JSON.parse(localStorage.getItem(VIEWKEY)); for (const k in tile) tile[k] = k === 'shop' && v?.shop === undefined ? true : v?.[k] === true; } catch { /* 기본값은 목록 */ }
function setView(k, on) { for (const n in tile) if (k === 'all' || k === n) tile[n] = on; try { localStorage.setItem(VIEWKEY, JSON.stringify(tile)); } catch { /* 보기 설정은 잃어도 된다 */ } render(); }
const viewBtns = (k, name = '') => `<span class="join" role="group" aria-label="${name}${name ? ' ' : ''}보기 방식">${[['목록', false], ['타일', true]].map(([t, on]) => { const p = k === 'all' ? Object.values(tile).every(v => v === on) : tile[k] === on; return `<button data-act="view${+on}" data-id="${k}" aria-pressed="${p}" class="${p ? 'main' : ''}">${t}</button>`; }).join('')}</span>`;
const tabs = (name, l) => `<nav class="tabs" aria-label="${name}">${l.map(([href, t, on, n]) => `<a href="${href}" ${on ? 'aria-current="page"' : ''}>${t}${n ? ` <small>${n}</small>` : ''}</a>`).join('')}</nav>`;
const synTabs = mat => `<h1>신디케이트${mat ? '<span class="sr"> 승급 재료</span>' : ''}</h1>${tabs('신디케이트', [['#/', '평판', !mat], ['#/materials', '재료', mat]])}`;

/* ---------- 화면 조각 ---------- */
const DARK = ['quills', 'vox', 'entrati', 'necraloid', 'holdfasts', 'glaive']; // 어두운 문양은 밝게 바꿔 보여 준다
const emblem = s => `<img class="em ${DARK.includes(s.id) ? 'dk' : ''}" src="${imgUrl(window.WF_EMBLEM[s.id])}" alt="" width="28" height="28">`;
const rankTitle = s => { const x = state.syn[s.id]; if (!s.ranks.length) return '등급 없음'; const r = s.ranks.find(r => r.r === x.rank); return `${x.rank}등급 ${r ? r.ko || r.en : ''}`; };
const colors = s => `--sbg:${s.bg};--sfg:${s.fg}`;
// 얼굴 확대 위치: [가로 중심 %, 세로 중심 %, 보여 줄 너비 비율]
const CROP = { ostron: [50, 13.5, .4], quills: [55, 24, .7], solaris: [52, 15, .45], vox: [41, 13, .38], ventkids: [55, 13.5, .4], hex: [41, 22, .42], hexis: [48, 30, .2], fornax: [44, 60, .35], necraloid: [55, 43, .5], nightcap: [38.5, 47, .17], conclave: [47, 39, .65], cavia: [47, 41, .6], entrati: [62, 22.5, .38] };
const face = (s, big) => { const c = CROP[s.id];
  return `<div class="face"><span aria-hidden="true">${esc(s.npcEn[0])}</span><img src="${esc(big ? imgUrl(window.WF_NPC[s.id]) : s.img)}" data-small="${esc(s.img)}" alt="${big ? esc(s.npc) + ' 얼굴' : ''}" ${big ? '' : 'loading="lazy"'} ${c ? `class="crop" style="width:${100 / c[2]}%;transform:translate(-${c[0]}%,-${c[1]}%)"` : s.id === 'perrin' ? 'style="object-position:50% 48%"' : ''}></div>`; };
const bar = (v, m, c) => `<div class="bar ${c}"><i style="width:${m > 0 ? Math.max(0, Math.min(100, v / m * 100)) : 0}%"></i></div>`;
const addForm = (s, big) => `<form class="add" data-add="${s.id}"><div class="join"><input type="number" name="n" min="1" step="1" data-gain="${s.id}" placeholder="획득 평판" aria-label="${esc(nm(s))} 획득 평판" inputmode="numeric" autocomplete="off"><button>추가</button></div>${big ? `<div class="quick">${[1000, 5000, 10000].map(n => `<button type="button" data-act="quick" data-id="${s.id}" data-i="${n}" ${left(s) ? '' : 'disabled'}>+${fmt(n)}</button>`).join('')}<button type="button" data-act="fill" data-id="${s.id}" ${left(s) ? '' : 'disabled'}>한도까지</button></div>` : `<button type="button" class="link" data-act="fill" data-id="${s.id}">한도 채움</button>`}</form>`;
// 보이는 숫자를 그 자리에서 고친다
const meter = (label, attr, v, max, b) => `<div class="meter"><div><label>${label} <input type="text" class="edit" inputmode="numeric" autocomplete="off" ${attr} value="${fmt(v)}"></label><span class="num">/ ${fmt(max)}</span></div>${b}</div>`;
const weekly = s => { const x = state.syn[s.id];
  if (s.mode === 'weekly') return `<label class="chk"><input type="checkbox" data-week="${s.id}" ${x.week === weekKey() ? 'checked' : ''}> 이번 주 나르메르 파괴 완료 (+1등급)</label>`;
  const r = s.need[x.rank + 1];
  return `<div class="row sp"><span>분석 완료한 버섯 <b class="num">${x.shroom}/16</b></span><span class="row"><button data-act="shroom-" data-id="${s.id}" aria-label="버섯 1개 빼기">−</button><button data-act="shroom+" data-id="${s.id}" aria-label="버섯 1개 더하기">+</button></span></div><p class="small dim">${r ? `다음 등급까지 ${r - x.shroom}개` : '최고 등급입니다'}</p>`; };

// 재료 설명: 무엇인지, 그 아래에 어디서 얻는지
const matInfo = k => { const m = MAT[k]; return m ? `<p class="what">${esc(m[0])}</p>${plOnly(m[1]) ? '' : `<p class="where"><b>${esc(m[1])}</b></p>`}${plChips(m[1] + ' ' + m[2].join(' '))}<ul class="how">${m[2].map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''; };
const matLine = i => `<li class="${have(i) ? 'ok' : ''}"><span class="row sp"><span>${esc(itemName(i[0]))}</span><span class="num">${fmt(Math.min(state.inv[i[0]] || 0, i[1]))}/${fmt(i[1])}</span></span>${MAT[i[0]] ? `<span class="at">${esc(MAT[i[0]][1])}</span>` : ''}</li>`;

const RELAY = '아무 릴레이';
function card(s) {
  const x = state.syn[s.id], n = next(s), [lo, hi] = range(s, x), used = state.daily[pool(s)];
  let b;
  if (s.mode) b = weekly(s);
  else {
    b = `<div><div class="row sp small"><span>등급 평판</span><span class="num">${fmt(x.standing)} / ${fmt(hi)}</span></div>${bar(x.rank < 0 ? x.standing - lo : x.standing, x.rank < 0 ? hi - lo : hi, 'st')}</div>`;
    if (s.cat !== 'faction') b += `<div><div class="row sp small"><span>오늘</span><span class="num">${fmt(used)} / ${fmt(cap())}</span></div>${bar(used, cap(), 'day')}</div>`;
    b += addForm(s);
    if (n) b += ready(s, n) ? `<button class="main wrap" data-act="rankup" data-id="${s.id}">${esc(n.label)}</button>`
      : `<div class="need"><p class="small">${esc(n.label)}</p>${n.items.length ? `<ul>${n.items.map(matLine).join('')}</ul>` : '<p class="small dim">재료 없음</p>'}</div>`;
    else b += `<p class="small ok">${s.cap ? '등급 없음' : '최고 등급'}</p>`;
  }
  return `<article class="card ${!s.mode && !left(s) ? 'done' : ''}" style="${colors(s)}"><a class="who" href="#/s/${s.id}">${face(s)}<div><h3>${esc(nm(s))}</h3><p class="rank">${esc(rankTitle(s)).replace(/^-?\d+/, '<b>$&</b>')}</p><p>${esc(s.npc)}</p><p class="loc">${esc(s.planet)}${s.planet === RELAY ? '' : `<br>${esc(s.place)}`}</p></div></a><div class="body">${b}</div></article>`;
}

/* ---------- 화면 ---------- */
// 지역: [id, 이름, 그 안의 장소, { 신디케이트: 지역 안에서 다른 장소에 있을 때 그 이름 }]
const REGIONS = [
  ['relay', '릴레이', '아무 릴레이나', { steel: '', hexis: '', suda: '', perrin: '', veil: '', loka: '', simaris: '', conclave: '' }],
  ['earth', '지구', '시터스, 드리프터의 야영지', { ostron: '시터스', quills: '시터스', kahl: '드리프터의 야영지' }],
  ['venus', '금성', '포르투나', { solaris: '', vox: '', ventkids: '', nightcap: '' }],
  ['deimos', '데이모스', '네크랄리스크, 해부의 성역', { entrati: '네크랄리스크', necraloid: '네크랄리스크', cavia: '해부의 성역' }],
  ['zariman', '자리만', '크리살리스', { holdfasts: '' }],
  ['hollvania', '홀바니아', '1999년 중앙 쇼핑몰', { hex: '' }],
  ['tau', '타우', 'Perita, Fornax', { glaive: 'Perita', fornax: 'Fornax' }]];
const ORDER = REGIONS.flatMap(g => Object.keys(g[3]).map(id => SYN[id]));
function regionState(l) { // l: 이 지역에서 진행 중인 곳
  const t = [], f = l.find(s => s.cat === 'faction'), own = l.filter(s => s.cat !== 'faction' && !s.mode), wk = l.find(s => s.mode === 'weekly'), r = l.filter(s => ready(s)).length;
  if (f) t.push(left(f) ? `팩션 ${fmt(left(f))} 남음` : '팩션 한도 완료');
  if (own.length) t.push(`한도 완료 ${own.filter(s => !left(s)).length}/${own.length}`);
  if (wk) t.push(state.syn[wk.id].week === weekKey() ? '이번 주 완료' : '이번 주 미완료');
  if (r) t.push(`<b>승급 가능 ${r}</b>`);
  return t.join(' · ');
}
/** 오른쪽 패널: 마스터리 심볼과 모든 신디케이트의 현재 등급 */
function side() {
  const mr = document.getElementById('mr'), ic = document.getElementById('mricon'), src = imgUrl(window.WF_RANK[state.mr]);
  if (document.activeElement !== mr) mr.value = state.mr;
  if (ic.getAttribute('src') !== src) { ic.style.visibility = ''; ic.src = src; }
  document.getElementById('mrname').textContent = state.mr > 30 ? `레전더리 ${state.mr - 30}` : '';
  document.getElementById('cap').textContent = fmt(cap());
  const mat = pageHash() === '#/materials', l = mat ? matGroups().map(g => g.s) : ORDER.filter(s => !state.syn[s.id].hide);
  const li = (s, on, num, pct, tag) => `<li style="${colors(s)}"><${tag} ${on}>${emblem(s)}<span class="n">${esc(nm(s))}</span>${num}<i style="width:${pct}%"></i></${tag.split(' ')[0]}></li>`;
  const rows = l.map(s => {
    if (mat) { const g = matGroups().find(g => g.s === s), p = mv.pick.includes(s.id);
      return li(s, `aria-pressed="${p}"`, `<b class="${g.keys.length ? 'frac' : ''}">${g.keys.length ? `${g.ok}/${g.keys.length}<span class="sr"> 재료 모음</span>` : ''}</b>`, g.keys.length ? g.ok / g.keys.length * 100 : 0, `button data-act="pick" data-id="${s.id}"`); }
    const x = state.syn[s.id], [lo, hi] = range(s, x), r = s.ranks.find(r => r.r === x.rank);
    const pct = s.mode ? x.rank / maxRank(s) * 100 : (x.rank < 0 ? (x.standing - lo) / (hi - lo) : Math.max(0, x.standing) / hi) * 100;
    return li(s, '', `<span class="t">${s.ranks.length ? esc(r?.ko || r?.en || '') : '평판'}</span><b>${s.ranks.length ? x.rank + '<span class="sr">등급</span>' : Math.floor(pct) + '%'}</b>`, pct, `a href="#/s/${s.id}"`); }).join('');
  const has = mat && mv.pick.some(id => l.some(s => s.id === id));
  const html = fold(mat ? 'side-mat' : 'side', 'ranks' + (has ? ' has' : ''), mat ? '재료 볼 곳' : '평판 등급', '', `<ul>${rows}</ul>`), box = document.getElementById('ranks');
  if (box.dataset.html !== html) {
    const id = box.contains(document.activeElement) && document.activeElement.dataset.id;
    box.innerHTML = html; box.dataset.html = html; if (id) box.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
  }
}
const sel = new Set(); // 한 번에 추가하려고 체크한 곳
function home() {
  const all = ORDER.filter(s => !state.syn[s.id].hide);
  if (!all.length) return '<p>모두 숨겨져 있습니다. <a href="#/settings">설정</a>에서 다시 켜세요.</p>';
  let h = synTabs(false) + '<div class="head ends"><span><button class="link" data-act="open">모두 펼치기</button><button class="link" data-act="close">모두 접기</button></span></div>';
  for (const [id, t, places, at] of REGIONS) {
    const l = all.filter(s => s.id in at), on = l.filter(active), rest = l.filter(s => !active(s)); if (!l.length) continue;
    let b = '';
    if (on.some(s => s.cat === 'faction')) { const u = state.daily[FACTION];
      b = `<div class="shared"><div class="row sp"><span>팩션 오늘 평판</span><span class="num">${fmt(u)} / ${fmt(cap())}</span></div>${bar(u, cap(), 'day')}<label class="chk small"><input type="checkbox" data-rel ${state.relations ? 'checked' : ''}> 동맹·적대 평판도 같이 계산</label></div>`; }
    if (on.length) b += `<div class="grid">${on.map(card).join('')}</div>`;
    if (rest.length) b += `<ul class="rest">${rest.map(s => `<li style="${colors(s)}"><a href="#/s/${s.id}"><i>${emblem(s)}</i><span>${esc(nm(s))}${at[s.id] ? `<small>${at[s.id]}</small>` : ''}</span></a><label class="tick"><input type="checkbox" data-sel="${s.id}" ${sel.has(s.id) ? 'checked' : ''} aria-label="${esc(nm(s))} 선택"></label></li>`).join('')}</ul>`;
    h += fold('r-' + id, 'group', `${t} <small>${places}</small>`, regionState(on), b).replace('<div class="in">', rest.length > 1 ? `<div class="in"><button class="link all" data-act="selall" data-id="${id}" aria-label="${t} ${rest.every(s => sel.has(s.id)) ? '모두 해제' : '모두 선택'}">${rest.every(s => sel.has(s.id)) ? '모두 해제' : '모두 선택'}</button>` : '<div class="in">');
  }
  for (const id of sel) if (active(SYN[id]) || state.syn[id].hide) sel.delete(id);
  if (sel.size) h += `<div class="selbar"><span><b>${sel.size}곳</b> 선택</span><button class="link" data-act="selclear">선택 해제</button><button class="main" data-act="seladd">진행 중에 추가</button></div>`;
  return h;
}
const invInput = (k, at = '') => `<input type="number" min="0" value="${state.inv[k] || 0}" data-inv="${esc(k)}" data-at="${at}" aria-label="${esc(itemName(k))} 보유 수량" inputmode="numeric">`;
const two = (ko, en) => ko && ko !== en ? `${esc(ko)} <span class="dim small">${esc(en)}</span>` : esc(en);
const money = m => m ? `${esc(curName(m[1]))} ${fmt(m[0])}` : '';

const rankNeed = r => { const t = [money(r.money), r.r > 0 ? `평판 ${fmt(D.max[r.r - 1])}` : ''].filter(Boolean).join(', ');
  return (r.items.length ? `<ul class="plain">${r.items.map(i => `<li>${itB('e:' + i[0], esc(itemName(i[0])))} <b class="num">${fmt(i[1])}</b>${MAT[i[0]] ? `<span class="at">${esc(MAT[i[0]][1])}</span>` : ''}</li>`).join('')}</ul>` : '') + (t || (r.items.length ? '' : '없음')); };
function detail(s) {
  const x = state.syn[s.id], n = next(s), [lo, hi] = range(s, x);
  let h = `<div class="wfbar"><div><h2 id="wfname">${esc(nm(s))}</h2>${s.ko ? `<small class="dim">${esc(s.en)}</small>` : ''}</div><button class="link" data-act="${active(s) ? 'off' : 'on'}" data-id="${s.id}">${active(s) ? '진행 중에서 빼기' : '진행 중에 추가'}</button><button class="x" data-act="wfclose" aria-label="닫기">×</button></div><section class="hero" style="${colors(s)}">${face(s, true)}<div class="txt"><dl><dt>NPC</dt><dd><b>${esc(s.npc)}</b>${s.npcEn !== s.npc ? ` (${esc(s.npcEn)})` : ''}, ${esc(s.role)}</dd>${s.planet === RELAY ? `<dt>지역</dt><dd>${RELAY}</dd><dt>위치</dt><dd>${esc(s.place)}, ${esc(s.spot)}</dd>` : `<dt>행성</dt><dd>${esc(s.planet)}</dd><dt>지역</dt><dd>${esc(s.place)}</dd><dt>위치</dt><dd>${esc(s.spot)}</dd>`}${s.where ? `<dt>이용 가능</dt><dd>${esc(s.where)}</dd>` : ''}${s.quest ? `<dt>조건</dt><dd>${esc(s.quest)}</dd>` : ''}${s.rel ? `<dt>관계</dt><dd>동맹 ${esc(nm(SYN[s.rel[0]]))}, 대립 ${esc(nm(SYN[s.rel[1]]))}, 적대 ${esc(nm(SYN[s.rel[2]]))}</dd>` : ''}</dl>${plSynAt(s).length ? `<ul class="plc">${plSynAt(s).map(p => plCard(p)).join('')}</ul>` : ''}</div></section>`;
  h += `<div class="cols"><section class="panel" style="${colors(s)}"><h2>내 진행 상황</h2>`;
  if (s.mode) h += weekly(s);
  if (!s.mode) {
    const u = state.daily[pool(s)];
    h += addForm(s, true) + meter(s.cap ? '현재 평판' : '등급 평판', `data-standing="${s.id}"`, x.standing, hi, bar(x.rank < 0 ? x.standing - lo : x.standing, x.rank < 0 ? hi - lo : hi, 'st'))
      + meter(`오늘${s.cat === 'faction' ? ' <small>팩션 6곳 합계</small>' : ''}`, `data-daily="${s.id}"`, u, cap(), bar(u, cap(), 'day'));
  }
  if (s.ranks.length && s.mode !== 'mushroom') h += `<div class="rk"><div class="row sp"><span>등급</span><b>${esc(rankTitle(s))}</b></div><div role="group" aria-label="등급">${s.ranks.map(r => `<button data-act="rank" data-id="${s.id}" data-i="${r.r}" aria-pressed="${r.r === x.rank}" aria-label="${r.r} 등급 ${esc(r.ko || r.en)}">${r.r}</button>`).join('')}</div>${s.ranks.find(r => r.r === 0)?.money && x.rank === 0 ? `<label class="chk"><input type="checkbox" data-joined="${s.id}" ${x.joined ? 'checked' : ''}> 가입함</label>` : ''}</div>`;
  h += etaTable(s);
  h += '</section>';
  if (n) h += `<section class="panel"><h2>${esc(n.label)}</h2>${n.items.length ? `<table><thead><tr><th>재료</th><th class="r">필요</th><th class="r">보유</th></tr></thead><tbody>${n.items.map(i => `<tr><td>${matCell(i[0], itTwo(i[0], D.items[i[0]]) + matInfo(i[0]))}</td><td class="r ${have(i) ? 'ok' : ''}">${fmt(i[1])}</td><td class="r">${invInput(i[0])}</td></tr>`).join('')}</tbody></table>` : '<p>필요한 재료가 없습니다.</p>'}<p>${[money(n.money), n.need ? `평판 ${fmt(n.need)}` : ''].filter(Boolean).join(', ')}</p>${n.note ? `<p class="bad">추가 조건: ${esc(n.note)}</p>` : ''}<button class="main" data-act="rankup" data-id="${s.id}" ${ready(s, n) ? '' : 'disabled'}>${n.join ? '가입' : '승급'} 완료 처리</button><p class="small dim">재료는 보유 수량에서 빠집니다.</p></section>`;
  else if (s.ranks.length) h += `<section class="panel"><h2>승급</h2><p>${x.rank >= maxRank(s) ? '최고 등급입니다.' : s.mode === 'weekly' ? '주간 미션 한 번에 1등급씩 오릅니다.' : '버섯을 분석한 수만큼 오릅니다.'}</p></section>`;
  h += `${fold('d-gain', 'panel', '평판 얻는 방법', '', `<ul>${s.gain.map(g => `<li>${esc(g)}</li>`).join('')}</ul>${s.trade.length ? `<table><thead><tr><th>항목</th><th class="r">평판</th><th class="r">오늘 한도까지</th><th><span class="sr">추가</span></th></tr></thead><tbody>${s.trade.map((t, i) => `<tr><td>${t[2] ? esc(t[0]) : itTwo(t[0], D.items[t[0]])}</td><td class="r">${fmt(t[1])}</td><td class="r">${t[2] === 2 ? '한도 제외' : fmt(Math.ceil(left(s) / t[1])) + (t[2] ? '회' : '개')}</td><td class="r"><button data-act="trade" data-id="${s.id}" data-i="${i}" aria-label="+1 ${esc(t[2] ? t[0] : itemName(t[0]))} 평판 추가">+1</button></td></tr>`).join('')}</tbody></table>` : ''}`)}`;
  if (s.ranks.length) h += fold('d-rank', 'panel', '등급표', '', `<div class="scroll"><table><thead><tr><th>등급</th><th>${s.mode === 'mushroom' ? '분석한 버섯' : '승급에 필요한 것'}</th></tr></thead><tbody>${s.ranks.filter(r => r.r >= 0).map(r => `<tr class="${r.r === x.rank ? 'now' : r.r < x.rank ? 'past' : ''}"><td>${r.r} ${two(r.ko, r.en)}</td><td>${s.mode === 'mushroom' ? s.need[r.r] + '개' : s.mode ? (r.r > 1 ? '주간 미션 1회' : '시작 등급') : rankNeed(r)}${r.note ? `<br><span class="small">${esc(r.note)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>`);
  h += `</div>${s.id === 'simaris' ? fold('d-synth', 'panel', '오늘의 신디시스 타겟', '', synthPart()) : ''}${jobsPanel(s)}${fold('d-offers', 'panel', '보상', `${s.offers.length}개`, `<div class="filters"><input type="search" id="q" placeholder="보상 이름 검색 (한글/영문)" aria-label="보상 검색"><label>등급 <select id="fr"><option value="">전체</option>${[...new Set(s.offers.map(o => o[3]))].sort((a, b) => (a ?? 99) - (b ?? 99)).map(r => `<option value="${r ?? 'x'}">${r === null ? '등급 무관/미표기' : r + '등급'}</option>`).join('')}</select></label><label><input type="checkbox" id="fo"> 미보유만</label>${viewBtns('offer')}</div>${offerList('', 'id="ol"')}<p id="oc" class="small dim" role="status"></p>`)}<p class="small"><a href="${esc(s.wiki)}" target="_blank" rel="noopener">위키 원문 보기 (새 창)</a></p>`;
  return h;
}
const offerList = (body, attr = '') => tile.offer ? `<ul class="tiles" ${attr}>${body}</ul>` : `<div class="scroll"><table><thead><tr><th>보유</th><th>보상</th><th>등급</th><th class="r">가격</th></tr></thead><tbody ${attr}>${body}</tbody></table></div>`;
const offerItem = (s, o) => { const k = offKey(s, o), own = state.own[k], name = esc(o[1] || o[0]);
  if (tile.offer) return `<li class="${own ? 'own' : ''}"><div class="pic ${o[6] ? 'lt' : ''}"><img src="${esc(o[5])}" alt="" loading="lazy" width="96" height="96"></div><label class="tick"><input type="checkbox" data-own="${esc(k)}" ${own ? 'checked' : ''} aria-label="${name} 보유"></label><p class="nm">${itB('e:' + o[0], name)}</p>${o[1] && o[1] !== o[0] ? `<p class="dim small">${esc(o[0])}</p>` : ''}<p class="cost small"><span>${o[3] === null || o[3] === undefined ? '' : o[3] + '등급'}</span><b class="num">${fmt(o[2])}${o[4] ? ` ${esc(curName(o[4]))}` : ''}</b></p></li>`;
  return `<tr class="${own ? 'own' : ''}"><td><input type="checkbox" data-own="${esc(k)}" ${own ? 'checked' : ''} aria-label="${esc(o[1] || o[0])} 보유"></td><td><div class="item"><span class="pic ${o[6] ? 'lt' : ''}"><img src="${esc(o[5])}" alt="" loading="lazy" width="56" height="56"></span><div>${itTwo(o[0], o[1])}</div></div></td><td>${o[3] ?? ''}</td><td class="r">${fmt(o[2])}${o[4] ? ` ${esc(curName(o[4]))}` : ''}</td></tr>`; };
function fillOffers() {
  const s = synAt(), body = document.getElementById('ol'); if (!s || !body) return;
  const q = filt.q.trim().toLowerCase();
  const l = s.offers.filter(o => (!q || (o[0] + ' ' + o[1]).toLowerCase().includes(q)) && (filt.r === '' || String(o[3] ?? 'x') === filt.r) && (!filt.o || !state.own[offKey(s, o)])).sort((a, b) => (a[3] ?? 99) - (b[3] ?? 99));
  body.innerHTML = l.map(o => offerItem(s, o)).join('') || (tile.offer ? '<li class="none">조건에 맞는 보상이 없습니다.</li>' : '<tr><td colspan="4">조건에 맞는 보상이 없습니다.</td></tr>');
  document.getElementById('oc').textContent = `${l.length}개 표시, 보유 ${s.offers.filter(o => state.own[offKey(s, o)]).length}/${s.offers.length}`;
}
let filt = { q: '', r: '', o: false };
/* 재료 화면 보기 설정: 고른 신디케이트, 부족한 것만, 최고 등급까지 (기록과 따로 저장) */
const MATKEY = 'wf-syndicate-mat-v1', openMat = new Set();
let mv = { pick: [], need: false, all: false };
try { const v = JSON.parse(localStorage.getItem(MATKEY)); if (v) mv = { pick: Array.isArray(v.pick) ? v.pick.filter(id => SYN[id]) : [], need: !!v.need, all: !!v.all }; } catch { /* 기본값 */ }
function setMat(p) { Object.assign(mv, p); try { localStorage.setItem(MATKEY, JSON.stringify(mv)); } catch { /* 보기 설정은 잃어도 된다 */ } render(); }
function matGroups() {
  const groups = [], add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  for (const s of ORDER) {
    const x = state.syn[s.id], n = next(s); if (x.hide || !n) continue;
    const g = { s, n, items: {}, cash: {} };
    const put = step => { for (const [k, c] of step.items) add(g.items, k, c); if (step.money) add(g.cash, step.money[1], step.money[0]); };
    put(n);
    if (mv.all) { if (x.rank === -2) put(s.neg[-1]); const from = x.rank < 0 || n.join ? 1 : x.rank + 2; s.ranks.filter(r => r.r >= from).forEach(put); }
    g.keys = Object.keys(g.items); g.ok = g.keys.filter(k => have([k, g.items[k]])).length;
    groups.push(g);
  }
  return groups;
}
function materials() {
  const groups = matGroups(), add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  const picked = groups.filter(g => mv.pick.includes(g.s.id)), mine = groups.filter(g => active(g.s)), base = mine.length ? mine : groups, shown = picked.length ? picked : base;
  const total = (l, f) => { const o = {}; l.forEach(g => Object.entries(g[f]).forEach(([k, v]) => add(o, k, v))); return o; };
  const tot = total([...new Set([...base, ...shown])], 'items'), seen = total(shown, 'items'), cash = total(shown, 'cash');
  const sum = c => Object.entries(c).map(([c, v]) => `${esc(curName(c))} <b class="num">${fmt(v)}</b>`).join(', ');
  const inv = k => state.inv[k] || 0;
  const info = (g, k) => { const m = MAT[k], id = g.s.id + '|' + k, note = tot[k] > g.items[k] ? `<p class="small dim">다른 곳까지 합쳐 ${fmt(tot[k])}개</p>` : '';
    if (!tile.mat && picked.length || !m) return itTwo(k, D.items[k]) + matInfo(k) + note;
    return `<details class="mi" data-mi="${esc(id)}" ${openMat.has(id) ? 'open' : ''}><summary><span>${esc(itemName(k))}</span><span class="dim small">${esc(m[1])}</span></summary>${D.items[k] && D.items[k] !== k ? `<p class="small dim">${esc(k)}</p>` : ''}<p class="what">${esc(m[0])}</p>${plChips(m[1] + ' ' + m[2].join(' '))}<ul class="how">${m[2].map(t => `<li>${esc(t)}</li>`).join('')}</ul>${note}<button class="link" data-item="e:${esc(k)}" data-name="${esc(itemName(k))}" aria-haspopup="dialog" aria-label="${esc(itemName(k))} 상세 정보">상세 정보</button></details>`; };
  const row = (g, k) => { const need = g.items[k], d = Math.max(0, need - inv(k)), all = Math.max(0, seen[k] - inv(k));
    return `<tr><td>${matCell(k, info(g, k))}</td><td class="r">${fmt(need)}</td><td class="r">${invInput(k, g.s.id)}</td><td class="r ${all ? 'bad' : 'ok'}">${d ? fmt(d) : all ? `<span class="small">합계<br>${fmt(all)}</span>` : '충분'}</td></tr>`; };
  const matTile = (g, k) => { const need = g.items[k], d = Math.max(0, need - inv(k)), all = Math.max(0, seen[k] - inv(k));
    return `<li><div class="pic"><img src="${esc(matImg(k))}" alt="" loading="lazy" width="96" height="96"></div>${info(g, k)}<div class="qty">${invInput(k, g.s.id)}<span class="num">/ ${fmt(need)}</span></div><p class="small ${all ? 'bad' : 'ok'}">${d ? `${fmt(d)} 부족` : all ? `합계 ${fmt(all)} 부족` : '충분'}</p></li>`; };
  // 여러 신디케이트가 함께 쓰는 재료는, 보이는 신디케이트를 모두 채울 만큼 있어야 다 모은 것으로 본다
  const lack = g => mv.need ? g.keys.filter(k => inv(k) < seen[k]) : g.keys;
  const block = g => { const ks = lack(g);
    return fold((picked.length ? 'p-' : 'm-') + g.s.id, 'panel mat', esc(nm(g.s)), `${esc(mv.all ? '최고 등급까지' : g.n.label)}${g.keys.length ? ` · 재료 <b>${g.ok}/${g.keys.length}</b>` : ''}`,
      `${ks.length && tile.mat ? `<ul class="tiles mats">${ks.map(k => matTile(g, k)).join('')}</ul>` : ks.length ? `<div class="scroll"><table><thead><tr><th>재료</th><th class="r">필요</th><th class="r">보유</th><th class="r">부족</th></tr></thead><tbody>${ks.map(k => row(g, k)).join('')}</tbody></table></div>` : `<p>${g.keys.length ? '다 모았습니다.' : '재료 없음'}</p>`}${sum(g.cash) ? `<p>${sum(g.cash)}</p>` : ''}`, `style="${colors(g.s)}"`); };
  const list = mv.need && !picked.length ? shown.filter(g => lack(g).length) : shown, gone = shown.length - list.length;
  return `${synTabs(true)}
<div class="head"><span class="row"><span class="join"><button data-act="mat0" aria-pressed="${!mv.all}" class="${mv.all ? '' : 'main'}">다음 승급까지</button><button data-act="mat1" aria-pressed="${mv.all}" class="${mv.all ? 'main' : ''}">최고 등급까지</button></span><label class="chk"><input type="checkbox" id="mneed" ${mv.need ? 'checked' : ''}> 부족한 것만</label>${viewBtns('mat')}</span><span>${picked.length ? '<button class="link" data-act="pickall">전체 보기</button>' : ''}<button class="link" data-act="open">모두 펼치기</button><button class="link" data-act="close">모두 접기</button></span></div>
${sum(cash) && list.length > 1 ? `<p class="cash">합계 ${sum(cash)}</p>` : ''}${list.map(block).join('')}${!groups.length ? '<p>필요한 재료가 없습니다.</p>' : gone ? `<p class="dim">다 모은 곳 ${gone}곳은 숨겼습니다.</p>` : ''}`;
}
function settings() {
  return `<h1 style="margin-bottom:16px">설정</h1><section class="panel"><h2>백업</h2><p>기록은 이 브라우저에만 있습니다. 방문 기록을 지우면 같이 지워지니 가끔 받아 두세요.</p><div class="row"><button class="main" data-act="export">백업 파일 받기</button><button data-act="import">백업 불러오기</button><input type="file" id="file" accept="application/json,.json" hidden><button data-act="undo" ${undoState ? '' : 'disabled'}>마지막 변경 되돌리기</button><button data-act="reset">모든 기록 지우기</button></div></section><section class="panel"><h2>보기 방식</h2><p>각 화면을 목록으로 볼지 타일로 볼지 정합니다. 화면 안에서 바꿔도 여기에 같이 반영됩니다.</p><ul class="views">${[['all', '모든 화면'], ...VIEWS].map(([k, t]) => `<li><span>${t}</span>${viewBtns(k, t)}</li>`).join('')}</ul></section><section class="panel"><h2>표시할 신디케이트</h2><div class="checks">${D.syn.map(s => `<label class="chk"><input type="checkbox" data-show="${s.id}" ${state.syn[s.id].hide ? '' : 'checked'}> ${esc(nm(s))}</label>`).join('')}</div></section><section class="panel"><h2>계산 기준</h2><ul><li>일일 한도는 16,000 + 마스터리 랭크 × 500. 레전더리 1은 31로 넣으세요.</li><li>매일 오전 9시(한국 시간)에 초기화됩니다.</li><li>신디케이트 미션 보상과 메달리온은 한도에 안 들어갑니다.</li></ul></section><p class="foot">데이터 기준일 ${D.built}. 등급, 위치, 보상 정보와 이미지 출처: <a href="https://wiki.warframe.com" target="_blank" rel="noopener">WARFRAME Wiki (새 창)</a> (<a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noopener">CC BY-NC-SA 3.0, 새 창</a>). 한국어 이름: <a href="https://www.npmjs.com/package/warframe-public-export-plus" target="_blank" rel="noopener">warframe-public-export-plus (새 창)</a>. 워프레임과 무기가 나오는 곳과 확률: 공식 드롭표를 옮긴 <a href="https://github.com/WFCD/warframe-drop-data" target="_blank" rel="noopener">warframe-drop-data (새 창)</a>, 2026-12-17 기준. 할 일, 상인·얼럿, 장비의 이미지: Warframe 공식 Public Export. 동반자를 얻는 방법: <a href="https://www.warframe.com/ko/news/companions-guide" target="_blank" rel="noopener">공식 동반자 가이드 (새 창)</a>. 할 일과 상인·얼럿 화면을 열면 실시간 정보를 받으려고 warframestat.us에 접속하며, 여기 저장된 기록은 보내지 않습니다. 비공식 팬 사이트이며 Warframe과 관련 이미지의 권리는 Digital Extremes에 있습니다.</p>`;
}

/* ---------- 렌더링 ---------- */
let lastHash = null, lastPage = null;
function focusTop() { const t = app.querySelector('h1') || app; t.tabIndex = -1; t.focus({ preventScroll: true }); }
function render() {
  const h = location.hash || '#/', s = synAt(h); if (!s) synBase = h.replace(/^(#\/(?:frames|weapons|modular|pets|shop))\/.*/, '$1');
  const hp = (s ? synBase : h).replace(/^(#\/(?:live|frames|weapons|modular|pets|shop))\/.*/, '$1'), y = scrollY, tabbed = hp === lastPage && h !== lastHash && document.activeElement?.closest('.tabs'), a = document.activeElement;
  const mark = a && app.contains(a) ? ['act', 'item', 'gain', 'sel', 'inv', 'at', 'standing', 'daily', 'own', 'week', 'joined', 'show', 'rel', 'task', 'taskshow', 'synth', 'once', 'wfed', 'wfp'].filter(k => a.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(a.dataset[k])}"]`).join('') + (a.dataset.id ? `[data-id="${a.dataset.id}"]` : '') + (a.dataset.i ? `[data-i="${a.dataset.i}"]` : '') : '';
  const page = { '#/todo': todo, '#/live': livePage, '#/frames': frames, '#/weapons': frames, '#/modular': frames, '#/pets': frames, '#/shop': shops, '#/materials': materials, '#/settings': settings }[hp];
  if (h !== lastHash) filt = { q: '', r: '', o: false };
  app.innerHTML = page ? page() : home();
  wfPop(h);
  document.title = (s ? nm(s) + ' | ' : { '#/todo': '할 일 | ', '#/live': '상인·얼럿 | ', '#/frames': '워프레임 | ', '#/weapons': '무기 | ', '#/modular': '조합 무기 | ', '#/pets': '동반자 | ', '#/shop': '상점 | ', '#/materials': '승급 재료 | ', '#/settings': '설정 | ' }[hp] || '') + '워프레임 트래커';
  document.querySelectorAll('[data-nav]').forEach(n => (n.dataset.nav === (!page || page === materials ? 'home' : page === frames ? 'frames' : hp.slice(2))) ? n.setAttribute('aria-current', h !== hp || (page === frames && hp !== '#/frames') ? 'true' : 'page') : n.removeAttribute('aria-current'));
  document.body.dataset.page = page ? hp.slice(2) : '';
  side();
  if (tabbed) { scrollTo(0, y); app.querySelector('.tabs [aria-current]')?.focus({ preventScroll: true }); }
  else if (h !== lastHash && (page === frames || page === shops || s || synAt(lastHash || '')) && lastPage === hp) { scrollTo(0, y); if (!wfBox.open && a?.matches('[data-wfgo], a[href^="#/s/"], [data-act="wff"]')) app.querySelector(a.dataset.act ? '[data-act="wff"][aria-pressed="true"]' : `[href="${CSS.escape(a.getAttribute('href'))}"]`)?.focus({ preventScroll: true }); } // 팝업만 열고 닫는다
  else if (h !== lastHash) { if (lastHash !== null) focusTop(); scrollTo(0, 0); } else { scrollTo(0, y); if (mark) { app.querySelector(mark)?.focus({ preventScroll: true }); if (!app.contains(document.activeElement)) { const b = a.dataset.id && app.querySelector(`button[data-id="${a.dataset.id}"]:not(:disabled)`); b ? b.focus({ preventScroll: true }) : focusTop(); } } }
  lastHash = h; lastPage = hp; tick(); refreshLive();
}
let tt;
function toast(m, undo) {
  const t = document.getElementById('toast'); clearTimeout(tt); t.textContent = m;
  if (undo) { const b = document.createElement('button'); b.textContent = '되돌리기'; b.onclick = () => { undoLast(); if (document.activeElement === document.body) focusTop(); }; t.append(b); }
  hideToast();
}
function hideToast() { clearTimeout(tt); tt = setTimeout(() => { const t = document.getElementById('toast'); t.matches(':hover, :focus-within') ? hideToast() : t.textContent = ''; }, 6000); }
function undoLast() { if (!undoState) return; state = normalize(JSON.parse(undoState)); undoState = null; rollover(); save(); render(); toast('되돌렸습니다.'); }
function tick() {
  document.getElementById('timer').innerHTML = untilHtml(nextDay());
}

/* ---------- 마스터리 랭크 고르기 ---------- */
const mrPick = document.getElementById('mrpick') || document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'mrpick' })); // 예전 index.html이 캐시에 남아 있어도 동작하게
function openMr() { // 1~30은 같은 모양이 세 개씩(동, 은, 금) 이어지므로 3의 배수로 늘어놓는다
  const it = (n, t) => `<li><button data-act="mrset" data-id="${n}" aria-pressed="${n === state.mr}" aria-label="마스터리 랭크 ${n > 30 ? '레전더리 ' + (n - 30) : n}"><img src="${imgUrl(window.WF_RANK[n])}" alt="" width="56" height="56"><span>${t}</span></button></li>`;
  const list = (a, b, f) => Array.from({ length: b - a + 1 }, (_, i) => it(a + i, f(a + i))).join('');
  mrPick.innerHTML = `<div class="row sp"><h2 id="mrh">마스터리 랭크</h2><button class="link" data-act="mrclose">닫기</button></div><p class="small">게임 화면 왼쪽 위의 프로필 사진에 마우스를 올리면 나옵니다. 거기 보이는 것과 같은 심볼을 누르세요.</p><ul class="mrs">${list(1, 30, n => n)}</ul><h3>레전더리</h3><ul class="mrs">${list(31, 40, n => n - 30)}</ul><button class="link" data-act="mrset" data-id="0">아직 랭크가 없어요 (0)</button>`;
  mrPick.showModal(); const on = mrPick.querySelector('[aria-pressed=true]'); if (on) { on.focus({ preventScroll: true }); on.scrollIntoView({ block: 'center' }); }
}
mrPick.addEventListener('click', e => { if (e.target === mrPick) mrPick.close(); }); // 바깥을 누르면 닫기

/* ---------- 이벤트 ---------- */
// 입력칸을 고친 직후 버튼을 눌러도 클릭이 사라지지 않도록, 누르는 동안에는 다시 그리지 않는다
const release = () => setTimeout(() => { pressing = false; if (renderLater) { renderLater = false; render(); } }, 0);
addEventListener('pointerdown', () => { pressing = true; }, true);
addEventListener('pointerup', release, true);
addEventListener('pointercancel', release, true);
addEventListener('keydown', e => { if (e.key === 'Tab') { pressing = true; release(); } }, true); // 칸을 고치고 Tab을 누르면, 다음 칸으로 옮긴 뒤에 다시 그린다
const shroom = (s, d) => change(() => { const x = state.syn[s.id]; x.shroom = int(x.shroom + d, 0, 16); x.rank = s.need.filter(n => n <= x.shroom).length - 1; });
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-add]'); if (!f) return; e.preventDefault();
  const s = SYN[f.dataset.add];
  const n = int(f.n.value, 0, 1e6); if (!n) { toast('획득한 평판을 1 이상의 숫자로 넣으세요.'); return f.n.focus(); }
  change(() => gain(s, n));
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const s = SYN[b.dataset.id];
  switch (b.dataset.act) {
    case 'on': case 'off': return change(() => { state.syn[s.id].on = b.dataset.act === 'on'; }, `${nm(s)}: ${b.dataset.act === 'on' ? '진행 중에 추가했습니다' : '진행 중에서 뺐습니다'}`);
    case 'selall': { // 그 지역에서 아직 추가하지 않은 곳만
      e.preventDefault();
      const ids = Object.keys(REGIONS.find(r => r[0] === b.dataset.id)[3]).filter(id => !state.syn[id].hide && !active(SYN[id])), all = ids.every(id => sel.has(id));
      ids.forEach(id => all ? sel.delete(id) : sel.add(id)); return render(); }
    case 'selclear': sel.clear(); return render();
    case 'seladd': { const ids = [...sel]; sel.clear(); return change(() => { ids.forEach(id => { state.syn[id].on = true; }); }, `${ids.length > 1 ? `${ids.length}곳을` : `${nm(SYN[ids[0]])}:`} 진행 중에 추가했습니다`); }
    case 'fill': return change(() => gain(s, left(s)));
    case 'trade': { const t = s.trade[b.dataset.i]; return change(() => gain(s, t[1], t[2] === 2)); }
    case 'rankup': return rankUp(s);
    case 'shroom+': return shroom(s, 1);
    case 'shroom-': return shroom(s, -1);
    case 'mat0': return setMat({ all: false });
    case 'mat1': return setMat({ all: true });
    case 'quick': return change(() => gain(s, +b.dataset.i));
    case 'rank': return change(() => { const x = state.syn[s.id]; x.rank = +b.dataset.i; if (x.rank !== 0) x.joined = true; x.standing = int(x.standing, ...range(s, x)); }, `${nm(s)}: ${b.getAttribute('aria-label')}`);
    case 'undo': return undoLast();
    case 'mropen': return openMr();
    case 'mrclose': return mrPick.close();
    case 'mrset': mrPick.close(); return change(() => { state.mr = +b.dataset.id; }, `마스터리 랭크 ${b.dataset.id > 30 ? '레전더리 ' + (b.dataset.id - 30) : b.dataset.id}: 하루 한도 ${fmt(16000 + b.dataset.id * 500)}`);
    case 'view0': case 'view1': return setView(b.dataset.id, b.dataset.act === 'view1');
    case 'pickall': return setMat({ pick: [] });
    case 'pick': { const on = mv.pick.includes(s.id); if (!on) setFold('p-' + s.id, true); return setMat({ pick: on ? mv.pick.filter(id => id !== s.id) : [...mv.pick, s.id] }); }
    case 'open': case 'close': app.querySelectorAll('[data-fold]').forEach(f => { f.open = b.dataset.act === 'open'; }); return;
    case 'export': { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' })); a.download = `warframe-tracker-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return; }
    case 'import': return document.getElementById('file').click();
    case 'reset': if (confirm('저장된 모든 기록을 지울까요?')) change(() => { state = normalize({}); }, '모든 기록을 지웠습니다.');
  }
});
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'mr') return change(() => { state.mr = int(t.value, 0, 40); t.value = state.mr; });
  if (t.id === 'fr') { filt.r = t.value; return fillOffers(); }
  if (t.id === 'mneed') { setMat({ need: t.checked }); return document.getElementById('mneed').focus({ preventScroll: true }); }
  if (t.id === 'fo') { filt.o = t.checked; return fillOffers(); }
  if (t.id === 'file') {
    try { const j = JSON.parse(await t.files[0].text()); if (!j || j.v !== 1 || !j.syn) throw 0; change(() => { state = normalize(j); rollover(); }, '백업을 불러왔습니다.'); }
    catch { toast('이 사이트의 백업 파일이 아닙니다. 기존 기록은 그대로입니다.'); }
    t.value = ''; return;
  }
  if (d.inv !== undefined) return change(() => { const v = int(t.value, 0, 1e9); v ? state.inv[d.inv] = v : delete state.inv[d.inv]; });
  if (d.sel) { t.checked ? sel.add(d.sel) : sel.delete(d.sel); return pressing ? renderLater = true : render(); }
  if (d.own !== undefined) return change(() => { t.checked ? state.own[d.own] = 1 : delete state.own[d.own]; });
  if (d.rel !== undefined) return change(() => { state.relations = t.checked; });
  if (d.show) return change(() => { state.syn[d.show].hide = !t.checked; });
  if (d.joined) return change(() => { state.syn[d.joined].joined = t.checked; });
  if (d.week) return change(() => { const s = SYN[d.week], x = state.syn[s.id]; x.week = t.checked ? weekKey() : '';
    if (t.checked) { if (x.rank < maxRank(s)) { x.rank++; delete x.up; } else x.up = false; } // 이미 최고 등급이면 오르지 않는다
    else { if (x.up !== false) x.rank = Math.max(1, x.rank - 1); delete x.up; } });
  if (d.standing || d.daily) {
    const s = SYN[d.standing || d.daily], raw = t.value.replace(/[,\s]/g, '');
    if (!/^-?\d+$/.test(raw)) { t.value = fmt(d.standing ? state.syn[s.id].standing : state.daily[pool(s)]); return toast('숫자로 넣으세요.'); }
    return change(() => { const x = state.syn[s.id], v = d.standing ? x.standing = int(raw, ...range(s, x)) : state.daily[pool(s)] = int(raw, 0, cap()); return `${nm(s)}: ${d.standing ? '현재 평판' : '오늘 얻은 평판'} ${fmt(v)}`; });
  }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { filt.q = e.target.value; fillOffers(); } });
document.addEventListener('error', e => { const i = e.target; if (i.id === 'mricon') { i.style.visibility = 'hidden'; return; } if (i.matches?.('.pic img, .em')) { i.remove(); return; } if (i.matches?.('.face img')) i.getAttribute('src') !== i.dataset.small ? i.src = i.dataset.small : i.remove(); }, true);
document.addEventListener('toggle', e => { const f = e.target; if (f.dataset?.fold && f.isConnected) setFold(f.dataset.fold, f.open); else if (f.dataset?.mi && f.isConnected) f.open ? openMat.add(f.dataset.mi) : openMat.delete(f.dataset.mi); }, true);
// 목록 중간에서 접어도 제목이 화면 밖으로 밀려나지 않게 한다
document.addEventListener('click', e => { const f = e.target.closest('summary')?.parentElement; if (f?.open) requestAnimationFrame(() => { if (!f.open && f.getBoundingClientRect().top < 0) f.scrollIntoView({ block: 'start' }); }); });
document.addEventListener('focusin', e => { if (e.target.matches('.edit')) e.target.select(); }); // 누르면 바로 새 숫자를 적을 수 있게
addEventListener('hashchange', render);
document.querySelector('.skip')?.addEventListener('click', e => { e.preventDefault(); focusTop(); app.scrollIntoView(); });
addEventListener('storage', e => { if (e.key === KEY || e.key === null) { load(); render(); } });
setInterval(() => { tick(); if (rollover()) { render(); toast('일일 평판이 초기화되었습니다.'); } }, 1000);
load(); render();
