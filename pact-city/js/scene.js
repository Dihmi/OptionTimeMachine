/* PACiTy: the living scene. Camera, sea and sky, streets, traffic, weather, and the buildings' own performances. */
(function () {
  'use strict';
  const { G, C, S, E, F } = window.Iso, { css, rgb, mix, mixC, at, weathered, rng, hash, lerp } = window.Light, M = window.Model, B = window.Build;
  const P = 4, ST = 1.3, PITCH = P + ST, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - Math.pow(1 - t, 3), smooth = t => t * t * (3 - 2 * t);
  const proj = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z];
  const CONF = ['#f3b6bd', '#f8d6d6', '#d0442f', '#fbf1e6', '#dcb04e', '#ee9aa8'];

  function blades(g, l, turn) { const ctx = g.ctx, [x, y] = g.pt(...l.at); ctx.save(); ctx.translate(x, y); ctx.transform(C, -S * .4, 0, 1, 0, 0); ctx.rotate(turn); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillStyle = g.col('#fbf1dd', .9); ctx.fillRect(.03, -l.r, .2, l.r * .82); ctx.strokeStyle = g.col('#8f6f55', .4); ctx.lineWidth = .035; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -l.r); ctx.stroke(); ctx.lineWidth = .012; for (let k2 = 1; k2 < 5; k2++) { ctx.beginPath(); ctx.moveTo(.03, -l.r + k2 * .17); ctx.lineTo(.23, -l.r + k2 * .17); ctx.stroke(); } } ctx.fillStyle = g.col('#8f6f55', .5); ctx.beginPath(); ctx.arc(0, 0, .07, 0, 7); ctx.fill(); ctx.restore(); }

/* Carp streamers on a tall pole: they fly over every landmark. */
  function carp(g, t, size = 1) {
    const c = g.ctx, [x, y] = g.pt(1.66, -1.66, 0), H = 2.7; c.strokeStyle = g.col('#8a6a4c', .5); c.lineWidth = .045; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - H); c.stroke(); c.fillStyle = g.col('#dcb04e', .9); c.beginPath(); c.arc(x, y - H, .07, 0, 7); c.fill();
    [['#33425f', 1.02, .15], ['#d0442f', .86, .13], ['#4f8fae', .68, .105]].forEach(([col, long, r], k) => {
      const L = long * size;
      const y0 = y - H + .2 + k * .4, w = u => (t === null ? .1 * u * u : Math.sin(t * 3.4 - u * 4.2 + k) * .07 * u + .08 * u * u), half = u => r * (.72 + .5 * Math.sin(Math.min(1, u * 1.5) * Math.PI * .7)) * (1 - .55 * u);
      const top = [], bot = []; for (let i = 0; i <= 8; i++) { const u = i / 8; top.push([x + .03 + L * u, y0 + w(u) - half(u)]); bot.unshift([x + .03 + L * u, y0 + w(u) + half(u)]); }
      c.fillStyle = g.col(col, .75); c.beginPath(); top.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.lineTo(x + L * 1.2, y0 + w(1) - r * .95); c.lineTo(x + L * 1.1, y0 + w(1)); c.lineTo(x + L * 1.2, y0 + w(1) + r * .95); bot.forEach(q => c.lineTo(...q)); c.closePath(); c.fill();
      c.strokeStyle = g.col('#fbf5e8', .8, .75); c.lineWidth = .018; for (let i = 3; i < 8; i++) { const u = i / 8, q = half(u) * .8; c.beginPath(); c.arc(x + .03 + L * u - q * .5, y0 + w(u), q, -1, 1); c.stroke(); }
      c.fillStyle = g.col('#fbf5e8', .9); c.beginPath(); c.ellipse(x + .03, y0, r * .28, half(0), 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + .03 + L * .15, y0 + w(.15) - r * .22, r * .34, 0, 7); c.fill(); c.fillStyle = '#23252e'; c.beginPath(); c.arc(x + .03 + L * .16, y0 + w(.15) - r * .22, r * .17, 0, 7); c.fill();
    });
  }

  /* The resident ghost: a yurei in the old style, with a paper triangle on the brow and no feet at all. dir: which way it looks. */
  function ghost(c, x, y, s, t, dir = 1, a = .92) {
    c.save(); c.translate(x, y); c.scale(s * dir, s); c.globalAlpha *= a; const w = Math.sin(t * 2.2) * .07, u = Math.sin(t * 2.2 + 1) * .1, q = c.createLinearGradient(0, -.6, 0, .85); q.addColorStop(0, '#fbfcff'); q.addColorStop(.55, '#e3ebfa'); q.addColorStop(1, 'rgba(190,206,240,0)');
    c.fillStyle = q; c.beginPath(); c.moveTo(-.3, -.22); c.bezierCurveTo(-.32, -.72, .32, -.72, .31, -.2); c.bezierCurveTo(.34, .12, .36, .3, .2 + w, .5); c.quadraticCurveTo(-.05 + u, .74, -.42 + u, .86); c.quadraticCurveTo(-.2 + w, .6, -.26, .36); c.bezierCurveTo(-.32, .16, -.3, 0, -.3, -.22); c.fill();
    for (const [px, py, k] of [[.2, .06, 0], [-.12, .1, 1]]) { const d = Math.sin(t * 2.2 + k) * .03; c.fillStyle = k ? '#d7e1f5' : '#f1f5ff'; c.beginPath(); c.moveTo(px - .06, py - .08); c.bezierCurveTo(px + .12, py - .13, px + .27, py - .08 + d, px + .28, py + .1 + d); c.quadraticCurveTo(px + .2, py + .03 + d, px + .15, py + .1); c.quadraticCurveTo(px, py + .13, px - .06, py - .08); c.fill(); }
    c.fillStyle = '#2b2d42'; for (const e of [-.02, .17]) { c.beginPath(); c.ellipse(e, -.27, .034, .055, 0, 0, 7); c.fill(); } c.beginPath(); c.ellipse(.08, -.13, .032, .042, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(226,120,130,.4)'; for (const e of [-.1, .24]) { c.beginPath(); c.ellipse(e, -.18, .045, .025, 0, 0, 7); c.fill(); }
    c.strokeStyle = '#c9d3ea'; c.lineWidth = .03; c.beginPath(); c.moveTo(-.28, -.36); c.quadraticCurveTo(.05, -.44, .29, -.36); c.stroke(); c.fillStyle = '#fff'; c.strokeStyle = '#b9c4de'; c.lineWidth = .014; c.beginPath(); c.moveTo(-.02, -.4); c.lineTo(.09, -.62); c.lineTo(.18, -.4); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function wisp(c, x, y, s, t) { const w = Math.sin(t * 5) * .04; c.save(); c.translate(x, y); c.scale(s, s); for (const [k, col] of [[1, 'rgba(96,190,226,.75)'], [.58, 'rgba(226,250,255,.95)']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-.12 * k, 0); c.bezierCurveTo(-.13 * k, -.16 * k, .02 + w, -.18 * k, .03 + w * 2, -.42 * k); c.bezierCurveTo(.12 * k + w, -.24 * k, .14 * k, -.1 * k, .12 * k, 0); c.arc(0, 0, .12 * k, 0, Math.PI); c.fill(); } c.restore(); }
  function bat(c, x, y, s, flap) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#332d46'; c.beginPath(); c.moveTo(0, .05); for (const d of [1, -1]) { c.lineTo(0, -.03); c.quadraticCurveTo(d * .1, -.06 - flap * .1, d * .27, -.02 - flap * .14); c.quadraticCurveTo(d * .2, .01, d * .19, .06 - flap * .06); c.quadraticCurveTo(d * .1, .01, 0, .06); } c.fill(); c.beginPath(); c.arc(0, -.01, .045, 0, 7); c.moveTo(-.04, -.03); c.lineTo(-.03, -.085); c.lineTo(0, -.045); c.lineTo(.03, -.085); c.lineTo(.04, -.03); c.fill(); c.restore(); }
  const haunts = pl => Math.min(3.4, Math.max(.95, pl.peak * .5));

  function make(canvas, hooks) {
    const ctx = canvas.getContext('2d', { alpha: false });
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let W = 1, H = 1, dpr = 1, list = [], byPlot = new Map(), today = '', shown = [], t = 0, last = 0;
    const cam = { x: 0, y: 0, z: 40, tx: 0, ty: 0, tz: 40, vx: 0, vy: 0 }, inset = { l: 0, r: 0, t: 0, b: 0 }, off = { x: 0, y: 0 };
    let homeZ = 40, near = false, bare = false; let env = weathered(at(17.4), 'clear'), from = env, to = env, k = 1, envKey = 'a', air = { id: 'clear', white: 0, hour: 17.4 }, selected = null, hover = null;
    const sprites = new Map(), anims = new Map(), bits = []; // baked buildings, running animations, loose particles

    /* ---------- ambience ---------- */
    function setHour(h, instant) {
      air.hour = h; const n = weathered(at(Math.round(h * 5) / 5), air.id, air.white), key = n.hour.toFixed(1) + air.id + air.white;
      if (key === envKey) return; envKey = key; from = env; to = n; k = instant ? 1 : 0; if (instant) env = n; dirtyLand = true;
    }

    function setSky(id, white, instant) { air.id = id; air.white = white ? 1 : 0; setHour(air.hour, instant); }

    /* ---------- baking ---------- */
    const quant = (s, most = 150) => Math.min(most, Math.pow(1.3, Math.ceil(Math.log(s) / Math.log(1.3))));
    function bake(w0, h0, ax, ay, s, draw, e = to) {
      const c = document.createElement('canvas'); c.width = Math.ceil(w0 * s); c.height = Math.ceil(h0 * s);
      const x = c.getContext('2d'); x.setTransform(s, 0, 0, s, ax * s, ay * s); x.lineJoin = 'round';
      const g = new G(x, e); draw(g); return { c, ax, ay, s, wins: g.wins, w: w0, h: h0 };
    }
    let budget = 0;
    function sprite(id, sig, scale, spec) { // keep the old picture until there is time to paint the new one
      const s = quant(scale, id.startsWith('tfig') ? 1400 : cam.z > 130 ? 330 : 150), full = `${sig}|${s}|${envKey}`; let o = sprites.get(id);
      if (o && o.full === full) return o;
      if (o && (budget <= 0 || gesture.busy && o.sig === sig)) return o;
      const t0 = performance.now(); o = bake(spec.w, spec.h, spec.ax, spec.ay, s, spec.draw); o.full = full; o.sig = sig; sprites.set(id, o); budget -= performance.now() - t0;
      return o;
    }
    const put = (o, x, y, a) => { if (a !== undefined) ctx.globalAlpha = a; ctx.drawImage(o.c, x - o.ax, y - o.ay, o.c.width / o.s, o.c.height / o.s); if (a !== undefined) ctx.globalAlpha = 1; };

    /* ---------- trees ---------- */
    const pads = (g, list, col) => { const c = g.ctx, s = g.env.kL >= g.env.kR ? -1 : 1; for (const [x, y, r] of list) { c.fillStyle = g.col(col, .02); c.beginPath(); c.ellipse(x, y, r, r * .5, 0, 0, 7); c.fill(); c.fillStyle = g.col(col, .9); c.beginPath(); c.ellipse(x + s * r * .1, y - r * .13, r * .8, r * .32, 0, 0, 7); c.fill(); } };
    const leaves = (g, n, r, y, cols) => { for (let i = 0; i < n; i++) { const a = hash(i * 3.7 + y) * TAU, q = Math.sqrt(hash(i * 5.1)) * r; g.ctx.fillStyle = g.col(cols[i % cols.length], .9); g.ctx.beginPath(); g.ctx.arc(Math.cos(a) * q, y + Math.sin(a) * q * .8, .035, 0, 7); g.ctx.fill(); } };
    const TREES = [
      { w: 1.3, h: 1.6, d(g) { trunk(g); puff(g, [[-.2, -.62, .3], [.2, -.6, .3], [0, -.86, .34]], '#7f9f6d'); } },
      { w: 1.6, h: 1.6, d(g) { const c = g.ctx; c.strokeStyle = g.col('#6b4c3a', .5); c.lineCap = 'round'; c.lineWidth = .08; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(.16, -.3, -.2, -.5, .04, -1); c.stroke(); c.lineWidth = .045; c.beginPath(); c.moveTo(.03, -.35); c.lineTo(.4, -.5); c.moveTo(-.05, -.55); c.lineTo(-.4, -.72); c.stroke(); c.lineCap = 'butt'; pads(g, [[.42, -.54, .3], [-.42, -.76, .32], [.26, -.93, .27], [.02, -1.17, .32]], '#4f7a62'); } }, // garden pine
      { w: 1, h: 1.9, d(g) { trunk(g); const c = g.ctx, s = g.env.kL >= g.env.kR ? -1 : 1; for (let i = 0; i < 4; i++) { const y = -.22 - i * .3, r = .34 - i * .065; for (const [q, k, col] of [[1, 0, '#3f6a58'], [.72, s * .06, '#5d8a70']]) { c.fillStyle = g.col(col, k ? .9 : .1); c.beginPath(); c.moveTo(k, y - .56); c.quadraticCurveTo(k + r * .5 * q, y - .2, k + r * q, y); c.quadraticCurveTo(k, y + .1, k - r * q, y); c.quadraticCurveTo(k - r * .5 * q, y - .2, k, y - .56); c.fill(); } } } }, // cedar
      { w: 1.4, h: 1.6, d(g) { trunk(g); puff(g, [[-.24, -.58, .27], [.24, -.62, .28], [0, -.86, .32]], '#c9502f'); leaves(g, 16, .42, -.72, ['#e88a45', '#b83a28', '#f0a653']); } }, // maple
      { w: 1.4, h: 1.6, d(g) { trunk(g); puff(g, [[-.24, -.6, .28], [.24, -.62, .28], [0, -.86, .32]], '#efb3b8'); leaves(g, 18, .44, -.74, ['#fbe3e2', '#e58f9d', '#fff4f0']); } }, // cherry
    ];
    function trunk(g) { g.ctx.strokeStyle = g.col('#84664c', .4); g.ctx.lineWidth = .06; g.ctx.beginPath(); g.ctx.moveTo(0, 0); g.ctx.lineTo(0, -.5); g.ctx.stroke(); }
    function puff(g, list, col) { const c = g.ctx, s = g.env.kL >= g.env.kR ? -1 : 1; for (const [x, y, r] of list) { c.fillStyle = g.col(col, .02); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } for (const [x, y, r] of list) { c.fillStyle = g.col(col, .85); c.beginPath(); c.arc(x + s * r * .2, y - r * .2, r * .72, 0, 7); c.fill(); } }
    function tree(kind, x, y, size, seed) { // x, y in projected units
      const T = TREES[kind], o = cam.z > 130 ? null : sprite('tree' + kind, 'tree', Math.min(60, cam.z) * dpr, { w: T.w, h: T.h, ax: T.w / 2, ay: T.h - .1, draw: q => { q.leafy = 1; T.d(q); } });
      const w = 1 + env.wind * 1.7; ctx.save(); ctx.translate(x, y); ctx.transform(size, 0, calm.matches ? 0 : -env.wind * .05 - Math.sin(t * (.9 + env.wind * .5) + seed) * .035 * w - Math.sin(t * 2.3 + seed * 2) * .012 * w, size, 0, 0); if (o) put(o, 0, 0); else { const q = new G(ctx, env); q.leafy = 1; T.d(q); } ctx.restore();
    }

    /* ---------- the land: rebuilt only when the city changes ---------- */
    let land = null, dirtyLand = true, bounds = null, nodes = [], walkers = [], cars = [], lamps = [], street = [], wild = [], sights = [], groves = [];
    const cen = p => [p[0] * PITCH, p[1] * PITCH];
    function layout() {
      const set = new Map(), add = p => set.set(p.join(), p);
      const alone = !list.length;
      if (alone) add([0, 0]); else for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) add([i, j]);
      for (const b of list) { add(b.plot); if (Math.max(Math.abs(b.plot[0]), Math.abs(b.plot[1])) > 1) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add([b.plot[0] + i, b.plot[1] + j]); }
      shown = [...set.values()]; byPlot = new Map(list.map(b => [b.plot.join(), b]));
      const xs = shown.map(p => p[0]), ys = shown.map(p => p[1]);
      const hx = (Math.max(...xs) - Math.min(...xs) + 1) * PITCH / 2 + ST / 2, hy = (Math.max(...ys) - Math.min(...ys) + 1) * PITCH / 2 + ST / 2;
      const grow = alone ? 1.55 : 1.7, goal = { x: (Math.max(...xs) + Math.min(...xs)) * PITCH / 2, y: (Math.max(...ys) + Math.min(...ys)) * PITCH / 2, a: hx * 1.1 + grow, b: hy * 1.1 + grow };
      bounds = bounds ? { ...bounds, goal } : { ...goal, goal };
      // streets
      const nd = new Map(), key = (i, j) => i + ',' + j; nodes = [];
      const node = (i, j) => { const q = key(i, j); if (!nd.has(q)) { const n = { x: (i - .5) * PITCH, y: (j - .5) * PITCH, to: new Set() }; nd.set(q, n); nodes.push(n); } return nd.get(q); };
      if (!alone) for (const [i, j] of shown) { const c = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)]; for (let q = 0; q < 4; q++) { c[q].to.add(c[(q + 1) % 4]); c[(q + 1) % 4].to.add(c[q]); } }
      const r = rng(77);
      const nCars = alone ? 0 : Math.min(18, 5 + Math.floor(shown.length / 2));
      while (cars.length < nCars) cars.push({ n: null, col: ['#c4684a', '#f3e6cd', '#6d8b97', '#d8a84e', '#7f9c8a', '#3f5f66'][cars.length % 6], v: .75 + r() * .5, van: cars.length % 5 === 4 }); cars.length = nCars;
      for (const c of cars) { const a = nodes[Math.floor(r() * nodes.length)]; if (!c.n || !nodes.includes(c.n)) { c.a = a; c.n = [...a.to][Math.floor(r() * a.to.size)]; c.d = r() * PITCH; } }
      const nW = alone ? 0 : Math.min(60, shown.length * 3); while (walkers.length < nW) walkers.push({}); walkers.length = nW;
      walkers.forEach((w, i) => { if (w.p === undefined) Object.assign(w, { p: r() * 17, v: (.16 + r() * .16) * (r() < .5 ? 1 : -1), col: ['#c4684a', '#5f7f8c', '#d8a84e', '#8a6f7d', '#50705f', '#e7d9bf'][i % 6], hat: r() < .3, dog: r() < .12, u: r() }); w.plot = shown[i % shown.length]; });
      lamps = []; street = []; wild = [];
      if (!alone) for (const p of shown) { const [x, y] = cen(p); for (const [a, b] of [[1.83, 1.83], [-1.83, 1.83], [1.83, -1.83]]) lamps.push({ x: x + a, y: y + b }); }
      if (alone) lamps.push({ x: 1.9, y: 1.2 });
      const r2 = rng(5 + shown.length), g2 = goal; // wild trees on the shore, clear of the streets
      const busy = (x, y) => shown.some(p => { const [a, b] = cen(p); return Math.abs(x - a) < PITCH / 2 + ST / 2 + .22 && Math.abs(y - b) < PITCH / 2 + ST / 2 + .22; });
      /* Landmarks of the shore. They stand on the green between the streets and the beach, never on a square, so no building can ever take their place. */
      const sx0 = hx + .22, sy0 = hy + .22, mx = (sx0 + g2.a - .55) / 2, my = (sy0 + g2.b - .55) / 2;
      sights = alone ? [] : [{ k: 'pond', x: g2.x - hx * .3, y: g2.y + my, r: 1.5 }, { k: 'stones', x: g2.x + hx * .42, y: g2.y + my, r: .85 }, { k: 'shrine', x: g2.x + mx, y: g2.y + hy * .12, r: 1 }, { k: 'bench', x: g2.x + mx, y: g2.y + hy * .62, r: .6 }, { k: 'boat', x: g2.x + g2.a - .28, y: g2.y - hy * .3, r: .8 }];
      groves = []; if (!alone) for (const v of [-.86, -.6, -.34, -.08, .18, .44, .7]) groves.push({ x: g2.x - mx, y: g2.y + g2.b * v, r: .55 }, { x: g2.x + g2.a * v, y: g2.y - my, r: .55 }); // clearings along the far shore, each between its own trees
      const nT = Math.min(170, Math.round(g2.a * g2.b * .75)); for (let i = 0, n = 0; i < nT * 12 && n < nT; i++) { const x = g2.x + (r2() * 2 - 1) * g2.a, y = g2.y + (r2() * 2 - 1) * g2.b; if (busy(x, y) || inside(x, y, g2, .55) > 1 || [...sights, ...groves].some(q => { const a = x - q.x, b = y - q.y, over = (a + b) * S; return Math.hypot(a, b) < q.r || over > 0 && over < 2.1 && Math.abs(a - b) * C < q.r * .75 + .55; })) continue; n++; wild.push({ x, y, k: [0, 1, 2, 3, 1, 2, 4, 1, 2, 3][Math.floor(r2() * 10)], s: .75 + r2() * .55, r: r2() * 9 }); }
      groves = groves.filter(q => !busy(q.x, q.y) && inside(q.x, q.y, g2, .4) <= 1); groves.forEach((q, i) => [[-.5, .42], [.42, -.5], [-.5, -.42]].forEach(([a, b], j) => { if (inside(q.x + a, q.y + b, g2, .2) <= 1 && !busy(q.x + a, q.y + b)) wild.push({ x: q.x + a, y: q.y + b, k: (i + j) % 5, s: .78 + ((i * 3 + j * 5) % 7) * .04, r: i * 1.7 + j }); }));
      const st = sights.find(q => q.k === 'stones'); if (st) wild.push({ x: st.x, y: st.y - .1, k: 4, s: 1.1, r: 3 });
      dirtyLand = true;
    }
    const inside = (x, y, b, m = 0) => Math.pow(Math.abs((x - b.x) / (b.a - m)), 6) + Math.pow(Math.abs((y - b.y) / (b.b - m)), 6);
    function shore(b, out, dz = 0) {
      const p = new Path2D(), n = 120;
      for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), w = 1 + .012 * Math.sin(a * 5 + 1) + .01 * Math.sin(a * 9); const [x, y] = proj(b.x + Math.sign(c) * Math.pow(Math.abs(c), 1 / 3) * (b.a + out) * w, b.y + Math.sign(s) * Math.pow(Math.abs(s), 1 / 3) * (b.b + out) * w, dz); i ? p.lineTo(x, y) : p.moveTo(x, y); }
      p.closePath(); return p;
    }
    const quad = (p, x, y, w, d, z = 0) => { [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].forEach(([a, b], i) => { const q = proj(a, b, z); i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]); }); p.closePath(); };
    function hull(pts) { pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const h = []; for (const p of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return half(pts).concat(half(pts.reverse())); }
    function builtHeight(b) { const pl = B.plan(b), a = M.current(b); return a.status === 'complete' ? pl.peak : Math.max(.3, Math.min(pl.top, Math.max(anims.get(b.id)?.p ?? B.progress(b), B.ruinLevel(b)) * pl.top / .92)); }
    function buildLand() {
      dirtyLand = false; const L = land = {}, b = bounds;
      L.shallow2 = shore(b, 2.1); L.shallow = shore(b, 1.05); L.foam = shore(b, .3); L.wall = shore(b, 0, -.55); L.top = shore(b, 0); L.sand = shore(b, -.18); L.grass = shore(b, -.5);
      L.road = new Path2D(); L.kerb = new Path2D(); L.walk = new Path2D(); L.dash = new Path2D(); L.zebra = new Path2D(); L.shadow = new Path2D(); L.lawn = new Path2D();
      const alone = !list.length;
      for (const p of shown) {
        const [x, y] = cen(p), h = PITCH / 2; if (!alone) quad(L.road, x - h - ST / 2, y - h - ST / 2, PITCH + ST, PITCH + ST);
        quad(L.kerb, x - 2, y - 2, 4, 4, 0); quad(L.walk, x - 2, y - 2, 4, 4, .05);
        if (!alone) {
          const seg = (a, b2, c, d) => { const u = proj(a, b2), v = proj(c, d); L.dash.moveTo(...u); L.dash.lineTo(...v); };
          seg(x - 1.6, y + h, x + 1.7, y + h); seg(x - 1.6, y - h, x + 1.7, y - h); seg(x + h, y - 1.6, x + h, y + 1.7); seg(x - h, y - 1.6, x - h, y + 1.7);
          for (let i = 0; i < 5; i++) { quad(L.zebra, x + 2.1 + i * .24, y + 1.55, .13, .36); quad(L.zebra, x + 1.55, y + 2.1 + i * .24, .36, .13); }
        }
      }
      const e = to, sx = e.sx * e.len, sy = e.sy * e.len, cast = (x, y, w, d, z) => {
        const pts = []; for (const [a, c] of [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]) pts.push(proj(a, c), proj(a + sx * z, c + sy * z));
        hull(pts).forEach((q, i) => i ? L.shadow.lineTo(q[0], q[1]) : L.shadow.moveTo(q[0], q[1])); L.shadow.closePath();
      };
      for (const bd of list) { const [x, y] = cen(bd.plot), lim = builtHeight(bd); for (const v of B.plan(bd).vols) { const q = v.round ? .16 : 0; cast(x + v.x + v.w * q, y + v.y + v.d * q, v.w * (1 - 2 * q), v.d * (1 - 2 * q), Math.min(9, v.h, lim)); } }
      const blob = (x, y, r) => { const [u, v] = proj(x + sx * .4, y + sy * .4); L.shadow.moveTo(u + r, v); L.shadow.ellipse(u, v, r, r * .5, 0, 0, 7); };
      for (const w of wild) blob(w.x, w.y, .42 * w.s);
      for (const p of shown) for (const q of plotTrees(p)) blob(q.x, q.y, .42 * q.s);
    }

    /* ---------- plots without a building are gardens waiting ---------- */
    const parkKind = p => Math.floor(hash(p[0] * 7.7 + p[1] * 3.1 + 2) * 4);
    const treeCache = new Map();
    function plotTrees(p) {
      const b = byPlot.get(p.join()), key = p.join() + (b ? b.id + M.current(b).status : list.length ? 'park' : 'empty'); if (treeCache.has(key)) return treeCache.get(key);
      const [x, y] = cen(p), o = [], r = rng(p[0] * 91 + p[1] * 17 + 400);
      if (b) { const st = M.current(b).status; if (st !== 'building') for (const [a, c] of B.plan(b).garden) o.push({ x: x + a, y: y + c, k: st === 'ruin' ? 3 : [1, 3, 4, 1][Math.floor(r() * 4)], s: .8 + r() * .3, r: r() * 9 }); }
      else if (list.length) { const kd = parkKind(p), spots = kd === 0 ? [[-1.4, -1.4], [0, -1.5], [1.4, -1.5], [-1.5, -.3], [1.4, 1.4]] : kd === 1 ? [[-1.68, -1.68], [-.6, -1.7], [.5, -1.7], [1.65, -1.65], [-1.7, .3]] : kd === 2 ? [[-1.4, -1.5], [1.4, -1.5], [-1.4, 1.3], [1.4, 1.2], [-1.45, -.1], [1.4, -.2]] : [[-1.3, -1.3], [-.4, -1.3], [.5, -1.3], [1.4, -1.3], [-1.3, -.3], [-.4, -.3], [.5, -.3], [1.4, -.3], [-1.3, .7], [-.4, .7], [.5, .7], [1.4, .7]];
        for (const [a, c] of spots) o.push({ x: x + a, y: y + c, k: kd === 3 ? 4 : kd === 2 ? [2, 3][Math.floor(r() * 2)] : [1, 3, 1, 4, 0, 1, 3][Math.floor(r() * 7)], s: kd === 3 ? .72 : .85 + r() * .4, r: r() * 9 }); }
      treeCache.set(key, o); return o;
    }
    function drawBase(g, p, b) { // everything flat on a plot
      const ell = (x, y, r, col, a) => { const q = g.pt(x, y, 0); g.ctx.beginPath(); g.ctx.ellipse(q[0], q[1], r * E, r * F, 0, 0, 7); g.ctx.fillStyle = g.col(col, 'T', a); g.ctx.fill(); };
      if (b) {
        const st = M.current(b).status;
        if (st === 'building') return B.siteFloor(g, b.seed);
        const green = st === 'ruin' || ['Health', 'Relationships', 'Other'].includes(b.category);
        g.slab(-1.88, -1.88, 0, 3.76, 3.76, green ? '#a7ba86' : '#e4dfd2');
        if (st === 'ruin') { const r = rng(b.seed + 3); for (let i = 0; i < 26; i++) ell(-1.7 + r() * 3.4, -1.7 + r() * 3.4, .06 + r() * .2, ['#9bb077', '#c2c08a', '#d8cba6'][i % 3], .8); for (let i = 0; i < 18; i++) ell(-1.7 + r() * 3.4, -1.7 + r() * 3.4, .035, ['#d08a55', '#d9a85e', '#b96f4c'][i % 3]); }
        else if (green) { g.slab(-.3, -1.88, .002, .6, 3.76, '#dcd6c6'); g.slab(-1.88, -.3, .002, 3.76, .6, '#dcd6c6'); }
        else for (let i = -1.76; i < 1.88; i += .11) g.line([[-1.88, i, 0], [1.88, i, 0]], g.col('#cbc5b5', 'T', .75), .018); // raked gravel
        return;
      }
      g.slab(-1.88, -1.88, 0, 3.76, 3.76, '#a9bf86');
      if (!list.length) { // the very first plot: pegged out, waiting
        g.slab(-1.5, -1.5, .003, 3, 3, '#e0c9a0'); const s = g.col('#fff6e2', .8);
        for (const [a, c] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) g.post(a, c, 0, .4, .06, '#b0835a');
        g.line([[-1.5, -1.5, .32], [1.5, -1.5, .32], [1.5, 1.5, .32], [-1.5, 1.5, .32], [-1.5, -1.5, .32]], s, .03);
        g.post(-.32, .2, 0, .55, .06, '#8f6f55'); g.post(.32, .2, 0, .55, .06, '#8f6f55'); g.box(-.5, .16, .42, 1, .07, .5, '#fbf1dd', '#fffaf0');
        g.wallL(-.5, .235, .42, (c, f) => { c.fillStyle = g.col('#c4684a', f); c.fillRect(.12, .33, .76, .05); c.fillStyle = g.col('#8a9a90', f); c.fillRect(.12, .2, .5, .04); c.fillRect(.12, .11, .62, .04); });
        return;
      }
      const kd = parkKind(p);
      const c = g.ctx, W = '#6fb7b9', boulder = (x, y, r) => { const [a, b] = g.pt(x, y, 0); c.fillStyle = g.col('#85868a', .25); c.beginPath(); c.moveTo(a - r, b); c.quadraticCurveTo(a - r * .9, b - r, a, b - r * 1.05); c.quadraticCurveTo(a + r, b - r * .8, a + r, b); c.quadraticCurveTo(a, b + r * .5, a - r, b); c.fill(); c.fillStyle = g.col('#aeb0ab', 'T'); c.beginPath(); c.ellipse(a - r * .12, b - r * .72, r * .5, r * .26, -.15, 0, 7); c.fill(); };
      if (kd === 0) { // koi pond and a red bridge
        for (const k of [.09, 0]) for (const [x, y, r] of [[.55, -.35, .72], [-.2, .35, .8], [-.75, .95, .5]]) ell(x, y, r + k, k ? '#cfc9ba' : W); ell(-.3, .3, .4, '#8fcfca', .6); for (const [x, y] of [[-.6, .75], [.75, -.55], [.1, .75]]) ell(x, y, .1, '#86a870'); for (const [x, y, q] of [[-.05, .55, '#e8643f'], [.6, -.1, '#fbf1dd'], [-.8, 1.05, '#e8643f']]) { const [a, b] = g.pt(x, y, 0); c.fillStyle = g.col(q, 'T'); c.beginPath(); c.ellipse(a, b, .09, .035, .5, 0, 7); c.fill(); }
        const N = 10, P = (i, y, z = 0) => { const u = i / N; return [-1.15 + 2.3 * u, y, .06 + Math.sin(Math.PI * u) * .46 + z]; }, edge = (y, z) => Array.from({ length: N + 1 }, (_, i) => P(i, y, z)); for (let i = 0; i < N; i++) g.poly([P(i, -.12), P(i + 1, -.12), P(i + 1, .22), P(i, .22)], g.col('#c98a5c', g.env.kT * .7 + .1)); g.poly([...edge(.22, 0), ...edge(.22, -.09).reverse()], g.col('#b23c28', 'L'));
        for (const y of [-.12, .22]) { g.line(edge(y, .2), g.col('#d9503a', 'L'), .045); for (let i = 0; i <= N; i += 2) { const q = P(i, y); g.post(q[0], q[1], q[2], .24, .04, '#cf4b33'); } } for (const q of [[1.2, -.75, .15], [-1.2, .4, .13], [-.35, 1.3, .16]]) boulder(...q); g.toro(1.1, .75, 0, 1.2);
      } else if (kd === 1) { // raked stone garden
        g.slab(-1.45, -1.45, .002, 2.9, 2.9, '#ece7da'); for (let i = -1.35; i < 1.45; i += .12) g.line([[-1.4, i, .003], [1.4, i, .003]], g.col('#cfc9b9', 'T'), .02); const isle = (x, y, r) => { ell(x, y, r + .3, '#ece7da'); for (const k of [.3, .2, .1]) { const [a, b] = g.pt(x, y, 0); c.strokeStyle = g.col('#cfc9b9', 'T'); c.lineWidth = .02; c.beginPath(); c.ellipse(a, b, (r + k) * E, (r + k) * F, 0, 0, 7); c.stroke(); } ell(x, y, r, '#93aa74'); };
        isle(-.55, -.45, .34); boulder(-.65, -.5, .24); boulder(-.35, -.35, .13); isle(.65, .5, .26); boulder(.65, .5, .2); isle(-.65, .85, .14); boulder(-.65, .85, .13); for (const [x, y, w, d] of [[-1.5, 1.45, 3, .06], [1.45, -1.5, .06, 3]]) g.box(x, y, 0, w, d, .07, '#8f6f55');
      } else if (kd === 2) { // a path of gates
        g.slab(-.32, -1.88, .002, .64, 3.76, '#dcd6c6'); for (let i = 0; i < 6; i++) g.torii(0, -1.5 + i * .56, 0, .8, .95); for (const y of [-.9, .3, 1.5]) { g.toro(-.72, y); g.toro(.72, y); } const r = rng(p[0] * 31 + p[1]); for (let i = 0; i < 26; i++) { const x = (r() < .5 ? -1 : 1) * (.9 + r() * .8); ell(x, -1.7 + r() * 3.4, .04, ['#8aa06a', '#f6efe0', '#d9674f'][i % 3]); }
      } else { g.slab(-.2, -1.88, .002, .4, 3.76, '#dcd6c6'); for (let i = 0; i < 90; i++) ell(-1.8 + hash(i) * 3.6, -1.8 + hash(i + 50) * 3.6, .03, ['#f6d3d3', '#eeb0b8', '#fbeae6'][i % 3]); g.toro(.4, 1.5); g.toro(-.4, 1.5); }
    }

    /* ---------- landmarks of the shore ---------- */
    const SIGHTS = { // flat: lies on the ground. up: stands on it. Both around (0, 0)
      pond: { flat(g) {
        const c = g.ctx, ell = (x, y, r, q, a) => { const [u, v] = g.pt(x, y, 0); c.beginPath(); c.ellipse(u, v, r * E, r * F, 0, 0, 7); c.fillStyle = g.col(q, 'T', a); c.fill(); }, W = [[-.68, .02, .46], [0, .04, .55], [.68, -.02, .48]];
        for (const [k, q] of [[.09, '#d8cfb4'], [.03, '#8fa873'], [0, '#5fa9ac']]) for (const [x, y, w] of W) ell(x, y, w + k, q); ell(.1, -.05, .34, '#86c8c4', .55); ell(-.7, 0, .24, '#86c8c4', .4);
        for (const [x, y, w] of [[-.95, .2, .12], [-.62, .3, .1], [-.05, .42, .12], [.42, .22, .1], [.85, .16, .13], [.98, -.16, .09], [-.98, -.12, .09]]) { const [u, v] = g.pt(x, y, 0); c.fillStyle = g.col('#6f9f62', 'T'); c.beginPath(); c.moveTo(u, v); c.ellipse(u, v, w * E, w * F, 0, .5, 6); c.closePath(); c.fill(); }
        for (const [x, y] of [[-.62, .3], [.86, .15]]) { const [u, v] = g.pt(x, y, 0); for (const [a, b, q] of [[-.045, -.02, '#ee8fa2'], [.045, -.02, '#ee8fa2'], [0, -.045, '#fbd9dc'], [0, 0, '#f7b9c2']]) { c.fillStyle = g.col(q, .9); c.beginPath(); c.ellipse(u + a, v + b, .034, .042, a * 9, 0, 7); c.fill(); } }
      }, up(g) { const c = g.ctx; for (const [x, y, h, t] of [[-.5, -.46, .42, 1], [-.42, -.5, .3], [-.6, -.42, .33], [-.34, -.52, .47, 1], [.5, -.5, .36, 1], [.6, -.48, .28], [.42, -.53, .3]]) { const [u, v] = g.pt(x, y, 0); c.strokeStyle = g.col('#5d7f52', .6); c.lineWidth = .022; c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u, v - h * .6, u + .05, v - h); c.stroke(); if (t) { c.strokeStyle = g.col('#8a5a3c', .6); c.lineWidth = .05; c.lineCap = 'round'; c.beginPath(); c.moveTo(u + .045, v - h - .02); c.lineTo(u + .055, v - h - .12); c.stroke(); c.lineCap = 'butt'; } }
        for (const [x, y, w] of [[1.2, -.3, .13], [-1.18, .28, .12], [-1.05, .42, .08]]) rock(g, x, y, w, '#85868a', '#aeb0ab'); } },
      stones: { flat(g) { const c = g.ctx; for (let i = 0; i < 26; i++) { const [u, v] = g.pt((hash(i) - .5) * 1.3, (hash(i + 40) - .4) * 1.1, 0); c.fillStyle = g.col(i % 3 ? '#f6d3d3' : '#eeb0b8', 'T'); c.beginPath(); c.ellipse(u, v, .035, .02, i, 0, 7); c.fill(); } }, up(g) { for (const [x, y, w] of [[-.42, .12, .13], [-.2, .3, .17], [.14, .34, .13], [.38, .12, .16], [.5, .3, .09]]) rock(g, x, y, w, '#cfcac0', '#fbf8f0'); } },
      shrine: { flat(g) { g.slab(-.16, -.3, .002, .86, .6, '#dcd6c6'); }, up(g) { // a wayside shrine behind its own small gate
        g.box(-.62, -.3, 0, .6, .6, .1, '#b5b1a5', '#cfcabd'); g.box(-.54, -.2, .1, .4, .4, .38, '#a9674a', '#c98a5c'); g.poly([[-.139, -.09, .12], [-.139, .09, .12], [-.139, .09, .4], [-.139, -.09, .4]], g.col('#4a2c2a', 'R')); for (const y of [-.03, .03]) g.line([[-.135, y, .12], [-.135, y, .4]], g.col('#e8c98a', 'R'), .016);
        g.hip(-.68, -.34, .48, .68, .68, .12, .3, .2, '#33465f'); g.chochin(-.06, .22, .4, .055); g.chochin(-.06, -.24, .4, .055); g.torii(.56, 0, 0, .62, .78, '#cf4b33', 'y'); } },
      bench: { flat() {}, up(g) { for (const y of [-.26, .22]) g.box(-.05, y, 0, .14, .04, .1, '#7a5a42'); g.box(-.08, -.34, .1, .2, .68, .03, '#b0835a', '#cfa274'); g.toro(-.1, -.62, 0, 1.3); } },
      boat: { flat(g) { const c = g.ctx, [u, v] = g.pt(.04, 0, 0); c.fillStyle = 'rgba(50,44,70,.2)'; c.beginPath(); c.ellipse(u, v + .05, .52, .13, .5, 0, 7); c.fill(); }, up(g) { const P2 = (y, w, z) => [[-w, y, z], [w, y, z]], n = [-.55, -.35, -.1, .2, .42, .56], w = [.02, .13, .18, .17, .1, .02], z = [.2, .14, .12, .12, .15, .21], L = n.map((y, i) => P2(y, w[i], z[i])[0]), R2 = n.map((y, i) => P2(y, w[i], z[i])[1]); g.poly([...R2, ...n.map((y, i) => [w[i] * .5, y, 0]).reverse()], g.col('#a9553c', 'R')); g.poly([...L, ...R2.slice().reverse()], g.col('#6b4634', .35)); for (const i of [2, 3]) g.poly([[-w[i], n[i], z[i]], [w[i], n[i], z[i]], [w[i], n[i] + .07, z[i]], [-w[i], n[i] + .07, z[i]]], g.col('#d3a878', 'T')); g.line(R2, g.col('#fbf1dd', .8), .025); g.line(L, g.col('#e3d3b4', .6), .02); } },
    };
    function rock(g, x, y, w, dark, pale) { const c = g.ctx, [a, b] = g.pt(x, y, 0); c.fillStyle = g.col(dark, .3); c.beginPath(); c.moveTo(a - w, b); c.quadraticCurveTo(a - w * .9, b - w, a, b - w * 1.05); c.quadraticCurveTo(a + w, b - w * .8, a + w, b); c.quadraticCurveTo(a, b + w * .5, a - w, b); c.fill(); c.fillStyle = g.col(pale, 'T'); c.beginPath(); c.ellipse(a - w * .12, b - w * .66, w * .56, w * .3, -.15, 0, 7); c.fill(); }
    function sight(g, q, part) {
      const [x, y] = proj(q.x, q.y); ctx.save(); ctx.translate(x, y); if (cam.z > 130) SIGHTS[q.k][part](g); else put(sprite('tsight' + q.k + part, 's', Math.min(100, cam.z) * dpr, { w: 3.6, h: 3.2, ax: 1.8, ay: 1.9, draw: SIGHTS[q.k][part] }), 0, 0);
      if (part === 'up' && env.lamp > .05 && (q.k === 'shrine' || q.k === 'bench')) glow(0, -.35, 1, env.lamp * .45); ctx.restore();
    }

    /* ---------- one building ---------- */
    function spec(b, p, mode) {
      const pl = B.plan(b), up = pl.peak + 2.4; return { w: 7.4, h: up + 2.4 + 2, ax: 3.7, ay: up + 2, draw: g => paint(g, b, pl, p, mode, 0) };
    }
    function paint(g, b, pl, p, mode, bounce) {
      const lvl = mode === 'building' ? B.ruinLevel(b) : 0;
      if (mode === 'building') B.siteStuff(g, pl, true);
      const mood = mode === 'ruin' ? B.mood(b) : ''; B.structure(g, pl, p, { mode, ruin: lvl, bounce, mood });
      if (mode === 'building') B.siteStuff(g, pl); else if (p >= .97) B.dress(g, pl, mood || M.look(b).id);
    }
    /* ---------- light ---------- */
    const halo = {};
    function glow(x, y, r, a, col = '#ffc46e') {
      let c = halo[col]; if (!c) { c = halo[col] = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 0, 64, 64, 64), k2 = rgb(col); g.addColorStop(0, css(k2, 1)); g.addColorStop(.25, css(k2, .45)); g.addColorStop(1, css(k2, 0)); q.fillStyle = g; q.fillRect(0, 0, 128, 128); }
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = clamp(a, 0, 1); ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.restore();
    }

    /* ---------- sky and sea, in screen space ---------- */
    const clouds = Array.from({ length: 9 }, (_, i) => ({ x: hash(i + 3), y: hash(i + 30), s: .7 + hash(i + 60) * .9, v: .4 + hash(i + 90) * .6, k: i % 3 }));
    const boats = Array.from({ length: 5 }, (_, i) => ({ a: hash(i + 7) * TAU, r: 1.5 + hash(i + 17) * .55, v: (.006 + hash(i) * .006) * (i % 2 ? 1 : -1), col: ['#d0442f', '#fbf5e8', '#fbf5e8', '#d9b777', '#5d7ba0'][i] }));
    const stars = Array.from({ length: 110 }, (_, i) => [hash(i * 1.7), hash(i * 2.9 + 4), hash(i * 3.3 + 8)]);
    let cloudArt = null;
    function cloudSprites() {
      const col = env.cloud, id = col.map(v => Math.round(v / 6)).join(); if (cloudArt && cloudArt.id === id) return cloudArt;
      const shapes = [[[0, -6, 120], [26, -24, 86], [54, -42, 50], [-24, 12, 74]], [[-20, 0, 110], [20, -18, 112], [0, -36, 58], [70, 18, 60]], [[0, -6, 90], [34, -24, 70], [-18, 12, 58]]];
      cloudArt = shapes.map(sh => { const c = document.createElement('canvas'); c.width = 460; c.height = 230; const x = c.getContext('2d'); x.scale(2, 2); x.translate(42, 78); x.beginPath(); for (const [a, b, w] of sh) x.roundRect(a, b - 10, w, 19, 9.5); x.save(); x.clip(); const g = x.createLinearGradient(0, -66, 0, 22); g.addColorStop(0, css(mixC(col, [255, 255, 255], .25 * (1 - env.night)))); g.addColorStop(.7, css(col, .9)); g.addColorStop(1, css(mixC(col, env.low, .4), .5)); x.fillStyle = g; x.fillRect(-60, -80, 300, 130); x.restore(); return c; });
      cloudArt.id = id; return cloudArt;
    }
    function overcast(art, hy, px) { // a second, heavier layer of cloud, and in a storm a slow light behind it
      const u = lightning(), s = clamp(W / 900, .8, 1.7); if (u > .01) glow(W * (.3 + .4 * hash(Math.floor(t / 17))), hy * .3, Math.max(260, hy * .8), u * .8, '#dfe2ff');
      for (let i = 0; i < 13; i++) { const w = 330 * s * (.8 + hash(i + 5) * .6), span = W + w * 2, x = ((hash(i + 44) * span + t * (4 + hash(i) * 5) * (1 + env.wind) - px * .07) % span + span) % span - w; ctx.globalAlpha = Math.min(1, env.cover) * (.5 + hash(i + 8) * .4); ctx.drawImage(art[i % 3], x, hy * (-.12 + hash(i + 21) * .72) - 40 * s, w, w * .5); } ctx.globalAlpha = 1;
    }
    const lightning = () => (calm.matches ? 0 : env.storm * Math.pow(Math.max(0, Math.sin(t * .37) * Math.sin(t * .231 + 1)), 5)); // swells and fades over seconds, never a flash
    function rainbow(hy, px, over = 0) { // over: a pale arc of light across the view, for when no sky is in it
      if (over) hy = H * .5; const R = clamp(hy * 1.35, W * .3, W * .62), x = W * (W < 700 ? .5 : .56) - px * .02, y = hy + R * .22, a = env.bow * (1 - env.night) * (over ? .2 * over : .5), w = R * .026; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Math.max(0, hy)); ctx.clip(); ctx.lineWidth = w * 1.25;
      ['#e2685c', '#ee9a52', '#f3cf66', '#8fc08a', '#6fb0c8', '#6f82c0', '#9a7cb8'].forEach((q, i) => { const f = ctx.createLinearGradient(0, hy - R * .75, 0, hy); f.addColorStop(0, css(rgb(q), a)); f.addColorStop(1, css(rgb(q), over ? 0 : a * .45)); ctx.strokeStyle = f; ctx.beginPath(); ctx.arc(x, y, R - i * w, Math.PI, TAU); ctx.stroke(); }); ctx.restore();
    }
    const hills = [0, 1, 2].map(j => Array.from({ length: 60 }, (_, i) => .5 + .5 * Math.sin(i * (.42 + j * .13) + j * 2.1) * .7 + hash(i + j * 80) * .22));
    function backdrop(ox, oy) {
      const [bx, by] = proj(bounds.x, bounds.y - 0), top = proj(bounds.x - bounds.a * .9, bounds.y - bounds.b * .9), ty = oy + top[1] * cam.z;
      let hy = ty - cam.z * .9 - H * .025; if (hy > H * .42) hy = H * .42 + (hy - H * .42) * .35;
      const px = (cam.x - bx) * cam.z;
      if (hy > -200) {
        const g = ctx.createLinearGradient(0, Math.min(0, hy - H * .55), 0, hy); g.addColorStop(0, css(env.top)); g.addColorStop(.55, css(env.mid)); g.addColorStop(1, css(env.low)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Math.max(0, hy) + 1);
        if (env.night > .05) { ctx.fillStyle = '#fff4d8'; for (const [a, b, c] of stars) { ctx.globalAlpha = env.night * (1 - env.cover) * (1 - env.mist) * (.35 + .65 * Math.abs(Math.sin(t * (.4 + c) + c * 20))) * (1 - b * .8); const r = .6 + c * 1.1; ctx.fillRect(((a * W * 1.2 - px * .03) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * .1, b * hy, r, r); } ctx.globalAlpha = 1; }
        // sun or moon travels across the sky with the hour
        const day = env.hour > 5.6 && env.hour < 19.6, u = day ? (env.hour - 5.6) / 14 : ((env.hour + 24 - 19.6) % 24) / 10, sx = W * (day ? .92 - u * .46 : .7 - u * .4), sy = Math.max(hy > 190 ? 104 : -99, hy - Math.sin(u * Math.PI) * Math.min(H * .34, 300, Math.max(60, hy * .95)) - 8);
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hy); ctx.clip(); const R = day ? 34 : 24, seen = clamp(1 - env.cover * .94 - env.mist * .5, 0, 1); glow(sx, sy, day ? 230 : 120, (day ? .55 : .35) * (.25 + seen * .75),  day ? '#ffcf8a' : '#cfd6ff');
        ctx.globalAlpha = seen; ctx.fillStyle = day ? css(mixC([255, 244, 224], [226, 78, 56], clamp(Math.abs(u - .5) * 3.4 - .3, 0, 1))) : '#f6efd9'; ctx.beginPath(); ctx.arc(sx, sy, R, 0, 7); ctx.fill(); if (!day) { ctx.fillStyle = 'rgba(190,184,190,.35)'; for (const [a, b, r] of [[-7, -5, 6], [7, 3, 4], [-2, 9, 3]]) { ctx.beginPath(); ctx.arc(sx + a, sy + b, r, 0, 7); ctx.fill(); } }
        
        ctx.restore();
        const art = cloudSprites(); clouds.forEach((c, i) => { const s = c.s * clamp(W / 1100, .55, 1.15), w = 230 * s, span = W + w * 2, x = ((c.x * span + t * c.v * 5 - px * (.05 + c.v * .05)) % span + span) % span - w; ctx.globalAlpha = .55 + c.v * .35; ctx.drawImage(art[c.k], x, hy * (.1 + c.y * .66) - 60 * s, w, 115 * s); }); ctx.globalAlpha = 1; if (env.cover > .02) overcast(art, hy, px); if (env.bow > .02) rainbow(hy, px);
        // whoever sits in the moon is never behind a cloud
        const mr = !day && riding('moon'); if (mr) { ctx.save(); ctx.globalAlpha = .35 + .65 * env.night; ctx.fillStyle = '#f6efd9'; ctx.beginPath(); ctx.arc(sx, sy, 36, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(206,196,170,.4)'; for (const [a, b, r] of [[-20, -14, 6], [18, 14, 7], [20, -13, 4]]) { ctx.beginPath(); ctx.arc(sx + a, sy + b, r, 0, 7); ctx.fill(); } inSky(mr, sx, sy + (mr.hidden ? 20 : 27), mr.hidden ? 40 : 54); ctx.restore(); }
        const an = riding('cloud'), st = riding('star'), T1 = calm.matches || party.still ? .45 : (t % 38) / 28; if (an && hy > 30) { const x = W * .66 + Math.sin(t * .05) * W * .05 - px * .05, y = hy * .42, w = 190; inSky(an, x - 26, y - 4, an.hidden ? 27 : 58); ctx.globalAlpha = .95; ctx.drawImage(art[0], x - w * .5, y - w * .22, w, w * .5); ctx.globalAlpha = 1; }
        if (st && hy > 30 && T1 < 1) { const x = W * (1.08 - T1 * 1.2), y = Math.min(hy * .3, 96) + hy * T1 * .4, s = st.hidden ? 34 : 60; glow(x, y - s * .4, s, .5, '#ffe29a'); ctx.strokeStyle = 'rgba(255,236,180,.35)'; ctx.lineCap = 'round'; for (const [w, l] of [[5, 60], [2, 110]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + s * .3, y - s * .7); ctx.lineTo(x + s * .3 + l, y - s * .7 - l * .36); ctx.stroke(); } ctx.lineCap = 'butt'; inSky(st, x, y, s); }
        { // the mountain, snow on its shoulders
          const hm = Math.min(hy * .86, 260) * clamp(W / 700, .7, 1), mx = W * (W < 700 ? .42 : .3) - px * .02, w = hm * 2.35, side = (s, q) => mx + s * (hm * .11 + w * Math.pow(q, 1.75)), at2 = q => hy + 1 - hm * (1 - q), body = q1 => { ctx.beginPath(); ctx.moveTo(side(-1, 0), at2(0)); ctx.quadraticCurveTo(mx - hm * .04, at2(0) + hm * .03, mx, at2(0) + hm * .012); ctx.quadraticCurveTo(mx + hm * .05, at2(0) - hm * .012, side(1, 0), at2(0)); for (let i = 1; i <= 14; i++) ctx.lineTo(side(1, q1 * i / 14), at2(q1 * i / 14)); };
          body(1); for (let i = 14; i >= 0; i--) ctx.lineTo(side(-1, i / 14), at2(i / 14)); ctx.closePath(); const g = ctx.createLinearGradient(0, at2(0), 0, hy); g.addColorStop(0, css(mixC(env.hill, env.top, .55))); g.addColorStop(.75, css(mixC(env.hill, env.low, .45))); g.addColorStop(1, css(mixC(env.low, env.hill, .12))); ctx.fillStyle = g; ctx.fill();
          body(.3); const n = 9; for (let i = 0; i <= n; i++) { const u = i / n, q = i % 2 ? .3 + hash(i) * .16 : .17 + hash(i + 4) * .06; ctx.lineTo(lerp(side(1, .3), side(-1, .3), u), at2(q)); } for (let i = 14; i >= 0; i--) ctx.lineTo(side(-1, .3 * i / 14), at2(.3 * i / 14)); ctx.closePath(); ctx.fillStyle = css(mixC(env.cloud, [255, 255, 255], .5 * (1 - env.night)), .95); ctx.fill();
        }
        hills.forEach((h, j) => { ctx.fillStyle = css(mixC(env.low, env.hill, .32 + j * .26)); ctx.beginPath(); ctx.moveTo(0, hy + 1); const sp = Math.max(W, 700) / 26, sh = px * (.03 + j * .03) + j * 90, hh = [46, 32, 20][j] * clamp(W / 1100, .6, 1) * clamp(hy / 170, .4, 1); for (let i = -1; i <= 28; i++) { const a = i + Math.floor(sh / sp), x = i * sp - (sh % sp), v = h[((a % 60) + 60) % 60] * hh; const nx = x + sp, nv = h[(((a + 1) % 60) + 60) % 60] * hh; if (i < 0) ctx.lineTo(x, hy - v); ctx.quadraticCurveTo(x, hy - v, (x + nx) / 2, hy - (v + nv) / 2); } ctx.lineTo(W, hy + 1); ctx.closePath(); ctx.fill(); });
      }
      const y0 = Math.max(0, hy), g = ctx.createLinearGradient(0, hy, 0, Math.max(H, hy + H * .9)); g.addColorStop(0, css(env.seaF)); g.addColorStop(.16, css(mixC(mixC(env.seaF, env.seaN, .5), [214, 208, 214], .16 * (1 - env.night)))); g.addColorStop(.5, css(mixC(env.seaF, env.seaN, .86))); g.addColorStop(1, css(env.seaN)); ctx.fillStyle = g; ctx.fillRect(0, y0, W, H - y0);
      // light on the water
      ctx.strokeStyle = css(mixC(env.low, [255, 255, 255], .4)); ctx.lineCap = 'round'; const n = Math.round(clamp(W * H / 14000, 30, 110));
      for (let i = 0; i < n; i++) { const v = hash(i * 3.1), y = ((hy + 6 + Math.pow(v, 1.3) * H * 1.3)), dep = clamp((y - hy) / H, 0, 1), x = ((hash(i * 7.7) * W * 1.3 - px * (.3 + dep * .7)) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * .15, a = Math.sin(t * .8 + i * 2.4); if (a < 0 || y < y0) continue; ctx.globalAlpha = a * (.3 + env.wind * .22); ctx.lineWidth = 1 + dep * 1.6; const q = (5 + dep * 11) * (1 + env.wind * .4 + env.storm * .5); ctx.beginPath(); for (const o of i % 3 ? [0] : [-q * 1.9, 0]) for (const r of [q, q * .55]) { ctx.moveTo(x + o + r, y); ctx.ellipse(x + o, y, r, r * .62, 0, 0, Math.PI, true); } ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    }
    function drawBoats(g) {
      for (const b of boats) {
        const pal = b === boats[0] && riding('boat'), a = pal ? -.3 + .45 * Math.sin(t * .012) : b.a + t * b.v, R = Math.max(bounds.a, bounds.b) * b.r + 3, x = bounds.x + Math.cos(a) * R, y = bounds.y + Math.sin(a) * R, [u, v] = proj(x, y), top = proj(bounds.x - bounds.a, bounds.y - bounds.b)[1]; if (v < top + .5) continue;
        const d = Math.sign((-Math.sin(a) - Math.cos(a)) * b.v) || 1, bob = Math.sin(t * 1.4 + b.r * 9) * .03; ctx.save(); ctx.translate(u, v + bob); ctx.scale(d, 1); ctx.rotate(Math.sin(t + b.r * 7) * (.03 + env.wind * .05) + env.wind * .1);
        ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(-.35, .08, .8, .07, 0, 0, 7); ctx.fill();
        ctx.fillStyle = g.col('#8a5a43', .5); ctx.beginPath(); ctx.moveTo(-.5, -.08); ctx.lineTo(.58, -.12); ctx.quadraticCurveTo(.42, .12, .2, .12); ctx.lineTo(-.35, .12); ctx.closePath(); ctx.fill(); ctx.fillStyle = g.col('#fbf1dd', .7); ctx.fillRect(-.5, -.12, 1.02, .045);
        ctx.fillStyle = g.col('#8f6f55', .5); ctx.fillRect(-.02, -1.32, .04, 1.2); ctx.fillStyle = g.col(b.col, .85); ctx.beginPath(); ctx.moveTo(-.36, -1.2); ctx.lineTo(.36, -1.24); ctx.quadraticCurveTo(.56, -.7, .4, -.26); ctx.lineTo(-.4, -.22); ctx.quadraticCurveTo(-.2, -.7, -.36, -1.2); ctx.fill(); ctx.strokeStyle = g.col('#8f6f55', .5, .55); ctx.lineWidth = .018; for (let i = 0; i < 5; i++) { const y = -1.22 + i * .24; ctx.beginPath(); ctx.moveTo(-.33 + (i % 4 ? .06 : 0), y + .02); ctx.quadraticCurveTo(.1, y + .05, .4 + (i % 4 ? .06 : 0), y - .02); ctx.stroke(); }
        if (pal) { ctx.save(); ctx.translate(-.2, -.1); body(pal, cam.z); ctx.restore(); } ctx.restore(); if (env.lamp > .3) glow(u, v - .3, .5, env.lamp * .5);
      }
    }
    const gateAt = () => [bounds.x - bounds.a * .89 - .95, bounds.y + bounds.b * .89 + .95];
    function seaGate(g) { // a great gate standing in the shallows
      const [x, y] = gateAt(); ctx.save(); ctx.translate(...proj(x, y)); ctx.save(); ctx.globalAlpha = .2; ctx.scale(1, -.55); g.torii(0, 0, 0, 1.9, 2.3); ctx.restore();
      for (const s of [-.95, .95]) { const [u, v] = g.pt(s, 0, 0); ctx.strokeStyle = css(mixC(env.cloud, [255, 255, 255], .3), .55); ctx.lineWidth = .03; ctx.beginPath(); ctx.ellipse(u, v + .02, .3 + (calm.matches ? 0 : Math.sin(t * 1.1 + s) * .05), .13, 0, 0, 7); ctx.stroke(); }
      const god = riding('gate'), sit = z => { ctx.save(); ctx.translate(...g.pt(0, 0, z)); body(god, cam.z); ctx.restore(); }; if (god && god.hidden && !god.act) sit(2.34);
      for (const s of [-.95, .95]) for (const d of [-.32, .32]) { g.line([[s, d, 0], [s, d, 1.05]], g.col('#cf4b33', 'L'), .11); g.line([[s, d, .8], [s, 0, .8]], g.col('#cf4b33', 'R'), .07); } g.torii(0, 0, 0, 1.9, 2.3); if (god && (!god.hidden || god.act)) sit(2.42); ctx.restore();
      if (env.night > .05) { const [u, v] = proj(x, y, 1); glow(u, v, 2.4, env.night * .5, '#ff9a6b'); ctx.save(); ctx.translate(...proj(x, y)); ctx.scale(1, .4); glow(0, .6, 2, env.night * .45, '#ff9a6b'); ctx.restore(); }
    }

    /* ---------- traffic ---------- */
    function drive(c, dt) {
      c.d += c.v * dt; if (c.d >= PITCH) { c.d -= PITCH; const opts = [...c.n.to].filter(n => n !== c.a); const nx = opts[Math.floor(Math.random() * opts.length)] || c.a; c.a = c.n; c.n = nx; }
      const dx = Math.sign(c.n.x - c.a.x), dy = Math.sign(c.n.y - c.a.y); c.x = c.a.x + dx * c.d - dy * .27; c.y = c.a.y + dy * c.d + dx * .27; c.dx = dx; c.dy = dy;
    }
    function car(g, c) {
      const L = c.van ? .82 : .62, w = .3, h = .13, X = c.dx ? L : w, Y = c.dx ? w : L, x = -X / 2, y = -Y / 2, l = c.dx || c.dy;
      ctx.save(); ctx.translate(...proj(c.x, c.y)); ctx.globalAlpha = .22; g.slab(x - .03, y - .03, 0, X + .1, Y + .06, '#3b3a45'); ctx.globalAlpha = 1;
      g.box(x, y, .05, X, Y, c.van ? .3 : h, c.col); if (!c.van) { const f = l > 0 ? .2 : .3; g.box(c.dx ? x + L * f : x + .03, c.dx ? y + .03 : y + L * f, .05 + h, c.dx ? L * .5 : w - .06, c.dx ? w - .06 : L * .5, .11, '#5d7680', c.col); }
      if (env.lamp > .3) { glow(...proj(c.dx * L * .75, c.dy * L * .75), .42, env.lamp * .7, '#ffe2a8'); }
      ctx.restore();
    }
    function walkPos(w) { const s = 1.9, q = ((w.p % 15.2) + 15.2) % 15.2, e = Math.floor(q / 3.8), r = q % 3.8 - s, [x, y] = cen(w.plot); return e === 0 ? [x + r, y - s] : e === 1 ? [x + s, y + r] : e === 2 ? [x - r, y + s] : [x - s, y - r]; }
    function person(g, w) {
      ctx.save(); const q = proj(w.x, w.y, .05), hop = calm.matches ? 0 : Math.abs(Math.sin(t * 6 * (.7 + w.u) + w.u * 9)) * .018; ctx.translate(q[0], q[1] - hop); ctx.fillStyle = 'rgba(40,40,60,.18)'; ctx.beginPath(); ctx.ellipse(.02, hop, .06, .03, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = g.col('#46505a', .4); ctx.lineWidth = .035; const st = Math.sin(t * 6 * (.7 + w.u) + w.u * 9) * .035; ctx.beginPath(); ctx.moveTo(-st, 0); ctx.lineTo(0, -.09); ctx.lineTo(st, 0); ctx.stroke(); ctx.lineCap = 'round'; ctx.strokeStyle = g.col(w.col, .6); ctx.lineWidth = .075; ctx.beginPath(); ctx.moveTo(0, -.1); ctx.lineTo(0, -.18); ctx.stroke(); ctx.lineCap = 'butt'; ctx.fillStyle = g.col(['#e8c1a0', '#c18f6b', '#8b5e44'][Math.floor(w.u * 3)], .6); ctx.beginPath(); ctx.arc(0, -.255, .036, 0, 7); ctx.fill();
      if (w.hat || env.rain > .1 || env.fall > .5 && w.u > .5) { ctx.fillStyle = g.col(['#d0442f', '#e9d3a4', '#5f7f8c', '#d0442f', '#8a6f7d', '#e6b64a'][Math.floor(w.u * 6)], .8); ctx.beginPath(); ctx.moveTo(-.15, -.31); ctx.quadraticCurveTo(-.05, -.4, .01, -.43); ctx.quadraticCurveTo(.07, -.4, .17, -.31); ctx.closePath(); ctx.fill(); ctx.strokeStyle = g.col('#6b4c3a', .5); ctx.lineWidth = .014; ctx.beginPath(); ctx.moveTo(.01, -.42); ctx.lineTo(.04, -.16); ctx.stroke(); } if (w.dog) { ctx.fillStyle = g.col('#8a6248', .5); ctx.fillRect(.1, -.065, .09, .04); ctx.fillRect(.18, -.09, .035, .04); ctx.fillRect(.105, -.03, .014, .03); ctx.fillRect(.17, -.03, .014, .03); }
      ctx.restore();
    }

    /* ---------- characters: from afar a few strong shapes, close up the figure of their own print ---------- */
    let guests = []; // { id, x, y, up, tall, hidden: not found yet, so in its hiding pose; cut: shows only its upper part; on: something it rides on, or a place in the sky }
    let party = null; // who is out today, as decided by the rules: { citizen, flat, out: [{ id, hidden }] }
    function covered(x, y, r = .2) {
      const [u, v] = proj(x, y), d = x + y;
      for (const b of list) { const [cx, cy] = cen(b.plot), [bu, bv] = proj(cx, cy), f = B.plan(b).foot; if (cx + cy <= d - .5) continue; if (u + r > bu + (f.x - f.Y) * C && u - r < bu + (f.X - f.y) * C && v > bv - B.plan(b).peak - 1 && v < bv + 2) return true; }
      for (const q of [...wild, ...shown.flatMap(plotTrees)]) { if (q.x + q.y <= d) continue; const [a, b] = proj(q.x, q.y); if (Math.abs(a - u) < .62 * q.s + r && b > v && b - 1.55 * q.s < v) return true; }
      return false;
    }
    /* Your citizen lives at the back of the island, among the trees. Visitors keep to the shore's landmarks, the sea and the sky, so none of them ever needs an empty square. */
    function cast() {
      const was = new Map(guests.map(q => [q.id, q])); guests = []; if (!party || !window.Art || !list.length) return;
      const r = rng([...today].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)), mix = l => l.map(q => [r(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]), day = Math.round(Date.parse(today) / 864e5);
      const G = bounds.goal, at = Object.fromEntries(sights.map(q => [q.k, q])), near = (q, l) => l.map(([a, b]) => [q.x + a, q.y + b]);
      const street = (x, y, m) => shown.some(p => { const [a, b] = cen(p), d = PITCH / 2 + ST / 2 + m; return Math.abs(x - a) < d && Math.abs(y - b) < d; }), green = ([x, y]) => !street(x, y, .05) && inside(x, y, G, .35) <= 1;
      const under = wild.filter(q => street(q.x, q.y, 3)).flatMap(q => near(q, [[.3, -.22], [-.2, .3]])).filter(green), turn = l => l.map((_, i) => l[(day + i) % l.length]);
      const first = (lists, or) => { for (const l of turn(lists)) for (const q of mix(l)) if (!covered(...q)) return q; return or; };
      const beside = (q, l) => { const at = near(q, l); return at.find(p => !covered(...p)) || at[0]; }; // the first of these spots that no building hides
      const add = (id, x, y, tall, more) => { const old = was.get(id); guests.push({ id, x, y, tall, ...more, act: old && old.act }); };
      { // the citizen: between at least two trees on the two far shores, never at yesterday's spot
        const free = groves.filter(q => !covered(q.x, q.y)), far = free.filter(q => (q.x - G.x) / G.a + (q.y - G.y) / G.b < -.7), l = (far.length > 1 ? far : free.length ? free : under.filter(q => !covered(...q)).map(([x, y]) => ({ x, y })));
        const one = l[(day * (l.length === 7 ? 3 : 7)) % (l.length || 1)] || { x: G.x - G.a + .9, y: G.y }; add(party.citizen, one.x, one.y, .34, { flat: party.flat, citizen: 1, spots: free.length });
      }
      const tower = f => list.filter(b => M.current(b).status === 'complete' && f(b)).sort((a, b) => B.plan(b).peak - B.plan(a).peak)[0], cedar = wild.filter(q => q.k === 2).sort((a, b) => b.s - a.s)[0] || wild[0];
      for (const { id, hidden } of party.out) {
        const h = { hidden }, on = (b, tall, more) => { const [x, y] = cen(b.plot); add(id, x, y, tall, { ...h, up: B.plan(b).peak - .06, order: .1, ...more }); };
        if (id === 'kappa') { const q = mix(near(at.pond, [[-.4, .12], [.2, .14], [.62, .06]]))[0]; add(id, ...q, .4, { ...h, wet: 1, cut: hidden }); }
        else if (id === 'foxes') add(id, ...first([near(at.shrine, [[.75, .1], [.2, .62]]), under, near(at.boat, [[-.45, .3], [-.4, -.4]]), near(at.stones, [[-.6, .3], [.1, .6]])], [at.shrine.x + .75, at.shrine.y + .1]), .44, h);
        else if (id === 'rabbitcat') hidden ? add(id, at.stones.x - .02, at.stones.y + .1, .19, h) : add(id, ...beside(at.stones, [[.12, .62], [.7, .5], [-.7, .55], [.5, .9]]), .27, h);
        else if (id === 'snowspirit') add(id, ...beside(at.bench, hidden ? [[-.1, -1.02], [.1, -.98], [.3, -.9], [.35, -.5], [.4, -.1], [.45, .3]] : [[-.1, -.28], [.4, -.1], [.45, .3]]), hidden ? .4 : .5, h);
        else if (id === 'fairy') { const q = first([under], [at.stones.x, at.stones.y]); add(id, ...q, hidden ? .2 : .44, { ...h, up: .5, light: '#fff0a8' }); }
        else if (id === 'bat') add(id, at.shrine.x, at.shrine.y + (hidden ? 0 : .02), hidden ? .15 : .36, { ...h, up: hidden ? .3 : .12, order: .5 });
        else if (id === 'devils') add(id, at.shrine.x - .34, at.shrine.y, hidden ? .17 : .34, { ...h, up: .59, order: .5 });
        else if (id === 'tengu') { const b = tower(() => true); b ? on(b, hidden ? .3 : .5) : add(id, cedar.x, cedar.y, hidden ? .26 : .42, { ...h, up: 1.62 * cedar.s, order: .1 }); }
        else if (id === 'phoenix') { const b = tower(q => M.look(q).id === 'landmark'); if (b) on(b, hidden ? .32 : .62); }
        else if (id === 'dragon') add(id, G.x + G.a + 3.6, G.y - G.b * .3, hidden ? 1.7 : 2.6, { ...h, wet: 1, cut: hidden });
        else add(id, 0, 0, { tanuki: .5, lanterncat: .36, rabbitgod: 1.05 }[id] || 1, { ...h, on: { tanuki: 'boat', lanterncat: 'balloon', rabbitgod: 'gate', moonrabbit: 'moon', angel: 'cloud', comet: 'star' }[id], cut: hidden && ['tanuki', 'lanterncat', 'rabbitgod'].includes(id) });
      }
    }
    const riding = on => guests.find(q => q.on === on);
    /* Until it is found, a visitor borrows the colour of whatever it hides against. */
    const MUTE = { rabbitcat: ['#cfcac0', .3], bat: ['#40364c', .5], devils: ['#3d4d66', .55], tengu: ['#a08a5a', .4], phoenix: ['#d8a83f', .6], angel: ['#ffffff', .5], moonrabbit: ['#e4d6ac', .82], snowspirit: ['#dfe6f4', .35], rabbitgod: ['#a8503e', .35], dragon: ['#2a4668', .5], tanuki: ['#6b4634', .25], comet: ['#ffe9b0', .5] }, LEAP = ['bat', 'fairy', 'tengu', 'comet', 'phoenix'], FLOAT = ['dragon', 'angel', 'snowspirit', 'moonrabbit'];
    function figure(q) { const [x, y] = proj(q.x, q.y, (q.wet ? -.02 : .05) + (q.up || 0)); ctx.save(); ctx.translate(x, y); body(q, cam.z); ctx.restore(); }
    function body(q, z) { // draws at the origin; one unit is z pixels
      const A = window.Art, { box: [bx, by, bw, bh], foot } = A.BODY[q.id], u = q.tall / 342, px = q.tall * z, near = smooth(clamp((px - 62) / 12, 0, 1)), a = q.act, shy = q.hidden && !(a && a.t > .25), cut = shy && q.cut, deep = cut && A.BODY[q.id].hides || by + bh;
      const m = ctx.getTransform(), big = (deep - by) * u * z; q.hit = [m.e / dpr, m.f / dpr - big / 2, Math.max(17, big * .62, bw * u * z * .4)];
      const get = n => sprite(`tfig ${q.id} ${n}`, [n, q.flat, shy, cut, q.tall].join(), Math.min(1000, z) * dpr, { w: (bw + 20) * u, h: (bh + 20) * u, ax: (foot - bx + 10) * u, ay: (deep - by + 10) * u, draw(p) {
        const c = p.ctx; c.save(); c.scale(u, u); c.translate(-foot, -deep); A.stand(c, q.id, { near: n, flat: q.flat, hidden: cut }); c.restore();
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; const wash = (col, v) => { c.fillStyle = css(col, v); c.fillRect(0, 0, c.canvas.width, c.canvas.height); };
        if (shy && MUTE[q.id]) wash(rgb(MUTE[q.id][0]), MUTE[q.id][1]); if (q.on !== 'moon') { wash([22, 26, 62], .34 * p.env.night * (q.light ? .3 : 1)); wash(p.env.low, .07); } c.restore(); // the light of the hour
      } });
      ctx.save();
      if (q.wet) { if (!calm.matches) ctx.translate(0, Math.sin(t * 1.4) * .015 * q.tall); ctx.lineWidth = .03 * q.tall; for (const r of [1, 1.45]) { ctx.strokeStyle = css(mixC([240, 252, 248], env.mid, env.night * .5), .75 / r); ctx.beginPath(); ctx.ellipse(0, 0, bw * u * .42 * r, bw * u * .12 * r, 0, 0, 7); ctx.stroke(); } }
      else if (!q.on && !q.up) { ctx.fillStyle = 'rgba(40,36,64,.26)'; ctx.beginPath(); ctx.ellipse(.03, -.005, bw * u * .42, bw * u * .13, 0, 0, 7); ctx.fill(); }
      if (q.light) { if (!calm.matches) ctx.translate(Math.sin(t * .6) * .12, Math.sin(t * 1.1) * .06); glow(0, -q.tall * .5, q.tall * 1.5, .75, q.light); }
      if (a && a.kind === 'wave' && !calm.matches) { const v = 1 - a.t / 1.9; ctx.translate(0, -Math.abs(Math.sin(a.t * 6.6)) * .16 * q.tall * v); ctx.rotate(Math.sin(a.t * 9.5) * .13 * v); }
      if (a && a.kind === 'trick' && !calm.matches) { const v = clamp(a.t / 1.5, 0, 1), up = Math.sin(v * Math.PI); if (FLOAT.includes(q.id)) { ctx.translate(0, -up * .22 * q.tall); ctx.scale(1 + up * .16, 1 + up * .16); } else { const hop = Math.abs(Math.sin(v * Math.PI * 2)) * (1 - v * .5); ctx.translate(0, -hop * .42 * q.tall); if (LEAP.includes(q.id)) { ctx.translate(0, -q.tall / 2); ctx.rotate(v * TAU); ctx.translate(0, q.tall / 2); } } }
      if (near < 1) put(get(false), 0, 0); if (near > 0) put(get(true), 0, 0, near);
      if (a && !(calm.matches && a.t > 1.2)) { const n = a.kind === 'wave' ? 5 : 12, v = clamp(a.t / 1.9, 0, 1); ctx.fillStyle = a.kind === 'wave' ? '#f5a9b4' : '#ffe39a'; for (let i = 0; i < n; i++) { const g = i / n * TAU + .4, R = q.tall * (.35 + ease(v) * .75), s = q.tall * .055 * Math.sin(Math.min(1, v * 1.02) * Math.PI); ctx.save(); ctx.translate(Math.cos(g) * R, -q.tall * .5 + Math.sin(g) * R * .8); ctx.rotate(v * 3 + i); ctx.beginPath(); ctx.moveTo(0, -s * 1.6); ctx.quadraticCurveTo(s * .2, -s * .2, s * 1.6, 0); ctx.quadraticCurveTo(s * .2, s * .2, 0, s * 1.6); ctx.quadraticCurveTo(-s * .2, s * .2, -s * 1.6, 0); ctx.quadraticCurveTo(-s * .2, -s * .2, 0, -s * 1.6); ctx.fill(); ctx.restore(); } }
      ctx.restore();
    }
    const inSky = (q, x, y, px) => { ctx.save(); ctx.translate(x, y); ctx.scale(px, px); body(q, px); ctx.restore(); };
    /* A double click on somebody. Your citizen waves; a visitor does its trick, and the interface is told. */
    function meet(q) { if (q.act) return; q.act = { kind: q.citizen ? 'wave' : 'trick', t: 0 }; hooks.onMeet?.(q.id, !!q.hidden, !!q.citizen); }
    const whoAt = (x, y) => guests.filter(q => q.hit && Math.hypot(x - q.hit[0], y - q.hit[1]) < q.hit[2]).sort((a, b) => Math.hypot(x - a.hit[0], y - a.hit[1]) - Math.hypot(x - b.hit[0], y - b.hit[1]))[0];

    /* ---------- birds, balloon, near clouds ---------- */
    const flocks = Array.from({ length: 3 }, (_, i) => ({ o: hash(i + 2) * 60, y: hash(i + 9), n: 4 + i * 2 }));
    function petals() {
      if (calm.matches || env.rain > .3 || env.fall > .3) return; ctx.fillStyle = css(mixC([250, 205, 210], env.mid, env.night * .45)); const n = Math.round(clamp(W / 60, 8, 22) * (1 + env.wind * 1.6));
      for (let i = 0; i < n; i++) { const v = 16 + hash(i) * 20, y = ((hash(i + 40) * H + t * v) % (H + 40)) - 20, x = ((hash(i + 80) * W + t * v * 1.1 + Math.sin(t * .8 + i) * 26 - cam.x * cam.z * .8) % (W + 40) + W + 40) % (W + 40) - 20, r = 2.6 + hash(i + 7) * 2.4; ctx.globalAlpha = .75; ctx.save(); ctx.translate(x, y); ctx.rotate(t * (.6 + hash(i)) + i); ctx.scale(1, .45 + .5 * Math.abs(Math.sin(t * 1.3 + i))); ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 1.1, -r * .2, 0, r); ctx.quadraticCurveTo(-r * 1.1, -r * .2, 0, -r); ctx.fill(); ctx.restore(); }
      ctx.globalAlpha = 1;
    }
    function flying(ox, oy) {
      ctx.lineCap = 'round'; ctx.strokeStyle = css(mixC([52, 66, 78], env.mid, .25)); if (env.night < .6 && env.rain < .3 && env.fall < .5) for (const f of flocks) { const T = ((t + f.o) % 60) / 60, x0 = -80 + T * (W + 240), y0 = H * (.1 + f.y * .3) - T * H * .06 + Math.sin(T * 9) * 12; for (let i = 0; i < f.n; i++) { const s = 4.5 + (i % 3), x = x0 - Math.ceil(i / 2) * 17, y = y0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9, w = Math.sin(t * 7 + i * 1.3) * s * .7; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - s, y - w); ctx.quadraticCurveTo(x - s * .4, y - w * .2 - 1, x, y); ctx.quadraticCurveTo(x + s * .4, y - w * .2 - 1, x + s, y - w); ctx.stroke(); } }
      ctx.lineCap = 'butt';
      const r = Math.max(bounds.a, bounds.b), a = t * .012 + 2.2, [bx, by] = proj(bounds.x + Math.cos(a) * r * 1.15, bounds.y + Math.sin(a) * r * 1.15, 7.5 + Math.sin(t * .25) * .5), z = cam.z, g = new G(ctx, env); // hot-air balloon
      ctx.save(); ctx.translate(ox + bx * z, oy + by * z); ctx.scale(z, z); if (env.lamp > .2) glow(0, -.1, 1.4, env.lamp * .5);
      const cols = ['#d0442f', '#d0442f', '#d0442f', '#d0442f', '#d0442f']; ctx.save(); ctx.beginPath(); ctx.moveTo(-.14, .62); ctx.bezierCurveTo(-.95, -.1, -.72, -1, 0, -1); ctx.bezierCurveTo(.72, -1, .95, -.1, .14, .62); ctx.closePath(); ctx.clip(); cols.forEach((c, i) => { ctx.fillStyle = g.col(c, [.9, 1, .7, .4, .2][env.kL >= env.kR ? i : 4 - i]); ctx.beginPath(); const x = [-.8, -.46, -.17, .17, .46, .8]; ctx.moveTo(0, -1.05); ctx.quadraticCurveTo(x[i] * 1.25, -.3, x[i] * .22, .66); ctx.lineTo(x[i + 1] * .22, .66); ctx.quadraticCurveTo(x[i + 1] * 1.25, -.3, 0, -1.05); ctx.fill(); }); ctx.strokeStyle = g.col('#8e2a1d', .5, .5); ctx.lineWidth = .02; for (let i = 0; i < 9; i++) { const y = -.86 + i * .17; ctx.beginPath(); ctx.moveTo(-.9, y); ctx.quadraticCurveTo(0, y + .13, .9, y); ctx.stroke(); } ctx.fillStyle = g.col('#fbf5e8', .8); ctx.beginPath(); ctx.arc(0, -.22, .26, 0, 7); ctx.fill(); ctx.fillStyle = g.col('#d0442f', .8); ctx.beginPath(); ctx.arc(0, -.22, .14, 0, 7); ctx.fill(); ctx.fillStyle = g.col('#33303a', .5); ctx.fillRect(-.6, -1.06, 1.2, .1); ctx.fillRect(-.4, .5, .8, .14); ctx.restore();
      ctx.strokeStyle = g.col('#8f6f55', .5); ctx.lineWidth = .015; ctx.beginPath(); ctx.moveTo(-.13, .6); ctx.lineTo(-.08, .86); ctx.moveTo(.13, .6); ctx.lineTo(.08, .86); ctx.stroke(); const cat = riding('balloon'); if (cat) { ctx.save(); ctx.translate(0, cat.hidden ? .845 : .87); body(cat, z); ctx.restore(); } ctx.fillStyle = g.col('#a9835a', .6); ctx.fillRect(cat ? -.17 : -.1, .84, cat ? .34 : .2, cat ? .2 : .15); ctx.restore();
    }
    let mist = null;
    function nearClouds() { // closer than the city, so they slide faster when you pan
      const id = env.cloud.map(v => Math.round(v / 8)).join(); if (!mist || mist.id !== id) { mist = document.createElement('canvas'); mist.width = 512; mist.height = 256; mist.id = id; const x = mist.getContext('2d'); for (const [a, b, q] of [[130, 150, 90], [220, 120, 110], [310, 130, 105], [390, 155, 80], [256, 165, 85]]) { const g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, css(env.cloud, .5)); g.addColorStop(.5, css(env.cloud, .22)); g.addColorStop(1, css(env.cloud, 0)); x.fillStyle = g; x.fillRect(0, 0, 512, 256); } }
      const z = cam.z; [[.1, .12, 1.5], [.75, .5, 1.1]].forEach(([a, b, s]) => { const w = (W * .3 + 220) * s, span = W + w * 2, x = ((a * span + t * 9 * s - cam.x * z * 1.35) % span + span) % span - w, sp = H * 1.7, y = ((b * sp - cam.y * z * 1.35) % sp + sp) % sp - H * .35, edge = Math.min(1, Math.abs(x + w / 2 - W / 2) / (W * .5)); ctx.globalAlpha = .75 * edge * (1 - env.night * .6); ctx.drawImage(mist, x, y, w, w / 2); }); ctx.globalAlpha = 1;
    }

    /* ---------- weather in front of the city ---------- */
    function ripples(ox, oy, z) { // rings where drops land, on streets, ponds and sea
      const n = Math.round(W * H / 15000 * Math.min(1, env.rain * 1.6)); ctx.lineWidth = 1.1 / z; ctx.strokeStyle = css(mixC([250, 253, 255], env.mid, env.night * .5));
      for (let i = 0; i < n; i++) { const q = t * 1.3 + hash(i) * 9, m = Math.floor(q), f = q - m, x = hash(m * 3.1 + i * 7.3) * W, y = hash(m * 5.7 + i * 2.9) * H; if (y < H * .2 && z < 60) continue; ctx.globalAlpha = (1 - f) * .55; ctx.beginPath(); ctx.ellipse((x - ox) / z, (y - oy) / z, (1 + f * 8) / z, (.5 + f * 4) / z, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
    }
    let bank = null;
    function haze(p) { // a white sea between the houses: each row of plots stands in the mist of its own street
      if (!bank || bank.key !== envKey) { bank = document.createElement('canvas'); bank.width = 256; bank.height = 96; bank.key = envKey; const x = bank.getContext('2d'), col = mixC(to.cloud, to.low, .35); x.scale(1, .375); const q = x.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, css(col, .9)); q.addColorStop(.45, css(col, .62)); q.addColorStop(1, css(col, 0)); x.fillStyle = q; x.fillRect(0, 0, 256, 256); }
      const [u, v] = proj(...cen(p)), h = hash(p[0] * 3 + p[1] * 7), d = calm.matches ? 0 : Math.sin(t * .12 + h * 9) * .9; ctx.globalAlpha = env.mist; ctx.drawImage(bank, u - 6.2 + d, v - 2.1, 12.4, 5.2); ctx.globalAlpha = env.mist * .75; ctx.drawImage(bank, u - 4 - d, v + .2, 9, 3.2); ctx.globalAlpha = 1;
    }
    function falling() { // in screen space, after everything else
      const mod = (v, m) => ((v % m) + m) % m, px = cam.x * cam.z, py = cam.y * cam.z, area = W * H;
      if (env.rain > .02) for (const [far, len, w, a, v] of [[.55, 11, .9, .42, 520], [1, 19, 1.3, .58, 760]]) {
        const n = Math.round(clamp(area / 9000, 40, 170) * env.rain), sl = .1 + env.wind * .22; ctx.strokeStyle = css(mixC([238, 245, 252], env.mid, env.night * .25), a); ctx.lineWidth = w; ctx.beginPath();
        for (let i = 0; i < n; i++) { const s = 1 + hash(i) * .35, fall = t * v * s, y = mod(hash(i + 50) * (H + 60) + fall - py * far, H + 60) - 30, x = mod(hash(i + 90) * (W + 80) - fall * sl - px * far, W + 80) - 40; ctx.moveTo(x, y); ctx.lineTo(x - len * sl * s, y + len * s); } ctx.stroke();
      }
      if (env.fall > .02) { ctx.fillStyle = css(mixC([255, 255, 255], env.mid, env.night * .2), .9); ctx.beginPath(); const n = Math.round(clamp(area / 7000, 50, 190) * env.fall); for (let i = 0; i < n; i++) { const r = .9 + hash(i + 3) * 2.1, v = 16 + r * 14, y = mod(hash(i + 50) * (H + 20) + t * v - py * (.4 + r * .25), H + 20) - 10, x = mod(hash(i + 90) * (W + 40) + Math.sin(t * .7 + i) * 16 - px * (.4 + r * .25), W + 40) - 20; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); } ctx.fill(); }
      if (env.wind > .02 && env.rain < .1 && !calm.matches) { ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const span = W + 400, x = mod(hash(i) * span + t * (130 + i * 22) - px * .8, span) - 260, y = H * (.12 + hash(i + 12) * .76), l = 90 + hash(i + 4) * 70; ctx.strokeStyle = `rgba(255,252,240,${.34 * env.wind * (1 - env.night * .4)})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + l * .35, y - 10, x + l * .62, y + 8, x + l, y - 3); ctx.stroke(); } ctx.lineCap = 'butt';
        for (let i = 0; i < 16; i++) { const x = mod(hash(i + 9) * (W + 40) + t * (95 + hash(i) * 80) - px * .8, W + 40) - 20, y = mod(hash(i + 31) * H + Math.sin(t * 1.7 + i) * 22 + x * .12, H); ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.scale(1, .4 + .5 * Math.abs(Math.sin(t * 2 + i))); ctx.fillStyle = css(mixC(rgb(['#c9502f', '#e88a45', '#7f9f6d', '#f0a653'][i % 4]), env.mid, env.night * .4), .85); ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 2, 0, 0, 7); ctx.fill(); ctx.restore(); } }
      if (env.mist > .02) { const c = mixC(env.cloud, env.low, .4), q = ctx.createLinearGradient(0, 0, 0, H); q.addColorStop(0, css(c, .34 * env.mist)); q.addColorStop(.5, css(c, .1 * env.mist)); q.addColorStop(1, css(c, .4 * env.mist)); ctx.fillStyle = q; ctx.fillRect(0, 0, W, H); }
      if (env.bow > .02) { const top = proj(bounds.x - bounds.a * .9, bounds.y - bounds.b * .9)[1], o = 1 - clamp((H / 2 + off.y + (top - cam.y - .9) * cam.z - H * .025) / 150, 0, 1); if (o > .02) rainbow(0, px, o); }
      const u = lightning(); if (u > .01) { ctx.fillStyle = `rgba(214,220,255,${u * .12})`; ctx.fillRect(0, 0, W, H); }
    }

    /* ---------- particles, in projected units ---------- */
    function burst(x, y, n, kind) { if (calm.matches) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = Math.random(); bits.push(kind === 'conf' ? { kind, x, y, vx: Math.cos(a) * v * 3.2, vy: -2.5 - Math.random() * 4, r: Math.random() * 6, w: .06 + Math.random() * .07, col: CONF[i % 6], life: 4 + Math.random() * 2, age: -Math.random() * .3 } : kind === 'dust' ? { kind, x: x + Math.cos(a) * 1.3, y: y + Math.sin(a) * .7, vx: Math.cos(a) * .5, vy: -.12 - v * .2, w: .14 + v * .22, life: 1.3 + v, age: 0 } : kind === 'spark' ? { kind, x: x + (Math.random() - .5) * 2.4, y: y + (Math.random() - .5), vx: 0, vy: -.5 - v, w: .035 + v * .03, life: 1.2 + v, age: -Math.random() * .5 } : { kind: 'lantern', x: x + (i - (n - 1) / 2) * .8, y, vx: .05 * (i % 2 ? 1 : -1), vy: -.55 - v * .2, w: .16, life: 6, age: -i * .35, r: Math.random() * 6 }); } }
    function particles(dt) {
      const g = new G(ctx, env);
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]; b.age += dt; if (b.age < 0) continue; if (b.age > b.life) { bits.splice(i, 1); continue; } const q = b.age / b.life;
        if (b.kind === 'conf') { b.vy += 3.4 * dt; b.vx *= 1 - dt * .9; if (b.vy > .8) b.vy = .8; b.x += (b.vx + Math.sin(b.age * 4 + b.r) * .3) * dt; b.y += b.vy * dt; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r + b.age * 3); ctx.scale(1, Math.cos(b.age * 7 + b.r)); ctx.globalAlpha = Math.min(1, (1 - q) * 3); ctx.fillStyle = b.col; ctx.fillRect(-b.w / 2, -b.w / 3, b.w, b.w * .66); ctx.restore(); }
        else if (b.kind === 'dust') { b.x += b.vx * dt; b.y += b.vy * dt; ctx.globalAlpha = (1 - q) * .4; ctx.fillStyle = g.col('#f0dfc0', 'T'); ctx.beginPath(); ctx.arc(b.x, b.y, b.w * (1 + q), 0, 7); ctx.fill(); }
        else if (b.kind === 'spark') { b.y += b.vy * dt; glow(b.x, b.y, b.w * 5, Math.sin(q * Math.PI) * .9); }
        else { b.x += (b.vx + Math.sin(b.age + b.r) * .12) * dt; b.y += b.vy * dt; const a = Math.min(1, b.age * 2, (1 - q) * 3); glow(b.x, b.y, .8, a * .7); ctx.globalAlpha = a; ctx.fillStyle = '#ffdc9c'; ctx.beginPath(); ctx.ellipse(b.x, b.y, .1, .13, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#e88f55'; ctx.fillRect(b.x - .06, b.y + .1, .12, .03); }
        ctx.globalAlpha = 1;
      }
    }

    /* ---------- drawing a plot ---------- */
    function drawPlot(g, p) {
      const b = byPlot.get(p.join()), [cx, cy] = cen(p), [u, v] = proj(cx, cy, .05), trees = plotTrees(p);
      const tr = front => { for (const q of trees) { const f = q.x - cx + q.y - cy > (b ? .2 : 99); if (f === front) { const [a, c] = proj(q.x, q.y, .05); tree(q.k, a, c, q.s, q.r); } } };
      tr(false); if (!b) return;
      const pl = B.plan(b), mode = M.current(b).status, an = anims.get(b.id), target = B.progress(b); let p0 = target;
      ctx.save(); ctx.translate(u, v);
      if (an && an.kind === 'finish') rays(pl, an);
      if (env.night > .05 && mode === 'complete') { ctx.save(); ctx.scale(1, .55); glow(0, 0, 4.2, env.night * .3); ctx.restore(); }
      if (an) {
        an.t += an.dt; const D = an.kind === 'finish' ? 3.2 : an.kind === 'found' ? 1.4 : an.kind === 'fall' ? 1.6 : 1.5, q = clamp(an.t / D, 0, 1);
        if (an.kind === 'found') { const s = ease(q) * (1 + Math.sin(q * Math.PI) * .08); ctx.save(); ctx.scale(1, s); paint(g, b, pl, 0, 'building', 0); ctx.restore(); }
        else if (an.kind === 'fall') { p0 = target; ctx.globalAlpha = 1; const s = q < 1 ? Math.sin(q * 40) * (1 - q) * .025 : 0; ctx.translate(s, 0); paint(g, b, pl, p0, 'ruin', 0); ctx.translate(-s, 0); }
        else { const w = smooth(q); an.p = p0 = lerp(an.from, target, w); g.wins = []; paint(g, b, pl, p0, an.kind === 'finish' && an.t > .9 ? 'complete' : 'building', 1); if (an.kind === 'finish' && Math.random() < .3 && q < .9) { const z = p0 * pl.top; bits.push({ kind: 'spark', x: u + (Math.random() - .5) * 2.6, y: v - z + Math.random() * .4, vx: 0, vy: -.6, w: .05, life: 1.2, age: 0 }); } }
        if (an.t > D + (an.kind === 'finish' ? 3 : .1)) { anims.delete(b.id); dirtyLand = true; }
      }
      const spooky = mode === 'ruin' && !an && B.mood(b) === 'haunted'; if (spooky) spirits(b, pl, false);
      if (!an) {
        const o = sprite(b.id, [mode, target.toFixed(4), pl.storeys, B.mood(b) || M.look(b).id, b.attempts.length].join(), cam.z * dpr, spec(b, target, mode)); put(o, 0, 0);
        if (env.night > .3 && o.wins.length && mode === 'complete') twinkle(o, b.seed);
      }
      if (mode === 'complete' && !an) alive(g, b, pl);
      if (spooky) spirits(b, pl, true); else if (mode === 'ruin' && !an) quiet(g, b, pl, target);
      ctx.restore(); tr(true);
    }
    function twinkle(o, seed) { for (let i = 0; i < 5; i++) { const per = 5 + i * 1.7, n = Math.floor((t + seed % 50) / per), ph = ((t + seed % 50) / per) % 1, w = o.wins[Math.floor(hash(n * 1.3 + i * 17 + seed % 97) * o.wins.length)], a = Math.min(1, ph * 9, (1 - ph) * 9); ctx.save(); ctx.transform(w[3], w[2], 0, -1, w[0], w[1]); ctx.globalAlpha = a * .95; ctx.fillStyle = hash(n + i) < .6 ? '#ffd68c' : css(mixC(env.glass, [20, 26, 50], .4)); ctx.fillRect(w[4], w[5], w[6], w[7]); ctx.restore(); } }
    function rays(pl, an) { const a = clamp((an.t - 1.6) / .8, 0, 1) * clamp((6.2 - an.t) / 1.5, 0, 1); if (a <= 0) return; ctx.save(); ctx.translate(0, -pl.peak * .55); ctx.globalCompositeOperation = 'screen'; const R = 5 + pl.peak * .7; for (let i = 0; i < 14; i++) { const q = i / 14 * TAU + (calm.matches ? 0 : an.t * .09), w = .1 + (i % 2) * .06, g = ctx.createRadialGradient(0, 0, .4, 0, 0, R); g.addColorStop(0, `rgba(255,226,176,${.5 * a})`); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(q - w) * R, Math.sin(q - w) * R); ctx.lineTo(Math.cos(q + w) * R, Math.sin(q + w) * R); ctx.fill(); } ctx.restore(); glow(0, -pl.peak * .5, R * .7, a * .55); }
    function alive(g, b, pl) {
      for (const l of pl.live) { const [x, y] = g.pt(...l.at);
        if (l.type === 'steam') for (let i = 0; i < 4; i++) { const q = ((t * .22 + i / 4 + b.seed % 7 / 7) % 1); ctx.globalAlpha = Math.sin(q * Math.PI) * .42; ctx.fillStyle = css(mixC(env.cloud, [255, 255, 255], .3 * (1 - env.night))); ctx.beginPath(); ctx.arc(x + Math.sin(q * 5 + i) * .08 + q * .3, y - q * 1.05, .06 + q * .17, 0, 7); ctx.fill(); }
        if (l.type === 'blades') blades(g, l, calm.matches ? .5 : t * .5);
      }
      ctx.globalAlpha = 1;
      if (M.look(b).id === 'landmark') carp(g, calm.matches ? null : t);
    }
    function quiet(g, b, pl, p) { // pigeons on the broken edge, leaves in the air
      const m = pl.main, vv = pl.vols[0], h = Math.min(vv.h, p * pl.top / .92) + (m.round ? .1 : .16);
      for (let i = 0; i < 5; i++) { const s = hash(b.seed + i * 7), side = i % 2, q = .12 + s * .76, [x, y] = g.pt(side ? m.x + m.w : m.x + m.w * q, side ? m.y + m.d * q : m.y + m.d, h), T = t * .5 + i * 3.7, n = Math.floor(T), hop = !calm.matches && hash(n + i * 9) < .35 ? Math.abs(Math.sin((T % 1) * Math.PI * 2)) * .09 : 0, d = hash(n + i) < .5 ? -1 : 1, peck = hash(n * 2 + i) < .4 ? .035 : 0; ctx.save(); ctx.translate(x, y - hop); ctx.scale(d * 1.25, 1.25); ctx.fillStyle = g.col(i % 3 ? '#8d97a3' : '#efe8da', .8); ctx.beginPath(); ctx.ellipse(0, -.055, .085, .05, -.25, 0, 7); ctx.moveTo(-.06, -.05); ctx.lineTo(-.15, -.015); ctx.lineTo(-.04, -.02); ctx.fill(); ctx.fillStyle = g.col(i % 3 ? '#667385' : '#efe8da', .7); ctx.beginPath(); ctx.arc(.075, -.115 + peck, .032, 0, 7); ctx.fill(); ctx.fillStyle = g.col('#d8a84e', .8); ctx.fillRect(.1, -.118 + peck, .03, .012); ctx.restore(); }
      for (let i = 0; i < 9; i++) { const q = ((t * .09 + hash(i + b.seed)) % 1), x = -1.7 + hash(i * 3 + b.seed) * 3.4 + Math.sin(q * 11 + i) * .28 + q * .5, y = -1.9 - hash(i * 5) * 1.2 + q * (2.6 + hash(i) * .8); ctx.save(); ctx.translate(x, y); ctx.rotate(q * 14 + i); ctx.globalAlpha = Math.min(1, q * 6, (1 - q) * 6); ctx.fillStyle = g.col(['#d08a55', '#d9a85e', '#b96f4c'][i % 3], .8); ctx.beginPath(); ctx.ellipse(0, 0, .07, .032, 0, 0, 7); ctx.fill(); ctx.restore(); }
    }
    /* Who lives in a haunted house: they circle it, passing behind and then in front. */
    function spirits(b, pl, front) {
      const T = calm.matches ? 2.6 : t + b.seed % 50, h = haunts(pl), a = T * .32, R = pl.main.w * .5 + .5, dim = .55 + .45 * env.night;
      if (front) for (let i = 0; i < 5; i++) { const q = (T * .03 + i / 5) % 1, x = -2 + q * 4, y = .75 + .5 * hash(i * 7 + b.seed) - Math.abs(x) * .22; ctx.save(); ctx.globalAlpha = Math.sin(q * Math.PI) * .3; ctx.fillStyle = '#dfe4f4'; ctx.beginPath(); ctx.ellipse(x, y, .75, .13, 0, 0, 7); ctx.fill(); ctx.restore(); }
      for (let i = 0; i < 3; i++) { const q = a * 1.7 + i * 2.1, d = Math.sin(q); if (d > 0 !== front) continue; const x = Math.cos(q) * (R + .15), y = d * .55 - .5 - i * .28 + Math.sin(T * 1.6 + i) * .08; glow(x, y - .08, .42, .55 * dim, '#7fd3ee'); wisp(ctx, x, y, .5, T + i); }
      if (Math.sin(a) > 0 === front) { const x = Math.cos(a) * R, y = Math.sin(a) * .5 - h + Math.sin(T * 1.1) * .13; glow(x, y, .7, .5 * dim, '#cfdcff'); ghost(ctx, x, y, .42, T, front ? -1 : 1); }
      for (let i = 0; i < 4; i++) { const q = T * (.7 + i * .09) + i * 1.7, d = Math.sin(q); if (d > 0 !== front) continue; bat(ctx, Math.cos(q) * (1 + i * .22), -pl.peak - .15 + d * .35 + Math.sin(T * 2 + i) * .14 - i * .12, .95, Math.sin(T * 13 + i * 2)); }
    }
    function markers(g) {
      for (const b of list) {
        const [cx, cy] = cen(b.plot), [u, v] = proj(cx, cy, .05), pl = B.plan(b);
        if (M.isPending(b, today) && !anims.has(b.id)) {
          const h = Math.max(1.2, Math.min(pl.top, B.progress(b) * pl.top / .92, 99)) + 1.05, y = v - Math.max(h, B.ruinLevel(b) * pl.top + 1) - .12 + (calm.matches ? 0 : Math.sin(t * 1.8) * .07), pul = calm.matches ? .4 : (t * .55) % 1, r = clamp(13 / cam.z, .2, .6);
          glow(u, y, r * 3.2, .5); ctx.strokeStyle = `rgba(255,236,196,${(1 - pul) * .9})`; ctx.lineWidth = .05; ctx.beginPath(); ctx.arc(u, y, r * (1 + pul * 1.1), 0, 7); ctx.stroke();
          ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(u, y, r, 0, 7); ctx.moveTo(u - r * .35, y + r * .9); ctx.lineTo(u, y + r * 1.45); ctx.lineTo(u + r * .35, y + r * .9); ctx.fill(); ctx.fillStyle = '#c4603f'; ctx.beginPath(); ctx.arc(u, y, r * .46, 0, 7); ctx.fill();
        }
      }
    }
    /* ---------- name plates: every building carries its PACT ---------- */
    let nameMode = 'fade', plates = [], namesUntil = performance.now() + 10000, namesOn = 1; const showNames = () => { namesUntil = performance.now() + 10000; }, hidden = () => nameMode === 'off' || nameMode === 'fade' && performance.now() > namesUntil; // they rest after ten seconds
    let ready = false; const written = new Map(), FACE = '"Zen Kaku Gothic New"', plain = '"Hiragino Sans",system-ui,sans-serif'; // plain letters until the typeface has arrived
    if (document.fonts) document.fonts.load('700 12px ' + FACE).then(f => { ready = f.length > 0; written.clear(); }, () => {});
    function wrap(text) { // at most two lines, cut with an ellipsis
      const key = text + (W <= 600); if (written.has(key)) return written.get(key); if (written.size > 300) written.clear();
      const max = W <= 600 ? 104 : 138, wide = q => ctx.measureText(q).width, cut = q => { if (wide(q) <= max) return q; const c = [...q]; while (c.length && wide(c.join('') + '\u2026') > max) c.pop(); return c.join('').trimEnd() + '\u2026'; };
      const words = text.split(' '); let a = words.shift(); while (words.length && wide(a + ' ' + words[0]) <= max) a += ' ' + words.shift();
      const lines = [cut(a)]; if (words.length && wide(a) <= max) lines.push(cut(words.join(' '))); const o = { lines, w: Math.max(...lines.map(wide)) }; written.set(key, o); return o;
    }
    function names(ox, oy) {
      plates = []; if (namesOn < .02 && (nameMode === 'off' || !selected && !hover)) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.save(); ctx.font = `700 ${W <= 600 ? 11 : 12.5}px ` + (ready ? FACE + ',sans-serif' : plain); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const is = (p, b) => p && p.join() === b.plot.join(), dark = env.night > .5;
      const rank = b => (is(selected, b) ? 0 : is(hover, b) ? 1 : M.isPending(b, today) ? 2 : { building: 3, complete: 4, ruin: 5 }[M.current(b).status]);
      for (const b of list.slice().sort((a, c) => rank(a) - rank(c))) { // where plates would collide, the more pressing one stays
        if (namesOn < .02 && !is(selected, b) && !is(hover, b)) continue;
        const [cx, cy] = cen(b.plot), [u, v] = proj(cx + 2.02, cy + 2.02), X = ox + u * cam.z, Y = oy + v * cam.z, top = b.action.charAt(0).toUpperCase() + b.action.slice(1), site = M.answersToday(b, today); if (cam.z < 15 && list.length > 14 && !site && !is(selected, b) && !is(hover, b)) continue; // from high above a big city, only the sites under way
        const q = wrap(top), w = q.w + 16 + (site ? 20 : 0), h = q.lines.length * 15 + 9, off = X < 0 || X > W || Y < 0 || Y > H; if (off) continue;
        // a plate that would cover another first tries to step aside a little
        const free = ([dx, dy]) => { const x = clamp(X - w / 2 + dx, 6, Math.max(6, W - w - 6)), y = Y + 2 + dy; return plates.some(l => x < l.x + l.w + 4 && x + w + 4 > l.x && y < l.y + l.h + 3 && y + h + 3 > l.y) ? null : { x, y }; };
        let at = null; for (const o of [[0, 0], [0, 12], [0, -14], [-26, 0], [26, 0], [-34, 12], [34, 12], [-34, -14], [34, -14], [0, 24], [-52, 0], [52, 0], [-46, -10], [46, -10]]) if ((at = free(o))) break;
        if (at) plates.push({ b, ...at, w, h, q, site });
      }
      for (const l of plates.slice().reverse()) {
        const strong = !!(is(selected, l.b) || is(hover, l.b)), v = M.current(l.b).checks[today]; ctx.globalAlpha = strong ? 1 : namesOn; ctx.fillStyle = 'rgba(20,22,45,.2)'; ctx.beginPath(); ctx.roundRect(l.x - .5, l.y + 1, l.w + 1, l.h + 1, 5); ctx.fill();
        ctx.fillStyle = strong ? (dark ? '#f6efe0' : '#23262f') : dark ? 'rgba(24,29,54,.92)' : 'rgba(250,246,236,.95)'; ctx.beginPath(); ctx.roundRect(l.x, l.y, l.w, l.h, 4); ctx.fill();
        if (l.site) { // today's answer, in the same colours and marks as the buttons
          const x = l.x + 15, y = l.y + l.h / 2; ctx.fillStyle = { y: '#2f4f7c', n: '#cf9d3c', m: '#b83a24' }[v] || '#b83a24'; ctx.beginPath(); ctx.arc(x, y, v ? 7 : 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 1.6; ctx.beginPath();
          if (v === 'y') { ctx.moveTo(x - 3, y + .2); ctx.lineTo(x - .8, y + 2.4); ctx.lineTo(x + 3.2, y - 2.3); } else if (v === 'n') { ctx.moveTo(x - 1.7, y - 2.6); ctx.lineTo(x - 1.7, y + 2.6); ctx.moveTo(x + 1.7, y - 2.6); ctx.lineTo(x + 1.7, y + 2.6); } else if (v === 'm') { ctx.moveTo(x - 2.4, y - 2.4); ctx.lineTo(x + 2.4, y + 2.4); ctx.moveTo(x + 2.4, y - 2.4); ctx.lineTo(x - 2.4, y + 2.4); } ctx.stroke();
        }
        ctx.fillStyle = strong === dark ? '#23262f' : '#f6efe0'; l.q.lines.forEach((q, i) => ctx.fillText(q, l.x + 8 + (l.site ? 20 : 0), l.y + 12.5 + i * 15));
      }
      ctx.restore();
    }
    function ringAt(p, col, w, grow = 0) { const [x, y] = cen(p), q = new Path2D(), o = 1.98 + grow; quad(q, x - o, y - o, o * 2, o * 2, .05); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke(q); }

    /* ---------- the frame ---------- */
    function frame(now) {
      requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || 0); last = now; step(dt);
    }
    function step(dt) {
      if (!bounds) return; const real = dt; if (calm.matches) dt = 0; t += dt; budget = 9;
      if (k < 1) { k = Math.min(1, k + real / 1.8); env = mix(from, to, smooth(k)); env.hour = to.hour; for (const q of ['sx', 'sy', 'len']) env[q] = lerp(from[q], to[q], smooth(k)); if (k > .5 && !land.lit) { dirtyLand = true; } } else env = to;
      for (const a of anims.values()) a.dt = calm.matches ? 9 : real;
      // camera: critically damped glide towards its target
      if (!gesture.down) { cam.tx += cam.vx * real; cam.ty += cam.vy * real; const f = Math.exp(-real * 4.2); cam.vx *= f; cam.vy *= f; }
      const lim = b => Math.max(b.a, b.b) * 1.5 + 2, c0 = proj(bounds.x, bounds.y); cam.tx = clamp(cam.tx, c0[0] - lim(bounds), c0[0] + lim(bounds)); cam.ty = clamp(cam.ty, c0[1] - lim(bounds) * .8 - 4, c0[1] + lim(bounds) * .7);
      const q = 1 - Math.exp(-real * (gesture.down ? 26 : 7)); cam.x += (cam.tx - cam.x) * q; cam.y += (cam.ty - cam.y) * q; cam.z *= Math.pow(cam.tz / cam.z, q);
      off.x += ((inset.l - inset.r) / 2 - off.x) * q; off.y += ((inset.t - inset.b) / 2 - off.y) * q;
      gesture.busy = Math.abs(cam.tz / cam.z - 1) > .02;
      const goal = bounds.goal; let mv = 0; for (const n of ['x', 'y', 'a', 'b']) { const d = goal[n] - bounds[n]; if (Math.abs(d) > .005) { bounds[n] += d * Math.min(1, real * 2.4); mv = 1; } else bounds[n] = goal[n]; }
      if (mv || dirtyLand || !land) { buildLand(); land.lit = k > .5; }
      if (anims.size) { for (const [id, a] of anims) if (a.p !== undefined && a.kind !== 'fall') { dirtyLand = true; break; } }

      for (const q of guests) { q.hit = null; if (q.act && (q.act.t += real) > 2.2) q.act = null; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const z = cam.z, ox = W / 2 + off.x - cam.x * z, oy = H / 2 + off.y - cam.y * z;
      backdrop(ox, oy); ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * ox, dpr * oy); ctx.lineJoin = 'round';
      const g = new G(ctx, env), T = (h, a) => g.col(h, 'T', a); drawBoats(g);
      const br = calm.matches ? 0 : Math.sin(t * .7) * .5 + .5; ctx.fillStyle = css(mixC(env.seaN, env.low, .28), .35); ctx.fill(land.shallow2); ctx.fillStyle = css(mixC(env.seaN, [170, 226, 214], .42 * (1 - env.night * .7)), .7); ctx.fill(land.shallow);
      ctx.strokeStyle = css(mixC(env.cloud, [255, 255, 255], .4 * (1 - env.night)), .35 + br * .35); ctx.lineWidth = .035 + br * .03; ctx.setLineDash([3.1, .35, .8, 1.1, 1.7, .5]); ctx.lineDashOffset = -t * .12; ctx.stroke(land.foam); ctx.setLineDash([]);
      ctx.fillStyle = g.col('#a39c8f', .15); ctx.fill(land.wall); ctx.save(); ctx.translate(0, .28); ctx.fillStyle = g.col('#bdb5a5', .45); ctx.fill(land.top); ctx.restore(); ctx.fillStyle = T('#eee4cf'); ctx.fill(land.top); ctx.fillStyle = T('#b9c795'); ctx.fill(land.sand); ctx.fillStyle = T('#a3b983'); ctx.fill(land.grass);
      ctx.fillStyle = css(g.tone(mixC(rgb('#cbc6bb'), [236, 241, 249], env.white * .42), env.kT)); ctx.fill(land.road); if (env.wet > .02) { ctx.fillStyle = css(mixC(env.seaN, env.low, .3), env.wet * .34); ctx.fill(land.road); } ctx.strokeStyle = T('#f2ece0', .8); ctx.lineWidth = .035; ctx.setLineDash([.22, .2]); ctx.stroke(land.dash); ctx.setLineDash([]); ctx.fillStyle = T('#f6ecd6', .85); ctx.fill(land.zebra);
      ctx.fillStyle = g.col('#b5ad9d', .3); ctx.fill(land.kerb); ctx.fillStyle = T('#e7e0d1'); ctx.fill(land.walk);
      for (const p of shown) { const b = byPlot.get(p.join()), [u, v] = proj(...cen(p), .05); if (z > 130) { if (Math.abs(ox + u * z - W / 2) < W / 2 + 3.6 * z && Math.abs(oy + v * z - H / 2) < H / 2 + 2.2 * z) { ctx.save(); ctx.translate(u, v); drawBase(g, p, b); ctx.restore(); } continue; } const o = sprite('base' + p.join(), (b ? b.id + M.current(b).status : list.length ? 'park' : 'empty'), Math.min(80, z) * dpr, { w: 7, h: 4.6, ax: 3.5, ay: 2.4, draw: q2 => drawBase(q2, p, b) }); if (Math.abs(ox + u * z - W / 2) < W / 2 + 4 * z) put(o, u, v); }
      for (const q of sights) if (Math.abs(ox + proj(q.x, q.y)[0] * z - W / 2) < W / 2 + 3 * z) sight(g, q, 'flat');
      ctx.save(); ctx.clip(land.top); ctx.fillStyle = css(mixC([48, 40, 78], env.seaN, .3), env.sh); ctx.fill(land.shadow);
      if (env.night < .8 && !calm.matches) for (let i = 0; i < 2; i++) { const R = bounds.a + 6, x = ((t * .5 + i * R * 1.5) % (R * 3)) - R * 1.5 + c0[0], y = c0[1] + (i ? 3 : -2), gr = ctx.createRadialGradient(x, y, 0, x, y, 5); gr.addColorStop(0, 'rgba(50,60,90,.12)'); gr.addColorStop(.6, 'rgba(50,60,90,.08)'); gr.addColorStop(1, 'rgba(50,60,90,0)'); ctx.fillStyle = gr; ctx.save(); ctx.translate(0, y * .5); ctx.scale(1, .5); ctx.fillRect(x - 5, y - 5, 10, 10); ctx.restore(); }
      ctx.restore();
      if (hover) ringAt(hover, 'rgba(255,250,235,.75)', .05); if (selected) ringAt(selected, 'rgba(255,236,190,.95)', .07, calm.matches ? 0 : .03 + Math.sin(t * 2.5) * .03);
      if (!bare) for (const b of list) if (M.isPending(b, today)) { const u = calm.matches ? .3 : (t * .45) % 1; ringAt(b.plot, `rgba(255,214,140,${(1 - u) * .85})`, .07, u * .28); }

      if (env.rain > .02) ripples(ox, oy, z);

      // painter's order: everything standing, back to front
      const items = []; const vis = (x, y, up) => { const [u, v] = proj(x, y), a = ox + u * z, b = oy + v * z; return a > -4 * z && a < W + 4 * z && b > -3 * z && b < H + up * z; };
      for (const p of shown) { const [x, y] = cen(p); if (vis(x, y, 16)) items.push([x + y, 0, p]); }
      for (const w of wild) if (vis(w.x, w.y, 2)) items.push([w.x + w.y, 1, w]);
      if (list.length) { const q = gateAt(); items.push([q[0] + q[1], 5]); }
      for (const l of lamps) if (vis(l.x, l.y, 2)) items.push([l.x + l.y, 2, l]);
      for (const c of cars) { drive(c, dt); if (vis(c.x, c.y, 1)) items.push([c.x + c.y, 3, c]); }
      if (z > 20) for (const w of walkers) { w.p += w.v * dt; [w.x, w.y] = walkPos(w); if (vis(w.x, w.y, 1)) items.push([w.x + w.y, 4, w]); }
      for (const q of sights) if (vis(q.x, q.y, 2)) items.push([q.x + q.y + (q.k === 'pond' ? -.8 : 0), 7, q]);
      for (const q of guests) if (!q.on && vis(q.x, q.y, 2 + (q.up || 0))) items.push([q.x + q.y + (q.order || 0), 6, q]);
      items.sort((a, b) => a[0] - b[0]);
      for (const [, kind, o] of items) {
        if (kind === 0) { drawPlot(g, o); if (env.mist > .02) haze(o); } else if (kind === 1) { const [x, y] = proj(o.x, o.y); tree(o.k, x, y, o.s, o.r); } else if (kind === 3) car(g, o); else if (kind === 4) person(g, o); else if (kind === 5) seaGate(g); else if (kind === 6) figure(o); else if (kind === 7) sight(g, o, 'up');
        else { g.post(o.x, o.y, .05, .56, .045, '#3c3a40'); const [x, y] = proj(o.x, o.y, .72); ctx.fillStyle = env.lamp > .15 ? '#ffe3a4' : g.col('#fbf5e8', .8); ctx.fillRect(x - .055, y - .09, .11, .19); ctx.fillStyle = g.col('#c2432e', .5); ctx.beginPath(); ctx.moveTo(x - .11, y - .08); ctx.lineTo(x, y - .17); ctx.lineTo(x + .11, y - .08); ctx.fill(); ctx.fillRect(x - .06, y + .08, .12, .025); if (env.lamp > .05) { glow(x, y, .75 + env.mist * .5, env.lamp * .75); ctx.save(); ctx.translate(...proj(o.x, o.y)); ctx.scale(1, .5); glow(0, 0, 1.1 + env.wet * .3, env.lamp * (.35 + env.wet * .2)); ctx.restore(); } }
      }
      particles(real); if (bare) plates = []; else { namesOn = hidden() ? Math.max(0, namesOn - real * 1.6) : Math.min(1, namesOn + real * 5); markers(g); names(ox, oy); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (z < 150 || riding('balloon')) flying(ox, oy); if (z < 70) nearClouds(); petals(); falling();
      const nr = cam.tz > homeZ * 1.22; if (nr !== near) { near = nr; hooks.onNear(nr); }
    }

    /* ---------- gestures ---------- */
    const gesture = { down: false, busy: false }, ptr = new Map(); let moved = 0, pinch = null, lastMove = 0;
    const toWorld = (sx, sy) => [(sx - W / 2 - off.x) / cam.z + cam.x, (sy - H / 2 - off.y) / cam.z + cam.y];
    const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const minZ = () => Math.min(26, homeZ, clamp(Math.min(W, H * 1.5) / (bounds.a + bounds.b) / 2.1, 6, 26));
    function zoomAt(sx, sy, f) { const z0 = cam.tz, z1 = clamp(z0 * f, minZ(), guests.length ? 480 : 120), dx = sx - W / 2 - off.x, dy = sy - H / 2 - off.y; cam.tx += dx / z0 - dx / z1; cam.ty += dy / z0 - dy / z1; cam.tz = z1; cam.vx = cam.vy = 0; }
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, local(e)); if (ptr.size === 1) { moved = 0; gesture.down = true; cam.vx = cam.vy = 0; canvas.classList.add('grab'); } else { moved = 99; pinch = null; } });
    canvas.addEventListener('pointermove', e => {
      const q = local(e), o = ptr.get(e.pointerId);
      if (!o) { if (e.pointerType === 'mouse') { const p = pick(q[0], q[1]); point(p); canvas.style.cursor = p ? 'pointer' : ''; } return; }
      if (ptr.size === 1) { const dx = q[0] - o[0], dy = q[1] - o[1]; moved += Math.hypot(dx, dy); if (moved > 5) { if (hover) point(null); cam.tx -= dx / cam.z; cam.ty -= dy / cam.z; const n = performance.now(), dt = Math.max(8, n - lastMove) / 1000; lastMove = n; cam.vx = lerp(cam.vx, -dx / cam.z / dt, .4); cam.vy = lerp(cam.vy, -dy / cam.z / dt, .4); hover = null; } }
      ptr.set(e.pointerId, q);
      if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) { zoomAt(m[0], m[1], d / pinch.d); cam.tx -= (m[0] - pinch.m[0]) / cam.tz; cam.ty -= (m[1] - pinch.m[1]) / cam.tz; } pinch = { d, m }; }
    });
    const up = e => { if (!ptr.has(e.pointerId)) return; const q = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = null; if (ptr.size) return; gesture.down = false; canvas.classList.remove('grab'); if (performance.now() - lastMove > 90 || calm.matches) cam.vx = cam.vy = 0; cam.vx = clamp(cam.vx, -40, 40); cam.vy = clamp(cam.vy, -40, 40); if (e.type === 'pointerup' && moved < 7) greet(q[0], q[1], e.pointerType !== 'mouse'); };
    let last2 = null; // a click on somebody waits a moment, in case a second one follows
    function greet(x, y, touch) {
      const q = !bare && whoAt(x, y), now = performance.now(), go = () => tapAt(pick(x, y), touch); if (last2 && now - last2.at < 450 && Math.hypot(x - last2.x, y - last2.y) < 30) { const w = last2.id; clearTimeout(last2.wait); last2 = null; const g = guests.find(o => o.id === w); if (g) return meet(g); }
      if (q) last2 = { id: q.id, x, y, at: now, wait: setTimeout(() => { last2 = null; go(); }, 340) }; else go();
    }
    /* While the names are resting, a click anywhere brings them back; a finger taps twice, so one tap on a building waits a moment for the second. */
    let waiting = 0, revealed = -1e9;
    function tapAt(p, touch) {
      const b = p && byPlot.get(p.join()) || null, go = () => { waiting = 0; hooks.onTap(b, p); }; if (bare || nameMode !== 'fade') return go();
      if (waiting) { clearTimeout(waiting); waiting = 0; showNames(); return; }
      if (performance.now() - revealed < 400) return; // the second half of a double tap
      if (!hidden()) { showNames(); return go(); }
      if (b && touch) { waiting = setTimeout(go, 320); return; }
      revealed = performance.now(); showNames(); if (b || selected) go();
    }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => point(null));
    function point(p) { const was = hover && hover.join(); hover = p; if (was !== (p && p.join())) hooks.onHover(p && byPlot.get(p.join()) || null); }
    canvas.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); if (e.ctrlKey || e.deltaMode || Math.abs(e.deltaY) > 3 && !e.deltaX) zoomAt(x, y, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : e.deltaMode ? .05 : .0016))); else { cam.tx += e.deltaX / cam.z; cam.ty += e.deltaY / cam.z; } }, { passive: false });
    function pick(sx, sy) { // a name plate first; then front to back: does the tap fall on the plot, or on what stands on it?
      for (const l of plates) if (sx > l.x && sx < l.x + l.w && sy > l.y && sy < l.y + l.h) return l.b.plot;
      const [x, y] = toWorld(sx, sy), ps = shown.slice().sort((a, b) => b[0] + b[1] - a[0] - a[1]);
      for (const p of ps) { const b = byPlot.get(p.join()), [cx, cy] = cen(p), [u, v] = proj(cx, cy), dx = Math.abs(x - u), dy = y - v; if (dx / (2 * 2 * C) + Math.abs(dy) / 2 <= 1) return p; if (b) { const f = B.plan(b).foot, x0 = u + (f.x - f.Y) * C, x1 = u + (f.X - f.y) * C, hgt = builtHeight(b) + (M.isPending(b, today) ? 1.7 : .2), bottom = v + 2 - dx * S / C; if (x > x0 && x < x1 && y < bottom && y > v - hgt - (f.X - f.x) * .3) return p; } }
      return null;
    }

    /* ---------- outside world ---------- */
    function resize() { const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    function frameCity(instant) {
      if (!bounds) return; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const ps = list.length ? list : [{ plot: [0, 0] }];
      for (const b of ps) { const [u, v] = proj(...cen(b.plot)), h = list.length ? Math.min(builtHeight(b) + (M.current(b).status === 'building' ? 2.4 : 1), 12) : 1; x0 = Math.min(x0, u - 3.6); x1 = Math.max(x1, u + 3.6); y0 = Math.min(y0, v - 1 - h); y1 = Math.max(y1, v + 3.1); }
      const w = W - inset.l - inset.r, h = H - inset.t - inset.b; cam.tx = (x0 + x1) / 2; cam.ty = (y0 + y1) / 2 + (list.length ? .1 : 0); cam.tz = clamp(Math.min(w / (x1 - x0) * (list.length ? .82 : .6), h / (y1 - y0) * (list.length ? .97 : .52)), 6, 74); homeZ = cam.tz; cam.vx = cam.vy = 0;
      if (instant) { cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz; off.x = (inset.l - inset.r) / 2; off.y = (inset.t - inset.b) / 2; }
    }
    function visit(b) { const [u, v] = proj(...cen(b.plot)), h = builtHeight(b) + 2; const avail = H - inset.t - inset.b; cam.tx = u; cam.ty = v - h / 2 + .6; cam.tz = clamp(Math.min((W - inset.l - inset.r) / 9.5, avail / (h + 4.5)), 18, 84); cam.vx = cam.vy = 0; }
    const heart = (b, h = 0) => { const [u, v] = proj(...cen(b.plot)); return [u, v - h]; };
    const api = {
      update(l, day) { list = l; today = day; const n = l.map(b => b.id + b.plot).join(); if (n !== api.sig) { api.sig = n; showNames(); layout(); for (const key of sprites.keys()) if (key[0] !== 't' && !key.startsWith('base') && !l.some(b => b.id === key)) sprites.delete(key); } treeCache.clear(); dirtyLand = true; cast(); },
      covered, company(p) { const key = JSON.stringify(p); if (key === api.with) return; api.with = key; party = p; cast(); }, meet(id) { const q = guests.find(o => o.id === id); if (q) meet(q); }, guests: () => guests.map(q => ({ ...q })), sights: () => sights.map(q => ({ ...q })),
      setHour, setSky, resize, frameCity, visit, step,
      setInset(o) { Object.assign(inset, o); }, select(p) { selected = p; }, hint(p) { hover = p; }, bare(on) { bare = on; showNames(); }, showNames, labels(mode) { if (mode !== nameMode) { nameMode = mode; showNames(); } },
      play(kind, b, fromP) { anims.set(b.id, { kind, t: 0, dt: 0, from: fromP || 0 }); const h = builtHeight(b); if (kind === 'yes') { burst(...heart(b, h), 14, 'spark'); burst(...heart(b), 12, 'dust'); } if (kind === 'found' || kind === 'fall') burst(...heart(b), 22, 'dust'); if (kind === 'finish') setTimeout(() => { const q = heart(b, B.plan(b).peak); burst(q[0], q[1], 90, 'conf'); burst(q[0], q[1] + 1, 60, 'conf'); }, calm.matches ? 0 : 2100); },
      look(x, y, z, up = 0) { const [u, v] = proj(x, y, up); cam.x = cam.tx = u; cam.y = cam.ty = v; cam.z = cam.tz = z; cam.vx = cam.vy = 0; }, nudge(x, y) { cam.x = cam.tx += x / cam.z; cam.y = cam.ty += y / cam.z; },
      gone(b) { burst(...heart(b), 30, 'dust'); burst(...heart(b, 1), 12, 'dust'); },
      rest(b) { burst(...heart(b, .6), 3, 'lantern'); },
      stop(b) { anims.delete(b.id); }, zoom(f) { zoomAt(W / 2 + off.x, H / 2 + off.y, f); }, pan(x, y) { cam.vx += x * 9; cam.vy += y * 9; },
      env: () => env, start() { last = performance.now(); requestAnimationFrame(frame); },
    };
    return api;
  }

  /* A single building on its own patch of ground: used by the declaration sheet, cards and the almanac. */
  function portrait(canvas, b, { hour = 16.6, p = 1, mode = 'complete', bounce = 0, ground = true, fit } = {}) {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = r.width || +canvas.dataset.w, h = r.height || +canvas.dataset.h; if (!w || !h) return;
    if (canvas.width !== Math.round(w * d)) canvas.width = Math.round(w * d); if (canvas.height !== Math.round(h * d)) canvas.height = Math.round(h * d);
    const c = canvas.getContext('2d'), pl = B.plan(b), top = (fit || pl.peak) + .9, s = Math.min(w / 7.6, h / (top + 3.1)); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(d * s, 0, 0, d * s, d * w / 2, d * (h - 2.45 * s)); c.lineJoin = 'round'; const env = at(hour), g = new G(c, env);
    if (ground) { c.save(); c.globalAlpha = .18; c.translate(0, .35); g.slab(-2.1, -2.1, 0, 4.2, 4.2, '#4a4258'); c.restore(); g.box(-2.05, -2.05, -.16, 4.1, 4.1, .16, '#b5ad9d', '#e7e0d1'); if (mode === 'building') B.siteFloor(g, b.seed); else g.slab(-1.88, -1.88, 0, 3.76, 3.76, mode === 'ruin' || ['Health', 'Relationships', 'Other'].includes(b.category) ? '#a7ba86' : '#e4dfd2'); }
    if (mode === 'building') B.siteStuff(g, pl, true);
    B.structure(g, pl, p, { mode, bounce, ruin: mode === 'building' ? B.ruinLevel(b) : 0, mood: mode === 'ruin' ? B.mood(b) : '' }); const look = B.mood(b) || M.look(b).id; if (mode === 'building') B.siteStuff(g, pl); else if (mode !== 'building-preview' && p >= .97) B.dress(g, pl, look);
    if (mode === 'complete' && p >= 1) for (const l of pl.live) if (l.type === 'blades') blades(g, l, .5);
    if (mode === 'ruin' && look === 'haunted') { const R = pl.main.w * .5 + .45, y = -haunts(pl); wisp(c, -R, -.35, .5, 1); wisp(c, R + .1, -.9, .45, 2); ghost(c, Math.min(1.75, R), y, .44, .6, -1); bat(c, -1, -pl.peak + .1, 1, .6); bat(c, .75, -pl.peak - .25, .8, -.4); }
    if (mode === 'complete' && p >= 1 && look === 'landmark') carp(g, null, .66);
    if (ground && mode === 'complete' && p >= 1) for (const [x, y] of pl.garden) if (x + y > .2) { const q = g.pt(x, y, 0); c.strokeStyle = g.col('#84664c', .4); c.lineWidth = .06; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0], q[1] - .4); c.stroke(); for (const [a, e2, rr] of [[-.15, -.55, .24], [.15, -.52, .24], [0, -.74, .27]]) { c.fillStyle = g.col('#c9502f', .05); c.beginPath(); c.arc(q[0] + a, q[1] + e2, rr, 0, 7); c.fill(); } for (const [a, e2, rr] of [[-.2, -.6, .16], [.1, -.58, .16], [-.06, -.8, .19]]) { c.fillStyle = g.col('#c9502f', .85); c.beginPath(); c.arc(q[0] + a, q[1] + e2, rr, 0, 7); c.fill(); } }
  }
  window.Scene = { make, portrait };
})();
