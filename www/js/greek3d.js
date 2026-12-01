/* ---------- Greek Myths 3D figures (slice G3D): the Olympians against the underworld and its monsters. Painted statues:
   skin tones and coloured robes, the Olympians in white, blue and gold, the underworld side in dark purple and bronze
   (3D-D12). Original designs built from simple shapes with the kit in ramayana3d.js. No model files. Each figure stands
   at y = 0, about 1 unit tall, facing +z. ---------- */
(function () {
  'use strict';
  if (!window.Rama3D || !Rama3D.register) return;
  var k = Rama3D.kit, head = k.head, Kit = k.Kit, PI = Math.PI;

  /* ---------- helpers ---------- */
  /* an ellipsoid, scaled, turned and moved */
  function ell(K, key, r, x, y, z, sx, sy, sz, rx, ry, rz) {
    var g = new K.T.SphereGeometry(r, 14, 10); g.scale(sx || 1, sy || 1, sz || 1);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return K.add(key, g);
  }
  function path(K, pts) { return new K.T.CatmullRomCurve3(pts.map(function (p) { return new K.T.Vector3(p[0], p[1], p[2]); })); }
  /* a tube along a curve whose radius changes along it (rf: a number, or a function of 0..1): snakes, wisps, horns, tails */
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
  var at = function (c, u) { var p = c.getPointAt(u); return [p.x, p.y, p.z]; };
  /* parts built by fn in their own kit, then turned (ry round y, then rz round z) and moved by off into K */
  function into(K, fn, ry, off, rx) {
    var S = new Kit(); S.T = K.T; fn(S);
    Object.keys(S.p).forEach(function (key) { S.p[key].forEach(function (g) { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(off[0], off[1], off[2]); K.add(key, g); }); });
  }
  /* a flat shape (points in x, y) given depth, centred on z = 0 */
  function slab(K, key, pts, depth, bevel) {
    var s = new K.T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    var g = new K.T.ExtrudeGeometry(s, bevel ? { depth: depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 } : { depth: depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2); return K.add(key, g);
  }
  /* the radius of a lathe profile at height y */
  function rAt(prof, y) { for (var i = 1; i < prof.length; i++) { var a = prof[i - 1], b = prof[i]; if (y >= a[1] && y <= b[1] && b[1] > a[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return prof[0][0]; }

  /* ---------- people: a painted statue in a long robe (chiton) or a short tunic ----------
     o: robe, top (torso), skin, hem, belt (part keys); short (a tunic to the knee, bare legs, greaves: o.greave);
     drape (a himation over one shoulder, o.side: which shoulder, -1 or 1); broad (a strong build); sleeve (the upper arm);
     arms: two arms, each { e, h } (elbow and hand). Returns the two hand points. */
  var ROBE = [[0.215, 0], [0.226, 0.022], [0.205, 0.14], [0.182, 0.3], [0.168, 0.44], [0, 0.44]];
  function person(K, o) {
    var R = o.broad || 1;
    if (o.short) {
      K.lathe(o.robe, [[0, 0.27], [0.19 * R, 0.27], [0.198 * R, 0.29], [0.18 * R, 0.38], [0.168 * R, 0.44], [0, 0.44]], 0);
      [-1, 1].forEach(function (s) {
        K.limb(o.skin, [s * 0.075 * R, 0.33, 0], [s * 0.08 * R, 0.04, 0.02], 0.052 * R, 0.04 * R);
        K.limb(o.greave || o.skin, [s * 0.08 * R, 0.22, 0.012], [s * 0.08 * R, 0.07, 0.02], 0.05 * R, 0.044 * R);
        ell(K, o.foot || o.skin, 0.042 * R, s * 0.08 * R, 0.022, 0.06, 0.95, 0.5, 1.55);
      });
    } else {
      K.lathe(o.robe, [[0, 0]].concat(ROBE), 0);
      // the folds: ridges down the front and sides of the robe
      [-0.62, -0.31, 0, 0.31, 0.62].forEach(function (a) {
        var t = rAt(ROBE, 0.4), b = rAt(ROBE, 0.03);
        K.limb(o.robe, [Math.sin(a) * t, 0.4, Math.cos(a) * t], [Math.sin(a * 1.1) * b, 0.025, Math.cos(a * 1.1) * b], 0.01, 0.018);
      });
      K.tor(o.hem, 0.224, 0.014, 0, 0.026, 0, PI / 2);
    }
    K.lathe(o.top || o.robe, [[0, 0.42], [0.165 * R, 0.42], [0.18 * R, 0.5], [0.172 * R, 0.58], [0.12 * R, 0.645], [0.06, 0.67], [0, 0.67]], 0);
    K.tor(o.belt, 0.17 * R, 0.017, 0, 0.44, 0, PI / 2);
    K.cyl(o.skin, 0.05, 0.056, 0.09, 0, 0.69, 0);
    // the himation: a band over one shoulder and under the other arm, and its end falling down the back
    if (o.drape) {
      var sd = o.side || -1;
      K.tor(o.drape, 0.192 * R, 0.034, 0, 0.53, 0, PI / 2, 0, sd * 0.72);
      ell(K, o.drape, 0.07, sd * 0.13 * R, 0.4, -0.13, 0.95, 3.0, 0.5, 0.12);
    }
    var shX = 0.17 * R, shY = 0.6, aR = R, ends = [];
    [-1, 1].forEach(function (s, i) {
      var sh = [s * shX, shY, 0], a = o.arms[i], el = a.e, hd = a.h;
      K.sph(o.sleeve || o.top || o.robe, 0.056 * aR, sh[0], sh[1], sh[2]);
      K.limb(o.sleeve || o.top || o.robe, sh, el, 0.048 * aR, 0.044 * aR);
      K.sph(o.skin, 0.042 * aR, el[0], el[1], el[2]);
      K.limb(o.skin, el, hd, 0.042 * aR, 0.037 * aR);
      K.sph(o.skin, 0.043 * aR, hd[0], hd[1], hd[2]);
      ends.push(hd);
    });
    return ends;
  }
  /* a full curly beard below the mouth, wrapping the jaw, and a moustache */
  function beard(K, y, r) {
    K.sph('beard', r * 0.56, 0, y - r * 0.86, r * 0.45, 1.05, 1.08, 0.75);
    [-1, 1].forEach(function (s) { K.sph('beard', r * 0.36, s * r * 0.55, y - r * 0.5, r * 0.32, 0.9, 1.25, 0.9); });
    [[-0.36, -1.18], [0, -1.32], [0.36, -1.18], [-0.2, -0.95], [0.2, -0.95]].forEach(function (p) { K.sph('beard', r * 0.17, p[0] * r, y + p[1] * r, r * 0.66); });
    [-1, 1].forEach(function (s) { ell(K, 'beard', r * 0.17, s * r * 0.16, y - r * 0.27, r * 0.88, 1.5, 0.5, 0.6, 0, 0, s * 0.35); });
  }
  /* curls round the back and sides of the head */
  function curls(K, key, y, r, low) {
    for (var i = 0; i < 11; i++) { var a = PI * 0.42 + i / 10 * PI * 1.16; K.sph(key, r * 0.24, Math.cos(a) * r * 0.98, y + r * 0.42, Math.sin(a) * r * 0.98 - r * 0.08); }
    for (i = 0; i < 9; i++) { a = PI * 0.5 + i / 8 * PI; K.sph(key, r * 0.26, Math.cos(a) * r * 1.0, y - (low || 0.1) * r, Math.sin(a) * r * 0.9 - r * 0.15); }
  }
  /* a wreath of leaves round the head (laurel for Apollo, gold for Zeus) */
  function wreath(K, key, y, r, n) {
    K.tor(key, r * 1.02, r * 0.05, 0, y + r * 0.38, -r * 0.05, PI / 2 - 0.2);
    for (var i = 0; i < n; i++) {
      var a = -PI * 0.92 + i / (n - 1) * PI * 1.84, x = Math.sin(a) * r * 1.03, z = Math.cos(a) * r * 1.03 - r * 0.05, yy = y + r * 0.38 + Math.cos(a) * r * 0.2;
      [-1, 1].forEach(function (s) { ell(K, key, r * 0.15, x + Math.cos(a) * s * r * 0.08, yy + r * 0.07, z - Math.sin(a) * s * r * 0.08, 0.45, 1, 0.3, 0, a, s * 0.7); });
    }
  }
  /* a spear: a long shaft from the ground or the hand, a leaf-shaped tip */
  function spear(K, x, y0, y1, z, lean) {
    var top = [x + (lean || 0), y1, z];
    K.limb('spear', [x, y0, z], top, 0.012, 0.011);
    ell(K, 'gold', 0.035, top[0], y1 + 0.06, z, 0.55, 2.1, 0.35);
    K.cyl('gold', 0.016, 0.016, 0.04, top[0], y1 + 0.005, z);
  }
  /* a round shield facing the player: the face, a gold rim, a band, a boss */
  function shield(K, c, R, ry, band) {
    into(K, function (S) {
      S.cyl('shield', R, R, 0.03, 0, 0, 0, PI / 2);
      S.tor('gold', R * 0.98, 0.014, 0, 0, 0.016);
      if (band) S.tor(band, R * 0.72, 0.022, 0, 0, 0.014);
      S.sph('gold', R * 0.22, 0, 0, 0.02, 1, 1, 0.55);
      for (var i = 0; i < 8; i++) { var a = i * PI / 4; S.sph('gold', R * 0.055, Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, 0.018); }
    }, ry || 0, c);
  }
  /* a helmet cap over the head (y, r: the head), and its crest from front to back */
  function helmet(K, y, r, o) {
    var cap = new K.T.SphereGeometry(r * 1.1, 20, 9, 0, PI * 2, 0, o.cap || PI * 0.42); cap.translate(0, y + (o.lift || 0), -r * 0.04); K.add('helmet', cap);
    K.tor('helmet', r * 1.06, r * 0.07, 0, y + (o.lift || 0) + r * 0.28, -r * 0.04, PI / 2);
    K.limb('gold', [0, y + r * 1.0, r * 0.35], [0, y + r * 1.0, -r * 0.5], r * 0.07, r * 0.07);
    ell(K, 'crest', r, 0, y + r * (o.cy || 1.38), -r * 0.12, o.cw || 0.28, o.ch || 0.62, o.cd || 1.12, -0.15);
  }
  /* small eyes, no catch light (the dogs, the horse, the bull) */
  function dots(K, key, x, y, z, r, ry) { [-1, 1].forEach(function (s) { K.sph(key, r, s * x, y, z + (ry ? -s * x * Math.tan(ry) : 0)); }); }

  /* ---------- the Olympians ---------- */
  var C = {
    /* King Zeus: bearded, a white robe with a blue himation, a gold oak wreath, the gold thunderbolt raised in his right hand */
    zeus: function (K) {
      var e = person(K, { robe: 'robe', skin: 'skin', hem: 'blue', belt: 'gold', drape: 'blue', side: -1,
        arms: [{ e: [-0.23, 0.44, 0.05], h: [-0.19, 0.32, 0.12] }, { e: [0.29, 0.76, 0.0], h: [0.28, 0.95, 0.05] }] });
      K.tor('blue', 0.205, 0.03, 0, 0.27, 0, PI / 2, 0, 0.3);
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'calm', earrings: false });
      curls(K, 'hair', y, r, 0.15); beard(K, y, r);
      wreath(K, 'gold', y, r, 9);
      // the thunderbolt: a zigzag of gold, held in the middle, pointing up
      var h = e[1];
      slab(K, 'bolt', [[-0.035, 0.24], [0.055, 0.24], [0.005, 0.08], [0.07, 0.08], [-0.06, -0.2], [-0.005, -0.03], [-0.07, -0.03], [-0.035, 0.24]].map(function (p) { return [p[0] * 1.15 + h[0], p[1] * 1.15 + h[1] + 0.07, 0]; }), 0.024, 0.008).translate(0, 0, h[2]);
    },
    /* Queen Athena: a crested helmet pushed up off her face, a white robe and blue peplos, her spear upright, her round
       shield resting on the ground at her side */
    athena: function (K) {
      var e = person(K, { robe: 'robe', top: 'blue', skin: 'skin', hem: 'blue', belt: 'gold',
        arms: [{ e: [-0.24, 0.46, 0.02], h: [-0.27, 0.38, 0.09] }, { e: [0.25, 0.48, 0.05], h: [0.25, 0.62, 0.1] }] });
      K.lathe('blue', [[0.2, 0.3], [0.207, 0.32], [0.186, 0.42], [0.17, 0.44]], 0);
      var y = 0.86, r = 0.165;
      ell(K, 'hair', r, 0, y - r * 0.55, -r * 0.55, 0.95, 1.25, 0.6);
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'calm', earrings: false });
      helmet(K, y, r, { lift: r * 0.18, cw: 0.24, cy: 1.42, ch: 0.5, cd: 1.4 });
      ell(K, 'helmet', r * 0.5, 0, y + r * 0.62, r * 0.82, 1.6, 0.35, 0.6, -0.5);
      spear(K, e[1][0], 0.0, 1.22, e[1][2], 0);
      shield(K, [-0.3, 0.2, 0.07], 0.17, 0.3, 'gold');
    },
    /* Rook, the Parthenon: a marble temple on three steps, a row of columns all round, a blue frieze with gold, and the
       triangular roof front (the pediment) with gold ornaments */
    parthenon: function (K) {
      K.box('step', 0.66, 0.04, 0.52, 0, 0.02, 0); K.box('step', 0.6, 0.04, 0.46, 0, 0.06, 0); K.box('step', 0.54, 0.04, 0.4, 0, 0.1, 0);
      K.box('cella', 0.36, 0.52, 0.24, 0, 0.38, -0.01); K.box('door', 0.1, 0.24, 0.01, 0, 0.24, 0.115);
      var xs = [-0.24, -0.144, -0.048, 0.048, 0.144, 0.24];
      xs.forEach(function (x) { [0.16, -0.16].forEach(function (z) { K.cyl('column', 0.024, 0.029, 0.54, x, 0.39, z); K.box('marble', 0.064, 0.024, 0.064, x, 0.672, z); }); });
      [-0.053, 0.053].forEach(function (z) { [-0.24, 0.24].forEach(function (x) { K.cyl('column', 0.024, 0.029, 0.54, x, 0.39, z); K.box('marble', 0.064, 0.024, 0.064, x, 0.672, z); }); });
      K.box('marble', 0.58, 0.05, 0.42, 0, 0.709, 0);
      K.box('blue', 0.585, 0.05, 0.425, 0, 0.759, 0);
      xs.concat([0]).forEach(function (x) { K.box('gold', 0.018, 0.04, 0.008, x + 0.048, 0.759, 0.213); });
      K.box('marble', 0.62, 0.02, 0.46, 0, 0.794, 0);
      // the roof, a prism from back to front, and the pediment: a blue triangle in a marble frame, gold ornaments on top
      var tri = [[-0.31, 0], [0.31, 0], [0, 0.17], [-0.31, 0]];
      slab(K, 'roof', tri, 0.44).translate(0, 0.804, 0);
      slab(K, 'pediment', [[-0.26, 0.01], [0.26, 0.01], [0, 0.14], [-0.26, 0.01]], 0.02).translate(0, 0.804, 0.215);
      [-1, 1].forEach(function (s) { K.box('marble', 0.35, 0.022, 0.035, s * 0.152, 0.888, 0.226, 0, 0, -s * Math.atan2(0.17, 0.31)); });
      K.sph('gold', 0.03, 0, 0.99, 0.2, 1, 1.3, 0.6); K.cone('gold', 0.018, 0.06, 0, 1.03, 0.2);
      [-1, 1].forEach(function (s) { K.sph('gold', 0.022, s * 0.3, 0.83, 0.21, 1, 1.4, 0.6); });
      K.sph('gold', 0.028, 0, 0.86, 0.228, 1, 1, 0.5);
    },
    /* Bishop Apollo: young and beardless, golden curls with a laurel wreath, a white robe and blue himation, playing a
       gold lyre held in front of him */
    apollo: function (K) {
      person(K, { robe: 'robe', skin: 'skin', hem: 'gold', belt: 'gold', drape: 'blue', side: 1,
        arms: [{ e: [-0.21, 0.45, 0.1], h: [-0.11, 0.5, 0.21] }, { e: [0.22, 0.47, 0.08], h: [0.04, 0.62, 0.24] }] });
      var y = 0.86, r = 0.16;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'smile', earrings: false });
      curls(K, 'hair', y, r, 0.35);
      [-1, 1].forEach(function (s) { K.sph('hair', r * 0.24, s * r * 0.85, y - r * 0.8, -r * 0.1, 1, 1.3, 1); });
      wreath(K, 'wreath', y, r, 11);
      // the lyre: a gold sound box, two curved arms, a crossbar, five strings
      var cx = -0.07, cz = 0.215;
      ell(K, 'gold', 0.065, cx, 0.5, cz - 0.01, 1.15, 0.8, 0.45);
      [-1, 1].forEach(function (s) { K.tube('gold', [[cx + s * 0.045, 0.52, cz], [cx + s * 0.095, 0.62, cz], [cx + s * 0.07, 0.72, cz], [cx + s * 0.1, 0.8, cz]], 0.011); K.sph('gold', 0.016, cx + s * 0.1, 0.8, cz); });
      K.limb('gold', [cx - 0.085, 0.75, cz], [cx + 0.085, 0.75, cz], 0.01, 0.01);
      for (var i = -2; i <= 2; i++) K.limb('string', [cx + i * 0.016, 0.53, cz + 0.022], [cx + i * 0.02, 0.75, cz + 0.012], 0.003, 0.003);
    },
    /* Knight Pegasus: a white winged horse rearing on its hind legs, front hooves up, both wings raised; a blue bridle with
       gold. Built side on, head to +x, then turned three quarters to the player. */
    pegasus: function (K) {
      into(K, function (H) {
        ell(H, 'horse', 0.17, 0, 0.47, 0, 1.55, 0.84, 0.78, 0, 0, 0.78);
        [-1, 1].forEach(function (s) {
          ell(H, 'horse', 0.1, -0.13, 0.33, s * 0.055, 1.1, 1.4, 0.55, 0, 0, 0.3);
          H.limb('horse', [-0.14, 0.3, s * 0.07], [-0.18, 0.16, s * 0.072], 0.045, 0.032); H.sph('horse', 0.032, -0.18, 0.16, s * 0.072);
          H.limb('horse', [-0.18, 0.16, s * 0.072], [-0.1, 0.045, s * 0.07], 0.03, 0.026);
          H.cyl('hoof', 0.032, 0.036, 0.045, -0.09, 0.022, s * 0.07);
          // the front legs, folded up as it rears
          var kn = [0.28, 0.52 + s * 0.03, s * 0.065], ft = [0.27 + s * 0.01, 0.37 + s * 0.04, s * 0.066];
          H.limb('horse', [0.14, 0.59, s * 0.06], kn, 0.04, 0.03); H.sph('horse', 0.03, kn[0], kn[1], kn[2]);
          H.limb('horse', kn, ft, 0.028, 0.025);
          H.cyl('hoof', 0.03, 0.034, 0.045, ft[0], ft[1] - 0.02, ft[2], 0, 0, -0.3);
        });
        // the neck, the head, ears, eyes and the mane
        H.limb('horse', [0.13, 0.64, 0], [0.2, 0.85, 0], 0.085, 0.06);
        ell(H, 'horse', 0.085, 0.27, 0.885, 0, 1.75, 0.85, 0.78, 0, 0, -0.85);
        ell(H, 'horse', 0.05, 0.33, 0.8, 0, 1.2, 1, 1);
        [-1, 1].forEach(function (s) { H.cone('horse', 0.022, 0.075, 0.19, 0.99, s * 0.035, s * 0.25, 0, 0.35); });
        [-1, 1].forEach(function (s) { H.sph('eye', 0.017, 0.25, 0.925, s * 0.058); });
        H.tube('mane', [[0.09, 0.66, 0], [0.13, 0.8, -0.005], [0.18, 0.95, 0]], 0.032);
        H.tube('mane', [[-0.19, 0.3, 0], [-0.29, 0.25, 0.0], [-0.33, 0.14, 0.02], [-0.3, 0.08, 0.03]], 0.03);
        // the bridle: blue straps round the nose and over the head, gold rosettes, the reins to the withers
        H.tor('rein', 0.052, 0.009, 0.34, 0.8, 0, PI / 2, 0, -0.9);
        H.tor('rein', 0.065, 0.009, 0.24, 0.9, 0, 0, PI / 2, 0);
        [-1, 1].forEach(function (s) { H.sph('gold', 0.016, 0.28, 0.86, s * 0.062); H.tube('rein', [[0.36, 0.78, s * 0.04], [0.26, 0.7, s * 0.06], [0.1, 0.66, s * 0.08]], 0.007); });
        // the wings: from the withers, raised up and back, leaning out from the body
        [-1, 1].forEach(function (s) {
          var Wk = new Kit(), rt = [0.05, 0.66, 0]; Wk.T = H.T;
          for (var i = 0; i < 9; i++) { var a = (52 + i * 12) * PI / 180, L = 0.34 + 0.14 * Math.sin(i / 8 * PI); ell(Wk, 'wing', L / 2, rt[0] + Math.cos(a) * L / 2, rt[1] + Math.sin(a) * L / 2, 0, 0.17, 1, 0.07, 0, 0, a - PI / 2); }
          for (i = 0; i < 6; i++) { a = (58 + i * 17) * PI / 180; ell(Wk, 'wingL', 0.1, rt[0] + Math.cos(a) * 0.12, rt[1] + Math.sin(a) * 0.12, s * 0.01, 0.4, 1, 0.12, 0, 0, a - PI / 2); }
          Wk.sph('wing', 0.045, rt[0], rt[1] + 0.02, 0, 1.2, 0.8, 0.8);
          Object.keys(Wk.p).forEach(function (key) { Wk.p[key].forEach(function (g) { g.translate(0, -rt[1], 0); g.rotateX(s * -0.78); g.translate(0, rt[1], s * 0.085); H.add(key, g); }); });
        });
      }, -0.62, [-0.02, 0, 0.02]);
    },
    /* Pawn, a Hoplite: a bronze-gold Corinthian helmet with a blue crest, a short white tunic, greaves, the big round
       shield held in front of him and the spear upright */
    hoplite: function (K) {
      var e = person(K, { robe: 'tunic', skin: 'skin', belt: 'gold', short: 1, greave: 'gold', foot: 'sandal',
        arms: [{ e: [-0.21, 0.45, 0.12], h: [-0.09, 0.47, 0.19] }, { e: [0.25, 0.46, 0.06], h: [0.26, 0.58, 0.08] }] });
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'calm', earrings: false });
      helmet(K, y, r, { cw: 0.26, cy: 1.22, ch: 0.46 });
      [-1, 1].forEach(function (s) { ell(K, 'helmet', r * 0.46, s * r * 0.58, y - r * 0.4, r * 0.55, 0.5, 1, 0.5, 0, s * 0.55); });
      K.box('helmet', r * 0.12, r * 0.5, r * 0.08, 0, y - r * 0.02, r * 1.04);
      ell(K, 'helmet', r * 0.9, 0, y - r * 0.4, -r * 0.42, 1.05, 0.7, 0.7);
      spear(K, e[1][0], 0.08, 0.95, e[1][2], 0.02);
      shield(K, [-0.04, 0.45, 0.235], 0.19, 0, 'blue');
    },

    /* ---------- the underworld ---------- */
    /* King Hades: a dark beard, a dark robe and cloak, a dark crown of points, the two-pronged bident in his right hand */
    hades: function (K, T) {
      K.add('cloak', new T.CylinderGeometry(0.2, 0.3, 0.64, 14, 1, true, PI / 2 + 0.3, PI - 0.6).translate(0, 0.34, -0.03));
      var e = person(K, { robe: 'robe', skin: 'skin', hem: 'bronze', belt: 'bronze', drape: 'cloak', side: -1,
        arms: [{ e: [-0.23, 0.44, 0.04], h: [-0.2, 0.32, 0.12] }, { e: [0.25, 0.47, 0.05], h: [0.26, 0.6, 0.1] }] });
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'angry', mouth: 'calm', earrings: false });
      curls(K, 'hair', y, r, 0.15); beard(K, y, r);
      // the crown: a dark band with tall dark points and a bronze rim
      K.add('crown', new T.CylinderGeometry(r * 1.02, r * 1.06, r * 0.4, 18, 1, true).translate(0, y + r * 0.62, -r * 0.04));
      K.tor('bronze', r * 1.06, r * 0.06, 0, y + r * 0.42, -r * 0.04, PI / 2);
      for (var i = 0; i < 9; i++) { var a = i / 9 * PI * 2, hh = i === 0 ? r * 0.85 : r * 0.6; K.cone('crown', r * 0.12, hh, Math.sin(a) * r * 0.98, y + r * 0.82 + hh / 2, Math.cos(a) * r * 0.98 - r * 0.04); }
      K.sph('gem', r * 0.12, 0, y + r * 0.62, r * 1.0);
      // the bident: a dark shaft, a bronze collar and two prongs
      var x = e[1][0], z = e[1][2];
      K.limb('bident', [x, 0.0, z], [x, 1.2, z], 0.013, 0.012);
      K.cyl('bronze', 0.02, 0.02, 0.05, x, 1.19, z);
      K.limb('bident', [x - 0.05, 1.215, z], [x + 0.05, 1.215, z], 0.012, 0.012);
      [-1, 1].forEach(function (s) { K.limb('bident', [x + s * 0.05, 1.215, z], [x + s * 0.05, 1.33, z], 0.011, 0.01); K.cone('bident', 0.022, 0.075, x + s * 0.05, 1.37, z); });
    },
    /* Queen Medusa: living green snakes for hair, a calm stern face, a human body in a dark robe with bronze; no tail */
    medusa: function (K, T) {
      person(K, { robe: 'robe', skin: 'skin', hem: 'bronze', belt: 'bronze', drape: 'robe2', side: 1,
        arms: [{ e: [-0.22, 0.44, 0.05], h: [-0.17, 0.33, 0.12] }, { e: [0.22, 0.44, 0.05], h: [0.17, 0.33, 0.12] }] });
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', hair: false, brows: 'calm', mouth: 'calm', earrings: false });
      var cap = new T.SphereGeometry(r * 1.05, 18, 8, 0, PI * 2, 0, PI * 0.45); cap.translate(0, y + r * 0.03, -r * 0.06); K.add('snake', cap);
      // the snakes: from the scalp, out and over, each with a head and a flicker of tongue
      for (var i = 0; i < 12; i++) {
        var a = -PI * 0.85 + i / 11 * PI * 1.7, up = i % 2 ? 0.55 : 0.15, sx = Math.sin(a), cz = Math.cos(a);
        var c = path(K, [[sx * r * 0.7, y + r * 0.75, cz * r * 0.6 - r * 0.1], [sx * r * 1.25, y + r * (0.7 + up), cz * r * 1.05 - r * 0.1], [sx * r * 1.6, y + r * (0.15 + up), cz * r * 1.3 - r * 0.05], [sx * r * 1.75, y + r * (0.35 + up), cz * r * 1.55]]);
        taper(K, 'snake', c, function (u) { return 0.016 - u * 0.004; }, 14, 6);
        var hp = at(c, 1); ell(K, 'snake', 0.022, hp[0], hp[1] + 0.006, hp[2], 1, 0.8, 1.3, 0, a, 0);
      }
    },
    /* Rook, the Labyrinth: a squat round tower of dark stone, the maze walls on top, a meander band round it, a dark
       entrance on the front in a bronze frame, and bronze bull horns on the little tower in the middle */
    labyrinth: function (K, T) {
      var prof = [[0.31, 0], [0.31, 0.04], [0.29, 0.065], [0.282, 0.56], [0.3, 0.585], [0.3, 0.62], [0.2, 0.62], [0, 0.62]];
      K.lathe('block', prof, 0);
      [0.17, 0.3].forEach(function (yy) { K.tor('block2', 0.284, 0.007, 0, yy, 0, PI / 2); });
      // the meander band: two rails and a key pattern between them
      K.tor('maze', 0.287, 0.008, 0, 0.4, 0, PI / 2); K.tor('maze', 0.287, 0.008, 0, 0.51, 0, PI / 2);
      for (var i = 0; i < 18; i++) {
        var a = i / 18 * PI * 2, cs = Math.cos(a), sn = Math.sin(a), up = i % 2;
        K.box('maze', 0.012, 0.075, 0.012, sn * 0.286, 0.455, cs * 0.286, 0, a, 0);
        var b = a + PI / 18; K.box('maze', 0.05, 0.012, 0.012, Math.sin(b) * 0.284, up ? 0.488 : 0.422, Math.cos(b) * 0.284, 0, b, 0);
      }
      // the maze on top: three rings of wall, each with a gap, joined by short walls
      [[0.255, 0.29, 0.5], [0.165, 0.19, 3.6], [0.08, 0.1, 1.9]].forEach(function (w) {
        K.add('maze', new T.LatheGeometry([[w[0], 0], [w[1], 0], [w[1], 0.075], [w[0], 0.075], [w[0], 0]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 20, w[2], PI * 2 - 0.55).translate(0, 0.62, 0));
      });
      [0.9, 2.6, 4.4, 5.6].forEach(function (a, j) { var r0 = j % 2 ? 0.1 : 0.19, r1 = j % 2 ? 0.165 : 0.255, rm = (r0 + r1) / 2; K.box('maze', 0.022, 0.075, r1 - r0, Math.sin(a) * rm, 0.657, Math.cos(a) * rm, 0, a, 0); });
      // the little tower in the middle, with the horns of the bull
      K.cyl('block', 0.055, 0.068, 0.24, 0, 0.74, 0);
      K.cyl('bronze', 0.072, 0.072, 0.02, 0, 0.86, 0);
      [-1, 1].forEach(function (s) { taper(K, 'bronze', path(K, [[s * 0.02, 0.87, 0], [s * 0.08, 0.9, 0.01], [s * 0.115, 0.97, 0.02], [s * 0.105, 1.03, 0.03]]), function (u) { return 0.022 - u * 0.016; }, 10, 8); });
      // the entrance: dark, in a bronze frame
      ell(K, 'hole', 0.1, 0, 0.17, 0.27, 0.85, 1.55, 0.32);
      K.box('block', 0.22, 0.03, 0.06, 0, 0.005, 0.29);
      K.tor('bronze', 0.088, 0.012, 0, 0.2, 0.3, 0, 0, 0, PI);
      [-1, 1].forEach(function (s) { K.limb('bronze', [s * 0.088, 0.04, 0.3], [s * 0.088, 0.2, 0.3], 0.012, 0.012); });
    },
    /* Bishop Cerberus: a three-headed dog seated upright, dark fur, glowing eyes, bronze spiked collars */
    cerberus: function (K) {
      ell(K, 'fur', 0.16, 0, 0.16, -0.08, 1.08, 0.95, 1.15);
      [-1, 1].forEach(function (s) {
        ell(K, 'fur', 0.105, s * 0.13, 0.13, -0.04, 0.7, 1.05, 1.3);
        ell(K, 'fur', 0.047, s * 0.13, 0.024, 0.08, 0.9, 0.55, 1.6);
        K.limb('fur', [s * 0.07, 0.47, 0.06], [s * 0.07, 0.04, 0.13], 0.04, 0.032);
        ell(K, 'fur', 0.038, s * 0.07, 0.022, 0.15, 1, 0.6, 1.5);
      });
      ell(K, 'fur', 0.135, 0, 0.42, 0.0, 1.15, 1.55, 1, 0.12);
      ell(K, 'furL', 0.09, 0, 0.45, 0.08, 1, 1.4, 0.7, 0.12);
      // the three heads on their necks, each with a bronze spiked collar
      [[0, 0.82, 0.07, 0, 0.0], [-0.19, 0.74, 0.02, -0.6, 0.25], [0.19, 0.74, 0.02, 0.6, -0.25]].forEach(function (h) {
        var nk = [h[0] * 0.45, 0.55, 0.02];
        K.limb('fur', nk, [h[0], h[1] - 0.06, h[2] - 0.02], 0.07, 0.058);
        K.tor('bronze', 0.06, 0.014, h[0] * 0.75, h[1] - 0.1, h[2] - 0.015, PI / 2 - 0.3, 0, -h[3] * 0.5);
        into(K, function (D) {
          D.sph('fur', 0.085, 0, 0, 0);
          ell(D, 'fur', 0.055, 0, -0.025, 0.08, 0.95, 0.75, 1.3);
          D.sph('nose', 0.022, 0, -0.012, 0.15);
          dots(D, 'eye', 0.04, 0.02, 0.07, 0.016);
          [-1, 1].forEach(function (s) { D.cone('fur', 0.03, 0.1, s * 0.05, 0.1, -0.01, -0.15, 0, -s * 0.3); });
          D.box('mouth', 0.06, 0.008, 0.02, 0, -0.055, 0.12);
          [-1, 1].forEach(function (s) { D.cone('teeth', 0.007, 0.022, s * 0.022, -0.064, 0.13, PI); });
        }, h[3], [h[0], h[1], h[2]], h[4] * 0.2);
        for (var i = 0; i < 6; i++) { var a = i / 6 * PI * 2; K.cone('bronze', 0.01, 0.03, h[0] * 0.75 + Math.cos(a) * 0.065, h[1] - 0.1, h[2] - 0.015 + Math.sin(a) * 0.065, PI / 2, -a + PI / 2, 0); }
      });
      // the tail, round the side to the front
      taper(K, 'fur', path(K, [[0, 0.1, -0.24], [0.17, 0.05, -0.25], [0.26, 0.05, -0.08], [0.24, 0.05, 0.1], [0.17, 0.04, 0.2]]), function (u) { return 0.032 - u * 0.016; }, 24, 8);
    },
    /* Knight, the Minotaur: a bull head with wide horns and a bronze ring in its nose on a strong man's body, a dark kilt,
       a bronze double axe (labrys) held up in his right hand */
    minotaur: function (K) {
      var e = person(K, { robe: 'kilt', top: 'skin', sleeve: 'skin', skin: 'skin', belt: 'bronze', short: 1, broad: 1.22, foot: 'skin',
        arms: [{ e: [-0.3, 0.44, 0.03], h: [-0.27, 0.31, 0.1] }, { e: [0.31, 0.5, 0.06], h: [0.3, 0.62, 0.12] }] });
      [-1, 1].forEach(function (s) { K.sph('skin', 0.09, s * 0.095, 0.57, 0.15, 1.1, 0.72, 0.5); });
      // the bull's neck and head
      K.limb('fur', [0, 0.6, -0.02], [0, 0.82, 0.03], 0.12, 0.095);
      ell(K, 'fur', 0.12, 0, 0.88, 0.04, 1, 1.05, 1.05);
      ell(K, 'muzzle', 0.085, 0, 0.8, 0.14, 1.05, 0.82, 0.95);
      dots(K, 'nostril', 0.03, 0.795, 0.215, 0.014);
      K.tor('bronze', 0.028, 0.008, 0, 0.765, 0.215, 0.2);
      dots(K, 'eye', 0.065, 0.9, 0.125, 0.017);
      [-1, 1].forEach(function (s) { K.box('fur', 0.06, 0.016, 0.02, s * 0.06, 0.935, 0.13, 0, 0, s * 0.3); ell(K, 'fur', 0.045, s * 0.14, 0.9, 0.0, 1.3, 0.55, 0.7, 0, 0, -s * 0.4); });
      ell(K, 'fur', 0.05, 0, 0.985, 0.05, 1.3, 0.6, 1);
      [-1, 1].forEach(function (s) { taper(K, 'horn', path(K, [[s * 0.07, 0.96, 0.02], [s * 0.17, 0.98, 0.03], [s * 0.24, 1.04, 0.05], [s * 0.25, 1.12, 0.08]]), function (u) { return 0.03 - u * 0.025; }, 16, 8); });
      // the labrys: a long haft, two bronze blades either side at the top
      var h = e[1];
      K.limb('wood', [h[0], 0.18, h[2]], [h[0], 0.92, h[2]], 0.014, 0.014);
      [-1, 1].forEach(function (s) { slab(K, 'axe', [[0.022, 0.03], [0.07, 0.05], [0.13, 0.1], [0.145, 0.0], [0.13, -0.1], [0.07, -0.05], [0.022, -0.03], [0.022, 0.03]].map(function (p) { return [h[0] + s * p[0], 0.8 + p[1], 0]; }), 0.016).translate(0, 0, h[2]); });
      K.sph('bronze', 0.02, h[0], 0.935, h[2]);
    },
    /* Pawn, a Shade: a pale violet hooded ghost, solid, its robe trailing away in wisps at the base, no feet, glowing eyes in
       the dark of the hood, a bronze clasp at the neck */
    shade: function (K) {
      var prof = [[0.01, 0.01], [0.2, 0.01], [0.21, 0.05], [0.18, 0.18], [0.152, 0.35], [0.14, 0.5], [0.15, 0.6], [0.13, 0.665], [0.07, 0.7], [0, 0.7]];
      K.lathe('ghost', prof, 0);
      for (var i = 0; i < 7; i++) {
        var a = i / 7 * PI * 2 + 0.2, cs = Math.cos(a), sn = Math.sin(a), L = i % 2 ? 0.28 : 0.31;
        taper(K, 'wisp', path(K, [[sn * 0.17, 0.12, cs * 0.17], [sn * 0.215, 0.035, cs * 0.215], [sn * L, 0.02, cs * L], [sn * (L + 0.03), 0.06, cs * (L + 0.03)]]), function (u) { return 0.032 * (1 - u) + 0.004; }, 16, 6);
      }
      // the mantle on the shoulders, the hood with its point, the dark inside, the eyes
      ell(K, 'ghost', 0.165, 0, 0.64, -0.01, 1.22, 0.55, 1.1);
      ell(K, 'ghost', 0.15, 0, 0.84, -0.02, 1.0, 1.12, 1.02);
      K.cone('ghost', 0.075, 0.16, 0, 0.98, -0.1, -0.7);
      ell(K, 'shadow', 0.105, 0, 0.82, 0.075, 0.95, 1.18, 0.62);
      dots(K, 'eye', 0.038, 0.845, 0.135, 0.016);
      K.tor('ghost', 0.1, 0.03, 0, 0.83, 0.1, 0, 0, 0, PI * 2);
      // the sleeves, reaching forward, ending in wisps
      [-1, 1].forEach(function (s) {
        K.limb('ghost', [s * 0.14, 0.6, 0], [s * 0.18, 0.5, 0.2], 0.045, 0.062);
        K.cone('wisp', 0.058, 0.13, s * 0.185, 0.47, 0.28, PI / 2 + 0.35, 0, 0);
      });
      K.sph('bronze', 0.024, 0, 0.69, 0.145); K.tor('bronze', 0.03, 0.007, 0, 0.69, 0.145);
    }
  };

  /* the colours: the set's palettes in themes.js (pw: white, blue #3d6fae, gold #e2b33c; pb: dark purple, violet) */
  var W = '#f5f2ea', BL = '#3d6fae';
  var CAST = {
    w: {
      k: ['zeus', { robe: W, blue: BL, skin: '#d8a67c', hair: '#cfc9bf', beard: '#cfc9bf', bolt: '#e2b33c' }],
      q: ['athena', { robe: W, blue: BL, skin: '#e2b896', hair: '#5a3a22', helmet: '#e2b33c', crest: W, spear: '#8a6a45', shield: BL }],
      r: ['parthenon', { step: '#f2eee4', cella: '#e6ddca', door: '#1d2f4d', column: W, marble: '#ece7db', blue: BL, roof: '#e9e3d6', pediment: BL }],
      b: ['apollo', { robe: W, blue: BL, skin: '#e0ae84', hair: '#a8743a', wreath: '#4f8a3a', string: '#fbf6ec' }],
      n: ['pegasus', { horse: '#f7f5f0', wing: '#fbfaf6', wingL: '#e9eef5', mane: '#efe9dc', hoof: '#c9a24a', rein: BL, eye: '#1c1310' }],
      p: ['hoplite', { tunic: W, skin: '#c99366', hair: '#3a2a1c', helmet: '#d9a83a', crest: BL, spear: '#8a6a45', shield: W, blue: BL, sandal: '#8a5a33' }]
    },
    b: {
      k: ['hades', { robe: '#2f2238', cloak: '#46285e', skin: '#c9a48e', hair: '#1f1720', beard: '#1f1720', crown: '#241b2c', bident: '#3b3340', gem: '#b54fd8' }],
      q: ['medusa', { robe: '#3a2550', robe2: '#5a2f7a', skin: '#c7a78a', hair: '#1f1720', snake: '#4f8a3a' }],
      r: ['labyrinth', { block: '#4a3a5c', block2: '#33283f', maze: '#6e5d82', hole: '#070509' }],
      b: ['cerberus', { fur: '#2f2638', furL: '#4a3d57', nose: '#0d0a10', eye: '#ff7a2e', mouth: '#120c14', teeth: '#f2ead8' }],
      n: ['minotaur', { kilt: '#3b2550', skin: '#b07a55', fur: '#4a3226', muzzle: '#6b5245', nostril: '#140c0a', eye: '#1c1310', horn: '#e8dcc4', wood: '#5a3e2a', axe: '#c08a45' }],
      p: ['shade', { ghost: '#c7b3e6', wisp: '#dccdf3', shadow: '#2b1f36', eye: '#f6efff' }]
    }
  };
  var MAT = { robe: [0.65, 0.02], robe2: [0.6, 0.02], blue: [0.55, 0.02], bolt: [0.3, 0.6], beard: [0.75, 0], helmet: [0.3, 0.85], crest: [0.75, 0],
    spear: [0.6, 0], shield: [0.45, 0.1], step: [0.7, 0], cella: [0.8, 0], door: [0.8, 0], column: [0.55, 0.02], marble: [0.6, 0.02], roof: [0.7, 0],
    pediment: [0.55, 0.02], wreath: [0.6, 0], string: [0.4, 0], horse: [0.5, 0.02], wing: [0.55, 0], wingL: [0.55, 0], mane: [0.7, 0], hoof: [0.4, 0.55],
    rein: [0.6, 0], tunic: [0.65, 0.02], sandal: [0.7, 0], cloak: [0.65, 0.02], crown: [0.4, 0.6], bident: [0.35, 0.6], bronze: [0.35, 0.8], snake: [0.45, 0.05],
    block: [0.92, 0], block2: [0.92, 0], maze: [0.85, 0], hole: [1, 0], fur: [0.85, 0], furL: [0.85, 0], nose: [0.4, 0], mouth: [0.8, 0], teeth: [0.35, 0],
    kilt: [0.65, 0.02], muzzle: [0.8, 0], nostril: [0.8, 0], horn: [0.45, 0], axe: [0.3, 0.75], ghost: [0.55, 0], wisp: [0.55, 0], shadow: [0.9, 0] };
  var DEF = { gold: '#e2b33c', bronze: '#a8743a', eye: '#1c1310', white: '#fbf6ec', lip: '#a3354a', gem: '#3d6fae', hair: '#1f1712' };
  Rama3D.register('greek', { chars: C, cast: CAST, mat: MAT, def: DEF });
})();
