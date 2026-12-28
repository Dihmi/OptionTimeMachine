'use strict';
const test = require('node:test'), assert = require('node:assert'), W = require('../js/world.js'), M = require('../js/model.js');

test('the weather follows its table, and a rainbow only rain, by day', () => {
  let s = W.advance(null, 1000, 7), n = 0;
  for (let i = 0; i < 20000; i++) { const p = s; s = W.advance(s, s.n + 1); assert.ok(W.NEXT[p.now][s.now] || (s.now === 'rain' && p.now === 'sunshower') || W.NEXT[p.now].sunshower, `${p.now} to ${s.now}`); if (s.now === 'sunshower') { n++; assert.ok(['rain', 'sunshower'].includes(p.now)); const part = s.n % 6; assert.ok(part >= 1 && part <= 4); } if (s.now === 'storm') assert.ok(['rain', 'clouds', 'storm'].includes(p.now)); }
  assert.ok(n > 500 && n < 1500);
});
test('a city that was closed catches up to the same sky', () => {
  const a = W.advance(null, 500, 42); let b = a; for (let i = 0; i < 90; i++) b = W.advance(b, b.n + 1); assert.deepEqual(W.advance(a, 590), b);
});
test('one undiscovered visitor at a time, and the found ones whenever they fit', () => {
  const q = { w: 'clear', before: 'rain', t: 'night', moon: true, landmark: true }, seen = new Set();
  for (let n = 0; n < 3000; n++) { const sky = { seed: 9, n, now: 'clear', before: 'rain', snow: -99 }, out = W.visitors(sky, {}, q); assert.ok(out.length <= 1); for (const o of out) { assert.ok(o.hidden); seen.add(o.id); } const later = W.visitors(sky, { comet: '2030-01-01' }, q); assert.ok(later.some(o => o.id === 'comet' && !o.hidden)); assert.ok(later.filter(o => o.hidden).length <= 1); }
  assert.deepEqual([...seen].sort(), ['comet', 'moonrabbit']);
});
test('every visitor can be reached with the light button', () => {
  for (const c of W.CREATURES) assert.ok(W.WEATHER.some(w => W.TIMES.some(([t]) => c.test({ w: w.id, t, moon: true, landmark: true, before: 'rain' }))), c.id);
});
test('sky and finds survive a saved file, and nonsense does not', () => {
  const s = M.fresh('2030-01-01'); s.sky = W.advance(null, 100, 3); s.found = { kappa: '2030-01-02' };
  const back = M.parse(JSON.parse(JSON.stringify(s))); assert.deepEqual(back.sky, s.sky); assert.deepEqual(back.found, s.found);
  const bad = M.parse({ ...JSON.parse(JSON.stringify(s)), sky: { now: 'lava' }, found: { kappa: 'soon', wolf: '2030-01-02' } }); assert.equal(bad.sky, null); assert.deepEqual(bad.found, {});
  const old = JSON.parse(JSON.stringify(s)); delete old.sky; delete old.found; assert.deepEqual(M.parse(old).found, {});
  assert.equal(M.setting({ settings: M.cleanSettings({ citizen: 'wolf' }) }, 'citizen'), 'gardener');
});
