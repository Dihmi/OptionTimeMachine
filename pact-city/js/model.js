/* PACT City: data model. Pure logic, no DOM. A building is a PACT; each try at it is an "attempt". */
(function (root) {
  'use strict';

  const DURATIONS = [7, 14, 30, 60, 90];
  const CATEGORIES = ['Health', 'Learning', 'Work', 'Creative', 'Relationships', 'Other'];
  const KEEP_RATIO = 0.7; // "a strong majority of days"
  const VERSION = 1;

  /* ---- dates: always the user's local calendar day, as YYYY-MM-DD ---- */
  const pad = n => String(n).padStart(2, '0');
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return keyOf(d); };
  const utc = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const isKey = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && keyOf(toDate(k)) === k;

  /* ---- derived facts ---- */
  const current = b => b.attempts[b.attempts.length - 1];
  const endOf = (b, a = current(b)) => addDays(a.start, b.duration - 1);
  const needed = b => Math.ceil(b.duration * KEEP_RATIO - 1e-9);
  const count = (a, v) => Object.values(a.checks).filter(x => x === v).length;
  const kept = (b, a = current(b)) => count(a, 'y');
  const rested = (b, a = current(b)) => count(a, 'n');
  const totalKept = b => b.attempts.reduce((s, a) => s + count(a, 'y'), 0);
  const dayNumber = (b, today) => Math.max(1, Math.min(b.duration, daysBetween(current(b).start, today) + 1));
  const lapseLimit = b => Math.max(4, Math.min(10, Math.round(b.duration / 4)));
  const isPending = (b, today) => {
    const a = current(b);
    return a.status === 'building' && today >= a.start && today <= endOf(b) && !a.checks[today];
  };

  /* Size is ambition: total minutes promised, on a log scale from a corner cafe (0) to a landmark (1). */
  const commitment = b => b.duration * b.minutes;
  const sizeScore = b => Math.max(0, Math.min(1, Math.log(commitment(b) / 50) / Math.log(5400 / 50)));

  /* Days since anything was recorded, not counting today. */
  function silence(b, today) {
    const a = current(b);
    let from = addDays(a.start, -1);
    for (const k of Object.keys(a.checks)) if (k > from) from = k;
    if (a.reopened && addDays(a.reopened, -1) > from) from = addDays(a.reopened, -1);
    return Math.max(0, daysBetween(from, today) - 1);
  }

  /* Decide whether a site is finished, has fallen quiet, or carries on. Returns the new status if it changed. */
  function settle(b, today) {
    const a = current(b);
    if (a.status !== 'building') return null;
    const end = endOf(b), enough = kept(b) >= needed(b);
    const recorded = Object.keys(a.checks).length;
    const close = (status, ended, reason) => { a.status = status; a.ended = ended; if (reason) a.reason = reason; return status; };
    if (enough && (a.checks[end] || today > end)) return close('complete', end);
    if (recorded >= b.duration) return close('ruin', end, 'short');
    if (today > addDays(end, 1)) return close('ruin', end, 'short'); // one day's grace to fill in blanks
    if (today <= end && silence(b, today) >= lapseLimit(b)) return close('ruin', today, 'lapsed');
    return null;
  }

  /* ---- mutations ---- */
  function check(b, day, value, today) {
    const a = current(b);
    if (a.status !== 'building' || day < a.start || day > endOf(b) || day > today) return false;
    if (value) a.checks[day] = value; else delete a.checks[day];
    return true;
  }
  function abandon(b, today) { const a = current(b); if (a.status === 'building') Object.assign(a, { status: 'ruin', ended: today, reason: 'abandoned' }); }
  const canReopen = (b, today) => { const a = current(b); return a.status === 'ruin' && a.reason !== 'short' && today <= endOf(b); };
  function reopen(b, today) { if (canReopen(b, today)) { const a = current(b); a.status = 'building'; a.ended = null; delete a.reason; a.reopened = today; } }
  function renovate(b, today) { if (current(b).status === 'ruin') b.attempts.push(newAttempt(today)); }
  const newAttempt = start => ({ start, checks: {}, status: 'building', ended: null });

  /* ---- plots: the oldest quarter fills from the centre, then one district at a time ---- */
  const DISTRICTS = [
    ['Old Quarter'],
    ['Rive Nord', 'Lantern Side', 'Harbour Gate', 'The Orchards'],
    ['Belle Vue', 'Copper Hill', 'Saint-Loup', 'Long Meadow'],
    ['Upper Terraces', 'Quai des Arts', 'Fairweather', 'West Lawns'],
  ];
  const ring = (i, j) => Math.max(Math.abs(i), Math.abs(j));
  const band = r => (r <= 1 ? 0 : Math.floor(r / 2));           // rings 0-1, 2-3, 4-5, 6-7 ...
  const sector = (i, j) => (j < 0 && -j >= Math.abs(i) ? 0 : i > 0 && i >= Math.abs(j) ? 1 : j > 0 && j >= Math.abs(i) ? 2 : 3);
  function districtOf([i, j]) {
    const b = band(ring(i, j));
    if (!b) return { id: '0', name: DISTRICTS[0][0] };
    const s = sector(i, j), names = DISTRICTS[Math.min(b, 3)];
    return { id: `${b}-${s}`, name: names[s] + (b > 3 ? ` ${b - 1}` : '') };
  }
  const CORE = [[0, 0], [-1, 0], [0, -1], [1, -1], [-1, 1], [1, 0], [0, 1], [-1, -1], [1, 1]];
  const order = (() => {
    const rest = [];
    for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) if (ring(i, j) > 1) rest.push([i, j]);
    rest.sort((p, q) => band(ring(...p)) - band(ring(...q)) || sector(...p) - sector(...q)
      || Math.hypot(...p) - Math.hypot(...q) || p[0] - q[0] || p[1] - q[1]);
    return CORE.concat(rest);
  })();
  const nextPlot = list => { const used = new Set(list.map(b => b.plot.join())); return order.find(p => !used.has(p.join())).slice(); };

  function create({ action, minutes, duration, category, plot }, list, today) {
    return {
      id: 'b' + Math.random().toString(36).slice(2, 10) + list.length,
      action: cleanAction(action), minutes, duration, category,
      seed: Math.floor(Math.random() * 1e9),
      plot: plot && !list.some(b => b.plot.join() === plot.join()) ? plot.slice() : nextPlot(list),
      attempts: [newAttempt(today)],
    };
  }
  const cleanAction = s => String(s).replace(/\s+/g, ' ').trim().replace(/^i will\s+/i, '').replace(/[.\s]+$/, '').slice(0, 90);

  /* ---- example buildings ---- */
  function examples(today) {
    const fill = (start, n, no) => { const c = {}; for (let i = 0; i < n; i++) c[addDays(start, i)] = no.includes(i) ? 'n' : 'y'; return c; };
    const s1 = addDays(today, -52), s2 = addDays(today, -38), s3 = addDays(today, -74);
    return [
      { id: 'ex-library', example: true, action: 'read 20 pages before bed', minutes: 30, duration: 30, category: 'Learning', seed: 11, plot: [0, 0],
        attempts: [{ start: s1, checks: fill(s1, 30, [6, 13, 14, 25]), status: 'complete', ended: addDays(s1, 29) }] },
      { id: 'ex-tower', example: true, action: 'write one page of the business plan', minutes: 45, duration: 60, category: 'Work', seed: 4, plot: [0, -1],
        attempts: [{ start: s2, checks: fill(s2, 38, [4, 11, 19, 20, 33]), status: 'building', ended: null }] },
      { id: 'ex-ruin', example: true, action: 'sketch something on the tram', minutes: 20, duration: 30, category: 'Creative', seed: 8, plot: [-1, 0],
        attempts: [{ start: s3, checks: fill(s3, 15, [3, 8, 11, 12, 14]), status: 'ruin', ended: addDays(s3, 22), reason: 'lapsed' }] },
    ];
  }
  /* Examples stay "today-relative" so the demo site never quietly lapses. */
  function shiftExamples(state, today) {
    const n = daysBetween(state.examplesDay || today, today);
    if (n) for (const b of state.buildings) if (b.example) for (const a of b.attempts) {
      a.start = addDays(a.start, n);
      if (a.ended) a.ended = addDays(a.ended, n);
      if (a.reopened) a.reopened = addDays(a.reopened, n);
      a.checks = Object.fromEntries(Object.entries(a.checks).map(([k, v]) => [addDays(k, n), v]));
    }
    // a site whose day was recorded yesterday would now have today filled in: leave today open
    if (n > 0) for (const b of state.buildings) if (b.example && current(b).status === 'building') delete current(b).checks[today];
    state.examplesDay = today;
  }

  const fresh = today => ({ app: 'pact-city', version: VERSION, buildings: examples(today), examplesDay: today, lastCensus: today });

  /* ---- import: accept only what we recognise ---- */
  function parse(data) {
    if (!data || typeof data !== 'object' || data.app !== 'pact-city' || !Array.isArray(data.buildings)) throw new Error('This does not look like a PACT City file.');
    if (data.version > VERSION) throw new Error('This city was saved by a newer version of PACT City.');
    const ids = new Set(), plots = new Set(), out = [];
    data.buildings.forEach((b, n) => {
      const bad = why => { throw new Error(`Building ${n + 1} could not be read: ${why}.`); };
      if (!b || typeof b !== 'object') bad('it is empty');
      const action = cleanAction(b.action || '');
      if (!action) bad('it has no action');
      if (!DURATIONS.includes(b.duration)) bad('its duration is unknown');
      if (!CATEGORIES.includes(b.category)) bad('its category is unknown');
      if (!(b.minutes >= 1 && b.minutes <= 600)) bad('its daily minutes are out of range');
      if (!Array.isArray(b.attempts) || !b.attempts.length) bad('it has no dates');
      const attempts = b.attempts.map((a, i) => {
        if (!a || !isKey(a.start) || !['building', 'complete', 'ruin'].includes(a.status)) bad('its dates are damaged');
        if (a.status !== 'building' && !isKey(a.ended)) bad('its end date is missing');
        if (i < b.attempts.length - 1 && a.status !== 'ruin') bad('its history is out of order');
        const end = addDays(a.start, b.duration - 1), checks = {};
        for (const [k, v] of Object.entries(a.checks || {})) if (isKey(k) && k >= a.start && k <= end && (v === 'y' || v === 'n')) checks[k] = v;
        const o = { start: a.start, checks, status: a.status, ended: a.status === 'building' ? null : a.ended };
        if (['lapsed', 'abandoned', 'short'].includes(a.reason)) o.reason = a.reason;
        if (isKey(a.reopened)) o.reopened = a.reopened;
        return o;
      });
      let plot = Array.isArray(b.plot) && b.plot.length === 2 && b.plot.every(v => Number.isInteger(v) && Math.abs(v) <= 11) ? b.plot.slice() : null;
      if (!plot || plots.has(plot.join())) plot = null;
      else plots.add(plot.join());
      let id = typeof b.id === 'string' && /^[\w-]{1,40}$/.test(b.id) && !ids.has(b.id) ? b.id : 'i' + n + '-' + Math.random().toString(36).slice(2, 8);
      ids.add(id);
      const o = { id, action, minutes: Math.round(b.minutes), duration: b.duration, category: b.category, seed: Number.isFinite(b.seed) ? Math.abs(Math.floor(b.seed)) : n, plot, attempts };
      if (b.example === true) o.example = true;
      out.push(o);
    });
    for (const b of out) if (!b.plot) b.plot = nextPlot(out.filter(o => o.plot));
    return { app: 'pact-city', version: VERSION, buildings: out, examplesDay: isKey(data.examplesDay) ? data.examplesDay : null, lastCensus: isKey(data.lastCensus) ? data.lastCensus : null };
  }

  /* ---- small helpers for the declaration sheet ---- */
  function guessCategory(text) {
    const t = text.toLowerCase();
    const has = words => new RegExp(`\\b(${words})`).test(t);
    if (has('call|text my|mum|mom|dad|friend|partner|family|kids|wife|husband|date night|letter to|thank|neighbo|sister|brother')) return 'Relationships';
    if (has('row|run|walk|swim|stretch|yoga|gym|lift|cycl|bike|meditat|sleep|water|push-?up|squat|exercise|breath|dance|hike|plank')) return 'Health';
    if (has('read|learn|study|language|spanish|french|italian|german|japanese|course|vocab|lecture|book|chess|practi[cs]e math')) return 'Learning';
    if (has('draw|paint|sketch|write|poem|music|piano|guitar|photo|compose|sing|knit|craft|sculpt|journal|film|cook')) return 'Creative';
    if (has('work|code|email|inbox|plan|business|client|portfolio|sales|ship|deep work|invoice|network|report|project')) return 'Work';
    return null;
  }
  function guessMinutes(text) {
    const h = /(\d+(?:\.\d+)?|an|one|half an?)\s*(?:hours?|hrs?)\b/i.exec(text), m = /(\d+)\s*-?\s*(?:minutes?|mins?|min)\b/i.exec(text);
    if (m) return Math.max(1, Math.min(180, +m[1]));
    if (h) return /half/i.test(h[1]) ? 30 : Math.max(1, Math.min(180, Math.round((parseFloat(h[1]) || 1) * 60)));
    return null;
  }

  /* ---- the almanac ---- */
  function census(list) {
    const c = { complete: 0, building: 0, ruin: 0, kept: 0, minutes: 0, renovated: 0, byCategory: {}, weekday: [0, 0, 0, 0, 0, 0, 0], districts: [] };
    const d = new Map();
    for (const b of list) {
      const st = current(b).status, k = totalKept(b);
      c[st]++; c.kept += k; c.minutes += k * b.minutes;
      if (st === 'complete' && b.attempts.length > 1) c.renovated++;
      c.byCategory[b.category] = (c.byCategory[b.category] || 0) + k * b.minutes;
      for (const a of b.attempts) for (const [day, v] of Object.entries(a.checks)) if (v === 'y') c.weekday[(toDate(day).getDay() + 6) % 7]++;
      const q = districtOf(b.plot);
      if (!d.has(q.id)) d.set(q.id, { name: q.name, complete: 0, building: 0, ruin: 0 });
      d.get(q.id)[st]++;
    }
    c.districts = [...d.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(e => e[1]);
    return c;
  }

  const api = { DURATIONS, CATEGORIES, VERSION, keyOf, toDate, addDays, daysBetween, current, endOf, needed, kept, rested, totalKept, dayNumber, lapseLimit,
    isPending, commitment, sizeScore, silence, settle, check, abandon, canReopen, reopen, renovate, districtOf, nextPlot, create, cleanAction, examples,
    shiftExamples, fresh, parse, guessCategory, guessMinutes, census };
  root.Model = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
