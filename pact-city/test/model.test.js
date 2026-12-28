const test = require('node:test'), assert = require('node:assert/strict');
const M = require('../js/model.js');
const make = (o = {}) => M.create({ action: 'row', minutes: 15, duration: 7, category: 'Health', ...o }, [], '2027-03-01');
const log = (b, s) => [...s].forEach((v, i) => v !== '.' && M.check(b, M.addDays('2027-03-01', i), v, '2099-01-01'));

test('dates survive daylight saving and leap days', () => {
  assert.equal(M.addDays('2028-02-28', 2), '2028-03-01');
  assert.equal(M.daysBetween('2027-03-01', '2027-04-01'), 31);
});
test('done adds a point, rest adds none, missed takes one away', () => {
  const b = make(); log(b, 'yynmyym');
  assert.equal(M.score(b), 2); assert.equal(M.kept(b), 4); assert.equal(M.rested(b), 1); assert.equal(M.missed(b), 2);
  const c = make({ minutes: 90 }); log(c, 'yynmyym'); assert.equal(M.score(c), 2); assert.equal(M.floors(c), M.floors(b)); // minutes never matter
});
test('the score picks one of five looks', () => {
  const at = s => { const b = make({ duration: 30 }); log(b, s); return M.look(b).id; };
  assert.equal(at('y'.repeat(30)), 'landmark'); assert.equal(at('y'.repeat(27) + 'nnn'), 'landmark'); assert.equal(at('y'.repeat(26) + 'nnnn'), 'handsome');
  assert.equal(at('y'.repeat(15) + 'n'.repeat(15)), 'handsome'); assert.equal(at('y' + 'n'.repeat(29)), 'modest'); assert.equal(at('n'.repeat(30)), 'overgrown');
  assert.equal(at('m'.repeat(14)), 'overgrown'); assert.equal(at('m'.repeat(15)), 'abandoned'); assert.equal(at('m'.repeat(30)), 'abandoned');
});
test('floors follow the score and never fall below what the design needs', () => {
  const f = (duration, s) => { const b = make({ duration }); log(b, s); return M.floors(b); };
  assert.deepEqual(M.DURATIONS.map(d => f(d, 'y'.repeat(d))), [3, 7, 11, 18, 24]);
  assert.equal(f(90, 'y'.repeat(60) + 'm'.repeat(15) + 'n'.repeat(15)), 12); assert.equal(f(90, 'm'.repeat(90)), 8); assert.equal(f(7, 'm'.repeat(7)), 2);
});
test('answering the last day closes the term, above zero stands and the rest grows wild', () => {
  const b = make(); log(b, 'yynyyn'); assert.equal(M.settle(b, '2027-03-06'), null);
  log(b, 'yynyyny'); assert.equal(M.settle(b, '2027-03-07'), 'complete');
  const c = make(); log(c, 'ymnmynn'); assert.equal(M.settle(c, '2027-03-07'), 'ruin');
});
test('the answer that closed a building can still be changed for a day', () => {
  const b = make(); log(b, 'ymmyyny'); assert.equal(M.settle(b, '2027-03-07'), 'complete'); assert.ok(M.answersToday(b, '2027-03-07'));
  assert.ok(M.check(b, '2027-03-07', 'm', '2027-03-07')); assert.equal(M.score(b), 0); assert.equal(M.current(b).status, 'ruin');
  assert.ok(M.check(b, '2027-03-07', 'y', '2027-03-08')); assert.equal(M.current(b).status, 'complete');
  assert.ok(!M.check(b, '2027-03-07', 'm', '2027-03-09')); assert.ok(!M.canCorrect(b, '2027-03-09'));
});

test('unanswered days become missed, can be corrected, and get one day after the end', () => {
  const b = make(); log(b, 'yyy.y'); assert.equal(M.settle(b, '2027-03-06'), null);
  assert.equal(M.current(b).checks['2027-03-04'], 'm'); assert.ok(M.isPending(b, '2027-03-06')); assert.equal(M.score(b), 3);
  assert.ok(M.check(b, '2027-03-04', 'y', '2027-03-06')); assert.equal(M.score(b), 5);
  assert.equal(M.settle(b, '2027-03-08'), null); assert.equal(M.score(b), 3);
  assert.ok(M.check(b, '2027-03-07', 'y', '2027-03-08')); assert.equal(M.settle(b, '2027-03-09'), 'complete'); assert.equal(M.score(b), 5);
});
test('letting go keeps what was earned, and the pause counts as rest on reopening', () => {
  const b = make({ duration: 30 }); log(b, 'yyyyyy'); M.abandon(b, '2027-03-07');
  assert.equal(M.current(b).status, 'complete'); assert.equal(M.look(b).id, 'modest');
  assert.ok(M.canReopen(b, '2027-03-12')); M.reopen(b, '2027-03-12'); M.settle(b, '2027-03-12');
  assert.equal(M.score(b), 6); assert.equal(M.rested(b), 5); assert.ok(M.isPending(b, '2027-03-12'));
});
test('cities saved before scoring are carried over without marking down finished buildings', () => {
  const old = (s, status, ended, reason) => { const b = make(); log(b, s); Object.assign(M.current(b), { status, ended }, reason && { reason }); return b; };
  const load = b => M.parse({ app: 'pact-city', version: 1, buildings: [b] }).buildings[0];
  const a = load(old('yyyyy..', 'complete', '2027-03-07')); assert.equal(M.score(a), 5); assert.equal(M.current(a).status, 'complete');
  const c = load(old('y......', 'ruin', '2027-03-05', 'lapsed')); assert.equal(M.score(c), -2); assert.equal(M.current(c).status, 'ruin');
  const d = load(old('yyyy.nn', 'ruin', '2027-03-07', 'short')); assert.equal(M.score(d), 3); assert.equal(M.current(d).status, 'complete');
});
test('renovation keeps the first chapter and the plot', () => {
  const b = make(), plot = b.plot.join(); log(b, 'ymmy'); M.abandon(b, '2027-03-05'); assert.equal(M.current(b).status, 'ruin'); M.renovate(b, '2027-04-01');
  assert.equal(b.attempts.length, 2); assert.equal(b.plot.join(), plot); assert.equal(M.totalKept(b), 2); assert.equal(M.kept(b), 0);
});
test('days outside the term, or in the future, cannot be recorded', () => {
  const b = make();
  assert.equal(M.check(b, '2027-02-28', 'y', '2027-03-02'), false);
  assert.equal(M.check(b, '2027-03-03', 'y', '2027-03-02'), false);
});
test('plots are unique and districts fill one at a time', () => {
  const list = []; for (let i = 0; i < 60; i++) list.push(M.create({ action: 'x', minutes: 5, duration: 7, category: 'Other' }, list, '2027-01-01'));
  assert.equal(new Set(list.map(b => b.plot.join())).size, 60);
  assert.equal(list[0].plot.join(), '0,0');
  const names = list.map(b => M.districtOf(b.plot).name);
  assert.equal(names.filter((n, i) => n !== names[i - 1]).length, new Set(names).size);
});
test('export and import round-trip; damaged files are refused', () => {
  const s = M.fresh('2027-03-01'); s.buildings.push(make({ plot: [1, 0] }));
  assert.deepEqual(M.parse(JSON.parse(JSON.stringify(s))).buildings, s.buildings);
  for (const bad of [null, [], {}, { app: 'pact-city', buildings: [{}] }, { app: 'pact-city', buildings: [{ ...make(), duration: 8 }] }]) assert.throws(() => M.parse(bad));
});
test('examples move with the calendar and always leave today open', () => {
  const s = M.fresh('2027-03-01'), t = s.buildings[1]; M.check(t, '2027-03-01', 'y', '2027-03-01');
  M.shiftExamples(s, '2027-05-01');
  assert.ok(M.isPending(t, '2027-05-01')); assert.equal(M.settle(t, '2027-05-01'), null);
});
test('the sheet understands what you typed', () => {
  assert.equal(M.guessCategory('row for 15 minutes'), 'Health'); assert.equal(M.guessMinutes('row for 15 minutes'), 15);
  assert.equal(M.guessMinutes('write for an hour'), 60); assert.equal(M.guessMinutes('read half an hour'), 30); assert.equal(M.guessCategory('zzz'), null);
});

test('settings: defaults, valid values only, and they travel with the city', () => {
  const st = M.fresh('2027-03-01'); assert.equal(M.setting(st, 'labels'), 'fade'); assert.equal(M.setting(st, 'name'), '');
  st.settings = { labels: 'off', name: '  New \n Kyoto ', other: 1 }; const r = M.parse(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(r.settings, { labels: 'off', name: 'New Kyoto' });
  assert.deepEqual(M.cleanSettings({ labels: 'maybe', name: 7 }), {}); assert.equal([...M.cleanSettings({ name: 'x'.repeat(90) }).name].length, 28);
  delete st.settings; assert.equal(M.setting(M.parse(st), 'labels'), 'fade');
  for (const s of M.SETTINGS) assert.ok(M.TABS.some(t => t[0] === s.tab), s.id);
});
