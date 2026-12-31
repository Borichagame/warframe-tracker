'use strict';
// 아이템과 모드의 상세 정보. 이름이나 그림을 누르면 지금 화면 위에 팝업으로 열린다. 정보표(info.js)는 처음 누를 때 받는다
let INFO = null, infoReady = null;
function loadInfo() {
  return infoReady ??= new Promise(done => { const m = document.querySelector('meta[name=info]'), s = document.createElement('script'); s.src = m.content; s.integrity = m.dataset.integrity; s.onload = s.onerror = () => { INFO = window.WF_INFO || null; if (!INFO) infoReady = null; done(); }; document.head.append(s); });
}
// 누를 수 있는 이름. ref는 'k:그림표의 열쇠', 'e:영문 이름', 'n:한글 이름' 가운데 하나. body는 이미 esc를 거친 것
const itB = (ref, body, cls = '') => ref.length > 2 ? `<button class="ib ${cls}" data-item="${esc(ref)}" aria-haspopup="dialog">${body}</button>` : body;
const itPath = i => i.id ? 'k:' + nameKey(i.id.replace('/StoreItems/', '/')) : '';
const itTwo = (en, ko) => itB('e:' + en, esc(ko && ko !== en ? ko : en)) + (ko && ko !== en ? ` <span class="dim small">${esc(en)}</span>` : '');
const itSelf = o => /모드|아케인|무기|워프레임/.test(INFO.t[o.t]) ? 0 : 1;
let itKo = null, itEn = null;
function itIndex() {
  itKo = new Map(); itEn = new Map();
  for (const [k, o] of Object.entries(INFO.i)) for (const [m, n] of [[itKo, o.k || o.e], [itEn, o.e.toLowerCase()]]) { const was = m.get(n); if (!was || (o.f || 0) > (INFO.i[was].f || 0) || itSelf(o) < itSelf(INFO.i[was])) m.set(n, k); }
}
function itFind(ref) { // 정보표의 열쇠. 없으면 빈 글
  const v = ref.slice(2), has = (o, k) => Object.hasOwn(o, k) ? o[k] : '';
  if (ref[0] === 'k') return has(INFO.i, v) ? v : has(INFO.a, v);
  if (!itKo) itIndex();
  if (ref[0] === 'n') { const n = v.replace(/ ×[\d,]+$/, ''); return itKo.get(n) || itKo.get(n.replace(/ 설계도$/, '')) || ''; }
  const n = v.toLowerCase().replace(/^[\d,]+ ?x? /, '');
  return has(INFO.n, v) || itEn.get(n) || itEn.get(n.replace(/ blueprint$/, '')) || '';
}

const itBox = document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'itpop' }));
itBox.setAttribute('aria-labelledby', 'itname');
let itStack = [], itGo = '', itFrom = '';
const itDepth = () => history.state?.item || 0;
function itOpen(ref, name, img) {
  if (!itBox.open) { itStack = []; itFrom = ref; }
  else itStack.at(-1).y = itBox.scrollTop;
  itStack.push({ ref, name, img, rank: -1, y: 0 });
  history.pushState({ item: itStack.length }, ''); // 뒤로 가기로 하나씩 닫히게
  const wait = !(INFO && window.WF_SHOPS && ICONS) && Promise.all([loadInfo(), loadShops(), loadNames()]);
  itDraw();
  if (wait) wait.then(() => { if (itBox.open) itDraw(); });
}
const itShut = () => itDepth() ? history.go(-itDepth()) : itClosed();
function itClosed() {
  if (itBox.open) itBox.close(); itStack = [];
  const at = document.activeElement; if (!at || at === document.body || itBox.contains(at)) (wfBox.open ? wfBox : document.getElementById('app')).querySelector(`[data-item="${CSS.escape(itFrom)}"]`)?.focus({ preventScroll: true });
  if (itGo) { const h = itGo; itGo = ''; if (h !== location.hash) { wfFrom = true; wfGone = ''; wfKind = 0; location.hash = h; } }
}
addEventListener('popstate', () => {
  if (!itBox.open) return;
  const n = itDepth(); if (!n || n > itStack.length) return itClosed();
  itStack.length = n; itDraw(); itBox.scrollTop = itStack[n - 1].y;
});

const itRow = l => `<dl class="its">${l.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(typeof b === 'number' ? fmt(b) : b)}</dd></div>`).join('')}</dl>`;
const itPart = (title, body) => body ? `<section class="panel"><h3>${title}</h3>${body}</section>` : '';
const itText = s => s.split('\n').map(esc).join('<br>');
const itTop = o => o.v ? o.v[0].length - 1 : o.l ? o.l.length - 1 : 0;
const itAt = (o, r) => itText(o.l ? o.l[r] : o.v ? o.s.replace(/\{(\d+)\}/g, (_, n) => o.v[n][r]) : o.s);
const itCost = (o, r) => o.b < 0 ? `+${-o.b + r}` : o.b + r;
function itEffect(o, st) {
  if (!o.s && !o.l) return '';
  const top = itTop(o), r = st.rank < 0 ? top : st.rank;
  return `<section class="panel"><h3>효과</h3>${top ? `<div class="itr"><label for="itrank">등급 <b id="itrn">${r}</b>/${top}</label><input type="range" id="itrank" min="0" max="${top}" value="${r}"></div>` : ''}<p class="ite" id="ite" aria-live="polite">${itAt(o, r)}</p></section>${itPart('세트 효과', o.z?.some(Boolean) ? [...new Set(o.z)].map(s => `<p>${itText(s)}</p>`).join('') : '')}`;
}
// 신디케이트 보상을 실제로 파는 상인
const itWho = (k, go) => { const s = WFT.shop[1]()?.find(([s]) => shAll(s).some(x => x[8] === k))?.[0]; return s ? `<small>${go('#/shop/' + s.en, s.ko)}, ${esc(s.at)}</small>` : ''; };
function itWhere(o, names, key, ref) { // 상인, 신디케이트, 드롭 순서로
  const l = [], pl = new Set(), go = (h, t) => `<a href="${h}" data-itgo>${esc(t)}</a>`, seen = new Set();
  if (live) for (const [who, items, a, b] of [...live.baro.map(b => ['바로 키티어', isOn(b) ? b.items : [], '두캇', '크레딧']), ['바르지아', isOn(live.varzia) ? live.varzia.items : [], '리갈 아야', '아야'], ['다르보 할인', live.darvo.filter(d => isOn(d) && d.sold < d.all).map(d => ({ id: d.id, en: d.en, a: d.now })), '플래티넘', '']])
    for (const i of items) if (i.id && (itPath(i) === ref || key && itFind(itPath(i)) === key)) l.push(`<li><b>${go('#/live/trade', who)}</b> <span class="num">${[i.a && `${a} ${fmt(i.a)}`, i.b && `${b} ${fmt(i.b)}`].filter(Boolean).join(', ')}</span><small>지금 파는 중</small></li>`);
  for (const s of D.syn) for (const f of s.offers) if (names.has(f[0].toLowerCase()) || names.has(f[0].toLowerCase().replace(/ blueprint$/, ''))) l.push(`<li><b>${go('#/s/' + s.id, nm(s))}</b> <span class="num">${esc(curName(f[4]))} ${fmt(f[2])}</span>${f[3] ? `<small>${f[3]}등급 이상</small>` : ''}${itWho(offKey(s, f), go)}${plSyn(s, pl)}</li>`);
  if (window.WF_SHOPS) for (const s of window.WF_SHOPS.s) for (const x of shAll(s)) if (!x[8] && (names.has(x[0].toLowerCase()) || names.has(x[0].toLowerCase().replace(/ blueprint$/, '')))) { const p = shPrice(x), k = s.en + p; if (seen.has(k)) continue; seen.add(k); l.push(`<li><b>${go('#/shop/' + s.en, s.ko)}</b> <span class="shp">${p.replace('아래 재료 중', '무작위 재료')}</span>${s.at || s.need ? `<small>${esc([s.at, s.area === SHEVENT ? s.need + ' 기간에만' : s.need].filter(Boolean).join(', '))}</small>` : ''}${plChips(s.at, pl)}</li>`); }
  const mat = MAT[o?.e]; if (mat) l.push(`<li>${plOnly(mat[1]) ? '' : `<b>${esc(mat[1])}</b>`}${plChips(mat[1] + ' ' + mat[2].join(' '), pl)}<ul class="how">${mat[2].map(t => `<li>${esc(t)}</li>`).join('')}</ul></li>`); else if (o?.h) l.push(`<li>${esc(o.h)}${plChips(o.h, pl)}</li>`);
  const w = o && o.w !== undefined ? INFO.w[o.w] : [], foe = w.filter(x => x[3]), rest = w.filter(x => !x[3]);
  for (const x of foe) l.push(`<li><b>적 처치</b><p class="rels">${x[3].map(([n, c]) => `<span class="rel">${esc(n)} <small class="rate">${c}%</small></span>`).join('')}${x[4] ? `<span class="rel dim">외 ${x[4]}종</span>` : ''}</p>${plBoss(x[3].map(e => e[0]))}</li>`);
  return l.join('') + wfSrcs(rest, pl);
}
function itDraw() {
  const st = itStack.at(-1), key = INFO && itFind(st.ref), o = key ? INFO.i[key] : null, name = o ? o.k || o.e : st.name, en = o ? o.e : st.ref[0] === 'e' ? st.ref.slice(2) : '';
  const img = key && iconOf('m', key) || st.img, act = itBox.contains(document.activeElement) ? document.activeElement.id : '';
  const bar = `<div class="wfbar">${itStack.length > 1 ? '<button data-act="itback">뒤로</button>' : ''}<div><h2 id="itname">${esc(name)}</h2></div><button class="x" data-act="itclose" aria-label="닫기">×</button></div>`;
  let h = '';
  if (!INFO) h = `<p>${infoReady ? '받는 중입니다.' : '정보를 받지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 보세요.'}</p>`;
  else {
    const where = itWhere(o, new Set([en, st.ref[0] === 'e' ? st.ref.slice(2) : ''].filter(Boolean).map(x => x.toLowerCase())), key, st.ref);
    let desc = o?.d || ''; const cut = desc.search(/\s*(?:획득|입수) (?:가능 )?(?:장소|출처|위치)\s*:/); if (cut >= 0 && where) desc = desc.slice(0, cut);
    const info = o ? [['종류', INFO.t[o.t]], o.c && ['장착 대상', o.c], o.p && ['극성', o.p], o.r && ['희귀도', o.r], o.f > 0 && ['최대 등급', o.f], o.b && [o.b < 0 ? '추가 용량' : '용량', o.b < 0 ? `${-o.b}~${-o.b + o.f}` : o.f > 0 ? `${o.b}~${o.b + o.f}` : o.b], o.x !== undefined && ['거래', o.x ? '가능' : '불가']].filter(Boolean) : [];
    h = `<div class="ith">${img ? `<span class="pic"><img src="${esc(img)}" alt="" width="128" height="128"></span>` : ''}<div>${en && en !== name ? `<p class="dim">${esc(en)}</p>` : ''}${info.length ? itRow(info) : ''}</div></div>`;
    if (!o) h += '<p class="dim">이 물건은 설명 자료가 없습니다.</p>';
    else {
      h += itEffect(o, st) + (desc ? `<p class="itd">${esc(desc)}</p>` : '');
      if (o.a) h += itPart('능력치', itRow(o.a));
      if (o.q || o.y?.length) h += itPart('어빌리티', `<ul class="ity">${o.q ? `<li><b>패시브</b><p>${itText(o.q)}</p></li>` : ''}${(o.y || []).map(([n, d, c]) => `<li><b>${esc(n)}</b>${c ? ` <span class="small dim">에너지 ${c}</span>` : ''}${d ? `<p>${esc(d)}</p>` : ''}</li>`).join('')}</ul>`);
      if (o.i) h += itPart(INFO.t[o.t] === '성유물' ? '보상 <span class="small dim">온전한 상태일 때 확률</span>' : '내용물', `<ul class="iti">${o.i.map(([n, p, r]) => `<li>${itB('n:' + n, esc(n))}${r ? ` <small class="rate">${{ 커먼: '25.33%', 언커먼: '11%', 레어: '2%' }[r] || ''}</small>` : p ? ` <small class="rate">${p}%</small>` : ''}</li>`).join('')}</ul>`);
      if (o.m) h += itPart('만드는 데 드는 재료', `<ul class="iti">${o.m.map(([n, c]) => `<li>${itB('n:' + n, esc(n))} <span class="num">${fmt(c)}</span></li>`).join('')}</ul><p class="small dim">${[o.mc ? `크레딧 ${fmt(o.mc)}` : '', o.mt ? wfTime(o.mt) : '', o.mn ? `한 번에 ${o.mn}개` : ''].filter(Boolean).join(', ')}</p>`);
    }
    const page = o?.g ? `#/${o.g[0]}/${encodeURIComponent(o.g[1])}` : '';
    h += itPart('얻는 곳', where ? `<ul class="src">${where}</ul>` : page ? '' : `<p class="dim">${o && INFO.t[o.t] === '성유물' ? '지금 나오지 않는 성유물입니다. 거래나 바르지아 교환으로 구합니다.' : '얻는 곳을 확인하지 못했습니다.'}</p>`);
    if (page && page !== location.hash) h += `<p><a href="${page}" data-itgo>장비에서 얻는 곳과 제작 재료 보기</a></p>`;
  }
  if (!itBox.firstChild) itBox.append(document.createElement('div'));
  itBox.firstChild.innerHTML = bar + h;
  if (!itBox.open) itBox.showModal();
  itBox.scrollTop = 0;
  (act && document.getElementById(act) || itBox.querySelector('.x')).focus({ preventScroll: true });
}
itBox.addEventListener('cancel', e => { e.preventDefault(); itShut(); }); // Esc
itBox.addEventListener('close', () => { if (!itBox.open && itStack.length) itShut(); });
itBox.addEventListener('input', e => { if (e.target.id !== 'itrank') return; const st = itStack.at(-1), o = INFO.i[itFind(st.ref)], r = st.rank = +e.target.value; document.getElementById('itrn').textContent = r; document.getElementById('ite').innerHTML = itAt(o, r); });
document.addEventListener('click', e => {
  const t = e.target; if (t === itBox) return itShut(); // 바깥을 누르면 닫기
  const act = t.closest('[data-act="itclose"], [data-act="itback"]'); if (act) return act.dataset.act === 'itback' ? history.back() : itShut();
  const go = itBox.contains(t) && t.closest('a[href^="#"]'); if (go && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); itGo = go.getAttribute('href'); return itShut(); }
  let b = t.closest('[data-item]'); const box = t.closest('li, tr');
  if (!b && t.closest('.pic') && !t.closest('a, summary, button, label')) b = box?.querySelector('[data-item]'); // 그림을 눌러도 같다
  if (!b) return; e.preventDefault();
  itOpen(b.dataset.item, (b.dataset.name || b.textContent).trim(), box?.querySelector('.pic img')?.getAttribute('src') || '');
}, true);
