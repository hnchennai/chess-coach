/* ---------- Ancient Egypt 3D figures (slice E3D): the Pharaoh's court against the forces of chaos. Painted statues as for
   Greek and Norse: skin tones, white linen, gold and turquoise for the court; dark teal, black and gold for the chaos side
   (3D-D25). The gods have human bodies with animal heads, as in temple art (3D-D26). Original designs built from simple
   shapes with the kit in ramayana3d.js, no likeness to any film, TV or game character. No model files. Each figure stands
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
  /* a tube along a curve whose radius changes along it (rf: a number, or a function of 0..1): snakes, beaks, snouts */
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
  /* a sheet seen from both sides (the headcloth's flare): the shape, and the same shape turned inside out */
  function both(K, key, g) {
    K.add(key, g);
    var h = g.toNonIndexed(), p = h.attributes.position.array, n = h.attributes.normal.array, i, j, t;
    for (i = 0; i < p.length; i += 9) for (j = 0; j < 3; j++) { t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; t = n[i + 3 + j]; n[i + 3 + j] = n[i + 6 + j]; n[i + 6 + j] = t; }
    for (i = 0; i < n.length; i++) n[i] = -n[i];
    return K.add(key, h);
  }
  /* a shape with flat faces (the pyramid): every triangle its own normal */
  function flat(K, key, g) { var h = g.toNonIndexed(); h.computeVertexNormals(); g.dispose(); return K.add(key, h); }
  /* a ring of radius R round the point at, square to the direction dir: bracelets, the serpent's rings */
  function ring(K, key, R, r, at, dir, seg) {
    var T = K.T, g = new T.TorusGeometry(R, r, 4, seg || 14), d = new T.Vector3(dir[0], dir[1], dir[2]).normalize();
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d))); g.translate(at[0], at[1], at[2]); return K.add(key, g);
  }
  /* the radius of a lathe profile at height y */
  function rAt(prof, y) { for (var i = 1; i < prof.length; i++) { var a = prof[i - 1], b = prof[i]; if (y >= a[1] && y <= b[1] && b[1] > a[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return prof[0][0]; }

  /* ---------- people: a painted statue in a long sheath dress, or a short linen kilt with bare legs ----------
     o: robe (the dress, or the kilt), top (torso), skin, hem, belt (part keys); short (a kilt to the knee); broad (a strong
     build, or below 1 a slim one); sleeve (the upper arm); arms: two arms, each { e, h } (elbow and hand). The first arm
     is on the figure's right (-x). Returns the two hand points. */
  var ROBE = [[0.205, 0], [0.214, 0.022], [0.196, 0.14], [0.176, 0.3], [0.164, 0.44], [0, 0.44]];
  function person(K, o) {
    var R = o.broad || 1;
    if (o.short) {
      K.lathe(o.robe, [[0, 0.24], [0.185 * R, 0.24], [0.195 * R, 0.26], [0.178 * R, 0.38], [0.166 * R, 0.44], [0, 0.44]], 0);
      if (o.hem) K.tor(o.hem, 0.19 * R, 0.01, 0, 0.25, 0, PI / 2);
      [-1, 1].forEach(function (s) {
        var hip = [s * 0.072 * R, 0.33, 0], ank = [s * 0.075 * R, 0.05, 0.02];
        K.limb(o.skin, hip, ank, 0.052 * R, 0.038 * R);
        ell(K, o.foot || o.skin, 0.04 * R, ank[0], 0.022, 0.058, 0.95, 0.55, 1.6);
      });
    } else {
      K.lathe(o.robe, [[0, 0]].concat(ROBE), 0);
      if (o.hem) K.tor(o.hem, 0.212, 0.012, 0, 0.024, 0, PI / 2);
    }
    K.lathe(o.top || o.robe, [[0, 0.42], [0.16 * R, 0.42], [0.175 * R, 0.5], [0.168 * R, 0.58], [0.118 * R, 0.645], [0.058, 0.67], [0, 0.67]], 0);
    K.tor(o.belt, 0.166 * R, 0.017, 0, 0.44, 0, PI / 2);
    K.cyl(o.skin, 0.048, 0.054, 0.09, 0, 0.69, 0);
    var shX = 0.168 * R, shY = 0.6, aR = Math.max(R, 0.9), ends = [];
    [-1, 1].forEach(function (s, i) {
      var sh = [s * shX, shY, 0], a = o.arms[i], el = a.e, hd = a.h, up = o.sleeve || o.top || o.robe;
      K.sph(up, 0.054 * aR, sh[0], sh[1], sh[2]);
      K.limb(up, sh, el, 0.046 * aR, 0.042 * aR);
      K.sph(o.skin, 0.042 * aR, el[0], el[1], el[2]);
      K.limb(o.skin, el, hd, 0.041 * aR, 0.036 * aR);
      K.sph(o.skin, 0.04 * aR, hd[0], hd[1], hd[2]);
      if (o.cuff) ring(K, o.cuff, 0.039 * aR, 0.009, [el[0] + (hd[0] - el[0]) * 0.78, el[1] + (hd[1] - el[1]) * 0.78, el[2] + (hd[2] - el[2]) * 0.78], [hd[0] - el[0], hd[1] - el[1], hd[2] - el[2]]);
      ends.push(hd);
    });
    return ends;
  }
  /* the broad collar (usekh) over the shoulders and chest: rows of colour, a gold row and a gold edge */
  function collar(K, k1, k2, R) {
    R = R || 1;
    K.lathe(k1, [[0.058, 0.698], [0.1, 0.676], [0.13, 0.656]], 0);
    K.lathe(k2, [[0.13, 0.656], [0.156 * R, 0.632]], 0);
    K.lathe(k1, [[0.156 * R, 0.632], [0.176 * R, 0.608], [0.184 * R, 0.597]], 0);
    K.tor('gold', 0.184 * R, 0.008, 0, 0.596, 0, PI / 2);
    for (var i = 0; i < 9; i++) { var a = (i - 4) * 0.22; K.sph('gold', 0.011, Math.sin(a) * 0.19 * R, 0.587, Math.cos(a) * 0.19 * R - 0.004); }
  }
  /* the striped headcloth (nemes): bands round the top of the head, a flare falling to the shoulders behind the face, and
     two lappets on the chest. k1, k2: the two stripe colours; y, r: the head; o.flare (how far it spreads, 1.85 for a
     king), o.lap (where the lappets end) */
  function nemes(K, k1, k2, y, r, o) {
    var T = K.T, R = r * 1.07, tMax = 1.27, nb = 7, i, top = y + r * 0.02;
    for (i = 0; i < nb; i++) { var t0 = tMax * i / nb, t1 = tMax * (i + 1) / nb, g = new T.SphereGeometry(R, 18, 2, 0, PI * 2, t0, t1 - t0); g.translate(0, top, -r * 0.03); K.add(i % 2 ? k2 : k1, g); }
    var yT = top + R * Math.cos(tMax), rT = R * Math.sin(tMax), yB = y - r * 1.45, rB = r * (o.flare || 1.85), nf = 6, gap = 0.95;
    for (i = 0; i < nf; i++) {
      var a = i / nf, b = (i + 1) / nf, ya = yT + (yB - yT) * a, yb = yT + (yB - yT) * b, ra = rT + (rB - rT) * a, rb = rT + (rB - rT) * b;
      var f = new T.CylinderGeometry(ra, rb, ya - yb, 16, 1, true, gap, PI * 2 - gap * 2); f.translate(0, (ya + yb) / 2, -r * 0.03);
      both(K, i % 2 ? k1 : k2, f);
    }
    // the lappets: striped bands hanging in front of the shoulders onto the chest
    var lt = y - r * 1.15, lb = o.lap || 0.55, n = 5, h = (lt - lb) / n;
    [-1, 1].forEach(function (s) { for (var j = 0; j < n; j++) K.box(j % 2 ? k2 : k1, r * 0.42, h * 1.02, r * 0.16, s * r * 0.78, lt - h * (j + 0.5), r * 0.62 - j * 0.004); });
    // the uraeus: a small gold cobra rearing over the brow
    if (o.uraeus) { K.limb('gold', [0, top + R * 0.55, R * 0.86], [0, top + R * 0.38, R * 1.02], 0.012, 0.016); ell(K, 'gold', 0.02, 0, top + R * 0.36, R * 1.04, 1, 1.3, 0.6); }
  }
  /* a wig (for the gods with animal heads): a dark mass behind, two lappets in front of the shoulders, gold bands */
  function wig(K, key, y, r) {
    ell(K, key, r * 0.82, 0, y - r * 0.55, -r * 0.42, 1.15, 1.35, 0.75);
    [-1, 1].forEach(function (s) {
      ell(K, key, r * 0.3, s * r * 0.85, y - r * 1.35, r * 0.3, 0.8, 2.4, 0.55);
      K.tor('gold', r * 0.25, r * 0.05, s * r * 0.85, y - r * 2.0, r * 0.3, PI / 2);
    });
  }
  /* an ankh: a loop above a cross and a straight foot, held at the loop; at: the hand */
  function ankh(K, key, at) {
    var c = [at[0], at[1] - 0.005, at[2] + 0.01];
    K.tor(key, 0.022, 0.007, c[0], c[1], c[2]);
    K.box(key, 0.07, 0.014, 0.014, c[0], c[1] - 0.036, c[2]);
    K.limb(key, [c[0], c[1] - 0.03, c[2]], [c[0], c[1] - 0.12, c[2]], 0.007, 0.011);
  }
  /* a was sceptre: a long staff on a forked foot, an animal head bent forward at the top; at: the hand */
  function was(K, key, at, top) {
    var x = at[0], z = at[2];
    K.limb(key, [x, 0.04, z], [x, top, z], 0.011, 0.011);
    [-1, 1].forEach(function (s) { K.limb(key, [x, 0.045, z], [x + s * 0.016, 0.003, z], 0.006, 0.005); });
    K.limb(key, [x, top - 0.01, z], [x, top + 0.03, z + 0.065], 0.012, 0.009);
    K.cone(key, 0.008, 0.035, x, top + 0.035, z - 0.004, -0.3);
  }

  /* ---------- the Pharaoh's court ---------- */
  var C = {
    /* King Pharaoh: a white linen kilt with a gold apron, a broad collar, the striped gold and blue nemes headcloth with the
       uraeus, a false beard, the crook and flail crossed on his chest */
    pharaoh: function (K) {
      var e = person(K, { short: 1, robe: 'kilt', top: 'skin', sleeve: 'skin', skin: 'skin', belt: 'gold', cuff: 'gold', broad: 1.05,
        arms: [{ e: [-0.215, 0.45, 0.12], h: [0.045, 0.575, 0.235] }, { e: [0.215, 0.45, 0.12], h: [-0.045, 0.575, 0.255] }] });
      slab(K, 'gold', [[-0.05, 0.43], [0.05, 0.43], [0.065, 0.27], [-0.065, 0.27]], 0.012).translate(0, 0, 0.2);
      collar(K, 'collar', 'gold', 1.05);
      var y = 0.86, r = 0.158;
      head(K, { y: y, r: r, skin: 'skin', hair: false, brows: 'calm', mouth: 'calm', earrings: false });
      nemes(K, 'nemes', 'nemes2', y, r, { flare: 1.85, lap: 0.55, uraeus: true });
      // the false beard: long and narrow, braided in blue with gold bands
      K.limb('beard', [0, y - r * 0.8, r * 0.66], [0, y - r * 1.48, r * 0.8], 0.016, 0.021);
      [0.2, 0.5, 0.8].forEach(function (u) { K.tor('gold', 0.021, 0.004, 0, y - r * (0.8 + 0.68 * u), r * (0.66 + 0.14 * u), PI / 2 - 0.2); });
      // the crook (in his left hand, rising to his right shoulder) and the flail (in his right hand, rising to his left)
      var dc = [-0.48, 0.876, 0], hc = e[1], dfl = [0.48, 0.876, 0], hf = e[0];
      var seg = function (h, d, a, b) { return [[h[0] + d[0] * a, h[1] + d[1] * a, h[2]], [h[0] + d[0] * b, h[1] + d[1] * b, h[2]]]; };
      [[-0.16, -0.06, 'crook'], [-0.06, -0.03, 'gold'], [-0.03, 0.09, 'crook'], [0.09, 0.12, 'gold'], [0.12, 0.2, 'crook']].forEach(function (s) {
        var p = seg(hc, dc, s[0], s[1]); K.limb(s[2], p[0], p[1], 0.011, 0.011);
      });
      var ct = [hc[0] + dc[0] * 0.2, hc[1] + dc[1] * 0.2, hc[2]];
      K.tor('crook', 0.03, 0.011, ct[0] - 0.029, ct[1], ct[2], 0, 0, 0, PI);
      [[-0.16, -0.06, 'flail'], [-0.06, -0.03, 'gold'], [-0.03, 0.09, 'flail'], [0.09, 0.12, 'gold'], [0.12, 0.17, 'flail']].forEach(function (s) {
        var p = seg(hf, dfl, s[0], s[1]); K.limb(s[2], p[0], p[1], 0.01, 0.01);
      });
      var ft = [hf[0] + dfl[0] * 0.17, hf[1] + dfl[1] * 0.17, hf[2]];
      [-1, 0, 1].forEach(function (i) {
        var end = [ft[0] + 0.03 + i * 0.016, ft[1] - 0.1, ft[2] + i * 0.018];
        K.limb('flail', ft, end, 0.006, 0.006);
        [0.35, 0.7].forEach(function (u) { K.cone('gold', 0.011, 0.022, ft[0] + (end[0] - ft[0]) * u, ft[1] + (end[1] - ft[1]) * u, ft[2] + (end[2] - ft[2]) * u, PI); });
      });
    },
    /* Queen Isis: a white sheath dress, a broad collar, a black wig with a gold band, the throne-shaped headdress on a gold
       base, her arms spread with coloured wings of gold, red, turquoise and blue feathers below them */
    isis: function (K) {
      [-1, 1].forEach(function (s) {
        into(K, function (S) {
          // rows of feathers, each row with a scalloped edge; the long blue feathers longest at the tips
          var ca = Math.cos(0.16), sa = Math.sin(0.16), row = function (key, yTop, h, n, tip, z, dh) {
            var x0 = 0.02, x1 = 0.32, w = (x1 - x0) / n, pts = [[x0, yTop], [x1, yTop]];
            for (var i = n - 1; i >= 0; i--) { var yb = yTop - h - (dh || 0) * i; pts.push([x0 + w * (i + 1), yb], [x0 + w * (i + 0.5), yb - tip], [x0 + w * i, yb]); }
            slab(S, key, pts.map(function (p) { return [s * (p[0] * ca + p[1] * sa), p[1] * ca - p[0] * sa]; }), 0.012).translate(0, 0, z);
          };
          row('gold', 0.015, 0.045, 8, 0.018, 0.014);
          row('wing3', -0.028, 0.05, 8, 0.02, 0.006);
          row('wing', -0.075, 0.075, 8, 0.024, -0.002);
          row('wing2', -0.135, 0.13, 8, 0.03, -0.01, 0.014);
        }, -s * 0.25, [s * 0.15, 0.625, -0.03]);
      });
      person(K, { robe: 'dress', top: 'dress', sleeve: 'skin', skin: 'skin', hem: 'gold', belt: 'gold', cuff: 'gold',
        arms: [{ e: [-0.3, 0.6, 0.015], h: [-0.44, 0.58, 0.06] }, { e: [0.3, 0.6, 0.015], h: [0.44, 0.58, 0.06] }] });
      collar(K, 'collar', 'gold', 1);
      var y = 0.86, r = 0.152;
      ell(K, 'hair', r * 1.05, 0, y - r * 0.15, -r * 0.3, 1.05, 1.25, 0.8);
      [-1, 1].forEach(function (s) { ell(K, 'hair', r * 0.36, s * r * 0.85, y - r * 1.2, r * 0.35, 0.95, 2.0, 0.7); });
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'smile', earrings: true });
      K.tor('gold', r * 1.04, r * 0.06, 0, y + r * 0.42, -r * 0.03, PI / 2);
      // the throne: a gold base on her head, a seat in front and a high back behind
      var t = y + r * 1.0;
      K.cyl('gold', 0.065, 0.075, 0.03, 0, t + 0.01, -0.01);
      K.box('throne', 0.13, 0.045, 0.11, 0, t + 0.047, 0.0);
      K.box('throne', 0.13, 0.12, 0.034, 0, t + 0.108, -0.038);
      K.box('gold', 0.134, 0.012, 0.114, 0, t + 0.073, 0.0);
      K.box('gold', 0.134, 0.012, 0.038, 0, t + 0.172, -0.038);
      K.box('gold', 0.012, 0.03, 0.112, 0, t + 0.047, 0.0);
    },
    /* Rook, the Pyramid: a smooth four-sided pyramid of pale limestone with a gold cap, a dark doorway, on a low white base
       with a turquoise band */
    pyramid: function (K, T) {
      K.box('base', 0.6, 0.07, 0.6, 0, 0.035, 0);
      K.box('band', 0.604, 0.014, 0.604, 0, 0.056, 0);
      var y0 = 0.07, apex = 1.0, rb = 0.36, yc = 0.84, rc = rb * (apex - yc) / (apex - y0);
      flat(K, 'stone', new T.CylinderGeometry(rc, rb, yc - y0, 4, 1).rotateY(PI / 4).translate(0, (y0 + yc) / 2, 0));
      flat(K, 'gold', new T.ConeGeometry(rc, apex - yc, 4).rotateY(PI / 4).translate(0, (yc + apex) / 2, 0));
      var slope = Math.atan2(rb * Math.SQRT1_2, apex - y0), fz = function (yy) { return rb * Math.SQRT1_2 * (apex - yy) / (apex - y0); };
      slab(K, 'door', [[-0.05, 0], [0.05, 0], [0.05, 0.1], [0, 0.135], [-0.05, 0.1]], 0.02).rotateX(-slope).translate(0, 0.085, fz(0.085) + 0.003);
    },
    /* Bishop Thoth: a white ibis head with a long thin curved black beak, a blue wig, a white kilt and a broad collar, a
       reed pen held up in his right hand and an ankh in his left */
    thoth: function (K) {
      var e = person(K, { short: 1, robe: 'kilt', top: 'skin', sleeve: 'skin', skin: 'skin', belt: 'gold', cuff: 'gold',
        arms: [{ e: [-0.22, 0.45, 0.1], h: [-0.12, 0.57, 0.2] }, { e: [0.215, 0.45, 0.05], h: [0.235, 0.33, 0.1] }] });
      collar(K, 'collar', 'gold', 1);
      var y = 0.9, r = 0.094;
      K.limb('ibis', [0, 0.7, 0], [0, y - 0.03, 0.01], 0.05, 0.045);
      wig(K, 'wig', y, 0.11);
      ell(K, 'ibis', r, 0, y, 0.015, 0.92, 0.95, 1.2);
      ell(K, 'mask', r * 0.5, 0, y - 0.004, 0.072, 1.1, 0.95, 0.9);
      [-1, 1].forEach(function (s) { K.sph('eye', 0.014, s * 0.06, y + 0.015, 0.045); K.sph('white', 0.005, s * 0.066, y + 0.02, 0.055); });
      taper(K, 'beak', path(K, [[0, y - 0.005, 0.08], [0, y - 0.012, 0.15], [0, y - 0.04, 0.215], [0, y - 0.085, 0.262], [0, y - 0.135, 0.285]]), function (u) { return 0.021 - 0.016 * u; }, 20, 8);
      // the reed pen, held up before him, and the ankh hanging from his left hand
      var h = e[0];
      K.limb('pen', [h[0] - 0.01, h[1] - 0.04, h[2] - 0.01], [h[0] + 0.035, h[1] + 0.12, h[2] + 0.05], 0.006, 0.004);
      ankh(K, 'ankh', e[1]);
    },
    /* Knight Horus: a falcon head with a hooked beak and the falcon's dark cheek marks, the double crown (the red crown with
       its tall back and curl, the white crown rising out of it), a blue wig, a white kilt, a gold was sceptre and an ankh */
    horus: function (K) {
      var e = person(K, { short: 1, robe: 'kilt', top: 'skin', sleeve: 'skin', skin: 'skin', belt: 'gold', cuff: 'gold', broad: 1.05,
        arms: [{ e: [-0.25, 0.44, 0.07], h: [-0.25, 0.52, 0.13] }, { e: [0.24, 0.45, 0.05], h: [0.27, 0.33, 0.1] }] });
      collar(K, 'collar', 'gold', 1.05);
      var y = 0.89, r = 0.095;
      K.limb('falcon', [0, 0.7, 0], [0, y - 0.03, 0.03], 0.05, 0.048);
      wig(K, 'wig', y - 0.01, 0.11);
      ell(K, 'falcon', r, 0, y, 0.06, 1.0, 1.0, 1.1);
      ell(K, 'falconL', r * 0.55, 0, y - 0.045, 0.1, 1.2, 0.8, 0.8);
      [-1, 1].forEach(function (s) {
        K.sph('eye', 0.016, s * 0.06, y + 0.015, 0.11); K.sph('white', 0.005, s * 0.067, y + 0.02, 0.124);
        ell(K, 'falconD', 0.014, s * 0.062, y - 0.025, 0.11, 0.7, 1.9, 0.6);
      });
      taper(K, 'beak', path(K, [[0, y + 0.005, 0.15], [0, y - 0.008, 0.19], [0, y - 0.035, 0.212], [0, y - 0.055, 0.205]]), function (u) { return 0.024 - 0.018 * u; }, 14, 8);
      // the double crown
      var t = y + r * 0.8;
      K.add('crownR', new K.T.CylinderGeometry(0.083, 0.09, 0.075, 18, 1, true).translate(0, t + 0.03, 0.04));
      K.cyl('crownR', 0.083, 0.083, 0.005, 0, t + 0.067, 0.04);
      K.box('crownR', 0.07, 0.17, 0.026, 0, t + 0.12, -0.037);
      taper(K, 'crownR', path(K, [[0, t + 0.06, 0.12], [0, t + 0.1, 0.135], [0, t + 0.13, 0.155], [0, t + 0.12, 0.175], [0, t + 0.1, 0.17]]), 0.006, 14, 6);
      K.lathe('crownW', [[0.06, 0], [0.056, 0.05], [0.045, 0.12], [0.04, 0.17], [0.033, 0.2], [0.018, 0.215], [0, 0.218]], t + 0.02).translate(0, 0, 0.04);
      was(K, 'was', e[0], 1.08);
      ankh(K, 'ankh', e[1]);
    },
    /* Pawn, a Scarab guard: a striped white and blue headcloth, a white kilt, a turquoise collar, a tall round-topped shield
       of pale hide on his left arm with a blue scarab and a gold sun on it, a spear in his right hand */
    guard: function (K) {
      var e = person(K, { short: 1, robe: 'kilt', top: 'skin', sleeve: 'skin', skin: 'skin', belt: 'gold',
        arms: [{ e: [-0.235, 0.45, 0.07], h: [-0.245, 0.52, 0.13] }, { e: [0.235, 0.45, 0.06], h: [0.245, 0.43, 0.09] }] });
      collar(K, 'collar', 'gold', 1);
      var y = 0.86, r = 0.155;
      head(K, { y: y, r: r, skin: 'skin', hair: false, brows: 'calm', mouth: 'calm', earrings: false });
      nemes(K, 'cloth', 'cloth2', y, r, { flare: 1.45, lap: 0.6 });
      // the shield: tall, round-topped, facing out at his side
      var sx = 0.27, sy = 0.43, sz = 0.125, pts = [[-0.08, -0.15], [0.08, -0.15], [0.08, 0.07]];
      for (var i = 1; i < 8; i++) { var a = i / 8 * PI; pts.push([0.08 * Math.cos(a), 0.07 + 0.08 * Math.sin(a)]); }
      pts.push([-0.08, 0.07]);
      slab(K, 'shield', pts, 0.02).translate(sx, sy, sz);
      K.tor('rim', 0.08, 0.007, sx, sy + 0.07, sz + 0.008, 0, 0, 0, PI);
      // the scarab: a domed blue body, its head, its legs, and a gold sun above
      ell(K, 'scarab', 0.034, sx, sy - 0.02, sz + 0.012, 0.85, 1.15, 0.35);
      K.sph('scarab', 0.016, sx, sy + 0.028, sz + 0.012, 1.2, 0.8, 0.6);
      [-1, 1].forEach(function (s) { [-0.03, 0, 0.03].forEach(function (dy) { K.limb('scarab', [sx + s * 0.022, sy - 0.02 + dy, sz + 0.012], [sx + s * 0.05, sy - 0.025 + dy * 1.4, sz + 0.012], 0.004, 0.004); }); });
      K.cyl('gold', 0.022, 0.022, 0.006, sx, sy + 0.075, sz + 0.012, PI / 2);
      // the spear
      var h = e[0];
      K.limb('wood', [h[0], 0.06, h[2]], [h[0], 0.93, h[2]], 0.011, 0.011);
      K.cone('spearhead', 0.022, 0.09, h[0], 0.97, h[2]);
    },

    /* ---------- the forces of chaos ---------- */
    /* King Set: a human body with the Set-animal head (red, a long curved snout, tall square-topped ears), a dark kilt with
       a gold belt, a dark teal and gold collar, a dark was sceptre */
    set: function (K) {
      var e = person(K, { short: 1, robe: 'kilt', top: 'skin', sleeve: 'skin', skin: 'skin', belt: 'gold', cuff: 'gold', broad: 1.08,
        arms: [{ e: [-0.26, 0.44, 0.07], h: [-0.26, 0.52, 0.13] }, { e: [0.24, 0.45, 0.06], h: [0.25, 0.32, 0.1] }] });
      collar(K, 'collar', 'gold', 1.08);
      var y = 0.88;
      K.limb('setHead', [0, 0.7, 0], [0, y - 0.03, 0.02], 0.05, 0.046);
      ell(K, 'setHead', 0.085, 0, y, 0.02, 0.95, 0.95, 1.1);
      taper(K, 'snout', path(K, [[0, y - 0.005, 0.06], [0, y - 0.005, 0.13], [0, y - 0.025, 0.19], [0, y - 0.06, 0.232], [0, y - 0.09, 0.245]]), function (u) { return 0.04 - 0.018 * u; }, 20, 8);
      [-1, 1].forEach(function (s) {
        K.sph('eye', 0.013, s * 0.05, y + 0.02, 0.075); K.sph('white', 0.004, s * 0.055, y + 0.024, 0.087);
        // the ears: tall stalks with flat, square tops
        K.limb('ear', [s * 0.04, y + 0.06, -0.01], [s * 0.058, y + 0.215, -0.005], 0.014, 0.012);
        K.box('ear', 0.06, 0.03, 0.028, s * 0.062, y + 0.228, -0.005, 0, 0, -s * 0.1);
      });
      was(K, 'was', e[0], 1.1);
    },
    /* Queen Serket: a woman in a dark teal dress with a gold hem and belt, a gold and teal collar, a black wig with a gold
       band, a gold scorpion on top of her head, tail raised and claws forward; an ankh in her left hand */
    serket: function (K) {
      var e = person(K, { robe: 'dress', top: 'dress', sleeve: 'skin', skin: 'skin', hem: 'gold', belt: 'gold', cuff: 'gold',
        arms: [{ e: [-0.22, 0.47, 0.1], h: [-0.15, 0.6, 0.2] }, { e: [0.215, 0.45, 0.05], h: [0.235, 0.33, 0.1] }] });
      collar(K, 'gold', 'collar', 1);
      var y = 0.86, r = 0.152;
      ell(K, 'hair', r * 1.05, 0, y - r * 0.15, -r * 0.3, 1.05, 1.25, 0.8);
      [-1, 1].forEach(function (s) { ell(K, 'hair', r * 0.36, s * r * 0.85, y - r * 1.2, r * 0.35, 0.95, 2.0, 0.7); });
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mouth: 'calm', earrings: true });
      K.tor('gold', r * 1.04, r * 0.06, 0, y + r * 0.42, -r * 0.03, PI / 2);
      // the scorpion: a body of segments along her head, the claws reaching forward over her brow, the tail curled up behind
      var t = y + r * 1.0;
      for (var i = 0; i < 4; i++) ell(K, 'scorp', 0.04 - i * 0.003, 0, t + 0.014, 0.05 - i * 0.045, 1.15, 0.55, 0.8);
      [-1, 1].forEach(function (s) {
        K.limb('scorp', [s * 0.024, t + 0.014, 0.07], [s * 0.055, t + 0.022, 0.118], 0.009, 0.008);
        ell(K, 'scorp', 0.022, s * 0.058, t + 0.026, 0.145, 0.8, 0.55, 1.4);
        [0.03, -0.02, -0.07].forEach(function (z) { K.limb('scorp', [s * 0.032, t + 0.008, z], [s * 0.08, t - 0.014, z - 0.012], 0.006, 0.005); });
      });
      taper(K, 'scorp', path(K, [[0, t + 0.016, -0.115], [0, t + 0.055, -0.155], [0, t + 0.12, -0.155], [0, t + 0.16, -0.1], [0, t + 0.15, -0.055]]), function (u) { return 0.017 - 0.008 * u; }, 16, 8);
      K.cone('scorp', 0.011, 0.04, 0, t + 0.13, -0.045, 2.4);
      ankh(K, 'ankh', e[1]);
    },
    /* Rook, the Sphinx: a lion lying on a black plinth with a gold rim, front paws forward, the tail round its haunch; a
       pharaoh's head in a gold and dark teal headcloth with the uraeus and a gold beard. Built side on, head to +x, then
       turned to the player. */
    sphinx: function (K) {
      into(K, function (S) {
        S.box('plinth', 0.8, 0.14, 0.28, 0, 0.07, 0);
        S.box('gold', 0.806, 0.014, 0.286, 0, 0.125, 0);
        ell(S, 'lion', 0.17, -0.08, 0.29, 0, 1.75, 0.72, 0.8);
        ell(S, 'lion', 0.12, -0.25, 0.27, 0, 0.95, 1.0, 1.05);
        ell(S, 'lion', 0.12, 0.1, 0.39, 0, 1.0, 1.4, 0.95);
        [-1, 1].forEach(function (s) {
          ell(S, 'lion', 0.08, -0.24, 0.21, s * 0.085, 1.45, 0.75, 0.8);
          ell(S, 'lion', 0.045, -0.14, 0.16, s * 0.1, 1.6, 0.5, 0.7);
          S.limb('lion', [0.1, 0.22, s * 0.065], [0.3, 0.17, s * 0.07], 0.044, 0.033);
          ell(S, 'lion', 0.036, 0.33, 0.165, s * 0.07, 1.4, 0.65, 1.0);
        });
        taper(S, 'lion', path(S, [[-0.36, 0.24, -0.02], [-0.38, 0.18, 0.06], [-0.32, 0.155, 0.12], [-0.2, 0.15, 0.135], [-0.12, 0.15, 0.13]]), function (u) { return 0.016 - 0.004 * u; }, 16, 6);
        S.sph('lion', 0.02, -0.12, 0.155, 0.13);
        S.limb('lion', [0.1, 0.42, 0], [0.16, 0.7, 0], 0.085, 0.07);
        // the head, facing along the body and turned a little to the player
        into(S, function (H) {
          var r = 0.1;
          H.sph('lion', r, 0, 0, 0);
          nemes(H, 'nemes', 'nemes2', 0, r, { flare: 1.7, lap: -0.21, uraeus: true });
          [-1, 1].forEach(function (s) { H.sph('white', r * 0.17, s * r * 0.36, r * 0.08, r * 0.88, 1.2, 0.9, 0.5); H.sph('eye', r * 0.09, s * r * 0.36, r * 0.08, r * 0.95); });
          H.box('lion', r * 0.18, r * 0.35, r * 0.2, 0, -r * 0.05, r * 0.98);
          H.limb('gold', [0, -r * 0.8, r * 0.66], [0, -r * 1.45, r * 0.76], 0.013, 0.017);
        }, PI / 2 - 0.3, [0.17, 0.795, 0]);
      }, -0.6, [0, 0, 0]);
    },
    /* Bishop Apep: a great black serpent coiled twice on the ground, its neck raised high and its head forward, gold rings
       and dark teal rings along its body, amber eyes, open jaws with fangs and a forked tongue; no hood */
    apep: function (K, T) {
      var pts = [], i, n = 18, end = PI * 3.6, off = PI - end;
      for (i = 0; i <= n; i++) { var u = i / n, a = off + u * end, rr = 0.26 - 0.1 * u; pts.push([rr * Math.sin(a), 0.062 + 0.18 * u * u, rr * Math.cos(a)]); }
      [[0, 0.4, -0.12], [0, 0.55, -0.02], [0, 0.68, -0.07], [0, 0.8, -0.03], [0, 0.875, 0.05], [0, 0.9, 0.1]].forEach(function (p) { pts.push(p); });
      var c = path(K, pts), rf = function (u) { return u < 0.62 ? 0.012 + 0.05 * Math.min(1, u * 6) : 0.062 - (u - 0.62) / 0.38 * 0.02; };
      taper(K, 'serpent', c, rf, 110, 10);
      // the rings along the body
      for (i = 1; i <= 27; i++) { var u2 = i / 28, P = c.getPointAt(u2), tg = c.getTangentAt(u2); ring(K, i % 3 === 0 ? 'ring' : 'gold', rf(u2) + 0.002, 0.007, [P.x, P.y, P.z], [tg.x, tg.y, tg.z]); }
      // the head: a broad flat wedge, open jaws, fangs, a forked tongue, amber eyes under heavy brows
      var hy = 0.915, hz = 0.135;
      ell(K, 'serpent', 0.06, 0, hy, hz, 0.95, 0.62, 1.45, -0.1);
      ell(K, 'serpent', 0.048, 0, hy - 0.038, hz + 0.008, 0.85, 0.35, 1.35, 0.25);
      ell(K, 'mouth', 0.036, 0, hy - 0.02, hz + 0.02, 0.8, 0.3, 1.3, 0.1);
      [-1, 1].forEach(function (s) {
        K.cone('teeth', 0.006, 0.026, s * 0.022, hy - 0.022, hz + 0.06, PI);
        K.sph('eye', 0.011, s * 0.035, hy + 0.022, hz + 0.03); K.sph('white', 0.0035, s * 0.038, hy + 0.027, hz + 0.039);
        K.box('serpent', 0.03, 0.008, 0.03, s * 0.033, hy + 0.033, hz + 0.025, 0, 0, s * 0.3);
        K.limb('tongue', [0, hy - 0.03, hz + 0.1], [s * 0.012, hy - 0.04, hz + 0.13], 0.003, 0.002);
      });
      K.limb('tongue', [0, hy - 0.025, hz + 0.05], [0, hy - 0.03, hz + 0.1], 0.004, 0.003);
      [[0, 0.012, -0.02], [0, 0.015, 0.02]].forEach(function (p) { K.sph('gold', 0.009, p[0], hy + 0.03 + p[1], hz + p[2], 1, 0.4, 1); });
    },
    /* Knight Anubis: a black jackal head with tall pointed ears lined with gold, a long straight muzzle, a black and gold
       wig, a broad gold collar, a black kilt with a gold apron, a gold was sceptre */
    anubis: function (K) {
      var e = person(K, { short: 1, robe: 'kilt', top: 'skin', sleeve: 'skin', skin: 'skin', belt: 'gold', cuff: 'gold', broad: 1.05,
        arms: [{ e: [-0.25, 0.44, 0.07], h: [-0.25, 0.52, 0.13] }, { e: [0.24, 0.45, 0.05], h: [0.27, 0.33, 0.1] }] });
      slab(K, 'gold', [[-0.045, 0.43], [0.045, 0.43], [0.06, 0.28], [-0.06, 0.28]], 0.012).translate(0, 0, 0.198);
      collar(K, 'gold', 'collar', 1.05);
      var y = 0.885;
      K.limb('jackal', [0, 0.7, 0], [0, y - 0.03, 0.01], 0.05, 0.046);
      wig(K, 'wig', y - 0.01, 0.11);
      ell(K, 'jackal', 0.08, 0, y, 0.0, 0.95, 1.0, 1.0);
      taper(K, 'jackal', path(K, [[0, y - 0.01, 0.04], [0, y - 0.02, 0.15], [0, y - 0.03, 0.26]]), function (u) { return 0.04 - 0.028 * u; }, 16, 8);
      K.sph('nose', 0.013, 0, y - 0.03, 0.262);
      [-1, 1].forEach(function (s) {
        K.sph('eye', 0.012, s * 0.045, y + 0.02, 0.06); K.sph('white', 0.004, s * 0.05, y + 0.024, 0.07);
        // the ears: tall points, lined with gold in front
        K.cone('jackal', 0.032, 0.15, s * 0.062, y + 0.13, -0.01, 0, 0, -s * 0.12);
        K.cone('earIn', 0.02, 0.1, s * 0.059, y + 0.12, 0.012, 0, 0, -s * 0.12);
      });
      was(K, 'was', e[0], 1.08);
    },
    /* Pawn, a Mummy: upright and calm, wound in pale linen bandages from head to foot, the arms crossed over the chest, a
       dark teal collar and a gold scarab amulet, the eyes closed */
    mummy: function (K) {
      var prof = [[0, 0], [0.125, 0], [0.133, 0.04], [0.122, 0.14], [0.145, 0.3], [0.17, 0.45], [0.186, 0.56], [0.182, 0.62], [0.13, 0.67], [0.072, 0.7], [0.072, 0.74], [0, 0.74]];
      K.lathe('wrap', prof, 0);
      var y = 0.835, r = 0.128;
      ell(K, 'wrap', r, 0, y, 0, 0.95, 1.1, 1.0);
      // the bandages: rings wound round the body and the head, tilted one way and the other
      for (var i = 0; i < 12; i++) { var yy = 0.05 + i * 0.05; if (yy > 0.42 && yy < 0.63) continue; K.tor('wrap2', rAt(prof, yy) + 0.003, 0.007, 0, yy, 0, PI / 2 + (i % 2 ? 0.12 : -0.12)); }
      [[y - 0.06, 0.12], [y + 0.05, -0.14], [y + 0.11, 0.18]].forEach(function (b) { var rr = Math.sqrt(Math.max(r * r - Math.pow(b[0] - y, 2) / 1.21, 0)) * 0.97 + 0.004; K.tor('wrap2', rr, 0.007, 0, b[0], 0, PI / 2 + b[1]); });
      // the face: the closed eyes, a band across the brow
      [-1, 1].forEach(function (s) { K.box('eye', r * 0.24, r * 0.045, r * 0.05, s * r * 0.34, y + r * 0.08, r * 0.92, 0, s * 0.3, s * -0.12); });
      K.box('lip', r * 0.2, r * 0.035, r * 0.05, 0, y - r * 0.34, r * 0.9);
      // the collar and the amulet
      K.lathe('collar', [[0.074, 0.705], [0.115, 0.68], [0.16, 0.645], [0.186, 0.615]], 0);
      K.tor('gold', 0.186, 0.006, 0, 0.613, 0, PI / 2);
      // the arms: down from the shoulders, the forearms crossed over the chest, the hands at the shoulders
      [-1, 1].forEach(function (s) {
        var sh = [s * 0.18, 0.6, 0.0], el = [s * 0.215, 0.47, 0.09], md = [-s * 0.01, 0.535, 0.2 + (s > 0 ? 0.02 : 0)], hd = [-s * 0.13, 0.6, 0.165 + (s > 0 ? 0.02 : 0)];
        K.sph('arm', 0.054, sh[0], sh[1], sh[2]); K.limb('arm', sh, el, 0.047, 0.043); K.sph('arm', 0.043, el[0], el[1], el[2]);
        K.limb('arm', el, md, 0.039, 0.036); K.limb('arm', md, hd, 0.036, 0.034); K.sph('arm', 0.035, hd[0], hd[1], hd[2]);
        // the bandages round the arms
        [0.35, 0.7].forEach(function (u) { ring(K, 'wrap2', 0.046, 0.006, [sh[0] + (el[0] - sh[0]) * u, sh[1] + (el[1] - sh[1]) * u, sh[2] + (el[2] - sh[2]) * u], [el[0] - sh[0], el[1] - sh[1], el[2] - sh[2]], 16); });
      });
      ell(K, 'gold', 0.024, 0, 0.46, 0.18, 0.9, 1.1, 0.5);
      ell(K, 'collar', 0.012, 0, 0.485, 0.19, 1, 0.8, 0.5);
    }
  };

  /* the colours: the set's palettes in themes.js (pw: gold #f0cf6f and #a87a12, turquoise #2b8a9e; pb: dark teal #132a2e and
     #1b7f6c, black #05110f, gold #e0b23c), with lapis blue and red as in temple painting */
  var GW = '#d4a537', GB = '#e0b23c', TQ = '#2b8a9e', LP = '#2a4f9e', LIN = '#f4f0e6', SKM = '#b8794a', SKF = '#d6a171', TL = '#1b7f6c', TD = '#132a2e', BK = '#0e1413';
  var CAST = {
    w: {
      k: ['pharaoh', { kilt: LIN, skin: SKM, gold: GW, collar: TQ, nemes: '#e2b33f', nemes2: LP, beard: LP, crook: LP, flail: LP, hair: '#1a1410' }],
      q: ['isis', { dress: LIN, skin: SKF, gold: GW, collar: TQ, hair: '#141110', throne: LP, wing: TQ, wing2: LP, wing3: '#b5452f' }],
      r: ['pyramid', { base: '#f0ebdc', band: TQ, stone: '#e3cf9a', gold: GW, door: '#2a2018' }],
      b: ['thoth', { kilt: LIN, skin: SKM, gold: GW, collar: TQ, ibis: '#f1ede4', beak: '#16120f', mask: '#16120f', wig: LP, ankh: GW, pen: '#c8b07a' }],
      n: ['horus', { kilt: LIN, skin: SKM, gold: GW, collar: TQ, falcon: '#7a5232', falconL: '#eadfc4', falconD: '#2a1d14', beak: '#3a3530', eye: '#1c1310', wig: LP, crownW: '#f6f3ea', crownR: '#b8322a', was: GW, ankh: GW }],
      p: ['guard', { kilt: LIN, skin: SKM, gold: GW, collar: TQ, cloth: '#f2eee2', cloth2: LP, shield: '#efe6cf', rim: '#8a5a2e', scarab: LP, wood: '#7a5636', spearhead: '#b98a4a', hair: '#1a1410' }]
    },
    b: {
      k: ['set', { kilt: TD, skin: '#7a4a2c', gold: GB, collar: TL, setHead: '#9c3b26', snout: '#9c3b26', ear: '#9c3b26', eye: '#e0b23c', was: '#101615' }],
      q: ['serket', { dress: TL, skin: '#a8703f', gold: GB, collar: TD, hair: BK, scorp: GB, ankh: GB }],
      r: ['sphinx', { plinth: BK, gold: GB, lion: '#26302d', nemes: GB, nemes2: TL, eye: '#0a0a0a', white: '#e8e2d0' }],
      b: ['apep', { serpent: '#0b1311', gold: GB, ring: TL, mouth: '#6a1a1a', teeth: '#f2f2ea', tongue: '#b0302a', eye: '#e8a33a' }],
      n: ['anubis', { kilt: BK, skin: '#7a4a2c', gold: GB, collar: TL, jackal: '#121212', earIn: GB, nose: '#050505', eye: '#e0b23c', wig: TD, was: GB }],
      p: ['mummy', { wrap: '#d6c9a8', wrap2: '#b9a98a', arm: '#d6c9a8', eye: '#4a3c2c', lip: '#9a8a6e', collar: TL, gold: GB }]
    }
  };
  var MAT = { kilt: [0.7, 0], dress: [0.65, 0.02], collar: [0.45, 0.1], nemes: [0.35, 0.6], nemes2: [0.5, 0.05], beard: [0.5, 0.1], crook: [0.4, 0.3], flail: [0.4, 0.3],
    throne: [0.45, 0.1], wing: [0.5, 0.05], wing2: [0.5, 0.05], wing3: [0.5, 0.05], base: [0.75, 0], band: [0.4, 0.1], stone: [0.8, 0.02], door: [1, 0], ibis: [0.6, 0], beak: [0.4, 0], mask: [0.5, 0],
    wig: [0.55, 0.1], ankh: [0.25, 0.95], pen: [0.7, 0], falcon: [0.75, 0], falconL: [0.7, 0], falconD: [0.7, 0], crownW: [0.5, 0.02], crownR: [0.5, 0.02], was: [0.35, 0.75],
    cloth: [0.65, 0], cloth2: [0.6, 0.02], shield: [0.7, 0], rim: [0.6, 0.1], scarab: [0.3, 0.4], spearhead: [0.35, 0.7], setHead: [0.6, 0], snout: [0.6, 0], ear: [0.6, 0],
    scorp: [0.3, 0.85], plinth: [0.5, 0.1], lion: [0.6, 0.05], serpent: [0.35, 0.15], ring: [0.4, 0.1], mouth: [0.8, 0], teeth: [0.35, 0], tongue: [0.5, 0], jackal: [0.45, 0.1],
    earIn: [0.3, 0.85], nose: [0.4, 0], wrap: [0.85, 0], wrap2: [0.85, 0], arm: [0.85, 0] };
  var DEF = { gold: '#d4a537', eye: '#1c1310', white: '#fbf6ec', lip: '#a3354a', hair: '#1a1410' };
  Rama3D.register('egypt', { chars: C, cast: CAST, mat: MAT, def: DEF });
})();
