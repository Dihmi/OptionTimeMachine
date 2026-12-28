/* PACiTy: interface. Panels, check-ins, storage. */
(function () {
  'use strict';
  const M = window.Model, B = window.Build, W = window.World, KEY = 'pact-city.v1', $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const plural = (n, w, p) => `${n} ${n === 1 ? w : p || w + 's'}`;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const fmt = (k, o) => M.toDate(k).toLocaleDateString(undefined, o);
  const short = k => fmt(k, { day: 'numeric', month: 'short' }), full = k => fmt(k, { day: 'numeric', month: 'long', year: 'numeric' }), month = k => fmt(k, { month: 'long', year: 'numeric' });
  const X = '<svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg>';
  let today = M.keyOf(new Date()), saveBroken = false;

  /* ---------- storage ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY); if (!raw) return M.fresh(today);
      try { return M.parse(JSON.parse(raw)); } catch (e) { localStorage.setItem(KEY + '.damaged', raw); return M.fresh(today); } // never throw a city away
    } catch (e) { saveBroken = true; return M.fresh(today); }
  }
  let state = load(), isFull = false;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); saveBroken = false; } catch (e) { if (!saveBroken) toast('This browser is not letting the city save. Export a copy to keep it.'); saveBroken = true; } }

  /* ---------- scene ---------- */
  const scene = window.Scene.make($('city'), { onTap: tap, onNear: v => document.body.classList.toggle('near', v), onHover: b => lightRow(b), onMeet: met });
  const LIGHTS = [['Your local time', null], ['Dawn', 6.8], ['Midday', 12.6], ['Golden hour', 17.4], ['Night', 21.6]]; let light = 0;
  const localHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const hour = () => LIGHTS[light][1] ?? (state.buildings.length ? localHour() : 17.4);
  function ambience(instant) {
    const h = hour(); scene.setHour(h, instant); document.body.classList.toggle('night', h < 5.6 || h > 19.2); outside(h, instant);
  }

  /* ---------- the sky, your citizen and the visitors: the rules are in world.js ---------- */
  let tried = {}; const testing = () => M.setting(state, 'trySky') !== 'auto' || M.setting(state, 'tryAll') !== 'auto';
  function outside(h, instant) {
    const now = new Date(), n = W.spellOf(now); if (!state.sky || state.sky.n !== n) { state.sky = W.advance(state.sky, n, Math.floor(Math.random() * 4294967296)); save(); }
    const sky = state.sky, pick = M.setting(state, 'trySky'), all = M.setting(state, 'tryAll'), w = pick === 'auto' ? sky.now : pick; scene.setSky(w, pick === 'auto' ? W.white(sky) : w === 'snow', instant);
    const known = testing() ? { ...state.found, ...tried } : state.found, q = { w, before: pick === 'auto' ? sky.before : 'rain', t: W.timeOf(h), moon: all !== 'auto' || W.fullMoon(now), landmark: state.buildings.some(b => M.current(b).status === 'complete' && M.look(b).id === 'landmark') };
    const out = all === 'auto' ? W.visitors(sky, known, q) : W.CREATURES.filter(c => c.test(q)).map(c => ({ id: c.id, hidden: all === 'hiding' && !tried[c.id] }));
    scene.company({ citizen: M.setting(state, 'citizen'), flat: out.some(c => c.hidden), out });
  }
  function met(id, hidden) { // somebody was double clicked. A visitor finishes its trick before the print is shown
    if (!hidden) return; const test = testing(); setTimeout(() => { if (test) tried[id] = today; else { state.found = { ...state.found, [id]: today }; save(); } ambience(); if (!open) showVisitor(id, today, true); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 500 : 1900);
  }
  function showVisitor(id, day, fresh) {
    const c = W.CREATURES.find(q => q.id === id); $('visitor').innerHTML = `<button type="button" class="close" data-close aria-label="Close">${X}</button><canvas id="visitor-print" role="img" aria-label="${esc(c.name)}, a woodblock print"></canvas><div><h2 id="visitor-title">${esc(c.name)}</h2><p>Found on ${esc(full(day))}.${fresh ? ' You can visit it in your almanac.' : ''}</p></div>`;
    show('visitor'); window.Art.draw($('visitor-print'), id); $('visitor').querySelector('.close').focus({ preventScroll: true });
  }
  $('light').onclick = () => { light = (light + 1) % LIGHTS.length; ambience(); toast(LIGHTS[light][0]); if (open === 'card') renderCard(); };

  /* ---------- settings: the list itself is in model.js ---------- */
  const LOGO = document.querySelector('h1').innerHTML;
  const APPLY = {
    name(v) { const h = document.querySelector('h1'); h.classList.toggle('named', !!v); if (v) { h.textContent = v; h.removeAttribute('aria-label'); } else { h.innerHTML = LOGO; h.setAttribute('aria-label', 'PACiTy'); } document.title = v ? `${v}, PACiTy` : 'PACiTy'; },
    labels(v) { scene.labels(v); },
    citizen() { ambience(); }, trySky() { tried = {}; ambience(); }, tryAll() { tried = {}; ambience(); },
  }, applied = {};
  function applySettings() { for (const { id } of M.SETTINGS) { const v = M.setting(state, id); if (applied[id] !== v) { applied[id] = v; APPLY[id]?.(v); } } }
  function setSetting(id, v) { state.settings = M.cleanSettings({ ...state.settings, [id]: v }); save(); applySettings(); }
  const paintPeople = () => { for (const c of $('settings').querySelectorAll('canvas[data-print]')) window.Art.draw(c, c.dataset.print, { box: c.dataset.print === 'cat' ? [40, 40, 220, 220] : [60, 26, 180, 180] }); };
  const CONTROL = { // one drawing function per type of setting
    text: (s, v) => `<div class="setting"><label for="set-${s.id}">${s.label}</label><p id="help-${s.id}">${s.help}</p><input id="set-${s.id}" data-set="${s.id}" type="text" maxlength="${s.max}" value="${esc(v)}" aria-describedby="help-${s.id}" autocomplete="off" spellcheck="false"></div>`,
    person: (s, v) => `<fieldset class="setting"><legend>${s.label}</legend><div class="people" role="radiogroup" aria-label="${s.label}">${s.options.map(([k, l]) => `<button type="button" role="radio" aria-checked="${k === v}" aria-label="${l}" title="${l}" tabindex="${k === v ? 0 : -1}" data-set="${s.id}" data-value="${k}"><canvas data-print="${k}" aria-hidden="true"></canvas></button>`).join('')}</div></fieldset>`,
    choice: (s, v) => `<fieldset class="setting"><legend>${s.label}</legend><p>${s.help}</p><div class="pick" role="radiogroup" aria-label="${s.label}">${s.options.map(([k, l]) => `<button type="button" role="radio" aria-checked="${k === v}" tabindex="${k === v ? 0 : -1}" data-set="${s.id}" data-value="${k}">${l}${ICON.y}</button>`).join('')}</div></fieldset>`,
  };
  let tab = 'city';
  function renderSettings() {
    $('tabs').innerHTML = M.TABS.map(([id, l]) => `<button type="button" role="tab" id="for-${id}" aria-controls="tab-${id}" aria-selected="${id === tab}" tabindex="${id === tab ? 0 : -1}" data-tab="${id}">${l}</button>`).join('');
    for (const [id] of M.TABS) {
      const p = $('tab-' + id), list = M.SETTINGS.filter(s => s.tab === id); p.hidden = id !== tab; p.setAttribute('aria-labelledby', 'for-' + id); if (!list.length) continue;
      let box = p.querySelector('.settings'); if (!box) { box = document.createElement('div'); box.className = 'settings'; p.prepend(box); } box.innerHTML = list.map(s => CONTROL[s.type](s, M.setting(state, s.id))).join('');
    }
    paintPeople();
  }
  $('settings').addEventListener('input', e => { if (e.target.dataset.set) setSetting(e.target.dataset.set, e.target.value); });
  $('settings').addEventListener('click', e => {
    const t = e.target.closest('[data-tab],[data-value]'); if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; renderSettings(); $('settings').scrollTop = 0; $('for-' + tab).focus({ preventScroll: true }); } else { const { set, value } = t.dataset; setSetting(set, value); renderSettings(); $('settings').querySelector(`[data-set="${set}"][data-value="${value}"]`).focus({ preventScroll: true }); }
  });
  $('settings').addEventListener('keydown', e => { // arrows move between tabs, and between the options of a setting
    const t = e.target.closest('[role=tab],[role=radio]'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!t || !d) return; e.preventDefault(); const l = [...t.parentNode.children]; l[(l.indexOf(t) + d + l.length) % l.length].click();
  });

  /* ---------- state changes, always undoable ---------- */
  const find = id => state.buildings.find(b => b.id === id);
  function change(fn, whole) { const before = JSON.stringify(state); const r = fn(); save(); refresh(); return () => { const { sky, found } = state; state = JSON.parse(before); if (!whole) Object.assign(state, { sky, found }); state.buildings.forEach(b => scene.stop(b)); save(); refresh(); if (open === 'card') find(cardId) ? renderCard() : close(); }; }
  function refresh() {
    scene.update(state.buildings, today); const own = state.buildings.filter(b => !b.example), ex = state.buildings.length - own.length, empty = !state.buildings.length;
    $('examples').hidden = !ex; $('invite').hidden = !empty || open === 'sheet'; $('dock').hidden = empty; applySettings(); renderDock(); insets(); ambience();
    $('index').innerHTML = state.buildings.map(b => `<li><button data-id="${esc(b.id)}">${esc(cap(b.action))}: ${esc(B.plan(b).kind)}, ${statusWord(b)}</button></li>`).join('');
    $('census-dot').hidden = !(own.length && state.lastCensus && M.daysBetween(state.lastCensus, today) >= 28);
  }
  const statusWord = b => ({ complete: 'finished', building: M.isPending(b, today) ? 'waiting for today' : 'under construction', ruin: 'gone wild' })[M.current(b).status];
  $('index').addEventListener('focusin', e => { const b = find(e.target.dataset.id); if (b) { scene.select(b.plot); scene.visit(b); } });
  $('index').addEventListener('click', e => { const b = find(e.target.dataset.id); if (b) showCard(b); });

  /* ---------- the daily check-in ---------- */
  const SAY = {
    y: ['Another step up for the city.', 'The site hums along.', 'Up she goes.', 'Noted, and built.', 'A few more windows lit.'],
    n: ['Rest day. The site waits.', 'Noted. The builders take a tea break.', 'A quiet day on site. Nothing gained, nothing lost.'],
    m: ['Missed, and noted. The site settles by one point.', 'Recorded. That is useful data too.', 'One point down. Tomorrow is a new day on site.'],
  }, WORD = { y: 'Done', n: 'Rest', m: 'Missed' }, said = { y: 0, n: 0, m: 0 };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, ICON = { y: svg('m5 12.500 4.500 4.500L19 7.500'), n: svg('M9 6v12M15 6v12'), m: svg('m7 7 10 10M17 7 7 17'), rise: svg('M4 20h16M6 20v-5h4v5M10 20V10h4v10M14 20V5h4v15'), roof: svg('M3 10c4 0 7-2 9-5 2 3 5 5 9 5M6 10v9M18 10v9M4 19h16M10 19v-5h4v5'), leaf: svg('M5 19c0-9 5-14 15-14 0 10-5 14-11 14-2 0-3-.7-4-2M5 20c2-5 5-8 9-10'), tick: svg('M4 6h16v14H4zM8 3.500V8M16 3.500V8m-7.500 5.500L11 16l4.500-4.500') };
  const signed = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n);
  function record(b, v, day = today) {
    const from = B.progress(b), was = M.current(b).checks[day], closed = M.current(b).status !== 'building'; let res;
    const undo = change(() => { if (v === 'y' && day === today) M.tick(b, today); else M.check(b, day, v, today); res = M.settle(b, today); }), q = day === today && v === 'y' && M.tally(b, today);
    if (res) return outcome(b, res, from, undo);
    const up = B.progress(b) - from; if (up > 0) scene.play('yes', b, from); else if (up < 0) scene.play('down', b, from); else if (v === 'n') scene.rest(b);
    if (q && !closed) return toast(q.per === 'day' ? (q.done < q.of ? `${q.done} of ${q.of} today.` : `All ${q.of} done today. Up she goes.`) : q.done < q.of ? `${q.done} of ${q.of} this week.` : q.done === q.of ? 'That is this week done. Any more is a bonus.' : 'A bonus day. This week was already done.', undo);
    toast(closed ? `Changed to ${WORD[v].toLowerCase()}. It ends at ${signed(M.score(b))}.` : was ? `Changed to ${WORD[v].toLowerCase()}.` : SAY[v][said[v]++ % SAY[v].length], undo);
  }
  let fanTimer = 0;
  function outcome(b, res, from, undo) {
    const kind = B.plan(b).kind;
    if (res === 'complete') {
      close(); scene.visit(b); scene.play('finish', b, Math.min(.85, from ? .85 : 0)); clearTimeout(fanTimer);
      fanTimer = setTimeout(() => { const f = $('fanfare'); f.innerHTML = `<h2>${esc(kind)}, ${M.look(b).id === 'landmark' ? 'a landmark' : 'finished'}</h2><p>${signed(M.score(b))} of ${M.goal(b)} points. It stands for good.</p>`; f.hidden = false; fanTimer = setTimeout(() => { f.hidden = true; }, 7000); }, 1900);
      toast(`${M.look(b).name}: ${b.action}.`, undo, 9000);
    } else { scene.visit(b); scene.play('fall', b, from); toast('This experiment has ended. Nature takes over, and you can renovate any time.', undo, 9000); if (open === 'card') renderCard(); }
  }
  let dockSig = '', order = [], orderSig = '';
  function renderDock() {
    const on = state.buildings.filter(b => M.current(b).status === 'building' || M.answersToday(b, today)), c = M.census(state.buildings), sig = JSON.stringify([today, on.map(b => [b.id, M.current(b)]), c]); if (sig === dockSig) return; dockSig = sig;
    // waiting sites come first, but rows never jump about while you are checking in
    const set = today + on.map(b => b.id).sort().join(); if (set !== orderSig) { orderSig = set; order = on.slice().sort((a, b) => M.isPending(b, today) - M.isPending(a, today) || (M.current(a).start < M.current(b).start ? -1 : 1)).map(b => b.id); }
    $('stats').innerHTML = [['rise', c.building, 'Active'], ['roof', c.complete, 'Completed'], ['leaf', c.ruin, 'Gone wild'], ['tick', c.kept, c.kept === 1 ? 'Day done' : 'Days done']].map(([i, n, l]) => `<div><b>${ICON[i]}${n.toLocaleString('en')}</b>${l}</div>`).join('');
    const el = $('today'), top = el.scrollTop, had = el.contains(document.activeElement) && document.activeElement.closest('li')?.dataset.row, mark = document.activeElement?.dataset.mark;
    el.innerHTML = order.map(id => {
      const b = find(id), y = M.score(b), done = M.current(b).status !== 'building', day = today > M.endOf(b) ? 'Term over' : done ? 'Finished today' : `Day ${M.dayNumber(b, today)} of ${b.duration}`;
      const w = !done && counted(b), act = M.answersToday(b, today) ? yn(b) : `<button class="noted" data-visit="${esc(id)}">Last corrections</button>`;
      return `<li data-row="${esc(id)}"><button class="thumb" data-visit="${esc(id)}" tabindex="-1" aria-hidden="true"><canvas></canvas></button><button class="what" data-visit="${esc(id)}">${esc(cap(b.action))}</button>${act}<div class="under"><div class="prog" role="img" aria-label="${day}, score ${signed(y)}" title="${day}, score ${signed(y)}"><u style="width:${Math.max(0, y / M.goal(b) * 100)}%"></u></div>${w ? `<small>${w}</small>` : ''}</div></li>`;
    }).join('') || '<li class="calm">Nothing under way. Room for a new experiment.</li>';
    thumbs(); el.scrollTop = top; if (had) { const li = [...el.children].find(q => q.dataset.row === had); (mark && li?.querySelector(`[data-mark="${mark}"]`) || li?.querySelector('.what'))?.focus({ preventScroll: true }); }
  }
  /* Each row carries a small picture of its own building, as it stands now. */
  function thumbs() { for (const li of $('today').children) { const b = find(li.dataset.row), c = li.querySelector('canvas'); if (b && c && c.offsetParent) { const p = B.progress(b); window.Scene.portrait(c, b, { p: p >= 1 ? 1.01 : p, mode: M.current(b).status, hour: 12.6, fit: Math.max(2.4, p * B.plan(b).peak) }); } } }
  const rowOf = e => find(e.target.closest?.('[data-row]')?.dataset.row);
  $('today').addEventListener('pointerover', e => { const b = rowOf(e); if (b && e.pointerType === 'mouse') scene.hint(b.plot); }); $('today').addEventListener('pointerleave', () => scene.hint(null));
  function lightRow(b) { for (const li of $('today').children) li.classList.toggle('lit', !!b && li.dataset.row === b.id); }
  const fold = shut => { $('dock').classList.toggle('shut', shut); $('fold').setAttribute('aria-expanded', String(!shut)); };
  try { fold(localStorage.getItem('pact-city.fold') === '1'); } catch (e) { /* no storage, stay open */ }
  $('fold').onclick = () => { const shut = !$('dock').classList.contains('shut'); fold(shut); try { localStorage.setItem('pact-city.fold', shut ? '1' : '0'); } catch (e) { /* not remembered */ } insets(); thumbs(); scene.frameCity(); };
  const counted = b => { const q = M.tally(b, today); return q && q.of ? `${q.done} of ${q.of} ${q.per === 'day' ? 'today' : 'this week'}` : ''; };
  const yn = b => `<div class="yn${M.weekly(b) ? ' two' : ''}" role="group" aria-label="${esc(cap(b.action))}, today">${[['y', 'yes'], ['n', 'no'], ['m', 'miss']].filter(q => q[0] !== 'm' || !M.weekly(b)).map(([v, c]) => `<button class="${c}" data-mark="${v}" data-b="${esc(b.id)}" aria-pressed="${M.current(b).checks[today] === v}">${ICON[v]}${WORD[v]}</button>`).join('')}</div>`;
  document.addEventListener('click', e => {
    const q = e.target.closest('[data-mark],[data-visit]'); if (!q) return; const d = q.dataset, b = find(d.b || d.visit); if (!b) return;
    if (d.visit) return showCard(b); if (M.answersToday(b, today) && M.current(b).checks[today] !== d.mark) { if (open !== 'card') { scene.visit(b); clearTimeout(homeTimer); homeTimer = setTimeout(() => { if (!open && $('fanfare').hidden) scene.frameCity(); }, 4200); } record(b, d.mark); if (open === 'card') { renderCard(); $('card').querySelector(`[data-mark="${d.mark}"]`)?.focus({ preventScroll: true }); } }
  });
  let homeTimer = 0; $('city').addEventListener('pointerdown', () => clearTimeout(homeTimer)); $('city').addEventListener('wheel', () => clearTimeout(homeTimer), { passive: true });

  /* ---------- toast ---------- */
  let toastTimer = 0;
  function toast(msg, undo, ms = 5500) {
    const el = $('toast'); el.hidden = true; el.textContent = ''; const s = document.createElement('span'); s.textContent = msg; el.append(s);
    if (undo) { const u = document.createElement('button'); u.textContent = 'Undo'; u.onclick = () => { undo(); el.hidden = true; $('fanfare').hidden = true; clearTimeout(fanTimer); }; el.append(u); }
    void el.offsetWidth; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  /* ---------- panels ---------- */
  let open = null, back = null; const modal = n => n !== 'card';
  function show(name) {
    if (open && open !== name) $(open).hidden = true; if (!open) back = document.activeElement;
    open = name; $(name).hidden = false; $('veil').hidden = !modal(name); document.body.classList.add('busy'); document.body.classList.toggle('detail', name === 'card');
    for (const el of [document.querySelector('header'), $('dock'), $('index'), $('zoom'), $('city')]) el.inert = modal(name); insets();
  }
  function close() {
    if (!open) return; $(open).hidden = true; open = null; $('veil').hidden = true; document.body.classList.remove('busy', 'detail'); cardId = null; scene.select(null); cancelAnimationFrame(prevRaf);
    for (const el of [document.querySelector('header'), $('dock'), $('index'), $('zoom'), $('city')]) el.inert = false; $('invite').hidden = !!state.buildings.length; insets(); if (back && back.isConnected) back.focus({ preventScroll: true });
  }
  const narrow = () => innerWidth <= 600;
  function insets() {
    const n = innerWidth <= 720, dock = isFull ? 30 : $('dock').hidden ? 0 : $('dock').offsetHeight + 24;
    document.documentElement.style.setProperty('--above', (open ? 20 : !$('invite').hidden ? innerHeight - $('invite').getBoundingClientRect().top + 14 : !dock ? 20 : dock + 8) + 'px');
    scene.setInset(open === 'card' && !narrow() ? { l: 0, r: $('card').offsetWidth, t: 60, b: 10 } : state.buildings.length ? { l: 0, r: 0, t: n ? 76 : isFull ? 40 : 24, b: dock } : { l: 0, r: 0, t: innerHeight * .2, b: innerHeight * .36 });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !open && isFull) fullView(false);
    if (e.key === 'Escape' && open) { e.preventDefault(); if (open === 'card') { close(); scene.frameCity(); } else close(); }
    if (e.key === 'Tab' && open && modal(open)) { const f = [...$(open).querySelectorAll('button,input,textarea')].filter(x => x.offsetParent && !x.disabled && x.tabIndex >= 0), a = f[0], z = f[f.length - 1]; if (!$(open).contains(document.activeElement)) { a.focus(); e.preventDefault(); } else if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); } }
    if (!open && !/INPUT|TEXTAREA/.test(e.target.tagName)) { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { scene.pan(...m); e.preventDefault(); } if (e.key === '+' || e.key === '=') scene.zoom(1.3); if (e.key === '-') scene.zoom(1 / 1.3); }
  });
  $('veil').onclick = close; document.addEventListener('click', e => { if (e.target.closest('[data-close]')) { const c = open === 'card'; close(); if (c) scene.frameCity(); } });
  $('z-in').onclick = () => scene.zoom(1.45); $('z-out').onclick = () => scene.zoom(1 / 1.45); $('z-home').onclick = () => scene.frameCity();

  /* ---------- full screen: the city alone. Where the browser refuses real full screen, the view still clears. ---------- */
  let idleTimer = 0; const root = document.documentElement, awake = () => { document.body.classList.remove('idle'); clearTimeout(idleTimer); if (isFull) idleTimer = setTimeout(() => document.body.classList.add('idle'), 3000); };
  function fullView(on) {
    if (on === isFull) return; isFull = on; document.body.classList.toggle('full', on); scene.bare(on); const l = on ? 'Leave full screen' : 'Full screen'; $('full').setAttribute('aria-label', l); $('full').dataset.tip = l; $('full').setAttribute('aria-pressed', String(on));
    if (on) { if (open === 'card') close(); $('toast').hidden = true; try { (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root)?.catch?.(() => {}); } catch (e) { /* the page alone will do */ } }
    else if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document)?.catch?.(() => {});
    awake(); clearTimeout(homeTimer); insets(); if (!on) thumbs(); scene.frameCity();
  }
  $('full').onclick = () => fullView(!isFull); for (const n of ['pointermove', 'pointerdown', 'keydown']) document.addEventListener(n, awake, { passive: true });
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { if (!(document.fullscreenElement || document.webkitFullscreenElement)) fullView(false); });

  function tap(b, plot) { clearTimeout(homeTimer); if (b) return showCard(b); if (open === 'card') { close(); return; } if (plot && !isFull) declare({ plot }); }

  /* ---------- building card ---------- */
  let cardId = null, asking = false;
  function showCard(b) { cardId = b.id; asking = false; cardP = null; show('card'); renderCard(); $('card').scrollTop = 0; scene.select(b.plot); scene.visit(b); $('card').querySelector('.close').focus({ preventScroll: true }); }
  const KIND = { landmark: 'A landmark', handsome: 'A handsome building', modest: 'A modest building, with a little ivy', overgrown: 'Overgrown', abandoned: 'Abandoned to vines and graffiti' };
  function story(b) {
    const a = M.current(b), again = b.attempts.length > 1;
    if (a.status !== 'building') return `${B.mood(b) === 'haunted' ? 'Haunted: a friendly ghost has moved in' : KIND[M.look(b).id]}. ${a.reason === 'abandoned' ? 'Let go' : again ? 'Renovation ended' : 'Ended'} ${month(a.ended)}${a.status === 'ruin' ? ', and the plot is still yours' : ''}.`;
    const end = M.endOf(b); if (today > end) return 'The term has ended. Correct any day below, and the building settles tomorrow.';
    const best = M.best(b), look = M.lookAt(best / M.goal(b));
    return `Day ${M.dayNumber(b, today)} of ${b.duration}, ${again ? 'renovating' : 'building'} until ${short(end)}. ${best > 0 ? `You can still reach ${signed(best)}: ${/^[aeiou]/.test(look.id) ? 'an' : 'a'} ${look.id === 'landmark' ? 'landmark' : look.id + ' building'}.` : 'Every day done still lifts it.'}`;
  }
  function calendar(b, a, edit) {
    const end = M.endOf(b, a), first = (M.toDate(a.start).getDay() + 6) % 7; let h = ['', 'M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span aria-hidden="true">${d}</span>`).join('');
    // name each month beside the first week that is free for it; two months sharing a lone week share the label
    const rows = Math.ceil((first + b.duration) / 7), names = Array.from({ length: rows }, () => []);
    for (let i = 0, was = ''; i < b.duration; i++) { const k = M.addDays(a.start, i), m = k.slice(0, 7); if (m === was) continue; was = m; let r = Math.floor((first + i) / 7); if (names[r].length && r + 1 < rows) r++; names[r].push(`<em class="${+k.slice(5, 7) % 2 ? '' : 'alt'}">${esc(fmt(k, { month: 'short' }))}</em>`); }
    const label = r => `<span class="mon" aria-hidden="true">${names[r].join('')}</span>`; h += label(0) + '<span></span>'.repeat(first);
    for (let i = 0; i < b.duration; i++) { if (i && (first + i) % 7 === 0) h += label((first + i) / 7); const k = M.addDays(a.start, i), v = a.checks[k], fut = k > today, cls = `d ${+k.slice(5, 7) % 2 ? '' : 'alt'} ${v || ''} ${fut ? 'f' : ''} ${k === today && k <= end ? 't' : ''}`, lab = `${full(k)}: ${v ? WORD[v].toLowerCase() : fut ? 'ahead' : 'not answered yet'}${v !== 'y' && a.tally?.[k] ? `, ${a.tally[k]} of ${M.rhythm(b).times} times` : ''}`; h += edit && !fut ? `<button class="${cls}" data-day="${k}" aria-label="${esc(lab)}. Change" title="${esc(lab)}">${+k.slice(8)}</button>` : `<div class="${cls}" title="${esc(lab)}">${+k.slice(8)}</div>`; }
    return `<div class="cal">${h}</div>`;
  }
  function renderCard() {
    const b = find(cardId), el = $('card'); if (!b) return close(); const a = M.current(b), st = a.status, d = M.districtOf(b.plot), y = M.kept(b), n = M.rested(b), m = M.missed(b), s = M.score(b);
    const terms = cap(M.unsaid(b).reverse().join(', '));
    const past = b.attempts.slice(0, -1).map(q => `<p>First built from ${full(q.start)}: ${signed(M.score(b, q))} of ${M.goal(b)} points, then gone wild.</p>`).join('');
    const reopen = M.canReopen(b, today) ? '<button class="ghost" data-act="reopen">Reopen where I left off</button>' : '', acts = asking === 'delete' ? `<p>Delete this PACT? Its building and all its days leave the city.${st === 'building' ? ' To stop but keep the building, let it go instead.' : ''}</p><button class="ghost" data-act="keep">Keep it</button><button class="primary" data-act="delete">Delete</button>`
      : asking ? `<p>Let this one go? ${s > 0 ? `It keeps its ${plural(s, 'point')} and is finished at that size.` : 'Nature takes over, and it keeps its place in the city.'}</p><button class="ghost" data-act="keep">Keep building</button><button class="primary" data-act="drop">Let it go</button>`
      : st === 'building' ? '<button class="ghost" data-act="ask">Let this one go</button>'
      : st === 'ruin' ? `<button class="primary" data-act="renovate">Renovate, day 1 today</button>${reopen}`
      : `<button class="ghost" data-act="again">Declare a follow-up PACT</button>${reopen}`;
    el.innerHTML = `<div class="scene"><canvas aria-hidden="true"></canvas></div><button type="button" class="close" data-close aria-label="Close">${X}</button><p class="place">${esc(B.plan(b).kind)}, ${esc(d.name)}${b.example ? ' (example)' : ''}</p><h2 id="card-title">I will ${esc(b.action)}</h2>${terms ? `<p class="terms">${esc(terms)}</p>` : ''}<p class="story">${esc(story(b))}</p>${M.answersToday(b, today) ? `<p class="small">Today${st === 'building' && counted(b) ? `, ${counted(b)}` : ''}</p>${yn(b)}` : ''}
      <div class="figs"><div class="score"><b>${signed(s)}</b>of ${M.goal(b)} points</div><div><b>${y}</b>done</div><div><b>${n}</b>rest</div><div><b>${m}</b>missed</div></div>
      ${calendar(b, a, M.canCorrect(b, today))}<p class="key"><i></i><span>Done</span><i class="n"></i><span>Rest</span>${M.weekly(b) ? '' : '<i class="m"></i><span>Missed</span>'}${M.canCorrect(b, today) ? 'Tap a day to change it' : `${short(a.start)} to ${short(M.endOf(b))}`}</p>${past ? `<div class="past">${past}</div>` : ''}<div class="acts">${acts}${asking ? '' : '<button class="plain" data-act="askdelete">Delete this PACT</button>'}</div>`; if (open === 'card') paintCard(b);
  }
  /* On a phone the card covers the city, so the building comes along, and rises there. */
  let cardRaf = 0, cardP = null;
  function paintCard(b) {
    cancelAnimationFrame(cardRaf); const cv = $('card').querySelector('.scene canvas'); if (!cv || !cv.offsetParent) return;
    const to = B.progress(b), mode = M.current(b).status, from = cardP && cardP.id === b.id && mode === 'building' ? cardP.p : to, still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(); cardP = { id: b.id, p: to };
    const go = now => { const q = still || from === to ? 1 : Math.min(1, Math.max(0, now - t0) / 1200), p = from + (to - from) * q; window.Scene.portrait(cv, b, { p: p >= 1 ? 1.01 : p, mode, hour: hour(), bounce: q < 1 ? 1 : 0, fit: Math.max(5, to * B.plan(b).peak + 1.2) }); if (q < 1) cardRaf = requestAnimationFrame(go); }; go(t0);
  }
  $('card').addEventListener('click', e => {
    const b = find(cardId), q = e.target.closest('[data-day],[data-act]'); if (!b || !q) return; const day = q.dataset.day, act = q.dataset.act;
    if (day) { record(b, (M.weekly(b) ? { y: 'n' } : { y: 'n', n: 'm', m: 'y' })[M.current(b).checks[day]] || 'y', day); if (open === 'card') { const s = $('card').scrollTop; renderCard(); $('card').scrollTop = s; $('card').querySelector(`[data-day="${day}"]`)?.focus({ preventScroll: true }); } return; }
    if (act === 'ask' || act === 'askdelete' || act === 'keep') { const was = asking; asking = act === 'keep' ? false : act === 'ask' ? 'drop' : 'delete'; renderCard(); $('card').scrollTop = 1e6; $('card').querySelector(`[data-act="${asking ? 'keep' : was === 'delete' ? 'askdelete' : 'ask'}"]`)?.focus({ preventScroll: true }); return; }
    if (act === 'delete') { close(); const undo = change(() => { state.buildings = state.buildings.filter(o => o.id !== b.id); }); scene.gone(b); $('invite').hidden = !!state.buildings.length; insets(); scene.frameCity(); document.querySelector(state.buildings.length ? '#new-pact' : '#invite-new').focus({ preventScroll: true }); toast('PACT deleted.', () => { undo(); $('invite').hidden = !!state.buildings.length; insets(); const o = find(b.id); if (o) { scene.play('found', o); scene.frameCity(); } }, 9000); return; }
    if (act === 'drop') { asking = false; const from = B.progress(b), undo = change(() => M.abandon(b, today)), stands = M.current(b).status === 'complete'; if (stands) scene.play('finish', b, Math.min(.85, from ? .85 : 0)); else scene.play('fall', b); toast(stands ? 'Let go. What you built stands.' : 'Let go. A record, not a reset.', undo); }
    if (act === 'renovate') { const undo = change(() => { M.renovate(b, today); }); scene.play('found', b); toast('Back on site. Day one of the restoration.', undo); }
    if (act === 'reopen') { const undo = change(() => M.reopen(b, today)); scene.play('found', b); toast('Welcome back. The site is open again.', undo); }
    if (act === 'again') return declare({ action: b.action, rhythm: b.rhythm, each: b.each, duration: b.duration, category: b.category });
    renderCard(); scene.visit(b); $('card').querySelector('.close').focus({ preventScroll: true });
  });

  /* ---------- declaring a PACT ---------- */
  const IDEAS = ['row for 15 minutes', 'read 20 pages', 'run 5 km, 3 times a week', 'stretch twice a day', 'draw one small thing', 'call someone I love once a week'];
  const ABOUT = { Health: 'Hot springs, dojos, forest towers', Learning: 'Schoolhouses, libraries, sky temples', Work: 'Timber frames, castle towers', Creative: 'Kilns, theatres, pavilions', Relationships: 'Tea houses, inns, lantern lanes', Other: 'Bell towers, pagodas, great gates' };
  const TITLES = ['What will you try?', 'How often?', 'For how long?', 'Where does it belong?'];
  let draft = null, prevRaf = 0, shownPlan = '';
  $('ideas').innerHTML = IDEAS.map(t => `<button type="button">${t}</button>`).join('');
  $('f-duration').innerHTML = M.DURATIONS.map(d => `<button type="button" data-v="${d}"><b>${d}</b>days</button>`).join('');
  $('f-category').innerHTML = M.CATEGORIES.map(c => `<button type="button" data-v="${c}"><b>${c}</b>${ABOUT[c]}</button>`).join('');
  const PER = [['daily', 'Every day'], ['day', 'Times a day'], ['week', 'Times a week']], perOf = r => (r.per === 'day' && r.times === 1 ? 'daily' : r.per);
  $('f-per').innerHTML = PER.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('');
  $('f-unit').innerHTML = [['', 'No amount'], ...M.UNITS.map(u => [u[0], u[0]])].map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('');
  function declare(o = {}) {
    clearTimeout(homeTimer); draft = { step: 0, action: '', rhythm: M.cleanRhythm(), each: null, duration: 14, category: null, seed: Math.floor(Math.random() * 1e9), touchedEach: !!o.each, touchedRhythm: !!o.rhythm, touchedCat: !!o.category, ...o };
    $('f-action').value = draft.action; $('invite').hidden = true; show('sheet'); shownPlan = ''; paintSheet(); $('f-action').focus({ preventScroll: true });
  }
  function paintSheet() {
    const d = draft; document.querySelectorAll('.step').forEach((s, i) => { s.hidden = i !== d.step; }); $('sheet-title').textContent = TITLES[d.step];
    for (const [id, v] of [['f-per', perOf(d.rhythm)], ['f-unit', d.each ? d.each.unit : ''], ['f-duration', d.duration], ['f-category', d.category]]) for (const q of $(id).children) q.setAttribute('aria-pressed', q.dataset.v === String(v));
    const { per, times } = d.rhythm, kind = perOf(d.rhythm); $('times').hidden = kind === 'daily'; $('times-out').textContent = cap(M.rhythmText(d.rhythm)); $('t-less').disabled = times <= (per === 'day' ? 2 : 1); $('t-more').disabled = times >= M.MOST[per];
    $('amount').hidden = !d.each; if (d.each) { if (document.activeElement !== $('f-amount')) $('f-amount').value = d.each.amount; $('amount-unit').textContent = M.eachText(d.each).split(' ').pop() + (kind === 'daily' ? ' a day' : ' each time'); }
    $('often-note').textContent = `${{ daily: 'One point for each day done.', day: `One point for each day with all ${times} done.`, week: 'One point each time, on different days. Weeks count from the day you start.' }[kind]}`;
    $('size-note').textContent = `Worth up to ${M.goal(d)} points. A full score builds ${M.fullFloors(d)} floors.`;
    $('back').style.visibility = d.step ? '' : 'hidden'; $('next').textContent = d.step < 3 ? 'Next' : 'Break ground'; $('next').disabled = d.step === 0 ? !M.cleanAction(d.action) : d.step === 3 ? !d.category : false;
    const act = M.cleanAction(d.action); $('sentence').textContent = d.step && act ? M.sentence({ ...d, action: act }, d.step > 1) : ''; previewDraft();
  }
  function previewDraft() {
    const b = { ...draft, category: draft.category || M.guessCategory(draft.action) || 'Other', id: 'draft', attempts: [{ start: today, checks: Object.fromEntries(Array.from({ length: draft.duration }, (_, i) => [M.addDays(today, i), 'y'])), status: 'complete' }] }, pl = B.plan(b), sig = [b.category, b.duration].join(); if (sig === shownPlan) return; shownPlan = sig;
    $('preview-kind').textContent = pl.kind; cancelAnimationFrame(prevRaf); const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fit = Math.max(5.5, pl.peak * .62 + 3.6); // small stays small, so sizes can be compared
    const go = now => { const q = still ? 1 : Math.min(1, (now - t0) / 1300); window.Scene.portrait($('preview'), b, { p: q < 1 ? q : 1.01, mode: q < 1 ? 'building-preview' : 'complete', bounce: q < 1 ? 1 : 0, fit: Math.max(fit, pl.peak) }); if (q < 1) prevRaf = requestAnimationFrame(go); }; prevRaf = requestAnimationFrame(go);
  }
  function infer() { const d = draft; if (!d.touchedCat) d.category = M.guessCategory(d.action); if (!d.touchedEach) d.each = M.guessEach(d.action); if (!d.touchedRhythm) d.rhythm = M.cleanRhythm(M.guessRhythm(d.action)); }
  $('f-action').addEventListener('input', e => { draft.action = e.target.value; infer(); paintSheet(); });
  $('ideas').onclick = e => { if (e.target.tagName !== 'BUTTON') return; draft.action = $('f-action').value = e.target.textContent; infer(); paintSheet(); };
  $('f-duration').onclick = e => { const q = e.target.closest('button'); if (q) { draft.duration = +q.dataset.v; paintSheet(); } };
  $('f-category').onclick = e => { const q = e.target.closest('button'); if (q) { draft.category = q.dataset.v; draft.touchedCat = true; paintSheet(); } };
  $('f-per').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v || v === perOf(draft.rhythm)) return; draft.rhythm = v === 'daily' ? M.cleanRhythm() : { per: v, times: 3 }; draft.touchedRhythm = true; paintSheet(); };
  for (const [id, n] of [['t-less', -1], ['t-more', 1]]) $(id).onclick = () => { draft.rhythm = { ...draft.rhythm, times: draft.rhythm.times + n }; draft.touchedRhythm = true; paintSheet(); };
  const setEach = e => { draft.each = M.cleanEach(e); draft.touchedEach = true; paintSheet(); };
  $('f-unit').onclick = e => { const q = e.target.closest('button'); if (!q) return; const u = M.UNITS.find(o => o[0] === q.dataset.v); if (!u || !draft.each || draft.each.unit !== u[0]) setEach(u && { amount: u[2], unit: u[0] }); };
  for (const [id, n] of [['a-less', -1], ['a-more', 1]]) $(id).onclick = () => { const { amount, unit } = draft.each, s = M.UNITS.find(o => o[0] === unit)[3]; setEach({ unit, amount: Math.max(s, n < 0 ? Math.ceil(amount / s - 1) * s : Math.floor(amount / s + 1) * s) }); };
  $('f-amount').oninput = e => { const v = M.cleanEach({ amount: +e.target.value, unit: draft.each.unit }); if (v) setEach(v); }; $('f-amount').onblur = () => paintSheet();
  $('back').onclick = () => { draft.step--; paintSheet(); if (!draft.step) $('f-action').focus(); };
  $('form').onsubmit = e => {
    e.preventDefault(); if ($('next').disabled) return; if (draft.step < 3) { draft.step++; paintSheet(); const f = document.querySelector('.step:not([hidden]) [aria-pressed=true]') || document.querySelector('.step:not([hidden]) button'); f.focus({ preventScroll: true }); $('form').scrollTop = 0; return; }
    let b; const d = draft, undo = change(() => { b = M.create(d, state.buildings, today); b.seed = d.seed; state.buildings.push(b); });
    close(); scene.visit(b); scene.play('found', b); toast('Ground broken. Your experiment starts today.', undo, 7000); homeTimer = setTimeout(() => { if (!open) scene.frameCity(); }, 4500);
  };
  $('new-pact').onclick = $('invite-new').onclick = () => declare();
  $('clear-examples').onclick = () => { const undo = change(() => { state.buildings = state.buildings.filter(b => !b.example); }); close(); scene.frameCity(); toast('Examples cleared. The ground is yours.', undo); };

  /* ---------- almanac ---------- */
  $('open-census').onclick = () => {
    const l = state.buildings, c = M.census(l), el = $('census'), ex = l.some(b => b.example), hrs = Math.round(c.minutes / 60), first = l.length ? l.map(b => b.attempts[0].start).sort()[0] : null;
    const cats = Object.entries(c.byCategory).filter(q => q[1]).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...cats.map(q => q[1])), mw = Math.max(1, ...c.weekday), DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], best = c.weekday.indexOf(mw);
    const guests = Object.entries(testing() ? { ...state.found, ...tried } : state.found).sort((a, b) => (a[1] < b[1] ? -1 : 1));
    const note = c.kept < 7 ? 'A young city. The records will grow more interesting with every day, done or not.' : `${DAY[best]}s have seen the most building. An observation, not an instruction.`;
    const sorted = l.slice().sort((a, b) => (a.attempts[0].start < b.attempts[0].start ? -1 : 1));
    el.innerHTML = `<button type="button" class="close" data-close aria-label="Close">${X}</button><h2 id="census-title">City almanac</h2><p class="sub">${esc(month(today))} edition${first ? `, founded ${esc(full(first))}` : ''}${ex ? '. Example buildings are counted until you clear them' : ''}.</p>
      ${l.length ? `<div class="sky" tabindex="0" aria-label="Every building, in order of founding">${sorted.map(b => `<button data-id="${esc(b.id)}"><canvas data-w="118" data-h="210"></canvas>${esc(cap(b.action.length > 34 ? b.action.slice(0, 32).trim() + '…' : b.action))}</button>`).join('')}</div>` : ''}
      <div class="big"><div><b>${c.complete}</b>${c.complete === 1 ? 'building' : 'buildings'} finished${c.renovated ? `, ${c.renovated} restored` : ''}</div><div><b>${c.building}</b>under construction</div><div><b>${c.ruin}</b>gone wild, open to renovation</div><div><b>${c.kept}</b>${c.kept === 1 ? 'day' : 'days'} done${hrs ? `, about ${plural(hrs, 'hour')}` : ''}</div></div>
      ${guests.length ? `<h3 class="shelf-title">Visitors</h3><div class="shelf">${guests.map(([id, d]) => `<button type="button" data-visitor="${id}" data-day="${d}"><canvas data-print="${id}" aria-hidden="true"></canvas>${esc(W.CREATURES.find(q => q.id === id).name)}</button>`).join('')}</div>` : ''}
      <div class="cols"><section><h3>Days done, by category</h3>${cats.map(([n, m]) => `<div class="bar"><span>${n}</span><i style="width:${m / mx * 100}%"></i><em>${m}</em></div>`).join('') || '<p class="sub">Nothing recorded yet.</p>'}</section>
      <section><h3>Days done, by weekday</h3>${c.weekday.map((v, i) => `<div class="bar w"><span>${DAY[i].slice(0, 3)}</span><i style="width:${v / mw * 100}%"></i><em>${v}</em></div>`).join('')}</section>
      <section><h3>Districts</h3>${c.districts.map(d => `<div class="dist">${esc(d.name)}<span>${[d.complete && `${d.complete} finished`, d.building && `${d.building} rising`, d.ruin && `${d.ruin} gone wild`].filter(Boolean).join(', ')}</span></div>`).join('') || '<p class="sub">One empty plot, and plenty of light.</p>'}</section>
      <section><h3>From the surveyor</h3><p class="note" style="margin-top:0">${esc(note)}</p></section></div>`;
    show('census'); el.scrollTop = 0; el.querySelector('.close').focus({ preventScroll: true }); const tall = Math.max(4, ...sorted.map(b => B.plan(b).peak));
    el.querySelectorAll('.sky canvas').forEach((cv, i) => { const b = sorted[i]; window.Scene.portrait(cv, b, { p: B.progress(b) >= 1 ? 1.01 : B.progress(b), mode: M.current(b).status, ground: false, fit: Math.min(tall, 13) }); });
    el.querySelectorAll('.shelf canvas').forEach(cv => window.Art.draw(cv, cv.dataset.print));
    state.lastCensus = today; save(); $('census-dot').hidden = true;
  };
  $('census').addEventListener('click', e => { const v = e.target.closest('[data-visitor]'); if (v) return showVisitor(v.dataset.visitor, v.dataset.day); const q = e.target.closest('[data-id]'); if (q) { const b = find(q.dataset.id); close(); showCard(b); } });

  /* ---------- export and import ---------- */
  const text = () => JSON.stringify(state, null, 2), say = m => { $('keep-note').textContent = m; };
  $('open-settings').onclick = () => { say(''); renderSettings(); show('settings'); paintPeople(); $('settings').scrollTop = 0; $('for-' + tab).focus({ preventScroll: true }); };
  let hostSave = null; const hosted = !!(window.claude && window.claude.use); if (hosted) { $('save-file').hidden = true; window.claude.use('downloads').then(d => { hostSave = d; $('save-file').hidden = !d; }).catch(() => {}); }
  $('save-file').onclick = async () => {
    const name = `pacity-${today}.json`;
    try { if (hostSave) await hostSave.save({ filename: name, data: text() }); else { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text()], { type: 'application/json' })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); } say(`Your city is in ${name}.`); } catch (e) { say('The file was not saved. You can copy the text instead.'); }
  };
  $('copy-json').onclick = async () => { try { await navigator.clipboard.writeText(text()); say('Copied. Paste it somewhere safe.'); } catch (e) { $('paste').value = text(); $('paste').select(); say('Copying was blocked, so the text is below, selected for you.'); } };
  function restore(raw) {
    let next; try { next = M.parse(JSON.parse(raw)); } catch (e) { say(e instanceof SyntaxError ? 'That text is not a complete PACiTy file.' : e.message); return; }
    const undo = change(() => { state = next; tidy(); }, true); $('paste').value = ''; close(); scene.frameCity(); toast(`City restored: ${plural(next.buildings.length, 'building')}.`, undo, 9000);
  }
  $('file').onchange = async e => { const f = e.target.files[0]; if (f) restore(await f.text()); e.target.value = ''; }; $('use-paste').onclick = () => restore($('paste').value);

  /* ---------- the passing of days ---------- */
  function tidy() { M.shiftExamples(state, today); const out = []; for (const b of state.buildings) { const from = B.progress(b), r = M.settle(b, today); if (r) out.push([b, r, from]); } return out; }
  function newDay() { today = M.keyOf(new Date()); const ev = tidy(); save(); dockSig = ''; refresh(); if (open === 'card') renderCard(); announce(ev); }
  function announce(ev) { const e = ev.find(q => q[1] === 'complete') || ev[0]; if (!e) return; setTimeout(() => { if (open) return; if (e[1] === 'complete') outcome(e[0], 'complete', e[2]); else { scene.play('fall', e[0]); toast(ev.length > 1 ? `${ev.length} sites have gone wild. You can renovate any time.` : `Gone wild: ${e[0].action}. You can renovate any time.`, null, 9000); } }, 1200); }
  setInterval(() => { if (M.keyOf(new Date()) !== today) newDay(); else ambience(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (M.keyOf(new Date()) !== today) newDay(); else ambience(); } });
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { state = M.parse(JSON.parse(e.newValue)); dockSig = ''; refresh(); if (open === 'card') renderCard(); } catch (x) { /* keep what we have */ } } });
  addEventListener('resize', () => { scene.resize(); insets(); if (!open) scene.frameCity(); if (open === 'card') paintCard(find(cardId)); if (open === 'sheet') { shownPlan = ''; previewDraft(); } });

  /* ---------- opening ---------- */
  const events = tidy(); save(); scene.resize(); refresh(); ambience(true); scene.frameCity(true); scene.zoom(.8); scene.step(0); scene.start(); setTimeout(() => { if (!open) scene.frameCity(); }, 60); announce(events);
  window.PactCity = { scene, get state() { return state; } };
})();
