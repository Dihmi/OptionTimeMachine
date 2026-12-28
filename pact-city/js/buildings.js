/* PACiTy: architecture. plan(pact) returns an ordered list of parts, each with the moment (0..1) at which it is built. */
(function () {
  'use strict';
  const { G, C, S, E, F, FH } = window.Iso, { rng, hash, css } = window.Light, M = window.Model;
  const STONE = ['#f3e6cd', '#ecdcc0', '#f1dfc8', '#e9d6b4'], ROOF = ['#7f9c8a', '#6d8b97', '#86a294', '#6f8290'], TERRA = ['#cc7350', '#c4684a', '#d2835c'];
  const TINT = ['#7ea3ba', '#8fb0a8', '#7c93b4', '#a8a290'], PASTEL = ['#eab99c', '#f0d9a8', '#c9cfae', '#e7a88c', '#d9c3b8', '#a9bfc0'];
  const at = (a, r) => a[Math.floor(r() * a.length)];

  class Plan {
    constructor(seed) { this.seed = seed; this.r = rng(seed); this.parts = []; this.vols = []; this.live = []; this.garden = []; this.top = 0; this.peak = 0; }
    add(z, draw) { this.parts.push({ z0: z, z1: z, draw }); }
    fin(draw) { this.parts.push({ fin: true, draw }); }
    vol(x, y, w, d, h, round, z0) { this.vols.push({ x, y, w, d, h, round, z0 }); this.peak = Math.max(this.peak, h); }
    lift(z) { this.peak = Math.max(this.peak, z); }
    /* A stack of storeys. Each one is a part, and can be drawn half-raised or broken. */
    floors({ x, y, z = 0, w, d, n, h = FH, col, win = 'grid', ground, tint, fin, trim, line = true, top, green, extra }) {
      for (let i = 0; i < n; i++) {
        const zi = z + i * h, key = this.seed % 997 + i * 31.7 + x * 17 + y * 5 + z * 3, st = i === 0 && z === 0 && ground ? ground : win;
        this.parts.push({
          z0: zi, z1: zi + h,
          draw: g => {
            g.box(x, y, zi, w, d, h, col, top);
            g.walls(x, y, zi, w, d, (c, len, f) => {
              if (st === 'glass') g.glass(c, len, h, f, key, tint || TINT[0], fin);
              else if (st) g.row(c, len, h, st, f, key, trim);
              if (line && st !== 'glass') { c.fillStyle = g.col(trim || '#fff8ea', f, .7); c.fillRect(0, h - .03, len, .03); }
              if (extra) extra(g, c, len, f, i, h);
            });
            if (green && !g.ruin) for (let k = 0; k < 5; k++) if (hash(key + k) < green) { g.bush(x + w, y + d * (.1 + k * .2), zi + h * .1, .07); g.bush(x + w * (.1 + k * .2), y + d, zi + h * .1, .07, '#8aa878'); }
          },
          grow: (g, f) => {
            g.box(x, y, zi, w, d, h * f, '#d9c6a8', '#c7b494');
            g.walls(x, y, zi, w, d, (c, len, face) => { c.fillStyle = g.col('#a98f6f', face, .55); for (let u = .12; u < len; u += .34) c.fillRect(u, 0, .045, h * f); });
            const q = .11; for (const [a, b] of [[x, y], [x + w - q, y], [x, y + d - q], [x + w - q, y + d - q]]) g.box(a, b, zi, q, q, Math.min(h, h * f + .12), '#bda788');
          },
          broken: g => {
            const j = (len, k) => { const p = []; const m = Math.round(len / .22); for (let q = 0; q <= m; q++) p.push([len * q / m, h * (.15 + .95 * hash(key + k + q * 3.1) * (hash(key + k + q) < .25 ? .3 : 1))]); return p; };
            const back = (a, b, face, k) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), pts = j(L, k).map(([u, v]) => [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L, zi + v * .9]); g.poly([[a[0], a[1], zi], ...pts, [b[0], b[1], zi]], g.col(col, face)); };
            g.slab(x, y, zi, w, d, '#8d8675');
            back([x, y + d], [x, y], .12, 50); back([x, y], [x + w, y], .3, 60);
            for (let k = 0; k < 5; k++) { const s = .07 + hash(key + k * 7) * .1; g.box(x + .15 + hash(key + k) * (w - .5), y + .15 + hash(key + k + 9) * (d - .5), zi, s * 1.4, s, s * .7, col); }
            back([x, y + d], [x + w, y + d], 'L', 70); back([x + w, y + d], [x + w, y], 'R', 80);
          },
        });
      }
      this.vol(x, y, w, d, z + n * h, 0, z);
      this.main = this.main || { x, y, w, d };
      this.top = Math.max(this.top, z + n * h);
      return z + n * h;
    }
    /* Round storeys. */
    drum({ x, y, z = 0, r, n, h = FH, col, st, wins = 6, top, balcony, r2 }) {
      for (let i = 0; i < n; i++) {
        const zi = z + i * h, key = this.seed % 991 + i * 23.3 + z, ra = r2 ? r + (r2 - r) * i / n : r, rb = r2 ? r + (r2 - r) * (i + 1) / n : r;
        this.parts.push({
          z0: zi, z1: zi + h,
          draw: g => {
            if (balcony) g.cyl(x, y, zi, ra + .12, .05, '#f7eedd', '#e3d3b6'); g.cyl(x, y, zi + (balcony ? .05 : 0), ra, h - (balcony ? .05 : 0), col, top, rb); if (st) g.cylWins(x, y, zi, ra, h, wins, st, key);
            if (balcony) { const [a, b] = g.pt(x, y, zi + .15), c = g.ctx; c.strokeStyle = g.col('#8a9a9a', .6); c.lineWidth = .016; c.beginPath(); c.ellipse(a, b, (ra + .11) * E, (ra + .11) * F, 0, 0, Math.PI); c.stroke(); for (let k = 0; k <= 12; k++) { const q = Math.PI * k / 12, u = a + Math.cos(q) * (ra + .11) * E, v = b + Math.sin(q) * (ra + .11) * F; c.beginPath(); c.moveTo(u, v); c.lineTo(u, v + .1); c.stroke(); } }
            if (balcony && !g.ruin) { if (i % 2) for (const a of [.5, 1.1]) g.bush(x + Math.cos(a) * ra, y + Math.sin(a) * ra, zi + .08, .07); }
          },
          grow: (g, f) => g.cyl(x, y, zi, ra, h * f, '#d9c6a8', '#b9a586'),
          broken: g => { g.cyl(x, y, zi, ra, h * .35, col, '#6f6a5e'); for (let k = 0; k < 6; k++) { const a = -.4 + k * .5; g.box(x + Math.cos(a) * ra - .1, y + Math.sin(a) * ra - .1, zi + h * .3, .14, .14, h * .6 * hash(key + k), col); } },
        });
      }
      this.vol(x - r, y - r, r * 2, r * 2, z + n * h, r, z);
      this.main = this.main || { x: x - r * .8, y: y - r * .8, w: r * 1.6, d: r * 1.6, round: 1 };
      this.top = Math.max(this.top, z + n * h);
      return z + n * h;
    }
    mansard(x, y, z, w, d, h, col, dormers = true, inset = .2) {
      this.add(z, g => {
        g.box(x - .06, y - .06, z, w + .12, d + .12, .06, '#fbf1dd');
        g.hip(x, y, z + .06, w, d, h, inset, inset, col);
        g.box(x + inset, y + inset, z + h + .06, w - inset * 2, d - inset * 2, .035, '#a7b0ab', col);
        if (dormers) {
          const n = Math.max(1, Math.floor(w / .62)), m = Math.max(1, Math.floor(d / .62)), q = .2;
          for (let i = m - 1; i >= 0; i--) { const v = y + (i + .5) * d / m; g.box(x + w - .2, v - q / 2, z + .1, .17, q, h * .62, '#fbf1dd', col); g.wallR(x + w - .03, v + q / 2, z + .1, (c, f) => g.pane(c, .04, .03, q - .08, h * .5, f, this.seed + i * 9 + z, 1)); }
          for (let i = 0; i < n; i++) { const u = x + (i + .5) * w / n; g.box(u - q / 2, y + d - .2, z + .1, q, .17, h * .62, '#fbf1dd', col); g.wallL(u - q / 2, y + d - .03, z + .1, (c, f) => g.pane(c, .04, .03, q - .08, h * .5, f, this.seed + i * 13 + z, 1)); }
        }
        for (const [a, b] of [[.18, .22], [.75, .2]]) { g.box(x + w * a, y + d * b, z + h, .2, .12, .26, '#d9a183'); g.box(x + w * a + .03, y + d * b + .03, z + h + .26, .05, .05, .06, '#b9654a'); g.box(x + w * a + .12, y + d * b + .03, z + h + .26, .05, .05, .06, '#b9654a'); }
      });
      this.vol(x, y, w, d, z + h);
    }
    finish() {
      const H = this.top || 1;
      for (const p of this.parts) { p.t0 = p.fin ? .97 : Math.min(.93, .92 * p.z0 / H); p.t1 = p.fin ? .97 : Math.min(.94, .92 * p.z1 / H + (p.z0 === p.z1 ? .004 : 0)); }
      this.tip = this.tip || [this.main.x + this.main.w / 2, this.main.y + this.main.d / 2, this.peak];
      const f = this.vols; this.foot = { x: Math.min(...f.map(v => v.x)), y: Math.min(...f.map(v => v.y)), X: Math.max(...f.map(v => v.x + v.w)), Y: Math.max(...f.map(v => v.y + v.d)) };
      return this;
    }
  }

  const door = (g, x, Y, z, w, h, col) => g.wallL(x, Y, z, (c, f) => { c.fillStyle = g.col('#fbf1dd', f); c.fillRect(-.04, 0, w + .08, h + .04); c.fillStyle = g.col(col, f); c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h - w / 2); c.arc(w / 2, h - w / 2, w / 2, 0, Math.PI); c.fill(); });
  const columns = (g, x, Y, z, w, n, h, d = .34) => { // a portico with pediment on the left-hand front
    g.box(x - .12, Y, z, w + .24, d + .2, .1, '#e6d5b6'); g.box(x - .06, Y, z + .1, w + .12, d + .08, .07, '#eedfc3');
    for (let i = 0; i < n; i++) g.cyl(x + (i + .5) * w / n, Y + d - .08, z + .17, .06, h, '#fdf5e4');
    g.box(x, Y, z + .17 + h, w, d + .04, .12, '#f7ebd3');
    g.gableY(x, Y, z + .29 + h, w, d + .04, w * .2, '#b9c4bb', '#fbf1dd', .04);
  };
  const path = (g, x, y, w, d) => g.slab(x, y, .005, w, d, '#eadcc0');

  /* ---------------- the six families ---------------- */
  const FAMILY = {
    Learning(p, s, n, foot) {
      const stone = at(STONE, p.r), roof = at(ROOF, p.r);
      if (p.band < 1) {
        const w = 1.9, d = 1.55, x = -w / 2, y = -d / 2 - .15, z = p.floors({ x, y, w, d, n, col: stone, win: 'haus', ground: 'arch' });
        p.mansard(x, y, z, w, d, .42, roof);
        p.fin(g => { path(g, -.3, y + d, .6, 1.2); door(g, -.14, y + d + .005, 0, .28, .32, '#4f7364'); g.hedge(-1.5, 1.1, 0, .9, .16); g.hedge(.6, 1.1, 0, .9, .16); });
        p.kind = 'Old-town bookshop'; p.garden = [[1.35, -.9], [-1.4, .55]]; return;
      }
      if (p.band < 2) {
        const w = Math.min(3.1, foot + .5), d = Math.min(2.4, foot), x = -w / 2, y = -d / 2 - .4, m = n > 6 ? n - 3 : n;
        const z = p.floors({ x, y, w, d, n: m, col: stone, win: 'haus', ground: 'arch' });
        p.mansard(x, y, z, w, d, .48, roof, true, .24);
        const r = Math.min(.62, d * .27), cy = y + d * .46;
        const zz = p.drum({ x: 0, y: cy, z: z + .5, r, n: Math.max(1, n - m), h: .3, col: '#f6ebd5', st: { w: .17, h: .7, b: .14, arch: 1 }, wins: 6 });
        p.main = { x, y, w, d };
        p.add(zz, g => { g.cyl(0, cy, zz, r + .05, .06, '#fbf1dd'); g.dome(0, cy, zz + .06, r, r * 1.05, '#7fae9c'); });
        p.add(zz + .01, g => { const t = zz + .06 + r * 1.4; g.cyl(0, cy, t - .04, .13, .2, '#fbf1dd'); g.dome(0, cy, t + .16, .13, .14, '#7fae9c'); g.post(0, cy, t + .3, .28, .025, '#d8a84e'); });
        p.lift(zz + r * 1.4 + .6); p.vol(-r, cy - r, r * 2, r * 2, zz + r, r);
        p.fin(g => { columns(g, -.62, y + d, 0, 1.24, 5, .72); g.hedge(x, y + d + .75, 0, .72, .16); g.hedge(-x - .72, y + d + .75, 0, .72, .16); });
        p.tip = [0, cy, zz + r * 1.4 + .55]; p.kind = 'Municipal library'; p.garden = [[-1.65, 1.5], [1.65, 1.5]]; return;
      }
      const w = 3.2, x = -1.6, y = -1.75, d = 2.9, b = 5, z = p.floors({ x, y, w, d, n: b, col: stone, win: 'haus', ground: 'arch' });
      p.mansard(x, y, z, w, d, .5, roof, true, .26);
      const q = 1.15, tx = -q / 2, ty = -.9, zz = p.floors({ x: tx, y: ty, z: z + .5, w: q, d: q, n: n - b - 2, col: '#f6ead2', win: 'tall' });
      p.main = { x, y, w, d };
      p.add(zz, g => {
        g.box(tx - .08, ty - .08, zz, q + .16, q + .16, .09, '#fff6e2'); g.box(tx, ty, zz + .09, q, q, .8, '#f6ead2');
        g.walls(tx, ty, zz + .09, q, q, (c, len, f) => { c.beginPath(); c.arc(len / 2, .4, .33, 0, 7); c.fillStyle = g.col('#d8a84e', f); c.fill(); c.beginPath(); c.arc(len / 2, .4, .28, 0, 7); c.fillStyle = g.env.night > .3 && !g.ruin ? '#ffe7b0' : g.col('#fffaf0', f); c.fill(); c.strokeStyle = '#3b4a50'; c.lineWidth = .035; c.beginPath(); c.moveTo(len / 2, .58); c.lineTo(len / 2, .4); c.lineTo(len / 2 + .13, .46); c.stroke(); });
      });
      p.add(zz + .01, g => { const t = zz + .89; g.box(tx - .08, ty - .08, t, q + .16, q + .16, .08, '#fff6e2'); g.hip(tx, ty, t + .08, q, q, .42, .3, .3, '#7fae9c'); g.cyl(0, ty + q / 2, t + .5, .24, .4, '#fbf1dd'); g.cylWins(0, ty + q / 2, t + .5, .24, .4, 4, { w: .12, h: .7, b: .14, arch: 1 }, p.seed); g.cone(0, ty + q / 2, t + .9, .3, 1, '#7fae9c'); g.post(0, ty + q / 2, t + 1.85, .3, .03, '#d8a84e'); });
      p.vol(tx, ty, q, q, zz + 1.4); p.lift(zz + 3); p.tip = [0, ty + q / 2, zz + 3];
      p.fin(g => { columns(g, -.8, y + d, 0, 1.6, 6, .9, .4); });
      p.kind = 'University and clock tower'; p.garden = [[-1.7, 1.65], [1.7, 1.65]];
    },

    Work(p, s, n, foot) {
      const tint = at(TINT, p.r), pale = '#e9e4d8';
      if (p.band < 1) {
        const w = 2, d = 1.6, x = -1.1, y = -.95, z = p.floors({ x, y, w, d, n, col: pale, win: 'glass', tint, h: .42 });
        p.add(z, g => { g.box(x - .18, y - .18, z, w + .5, d + .4, .09, '#f4eee0', '#e4dcc9'); g.box(x + .3, y + .3, z + .09, .6, .5, .18, '#b9c0bd'); g.hedge(x + 1.2, y + .2, z + .09, .7, .9, .1); });
        p.fin(g => { g.slab(x + w, y, .01, .7, d, '#c9a77c'); for (const v of [.3, 1]) { g.box(x + w + .2, y + v, .01, .3, .16, .13, '#8f6f55'); } g.hedge(x, 1.2, 0, 2.4, .18); });
        p.kind = 'Glass studio'; p.garden = [[1.4, 1.1], [-1.5, 1.1]]; return;
      }
      if (p.band < 2) {
        const w = Math.min(2.7, foot + .1), d = w * .86, x = -w / 2, y = -d / 2 - .15, b = Math.max(3, Math.ceil(n * .62));
        p.floors({ x: x - .15, y: y - .1, w: w + .3, d: d + .3, n: 1, h: .5, col: '#e9d8ba', win: 'shop' });
        const z = p.floors({ x, y, z: .5, w, d, n: b, col: pale, win: 'glass', tint });
        p.add(z, g => { g.box(x, y, z, w, d, .06, '#f2ecdd', '#cfd2bb'); g.hedge(x + w - .4, y + .1, z + .06, .28, d - .2, .1); g.hedge(x + .1, y + d - .4, z + .06, w - .6, .28, .1); });
        const w2 = w * .66, d2 = d * .66, z2 = p.floors({ x: x + .08, y: y + .08, z: z + .06, w: w2, d: d2, n: Math.max(1, n - b), col: pale, win: 'glass', tint });
        p.add(z2, g => { g.box(x + .08, y + .08, z2, w2, d2, .07, '#f2ecdd', '#d7d2c3'); g.box(x + .3, y + .3, z2 + .07, .5, .4, .22, '#aeb8b8'); g.post(x + .6, y + .5, z2 + .29, .7, .03, '#8b9698'); });
        p.main = { x: x - .15, y: y - .1, w: w + .3, d: d + .3 }; p.tip = [x + .6, y + .5, z2 + 1]; p.lift(z2 + .9);
        p.fin(g => { g.wallL(x + w * .3, y + d + .2, .36, (c, f) => g.awning(c, 0, 0, w * .4, '#5f7f7c', f)); });
        p.kind = 'Office house'; p.garden = [[-1.6, 1.6], [1.65, 1.6]]; return;
      }
      const tiers = [[2.7, .5], [2.15, .3], [1.6, .2]]; let z = p.floors({ x: -1.6, y: -1.6, w: 3.2, d: 3.2, n: 2, h: .46, col: '#eddfc4', win: 'arch' }), left = n - 2;
      tiers.forEach(([w, share], i) => {
        const m = i === 2 ? left : Math.max(2, Math.round((n - 2) * share)); left -= m; if (m < 1) return;
        const zi = z; z = p.floors({ x: -w / 2, y: -w / 2, z, w, d: w, n: m, col: pale, win: 'glass', tint, fin: true, extra: (g, c, len, f, k, h) => { c.fillStyle = g.col('#f7efdf', f); for (const u of [0, len / 2 - .05, len - .1]) c.fillRect(u, 0, .1, h); } });
        const zt = z; p.add(zt, g => { g.box(-w / 2 - .05, -w / 2 - .05, zt, w + .1, w + .1, .09, '#f7efdf', '#d3d6bf'); if (i < 2) { g.hedge(w / 2 - .22, -w / 2 + .1, zt + .09, .14, w - .3, .09); g.hedge(-w / 2 + .1, w / 2 - .22, zt + .09, w - .35, .14, .09); } }); z += .09;
      });
      p.add(z, g => { let q = 1.2, t = z; for (const [k, h] of [[1.2, .34], [.84, .32], [.5, .3]]) { q = k; g.box(-q / 2, -q / 2, t, q, q, h, '#f3e8d2', '#d8a84e'); g.walls(-q / 2, -q / 2, t, q, q, (c, len, f) => g.row(c, len, h, 'slot', f, p.seed + t)); t += h; } g.hip(-.25, -.25, t, .5, .5, 1.5, .235, .235, '#cfd6d2'); g.post(0, 0, t + 1.45, .55, .03, '#d8a84e'); });
      p.main = { x: -1.6, y: -1.6, w: 3.2, d: 3.2 }; p.lift(z + 3); p.tip = [0, 0, z + 2.95]; p.kind = 'Glass tower'; p.garden = [[-1.8, 1.8], [1.8, 1.8]];
    },

    Creative(p, s, n, foot) {
      const brick = at(['#c9785a', '#d79a76', '#bf7f6a'], p.r);
      if (p.band < 1) {
        const w = 2.1, d = 1.7, x = -w / 2, y = -d / 2 - .1, z = p.floors({ x, y, w, d, n, col: brick, win: 'grid', ground: 'big', trim: '#f7ead2' });
        p.add(z, g => { const m = 3, q = w / m; for (let i = 0; i < m; i++) { const a = x + i * q; g.poly([[a, y + d, z], [a + q, y + d, z], [a, y + d, z + .42]], g.col(brick, 'L')); g.poly([[a, y, z + .42], [a, y + d, z + .42], [a + q, y + d, z], [a + q, y, z]], g.col('#8aa39c', g.env.kR * .6 + g.env.kT * .5)); g.poly([[a + q * .15, y + d * .9, z + .36], [a + q * .15, y + d * .1, z + .36], [a + q * .7, y + d * .1, z + .13], [a + q * .7, y + d * .9, z + .13]], g.env.night > .3 && !g.ruin ? '#ffd999' : g.col('#cfe0dd', 'T')); } });
        p.lift(z + .42); p.fin(g => { path(g, .1, y + d, .5, 1.1); door(g, .22, y + d + .004, 0, .26, .32, '#d8a84e'); g.box(-1.2, 1.2, 0, .3, .3, .16, '#e6d5b6'); g.cone(-1.05, 1.35, .16, .12, .4, '#6d8b97'); });
        p.tip = [x + .02, y + d / 2, z + .42]; p.kind = 'Skylight studio'; p.garden = [[1.45, .9]]; return;
      }
      if (p.band < 2) {
        const w = Math.min(2.9, foot + .35), d = 2.5, x = -w / 2, y = -1.55, b = Math.max(3, Math.ceil(n * .55)), wall = at(['#f0dcc0', '#eabfa2', '#f3e0b4'], p.r);
        const zf = p.floors({ x: x + .25, y, w: w - .5, d: 1.15, n, col: '#d58d6f', win: null });
        p.add(zf, g => { g.box(x + .19, y - .06, zf, w - .38, 1.27, .09, '#fbf1dd', '#a9a892'); });
        const z = p.floors({ x, y: y + 1.15, w, d: d - 1.15, n: b, col: wall, win: 'arch', ground: 'shop' });
        p.add(z, g => { const Y = y + d, r = w / 2, h = .62; // barrel roof
          for (let i = 0; i < 12; i++) { const a = Math.PI * i / 12, b2 = Math.PI * (i + 1) / 12, X1 = -Math.cos(a) * r, X2 = -Math.cos(b2) * r; g.poly([[X1, y + 1.15, z + Math.sin(a) * h], [X2, y + 1.15, z + Math.sin(b2) * h], [X2, Y, z + Math.sin(b2) * h], [X1, Y, z + Math.sin(a) * h]], g.col('#7f9c8a', i < 6 ? g.env.kT * .7 + g.env.kL * .15 : g.env.kT * .5 + g.env.kR * .35)); }
          const f = []; for (let i = 0; i <= 14; i++) f.push([-Math.cos(Math.PI * i / 14) * r, Y, z + Math.sin(Math.PI * i / 14) * h]); g.poly(f, g.col(wall, 'L'));
          g.wallL(-.3, Y, z + .06, (c, fc) => { c.beginPath(); c.arc(.3, 0, .38, 0, Math.PI); c.fillStyle = g.col('#fbf3e2', fc); c.fill(); c.beginPath(); c.arc(.3, .02, .31, 0, Math.PI); c.fillStyle = g.env.night > .3 && !g.ruin ? '#ffd080' : g.col('#7d9fa6', fc); c.fill(); }); });
        p.main = { x, y, w, d };
        p.fin(g => { const Y = y + d; g.box(x + .35, Y, .48, w - .7, .42, .16, '#b8523c', '#e2a24c'); g.walls(x + .35, Y, .48, w - .7, .42, (c, len) => { for (let u = .06; u < len; u += .12) { c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(u, .035, .022, 0, 7); c.arc(u, .125, .022, 0, 7); c.fill(); } }); g.box(x + w, Y - .3, .7, .1, .2, 1, '#b8523c', '#e2a24c'); g.wallR(x + w + .1, Y - .1, .7, c => { for (let v = .1; v < 1; v += .16) { c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(.1, v, .04, 0, 7); c.fill(); } }); g.slab(-.4, Y, .008, .8, 1, '#c25f49'); });
        p.tip = [0, y + .57, zf + .09]; p.kind = 'Theatre'; p.garden = [[-1.65, 1.6], [1.7, 1.6]]; return;
      }
      const cols = ['#f4ebda', '#e9b79a', '#f1dcaa', '#f4ebda', '#b9c9c1', '#efd0b8'], k = 5, each = n / k; let z = 0, done = 0;
      for (let i = 0; i < k; i++) {
        const m = Math.round((i + 1) * each) - done; done += m;
        const w = [3, 2.3, 2.7, 1.9, 1.5][i], d = [2.8, 2.5, 2.1, 2, 1.4][i], ox = [0, -.25, .2, -.1, .2][i], oy = [0, .1, -.15, .15, -.1][i], zi = z;
        z = p.floors({ x: ox - w / 2, y: oy - d / 2, z, w, d, n: m, col: cols[(i + p.seed) % 6], win: i % 2 ? 'slot' : null, ground: 'shop', line: false, extra: i % 2 ? null : (g, c, len, f, j, h) => { if ((j + (f === 'L')) % 3 === 0 && (i || j)) g.pane(c, len * (f === 'L' ? .2 : .4), .05, len * .42, h * .86, f, p.seed + zi + j * 3 + (f === 'L' ? 0 : 7)); } });
        const zt = z; p.add(zt, g => { g.box(ox - w / 2, oy - d / 2, zt, w, d, .05, '#fffaf0', '#e4dcc9'); if (i < 4) g.box(ox + w / 2 - .5, oy + d / 2 - .4, zt + .05, .16, .16, .3, at(['#c4684a', '#d8a84e', '#6d8b97'], rng(p.seed + i))); }); z += .05;
      }
      p.main = { x: -1.5, y: -1.4, w: 3, d: 2.8 };
      p.fin(g => { g.cyl(1.35, 1.6, 0, .16, .1, '#e6d5b6'); g.cone(1.35, 1.6, .1, .13, .7, '#c4684a'); });
      p.kind = 'Stacked gallery'; p.garden = [[-1.7, 1.7]];
    },

    Health(p, s, n, foot) {
      const tile = at(['#6fa8a4', '#7fb0a0', '#6c9cb0'], p.r);
      const band = (g, c, len, f, i, h) => { if (i === 0) { c.fillStyle = g.col(tile, f); c.fillRect(0, 0, len, .07); } c.fillStyle = g.col(tile, f, .85); c.fillRect(0, h - .07, len, .04); };
      if (p.band < 1) {
        const w = 2.2, d = 1.7, x = -w / 2, y = -d / 2 - .25, z = p.floors({ x, y, w, d, n, col: '#f6ead6', win: 'arch', extra: band });
        p.add(z, g => { g.box(x - .04, y - .04, z, w + .08, d + .08, .07, '#fffaf0', '#e9dcc2'); g.cyl(0, y + d / 2, z + .07, .56, .12, '#fbf1dd'); g.dome(0, y + d / 2, z + .19, .54, .5, tile); for (const [a, b] of [[x + .3, y + d - .35], [x + w - .3, y + d - .35]]) g.dome(a, b, z + .07, .2, .2, '#e0a184'); g.post(0, y + d / 2, z + .95, .22, .025, '#d8a84e'); });
        p.live.push({ type: 'steam', at: [.5, y + .2, z + .5] }); p.lift(z + 1.1);
        p.fin(g => { g.box(-.9, .85, 0, 1.8, .62, .06, '#f3e6cd', '#fbf1dd'); g.slab(-.78, .95, .065, 1.56, .42, '#7fc0c0'); door(g, -.13, y + d + .004, 0, .26, .34, '#3f6f6c'); });
        p.kind = 'Neighbourhood bathhouse'; p.garden = [[-1.45, .7], [1.5, -.6]]; return;
      }
      if (p.band < 2 && p.seed % 2) {
        const R = Math.min(1.8, 1.1 + foot * .24), m = n > 7 ? 3 : 2, h = .33;
        const bowl = (g, z) => { // looking down into it: whatever the near rim hides is clipped away
          const c = g.ctx, ring = (r, zz) => { const [a, b] = g.pt(0, 0, zz); c.beginPath(); c.ellipse(a, b, r * E, r * F, 0, 0, 7); }, seats = ['#d9805c', '#e39a74', '#d9805c', '#e39a74', '#d9805c'];
          ring(R, z); c.fillStyle = g.col('#fbf1dd', 'T'); c.fill(); c.save(); ring(R * .94, z); c.clip();
          for (let i = 0; i < 5; i++) { const r = R * (.94 - i * .068), zz = z - (z - .1) * i / 5; ring(r, zz); c.fillStyle = g.col(seats[i], .25); c.fill(); ring(r - .012, zz - (z - .1) / 5 * .55); c.fillStyle = g.col(seats[i], 'T'); c.fill(); }
          for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; g.line([[Math.cos(a) * R * .94, Math.sin(a) * R * .94, z], [Math.cos(a) * R * .62, Math.sin(a) * R * .62, .1]], g.col('#f7e6cb', 'T', .75), .022); }
          ring(R * .62, .06); c.fillStyle = g.col('#c9a884', 'T'); c.fill(); ring(R * .6, .03); c.fillStyle = g.col('#86aa6c', 'T'); c.fill();
          const w = R * .94, d = R * .62, x = -w / 2, y = -d / 2, Z = .03, L = g.col('#fffaf0', 'T'), W = .02;
          for (let k = 0; k < 6; k++) g.slab(x + w * k / 6, y, Z, w / 6, d, k % 2 ? '#8fb474' : '#9cc081');
          const box = (a, b, e, f) => g.line([[a, b, Z], [e, b, Z], [e, f, Z], [a, f, Z], [a, b, Z]], L, W);
          box(x, y, x + w, y + d); g.line([[0, y, Z], [0, y + d, Z]], L, W); box(x, -d * .26, x + w * .15, d * .26); box(x + w * .85, -d * .26, x + w, d * .26); const [a, b] = g.pt(0, 0, Z); c.beginPath(); c.ellipse(a, b, d * .17 * E, d * .17 * F, 0, 0, 7); c.strokeStyle = L; c.lineWidth = W; c.stroke();
          c.restore();
        };
        for (let i = 0; i < m; i++) { const zi = i * h; p.parts.push({ z0: zi, z1: zi + h,
          draw: g => { g.cyl(0, 0, zi, R, h, i % 2 ? '#e9c7a4' : '#f1e0c4'); g.cylWins(0, 0, zi, R, h, 13, { w: .19, h: .7, b: .08, arch: 1 }, p.seed + i * 40); bowl(g, zi + h); },
          grow: (g, f) => { g.cyl(0, 0, zi, R, h * f, '#d9c6a8'); bowl(g, zi + Math.max(.12, h * f)); },
          broken: g => { g.cyl(0, 0, zi, R, h * .4, '#e0cba8'); bowl(g, zi + h * .4); for (let k = 0; k < 7; k++) { const a = -.5 + k * .43; g.box(Math.cos(a) * R * .95 - .1, Math.sin(a) * R * .95 - .1, zi + h * .3, .18, .18, h * .7 * hash(k + p.seed), '#e0cba8'); } } }); }
        const z = m * h; p.top = z; p.vol(-R, -R, R * 2, R * 2, z, R, 0); p.main = { x: -R * .8, y: -R * .8, w: R * 1.6, d: R * 1.6, round: 1 };
        const mast = (g, a) => { const X = Math.cos(a) * R, Y = Math.sin(a) * R; g.post(X, Y, z - .1, .95, .045, '#8f9d9c'); const [u, v] = g.pt(X, Y, z + .9), c = g.ctx; c.fillStyle = g.col('#7f8d8e', .4); c.fillRect(u - .2, v - .12, .4, .24); c.fillStyle = g.env.night > .3 && !g.ruin ? '#fff3cf' : g.col('#fbf6e8', .8); for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(u - .14 + (k % 4) * .093, v - .055 + (k > 3) * .11, .035, 0, 7); c.fill(); } };
        p.add(z, g => { for (const a of [-2.75, -1.95, -.95, 2.52]) mast(g, a); });
        p.lift(z + 1.05); p.tip = [Math.cos(-2.36) * R, Math.sin(-2.36) * R, z]; p.kind = 'City stadium'; p.garden = [[1.75, 1.75], [-1.75, 1.75], [1.75, -1.75]]; return;
      }
      if (p.band < 2) {
        const w = Math.min(2.9, foot + .3), d = 2.2, x = -w / 2, y = -1.35, b = Math.max(2, Math.round(n * .6)), z = p.floors({ x, y, w, d, n: b, h: .42, col: '#f4e7d0', win: 'big', extra: band });
        const bw = w * .3, cx = x + bw + .12, cw = w - bw - .24, cy = y + .14, cd = d - .28, Z = z + .07;
        p.add(z, g => { g.box(x, y, z, w, d, .06, '#fffaf0', '#e3d3b6'); });
        const z2 = p.floors({ x, y, z: z + .06, w: bw, d, n: Math.max(1, Math.round((n - b) * .6)), h: .42, col: tile, win: 'tall' });
        p.add(z2, g => { g.box(x - .04, y - .04, z2, bw + .08, d + .08, .07, '#fffaf0', '#a9c08e'); });
        p.add(z2 + .01, g => { // basketball, end to end along the roof
          g.slab(cx, cy, Z, cw, cd, '#c9785a'); const c = g.ctx, L = g.col('#fff6e2', 'T'), m = .1, a = cx + m, b2 = cy + m, e = cx + cw - m, f = cy + cd - m, mx = (a + e) / 2, my = (b2 + f) / 2, kw = (e - a) * .19, kl = (f - b2) * .22, ln = q => g.line(q.map(v => [...v, Z]), L, .022);
          g.slab(mx - kw, b2, Z, kw * 2, kl, '#7fa8a2'); g.slab(mx - kw, f - kl, Z, kw * 2, kl, '#7fa8a2');
          ln([[a, b2], [e, b2], [e, f], [a, f], [a, b2]]); ln([[a, my], [e, my]]); ln([[mx - kw, b2], [mx - kw, b2 + kl], [mx + kw, b2 + kl], [mx + kw, b2]]); ln([[mx - kw, f], [mx - kw, f - kl], [mx + kw, f - kl], [mx + kw, f]]);
          const arc = (y0, r, s0, s1) => { const q = []; for (let k = 0; k <= 16; k++) { const t = s0 + (s1 - s0) * k / 16; q.push([mx + Math.cos(t) * r, y0 + Math.sin(t) * r]); } ln(q); }; arc(my, kw * .9, 0, Math.PI * 2); arc(b2, (e - a) * .42, 0, Math.PI); arc(f, (e - a) * .42, Math.PI, Math.PI * 2);
          const hoop = (Y, s) => { g.post(mx, Y, Z, .34, .03, '#5f6f72'); const y1 = Y + s * .06; g.poly([[mx - .13, y1, Z + .26], [mx + .13, y1, Z + .26], [mx + .13, y1, Z + .44], [mx - .13, y1, Z + .44]], g.col('#fffaf0', 'L')); const [u, v] = g.pt(mx, y1 + s * .07, Z + .29); c.strokeStyle = g.col('#e0683f', .8); c.lineWidth = .022; c.beginPath(); c.ellipse(u, v, .06, .035, 0, 0, 7); c.stroke(); };
          hoop(b2 - .03, 1); hoop(f + .03, -1);
          const X = x + w - .03, Y = y + d - .03, rail = g.col('#8d9b99', .6, .8); for (const h of [.09, .18]) g.line([[x + bw, Y, Z + h], [X, Y, Z + h], [X, y + .03, Z + h]], rail, .014); for (let k = 0; k <= 8; k++) { g.line([[X, y + .03 + (d - .06) * k / 8, Z], [X, y + .03 + (d - .06) * k / 8, Z + .18]], rail, .014); if (k > 0) g.line([[x + bw + (w - bw - .03) * k / 8, Y, Z], [x + bw + (w - bw - .03) * k / 8, Y, Z + .18]], rail, .014); }
        });
        p.main = { x, y, w, d }; p.fin(g => { g.box(x, 1.15, 0, w, .55, .05, '#f3e6cd', '#fbf1dd'); g.slab(x + .1, 1.23, .055, w - .2, .36, '#7fc0c0'); g.line([[x + .1, 1.41, .06], [x + w - .1, 1.41, .06]], g.col('#fffaf0', 'T'), .02); });
        p.tip = [x + bw / 2, y + .3, z2 + .07]; p.kind = 'Gymnasium'; p.garden = [[1.75, .6], [-1.75, .4]]; return;
      }
      let z = 0; const sizes = [[3.1, .3], [2.5, .3], [1.9, .4]]; let left = n;
      sizes.forEach(([w, q], i) => {
        const m = i === 2 ? left : Math.round(n * q); left -= m;
        z = p.floors({ x: -w / 2, y: -w / 2, z, w, d: w, n: m, col: i % 2 ? '#eec9ab' : '#f4e7d0', win: 'haus', ground: 'arch', extra: band, green: .22 });
        const zt = z; p.add(zt, g => { g.box(-w / 2 - .06, -w / 2 - .06, zt, w + .12, w + .12, .09, '#fffaf0', '#a9c08e'); if (i < 2) for (let k = 0; k < 4; k++) { g.bush(w / 2 - .14, -w / 2 + .3 + k * w * .24, zt + .1, .14); g.bush(-w / 2 + .3 + k * w * .24, w / 2 - .14, zt + .1, .14, '#8aa878'); } else { g.box(-.75, -.75, zt + .09, 1.5, 1.5, .1, '#fbf1dd', '#fffaf0'); g.slab(-.6, -.6, zt + .2, 1.2, 1.2, '#74bcbf'); } }); z += .09;
      });
      p.add(z, g => { for (const [a, b] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) g.post(a, b, z, .8, .07, '#fbf1dd'); g.box(-.92, -.92, z + .8, 1.84, 1.84, .08, '#fffaf0'); g.hip(-.92, -.92, z + .88, 1.84, 1.84, 1.35, .92, .92, tile); g.post(0, 0, z + 2.2, .3, .03, '#d8a84e'); });
      p.lift(z + 2.5); p.tip = [0, 0, z + 2.45]; p.main = { x: -1.55, y: -1.55, w: 3.1, d: 3.1 }; p.kind = 'Athletic club tower'; p.garden = [[-1.8, 1.8], [1.8, 1.8]];
    },

    Relationships(p, s, n, foot) {
      const wall = at(['#f6e6c8', '#efc9a8', '#f3dcb8'], p.r), roof = at(TERRA, p.r);
      if (p.band < 1) {
        if (p.seed % 2) { // corner cafe
          const w = 1.8, d = 1.5, x = -w / 2 - .2, y = -d / 2 - .4, z = p.floors({ x, y, w, d, n, col: wall, win: 'small', ground: 'shop' });
          p.add(z, g => { g.hip(x - .08, y - .08, z, w + .16, d + .16, .55, .55, .8, roof); g.box(x + .3, y + .3, z + .2, .16, .16, .5, '#d9a183'); });
          p.live.push({ type: 'steam', at: [x + .38, y + .38, z + .75] }); p.lift(z + .7);
          p.fin(g => { g.slab(x, y + d, .008, w + .9, 1.1, '#e7d3b0'); g.wallR(x + w, y + d, .36, (c, f) => g.awning(c, .06, 0, d - .12, '#c4684a', f)); g.wallL(x, y + d, .36, (c, f) => g.awning(c, .06, 0, w - .12, '#c4684a', f)); for (const [a, b, col] of [[x + .35, y + d + .6, '#d8a84e'], [x + 1.2, y + d + .72, '#c4684a'], [x + w + .5, y + .7, '#7f9c8a']]) { g.cyl(a, b, 0, .15, .14, '#fbf1dd'); g.post(a, b, .1, .42, .025, '#8f6f55'); g.cone(a, b, .44, .3, .15, col); } });
          p.kind = 'Corner café'; p.garden = [[1.55, -1.1], [-1.55, 1.2]]; return;
        }
        const w = 1.75, d = 1.35, x = -w / 2, y = -d / 2 - .4, z = p.floors({ x, y, w, d, n, col: wall, win: 'small', trim: '#fffaf0' });
        p.add(z, g => { g.gableX(x, y, z, w, d, .62, roof, wall); g.box(x + .3, y + .3, z + .3, .2, .2, .55, '#d9a183'); });
        p.live.push({ type: 'steam', at: [x + .4, y + .4, z + .9] }); p.lift(z + .8);
        p.fin(g => { path(g, -.15, y + d, .32, 1.35); door(g, -.12, y + d + .004, 0, .25, .34, '#4f7364'); for (let i = 0; i < 9; i++) { const u = -1.5 + i * .37; if (Math.abs(u) > .25) { g.bush(u, 1.45, 0, .13, i % 2 ? '#8aa878' : '#7d9a6c'); g.ctx.fillStyle = g.col(['#e58f73', '#f3c765', '#f4e3e0'][i % 3], .8); const q = g.pt(u, 1.45, .14); g.ctx.beginPath(); g.ctx.arc(q[0], q[1], .045, 0, 7); g.ctx.arc(q[0] + .08, q[1] + .04, .04, 0, 7); g.ctx.fill(); } } for (let i = 0; i < 3; i++) g.hedge(1.05, -.9 + i * .5, 0, .6, .24, .08, '#9a7f5c'); });
        p.kind = 'House with a garden'; p.garden = [[-1.4, .5], [1.45, .95]]; return;
      }
      if (p.band < 2) {
        const k = 3, W = Math.min(3.1, foot + .6), w = W / k, d = 1.5, y = -.95, cols = PASTEL.slice(p.seed % 3).concat(PASTEL);
        for (let i = 0; i < k; i++) {
          const m = Math.max(3, n - [2, 0, 1][(i + p.seed) % 3]), x = -W / 2 + i * w, c1 = cols[i], z = p.floors({ x, y, w, d, n: m, col: c1, win: 'tall', ground: i === 1 ? 'shop' : 'arch', trim: '#fffaf0' });
          p.add(z, g => { g.gableY(x, y, z, w, d, .5, [roof, '#7f9c8a', '#6d8290'][i], c1, .02); g.wallL(x + w / 2 - .09, y + d, z + .1, (c, f) => g.pane(c, 0, 0, .18, .22, f, p.seed + i, 1)); g.box(x + w * .7, y + .2, z + .2, .14, .14, .4, '#d9a183'); }); p.lift(z + .6); if (!p.tip || z + .5 > p.tip[2]) p.tip = [x + w / 2, y + d / 2, z + .5];
        }
        p.main = { x: -W / 2, y, w: W, d }; p.live.push({ type: 'steam', at: [W * .35, y + .3, p.peak + .05] });
        p.fin(g => { for (let i = 0; i < k; i++) { const x = -W / 2 + i * w; g.hedge(x + .06, 1.1, 0, w - .32, .16, .14); g.box(x + w - .2, y + d, 0, .16, .26, .06, '#efe0c4'); } g.wallL(-W / 2 + w + .06, y + d, .37, (c, f) => g.awning(c, 0, 0, w - .12, '#5f8a7a', f)); });
        p.kind = 'Row of townhouses'; p.garden = [[-1.6, 1.6], [0, 1.65], [1.6, 1.6]]; return;
      }
      const k = 5; let z = 0, done = 0;
      for (let i = 0; i < k; i++) {
        const m = Math.round(n * [.3, .54, .74, .89, 1][i]) - done; done += m; const w = 3.2 - i * .42, d = 3.1 - i * .46, x = -1.65, y = -1.65;
        z = p.floors({ x, y, z, w, d, n: m, col: i % 2 ? '#eec3a0' : '#f3dcbc', win: 'haus', ground: 'arch', green: .3 });
        const zt = z; p.add(zt, g => { g.box(x, y, zt, w, d, .07, '#fffaf0', '#dcc8a0'); if (i < 4) { for (let q = 0; q < 6; q++) { g.bush(x + w - .16, y + .25 + q * d * .17, zt + .07, .12 + hash(q + i) * .05, q % 2 ? '#8aa878' : '#7d9a6c'); g.bush(x + .25 + q * w * .17, y + d - .16, zt + .07, .12 + hash(q + i * 3) * .05); } } }); z += .07;
      }
      p.add(z, g => { const w = 3.2 - 4 * .42, d = 3.1 - 4 * .46; g.hip(-1.71, -1.71, z, w + .12, d + .12, .6, .5, .5, roof); g.box(-1.3, -1.3, z + .3, .2, .2, .6, '#d9a183'); });
      p.live.push({ type: 'steam', at: [-1.2, -1.2, z + .95] }); p.lift(z + .9); p.main = { x: -1.65, y: -1.65, w: 3.2, d: 3.1 }; p.tip = [-1.71 + .82, -1.71 + .69, z + .55]; p.kind = 'Garden terraces'; p.garden = [[1.8, 1.8]];
    },

    Other(p, s, n, foot) {
      if (p.band < 1) {
        const z = p.drum({ x: 0, y: -.2, r: .82, r2: .56, n: n + 2, h: .36, col: '#f6ead6', st: { w: .15, h: .5, b: .3 }, wins: 4 });
        p.add(z, g => { g.cyl(0, -.2, z, .66, .06, '#8f6f55'); g.dome(0, -.2, z + .06, .6, .62, '#a3573f'); const [a, b] = g.pt(0, -.2, z + 1.02); g.ctx.fillStyle = g.col('#d8a84e', .7); g.ctx.beginPath(); g.ctx.arc(a, b, .06, 0, 7); g.ctx.fill(); }); p.lift(z + 1.1);
        p.live.push({ type: 'blades', at: [.45, .3, z + .3], r: 1.05 });
        p.fin(g => { door(g, -.32, .56, 0, .26, .36, '#4f7364'); for (let i = 0; i < 4; i++) g.hedge(-1.6, .9 + i * .24, 0, 1.6, .1, .1, i % 2 ? '#d8b45e' : '#c9a552'); });
        p.kind = 'Windmill'; p.garden = [[1.4, -.9], [1.45, 1.2]]; return;
      }
      if (p.band < 2 && p.seed % 2) {
        const w = Math.min(2.6, foot + .2), b = Math.max(2, Math.ceil(n * .5)), z = p.floors({ x: -w / 2, y: -w / 2, w, d: w, n: b, col: '#e8d3b0', win: 'arch' });
        p.add(z, g => { g.box(-w / 2 - .06, -w / 2 - .06, z, w + .12, w + .12, .08, '#fbf1dd', '#d9cba8'); });
        const r = w * .4, zz = p.drum({ x: 0, y: 0, z: z + .08, r, n: Math.max(1, n - b - 1), col: '#f6ead6', st: { w: .18, h: .6, b: .2 }, wins: 7 });
        p.add(zz, g => { g.cyl(0, 0, zz, r + .06, .07, '#d8a84e'); g.dome(0, 0, zz + .07, r, r * .95, '#5f7f8c'); const z0 = zz + .07, v = r * 1.12, az = -.4, turn = (a, b, h) => [a * Math.cos(az) - b * Math.sin(az), a * Math.sin(az) + b * Math.cos(az), h], on = (t, q) => turn(Math.sqrt(1 - q * q) * r * Math.cos(t), q * r, z0 + v * Math.sin(t)), edge = q => Array.from({ length: 15 }, (_, k) => on(.1 + k * .108, q));
          const A = edge(.2), D = edge(-.2); g.poly([...A, ...D.slice().reverse()], g.env.night > .3 && !g.ruin ? '#f6cf8b' : g.col('#22303c', .3)); for (const q of [A, D]) g.line(q, g.col('#dfe5df', .7), .045); g.line([A[0], D[0]], g.col('#dfe5df', .7), .045);
          // the tube leans out through the slit; its inner end stays in the dark of the dome
          const t = .72, along = k => turn(Math.cos(t) * r * k, 0, z0 + Math.sin(t) * v * k), c = g.ctx, [ax, ay] = g.pt(...along(.86)), [bx, by] = g.pt(...along(1.95)), L = Math.hypot(bx - ax, by - ay);
          c.save(); c.translate(ax, ay); c.rotate(Math.atan2(by - ay, bx - ax));
          const tube = (a, b, w0, w1, col) => { const q = c.createLinearGradient(0, -w1, 0, w1); q.addColorStop(0, g.col(col, 1)); q.addColorStop(1, g.col(col, .35)); c.fillStyle = q; c.beginPath(); c.moveTo(a, -w0); c.lineTo(b, -w1); c.ellipse(b, 0, w1 * .4, w1, 0, -Math.PI / 2, Math.PI / 2); c.lineTo(a, w0); c.ellipse(a, 0, w0 * .4, w0, 0, Math.PI / 2, Math.PI * 1.5); c.fill(); };
          tube(0, L * .5, .1, .1, '#c9a35a'); tube(L * .42, L, .14, .14, '#f3ead6'); tube(L * .42, L * .5, .155, .155, '#d8a84e'); tube(L * .9, L, .165, .165, '#d8a84e');
          c.fillStyle = g.col('#a9cbd6', .9); c.beginPath(); c.ellipse(L, 0, .052, .13, 0, 0, 7); c.fill(); c.restore(); });
        p.main = { x: -w / 2, y: -w / 2, w, d: w }; p.lift(zz + r * 1.9); p.tip = [0, 0, zz + r * 1.38]; p.kind = 'Observatory'; p.garden = [[-1.6, 1.6], [1.65, 1.55]]; return;
      }
      if (p.band < 2 || p.seed % 2) {
        let w = Math.min(3, foot + .35), z = .2; const tiers = Math.max(2, Math.min(9, Math.round(n / 2.4))), sh = n * FH / tiers - .2;
        p.add(0, g => { g.box(-w / 2 - .2, -w / 2 - .2, 0, w + .4, w + .4, .2, '#d9c9aa', '#eadcc0'); });
        for (let i = 0; i < tiers; i++) {
          const q = w * (.82 - i * .5 / tiers), a = -q / 2; const zt = p.floors({ x: a, y: a, z, w: q, d: q, n: 1, h: sh, col: i % 2 ? '#f6ead6' : '#c4684a', win: 'tall', trim: '#d8a84e' });
          p.add(zt, g => { g.hip(a - .24, a - .24, zt - .02, q + .48, q + .48, .2, .3, .3, '#5f8574'); g.line([[a - .24, a + q + .24, zt - .01], [a + q + .24, a + q + .24, zt - .01], [a + q + .24, a - .24, zt - .01]], g.col('#d8a84e', .8), .04); }); z = zt + .18;
        }
        p.add(z, g => { const q = w * .36; g.hip(-q / 2, -q / 2, z, q, q, .5, q * .48, q * .48, '#5f8574'); g.post(0, 0, z + .48, .6, .05, '#d8a84e'); g.dome(0, 0, z + .72, .07, .08, '#d8a84e'); });
        p.main = { x: -w * .41, y: -w * .41, w: w * .82, d: w * .82 }; p.lift(z + 1.1); p.tip = [0, 0, z + 1.05]; p.fin(g => { g.box(-.35, w / 2 + .2, 0, .7, .3, .1, '#eadcc0'); for (const u of [-.6, .6]) { g.post(u, w / 2 + .4, 0, .4, .04, '#8f6f55'); g.dome(u, w / 2 + .4, .4, .08, .1, '#e2683f'); } });
        p.kind = 'Lantern pagoda'; p.garden = [[1.75, 1.7], [-1.75, 1.7]]; return;
      }
      p.floors({ x: -1.6, y: -1.6, w: 3.2, d: 3.2, n: 2, h: .44, col: '#eddcbd', win: 'shop' }); p.add(.9, g => { g.box(-1.6, -1.6, .88, 3.2, 3.2, .06, '#fffaf0', '#a9c08e'); });
      const tops = [[-.7, .7, Math.round((n - 2) * .74)], [.7, -.7, n - 2]];
      for (const [x, y, m] of tops) { const z = p.drum({ x, y, z: .94, r: .78, n: Math.round(m * .7), h: .5, col: '#f3dfc0', st: { w: .34, h: .46, b: .3 }, wins: 6, balcony: true }); p.add(z, g => { g.cyl(x, y, z, .9, .1, '#fffaf0', '#cfd6bd'); g.cyl(x, y, z + .1, .4, .3, '#d58d6f'); g.dome(x, y, z + .4, .4, .3, '#7fae9c'); }); p.lift(z + .9); }
      p.main = { x: -1.6, y: -1.6, w: 3.2, d: 3.2 }; p.tip = [.7, -.7, p.peak]; p.kind = 'Twin garden towers'; p.garden = [[-1.8, 1.8], [1.8, 1.8]];
    },
  };

  /* While it is going up, a site aims for the building a perfect run would earn. Once the term is over, the score decides. */
  const cache = new Map(), GROUND = { 7: .12, 14: .45, 30: .68, 60: .88, 90: 1 };
  function plan(b) {
    const st = M.current(b).status, n = st === 'building' ? M.fullFloors(b) : M.floors(b), k = [b.category, b.seed, b.duration, n].join();
    if (cache.has(k)) return cache.get(k);
    const s = GROUND[b.duration], p = new Plan(b.seed); p.band = M.band(b.duration);
    FAMILY[b.category](p, s, n, 1.5 + s * 1.6); p.storeys = n;
    cache.set(k, p.finish()); if (cache.size > 400) cache.delete(cache.keys().next().value);
    return p;
  }

  /* How far along is it? Each point raises the site by the same step; a missed day lowers it. The roof waits for the finish. */
  const progress = b => (M.current(b).status === 'building' ? .9 * Math.max(0, M.rating(b)) : 1);
  const ruinLevel = b => { const n = b.attempts.length; return n < 2 ? 0 : .9 * M.floors(b, b.attempts[n - 2]) / M.fullFloors(b); };

  /* Draw the structure at progress p. bounce: p is moving, so parts that have just arrived settle into place. */
  function structure(g, pl, p, { mode = 'complete', ruin = 0, bounce = 0 } = {}) {
    const c = g.ctx;
    for (const q of pl.parts) {
      if (p >= q.t1) {
        g.ruin = mode === 'ruin'; const age = (p - q.t1) / .07;
        if (bounce && age < 1) { const s = 1 - Math.pow(1 - age, 3) * Math.cos(age * 7); c.save(); c.globalAlpha = Math.min(1, .25 + age * 2); c.translate(0, -(1 - s) * .45 * bounce); q.draw(g); c.restore(); } else q.draw(g);
      } else if (ruin && q.t1 <= ruin && !q.fin) { g.ruin = true; q.draw(g); }
      else if (mode === 'ruin' && q.broken && q.t0 <= p) { g.ruin = true; q.broken(g); }
      else if (ruin && q.broken && q.t0 <= ruin && p <= q.t0) { g.ruin = true; q.broken(g); }
      else if (mode === 'building' && q.grow && q.t0 < p) { g.ruin = false; q.grow(g, (p - q.t0) / (q.t1 - q.t0)); }
      g.ruin = false;
    }
  }

  const IVY = ['#6f8f5c', '#5d7f52', '#87a36b', '#7b9a5e', '#a3a860'], BLOOM = ['#e58f73', '#f3c765', '#f6e7df', '#c98bb0'];
  const dot = (g, q, r, col) => { g.ctx.fillStyle = col; g.ctx.beginPath(); g.ctx.arc(q[0], q[1], r, 0, 7); g.ctx.fill(); };
  /* Climbers on the walls, and from .5 up: vines spilling from every terrace, saplings, long grass and flowers. */
  function ivy(g, pl, wild) {
    const m = pl.main, v0 = pl.vols.find(q => q.z0 === 0 && Math.abs(q.x - m.x) < .4) || pl.vols[0], H = Math.max(.4, v0.h), leaf = (c, f, r) => { c.fillStyle = g.col(IVY[Math.floor(r() * 5)], f, .96); };
    g.walls(m.x, m.y, 0, m.w, m.d, (cx, len, f) => {
      const r = rng(pl.seed + (f === 'L' ? 1 : 2)), n = Math.ceil(len * (.6 + 2 * wild));
      for (let i = 0; i < n; i++) {
        let u = r() * len, v = 0; const top = H * (.2 + Math.pow(r(), 1.5) * .8) * (i % 3 ? 1 : .5) * (.45 + .55 * wild), dir = (r() - .5) * .05;
        while (v < top) { const s = (.085 - .045 * v / top) * (.7 + r() * .7); leaf(cx, f, r); for (let k = 0; k < 2; k++) { cx.beginPath(); cx.arc(Math.max(.03, Math.min(len - .03, u + (r() - .5) * .16)), v + r() * .06, s, 0, 7); cx.fill(); } v += .055; u += dir + (r() - .5) * .05; }
      }
    });
    if (wild < .5) return;
    const seen = new Set();
    for (const v of pl.vols) { // terraces and eaves
      if (v.z0 === undefined || v.round || seen.has(v.x + ',' + v.y + v.h)) continue; seen.add(v.x + ',' + v.y + v.h);
      const r = rng(pl.seed + v.h * 90 + v.x * 31);
      g.walls(v.x, v.y, v.h, v.w, v.d, (cx, len, f) => { for (let u = .06; u < len; u += .1 + r() * .22 / wild) { const drop = (.1 + Math.pow(r(), 2) * 1.1) * wild * Math.min(1, (v.h - v.z0) / 1.2); for (let q = -.05; q < drop; q += .05) { leaf(cx, f, r); cx.beginPath(); cx.arc(u + (r() - .5) * .05, .03 - q, .055 * (1 - .6 * Math.max(0, q) / drop) + .012, 0, 7); cx.fill(); } } });
    }
    const r = rng(pl.seed + 9), e = 1.84;
    if (wild > .8) for (const v of pl.vols) if (v.z0 !== undefined && !v.round && r() < .6) sapling(g, v.x + v.w - .1, v.y + v.d * (.25 + r() * .5), v.h, .5 + r() * .25, r);
    for (let i = 0; i < 26 * wild; i++) { const side = r() < .5, u = -e + r() * e * 2, o = r(), x = side ? m.x + m.w + .06 + o * Math.max(.1, e - m.x - m.w) : u, y = side ? u : m.y + m.d + .06 + o * Math.max(.1, e - m.y - m.d); if (x > e || y > e || (side && y > m.y + m.d + .1 && o > .5)) continue;
      const q = g.pt(x, y, 0), k = r(); if (k < .12) g.box(x, y, 0, .08 + r() * .12, .08 + r() * .1, .05 + r() * .06, '#c9bda2'); else if (k < .5) g.bush(x, y, 0, .07 + r() * .12 * wild, IVY[Math.floor(r() * 5)]);
      else { g.ctx.lineWidth = .02; for (let b = 0; b < 6; b++) { const a = (b - 2.5) * .05, h = .14 + r() * .2 * wild; g.ctx.strokeStyle = g.col(IVY[b % 5], .5); g.ctx.beginPath(); g.ctx.moveTo(q[0] + a * .5, q[1]); g.ctx.quadraticCurveTo(q[0] + a, q[1] - h * .6, q[0] + a * 2.2, q[1] - h); g.ctx.stroke(); if (b % 3 === 1) dot(g, [q[0] + a * 2.2, q[1] - h], .032, g.col(BLOOM[Math.floor(r() * 4)], .8)); } } }
    if (wild > .8) { sapling(g, m.x + m.w + .2, m.y + m.d * .3, 0, 1.05, r); sapling(g, m.x + m.w * .2, Math.min(1.75, m.y + m.d + .22), 0, .8, r); }
  }
  function sapling(g, x, y, z, s, r) {
    const [a, b] = g.pt(x, y, z), c = g.ctx, t = [a + (r() - .3) * .2 * s, b - .75 * s]; c.strokeStyle = g.col('#7a5f49', .4); c.lineWidth = .05 * s; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a, b - .4 * s, ...t); c.stroke();
    for (let i = 0; i < 9; i++) { const q = i / 9 * 6.3, d = i % 2 ? .22 : .1; dot(g, [t[0] + Math.cos(q) * d * s, t[1] + Math.sin(q) * d * .8 * s], (.17 - .04 * (i % 3)) * s, g.col(IVY[i % 5], i % 2 ? .1 : .7)); }
  }

  /* Graffiti: bright paint on tired walls. */
  const INK = ['#e8604c', '#f2b632', '#3aa6a0', '#d9679e', '#5b7fd1', '#f0803c'], TAGS = ['HELLO', 'BRB', 'WILD', 'ZZZ', 'LATER', 'OH WELL', 'NAP TIME'];
  function graffiti(g, pl) {
    const m = pl.main, r = rng(pl.seed + 77), H = Math.min(1.5, (pl.vols.find(q => q.z0 === 0) || pl.vols[0]).h), ink = k => INK[(k + pl.seed) % 6], paint = (k, f) => g.col(ink(k), f === 'L' ? .75 : .5);
    const word = (c, f, t, x, y, w, h, k) => { // fat letters, dark edge, a highlight and a few drips
      c.save(); c.translate(x, y); c.rotate(.07); c.scale(1, -1); c.font = '900 italic 60px "Arial Black",Impact,sans-serif'; c.textBaseline = 'alphabetic'; const q = Math.min(w / (c.measureText(t).width + 12), h / 48); c.scale(q, q); c.lineJoin = 'round';
      c.strokeStyle = g.col('#fff8ea', f === 'L' ? .9 : .6); c.lineWidth = 24; c.strokeText(t, 6, 0); c.strokeStyle = g.col('#2c3040', .5); c.lineWidth = 13; c.strokeText(t, 6, 0); c.fillStyle = paint(k, f); c.fillText(t, 6, 0);
      c.save(); c.beginPath(); c.rect(-20, -60, 900, 30); c.clip(); c.globalAlpha = .4; c.fillStyle = '#fff8e0'; c.fillText(t, 6, 0); c.restore();
      const W = c.measureText(t).width; c.fillStyle = paint(k, f); for (let i = 0; i < 3; i++) c.fillRect(W * (.15 + i * .3), 0, 4, 14 + r() * 26); c.restore();
    };
    const flower = (c, f, x, y, s, k) => { c.lineWidth = s * .16; c.strokeStyle = g.col('#4f8f5c', .6); c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x + s * .3, y - s * 1.6, x, Math.max(.02, y - s * 2.6)); c.stroke(); c.fillStyle = paint(k, f); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; c.beginPath(); c.arc(x + Math.cos(a) * s * .68, y + Math.sin(a) * s * .68, s * .42, 0, 7); c.fill(); } c.fillStyle = g.col('#fff3cf', .8); c.beginPath(); c.arc(x, y, s * .52, 0, 7); c.fill(); c.fillStyle = g.col('#2c3040', .5); for (const d of [-.18, .18]) { c.beginPath(); c.arc(x + d * s, y + s * .1, s * .07, 0, 7); c.fill(); } c.strokeStyle = g.col('#2c3040', .5); c.lineWidth = s * .08; c.beginPath(); c.arc(x, y, s * .26, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); };
    const face = (c, len, f) => {
      const t = TAGS[(pl.seed + (f === 'L' ? 0 : 3)) % 7];
      if (f === 'L') { word(c, f, t, .1, H * .14, Math.min(1.25, len * .5), H * .34, 0); if (len > 1.5) flower(c, f, len - .34, H * .52, Math.min(.24, H * .2), 3); }
      else { word(c, f, t, len * .3, H * .3, Math.min(1.7, len * .62), H * .42, 1); c.strokeStyle = paint(4, f); c.lineWidth = .045; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(len * .12 + Math.cos(i * .5) * (.02 + i * .005), H * .5 + Math.sin(i * .5) * (.02 + i * .005)); c.stroke(); }
    };
    if (!m.round) { g.walls(m.x, m.y, 0, m.w, m.d, face); return; }
    const R = m.w / 1.6, cx = m.x + m.w / 2, cy = m.y + m.d / 2, [a, b] = g.pt(cx, cy, 0); // round walls: paint two flat patches that follow the curve
    for (const [q, f] of [[1.05, 'L'], [2.1, 'R']]) { const c = g.ctx; c.save(); c.transform(1, Math.cos(q) * .5, 0, -1, a - Math.cos(q) * R * E - .5, b + Math.sin(q) * R * F - Math.cos(q) * .25); f === 'L' ? word(c, f, TAGS[pl.seed % 7], 0, H * .2, .9, H * .32, 0) : flower(c, f, .5, H * .5, .2, 3); c.restore(); }
  }

  /* What a near-perfect score adds: pennants, flower beds and brass lamps. */
  function honours(g, pl) {
    const m = pl.main, H = Math.min(2.6, (pl.vols.find(q => q.z0 === 0) || pl.vols[0]).h), c = g.ctx;
    if (!m.round) g.walls(m.x, m.y, 0, m.w, m.d, (cx, len, f) => { for (const u of [.07, len - .25]) { const l = Math.min(1.3, H * .55), y = H - .12; cx.fillStyle = g.col('#c4523f', f); cx.beginPath(); cx.moveTo(u, y); cx.lineTo(u + .18, y); cx.lineTo(u + .18, y - l); cx.lineTo(u + .09, y - l + .1); cx.lineTo(u, y - l); cx.fill(); cx.fillStyle = g.col('#e3b04b', f); cx.fillRect(u - .03, y, .24, .035); cx.beginPath(); cx.arc(u + .09, y - l * .4, .05, 0, 7); cx.fill(); } });
    const e = 1.78, bed = (x, y, i) => { g.bush(x, y, 0, .1, i % 2 ? '#7d9a6c' : '#6f8f5c'); const q = g.pt(x, y, .12); dot(g, [q[0] - .04, q[1]], .042, g.col(BLOOM[i % 4], .85)); dot(g, [q[0] + .045, q[1] + .03], .038, g.col(BLOOM[(i + 1) % 4], .85)); };
    for (let i = 0; i < 9; i++) { const u = -e + i * .3; bed(e, u, i); } for (let i = 0; i < 9; i++) { const u = -e + i * .3; if (Math.abs(u) > .3) bed(u, e, i + 1); }
    for (const [x, y] of [[e, .98], [.98, e]]) { g.post(x, y, 0, .62, .045, '#b98a35'); const q = g.pt(x, y, .68); if (g.env.night > .3) { c.fillStyle = 'rgba(255,214,130,.3)'; c.beginPath(); c.arc(q[0], q[1], .26, 0, 7); c.fill(); } dot(g, q, .09, g.env.night > .3 ? '#ffe3a1' : g.col('#fff3cf', .9)); }
  }
  /* Finishing touches that depend on the look the score has earned. */
  function dress(g, pl, look) {
    if (look === 'landmark') honours(g, pl); else if (look === 'modest') ivy(g, pl, .3); else if (look === 'overgrown') ivy(g, pl, .7); else if (look === 'abandoned') { ivy(g, pl, 1); graffiti(g, pl); }
  }

  /* The site itself: hoarding, sand, timber, a cabin. */
  function siteFloor(g, seed) {
    const r = rng(seed); g.slab(-1.95, -1.95, .004, 3.9, 3.9, '#dcc39b');
    for (let i = 0; i < 14; i++) { const [x, y] = g.pt(-1.7 + r() * 3.4, -1.7 + r() * 3.4, 0); g.ctx.fillStyle = g.col('#cbae82', 'T', .7); g.ctx.beginPath(); g.ctx.ellipse(x, y, .1 + r() * .3, .05 + r() * .12, 0, 0, 7); g.ctx.fill(); }
  }
  function siteStuff(g, pl, back) {
    const H = '#f0e2c6';
    const fence = (x, y, w, d) => { g.box(x, y, 0, w, d, .17, H, '#c4684a'); };
    if (back) { fence(-1.95, -1.95, .05, 3.9); fence(-1.95, -1.95, 3.9, .05); return; }
    const m = pl.main, fx = m.x + m.w + .25, fy = m.y + m.d + .25;
    if (fy < 1.55) { g.box(-1.6, Math.min(1.45, fy + .1), 0, .62, .34, .3, '#7f9c8a', '#e9dcc2'); g.wallL(-1.5, Math.min(1.45, fy + .1) + .34, .1, (c, f) => g.pane(c, 0, 0, .18, .12, f, .001)); g.cone(.9, 1.55, 0, .26, .2, '#e2c893'); for (let i = 0; i < 3; i++) g.box(-.3, 1.42 + i * .1, 0, .7, .07, .06 + (i % 2) * .05, '#c79a68'); }
    if (fx < 1.6) g.box(1.5, -.9, 0, .28, .5, .2, '#c9785a', '#dc9a7c');
    fence(1.9, -1.95, .05, 3.9); fence(-1.95, 1.9, 1.5, .05); fence(.45, 1.9, 1.5, .05);
  }

  window.Build = { plan, structure, progress, ruinLevel, dress, siteFloor, siteStuff, IVY };
})();
