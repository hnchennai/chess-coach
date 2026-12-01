/* ---------- Norse Sagas 3D figures (slice N3D): Asgard against the giants of Jotunheim. Painted statues as for Greek:
   skin tones and coloured clothes; Asgard in steel blue, grey and gold, the giants' side in icy blue, fire orange for Surtr
   (3D-D18). No horned helmets on the Asgard side; horns only on the giants' side (3D-D19). Original designs built from
   simple shapes with the kit in ramayana3d.js, no likeness to any film, comic or game character. No model files. Each
   figure stands at y = 0, about 1 unit tall, facing +z. ---------- */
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
  /* a tube along a curve whose radius changes along it (rf: a number, or a function of 0..1): snakes, horns, tails, stems */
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
  /* parts built by fn in their own kit, then turned (rx, then ry round y) and moved by off into K */
  function into(K, fn, ry, off, rx) {
    var S = new Kit(); S.T = K.T; fn(S);
    Object.keys(S.p).forEach(function (key) { S.p[key].forEach(function (g) { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(off[0], off[1], off[2]); K.add(key, g); }); });
  }
  /* a flat shape (points in x, y) given depth, centred on z = 0 */
  function slab(K, key, pts, depth) {
    var s = new K.T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    var g = new K.T.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return K.add(key, g);
  }
  /* a six-sided point: ice, icicles, tower tops */
  function spike(K, key, r, h, x, y, z, rx, ry, rz) {
    var g = new K.T.ConeGeometry(r, h, 6); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return K.add(key, g);
  }
  /* a sheet seen from both sides (cloaks): the shape, and the same shape turned inside out */
  function both(K, key, g) {
    K.add(key, g);
    var h = g.toNonIndexed(), p = h.attributes.position.array, n = h.attributes.normal.array, i, j, t;
    for (i = 0; i < p.length; i += 9) for (j = 0; j < 3; j++) { t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; t = n[i + 3 + j]; n[i + 3 + j] = n[i + 6 + j]; n[i + 6 + j] = t; }
    for (i = 0; i < n.length; i++) n[i] = -n[i];
    return K.add(key, h);
  }
  function v2(K, pts) { return pts.map(function (p) { return new K.T.Vector2(Math.max(0.0005, p[0]), p[1]); }); }
  /* the radius of a lathe profile at height y */
  function rAt(prof, y) { for (var i = 1; i < prof.length; i++) { var a = prof[i - 1], b = prof[i]; if (y >= a[1] && y <= b[1] && b[1] > a[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return prof[0][0]; }
  /* small eyes, no catch light (the horse, the wolf, the raven, the dragon) */
  function dots(K, key, x, y, z, r) { [-1, 1].forEach(function (s) { K.sph(key, r, s * x, y, z); }); }

  /* ---------- people: a painted statue in a long robe, or a short tunic over trousers (or bare legs) ----------
     o: robe (the long robe, or the tunic skirt), top (torso), skin, hem, belt (part keys); short (a tunic to the knee):
     legs (trousers, or o.skin for bare legs), boot, wrap (leg wraps); broad (a strong build, or below 1 a slim one);
     sleeve (the upper arm), longSleeve (the sleeve to the wrist), hand (gloves); arms: two arms, each { e, h } (elbow and
     hand). Returns the two hand points. */
  var ROBE = [[0.215, 0], [0.226, 0.022], [0.205, 0.14], [0.182, 0.3], [0.168, 0.44], [0, 0.44]];
  function person(K, o) {
    var R = o.broad || 1;
    if (o.short) {
      K.lathe(o.robe, [[0, 0.25], [0.19 * R, 0.25], [0.2 * R, 0.27], [0.18 * R, 0.38], [0.168 * R, 0.44], [0, 0.44]], 0);
      if (o.hem) K.tor(o.hem, 0.196 * R, 0.012, 0, 0.262, 0, PI / 2);
      [-1, 1].forEach(function (s) {
        var hip = [s * 0.075 * R, 0.33, 0], ank = [s * 0.08 * R, 0.05, 0.02];
        K.limb(o.legs || o.skin, hip, ank, 0.055 * R, 0.042 * R);
        if (o.wrap) for (var i = 0; i < 4; i++) K.tor(o.wrap, 0.046 * R - i * 0.002, 0.008, ank[0], 0.08 + i * 0.035, 0.018, PI / 2 - 0.25, 0, 0);
        if (o.boot) K.limb(o.boot, [ank[0], 0.1, 0.017], [ank[0], 0.035, 0.02], 0.048 * R, 0.047 * R);
        ell(K, o.boot || o.foot || o.skin, 0.044 * R, ank[0], 0.024, 0.06, 0.95, 0.55, 1.55);
      });
    } else {
      K.lathe(o.robe, [[0, 0]].concat(ROBE), 0);
      // the folds: ridges down the front and sides of the robe
      [-0.62, -0.31, 0, 0.31, 0.62].forEach(function (a) {
        var t = rAt(ROBE, 0.4), b = rAt(ROBE, 0.03);
        K.limb(o.robe, [Math.sin(a) * t, 0.4, Math.cos(a) * t], [Math.sin(a * 1.1) * b, 0.025, Math.cos(a * 1.1) * b], 0.01, 0.018);
      });
      if (o.hem) K.tor(o.hem, 0.224, 0.014, 0, 0.026, 0, PI / 2);
    }
    K.lathe(o.top || o.robe, [[0, 0.42], [0.165 * R, 0.42], [0.18 * R, 0.5], [0.172 * R, 0.58], [0.12 * R, 0.645], [0.06, 0.67], [0, 0.67]], 0);
    K.tor(o.belt, 0.17 * R, 0.018, 0, 0.44, 0, PI / 2);
    K.cyl(o.skin, 0.05, 0.056, 0.09, 0, 0.69, 0);
    var shX = 0.17 * R, shY = 0.6, aR = Math.max(R, 0.9), ends = [];
    [-1, 1].forEach(function (s, i) {
      var sh = [s * shX, shY, 0], a = o.arms[i], el = a.e, hd = a.h, up = o.sleeve || o.top || o.robe, lo = o.longSleeve ? up : o.skin;
      K.sph(up, 0.056 * aR, sh[0], sh[1], sh[2]);
      K.limb(up, sh, el, 0.048 * aR, 0.044 * aR);
      K.sph(lo, 0.044 * aR, el[0], el[1], el[2]);
      K.limb(lo, el, hd, 0.043 * aR, 0.038 * aR);
      K.sph(o.hand || o.skin, 0.043 * aR, hd[0], hd[1], hd[2]);
      ends.push(hd);
    });
    return ends;
  }
  /* a long cloak hanging behind from the shoulders, seen from both sides, a mantle on the shoulders and its front edges */
  function cloak(K, key, R, low) {
    var g = new K.T.CylinderGeometry(0.2 * R, 0.29 * R, 0.62 - (low || 0), 16, 1, true, PI / 2 + 0.22, PI - 0.44); g.translate(0, 0.34 + (low || 0) / 2, -0.035);
    both(K, key, g);
    ell(K, key, 0.2 * R, 0, 0.605, -0.035, 1.05, 0.4, 0.85);
    [-1, 1].forEach(function (s) { K.limb(key, [s * 0.16 * R, 0.62, 0.02], [s * 0.27 * R, 0.04 + (low || 0), -0.04], 0.022, 0.03); });
  }
  /* a full curly beard below the mouth, wrapping the jaw, and a moustache; long: down to the chest */
  function beard(K, key, y, r, long) {
    K.sph(key, r * 0.56, 0, y - r * 0.86, r * 0.45, 1.05, 1.08, 0.75);
    [-1, 1].forEach(function (s) { K.sph(key, r * 0.36, s * r * 0.55, y - r * 0.5, r * 0.32, 0.9, 1.25, 0.9); });
    [[-0.36, -1.18], [0, -1.32], [0.36, -1.18], [-0.2, -0.95], [0.2, -0.95]].forEach(function (p) { K.sph(key, r * 0.17, p[0] * r, y + p[1] * r, r * 0.66); });
    [-1, 1].forEach(function (s) { ell(K, key, r * 0.17, s * r * 0.16, y - r * 0.27, r * 0.88, 1.5, 0.5, 0.6, 0, 0, s * 0.35); });
    if (long) { ell(K, key, r * 0.48, 0, y - r * 1.55, r * 0.62, 0.95, 1.35, 0.55); K.cone(key, r * 0.3, r * 0.6, 0, y - r * 2.2, r * 0.66, PI); }
  }
  /* a head without the kit's face, for the faces made here (Loki's sly smile) */
  function noggin(K, y, r, skin, hair) {
    K.sph(skin, r, 0, y, 0);
    K.sph(hair, r * 1.03, 0, y + r * 0.04, -r * 0.12, 1, 1, 0.95);
    var bang = new K.T.SphereGeometry(r * 1.04, 20, 10, 0, PI * 2, 0, 0.7); bang.translate(0, y + r * 0.02, 0); K.add(hair, bang);
    [-1, 1].forEach(function (s) { K.sph(skin, r * 0.2, s * r * 0.98, y - r * 0.05, 0); });
  }
  /* a gold circlet round the head with small points at the front */
  function circlet(K, key, y, r, n) {
    K.tor(key, r * 1.0, r * 0.06, 0, y + r * 0.45, -r * 0.04, PI / 2);
    for (var i = 0; i < n; i++) { var a = (i - (n - 1) / 2) * 0.42; K.cone(key, r * 0.08, r * 0.26, Math.sin(a) * r * 0.99, y + r * 0.62, Math.cos(a) * r * 0.99 - r * 0.04); }
  }

  /* ---------- Asgard ---------- */
  var C = {
    /* King Odin: a long grey beard, a patch over his left eye, a grey robe under a steel blue cloak, a gold circlet, the
       spear Gungnir in his right hand and a raven on his left shoulder */
    odin: function (K) {
      cloak(K, 'cloak', 1);
      var e = person(K, { robe: 'robe', skin: 'skin', hem: 'gold', belt: 'gold',
        arms: [{ e: [-0.22, 0.45, 0.07], h: [-0.13, 0.41, 0.16] }, { e: [0.26, 0.47, 0.05], h: [0.27, 0.6, 0.1] }] });
      var y = 0.86, r = 0.165;
      ell(K, 'hair', r, 0, y - r * 0.5, -r * 0.5, 1.0, 1.35, 0.6);
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'calm', earrings: false });
      beard(K, 'beard', y, r, true);
      circlet(K, 'gold', y, r, 5);
      // the eye patch over his left eye, its strap up across the forehead
      ell(K, 'patch', r * 0.27, -r * 0.36, y + r * 0.09, r * 0.94, 1, 0.85, 0.34);
      K.tor('strap', r * 1.02, r * 0.035, 0, y + r * 0.3, -r * 0.02, PI / 2, 0, 0.6);
      // Gungnir: a long spear, a gold collar and a gold leaf-shaped point
      var h = e[1];
      K.limb('spear', [h[0], 0.0, h[2]], [h[0], 1.27, h[2]], 0.013, 0.012);
      K.cyl('gold', 0.018, 0.018, 0.05, h[0], 1.26, h[2]);
      ell(K, 'gold', 0.036, h[0], 1.335, h[2], 0.55, 2.1, 0.35);
      // the raven on his left shoulder, looking forward
      var x = -0.2, ry = 0.68;
      ell(K, 'raven', 0.05, x, ry, -0.005, 0.8, 0.85, 1.45, -0.3);
      K.sph('raven', 0.034, x, ry + 0.06, 0.045);
      K.cone('beak', 0.012, 0.05, x, ry + 0.055, 0.095, PI / 2);
      ell(K, 'raven', 0.04, x, ry - 0.025, -0.085, 0.7, 0.22, 1.4, 0.5);
      [-1, 1].forEach(function (s) { ell(K, 'raven', 0.04, x + s * 0.035, ry + 0.005, -0.01, 0.35, 0.8, 1.35, -0.35); K.sph('white', 0.007, x + s * 0.024, ry + 0.07, 0.065); });
    },
    /* Queen Freyja: long fair braids, a gold necklace (Brisingamen), a pale gown with a steel blue apron dress and its gold
       brooches, a grey falcon-feather cloak and a gold circlet */
    freyja: function (K, T) {
      cloak(K, 'cloak', 0.95, 0.12);
      [-1, 1].forEach(function (s) { for (var i = 0; i < 5; i++) ell(K, 'cloak', 0.05, s * (0.08 + i * 0.035), 0.64 - i * 0.012, -0.11 + i * 0.012, 0.6, 0.35, 1, 0, 0, s * 0.3); });
      var e = person(K, { robe: 'robe', skin: 'skin', hem: 'gold', belt: 'gold',
        arms: [{ e: [-0.21, 0.45, 0.08], h: [-0.06, 0.43, 0.2] }, { e: [0.21, 0.45, 0.08], h: [0.06, 0.43, 0.2] }] });
      void e;
      // the apron dress: a steel blue panel down the front, hung from two oval gold brooches
      var AP = [[0.236, 0.06], [0.232, 0.14], [0.208, 0.3], [0.19, 0.44], [0.192, 0.5], [0.182, 0.58]];
      K.add('apron', new T.LatheGeometry(v2(K, AP), 12, -0.85, 1.7));
      [-1, 1].forEach(function (s) { ell(K, 'gold', 0.03, s * 0.075, 0.585, 0.165, 1, 1.35, 0.45); });
      var y = 0.86, r = 0.16;
      ell(K, 'hair', r, 0, y - r * 0.55, -r * 0.45, 1.02, 1.5, 0.6);
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'smile', earrings: false });
      circlet(K, 'gold', y, r, 3);
      K.sph('gem', r * 0.1, 0, y + r * 0.55, r * 0.97);
      // the braids: plaited, from behind the ears down over the chest, gold bands at the ends
      [-1, 1].forEach(function (s) {
        var c = path(K, [[s * 0.135, 0.88, 0.0], [s * 0.158, 0.76, 0.075], [s * 0.132, 0.62, 0.15], [s * 0.118, 0.47, 0.178]]);
        for (var i = 0; i <= 10; i++) { var p = at(c, i / 10), w = 0.033 - i * 0.0012; ell(K, 'braid', w, p[0] + (i % 2 ? 0.009 : -0.009) * s, p[1], p[2], 1, 1.3, 0.9, 0, 0, (i % 2 ? 0.4 : -0.4)); }
        var q = at(c, 1); K.cyl('gold', 0.022, 0.022, 0.02, q[0], q[1] - 0.035, q[2]);
        ell(K, 'braid', 0.02, q[0], q[1] - 0.065, q[2], 1, 1.5, 1);
      });
      // Brisingamen: a gold necklace with drops and amber stones
      K.tor('necklace', 0.09, 0.013, 0, 0.645, 0.03, PI / 2 - 0.38);
      [-0.45, 0, 0.45].forEach(function (a) { var x = Math.sin(a) * 0.09, z = 0.03 + Math.cos(a) * 0.084; ell(K, 'necklace', 0.016, x, 0.6 + Math.abs(a) * 0.03, z + 0.01, 0.9, 1.5, 0.6); K.sph('gem', 0.01, x, 0.6 + Math.abs(a) * 0.03, z + 0.02); });
    },
    /* Rook, the Longship: a long low hull, a carved dragon head on the prow and a curled stern, round shields along both
       sides, a mast with a striped square sail and a gold weather vane. Built side on, prow to +x, then turned to the player. */
    longship: function (K, T) {
      into(K, function (S) {
        var hull = new T.SphereGeometry(1, 26, 8, 0, PI * 2, PI / 2, PI / 2); hull.scale(0.42, 0.21, 0.15); hull.translate(0, 0.21, 0); S.add('hull', hull);
        var deck = new T.CircleGeometry(1, 26); deck.rotateX(-PI / 2); deck.scale(0.41, 1, 0.145); deck.translate(0, 0.195, 0); S.add('deck', deck);
        // the strakes and the gunwale: lines along both sides
        var beam = function (x, y) { var q = 1 - Math.pow((0.21 - y) / 0.21, 2) - x * x / (0.42 * 0.42) * (1 - Math.pow((0.21 - y) / 0.21, 2)); return 0.15 * Math.sqrt(Math.max(q, 0)); };
        [0.205, 0.15, 0.09].forEach(function (yy, j) {
          var f = Math.sqrt(1 - Math.pow((0.21 - yy) / 0.21, 2)), L = 0.42 * f;
          [-1, 1].forEach(function (s) {
            var pts = []; for (var i = 0; i <= 8; i++) { var x = -L * 0.97 + i / 8 * L * 1.94; pts.push([x, yy, s * (beam(x, yy) + 0.004)]); }
            taper(S, 'hull2', path(S, pts), j ? 0.008 : 0.013, 16, 5);
          });
        });
        // the stem at the prow, rising to the dragon head; the stern post, curling in
        taper(S, 'hull2', path(S, [[0.37, 0.14, 0], [0.45, 0.24, 0], [0.49, 0.37, 0], [0.5, 0.48, 0]]), function (u) { return 0.03 - u * 0.008; }, 14, 8);
        taper(S, 'hull2', path(S, [[-0.37, 0.14, 0], [-0.45, 0.25, 0], [-0.48, 0.39, 0], [-0.44, 0.48, 0], [-0.4, 0.45, 0]]), function (u) { return 0.028 - u * 0.016; }, 16, 8);
        // the dragon head, looking forward, jaws open, a crest down its neck
        ell(S, 'dragon', 0.05, 0.53, 0.55, 0, 1.5, 0.95, 0.85, 0, 0, -0.15);
        ell(S, 'dragon', 0.035, 0.6, 0.545, 0, 1.45, 0.75, 0.75);
        ell(S, 'dragon', 0.03, 0.585, 0.505, 0, 1.55, 0.45, 0.7, 0, 0, -0.3);
        [[0.47, 0.6], [0.44, 0.55], [0.43, 0.49]].forEach(function (p, i) { S.cone('dragon', 0.018, 0.07 - i * 0.01, p[0], p[1], 0, 0, 0, 0.9 + i * 0.2); });
        [-1, 1].forEach(function (s) { S.cone('dragon', 0.012, 0.06, 0.52, 0.605, s * 0.025, -s * 0.3, 0, 0.6); });
        [-1, 1].forEach(function (s) { S.sph('eye', 0.011, 0.565, 0.57, s * 0.034); });
        // the shields along both sides, steel blue and yellow in turn, iron bosses
        [-1, 1].forEach(function (s) {
          [-0.28, -0.14, 0, 0.14, 0.28].forEach(function (x, i) {
            var z = s * (beam(x, 0.21) + 0.01), g = new T.CylinderGeometry(0.055, 0.055, 0.012, 12); g.rotateX(PI / 2); g.translate(x, 0.215, z);
            S.add((i + (s > 0 ? 0 : 1)) % 2 ? 'shield2' : 'shield', g);
            S.sph('iron', 0.014, x, 0.215, z + s * 0.008);
          });
        });
        // the mast, the ropes and the gold weather vane
        S.cyl('mast', 0.016, 0.02, 0.82, 0, 0.6, 0);
        S.limb('rope', [0, 0.98, 0], [0.47, 0.3, 0], 0.004, 0.004); S.limb('rope', [0, 0.98, 0], [-0.46, 0.32, 0], 0.004, 0.004);
        slab(S, 'gold', [[0, 0], [0.09, 0.0], [0.1, 0.035], [0.05, 0.075], [0, 0.075], [0, 0]], 0.006).translate(0.016, 1.0, 0);
        S.sph('gold', 0.018, 0, 1.08, 0); S.cyl('gold', 0.006, 0.006, 0.08, 0, 1.04, 0);
        // the square sail, braced across the ship: white with three steel blue stripes, on a yard
        into(S, function (Q) {
          Q.box('sail', 0.008, 0.45, 0.5, 0.03, 0.665, 0);
          [-0.15, 0, 0.15].forEach(function (z) { Q.box('stripe', 0.012, 0.45, 0.07, 0.03, 0.665, z); });
          Q.limb('mast', [0.03, 0.9, -0.28], [0.03, 0.9, 0.28], 0.011, 0.011);
        }, -0.8, [0, 0, 0]);
      }, -0.45, [0, 0, 0]);
    },
    /* Bishop Thor: a red beard, a winged iron helmet, a steel blue tunic over grey trousers, the gold belt of strength,
       iron gloves, the hammer raised high in his right hand */
    thor: function (K) {
      var e = person(K, { short: 1, robe: 'tunic', top: 'tunic', sleeve: 'tunic', longSleeve: 1, legs: 'trousers', boot: 'boot', skin: 'skin', hand: 'iron', belt: 'gold', broad: 1.15,
        arms: [{ e: [-0.3, 0.46, -0.02], h: [-0.2, 0.41, 0.08] }, { e: [0.32, 0.77, 0.03], h: [0.31, 0.96, 0.05] }] });
      K.tor('gold', 0.198, 0.026, 0, 0.44, 0, PI / 2);
      K.box('gold', 0.06, 0.05, 0.02, 0, 0.44, 0.2);
      var y = 0.86, r = 0.165;
      ell(K, 'hair', r, 0, y - r * 0.35, -r * 0.45, 1.02, 1.1, 0.7);
      head(K, { y: y, r: r, skin: 'skin', brows: 'angry', mouth: 'calm', earrings: false });
      beard(K, 'beard', y, r, false);
      // the helmet: an iron cap, a gold band and ridge, a feathered wing on each side
      var cap = new K.T.SphereGeometry(r * 1.1, 20, 9, 0, PI * 2, 0, PI * 0.45); cap.translate(0, y + r * 0.05, -r * 0.03); K.add('helmet', cap);
      K.tor('gold', r * 1.07, r * 0.07, 0, y + r * 0.3, -r * 0.03, PI / 2);
      K.tor('gold', r * 1.12, r * 0.05, 0, y + r * 0.05, -r * 0.03, 0, PI / 2, 0, PI);
      [-1, 1].forEach(function (s) {
        var b = [s * r * 0.98, y + r * 0.5, -r * 0.08];
        for (var i = 0; i < 5; i++) { var a = 0.2 + i * 0.22, L = 0.17 - i * 0.018; ell(K, 'wing', L / 2, b[0] + s * Math.sin(a) * L / 2, b[1] + Math.cos(a) * L / 2, b[2] - i * 0.006, 0.24, 1, 0.12, 0, 0, -s * a); }
        K.sph('gold', r * 0.13, b[0], b[1], b[2]);
      });
      // Mjolnir: a short handle, the iron head across, gold bands on it
      var h = e[1];
      K.limb('wood', [h[0], h[1] - 0.06, h[2]], [h[0], h[1] + 0.1, h[2]], 0.017, 0.017);
      K.tor('wood', 0.018, 0.006, h[0], h[1] - 0.075, h[2], 0, 0, 0);
      K.box('hammer', 0.17, 0.095, 0.1, h[0], h[1] + 0.145, h[2]);
      [-1, 1].forEach(function (s) { K.box('gold', 0.012, 0.1, 0.105, h[0] + s * 0.06, h[1] + 0.145, h[2]); });
    },
    /* Knight Sleipnir: a grey horse with eight legs, standing, the legs in pairs (two at each corner) so that all eight
       show from the player's side; a steel blue bridle and saddle cloth with gold. Built side on, head to +x, then turned. */
    sleipnir: function (K) {
      into(K, function (H) {
        ell(H, 'horse', 0.17, 0, 0.47, 0, 2.0, 0.85, 0.75);
        ell(H, 'horse', 0.12, 0.24, 0.5, 0, 1.1, 1.05, 1.0);
        ell(H, 'horse', 0.13, -0.25, 0.51, 0, 1.15, 1.0, 1.0);
        // eight legs: a pair at each corner, near side and far side
        [-1, 1].forEach(function (s) {
          [0.32, 0.168, -0.168, -0.32].forEach(function (x, i) {
            var z = s * 0.09, top = [x * 0.92, 0.44, z * 0.85], kn = [x + (i < 2 ? 0.012 : -0.012), 0.23, z], ft = [x, 0.075, z];
            H.limb('horse', top, kn, 0.042, 0.03); H.sph('horse', 0.031, kn[0], kn[1], kn[2]);
            H.limb('horse', kn, ft, 0.027, 0.023); H.sph('mane', 0.026, ft[0], ft[1], ft[2]);
            H.cyl('hoof', 0.028, 0.032, 0.045, ft[0], 0.0225, ft[2]);
          });
        });
        // the neck, the head turned a little to the player, ears, eyes, the mane and the tail
        H.limb('horse', [0.24, 0.56, 0], [0.36, 0.84, 0.01], 0.088, 0.06);
        into(H, function (Q) {
          ell(Q, 'horse', 0.085, 0.06, 0.0, 0, 1.75, 0.85, 0.78, 0, 0, -0.75);
          ell(Q, 'horse', 0.05, 0.12, -0.07, 0, 1.2, 1, 1);
          [-1, 1].forEach(function (s) { Q.cone('horse', 0.022, 0.075, -0.01, 0.11, s * 0.035, s * 0.25, 0, 0.35); });
          [-1, 1].forEach(function (s) { Q.sph('eye', 0.017, 0.03, 0.02, s * 0.06); });
          Q.sph('nose', 0.012, 0.165, -0.09, 0.025); Q.sph('nose', 0.012, 0.165, -0.09, -0.025);
          // the bridle: a steel blue noseband and headpiece, gold studs
          Q.tor('rein', 0.052, 0.009, 0.12, -0.07, 0, PI / 2, 0, -0.9);
          Q.tor('rein', 0.065, 0.009, 0.0, 0.03, 0, 0, PI / 2, 0);
          [-1, 1].forEach(function (s) { Q.sph('gold', 0.015, 0.05, -0.02, s * 0.064); });
        }, -0.35, [0.37, 0.88, 0.0]);
        H.tube('mane', [[0.17, 0.66, 0], [0.26, 0.8, -0.005], [0.33, 0.93, 0], [0.38, 0.97, 0.03]], 0.032);
        taper(H, 'mane', path(H, [[-0.33, 0.6, 0], [-0.42, 0.52, 0], [-0.45, 0.38, 0.02], [-0.42, 0.24, 0.04]]), function (u) { return 0.03 + 0.02 * Math.sin(PI * u); }, 16, 8);
        [-1, 1].forEach(function (s) { H.tube('rein', [[0.47, 0.82, s * 0.045], [0.35, 0.72, s * 0.08], [0.16, 0.67, s * 0.11]], 0.007); });
        // the saddle cloth: steel blue with a gold edge
        var sc = new H.T.CylinderGeometry(1, 1, 0.2, 18, 1, true, -0.7, PI + 1.4); sc.rotateZ(PI / 2); sc.scale(1, 0.154, 0.137); sc.translate(-0.03, 0.47, 0); both(H, 'saddle', sc);
        [-1, 1].forEach(function (s) { var g = new H.T.TorusGeometry(1, 0.06, 5, 20, PI + 1.4); g.rotateZ(-0.7); g.rotateY(PI / 2); g.scale(0.15, 0.154, 0.137); g.translate(-0.03 + s * 0.1, 0.47, 0); H.add('gold', g); });
      }, -0.4, [0, 0, 0]);
    },
    /* Pawn, a Viking: a round iron helmet with a nose guard, a steel blue tunic over grey trousers and leg wraps, a round
       painted shield on his left arm at his side, an axe in his right hand */
    viking: function (K) {
      var e = person(K, { short: 1, robe: 'tunic', top: 'tunic', sleeve: 'tunic', longSleeve: 1, legs: 'trousers', boot: 'boot', wrap: 'wrap', skin: 'skin', belt: 'leather',
        arms: [{ e: [-0.235, 0.46, 0.07], h: [-0.24, 0.43, 0.15] }, { e: [0.25, 0.46, 0.05], h: [0.26, 0.52, 0.12] }] });
      K.box('gold', 0.045, 0.04, 0.02, 0, 0.44, 0.176);
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'calm', earrings: false });
      beard(K, 'beard', y, r, false);
      // the helmet: a round iron cap, a band, the nose guard down the middle of the face
      var cap = new K.T.SphereGeometry(r * 1.08, 18, 8, 0, PI * 2, 0, PI * 0.46); cap.scale(1, 1.12, 1); cap.translate(0, y + r * 0.12, -r * 0.02); K.add('helmet', cap);
      K.tor('helmet', r * 1.07, r * 0.06, 0, y + r * 0.3, -r * 0.02, PI / 2);
      K.box('noseguard', r * 0.15, r * 0.62, r * 0.09, 0, y + r * 0.05, r * 1.02);
      // the shield: steel blue, two white quarters, an iron boss, a leather rim
      into(K, function (S) {
        S.cyl('shield', 0.15, 0.15, 0.025, 0, 0, 0, PI / 2);
        [0, PI].forEach(function (a) { var g = new K.T.CylinderGeometry(0.146, 0.146, 0.004, 6, 1, false, a + PI / 4, PI / 2); g.rotateX(PI / 2); g.translate(0, 0, 0.014); S.add('paint', g); });
        S.sph('iron', 0.035, 0, 0, 0.016, 1, 1, 0.6);
        S.tor('leather', 0.148, 0.01, 0, 0, 0.004);
      }, -0.3, [-0.27, 0.45, 0.17]);
      // the axe: a wooden haft, a bearded iron head
      var h = e[1];
      K.limb('wood', [h[0], 0.28, h[2]], [h[0], 0.84, h[2]], 0.013, 0.013);
      slab(K, 'axe', [[0, 0.055], [0.05, 0.06], [0.1, 0.09], [0.115, 0.03], [0.095, -0.05], [0.055, -0.085], [0.04, -0.02], [0, -0.01], [0, 0.055]].map(function (p) { return [h[0] + 0.008 + p[0], 0.785 + p[1], 0]; }), 0.012).translate(0, 0, h[2]);
    },

    /* ---------- Jotunheim ---------- */
    /* King Surtr: the fire giant, broad, dark skin with glowing orange cracks, hair and beard of flame, a dark iron crown,
       a flaming sword held up in his right hand */
    surtr: function (K) {
      var R = 1.25, e = person(K, { short: 1, robe: 'kilt', top: 'skin', sleeve: 'skin', skin: 'skin', foot: 'skin', belt: 'iron', broad: R,
        arms: [{ e: [-0.33, 0.45, 0.04], h: [-0.3, 0.31, 0.11] }, { e: [0.35, 0.75, 0.05], h: [0.33, 0.93, 0.07] }] });
      [-1, 1].forEach(function (s) { K.sph('skin', 0.095, s * 0.1, 0.565, 0.16, 1.1, 0.72, 0.5); });
      var y = 0.88, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', hair: false, brows: 'angry', mouth: 'calm', earrings: false });
      // the hair and beard of flame: orange tongues with yellow hearts
      for (var i = 0; i < 9; i++) { var a = -PI * 0.75 + i / 8 * PI * 1.5, x = Math.sin(a) * r * 0.82, z = Math.cos(a) * r * 0.82 - r * 0.15, hh = 0.13 + (i % 2) * 0.05; K.cone('flame', 0.045, hh, x, y + r * 0.7 + hh / 2, z, -0.15, 0, -Math.sin(a) * 0.35); }
      for (i = 0; i < 5; i++) { a = -PI * 0.5 + i / 4 * PI; K.cone('flame2', 0.028, 0.1, Math.sin(a) * r * 0.55, y + r * 0.85 + 0.05, Math.cos(a) * r * 0.5 - r * 0.15); }
      beard(K, 'flame', y, r, false);
      K.cone('flame', r * 0.22, r * 0.5, -r * 0.2, y - r * 1.55, r * 0.6, PI); K.cone('flame', r * 0.22, r * 0.5, r * 0.2, y - r * 1.55, r * 0.6, PI);
      // the crown: a dark iron band with points
      K.tor('crown', r * 1.02, r * 0.07, 0, y + r * 0.45, -r * 0.04, PI / 2);
      for (i = 0; i < 5; i++) { a = (i - 2) * 0.42; K.cone('crown', r * 0.1, r * 0.35, Math.sin(a) * r, y + r * 0.66, Math.cos(a) * r - r * 0.04); }
      // the cracks: glowing lines on his chest, arms, legs and face
      var torso = [[0.165 * R, 0.42], [0.18 * R, 0.5], [0.172 * R, 0.58], [0.12 * R, 0.645]].map(function (p) { return [p[0], p[1]]; });
      var onChest = function (x, yy) { var rr = rAt(torso.map(function (p) { return [p[0], p[1]]; }).sort(function (a, b) { return a[1] - b[1]; }), yy); return [x, yy, Math.sqrt(Math.max(rr * rr - x * x, 0)) + 0.004]; };
      [[[-0.12, 0.62], [-0.06, 0.56], [-0.09, 0.5], [-0.03, 0.45]], [[0.13, 0.6], [0.08, 0.53], [0.12, 0.47]], [[0.02, 0.58], [0.04, 0.51], [0.0, 0.46]]].forEach(function (line) {
        for (var j = 1; j < line.length; j++) K.limb('crack', onChest(line[j - 1][0], line[j - 1][1]), onChest(line[j][0], line[j][1]), 0.007, 0.007);
      });
      var onFace = function (x, dy) { return [x, y + dy, Math.sqrt(Math.max(r * r - x * x - dy * dy, 0)) + 0.003]; };
      [[[-0.06, 0.12], [-0.02, 0.07], [-0.05, 0.03]], [[0.07, -0.02], [0.1, -0.06]], [[0.03, 0.13], [0.05, 0.1]]].forEach(function (line) {
        for (var j = 1; j < line.length; j++) K.limb('crack', onFace(line[j - 1][0], line[j - 1][1]), onFace(line[j][0], line[j][1]), 0.005, 0.005);
      });
      [-1, 1].forEach(function (s) {
        var lx = s * 0.1;
        K.limb('crack', [lx - 0.01, 0.3, 0.065], [lx + 0.012, 0.22, 0.07], 0.007, 0.007); K.limb('crack', [lx + 0.012, 0.22, 0.07], [lx - 0.005, 0.13, 0.075], 0.007, 0.007);
      });
      K.limb('crack', [-0.25, 0.53, 0.05], [-0.29, 0.47, 0.065], 0.006, 0.006); K.limb('crack', [-0.315, 0.42, 0.09], [-0.3, 0.36, 0.13], 0.006, 0.006);
      K.limb('crack', [0.26, 0.66, 0.045], [0.32, 0.71, 0.075], 0.006, 0.006);
      // the flaming sword: an iron hilt, a long glowing blade, flames along both edges and over the point
      var h = e[1];
      K.box('iron', 0.15, 0.025, 0.035, h[0], h[1] + 0.05, h[2]); K.sph('iron', 0.025, h[0], h[1] - 0.06, h[2]);
      K.box('blade', 0.05, 0.42, 0.014, h[0], h[1] + 0.275, h[2]);
      K.cone('blade', 0.025, 0.06, h[0], h[1] + 0.515, h[2]);
      for (i = 0; i < 5; i++) [-1, 1].forEach(function (s) { K.cone('flame', 0.022, 0.09, h[0] + s * 0.035, h[1] + 0.14 + i * 0.08, h[2], 0, 0, -s * 0.5); });
      K.cone('flame', 0.032, 0.13, h[0], h[1] + 0.565, h[2]); K.cone('flame2', 0.018, 0.08, h[0], h[1] + 0.54, h[2] + 0.01);
    },
    /* Queen Hel: one half of her face, hair and robe pale, the other half dark blue-grey; a calm face, a dark iron circlet
       with an icy gem, an icy blue trim; no bones */
    hel: function (K, T) {
      var prof = [[0, 0], [0.215, 0], [0.226, 0.022], [0.205, 0.14], [0.182, 0.3], [0.168, 0.44], [0.18, 0.5], [0.172, 0.58], [0.12, 0.645], [0.06, 0.67], [0, 0.67]];
      // each half: the pale one on her right (-x), the dark one on her left (+x)
      [['robe', 'skin', 'hair', PI, -PI / 2, -1], ['robe2', 'skin2', 'hair2', 0, PI / 2, 1]].forEach(function (H) {
        var robe = H[0], skin = H[1], hair = H[2], s = H[5];
        K.add(robe, new T.LatheGeometry(v2(K, prof), 16, H[3], PI));
        [0.3, 0.62].forEach(function (a) { a *= s; var t = rAt(ROBE, 0.4), b = rAt(ROBE, 0.03); K.limb(robe, [Math.sin(a) * t, 0.4, Math.cos(a) * t], [Math.sin(a * 1.1) * b, 0.025, Math.cos(a * 1.1) * b], 0.01, 0.018); });
        K.add(skin, new T.CylinderGeometry(0.05, 0.056, 0.09, 8, 1, false, H[3], PI).translate(0, 0.69, 0));
        // the arm, the hands folded in front
        var sh = [s * 0.17, 0.6, 0], el = [s * 0.21, 0.45, 0.08], hd = [s * 0.055, 0.43, 0.2];
        K.sph(robe, 0.056, sh[0], sh[1], sh[2]); K.limb(robe, sh, el, 0.048, 0.046); K.sph(robe, 0.046, el[0], el[1], el[2]);
        K.limb(robe, el, [hd[0] + s * 0.04, hd[1], hd[2] - 0.03], 0.046, 0.05); K.sph(skin, 0.042, hd[0], hd[1], hd[2]);
        // the head and hair halves, long hair down her back
        var y = 0.86, r = 0.162, hg = new T.SphereGeometry(r, 14, 10, H[4], PI); hg.translate(0, y, 0); K.add(skin, hg);
        K.sph(skin, r * 0.2, s * r * 0.98, y - r * 0.05, 0);
        var cap = new T.SphereGeometry(r * 1.04, 12, 8, H[4], PI, 0, 0.75); cap.translate(0, y + r * 0.02, 0); K.add(hair, cap);
        var back = new T.SphereGeometry(r * 1.03, 12, 10, H[4], PI); back.scale(1, 1, 0.95); back.translate(0, y + r * 0.04, -r * 0.13); K.add(hair, back);
        var fall = new T.SphereGeometry(r, 12, 10, H[4], PI); fall.scale(1.05, 1.9, 0.7); fall.translate(0, y - r * 0.75, -r * 0.5); K.add(hair, fall);
      });
      var y = 0.86, r = 0.162, z = r * 0.9;
      // a calm face: open eyes, level brows, a small closed mouth
      [-1, 1].forEach(function (s) {
        K.sph('eye', r * 0.17, s * r * 0.36, y + r * 0.08, z, 1, 1.3, 0.5); K.sph('white', r * 0.055, s * r * 0.36 + r * 0.06, y + r * 0.16, z + r * 0.08);
        K.box('brow', r * 0.32, r * 0.07, r * 0.07, s * r * 0.36, y + r * 0.36, z - r * 0.04);
      });
      K.tor('lip', r * 0.14, r * 0.045, 0, y - r * 0.28, z - r * 0.02, 0, 0, PI, PI);
      // the circlet, the gem, the icy trim at the hem and waist
      K.tor('crown', r * 1.02, r * 0.06, 0, y + r * 0.45, -r * 0.04, PI / 2);
      for (var i = 0; i < 5; i++) { var a = (i - 2) * 0.42; K.cone('crown', r * 0.07, r * 0.3, Math.sin(a) * r, y + r * 0.64, Math.cos(a) * r - r * 0.04); }
      K.sph('gem', r * 0.12, 0, y + r * 0.5, r * 0.98);
      K.tor('trim', 0.224, 0.013, 0, 0.026, 0, PI / 2); K.tor('trim', 0.17, 0.016, 0, 0.44, 0, PI / 2);
      K.tor('trim', 0.085, 0.01, 0, 0.645, 0.03, PI / 2 - 0.35);
    },
    /* Rook, Utgard: a fortress of ice: eight-sided icy walls with battlements on a dark ice rock, a dark gate with icicles,
       and pointed ice towers rising above the walls */
    utgard: function (K, T) {
      K.lathe('rock', [[0, 0], [0.3, 0], [0.31, 0.03], [0.29, 0.075], [0, 0.075]], 0);
      K.add('wall', new T.CylinderGeometry(0.255, 0.275, 0.37, 8).rotateY(PI / 8).translate(0, 0.255, 0));
      for (var i = 0; i < 16; i++) { var a = (i + 0.5) / 16 * PI * 2; if (i % 2) K.box('wall', 0.07, 0.06, 0.05, Math.sin(a) * 0.235, 0.465, Math.cos(a) * 0.235, 0, a, 0); }
      K.add('rock', new T.CylinderGeometry(0.262, 0.262, 0.02, 8).rotateY(PI / 8).translate(0, 0.43, 0));
      // the gate, its frame of ice and icicles over it
      ell(K, 'hole', 0.09, 0, 0.17, 0.255, 0.85, 1.45, 0.3);
      [-1, 1].forEach(function (s) { spike(K, 'ice', 0.03, 0.26, s * 0.085, 0.2, 0.265, 0, 0, -s * 0.12); });
      [-0.05, 0, 0.05].forEach(function (x, j) { spike(K, 'icetip', 0.012, 0.05 + (j % 2) * 0.02, x, 0.29 - (j % 2) * 0.01, 0.275, PI); });
      // the towers: six-sided ice, each with a pale ice point; the tallest in the middle
      [[0, 0, 0.62, 0.085], [-0.17, 0.1, 0.42, 0.06], [0.17, 0.1, 0.5, 0.06], [-0.15, -0.12, 0.56, 0.065], [0.15, -0.12, 0.47, 0.06]].forEach(function (t) {
        var h = t[2], rr = t[3];
        K.add('ice', new T.CylinderGeometry(rr * 0.9, rr, h, 6).translate(t[0], 0.3 + h / 2, t[1]));
        K.add('ice', new T.CylinderGeometry(rr * 1.15, rr * 1.15, 0.025, 6).translate(t[0], 0.3 + h - 0.01, t[1]));
        spike(K, 'icetip', rr * 1.12, rr * 2.9, t[0], 0.3 + h + rr * 1.45, t[1]);
      });
      // ice shards round the foot of the walls
      [[0.27, 0.6], [-0.27, -0.7], [0.2, 2.6], [-0.22, 2.2], [0.05, 3.3]].forEach(function (p, j) { var a = p[1]; spike(K, 'ice', 0.035, 0.12 + (j % 2) * 0.04, Math.sin(a) * 0.29, 0.1, Math.cos(a) * 0.29, Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4); });
    },
    /* Bishop Loki: slim, auburn hair to the shoulders, a pointed beard, a sly crooked smile and one brow raised; a dark
       cloak, an icy blue tunic, a green snake round his shoulders; no helmet */
    loki: function (K) {
      cloak(K, 'cloak', 0.9);
      person(K, { short: 1, robe: 'tunic', top: 'tunic', sleeve: 'tunic', longSleeve: 1, legs: 'trousers', boot: 'boot', skin: 'skin', belt: 'iron', broad: 0.88,
        arms: [{ e: [-0.19, 0.44, 0.07], h: [-0.1, 0.5, 0.17] }, { e: [0.19, 0.45, 0.02], h: [0.2, 0.32, 0.08] }] });
      var y = 0.86, r = 0.158, z = r * 0.9;
      ell(K, 'hair', r, 0, y - r * 0.4, -r * 0.4, 1.06, 1.15, 0.72);
      noggin(K, y, r, 'skin', 'hair');
      // the sly face: narrowed eyes, his left brow raised, a smile lifted on one side, a pointed beard
      [-1, 1].forEach(function (s) {
        ell(K, 'eye', r * 0.15, s * r * 0.36, y + r * 0.06, z, 1.15, 0.8, 0.5); K.sph('white', r * 0.05, s * r * 0.36 + r * 0.06, y + r * 0.1, z + r * 0.07);
        K.box('hair', r * 0.34, r * 0.07, r * 0.07, s * r * 0.36, y + r * (s > 0 ? 0.37 : 0.27), z - r * 0.03, 0, 0, s > 0 ? -0.35 : 0.2);
      });
      K.tor('lip', r * 0.2, r * 0.05, r * 0.03, y - r * 0.24, z - r * 0.02, 0, 0, PI * 1.25, PI * 0.7);
      ell(K, 'beard', r * 0.13, 0, y - r * 0.85, r * 0.72, 0.75, 1.5, 0.6);
      [-1, 1].forEach(function (s) { ell(K, 'beard', r * 0.13, s * r * 0.15, y - r * 0.33, r * 0.88, 1.5, 0.35, 0.5, 0, 0, s * 0.25); });
      // the snake: round the back of his neck and over both shoulders, its head raised at his collar
      var c = path(K, [[-0.08, 0.5, 0.16], [-0.14, 0.6, 0.11], [-0.155, 0.69, 0.0], [-0.07, 0.725, -0.1], [0.07, 0.725, -0.1], [0.155, 0.69, 0.0], [0.14, 0.62, 0.11], [0.1, 0.62, 0.17], [0.07, 0.67, 0.19]]);
      taper(K, 'snake', c, function (u) { return 0.006 + 0.016 * Math.min(1, u * 4); }, 40, 8);
      var hp = at(c, 1); ell(K, 'snake', 0.024, hp[0] - 0.005, hp[1] + 0.01, hp[2] + 0.01, 1, 0.75, 1.35, -0.3, -0.4, 0);
      [-1, 1].forEach(function (s) { K.sph('snakeEye', 0.006, hp[0] - 0.005 + s * 0.017, hp[1] + 0.022, hp[2] + 0.02); });
    },
    /* Knight Fenrir: a huge dark wolf seated upright, a light chest, a ruff round the neck, jaws open with fangs, icy blue
       eyes, an iron collar with a broken chain hanging from it, a bushy tail round the base */
    fenrir: function (K, T) {
      ell(K, 'fur', 0.18, 0, 0.17, -0.09, 1.1, 0.95, 1.15);
      [-1, 1].forEach(function (s) {
        ell(K, 'fur', 0.12, s * 0.15, 0.14, -0.04, 0.7, 1.05, 1.3);
        ell(K, 'fur', 0.055, s * 0.15, 0.028, 0.1, 0.9, 0.55, 1.6);
        K.limb('fur', [s * 0.085, 0.5, 0.07], [s * 0.085, 0.05, 0.15], 0.05, 0.038);
        ell(K, 'furL', 0.045, s * 0.085, 0.026, 0.175, 1, 0.6, 1.5);
      });
      ell(K, 'fur', 0.155, 0, 0.45, -0.01, 1.15, 1.6, 1.05, 0.15);
      ell(K, 'furL', 0.1, 0, 0.5, 0.085, 1, 1.5, 0.7, 0.15);
      // the ruff
      for (var i = 0; i < 10; i++) { var a = -PI * 0.8 + i / 9 * PI * 1.6; K.cone(i % 2 ? 'furL' : 'fur', 0.045, 0.13, Math.sin(a) * 0.12, 0.7, Math.cos(a) * 0.1 - 0.01, Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9); }
      K.limb('fur', [0, 0.6, 0.0], [0, 0.8, 0.05], 0.1, 0.08);
      // the head: skull, cheeks, the long muzzle, the open jaw, the nose, fangs, eyes, brows and ears
      K.sph('fur', 0.11, 0, 0.86, 0.04);
      [-1, 1].forEach(function (s) { ell(K, 'furL', 0.055, s * 0.06, 0.82, 0.08, 1, 0.9, 1); });
      ell(K, 'fur', 0.06, 0, 0.84, 0.17, 0.85, 0.65, 1.6);
      ell(K, 'furL', 0.045, 0, 0.775, 0.15, 0.8, 0.4, 1.55, 0.28);
      ell(K, 'mouth', 0.04, 0, 0.8, 0.16, 0.75, 0.45, 1.4, 0.12);
      K.sph('nose', 0.022, 0, 0.855, 0.265);
      [-1, 1].forEach(function (s) { K.cone('teeth', 0.009, 0.04, s * 0.03, 0.805, 0.235, PI); K.cone('teeth', 0.008, 0.032, s * 0.025, 0.79, 0.215, 0.25); });
      dots(K, 'eye', 0.047, 0.885, 0.125, 0.017);
      [-1, 1].forEach(function (s) { K.box('fur', 0.06, 0.018, 0.03, s * 0.048, 0.912, 0.12, 0, 0, s * 0.35); });
      [-1, 1].forEach(function (s) { K.cone('fur', 0.045, 0.15, s * 0.07, 0.99, 0.0, -0.1, 0, -s * 0.25); K.cone('furD', 0.028, 0.1, s * 0.07, 0.98, 0.018, -0.1, 0, -s * 0.25); });
      // the collar and the broken chain: four links hanging, the last one burst open
      K.tor('collar', 0.118, 0.022, 0, 0.66, 0.03, PI / 2 - 0.3);
      for (i = 0; i < 6; i++) { a = -0.9 + i * 0.36; K.sph('chain', 0.012, Math.sin(a) * 0.118, 0.66 - Math.cos(a) * 0.035, 0.03 + Math.cos(a) * 0.113); }
      for (i = 0; i < 4; i++) {
        var lk = new T.TorusGeometry(0.022, 0.0065, 6, 12, i === 3 ? PI * 1.45 : PI * 2);
        if (i === 3) lk.rotateZ(-PI * 0.22);
        if (i % 2) lk.rotateY(PI / 2);
        lk.translate(0.035 + i * 0.004, 0.6 - i * 0.034, 0.175 + i * 0.008); K.add('chain', lk);
      }
      // the tail: bushy, round the side to the front
      var c = path(K, [[0, 0.1, -0.26], [0.18, 0.05, -0.28], [0.29, 0.05, -0.1], [0.27, 0.05, 0.08], [0.19, 0.045, 0.2]]);
      taper(K, 'fur', c, function (u) { return 0.035 + 0.035 * Math.sin(PI * Math.min(u, 0.9)); }, 28, 10);
      var tp = at(c, 1); K.sph('furL', 0.038, tp[0], tp[1] + 0.006, tp[2]);
    },
    /* Pawn, a Frost giant: icy blue skin, broad, a frost-white beard, a dark fur kilt and a fur cape, a dark iron helmet
       with pale horns, an ice club in his right hand */
    frost: function (K, T) {
      var e = person(K, { short: 1, robe: 'fur', top: 'skin', sleeve: 'skin', skin: 'skin', foot: 'fur', belt: 'iron', broad: 1.2,
        arms: [{ e: [-0.3, 0.44, 0.04], h: [-0.26, 0.31, 0.1] }, { e: [0.31, 0.5, 0.07], h: [0.28, 0.64, 0.13] }] });
      ell(K, 'fur', 0.2, 0, 0.62, -0.04, 1.25, 0.42, 0.95);
      [-1, 1].forEach(function (s) { K.sph('skin', 0.09, s * 0.095, 0.56, 0.155, 1.1, 0.72, 0.5); });
      var y = 0.87, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', hair: false, brows: 'angry', mouth: 'calm', earrings: false });
      ell(K, 'beard', r, 0, y - r * 0.4, -r * 0.45, 1.02, 1.0, 0.65);
      beard(K, 'beard', y, r, true);
      // the helmet: a dark iron cap and band, a pale horn curving out and up on each side
      var cap = new T.SphereGeometry(r * 1.1, 18, 8, 0, PI * 2, 0, PI * 0.45); cap.translate(0, y + r * 0.06, -r * 0.03); K.add('helmet', cap);
      K.tor('helmet', r * 1.08, r * 0.08, 0, y + r * 0.32, -r * 0.03, PI / 2);
      [-1, 1].forEach(function (s) { taper(K, 'horn', path(K, [[s * r * 0.85, y + r * 0.55, 0], [s * r * 1.45, y + r * 0.7, 0.01], [s * r * 1.75, y + r * 1.15, 0.02], [s * r * 1.6, y + r * 1.6, 0.03]]), function (u) { return r * (0.2 - u * 0.17); }, 14, 8); });
      // the ice club: a faceted shaft growing thicker to the top, ice points on it
      var h = e[1], top = [h[0] + 0.07, h[1] + 0.4, h[2] - 0.04];
      var d = [top[0] - h[0], top[1] - h[1] + 0.08, top[2] - h[2]], L = Math.hypot(d[0], d[1], d[2]);
      var g = new T.CylinderGeometry(0.06, 0.022, L, 6), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(d[0] / L, d[1] / L, d[2] / L));
      g.applyMatrix4(new T.Matrix4().compose(new T.Vector3((h[0] + top[0]) / 2, (h[1] - 0.08 + top[1]) / 2, (h[2] + top[2]) / 2), q, new T.Vector3(1, 1, 1))); K.add('ice', g);
      spike(K, 'ice', 0.06, 0.09, top[0], top[1] + 0.04, top[2], -0.1, 0, -0.17);
      [[0.0, 0.3, 1.2], [0.0, 0.22, -1.3], [0.04, 0.36, 0.3], [-0.03, 0.27, -0.2]].forEach(function (p) { spike(K, 'ice', 0.018, 0.07, h[0] + 0.05 * p[1] / 0.3 + p[0] + Math.sin(p[2]) * 0.05, h[1] + p[1], h[2] - 0.02 + Math.cos(p[2]) * 0.05, Math.cos(p[2]) * 1.3, 0, -Math.sin(p[2]) * 1.3); });
    }
  };

  /* the colours: the set's palettes in themes.js (pw: steel blue #58708a, gold #d0a24a; pb: dark #1d2a33, icy blue #2c7f9e, #5fd0f5) */
  var SB = '#58708a', GR = '#8d949b';
  var CAST = {
    w: {
      k: ['odin', { robe: '#9aa1a8', cloak: SB, skin: '#d8a67c', hair: '#c9c9c4', beard: '#c9c9c4', patch: '#1f1a17', strap: '#1f1a17', spear: '#6b5440', raven: '#17171c', beak: '#3a3a40' }],
      q: ['freyja', { robe: '#f1f5f9', apron: SB, cloak: GR, skin: '#e8bd98', hair: '#e3c06a', braid: '#e3c06a', gem: '#d9822b' }],
      r: ['longship', { hull: '#b48a5e', hull2: '#6e4e30', deck: '#8a6642', dragon: '#c99a42', eye: '#1c1310', shield: SB, shield2: '#e2c46a', iron: GR, mast: '#6e4e30', rope: '#c8b48a', sail: '#f4f6f8', stripe: SB }],
      b: ['thor', { tunic: SB, trousers: GR, boot: '#5a3e2a', skin: '#d9a57a', hair: '#b5391f', beard: '#b5391f', iron: GR, helmet: '#9aa1a8', wing: '#eef1f3', wood: '#7a5636', hammer: '#6f777f' }],
      n: ['sleipnir', { horse: '#a2a8ae', mane: '#4a5057', hoof: '#2e3236', nose: '#2a2a2e', eye: '#1c1310', rein: SB, saddle: SB }],
      p: ['viking', { tunic: '#7d93ab', trousers: GR, wrap: '#6a6058', boot: '#5a3e2a', leather: '#6b4a2e', skin: '#d4a07a', hair: '#7a5230', beard: '#7a5230', helmet: GR, noseguard: GR, shield: SB, paint: '#eef2f5', iron: '#6f777f', wood: '#7a5636', axe: '#b9c0c7' }]
    },
    b: {
      k: ['surtr', { skin: '#3a2b27', kilt: '#2a1c18', iron: '#2b2523', crown: '#2b2523', eye: '#ffc23a', flame: '#ff7a1a', flame2: '#ffd04a', crack: '#ff7a1a', blade: '#ffb02e' }],
      q: ['hel', { robe: '#c9d2d7', robe2: '#334252', skin: '#e3e8ea', skin2: '#3b4a5a', hair: '#dfe5e8', hair2: '#141a20', brow: '#5a6670', lip: '#7a6a78', crown: '#1d2a33', gem: '#5fd0f5', trim: '#2c7f9e' }],
      r: ['utgard', { rock: '#1d3a48', wall: '#2c7f9e', ice: '#4fa3c4', icetip: '#c9f1ff', hole: '#06121a' }],
      b: ['loki', { cloak: '#1d2a33', tunic: '#1f5f78', trousers: '#22303a', boot: '#1a1f24', iron: '#6f8a99', skin: '#d6a882', hair: '#7a3a1e', beard: '#7a3a1e', snake: '#5e9a3c', snakeEye: '#e8c23a' }],
      n: ['fenrir', { fur: '#3b4650', furL: '#6d7a86', furD: '#1f262c', mouth: '#4a1a1a', nose: '#0d0f12', teeth: '#f2f2ea', eye: '#5fd0f5', collar: '#2a2522', chain: '#7d858c' }],
      p: ['frost', { skin: '#6fb4d2', fur: '#2b3a44', iron: '#3a4650', helmet: '#3a4650', beard: '#e8f6fb', hair: '#e8f6fb', horn: '#e6f0f2', ice: '#c9f1ff' }]
    }
  };
  var MAT = { robe: [0.65, 0.02], robe2: [0.62, 0.02], cloak: [0.7, 0.02], beard: [0.75, 0], patch: [0.6, 0], strap: [0.6, 0], spear: [0.6, 0], raven: [0.45, 0.1], beak: [0.4, 0],
    apron: [0.6, 0.02], braid: [0.7, 0], necklace: [0.25, 0.9], hull: [0.7, 0], hull2: [0.7, 0], deck: [0.8, 0], dragon: [0.35, 0.55], shield: [0.55, 0.05], shield2: [0.55, 0.05],
    iron: [0.4, 0.7], mast: [0.7, 0], rope: [0.8, 0], sail: [0.7, 0], stripe: [0.65, 0], tunic: [0.65, 0.02], trousers: [0.75, 0], boot: [0.7, 0], helmet: [0.35, 0.75], wing: [0.6, 0],
    hammer: [0.35, 0.7], horse: [0.5, 0.02], mane: [0.7, 0], hoof: [0.5, 0.1], nose: [0.4, 0], rein: [0.6, 0], saddle: [0.6, 0.02], wrap: [0.8, 0], leather: [0.7, 0], noseguard: [0.35, 0.75],
    paint: [0.5, 0.02], axe: [0.3, 0.8], kilt: [0.75, 0], crown: [0.4, 0.6], flame: [0.3, 0], flame2: [0.3, 0], crack: [0.3, 0], blade: [0.25, 0.2], skin2: [0.55, 0], hair2: [0.7, 0],
    brow: [0.7, 0], trim: [0.5, 0.1], rock: [0.85, 0], wall: [0.35, 0.05], ice: [0.2, 0.05], icetip: [0.15, 0.05], hole: [1, 0], snake: [0.45, 0.05], snakeEye: [0.3, 0], fur: [0.85, 0], furL: [0.85, 0],
    furD: [0.85, 0], mouth: [0.8, 0], teeth: [0.35, 0], collar: [0.6, 0.2], chain: [0.4, 0.7], horn: [0.45, 0] };
  var DEF = { gold: '#d0a24a', necklace: '#d0a24a', eye: '#1c1310', white: '#fbf6ec', lip: '#a3354a', gem: '#5fd0f5', hair: '#1f1712' };
  Rama3D.register('norse', { chars: C, cast: CAST, mat: MAT, def: DEF });
})();
