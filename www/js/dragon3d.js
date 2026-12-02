/* ---------- Dragon Kingdoms 3D figures (slice D3D): an original medieval fantasy war. Painted statues as for the other sets,
   with the set colours as accents (3D-D40). The kingdoms differ by shape, not only colour (3D-D48): the Green kingdom in
   green and gold with bright steel, rounded armour and capes; the Iron kingdom in dark iron with ember orange and spiky,
   angular armour. The Dragon and the Wyvern stand on their own, no riders (3D-D46), proud, not scary: noble heads, small
   horns, mouths closed (3D-D47). Original designs built from simple shapes with the kit in ramayana3d.js, no likeness to
   any book, film, TV or game dragon, knight or kingdom. Flames and embers are bright colours, not lights. No model files.
   Each figure stands at y = 0, about 1 unit tall, facing +z. ---------- */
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
  /* a tube along a curve whose radius changes along it (rf: a number, or a function of 0..1): legs, necks, tails, plumes */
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
  /* parts built by fn in their own kit, then scaled, turned round y and moved into K; returns what fn returns */
  function into(K, fn, s, ry, off) {
    var S = new Kit(); S.T = K.T; var out = fn(S);
    Object.keys(S.p).forEach(function (key) { S.p[key].forEach(function (g) { g.scale(s, s, s); if (ry) g.rotateY(ry); g.translate(off[0], off[1], off[2]); K.add(key, g); }); });
    return out;
  }
  /* a sheet seen from both sides (capes, wing skins): the shape, and the same shape turned inside out */
  function both(K, key, g) {
    K.add(key, g);
    var h = g.toNonIndexed(), p = h.attributes.position.array, n = h.attributes.normal.array, i, j, t;
    for (i = 0; i < p.length; i += 9) for (j = 0; j < 3; j++) { t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; t = n[i + 3 + j]; n[i + 3 + j] = n[i + 6 + j]; n[i + 6 + j] = t; }
    for (i = 0; i < n.length; i++) n[i] = -n[i];
    return K.add(key, h);
  }
  var lerp = function (a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  /* a lathe with its own number of sides: 28 for the round Green kingdom, 6 for the angular Iron kingdom */
  function lathe(K, key, pts, y, seg) {
    var g = new K.T.LatheGeometry(pts.map(function (p) { return new K.T.Vector2(Math.max(0.0005, p[0]), p[1]); }), seg || 28); g.translate(0, y || 0, 0); return K.add(key, g);
  }
  /* a limb between two points with its own number of sides */
  function lb(K, key, a, b, r1, r2, seg) {
    var T = K.T, A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A), L = d.length();
    var g = new T.CylinderGeometry(r2, r1, L, seg || 10), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new T.Vector3(1, 1, 1))); return K.add(key, g);
  }
  /* a spike: a slim cone from its base at, pointing along dir */
  function spike(K, key, at, dir, r, h, seg) {
    var T = K.T, g = new T.ConeGeometry(r, h, seg || 6), d = new T.Vector3(dir[0], dir[1], dir[2]).normalize();
    g.translate(0, h / 2, 0); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)));
    g.translate(at[0], at[1], at[2]); return K.add(key, g);
  }
  /* a flat shape from 2D points (x across, y up), d thick, facing +z: blades, shields, banners, axe heads */
  function flat(K, key, pts, d) {
    var T = K.T, s = new T.Shape();
    pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); });
    var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2); return K.add(key, g);
  }
  /* a sword: the blade (smooth, or jagged with teeth on both edges) from the guard at, along dir in the x, y plane, its flat
     to the front; a guard, a grip back from the guard into the hand, a pommel. o: keys blade, guard, grip, pommel */
  function sword(K, o) {
    var len = o.len, w = o.w, half = w / 2, pts;
    if (o.jag) {
      var R = [[half, 0]], n = 4, i;
      for (i = 0; i < n; i++) { var y0 = len * (0.12 + i * 0.17); R.push([half + w * 0.42, y0 + len * 0.05], [half, y0 + len * 0.11]); }
      R.push([half * 0.8, len * 0.84]);
      pts = R.concat([[0, len]], R.slice().reverse().map(function (p) { return [-p[0], p[1]]; }));
    } else pts = [[half, 0], [half * 0.92, len * 0.82], [0, len], [-half * 0.92, len * 0.82], [-half, 0]];
    var a = Math.atan2(-o.dir[0], o.dir[1]), at = o.at;
    flat(K, o.blade, pts, 0.012).rotateZ(a).translate(at[0], at[1], at[2]);
    var g = new K.T.BoxGeometry(w * 3, 0.022, 0.03); g.rotateZ(a); g.translate(at[0], at[1], at[2]); K.add(o.guard, g);
    var back = [at[0] - o.dir[0] * 0.11, at[1] - o.dir[1] * 0.11, at[2]];
    lb(K, o.grip, at, back, 0.014, 0.014, 8);
    K.sph(o.pommel || o.guard, 0.022, back[0] - o.dir[0] * 0.015, back[1] - o.dir[1] * 0.015, back[2]);
  }

  /* ---------- people: painted statues in armour or a gown ----------
     o: seg (28 round, 6 angular), lift (a taller figure: the upper body rises, the legs grow), legs, boot, skirt (keys; or
     gown: a long gown to the ground, flare), chest, belt, pauldron ('round' or 'spiky', key 'pauldron'), arm, hand (keys),
     palm (a flat open hand), arms: two arms, each { e, h } (elbow and hand), the first on the figure's right (-x).
     Returns the two hand points. */
  var CHEST = [[0, 0.42], [0.165, 0.42], [0.18, 0.5], [0.176, 0.53], [0.17, 0.58], [0.12, 0.645], [0.06, 0.67], [0, 0.67]];
  function person(K, o) {
    var L = o.lift || 0, sg = o.seg || 28, ang = sg < 12, f = o.flare || 1, ls = ang ? 6 : 12;
    if (o.gown) {
      lathe(K, o.gown, [[0, 0], [0.25 * f, 0], [0.255 * f, 0.02], [0.232 * f, 0.1], [0.205, 0.24], [0.185, 0.36], [0.17, 0.44 + L], [0, 0.44 + L]], 0, o.gseg || sg);
      if (o.hem) lathe(K, o.hem, [[0.252 * f, 0], [0.262 * f, 0], [0.262 * f, 0.03], [0.247 * f, 0.03]], 0, o.gseg || sg);
    } else {
      [-1, 1].forEach(function (s) {
        lb(K, o.legs, [s * 0.075, 0.4 + L, 0], [s * 0.082, 0.07, 0.01], 0.057, 0.045, ls);
        if (ang) K.box(o.boot || o.legs, 0.085, 0.07, 0.15, s * 0.084, 0.035, 0.035); else ell(K, o.boot || o.legs, 0.05, s * 0.084, 0.04, 0.035, 0.95, 0.8, 1.55, 0, 0, 0, 12, 8);
      });
      lathe(K, o.skirt, [[0, 0.23 + L], [0.198, 0.23 + L], [0.2, 0.26 + L], [0.178, 0.36 + L], [0.168, 0.46 + L], [0, 0.46 + L]], 0, sg);
      if (o.hem) lathe(K, o.hem, [[0.2, 0.225 + L], [0.212, 0.225 + L], [0.212, 0.25 + L], [0.2, 0.25 + L]], 0, sg);
    }
    lathe(K, o.chest, CHEST.map(function (p) { return [p[0], p[1] + L]; }), 0, sg);
    if (o.belt) lathe(K, o.belt, [[0.17, 0.425 + L], [0.18, 0.425 + L], [0.18, 0.458 + L], [0.17, 0.458 + L]], 0, sg);
    K.cyl(o.neck || 'skin', 0.05, 0.056, 0.09, 0, 0.69 + L, 0);
    var ends = [];
    [-1, 1].forEach(function (s, j) {
      var sh = [s * 0.17, 0.6 + L, 0], A = o.arms[j], e = [A.e[0], A.e[1] + L, A.e[2]], h = [A.h[0], A.h[1] + L, A.h[2]];
      if (o.pauldron === 'round') { var pg = new K.T.SphereGeometry(0.082, 16, 8, 0, PI * 2, 0, PI * 0.58); pg.scale(1, 0.85, 1); pg.rotateZ(-s * 0.35); pg.translate(s * 0.185, 0.6 + L, 0); K.add('pauldron', pg); }
      if (o.pauldron === 'spiky') {
        var cg = new K.T.ConeGeometry(0.088, 0.11, 4); cg.rotateY(PI / 4); cg.rotateZ(-s * 0.45); cg.translate(s * 0.2, 0.64 + L, 0); K.add('pauldron', cg);
        spike(K, 'spike', [s * 0.21, 0.67 + L, 0.025], [s * 0.45, 1, 0.1], 0.016, 0.085); spike(K, 'spike', [s * 0.22, 0.66 + L, -0.035], [s * 0.6, 1, -0.2], 0.014, 0.07);
      }
      lb(K, o.arm, sh, e, 0.048, 0.044, ls); K.sph(o.arm, 0.044, e[0], e[1], e[2]);
      lb(K, o.arm, e, lerp(e, h, 0.82), 0.044, 0.04, ls);
      if (o.cuff) lb(K, o.cuff, lerp(e, h, 0.6), lerp(e, h, 0.8), 0.05, 0.054, ls);
      if (o.palm && o.palm[j]) ell(K, o.hand, 0.042, h[0], h[1], h[2], 1.15, 0.45, 1.1, 0, 0, s * -0.15, 12, 8);
      else ell(K, o.hand, 0.04, h[0], h[1], h[2], 1, 1.1, 1, 0, 0, 0, 12, 8);
      ends.push(h);
    });
    return ends;
  }
  /* a green cape from the shoulders down the back, seen from both sides; to: how low it falls */
  function cape(K, key, to, L) {
    var top = 0.665 + (L || 0), g = new K.T.CylinderGeometry(0.2, to < 0.2 ? 0.3 : 0.26, top - to, 20, 4, true, PI - 1.45, 2.9);
    g.translate(0, (top + to) / 2, -0.025); both(K, key, g);
    K.tor(key, 0.12, 0.022, 0, top - 0.01, -0.01, PI / 2 + 0.25);
  }

  /* ---------- headgear ---------- */
  /* the Green kingdom's rounded crown: a gold band, rounded points topped with gold balls, a green velvet cap inside.
     y, r: the head's middle and radius; h: the points' height; n: how many points */
  function crownRound(K, y, r, h, n) {
    var R = r * 0.96, b = y + r * 0.5;
    lathe(K, 'crown', [[R * 0.98, 0], [R * 1.07, 0], [R * 1.09, h * 0.42], [R * 1.0, h * 0.42]], b, 28);
    ell(K, 'cap', R * 0.95, 0, b + h * 0.3, 0, 1, 0.75, 1, 0, 0, 0, 16, 10);
    for (var i = 0; i < n; i++) {
      var a = i / n * PI * 2, x = Math.sin(a) * R * 1.06, z = Math.cos(a) * R * 1.06;
      K.add('crown', new K.T.ConeGeometry(0.026, h * 0.72, 10).translate(x, b + h * 0.42 + h * 0.36, z));
      K.sph('crown', 0.021, x, b + h * 1.12, z);
      K.sph('gem', 0.016, Math.sin(a) * R * 1.1, b + h * 0.21, Math.cos(a) * R * 1.1);
    }
  }
  /* the Iron kingdom's spiked crown: an angular iron band with tall iron spikes and an ember stone in front */
  function crownSpiked(K, y, r, h, n) {
    var R = r * 0.97, b = y + r * 0.48;
    lathe(K, 'crown', [[R * 0.98, 0], [R * 1.1, 0], [R * 1.14, h * 0.35], [R * 1.02, h * 0.35]], b, 7);
    for (var i = 0; i < n; i++) {
      var a = i / n * PI * 2, x = Math.sin(a) * R * 1.08, z = Math.cos(a) * R * 1.08, tall = i === 0 ? 1.25 : i % 2 ? 0.8 : 1;
      spike(K, 'spike', [x, b + h * 0.3, z], [Math.sin(a) * 0.18, 1, Math.cos(a) * 0.18], Math.min(0.022, h * tall * 0.19), h * tall, 6);
    }
    ell(K, 'ember', 0.022, 0, b + h * 0.18, R * 1.13, 1, 1, 0.6, 0, 0, 0, 10, 8);
  }
  /* an open-faced helm: a dome over the head (round, or angular with a ridge), the sides and back down to the jaw, a brow band */
  function helm(K, key, y, r, seg) {
    var ang = seg < 12, top = ang ? [[r * 0.5, r * 1.2], [0, r * 1.42]] : [[r * 0.55, r * 1.14], [r * 0.3, r * 1.22], [0, r * 1.25]];
    lathe(K, key, [[r * 1.12, r * 0.4], [r * 1.1, r * 0.62], [r * 0.95, r * 0.92]].concat(top), y, seg);
    var g = new K.T.LatheGeometry([[r * 1.13, -r * 0.55], [r * 1.14, -r * 0.1], [r * 1.12, r * 0.45]].map(function (p) { return new K.T.Vector2(p[0], p[1]); }), seg < 12 ? 6 : 20, 0.75, 2 * PI - 1.5);
    g.translate(0, y, 0); both(K, key, g);
    if (ang) K.box(key, r * 0.12, r * 0.7, r * 0.12, 0, y + r * 0.62, r * 1.02, -0.3, 0, 0);
    else K.tor(key, r * 1.1, r * 0.06, 0, y + r * 0.42, 0, PI / 2);
  }

  /* ---------- the knights: built side on, head to +x ---------- */
  /* a wing: a skin sheet from the shoulder root out (+z for s = 1) and up, swept back as it rises, with bones from the root
     to the wrist and fingers from the wrist to the points. pts: the outline in (u out, v up); wr: the wrist; tips: finger
     ends; claw: a claw on the wrist (the Wyvern's wings are its arms) */
  function wing(S, o) {
    var sh = o.root, s = o.s, W = function (u, v) { return [sh[0] - v * o.sweep - u * o.back, sh[1] + v, s * (Math.abs(sh[2]) + u)]; };
    var shp = new S.T.Shape(); o.pts.forEach(function (p, i) { if (i) shp.lineTo(p[0], p[1]); else shp.moveTo(p[0], p[1]); });
    var g = new S.T.ShapeGeometry(shp), a = g.attributes.position.array;
    for (var i = 0; i < a.length; i += 3) { var q = W(a[i], a[i + 1]); a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; }
    g.computeVertexNormals(); both(S, o.skin, g);
    var wr = W(o.wr[0], o.wr[1]), mid = W(o.wr[0] * 0.45, o.wr[1] * 0.5 + 0.03);
    taper(S, o.bone, path(S, [W(0, 0.04), mid, wr]), function (u) { return o.br * (1 - 0.35 * u); }, 10, 6);
    o.tips.forEach(function (t) { lb(S, o.bone, wr, W(t[0], t[1]), o.br * 0.55, o.br * 0.25, 6); });
    if (o.claw) { S.add(o.claw, new S.T.ConeGeometry(0.014, 0.07, 6).rotateZ(-0.5).translate(wr[0] + 0.02, wr[1] + 0.03, wr[2])); }
  }
  var DWING = [[0, -0.07], [0, 0.06], [0.06, 0.3], [0.12, 0.5], [0.2, 0.43], [0.3, 0.46], [0.26, 0.33], [0.37, 0.3], [0.3, 0.19], [0.36, 0.08], [0.23, 0.05], [0.13, -0.04], [0.05, -0.11]];
  /* the Dragon: rearing on its hind legs and tail, the front legs raised, a green body with a gold belly, a long neck, a
     noble head with a closed mouth, small horns, rounded gold back fins and green wings raised */
  function dragon(S) {
    [-1, 1].forEach(function (s) {
      var z = s * 0.1;
      ell(S, 'scale', 0.095, -0.06, 0.27, s * 0.08, 1.15, 1.2, 0.8);
      taper(S, 'leg', path(S, [[-0.06, 0.27, z], [0.03, 0.16, z * 1.1], [-0.04, 0.08, z * 1.1], [-0.02, 0.035, z * 1.1], [0.07, 0.03, z * 1.1]]), function (u) { return 0.052 - 0.024 * u; }, 16, 8);
      [-0.028, 0, 0.028].forEach(function (dz) { S.cone('claw', 0.011, 0.045, 0.11, 0.02, z * 1.1 + dz, 0, 0, -PI / 2); });
      taper(S, 'leg', path(S, [[0.07, 0.6, s * 0.08], [0.17, 0.51, s * 0.12], [0.25, 0.58, s * 0.11]]), function (u) { return 0.042 - 0.016 * u; }, 12, 8);
      [-0.022, 0, 0.022].forEach(function (dz) { S.cone('claw', 0.009, 0.04, 0.275, 0.6, s * 0.11 + dz, 0, 0, -0.9); });
    });
    ell(S, 'scale', 0.13, 0.02, 0.45, 0, 1, 1.65, 0.95, 0, 0, -0.55);
    ell(S, 'belly', 0.11, 0.075, 0.445, 0, 0.62, 1.5, 0.82, 0, 0, -0.55);
    taper(S, 'scale', path(S, [[0.08, 0.57, 0], [0.13, 0.7, 0], [0.12, 0.82, 0], [0.16, 0.92, 0]]), function (u) { return 0.08 - 0.024 * u; }, 16, 10);
    taper(S, 'belly', path(S, [[0.115, 0.58, 0], [0.165, 0.7, 0], [0.152, 0.81, 0], [0.18, 0.885, 0]]), function (u) { return 0.05 - 0.02 * u; }, 14, 8);
    ell(S, 'scale', 0.085, 0.19, 0.95, 0, 1.2, 0.95, 0.9);
    ell(S, 'scale', 0.056, 0.285, 0.93, 0, 1.45, 0.8, 0.85);
    [-1, 1].forEach(function (s) {
      S.sph('eye', 0.02, 0.228, 0.98, s * 0.064, 1, 1.15, 0.6);
      S.sph('white', 0.006, 0.24, 0.988, s * 0.073);
      ell(S, 'scale', 0.026, 0.22, 1.006, s * 0.055, 1.6, 0.6, 0.9, 0, 0, 0.2, 10, 6);
      S.sph('nostril', 0.009, 0.35, 0.95, s * 0.024);
      S.add('horn', new S.T.ConeGeometry(0.018, 0.09, 8).translate(0, 0.045, 0).rotateZ(1.05).translate(0.165, 1.02, s * 0.042));
    });
    // rounded fins down the back of the neck and the back
    [[0.075, 0.9, -0.6], [0.06, 0.8, -0.2], [0.06, 0.7, 0.1], [0.0, 0.62, 0.4], [-0.07, 0.52, 0.6], [-0.12, 0.4, 0.75]].forEach(function (f) { ell(S, 'fin', 0.03, f[0], f[1], 0, 0.55, 1, 0.22, 0, 0, f[2] + 0.6, 10, 8); });
    // the tail: down behind, along the ground and curling round to the front
    taper(S, 'scale', path(S, [[-0.1, 0.33, 0], [-0.21, 0.2, 0.0], [-0.27, 0.07, 0.04], [-0.2, 0.03, 0.15], [-0.06, 0.03, 0.2], [0.04, 0.04, 0.2]]), function (u) { return 0.058 * (1 - u) + 0.01; }, 24, 8);
    ell(S, 'fin', 0.035, 0.06, 0.04, 0.2, 1, 0.45, 0.8, 0, 0, 0, 10, 8);
    [-1, 1].forEach(function (s) { wing(S, { root: [-0.02, 0.62, s * 0.07], s: s, sweep: 0.22, back: 0.1, pts: DWING, wr: [0.12, 0.5], tips: [[0.3, 0.46], [0.37, 0.3], [0.36, 0.08]], skin: 'wing', bone: 'wingB', br: 0.018 }); });
  }
  var WWING = [[0, -0.22], [0, 0.06], [0.06, 0.3], [0.12, 0.5], [0.21, 0.42], [0.32, 0.45], [0.27, 0.31], [0.39, 0.27], [0.3, 0.15], [0.36, 0.02], [0.22, -0.02], [0.12, -0.14], [0.04, -0.24]];
  /* the Wyvern: rearing upright on two strong legs, its wings for arms (a claw at each wrist), a dark body with a rust belly,
     a long neck, a narrow head with a closed mouth and swept-back horns, spikes down its neck and back, ember wing skins */
  function wyvern(S) {
    [-1, 1].forEach(function (s) {
      var z = s * 0.1;
      ell(S, 'scale', 0.1, -0.03, 0.28, s * 0.085, 1.1, 1.25, 0.8);
      taper(S, 'leg', path(S, [[-0.03, 0.28, z], [0.06, 0.17, z * 1.1], [-0.02, 0.08, z * 1.1], [0.0, 0.035, z * 1.1], [0.09, 0.03, z * 1.1]]), function (u) { return 0.056 - 0.026 * u; }, 16, 8);
      [-0.03, 0, 0.03].forEach(function (dz) { S.cone('claw', 0.012, 0.05, 0.13, 0.02, z * 1.1 + dz, 0, 0, -PI / 2); });
    });
    ell(S, 'scale', 0.12, 0.02, 0.47, 0, 1, 1.7, 0.92, 0, 0, -0.3);
    ell(S, 'belly', 0.1, 0.065, 0.465, 0, 0.6, 1.55, 0.8, 0, 0, -0.3);
    taper(S, 'scale', path(S, [[0.05, 0.62, 0], [0.09, 0.74, 0], [0.07, 0.85, 0], [0.12, 0.94, 0]]), function (u) { return 0.072 - 0.024 * u; }, 16, 8);
    ell(S, 'scale', 0.074, 0.15, 0.97, 0, 1.3, 0.85, 0.85);
    ell(S, 'scale', 0.05, 0.25, 0.95, 0, 1.65, 0.72, 0.8);
    [-1, 1].forEach(function (s) {
      S.sph('eye', 0.018, 0.185, 0.995, s * 0.053, 1, 1, 0.6);
      S.sph('white', 0.006, 0.197, 1.0, s * 0.061);
      ell(S, 'scale', 0.024, 0.18, 1.02, s * 0.045, 1.6, 0.55, 0.9, 0, 0, 0.15, 10, 6);
      S.add('horn', new S.T.ConeGeometry(0.016, 0.11, 8).translate(0, 0.055, 0).rotateZ(1.3).translate(0.12, 1.03, s * 0.04));
    });
    // spikes down the back of the neck and the back, and on the tail
    [[0.035, 0.94, 2.0], [0.025, 0.84, 1.7], [0.02, 0.74, 1.5], [-0.035, 0.63, 1.4], [-0.075, 0.53, 1.3], [-0.1, 0.42, 1.2]].forEach(function (p) { spike(S, 'spike', [p[0], p[1], 0], [-Math.sin(p[2]), Math.cos(p[2]) * 0.6 + 0.4, 0], 0.013, 0.065, 6); });
    taper(S, 'scale', path(S, [[-0.08, 0.33, 0], [-0.2, 0.2, 0.0], [-0.26, 0.07, 0.04], [-0.2, 0.03, 0.15], [-0.07, 0.03, 0.2], [0.03, 0.035, 0.2]]), function (u) { return 0.055 * (1 - u) + 0.01; }, 24, 8);
    spike(S, 'spike', [0.03, 0.035, 0.2], [1, 0.25, 0], 0.016, 0.08, 6);
    [-1, 1].forEach(function (s) { wing(S, { root: [0.0, 0.62, s * 0.08], s: s, sweep: 0.2, back: 0.08, pts: WWING, wr: [0.12, 0.5], tips: [[0.32, 0.45], [0.39, 0.27], [0.36, 0.02]], skin: 'wing', bone: 'wingB', br: 0.022, claw: 'claw' }); });
  }

  /* ---------- characters ---------- */
  var C = {
    /* King, the High King: bright steel armour, rounded shoulder plates, a long green cape, a rounded gold crown over a green
       cap, a short beard; both hands on the gold hilt of a sword held point down in front of him */
    highKing: function (K) {
      var L = 0.08;
      person(K, { seg: 28, lift: L, legs: 'armor', skirt: 'armor', hem: 'gold', chest: 'cuirass', belt: 'gold', pauldron: 'round', arm: 'armor', hand: 'hand', arms: [{ e: [-0.2, 0.46, 0.11], h: [-0.035, 0.5, 0.215] }, { e: [0.2, 0.46, 0.11], h: [0.035, 0.53, 0.215] }] });
      cape(K, 'cape', 0.04, L);
      var y = 0.86 + L, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, earrings: false });
      ell(K, 'hair', r * 0.62, 0, y - r * 0.62, r * 0.52, 1.05, 0.7, 0.62, 0, 0, 0, 14, 8);
      crownRound(K, y, r, 0.18, 6);
      sword(K, { blade: 'blade', guard: 'gold', grip: 'grip', pommel: 'gold', at: [0, 0.47 + L - 0.02, 0.22], dir: [0, -1, 0], len: 0.42, w: 0.05 });
    },
    /* Queen, the Flame queen: a long green gown with a pale front and gold trims, long auburn hair, a gold crown; she holds
       up a gold flame on her open palm, to her side */
    flameQueen: function (K) {
      person(K, { seg: 28, gown: 'gown', flare: 1.1, hem: 'gold', chest: 'gown', belt: 'gold', arm: 'gown', hand: 'hand', palm: [0, 1], cuff: 'gold', arms: [{ e: [-0.24, 0.44, 0.06], h: [-0.2, 0.37, 0.15] }, { e: [0.27, 0.5, 0.08], h: [0.31, 0.64, 0.14] }] });
      K.box('panel', 0.11, 0.4, 0.02, 0, 0.21, 0.215, -0.13, 0, 0);
      var y = 0.86, r = 0.16;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
      ell(K, 'hair', r * 0.95, 0, y - r * 0.5, -r * 0.45, 1.05, 1.4, 0.7);
      ell(K, 'hair', r * 0.7, 0, y - r * 1.55, -r * 0.7, 1.1, 1.35, 0.55);
      crownRound(K, y, r, 0.075, 5);
      var h = [0.31, 0.64, 0.14], b = h[1] + 0.012;
      taper(K, 'flame', path(K, [[h[0], b, h[2]], [h[0] + 0.015, b + 0.08, h[2]], [h[0] - 0.015, b + 0.16, h[2]], [h[0] + 0.012, b + 0.24, h[2]]]), function (u) { return 0.064 * Math.sin(PI * Math.min(1, 0.25 + u * 0.9)) * (1 - 0.65 * u) + 0.002; }, 16, 10);
      taper(K, 'flameC', path(K, [[h[0], b + 0.02, h[2] + 0.022], [h[0] + 0.008, b + 0.065, h[2] + 0.026], [h[0] - 0.005, b + 0.12, h[2] + 0.022]]), function (u) { return 0.034 * Math.sin(PI * Math.min(1, 0.25 + u * 0.9)) * (1 - 0.6 * u) + 0.002; }, 10, 8);
    },
    /* Rook, the Keep: a round tower of pale stone with a battlemented top, two round turrets with pointed green roofs and
       gold finials, two green banners with a gold crown hanging on the front, warm-lit windows and a wooden door */
    keep: function (K) {
      var prof = [[0, 0], [0.215, 0], [0.215, 0.05], [0.19, 0.07], [0.175, 0.1]], y;
      for (y = 0.15; y <= 0.7501; y += 0.05) prof.push([0.172 - 0.012 * (y - 0.15) / 0.6, y]);
      prof.push([0, 0.75]);
      lathe(K, 'stone', prof, 0, 28);
      lathe(K, 'stone2', [[0.16, 0], [0.2, 0.03], [0.205, 0.1], [0.16, 0.1]], 0.72, 28);
      for (var i = 0; i < 10; i++) { var a = i / 10 * PI * 2; K.box('stone2', 0.06, 0.07, 0.04, Math.sin(a) * 0.185, 0.855, Math.cos(a) * 0.185, 0, a, 0); }
      // two round turrets, corbelled out at the back corners, with pointed green roofs, gold finials and flags
      [-1, 1].forEach(function (s) {
        var tx = s * 0.2, tz = -0.07;
        K.add('turret', new K.T.CylinderGeometry(0.075, 0.075, 0.36, 18, 8).translate(tx, 0.68, tz));
        K.add('turret', new K.T.ConeGeometry(0.075, 0.1, 18).rotateX(PI).translate(tx, 0.45, tz));
        K.tor('stone2', 0.078, 0.012, tx, 0.86, tz, PI / 2);
        K.add('roof', new K.T.ConeGeometry(0.095, 0.22, 18).translate(tx, 0.97, tz));
        K.sph('gold', 0.014, tx, 1.085, tz);
        lb(K, 'pole', [tx, 1.08, tz], [tx, 1.2, tz], 0.005, 0.005, 6);
        flat(K, 'banner', [[0, 0], [0.09, -0.015], [0.07, -0.035], [0.09, -0.055], [0, -0.05]], 0.006).translate(tx + 0.004, 1.195, tz);
        K.box('window', 0.026, 0.045, 0.012, tx + s * 0.02, 0.7, tz + 0.074, 0, s * 0.3, 0);
      });
      // two green banners on the front, swallow-tailed, each with a gold crown
      [-1, 1].forEach(function (s) {
        var bx = s * 0.085, R = 0.166;
        flat(K, 'banner', [[-0.042, 0], [0.042, 0], [0.042, -0.2], [0, -0.165], [-0.042, -0.2]], 0.01).translate(bx, 0.69, Math.sqrt(R * R - bx * bx) + 0.008);
        var cz = Math.sqrt(R * R - bx * bx) + 0.016;
        K.box('gold', 0.05, 0.012, 0.008, bx, 0.585, cz);
        [-0.018, 0, 0.018].forEach(function (dx) { K.box('gold', 0.009, 0.026, 0.008, bx + dx, 0.603, cz); K.sph('gold', 0.007, bx + dx, 0.62, cz); });
        K.box('gold', 0.1, 0.014, 0.014, bx, 0.695, cz - 0.004);
      });
      // windows: warm-lit, round-topped, up the walls
      [[0, 0.44], [1.2, 0.36], [-1.2, 0.5], [2.3, 0.56], [-2.4, 0.33]].forEach(function (w) {
        var R = 0.172 - 0.012 * (w[1] - 0.15) / 0.6 + 0.002, a = w[0];
        K.box('window', 0.034, 0.05, 0.012, Math.sin(a) * R, w[1], Math.cos(a) * R, 0, a, 0);
        K.add('window', new K.T.CylinderGeometry(0.017, 0.017, 0.012, 10).rotateX(PI / 2).rotateY(a).translate(Math.sin(a) * R, w[1] + 0.025, Math.cos(a) * R));
      });
      K.box('door', 0.085, 0.13, 0.014, 0, 0.135, 0.176);
      K.add('door', new K.T.CylinderGeometry(0.0425, 0.0425, 0.014, 14).rotateX(PI / 2).translate(0, 0.2, 0.176));
    },
    /* Bishop, the Champion: a knight in rounded bright steel armour with a short green cape, a round helm with a green and
       white plume; two steel swords crossed in front of him, points up */
    champion: function (K) {
      var e = person(K, { seg: 28, legs: 'armor', skirt: 'tabard', hem: 'gold', chest: 'cuirass', belt: 'gold', pauldron: 'round', arm: 'armor', hand: 'hand', arms: [{ e: [-0.25, 0.45, 0.1], h: [-0.13, 0.47, 0.22] }, { e: [0.25, 0.45, 0.1], h: [0.13, 0.47, 0.22] }] });
      cape(K, 'cape', 0.24);
      var y = 0.85, r = 0.16;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false, hair: false });
      helm(K, 'helm', y, r, 28);
      taper(K, 'plume', path(K, [[0, y + r * 1.2, 0.01], [0, y + r * 1.58, -0.04], [0, y + r * 1.6, -0.14], [0, y + r * 1.15, -0.25]]), function (u) { return 0.05 * Math.sin(PI * (0.15 + u * 0.85)) + 0.004; }, 16, 10);
      taper(K, 'plume2', path(K, [[0, y + r * 1.3, 0.02], [0, y + r * 1.52, 0.0], [0, y + r * 1.56, -0.07]]), function (u) { return 0.022 * Math.sin(PI * (0.2 + u * 0.8)) + 0.003; }, 12, 8);
      sword(K, { blade: 'blade', guard: 'gold', grip: 'grip', at: [e[0][0] + 0.024, e[0][1] + 0.032, 0.238], dir: [0.62, 0.78, 0], len: 0.58, w: 0.042 });
      sword(K, { blade: 'blade', guard: 'gold', grip: 'grip', at: [e[1][0] - 0.024, e[1][1] + 0.032, 0.248], dir: [-0.62, 0.78, 0], len: 0.58, w: 0.042 });
    },
    /* Knight, the Dragon: turned to the player, rearing with its wings raised */
    dragon: function (K) { into(K, dragon, 1, -0.5, [0.0, 0, 0.0]); },
    /* Pawn, the Shieldbearer: a round steel kettle helmet with a brim, a green tabard over grey mail, steel greaves; a big
       green kite shield with a gold rim and a gold crown on his arm, a short spear in his hand */
    shieldbearer: function (K) {
      var e = person(K, { seg: 28, legs: 'armor', boot: 'boot', skirt: 'tabard', chest: 'tabard', belt: 'belt', arm: 'mail', hand: 'hand', arms: [{ e: [-0.24, 0.44, 0.06], h: [-0.24, 0.5, 0.15] }, { e: [0.24, 0.45, 0.08], h: [0.17, 0.48, 0.2] }] });
      var y = 0.84, r = 0.16;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false, hair: false });
      lathe(K, 'helmet', [[r * 1.08, r * 0.35], [r * 1.09, r * 0.6], [r * 0.92, r * 0.95], [r * 0.62, r * 1.13], [0, r * 1.2]], y, 28);
      lathe(K, 'helmet', [[r * 1.06, 0], [r * 1.55, -0.012], [r * 1.56, 0.0], [r * 1.07, 0.02]], y + r * 0.36, 28);
      K.sph('hair', r * 0.75, 0, y - r * 0.1, -r * 0.55, 1.3, 0.9, 0.8);
      // the kite shield: flat on its face, turned a little to his side, a gold rim and a gold crown on it
      var sp = [], i, sx = 0.17, sy = 0.47, sz = 0.245, ry = 0.28;
      for (i = 0; i <= 6; i++) { var a = PI * i / 6; sp.push([0.14 * Math.cos(a) * (i === 0 || i === 6 ? 1 : 1), 0.2 + 0.035 * Math.sin(a)]); }
      var side = function (u) { return [0.14 * (1 - u * u) * (1 - 0.15 * u), 0.2 - 0.44 * u]; };
      var out = [];
      for (i = 0; i <= 8; i++) out.push(side(i / 8));
      var pts = out.slice().reverse().map(function (p) { return [p[0], p[1]]; }).concat(sp.slice(1, 6)).concat(out.slice(0, 8).map(function (p) { return [-p[0], p[1]]; }));
      var mv = function (g) { g.rotateY(ry); g.translate(sx, sy, sz); return g; };
      mv(flat(K, 'shield', pts, 0.024));
      var rim = pts.concat([pts[0]]).map(function (p) { return [p[0], p[1], 0.014]; });
      for (i = 0; i < rim.length - 1; i++) mv(lb(K, 'gold', rim[i], rim[i + 1], 0.008, 0.008, 6));
      mv(K.box('gold', 0.09, 0.022, 0.012, 0, 0.0, 0.016));
      [-0.034, 0, 0.034].forEach(function (dx) { mv(K.box('gold', 0.016, 0.045, 0.012, dx, 0.03, 0.016)); mv(K.sph('gold', 0.012, dx, 0.058, 0.018)); });
      // the short spear
      var h = e[0];
      lb(K, 'wood', [h[0], 0.1, h[2]], [h[0], 0.86, h[2]], 0.012, 0.011, 8);
      lb(K, 'spearhead', [h[0], 0.85, h[2]], [h[0], 0.89, h[2]], 0.008, 0.026, 8);
      K.add('spearhead', new K.T.ConeGeometry(0.026, 0.09, 8).translate(h[0], 0.935, h[2]));
    },

    /* ---------- the Iron kingdom ---------- */
    /* King, the Iron King: angular dark iron armour with ember-orange trims and spiked shoulders, a spiked iron crown with an
       ember stone, a dark beard; a jagged dark sword raised in his hand */
    ironKing: function (K) {
      var L = 0.08;
      var e = person(K, { seg: 6, lift: L, legs: 'iron', skirt: 'iron', hem: 'ember', chest: 'cuirass', belt: 'ember', pauldron: 'spiky', arm: 'iron', hand: 'hand', arms: [{ e: [-0.23, 0.44, 0.08], h: [-0.18, 0.37, 0.16] }, { e: [0.27, 0.5, 0.06], h: [0.3, 0.62, 0.13] }] });
      lathe(K, 'ember', [[0.12, 0.645 + L], [0.13, 0.645 + L], [0.07, 0.68 + L], [0.06, 0.68 + L]], 0, 6);
      [-1, 1].forEach(function (s) { spike(K, 'spike', [s * 0.08, 0.13, 0.04], [s * 0.3, 0, 1], 0.014, 0.065); });
      var y = 0.86 + L, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, earrings: false });
      ell(K, 'hair', r * 0.6, 0, y - r * 0.65, r * 0.52, 1.05, 0.75, 0.62, 0, 0, 0, 14, 8);
      crownSpiked(K, y, r, 0.17, 7);
      var h = e[1];
      sword(K, { blade: 'blade', guard: 'iron', grip: 'grip', pommel: 'ember', at: [h[0], h[1] + 0.06, h[2]], dir: [0, 1, 0], len: 0.46, w: 0.05, jag: 1 });
    },
    /* Queen, the Ember queen: a long dark gown, angular, with ember-orange trims and a high spiked collar, black hair, a
       spiked iron crown; an orange ember glowing on her open palm in front of her */
    emberQueen: function (K) {
      var e = person(K, { seg: 28, gseg: 8, gown: 'gown', flare: 1.1, hem: 'ember', chest: 'gown', belt: 'ember', arm: 'gown', hand: 'hand', palm: [1, 0], cuff: 'ember', arms: [{ e: [-0.22, 0.47, 0.1], h: [-0.08, 0.55, 0.22] }, { e: [0.24, 0.44, 0.07], h: [0.2, 0.37, 0.15] }] });
      for (var i = 0; i < 5; i++) { var a = PI + (i - 2) * 0.42; spike(K, 'spike', [Math.sin(a) * 0.1, 0.66, Math.cos(a) * 0.1], [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5], 0.014, 0.1, 6); }
      var y = 0.86, r = 0.16;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
      ell(K, 'hair', r * 0.95, 0, y - r * 0.5, -r * 0.45, 1.05, 1.4, 0.7);
      ell(K, 'hair', r * 0.65, 0, y - r * 1.5, -r * 0.7, 1.05, 1.3, 0.55);
      crownSpiked(K, y, r, 0.1, 5);
      var h = e[0], o = [h[0], h[1] + 0.062, h[2]];
      K.add('flame', new K.T.DodecahedronGeometry(0.056, 0).translate(o[0], o[1], o[2]));
      [[0, 0.05, 0, 0.07], [0.028, 0.04, 0.01, 0.05], [-0.026, 0.04, -0.008, 0.045]].forEach(function (t) { K.add('flame', new K.T.ConeGeometry(0.02, t[3], 6).translate(o[0] + t[0], o[1] + t[1] + t[3] / 2, o[2] + t[2])); });
      K.sph('flameC', 0.03, o[0], o[1] + 0.005, o[2] + 0.034);
    },
    /* Rook, the Dark keep: a square tower of dark stone with iron bands, an overhanging parapet with battlements, iron
       spikes at the corners, ember-lit slit windows and a dark iron-bound door */
    darkKeep: function (K) {
      var T = K.T;
      K.add('stone2', new T.CylinderGeometry(0.27, 0.29, 0.07, 4).rotateY(PI / 4).translate(0, 0.035, 0));
      K.add('stone', new T.CylinderGeometry(0.21, 0.242, 0.81, 4, 9).rotateY(PI / 4).translate(0, 0.405, 0));
      [0.3, 0.58].forEach(function (yy) { var w = 0.242 - 0.032 * yy / 0.81; K.add('iron', new T.CylinderGeometry(w + 0.012, w + 0.012, 0.025, 4, 1, true).rotateY(PI / 4).translate(0, yy, 0)); });
      K.add('stone2', new T.CylinderGeometry(0.27, 0.22, 0.08, 4).rotateY(PI / 4).translate(0, 0.84, 0));
      // battlements: square merlons round the parapet, with gaps
      var hw = 0.17, m = [];
      [-0.15, -0.05, 0.05, 0.15].forEach(function (u) { m.push([u, hw], [u, -hw], [hw, u], [-hw, u]); });
      m.forEach(function (p) { K.box('merlon', Math.abs(p[1]) === hw ? 0.06 : 0.035, 0.08, Math.abs(p[1]) === hw ? 0.035 : 0.06, p[0], 0.92, p[1]); });
      // iron spikes rising from the corners, and out from the parapet
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) {
        spike(K, 'spike', [c[0] * 0.16, 0.95, c[1] * 0.16], [c[0] * 0.25, 1, c[1] * 0.25], 0.022, 0.18, 6);
        spike(K, 'spike', [c[0] * 0.163, 0.31, c[1] * 0.163], [c[0], 0.15, c[1]], 0.014, 0.08, 6);
      });
      // ember-lit slit windows, front and sides (fz: how far the wall's face stands from the middle at a height)
      var fz = function (yy) { return (0.242 - 0.032 * yy / 0.81) * Math.SQRT1_2; };
      [[0, 0.5], [0.07, 0.68], [-0.07, 0.68]].forEach(function (w) { K.box('window', 0.026, 0.085, 0.014, w[0], w[1], fz(w[1]) + 0.003); });
      [[1, 0.45], [-1, 0.62]].forEach(function (w) { K.box('window', 0.014, 0.085, 0.026, w[0] * (fz(w[1]) + 0.003), w[1], 0); });
      K.box('door', 0.1, 0.15, 0.014, 0, 0.145, fz(0.145) + 0.004);
      K.add('door', new T.ConeGeometry(0.05, 0.06, 4).rotateY(PI / 4).scale(1, 1, 0.2).translate(0, 0.25, fz(0.25) + 0.004));
      [0.1, 0.18].forEach(function (yy) { K.box('iron', 0.11, 0.012, 0.012, 0, yy, fz(yy) + 0.012); });
    },
    /* Bishop, the Blackblade: a knight in angular dark iron armour with ember trims and spiked shoulders and knees, an
       angular iron helm with two horns; two dark jagged swords held out to the sides, points up */
    blackblade: function (K) {
      var e = person(K, { seg: 6, legs: 'iron', skirt: 'iron', hem: 'ember', chest: 'cuirass', belt: 'ember', pauldron: 'spiky', arm: 'iron', hand: 'hand', arms: [{ e: [-0.27, 0.46, 0.06], h: [-0.29, 0.5, 0.13] }, { e: [0.27, 0.46, 0.06], h: [0.29, 0.5, 0.13] }] });
      [-1, 1].forEach(function (s) { spike(K, 'spike', [s * 0.08, 0.15, 0.045], [s * 0.3, 0.1, 1], 0.014, 0.065); });
      var y = 0.85, r = 0.16;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false, hair: false });
      helm(K, 'helm', y, r, 6);
      [-1, 1].forEach(function (s) { taper(K, 'horn', path(K, [[s * r * 0.95, y + r * 0.75, 0], [s * r * 1.45, y + r * 1.0, 0], [s * r * 1.78, y + r * 1.6, -0.01], [s * r * 1.7, y + r * 2.1, -0.02]]), function (u) { return 0.03 * (1 - u) + 0.003; }, 14, 8); });
      sword(K, { blade: 'blade', guard: 'iron', grip: 'grip', pommel: 'ember', at: [e[0][0] - 0.02, e[0][1] + 0.045, e[0][2]], dir: [-0.42, 0.9, 0], len: 0.42, w: 0.04, jag: 1 });
      sword(K, { blade: 'blade', guard: 'iron', grip: 'grip', pommel: 'ember', at: [e[1][0] + 0.02, e[1][1] + 0.045, e[1][2]], dir: [0.42, 0.9, 0], len: 0.42, w: 0.04, jag: 1 });
    },
    /* Knight, the Wyvern: turned to the player, rearing with its wings raised */
    wyvern: function (K) { into(K, wyvern, 1, -0.5, [0.0, 0, 0.0]); },
    /* Pawn, the Raider: a dark leather tunic with ember trims, dark boots, an angular iron helmet with spikes on top; a jagged
       dark shield with an ember boss on his arm, a short axe in his hand */
    raider: function (K) {
      var e = person(K, { seg: 6, legs: 'leather', boot: 'iron', skirt: 'tunic', hem: 'ember', chest: 'tunic', belt: 'belt', arm: 'tunic', hand: 'hand', arms: [{ e: [-0.25, 0.45, 0.06], h: [-0.26, 0.5, 0.15] }, { e: [0.24, 0.45, 0.08], h: [0.17, 0.48, 0.2] }] });
      var y = 0.84, r = 0.16;
      head(K, { y: y, r: r, skin: 'skin', brows: 'calm', mustache: 1, earrings: false, hair: false });
      lathe(K, 'helmet', [[r * 1.1, r * 0.3], [r * 1.12, r * 0.6], [r * 0.9, r * 0.98], [r * 0.45, r * 1.2], [0, r * 1.3]], y, 6);
      [-1, 1].forEach(function (s) { K.box('helmet', r * 0.12, r * 0.75, r * 0.5, s * r * 1.05, y - r * 0.05, r * 0.1, 0, 0, s * 0.12); });
      [[0, 1.3, 0, 0.06], [0, 1.18, -0.45, 0.06], [0, 1.18, 0.45, 0.06], [1, 1.0, 0, 0.06], [-1, 1.0, 0, 0.06]].forEach(function (p) {
        var at = [p[0] * r * 0.85, y + r * p[1] - 0.005, p[2] * r];
        spike(K, 'spike', at, [p[0] * 0.6, 1, p[2] * 0.4], 0.013, p[3], 6);
      });
      K.sph('hair', r * 0.75, 0, y - r * 0.1, -r * 0.55, 1.3, 0.9, 0.8);
      // the jagged shield: a dark round shield with a rim of points and an ember boss
      var pts = [], i, n = 9, sx = 0.17, sy = 0.47, sz = 0.245, ry = 0.28;
      for (i = 0; i < n * 2; i++) { var a = i / (n * 2) * PI * 2 + PI / 2, rr = i % 2 ? 0.15 : 0.19; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      var mv = function (g) { g.rotateY(ry); g.translate(sx, sy, sz); return g; };
      mv(flat(K, 'shield', pts, 0.026));
      mv(K.add('ember', new K.T.ConeGeometry(0.05, 0.05, 6).rotateX(PI / 2).translate(0, 0, 0.037)));
      mv(lathe(K, 'ember', [[0.12, 0], [0.13, 0], [0.13, 0.008], [0.12, 0.008]], 0, 18).rotateX(PI / 2).translate(0, 0, 0.022));
      // the short axe
      var h = e[0];
      lb(K, 'wood', [h[0], 0.3, h[2]], [h[0], 0.73, h[2]], 0.013, 0.012, 6);
      flat(K, 'axe', [[0, 0.04], [-0.04, 0.05], [-0.1, 0.1], [-0.115, 0.0], [-0.1, -0.1], [-0.04, -0.05], [0, -0.04]], 0.016).rotateY(-0.2).translate(h[0], 0.66, h[2]);
    }
  };

  /* the colours: the set's palettes in themes.js (pw: pale #f3f7ec, sage #bcd6a7, green #4d7a3a, deep green #20381a, gold
     #d9a43a; pb: dark #2e2622, near-black #100c0a, peach #ffd0b0, rust #9a4a24, ember #ff7a3d), with skin tones */
  var STEEL = '#dfe2e6', GREEN = '#3f7d35', GOLD = '#d9a43a', IRON = '#3d3734', EMBER = '#ff7a3d', DARK = '#2e2622';
  var CAST = {
    w: {
      k: ['highKing', { armor: '#d6d9dd', cuirass: STEEL, pauldron: '#e4e6e9', hand: '#cdd0d4', cape: GREEN, cap: '#2f6a2a', gold: GOLD, crown: '#e2b443', gem: '#3fae63', blade: '#eceef0', grip: '#5a3a22', skin: '#e0b494', hair: '#6b4426' }],
      q: ['flameQueen', { gown: '#4f9a43', panel: '#bcd6a7', gold: GOLD, crown: '#e2b443', gem: '#3fae63', cap: '#2f6a2a', skin: '#e8bd98', hand: '#e8bd98', hair: '#9a4a22', flame: '#ffc23a', flameC: '#fff2b0' }],
      r: ['keep', { stone: '#e6e3da', stone2: '#d4d0c4', turret: '#ddd9ce', roof: '#2f6a2a', banner: '#3f8a35', gold: GOLD, pole: '#6b4a2a', window: '#f7d774', door: '#6b4426' }],
      b: ['champion', { armor: '#d6d9dd', cuirass: STEEL, pauldron: '#e4e6e9', hand: '#cdd0d4', tabard: '#4a8a3c', cape: GREEN, gold: GOLD, helm: '#dfe2e6', plume: '#3f8a35', plume2: '#f3f7ec', blade: '#eceef0', grip: '#5a3a22', skin: '#c98d64' }],
      n: ['dragon', { scale: '#4f8f3c', leg: '#4f8f3c', belly: '#e0b04a', fin: '#e8c25a', wing: '#a9d48c', wingB: '#356b2c', horn: '#f1e6c2', claw: '#f1e6c2', nostril: '#24401c', eye: '#1c2a12' }],
      p: ['shieldbearer', { armor: '#d6d9dd', helmet: '#dfe2e6', mail: '#b9bec4', tabard: '#4a8a3c', belt: '#6b4426', boot: '#6b4426', hand: '#8a5a36', shield: '#3f8a35', gold: GOLD, wood: '#8a5a32', spearhead: '#eceef0', skin: '#d6a27a', hair: '#5a3a24' }]
    },
    b: {
      k: ['ironKing', { iron: IRON, cuirass: '#35302d', pauldron: '#2f2a28', hand: '#2a2523', ember: EMBER, spike: '#1c1816', crown: '#2b2624', blade: '#4a4442', grip: '#2a1f1a', skin: '#c4936e', hair: '#2a1d18' }],
      q: ['emberQueen', { gown: DARK, ember: EMBER, spike: '#1c1816', crown: '#2b2624', skin: '#d2a07c', hand: '#d2a07c', hair: '#1f1612', flame: EMBER, flameC: '#ffd0b0' }],
      r: ['darkKeep', { stone: '#3a3432', stone2: '#4a4340', iron: '#26211f', merlon: '#45403c', spike: '#1c1816', window: EMBER, door: '#120c0a' }],
      b: ['blackblade', { iron: IRON, cuirass: '#35302d', pauldron: '#2f2a28', hand: '#2a2523', ember: EMBER, spike: '#1c1816', helm: '#332e2b', horn: '#b9ad9a', blade: '#4a4442', grip: '#2a1f1a', skin: '#b88462' }],
      n: ['wyvern', { scale: DARK, leg: DARK, belly: '#9a4a24', wing: '#e2622a', wingB: '#1e1816', horn: '#8a7a6a', claw: '#cbbfae', spike: '#1c1816', eye: '#ffb347' }],
      p: ['raider', { tunic: '#3a2e28', leather: '#2a221e', belt: '#5a3a22', hand: '#4a3428', ember: EMBER, iron: IRON, helmet: '#36312e', spike: '#1c1816', shield: '#3a302b', wood: '#4a3428', axe: '#3d3734', skin: '#c98d64', hair: '#3a2418' }]
    }
  };
  var MAT = { armor: [0.32, 0.75], cuirass: [0.28, 0.78], pauldron: [0.3, 0.78], helm: [0.3, 0.78], helmet: [0.32, 0.75], blade: [0.22, 0.85], mail: [0.45, 0.6],
    iron: [0.45, 0.6], spike: [0.4, 0.6], crown: [0.3, 0.9], cape: [0.7, 0], cap: [0.8, 0], gown: [0.65, 0.02], panel: [0.6, 0], tabard: [0.7, 0], plume: [0.8, 0], plume2: [0.8, 0],
    grip: [0.7, 0], belt: [0.7, 0], boot: [0.7, 0], leather: [0.75, 0], tunic: [0.8, 0], hand: [0.5, 0.2], ember: [0.3, 0], flame: [0.3, 0], flameC: [0.3, 0],
    stone: [0.85, 0], stone2: [0.85, 0], turret: [0.85, 0], roof: [0.6, 0.05], banner: [0.75, 0], pole: [0.7, 0], window: [0.4, 0], door: [0.8, 0], merlon: [0.85, 0],
    scale: [0.6, 0.05], leg: [0.6, 0.05], belly: [0.5, 0.15], fin: [0.5, 0.15], wing: [0.75, 0], wingB: [0.6, 0], horn: [0.5, 0], claw: [0.5, 0], nostril: [0.6, 0],
    shield: [0.6, 0.1], spearhead: [0.22, 0.85], wood: [0.7, 0], axe: [0.4, 0.6] };
  Rama3D.register('dragon', { chars: C, cast: CAST, mat: MAT });
})();
