/* PACiTy: data model. Pure logic, no DOM. A building is a PACT; each try at it is an "attempt". */
(function (root) {
  'use strict';

  const World = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.World;
  const DURATIONS = [7, 14, 30, 60, 90];
  const CATEGORIES = ['Health', 'Learning', 'Work', 'Creative', 'Relationships', 'Other'];
  const VERSION = 3;

  /* ---- what a PACT asks for. rhythm: how often. each: how much every time, or null ---- */
  const UNITS = [['minutes', 'minute', 15, 5], ['hours', 'hour', 1, .5], ['pages', 'page', 20, 5], ['words', 'word', 300, 50], ['km', 'km', 3, 1], ['reps', 'rep', 20, 5]]; // id, singular, first value, step
  const MOST = { day: 12, week: 6 }, DAILY = { per: 'day', times: 1 };
  const cleanRhythm = r => (r && Object.hasOwn(MOST, r.per) && Number.isInteger(r.times) && r.times >= 1 && r.times <= MOST[r.per] ? { per: r.per, times: r.times } : { ...DAILY });
  const cleanEach = e => { const n = e && Math.round(e.amount * 10) / 10; return e && UNITS.some(u => u[0] === e.unit) && n > 0 && n <= 99999 ? { amount: n, unit: e.unit } : null; };
  const rhythm = b => b.rhythm || DAILY, weekly = b => rhythm(b).per === 'week';
  const rhythmText = ({ per, times }) => (per === 'day' && times === 1 ? 'every day' : `${times === 1 ? 'once' : times === 2 ? 'twice' : times + ' times'} a ${per}`);
  const eachText = e => (e ? `${e.amount.toLocaleString('en')} ${e.amount === 1 ? UNITS.find(u => u[0] === e.unit)[1] : e.unit}` : '');
  const minutesOf = b => (b.each ? { minutes: 1, hours: 60 }[b.each.unit] * b.each.amount || 0 : 0) * (weekly(b) ? 1 : rhythm(b).times); // time on a day that is done

  /* ---- settings: the one list. An entry here gets its control in the panel, its default, its saving and its check on import.
     To act on a value, add a function under the same id to APPLY in ui.js. ---- */
  const TABS = [['city', 'Your city'], ['display', 'Display'], ['safe', 'Keep it safe'], ['try', 'Try it out']];
  const SETTINGS = [
    { id: 'name', tab: 'city', type: 'text', label: 'City name', help: 'Shown at the top left. Leave it empty to show PACiTy.', max: 28, value: '' },
    { id: 'labels', tab: 'display', type: 'choice', label: 'Labels on buildings', help: 'With the first option, click the city or double tap it to bring the labels back.', options: [['fade', 'Vanish after 10 seconds'], ['on', 'Always on'], ['off', 'Always off']], value: 'fade' },
    { id: 'citizen', tab: 'city', type: 'person', label: 'Your citizen', options: World.PEOPLE, value: 'gardener' },
    { id: 'trySky', tab: 'try', type: 'choice', label: 'Weather', help: 'A test, for now. Pick a weather to see it at once.', value: 'auto', options: [['auto', 'As it comes, every four hours'], ...World.WEATHER.map(w => [w.id, w.name])] },
    { id: 'tryAll', tab: 'try', type: 'choice', label: 'Visitors', help: 'Finds made while you test are not kept.', value: 'auto', options: [['auto', 'As they come'], ['hiding', 'All that suit the weather and time, still hiding'], ['found', 'The same, already found']] },
  ];
  const tidyText = (v, max) => [...String(v).replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim()].slice(0, max).join('').trim();
  function cleanSettings(o) { // keeps known settings with valid values that differ from the default
    const out = {};
    for (const s of SETTINGS) { let v = o && typeof o === 'object' && Object.hasOwn(o, s.id) ? o[s.id] : s.value; if (s.type === 'text') v = typeof v === 'string' ? tidyText(v, s.max) : s.value; else if (!s.options.some(q => q[0] === v)) v = s.value; if (v !== s.value) out[s.id] = v; }
    return out;
  }
  const setting = (state, id) => state.settings?.[id] ?? SETTINGS.find(s => s.id === id).value;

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
  const count = (a, v) => Object.values(a.checks).filter(x => x === v).length;
  const kept = (b, a = current(b)) => count(a, 'y');
  const rested = (b, a = current(b)) => count(a, 'n');
  /* Weeks of a weekly PACT run from its first day. A last, shorter week asks for its share. A week is over once all its days have
     an answer; whatever it then lacks was missed. Days beyond the number asked for are welcome, but earn nothing. */
  function weeks(b, a = current(b)) {
    const out = []; for (let i = 0; i < b.duration; i += 7) { const days = Math.min(7, b.duration - i), w = { from: i, days, ask: Math.round(rhythm(b).times * days / 7), done: 0, open: 0 }; for (let j = i; j < i + days; j++) { const v = a.checks[addDays(a.start, j)]; if (v === 'y') w.done++; else if (!v) w.open++; } out.push(w); }
    return out;
  }
  const missed = (b, a = current(b)) => (weekly(b) ? weeks(b, a).reduce((s, w) => s + (w.open ? 0 : Math.max(0, w.ask - w.done)), 0) : count(a, 'm'));
  const goal = b => (weekly(b) ? weeks(b, { start: '2027-01-01', checks: {} }).reduce((s, w) => s + w.ask, 0) : b.duration); // the best score there is

  /* ---- the score: done +1, rest 0, missed -1. Its best value is the number of days asked for, whatever the amount each time ---- */
  const score = (b, a = current(b)) => (weekly(b) ? weeks(b, a).reduce((s, w) => s + Math.min(w.done, w.ask), 0) : kept(b, a)) - missed(b, a);
  const best = (b, a = current(b)) => (weekly(b) ? weeks(b, a).reduce((s, w) => { const n = Math.min(w.ask, w.done + w.open); return s + n - (w.ask - n); }, 0) : score(b, a) + b.duration - Object.keys(a.checks).length); // still within reach
  const rating = (b, a = current(b)) => score(b, a) / goal(b); // -1 to 1
  const LOOKS = [['landmark', 'Landmark', .9], ['handsome', 'Handsome', .5], ['modest', 'Modest', 1e-9], ['overgrown', 'Overgrown', -.5 + 1e-9], ['abandoned', 'Abandoned', -9]];
  const lookAt = r => { const [id, name] = LOOKS.find(l => r >= l[2]); return { id, name }; };
  const look = (b, a = current(b)) => lookAt(rating(b, a));
  const outcomeOf = (b, a = current(b)) => (score(b, a) > 0 ? 'complete' : 'ruin');
  /* Floors a perfect run would build, and the fewest a design can stand on. */
  const FULL = { 7: 3, 14: 7, 30: 11, 60: 18, 90: 24 };
  const band = d => (d <= 7 ? 0 : d <= 30 ? 1 : 2);
  const fullFloors = b => FULL[b.duration];
  const floors = (b, a = current(b)) => Math.max([2, 4, 8][band(b.duration)], Math.round(fullFloors(b) * Math.max(0, rating(b, a))));
  const totalKept = b => b.attempts.reduce((s, a) => s + count(a, 'y'), 0);
  const dayNumber = (b, today) => Math.max(1, Math.min(b.duration, daysBetween(current(b).start, today) + 1));
  /* Where a day or week that asks for more than one stands: { done, of, per }, or null for a plain daily PACT. */
  function tally(b, today) {
    const a = current(b), r = rhythm(b); if (today < a.start || today > endOf(b)) return null;
    if (weekly(b)) { const w = weeks(b)[Math.floor(daysBetween(a.start, today) / 7)]; return { done: w.done, of: w.ask, per: 'week' }; }
    return r.times > 1 ? { done: a.checks[today] === 'y' ? r.times : a.tally?.[today] || 0, of: r.times, per: 'day' } : null;
  }
  const weekMet = (b, today) => { const w = weekly(b) && tally(b, today); return !!w && w.done >= w.of; };
  const isPending = (b, today) => {
    const a = current(b);
    return a.status === 'building' && today >= a.start && today <= endOf(b) && !a.checks[today] && !weekMet(b, today);
  };

  const fillBlanks = (a, from, to, v) => { for (let k = from; k < to; k = addDays(k, 1)) if (!a.checks[k]) a.checks[k] = v; };

  /* A day that passes unanswered becomes a missed day (rest, in a weekly PACT), which can still be corrected. When the term is over, the score
     decides what stands: closed at once if the last day is answered on the day, otherwise after one day for corrections. */
  function settle(b, today) {
    const a = current(b), end = endOf(b);
    if (a.status !== 'building') return null;
    fillBlanks(a, a.start, today > end ? addDays(end, 1) : today, weekly(b) ? 'n' : 'm');
    if (!(today === end && a.checks[end]) && today <= addDays(end, 1)) return null;
    a.status = outcomeOf(b); a.ended = end; return a.status;
  }

  /* ---- mutations ---- */
  /* Answers can change until the term is over and for one day after, even if the last day has already closed the building. */
  const canCorrect = (b, today) => { const a = current(b); return a.status === 'building' || (!a.reason && a.ended === endOf(b) && today <= addDays(endOf(b), 1)); };
  const answersToday = (b, today) => canCorrect(b, today) && today >= current(b).start && today <= endOf(b);
  function check(b, day, value, today) {
    const a = current(b);
    if (!canCorrect(b, today) || day < a.start || day > endOf(b) || day > today) return false;
    if (value) a.checks[day] = value; else delete a.checks[day];
    if (a.tally) { delete a.tally[day]; if (!Object.keys(a.tally).length) delete a.tally; }
    if (a.status !== 'building') a.status = outcomeOf(b);
    return true;
  }
  /* One of several times today. The day is done with the last of them. */
  function tick(b, today) {
    const q = tally(b, today); if (!q || q.per !== 'day' || q.done + 1 >= q.of || current(b).status !== 'building') return check(b, today, 'y', today);
    if (!check(b, today, null, today)) return false; const a = current(b); a.tally = { ...a.tally, [today]: q.done + 1 }; return true;
  }
  function abandon(b, today) { const a = current(b); if (a.status === 'building') Object.assign(a, { status: outcomeOf(b), ended: today, reason: 'abandoned' }); }
  const canReopen = (b, today) => { const a = current(b); return a.status !== 'building' && a.reason && a.reason !== 'short' && today <= endOf(b); };
  function reopen(b, today) { if (canReopen(b, today)) { const a = current(b); fillBlanks(a, a.ended, today, 'n'); a.status = 'building'; a.ended = null; delete a.reason; a.reopened = today; } } // the pause counts as rest
  function renovate(b, today) { if (current(b).status === 'ruin') b.attempts.push(newAttempt(today)); }
  const newAttempt = start => ({ start, checks: {}, status: 'building', ended: null });

  /* ---- plots: the oldest quarter fills from the centre, then one district at a time ---- */
  const DISTRICTS = [
    ['Old Quarter'],
    ['Lantern Side', 'Maple Hill', 'Harbour Gate', 'Plum Orchard'],
    ['Crane Meadow', 'Copper Roofs', 'Bamboo Row', 'Moon Bridge'],
    ['Upper Terraces', 'Paper Street', 'Stillwater', 'West Pines'],
  ];
  const ring = (i, j) => Math.max(Math.abs(i), Math.abs(j));
  const zone = r => (r <= 1 ? 0 : Math.floor(r / 2));           // rings 0-1, 2-3, 4-5, 6-7 ...
  const sector = (i, j) => (j < 0 && -j >= Math.abs(i) ? 0 : i > 0 && i >= Math.abs(j) ? 1 : j > 0 && j >= Math.abs(i) ? 2 : 3);
  function districtOf([i, j]) {
    const b = zone(ring(i, j));
    if (!b) return { id: '0', name: DISTRICTS[0][0] };
    const s = sector(i, j), names = DISTRICTS[Math.min(b, 3)];
    return { id: `${b}-${s}`, name: names[s] + (b > 3 ? ` ${b - 1}` : '') };
  }
  const CORE = [[0, 0], [-1, 0], [0, -1], [1, -1], [-1, 1], [1, 0], [0, 1], [-1, -1], [1, 1]];
  const order = (() => {
    const rest = [];
    for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) if (ring(i, j) > 1) rest.push([i, j]);
    rest.sort((p, q) => zone(ring(...p)) - zone(ring(...q)) || sector(...p) - sector(...q)
      || Math.hypot(...p) - Math.hypot(...q) || p[0] - q[0] || p[1] - q[1]);
    return CORE.concat(rest);
  })();
  const nextPlot = list => { const used = new Set(list.map(b => b.plot.join())); return order.find(p => !used.has(p.join())).slice(); };

  function create({ action, rhythm, each, duration, category, plot }, list, today) {
    return {
      id: 'b' + Math.random().toString(36).slice(2, 10) + list.length,
      action: cleanAction(action), rhythm: cleanRhythm(rhythm), each: cleanEach(each), duration, category,
      seed: Math.floor(Math.random() * 1e9),
      plot: plot && !list.some(b => b.plot.join() === plot.join()) ? plot.slice() : nextPlot(list),
      attempts: [newAttempt(today)],
    };
  }
  const cleanAction = s => String(s).replace(/\s+/g, ' ').trim().replace(/^i will\s+/i, '').replace(/[.\s]+$/, '').slice(0, 90);

  /* ---- example buildings ---- */
  function examples(today) {
    const fill = (start, n, no, miss = []) => { const c = {}; for (let i = 0; i < n; i++) c[addDays(start, i)] = miss.includes(i) ? 'm' : no.includes(i) ? 'n' : 'y'; return c; };
    const s1 = addDays(today, -52), s2 = addDays(today, -38), s3 = addDays(today, -74);
    return [
      { id: 'ex-library', example: true, action: 'read 20 pages before bed', rhythm: { ...DAILY }, each: { amount: 20, unit: 'pages' }, duration: 30, category: 'Learning', seed: 11, plot: [0, 0],
        attempts: [{ start: s1, checks: fill(s1, 30, [6, 14, 25]), status: 'complete', ended: addDays(s1, 29) }] },
      { id: 'ex-tower', example: true, action: 'write one page of the business plan', rhythm: { ...DAILY }, each: { amount: 45, unit: 'minutes' }, duration: 60, category: 'Work', seed: 4, plot: [0, -1],
        attempts: [{ start: s2, checks: fill(s2, 38, [4, 11, 19, 33], [20]), status: 'building', ended: null }] },
      { id: 'ex-ruin', example: true, action: 'sketch something on the tram', rhythm: { ...DAILY }, each: { amount: 20, unit: 'minutes' }, duration: 30, category: 'Creative', seed: 8, plot: [-1, 0],
        attempts: [{ start: s3, checks: fill(s3, 30, [3, 8], [2, 5, 6, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]), status: 'ruin', ended: addDays(s3, 29) }] },
    ];
  }
  /* Examples stay "today-relative" so the demo site never quietly lapses. */
  function shiftExamples(state, today) {
    const n = daysBetween(state.examplesDay || today, today);
    if (n) for (const b of state.buildings) if (b.example) for (const a of b.attempts) {
      a.start = addDays(a.start, n);
      if (a.ended) a.ended = addDays(a.ended, n);
      if (a.reopened) a.reopened = addDays(a.reopened, n);
      a.checks = Object.fromEntries(Object.entries(a.checks).map(([k, v]) => [addDays(k, n), v])); delete a.tally;
    }
    // a site whose day was recorded yesterday would now have today filled in: leave today open
    if (n > 0) for (const b of state.buildings) if (b.example && current(b).status === 'building') delete current(b).checks[today];
    state.examplesDay = today;
  }

  const fresh = today => ({ app: 'pact-city', version: VERSION, buildings: examples(today), examplesDay: today, lastCensus: today, settings: {}, sky: null, found: {} });

  /* Cities saved before scoring. Finished buildings keep their blanks as rest, so nothing already earned is marked down. */
  function upgrade(b) {
    const a = current(b); if (a.status === 'building') return;
    if (a.status === 'ruin') fillBlanks(a, a.start, a.ended < endOf(b) ? a.ended : addDays(endOf(b), 1), 'm');
    a.status = outcomeOf(b);
  }

  /* ---- import: accept only what we recognise ---- */
  function parse(data) {
    if (!data || typeof data !== 'object' || data.app !== 'pact-city' || !Array.isArray(data.buildings)) throw new Error('This does not look like a PACiTy file.');
    if (data.version > VERSION) throw new Error('This city was saved by a newer version of PACiTy.');
    const ids = new Set(), plots = new Set(), out = [];
    data.buildings.forEach((b, n) => {
      const bad = why => { throw new Error(`Building ${n + 1} could not be read: ${why}.`); };
      if (!b || typeof b !== 'object') bad('it is empty');
      const action = cleanAction(b.action || '');
      if (!action) bad('it has no action');
      if (!DURATIONS.includes(b.duration)) bad('its duration is unknown');
      if (!CATEGORIES.includes(b.category)) bad('its category is unknown');
      const each = cleanEach(b.each === undefined ? { amount: b.minutes, unit: 'minutes' } : b.each), rhythm = cleanRhythm(b.rhythm); // files before version 3 have daily minutes
      if (!Array.isArray(b.attempts) || !b.attempts.length) bad('it has no dates');
      const attempts = b.attempts.map((a, i) => {
        if (!a || !isKey(a.start) || !['building', 'complete', 'ruin'].includes(a.status)) bad('its dates are damaged');
        if (a.status !== 'building' && !isKey(a.ended)) bad('its end date is missing');
        if (i < b.attempts.length - 1 && a.status === 'building') bad('its history is out of order');
        const end = addDays(a.start, b.duration - 1), checks = {};
        for (const [k, v] of Object.entries(a.checks || {})) if (isKey(k) && k >= a.start && k <= end && (v === 'y' || v === 'n' || v === 'm')) checks[k] = v;
        const o = { start: a.start, checks, status: a.status, ended: a.status === 'building' ? null : a.ended };
        if (['lapsed', 'abandoned', 'short'].includes(a.reason)) o.reason = a.reason;
        if (isKey(a.reopened)) o.reopened = a.reopened;
        const t = Object.entries(a.tally || {}).filter(([k, v]) => rhythm.per === 'day' && isKey(k) && k >= a.start && k <= end && checks[k] !== 'y' && Number.isInteger(v) && v > 0 && v < rhythm.times); if (t.length) o.tally = Object.fromEntries(t);
        return o;
      });
      let plot = Array.isArray(b.plot) && b.plot.length === 2 && b.plot.every(v => Number.isInteger(v) && Math.abs(v) <= 11) ? b.plot.slice() : null;
      if (!plot || plots.has(plot.join())) plot = null;
      else plots.add(plot.join());
      let id = typeof b.id === 'string' && /^[\w-]{1,40}$/.test(b.id) && !ids.has(b.id) ? b.id : 'i' + n + '-' + Math.random().toString(36).slice(2, 8);
      ids.add(id);
      const o = { id, action, rhythm, each, duration: b.duration, category: b.category, seed: Number.isFinite(b.seed) ? Math.abs(Math.floor(b.seed)) : n, plot, attempts };
      if (b.example === true) o.example = true;
      out.push(o);
    });
    for (const b of out) if (!b.plot) b.plot = nextPlot(out.filter(o => o.plot));
    if (!(data.version >= 2)) out.forEach(upgrade);
    return { app: 'pact-city', version: VERSION, buildings: out, examplesDay: isKey(data.examplesDay) ? data.examplesDay : null, lastCensus: isKey(data.lastCensus) ? data.lastCensus : null, settings: cleanSettings(data.settings), sky: World.cleanSky(data.sky), found: World.cleanFound(data.found) };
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
  function guessEach(text) {
    if (/\bhalf an? hour/i.test(text)) return { amount: 30, unit: 'minutes' };
    const m = /(\d+(?:\.\d+)?|\ban?|\bone)\s*-?\s*(minutes?|mins?|hours?|hrs?|pages?|words?|km|kilomet(?:er|re)s?|reps?|push-?ups?|squats?|sit-?ups?)\b/i.exec(text); if (!m) return null;
    const w = m[2].toLowerCase(), unit = /^min/.test(w) ? 'minutes' : /^h/.test(w) ? 'hours' : /^page/.test(w) ? 'pages' : /^word/.test(w) ? 'words' : /^k/.test(w) ? 'km' : 'reps';
    return cleanEach({ amount: parseFloat(m[1]) || 1, unit });
  }
  function guessRhythm(text) {
    const m = /\b(once|twice|(\d+|two|three|four|five|six)\s*(?:times|x))\s*(?:a|per|each|every)\s*(day|week)\b/i.exec(text); if (!m) return /\bevery ?day\b|\bdaily\b/i.test(text) ? { ...DAILY } : null;
    const w = (m[2] || m[1]).toLowerCase(), times = +w || { once: 1, twice: 2, two: 2, three: 3, four: 4, five: 5, six: 6 }[w], per = m[3].toLowerCase();
    return per === 'week' && times === 7 ? { ...DAILY } : times <= MOST[per] ? { per, times } : null;
  }
  /* The amount and rhythm of a PACT, leaving out what its action already says. */
  function unsaid(b) {
    const { action, each } = b, r = rhythm(b), g = guessRhythm(action), e = guessEach(action), n = each && new RegExp(`(^|[^\\d.])${String(each.amount).replace('.', '\\.')}(?![\\d.])`).test(action);
    return [each && !n && !(e && e.amount === each.amount && e.unit === each.unit) && eachText(each), !(g && g.per === r.per && g.times === r.times) && rhythmText(r)].filter(Boolean);
  }
  const sentence = (b, term = true) => `I will ${[b.action, ...unsaid(b)].join(', ')}${term ? ` for ${b.duration} days` : ''}.`;

  /* ---- the almanac ---- */
  function census(list) {
    const c = { complete: 0, building: 0, ruin: 0, kept: 0, minutes: 0, renovated: 0, byCategory: {}, weekday: [0, 0, 0, 0, 0, 0, 0], districts: [] };
    const d = new Map();
    for (const b of list) {
      const st = current(b).status, k = totalKept(b);
      c[st]++; c.kept += k; c.minutes += k * minutesOf(b);
      if (st === 'complete' && b.attempts.length > 1) c.renovated++;
      c.byCategory[b.category] = (c.byCategory[b.category] || 0) + k;
      for (const a of b.attempts) for (const [day, v] of Object.entries(a.checks)) if (v === 'y') c.weekday[(toDate(day).getDay() + 6) % 7]++;
      const q = districtOf(b.plot);
      if (!d.has(q.id)) d.set(q.id, { name: q.name, complete: 0, building: 0, ruin: 0 });
      d.get(q.id)[st]++;
    }
    c.districts = [...d.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(e => e[1]);
    return c;
  }

  const api = { DURATIONS, CATEGORIES, VERSION, keyOf, toDate, addDays, daysBetween, current, endOf, kept, rested, missed, score, best, goal, rating, weekly, weeks, tally, tick, rhythm, rhythmText, eachText, UNITS, MOST, cleanRhythm, cleanEach, LOOKS, look, lookAt, band, fullFloors, floors, totalKept, dayNumber,
    isPending, canCorrect, answersToday, settle, check, abandon, canReopen, reopen, renovate, districtOf, nextPlot, create, cleanAction, examples,
    shiftExamples, fresh, parse, TABS, SETTINGS, cleanSettings, setting, guessCategory, guessEach, guessRhythm, sentence, unsaid, census };
  root.Model = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
