/* PACiTy: a small isometric renderer. One world unit is roughly three metres.
   Two walls are visible: L (the plane y = max, facing front-left) and R (the plane x = max, facing front-right). */
(function () {
  'use strict';
  const { rgb, css, mixC, hash } = window.Light;
  const C = Math.cos(Math.PI / 6), S = .5, E = Math.SQRT2 * C, F = Math.SQRT2 * S; // E,F: ellipse radii of a unit circle
  const WARM = ['#ffd68c', '#ffc76f', '#ffe2a6', '#f7b65e', '#ffdc9a'];

  // sp: spacing, w/h/b: width, height and sill as shares of a storey
  const WIN = {
    haus:  { sp: .36, w: .15, h: .62, b: .14, frame: 1, rail: 1 },
    small: { sp: .46, w: .17, h: .46, b: .28, frame: 1 },
    arch:  { sp: .46, w: .24, h: .76, b: .06, arch: 1, frame: 1 },
    tall:  { sp: .3,  w: .15, h: .8,  b: .08 },
    grid:  { sp: .38, w: .24, h: .5,  b: .26 },
    shop:  { sp: .62, w: .5,  h: .68, b: .06 },
    big:   { sp: .8,  w: .64, h: .72, b: .14 },
    slot:  { sp: .3,  w: .08, h: .56, b: .2 },
  };

  const SNOW = [242, 246, 253];

  class G {
    constructor(ctx, env) { this.ctx = ctx; this.env = env; this.ruin = false; this.wins = []; this.o = [0, 0, S]; }
    pt(x, y, z) { return [(x - y) * C, (x + y) * S - z]; }

    /* Shade a base colour for a face: 'L', 'R', 'T' (top) or a number for direct sun share. */
    tone(hex, face) {
      const e = this.env, k = face === 'L' ? e.kL : face === 'R' ? e.kR : face === 'T' ? e.kT : face;
      let c = typeof hex === 'string' ? rgb(hex) : hex;
      if (this.ruin) { const g = (c[0] + c[1] + c[2]) / 3; c = mixC(mixC(c, [g, g, g], .5), [126, 132, 118], .3); if (this.haunt) c = mixC(c, [70, 62, 98], .42); }
      if (e.white && (face === 'T' || this.roofing && typeof face === 'number' || this.leafy && face >= .8)) c = mixC(c, SNOW, e.white * (face === 'T' ? .86 : this.leafy ? .74 : .8));
      return [Math.min(255, c[0] * (e.amb[0] + e.sun[0] * k)), Math.min(255, c[1] * (e.amb[1] + e.sun[1] * k)), Math.min(255, c[2] * (e.amb[2] + e.sun[2] * k))];
    }
    col(hex, face, a) { return css(this.tone(hex, face), a); }

    poly(pts, fill) {
      const c = this.ctx; c.beginPath();
      pts.forEach((p, i) => { const q = this.pt(p[0], p[1], p[2]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); });
      c.closePath(); c.fillStyle = fill; c.fill();
      c.strokeStyle = fill; c.lineWidth = .012; c.stroke(); // closes hairline seams
    }
    line(pts, stroke, w) {
      const c = this.ctx; c.beginPath();
      pts.forEach((p, i) => { const q = this.pt(p[0], p[1], p[2]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); });
      c.strokeStyle = stroke; c.lineWidth = w; c.stroke();
    }
    box(x, y, z, w, d, h, col, top) {
      const X = x + w, Y = y + d, Z = z + h;
      this.poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], this.col(col, 'L'));
      this.poly([[X, Y, z], [X, y, z], [X, y, Z], [X, Y, Z]], this.col(col, 'R'));
      this.poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], this.col(top || col, 'T'));
    }
    slab(x, y, z, w, d, col) { this.poly([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], this.col(col, 'T')); }

    /* Draw in wall coordinates: u runs along the wall to the right, v runs up. */
    wallL(x, Y, z, fn) { this.wall(x, Y, z, S, fn, 'L'); }
    wallR(X, Y, z, fn) { this.wall(X, Y, z, -S, fn, 'R'); }
    wall(x, y, z, s, fn, f) {
      const c = this.ctx, q = this.pt(x, y, z); c.save(); c.transform(C, s, 0, -1, q[0], q[1]); this.o = [q[0], q[1], s]; fn(c, f); c.restore();
    }
    walls(x, y, z, w, d, fn) { this.wallL(x, y + d, z, (c, f) => fn(c, w, f)); this.wallR(x + w, y + d, z, (c, f) => fn(c, d, f)); }

    /* Roofs */
    hip(x, y, z, w, d, h, inX, inY, col, top) { // frustum; a full inset makes a pyramid or a ridge
      const X = x + w, Y = y + d, Z = z + h, a = x + inX, b = y + inY, A = X - inX, B = Y - inY;
      this.poly([[x, Y, z], [X, Y, z], [A, B, Z], [a, B, Z]], this.col(col, this.env.kL * .8 + .12));
      this.poly([[X, Y, z], [X, y, z], [A, b, Z], [A, B, Z]], this.col(col, this.env.kR * .8 + .1));
      if (A - a > .01 && B - b > .01) this.poly([[a, b, Z], [A, b, Z], [A, B, Z], [a, B, Z]], this.col(top || col, 'T'));
    }
    gableX(x, y, z, w, d, h, roof, wall, eave = .08) { // ridge runs along x: long slope to the left, triangle to the right
      const X = x + w, Y = y + d, m = y + d / 2, k = h / (d / 2) * eave;
      this.poly([[X, Y, z], [X, y, z], [X, m, z + h]], this.col(wall, 'R'));
      this.poly([[X + eave, y - eave, z - k], [X + eave, m, z + h], [X + eave, m, z + h + .07], [X + eave, y - eave, z - k + .07]], this.col(roof, this.env.kR * .7));
      this.poly([[x - eave, Y + eave, z - k], [X + eave, Y + eave, z - k], [X + eave, m, z + h + .05], [x - eave, m, z + h + .05]], this.col(roof, this.env.kL * .75 + .2));
      this.tiles([x - eave, Y + eave, z - k], [X + eave, Y + eave, z - k], [x - eave, m, z + h + .05], [X + eave, m, z + h + .05], roof);
    }
    gableY(x, y, z, w, d, h, roof, wall, eave = .08) { // ridge runs along y: triangle to the left, long slope to the right
      const X = x + w, Y = y + d, m = x + w / 2, k = h / (w / 2) * eave;
      this.poly([[x, Y, z], [X, Y, z], [m, Y, z + h]], this.col(wall, 'L'));
      this.poly([[x - eave, Y + eave, z - k], [m, Y + eave, z + h], [m, Y + eave, z + h + .07], [x - eave, Y + eave, z - k + .07]], this.col(roof, this.env.kL * .7));
      this.poly([[X + eave, Y + eave, z - k], [X + eave, y - eave, z - k], [m, y - eave, z + h + .05], [m, Y + eave, z + h + .05]], this.col(roof, this.env.kR * .75 + .2));
      this.tiles([X + eave, Y + eave, z - k], [X + eave, y - eave, z - k], [m, Y + eave, z + h + .05], [m, y - eave, z + h + .05], roof);
    }
    tiles(a, b, c, d, col) {
      const at = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), s = this.col(col, 0, .28);
      for (let i = 1; i < 6; i++) this.line([at(a, c, i / 6), at(b, d, i / 6)], s, .012);
    }

    /* Rounds */
    roundFill(x, y, rx, col, a) {
      const g = this.ctx.createLinearGradient(x - rx, 0, x + rx, 0), e = this.env;
      g.addColorStop(0, this.col(col, e.kL * .8)); g.addColorStop(.32, this.col(col, Math.max(e.kL, e.kR * .5))); g.addColorStop(.68, this.col(col, (e.kL * .3 + e.kR * .7))); g.addColorStop(1, this.col(col, e.kR * .8));
      return g;
    }
    cyl(x, y, z, r, h, col, top, r2 = r) {
      const c = this.ctx, [cx, cy] = this.pt(x, y, z), rx = r * E, ry = r * F, tx = r2 * E, ty = r2 * F;
      c.beginPath(); c.moveTo(cx - tx, cy - h); c.lineTo(cx - rx, cy); c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); c.lineTo(cx + tx, cy - h); c.closePath();
      c.fillStyle = this.roundFill(cx, cy, Math.max(rx, tx), col); c.fill();
      c.beginPath(); c.ellipse(cx, cy - h, tx, ty, 0, 0, 7); c.fillStyle = this.col(top || col, 'T'); c.fill();
    }
    dome(x, y, z, r, h, col) {
      const c = this.ctx, [cx, cy] = this.pt(x, y, z), rx = r * E, ry = r * F;
      c.beginPath(); c.moveTo(cx - rx, cy); c.ellipse(cx, cy, rx, h + ry * .55, 0, Math.PI, 0); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.closePath();
      c.fillStyle = this.roundFill(cx, cy, rx, col); c.fill();
      c.save(); c.clip(); c.strokeStyle = this.col(col, 0, .35); c.lineWidth = .018;
      for (const k of [-.62, -.22, .22, .62]) { c.beginPath(); c.ellipse(cx, cy, Math.abs(k) * rx, h + ry * .55, 0, k < 0 ? Math.PI : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : 0); c.stroke(); }
      c.restore();
    }
    cone(x, y, z, r, h, col) {
      const c = this.ctx, [cx, cy] = this.pt(x, y, z), rx = r * E, ry = r * F;
      c.beginPath(); c.moveTo(cx - rx, cy); c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); c.lineTo(cx, cy - h); c.closePath(); c.fillStyle = this.roundFill(cx, cy, rx, col); c.fill();
    }
    /* windows round a drum */
    cylWins(x, y, z, r, h, n, st, key) {
      const [cx, cy] = this.pt(x, y, z), rx = r * E, ry = r * F;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (i + .5) / n, px = cx - Math.cos(a) * rx, py = cy + Math.sin(a) * ry, w = st.w * (.25 + .75 * Math.sin(a));
        const c = this.ctx; c.save(); c.transform(1, Math.cos(a) * .5, 0, -1, px, py); this.o = [px, py, Math.cos(a) * .5, 1];
        this.pane(c, -w / 2, h * st.b, w, h * st.h, i < n / 2 ? 'L' : 'R', key + i * 3.3, st.arch); c.restore();
      }
    }

    /* A sickly light behind a broken window: somebody is home after all. */
    eerie(c, x, y, w, h, key) { c.fillStyle = hash(key + 6) < .7 ? '#a9e6b4' : '#c9b2f2'; c.fill(); c.fillStyle = 'rgba(38,30,60,.55)'; c.fillRect(x + w * .46, y, w * .08, h); c.fillRect(x, y + h * .48, w, h * .06); }
    /* One window. Whether it is lit depends on the hour and on the building's own habits. */
    pane(c, x, y, w, h, f, key, arch) {
      const r = hash(key), lit = !this.ruin && r < this.env.lit;
      const path = () => { c.beginPath(); if (arch) { c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - w / 2); c.arc(x + w / 2, y + h - w / 2, w / 2, 0, Math.PI); c.closePath(); } else c.rect(x, y, w, h); };
      path();
      if (this.ruin && this.haunt && hash(key + 4) < .34) { this.eerie(c, x, y, w, h, key); return; }
      if (this.ruin) {
        c.fillStyle = this.col('#3b4744', .1); c.fill();
        if (r < .24) { c.fillStyle = this.col('#a98a66', f); for (let i = 0; i < 3; i++) c.fillRect(x - .02, y + h * (.1 + i * .3), w + .04, h * .17); }
        else if (r < .62) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * .7, y); c.lineTo(x + w * .35, y + h * .35); c.lineTo(x + w * .2, y + h * .8); c.lineTo(x, y + h); c.closePath(); c.fillStyle = this.col('#93a7a8', f, .75); c.fill(); }
        return;
      }
      if (lit) {
        const a = WARM[Math.floor(hash(key + 5) * WARM.length)];
        c.fillStyle = css(mixC(rgb(a), [255, 150, 80], hash(key + 9) * .22), .78 + .22 * this.env.night); c.fill();
        if (hash(key + 2) < .3) { c.fillStyle = 'rgba(150,84,46,.35)'; c.fillRect(x, y + h * .5, w * .45, h * .5); }
      } else {
        const g = this.env.glass, k = f === 'L' ? this.env.kL : this.env.kR;
        c.fillStyle = css(mixC(mixC(g, [34, 52, 74], .5 - k * .18), g, r * .4)); c.fill();
        c.fillStyle = css(mixC(g, [255, 250, 235], .55), .5); c.beginPath(); c.moveTo(x, y + h * .55); c.lineTo(x + w * .8, y + h * (arch ? .8 : .96)); c.lineTo(x + w * .35, y + h * (arch ? .8 : .96)); c.lineTo(x, y + h * .78); c.fill();
      }
      const o = this.o; this.wins.push([o[0], o[1], o[2], o[3] || C, x, y, w, h]);
    }
    /* A row of windows along one storey of wall. */
    row(c, len, h, style, f, key, trim) {
      const s = WIN[style], n = Math.max(1, Math.floor((len - .1) / s.sp)), step = (len - .1) / n, w = Math.min(s.w, step * .86);
      for (let i = 0; i < n; i++) {
        const x = .05 + step * (i + .5) - w / 2, y = h * s.b, wh = h * s.h;
        if (s.frame) { c.fillStyle = this.col(trim || '#fbf3e2', f); if (s.arch) { c.beginPath(); c.moveTo(x - .03, y); c.lineTo(x + w + .03, y); c.lineTo(x + w + .03, y + wh - w / 2); c.arc(x + w / 2, y + wh - w / 2, w / 2 + .03, 0, Math.PI); c.fill(); } else c.fillRect(x - .025, y - .02, w + .05, wh + .055); }
        this.pane(c, x, y, w, wh, f, key + i * 7.31 + (f === 'R' ? 400 : 0), s.arch);
        if (s.w > .2 && !s.arch) { c.fillStyle = this.col(trim || '#fbf3e2', f, .8); c.fillRect(x + w / 2 - .008, y, .016, wh); }
        if (s.rail) { c.fillStyle = this.col('#3f4a50', f, .85); c.fillRect(x - .035, y - .01, w + .07, .018); c.fillRect(x - .035, y + .065, w + .07, .014); for (let k = 0; k < 5; k++) c.fillRect(x - .03 + k * (w + .05) / 4, y, .009, .07); }
      }
    }
    /* A storey of curtain wall. */
    glass(c, len, h, f, key, tint, fin, bar = '#e9e6dc') {
      const e = this.env, k = f === 'L' ? e.kL : e.kR, n = Math.max(2, Math.round(len / .26)), w = len / n;
      const base = mixC(e.glass, rgb(tint), .55);
      for (let i = 0; i < n; i++) {
        const q = key + i * 5.17 + (f === 'R' ? 300 : 0), r = hash(q);
        if (this.ruin) { this.pane(c, i * w + .015, .03, w - .03, h - .05, f, q); continue; }
        if (r < e.lit * .85) c.fillStyle = css(mixC(rgb(WARM[Math.floor(hash(q + 5) * 5)]), base, .12 + hash(q + 3) * .25));
        else c.fillStyle = css(mixC(mixC(base, [28, 48, 72], .38 - k * .32), [255, 244, 222], hash(q + 1) * .16 + k * .1 * (1 - e.night)));
        c.fillRect(i * w, 0, w + .005, h);
        const o = this.o; if (i % 2) this.wins.push([o[0], o[1], o[2], C, i * w + .02, .04, w - .04, h - .08]);
      }
      c.fillStyle = this.col(bar, f, .85); for (let i = 0; i <= n; i++) c.fillRect(i * w - (fin ? .014 : .007), 0, fin ? .028 : .014, h);
      c.fillStyle = this.col(bar, f); c.fillRect(0, 0, len, .045);
    }
    awning(c, x, y, w, col, f) { // striped cloth, hanging proud of the wall
      const n = Math.max(4, Math.round(w / .11)), s = w / n;
      for (let i = 0; i < n; i++) { c.fillStyle = this.col(i % 2 ? '#fbf3e2' : col, f); c.beginPath(); c.moveTo(x + i * s, y); c.lineTo(x + (i + 1) * s, y); c.lineTo(x + (i + 1) * s, y - .17); c.arc(x + (i + .5) * s, y - .17, s / 2, 0, Math.PI, true); c.closePath(); c.fill(); }
    }
    /* free-standing greenery and furniture */
    bush(x, y, z, r, col = '#7d9a6c') {
      const c = this.ctx, [cx, cy] = this.pt(x, y, z);
      c.fillStyle = this.col(col, .05); c.beginPath(); c.ellipse(cx, cy - r * .6, r, r * .85, 0, 0, 7); c.fill();
      const s = this.env.kL >= this.env.kR ? -1 : 1; c.fillStyle = this.col(col, .8); c.beginPath(); c.ellipse(cx + s * r * .22, cy - r * .8, r * .66, r * .55, 0, 0, 7); c.fill();
    }
    hedge(x, y, z, w, d, h = .12, col = '#6f8f66') { this.box(x, y, z, w, d, h, col, '#86a377'); }
    post(x, y, z, h, w, col) { this.line([[x, y, z], [x, y, z + h]], this.col(col, .4), w); }
    /* ---------- temple carpentry ---------- */
    /* A curved tiled slope from an outer rectangle up to an inner one, its corners sweeping upwards. a, b: [x, y, X, Y] */
    loft(a, b, z, h, { lift = .12, col = '#4a5a70', edge = '#f3e3c4', curve = .55, ribs = .13 } = {}) {
      const N = 10, T = 4, e = this.env, mixr = t => a.map((v, i) => v + (b[i] - v) * t), up = t => h * ((1 - curve) * t + curve * t * t);
      const pt = (s, u, t) => { const [x, y, X, Y] = mixr(t), q = z + up(t) + lift * (1 - t) * (1 - t) * Math.pow(Math.abs(2 * u - 1), 3); return s === 'L' ? [x + (X - x) * u, Y, q] : s === 'R' ? [X, Y + (y - Y) * u, q] : s === 'B' ? [x + (X - x) * u, y, q] : [x, y + (Y - y) * u, q]; };
      const strip = (s, t0, t1, k) => { const p = []; for (let i = 0; i <= N; i++) p.push(pt(s, i / N, t0)); for (let i = N; i >= 0; i--) p.push(pt(s, i / N, t1)); this.poly(p, this.col(col, k)); };
      for (const s of ['B', 'W']) for (let i = 0; i < T; i++) strip(s, i / T, (i + 1) / T, e.kT * .45);
      const base = { L: e.kL * .72 + .14, R: e.kR * .72 + .1 };
      for (const s of ['R', 'L']) {
        for (let i = T - 1; i >= 0; i--) strip(s, i / T, (i + 1) / T, base[s] + (1 - (i + .5) / T) * .28 * e.kT);
        const c = this.ctx, len = s === 'L' ? a[2] - a[0] : a[3] - a[1], n = Math.max(3, Math.round(len / ribs)); c.beginPath();
        for (let k = 1; k < n; k++) { let on = false; for (let i = 0; i <= 5; i++) { const t = i / 5, m = mixr(t), w = s === 'L' ? a[0] + len * k / n : a[3] - len * k / n, u = s === 'L' ? (w - m[0]) / (m[2] - m[0] || 1) : (m[3] - w) / (m[3] - m[1] || 1); if (u < 0 || u > 1) break; const q = this.pt(...pt(s, u, t)); on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } }
        c.strokeStyle = this.col(col, 0, .42); c.lineWidth = .016; c.stroke();
        const rim = (d0, d1, tone) => { const p = []; for (let i = 0; i <= N; i++) { const q = pt(s, i / N, 0); p.push([q[0], q[1], q[2] - d0]); } for (let i = N; i >= 0; i--) { const q = pt(s, i / N, 0); p.push([q[0], q[1], q[2] - d1]); } this.poly(p, this.col(tone, s)); };
        rim(0, .035, col); rim(.035, .075, edge);
      }
      for (const [s, u] of [['L', 0], ['L', 1], ['R', 1]]) { const p = []; for (let i = 0; i <= 6; i++) { const q = pt(s, u, i / 6); p.push([q[0], q[1], q[2] + .015]); } this.line(p, this.col(col, .95), .045); }
    }
    /* The upper gable: ridge along 'x' (triangle faces right) or 'y' (triangle faces left). */
    gable(x, y, z, w, d, h, axis, { col = '#4a5a70', wall = '#f7efde', curve = .5, over = .08, trim = '#c9543a', gold = '#dcb04e', ribs = .13, thick = .05, horns = true } = {}) {
      const e = this.env, X = axis === 'x', L = X ? w : d, W = X ? d : w, a0 = X ? x : y, b0 = X ? y : x, P = (a, b, q) => (X ? [a, b, q] : [b, a, q]), T = 5;
      const up = t => h * ((1 - curve) * t + curve * t * t), A0 = a0 - over, A1 = a0 + L + over, near = t => b0 + W * (1 - t / 2), far = t => b0 + W * t / 2, long = X ? 'L' : 'R', end = X ? 'R' : 'L';
      const kl = (X ? e.kL : e.kR) * .72 + .14;
      for (let i = 0; i < T; i++) { const t = i / T, v = (i + 1) / T; this.poly([P(A0, far(t), z + up(t)), P(A1, far(t), z + up(t)), P(A1, far(v), z + up(v)), P(A0, far(v), z + up(v))], this.col(col, e.kT * .45)); }
      const tri = (at, s) => { const p = []; for (let i = 0; i <= T; i++) p.push(P(at, b0 + W / 2 - (b0 + W / 2 - far(i / T)) * s, z + up(i / T) * s)); for (let i = T; i >= 0; i--) p.push(P(at, b0 + W / 2 + (near(i / T) - b0 - W / 2) * s, z + up(i / T) * s)); return p; };
      this.poly(tri(a0 + L, 1), this.col(wall, end)); this.poly(tri(a0 + L, .62), this.col(trim, end)); this.poly(tri(a0 + L, .4), this.col(wall, end));
      this.line([P(a0 + L, b0 + W / 2, z), P(a0 + L, b0 + W / 2, z + h * .9)], this.col(trim, end), .035);
      for (let i = T - 1; i >= 0; i--) { const t = i / T, v = (i + 1) / T; this.poly([P(A0, near(t), z + up(t) + thick), P(A1, near(t), z + up(t) + thick), P(A1, near(v), z + up(v) + thick), P(A0, near(v), z + up(v) + thick)], this.col(col, kl + (1 - t) * .2 * e.kT)); }
      const c = this.ctx, n = Math.max(3, Math.round((A1 - A0) / ribs)); c.beginPath(); for (let k = 1; k < n; k++) for (let i = 0; i <= T; i++) { const q = this.pt(...P(A0 + (A1 - A0) * k / n, near(i / T), z + up(i / T) + thick)); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.strokeStyle = this.col(col, 0, .42); c.lineWidth = .016; c.stroke();
      const barge = []; for (let i = 0; i <= T; i++) barge.push(P(A1, far(i / T), z + up(i / T) + thick * .4)); for (let i = T; i >= 0; i--) barge.push(P(A1, near(i / T), z + up(i / T) + thick * .4)); this.line(barge, this.col(col, end), thick + .06); this.line(barge.map(q => [q[0], q[1], q[2] - .045]), this.col('#f3e3c4', end), .035);
      this.poly([P(A0, near(0), z + thick), P(A1, near(0), z + thick), P(A1, near(0), z - .02), P(A0, near(0), z - .02)], this.col(col, long));
      const m = b0 + W / 2, r = []; for (let i = 0; i <= 8; i++) { const u = i / 8; r.push(P(A0 + (A1 - A0) * u, m, z + h + thick + .035 + (horns ? .05 * Math.pow(Math.abs(2 * u - 1), 4) : 0))); } this.line(r, this.col(col, .1), .11); this.line(r.map(q => [q[0], q[1], q[2] + .03]), this.col(col, .95), .04);
      if (horns) for (const q of [r[0], r[8]]) { const [u, v] = this.pt(...q); c.fillStyle = this.col(gold, .8); c.beginPath(); c.moveTo(u - .06, v + .03); c.quadraticCurveTo(u - .05, v - .12, u + .02, v - .2); c.quadraticCurveTo(u + .01, v - .08, u + .07, v + .03); c.fill(); }
    }
    /* Shade that a deep eave throws on the wall beneath it. */
    eaveShade(x, y, z, w, d, k = .3) { this.walls(x, y, z - k, w, d, (c, len) => { const q = c.createLinearGradient(0, 0, 0, k); q.addColorStop(0, 'rgba(32,28,52,0)'); q.addColorStop(1, 'rgba(32,28,52,.34)'); c.fillStyle = q; c.fillRect(0, 0, len, k); }); }
    /* Hip-and-gable, the great temple roof. */
    temple(x, y, z, w, d, h, axis, o = {}) {
      const { out = .3, lift = .16 } = o, X = axis === 'x', i = Math.min(w, d) * .2, ix = X ? w * .1 : i, iy = X ? i : d * .1;
      this.eaveShade(x, y, z, w, d, .22 + out * .5); this.loft([x - out, y - out, x + w + out, y + d + out], [x + ix, y + iy, x + w - ix, y + d - iy], z, h * .4, { ...o, lift });
      this.gable(x + ix, y + iy, z + h * .38, w - 2 * ix, d - 2 * iy, h * .62, axis, o);
    }
    pyramid(x, y, z, w, d, h, o = {}) { const { out = .3 } = o, m = Math.min(w, d) / 2 - .04; this.eaveShade(x, y, z, w, d, .22 + out * .5); this.loft([x - out, y - out, x + w + out, y + d + out], [x + m, y + m, x + w - m, y + d - m], z, h, o); }

    /* A wall between any two points on the ground, seen from its left end to its right end. */
    panel(p, q, z, fn, k) { const c = this.ctx, a = this.pt(p[0], p[1], z), b = this.pt(q[0], q[1], z), L = Math.hypot(q[0] - p[0], q[1] - p[1]), i = (b[0] - a[0]) / L, j = (b[1] - a[1]) / L; c.save(); c.transform(i, j, 0, -1, a[0], a[1]); this.o = [a[0], a[1], j, i]; fn(c, L, k); c.restore(); }
    /* Eight-sided drum and roof. */
    ring8(r, x, y) { return Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }); }
    side8(i) { const a = Math.PI / 4 * (i + .5), e = this.env; return { k: Math.max(0, Math.sin(a)) * e.kL + Math.max(0, Math.cos(a)) * e.kR, near: Math.cos(a) + Math.sin(a) }; }
    drum8(x, y, z, r, h, col, fn) { const v = this.ring8(r, x, y); for (let i = 0; i < 8; i++) { const s = this.side8(i); if (s.near < .01) continue; const a = v[(i + 1) % 8], b = v[i]; this.poly([[...a, z], [...b, z], [...b, z + h], [...a, z + h]], this.col(col, s.k)); if (fn) this.panel(a, b, z, fn, s.k); } this.poly(v.map(q => [...q, z + h]), this.col(col, 'T')); }
    roof8(x, y, z, r, r2, h, { lift = .14, col = '#4a5a70', edge = '#f3e3c4', curve = .55 } = {}) {
      const T = 4, order = [...Array(8).keys()].sort((a, b) => this.side8(a).near - this.side8(b).near), v = this.ring8(1, 0, 0), up = t => h * ((1 - curve) * t + curve * t * t);
      const at = (i, u, t) => { const a = v[i], b = v[(i + 1) % 8], q = r + (r2 - r) * t; return [x + (a[0] + (b[0] - a[0]) * u) * q, y + (a[1] + (b[1] - a[1]) * u) * q, z + up(t) + lift * (1 - t) * (1 - t) * Math.pow(Math.abs(2 * u - 1), 3)]; };
      for (const i of order) { const s = this.side8(i), front = s.near > .01; for (let j = 0; j < T; j++) { const m = front ? T - 1 - j : j, p = []; for (let k = 0; k <= 6; k++) p.push(at(i, k / 6, m / T)); for (let k = 6; k >= 0; k--) p.push(at(i, k / 6, (m + 1) / T)); this.poly(p, this.col(col, s.k * .72 + .1 + (1 - m / T) * .26 * this.env.kT)); }
        for (let k = 1; k < 6; k++) this.line([0, .33, .66, 1].map(t => at(i, k / 6, t)), this.col(col, 0, .35), .015);
        if (front) { const p = []; for (let k = 0; k <= 6; k++) p.push(at(i, k / 6, 0)); this.poly([...p, ...p.map(q => [q[0], q[1], q[2] - .07]).reverse()], this.col(edge, s.k)); } this.line([0, .33, .66, 1].map(t => at(i, 0, t)), this.col(col, .95), .04); }
    }

    /* Paper screens ('shoji') and timber slats ('koshi'), glowing from behind when someone is in. */
    screen(c, len, h, f, key, kind, frame = '#6b4c3a') {
      const e = this.env, koshi = kind === 'koshi', n = Math.max(1, Math.round(len / (koshi ? .5 : .42))), w = len / n, y = h * .1, H = h * .78, lum = typeof f === 'number' ? f : f === 'L' ? e.kL : e.kR;
      for (let i = 0; i < n; i++) {
        const q = key + i * 6.13 + (f === 'R' ? 400 : 0), r = hash(q), x = i * w + .03, W = w - .06;
        if (this.ruin && r < .45) { this.pane(c, x, y, W, H, f, q); continue; }
        const lit = !this.ruin && r < e.lit * 1.15; c.fillStyle = lit ? css(mixC(rgb(WARM[Math.floor(hash(q + 5) * 5)]), [255, 196, 120], hash(q + 2) * .4)) : koshi ? css(mixC(e.glass, [40, 44, 58], .62 - lum * .15)) : this.col('#fbf6ea', f); c.fillRect(x, y, W, H);
        const o = this.o; if (r > .4) this.wins.push([o[0], o[1], o[2], o[3] || C, x, y, W, H]);
        c.fillStyle = this.col(frame, f); if (koshi) for (let u = x; u < x + W; u += .062) c.fillRect(u, y, .03, H); else { for (let k = 1; k < 3; k++) c.fillRect(x + W * k / 3 - .006, y, .012, H); for (let k = 1; k < 4; k++) c.fillRect(x, y + H * k / 4 - .006, W, .012); c.fillRect(x, y, W, H * .14); }
      }
      c.fillStyle = this.col(frame, f); for (let i = 0; i <= n; i++) c.fillRect(Math.min(len - .05, Math.max(0, i * w - .025)), 0, .05, h); c.fillRect(0, y - .03, len, .03); c.fillRect(0, y + H, len, .03);
    }
    /* Wall coordinates on a wall that leans back by k over its height h. */
    lean(x, y, z, w, d, h, k, fn) { const c = this.ctx; for (const [px, py, s, len, f] of [[x, y + d, 1, w, 'L'], [x + w, y + d, -1, d, 'R']]) { const q = this.pt(px, py, z); c.save(); c.transform(C, s * S, s * k / h * C, -1 - k / h * S, q[0], q[1]); fn(c, len, f); c.restore(); } }
    /* A battered wall of fitted stone. */
    ishigaki(x, y, z, w, d, h, inset, col = '#aaa79c') {
      if (!this.under) { this.under = 1; this.ishigaki(x, y, z, w, d, h, inset, col); this.under = 0; if (this.tags) this.lean(x, y, z, w, d, h, inset, (c, len, f) => this.tags(c, len, h * .62, f, len * 7, 0, 1)); return; }
      this.hip(x, y, z, w, d, h, inset, inset, col, '#d8d0bd'); const rows = Math.max(2, Math.round(h / .17));
      for (const s of ['L', 'R']) { const len = s === 'L' ? w : d, P = (u, t) => { const k = inset * t, a = k + (len - 2 * k) * u; return s === 'L' ? [x + a, y + d - k, z + h * t] : [x + w - k, y + d - a, z + h * t]; };
        for (let r = 0; r < rows; r++) { const n = Math.round(len / .27); for (let i = 0; i < n; i++) { const a = hash(r * 31 + i * 7 + len), j = q => (q <= 0 || q >= 1 ? q : q + (hash(r * 13 + q * 91) - .5) * .4 / n), u0 = j((i + (r % 2) * .5) / n), u1 = Math.min(1, j((i + 1 + (r % 2) * .5) / n)); if (u0 >= 1) continue; const g = .012; this.poly([P(u0 + g, (r + .1) / rows), P(u1 - g, (r + .1) / rows), P(u1 - g, (r + .92) / rows), P(u0 + g, (r + .92) / rows)], this.col(['#b9b5a8', '#a9a69d', '#c4bfb0', '#9f9e98'][Math.floor(a * 4)], s)); } } }
    }
    torii(x, y, z, w, h, col = '#cf4b33', axis = 'x') { // spans w along the axis
      const P = (a, q) => (axis === 'x' ? [x + a, y, z + q] : [x, y + a, z + q]), t = Math.max(.05, h * .1), f = axis === 'x' ? 'L' : 'R', k = this.col(col, f), m = w / 2;
      for (const s of [-1, 1]) { this.line([P(s * m, 0), P(s * m * .92, h * .9)], k, t); this.line([P(s * m, 0), P(s * m * .995, h * .1)], this.col('#3c3a40', f), t * 1.25); }
      this.line([P(-m * 1.15, h * .66), P(m * 1.15, h * .66)], k, t * .8); this.line([P(0, h * .66), P(0, h * .86)], this.col('#dcb04e', f), t * 1.1);
      const bow = (q, l) => [-1, -.6, -.2, .2, .6, 1].map(u => P(u * m * l, q + h * .07 * u * u)); this.line(bow(h * .87, 1.3), k, t * .95); this.line(bow(h * .95, 1.42), this.col('#3f4352', f), t * .85);
    }
    toro(x, y, z = 0, s = 1) { // stone lantern
      this.box(x - .08 * s, y - .08 * s, z, .16 * s, .16 * s, .05 * s, '#b5b1a5'); this.box(x - .035 * s, y - .035 * s, z + .05 * s, .07 * s, .07 * s, .2 * s, '#c3beb0'); this.box(x - .08 * s, y - .08 * s, z + .25 * s, .16 * s, .16 * s, .035 * s, '#b5b1a5');
      this.box(x - .055 * s, y - .055 * s, z + .285 * s, .11 * s, .11 * s, .11 * s, '#d9d3c2'); if (this.env.night > .25 && !this.ruin) { const q = this.pt(x, y, z + .34 * s), c = this.ctx; this.walls(x - .05 * s, y - .05 * s, z + .295 * s, .1 * s, .1 * s, (k, l) => { k.fillStyle = '#ffdf9c'; k.fillRect(.01, 0, l - .02, .09 * s); }); c.fillStyle = 'rgba(255,205,120,.28)'; c.beginPath(); c.arc(q[0], q[1], .24 * s, 0, 7); c.fill(); }
      this.hip(x - .12 * s, y - .12 * s, z + .39 * s, .24 * s, .24 * s, .1 * s, .11 * s, .11 * s, '#a5a298');
    }
    chochin(x, y, z, r = .07, col = '#d9482f') { const c = this.ctx, [a, b] = this.pt(x, y, z), n = this.env.night > .25 && !this.ruin; if (n) { c.fillStyle = 'rgba(255,170,90,.3)'; c.beginPath(); c.arc(a, b, r * 2.4, 0, 7); c.fill(); } c.fillStyle = n ? '#ff8a55' : this.col(col, .7); c.beginPath(); c.ellipse(a, b, r * .82, r * 1.15, 0, 0, 7); c.fill(); c.fillStyle = this.col('#33303a', .5); c.fillRect(a - r * .45, b - r * 1.25, r * .9, r * .25); c.fillRect(a - r * .45, b + r * 1.02, r * .9, r * .25); }
  }
  /* Snow lies on whatever is a roof. A steep 'hip' is a wall or a tower, so it stays bare. */
  for (const n of ['hip', 'gableX', 'gableY', 'loft', 'gable', 'roof8', 'cone', 'dome']) { const f = G.prototype[n]; G.prototype[n] = function (...a) { const was = this.roofing; this.roofing = n !== 'hip' || a[5] < 1.6 * Math.max(a[6], a[7]); try { return f.apply(this, a); } finally { this.roofing = was; } }; }

  window.Iso = { G, C, S, E, F, FH: .36 };
})();
