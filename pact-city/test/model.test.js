const test = require('node:test'), assert = require('node:assert/strict');
const M = require('../js/model.js');
const make = (o = {}) => M.create({ action: 'row', minutes: 15, duration: 7, category: 'Health', ...o }, [], '2027-03-01');
const log = (b, s) => [...s].forEach((v, i) => v !== '.' && M.check(b, M.addDays('2027-03-01', i), v, '2099-01-01'));

test('dates survive daylight saving and leap days', () => {
  assert.equal(M.addDays('2028-02-28', 2), '2028-03-01');
  assert.equal(M.daysBetween('2027-03-01', '2027-04-01'), 31);
});
test('a strong majority finishes the building on its last day', () => {
  const b = make(); log(b, 'yynyyn'); assert.equal(M.settle(b, '2027-03-06'), null);
  log(b, 'yynyyny'); assert.equal(M.settle(b, '2027-03-07'), 'complete');
});
test('too few days leaves a ruin, after a day of grace for blanks', () => {
  const b = make(); log(b, 'yyy.y.y'); M.check(b, '2027-03-07', null, '2099-01-01');
  assert.equal(M.settle(b, '2027-03-08'), null);
  assert.equal(M.settle(b, '2027-03-09'), 'ruin');
  assert.equal(M.current(b).reason, 'short');
});
test('rest days never lapse a site, silence does, and it can be reopened', () => {
  const b = make({ duration: 30 }); log(b, 'ynnnnnnnnnn');
  assert.equal(M.settle(b, '2027-03-12'), null);
  assert.equal(M.settle(b, '2027-03-19'), null);
  assert.equal(M.settle(b, '2027-03-20'), 'ruin');
  assert.ok(M.canReopen(b, '2027-03-20')); M.reopen(b, '2027-03-20');
  assert.equal(M.settle(b, '2027-03-20'), null);
});
test('renovation keeps the first chapter and the plot', () => {
  const b = make(), plot = b.plot.join(); log(b, 'yy'); M.abandon(b, '2027-03-03'); M.renovate(b, '2027-04-01');
  assert.equal(b.attempts.length, 2); assert.equal(b.plot.join(), plot); assert.equal(M.totalKept(b), 2); assert.equal(M.kept(b), 0);
});
test('days outside the term, or in the future, cannot be recorded', () => {
  const b = make();
  assert.equal(M.check(b, '2027-02-28', 'y', '2027-03-02'), false);
  assert.equal(M.check(b, '2027-03-03', 'y', '2027-03-02'), false);
});
test('size follows commitment', () => {
  const s = (duration, minutes) => M.sizeScore({ duration, minutes });
  assert.ok(s(7, 10) < .15); assert.ok(s(30, 30) > .5 && s(30, 30) < .75); assert.equal(s(90, 60), 1);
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
