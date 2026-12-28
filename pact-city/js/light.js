/* PACiTy: light. Every colour in the city passes through an environment chosen by the hour. */
(function () {
  'use strict';
  const memo = new Map();
  function rgb(hex) {
    let c = memo.get(hex);
    if (!c) { const n = parseInt(hex.slice(1), 16); c = [n >> 16, (n >> 8) & 255, n & 255]; memo.set(hex, c); }
    return c;
  }
  const css = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixC = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  // sun: colour of direct light; amb: colour of the shade; kL/kR/kT: how much sun each face receives
  const KEYS = [
    { h: 0,    top: '#10183a', mid: '#28305f', low: '#54507f', seaF: '#3a4272', seaN: '#141d3f', sun: [.27, .30, .42], amb: [.33, .35, .50], kL: .5, kR: .1, kT: .45, sh: .20, len: .5, lit: .62, cloud: '#59608f', hill: '#2b3260', glass: '#33406e' },
    { h: 4.8,  top: '#1a2450', mid: '#4a4a7c', low: '#8f6f8f', seaF: '#6b6590', seaN: '#1f2b52', sun: [.26, .28, .42], amb: [.38, .40, .58], kL: .2, kR: .4, kT: .45, sh: .18, len: .6, lit: .5, cloud: '#7b7399', hill: '#454573', glass: '#465180' },
    { h: 6.6,  top: '#8aa4c6', mid: '#ecc4b4', low: '#fbdfc2', seaF: '#dcbfba', seaN: '#6f94a6', sun: [.56, .40, .30], amb: [.62, .59, .70], kL: .12, kR: 1, kT: .55, sh: .24, len: .95, lit: .22, cloud: '#fff0e2', hill: '#a99fb4', glass: '#a9b6c6' },
    { h: 9,    top: '#5f9dbd', mid: '#bddcdc', low: '#f6e7d4', seaF: '#aed3d2', seaN: '#5496a5', sun: [.44, .39, .29], amb: [.64, .67, .74], kL: .22, kR: 1, kT: .85, sh: .24, len: .6, lit: .04, cloud: '#fffaf0', hill: '#93b3b4', glass: '#8fb6c6' },
    { h: 12.5, top: '#4c90b4', mid: '#aed8de', low: '#f1ead8', seaF: '#9ccfd2', seaN: '#4691a3', sun: [.42, .39, .32], amb: [.66, .69, .75], kL: .8, kR: .35, kT: 1, sh: .24, len: .34, lit: .03, cloud: '#fffdf6', hill: '#8ab0ae', glass: '#86b3c7' },
    { h: 15.5, top: '#5e94b0', mid: '#cfdccb', low: '#f9e3c4', seaF: '#c3d2bd', seaN: '#54919d', sun: [.46, .40, .28], amb: [.65, .64, .69], kL: 1, kR: .14, kT: .85, sh: .26, len: .6, lit: .05, cloud: '#fff6e4', hill: '#a0b0a2', glass: '#94b2bf' },
    { h: 17.6, top: '#5f86a4', mid: '#f0c596', low: '#fdd3a2', seaF: '#efc0a2', seaN: '#578999', sun: [.56, .44, .26], amb: [.62, .58, .63], kL: 1, kR: .04, kT: .68, sh: .30, len: 1.05, lit: .2, cloud: '#ffe6c4', hill: '#b89c8c', glass: '#a9aeb0' },
    { h: 19.2, top: '#3d447a', mid: '#b0708c', low: '#f5a980', seaF: '#c07f92', seaN: '#3a4a78', sun: [.40, .26, .22], amb: [.46, .43, .60], kL: .9, kR: .06, kT: .5, sh: .22, len: .9, lit: .5, cloud: '#d9929a', hill: '#6d5a86', glass: '#6d6c96' },
    { h: 21,   top: '#141d44', mid: '#343868', low: '#6d5a86', seaF: '#4d4c7c', seaN: '#182246', sun: [.28, .30, .40], amb: [.35, .36, .51], kL: .5, kR: .1, kT: .45, sh: .20, len: .5, lit: .72, cloud: '#666795', hill: '#343a68', glass: '#38447a' },
  ].map(k => { const o = { ...k }; for (const n of ['top', 'mid', 'low', 'seaF', 'seaN', 'cloud', 'hill', 'glass']) o[n] = rgb(k[n]); return o; });

  function mix(a, b, t) {
    const o = {};
    for (const n in a) if (n !== 'hex') o[n] = Array.isArray(a[n]) ? mixC(a[n], b[n], t) : typeof a[n] === 'number' ? lerp(a[n], b[n], t) : b[n];
    return o;
  }
  function at(hour) {
    const h = ((hour % 24) + 24) % 24;
    let i = KEYS.length - 1;
    while (KEYS[i].h > h) i--;
    const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length], span = (b.h || 24) - a.h;
    const e = mix(a, b, (h - a.h) / span);
    e.hour = h;
    // sun side: morning light falls on the right-hand faces, evening light on the left-hand ones
    const s = h > 4 && h < 12.5 ? 0 : 1, m = h > 9 && h < 15.5 ? 1 - Math.abs(h - 12.5) / 3.5 : 0;
    e.sx = lerp(s ? .28 : -1, -.45, m); e.sy = lerp(s ? -1 : .28, -.45, m);
    e.night = Math.max(0, Math.min(1, (e.lit - .2) / .35));
    return e;
  }
  /* What the weather does to the light. grey: colour lost; dim: darker; pale: veiled; sun, sh: how much sunlight and shadow is taken away; the rest is read by the scene. */
  const NONE = { grey: 0, dim: 0, pale: 0, sun: 0, sh: 0, cover: 0, gloom: 0, wind: 0, rain: 0, wet: 0, storm: 0, mist: 0, fall: 0, bow: 0 }, AIR = {
    clear: {}, breeze: { wind: 1 }, clouds: { cover: 1, grey: .5, dim: .1, sun: .6, sh: .55, gloom: .1 }, rain: { cover: 1, grey: .6, dim: .24, sun: .8, sh: .75, gloom: .4, rain: .6, wet: 1 },
    storm: { cover: 1, grey: .5, dim: .46, sun: .9, sh: .85, gloom: .7, rain: 1, wet: 1, wind: .8, storm: 1 }, fog: { cover: .5, grey: .7, pale: .5, sun: .75, sh: .85, gloom: .45, mist: 1 },
    snow: { cover: .9, grey: .6, pale: .22, sun: .6, sh: .6, gloom: .2, fall: 1 }, sunshower: { cover: .12, rain: .14, wet: .7, bow: 1 },
  };
  function weathered(e, id, white = 0) {
    const w = { ...NONE, ...AIR[id] }, o = { ...e, ...w, white }, veil = mixC([228, 232, 236], [92, 98, 136], e.night), n = 1 - w.dim * (1 - e.night * .5);
    for (const q of ['top', 'mid', 'low', 'seaF', 'seaN', 'cloud', 'hill', 'glass']) { const c = e[q], g = c[0] * .3 + c[1] * .55 + c[2] * .15; o[q] = mixC(mixC(c, [g * .97, g * 1.01, g * 1.05], w.grey), veil, w.pale * (q === 'glass' ? .3 : 1)).map(v => v * n); }
    const lost = w.sun * .55; o.sun = e.sun.map(v => v * (1 - w.sun)); o.amb = e.amb.map((v, i) => (v + e.sun[i] * lost) * n * [.98, 1, 1.03][i]); o.sh = e.sh * (1 - w.sh); o.lit = Math.min(.8, e.lit + w.gloom * .55); o.lamp = Math.max(e.night, w.gloom); return o;
  }
  const NAMES = [[5, 'night'], [8, 'dawn'], [11, 'morning'], [15, 'midday'], [16.8, 'afternoon'], [18.6, 'golden hour'], [20.4, 'dusk'], [24, 'night']];
  const nameOf = h => NAMES.find(n => h < n[0])[1];

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  window.Light = { rgb, css, lerp, mix, mixC, at, weathered, nameOf, rng, hash };
})();
