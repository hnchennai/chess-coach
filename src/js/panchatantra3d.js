/* ---------- Panchatantra 3D figures (slice P3D): forest friends against river rascals. Real animal shapes in tall, natural
   poses (3D-D7), natural colours with a side trim, a band round the base: green for the forest, brown-orange for the river
   (3D-D8). Original designs built from simple shapes with the kit in ramayana3d.js. No model files. Each figure stands at
   y = 0, about 1 unit tall, facing +z. ---------- */
(function () {
  'use strict';
  if (!window.Rama3D || !Rama3D.register) return;
  var PI = Math.PI;

  /* ---------- helpers ---------- */
  /* an ellipsoid, scaled, turned and moved */
  function ell(K, key, r, x, y, z, sx, sy, sz, rx, ry, rz) {
    var g = new K.T.SphereGeometry(r, 14, 10); g.scale(sx || 1, sy || 1, sz || 1);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return K.add(key, g);
  }
  function path(K, pts) { return new K.T.CatmullRomCurve3(pts.map(function (p) { return new K.T.Vector3(p[0], p[1], p[2]); })); }
  /* a tube along a curve whose radius changes along it (rf: a number, or a function of 0..1): tails, the cobra, the crocodile */
  function taper(K, key, c, rf, seg, rad) {
    var T = K.T, n = seg || 40, m = rad || 8, F = c.computeFrenetFrames(n, false), pos = [], idx = [], P = new T.Vector3(), i, j;
    for (i = 0; i <= n; i++) {
      c.getPointAt(i / n, P); var N = F.normals[i], B = F.binormals[i], r = typeof rf === 'function' ? rf(i / n) : rf;
      for (j = 0; j <= m; j++) { var v = j / m * PI * 2, sn = Math.sin(v), cs = -Math.cos(v); pos.push(P.x + r * (cs * N.x + sn * B.x), P.y + r * (cs * N.y + sn * B.y), P.z + r * (cs * N.z + sn * B.z)); }
    }
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) { var a = (m + 1) * (i - 1) + (j - 1), b = (m + 1) * i + (j - 1), cc = (m + 1) * i + j, d = (m + 1) * (i - 1) + j; idx.push(a, b, d, b, cc, d); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return K.add(key, g);
  }
  var at = function (c, u) { var p = c.getPointAt(u); return [p.x, p.y, p.z]; };
  /* 3D-D8: the side trim, a band round the base on the pedestal */
  function band(K) { K.tor('trim', 0.3, 0.026, 0, 0.026, 0, PI / 2); }
  /* a pair of eyes with a catch light, facing the player */
  function eyes(K, x, y, z, r, key) { [-1, 1].forEach(function (s) { K.sph(key || 'eye', r, s * x, y, z, 1, 1, 0.7); K.sph('white', r * 0.34, s * x + r * 0.32, y + r * 0.34, z + r * 0.5); }); }
  /* a small gold crown: a band, five points with balls, a gem on the front */
  function crown(K, y, z, r) {
    K.add('gold', new K.T.CylinderGeometry(r, r * 1.1, r * 0.65, 20, 1, true).translate(0, y, z));
    K.tor('gold', r * 1.1, r * 0.1, 0, y - r * 0.32, z, PI / 2);
    for (var i = 0; i < 5; i++) { var a = i / 5 * PI * 2; K.cone('gold', r * 0.26, r * 0.75, Math.sin(a) * r, y + r * 0.68, z + Math.cos(a) * r); K.sph('gold', r * 0.13, Math.sin(a) * r, y + r * 1.08, z + Math.cos(a) * r); }
    K.sph('gem', r * 0.22, 0, y, z + r * 1.1);
  }
  /* parts built by fn in their own kit, then turned about a pivot by rx (round x) and added to K: a fan tilted back, a head
     tilted up so the face shows from the board camera, which looks down from above the front */
  function tilt(K, pivot, rx, fn) {
    var S = new Rama3D.kit.Kit(); S.T = K.T; fn(S);
    Object.keys(S.p).forEach(function (key) { S.p[key].forEach(function (g) { g.translate(-pivot[0], -pivot[1], -pivot[2]); g.rotateX(rx); g.translate(pivot[0], pivot[1], pivot[2]); K.add(key, g); }); });
  }
  /* a joint chain of limbs with balls at the joints */
  function leg(K, key, pts, r1, r2) { for (var i = 1; i < pts.length; i++) { K.limb(key, pts[i - 1], pts[i], i === 1 ? r1 : r2, r2); if (i < pts.length - 1) K.sph(key, r2, pts[i][0], pts[i][1], pts[i][2]); } }

  /* ---------- the forest friends ---------- */
  var C = {
    /* Lion king: seated upright like a temple lion, front legs straight, a full mane of curls, a small crown */
    lion: function (K) {
      band(K);
      ell(K, 'fur', 0.2, 0, 0.18, -0.08, 1.05, 0.9, 1.05);
      [-1, 1].forEach(function (s) {
        ell(K, 'fur', 0.12, s * 0.15, 0.13, -0.03, 0.7, 1, 1.3);
        ell(K, 'fur', 0.06, s * 0.17, 0.035, 0.1, 0.9, 0.55, 1.4);
        K.limb('fur', [s * 0.085, 0.5, 0.08], [s * 0.085, 0.05, 0.15], 0.055, 0.045);
        ell(K, 'fur', 0.058, s * 0.085, 0.032, 0.18, 1, 0.55, 1.35);
        [-1, 0, 1].forEach(function (t) { K.sph('furL', 0.016, s * 0.085 + t * 0.03, 0.025, 0.25); });
      });
      ell(K, 'fur', 0.16, 0, 0.45, 0.02, 1, 1.5, 0.95);
      ell(K, 'furL', 0.12, 0, 0.43, 0.08, 0.9, 1.4, 0.6);
      // the mane: a round mass behind the face, a ring of curls round it and curls down the chest
      ell(K, 'mane', 0.23, 0, 0.8, -0.02, 1.05, 1.05, 0.75);
      for (var i = 0; i < 14; i++) { var a = i / 14 * PI * 2; K.sph('mane', 0.058, Math.sin(a) * 0.205, 0.8 + Math.cos(a) * 0.205, 0.08, 1, 1, 0.8); }
      [[-0.08, 0.6], [0, 0.58], [0.08, 0.6], [-0.04, 0.53], [0.04, 0.53]].forEach(function (p) { K.sph('mane', 0.05, p[0], p[1], 0.12); });
      // the face
      K.sph('fur', 0.135, 0, 0.8, 0.09);
      [-1, 1].forEach(function (s) { K.sph('fur', 0.036, s * 0.1, 0.93, 0.07); K.sph('furD', 0.02, s * 0.1, 0.93, 0.095); });
      ell(K, 'furL', 0.075, 0, 0.735, 0.2, 1.25, 0.8, 0.9);
      K.sph('nose', 0.03, 0, 0.775, 0.27, 1.3, 0.8, 0.9);
      K.tor('nose', 0.03, 0.006, 0, 0.71, 0.255, 0, 0, PI, PI);
      eyes(K, 0.052, 0.845, 0.205, 0.024);
      [-1, 1].forEach(function (s) { K.box('mane', 0.055, 0.014, 0.02, s * 0.054, 0.886, 0.205, 0, 0, s * 0.12); });
      crown(K, 1.07, 0.02, 0.1);
      // the tail, up the side with a tuft
      taper(K, 'fur', path(K, [[0, 0.1, -0.27], [0.15, 0.05, -0.27], [0.26, 0.16, -0.17], [0.28, 0.38, -0.1], [0.23, 0.5, -0.08]]), 0.026, 24, 8);
      K.sph('mane', 0.055, 0.23, 0.53, -0.08);
    },
    /* Peacock: standing, the fan of the train raised and spread behind, eye spots on every feather */
    peacock: function (K) {
      band(K);
      var cx = 0, cy = 0.4, cz = -0.11, L = 0.66, i, a;
      tilt(K, [cx, cy, cz], -0.5, function (K) {
      for (i = 0; i < 15; i++) {
        a = (12 + i * (156 / 14)) * PI / 180;
        var dx = Math.cos(a), dy = Math.sin(a);
        ell(K, 'fan', L / 2, cx + dx * L / 2, cy + dy * L / 2, cz, 0.22, 1, 0.04, 0, 0, a - PI / 2);
        ell(K, 'eyeG', 0.058, cx + dx * (L - 0.1), cy + dy * (L - 0.1), cz + 0.012, 1, 1.2, 0.3, 0, 0, a - PI / 2);
        ell(K, 'eyeB', 0.034, cx + dx * (L - 0.1), cy + dy * (L - 0.11), cz + 0.022, 1, 1.15, 0.3, 0, 0, a - PI / 2);
        K.sph('eyeC', 0.016, cx + dx * (L - 0.1), cy + dy * (L - 0.115), cz + 0.03, 1, 1, 0.5);
      }
      for (i = 0; i < 14; i++) { a = (18 + i * (144 / 13)) * PI / 180; ell(K, 'fan2', 0.15, cx + Math.cos(a) * 0.17, cy + Math.sin(a) * 0.17, cz + 0.03, 0.35, 1, 0.08, 0, 0, a - PI / 2); }
      });
      // the body, wings and legs
      ell(K, 'body', 0.12, 0, 0.3, 0.02, 0.95, 1.25, 1.25);
      [-1, 1].forEach(function (s) {
        ell(K, 'wing', 0.1, s * 0.085, 0.29, -0.02, 0.45, 1.05, 1.35, 0.25);
        K.limb('leg', [s * 0.04, 0.2, 0.03], [s * 0.045, 0.01, 0.05], 0.016, 0.013);
        [-0.5, 0, 0.5].forEach(function (t) { K.limb('leg', [s * 0.045, 0.01, 0.05], [s * 0.045 + Math.sin(t) * 0.05, 0.008, 0.05 + Math.cos(t) * 0.05], 0.01, 0.008); });
      });
      // the long blue neck, the head, a white face stripe, the crest of little fans
      taper(K, 'body', path(K, [[0, 0.33, 0.06], [0, 0.48, 0.09], [0, 0.62, 0.08]]), function (u) { return 0.058 - u * 0.022; }, 16, 10);
      K.sph('body', 0.052, 0, 0.67, 0.08);
      K.cone('beak', 0.016, 0.055, 0, 0.66, 0.145, PI / 2 + 0.15);
      [-1, 1].forEach(function (s) { ell(K, 'white', 0.02, s * 0.034, 0.67, 0.105, 0.6, 1.4, 0.6, 0, 0, s * 0.5); });
      eyes(K, 0.03, 0.685, 0.112, 0.012);
      [-0.32, -0.16, 0, 0.16, 0.32].forEach(function (t) { var tip = [Math.sin(t) * 0.07, 0.79 - Math.abs(t) * 0.05, 0.06]; K.limb('body', [0, 0.71, 0.07], tip, 0.007, 0.007); K.sph('body', 0.017, tip[0], tip[1], tip[2], 1, 1.3, 0.6); });
    },
    /* Banyan tree: a thick trunk with buttress roots, a wide canopy, aerial roots hanging down, two of them grown into props */
    banyan: function (K) {
      band(K);
      K.lathe('bark', [[0.17, 0], [0.13, 0.04], [0.1, 0.12], [0.09, 0.3], [0.092, 0.5], [0.11, 0.62], [0.15, 0.7], [0, 0.72]], 0);
      for (var i = 0; i < 5; i++) { var a = i / 5 * PI * 2 + 0.3; K.limb('bark', [Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08], [Math.cos(a) * 0.21, 0.0, Math.sin(a) * 0.21], 0.04, 0.022); }
      [[0.3, 0.78, 0.04], [-0.3, 0.78, -0.02], [0.08, 0.8, -0.26], [-0.1, 0.8, 0.24], [0.2, 0.82, 0.2], [-0.2, 0.82, -0.2]].forEach(function (p) { K.limb('bark', [p[0] * 0.2, 0.62, p[2] * 0.2], p, 0.045, 0.025); });
      // the canopy
      ell(K, 'leaf', 0.3, 0, 0.88, -0.02, 1.45, 0.5, 1.2);
      [[-0.25, 0.94, 0.06, 0.17], [0.23, 0.96, -0.05, 0.17], [0.02, 1.0, 0.14, 0.16], [0.06, 0.99, -0.2, 0.16], [-0.1, 1.03, -0.04, 0.15], [0.32, 0.87, 0.16, 0.13], [-0.33, 0.87, -0.14, 0.13], [0.36, 0.88, -0.12, 0.12], [-0.34, 0.88, 0.2, 0.12], [0.12, 0.93, 0.27, 0.13], [-0.12, 0.93, -0.3, 0.13]]
        .forEach(function (p, j) { ell(K, j % 2 ? 'leaf2' : 'leaf3', p[3], p[0], p[1], p[2], 1.25, 0.7, 1.15); });
      // aerial roots: thin ones hanging, two thick props down to the ground
      [[0.3, 0.38, 0.26], [1.2, 0.33, 0.3], [2.0, 0.39, 0.2], [2.9, 0.36, 0.32], [3.8, 0.34, 0.24], [4.6, 0.38, 0.3], [5.4, 0.32, 0.22]].forEach(function (r) {
        K.limb('root', [Math.cos(r[0]) * r[1], 0.78, Math.sin(r[0]) * r[1]], [Math.cos(r[0]) * r[1] * 1.02, r[2], Math.sin(r[0]) * r[1] * 1.02], 0.022, 0.016);
      });
      [0.85, 4.0].forEach(function (a) { var x = Math.cos(a) * 0.32, z = Math.sin(a) * 0.32; K.limb('root', [x, 0.8, z], [x, 0.0, z], 0.03, 0.034); });
    },
    /* Wise owl: perched on a stump, upright, big round amber eyes in a pale face, ear tufts, a spotted breast */
    owl: function (K) {
      band(K);
      K.cyl('wood', 0.13, 0.15, 0.26, 0, 0.13, 0);
      ell(K, 'fur', 0.17, 0, 0.47, 0, 1, 1.25, 0.95);
      ell(K, 'furL', 0.13, 0, 0.45, 0.07, 0.95, 1.25, 0.7);
      [0.52, 0.45, 0.38].forEach(function (y, j) { [-1, 0, 1].forEach(function (t) { if (j === 1 && !t) return; K.box('fur', 0.03, 0.008, 0.01, t * 0.055, y, 0.15 - Math.abs(t) * 0.025, 0, t * 0.35, 0); }); });
      [-1, 1].forEach(function (s) {
        ell(K, 'wing', 0.13, s * 0.14, 0.46, -0.01, 0.45, 1.3, 0.95, 0, 0, s * 0.1);
        [-0.4, 0, 0.4].forEach(function (t) { K.cone('claw', 0.012, 0.05, s * 0.06 + Math.sin(t) * 0.02, 0.272, 0.13, PI / 2 + 0.3); });
      });
      ell(K, 'wing', 0.09, 0, 0.27, -0.15, 0.9, 0.8, 0.5, -0.4);
      // the head: big and round, the facial disc, eyes, a hooked beak, frowning brows and ear tufts
      tilt(K, [0, 0.72, 0], -0.3, function (K) {
        ell(K, 'fur', 0.16, 0, 0.78, 0, 1.1, 0.95, 0.95);
        [-1, 1].forEach(function (s) {
          ell(K, 'face', 0.092, s * 0.064, 0.78, 0.095, 1, 1.08, 0.42);
          ell(K, 'iris', 0.056, s * 0.064, 0.79, 0.13, 1, 1, 0.5);
          K.sph('eye', 0.03, s * 0.064, 0.79, 0.152, 1, 1, 0.5);
          K.sph('white', 0.011, s * 0.064 + 0.012, 0.802, 0.163);
          K.box('wing', 0.09, 0.022, 0.02, s * 0.06, 0.868, 0.12, 0, 0, s * 0.16);
          ell(K, 'wing', 0.065, s * 0.11, 0.93, 0.0, 0.42, 1, 0.3, 0, 0, -s * 0.4);
        });
        K.cone('beak', 0.022, 0.065, 0, 0.735, 0.16, PI - 0.4);
      });
    },
    /* Monkey (a grey langur): sitting up with knees raised, a black face, a rose apple (jamun) in one hand, the long tail
       curled up behind */
    monkey: function (K) {
      band(K);
      ell(K, 'fur', 0.15, 0, 0.15, -0.06, 1.1, 0.9, 1.1);
      ell(K, 'fur', 0.13, 0, 0.42, -0.01, 1, 1.55, 0.9, 0.15);
      ell(K, 'furL', 0.1, 0, 0.41, 0.06, 0.85, 1.4, 0.6, 0.15);
      [-1, 1].forEach(function (s) {
        leg(K, 'fur', [[s * 0.09, 0.12, 0.0], [s * 0.125, 0.31, 0.15], [s * 0.11, 0.05, 0.2]], 0.065, 0.052);
        ell(K, 'skinD', 0.04, s * 0.11, 0.022, 0.235, 1, 0.5, 1.6);
        K.sph('fur', 0.055, s * 0.12, 0.56, 0.0);
      });
      leg(K, 'fur', [[-0.12, 0.56, 0], [-0.17, 0.4, 0.09], [-0.12, 0.33, 0.2]], 0.046, 0.04);
      K.sph('skinD', 0.034, -0.12, 0.33, 0.225);
      leg(K, 'fur', [[0.12, 0.56, 0], [0.17, 0.44, 0.12], [0.1, 0.56, 0.19]], 0.046, 0.04);
      K.sph('skinD', 0.032, 0.1, 0.565, 0.205);
      K.sph('fruit', 0.036, 0.09, 0.6, 0.23, 1, 1.15, 1);
      // the head: grey fur and whiskers, a black face, a brow ridge and a small crest
      tilt(K, [0, 0.72, 0.02], -0.3, function (K) {
        var S = 1.2, y0 = 0.77, hy = function (y) { return y0 + (y - 0.77) * S; };
        K.sph('fur', 0.115 * S, 0, y0, 0.015);
        K.cone('fur', 0.055 * S, 0.09 * S, 0, hy(0.88), 0.0, -0.2);
        [-1, 1].forEach(function (s) { ell(K, 'furL', 0.05 * S, s * 0.075 * S, hy(0.745), 0.05 * S, 0.8, 1.05, 0.8); K.sph('skinD', 0.026 * S, s * 0.1 * S, y0, 0.0, 0.5, 1, 1); });
        ell(K, 'skinD', 0.072 * S, 0, hy(0.755), 0.075 * S, 0.9, 1.05, 0.62);
        ell(K, 'skinD', 0.04 * S, 0, hy(0.8), 0.1 * S, 1.3, 0.4, 0.6);
        ell(K, 'skinD', 0.036 * S, 0, hy(0.725), 0.115 * S, 1.1, 0.8, 0.9);
        [-1, 1].forEach(function (s) { K.sph('iris', 0.022 * S, s * 0.031 * S, y0, 0.12 * S, 1, 1, 0.6); });
        eyes(K, 0.031 * S, y0, 0.131 * S, 0.012 * S);
      });
      // the tail: down behind, then up and curled over at the top
      taper(K, 'fur', path(K, [[0, 0.12, -0.2], [0.12, 0.04, -0.3], [0.27, 0.1, -0.28], [0.33, 0.38, -0.2], [0.31, 0.72, -0.15], [0.24, 0.93, -0.12], [0.13, 0.9, -0.1], [0.12, 0.79, -0.1], [0.19, 0.76, -0.11]]),
        function (u) { return 0.032 - u * 0.012; }, 56, 8);
    },
    /* Hare: sitting up on its big hind legs, long upright ears with dark tips, a white scut */
    hare: function (K) {
      band(K);
      [-1, 1].forEach(function (s) {
        ell(K, 'fur', 0.12, s * 0.105, 0.13, -0.03, 0.85, 1, 1.35);
        ell(K, 'fur', 0.05, s * 0.1, 0.026, 0.13, 0.8, 0.52, 2.1);
        K.limb('fur', [s * 0.06, 0.48, 0.07], [s * 0.05, 0.38, 0.14], 0.028, 0.024); K.sph('furL', 0.027, s * 0.05, 0.375, 0.145);
        // the ears: long, a pink inside, a dark tip
        ell(K, 'fur', 0.17, s * 0.075, 0.89, -0.01, 0.27, 1, 0.13, 0.08, 0, -s * 0.3);
        ell(K, 'pink', 0.13, s * 0.074, 0.88, 0.008, 0.22, 1, 0.08, 0.08, 0, -s * 0.3);
        ell(K, 'tip', 0.04, s * 0.122, 1.03, -0.02, 0.9, 1, 0.5, 0, 0, -s * 0.3);
      });
      ell(K, 'fur', 0.14, 0, 0.37, -0.02, 1, 1.6, 0.95, -0.12);
      ell(K, 'furL', 0.1, 0, 0.37, 0.07, 0.85, 1.45, 0.6, -0.12);
      K.sph('white', 0.045, 0, 0.12, -0.17);
      K.sph('fur', 0.1, 0, 0.68, 0.03, 0.95, 1, 1.1);
      ell(K, 'furL', 0.05, 0, 0.645, 0.11, 1.15, 0.8, 0.8);
      K.sph('nose', 0.014, 0, 0.665, 0.145, 1.3, 0.8, 1);
      eyes(K, 0.058, 0.7, 0.085, 0.024);
    },

    /* ---------- the river rascals ---------- */
    /* Jackal: seated upright like a dog, a narrow pointed muzzle, tall pointed ears, a bushy tail round its feet */
    jackal: function (K) {
      band(K);
      ell(K, 'fur', 0.15, 0, 0.15, -0.08, 1, 0.95, 1.15);
      [-1, 1].forEach(function (s) {
        ell(K, 'fur', 0.1, s * 0.12, 0.12, -0.04, 0.7, 1.05, 1.3);
        ell(K, 'fur', 0.045, s * 0.12, 0.024, 0.08, 0.9, 0.55, 1.6);
        K.limb('fur', [s * 0.06, 0.46, 0.07], [s * 0.06, 0.04, 0.12], 0.034, 0.027);
        ell(K, 'furL', 0.034, s * 0.06, 0.022, 0.14, 1, 0.6, 1.5);
      });
      ell(K, 'fur', 0.12, 0, 0.41, 0.0, 1, 1.6, 1, 0.12);
      ell(K, 'furD', 0.1, 0, 0.47, -0.07, 1.05, 1.4, 0.8, 0.12);
      ell(K, 'furL', 0.085, 0, 0.5, 0.07, 0.9, 1.4, 0.7, 0.12);
      K.limb('fur', [0, 0.55, 0.02], [0, 0.74, 0.05], 0.075, 0.062);
      // the head
      K.sph('fur', 0.09, 0, 0.8, 0.05);
      ell(K, 'furL', 0.05, 0, 0.76, 0.1, 1.5, 0.9, 1);
      K.cone('fur', 0.044, 0.16, 0, 0.78, 0.18, PI / 2 + 0.08);
      K.cone('furL', 0.034, 0.13, 0, 0.758, 0.17, PI / 2 + 0.2);
      K.sph('nose', 0.018, 0, 0.772, 0.258);
      eyes(K, 0.04, 0.815, 0.12, 0.018);
      [-1, 1].forEach(function (s) { K.cone('fur', 0.036, 0.15, s * 0.055, 0.92, 0.03, 0, 0, -s * 0.18); K.cone('furD', 0.024, 0.11, s * 0.055, 0.915, 0.045, 0, 0, -s * 0.18); });
      // the bushy tail, from the rump round the side to the front, a dark tip
      var c = path(K, [[0, 0.1, -0.22], [0.15, 0.05, -0.25], [0.25, 0.05, -0.1], [0.24, 0.05, 0.07], [0.17, 0.04, 0.18]]);
      taper(K, 'fur', c, function (u) { return 0.03 + 0.03 * Math.sin(PI * Math.min(u, 0.9)); }, 28, 10);
      var e = at(c, 1); K.sph('furD', 0.035, e[0], e[1] + 0.005, e[2]);
    },
    /* Snake: a cobra coiled on the ground, the body rising, the hood spread, the head forward, the forked tongue out */
    cobra: function (K) {
      band(K);
      var pts = [], n = 24, turns = 2.2, t0 = PI / 2 - turns * 2 * PI;
      for (var i = 0; i <= n; i++) { var u = i / n, a = t0 + u * turns * 2 * PI, R = 0.22 - 0.08 * u; pts.push([Math.cos(a) * R, 0.055 + u * 0.15, Math.sin(a) * R - 0.03]); }
      pts.push([0.02, 0.3, 0.1], [0.05, 0.44, 0.08], [-0.03, 0.58, 0.04], [0, 0.72, 0.01], [0, 0.8, 0.0]);
      var c = path(K, pts);
      taper(K, 'body', c, function (u) { return u < 0.06 ? 0.012 + 0.043 * u / 0.06 : u > 0.8 ? 0.055 - (u - 0.8) * 0.06 : 0.055; }, 150, 10);
      // the hood: wide and flat, pale in front with dark throat bands, the spectacle mark on the back
      ell(K, 'body', 0.17, 0, 0.8, 0.0, 1.08, 1.25, 0.22);
      ell(K, 'belly', 0.125, 0, 0.78, 0.026, 0.86, 1.25, 0.2);
      [-1, 1].forEach(function (s) { K.tor('belly', 0.03, 0.008, s * 0.035, 0.86, -0.035, 0, 0, 0); });
      // the head, eyes and tongue
      ell(K, 'body', 0.072, 0, 0.965, 0.07, 1, 0.68, 1.35);
      eyes(K, 0.042, 0.985, 0.125, 0.016);
      K.limb('tongue', [0, 0.945, 0.16], [0, 0.94, 0.21], 0.006, 0.006);
      [-1, 1].forEach(function (s) { K.limb('tongue', [0, 0.94, 0.21], [s * 0.014, 0.935, 0.235], 0.005, 0.004); });
    },
    /* Dark cave: a rocky mound with crags, an arch of stones round a dark opening on the front */
    cave: function (K) {
      band(K);
      K.lathe('rock', [[0.38, 0], [0.375, 0.1], [0.35, 0.24], [0.3, 0.4], [0.23, 0.54], [0.15, 0.66], [0.08, 0.74], [0, 0.77]], 0);
      [[1.9, 0.2, 0.3, 0.13], [3.3, 0.17, 0.3, 0.12], [4.5, 0.22, 0.3, 0.13], [5.6, 0.16, 0.29, 0.11], [0.6, 0.45, 0.22, 0.12], [2.5, 0.5, 0.2, 0.13], [4.0, 0.48, 0.21, 0.12], [5.3, 0.52, 0.18, 0.11]]
        .forEach(function (b, j) { K.dodec(j % 2 ? 'rock2' : 'rock', b[3], Math.cos(b[0]) * b[2], b[1], Math.sin(b[0]) * b[2], j * 0.7, j * 1.3); });
      // the peak: a crag of three boulders, off to one side
      K.dodec('rock2', 0.15, 0.05, 0.76, -0.04, 0.3, 0.5); K.dodec('rock', 0.11, -0.06, 0.86, 0.0, 1.1, 0.2); K.dodec('rock2', 0.08, 0.06, 0.92, 0.02, 0.6, 1.4);
      // the opening: big and dark, with an arch of stones round it
      ell(K, 'hole', 0.19, 0, 0.2, 0.3, 0.92, 1.08, 0.45);
      for (var i = 0; i <= 6; i++) { var f = i / 6 * PI; K.dodec(i % 2 ? 'rock' : 'rock2', 0.065, Math.cos(f) * 0.205, 0.05 + Math.sin(f) * 0.235, 0.3 - Math.sin(f) * 0.02, i * 0.9, i * 0.4); }
      [[-0.3, 0.03, 0.22], [0.27, 0.03, 0.24], [0.12, 0.025, 0.36]].forEach(function (p, j) { K.dodec('rock2', 0.04, p[0], p[1], p[2], j, j * 2); });
    },
    /* Crow (an Indian house crow): perched on a river stone, glossy black with a grey nape and a thick beak */
    crow: function (K) {
      band(K);
      ell(K, 'stone', 0.17, 0, 0.1, 0, 1.25, 0.62, 1.1);
      [-1, 1].forEach(function (s) {
        K.limb('leg', [s * 0.05, 0.34, 0.0], [s * 0.055, 0.19, 0.04], 0.017, 0.014);
        [-0.5, 0, 0.5].forEach(function (t) { K.limb('leg', [s * 0.055, 0.19, 0.04], [s * 0.055 + Math.sin(t) * 0.05, 0.185, 0.04 + Math.cos(t) * 0.06], 0.011, 0.008); });
      });
      ell(K, 'feather', 0.17, 0, 0.5, -0.01, 0.85, 1.45, 0.9, 0.45);
      ell(K, 'feather', 0.13, 0, 0.33, -0.21, 0.55, 1.5, 0.16, -0.95);
      [-1, 1].forEach(function (s) { ell(K, 'wing', 0.15, s * 0.115, 0.48, -0.05, 0.3, 1.4, 0.75, 0.5, 0, s * 0.05); });
      ell(K, 'nape', 0.115, 0, 0.73, 0.04, 1, 1.15, 1);
      K.sph('feather', 0.11, 0, 0.86, 0.08);
      K.cone('beak', 0.046, 0.18, 0, 0.845, 0.26, PI / 2 + 0.12);
      ell(K, 'beak', 0.04, 0, 0.865, 0.2, 0.9, 0.7, 1.4);
      eyes(K, 0.058, 0.89, 0.15, 0.02);
    },
    /* Crocodile: the head and open jaws raised, teeth, eyes on top, the long scaly body and tail curled round the base */
    croc: function (K) {
      band(K);
      var c = path(K, [[-0.15, 0.022, 0.22], [-0.25, 0.035, 0.06], [-0.22, 0.05, -0.14], [-0.06, 0.065, -0.25], [0.13, 0.075, -0.22], [0.24, 0.085, -0.06], [0.2, 0.1, 0.1], [0.08, 0.17, 0.17], [0.015, 0.33, 0.15], [0, 0.5, 0.12], [0, 0.66, 0.1]]);
      taper(K, 'skin', c, function (u) { return u < 0.55 ? 0.018 + 0.067 * u / 0.55 : u < 0.8 ? 0.085 + 0.03 * (u - 0.55) / 0.25 : 0.115 - 0.03 * (u - 0.8) / 0.2; }, 60, 12);
      // the scutes: a row of ridges along the back and tail
      for (var i = 0; i < 16; i++) {
        var u = 0.08 + i * 0.045, p = at(c, u), r = u < 0.55 ? 0.018 + 0.067 * u / 0.55 : 0.085 + 0.03 * (u - 0.55) / 0.25;
        if (u > 0.78) { K.cone('scute', 0.022, 0.05, p[0], p[1], p[2] - r, -PI / 2); continue; }
        K.cone('scute', 0.016 + r * 0.15, 0.03 + r * 0.25, p[0], p[1] + r * 0.9, p[2]);
      }
      // the pale belly up the front of the raised chest
      ell(K, 'skinL', 0.1, 0, 0.42, 0.19, 0.62, 2.2, 0.42);
      // legs: front legs down in front, hind legs splayed on the ground
      [-1, 1].forEach(function (s) {
        leg(K, 'skin', [[s * 0.08, 0.3, 0.17], [s * 0.15, 0.15, 0.24], [s * 0.15, 0.03, 0.27]], 0.04, 0.032);
        ell(K, 'skin', 0.04, s * 0.15, 0.018, 0.3, 1.1, 0.45, 1.3);
      });
      [[0.22, 0.08, -0.03, 0.34, 0.02, 0.05], [-0.23, 0.06, -0.02, -0.34, 0.02, 0.04]].forEach(function (l) { leg(K, 'skin', [[l[0], l[1], l[2]], [l[3], l[4] + 0.03, l[5]]], 0.04, 0.032); ell(K, 'skin', 0.04, l[3], 0.018, l[5] + 0.02, 1.1, 0.45, 1.3); });
      // the head: the upper jaw raised 40 degrees, the lower jaw open, a pink mouth and white teeth
      var H = [0, 0.7, 0.11], du = [0, Math.sin(0.7), Math.cos(0.7)], dl = [0, Math.sin(-0.2), Math.cos(-0.2)];
      var along = function (d, s, o) { return [H[0] + d[0] * s + (o ? o[0] : 0), H[1] + d[1] * s + (o ? o[1] : 0), H[2] + d[2] * s + (o ? o[2] : 0)]; };
      K.sph('skin', 0.095, H[0], H[1] - 0.01, H[2] - 0.03, 1, 0.9, 1);
      var up = along(du, 0.16), lo = along(dl, 0.14, [0, -0.03, 0]);
      ell(K, 'skin', 0.17, up[0], up[1], up[2], 0.5, 0.3, 1, -0.7);
      ell(K, 'skin', 0.155, lo[0], lo[1], lo[2], 0.45, 0.26, 1, 0.2);
      var mo = along([0, Math.sin(0.25), Math.cos(0.25)], 0.12, [0, -0.01, 0]);
      ell(K, 'mouth', 0.14, mo[0], mo[1], mo[2], 0.42, 0.12, 0.95, -0.25);
      var nt = along(du, 0.31, [0, 0.03, -0.02]);
      [-1, 1].forEach(function (s) { K.sph('scute', 0.011, s * 0.016, nt[1] - 0.012, nt[2] + 0.004); });
      for (i = 0; i < 5; i++) {
        var s0 = 0.08 + i * 0.045;
        [-1, 1].forEach(function (s) {
          var w = 0.07 * (1 - s0 / 0.4);
          var a = along(du, s0, [s * w, -0.03 * Math.cos(0.7), 0.03 * Math.sin(0.7)]); K.limb('teeth', a, [a[0], a[1] - 0.04 * Math.cos(0.7), a[2] + 0.04 * Math.sin(0.7)], 0.011, 0.002);
          var b = along(dl, s0, [s * w * 0.95, -0.005, 0]); K.limb('teeth', b, [b[0], b[1] + 0.035, b[2] + 0.007], 0.01, 0.002);
        });
      }
      // the eyes, raised on top of the head behind the jaw
      [-1, 1].forEach(function (s) { var e = along(du, 0.03, [s * 0.045, 0.06, -0.02]); K.sph('skin', 0.032, e[0], e[1], e[2]); K.sph('iris', 0.024, e[0], e[1] + 0.006, e[2] + 0.014); K.box('eye', 0.008, 0.03, 0.008, e[0], e[1] + 0.006, e[2] + 0.036); });
    },
    /* Mouse: sitting up on its hind legs, holding a grain, big round ears, the long tail round the front of the base */
    mouse: function (K) {
      band(K);
      [-1, 1].forEach(function (s) { ell(K, 'pink', 0.04, s * 0.075, 0.02, 0.1, 0.8, 0.45, 1.8); });
      ell(K, 'fur', 0.15, 0, 0.17, -0.02, 1.05, 1, 1.05);
      ell(K, 'fur', 0.13, 0, 0.44, 0, 0.95, 1.65, 0.95);
      ell(K, 'furL', 0.1, 0, 0.4, 0.07, 0.85, 1.5, 0.6);
      [-1, 1].forEach(function (s) { K.limb('fur', [s * 0.07, 0.56, 0.06], [s * 0.022, 0.52, 0.14], 0.024, 0.02); K.sph('pink', 0.019, s * 0.022, 0.52, 0.148); });
      ell(K, 'grain', 0.026, 0, 0.545, 0.165, 0.8, 1.3, 0.8);
      // the head: a pointed snout, a pink nose, big round ears
      K.sph('fur', 0.1, 0, 0.75, 0.03);
      K.cone('fur', 0.062, 0.13, 0, 0.73, 0.14, PI / 2 + 0.12);
      K.sph('nose', 0.018, 0, 0.722, 0.205);
      eyes(K, 0.045, 0.78, 0.1, 0.02);
      [-1, 1].forEach(function (s) { ell(K, 'fur', 0.092, s * 0.092, 0.875, 0.0, 1, 1, 0.25, 0, 0, -s * 0.25); ell(K, 'pink', 0.068, s * 0.092, 0.87, 0.014, 1, 1, 0.2, 0, 0, -s * 0.25); });
      // the tail, from behind round the side to the front
      taper(K, 'pink', path(K, [[0, 0.06, -0.15], [0.18, 0.02, -0.2], [0.28, 0.018, 0.0], [0.2, 0.018, 0.2], [0.04, 0.018, 0.26]]), function (u) { return 0.02 - u * 0.009; }, 32, 8);
    }
  };

  /* natural animal colours (3D-D8); the trim is the set palette's forest green (pw) and river brown-orange (pb) in themes.js */
  var F = '#4f8f1f', R = '#e08a3a';
  var CAST = {
    w: {
      k: ['lion', { trim: F, fur: '#e2b15f', furL: '#f3dcae', furD: '#8a5a2a', mane: '#b5732a', nose: '#5a3424', gem: '#2f8f3a' }],
      q: ['peacock', { trim: F, fan: '#4f9a42', fan2: '#7a8a3a', eyeG: '#d8b43c', eyeB: '#1f86b8', eyeC: '#0e1f4d', body: '#1f62c4', wing: '#c9a679', leg: '#9a8c80', beak: '#d9ccb0' }],
      r: ['banyan', { trim: F, bark: '#7a5a3c', root: '#b39570', leaf: '#4f9a34', leaf2: '#6fb84a', leaf3: '#5aa83c' }],
      b: ['owl', { trim: F, fur: '#c49a68', furL: '#f2e5c8', wing: '#8a6440', face: '#f6eedc', iris: '#f5b21a', beak: '#6a5a46', claw: '#5a4a3a', wood: '#7a5532', woodL: '#d8b88a' }],
      n: ['monkey', { trim: F, fur: '#bdb6a8', furL: '#e2dccf', skinD: '#26211f', iris: '#d08a2a', fruit: '#4a2a5e' }],
      p: ['hare', { trim: F, fur: '#cfae84', furL: '#f3e9d8', pink: '#e7a3a0', tip: '#2a2420', nose: '#b56a68' }]
    },
    b: {
      k: ['jackal', { trim: R, fur: '#7d6448', furL: '#b89c78', furD: '#3a2c20', nose: '#14100c' }],
      q: ['cobra', { trim: R, body: '#3a3226', belly: '#c4aa6c', bodyD: '#1c1712', tongue: '#c22a2a' }],
      r: ['cave', { trim: R, rock: '#4a4038', rock2: '#5c5248', hole: '#080604' }],
      b: ['crow', { trim: R, feather: '#1b1b22', wing: '#262632', nape: '#5c5c64', beak: '#0e0e12', leg: '#1a1a1e', stone: '#8a8274' }],
      n: ['croc', { trim: R, skin: '#4b5a30', skinL: '#a9a26a', scute: '#38441f', mouth: '#c4675c', teeth: '#f6f0de', iris: '#e2c02a' }],
      p: ['mouse', { trim: R, fur: '#5e5048', furL: '#9c8b7e', pink: '#d99a94', grain: '#e8cf8a', nose: '#c46f74' }]
    }
  };
  var MAT = { trim: [0.5, 0.05], fur: [0.85, 0], furL: [0.8, 0], furD: [0.85, 0], mane: [0.9, 0], nose: [0.4, 0], iris: [0.25, 0], face: [0.85, 0],
    fan: [0.45, 0.15], fan2: [0.5, 0.15], eyeG: [0.35, 0.35], eyeB: [0.3, 0.3], eyeC: [0.3, 0], body: [0.35, 0.2], wing: [0.5, 0.05], leg: [0.6, 0], beak: [0.4, 0],
    bark: [0.9, 0], root: [0.85, 0], leaf: [0.75, 0], leaf2: [0.75, 0], leaf3: [0.75, 0], claw: [0.5, 0], woodL: [0.8, 0],
    skinD: [0.6, 0], fruit: [0.35, 0], pink: [0.6, 0], tip: [0.8, 0], belly: [0.55, 0], bodyD: [0.6, 0], tongue: [0.5, 0],
    rock: [0.95, 0], rock2: [0.95, 0], hole: [1, 0], feather: [0.35, 0.2], nape: [0.8, 0], skin: [0.6, 0.05], skinL: [0.6, 0], scute: [0.65, 0],
    mouth: [0.5, 0], teeth: [0.35, 0], grain: [0.6, 0] };
  Rama3D.register('panchatantra', { chars: C, cast: CAST, mat: MAT });
})();
