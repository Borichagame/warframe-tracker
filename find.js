'use strict';
// 전체 검색. 머리글의 검색 단추로 열고, 결과를 누르면 그 위에 기존 팝업이 뜬다. 물건 정보표(info.js)는 검색을 처음 열 때 받는다
const fdBox = document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'find' }));
fdBox.setAttribute('aria-label', '전체 검색');
fdBox.innerHTML = '<div class="fdbar"><input type="search" id="fq" placeholder="신디케이트, 장비, 모드, 재료, 상점 이름" aria-label="전체 검색 (한글/영문)" autocomplete="off" spellcheck="false" enterkeyhint="search"><button class="x" data-act="fdclose" aria-label="닫기">×</button></div><p class="sr" id="fdn" role="status"></p><div id="fdl"></div>';
const fdIn = fdBox.querySelector('#fq'), fdOut = fdBox.querySelector('#fdl'), fdMore = new Set(), FDMAX = 6, FDTOP = 200;
const FDPAGES = [['#/live', '상인·얼럿', '얼럿 침공 지역 시간 날씨 밤 낮 alert invasion'], ['#/live/trade', '지금 온 상인', '바로 키티어 바르지아 다르보 할인 baro varzia darvo'], ['#/live/fissure', '보이드 균열', '성유물 fissure'], ['#/live/wave', '나이트웨이브', 'nightwave'], ['#/materials', '승급 재료', ''], ['#/settings', '설정', '백업 불러오기 보기 방식 목록 타일']];
const fdNorm = s => s.toLowerCase().replace(/[\s'’`·.,&()-]+/g, '');
let fdAll = null, fdReady = null, fdFull = false, fdBase = '', fdJump = '';
// 한 줄: 묶음, 이름, 영문, 아래에 적을 글, 그림, 누르면 열 것, 이름 말고도 찾을 말
function fdRow(group, ko, en, sub, img, go, more = '', cls = '') {
  const a = ko.toLowerCase(), b = (en || '').toLowerCase();
  return { group, ko, en: b && a !== b ? en : '', sub, img, go, cls, names: [fdNorm(a), fdNorm(b)], words: ` ${a} ${b}`, more: ' ' + more.toLowerCase(), text: fdNorm(`${a}|${b}|${more}`) };
}
function fdIndex() {
  const l = [], gear = new Set();
  for (const s of D.syn) l.push(fdRow('신디케이트', nm(s), s.en, [s.npc, s.planet, s.place.replace(/ \([A-Z][^)]*\)/, '')].filter(Boolean).join(', '), s.img, { href: '#/s/' + s.id }, [s.npc, s.npcEn, s.planet, s.place, s.spot].join(' '), 'who'));
  for (const t of Object.keys(WFT)) if (t !== 'shop') for (const g of wfList(t) || []) {
    const kinds = t === 'frames' ? g.filter(f => f.b || f.q) : g;
    for (const f of g) { gear.add(f.en.toLowerCase()); l.push(fdRow('장비', f.ko, f.en, t === 'frames' ? '워프레임' : WFC[t][f.c] + (t === 'modular' ? ' ' + WFK[f.k] : ''), () => iconOf('m', f.i), { href: wfUrl(g), kind: Math.max(0, kinds.indexOf(f)) })); }
  }
  for (const [s] of wfList('shop') || []) l.push(fdRow('상점', s.ko, '', [s.at, s.area === SHEVENT ? s.need + ' 기간에만' : s.need].filter(Boolean).join(', '), () => shFace(s), { href: '#/shop/' + s.en }, [s.en, s.area, s.at].join(' ')));
  for (const t of [...TASKS, ...state.todo.own.map(o => [o[0], o[1], '', o[2], true])]) l.push(fdRow('할 일', t[1], '', [t[3] === 'week' ? '주간' : '일일', t[2]].filter(Boolean).join(', '), () => iconOf('t', t[0]), { href: '#/todo', task: t[0] }));
  for (const [href, t, more] of FDPAGES) l.push(fdRow('화면', t, '', '', '', { href }, more));
  if (!INFO) return l;
  const best = new Map(), none = new Map(), offer = new Map(D.syn.flatMap(s => s.offers.filter(o => o[5]).map(o => [o[0].toLowerCase(), o[5]])));
  for (const [k, o] of Object.entries(INFO.i)) { if (gear.has(o.e.toLowerCase())) continue; const n = (o.k || o.e) + '|' + o.e, was = best.get(n); if (!was || (o.f || 0) > (INFO.i[was].f || 0)) best.set(n, k); } // 같은 이름이면 등급이 높은 것 하나만
  const kind = t => /모드|아케인/.test(t) ? '모드·아케인' : t === '재료' ? '재료' : t === '성유물' ? '성유물' : '그 밖의 물건';
  for (const k of best.values()) { const o = INFO.i[k], t = INFO.t[o.t]; l.push(fdRow(kind(t), o.k || o.e, o.e, t, () => iconOf('m', k) || offer.get(o.e.toLowerCase()), { item: 'k:' + k })); }
  // 설명 자료가 없는 물건은 상점과 신디케이트 보상에서
  const add = (en, ko, sub, img, ref = 'e:' + en) => { const k = en.toLowerCase(); if (!/^[\d,]+ Credits\b/i.test(en) && !gear.has(k) && !none.has(k) && !itFind(ref) && !itFind('e:' + en)) none.set(k, fdRow('그 밖의 물건', ko || en, en, sub, img, { item: ref })); };
  for (const s of D.syn) for (const o of s.offers) add(o[0], o[1], nm(s) + ' 보상', o[5]);
  for (const s of window.WF_SHOPS?.s || []) for (const x of shAll(s)) if (!x[8]) add(x[0], x[1], s.ko, () => shThing(x), x[2] ? 'k:' + x[2] : 'e:' + x[0]);
  return [...l, ...none.values()];
}
function fdScore(r, q, n, words) { // 작을수록 앞에. 맞지 않으면 9
  if (r.names.includes(n)) return 0;
  if (r.names.some(x => x.startsWith(n))) return 1;
  if (r.words.includes(' ' + q)) return 2;
  if (r.more.includes(' ' + q)) return 2.5; // 있는 곳이나 NPC 이름
  if (r.names.some(x => x.includes(n))) return 3;
  return words.every(w => w.length > 1 ? r.text.includes(w) : r.words.includes(' ' + w)) ? 4 : 9; // 한 글자는 낱말의 첫 글자일 때만
}
function fdLine(r) {
  const img = typeof r.img === 'function' ? r.img() : r.img, body = `<span class="pic ${r.cls}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" width="44" height="44">` : ''}</span><span><b>${esc(r.ko)}</b>${r.en ? ` <span class="en">${esc(r.en)}</span>` : ''}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>`, g = r.go;
  if (g.item) return `<li><button class="fdr" data-item="${esc(g.item)}" data-name="${esc(r.ko)}" aria-haspopup="dialog">${body}</button></li>`;
  const pop = r.group !== '할 일' && r.group !== '화면';
  return `<li><a class="fdr" href="${esc(g.href)}" ${pop ? 'data-wfgo aria-haspopup="dialog"' : 'data-fdpage'}${g.kind ? ` data-fdkind="${g.kind}"` : ''}${g.task ? ` data-fdtask="${esc(g.task)}"` : ''}>${body}</a></li>`;
}
function fdDraw() {
  const q = fdIn.value.trim().toLowerCase().replace(/\s+/g, ' '), n = fdNorm(q), say = t => { const p = fdBox.querySelector('#fdn'); if (p.textContent !== t) p.textContent = t; };
  if (!n) { fdOut.innerHTML = ''; return say(''); }
  fdAll ??= fdIndex();
  const words = q.split(' ').map(fdNorm).filter(Boolean), by = new Map(); let sum = 0;
  for (const r of fdAll) { const s = fdScore(r, q, n, words); if (s < 9) { sum++; (by.get(r.group) || by.set(r.group, []).get(r.group)).push([s, r]); } }
  const groups = [...by].map(([g, l]) => [g, l.sort((a, b) => a[0] - b[0] || a[1].ko.length - b[1].ko.length || a[1].ko.localeCompare(b[1].ko, 'ko', { numeric: true }))]).sort((a, b) => a[1][0][0] - b[1][0][0]); // 가장 잘 맞는 묶음부터
  const wait = fdFull ? '' : `<p class="dim">${fdReady ? '나머지 목록을 받는 중입니다.' : '목록을 다 받지 못했습니다. 인터넷 연결을 확인하고 검색을 다시 열어 보세요.'}</p>`;
  fdOut.innerHTML = groups.map(([g, l]) => {
    const max = fdMore.has(g) ? FDTOP : FDMAX, rest = l.length - max;
    return `<section><h2>${g} <span class="num dim">${fmt(l.length)}</span></h2><ul>${l.slice(0, max).map(x => fdLine(x[1])).join('')}</ul>${rest > 0 ? max === FDMAX ? `<button class="link" data-act="fdmore" data-id="${g}">${g} ${fmt(rest)}개 더 보기</button>` : `<p class="dim">${fmt(rest)}개 더 있습니다. 이름을 더 적어 보세요.</p>` : ''}</section>`;
  }).join('') + (sum || !fdFull ? wait : `<p class="dim">‘${esc(fdIn.value.trim())}’에 맞는 것이 없습니다.</p>`);
  say(sum ? `결과 ${fmt(sum)}개` : fdFull ? '결과 없음' : '');
}
function fdLoad() {
  if (fdReady || fdFull) return;
  const again = () => { fdAll = null; if (fdBox.open) { const y = fdOut.scrollTop, a = fdOut.contains(document.activeElement) && [...fdOut.querySelectorAll('.fdr, button')].indexOf(document.activeElement); fdDraw(); fdOut.scrollTop = y; if (a !== false) fdIn.focus({ preventScroll: true }); } };
  const first = Promise.all([loadNames(), loadShops(), loadGear()]);
  first.then(again);
  fdReady = Promise.all([first, loadInfo()]).then(() => { fdReady = null; fdFull = !!(ICONS && INFO && window.WF_SHOPS && window.WF_GEAR && window.WF_FRAMES); again(); });
}
function fdShow() {
  fdAll = null; // 직접 추가한 할 일이 바뀌었을 수 있다
  fdLoad(); fdDraw();
  fdBox.showModal(); fdIn.focus(); fdIn.select();
}
function fdOpen() { if (fdBox.open) return; fdBase = location.hash; history.pushState({ find: 1 }, ''); fdShow(); } // 뒤로 가기로 닫히게
function fdShut() { fdBox.close(); if (history.state?.find) history.back(); }
function fdTo() { // 할 일로 갔으면 그 항목까지
  const id = fdJump; fdJump = ''; if (!id) return focusTop();
  const t = app.querySelector(`[data-task="${id}"], [data-taskshow="${id}"]`); if (!t) return focusTop();
  for (let d = t.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  t.focus({ preventScroll: true }); t.closest('li').scrollIntoView({ block: 'center' });
}
addEventListener('popstate', () => {
  if (history.state?.find) { if (!fdBox.open) { fdBase = location.hash; fdShow(); } } // 결과에서 다른 화면으로 갔다가 돌아왔을 때
  else if (fdBox.open && !history.state?.item && location.hash === fdBase) fdBox.close();
});
addEventListener('hashchange', () => { // app.js가 화면을 그린 뒤에 온다. 팝업이 아니라 화면이 바뀌었으면 검색을 닫는다
  if (!fdBox.open || wfBox.open || history.state?.find) return;
  fdBox.close(); fdTo();
});
fdIn.addEventListener('input', () => { fdMore.clear(); fdDraw(); fdOut.scrollTop = 0; });
fdBox.addEventListener('close', () => { if (document.activeElement === document.body) document.querySelector('.findb')?.focus({ preventScroll: true }); });
fdBox.addEventListener('cancel', e => { e.preventDefault(); fdShut(); }); // Esc
fdBox.addEventListener('keydown', e => {
  if (e.isComposing) return;
  const l = [...fdOut.querySelectorAll('.fdr')], i = l.indexOf(document.activeElement);
  if (e.key === 'Enter' && e.target === fdIn) { e.preventDefault(); l[0]?.click(); }
  else if (e.key === 'ArrowDown' && l[i + 1]) { e.preventDefault(); l[i + 1].focus(); }
  else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (l[i - 1] || fdIn).focus(); }
});
document.addEventListener('click', e => {
  const t = e.target; if (t === fdBox) return fdShut(); // 바깥을 누르면 닫기
  const b = t.closest('[data-act^=fd]'), a = t.closest('.fdr');
  if (b) {
    if (b.dataset.act === 'fdopen') return fdOpen();
    if (b.dataset.act === 'fdclose') return fdShut();
    const g = b.dataset.id, n = [...fdOut.querySelectorAll('section')].indexOf(b.closest('section')); fdMore.add(g); fdDraw();
    return fdOut.querySelectorAll('section')[n].querySelectorAll('.fdr')[FDMAX]?.focus({ preventScroll: true });
  }
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (a.dataset.fdkind) wfKind = +a.dataset.fdkind; // 프라임처럼 고른 종류로 바로 연다
  if (a.dataset.fdpage === undefined) return;
  const id = a.dataset.fdtask || ''; fdJump = id;
  if (id) { const x = [...taskList('day'), ...taskList('week')].find(x => x[0] === id); taskEdit = !!x && !taskShown(x); } // 숨긴 할 일은 켤 수 있는 화면으로
  if (a.getAttribute('href') !== (location.hash || '#/')) return;
  e.preventDefault(); addEventListener('popstate', () => setTimeout(() => { render(); fdTo(); }), { once: true }); fdShut();
});
