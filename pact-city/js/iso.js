/* PACT City: a small isometric renderer. One world unit is roughly three metres.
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

  class G {
    constructor(ctx, env) { this.ctx = ctx; this.env = env; this.ruin = false; this.wins = []; this.o = [0, 0, S]; }
    pt(x, y, z) { return [(x - y) * C, (x + y) * S - z]; }

    /* Shade a base colour for a face: 'L', 'R', 'T' (top) or a number for direct sun share. */
    tone(hex, face) {
      const e = this.env, k = face === 'L' ? e.kL : face === 'R' ? e.kR : face === 'T' ? e.kT : face;
      let c = typeof hex === 'string' ? rgb(hex) : hex;
      if (this.ruin) { const g = (c[0] + c[1] + c[2]) / 3; c = mixC(mixC(c, [g, g, g], .5), [126, 132, 118], .3); }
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

    /* One window. Whether it is lit depends on the hour and on the building's own habits. */
    pane(c, x, y, w, h, f, key, arch) {
      const r = hash(key), lit = !this.ruin && r < this.env.lit;
      const path = () => { c.beginPath(); if (arch) { c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - w / 2); c.arc(x + w / 2, y + h - w / 2, w / 2, 0, Math.PI); c.closePath(); } else c.rect(x, y, w, h); };
      path();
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
    glass(c, len, h, f, key, tint, fin) {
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
      c.fillStyle = this.col('#e9e6dc', f, .75); for (let i = 0; i <= n; i++) c.fillRect(i * w - (fin ? .014 : .007), 0, fin ? .028 : .014, h);
      c.fillStyle = this.col('#dcd9cf', f); c.fillRect(0, 0, len, .045);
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
  }
  window.Iso = { G, C, S, E, F, FH: .36 };
})();
