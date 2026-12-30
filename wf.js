'use strict';
// 워프레임 체크리스트: 설계도·부품, 제작 재료, 헬민스에 먹인 뒤 남은 수
let wfQ = '', wfF = 'all', wfKind = 0, wfFrom = false, wfOpen = null, wfGone = '';
const WF = () => window.WF_FRAMES || null;
const INVKEY = /^[\p{L}\d][\p{L}\d '&.-]{0,50}$/u;
function normalizeWf(raw) {
  const out = {};
  for (const [k, v] of Object.entries(obj(raw)).slice(0, 300)) {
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
function wfState(g) {
  const a = wfGet(g[0]), rest = g.slice(1).filter(f => wfGet(f).n), names = rest.map(f => f.ko.replace(g[0].ko + ' ', '')).join('·');
  if (a.fed) return a.n ? ['done', `먹이고 ${a.n}개 남음`, 'ok'] : rest.length ? ['done', `먹이고 ${names} 보유`, 'ok'] : ['lost', '먹이고 남은 것 없음', 'bad'];
  if (a.n > 1) return ['feed', `먹여도 ${a.n - 1}개 남음`, 'go'];
  if (a.n) return rest.length ? ['feed', `먹여도 ${names} 남음`, 'go'] : ['one', '하나뿐, 먹이면 없음', ''];
  if (rest.length) return ['one', `${names}만 보유, 먹일 일반형 없음`, ''];
  const best = g.filter(f => f.b).map(f => [f, bits(wfGet(f).b), f.p.length + 1]).filter(x => x[1]);
  return ['none', best.length ? best.map(([f, n, all]) => `${f === g[0] ? '' : '프라임 '}설계도 ${n}/${all}`).join(', ') : '없음', 'dim'];
}
const WFF = [['all', '전체'], ['none', '없음'], ['one', '하나뿐'], ['feed', '먹여도 됨'], ['done', '먹이고 보유'], ['lost', '다시 구하기']];
const wfPic = f => `<span class="pic">${iconOf('m', f.i) ? `<img src="${esc(iconOf('m', f.i))}" alt="" loading="lazy" width="320" height="320">` : ''}</span>`;
const wfUrl = g => '#/frames/' + encodeURIComponent(g[0].en);
const wfStep = f => { const n = wfGet(f).n, e = esc(f.en); return `<span class="step" role="group" aria-label="${esc(f.ko)} 보유 수"><button data-act="wf-" data-id="${e}" aria-label="${esc(f.ko)} 하나 줄이기" ${n ? '' : 'disabled'}>−</button><b class="${n ? '' : 'dim'}">${n}</b><button data-act="wf+" data-id="${e}" aria-label="${esc(f.ko)} 하나 늘리기">+</button></span>`; };
const wfFed = (f, text) => `<label class="chk"><input type="checkbox" data-wfed="${esc(f.en)}" ${wfGet(f).fed ? 'checked' : ''} aria-label="${esc(f.ko)} 헬민스에 먹임"> ${text}</label>`;
const wfHave = g => `<ul class="have">${g.map((f, i) => `<li><span>${i ? esc(f.ko.replace(g[0].ko + ' ', '')) : '일반'}</span>${wfStep(f)}</li>`).join('')}</ul>`;
function wfRows() {
  const q = wfQ.trim().toLowerCase(), l = WF().f.filter(g => (wfF === 'all' || wfState(g)[0] === wfF) && (!q || g.some(f => (f.ko + ' ' + f.en).toLowerCase().includes(q)) || g[0].h.includes(q)));
  return l.map(g => { const s = wfState(g); return `<li><a href="${wfUrl(g)}" data-wfgo aria-haspopup="dialog">${wfPic(g[0])}<b>${esc(g[0].ko)}</b><small class="${s[2]}">${s[1]}</small></a>${wfHave(g)}${wfFed(g[0], '헬민스에 먹임')}</li>`; }).join('') || '<li class="none">조건에 맞는 워프레임이 없습니다.</li>';
}
function frames() {
  if (!WF() || !ICONS) { loadNames().then(() => { if (/^#\/frames/.test(location.hash) && WF()) render(); else if (!WF()) { const p = document.getElementById('wfwait'); if (p) p.textContent = '목록을 받지 못했습니다. 인터넷 연결을 확인하고 새로고침하세요.'; } }); return '<h1>워프레임</h1><p id="wfwait">받는 중입니다.</p>'; }
  const all = WF().f, n = {}; for (const x of all) { const k = wfState(x)[0]; n[k] = (n[k] || 0) + 1; }
  return `<div class="head"><h1>워프레임</h1></div><div class="filters wff"><input type="search" id="wq" value="${esc(wfQ)}" placeholder="이름 검색 (한글/영문)" aria-label="워프레임 검색"><div class="chips" role="group" aria-label="거르기">${WFF.map(([k, t]) => `<button data-act="wff" data-id="${k}" aria-pressed="${wfF === k}">${t} <span class="num">${k === 'all' ? all.length : n[k] || 0}</span></button>`).join('')}</div></div><ul class="wfl" id="wl">${wfRows()}</ul>`;
}
const wfTime = s => { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.round(s % 3600 / 60); return [d && d + '일', h && h + '시간', m && m + '분'].filter(Boolean).join(' '); };
const WFRARE = ['25.33%', '11%', '2%'];
function wfSrc(s) {
  if (s[0] !== 0) return `<li><b>${s[3] ? `<a href="#/s/${esc(s[3])}">${esc(s[0])}</a>` : esc(s[0])}</b>${s[2] ? ` <span class="num rate">${esc(s[2])}</span>` : ''}${s[1] ? `<small>${esc(s[1])}</small>` : ''}</li>`;
  const list = l => l.map(([n, r]) => `<span class="rel r${r}">${esc(n)} <small>${WFRARE[r]}</small></span>`).join('');
  return `<li>${s[1].length ? `<b>성유물</b><p class="rels">${list(s[1])}</p>` : '<b>지금 나오는 성유물 없음</b><small>거래나 바르지아 교환으로 구함</small>'}${s[2].length ? `<details class="mi"><summary><span class="dim">지금 안 나오는 성유물 ${s[2].length}개</span></summary><p class="rels">${list(s[2])}</p></details>` : ''}</li>`;
}
const wfMats = l => l.map(([i, n]) => `${esc(WF().m[i][1])} ${fmt(n)}`).join(', ');
function wfPart(f, p, i) { // i: 0은 본체 설계도, 1부터 부품
  const r = wfGet(f), box = (kind, t) => `<label class="chk"><input type="checkbox" data-wfp="${esc(f.en)}" data-i="${kind}${i}" ${r[kind] >> i & 1 ? 'checked' : ''} aria-label="${esc(p.n || '본체')} ${t}"> ${t}</label>`;
  return `<li class="${(i ? r.k : r.b) >> i & 1 ? 'got' : ''}"><div class="pt"><h3>${i ? esc(p.n) : '본체 설계도'}</h3><span class="row">${box('b', '설계도')}${i ? box('k', '제작함') : ''}</span></div><ul class="src">${p.s.map(wfSrc).join('')}</ul><p class="mk"><span>${i ? '제작' : '조립'}</span> ${[p.o?.map(o => `${esc(o)} 1`).join(', '), wfMats(p.m), `크레딧 ${fmt(p.c)}`].filter(Boolean).join(', ')} <span class="dim">(${wfTime(p.t)})</span></p></li>`;
}
function wfSum(f) { // 아직 만들지 않은 것만 더한다
  const r = wfGet(f), sum = new Map(); let cr = 0;
  [f.b, ...f.p].forEach((p, i) => { if (i && r.k >> i & 1) return; cr += p.c; for (const [m, n] of p.m) sum.set(m, (sum.get(m) || 0) + n); });
  const l = [...sum].map(([i, need]) => { const [en, ko, k, where] = WF().m[i], have = Object.hasOwn(state.inv, en) ? state.inv[en] : 0; return { en, ko, k, where, need, have, left: Math.max(0, need - have) }; }).sort((a, b) => !a.left - !b.left);
  const body = `<ul class="tiles mats">${l.map(x => `<li><div class="pic"><img src="${esc(iconOf('m', x.k))}" alt="" loading="lazy" width="96" height="96"></div><p class="nm">${esc(x.ko)}</p>${x.where ? `<p class="where">${esc(x.where)}</p>` : ''}<div class="qty"><input type="number" min="0" value="${x.have}" data-inv="${esc(x.en)}" aria-label="${esc(x.ko)} 보유 수량" inputmode="numeric"><span class="num">/ ${fmt(x.need)}</span></div><p class="small ${x.left ? 'bad' : 'ok'}">${x.left ? fmt(x.left) + ' 부족' : '충분'}</p></li>`).join('')}</ul>`;
  return fold('wf-mat', 'panel', '남은 재료', `${l.filter(x => !x.left).length}/${l.length} 모음, 크레딧 ${fmt(cr)}`, body);
}
function wfDetail(g) {
  const n = g[0], a = wfGet(n), s = wfState(g), kinds = g.filter(f => f.b || f.q), f = kinds[Math.min(wfKind, kinds.length - 1)], r = wfGet(f);
  const kind = x => x === n ? '일반' : x.ko.replace(n.ko + ' ', '');
  let h = `<button class="x" data-act="wfclose" aria-label="닫기">×</button><section class="wfh">${wfPic(n)}<div><h2 id="wfname">${esc(n.ko)}</h2><p class="dim">${esc(n.en)}</p><p class="st ${s[2]}">${s[1]}</p>${wfHave(g)}<div class="feed">${wfFed(n, '헬민스에 먹임')}${!a.fed && a.n ? `<button data-act="wfeed" data-id="${esc(n.en)}">지금 하나 먹이기</button>` : ''}<p class="small"><span class="dim">얻는 능력</span> ${esc(n.h)}</p></div></div></section>`;
  if (kinds.length > 1) h += `<div class="join kinds" role="group" aria-label="종류">${kinds.map((x, i) => `<button data-act="wfkind" data-id="${i}" aria-pressed="${x === f}" class="${x === f ? 'main' : ''}">${esc(kind(x))}</button>`).join('')}</div>`;
  if (f.q) return h + `<p>${esc(f.q)}</p>`;
  const all = f.p.length + 1, full = (1 << all) - 1;
  h += fold('wf-part', 'panel', '설계도와 부품', `설계도 ${bits(r.b & full)}/${all}, 제작 ${bits(r.k & full)}/${all - 1}`, `<ul class="parts">${[f.b, ...f.p].map((p, i) => wfPart(f, p, i)).join('')}</ul>${r.b || r.k ? `<div class="row"><button class="${(r.k & full) === full - 1 && r.b & 1 ? 'main' : ''}" data-act="wfmade" data-id="${esc(f.en)}">완성했음, 보유에 1개 더하기</button></div>` : ''}`);
  return h + wfSum(f);
}
// 상세 팝업: 주소가 #/frames/이름 이면 열고, 아니면 닫는다. 뒤로 가기로도 닫힌다
const wfBox = document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'wfpop' }));
wfBox.setAttribute('aria-labelledby', 'wfname');
function wfPop(h) {
  let g = null; try { g = h.startsWith('#/frames/') && WF() && ICONS && WF().f.find(g => g[0].en === decodeURIComponent(h.slice(9))); } catch { /* 잘못된 주소는 목록만 */ }
  const t = document.getElementById('toast');
  if (h !== wfGone) wfGone = '';
  if (!g || wfGone) return wfShut();
  const same = wfBox.open && wfOpen === g, y = same ? wfBox.scrollTop : 0, a = wfBox.contains(document.activeElement) ? document.activeElement : null;
  const mark = a && !t.contains(a) ? ['act', 'id', 'wfed', 'wfp', 'i', 'inv', 'mi'].filter(k => a.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(a.dataset[k])}"]`).join('') : '', sum = a?.closest('summary')?.parentElement.dataset.fold;
  if (!same) wfBox.replaceChildren(document.createElement('div'));
  wfBox.firstChild.innerHTML = wfDetail(g); wfOpen = g;
  if (!wfBox.open) wfBox.showModal();
  wfBox.append(t); // 팝업이 열려 있는 동안에도 알림과 되돌리기를 쓸 수 있게
  wfBox.scrollTop = y;
  if (same && a && !wfBox.contains(document.activeElement)) (mark && wfBox.querySelector(mark + ':not(:disabled)') || sum && wfBox.querySelector(`[data-fold="${sum}"]>summary`) || wfBox.querySelector('.x')).focus({ preventScroll: true });
}
function wfShut() { // close 이벤트는 늦게 올 수 있어 기다리지 않고 바로 정리한다
  const g = wfOpen, from = wfFrom; if (!g) return; wfOpen = null; wfFrom = false;
  if (wfBox.open) wfBox.close();
  document.body.append(document.getElementById('toast'));
  if (location.hash === wfUrl(g)) { if (from) { wfGone = location.hash; history.back(); } else { history.replaceState(null, '', '#/frames'); render(); } }
  [...document.querySelectorAll('[data-wfgo]')].find(a => a.getAttribute('href') === wfUrl(g))?.focus({ preventScroll: true });
}
wfBox.addEventListener('click', e => { if (e.target === wfBox) wfShut(); }); // 바깥을 누르면 닫기
wfBox.addEventListener('cancel', e => { e.preventDefault(); wfShut(); }); // Esc
wfBox.addEventListener('close', () => { if (!wfBox.open) wfShut(); });
const wfFind = en => WF()?.f.flat().find(f => f.en === en);
document.addEventListener('click', e => {
  if (e.target.closest('[data-wfgo]')) { wfFrom = true; wfKind = 0; wfGone = ''; }
  const b = e.target.closest('[data-act^=wf]'); if (!b) return; const f = wfFind(b.dataset.id);
  switch (b.dataset.act) {
    case 'wf+': case 'wf-': return change(() => wfSet(f, r => { r.n += b.dataset.act === 'wf+' ? 1 : -1; }));
    case 'wfclose': return wfShut();
    case 'wff': wfF = b.dataset.id; return render();
    case 'wfkind': wfKind = +b.dataset.id; return render();
    case 'wfeed': return change(() => wfSet(f, r => { r.n--; r.fed = true; }), `${f.ko}: 헬민스에 먹였습니다`);
    case 'wfmade': return change(() => wfSet(f, r => { r.n++; r.b = r.k = 0; }), `${f.ko}: 보유에 더했습니다`);
  }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.wfed) change(() => wfSet(wfFind(d.wfed), r => { if (t.checked) r.fed = true; else delete r.fed; }));
  else if (d.wfp) change(() => wfSet(wfFind(d.wfp), r => { const k = d.i[0], m = 1 << d.i.slice(1); if (t.checked) { r[k] |= m; if (k === 'k') r.b |= m; } else { r[k] &= ~m; if (k === 'b') r.k &= ~m; } })); // 만들었으면 설계도도 구한 것
});
document.addEventListener('input', e => { if (e.target.id === 'wq') { wfQ = e.target.value; document.getElementById('wl').innerHTML = wfRows(); } });
