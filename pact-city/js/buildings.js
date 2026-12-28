/* PACiTy: architecture. plan(pact) returns an ordered list of parts, each with the moment (0..1) at which it is built. */
(function () {
  'use strict';
  const { G, C, S, E, F, FH } = window.Iso, { rng, hash, css } = window.Light, M = window.Model;
  const TINT = ['#7ea3ba', '#8fb0a8', '#7c93b4', '#a8a290'];
  const at = (a, r) => a[Math.floor(r() * a.length)];

  class Plan {
    constructor(seed) { this.seed = seed; this.r = rng(seed); this.parts = []; this.vols = []; this.live = []; this.garden = []; this.top = 0; this.peak = 0; }
    add(z, draw) { this.parts.push({ z0: z, z1: z, draw }); }
    fin(draw) { this.parts.push({ fin: true, draw }); }
    vol(x, y, w, d, h, round, z0) { this.vols.push({ x, y, w, d, h, round, z0 }); this.peak = Math.max(this.peak, h); }
    lift(z) { this.peak = Math.max(this.peak, z); }
    /* A stack of storeys. Each one is a part, and can be drawn half-raised or broken. */
    floors({ x, y, z = 0, w, d, n, h = FH, col, win = 'grid', ground, tint, fin, trim, line = true, top, green, extra, posts, bar, deck }) {
      for (let i = 0; i < n; i++) {
        const zi = z + i * h, key = this.seed % 997 + i * 31.7 + x * 17 + y * 5 + z * 3, st = i === 0 && z === 0 && ground ? ground : win;
        this.parts.push({
          z0: zi, z1: zi + h,
          draw: g => {
            if (deck) g.box(x - .03, y - .03, zi, w + .03 + deck, d + .03 + deck, .05, '#c99a68', '#dcb586');
            g.box(x, y, zi, w, d, h, col, top);
            g.walls(x, y, zi, w, d, (c, len, f) => {
              if (st === 'glass') g.glass(c, len, h, f, key, tint || TINT[0], fin, bar);
              else if (st === 'shoji' || st === 'koshi') g.screen(c, len, h, f, key, st, st === 'koshi' ? '#6b4c3a' : '#8a6248');
              else if (st) g.row(c, len, h, st, f, key, trim);
              if (posts) { c.fillStyle = g.col(posts, f); for (const u of [0, len - .08]) c.fillRect(u, 0, .08, h); c.fillRect(0, h - .06, len, .06); }
              else if (line && st !== 'glass') { c.fillStyle = g.col(trim || '#fff8ea', f, .7); c.fillRect(0, h - .03, len, .03); }
              if (extra) extra(g, c, len, f, i, h);
              if (g.tags && zi < 1.75) g.tags(c, len, h, f, key, i);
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
    /* Temple parts. A skirt is the roof between two storeys; it returns the height at which the next storey stands. */
    skirt(a, b, z, h, o = {}) { const { out = .28 } = o, s = o.side ?? out; this.add(z, g => { g.eaveShade(a[0], a[1], z, a[2], a[3], .16 + out * .5); g.slab(b[0], b[1], z + h, b[2], b[3], '#5d6470'); g.loft([a[0] - s, a[1] - out, a[0] + a[2] + s, a[1] + a[3] + out], [b[0], b[1], b[0] + b[2], b[1] + b[3]], z, h, o); }); return z + h; }
    temple(x, y, z, w, d, h, axis, o) { this.add(z, g => g.temple(x, y, z, w, d, h, axis, o)); this.vol(x, y, w, d, z + h * .75); this.lift(z + h + .15); this.tip = [x + w / 2, y + d / 2, z + h]; }
    pyramid(x, y, z, w, d, h, o) { this.add(z, g => g.pyramid(x, y, z, w, d, h, o)); this.vol(x, y, w, d, z + h * .6); this.lift(z + h); }
    garden8(x, y, z, w, d, h, col) { // an open storey with trees in it
      this.parts.push({ z0: z, z1: z + h, draw: g => {
        g.box(x - .1, y - .1, z, w + .2, d + .2, .07, '#bd8a5a', '#a9bf86'); const v = .15; g.box(x + v, y + v, z + .07, w - 2 * v - .06, d - 2 * v - .06, h - .07, '#4f5c69'); g.walls(x + v, y + v, z + .07, w - 2 * v - .06, d - 2 * v - .06, (c, len, f) => g.screen(c, len, h - .1, f, this.seed + z, 'koshi')); g.eaveShade(x + v, y + v, z + h, w - 2 * v - .06, d - 2 * v - .06, .3); for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) g.box(x + a * (w - .1), y + b * (d - .1), z + .07, .1, .1, h - .07, col);
        const r = rng(this.seed + 5); for (let i = 0; i < 6; i++) { const s = i % 2, u = .16 + Math.floor(i / 2) * .3 + r() * .08, a = s ? x + w - .02 : x + w * u, b = s ? y + d * u : y + d - .02, k = ['#c9583c', '#7d9a6c', '#e39a55', '#8aa878'][Math.floor(r() * 4)]; g.post(a, b, z + .07, .18, .03, '#6b4c3a'); g.bush(a, b, z + .2, .15, k); }
        g.box(x + w - .1, y + d - .1, z + .07, .1, .1, h - .07, col); } }); return z + h;
    }
    finish() {
      const H = this.top || 1;
      for (const p of this.parts) { p.t0 = p.fin ? .97 : Math.min(.93, .92 * p.z0 / H); p.t1 = p.fin ? .97 : Math.min(.94, .92 * p.z1 / H + (p.z0 === p.z1 ? .004 : 0)); }
      this.tip = this.tip || [this.main.x + this.main.w / 2, this.main.y + this.main.d / 2, this.peak];
      const f = this.vols; this.foot = { x: Math.min(...f.map(v => v.x)), y: Math.min(...f.map(v => v.y)), X: Math.max(...f.map(v => v.x + v.w)), Y: Math.max(...f.map(v => v.y + v.d)) };
      return this;
    }
  }

  /* ---------------- the six families: every one part temple, part tower ---------------- */
  const TILE = ['#41597f', '#4d6479', '#3b5376'], COPPER = '#6b9f8d', RED = '#cf4b33', WOOD = '#bd8a5a', DARK = '#5b4438', PAPER = '#f7efde', GOLD = '#dcb04e', THATCH = '#b99a68', GLASS = ['#6f9fb4', '#7fb0ae', '#7894b8'], BRONZE = '#7a6352';
  const plinth = (p, x, y, w, d, h = .16) => { p.add(0, g => { g.box(x - .16, y - .16, 0, w + .32, d + .32, h * .5, '#bdb8aa', '#d6d0c0'); g.box(x - .08, y - .08, h * .5, w + .16, d + .16, h * .5, '#cbc5b6', '#e2dbc9'); }); return h; };
  const steps = (g, x, Y, w, n = 3) => { for (let i = 0; i < n; i++) g.box(x, Y, 0, w, .12 * (n - i), .05 * (i + 1), '#cbc5b6', '#e2dbc9'); };
  const noren = (g, x, Y, z, w, h, col) => g.wallL(x, Y, z, (c, f) => { const n = 4, s = w / n; for (let i = 0; i < n; i++) { c.fillStyle = g.col(col, f); c.fillRect(i * s + .008, -h, s - .016, h); } c.fillStyle = g.col('#f7efde', f); c.beginPath(); c.arc(w / 2, -h * .5, h * .24, 0, 7); c.fill(); c.fillStyle = g.col(DARK, f); c.fillRect(-.04, -.01, w + .08, .03); });
  const stones = (g, x, y, x2, y2, n = 5) => { for (let i = 0; i < n; i++) { const t = n < 2 ? 0 : i / (n - 1), q = g.pt(x + (x2 - x) * t + (i % 2 ? .05 : -.05), y + (y2 - y) * t, .01); g.ctx.fillStyle = g.col('#cfc9ba', 'T'); g.ctx.beginPath(); g.ctx.ellipse(q[0], q[1], .13, .07, 0, 0, 7); g.ctx.fill(); } };
  const rock = (g, x, y, s) => { const [a, b] = g.pt(x, y, 0), c = g.ctx; c.fillStyle = g.col('#8d8d88', .3); c.beginPath(); c.moveTo(a - s, b); c.quadraticCurveTo(a - s, b - s * .9, a - s * .1, b - s); c.quadraticCurveTo(a + s, b - s * .8, a + s, b); c.quadraticCurveTo(a, b + s * .45, a - s, b); c.fill(); c.fillStyle = g.col('#b3b2a9', 'T'); c.beginPath(); c.ellipse(a - s * .15, b - s * .7, s * .5, s * .24, -.15, 0, 7); c.fill(); };
  const spire = (g, x, y, z, h) => { g.box(x - .09, y - .09, z - .05, .18, .18, .1, GOLD); g.dome(x, y, z + .05, .09, .07, GOLD); g.post(x, y, z + .1, h, .035, '#b98a35'); const c = g.ctx; for (let i = 0; i < 7; i++) { const [a, b] = g.pt(x, y, z + .2 + h * .62 * i / 7), r = .115 - i * .009; c.fillStyle = g.col(GOLD, .75); c.beginPath(); c.ellipse(a, b, r, r * .42, 0, 0, 7); c.fill(); } const [a, b] = g.pt(x, y, z + .1 + h); c.fillStyle = g.col(GOLD, 1); c.beginPath(); c.moveTo(a, b - .16); c.quadraticCurveTo(a + .1, b - .02, a, b + .03); c.quadraticCurveTo(a - .1, b - .02, a, b - .16); c.fill(); };
  const rail = (g, x, y, z, w, d, col, h = .13) => { for (const q of [h, h * .5]) g.line([[x, y + d, z + q], [x + w, y + d, z + q], [x + w, y, z + q]], g.col(col, .7), .022); const n = Math.round(w / .24), m = Math.round(d / .24); for (let i = 0; i <= n; i++) g.post(x + w * i / n, y + d, z, h, .02, col); for (let i = 0; i < m; i++) g.post(x + w, y + d * i / m, z, h, .02, col); };
  const parasol = (g, x, y, z, r, h, col) => { g.post(x, y, z, h, .03, '#8f6f55'); g.cone(x, y, z + h * .82, r, h * .26, col); const [a, b] = g.pt(x, y, z + h * .82), t = g.pt(x, y, z + h * 1.08), c = g.ctx; c.strokeStyle = g.col('#fff2dc', .7, .8); c.lineWidth = .014; for (let i = 0; i <= 6; i++) { const q = Math.PI * i / 6; c.beginPath(); c.moveTo(...t); c.lineTo(a + Math.cos(q) * r * E, b + Math.sin(q) * r * F); c.stroke(); } };
  const tiled = p => at(TILE, p.r);

  const FAMILY = {
    Learning(p, s, n, foot) {
      const tile = tiled(p);
      if (p.band < 1) { // a schoolhouse raised on a stone plinth, a veranda all round
        const w = 1.8, d = 1.3, x = -w / 2, y = -d / 2 - .3, z0 = plinth(p, x - .12, y - .12, w + .24, d + .24);
        p.add(.01, g => { g.box(x - .16, y - .16, z0, w + .32, d + .32, .06, WOOD, '#d3a777'); });
        const z = p.floors({ x, y, z: z0 + .06, w, d, n, h: .42, col: PAPER, win: 'shoji', posts: DARK });
        p.temple(x, y, z, w, d, .95, 'x', { out: .32, col: tile, wall: PAPER, trim: WOOD }); p.main = { x, y, w, d };
        p.fin(g => { steps(g, -.28, y + d + .24, .56); stones(g, 0, y + d + .75, 0, 1.75, 4); g.toro(-.75, 1.05); g.toro(.75, 1.05); g.chochin(-.42, y + d + .14, z - .2); g.chochin(.42, y + d + .14, z - .2); });
        p.kind = 'Temple schoolhouse'; p.garden = [[1.4, -.9], [-1.45, .9]]; return;
      }
      if (p.band < 2) { // glass reading rooms rising out of a scripture hall
        const w = Math.min(2.8, foot + .4), d = Math.min(2.2, foot), x = -w / 2, y = -d / 2 - .3, z0 = plinth(p, x, y, w, d, .22), m = Math.max(1, Math.round(n * .36)), i = .24;
        const z = p.floors({ x, y, z: z0, w, d, n: m, h: .4, col: PAPER, win: 'shoji', posts: RED }), z1 = p.skirt([x, y, w, d], [x + i, y + i, w - 2 * i, d - 2 * i], z, .24, { out: .3, col: tile });
        const z2 = p.floors({ x: x + i, y: y + i, z: z1, w: w - 2 * i, d: d - 2 * i, n: Math.max(1, n - m), col: PAPER, win: 'glass', tint: GLASS[0], bar: WOOD, fin: true });
        p.temple(x + i, y + i, z2, w - 2 * i, d - 2 * i, 1.15, 'x', { out: .36, col: tile, trim: RED }); p.main = { x, y, w, d };
        p.fin(g => { steps(g, -.4, y + d + .16, .8, 4); for (const u of [-.75, .75]) g.toro(u, y + d + .55, 0, 1.15); g.chochin(-.3, y + d + .1, z - .22, .09); g.chochin(.3, y + d + .1, z - .22, .09); });
        p.kind = 'Scripture library'; p.garden = [[-1.6, 1.55], [1.65, 1.55]]; return;
      }
      const w = 3, d = 2.7, x = -1.5, y = -1.6, z0 = plinth(p, x, y, w, d, .24), q = 1.75, tx = -q / 2, ty = y + .45; // a temple in the clouds, carried by a glass shaft
      let z = p.floors({ x, y, z: z0, w, d, n: 2, h: .42, col: PAPER, win: 'shoji', posts: RED }); z = p.skirt([x, y, w, d], [tx, ty, q, q], z, .5, { out: .32, col: tile, lift: .2 });
      const rest = n - 4, m = Math.ceil(rest * .6);
      z = p.floors({ x: tx, y: ty, z, w: q, d: q, n: m, col: PAPER, win: 'glass', tint: GLASS[0], bar: WOOD, fin: true }); z = p.garden8(tx, ty, z, q, q, .72, RED);
      z = p.floors({ x: tx, y: ty, z, w: q, d: q, n: rest - m, col: PAPER, win: 'glass', tint: GLASS[0], bar: WOOD, fin: true });
      p.add(z, g => { g.box(tx - .1, ty - .1, z, q + .2, q + .2, .08, WOOD, '#d3a777'); rail(g, tx - .08, ty - .08, z + .08, q + .16, q + .16, RED); });
      z = p.floors({ x: tx + .1, y: ty + .1, z: z + .08, w: q - .2, d: q - .2, n: 1, h: .74, col: PAPER, win: 'shoji', posts: RED }); z = p.skirt([tx + .1, ty + .1, q - .2, q - .2], [tx + .32, ty + .32, q - .64, q - .64], z, .24, { out: .34, col: tile, lift: .18 });
      z = p.floors({ x: tx + .32, y: ty + .32, z, w: q - .64, d: q - .64, n: 1, h: .5, col: PAPER, win: 'shoji', posts: RED }); p.temple(tx + .32, ty + .32, z, q - .64, q - .64, 1, 'x', { out: .36, col: tile, trim: RED, lift: .2 });
      p.main = { x, y, w, d }; p.fin(g => { steps(g, -.5, y + d + .16, 1, 4); for (const u of [-.85, .85]) g.toro(u, y + d + .5, 0, 1.2); });
      p.kind = 'Sky temple university'; p.garden = [[-1.7, 1.7], [1.7, 1.7]];
    },

    Work(p, s, n, foot) {
      const tile = tiled(p), tint = at(GLASS, p.r);
      if (p.band < 1) { // merchant's house with a glass workshop
        const w = 1.45, d = 1.7, x = -1.15, y = -1.05, X = x + w, z = p.floors({ x, y, w, d, n, h: .44, col: '#e9dcc4', win: 'koshi', posts: DARK }), m = Math.max(1, n - 1);
        const za = p.floors({ x: X, y: y + .3, w: .95, d: 1.2, n: m, h: .42, col: PAPER, win: 'glass', tint, bar: DARK });
        p.add(za, g => { g.box(X, y + .24, za, 1.02, 1.32, .07, DARK, '#cdbf9f'); g.hedge(X + .62, y + .38, za + .07, .28, 1.04, .1); });
        p.temple(x, y, z, w, d, .85, 'y', { out: .24, col: tile, wall: '#e9dcc4', trim: DARK, lift: .1 }); p.main = { x, y, w, d };
        p.fin(g => { noren(g, x + .4, y + d + .02, .37, .62, .17, '#34507a'); stones(g, x + .7, y + d + .2, x + .7, 1.75, 4); g.toro(.35, 1.15); });
        p.kind = 'Merchant studio'; p.garden = [[1.45, 1.1], [-1.5, 1.35]]; return;
      }
      if (p.band < 2) { // offices in a great timber frame, a garden cut through the middle
        const w = Math.min(2.6, foot + .2), d = w * .84, x = -w / 2, y = -d / 2 - .2, z0 = plinth(p, x, y, w, d, .2), m = Math.max(1, Math.round((n - 1) * .55));
        const frame = (g, c, len, f, i, h) => { c.strokeStyle = g.col(WOOD, f); c.lineWidth = .06; const k = Math.max(2, Math.round(len / .85)), u = len / k; c.beginPath(); for (let q = 0; q < k; q++) { const up = (q + i) % 2; c.moveTo(q * u, up ? 0 : h); c.lineTo((q + 1) * u, up ? h : 0); } c.stroke(); c.fillStyle = g.col(WOOD, f); for (const q of [0, len - .08]) c.fillRect(q, 0, .08, h); c.fillRect(0, 0, len, .06); };
        let z = p.floors({ x, y, z: z0, w, d, n: m, h: .4, col: PAPER, win: 'glass', tint, bar: BRONZE, extra: frame }); z = p.garden8(x, y, z, w, d, .66, WOOD);
        z = p.floors({ x, y, z, w, d, n: Math.max(1, n - 1 - m), h: .4, col: PAPER, win: 'glass', tint, bar: BRONZE, extra: frame }); p.temple(x, y, z, w, d, 1.05, 'x', { out: .42, col: tile, trim: WOOD, lift: .2 }); p.main = { x, y, w, d };
        p.fin(g => { steps(g, -.35, y + d + .16, .7); noren(g, -.3, y + d + .02, .54, .6, .16, RED); for (const u of [-.7, .7]) g.toro(u, y + d + .5); });
        p.kind = 'Timber-frame offices'; p.garden = [[-1.6, 1.6], [1.65, 1.6]]; return;
      }
      p.add(0, g => g.ishigaki(-1.75, -1.75, 0, 3.5, 3.5, .85, .3)); p.vol(-1.75, -1.75, 3.5, 3.5, .85); // castle keep, forty storeys up
      const W = [2.7, 2.2, 1.75, 1.3], share = [.24, .26, .26, .24]; let z = .85, left = n - 2;
      W.forEach((w, i) => {
        const m = i === 3 ? Math.max(1, left) : Math.max(1, Math.round((n - 2) * share[i])); left -= m; const a = -w / 2, v = W[i + 1] || w;
        z = p.floors({ x: a, y: a, z, w, d: w, n: m, col: PAPER, win: 'glass', tint, bar: '#efe6d2', fin: true, line: false, extra: (g, c, len, f, k, h) => { c.fillStyle = g.col('#fbf5e8', f); for (const u of [0, len - .16]) c.fillRect(u, 0, .16, h); } });
        const zt = z; if (i < 3) { z = p.skirt([a, a, w, w], [-v / 2, -v / 2, v, v], zt, .3, { out: .24, col: tile, lift: .15 }); if (i < 2) p.add(zt + .001, g => { const q = w * .36, e = w / 2; g.gable(-q / 2, e - .3, zt + .04, q, .42, .36, 'y', { col: tile, over: .05, trim: tile, horns: false }); g.gable(e - .3, -q / 2, zt + .04, .42, q, .36, 'x', { col: tile, over: .05, trim: tile, horns: false }); }); }
      });
      p.add(z, g => { g.box(-.78, -.78, z, 1.56, 1.56, .07, DARK, '#d3a777'); rail(g, -.76, -.76, z + .07, 1.52, 1.52, RED); }); z = p.floors({ x: -.6, y: -.6, z: z + .07, w: 1.2, d: 1.2, n: 1, h: .46, col: PAPER, win: 'shoji', posts: DARK });
      p.temple(-.6, -.6, z, 1.2, 1.2, 1.05, 'x', { out: .34, col: tile, trim: GOLD, lift: .2 }); p.main = { x: -1.6, y: -1.6, w: 3.2, d: 3.2 };
      p.fin(g => { for (const u of [-.5, .5]) g.toro(u, 1.8, 0, 1.1); }); p.kind = 'Castle tower'; p.garden = [[-1.85, 1.85], [1.85, 1.85]];
    },

    Creative(p, s, n, foot) {
      const tile = tiled(p);
      if (p.band < 1) { // steep thatch over a potter's workshop
        const w = 1.7, d = 1.75, x = -w / 2 - .1, y = -d / 2 - .2, z0 = plinth(p, x, y, w, d, .12), z = p.floors({ x, y, z: z0, w, d, n: Math.max(1, n - 1), h: .44, col: '#efe2c8', win: 'shoji', posts: DARK }), h = .55 + n * .3;
        p.add(z, g => { g.eaveShade(x, y, z, w, d, .3); g.gable(x - .12, y, z - .08, w + .24, d, h, 'y', { col: THATCH, wall: '#e6d3ae', curve: .1, over: .16, trim: DARK, thick: .13, ribs: .07, horns: false }); g.wallL(x + w / 2 - .28, y + d + .005, z + .1, (c, f) => g.screen(c, .56, .34, f, p.seed, 'shoji')); g.line([[x + w / 2, y - .1, z + h + .1], [x + w / 2, y + d + .14, z + h + .1]], g.col(DARK, .5), .1); });
        p.lift(z + h + .1); p.vol(x, y, w, d, z + h * .6); p.tip = [x + w / 2, y + d, z + h]; p.main = { x, y, w, d };
        p.fin(g => { stones(g, x + w / 2, y + d + .25, x + w / 2, 1.75, 4); for (const [a, b, r, k] of [[1.15, .55, .13, '#3f6377'], [1.4, .75, .1, '#a9553c'], [1.12, .9, .09, '#d9cbb0']]) { g.cyl(a, b, 0, r * .7, r * 1.1, k, k, r); g.cyl(a, b, r * 1.1, r, r * .6, k, '#2f3138', r * .6); } g.dome(1.3, -.3, 0, .36, .42, '#c08a68'); g.box(1.22, -.65, .3, .16, .16, .55, '#a8745a'); });
        p.live.push({ type: 'steam', at: [1.3, -.57, .9] }); p.kind = "Potter's farmhouse"; p.garden = [[1.45, 1.4], [-1.55, 1.1]]; return;
      }
      if (p.band < 2) { // kabuki theatre
        const w = Math.min(2.9, foot + .4), x = -w / 2, y = -1.55, d = 1.45, D = .95, Y = y + d + D, z0 = plinth(p, x, y, w, d + D, .16), m = Math.max(1, Math.round(n * .36)), front = at([PAPER, '#f3dfbf'], p.r);
        const zb = p.floors({ x, y, z: z0, w, d, n, h: .38, col: front, win: 'koshi', posts: RED }), z = p.floors({ x, y: y + d, z: z0, w, d: D, n: m, h: .46, col: front, win: 'shoji', posts: RED });
        p.skirt([x, y + d, w, D], [x + .1, y + d, w - .2, .02], z, .42, { out: .26, col: tile });
        p.add(z + .001, g => { const q = w * .56, N = 18, f = u => .5 * Math.pow(Math.sin(Math.PI * u), 1.5) + .07 * Math.pow(Math.abs(2 * u - 1), 4), X = u => -q / 2 + q * u, A = Y - .55, B = Y + .36, z1 = z + .05; // rolling gable
          for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N; g.poly([[X(u), A, z1 + f(u)], [X(v), A, z1 + f(v)], [X(v), B, z1 + f(v)], [X(u), B, z1 + f(u)]], g.col(tile, i < N / 2 ? g.env.kT * .5 + .1 : g.env.kT * .4 + g.env.kR * .5)); }
          const up = [], dn = []; for (let i = 0; i <= N; i++) { up.push([X(i / N), B, z1 + f(i / N)]); dn.unshift([X(i / N), B, z1 + f(i / N) - .1]); } g.poly([[X(0), B, z1 - .1], ...up, [X(1), B, z1 - .1]], g.col('#6a2a22', 'L')); g.poly([...up, ...dn], g.col(GOLD, 'L')); g.line(up, g.col(tile, .9), .06); const [a, b] = g.pt(0, B, z1 + .16); g.ctx.fillStyle = g.col(GOLD, .9); g.ctx.beginPath(); g.ctx.arc(a, b, .09, 0, 7); g.ctx.fill();
          for (const u of [.04, .96]) g.box(X(u) - .05, B - .1, 0, .1, .1, z1 - .06, RED); });
        p.temple(x, y, zb, w, d, 1, 'x', { out: .32, col: tile, trim: RED, lift: .18 }); p.main = { x, y, w, d: d + D };
        p.fin(g => { const k = Math.floor(w / .3); for (let i = 0; i < k; i++) g.chochin(x + .15 + i * (w - .3) / (k - 1), Y + .4, z - .16, .075, i % 2 ? '#fbf1dd' : '#d9482f'); for (let i = 0; i < 3; i++) { const a = x + w + .22, b = y + .5 + i * .62, col = [RED, '#34507a', '#e0a63c'][i]; g.post(a, b, 0, 1.35, .03, '#8f6f55'); g.poly([[a, b, 1.3], [a, b - .26, 1.3], [a, b - .26, .3], [a, b, .3]], g.col(col, 'R')); g.line([[a, b - .13, 1.15], [a, b - .13, .5]], g.col('#fbf1dd', 'R'), .05); } });
        p.kind = 'Kabuki theatre'; p.garden = [[-1.75, 1.7], [1.75, 1.7]]; return;
      }
      const B = [[3, 2.8, 0, 0, 'shoji'], [2.25, 2.1, -.22, .12, 'glass'], [2.45, 1.75, .2, -.12, 'koshi'], [1.75, 1.8, -.1, .1, 'glass'], [1.4, 1.3, .12, -.05, 'shoji']]; let z = 0, done = 0; // pavilions stacked like lacquer boxes
      const R = B.map(([w, d, ox, oy]) => [ox - w / 2, oy - d / 2, w, d]);
      B.forEach(([w, d, , , win], i) => {
        const m = Math.max(1, Math.round((i + 1) * n / 5) - done), r = R[i]; done += m; z = p.floors({ x: r[0], y: r[1], z, w, d, n: m, h: .38, col: i % 2 ? PAPER : '#f3e6cc', win, tint: GLASS[1], bar: i === 1 ? RED : WOOD, fin: true, posts: win === 'glass' ? 0 : i === 2 ? DARK : RED });
        const zt = z; if (i < 4) { const q = R[i + 1]; z = p.skirt(r, [q[0], q[1], q[2], q[3]], zt, .26, { out: .24, col: i % 2 ? COPPER : tile, lift: .16 }); }
      });
      const t = R[4]; p.temple(t[0], t[1], z, t[2], t[3], 1.05, 'y', { out: .36, col: tile, trim: RED, lift: .22 }); p.main = { x: -1.5, y: -1.4, w: 3, d: 2.8 };
      p.fin(g => { g.torii(0, 1.72, 0, .75, .72); g.toro(-1.2, 1.7); g.toro(1.2, 1.7); }); p.kind = 'Stacked pavilion museum'; p.garden = [[-1.75, 1.75], [1.75, 1.75]];
    },

    Health(p, s, n, foot) {
      const tile = tiled(p);
      const pool = (g, x, y, rx, ry) => { const c = g.ctx, [a, b] = g.pt(x, y, .01); for (const [k, col] of [[1.16, '#c9c4b5'], [1, '#6fb7b9'], [.62, '#93d0cb']]) { c.fillStyle = g.col(col, 'T'); c.beginPath(); c.ellipse(a, b, rx * k, ry * k, 0, 0, 7); c.fill(); } for (let i = 0; i < 9; i++) { const q = i / 9 * 6.28 + .3, [u, v] = [Math.cos(q) * rx * 1.12, Math.sin(q) * ry * 1.12]; rock(g, x + (u / C + v / S) / 2, y + (v / S - u / C) / 2, .09 + hash(p.seed + i) * .07); } };
      if (p.band < 1) { // hot spring
        const w = 2.1, d = 1.35, x = -w / 2 - .1, y = -1.2, z0 = plinth(p, x, y, w, d, .14), z = p.floors({ x, y, z: z0, w, d, n, h: .42, col: '#eadcc2', win: 'koshi', ground: 'shoji', posts: DARK });
        p.temple(x, y, z, w, d, .85, 'x', { out: .3, col: COPPER, trim: WOOD }); p.main = { x, y, w, d };
        p.fin(g => { noren(g, -.62, y + d + .02, .52, .7, .2, '#34507a'); pool(g, .35, .98, .82, .4); stones(g, -.95, y + d + .3, -.95, 1.7, 4); g.toro(1.45, .15); g.box(-1.75, .75, 0, .05, 1, .3, '#a9b070', '#c6ca8c'); });
        for (const q of [[.1, .95], [.65, 1]]) p.live.push({ type: 'steam', at: [...q, .1] }); p.kind = 'Hot-spring bathhouse'; p.garden = [[1.55, -.8], [-1.55, .45]]; return;
      }
      if (p.band < 2 && p.seed % 2) { // eight-sided martial arts hall
        const R = Math.min(1.62, .95 + foot * .24), m = Math.max(1, Math.round(n * .3)), k = Math.max(1, Math.round(n * .2)); p.add(0, g => { g.drum8(0, 0, 0, R + .18, .1, '#bdb8aa'); g.drum8(0, 0, .1, R + .08, .1, '#cbc5b6'); });
        const tier = (z, r, q, h, st) => { for (let i = 0; i < q; i++) { const zi = z + i * h, key = p.seed % 900 + i * 37 + z * 11; p.parts.push({ z0: zi, z1: zi + h, draw: g => g.drum8(0, 0, zi, r, h, PAPER, (c, len, f) => { g.screen(c, len, h, f, key + len, st, st === 'koshi' ? DARK : RED); c.fillStyle = g.col(RED, f); for (const u of [0, len - .06]) c.fillRect(u, 0, .06, h); if (g.tags && zi < .9) g.tags(c, len, h, f, key + f * 90, i); }), grow: (g, f) => g.drum8(0, 0, zi, r, h * f, '#d9c6a8') }); } p.vol(-r, -r, 2 * r, 2 * r, z + q * h, r, z); p.top = z + q * h; return p.top; };
        const z = tier(.2, R, m, .5, 'shoji'); p.add(z, g => g.roof8(0, 0, z, R + .36, R * .66, .42, { col: tile })); const z2 = tier(z + .42, R * .66, k, .42, 'koshi');
        p.add(z2, g => { g.roof8(0, 0, z2, R * .66 + .38, .1, .85, { col: tile, lift: .18 }); const [a, b] = g.pt(0, 0, z2 + .93), c = g.ctx; c.fillStyle = g.col(GOLD, .9); c.beginPath(); c.moveTo(a, b - .36); c.bezierCurveTo(a + .06, b - .22, a + .19, b - .2, a + .15, b); c.quadraticCurveTo(a, b + .09, a - .15, b); c.bezierCurveTo(a - .19, b - .2, a - .06, b - .22, a, b - .36); c.fill(); });
        p.lift(z2 + 1.3); p.tip = [0, 0, z2 + 1.2]; p.main = { x: -R * .8, y: -R * .8, w: R * 1.6, d: R * 1.6, round: 1 }; p.fin(g => { for (const [a, b] of [[-.55, 1.72], [.55, 1.72], [1.72, .55]]) g.toro(a, b); });
        p.kind = 'Martial arts hall'; p.garden = [[1.75, 1.75], [-1.75, 1.75], [1.75, -1.75]]; return;
      }
      if (p.band < 2) { // sports hall under one sweeping roof
        const w = Math.min(2.7, foot + .3), d = 1.9, x = -w / 2, y = -1.5, z0 = plinth(p, x, y, w, d, .2), lo = Math.max(1, Math.round(n * .22)), za = p.floors({ x, y, z: z0, w, d, n: lo, h: .46, col: PAPER, win: 'koshi', posts: WOOD }), zb = p.skirt([x, y, w, d], [x + .2, y + .2, w - .4, d - .4], za, .24, { out: .28, col: COPPER }), z = p.floors({ x: x + .2, y: y + .2, z: zb, w: w - .4, d: d - .4, n: Math.max(1, Math.round(n * .42)), h: .46, col: PAPER, win: 'glass', tint: GLASS[1], bar: WOOD, fin: true, posts: WOOD });
        p.temple(x + .2, y + .2, z, w - .4, d - .4, 1.35, 'y', { out: .55, col: COPPER, wall: PAPER, trim: WOOD, lift: .24 }); p.main = { x, y, w, d };
        p.fin(g => { steps(g, -.45, y + d + .16, .9); g.box(x, 1.02, 0, w, .68, .05, '#bdb8aa', '#e2dbc9'); g.slab(x + .1, 1.12, .055, w - .2, .48, '#6fb7b9'); for (const v of [1.28, 1.44]) g.line([[x + .1, v, .06], [x + w - .1, v, .06]], g.col('#f7efde', 'T'), .02); });
        p.kind = 'Dojo and swimming hall'; p.garden = [[1.75, .6], [-1.75, .4]]; return;
      }
      const w = 2.35, a = -w / 2, z0 = plinth(p, a - .3, a - .3, w + .6, w + .6, .2), half = Math.ceil(n * .55); // a vertical forest with a bathhouse in its crown
      let z = p.floors({ x: a, y: a, z: z0, w, d: w, n: half, col: '#efe3cb', win: 'koshi', ground: 'shoji', deck: .16, green: .55 }); z = p.garden8(a, a, z, w, w, .72, WOOD); const v = 1.9, b = -v / 2;
      z = p.floors({ x: b, y: b, z, w: v, d: v, n: n - half - 1, col: '#efe3cb', win: 'glass', tint: GLASS[1], bar: WOOD, deck: .16, green: .5 });
      p.add(z, g => { g.box(b - .2, b - .2, z, v + .4, v + .4, .1, WOOD, '#d3a777'); g.box(b + .1, b + .1, z + .1, v - .2, v - .2, .1, '#bdb8aa'); g.slab(b + .18, b + .18, z + .205, v - .36, v - .36, '#6fb7b9'); rail(g, b - .18, b - .18, z + .1, v + .36, v + .36, WOOD); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.post(b + .06 + i * (v - .12), b + .06 + j * (v - .12), z + .1, .85, .08, RED); });
      p.temple(b, b, z + .92, v, v, 1.15, 'x', { out: .4, col: COPPER, trim: RED, lift: .24 }); p.vol(b, b, v, v, z + 1.3); p.live.push({ type: 'steam', at: [b + v, b + v * .5, z + .35] }, { type: 'steam', at: [b + v * .4, b + v, z + .35] });
      p.main = { x: a, y: a, w, d: w }; p.fin(g => { for (const u of [-.6, .6]) g.toro(u, 1.7, 0, 1.1); }); p.kind = 'Forest spa tower'; p.garden = [[-1.75, 1.75], [1.75, 1.75], [1.75, -1.6]];
    },

    Relationships(p, s, n, foot) {
      const tile = tiled(p);
      if (p.band < 1) {
        if (p.seed % 2) { // tea house
          const w = 1.5, d = 1.3, x = -w / 2 - .25, y = -d / 2 - .5, z0 = plinth(p, x, y, w, d, .16), z = p.floors({ x, y, z: z0, w, d, n, h: .4, col: '#efe0c2', win: 'shoji', posts: DARK });
          p.temple(x, y, z, w, d, .85, 'y', { out: .34, col: tile, trim: DARK, lift: .15 }); p.main = { x, y, w, d }; p.live.push({ type: 'steam', at: [.95, .92, .4] });
          p.fin(g => { g.box(x, y + d + .08, 0, w, .3, .14, WOOD, '#d3a777'); noren(g, x + .4, y + d + .02, .52, .7, .17, '#7d3f55'); for (const [a, b] of [[.75, .55], [.75, 1.05], [-.35, 1.2]]) g.box(a, b, 0, .5, .22, .13, '#b8382a', '#d9503a'); parasol(g, 1.02, .9, 0, .52, .95, '#d9482f'); g.toro(-1.2, .95); });
          p.kind = 'Tea house'; p.garden = [[1.55, -1.1], [-1.55, 1.35]]; return;
        }
        const w = 1.85, d = 1.4, x = -w / 2, y = -d / 2 - .4, z0 = plinth(p, x, y, w, d, .12), z = p.floors({ x, y, z: z0, w, d, n, h: .4, col: '#f1e4ca', win: 'shoji', posts: DARK });
        p.temple(x, y, z, w, d, 1.15, 'x', { out: .28, col: THATCH, wall: '#e6d3ae', trim: DARK, lift: .02, curve: .2, ribs: .07, thick: .1, horns: false }); p.main = { x, y, w, d }; p.live.push({ type: 'steam', at: [.1, y + d / 2, z + 1.25] });
        p.fin(g => { const c = g.ctx, [a, b] = g.pt(.95, 1.1, .01); c.fillStyle = g.col('#cfc9ba', 'T'); c.beginPath(); c.ellipse(a, b, .62, .32, 0, 0, 7); c.fill(); c.fillStyle = g.col('#6fb7b9', 'T'); c.beginPath(); c.ellipse(a, b, .54, .26, 0, 0, 7); c.fill(); for (const [i, j, k] of [[-.2, .02, '#e8643f'], [.12, -.06, '#fbf1dd'], [.2, .08, '#e8643f']]) { c.fillStyle = g.col(k, .8); c.beginPath(); c.ellipse(a + i, b + j, .065, .025, .5, 0, 7); c.fill(); } rock(g, 1.4, .8, .13); rock(g, .62, 1.52, .11); stones(g, -.5, y + d + .25, -.5, 1.75, 5); g.toro(-1.1, 1.05); for (let i = 0; i < 6; i++) g.post(-1.75, -1.2 + i * .34, 0, .34, .05, '#a9b070'); g.line([[-1.75, -1.2, .24], [-1.75, .5, .24]], g.col('#8f9658', .5), .03); });
        p.kind = 'Family farmhouse'; p.garden = [[1.5, -.7], [-1.45, 1.45]]; return;
      }
      if (p.band < 2) { // a lane of townhouses
        const k = 3, W = Math.min(3.1, foot + .6), w = W / k, d = 1.55, y = -1.05, cols = ['#f3e6cc', '#e3c9a6', '#efdcc4'];
        for (let i = 0; i < k; i++) {
          const m = Math.max(3, n - [2, 0, 1][(i + p.seed) % 3]), x = -W / 2 + i * w, f = p.floors({ x, y, w, d, n: 1, h: .48, col: cols[i], win: 'koshi', posts: DARK }), z1 = p.skirt([x, y, w, d], [x, y, w, d], f, .15, { out: .2, col: tile, lift: .04, side: .02 });
          const z = p.floors({ x, y, z: z1, w, d, n: m - 1, h: .37, col: cols[i], win: ['shoji', 'glass', 'koshi'][(i + p.seed) % 3], tint: GLASS[1], bar: DARK, posts: DARK });
          p.add(z, g => { g.eaveShade(x, y, z, w, d, .22); g.gable(x, y - .16, z - .02, w, d + .32, .55, 'x', { col: i === 1 ? COPPER : tile, wall: cols[i], over: .05, trim: cols[i], horns: true }); }); p.lift(z + .65); if (!p.tip || z + .6 > p.tip[2]) p.tip = [x + w / 2, y + d / 2, z + .6];
        }
        p.main = { x: -W / 2, y, w: W, d }; p.live.push({ type: 'steam', at: [W * .35, y + .3, p.peak] });
        p.fin(g => { const Y = y + d; for (let i = 0; i < k; i++) { const x = -W / 2 + i * w; noren(g, x + w * .24, Y + .02, .4, w * .52, .16, ['#34507a', RED, '#5f7f62'][i]); g.chochin(x + w * .88, Y + .22, .36, .075); g.hedge(x + .08, 1.12, 0, w - .4, .14, .12); } stones(g, -1.4, .85, 1.4, .85, 8); });
        p.kind = 'Lantern lane townhouses'; p.garden = [[-1.6, 1.6], [0, 1.68], [1.6, 1.6]]; return;
      }
      const k = 5, X = -1.6, Y = -1.6, size = i => [3.15 - i * .43, 3.05 - i * .43]; let z = plinth(p, X, Y, 3.15, 3.05, .16), done = 0; // an inn climbing its own hillside
      for (let i = 0; i < k; i++) {
        const m = Math.max(1, Math.round(n * [.28, .52, .72, .88, 1][i]) - done), [w, d] = size(i); done += m; z = p.floors({ x: X, y: Y, z, w, d, n: m, h: .37, col: i % 2 ? '#ead2ae' : '#f5e8cf', win: i % 2 ? 'koshi' : 'shoji', posts: i % 2 ? DARK : RED, deck: i % 2 ? .1 : 0, green: .2 });
        const zt = z; if (i < 4) { const [a, b] = size(i + 1); z = p.skirt([X, Y, w, d], [X, Y, a, b], zt, .22, { out: .24, col: tile, lift: .15 }); p.add(zt + .002, g => { for (let q = 0; q < 4; q++) { g.chochin(X + w + .2, Y + .4 + q * d * .24, zt - .1, .07); g.chochin(X + .4 + q * w * .24, Y + d + .2, zt - .1, .07); } }); }
      }
      const [w, d] = size(4); p.temple(X, Y, z, w, d, 1.1, 'x', { out: .32, col: tile, trim: RED, lift: .2 }); p.main = { x: X, y: Y, w: 3.15, d: 3.05 }; p.live.push({ type: 'steam', at: [X + .9, Y + .5, z + 1.2] });
      p.fin(g => { g.torii(.2, 1.76, 0, .7, .7); }); p.kind = 'Hillside inn'; p.garden = [[1.85, 1.85], [-1.7, 1.8]];
    },

    Other(p, s, n, foot) {
      const tile = tiled(p);
      if (p.band < 1) { // bell tower
        const w = 1.45, a = -w / 2, y = a - .2, H = n * .4, q = 1.05, b = -q / 2, yb = y + (w - q) / 2; plinth(p, a - .1, y - .1, w + .2, w + .2, .14);
        for (let i = 0; i < n; i++) { const f = t => (w - q) / 2 * t, t0 = i / n, t1 = (i + 1) / n, zi = .14 + H * t0; p.parts.push({ z0: zi, z1: zi + H / n, draw: g => { g.hip(a + f(t0), y + f(t0), zi, w - 2 * f(t0), w - 2 * f(t0), H / n, f(t1) - f(t0), f(t1) - f(t0), '#f7efde'); for (const v of [0, .33, .67, 1]) { g.line([[a + f(t0) + (w - 2 * f(t0)) * v, y + w - f(t0), zi], [a + f(t1) + (w - 2 * f(t1)) * v, y + w - f(t1), zi + H / n]], g.col(DARK, 'L'), .05); g.line([[a + w - f(t0), y + w - f(t0) - (w - 2 * f(t0)) * v, zi], [a + w - f(t1), y + w - f(t1) - (w - 2 * f(t1)) * v, zi + H / n]], g.col(DARK, 'R'), .05); } g.line([[a + f(t1), y + w - f(t1), zi + H / n], [a + w - f(t1), y + w - f(t1), zi + H / n], [a + w - f(t1), y + f(t1), zi + H / n]], g.col(DARK, .5), .05); if (g.tags && !i) g.lean(a, y, zi, w, w, H / n, f(t1), (c, len, k) => g.tags(c, len, H / n, k, 3, 0, 1)); }, grow: (g, k) => g.hip(a + f(t0), y + f(t0), zi, w - 2 * f(t0), w - 2 * f(t0), H / n * k, (f(t1) - f(t0)) * k, (f(t1) - f(t0)) * k, '#d9c6a8') }); }
        const z = .14 + H; p.top = z; p.vol(a, y, w, w, z, 0, 0);
        p.add(z, g => { g.box(b - .22, yb - .22, z, q + .44, q + .44, .07, WOOD, '#d3a777'); g.post(b, yb, z, .8, .07, RED); g.post(b + q, yb, z, .8, .07, RED); g.cyl(0, yb + q / 2, z + .25, .22, .36, '#6c8a72', '#6c8a72', .17); g.dome(0, yb + q / 2, z + .61, .17, .08, '#7d9c84'); g.post(b, yb + q, z, .8, .07, RED); g.post(b + q, yb + q, z, .8, .07, RED); rail(g, b - .2, yb - .2, z + .07, q + .4, q + .4, RED); });
        p.temple(b, yb, z + .8, q, q, .85, 'x', { out: .36, col: tile, trim: RED, lift: .2 }); p.main = { x: a, y, w, d: w };
        p.fin(g => { g.torii(0, 1.45, 0, .7, .72); stones(g, 0, .85, 0, 1.75, 4); g.toro(1.1, .95); }); p.kind = 'Bell tower'; p.garden = [[1.45, -.9], [-1.45, 1.2]]; return;
      }
      if (p.band < 2 && p.seed % 2) { // treasure pagoda: square below, round above
        const w = Math.min(2.4, foot + .1), a = -w / 2, z0 = plinth(p, a, a, w, w, .2), m = Math.max(1, Math.round(n * .4)), z = p.floors({ x: a, y: a, z: z0, w, d: w, n: m, h: .42, col: PAPER, win: 'shoji', posts: RED }), r = w * .33, z1 = p.skirt([a, a, w, w], [-r, -r, 2 * r, 2 * r], z, .36, { out: .36, col: tile, lift: .2 });
        p.add(z1, g => { g.dome(0, 0, z1 - .08, r * 1.16, .16, '#fbf5e8'); }); const z2 = p.drum({ x: 0, y: 0, z: z1 + .08, r: r * .96, n: Math.max(1, n - m), h: .36, col: '#fbf5e8', st: { w: .24, h: .7, b: .12, arch: 1 }, wins: 5 });
        p.pyramid(-r, -r, z2, 2 * r, 2 * r, .95, { out: .55, col: tile, lift: .26 }); p.add(z2 + .01, g => spire(g, 0, 0, z2 + .93, .95)); p.lift(z2 + 2); p.tip = [0, 0, z2 + 1.9]; p.main = { x: a, y: a, w, d: w };
        p.fin(g => { steps(g, -.35, -a + .16, .7); for (const u of [-.75, .75]) g.toro(u, 1.6); }); p.kind = 'Treasure pagoda'; p.garden = [[-1.65, 1.6], [1.65, 1.55]]; return;
      }
      if (p.band < 2 || p.seed % 2) { // the pagoda, five roofs or nine
        const big = p.band > 1, w = Math.min(2.6, foot + .15), T = big ? Math.max(4, Math.min(9, Math.round(n / 2.6))) : Math.max(3, Math.min(5, Math.round(n / 2))), wi = i => w * (.86 - .4 * i / T), sh = Math.max(.34, n * FH / T - .18); let z = plinth(p, -w / 2, -w / 2, w, w, .22);
        for (let i = 0; i < T; i++) { const q = wi(i), a = -q / 2, g8 = big && i % 2 === 1, zi = z; z = p.floors({ x: a, y: a, z, w: q, d: q, n: big ? 2 : 1, h: big ? sh / 2 : sh, col: PAPER, win: g8 ? 'glass' : 'shoji', tint: GLASS[0], bar: RED, posts: RED }); if (i < T - 1) { const v = wi(i + 1), zt = z; z = p.skirt([a, a, q, q], [-v / 2, -v / 2, v, v], zt, .24, { out: .42 - i * .02, col: tile, lift: .2 }); } }
        const q = wi(T - 1); p.pyramid(-q / 2, -q / 2, z, q, q, .62, { out: .4, col: tile, lift: .22 }); p.add(z + .01, g => spire(g, 0, 0, z + .6, big ? 1.5 : 1.1)); p.lift(z + (big ? 2.3 : 1.9)); p.tip = [0, 0, z + 1.6]; p.main = { x: -w * .43, y: -w * .43, w: w * .86, d: w * .86 };
        p.fin(g => { steps(g, -.35, w / 2 + .16, .7); for (const u of [-.7, .7]) g.toro(u, 1.65); }); p.kind = big ? 'Glass pagoda' : 'Five-storey pagoda'; p.garden = [[1.75, 1.7], [-1.75, 1.7]]; return;
      }
      // two towers joined at the top into one great gate
      const q = 1.05, d = 1.1, y = -.75, L = -1.55, R = .5, cut = Math.round((n - 2) * .72); let z = plinth(p, -1.65, y - .2, 3.3, d + .4, .2); z = p.floors({ x: -1.65, y: y - .15, z, w: 3.3, d: d + .3, n: 1, h: .5, col: PAPER, win: 'shoji', posts: DARK }); z = p.skirt([-1.65, y - .15, 3.3, d + .3], [-1.62, y, 3.24, d], z, .16, { out: .22, col: tile });
      const pair = (zz, m) => { let t = zz; for (const x of [L, R]) t = p.floors({ x, y, z: zz, w: q, d, n: m, col: RED, win: 'glass', tint: GLASS[2], bar: '#d4583f', fin: true, line: false, extra: (g, c, len, f, i, h) => { c.fillStyle = g.col(RED, f); for (const u of [0, len - .13]) c.fillRect(u, 0, .13, h); } }); return t; };
      z = pair(z, cut); z = p.floors({ x: -1.85, y: y - .06, z, w: 3.7, d: d + .12, n: 1, h: .42, col: RED, win: 'shoji', posts: RED }); z = pair(z, Math.max(1, n - 3 - cut)); const zt = z;
      p.add(zt, g => { g.box(-1.95, y - .1, zt, 3.9, d + .2, .26, RED); g.walls(-1.95, y - .1, zt, 3.9, d + .2, (c, len, f) => { c.fillStyle = g.col(GOLD, f); c.fillRect(0, .2, len, .04); }); g.box(-.16, y + d + .1, zt - .46, .32, .06, .5, '#3f4352', GOLD); g.wallL(-.12, y + d + .165, zt - .42, (c, f) => { c.fillStyle = g.col(GOLD, f); c.fillRect(0, 0, .24, .42); c.fillStyle = g.col('#2f3a52', f); c.fillRect(.03, .03, .18, .36); }); });
      p.vol(-1.95, y, 3.9, d, zt + .3); p.temple(-1.95, y - .1, zt + .26, 3.9, d + .2, .72, 'x', { out: .26, col: tile, trim: RED, lift: .42 }); p.main = { x: -1.65, y: y - .15, w: 3.3, d: d + .3 };
      p.fin(g => { for (let i = 0; i < 3; i++) g.torii(0, .95 + i * .36, 0, .66, .62 + i * .03); g.toro(-.95, 1.6, 0, 1.1); g.toro(.95, 1.6, 0, 1.1); }); p.kind = 'Great gate towers'; p.garden = [[-1.8, 1.8], [1.8, 1.8]];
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
  function structure(g, pl, p, { mode = 'complete', ruin = 0, bounce = 0, mood = '' } = {}) {
    g.haunt = mood === 'haunted'; g.tags = mood ? sprayer(g, pl, g.haunt) : null;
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
    g.haunt = false; g.tags = null;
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

  /* Graffiti, painted on the wall itself while the storey is being drawn, so posts, eaves and steps stay in front of it.
     Letters are strokes, not type: thin sprayed tags, a faded throw-up in two coats, patches where someone painted over. */
  const GLYPH = {
    A: [[0, 0, .5, 1, 1, 0], [.18, .38, .85, .42]], B: [[.05, 0, 0, 1, .8, .82, .1, .53, 1, .26, .05, 0]], E: [[1, .95, 0, 1, 0, 0, 1, .05], [0, .5, .8, .53]], H: [[0, 0, .05, 1], [1, 0, .95, 1], [0, .48, 1, .55]], K: [[0, 0, 0, 1], [1, 1, .05, .5, 1, 0]],
    L: [[.1, 1, 0, 0, 1, .06]], M: [[0, 0, .12, 1, .5, .35, .88, 1, 1, 0]], N: [[0, 0, .05, 1, .95, 0, 1, 1]], O: [[.5, 1, 0, .85, 0, .15, .5, 0, 1, .15, 1, .85, .5, 1]], P: [[0, 0, .05, 1, 1, .8, .1, .45]], R: [[0, 0, .05, 1, 1, .8, .1, .47, 1, 0]], S: [[1, .9, .3, 1, 0, .72, 1, .3, .7, 0, 0, .1]], T: [[0, 1, 1, .95], [.5, 1, .48, 0]], Y: [[0, 1, .5, .5, 1, 1], [.5, .5, .4, 0]], Z: [[0, .95, 1, 1, 0, 0, 1, .05]],
  };
  const TAGS = ['NOPE', 'ZZZ', 'LATR', 'MEH', 'OOPS', 'SKRT', 'BYE', 'NEKO'], SPRAY = ['#15171f', '#1f2c56', '#93271f', '#15171f', '#fbf8ee', '#1d5a50'], COAT = [['#f3f0e6', '#1b1e2a'], ['#8fc0d2', '#1c2748'], ['#e39a88', '#47192a'], ['#e6cf74', '#2a2c22'], ['#93c7a4', '#17302e']];
  function script(c, word, x, y, w, h, gap, slant, r) { // one path for a whole word, so that no stroke darkens where it crosses another
    c.beginPath(); [...word].forEach((ch, i) => { const X = x + i * gap, dy = (r() - .5) * h * .16, k = .9 + r() * .2; for (const s of GLYPH[ch]) { const P = []; for (let q = 0; q < s.length; q += 2) { const v = s[q + 1] * h * k; P.push([X + s[q] * w + v * slant, y + dy + v]); } c.moveTo(...P[0]); for (let q = 1; q < P.length - 1; q++) { const e = q === P.length - 2 ? P[q + 1] : [P[q][0] * .7 + P[q + 1][0] * .3, P[q][1] * .7 + P[q + 1][1] * .3]; c.quadraticCurveTo(P[q][0], P[q][1], ...e); } if (P.length === 2) c.lineTo(...P[1]); } });
  }
  function sprayer(g, pl, haunted) {
    return (c, len, h, f, key, level, leaning) => {
      const worn = g.ruin; g.ruin = worn && haunted; const r = rng(Math.floor(pl.seed * 13 + key * 7 + (f === 'R' ? 501 : 0)) >>> 0), pick = a => a[Math.floor(r() * a.length)], drip = (x, y, col, a) => { c.strokeStyle = g.col(col, f, a); c.lineWidth = .009 + r() * .006; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - .03 - r() * .1); c.stroke(); };
      const done = () => { c.restore(); g.ruin = worn; };
      c.save(); c.beginPath(); c.rect(0, 0, len, h); c.clip(); c.lineCap = c.lineJoin = 'round';
      const tag = (x, y, s) => { // a signature in one can of paint: quick letters, a tail that sweeps back underneath
        const w = pick(TAGS), col = pick(SPRAY), a = .75 + r() * .2, gap = s * .56; c.strokeStyle = g.col(col, f, a * .22); c.lineWidth = s * .26; script(c, w, x, y, s * .44, s, gap, .22, rng(key)); c.stroke(); c.strokeStyle = g.col(col, f, a); c.lineWidth = Math.max(.017, s * .1); script(c, w, x, y, s * .44, s, gap, .22, rng(key)); c.stroke();
        const X = x + w.length * gap; c.lineWidth *= .8; c.beginPath(); c.moveTo(X, y + s * .1); c.quadraticCurveTo(X + s * .3, y - s * .28, x + s * .2, y - s * .16); c.stroke(); if (r() < .6) drip(x + r() * (X - x), y + s * .1, col, a * .8);
      };
      if (haunted && !leaning) { // a cobweb in the top corner
        const R = Math.min(.3, h * .7), A = [-1.55, -1.2, -.8, -.4, -.03]; c.save(); c.translate(0, h); c.strokeStyle = g.col('#f4f2f8', f, .75); c.lineWidth = .009; c.beginPath(); for (const a of A) { c.moveTo(0, 0); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } for (const q of [.35, .62, .88]) A.forEach((a, i) => { const p = [Math.cos(a) * R * q, Math.sin(a) * R * q]; if (i) { const b = (a + A[i - 1]) / 2; c.quadraticCurveTo(Math.cos(b) * R * q * .84, Math.sin(b) * R * q * .84, ...p); } else c.moveTo(...p); }); c.stroke(); c.restore();
        if (level) { done(); return; }
      }
      if (level && r() < .35) { done(); return; }
      if (haunted) { // paper charms, pasted up to keep something in
        for (let i = 0; i < 2 + len; i++) { const x = .12 + r() * (len - .3), y = h * (.3 + r() * .22); c.save(); c.translate(x, y); c.rotate((r() - .5) * .35); c.fillStyle = g.col('#f1e6c4', f); c.fillRect(0, 0, .075, .19); c.fillStyle = g.col('#b3341f', f); c.fillRect(.026, .03, .02, .11); c.fillRect(.014, .145, .046, .018); c.fillRect(.014, .09, .046, .013); c.restore(); }
        if (len > 1.2) tag(len * .55, h * .16, h * .24); done(); return;
      }
      if (len > .9) { const x = len * r() * .6, w = .3 + r() * .4; c.fillStyle = g.col(pick(['#a7a294', '#b9ad98', '#8f958f']), f, .6); c.beginPath(); c.moveTo(x, h * .1); c.lineTo(x + w, h * .13); c.lineTo(x + w - .02, h * .62); c.lineTo(x + w * .5, h * .58); c.lineTo(x + .02, h * .66); c.fill(); } // painted over, badly
      let from = .08;
      if (len > 1.1 && (level + pl.seed + (f === 'R')) % 2 === 0) { // the throw-up: fat letters, one coat of fill, one of outline, already fading
        const w = TAGS[(pl.seed + level * 3 + (f === 'R' ? 5 : 0)) % 8], [fill, edge] = pick(COAT), s = Math.min(.36, h * .66), gap = s * .68, L = w.length * gap, x = Math.max(.1, Math.min(len - L - .12, len * (.1 + r() * .35))), y = h * .16, k = Math.floor(r() * 1e6);
        for (const [col, lw, a] of [[edge, s * .46, .18], [edge, s * .36, .92], [fill, s * .215, .95]]) { c.strokeStyle = g.col(col, f, a); c.lineWidth = lw; script(c, w, x, y, s * .5, s, gap, .08, rng(k)); c.stroke(); }
        c.save(); c.beginPath(); c.rect(0, 0, len, y + s * .42); c.clip(); c.strokeStyle = g.col(edge, f, .2); c.lineWidth = s * .2; script(c, w, x, y, s * .5, s, gap, .08, rng(k)); c.stroke(); c.restore();
        for (let i = 0; i < 4; i++) drip(x + r() * L, y - s * .1, r() < .5 ? edge : fill, .7); from = x + L + .15;
      }
      if (len - from > .5) tag(from + r() * Math.max(0, len - from - .75), h * (.22 + r() * .25), h * (.3 + r() * .1)); if (from > .75) tag(.06, h * (.45 + r() * .1), h * .2);
      done();
    };
  }

  /* One abandoned building in three is haunted. The scene adds the ghost itself. */
  const mood = b => { const a = M.current(b); return a.status !== 'ruin' || M.look(b).id !== 'abandoned' ? '' : (b.haunted ?? b.seed % 3 === 2) ? 'haunted' : 'abandoned'; };
  function deadTree(g, x, y, s, r) {
    const c = g.ctx, [a, b] = g.pt(x, y, 0); c.lineCap = 'round'; c.strokeStyle = g.col('#4a3f4c', .55);
    const limb = (x0, y0, ang, L, w, n) => { const x1 = x0 + Math.sin(ang) * L, y1 = y0 - Math.cos(ang) * L, k = (r() - .5) * L * .4; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + k, (y0 + y1) / 2, x1, y1); c.stroke(); if (n) for (const d of [-1, 1]) limb(x1, y1, ang + d * (.35 + r() * .5), L * (.62 + r() * .16), w * .62, n - 1); };
    limb(a, b, (r() - .5) * .3, .55 * s, .085 * s, 4);
  }
  function haunt(g, pl) {
    const m = pl.main, c = g.ctx, r = rng(pl.seed + 40), X = Math.min(1.7, m.x + m.w + .25), Y = Math.min(1.7, m.y + m.d + .28); ivy(g, pl, .3);
    deadTree(g, X, m.y + m.d * .2, 1.25, r); deadTree(g, m.x + .15, Y, .95, r);
    for (let i = 0; i < 16; i++) { const q = g.pt(-1.7 + r() * 3.4, 1.35 + r() * .4, 0), n = r() * .1 + .1; c.strokeStyle = g.col(i % 2 ? '#7b7a5c' : '#5f6552', .5); c.lineWidth = .018; for (const d of [-.05, 0, .06]) { c.beginPath(); c.moveTo(...q); c.quadraticCurveTo(q[0] + d * .4, q[1] - n * .7, q[0] + d * 1.6, q[1] - n); c.stroke(); } }
    { // the old paper lantern that has learned to stick its tongue out
      const x = Math.min(1.72, X + .1), y = Math.min(1.72, m.y + m.d + .1); g.post(x, y, 0, .95, .04, '#4a3f4c'); g.line([[x, y, .93], [x - .3, y, .93]], g.col('#4a3f4c', .5), .03); const [a, b] = g.pt(x - .28, y, .68); c.fillStyle = 'rgba(255,190,110,.28)'; c.beginPath(); c.arc(a, b, .32, 0, 7); c.fill(); c.fillStyle = '#e9b46c'; c.beginPath(); c.ellipse(a, b, .14, .18, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(110,60,40,.5)'; c.lineWidth = .009; for (const d of [-.1, -.04, .1]) { c.beginPath(); c.ellipse(a, b + d, Math.sqrt(1 - d * d / .033) * .14, .022, 0, 0, Math.PI); c.stroke(); }
      c.fillStyle = '#3a2f3c'; c.fillRect(a - .07, b - .2, .14, .035); c.fillRect(a - .07, b + .165, .14, .035); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(a, b - .05, .062, 0, 7); c.fill(); c.fillStyle = '#23252e'; c.beginPath(); c.arc(a + .012, b - .045, .03, 0, 7); c.fill(); c.beginPath(); c.ellipse(a, b + .07, .085, .035, 0, 0, 7); c.fill(); c.fillStyle = '#d0442f'; c.beginPath(); c.moveTo(a - .035, b + .07); c.quadraticCurveTo(a - .05, b + .27, a + .02, b + .27); c.quadraticCurveTo(a + .06, b + .2, a + .04, b + .07); c.fill();
    }
  }

  /* What a near-perfect score adds: cloth banners and flower beds. The scene adds the carp streamers. */
  function honours(g, pl) {
    const c = g.ctx, e = 1.78, bed = (x, y, i) => { g.bush(x, y, 0, .1, i % 2 ? '#7d9a6c' : '#6f8f5c'); const q = g.pt(x, y, .12); dot(g, [q[0] - .04, q[1]], .042, g.col(BLOOM[i % 4], .85)); dot(g, [q[0] + .045, q[1] + .03], .038, g.col(BLOOM[(i + 1) % 4], .85)); };
    for (let i = 0; i < 8; i++) bed(e, -1.3 + i * .26, i); for (let i = 0; i < 8; i++) bed(-.8 + i * .26, e, i + 1);
    for (const [k, axis] of [[-1.72, 'x'], [-1.42, 'x'], [-1.12, 'x']]) { // tall cloth banners along the street
      const X = axis === 'x', x = X ? k : e, y = X ? e : k, P = (a, z) => (X ? [x + a, y, z] : [x, y - a, z]), red = k !== -1.42, f = X ? 'L' : 'R'; g.line([P(0, 0), P(0, 1.3)], g.col('#6b4c3a', f), .035); g.line([P(-.02, 1.24), P(.2, 1.24)], g.col('#6b4c3a', f), .02);
      g.poly([P(.02, 1.22), P(.19, 1.22), P(.19, .34), P(.02, .34)], g.col(red ? '#d0442f' : '#fbf5e8', f)); const q = g.pt(...P(.105, 1.03)); dot(g, q, .05, g.col(red ? '#fbf5e8' : '#d0442f', f)); for (const z of [.82, .68, .54]) g.line([P(.06, z), P(.15, z)], g.col(red ? '#fbf5e8' : '#35496d', f), .035);
    }
  }
  /* Finishing touches that depend on the look the score has earned. */
  function dress(g, pl, look) {
    if (look === 'landmark') honours(g, pl); else if (look === 'modest') ivy(g, pl, .3); else if (look === 'overgrown') ivy(g, pl, .7); else if (look === 'abandoned') ivy(g, pl, .8); else if (look === 'haunted') { g.ruin = g.haunt = true; haunt(g, pl); g.ruin = g.haunt = false; }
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

  window.Build = { plan, mood, structure, progress, ruinLevel, dress, siteFloor, siteStuff, IVY };
})();
