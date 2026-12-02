/* ---------- Wizard Academy 3D figures (slice W3D): an original academy of spellcasters. Painted statues as for the other
   sets, with the set colours as accents (3D-D40): the Academy in light robes, lilac, violet and gold; the Shadow side in deep
   violet and near-black with a lavender glow. The sides differ by shape, not only colour (3D-D41): tall pointed hats with gold
   stars against dark hooded cloaks. Original designs built from simple shapes with the kit in ramayana3d.js, no likeness to
   any book, film, TV or game wizard. Friendly for kids: no skulls, no bones, no gore. Glows are bright colours, not lights.
   No model files. Each figure stands at y = 0, about 1 unit tall, facing +z. ---------- */
(function () {
  'use strict';
  if (!window.Rama3D || !Rama3D.register) return;
  var k = Rama3D.kit, head = k.head, Kit = k.Kit, PI = Math.PI;

  /* ---------- helpers ---------- */
  /* an ellipsoid, scaled, turned and moved; ws, hs: fewer segments for small parts */
  function ell(K, key, r, x, y, z, sx, sy, sz, rx, ry, rz, ws, hs) {
    var g = new K.T.SphereGeometry(r, ws || 14, hs || 10); g.scale(sx || 1, sy || 1, sz || 1);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return K.add(key, g);
  }
  function path(K, pts) { return new K.T.CatmullRomCurve3(pts.map(function (p) { return new K.T.Vector3(p[0], p[1], p[2]); })); }
  /* a tube along a curve whose radius changes along it (rf: a number, or a function of 0..1): hats, staffs, beaks, tails */
  function taper(K, key, c, rf, seg, rad) {
    var T = K.T, n = seg || 24, m = rad || 8, F = c.computeFrenetFrames(n, false), pos = [], idx = [], P = new T.Vector3(), i, j;
    for (i = 0; i <= n; i++) {
      c.getPointAt(i / n, P); var N = F.normals[i], B = F.binormals[i], r = typeof rf === 'function' ? rf(i / n) : rf;
      for (j = 0; j <= m; j++) { var v = j / m * PI * 2, sn = Math.sin(v), cs = -Math.cos(v); pos.push(P.x + r * (cs * N.x + sn * B.x), P.y + r * (cs * N.y + sn * B.y), P.z + r * (cs * N.z + sn * B.z)); }
    }
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) { var a = (m + 1) * (i - 1) + (j - 1), b = (m + 1) * i + (j - 1), cc = (m + 1) * i + j, d = (m + 1) * (i - 1) + j; idx.push(a, b, d, b, cc, d); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return K.add(key, g);
  }
  /* a point scaled by s, turned by ry round y and moved by off: as into() moves its parts */
  function tf(p, s, ry, off) {
    var x = p[0] * s, y = p[1] * s, z = p[2] * s, c = Math.cos(ry || 0), n = Math.sin(ry || 0);
    return [x * c + z * n + off[0], y + off[1], -x * n + z * c + off[2]];
  }
  /* parts built by fn in their own kit, then scaled, turned round y and moved into K; returns what fn returns */
  function into(K, fn, s, ry, off) {
    var S = new Kit(); S.T = K.T; var out = fn(S);
    Object.keys(S.p).forEach(function (key) { S.p[key].forEach(function (g) { g.scale(s, s, s); if (ry) g.rotateY(ry); g.translate(off[0], off[1], off[2]); K.add(key, g); }); });
    return out;
  }
  /* a sheet seen from both sides (hoods, aprons, bat wings): the shape, and the same shape turned inside out */
  function both(K, key, g) {
    K.add(key, g);
    var h = g.toNonIndexed(), p = h.attributes.position.array, n = h.attributes.normal.array, i, j, t;
    for (i = 0; i < p.length; i += 9) for (j = 0; j < 3; j++) { t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; t = n[i + 3 + j]; n[i + 3 + j] = n[i + 6 + j]; n[i + 6 + j] = t; }
    for (i = 0; i < n.length; i++) n[i] = -n[i];
    return K.add(key, h);
  }
  /* a ring of radius R round the point at, square to the direction dir: cuffs, collars */
  function ring(K, key, R, r, at, dir) {
    var T = K.T, g = new T.TorusGeometry(R, r, 4, 14), d = new T.Vector3(dir[0], dir[1], dir[2]).normalize();
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d))); g.translate(at[0], at[1], at[2]); return K.add(key, g);
  }
  var lerp = function (a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  /* a five-pointed star, R from its middle to a point, d thick, its face turned to dir: the Academy's gold stars, sparks */
  function star(K, key, R, at, dir, d) {
    var T = K.T, s = new T.Shape(), dd = d || R * 0.3;
    for (var i = 0; i < 10; i++) { var a = PI / 2 + i * PI / 5, r = i % 2 ? R * 0.45 : R; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    var g = new T.ExtrudeGeometry(s, { depth: dd, bevelEnabled: false }); g.translate(0, 0, -dd / 2);
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(dir[0], dir[1], dir[2]).normalize())));
    g.translate(at[0], at[1], at[2]); return K.add(key, g);
  }

  /* ---------- hats and hoods ---------- */
  /* the Academy's pointed hat: a wide brim, a tall cone whose tip bends back, a gold band and gold stars round the cone.
     y, r: the head's middle and radius; h: the cone's height; br: the brim's radius in head radii; n: how many stars */
  function hat(K, y, r, h, br, n) {
    var T = K.T, b = y + r * 0.5, z0 = -r * 0.06, R0 = r * 1.0;
    K.add('hat', new T.CylinderGeometry(r * br, r * br * 1.03, r * 0.08, 28).translate(0, b, z0));
    var c = path(K, [[0, b, z0], [0, b + h * 0.45, z0 - h * 0.02], [0, b + h * 0.78, z0 - h * 0.1], [r * 0.15, b + h, z0 - h * 0.3]]);
    var rf = function (u) { return R0 * Math.pow(1 - u, 1.1) + 0.003; };
    taper(K, 'hat', c, rf, 18, 16);
    var L = c.getLength(), ub = r * 0.16 / L;
    K.tor('gold', rf(ub) + r * 0.03, r * 0.06, 0, b + r * 0.16, z0, PI / 2);
    for (var i = 0; i < n; i++) {
      var u = 0.2 + (i % 2) * 0.18 + (n > 3 ? Math.floor(i / 2) * 0.03 : 0), a = (i - (n - 1) / 2) * (n > 3 ? 0.62 : 0.8), P = c.getPointAt(u), rr = rf(u) + r * 0.01;
      star(K, 'star', r * (0.2 - u * 0.12), [P.x + Math.sin(a) * rr, P.y, P.z + Math.cos(a) * rr], [Math.sin(a), 0.3, Math.cos(a)], r * 0.05);
    }
  }
  /* the Shadow side's hood: a deep round shell round the head, open in front, with a soft rolled rim, falling to the
     shoulders. y, r: the head's middle and radius; op: half the opening, in radians round the head */
  function hood(K, key, y, r, op) {
    var T = K.T, R = r * 1.32, a = op || 0.78, cy = y + r * 0.08, cz = -r * 0.1, th1 = PI * 0.8;
    var g = new T.SphereGeometry(R, 20, 12, PI / 2 + a, 2 * PI - 2 * a, 0, th1); g.scale(1, 1.12, 1.06); g.translate(0, cy, cz);
    both(K, key, g);
    var pt = function (phi, th) { return [-R * Math.cos(phi) * Math.sin(th), cy + R * 1.12 * Math.cos(th), cz + R * 1.06 * Math.sin(phi) * Math.sin(th)]; }, rim = [], i;
    for (i = 0; i <= 10; i++) rim.push(pt(PI / 2 - a, th1 * (1 - i / 10)));
    for (i = 1; i <= 10; i++) rim.push(pt(PI / 2 + a, th1 * i / 10));
    taper(K, key, path(K, rim), r * 0.075, 40, 6);
  }
  /* a short cape over the shoulders, under a hood */
  function mantle(K, key, s) { ell(K, key, 0.2 * (s || 1), 0, 0.635, -0.01, 1.12, 0.45, 1.02); }

  /* ---------- people: a painted statue in a long robe (Academy) or a long cloak (Shadow) ----------
     o: robe (the long skirt), top (the chest), sleeve, neck, hand (part keys); hem, belt, cuff (trims); flare (a wider hem);
     arms: two arms, each { e, h } (elbow and hand), the first on the figure's right (-x). Wide sleeves open toward the
     wrist. Returns the two hand points. */
  var CHEST = [[0, 0.42], [0.165, 0.42], [0.18, 0.5], [0.172, 0.58], [0.12, 0.645], [0.06, 0.67], [0, 0.67]];
  function robed(K, o) {
    var f = o.flare || 1, i;
    K.lathe(o.robe, [[0, 0], [0.232 * f, 0], [0.242 * f, 0.022], [0.222 * f, 0.1], [0.2, 0.22], [0.183, 0.33], [0.17, 0.44], [0, 0.44]], 0);
    for (i = 0; i < 6; i++) { var a = (i - 2.5) * 0.42, bt = 0.236 * f; K.limb(o.robe, [Math.sin(a) * 0.172, 0.42, Math.cos(a) * 0.172], [Math.sin(a * 1.12) * bt, 0.02, Math.cos(a * 1.12) * bt], 0.008, 0.02); }
    if (o.hem) K.tor(o.hem, 0.24 * f, 0.012, 0, 0.022, 0, PI / 2);
    K.lathe(o.top || o.robe, CHEST, 0);
    if (o.belt) K.tor(o.belt, 0.172, 0.016, 0, 0.44, 0, PI / 2);
    K.cyl(o.neck || 'skin', 0.05, 0.056, 0.09, 0, 0.69, 0);
    var ends = [];
    [-1, 1].forEach(function (s, j) {
      var sh = [s * 0.17, 0.6, 0], A = o.arms[j], e = A.e, h = A.h, w = lerp(e, h, 0.7), m = lerp(e, h, 0.2), sl = o.sleeve || o.top || o.robe;
      K.sph(sl, 0.058, sh[0], sh[1], sh[2]);
      K.limb(sl, sh, e, 0.05, 0.047); K.sph(sl, 0.047, e[0], e[1], e[2]);
      K.limb(sl, e, m, 0.047, 0.05); K.limb(sl, m, w, 0.05, 0.07);
      if (o.cuff) ring(K, o.cuff, 0.068, 0.009, w, sub(h, e));
      K.limb(o.hand || 'skin', lerp(e, h, 0.55), h, 0.03, 0.033); K.sph(o.hand || 'skin', 0.04, h[0], h[1], h[2]);
      ends.push(h);
    });
    return ends;
  }
  /* a rider, seen small: the robed body, a face, and a hat (the Academy) or a hood (the Shadow side) */
  function riderOf(o) {
    return function (S) {
      var e = robed(S, { robe: o.robe, hem: o.hem, cuff: o.hem, arms: o.arms });
      var y = 0.86, r = 0.17;
      head(S, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
      if (o.hood) { hood(S, 'hood', y, r); mantle(S, o.robe); } else hat(S, y, r, 0.3, 1.75, 1);
      return e;
    };
  }

  /* ---------- the knights' mounts: built side on, head to +x ---------- */
  /* wings of long feathers from a root, fanned up and back, leaning out (s: the side) */
  function feathers(H, rt, s, len, lean) {
    var W = new Kit(), i, a, L; W.T = H.T;
    for (i = 0; i < 8; i++) { a = (60 + i * 13) * PI / 180; L = len * (0.72 + 0.28 * Math.sin(i / 7 * PI)); ell(W, 'wing', L / 2, Math.cos(a) * L / 2, Math.sin(a) * L / 2, 0, 0.17, 1, 0.07, 0, 0, a - PI / 2, 10, 8); }
    for (i = 0; i < 8; i += 2) { a = (60 + i * 13) * PI / 180; L = len * (0.72 + 0.28 * Math.sin(i / 7 * PI)); ell(W, 'wingL', L * 0.16, Math.cos(a) * L * 0.92, Math.sin(a) * L * 0.92, 0, 0.5, 1, 0.12, 0, 0, a - PI / 2, 8, 6); }
    for (i = 0; i < 5; i++) { a = (66 + i * 20) * PI / 180; ell(W, 'feather', 0.09, Math.cos(a) * 0.1, Math.sin(a) * 0.1, s * 0.012, 0.42, 1, 0.14, 0, 0, a - PI / 2, 8, 6); }
    Object.keys(W.p).forEach(function (key) { W.p[key].forEach(function (g) { g.rotateX(s * -lean); g.translate(rt[0], rt[1], s * rt[2]); H.add(key, g); }); });
  }
  /* the griffin: a tawny lion's body on four legs with a tufted tail, a white eagle's chest, neck and head with a hooked
     yellow beak and ear tufts, and pale gold wings raised */
  function griffin(S) {
    ell(S, 'lion', 0.2, -0.06, 0.4, 0, 1.45, 0.85, 0.8);
    ell(S, 'lion', 0.13, -0.23, 0.39, 0, 1, 1.05, 1.15);
    [-1, 1].forEach(function (s) {
      var bx = -0.25, fx = 0.12;
      S.limb('lion', [bx, 0.38, s * 0.09], [bx + 0.05, 0.2, s * 0.1], 0.06, 0.042); S.sph('lion', 0.042, bx + 0.05, 0.2, s * 0.1);
      S.limb('lion', [bx + 0.05, 0.2, s * 0.1], [bx + 0.01, 0.04, s * 0.1], 0.038, 0.032);
      ell(S, 'lion', 0.04, bx + 0.03, 0.026, s * 0.1, 1.35, 0.62, 1, 0, 0, 0, 10, 8);
      S.limb('feather', [fx, 0.42, s * 0.075], [fx + 0.02, 0.18, s * 0.08], 0.055, 0.04);
      S.limb('lion', [fx + 0.02, 0.2, s * 0.08], [fx + 0.03, 0.04, s * 0.08], 0.034, 0.03);
      ell(S, 'lion', 0.04, fx + 0.05, 0.026, s * 0.08, 1.35, 0.62, 1, 0, 0, 0, 10, 8);
    });
    ell(S, 'feather', 0.13, 0.13, 0.47, 0, 0.85, 1.15, 1.05);
    S.limb('feather', [0.15, 0.5, 0], [0.25, 0.71, 0], 0.085, 0.065);
    ell(S, 'feather', 0.085, 0.28, 0.77, 0, 1.3, 1, 0.9);
    taper(S, 'beak', path(S, [[0.35, 0.785, 0], [0.42, 0.775, 0], [0.455, 0.735, 0]]), function (u) { return 0.032 * (1 - u) + 0.004; }, 10, 8);
    [-1, 1].forEach(function (s) {
      S.sph('eyeG', 0.016, 0.33, 0.8, s * 0.06);
      S.cone('feather', 0.025, 0.09, 0.22, 0.85, s * 0.045, s * 0.3, 0, 0.9);
    });
    S.tube('lion', [[-0.36, 0.44, 0], [-0.47, 0.4, 0], [-0.52, 0.27, 0.02], [-0.49, 0.17, 0.04]], 0.016);
    ell(S, 'tuft', 0.034, -0.485, 0.15, 0.045, 1, 1.6, 1, 0, 0, 0, 10, 8);
    [-1, 1].forEach(function (s) { feathers(S, [0.12, 0.55, 0.075], s, 0.48, 0.5); });
  }
  /* the giant bat: a dark furry body perched on a rock, big pointed ears, a small snout and violet eyes, the skin wings
     raised, with dark finger bones fanning through them to a scalloped edge */
  function bat(S) {
    ell(S, 'rock', 0.18, -0.02, 0.07, 0, 1.45, 0.5, 1.15, 0, 0, 0, 9, 6);
    ell(S, 'bat', 0.17, 0, 0.42, 0, 1.35, 1.0, 0.85);
    ell(S, 'batL', 0.12, 0.07, 0.4, 0, 1, 1.2, 0.95);
    [-1, 1].forEach(function (s) {
      S.limb('bat', [-0.1, 0.34, s * 0.07], [-0.06, 0.17, s * 0.09], 0.04, 0.026);
      [-0.03, 0, 0.03].forEach(function (dz) { S.cone('finger', 0.01, 0.05, -0.03, 0.15, s * 0.09 + dz, 0, 0, -1.2); });
    });
    ell(S, 'bat', 0.1, 0.22, 0.56, 0, 1.05, 0.95, 0.95);
    ell(S, 'batL', 0.048, 0.31, 0.535, 0, 1, 0.85, 1);
    S.sph('finger', 0.012, 0.355, 0.54, 0);
    [-1, 1].forEach(function (s) {
      S.cone('ear', 0.04, 0.13, 0.19, 0.69, s * 0.055, s * 0.35, 0, 0.25);
      S.sph('eyeV', 0.017, 0.3, 0.585, s * 0.045);
      // the wing: a flat sheet in the y, z plane, from the shoulder out (+z for s = 1) and up, swept back as it rises
      var sh = [0.06, 0.55, s * 0.1], W = function (u, v) { return [sh[0] - v * 0.25 - u * 0.12, sh[1] + v, s * (Math.abs(sh[2]) + u)]; };
      var pts = [[0, 0.02], [0.05, 0.28], [0.12, 0.5], [0.16, 0.36], [0.27, 0.41], [0.25, 0.27], [0.37, 0.25], [0.29, 0.13], [0.38, 0.03], [0.26, 0], [0.13, -0.08], [0.02, -0.08]];
      var shp = new S.T.Shape(); pts.forEach(function (p, i) { if (i) shp.lineTo(p[0], p[1]); else shp.moveTo(p[0], p[1]); });
      var g = new S.T.ShapeGeometry(shp), a = g.attributes.position.array;
      for (var i = 0; i < a.length; i += 3) { var q = W(a[i], a[i + 1]); a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; }
      g.computeVertexNormals(); both(S, 'wing', g);
      var wr = W(0.05, 0.28);
      S.limb('finger', W(0, 0.02), wr, 0.016, 0.012);
      [[0.12, 0.5], [0.27, 0.41], [0.37, 0.25], [0.38, 0.03]].forEach(function (t) { S.limb('finger', wr, W(t[0], t[1]), 0.009, 0.005); });
      S.cone('finger', 0.01, 0.04, wr[0], wr[1] + 0.02, wr[2]);
    });
  }

  /* ---------- characters ---------- */
  var C = {
    /* King, the Archmage: a long white robe with lilac trims and a lilac stole, a gold belt, a long white beard, a tall
       violet pointed hat with gold stars; he holds a tall staff topped with a glowing crystal in gold prongs */
    archmage: function (K) {
      var e = robed(K, { robe: 'robe', hem: 'trim', belt: 'gold', cuff: 'trim', flare: 1.08, arms: [{ e: [-0.27, 0.46, 0.06], h: [-0.33, 0.55, 0.12] }, { e: [0.24, 0.44, 0.08], h: [0.21, 0.4, 0.18] }] });
      [-1, 1].forEach(function (s) { K.box('trim', 0.045, 0.43, 0.014, s * 0.1, 0.41, 0.168, -0.12, 0, 0); });
      var y = 0.86, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, earrings: false });
      // the beard: from the chin, long and full, down over the chest
      ell(K, 'beard', 1, 0, 0.745, 0.118, 0.118, 0.078, 0.08);
      var bd = taper(K, 'beard', path(K, [[0, 0.75, 0.13], [0, 0.66, 0.168], [0, 0.55, 0.19], [0, 0.45, 0.192], [0.008, 0.4, 0.185]]), function (u) { return 0.112 * Math.pow(1 - u, 0.8) + 0.012; }, 20, 14);
      bd.translate(0, 0, -0.17); bd.scale(1, 1, 0.62); bd.translate(0, 0, 0.17); bd.computeVertexNormals();
      // soft curls down both edges and a round tip
      [[0.068, 0.66, 0.15, 0.04], [0.058, 0.57, 0.17, 0.036], [0.042, 0.49, 0.178, 0.03]].forEach(function (c) { [-1, 1].forEach(function (s) { ell(K, 'beard', c[3], s * c[0], c[1], c[2], 1, 1.2, 0.8, 0, 0, 0, 10, 8); }); });
      ell(K, 'beard', 0.026, 0.006, 0.41, 0.18, 1, 1.2, 0.8, 0, 0, 0, 10, 8);
      [-1, 1].forEach(function (s) { ell(K, 'beard', r * 0.2, s * r * 0.82, y - r * 0.5, r * 0.2, 1, 1, 1); });
      hat(K, y, r, 0.42, 1.85, 5);
      var h = e[0];
      K.limb('staff', [h[0], 0.02, h[2]], [h[0], 1.21, h[2]], 0.016, 0.014);
      K.tor('gold', 0.018, 0.006, h[0], 1.12, h[2], PI / 2);
      K.cone('gold', 0.03, 0.04, h[0], 1.215, h[2], PI);
      [0, 1, 2].forEach(function (i) { var a = i / 3 * PI * 2; K.cone('gold', 0.007, 0.07, h[0] + Math.cos(a) * 0.026, 1.26, h[2] + Math.sin(a) * 0.026, Math.sin(a) * -0.35, 0, Math.cos(a) * 0.35); });
      var cr = new K.T.ConeGeometry(0.042, 0.13, 6); cr.translate(0, 0.065, 0); var c2 = cr.clone(); c2.rotateX(PI); c2.scale(1, 0.55, 1);
      [cr, c2].forEach(function (g) { g.translate(h[0], 1.29, h[2]); K.add('crystal', g); });
    },
    /* Queen, the Seer: a flowing light robe with a lilac sash, long chestnut hair, a pointed hat with gold stars; she holds
       a glowing crystal orb in both hands in front of her */
    seer: function (K) {
      robed(K, { robe: 'robe', hem: 'trim', cuff: 'trim', flare: 1.17, arms: [{ e: [-0.2, 0.45, 0.1], h: [-0.085, 0.51, 0.245] }, { e: [0.2, 0.45, 0.1], h: [0.085, 0.51, 0.245] }] });
      K.tor('trim', 0.174, 0.022, 0, 0.45, 0, PI / 2);
      K.box('trim', 0.04, 0.3, 0.012, 0.05, 0.28, 0.205, 0.08, 0, -0.12);
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
      ell(K, 'hair', r * 0.95, 0, y - r * 0.5, -r * 0.45, 1.05, 1.35, 0.7);
      ell(K, 'hair', r * 0.7, 0, y - r * 1.5, -r * 0.72, 1.1, 1.3, 0.55);
      hat(K, y, r, 0.32, 1.8, 3);
      K.sph('orb', 0.075, 0, 0.555, 0.265);
      K.tor('gold', 0.045, 0.008, 0, 0.49, 0.265, PI / 2);
    },
    /* Rook, the Spire: a tall round tower of pale stone with lilac bands, small warm-lit windows and a door, a balcony, a
       violet pointed roof with wide eaves and a gold star on top */
    spire: function (K) {
      var prof = [[0, 0], [0.2, 0], [0.2, 0.045], [0.17, 0.065], [0.155, 0.09]], y;
      for (y = 0.1; y <= 0.8001; y += 0.05) prof.push([0.152 - 0.014 * (y - 0.1) / 0.7, y]);
      prof.push([0, 0.8]);
      K.lathe('stone', prof, 0);
      var rA = function (yy) { return 0.152 - 0.014 * (yy - 0.1) / 0.7; };
      [0.32, 0.56].forEach(function (yy) { K.tor('trim', rA(yy) + 0.004, 0.01, 0, yy, 0, PI / 2); });
      K.add('stone2', new K.T.CylinderGeometry(0.19, 0.14, 0.06, 28).translate(0, 0.79, 0));
      K.tor('stone2', 0.188, 0.014, 0, 0.83, 0, PI / 2);
      for (var i = 0; i < 12; i++) { var a = i / 12 * PI * 2; K.box('stone2', 0.022, 0.05, 0.022, Math.sin(a) * 0.185, 0.845, Math.cos(a) * 0.185, 0, a, 0); }
      K.lathe('roof', [[0.225, 0], [0.21, 0.025], [0.15, 0.1], [0.1, 0.18], [0.06, 0.26], [0.025, 0.34], [0, 0.39]], 0.81);
      K.sph('gold', 0.016, 0, 1.2, 0);
      // a small side turret, corbelled out from the wall, with its own violet roof and a window
      var tx = 0.285;
      K.add('stone2', new K.T.CylinderGeometry(0.08, 0.08, 0.24, 18).translate(tx, 0.64, 0));
      K.add('stone2', new K.T.ConeGeometry(0.08, 0.12, 18).rotateX(PI).translate(tx, 0.46, 0));
      K.box('stone2', 0.14, 0.2, 0.09, 0.19, 0.64, 0);
      K.tor('trim', 0.082, 0.008, tx, 0.56, 0, PI / 2);
      K.lathe('roof2', [[0.1, 0], [0.09, 0.02], [0.05, 0.09], [0.02, 0.16], [0, 0.19]], 0.76).translate(tx, 0, 0);
      K.box('window', 0.03, 0.045, 0.012, tx + 0.02, 0.65, 0.077, 0, 0.25, 0);
      star(K, 'star', 0.06, [0, 1.265, 0], [0, 0, 1], 0.018);
      // windows: small arched lights up the walls, front and sides
      [[0, 0.62], [0.95, 0.44], [-1.05, 0.5], [2.2, 0.62], [-2.3, 0.36], [0.2, 0.36]].forEach(function (w) {
        var R = rA(w[1]) + 0.002, a = w[0];
        K.box('window', 0.034, 0.05, 0.012, Math.sin(a) * R, w[1], Math.cos(a) * R, 0, a, 0);
        K.add('window', new K.T.CylinderGeometry(0.017, 0.017, 0.012, 10).rotateX(PI / 2).rotateY(a).translate(Math.sin(a) * R, w[1] + 0.025, Math.cos(a) * R));
      });
      K.box('door', 0.08, 0.12, 0.014, 0, 0.13, 0.16);
      K.add('door', new K.T.CylinderGeometry(0.04, 0.04, 0.014, 14).rotateX(PI / 2).translate(0, 0.19, 0.16));
      K.tor('gold', 0.042, 0.006, 0, 0.19, 0.168, 0, 0, 0, PI);
    },
    /* Bishop, the Alchemist: a light robe, a brown leather apron, a violet pointed hat with gold stars, a moustache; he
       holds up a round glass flask of bubbling green potion */
    alchemist: function (K) {
      var e = robed(K, { robe: 'robe', hem: 'trim', cuff: 'trim', belt: 'gold', arms: [{ e: [-0.3, 0.64, 0.04], h: [-0.37, 0.8, 0.1] }, { e: [0.24, 0.44, 0.08], h: [0.2, 0.42, 0.19] }] });
      var T = K.T, ap = new T.CylinderGeometry(0.19, 0.232, 0.42, 12, 1, true, -0.58, 1.16); ap.translate(0, 0.4, 0);
      both(K, 'apron', ap);
      K.tube('strap', [[-0.09, 0.61, 0.165], [-0.07, 0.66, 0.1], [0, 0.69, 0.06], [0.07, 0.66, 0.1], [0.09, 0.61, 0.165]], 0.008);
      K.box('apron', 0.08, 0.06, 0.012, 0.06, 0.3, 0.215, 0.08, 0, 0);
      var y = 0.86, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, earrings: false });
      hat(K, y, r, 0.3, 1.55, 2);
      // the flask: a round glass bulb on his palm, a long neck, open at the top; the potion inside, bubbles rising
      var h = e[0], fb = h[1] + 0.035;
      K.sph('potion', 0.054, h[0], fb + 0.055, h[2]);
      K.tor('flask', 0.055, 0.005, h[0], fb + 0.055, h[2], PI / 2);
      K.tor('flask', 0.055, 0.004, h[0], fb + 0.055, h[2], 0, 0.6, 0);
      K.tor('flask', 0.03, 0.006, h[0], fb + 0.006, h[2], PI / 2);
      K.lathe('flask', [[0.024, 0], [0.017, 0.012], [0.016, 0.06], [0.021, 0.066], [0.017, 0.07]], fb + 0.1).translate(h[0], 0, h[2]);
      [[0, 0.198, 0, 0.013], [0.01, 0.228, 0.004, 0.011], [-0.006, 0.256, -0.003, 0.009], [0.004, 0.28, 0, 0.007]].forEach(function (b) { K.sph('bubble', b[3], h[0] + b[0], fb + b[1], h[2] + b[2]); });
    },
    /* Knight, the Griffin rider: the griffin turned to the player, wings raised, a young mage in a light robe and a small
       pointed hat on its back */
    griffinRider: function (K) {
      var ry = -0.5;
      into(K, griffin, 1, ry, [0.02, 0, 0]);
      var seat = tf([-0.03, 0, 0], 1, ry, [0.02, 0.535, 0]);
      into(K, riderOf({ robe: 'robe', hem: 'trim', arms: [{ e: [-0.22, 0.46, 0.1], h: [-0.11, 0.44, 0.22] }, { e: [0.22, 0.46, 0.1], h: [0.11, 0.44, 0.22] }] }), 0.42, 0.3, seat);
    },
    /* Pawn, the Apprentice: a young student in a light robe with a lilac collar, a small pointed hat with a gold star, a
       book under his arm, holding up a wand with a gold star spark at its tip */
    apprentice: function (K) {
      var e = robed(K, { robe: 'robe', hem: 'trim', cuff: 'trim', belt: 'trim', arms: [{ e: [-0.25, 0.46, 0.08], h: [-0.25, 0.56, 0.17] }, { e: [0.23, 0.45, 0.04], h: [0.2, 0.42, 0.13] }] });
      K.tor('trim', 0.1, 0.022, 0, 0.665, 0.01, PI / 2 - 0.25);
      K.box('book', 0.05, 0.2, 0.15, 0.235, 0.48, 0.05, 0, 0, 0.12);
      K.box('page', 0.052, 0.185, 0.132, 0.235, 0.48, 0.05, 0, 0, 0.12);
      var y = 0.86, r = 0.175;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
      hat(K, y, r, 0.22, 1.65, 1);
      var h = e[0];
      K.limb('wand', [h[0], h[1] - 0.05, h[2]], [h[0] - 0.005, 0.82, h[2] + 0.01], 0.008, 0.006);
      star(K, 'spark', 0.042, [h[0] - 0.005, 0.86, h[2] + 0.01], [0, 0, 1], 0.012);
    },

    /* ---------- the Shadow side ---------- */
    /* King, the Shadow mage: a tall dark hooded cloak with violet trims, his face lost in shadow, two violet eyes glowing in
       it; a violet gem at his throat; a crooked dark staff with a violet orb held in curled prongs */
    shadowMage: function (K) {
      var e = robed(K, { robe: 'cloak', top: 'cloak', neck: 'cloak', hem: 'trim', cuff: 'trim', flare: 1.12, arms: [{ e: [-0.24, 0.44, 0.07], h: [-0.2, 0.37, 0.16] }, { e: [0.27, 0.46, 0.06], h: [0.36, 0.58, 0.16] }] });
      var y = 0.9, r = 0.17;
      mantle(K, 'cloak', 1.05);
      ell(K, 'shadow', r * 0.98, 0, y, r * 0.02, 0.95, 1.05, 0.88);
      [-1, 1].forEach(function (s) { ell(K, 'eyeV', r * 0.13, s * r * 0.34, y + r * 0.08, r * 0.88, 1.25, 0.62, 0.5, 0, 0, s * 0.18, 10, 8); });
      hood(K, 'hood', y, r, 0.74);
      K.sph('clasp', 0.024, 0, 0.665, 0.17);
      var h = e[1];
      taper(K, 'staff', path(K, [[0.33, 0.02, 0.15], [0.295, 0.4, 0.16], [h[0], h[1], h[2]], [0.385, 0.72, 0.16], [0.285, 1.0, 0.15], [0.34, 1.22, 0.14], [0.35, 1.29, 0.14]]), function (u) { return 0.016 - 0.005 * u; }, 32, 8);
      var top = [0.35, 1.29, 0.14];
      [0, 1, 2].forEach(function (i) { var a = i / 3 * PI * 2 + 0.4, c = Math.cos(a), s = Math.sin(a); K.tube('staff', [top, [top[0] + c * 0.05, top[1] + 0.03, top[2] + s * 0.05], [top[0] + c * 0.065, top[1] + 0.1, top[2] + s * 0.065], [top[0] + c * 0.035, top[1] + 0.12, top[2] + s * 0.035]], 0.007); });
      K.sph('orb', 0.058, top[0], top[1] + 0.085, top[2]);
    },
    /* Queen, the Dark seer: a dark hooded cloak with violet trims, her face in the hood; she holds up a dark orb on her palm,
       violet light circling it */
    darkSeer: function (K) {
      var e = robed(K, { robe: 'cloak', top: 'cloak', hem: 'trim', cuff: 'trim', flare: 1.1, arms: [{ e: [-0.26, 0.5, 0.06], h: [-0.24, 0.65, 0.15] }, { e: [0.22, 0.45, 0.08], h: [0.13, 0.52, 0.2] }] });
      var y = 0.86, r = 0.165;
      mantle(K, 'cloak');
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
      hood(K, 'hood', y, r);
      K.sph('clasp', 0.02, 0, 0.665, 0.17);
      var h = e[0], o = [h[0], h[1] + 0.04 + 0.066, h[2]];
      K.sph('orb', 0.068, o[0], o[1], o[2]);
      K.tor('glow', 0.084, 0.007, o[0], o[1], o[2], 1.15, 0, 0.45);
      K.tor('glow', 0.08, 0.006, o[0], o[1], o[2], 1.9, 0.6, -0.3);
      [[0.03, 0.04, 0.06], [-0.045, -0.01, 0.052], [0.01, -0.05, 0.045]].forEach(function (p) { K.sph('glow', 0.008, o[0] + p[0], o[1] + p[1], o[2] + p[2]); });
    },
    /* Rook, the Black spire: a dark crooked tower of stacked leaning drums, spiked bands, violet-lit slit windows, a dark
       door, a spiked crown and a crooked dark peak */
    blackSpire: function (K) {
      var T = K.T;
      K.lathe('stone', [[0, 0], [0.21, 0], [0.21, 0.045], [0.18, 0.065], [0, 0.065]], 0);
      var segs = [[0.055, 0.25, 0, 0.17, 0.16, 0.03], [0.25, 0.45, 0.03, 0.16, 0.15, -0.08], [0.45, 0.63, 0.075, 0.15, 0.14, 0.1], [0.63, 0.8, 0.04, 0.14, 0.13, -0.07]];
      segs.forEach(function (s) {
        var g = new T.CylinderGeometry(s[4], s[3], s[1] - s[0] + 0.02, 14, 4); g.rotateZ(s[5]); g.translate(s[2], (s[0] + s[1]) / 2, 0); K.add('stone', g);
        K.tor('stone2', s[4] + 0.008, 0.014, s[2] - Math.sin(s[5]) * (s[1] - s[0]) / 2, s[1], 0, PI / 2);
      });
      // the side spikes on the bands, pointing out
      [[1.2, 0.25, 0.03, 0.17], [-1.4, 0.45, 0.075, 0.16], [2.5, 0.63, 0.04, 0.15], [0.5, 0.63, 0.04, 0.155]].forEach(function (p) {
        var a = p[0], c = Math.cos(a), sn = Math.sin(a);
        K.add('spike', new T.ConeGeometry(0.02, 0.1, 8).rotateX(PI / 2).rotateY(a).translate(p[2] + sn * (p[3] + 0.045), p[1], c * (p[3] + 0.045)));
      });
      // the crown: a wide spiked ring, and the crooked peak rising from it
      var cx = 0.025;
      K.add('stone2', new T.CylinderGeometry(0.19, 0.13, 0.08, 16).translate(cx, 0.83, 0));
      for (var i = 0; i < 7; i++) { var a = i / 7 * PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a); K.add('spike', new T.ConeGeometry(0.024, 0.16, 8).rotateX(0.45).rotateY(a).translate(cx + s * 0.18, 0.93, c * 0.18)); }
      taper(K, 'stone', path(K, [[cx, 0.85, 0], [cx + 0.01, 0.98, 0], [cx - 0.04, 1.1, -0.01], [cx + 0.01, 1.2, 0]]), function (u) { return 0.1 * Math.pow(1 - u, 1.2) + 0.004; }, 16, 12);
      K.sph('window', 0.022, cx + 0.012, 1.215, 0);
      // windows: thin violet-lit slits
      [[0.1, 0.36, 0.03, 0.155], [1.3, 0.55, 0.075, 0.145], [-0.9, 0.72, 0.04, 0.135], [0.25, 0.68, 0.04, 0.135], [-1.6, 0.3, 0.03, 0.16]].forEach(function (w) {
        var a = w[0], R = w[3] + 0.003;
        K.box('window', 0.026, 0.065, 0.012, w[2] + Math.sin(a) * R, w[1], Math.cos(a) * R, 0, a, 0);
      });
      K.box('door', 0.08, 0.13, 0.014, 0, 0.13, 0.168);
      K.add('door', new T.ConeGeometry(0.04, 0.06, 4).rotateY(PI / 4).scale(1, 1, 0.18).translate(0, 0.225, 0.168));
      K.tor('window', 0.05, 0.005, 0, 0.13, 0.177, 0, 0, 0, PI);
    },
    /* Bishop, the Hexer: a dark hooded cloak with violet trims and a pouch at the belt, a face in the hood; he holds up a
       dark flask from which violet smoke curls */
    hexer: function (K) {
      var e = robed(K, { robe: 'cloak', top: 'cloak', hem: 'trim', cuff: 'trim', belt: 'trim', arms: [{ e: [-0.23, 0.44, 0.08], h: [-0.15, 0.47, 0.21] }, { e: [0.26, 0.48, 0.07], h: [0.24, 0.63, 0.15] }] });
      ell(K, 'pouch', 0.045, -0.12, 0.38, 0.14, 1, 1.2, 0.7);
      var y = 0.86, r = 0.17;
      mantle(K, 'cloak');
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, earrings: false });
      hood(K, 'hood', y, r);
      var h = e[1], fb = h[1] + 0.035;
      K.lathe('flask', [[0, 0], [0.035, 0.002], [0.05, 0.025], [0.052, 0.05], [0.04, 0.075], [0.016, 0.09], [0.015, 0.13], [0.02, 0.135], [0.012, 0.137]], fb).translate(h[0], 0, h[2]);
      K.tor('trim', 0.017, 0.004, h[0], fb + 0.11, h[2], PI / 2);
      [[0.005, 0.16, 0, 0.018], [0.035, 0.205, 0.0, 0.026], [0.03, 0.26, -0.005, 0.032], [0.065, 0.31, -0.01, 0.03], [0.09, 0.355, -0.015, 0.024]].forEach(function (p) {
        [[0, 0, 0], [0.9, 0.35, 0.3], [-0.85, 0.2, -0.25], [0.1, 0.75, -0.4]].forEach(function (q) { ell(K, 'smoke', p[3] * (q[0] || q[1] ? 0.72 : 1), h[0] + p[0] + q[0] * p[3], fb + p[1] + q[1] * p[3], h[2] + p[2] + q[2] * p[3], 1, 1, 1, 0, 0, 0, 10, 8); });
      });
    },
    /* Knight, the Night flyer: the giant bat turned to the player, perched on a rock with its wings raised, a hooded rider on
       its back */
    nightFlyer: function (K) {
      var ry = -0.5;
      into(K, bat, 1, ry, [0.02, 0, 0]);
      var seat = tf([-0.06, 0, 0], 1, ry, [0.02, 0.57, 0]);
      into(K, riderOf({ robe: 'cloak', hem: 'trim', hood: 1, arms: [{ e: [-0.22, 0.46, 0.1], h: [-0.11, 0.44, 0.22] }, { e: [0.22, 0.46, 0.1], h: [0.11, 0.44, 0.22] }] }), 0.42, 0.3, seat);
    },
    /* Pawn, the Acolyte: a small hooded figure in a dark cloak with a violet sash, a young face and two hands showing, shoes
       peeping out under the hem; a wand with a violet spark */
    acolyte: function (K) {
      var e = robed(K, { robe: 'cloak', top: 'cloak', hem: 'trim', cuff: 'trim', belt: 'trim', arms: [{ e: [-0.23, 0.44, 0.06], h: [-0.17, 0.42, 0.16] }, { e: [0.25, 0.47, 0.07], h: [0.3, 0.56, 0.15] }] });
      [-1, 1].forEach(function (s) { ell(K, 'shoe', 0.045, s * 0.08, 0.022, 0.215, 0.9, 0.5, 1.4, 0, 0, 0, 10, 8); });
      var y = 0.86, r = 0.165;
      mantle(K, 'cloak', 0.95);
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
      hood(K, 'hood', y, r);
      var h = e[1], tp = [0.37, 0.8, 0.19];
      K.limb('wand', lerp(tp, h, 1.2), tp, 0.008, 0.006);
      K.sph('spark', 0.02, tp[0] + 0.006, tp[1] + 0.027, tp[2] + 0.007);
      [[0.03, 0.02], [-0.028, 0.025], [0.02, -0.022], [-0.022, -0.018]].forEach(function (p) { K.sph('spark', 0.007, tp[0] + 0.006 + p[0], tp[1] + 0.027 + p[1], tp[2] + 0.007); });
    }
  };

  /* the colours: the set's palettes in themes.js (pw: #f5f0ff, lilac #cdbcf5, violet #6b4fb8, deep violet #2f1f66, gold
     #f0c64a; pb: deep violet #271d45, near-black #0c0718, lavender #d8c9ff, violet #5a3fb0, glow #a68cf0), with skin tones */
  var ROBE = '#f4f0fb', LIL = '#b9a3ea', GOLD = '#f0c64a', CLOAK = '#251b42', HOOD = '#2a1f4a', VIO = '#5a3fb0', GLOW = '#b48cff';
  var CAST = {
    w: {
      k: ['archmage', { robe: ROBE, trim: LIL, gold: GOLD, star: GOLD, skin: '#e0b494', hair: '#ece8e1', beard: '#f1eee8', hat: '#553b9e', staff: '#9a6a3e', crystal: '#bfe3ff' }],
      q: ['seer', { robe: ROBE, trim: LIL, gold: GOLD, star: GOLD, skin: '#d9a47e', hair: '#6b3f26', hat: '#7a60c8', orb: '#d4ecff' }],
      r: ['spire', { stone: '#efe9f7', stone2: '#ddd3ee', trim: LIL, roof: '#6b4fb8', roof2: '#6b4fb8', gold: GOLD, star: GOLD, window: '#f7d774', door: '#4a3580' }],
      b: ['alchemist', { robe: ROBE, trim: LIL, gold: GOLD, star: GOLD, skin: '#c98d64', hair: '#5a3a24', hat: '#6b4fb8', apron: '#8b5a3c', strap: '#6e4630', flask: '#e2f4ef', potion: '#57d36a', bubble: '#c6f6c0' }],
      n: ['griffinRider', { lion: '#cf9a4c', tuft: '#7a5428', feather: '#f6f2ea', wing: '#f0e3bd', wingL: '#fbf7ec', beak: '#f0b429', eyeG: '#2a1a0a', robe: ROBE, trim: LIL, gold: GOLD, star: GOLD, skin: '#d6a27a', hair: '#3a2618', hat: '#7a60c8' }],
      p: ['apprentice', { robe: ROBE, trim: LIL, gold: GOLD, star: GOLD, skin: '#e8bd98', hair: '#9a5a2a', hat: '#8a70d6', book: '#6b4fb8', page: '#fbf6ea', wand: '#5a3a22', spark: '#ffd84a' }]
    },
    b: {
      k: ['shadowMage', { cloak: CLOAK, hood: HOOD, trim: VIO, shadow: '#0a0612', eyeV: '#c9a2ff', clasp: GLOW, skin: '#c4a08a', staff: '#2e2438', orb: '#b07cff' }],
      q: ['darkSeer', { cloak: CLOAK, hood: HOOD, trim: VIO, skin: '#c89a7a', hair: '#2a1d3a', glow: GLOW, clasp: GLOW, orb: '#1b1230' }],
      r: ['blackSpire', { stone: '#2a2238', stone2: '#3a3050', spike: '#17111f', window: GLOW, door: '#0c0814' }],
      b: ['hexer', { cloak: '#2d2148', hood: HOOD, trim: VIO, pouch: '#3a2a1e', skin: '#a8734f', hair: '#3a2a1e', flask: '#20173a', smoke: '#c4a6ff' }],
      n: ['nightFlyer', { bat: '#2a2236', batL: '#3a3048', wing: '#3b2d55', finger: '#1a1424', ear: '#3a2a4a', eyeV: '#c9a2ff', rock: '#4a4458', cloak: CLOAK, hood: HOOD, trim: VIO, skin: '#b88462', hair: '#2a1d20' }],
      p: ['acolyte', { cloak: '#281e48', hood: '#281e48', trim: VIO, shoe: '#2a2030', skin: '#d2a07c', hair: '#4a3020', wand: '#3a2a40', spark: '#c08cff' }]
    }
  };
  var MAT = { robe: [0.65, 0.02], trim: [0.55, 0.05], hat: [0.7, 0.02], star: [0.25, 0.9], beard: [0.8, 0], staff: [0.7, 0], crystal: [0.15, 0.05], orb: [0.15, 0.05],
    apron: [0.7, 0], flask: [0.1, 0.1], potion: [0.2, 0], bubble: [0.2, 0], wand: [0.6, 0], spark: [0.3, 0], book: [0.6, 0], page: [0.8, 0], stone: [0.85, 0],
    stone2: [0.85, 0], roof: [0.6, 0.05], roof2: [0.6, 0.05], window: [0.4, 0], door: [0.8, 0], lion: [0.75, 0], tuft: [0.85, 0], feather: [0.7, 0], wing: [0.7, 0], wingL: [0.7, 0],
    beak: [0.4, 0.1], eyeG: [0.3, 0], cloak: [0.75, 0.02], hood: [0.75, 0.02], glow: [0.3, 0], clasp: [0.3, 0], strap: [0.7, 0], eyeV: [0.3, 0], shadow: [1, 0], spike: [0.5, 0.3], smoke: [0.9, 0],
    pouch: [0.8, 0], bat: [0.85, 0], batL: [0.85, 0], finger: [0.7, 0], ear: [0.8, 0], rock: [0.9, 0], shoe: [0.7, 0] };
  Rama3D.register('wizard', { chars: C, cast: CAST, mat: MAT });
})();
