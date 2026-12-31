'use strict';
// NPC 상점: 재화 얻는 곳과 살 수 있는 물건. 마을 상인이 신디케이트 평판으로 파는 물건은 data.js의 보상을 가리키고 보유 표시도 함께 쓴다. 플래티넘 상점은 뺀다. 타일과 팝업은 장비 화면(wf.js)과 같은 것을 쓴다
const SHFACE = { baro: 'baro', varzia: 'varzia', teshin: 'teshin', zorba: 'zorba', palladino: 'palladino', koumei: 'koumei', ordis: 'ordis', melica: 'melica', ticker: 'ticker', business: 'business', littleduck: 'littleduck', otak: 'otak', grandmother: 'grandmother', son: 'son', loid: 'loid', roathe: 'descendia', marie: 'marie', acrithis: 'acrithis', yonta: 'yonta', eleanor: 'eleanor', hunhow: 'hunhow', nora: 'nwweek', 'e-ticker': 'ticker', 'e-father': 'father', father: 'father', hailuk: 'hailuk', hok: 'hok', cavalero: 'cavalero', daughter: 'daughter', bird3: 'bird3', necraloid: 'loid', amir: 'kim', aoi: 'aoi', quincy: 'quincy', flare: 'flare', minerva: 'minerva', velimir: 'velimir', kaya: 'kayaface' };
const SHSYN = { onkko: 'quills', ergo: 'perrin', roky: 'ventkids', nightcap: 'nightcap', neressh: 'glaive' }; // 신디케이트 대표와 같은 사람
let shopReady = null, shopList = null, shopLeft = false;
function loadShops() { // 상점 표도 그 화면을 열 때만 받는다
  return shopReady ??= new Promise(done => { const m = document.querySelector('meta[name=shop]'), s = document.createElement('script'); s.src = m.content; s.integrity = m.dataset.integrity; s.onload = s.onerror = () => { if (!window.WF_SHOPS) shopReady = null; done(); }; document.head.append(s); });
}
WFT.shop = ['상점', () => shopList ??= window.WF_SHOPS?.s.map(s => { for (const g of s.g) if (g.s) g.i = g.o.map(n => shOffer(g, n)); return [s]; })];
// 신디케이트 보상을 상점 품목 모양으로: 뒤의 두 칸은 보유 열쇠와 보상 원본
function shOffer(g, n) { const o = SYN[g.s].offers[n]; return [o[0], o[1] || o[0], '', 1, [[g.c[o[4] || ''], o[2]]], 0, 0, 0, offKey(SYN[g.s], o), o]; }
wfSel.shop = { q: '', f: 'all', c: -1 };
const shCur = i => window.WF_SHOPS.c[i], shPic = k => k?.startsWith('s:') ? SYN[k.slice(2)].img : k === 'credits' ? iconOf('t', 'credits') : iconOf('m', k);
const shCurPic = m => m[2] && m[2] !== 'credits' && !m[2].startsWith('s:') && !Object.hasOwn(ICONS.m, m[2]) && window.WF_MATIMG[m[0]] ? matImg(m[0]) : shPic(m[2]);
const shImg = (src, px = 96, lt) => `<span class="pic${lt ? ' lt' : ''}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" width="${px}" height="${px}">` : ''}</span>`;
const shFace = s => SHFACE[s.en] && iconOf('t', SHFACE[s.en]) || SHSYN[s.en] && SYN[SHSYN[s.en]].img || shThing(s.g[0].i.find(x => x[9] || x[2]));
// 값이 다르면 다른 물건으로 센다. 재화는 표의 순서가 바뀌어도 같게 이름으로 적는다
const shKey = (s, x) => [s.en, x[0], x[3], ...x[4].slice(0, 3).map(p => shCur(p[0])[0] + p[1])].join('|');
function normalizeShop(raw) { const out = {}; for (const k of Object.keys(obj(raw)).slice(0, 4000)) if (k.length < 200 && /^[a-z-]+\|/.test(k)) out[k] = 1; return out; }
const shHas = (s, x) => x[8] ? Object.hasOwn(state.own, x[8]) : Object.hasOwn(state.shop, shKey(s, x));
const shAll = s => s.g.flatMap(g => g.i), shOwn = s => s.g.flatMap(g => g.n ? [] : g.i); // g.n: 토큰처럼 보유를 세지 않는 교환
const shInv = i => { const n = shCur(i)[0]; if (n.startsWith('Standing:')) return state.syn[n.slice(9)].standing; return Object.hasOwn(state.inv, n) ? state.inv[n] : 0; };
const shUses = s => s.live || [...new Set(shAll(s).flatMap(x => x[4].map(p => p[0])))];
const shHours = n => n % 168 === 0 ? (n === 168 ? '한 주' : n / 168 + '주') : n % 24 === 0 ? (n === 24 ? '하루' : n / 24 + '일') : n + '시간';
const shSpan = h => h === 1 ? '돌아가며 나옴' : `돌아가며 나옴, ${h[0] === h[1] ? shHours(h[0]) : `${h[0]}~${h[1]}시간`} 동안`;
const shPrice = x => [...x[4].map(([c, a, b]) => `<span${!b && shCur(c)[2] !== 'credits' && shInv(c) >= a ? ' class="ok"' : ''}>${esc(shCur(c)[1])} ${fmt(a)}${b ? '~' + fmt(b) : ''}</span>`), ...(x[5] ? [`<span>아래 재료 중 ${x[5]}가지</span>`] : [])].join(' + ') + (x[9]?.[3] > 0 ? ` <small class="dim">${x[9][3]}등급부터</small>` : '');
const shThing = x => x[9] ? x[9][5] : shPic(/^[\d,]+ Credits\b/i.test(x[0]) ? 'credits' : x[2]) || (x[0] === 'Riven Mod' ? iconOf('t', 'palladino') : ''); // 그림이 따로 없는 크레딧과 리벤
const shName = x => itB(/^[\d,]+ Credits\b/i.test(x[0]) ? '' : x[2] && x[2] !== 'credits' ? 'k:' + x[2] : 'e:' + x[0], esc(x[1])) + (x[3] > 1 ? ` <span class="num">×${fmt(x[3])}</span>` : '');
function shItem(s, x, n) {
  const own = !n && shHas(s, x), box = n ? '' : `<input type="checkbox" ${x[8] ? `data-own="${esc(x[8])}"` : `data-shop="${esc(shKey(s, x))}"`} ${own ? 'checked' : ''} aria-label="${esc(x[1])} 보유">`, lim = x[7] ? `<small class="dim">${x[7]}번까지</small>` : '';
  if (tile.shop) return `<li class="${own ? 'own' : ''}">${shImg(shThing(x), 96, x[9]?.[6])}${n ? '' : `<label class="tick">${box}</label>`}<p class="nm">${shName(x)}</p><p class="small shp">${shPrice(x)} ${lim}</p></li>`;
  return `<tr class="${own ? 'own' : ''}">${n ? '' : `<td>${box}</td>`}<td><div class="item">${shImg(shThing(x), 56, x[9]?.[6])}<div><b>${shName(x)}</b>${x[0] !== x[1] ? `<span class="dim small en">${esc(x[0])}</span>` : ''}</div></div></td><td class="r shp">${shPrice(x)} ${lim}</td></tr>`;
}
function shItems(s, l, n) {
  const by = new Map(); for (const x of l) { const k = JSON.stringify(x[6]); (by.get(k) || by.set(k, []).get(k)).push(x); }
  const many = by.size > 1;
  return [...by].sort((a, b) => (a[0] !== '0') - (b[0] !== '0')).map(([k, l]) => `${k !== '0' || many ? `<h3 class="shk">${k === '0' ? '늘 있음' : shSpan(JSON.parse(k))} <span class="num dim">${l.length}</span></h3>` : ''}${tile.shop ? `<ul class="tiles shi">${l.map(x => shItem(s, x, n)).join('')}</ul>` : `<table class="shi"><thead><tr>${n ? '' : '<th>보유</th>'}<th>품목</th><th class="r">값</th></tr></thead><tbody>${l.map(x => shItem(s, x, n)).join('')}</tbody></table>`}`).join('');
}
function shMoney(s) { // 재화: 얻는 곳, 가진 수량, 아직 없는 물건을 모두 살 때 드는 양
  const need = {}; for (const x of shOwn(s)) if (!shHas(s, x)) for (const [c, a, b] of x[4]) if (!b) need[c] = (need[c] || 0) + a;
  const l = shUses(s).map(i => { const [en, ko, k, at] = shCur(i), n = need[i], syn = en.startsWith('Standing:') && en.slice(9); return `<li><div class="pic"><img src="${esc(shCurPic(shCur(i)))}" alt="" loading="lazy" width="96" height="96"></div><p class="nm">${syn ? `<a href="#/s/${syn}">${esc(ko)}</a>` : itB(k === 'credits' ? '' : k ? 'k:' + k : 'e:' + en, esc(ko))}</p>${plTile(at, en)}${syn ? `<p class="small">지금 ${fmt(shInv(i))}</p>` : k === 'credits' ? '' : `<div class="qty"><input type="number" min="0" value="${shInv(i)}" data-inv="${esc(en)}" aria-label="${esc(ko)} 보유 수량" inputmode="numeric"></div>`}${n ? `<p class="small dim">모두 사려면 ${fmt(n)}</p>` : ''}</li>`; });
  return l.length ? fold(l.length > 6 ? 'sh-tags' : 'sh-cur', 'panel', '재화 얻는 곳', l.length > 1 ? `${l.length}가지` : '', `<ul class="tiles mats">${l.join('')}</ul>`) : '';
}
const shPool = g => g.r ? `<details class="mi" data-shr><summary><span>값으로 받는 재료 ${g.r.length}가지와 얻는 곳</span></summary><ul class="shr">${g.r.map(([c, a, b]) => { const m = shCur(c); return `<li>${shImg(shPic(m[2]), 40)}<div><b>${itB(m[2] ? 'k:' + m[2] : 'e:' + m[0], esc(m[1]))}</b> <span class="num">${fmt(a)}${b > a ? '~' + fmt(b) : ''}</span><small>${esc(m[3] || '얻는 곳을 확인하지 못함')}</small></div></li>`; }).join('')}</ul></details>` : '';
// 가져가면 평판으로 바꿔 주는 것
const shGive = g => `<ul class="tiles mats">${g.x.map(([c, n]) => { const m = shCur(c); return `<li><div class="pic"><img src="${esc(shCurPic(m))}" alt="" loading="lazy" width="96" height="96"></div><p class="nm">${itB(m[2] ? 'k:' + m[2] : 'e:' + m[0], esc(m[1]))}</p>${m[3] ? plTile(m[3], m[0]) : ''}<p class="small num">평판 ${fmt(n)}</p></li>`; }).join('')}</ul>`;
function shopDetail(w) {
  const s = w[0], all = shOwn(s), few = shUses(s).length <= 6, own = all.filter(x => shHas(s, x)).length;
  let h = `<div class="wfbar"><div><h2 id="wfname">${esc(s.ko)}</h2><p class="st">${all.length ? `<small class="${own === all.length ? 'ok' : 'dim'}">보유 ${own}/${all.length}</small>` : ''}</p></div><button class="x" data-act="wfclose" aria-label="닫기">×</button></div><p class="shat">${s.at ? esc(s.at) : ''}${s.need ? `<span class="dim">${s.at ? ', ' : ''}${esc(s.area === SHEVENT ? s.need + ' 기간에만' : s.need)}</span>` : ''}</p>${plChips(s.at || '')}`;
  if (s.live) return h + shMoney(s) + `<p>파는 물건이 계속 바뀝니다. 지금 파는 물건은 <a href="#/live/trade">상인·얼럿</a>에서 볼 수 있습니다.</p>`;
  h += `<div class="row sp shv"><label class="chk"><input type="checkbox" id="shleft" ${shopLeft ? 'checked' : ''}> 없는 것만</label>${viewBtns('shop')}</div>`;
  const items = s.g.map((g, n) => { if (g.x) return fold(`sh-${s.en}-${n}`, 'panel', g.t, `${g.x.length}가지`, shGive(g)); const l = shopLeft && !g.n ? g.i.filter(x => !shHas(s, x)) : g.i; return fold(`sh-${s.en}-${n}`, 'panel', g.t || '살 수 있는 물건', g.n ? '' : `보유 ${g.i.filter(x => shHas(s, x)).length}/${g.i.length}`, (l.length ? shItems(s, l, g.n) : '<p class="dim">남은 물건이 없습니다.</p>') + shPool(g)); }).join('');
  return h + (few ? shMoney(s) + items : items + shMoney(s));
}
// 찾은 물건 한 줄: 누가 어디서 파는지, 값은 얼마이고 그 재화는 어디서 얻는지
function shHit(s, x, url) {
  const at = new Map(); for (const [c] of x[4]) { const m = shCur(c), k = m[3] || '얻는 곳을 확인하지 못함'; at.set(k, [...at.get(k) || [], m[1]]); }
  const from = [...at].map(([k, l]) => `<span><b>${esc(l.length > 2 ? `${l[0]} 등 ${l.length}가지` : l.join(', '))}</b> ${esc(k)}</span>`);
  const need = s.area === SHEVENT ? s.need + ' 기간에만' : s.need;
  return `<li>${shImg(shThing(x), 72, x[9]?.[6])}<div><b class="nm">${shName(x)}</b><dl><dt>파는 곳</dt><dd><a href="${url}" data-wfgo aria-haspopup="dialog">${esc(s.ko)}</a>${s.at ? `, ${esc(s.at)}` : ''}${need ? `<small>${esc(need)}</small>` : ''}${x[6] ? `<small>${shSpan(x[6])}</small>` : ''}</dd><dt>값</dt><dd class="shp">${shPrice(x).replace('아래 재료 중', '무작위 재료')}</dd>${from.length ? `<dt>얻는 곳</dt><dd class="from">${from.join('')}</dd>` : ''}</dl>${x[5] ? shPool(s.g.find(g => g.i.includes(x))) : ''}</div></li>`;
}
const SHEVENT = '행사 때만 여는 상점', SHMAX = 60;
function shopRows() {
  const q = wfSel.shop.q.trim().toLowerCase(), l = wfList('shop').map(g => g[0]), url = s => '#/shop/' + s.en;
  const card = s => { const all = shOwn(s), own = all.filter(x => shHas(s, x)).length, u = shUses(s); return `<li><a href="${url(s)}" data-wfgo aria-haspopup="dialog">${shImg(shFace(s))}<b>${esc(s.ko)}</b><small class="dim">${esc(s.area === SHEVENT ? s.need : s.at)}</small><small>${u.length ? esc(u.length > 3 ? `${shCur(u[0])[1]} 등 ${u.length}가지` : u.map(i => shCur(i)[1]).join(', ')) : '여러 재료'}</small></a>${all.length ? `<p class="small ${own === all.length ? 'ok' : 'dim'}">${own ? `보유 ${own}/${all.length}` : `물건 ${all.length}개`}</p>` : '<p class="small dim">물건이 바뀜</p>'}</li>`; };
  const list = l => `<ul class="wfl shop">${l.map(card).join('')}</ul>`;
  if (!q) return [...new Set(l.map(s => s.area))].map(a => { const m = l.filter(s => s.area === a); return `<h2 class="wfk">${esc(a)} <span class="num dim">${m.length}</span></h2>${list(m)}`; }).join('');
  const shops = l.filter(s => [s.ko, s.at, s.need, ...shUses(s).map(i => shCur(i)[1] + ' ' + shCur(i)[0])].join(' ').toLowerCase().includes(q)), hits = l.flatMap(s => shAll(s).filter(x => (x[1] + ' ' + x[0]).toLowerCase().includes(q)).map(x => [s, x]));
  return (shops.length ? `<h2 class="wfk">상점 <span class="num dim">${shops.length}</span></h2>${list(shops)}` : '')
    + (hits.length ? `<h2 class="wfk">물건 <span class="num dim">${hits.length}</span></h2><ul class="shq">${hits.slice(0, SHMAX).map(([s, x]) => shHit(s, x, url(s))).join('')}</ul>${hits.length > SHMAX ? `<p class="dim">${hits.length - SHMAX}개 더 있습니다. 이름을 더 적어 보세요.</p>` : ''}` : '')
    || '<p class="dim">맞는 상점이나 물건이 없습니다.</p>';
}
function shops() {
  const head = '<h1 style="margin-bottom:14px">상점</h1>';
  if (!wfList('shop')) { Promise.all([loadNames(), loadShops()]).then(() => { if (wfTab() !== 'shop') return; if (wfList('shop')) render(); else { const p = document.getElementById('wfwait'); if (p) p.textContent = '목록을 받지 못했습니다. 인터넷 연결을 확인하고 새로고침하세요.'; } }); return head + '<p id="wfwait">받는 중입니다.</p>'; }
  return `${head}<div class="filters wff"><input type="search" id="wq" value="${esc(wfSel.shop.q)}" placeholder="상점, 재화, 물건 이름 검색" aria-label="상점 검색"></div><div id="wl">${shopRows()}</div>`;
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.shop !== undefined) change(() => { t.checked ? state.shop[t.dataset.shop] = 1 : delete state.shop[t.dataset.shop]; });
  else if (t.id === 'shleft') { shopLeft = t.checked; render(); }
});
