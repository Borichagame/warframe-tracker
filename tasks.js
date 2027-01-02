'use strict';
/* 할 일: 일일·주간 목록. 체크는 '언제 했는지'(기간 이름)로 저장해서, 기간이 바뀌면 저절로 풀린다.
   [아이디, 이름, 설명, 기간, 처음부터 보일지, 주간 교환이면 1] */
const TASKS = [
  ['sortie', '출격', '', 'sortie', true],
  ['syndmission', '신디케이트 미션', '', 'sortie', true],
  ['nwday', '나이트웨이브 일일 도전', '', 'day', true],
  ['incursion', '강철의 길 인커전', '강철의 길 성계 지도, 스틸 에센스', 'day', true],
  ['focus', '포커스 일일 한도', '', 'day', false],
  ['simaris', '시마리스 신디시스 타겟', '릴레이, 세팔론 시마리스', 'day', true],
  ['firstwin', '오늘의 첫 미션', '기본 크레딧 2배', 'day', false],
  ['kim', 'KIM 대화', '홀바니아', 'day', false],
  ['kdrive', 'K-드라이브 레이스 5회', '금성, 벤트키드', 'day', false],
  ['tauincursion', '타우 강철의 길 인커전', '타우, 강철의 길', 'day', false],
  ['acrithisday', '아크리티스 일일 상품', '두비리', 'day', false],
  ['marie', '마리의 일일 상품', '데이모스, 해부의 성역', 'day', false],
  ['ticker', '티커의 레일잭 승무원', '금성, 포르투나', 'day', false],
  ['archon', '집정관 사냥', '', 'week', true],
  ['netracell', '네트라셀 5회', '데이모스, 해부의 성역', 'week', true],
  ['deep', '심층 아르키메디아', '데이모스, 해부의 성역', 'week', false],
  ['temporal', '템포럴 아르키메디아', '홀바니아', 'week', false],
  ['circuit', '순환로', '', 'week', true],
  ['circuithard', '순환로 (강철의 길)', '', 'week', true],
  ['descendia', '디센디아', '', 'week', false],
  ['descendiahard', '디센디아 (강철의 길)', '', 'week', false],
  ['calendar', '1999 달력', '홀바니아', 'week', false],
  ['nwweek', '나이트웨이브 주간 도전', '', 'week', true],
  ['maroo', '주간 아야탄 보물 사냥', '화성, 마루의 암시장', 'week', true],
  ['clem', '클렘의 주간 미션', '아무 릴레이, 다르보', 'week', false],
  ['icebind', 'Icebind, Cryobell 3개', '지구, Yuvan Peak', 'week', false],
  ['invigoration', '헬민스 인비고레이션', '오비터', 'week', false],
  ['eximus', '서지 엑시무스 섬멸', '홀바니아, 아미르', 'week', false],
  ['clan', '클랜 주간 목표', '클랜원과 함께 미션', 'week', false],
  ['teshin', '테신의 스틸 에센스 상점', '', 'week', false, 1],
  ['palladino', '팔라디노 리벤 조각 교환', '지구, 아이언 웨이크', 'week', false, 1],
  ['bird3', '새 3호 집정관 파편 교환', '데이모스, 해부의 성역', 'week', false, 1],
  ['yonta', '욘타 쿠바 교환', '자리만, 크리살리스', 'week', false, 1],
  ['acrithis', '아크리티스 주간 상품', '두비리', 'week', false, 1],
  ['kaya', '카야 픽스 칩 교환', '홀바니아', 'week', false, 1],
  ['natahgasa', 'Natahgasa 교환', '타우, Fornax Alliance 5등급', 'week', false, 1],
  ['catulast', 'Catulast 아야 교환', '타우, Perita', 'week', false, 1],
  ['kuvashop', '그 밖의 쿠바 교환', '나이트캡, 헌하우, 조르바, 멜리카', 'week', false, 1],
];
/* 기간 한정: 실시간 정보에서 가져온다. [아이디, 이름, 처음부터 보일지] */
const ONCE = [['alert', '얼럿', true], ['baro', '바로 키티어 방문', true], ['invasion', '침공', false], ['darvo', '다르보 할인', false]];
const ONCEID = /^[a-z]+:[\w:-]{1,80}$/;
const OWNID = /^c\d{1,15}$/;

/* 출격은 미국 동부 시각 정오에 바뀐다. 서머타임에 따라 한국 시각 오전 1시 또는 2시 */
const nyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
const nyHour = d => +nyFmt.formatToParts(d).find(p => p.type === 'hour').value;
function sortieKey(now = new Date()) {
  const p = Object.fromEntries(nyFmt.formatToParts(now).map(p => [p.type, p.value])), d = new Date(Date.UTC(p.year, p.month - 1, p.day));
  if (+p.hour < 12) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
const utcDay = (now, n) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + n);
const nextDay = (now = new Date()) => utcDay(now, 1);
const nextWeek = (now = new Date()) => utcDay(now, 7 - (now.getUTCDay() + 6) % 7);
function nextSortie(now = new Date()) {
  for (const n of [0, 1]) for (const h of [16, 17]) { const t = utcDay(now, n) + h * 36e5; if (t > now && nyHour(new Date(t)) === 12) return t; }
  return nextDay(now);
}
const periodKey = p => p === 'week' ? weekKey() : p === 'sortie' ? sortieKey() : dayKey();
const allPeriods = () => dayKey() + sortieKey();

/* 시마리스 신디시스 타겟: 사람마다 달라서 직접 고른다. 못 끝낸 타겟은 게임에서도 다음 날까지 남으므로, 끝낸 다음 날에만 비운다 */
const SYNTH = window.WF_SYNTH || { t: [], n: [] };
const synthOf = en => SYNTH.t.flatMap(g => g[1]).find(t => t[0] === en);
const synthNow = () => { const s = state.todo.synth, d = state.todo.done.simaris; return s && !(d && d >= s[1] && d < dayKey()) ? synthOf(s[0]) : null; };
function synthPart() {
  const now = synthNow(), card = i => { const [n, p, m, lo, hi] = SYNTH.n[i]; return plCard([n, `${p}, ${m}, 레벨 ${lo}~${hi}`, plOf(p)]); };
  return `<div class="synth"><select data-synth="1" aria-label="오늘 받은 신디시스 타겟"><option value="">오늘 받은 타겟 고르기</option>${SYNTH.t.map(([g, l]) => `<optgroup label="${g}">${l.map(t => `<option value="${esc(t[0])}" ${t === now ? 'selected' : ''}>${esc(t[1])} (${esc(t[0])})</option>`).join('')}</optgroup>`).join('')}</select>${now ? `<h3>추천 노드${now[3] ? ' <small>확인된 기록이 적어 안 나올 수 있음</small>' : ''}</h3><ul class="plc">${card(now[2][0])}</ul>${now[2].length > 1 ? `<h3>다른 곳</h3><ul class="plc">${now[2].slice(1).map(card).join('')}</ul>` : ''}<p>신디시스 스캐너를 기어에 넣고 혼자 들어가세요.</p>` : ''}</div>`;
}

function normalizeTodo(raw) {
  raw = obj(raw); const t = { show: {}, done: {}, own: [], once: {}, synth: null };
  for (const x of Array.isArray(raw.own) ? raw.own.slice(0, 100) : [])
    if (Array.isArray(x) && OWNID.test(x[0]) && typeof x[1] === 'string' && x[1].trim() && !t.own.some(o => o[0] === x[0])) t.own.push([x[0], x[1].trim().slice(0, 60), x[2] === 'week' ? 'week' : 'day']);
  for (const id of [...TASKS.map(t => t[0]), ...t.own.map(o => o[0])]) {
    const s = obj(raw.show)[id], d = obj(raw.done)[id];
    if (typeof s === 'boolean') t.show[id] = s;
    if (typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)) t.done[id] = d;
  }
  if (Array.isArray(raw.synth) && synthOf(raw.synth[0]) && /^\d{4}-\d\d-\d\d$/.test(raw.synth[1])) t.synth = [raw.synth[0], raw.synth[1]];
  for (const [id] of ONCE) if (typeof obj(raw.show)[id] === 'boolean') t.show[id] = raw.show[id];
  for (const [k, to] of Object.entries(obj(raw.once)).slice(0, 300)) if (ONCEID.test(k) && Number.isFinite(to) && to > Date.now()) t.once[k] = to; // 끝난 것은 지운다
  return t;
}
const taskList = p => [...TASKS, ...state.todo.own.map(o => [o[0], o[1], '', o[2], true])].filter(t => (t[3] === 'week') === (p === 'week'));
const taskShown = t => state.todo.show[t[0]] ?? t[4];
const taskDone = t => state.todo.done[t[0]] === periodKey(t[3]);

// 직접 추가한 할 일은 그림 대신 첫 글자
const taskPic = t => OWNID.test(t[0]) ? `<span class="pic sm" aria-hidden="true">${esc([...t[1]][0])}</span>` : pic(iconOf('t', t[0]));
let taskEdit = false;
function oncePart() { // 얼럿처럼 정해진 시간에만 있는 것
  const on = id => state.todo.show[id] ?? ONCE.find(o => o[0] === id)[2];
  if (taskEdit) return fold('t-once', 'panel', '기간 한정', '보일 항목 고르기', `<ul class="todo">${ONCE.map(([id, t]) => `<li><label><input type="checkbox" data-taskshow="${id}" ${on(id) ? 'checked' : ''}><span>${t}</span></label></li>`).join('')}</ul>`);
  const l = onceList().filter(o => on(o.kind)); if (!l.length) return '';
  const ok = o => !!state.todo.once[o.id];
  return fold('t-once', 'panel', '기간 한정', `완료 ${l.filter(ok).length}/${l.length}`, `<ul class="todo${tile.todo ? ' tile' : ''}">${l.map(o => `<li class="${ok(o) ? 'done' : ''}"><label><input type="checkbox" data-once="${esc(o.id)}" data-to="${o.to || Date.now() + 7 * 864e5}" ${ok(o) ? 'checked' : ''}>${o.pic}<span>${o.name}<small>${o.note}</small></span></label>${o.to ? untilBox(o.to, o.label) : ''}</li>`).join('')}</ul>`);
}
function todo() {
  const part = (p, title, until) => {
    const list = taskList(p), shown = list.filter(taskShown), rows = [], kahl = p === 'week' && !state.syn.kahl.hide && active(SYN.kahl);
    let done = shown.filter(taskDone).length, all = shown.length;
    let shop = false;
    for (const t of shown) {
      if (t[5] && !shop) { shop = true; rows.push('<li class="sub"><h3>교환</h3></li>'); }
      const ok = taskDone(t), note = taskNote(t[0]) || esc(t[2]), steps = t[0] === 'simaris' ? synthPart() : taskSteps(t[0]);
      rows.push(`<li class="${ok ? 'done' : ''}"><label><input type="checkbox" data-task="${t[0]}" ${ok ? 'checked' : ''}>${taskPic(t)}<span>${esc(t[1])}${note ? `<small>${note}</small>` : ''}</span></label>${t[3] === 'sortie' ? untilBox(nextSortie(), '뒤 바뀜') : ''}${steps}</li>`);
    }
    if (kahl) { const ok = state.syn.kahl.week === weekKey(); all++; done += ok; rows.push(`<li class="${ok ? 'done' : ''}"><label><input type="checkbox" data-week="kahl" ${ok ? 'checked' : ''}>${pic(imgUrl(window.WF_NPC.kahl), 'who1')}<span>칼의 주간 미션<small>나르메르 파괴, 체크하면 칼의 주둔지 등급도 1 오름</small></span></label></li>`); }
    if (p === 'day') { // 신디케이트 화면의 기록을 그대로 보여 준다
      const pools = [...new Map(D.syn.filter(s => active(s) && !s.mode && !state.syn[s.id].hide).map(s => [pool(s), s])).values()];
      if (pools.length) rows.push(`<li class="link">${pic(iconOf('t', 'syndicate'))}<a href="#/">신디케이트 일일 평판</a><small>한도 완료 ${pools.filter(s => !left(s)).length}/${pools.length}</small></li>`);
    }
    const edit = `<ul class="todo">${list.map(t => `<li><label><input type="checkbox" data-taskshow="${t[0]}" ${taskShown(t) ? 'checked' : ''}>${taskPic(t)}<span>${esc(t[1])}${t[2] ? `<small>${esc(t[2])}</small>` : ''}</span></label>${OWNID.test(t[0]) ? `<button class="link" data-act="taskdel" data-i="${t[0]}" aria-label="${esc(t[1])} 삭제">삭제</button>` : ''}</li>`).join('')}</ul><form class="join own" data-taskadd="${p}"><input name="t" maxlength="60" autocomplete="off" placeholder="직접 추가" aria-label="${title} 할 일 직접 추가"><button>추가</button></form>`;
    return fold('t-' + p, 'panel', title, taskEdit ? '보일 항목 고르기' : `완료 ${done}/${all}`, taskEdit ? edit : `<p class="reset"><span>초기화까지</span>${untilTag(until)}</p>` + (rows.length ? `<ul class="todo${tile.todo ? ' tile' : ''}">${rows.join('')}</ul>` : '<p>목록이 비어 있습니다.</p>') + (list.length > shown.length ? `<button class="link more" data-act="taskedit">${title} 할 일 ${list.length - shown.length}개 더 고르기</button>` : ''));
  };
  return `<div class="head"><h1>할 일</h1><span><button class="link" data-act="taskedit" aria-pressed="${taskEdit}">${taskEdit ? '고치기 끝' : '목록 고치기'}</button>${taskEdit ? '' : viewBtns('todo')}</span></div><div class="cols"><div>${oncePart()}${part('day', '일일', nextDay())}</div><div>${part('week', '주간', nextWeek())}</div></div>`;
}

document.addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.task) { const t = [...taskList('day'), ...taskList('week')].find(t => t[0] === d.task); if (t) change(() => { e.target.checked ? state.todo.done[t[0]] = periodKey(t[3]) : delete state.todo.done[t[0]]; }); }
  else if (d.synth) change(() => { state.todo.synth = e.target.value ? [e.target.value, dayKey()] : null; if (state.todo.done.simaris !== dayKey()) delete state.todo.done.simaris; });
  else if (d.once) change(() => { e.target.checked ? state.todo.once[d.once] = +d.to : delete state.todo.once[d.once]; });
  else if (d.taskshow) change(() => { state.todo.show[d.taskshow] = e.target.checked; });
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-taskadd]'); if (!f) return; e.preventDefault();
  const v = f.t.value.trim(), p = f.dataset.taskadd;
  if (!v) { toast('추가할 일을 적으세요.'); return f.t.focus(); }
  if (state.todo.own.length >= 100) return toast('직접 추가한 할 일은 100개까지입니다.');
  change(() => { state.todo.own.push(['c' + Date.now(), v.slice(0, 60), p]); }, `${v.slice(0, 60)}: 추가했습니다`);
  app.querySelector(`[data-taskadd=${p}] input`)?.focus({ preventScroll: true });
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'taskedit') { taskEdit = !taskEdit; render(); }
  if (b.dataset.act === 'taskdel') { const id = b.dataset.i, o = state.todo.own.find(o => o[0] === id); if (o) change(() => { state.todo.own = state.todo.own.filter(x => x !== o); delete state.todo.show[id]; delete state.todo.done[id]; }, `${o[1]}: 삭제했습니다`); }
});
