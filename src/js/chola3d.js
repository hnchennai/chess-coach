/* ---------- Chola Empire 3D figures (slice C3D): Raja Raja Chola's Cholas against the Chalukyas. Painted like the
   Mahabharata set: skin tones, silk and gold; the Cholas in saffron, red and gold, the Chalukyas in teal and silver-green
   (3D-D32). The Chola tiger is on Chola shields and flags, the Chalukya boar (varaha) on Chalukya ones (3D-D35). Original
   designs in a traditional South Indian look, built from simple shapes with the kit in ramayana3d.js, no likeness to any
   film, TV or game character. No model files. Each figure stands at y = 0, about 1 unit tall, facing +z. ---------- */
(function () {
  'use strict';
  if (!window.Rama3D || !Rama3D.register) return;
  var k = Rama3D.kit, body = k.body, head = k.head, Kit = k.Kit, PI = Math.PI;

  /* ---------- helpers ---------- */
  /* an ellipsoid, scaled, turned and moved; ws, hs: fewer segments for small parts */
  function ell(K, key, r, x, y, z, sx, sy, sz, rx, ry, rz, ws, hs) {
    var g = new K.T.SphereGeometry(r, ws || 14, hs || 10); g.scale(sx || 1, sy || 1, sz || 1);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return K.add(key, g);
  }
  function path(K, pts) { return new K.T.CatmullRomCurve3(pts.map(function (p) { return new K.T.Vector3(p[0], p[1], p[2]); })); }
  /* a tube along a curve whose radius changes along it (rf: a number, or a function of 0..1): trunks, tusks */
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
  /* a point scaled by s (a number, or [sx, sy, sz]), turned by ry round y and moved by off: as into() moves its parts */
  function tf(p, s, ry, off) {
    var S = typeof s === 'number' ? [s, s, s] : s, x = p[0] * S[0], y = p[1] * S[1], z = p[2] * S[2], c = Math.cos(ry || 0), n = Math.sin(ry || 0);
    return [x * c + z * n + off[0], y + off[1], -x * n + z * c + off[2]];
  }
  /* parts built by fn in their own kit, then scaled, turned round y and moved into K; returns what fn returns */
  function into(K, fn, s, ry, off) {
    var S = new Kit(); S.T = K.T; var out = fn(S), sc = typeof s === 'number' ? [s, s, s] : s;
    Object.keys(S.p).forEach(function (key) { S.p[key].forEach(function (g) { g.scale(sc[0], sc[1], sc[2]); if (ry) g.rotateY(ry); g.translate(off[0], off[1], off[2]); K.add(key, g); }); });
    return out;
  }
  /* a flat shape (points in x, y) given depth, centred on z = 0 */
  function slab(K, key, pts, depth) {
    var s = new K.T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    var g = new K.T.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return K.add(key, g);
  }
  /* a sheet seen from both sides (the elephant's cloth): the shape, and the same shape turned inside out */
  function both(K, key, g) {
    K.add(key, g);
    var h = g.toNonIndexed(), p = h.attributes.position.array, n = h.attributes.normal.array, i, j, t;
    for (i = 0; i < p.length; i += 9) for (j = 0; j < 3; j++) { t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; t = n[i + 3 + j]; n[i + 3 + j] = n[i + 6 + j]; n[i + 6 + j] = t; }
    for (i = 0; i < n.length; i++) n[i] = -n[i];
    return K.add(key, h);
  }
  /* a ring of radius R round the point at, square to the direction dir: armlets, bangles */
  function ring(K, key, R, r, at, dir) {
    var T = K.T, g = new T.TorusGeometry(R, r, 4, 14), d = new T.Vector3(dir[0], dir[1], dir[2]).normalize();
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d))); g.translate(at[0], at[1], at[2]); return K.add(key, g);
  }
  var lerp = function (a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  /* the radius of a lathe profile at height y */
  function rAt(prof, y) { for (var i = 1; i < prof.length; i++) { var a = prof[i - 1], b = prof[i]; if (y >= a[1] && y <= b[1] && b[1] > a[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 0; }
  /* the chest of the kit's body (ramayana3d.js), and of the soldiers below */
  var CHEST = [[0, 0.4], [0.165, 0.4], [0.18, 0.5], [0.17, 0.58], [0.12, 0.64], [0.06, 0.67], [0, 0.67]];
  /* a strand of a necklace lying on the chest: from (-A, yTop) down to the middle at yBot and up to (A, yTop); returns the
     points along it */
  function strand(K, key, A, yTop, yBot, rad) {
    var pts = [], m = 12;
    for (var i = 0; i <= m; i++) {
      var t = (i / m - 0.5) * PI, x = A * Math.sin(t), y = yBot + (yTop - yBot) * (1 - Math.cos(t)), rc = rAt(CHEST, y);
      pts.push([x, y, Math.sqrt(Math.max(rc * rc - x * x, 0)) + rad * 0.7]);
    }
    K.tube(key, pts, rad); return pts;
  }
  /* a band across the chest and back, over one shoulder (side 1: the figure's left, +x) and down to the other hip: a
     shoulder cloth, a sash */
  function band(K, key, side, r) {
    var s = side;
    K.tube(key, [[s * 0.15, 0.665, 0], [s * 0.12, 0.632, 0.1], [s * 0.05, 0.565, 0.172], [-s * 0.05, 0.495, 0.182], [-s * 0.13, 0.435, 0.128], [-s * 0.178, 0.405, 0],
      [-s * 0.13, 0.435, -0.128], [-s * 0.05, 0.495, -0.182], [s * 0.05, 0.565, -0.172], [s * 0.12, 0.632, -0.1], [s * 0.15, 0.665, 0]], r);
  }

  /* ---------- emblems: built side on, facing +x, about 1.4 long, then set flat on a shield, a flag or a banner ---------- */
  /* the Chola tiger: walking, its tail curled up, dark stripes across its body */
  function tiger(S) {
    ell(S, 'tiger', 0.28, 0, 0, 0, 1.55, 0.72, 0.35, 0, 0, 0, 10, 8);
    ell(S, 'tiger', 0.19, 0.5, 0.13, 0, 1.05, 0.95, 0.5, 0, 0, 0, 10, 8);
    ell(S, 'white', 0.09, 0.65, 0.06, 0.03, 1, 0.8, 0.6, 0, 0, 0, 8, 6);
    S.cone('tiger', 0.06, 0.1, 0.43, 0.31, 0); S.cone('tiger', 0.06, 0.1, 0.55, 0.31, 0);
    [[-0.3, 0.03], [-0.22, -0.03], [0.24, 0.03], [0.32, -0.03]].forEach(function (l) { S.limb('tiger', [l[0], -0.08, l[1]], [l[0] + 0.02, -0.38, l[1]], 0.065, 0.05); });
    S.tube('tiger', [[-0.4, 0.04, 0], [-0.58, 0.1, 0], [-0.64, 0.3, 0], [-0.54, 0.42, 0]], 0.04);
    [-0.3, -0.15, 0, 0.15, 0.3].forEach(function (x, i) { ell(S, 'stripe', 0.022, x, 0.02, 0.083, 1, 6.2, 0.6, 0, 0, i % 2 ? 0.16 : -0.16, 6, 4); });
    [-0.15, 0.15].forEach(function (y) { ell(S, 'stripe', 0.014, 0.48, 0.17 + y * 0.4, 0.09, 1, 3.5, 0.6, 0, 0, 0, 6, 4); });
    S.sph('eyeA', 0.025, 0.58, 0.18, 0.08);
  }
  /* the Chalukya boar (varaha): a heavy body, the head down to the snout, a tusk, bristles along its back */
  function boar(S) {
    ell(S, 'boar', 0.3, 0, 0.02, 0, 1.35, 0.8, 0.35, 0, 0, 0, 10, 8);
    ell(S, 'boar', 0.2, 0.42, -0.02, 0, 1.25, 0.85, 0.45, 0, 0, -0.35, 10, 8);
    S.cyl('boar', 0.05, 0.065, 0.08, 0.64, -0.13, 0, 0, 0, PI / 2 + 0.35);
    S.cone('tusk', 0.028, 0.13, 0.58, -0.08, 0.06, 0, 0, -0.55);
    S.cone('boar', 0.06, 0.13, 0.34, 0.2, 0.03, 0, 0, 0.45);
    for (var i = 0; i < 6; i++) S.cone('boar', 0.04, 0.1, -0.28 + i * 0.1, 0.24 - Math.abs(i - 2) * 0.02, 0, 0, 0, 0.2);
    [[-0.26, 0.03], [-0.18, -0.03], [0.2, 0.03], [0.28, -0.03]].forEach(function (l) { S.limb('boar', [l[0], -0.08, l[1]], [l[0], -0.4, l[1]], 0.06, 0.045); });
    S.tube('boar', [[-0.38, 0.06, 0], [-0.47, 0.02, 0], [-0.46, -0.08, 0]], 0.025);
    S.sph('eyeA', 0.024, 0.46, 0.06, 0.09);
  }
  /* an emblem flat on a surface facing the player; at: the middle of the surface's front, s: its size, ry: the turn */
  function emblem(K, fn, s, at, ry) { into(K, fn, [s, s, s * 0.4], ry || 0, [at[0], at[1], at[2] + s * 0.4 * 0.06]); }

  /* ---------- crowns, turbans, helmets ---------- */
  /* Raja Raja Chola's kireedam: a tall gold crown rising in tiers to a point, gems on each tier, a big gem in front */
  function kireedam(K, y, r) {
    var b = y + r * 0.55, z = -r * 0.04;
    K.add('gold', new K.T.CylinderGeometry(r * 1.03, r * 1.05, r * 0.36, 20, 1, true).translate(0, b, z));
    var P = [[1.02, 0], [1.04, 0.12], [0.88, 0.2], [0.9, 0.46], [0.72, 0.56], [0.74, 0.84], [0.56, 0.94], [0.58, 1.22], [0.4, 1.32], [0.42, 1.6], [0.24, 1.7], [0.16, 2.1], [0.06, 2.55], [0, 2.7]];
    K.lathe('gold', P.map(function (p) { return [p[0] * r, p[1] * r]; }), b + r * 0.12).translate(0, 0, z);
    [[0.33, 0.9], [0.7, 0.73], [1.08, 0.57], [1.46, 0.41]].forEach(function (t, i) {
      [-0.7, 0, 0.7].forEach(function (a) { K.sph('gem', r * (i ? 0.08 : 0.1), Math.sin(a) * t[1] * r, b + r * 0.12 + t[0] * r, Math.cos(a) * t[1] * r + z); });
    });
    K.sph('gem', r * 0.15, 0, b + r * 0.02, r * 1.07 + z);
    [-1, 1].forEach(function (s) { K.cone('gold', r * 0.16, r * 0.6, s * r * 0.95, b + r * 0.45, z - r * 0.15, 0, 0, -s * 0.5); });
  }
  /* a Chalukya crown: a broad gold band with a row of pointed gold plates round the front, a gem on each, a silver-green cap */
  function plates(K, y, r, n, h) {
    var b = y + r * 0.6, z = -r * 0.04;
    K.add('gold', new K.T.CylinderGeometry(r * 1.04, r * 1.06, r * 0.42, 20, 1, true).translate(0, b, z));
    K.tor('gold', r * 1.06, r * 0.05, 0, b - r * 0.2, z, PI / 2);
    ell(K, 'silver', r * 0.95, 0, b + r * 0.1, z, 1, 0.62, 1);
    for (var i = 0; i < n; i++) {
      var a = (i - (n - 1) / 2) * 0.58, hh = h * (1 - Math.abs(i - (n - 1) / 2) * 0.09), w = r * 0.26;
      into(K, function (S) {
        slab(S, 'gold', [[-w, 0], [w, 0], [w * 0.95, hh * 0.45], [0, hh], [-w * 0.95, hh * 0.45]], 0.012);
        S.sph('gem', r * 0.08, 0, hh * 0.32, 0.008);
      }, 1, a, [Math.sin(a) * r * 1.06, b + r * 0.12, Math.cos(a) * r * 1.06 + z]);
    }
  }
  /* a Chola warrior's turban: a tall cloth wound in turns, a top knot, a gold band and a gold jewel in front */
  function cholaTurban(K, key, y, r) {
    ell(K, key, r * 1.04, 0, y + r * 0.6, -r * 0.03, 1.02, 0.7, 1.02);
    [[0.98, 0.22, 0.19], [0.9, 0.5, 0.18], [0.76, 0.76, 0.16]].forEach(function (t) { K.tor(key, r * t[0], r * t[2], 0, y + r * t[1], -r * 0.03, PI / 2 + 0.1); });
    K.sph(key, r * 0.42, 0, y + r * 1.0, -r * 0.08);
    K.tor('gold', r * 1.0, r * 0.045, 0, y + r * 0.1, -r * 0.03, PI / 2 + 0.1);
    K.sph('gold', r * 0.14, 0, y + r * 0.42, r * 0.98);
  }
  /* a minister's turban: broad and flat, wound in turns, a gold band and a gold jewel in front */
  function ministerTurban(K, key, y, r) {
    ell(K, key, r * 1.25, 0, y + r * 0.55, -r * 0.02, 1, 0.55, 1);
    K.tor(key, r * 1.12, r * 0.16, 0, y + r * 0.35, -r * 0.02, PI / 2);
    K.tor(key, r * 1.05, r * 0.15, 0, y + r * 0.62, -r * 0.02, PI / 2 - 0.15);
    K.tor('gold', r * 1.14, r * 0.04, 0, y + r * 0.22, -r * 0.02, PI / 2);
    K.sph('gold', r * 0.14, 0, y + r * 0.55, r * 1.24); K.cone('gold', r * 0.06, r * 0.4, 0, y + r * 0.85, r * 1.15, -0.3);
  }
  /* a Chalukya helmet: pointed, of silver-green steel, a gold rim, a spike on top, a mail curtain at the back and sides */
  function helmet(K, y, r) {
    K.lathe('helmet', [[r * 1.08, 0], [r * 1.1, r * 0.25], [r * 0.92, r * 0.7], [r * 0.55, r * 1.05], [r * 0.2, r * 1.35], [r * 0.06, r * 1.55], [0, r * 1.6]], y + r * 0.05);
    K.tor('gold', r * 1.08, r * 0.06, 0, y + r * 0.08, 0, PI / 2);
    K.cone('helmet', r * 0.07, r * 0.4, 0, y + r * 1.75, 0);
    K.add('helmet', new K.T.CylinderGeometry(r * 1.08, r * 1.2, r * 0.75, 16, 1, true, PI / 2 + 0.7, 2 * PI - 1.4).translate(0, y - r * 0.3, 0));
  }

  /* ---------- people ---------- */
  /* a soldier: bare legs below a short veshti or tunic skirt, a bare chest or a tunic, two bent arms; o: low, top, skin,
     sleeve (part keys), hem; arms: two arms, each { e, h } (elbow and hand), the first on the figure's right (-x).
     Returns the two hand points. */
  function soldier(K, o) {
    [-1, 1].forEach(function (s) {
      K.limb(o.skin, [s * 0.072, 0.3, 0], [s * 0.075, 0.05, 0.02], 0.052, 0.038);
      ell(K, o.skin, 0.04, s * 0.075, 0.022, 0.058, 0.95, 0.55, 1.6);
    });
    K.lathe(o.low, [[0, 0.22], [0.178, 0.22], [0.19, 0.24], [0.18, 0.32], [0.166, 0.44], [0, 0.44]], 0);
    if (o.hem) K.tor(o.hem, 0.188, 0.011, 0, 0.235, 0, PI / 2);
    K.lathe(o.top, CHEST.map(function (p) { return [p[0], p[1] < 0.42 ? 0.42 : p[1]]; }), 0);
    K.tor('gold', 0.168, 0.018, 0, 0.44, 0, PI / 2);
    K.cyl(o.skin, 0.048, 0.054, 0.09, 0, 0.69, 0);
    var ends = [];
    [-1, 1].forEach(function (s, i) {
      var sh = [s * 0.17, 0.6, 0], a = o.arms[i];
      K.sph(o.sleeve || o.top, 0.054, sh[0], sh[1], sh[2]);
      K.limb(o.sleeve || o.skin, sh, a.e, 0.046, 0.042); K.sph(o.skin, 0.042, a.e[0], a.e[1], a.e[2]);
      K.limb(o.skin, a.e, a.h, 0.041, 0.036); K.sph(o.skin, 0.04, a.h[0], a.h[1], a.h[2]);
      ring(K, 'gold', 0.039, 0.009, lerp(a.e, a.h, 0.78), sub(a.h, a.e));
      ends.push(a.h);
    });
    return ends;
  }
  /* armlets on the upper arms (the kit's body: shoulders at x = +-0.17, y = 0.6) */
  function armlets(K, hands) { hands.forEach(function (h, i) { var sh = [i ? 0.17 : -0.17, 0.6, 0]; ring(K, 'gold', 0.05, 0.011, lerp(sh, h, 0.32), sub(h, sh)); }); }
  /* a round shield facing the player, a gold rim and the tiger on it */
  function tigerShield(K, at, R) {
    K.cyl('shield', R, R, 0.026, at[0], at[1], at[2], PI / 2);
    K.tor('gold', R * 0.97, 0.011, at[0], at[1], at[2] + 0.013);
    emblem(K, tiger, R * 1.12, [at[0], at[1] - R * 0.05, at[2] + 0.013]);
  }
  /* a flag on a pole, facing the player, with an emblem on it; at: the top of the pole; the flag flies to +x */
  function flag(K, fn, at, w, h, flagKey) {
    K.box(flagKey, w, h, 0.012, at[0] + w / 2 + 0.005, at[1] - h / 2 - 0.01, at[2]);
    emblem(K, fn, Math.min(w / 1.6, h / 1.05), [at[0] + w / 2 + 0.005, at[1] - h / 2 - 0.01, at[2] + 0.006]);
    K.sph('gold', 0.022, at[0], at[1] + 0.01, at[2]);
  }
  /* a man seen small, as a rider: the kit's body and a face; o: low, top, skin, arms, hat (a function of K, y, r) */
  function riderOf(o) {
    return function (S) {
      var e = body(S, { low: o.low, top: o.top, skin: 'skin', arms: o.arms });
      head(S, { y: 0.86, r: 0.17, skin: 'skin', brows: 'calm', mustache: 1, earrings: false, hair: o.hair });
      o.hat(S, 0.86, 0.17);
      return e;
    };
  }

  /* ---------- animals: built side on, head to +x ---------- */
  /* the war elephant: grey, with the two domes of its forehead, small ears, tusks, a trunk curled at the tip; a red cloth
     over its back with gold edges, a saffron band and a gold fringe; a gold plate on its forehead */
  function elephant(S) {
    var T = S.T;
    ell(S, 'hide', 0.25, -0.12, 0.5, 0, 1.3, 1.0, 0.95);
    [[-0.3, 0.12], [-0.3, -0.12], [0.05, 0.12], [0.05, -0.12]].forEach(function (l) {
      S.limb('hide', [l[0], 0.45, l[1]], [l[0], 0.03, l[1]], 0.078, 0.07);
      S.cyl('hide', 0.074, 0.08, 0.04, l[0], 0.02, l[1]);
    });
    ell(S, 'hide', 0.17, 0.2, 0.6, 0, 1.0, 1.1, 0.95);
    [-1, 1].forEach(function (s) {
      ell(S, 'hide', 0.075, 0.24, 0.715, s * 0.055);
      ell(S, 'hide2', 0.13, 0.12, 0.6, s * 0.15, 0.55, 1.15, 0.22, 0, s * 0.4, 0);
      S.sph('eyeA', 0.016, 0.31, 0.65, s * 0.115);
      taper(S, 'tusk', path(S, [[0.3, 0.5, s * 0.07], [0.4, 0.43, s * 0.085], [0.49, 0.44, s * 0.09], [0.55, 0.5, s * 0.09]]), function (u) { return 0.022 - 0.016 * u; }, 10, 6);
    });
    taper(S, 'hide', path(S, [[0.33, 0.58, 0], [0.42, 0.46, 0], [0.44, 0.3, 0], [0.42, 0.18, 0], [0.47, 0.13, 0]]), function (u) { return 0.065 - 0.035 * u; }, 20, 8);
    S.tube('hide', [[-0.44, 0.6, 0], [-0.48, 0.45, 0], [-0.47, 0.3, 0]], 0.012);
    ell(S, 'hide2', 0.025, -0.47, 0.28, 0, 1, 1.6, 1, 0, 0, 0, 8, 6);
    // the cloth: an arc over the back, down both sides
    var R = 0.262, A0 = -0.43, AL = 4.0, L = 0.32, cx = -0.12;
    var cl = new T.CylinderGeometry(R, R, L, 20, 1, true, A0, AL); cl.rotateZ(PI / 2); cl.scale(1, 1, 0.93); cl.translate(cx, 0.5, 0); both(S, 'cloth', cl);
    [[A0, A0 + 0.34], [A0 + AL - 0.34, A0 + AL]].forEach(function (a) {
      var g = new T.CylinderGeometry(R + 0.004, R + 0.004, L - 0.04, 6, 1, true, a[0], a[1] - a[0]); g.rotateZ(PI / 2); g.scale(1, 1, 0.93); g.translate(cx, 0.5, 0); S.add('cloth2', g);
    });
    var edge = function (x) { var p = []; for (var i = 0; i <= 12; i++) { var a = A0 + AL * i / 12; p.push([x, 0.5 + R * Math.sin(a) * 1.0, R * Math.cos(a) * 0.93]); } S.tube('gold', p, 0.008); };
    edge(cx - L / 2); edge(cx + L / 2);
    [-1, 1].forEach(function (s) {
      var yb = 0.5 + R * Math.sin(A0), zb = s * R * Math.cos(A0) * 0.93;
      S.limb('gold', [cx - L / 2, yb, zb], [cx + L / 2, yb, zb], 0.008, 0.008);
      for (var i = 0; i < 6; i++) ell(S, 'gold', 0.012, cx - L / 2 + 0.03 + i * (L - 0.06) / 5, yb - 0.018, zb, 1, 1.3, 1, 0, 0, 0, 8, 6);
      ell(S, 'gold', 0.03, cx, 0.5 + R * Math.sin(A0 + 0.6), s * R * Math.cos(A0 + 0.6) * 0.95, 1, 1, 0.4, 0, 0, 0, 10, 8);
    });
    // the forehead plate (nettipattam), gold with gold bosses
    ell(S, 'plate', 0.1, 0.35, 0.65, 0, 0.2, 1.55, 0.72, 0, 0, -0.4);
    [0.72, 0.65, 0.58].forEach(function (y, i) { ell(S, 'gold', 0.017, 0.36 + i * 0.026 + 0.01, y, 0, 1, 1, 1, 0, 0, 0, 8, 6); });
  }
  /* the Chalukya horse: dark bay, the near foreleg raised, a teal saddle cloth with silver-green edges, a bridle */
  function horse(S) {
    ell(S, 'horse', 0.2, -0.02, 0.55, 0, 1.5, 0.9, 0.75);
    [[-0.22, 0.07], [-0.22, -0.07], [0.17, -0.07]].forEach(function (l) { S.limb('horse', [l[0], 0.5, l[1]], [l[0], 0.04, l[1]], 0.036, 0.028); S.cyl('hoof', 0.03, 0.034, 0.04, l[0], 0.02, l[1]); });
    S.limb('horse', [0.17, 0.5, 0.07], [0.27, 0.35, 0.07], 0.036, 0.03); S.limb('horse', [0.27, 0.35, 0.07], [0.25, 0.21, 0.07], 0.03, 0.028);
    S.cyl('hoof', 0.03, 0.034, 0.04, 0.245, 0.19, 0.07, 0, 0, 0.3);
    S.limb('horse', [0.18, 0.6, 0], [0.31, 0.84, 0], 0.085, 0.06);
    ell(S, 'horse', 0.09, 0.39, 0.84, 0, 1.7, 0.85, 0.8, 0, 0, -0.6);
    [-1, 1].forEach(function (s) { S.cone('horse', 0.022, 0.07, 0.31, 0.95, s * 0.035, 0, 0, -0.3); S.sph('eyeA', 0.017, 0.37, 0.89, s * 0.062); });
    S.tube('mane', [[0.15, 0.66, 0], [0.22, 0.8, 0], [0.28, 0.93, 0]], 0.03);
    S.tube('mane', [[-0.3, 0.58, 0], [-0.38, 0.45, 0.01], [-0.39, 0.3, 0.02]], 0.03);
    S.box('saddle', 0.28, 0.05, 0.31, -0.04, 0.71, 0); S.box('silver', 0.3, 0.015, 0.33, -0.04, 0.69, 0);
    [-1, 1].forEach(function (s) { S.box('saddle', 0.26, 0.14, 0.012, -0.04, 0.62, s * 0.158); S.box('silver', 0.26, 0.014, 0.014, -0.04, 0.548, s * 0.159); });
    S.tor('silver', 0.075, 0.01, 0.41, 0.82, 0, 0, PI / 2, -0.6);
  }

  /* ---------- characters ---------- */
  var C = {
    /* King Raja Raja Chola: a tall gold kireedam, gold necklaces, armlets and bangles on a bare chest, a sacred thread, a
       saffron silk veshti with a red border and pleats, a red sash at the waist and round his shoulders, a sword raised */
    rajaraja: function (K) {
      var e = body(K, { low: 'veshti', top: 'skin', skin: 'skin', thread: 1, scarf: 'sash', arms: [[0.3, -0.35], [0.45, 0.45]] });
      K.tor('border', 0.246, 0.012, 0, 0.065, 0, PI / 2);
      K.box('border', 0.045, 0.34, 0.012, 0.03, 0.22, 0.212, -0.2, 0, 0);
      K.tor('sash', 0.176, 0.022, 0, 0.43, 0, PI / 2);
      [0.02, 0.06].forEach(function (x, i) { K.box('sash', 0.035, 0.16, 0.014, 0.08 + x, 0.34, 0.185 - i * 0.01, -0.15, 0, 0.12 - i * 0.2); });
      strand(K, 'gold', 0.1, 0.64, 0.55, 0.01); strand(K, 'gold', 0.13, 0.615, 0.49, 0.012);
      K.sph('gem', 0.022, 0, 0.475, 0.19);
      armlets(K, e);
      var y = 0.86, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, tilak: 1 });
      kireedam(K, y, r);
      k.sword(K, e[1]);
    },
    /* Queen Kundavai: a red silk saree with a gold border and its pallu, a saffron blouse, a gold forehead chain, her hair
       in a bun ringed with jasmine and a string of jasmine down her back; she holds a tall brass standing lamp (kuthu
       vilakku) at her side, lit at five wicks */
    kundavai: function (K) {
      var lx = -0.29, lz = 0.13;
      body(K, { low: 'saree', top: 'blouse', skin: 'skin', pallu: 1, arms: [{ e: [-0.255, 0.47, 0.035], h: [lx, 0.47, lz] }, [0.12, 0.28]] });
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', tilak: 1 });
      // the forehead chain (nethi chutti), the bun and the jasmine
      K.tube('gold', [[0, y + r * 1.02, r * 0.1], [0, y + r * 0.92, r * 0.5], [0, y + r * 0.62, r * 0.86]], 0.006);
      K.sph('gem', r * 0.09, 0, y + r * 0.52, r * 0.95);
      var bz = -r * 0.98, by = y + r * 0.05;
      K.sph('hair', r * 0.46, 0, by, bz);
      for (var i = 0; i < 16; i++) { var a = i / 16 * PI * 2; ell(K, 'jasmine', 0.015, Math.cos(a) * r * 0.5, by + Math.sin(a) * r * 0.5, bz - r * 0.12, 1, 1, 1.3, 0, 0, 0, 8, 6); }
      for (var q = 0; q < 8; q++) { var f = 0.35 + q * 0.16; ell(K, 'jasmine', 0.014, Math.sin(f) * r * 1.06, by + r * 0.3 - q * 0.012, -Math.cos(f) * r * 1.06, 1, 1, 1, 0, 0, 0, 8, 6); }
      for (var j = 1; j <= 6; j++) ell(K, 'jasmine', 0.014, 0.004 * (j % 2), by - r * 0.45 - j * 0.035, bz - r * 0.05 + j * 0.012, 1, 1.25, 1, 0, 0, 0, 8, 6);
      // the lamp: a domed foot, a slim stem with knobs, a bowl with five spouts, each lit, and a finial
      K.lathe('brass', [[0, 0], [0.09, 0], [0.095, 0.014], [0.075, 0.035], [0.04, 0.065], [0.022, 0.1], [0.013, 0.13], [0, 0.13]], 0).translate(lx, 0, lz);
      K.cyl('brass', 0.012, 0.013, 0.46, lx, 0.35, lz);
      [0.22, 0.4, 0.52].forEach(function (yy) { K.sph('brass', 0.022, lx, yy, lz, 1, 0.7, 1); });
      K.lathe('brass', [[0.012, 0], [0.05, 0.008], [0.072, 0.028], [0.075, 0.042], [0.064, 0.04], [0.012, 0.03]], 0.57).translate(lx, 0, lz);
      for (var w = 0; w < 5; w++) {
        var b = w / 5 * PI * 2 + 0.3, sx = Math.cos(b), sz = Math.sin(b);
        K.cone('brass', 0.012, 0.04, lx + sx * 0.08, 0.605, lz + sz * 0.08, PI / 2 - 0.5, PI / 2 - b, 0);
        ell(K, 'lampF', 0.013, lx + sx * 0.095, 0.632, lz + sz * 0.095, 1, 2.1, 1, 0, 0, 0, 8, 6);
        ell(K, 'lampC', 0.007, lx + sx * 0.097, 0.626, lz + sz * 0.097, 1, 1.6, 1, 0, 0, 0, 6, 4);
      }
      K.cyl('brass', 0.009, 0.011, 0.14, lx, 0.67, lz);
      K.lathe('brass', [[0, 0], [0.028, 0.004], [0.032, 0.02], [0.018, 0.045], [0.007, 0.07], [0.012, 0.085], [0, 0.11]], 0.735).translate(lx, 0, lz);
    },
    /* Rook, the Thanjavur temple: the vimana, the shrine's main tower. A base with a red band, the shrine walls with
       pilasters and a dark door, then a tall pyramid of square tiers, a round dome on a neck, and a gold finial (3D-D33) */
    vimana: function (K) {
      K.box('base', 0.58, 0.07, 0.58, 0, 0.035, 0);
      K.box('kaavi', 0.586, 0.024, 0.586, 0, 0.045, 0);
      K.box('base', 0.5, 0.03, 0.5, 0, 0.085, 0);
      K.box('stone', 0.42, 0.26, 0.42, 0, 0.23, 0);
      K.box('stone2', 0.46, 0.03, 0.46, 0, 0.375, 0);
      [-0.17, -0.09, 0.09, 0.17].forEach(function (x) { K.box('stone2', 0.03, 0.26, 0.02, x, 0.23, 0.215); K.box('stone2', 0.02, 0.26, 0.03, 0.215, 0.23, x); K.box('stone2', 0.02, 0.26, 0.03, -0.215, 0.23, x); });
      K.box('door', 0.09, 0.15, 0.01, 0, 0.175, 0.213);
      // small gold pots (kalasam) on the four corners of the shrine's roof
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) { K.lathe('gold', [[0, 0], [0.018, 0.004], [0.022, 0.018], [0.012, 0.032], [0.004, 0.05], [0, 0.052]], 0.39).translate(c[0] * 0.205, 0, c[1] * 0.205); });
      K.box('stone2', 0.12, 0.02, 0.016, 0, 0.26, 0.214);
      var y = 0.39, n = 10, h = 0.05;
      for (var i = 0; i < n; i++) { var w = 0.4 - (0.4 - 0.14) * i / (n - 1); K.box(i % 2 ? 'stone2' : 'stone', w, h, w, 0, y + h * (i + 0.5), 0); }
      var top = y + n * h;
      K.cyl('stone2', 0.065, 0.07, 0.035, 0, top + 0.0175, 0);
      K.lathe('dome', [[0.07, 0], [0.13, 0.004], [0.142, 0.03], [0.137, 0.06], [0.11, 0.1], [0.064, 0.13], [0, 0.145]], top + 0.035);
      K.lathe('gold', [[0.03, 0], [0.04, 0.02], [0.03, 0.05], [0.012, 0.07], [0.015, 0.09], [0.004, 0.12], [0, 0.125]], top + 0.175);
    },
    /* Bishop, the Royal scholar: a white veshti with a red border, a white shoulder cloth across his bare chest, a sacred
       thread, three lines of sacred ash on his forehead with a red dot, his hair tied in a knot; he holds a palm-leaf
       manuscript between wooden covers */
    scholar: function (K) {
      body(K, { low: 'veshti', top: 'skin', skin: 'skin', thread: 1, arms: [{ e: [-0.2, 0.44, 0.08], h: [-0.1, 0.5, 0.2] }, { e: [0.2, 0.44, 0.08], h: [0.1, 0.5, 0.2] }] });
      K.tor('border', 0.246, 0.012, 0, 0.065, 0, PI / 2);
      K.box('border', 0.04, 0.34, 0.012, 0.03, 0.22, 0.212, -0.2, 0, 0);
      band(K, 'shawl', 1, 0.028);
      K.box('shawl', 0.07, 0.28, 0.02, 0.15, 0.5, -0.12, 0.15, 0, 0.1);
      var y = 0.86, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm' });
      K.sph('hair', r * 0.36, 0, y + r * 0.72, -r * 0.72);
      [0.42, 0.53, 0.64].forEach(function (u) { var dy = u * r, R = Math.sqrt(r * r - dy * dy) + 0.003, A = 0.95; K.tor('ash', R, 0.0045, 0, y + dy, 0, PI / 2, A / 2 - PI / 2, 0, A); });
      K.sph('kumkum', 0.011, 0, y + r * 0.53, Math.sqrt(r * r - Math.pow(r * 0.53, 2)) + 0.008);
      // the manuscript: a stack of palm leaves between two wooden covers, tied with a cord
      K.box('leaf', 0.26, 0.032, 0.052, 0, 0.53, 0.205);
      K.box('wood', 0.27, 0.008, 0.056, 0, 0.511, 0.205); K.box('wood', 0.27, 0.008, 0.056, 0, 0.549, 0.205);
      K.tor('cord', 0.03, 0.004, -0.06, 0.53, 0.205, 0, PI / 2, 0); K.tor('cord', 0.03, 0.004, 0.06, 0.53, 0.205, 0, PI / 2, 0);
    },
    /* Knight, the War elephant: the elephant turned to the player, a mahout in a red turban on its neck holding up the
       red tiger flag (3D-D34) */
    gajam: function (K) {
      var ry = -0.5;
      into(K, elephant, 1, ry, [0, 0, 0]);
      var seat = tf([0.06, 0, 0], 1, ry, [0, 0.544, 0]), s = 0.42, rr = 0.3;
      var e = into(K, riderOf({ low: 'veshti', top: 'skin', hat: function (S, y, r) { cholaTurban(S, 'turban', y, r); }, arms: [{ e: [-0.23, 0.48, 0.08], h: [-0.24, 0.58, 0.16] }, { e: [0.22, 0.46, 0.1], h: [0.12, 0.5, 0.22] }] }), s, rr, seat);
      var h = tf(e[0], s, rr, seat);
      K.limb('pole', [h[0], h[1] - 0.12, h[2]], [h[0], 1.23, h[2]], 0.009, 0.009);
      flag(K, tiger, [h[0], 1.23, h[2]], 0.25, 0.16, 'flag');
    },
    /* Pawn, a Chola soldier: a tall red turban, a saffron sash across his bare chest, a short saffron veshti with a red
       border, bare legs, a round red shield with the tiger on it, a spear */
    cholaVeeran: function (K) {
      var e = soldier(K, { low: 'veshti', top: 'skin', skin: 'skin', hem: 'border',
        arms: [{ e: [-0.235, 0.45, 0.07], h: [-0.245, 0.52, 0.13] }, { e: [0.235, 0.45, 0.06], h: [0.235, 0.43, 0.1] }] });
      band(K, 'sash', 1, 0.02);
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, hair: false });
      cholaTurban(K, 'turban', y, r);
      tigerShield(K, [0.25, 0.43, 0.14], 0.15);
      var h = e[0];
      K.limb('wood', [h[0], 0.06, h[2]], [h[0], 0.95, h[2]], 0.011, 0.011);
      K.cone('steel', 0.024, 0.1, h[0], 1.0, h[2]); K.tor('gold', 0.014, 0.005, h[0], 0.95, h[2], PI / 2);
    },

    /* ---------- the Chalukyas ---------- */
    /* King, the Chalukya king: a broad gold crown of plates, teal silk with a silver-green scarf, gold jewellery, a sword,
       and the banner with the gold boar held up on a tall pole */
    chalukyaRaja: function (K) {
      var e = body(K, { low: 'silk', top: 'silk', skin: 'skin', scarf: 'silver', arms: [[0.3, -0.35], { e: [0.25, 0.45, 0.07], h: [0.28, 0.52, 0.13] }] });
      K.tor('silver', 0.246, 0.012, 0, 0.065, 0, PI / 2);
      K.box('silver', 0.04, 0.34, 0.012, 0.03, 0.22, 0.212, -0.2, 0, 0);
      strand(K, 'gold', 0.11, 0.63, 0.52, 0.011);
      var y = 0.86, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1 });
      plates(K, y, r, 5, 0.11);
      k.sword(K, e[0]);
      var h = e[1], top = 1.36;
      K.limb('pole', [h[0], 0.02, h[2]], [h[0], top, h[2]], 0.011, 0.011);
      K.box('silver', 0.26, 0.016, 0.016, h[0] + 0.12, top - 0.02, h[2]);
      var bw = 0.22, bh = 0.3, bx = h[0] + 0.12, byc = top - 0.03 - bh / 2;
      slab(K, 'banner', [[-bw / 2, bh / 2], [bw / 2, bh / 2], [bw / 2, -bh / 2], [bw / 4, -bh / 2 + 0.05], [0, -bh / 2], [-bw / 4, -bh / 2 + 0.05], [-bw / 2, -bh / 2]], 0.012).translate(bx, byc, h[2]);
      emblem(K, boar, 0.13, [bx, byc + 0.03, h[2] + 0.006]);
      K.sph('gold', 0.024, h[0], top + 0.02, h[2]);
    },
    /* Queen, the Chalukya queen: a teal silk saree with a silver-green border, a silver-green blouse, a large necklace of
       three gold strands set with emeralds and a pendant, a crown of gold plates, her hair in a long braid */
    chalukyaRani: function (K) {
      body(K, { low: 'saree', top: 'blouse', skin: 'skin', pallu: 1, arms: [[0.15, -0.3], [0.15, 0.3]] });
      K.tor('silver', 0.246, 0.012, 0, 0.065, 0, PI / 2);
      strand(K, 'gold', 0.09, 0.655, 0.57, 0.009);
      strand(K, 'gold', 0.12, 0.63, 0.52, 0.011);
      var p = strand(K, 'gold', 0.15, 0.6, 0.47, 0.012);
      [1, 3, 5, 6, 7, 9, 11].forEach(function (i) { var q = p[i]; K.sph('gem', i === 6 ? 0.02 : 0.014, q[0], q[1] - 0.014, q[2] + 0.008); });
      ell(K, 'gold', 0.03, 0, 0.415, 0.175, 0.8, 1.2, 0.4); K.sph('gem', 0.018, 0, 0.415, 0.19);
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm' });
      for (var i = 0; i < 6; i++) ell(K, 'hair', 0.05 - i * 0.004, 0, y - 0.05 - i * 0.07, -r * 0.95 - i * 0.012, 1, 1.25, 0.9);
      plates(K, y, r, 3, 0.09);
    },
    /* Rook, the Kalyani fort: stone walls with merlons, four round bastions with silver-green bands, an arched dark gate
       with silver-green bands under a gatehouse, a teal flag with the gold boar */
    kalyani: function (K) {
      var T = K.T, fz = 0.12, bz = -0.16, X = 0.22, H = 0.32, i;
      K.box('wall', 2 * X, H, 0.08, 0, H / 2, fz); K.box('wall', 2 * X, H, 0.08, 0, H / 2, bz);
      [-1, 1].forEach(function (s) { K.box('wall', 0.08, H, fz - bz, s * X, H / 2, (fz + bz) / 2); });
      for (i = 0; i < 5; i++) { var x = -0.16 + i * 0.08; if (i !== 2) K.box('wall', 0.045, 0.045, 0.085, x, H + 0.022, fz); K.box('wall', 0.045, 0.045, 0.085, x, H + 0.022, bz); }
      [-1, 1].forEach(function (s) { [-0.04, 0.04].forEach(function (z) { K.box('wall', 0.085, 0.045, 0.045, s * X, H + 0.022, (fz + bz) / 2 + z); }); });
      [[-X, fz], [X, fz], [-X, bz], [X, bz]].forEach(function (p) {
        K.add('bastion', new T.CylinderGeometry(0.085, 0.095, 0.48, 16, 12).translate(p[0], 0.24, p[1]));
        K.tor('silver', 0.09, 0.008, p[0], 0.4, p[1], PI / 2);
        for (var j = 0; j < 6; j++) { var a = j / 6 * PI * 2; K.box('bastion', 0.035, 0.04, 0.035, p[0] + Math.cos(a) * 0.065, 0.5, p[1] + Math.sin(a) * 0.065, 0, -a, 0); }
      });
      K.box('door', 0.11, 0.15, 0.012, 0, 0.075, fz + 0.045);
      K.cyl('door', 0.055, 0.055, 0.012, 0, 0.15, fz + 0.045, PI / 2);
      [0.05, 0.11].forEach(function (yy) { K.box('silver', 0.112, 0.008, 0.006, 0, yy, fz + 0.053); });
      K.tor('wall', 0.064, 0.012, 0, 0.15, fz + 0.042, 0, 0, 0, PI);
      K.box('wall', 0.2, 0.1, 0.12, 0, H + 0.05, fz);
      K.limb('silver', [0, H + 0.1, fz], [0, 1.02, fz], 0.008, 0.008);
      flag(K, boar, [0, 1.02, fz], 0.22, 0.14, 'flag');
    },
    /* Bishop, the Minister: a broad pale turban with a gold band and jewel, a long teal robe with a silver-green scarf;
       he holds a scroll, partly unrolled, and a writing stylus */
    minister: function (K) {
      body(K, { low: 'robe', top: 'robe', skin: 'skin', scarf: 'silver', arms: [{ e: [-0.2, 0.45, 0.08], h: [-0.08, 0.53, 0.2] }, { e: [0.2, 0.44, 0.08], h: [0.1, 0.49, 0.2] }] });
      K.tor('silver', 0.246, 0.012, 0, 0.065, 0, PI / 2);
      var y = 0.86, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, hair: false });
      ministerTurban(K, 'turban', y, r);
      // the scroll in his left hand: a roll, the sheet hanging down in front, gold knobs
      K.cyl('scroll', 0.022, 0.022, 0.17, 0.1, 0.5, 0.215, 0, 0, PI / 2);
      K.box('scroll', 0.15, 0.13, 0.004, 0.1, 0.43, 0.236, 0.1, 0, 0);
      [-1, 1].forEach(function (s) { K.sph('gold', 0.016, 0.1 + s * 0.092, 0.5, 0.215); });
      // the stylus in his right hand, its point to the sheet
      K.limb('stylus', [-0.09, 0.47, 0.2], [-0.06, 0.6, 0.225], 0.005, 0.0045);
      K.cone('stylus', 0.005, 0.02, -0.096, 0.455, 0.197, PI);
    },
    /* Knight, the Cavalry: the dark horse turned to the player, a Chalukya horseman in a teal tunic and a pointed
       silver-green helmet, a long lance with a teal pennant held upright (3D-D34) */
    ashva: function (K) {
      var ry = -0.5;
      into(K, horse, 1, ry, [0.02, 0, 0]);
      var seat = tf([-0.04, 0, 0], 1, ry, [0.02, 0.547, 0]), s = 0.46, rr = 0.3;
      var e = into(K, riderOf({ low: 'tunic', top: 'tunic', hair: false, hat: helmet, arms: [{ e: [-0.23, 0.47, 0.08], h: [-0.24, 0.56, 0.15] }, { e: [0.22, 0.46, 0.1], h: [0.12, 0.5, 0.22] }] }), s, rr, seat);
      var h = tf(e[0], s, rr, seat), top = 1.42;
      K.limb('lance', [h[0], h[1] - 0.32, h[2]], [h[0], top, h[2]], 0.01, 0.009);
      K.cone('steel', 0.022, 0.1, h[0], top + 0.05, h[2]); K.tor('silver', 0.013, 0.005, h[0], top, h[2], PI / 2);
      slab(K, 'pennant', [[0, 0], [0.16, -0.03], [0.1, -0.06], [0.16, -0.09], [0, -0.12]], 0.008).translate(h[0] + 0.008, top - 0.04, h[2]);
    },
    /* Pawn, a Chalukya soldier: a pointed silver-green helmet, a teal tunic and sleeves, bare legs, a tall teal shield with
       a silver-green rim and the gold boar, a sword raised */
    chalukyaVeeran: function (K) {
      var e = soldier(K, { low: 'tunic', top: 'tunic', sleeve: 'tunic', skin: 'skin', hem: 'silver',
        arms: [{ e: [-0.235, 0.45, 0.07], h: [-0.245, 0.52, 0.13] }, { e: [0.235, 0.45, 0.06], h: [0.235, 0.43, 0.1] }] });
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, hair: false });
      helmet(K, y, r);
      var sx = 0.25, sy = 0.42, sz = 0.14, w = 0.085, hh = 0.17, pts = [];
      for (var i = 0; i <= 6; i++) { var a = PI - i / 6 * PI; pts.push([w * Math.cos(a), hh - w + w * Math.sin(a)]); }
      for (i = 0; i <= 6; i++) { var b = -i / 6 * PI; pts.push([w * Math.cos(b), -hh + w * 0.6 + w * 0.6 * Math.sin(b)]); }
      slab(K, 'shield', pts, 0.022).translate(sx, sy, sz);
      var rim = pts.concat([pts[0]]).map(function (p) { return [sx + p[0] * 1.01, sy + p[1] * 1.01, sz + 0.012]; });
      for (i = 1; i < rim.length; i++) K.limb('silver', rim[i - 1], rim[i], 0.006, 0.006);
      emblem(K, boar, 0.12, [sx, sy + 0.01, sz + 0.011]);
      k.sword(K, e[0]);
    }
  };

  /* the colours: the set's palettes in themes.js (pw: saffron #f4b86b and #e0571b, deep brown #4d1d04; pb: teal #1f6d66,
     dark teal #17363b and #07181b, pale teal #bfe9e3) with Chola red and gold, and Chalukya silver-green */
  var SAF = '#e8892a', RED = '#b3262d', MAR = '#a51f2b', TEAL = '#1f6d66', TEALD = '#17363b', SIL = '#a9c4b6', EMER = '#1f9d6a', HAIR = '#1a120e';
  var CAST = {
    w: {
      k: ['rajaraja', { skin: '#a86f48', veshti: SAF, border: RED, sash: RED, hair: HAIR }],
      q: ['kundavai', { skin: '#b47a52', saree: MAR, blouse: SAF, hair: HAIR, jasmine: '#fbf8ee', brass: '#c9a23a', lampF: '#ffc21f', lampC: '#fff4c0' }],
      r: ['vimana', { base: '#efe7d6', kaavi: RED, stone: '#cfae7e', stone2: '#b8946a', dome: '#c7a578', door: '#24180f' }],
      b: ['scholar', { skin: '#9c6643', veshti: '#f4f0e4', border: RED, shawl: '#f7f3ea', hair: HAIR, ash: '#ecebe6', kumkum: '#c41e3a', leaf: '#d8c08a', cord: RED }],
      n: ['gajam', { hide: '#8b8680', hide2: '#9a8c86', tusk: '#f3efe2', eyeA: '#120c08', cloth: RED, cloth2: SAF, plate: '#e2b54d', skin: '#8a5536', veshti: SAF, turban: RED, hair: HAIR, pole: '#7a4a24', flag: RED, tiger: '#e8801a', stripe: '#1a1210' }],
      p: ['cholaVeeran', { skin: '#8e5a3a', veshti: SAF, border: RED, sash: SAF, turban: RED, hair: HAIR, shield: RED, tiger: '#e8801a', stripe: '#1a1210', eyeA: '#120c08' }]
    },
    b: {
      k: ['chalukyaRaja', { skin: '#a5704b', silk: TEAL, silver: SIL, gem: EMER, hair: HAIR, pole: '#4a3424', banner: TEALD, boar: '#d9ae45', tusk: '#f3efe2', eyeA: '#120c08' }],
      q: ['chalukyaRani', { skin: '#b07a55', saree: TEAL, blouse: '#8fb3a5', silver: SIL, gem: EMER, hair: HAIR }],
      r: ['kalyani', { wall: '#7a7468', bastion: '#857e70', door: '#1d1712', silver: SIL, flag: TEALD, boar: '#d9ae45', tusk: '#f3efe2', eyeA: '#120c08' }],
      b: ['minister', { skin: '#9a6847', robe: TEAL, silver: SIL, turban: '#e3efe9', gem: EMER, hair: HAIR, scroll: '#efe6cc', stylus: SIL }],
      n: ['ashva', { horse: '#4a3022', mane: '#1c120c', hoof: '#2a2420', eyeA: '#120c08', saddle: TEAL, silver: SIL, skin: '#8c5a3c', tunic: TEAL, helmet: SIL, gem: EMER, hair: HAIR, lance: '#5a3d26', pennant: TEAL }],
      p: ['chalukyaVeeran', { skin: '#8c5a3c', tunic: TEAL, silver: SIL, helmet: SIL, shield: TEALD, boar: '#d9ae45', tusk: '#f3efe2', eyeA: '#120c08', hair: HAIR }]
    }
  };
  var MAT = { veshti: [0.45, 0.05], border: [0.4, 0.1], sash: [0.5, 0.05], saree: [0.45, 0.05], blouse: [0.5, 0.05], jasmine: [0.6, 0], brass: [0.3, 0.85], lampF: [0.3, 0],
    lampC: [0.3, 0], base: [0.85, 0], kaavi: [0.7, 0], stone: [0.85, 0.02], stone2: [0.85, 0.02], dome: [0.7, 0.05], door: [0.9, 0], shawl: [0.7, 0], ash: [0.9, 0],
    kumkum: [0.5, 0], leaf: [0.75, 0], cord: [0.6, 0], hide: [0.75, 0], hide2: [0.7, 0], tusk: [0.4, 0], eyeA: [0.3, 0], cloth: [0.55, 0.05], cloth2: [0.55, 0.05],
    plate: [0.25, 0.95], turban: [0.65, 0], pole: [0.6, 0.1], flag: [0.6, 0.02], tiger: [0.6, 0.05], stripe: [0.7, 0], shield: [0.5, 0.1], silk: [0.4, 0.1],
    silver: [0.35, 0.6], banner: [0.55, 0.05], boar: [0.3, 0.85], wall: [0.9, 0], bastion: [0.9, 0], robe: [0.5, 0.05], scroll: [0.7, 0], stylus: [0.3, 0.8],
    horse: [0.5, 0.02], mane: [0.7, 0], hoof: [0.6, 0], saddle: [0.55, 0.05], tunic: [0.6, 0.02], helmet: [0.35, 0.6], lance: [0.7, 0], pennant: [0.6, 0.02] };
  Rama3D.register('chola', { chars: C, cast: CAST, mat: MAT });
})();
