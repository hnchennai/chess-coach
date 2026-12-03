/* ---------- Hero League 3D figures (slice H3D): an original team of superheroes against original villains. Painted statues
   as for the other sets (3D-D40), in the caped comic-hero look: bold capes, masks and chest emblems in bright painted colours,
   with simple original emblems such as stars and bolts (3D-D53). No likeness to any comic, film, TV or game character,
   emblem or costume. The sides differ by shape, not only colour (3D-D54): the League in blue, red and gold, rounded, upright,
   open poses; the villains in purple, green and black, angular, with pointed collars, spikes and hunched poses. The knights
   are people mid-launch on a jet pack or rocket boots with flame trails, not vehicles (3D-D55). Friendly faces on both
   sides; the only props are the bolts, the comet, the orb and the gauntlet. Flames and glows are bright colours, not lights.
   Built from simple shapes with the kit in ramayana3d.js, no model files. Each figure stands at y = 0, about 1 unit tall,
   facing +z. ---------- */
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
  /* a tube along a curve whose radius changes along it (rf: a number, or a function of 0..1): flames, tails, hair */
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
  /* a sheet seen from both sides (capes): the shape, and the same shape turned inside out */
  function both(K, key, g) {
    K.add(key, g);
    var h = g.toNonIndexed(), p = h.attributes.position.array, n = h.attributes.normal.array, i, j, t;
    for (i = 0; i < p.length; i += 9) for (j = 0; j < 3; j++) { t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; t = n[i + 3 + j]; n[i + 3 + j] = n[i + 6 + j]; n[i + 6 + j] = t; }
    for (i = 0; i < n.length; i++) n[i] = -n[i];
    return K.add(key, h);
  }
  var lerp = function (a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  /* a lathe with its own number of sides: 28 for the round League, 8 or 6 for the angular villains */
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
  /* a flat shape from 2D points (x across, y up), d thick, facing +z: emblems, bolts, collar points */
  function shapeG(K, pts, d) {
    var s = new K.T.Shape();
    pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); });
    var g = new K.T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g;
  }
  function flat(K, key, pts, d) { return K.add(key, shapeG(K, pts, d)); }
  /* a star of n points: R the points, r the dents between them, the first point up */
  function starPts(R, r, n) { var p = []; for (var i = 0; i < n * 2; i++) { var a = PI / 2 + i * PI / n, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; }
  /* a flat bolt from a zigzag line (2D points, bottom to top), w wide */
  function boltPts(line, w) {
    var L = [], R = [];
    line.forEach(function (p, i) {
      var a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, s = i === 0 || i === line.length - 1 ? 0.25 : 1;
      L.push([p[0] - dy / n * w * s, p[1] + dx / n * w * s]); R.push([p[0] + dy / n * w * s, p[1] - dx / n * w * s]);
    });
    return R.concat(L.reverse());
  }
  /* the chest: its lathe profile, and its radius at a height */
  var CHEST = [[0, 0.42], [0.165, 0.42], [0.18, 0.5], [0.176, 0.53], [0.17, 0.58], [0.12, 0.645], [0.06, 0.67], [0, 0.67]];
  function chestR(y) { for (var i = 1; i < CHEST.length - 2; i++) { var a = CHEST[i], b = CHEST[i + 1]; if (y <= b[1]) return a[0] + (b[0] - a[0]) * Math.max(0, y - a[1]) / (b[1] - a[1]); } return 0.12; }
  /* an emblem painted on the chest: a flat shape (2D points round its middle) at height y (before the lift L), bent round the chest */
  function onChest(K, key, pts, y, L, dx, d) {
    var g = shapeG(K, pts, d || 0.008), a = g.attributes.position.array;
    for (var i = 0; i < a.length; i += 3) { var x = a[i] + (dx || 0), yy = a[i + 1] + y, R = chestR(yy) + 0.006; a[i] = x; a[i + 1] = yy + L; a[i + 2] = Math.sqrt(Math.max(R * R - x * x, 0.0004)) + a[i + 2] + (d || 0.008) / 2; }
    g.computeVertexNormals(); return K.add(key, g);
  }

  /* ---------- people: painted statues in suits ----------
     o: seg (28 round, 8 angular), lift (a taller or shorter figure), hunch (the upper body leans forward from the waist),
     legs, boot, hip, body (the chest), belt, arm, hand (gloves) (keys), arms: two arms, each { e, h } (elbow and hand), the
     first on the figure's right (-x); top(U, hands, L): what goes on the upper body (head, cape, emblem, props), built
     before the lean. Returns the two hand points after the lean. */
  function person(K, o) {
    var L = o.lift || 0, sg = o.seg || 28, ang = sg < 12, ls = ang ? 6 : 12, T = K.T, U = new Kit(); U.T = T;
    [-1, 1].forEach(function (s) {
      lb(K, o.legs, [s * 0.075, 0.4 + L, 0], [s * 0.08, 0.12, 0.01], 0.058, 0.047, ls);
      if (!o.boot) return;
      if (ang) { lb(K, o.boot, [s * 0.08, 0.0, 0.01], [s * 0.08, 0.2, 0.01], 0.062, 0.058, 6); K.box(o.boot, 0.09, 0.05, 0.11, s * 0.082, 0.025, 0.06); spike(K, o.boot, [s * 0.082, 0.025, 0.1], [0, 0, 1], 0.03, 0.05, 4); }
      else { lb(K, o.boot, [s * 0.08, 0.02, 0.01], [s * 0.08, 0.2, 0.01], 0.058, 0.063, 12); ell(K, o.boot, 0.052, s * 0.082, 0.045, 0.045, 0.95, 0.85, 1.45, 0, 0, 0, 12, 8); }
    });
    lathe(K, o.hip, [[0, 0.3 + L], [0.165, 0.3 + L], [0.176, 0.36 + L], [0.168, 0.46 + L], [0, 0.46 + L]], 0, sg);
    if (o.belt) lathe(K, o.belt, [[0.17, 0.425 + L], [0.183, 0.425 + L], [0.183, 0.462 + L], [0.17, 0.462 + L]], 0, sg);
    lathe(U, o.body, CHEST.map(function (p) { return [p[0], p[1] + L]; }), 0, sg);
    U.cyl(o.neck || 'skin', 0.05, 0.056, 0.09, 0, 0.69 + L, 0);
    var ends = [];
    [-1, 1].forEach(function (s, j) {
      var sh = [s * 0.17, 0.6 + L, 0], A = o.arms[j], e = [A.e[0], A.e[1] + L, A.e[2]], h = [A.h[0], A.h[1] + L, A.h[2]];
      if (!ang) ell(U, o.arm, 0.064, s * 0.172, 0.6 + L, 0, 1, 0.9, 1, 0, 0, 0, 14, 10);
      lb(U, o.arm, sh, e, 0.048, 0.044, ls); ell(U, o.arm, 0.044, e[0], e[1], e[2], 1, 1, 1, 0, 0, 0, 10, 8);
      lb(U, o.arm, e, lerp(e, h, 0.8), 0.044, 0.04, ls);
      lb(U, o.hand, lerp(e, h, 0.56), lerp(e, h, 0.76), 0.047, 0.056, ls);
      ell(U, o.hand, 0.043, h[0], h[1], h[2], 1, 1.1, 1, 0, 0, 0, 12, 8);
      ends.push(h);
    });
    if (o.top) o.top(U, ends, L);
    var hu = o.hunch || 0, piv = 0.44 + L, m = new T.Matrix4().makeTranslation(0, piv, 0).multiply(new T.Matrix4().makeRotationX(hu)).multiply(new T.Matrix4().makeTranslation(0, -piv, 0));
    Object.keys(U.p).forEach(function (key) { U.p[key].forEach(function (g) { if (hu) g.applyMatrix4(m); K.add(key, g); }); });
    return ends.map(function (h) { var v = new T.Vector3(h[0], h[1], h[2]).applyMatrix4(m); return [v.x, v.y, v.z]; });
  }
  /* a cape from the shoulders down the back, seen from both sides. o: top, bot (heights), r0, r1 (radius at the shoulders and
     the hem), flow (the hem swept to one side), back (the hem billowing back), point (a pointed hem: every other edge raised) */
  function cape(U, key, o) {
    var T = U.T, h = o.top - o.bot, arc = o.arc || 1.42, g = new T.CylinderGeometry(o.r0, o.r1, h, 20, 6, true, PI - arc, 2 * arc), a, i;
    g.translate(0, (o.top + o.bot) / 2, -0.035);
    a = g.attributes.position.array;
    for (i = 0; i < a.length; i += 3) {
      var u = (o.top - a[i + 1]) / h;
      a[i] += (o.flow || 0) * u * u; a[i + 2] -= (o.back || 0.04) * u * u;
      if (o.point && u > 0.99 && ((i / 3) % 21) % 2) a[i + 1] += o.point;
    }
    g.computeVertexNormals(); return both(U, key, g);
  }
  /* an eye mask over the eyes, the eyes drawn again on top of it so they still show */
  function mask(U, key, y, r) {
    var g = new U.T.SphereGeometry(r * 1.035, 20, 3, PI / 2 - 1.2, 2.4, 1.24, 0.5); g.translate(0, y, 0); U.add(key, g);
    [-1, 1].forEach(function (s) { ell(U, 'eye', r * 0.14, s * r * 0.36, y + r * 0.08, r * 0.985, 1, 1.25, 0.45, 0, 0, 0, 12, 8); ell(U, 'white', r * 0.05, s * r * 0.36 + r * 0.05, y + r * 0.15, r * 1.045, 1, 1, 1, 0, 0, 0, 8, 6); });
  }
  /* a pointed collar: n flat points standing round the back of the neck, leaning out, tallest at the back */
  function collar(U, key, y, n, h0, h1, w) {
    for (var i = 0; i < n; i++) {
      var u = i / (n - 1), a = PI + (u - 0.5) * 3.5, hh = h0 + (h1 - h0) * Math.sin(PI * u), g = shapeG(U, [[-w, 0], [w, 0], [0, hh]], 0.012);
      g.rotateX(0.42); g.rotateY(a); g.translate(Math.sin(a) * 0.14, y, Math.cos(a) * 0.14); U.add(key, g);
    }
  }
  /* round gloved fists on the hips are the person's hands; spiky shoulder plates for the villains */
  function spikyShoulders(U, key, L, n) {
    [-1, 1].forEach(function (s) {
      var cg = new U.T.ConeGeometry(0.085, 0.1, 4); cg.rotateY(PI / 4); cg.rotateZ(-s * 0.5); cg.translate(s * 0.2, 0.635 + L, 0); U.add(key, cg);
      spike(U, 'spike', [s * 0.22, 0.66 + L, 0.02], [s * 0.5, 1, 0.1], 0.016, 0.09, 4);
      if (n > 1) spike(U, 'spike', [s * 0.23, 0.65 + L, -0.04], [s * 0.7, 1, -0.25], 0.014, 0.075, 4);
    });
  }

  /* ---------- the knights: people mid-launch (3D-D55), built upright, then leant into the launch ---------- */
  /* fn(S) builds the person upright in its own kit and returns named points; the whole is scaled by s round the pivot, leant
     forward by tilt (round x), turned by ry (round y) and moved to at. Returns the named points, moved the same way. */
  function launch(K, fn, o) {
    var T = K.T, S = new Kit(); S.T = T; var pts = fn(S) || {};
    var m = new T.Matrix4().makeTranslation(o.at[0], o.at[1], o.at[2]).multiply(new T.Matrix4().makeRotationY(o.ry)).multiply(new T.Matrix4().makeRotationX(o.tilt))
      .multiply(new T.Matrix4().makeScale(o.s, o.s, o.s)).multiply(new T.Matrix4().makeTranslation(-o.pivot[0], -o.pivot[1], -o.pivot[2]));
    Object.keys(S.p).forEach(function (key) { S.p[key].forEach(function (g) { g.applyMatrix4(m); K.add(key, g); }); });
    var out = {}, n3 = new T.Matrix3().getNormalMatrix(m);
    Object.keys(pts).forEach(function (n) { out[n] = pts[n].map(function (p) { return p.dir ? new T.Vector3(p[0], p[1], p[2]).applyMatrix3(n3).normalize() : new T.Vector3(p[0], p[1], p[2]).applyMatrix4(m); }); });
    return out;
  }
  /* a flame trail from a nozzle (at, pointing along dir) curving down to the ground at to: an orange trail widening to the
     ground, a yellow flame bursting from the nozzle */
  function trail(K, at, dir, to) {
    var b = at.clone().add(dir.clone().multiplyScalar(0.1)), c = [b.x * 0.4 + to[0] * 0.6, b.y * 0.45, b.z * 0.4 + to[2] * 0.6];
    var pts = [[at.x, at.y, at.z], [b.x, b.y, b.z], c, [to[0], 0.09, to[2]], [to[0], 0.025, to[2]]];
    taper(K, 'flame', path(K, pts), function (u) { return 0.026 + 0.03 * u + 0.008 * Math.sin(u * PI * 4); }, 22, 10);
    var e = at.clone().add(dir.clone().multiplyScalar(0.13));
    taper(K, 'flameC', path(K, [[at.x, at.y, at.z], [(at.x + e.x) / 2, (at.y + e.y) / 2, (at.z + e.z) / 2], [e.x, e.y, e.z]]), function (u) { return 0.042 * Math.sin(PI * Math.min(1, 0.3 + u * 0.75)) + 0.004; }, 10, 10);
  }
  /* a puff of launch smoke round the foot of the trails: round white clouds for the League, angular dark ones for the villains */
  function puffs(K, list, round) {
    list.forEach(function (p) { if (round) ell(K, 'puff', p[3], p[0], p[1], p[2], 1, 0.75, 1, 0, 0, 0, 14, 8); else K.add('puff', new K.T.DodecahedronGeometry(p[3], 0).scale(1, 0.75, 1).translate(p[0], p[1], p[2])); });
  }
  /* a head (and what is on it) built by fn in its own kit, then nodded round x at piv: back (ang < 0) to look up */
  function nod(U, ang, piv, fn) {
    var H = new Kit(); H.T = U.T; fn(H);
    var m = new U.T.Matrix4().makeTranslation(piv[0], piv[1], piv[2]).multiply(new U.T.Matrix4().makeRotationX(ang)).multiply(new U.T.Matrix4().makeTranslation(-piv[0], -piv[1], -piv[2]));
    Object.keys(H.p).forEach(function (key) { H.p[key].forEach(function (g) { g.applyMatrix4(m); U.add(key, g); }); });
  }
  /* Rocket, upright: a blue flight suit, red boots and gloves, a gold belt, a round red flight cap with goggles up on the brow,
     a gold flame emblem; a round gold jet pack on his back with two nozzles under it; one fist raised (forward once he leans
     into the launch), the head back so he looks where he flies */
  function rocketMan(S) {
    person(S, { seg: 28, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', belt: 'gold', arm: 'suit', hand: 'hand',
      arms: [{ e: [-0.23, 0.46, -0.06], h: [-0.21, 0.33, -0.08] }, { e: [0.2, 0.83, 0.08], h: [0.15, 1.0, 0.16] }],
      top: function (U) {
        nod(U, -0.45, [0, 0.7, 0], function (H) {
          var y = 0.86, r = 0.16;
          head(H, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
          lathe(H, 'helmet', [[r * 1.1, r * 0.32], [r * 1.11, r * 0.55], [r * 0.95, r * 0.9], [r * 0.55, r * 1.13], [0, r * 1.2]], y, 24);
          [-1, 1].forEach(function (s) {
            H.add('helmet', new H.T.CylinderGeometry(r * 0.32, r * 0.32, 0.03, 18).rotateZ(PI / 2).translate(s * r * 1.03, y, 0));
            H.add('goggle', new H.T.CylinderGeometry(r * 0.21, r * 0.21, 0.026, 16).rotateX(PI / 2 - 0.55).translate(s * r * 0.37, y + r * 0.7, r * 0.84));
          });
          H.box('helmet', r * 0.5, r * 0.07, 0.02, 0, y + r * 0.7, r * 0.84, -0.55, 0, 0);
        });
        onChest(U, 'emblem', [[0, 0.05], [0.022, 0.012], [0.026, -0.012], [0.014, -0.03], [0, -0.036], [-0.014, -0.03], [-0.026, -0.012], [-0.022, 0.012]], 0.55, 0);
        ell(U, 'pack', 0.1, 0, 0.56, -0.2, 1.15, 1.3, 0.55, 0, 0, 0, 18, 12);
        [-1, 1].forEach(function (s) {
          U.add('nozzle', new U.T.CylinderGeometry(0.028, 0.04, 0.05, 14).translate(s * 0.055, 0.425, -0.21));
          U.tor('gold', 0.12, 0.012, s * 0.08, 0.6, -0.02, 0, PI / 2, 0, PI);
        });
      } });
    return { noz: [[-0.055, 0.4, -0.21], [0.055, 0.4, -0.21]], dir: [Object.assign([0, -1, 0], { dir: 1 })] };
  }
  /* Blaster, upright: a dark purple suit, hunched forward, a swept-back spiky crest, a pointed collar, spiked shoulders;
     chunky black rocket boots; a
     glowing green gauntlet on the fist he punches forward, a pale green band round its cuff; the other fist back at his side */
  function blasterMan(S) {
    var L = 0;
    [-1, 1].forEach(function (s) {
      lb(S, 'boot', [s * 0.08, 0.02, 0.01], [s * 0.08, 0.22, 0.01], 0.07, 0.062, 6);
      S.box('boot', 0.1, 0.05, 0.14, s * 0.082, 0.025, 0.04);
      S.add('nozzle', new S.T.CylinderGeometry(0.045, 0.034, 0.04, 6).translate(s * 0.08, -0.015, 0.01));
      spike(S, 'spike', [s * 0.08, 0.16, -0.06], [s * 0.2, 0.3, -1], 0.014, 0.07, 4);
    });
    person(S, { seg: 8, hunch: 0.25, legs: 'suit', hip: 'suit', body: 'body', belt: 'belt', arm: 'suit', hand: 'hand',
      arms: [{ e: [-0.24, 0.47, -0.08], h: [-0.21, 0.38, 0.04] }, { e: [0.21, 0.74, 0.15], h: [0.15, 0.92, 0.29] }],
      top: function (U, h) {
        nod(U, -0.4, [0, 0.7, 0], function (H) {
          head(H, { y: 0.86, r: 0.16, skin: 'skin', brows: 'calm', earrings: false });
          [[-0.45, 0.11], [0, 0.13], [0.45, 0.11]].forEach(function (c) { spike(H, 'spike', [Math.sin(c[0]) * 0.1, 0.99, -0.03], [Math.sin(c[0]) * 0.6, 0.7, -1], 0.022, c[1], 5); });
        });
        collar(U, 'collar', 0.64, 5, 0.19, 0.22, 0.028);
        spikyShoulders(U, 'armor', L, 1);
        // the gauntlet: an angular cuff up the forearm and a big fist round the hand, bright green, a pale band at the cuff
        var f = h[1], e = [0.21, 0.74, 0.15], d = [f[0] - e[0], f[1] - e[1], f[2] - e[2]], n = Math.hypot(d[0], d[1], d[2]);
        lb(U, 'gauntlet', lerp(e, f, 0.56), lerp(f, e, 0.1), 0.055, 0.064, 6);
        U.add('gauntlet', new U.T.DodecahedronGeometry(0.066, 0).translate(f[0] + d[0] / n * 0.02, f[1] + d[1] / n * 0.02, f[2] + d[2] / n * 0.02));
        lb(U, 'glow', lerp(e, f, 0.54), lerp(e, f, 0.6), 0.062, 0.062, 6);
      } });
    return { noz: [[-0.08, -0.035, 0.01], [0.08, -0.035, 0.01]], dir: [Object.assign([0, -1, 0], { dir: 1 })] };
  }

  /* ---------- characters ---------- */
  var C = {
    /* King, Captain Core: a blue suit, a long red cape on gold clasps, gold boots and gloves; a gold star inside a gold ring
       painted on his chest; an open face, short dark hair; fists on his hips, elbows out */
    core: function (K) {
      var L = 0.1;
      person(K, { seg: 28, lift: L, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', arm: 'suit', hand: 'hand',
        arms: [{ e: [-0.32, 0.5, -0.01], h: [-0.19, 0.43, 0.07] }, { e: [0.32, 0.5, -0.01], h: [0.19, 0.43, 0.07] }],
        top: function (U) {
          var y = 0.86 + L, r = 0.165;
          head(U, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
          cape(U, 'cape', { top: 0.665 + L, bot: 0.04, r0: 0.205, r1: 0.31, back: 0.07 });
          [-1, 1].forEach(function (s) { U.add('gold', new U.T.CylinderGeometry(0.03, 0.03, 0.016, 16).rotateX(PI / 2 - 0.5).translate(s * 0.12, 0.64 + L, 0.1)); });
          onChest(U, 'star', starPts(0.04, 0.017, 5), 0.55, L, 0, 0.01);
          var ry = 0.55 + L, rz = chestR(0.55) + 0.01; U.tor('ring', 0.054, 0.0075, 0, ry, rz);
        } });
    },
    /* Queen, Comet: a red suit, a long gold cape flowing out to her side, blue boots, gloves, belt and eye mask, long auburn hair; a
       gold comet emblem; her left arm raised, holding up a gold comet with a pale tail streaming behind it */
    comet: function (K) {
      person(K, { seg: 28, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', belt: 'belt', arm: 'suit', hand: 'hand',
        arms: [{ e: [-0.28, 0.47, 0.0], h: [-0.18, 0.42, 0.07] }, { e: [0.29, 0.72, 0.03], h: [0.27, 0.9, 0.06] }],
        top: function (U, h) {
          var y = 0.86, r = 0.16;
          head(U, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
          ell(U, 'hair', r * 0.95, 0, y - r * 0.55, -r * 0.5, 1.08, 1.5, 0.68);
          mask(U, 'mask', y, r);
          cape(U, 'cape', { top: 0.665, bot: 0.06, r0: 0.2, r1: 0.29, flow: -0.13, back: 0.09 });
          U.tor('gold', 0.12, 0.018, 0, 0.655, -0.01, PI / 2 + 0.25);
          var cp = [];
          for (var i = 0; i <= 10; i++) { var a = -PI / 4 - 0.55 + i / 10 * (PI + 1.1); cp.push([0.012 + Math.cos(a) * 0.024, 0.012 + Math.sin(a) * 0.024]); }
          onChest(U, 'emblem', [[-0.045, -0.045]].concat(cp), 0.555, 0, 0, 0.01);
          var g = h[1], o = [g[0], g[1] + 0.062, g[2]];
          ell(U, 'comet', 0.045, o[0], o[1], o[2], 1, 1, 1, 0, 0, 0, 16, 12);
          taper(U, 'trail', path(U, [[o[0], o[1], o[2]], [o[0] + 0.06, o[1] - 0.04, o[2] - 0.05], [o[0] + 0.11, o[1] - 0.14, o[2] - 0.1], [o[0] + 0.13, o[1] - 0.25, o[2] - 0.12]]), function (u) { return 0.038 * (1 - u) + 0.004; }, 16, 10);
          taper(U, 'trail', path(U, [[o[0], o[1] + 0.01, o[2]], [o[0] + 0.07, o[1] + 0.0, o[2] - 0.06], [o[0] + 0.15, o[1] - 0.06, o[2] - 0.09]]), function (u) { return 0.022 * (1 - u) + 0.003; }, 12, 8);
        } });
    },
    /* Rook, Headquarters: a round white tower on a pale base with blue bands, a big gold star on the front, round sky-blue
       windows and a red door; a blue lookout ring and a blue dome on top, and an antenna with a red light on its tip */
    hq: function (K) {
      lathe(K, 'base', [[0, 0], [0.26, 0], [0.26, 0.05], [0.225, 0.08], [0, 0.08]], 0, 28);
      var prof = [[0, 0.07], [0.2, 0.07]], y;
      for (y = 0.12; y <= 0.7601; y += 0.08) prof.push([0.2 - 0.025 * (y - 0.07) / 0.7, y]);
      prof.push([0, 0.76]);
      lathe(K, 'wall', prof, 0, 28);
      var wr = function (yy) { return 0.2 - 0.025 * (yy - 0.07) / 0.7; };
      [0.1, 0.43].forEach(function (yy) { lathe(K, 'trim', [[wr(yy) - 0.005, yy], [wr(yy) + 0.012, yy], [wr(yy) + 0.012, yy + 0.035], [wr(yy) - 0.005, yy + 0.035]], 0, 28); });
      lathe(K, 'trim', [[0.15, 0.74], [0.255, 0.75], [0.27, 0.79], [0.245, 0.815], [0.15, 0.815]], 0, 28);
      var dome = new K.T.SphereGeometry(0.19, 24, 10, 0, PI * 2, 0, PI / 2); dome.scale(1, 0.8, 1); dome.translate(0, 0.8, 0); K.add('dome', dome);
      lb(K, 'antenna', [0, 0.9, 0], [0, 1.04, 0], 0.011, 0.007, 10);
      K.tor('antenna', 0.03, 0.006, 0, 0.98, 0, PI / 2);
      K.sph('beacon', 0.025, 0, 1.055, 0);
      // the star, bent round the wall
      var sg = shapeG(K, starPts(0.095, 0.04, 5), 0.012), a = sg.attributes.position.array;
      for (var i = 0; i < a.length; i += 3) { var yy = a[i + 1] + 0.6, R = wr(yy) + 0.008; a[i + 1] = yy; a[i + 2] = Math.sqrt(R * R - a[i] * a[i]) + a[i + 2] + 0.006; }
      sg.computeVertexNormals(); K.add('star', sg);
      // round windows, and the door
      [[0, 0.3], [0.75, 0.3], [-0.75, 0.3], [1.3, 0.58], [-1.3, 0.58], [2.2, 0.45], [-2.2, 0.45], [PI, 0.3]].forEach(function (w) {
        var R = wr(w[1]) + 0.004; K.add('window', new K.T.CylinderGeometry(0.03, 0.03, 0.014, 16).rotateX(PI / 2).rotateY(w[0]).translate(Math.sin(w[0]) * R, w[1], Math.cos(w[0]) * R));
      });
      var dz = wr(0.15) + 0.004;
      K.box('door', 0.08, 0.1, 0.014, 0, 0.13, dz);
      K.add('door', new K.T.CylinderGeometry(0.04, 0.04, 0.014, 16, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2).translate(0, 0.18, dz));
    },
    /* Bishop, Volt: a blue suit with a gold zigzag stripe right across the chest, gold gloves, boots and belt, a gold eye mask,
       short fair hair; his right fist on his hip, a gold bolt raised high in his left hand */
    volt: function (K) {
      person(K, { seg: 28, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', belt: 'gold', arm: 'suit', hand: 'hand',
        arms: [{ e: [-0.29, 0.47, 0.0], h: [-0.18, 0.42, 0.07] }, { e: [0.3, 0.74, 0.04], h: [0.27, 0.92, 0.07] }],
        top: function (U, h) {
          var y = 0.86, r = 0.16;
          head(U, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
          ell(U, 'hair', r * 0.35, -r * 0.2, y + r * 0.95, r * 0.35, 1.4, 0.55, 1.1, 0, 0, 0.3, 12, 8);
          mask(U, 'mask', y, r);
          onChest(U, 'stripe', boltPts([[-0.17, 0.585], [-0.1, 0.525], [-0.04, 0.585], [0.03, 0.515], [0.1, 0.575], [0.17, 0.5]], 0.02), 0, 0, 0, 0.01);
          // the raised bolt, held at its foot, pointing up
          var g = h[1], b = boltPts([[0.0, 0.0], [0.035, 0.07], [-0.03, 0.12], [0.025, 0.2], [-0.005, 0.25]], 0.022), bg = shapeG(U, b, 0.022);
          bg.translate(g[0], g[1] + 0.005, g[2] + 0.01); U.add('bolt', bg);
        } });
    },
    /* Knight, Rocket: mid-launch on his jet pack, leaning into the climb, fist forward, two flame trails curving down from the
       pack to a white cloud of launch smoke on the pedestal */
    rocket: function (K) {
      var p = launch(K, rocketMan, { s: 0.9, pivot: [0, 0.44, 0], tilt: 0.5, ry: 0.9, at: [-0.04, 0.6, -0.02] });
      p.noz.forEach(function (n, i) { trail(K, n, p.dir[0], [-0.16 + i * 0.05, 0, -0.06 - i * 0.07]); });
      puffs(K, [[-0.15, 0.035, -0.09, 0.08], [-0.05, 0.03, -0.06, 0.07], [-0.21, 0.03, -0.02, 0.06], [-0.11, 0.03, -0.19, 0.065], [-0.02, 0.025, 0.03, 0.05]], true);
    },
    /* Pawn, Rookie: a young sidekick, a bigger head and shorter legs, in a sky-blue suit with a short red cape, red boots and
       gloves, a gold belt and a gold eye mask, tousled brown hair; one fist on his hip, the other raised in a cheer */
    rookie: function (K) {
      var L = -0.07;
      person(K, { seg: 28, lift: L, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', belt: 'gold', arm: 'suit', hand: 'hand',
        arms: [{ e: [-0.28, 0.46, 0.0], h: [-0.18, 0.41, 0.07] }, { e: [0.28, 0.72, 0.03], h: [0.25, 0.88, 0.06] }],
        top: function (U) {
          var y = 0.86 + L + 0.01, r = 0.175;
          head(U, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
          [[-0.5, 0.95, 0.2], [0.1, 1.0, 0.35], [0.55, 0.92, 0.1], [-0.2, 0.9, -0.4]].forEach(function (t) { ell(U, 'hair', r * 0.3, r * t[0], y + r * t[1], r * t[2], 1.2, 0.65, 1, 0, 0, t[0] * -0.6, 10, 6); });
          mask(U, 'mask', y, r);
          cape(U, 'cape', { top: 0.665 + L, bot: 0.34 + L, r0: 0.2, r1: 0.25, back: 0.06 });
          U.tor('gold', 0.115, 0.016, 0, 0.655 + L, -0.01, PI / 2 + 0.25);
        } });
    },

    /* ---------- the villains ---------- */
    /* King, Overlord: angular purple armour with spiked shoulders, a high pointed collar, a long black cape with a pointed
       hem, a green six-sided emblem; a dark helm with a ring of spikes on top, an open face; arms folded, hunched forward */
    overlord: function (K) {
      var L = 0.1;
      person(K, { seg: 8, lift: L, hunch: 0.15, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', belt: 'trim', arm: 'suit', hand: 'hand',
        arms: [{ e: [-0.25, 0.49, 0.12], h: [0.11, 0.53, 0.2] }, { e: [0.25, 0.5, 0.12], h: [-0.11, 0.56, 0.22] }],
        top: function (U) {
          var y = 0.86 + L, r = 0.165;
          head(U, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false, hair: false });
          lathe(U, 'helm', [[r * 1.08, r * 0.42], [r * 1.1, r * 0.62], [r * 0.92, r * 0.97], [r * 0.45, r * 1.22], [0, r * 1.3]], y, 8);
          var sp = new U.T.LatheGeometry([[r * 1.14, -r * 0.6], [r * 1.15, -r * 0.1], [r * 1.12, r * 0.45]].map(function (p) { return new U.T.Vector2(p[0], p[1]); }), 6, 0.85, 2 * PI - 1.7); sp.translate(0, y, 0); both(U, 'helm', sp);
          for (var i = 0; i < 5; i++) { var a = (i - 2) * 0.55; spike(U, 'spike', [Math.sin(a) * r * 0.75, y + r * 1.0, Math.cos(a) * r * 0.6], [Math.sin(a) * 0.35, 1, Math.cos(a) * 0.25], 0.02, i === 2 ? 0.13 : 0.1, 4); }
          collar(U, 'collar', 0.64 + L, 7, 0.27, 0.32, 0.032);
          spikyShoulders(U, 'armor', L, 2);
          cape(U, 'cape', { top: 0.665 + L, bot: 0.04, r0: 0.21, r1: 0.3, back: 0.05, point: 0.07, arc: 1.48 });
          onChest(U, 'emblem', [[0.034, 0], [0.017, 0.03], [-0.017, 0.03], [-0.034, 0], [-0.017, -0.03], [0.017, -0.03]], 0.6, L, 0, 0.01);
        } });
    },
    /* Queen, Eclipse: a dark purple suit, a high pointed collar, a black cape with a pointed hem, long black hair, a green
       crescent emblem; she holds a dark orb ringed in green in her right hand, her left hand hovering over it; hunched */
    eclipse: function (K) {
      person(K, { seg: 8, hunch: 0.13, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', belt: 'trim', arm: 'suit', hand: 'hand',
        arms: [{ e: [-0.25, 0.43, 0.08], h: [-0.11, 0.38, 0.21] }, { e: [0.24, 0.5, 0.1], h: [0.0, 0.54, 0.24] }],
        top: function (U, h) {
          var y = 0.86, r = 0.16;
          head(U, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
          ell(U, 'hair', r * 0.95, 0, y - r * 0.55, -r * 0.5, 1.1, 1.55, 0.66, 0, 0, 0, 8, 8);
          ell(U, 'hair', r * 0.6, 0, y - r * 1.4, -r * 0.75, 1.1, 1.2, 0.5, 0, 0, 0, 8, 6);
          collar(U, 'collar', 0.64, 7, 0.2, 0.25, 0.028);
          cape(U, 'cape', { top: 0.665, bot: 0.05, r0: 0.2, r1: 0.29, back: 0.06, point: 0.06 });
          var cr = [], i;
          for (i = 0; i <= 12; i++) { var a = PI / 2 - 0.15 + i / 12 * (PI + 0.3); cr.push([Math.cos(a) * 0.04, Math.sin(a) * 0.04]); }
          for (i = 12; i >= 0; i--) { var b = PI / 2 + 0.05 + i / 12 * (PI - 0.1); cr.push([0.02 + Math.cos(b) * 0.033, Math.sin(b) * 0.033]); }
          onChest(U, 'emblem', cr, 0.6, 0, 0.01, 0.01);
          var g = h[0], o = [g[0], g[1] + 0.085, g[2] + 0.005];
          ell(U, 'orb', 0.075, o[0], o[1] + 0.008, o[2], 1, 1, 1, 0, 0, 0, 18, 12);
          U.tor('ring', 0.112, 0.01, o[0], o[1], o[2], PI / 2 - 0.35, 0, 0.3);
        } });
    },
    /* Rook, the Lair: a dark angular fortress: a six-sided black base, sloping purple walls, an overhanging black crown with
       spikes at its corners, a pointed purple roof with a spike on top, green-lit slit windows and a pointed black door */
    lair: function (K) {
      var T = K.T, hx = function (rt, rb, h, y, key) { return K.add(key, new T.CylinderGeometry(rt, rb, h, 6).rotateY(PI / 6).translate(0, y + h / 2, 0)); };
      hx(0.27, 0.3, 0.1, 0, 'base');
      hx(0.17, 0.23, 0.58, 0.1, 'wall');
      hx(0.25, 0.17, 0.09, 0.68, 'base');
      hx(0.25, 0.25, 0.04, 0.77, 'base');
      hx(0.0, 0.2, 0.26, 0.81, 'roof');
      spike(K, 'spike', [0, 1.06, 0], [0, 1, 0], 0.024, 0.12, 6);
      for (var i = 0; i < 6; i++) {
        var a = i * PI / 3;
        spike(K, 'spike', [Math.sin(a) * 0.25, 0.79, Math.cos(a) * 0.25], [Math.sin(a), 0.7, Math.cos(a)], 0.022, 0.12, 4);
        spike(K, 'spike', [Math.sin(a) * 0.29, 0.06, Math.cos(a) * 0.29], [Math.sin(a), 0.25, Math.cos(a)], 0.016, 0.08, 4);
      }
      // the faces: at angle a (0 the front) a face's middle stands rf(y) from the axis
      var rf = function (y) { return (0.23 - 0.06 * (y - 0.1) / 0.58) * Math.cos(PI / 6); };
      [[0, 0.5], [0, 0.36], [PI / 3, 0.45], [-PI / 3, 0.45], [PI / 3, 0.28], [-PI / 3, 0.6]].forEach(function (w) {
        var R = rf(w[1]) + 0.004; K.box('window', 0.026, 0.09, 0.012, Math.sin(w[0]) * R, w[1], Math.cos(w[0]) * R, 0.1, w[0], 0);
      });
      var dz = rf(0.16) + 0.006;
      flat(K, 'door', [[-0.055, 0], [0.055, 0], [0.055, 0.1], [0, 0.17], [-0.055, 0.1]], 0.014).rotateX(-0.1).translate(0, 0.1, dz);
      flat(K, 'window', [[-0.012, 0], [0.012, 0], [0, 0.03]], 0.014).translate(0, 0.28, dz + 0.003);
    },
    /* Bishop, Static: a black suit with green gloves, boots and belt, a pointed collar, spiky hair; hunched, a jagged green bolt
       crackling in his right hand down by his side */
    staticMan: function (K) {
      person(K, { seg: 8, hunch: 0.18, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', belt: 'belt', arm: 'suit', hand: 'hand',
        arms: [{ e: [-0.26, 0.48, 0.02], h: [-0.24, 0.4, 0.13] }, { e: [0.25, 0.47, -0.02], h: [0.2, 0.38, 0.07] }],
        top: function (U, h) {
          var y = 0.86, r = 0.16;
          head(U, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false });
          [[0, 1.0, -0.1, 0, 1, -0.2, 0.13], [-0.5, 0.88, -0.05, -0.55, 1, -0.2, 0.11], [0.5, 0.88, -0.05, 0.55, 1, -0.2, 0.11], [-0.85, 0.55, -0.2, -1, 0.7, -0.3, 0.09],
            [0.85, 0.55, -0.2, 1, 0.7, -0.3, 0.09], [-0.3, 0.75, -0.6, -0.3, 0.7, -1, 0.1], [0.3, 0.75, -0.6, 0.3, 0.7, -1, 0.1], [0, 0.5, -0.9, 0, 0.5, -1, 0.1], [0, 0.9, 0.35, 0, 1, 0.45, 0.1]].forEach(function (s) {
            spike(U, 'spike', [s[0] * r, y + s[1] * r, s[2] * r], [s[3], s[4], s[5]], 0.021, s[6] + 0.01, 5);
          });
          collar(U, 'collar', 0.64, 5, 0.17, 0.2, 0.026);
          // the jagged bolt, held at its foot, pointing up and a little out
          var g = h[0], z = [[0, 0]], i;
          for (i = 1; i <= 6; i++) z.push([i % 2 ? 0.04 : -0.025, i * 0.05]);
          var bg = shapeG(U, boltPts(z, 0.016), 0.02);
          bg.rotateZ(0.22); bg.translate(g[0] - 0.01, g[1] + 0.02, g[2] + 0.01); U.add('bolt', bg);
        } });
    },
    /* Knight, Blaster: mid-launch on rocket boots, hunched into the climb, the green gauntlet punched forward, two flame trails
       from the boots down to a dark cloud of launch smoke */
    blaster: function (K) {
      var p = launch(K, blasterMan, { s: 0.9, pivot: [0, 0.44, 0], tilt: 0.4, ry: -0.9, at: [0.04, 0.58, -0.02] });
      p.noz.forEach(function (n, i) { trail(K, n, p.dir[0], [n.x * 0.6 + 0.02, 0, n.z * 0.6]); });
      var c = [(p.noz[0].x + p.noz[1].x) * 0.3 + 0.02, (p.noz[0].z + p.noz[1].z) * 0.3];
      puffs(K, [[c[0], 0.03, c[1], 0.075], [c[0] + 0.1, 0.03, c[1] + 0.02, 0.065], [c[0] - 0.09, 0.03, c[1] + 0.03, 0.06], [c[0], 0.03, c[1] - 0.11, 0.065], [c[0] + 0.02, 0.025, c[1] + 0.11, 0.05]], false);
    },
    /* Pawn, the Henchman: a goon in a plain purple-grey jumpsuit with black gloves, boots and belt, a small pointed collar, a
       simple round dark helmet, flared at the back, with its green visor raised up on the brow, the face open; hunched, fists
       at his sides */
    henchman: function (K) {
      var L = -0.03;
      person(K, { seg: 8, lift: L, hunch: 0.15, legs: 'suit', boot: 'boot', hip: 'suit', body: 'body', belt: 'belt', arm: 'suit', hand: 'hand',
        arms: [{ e: [-0.23, 0.46, -0.01], h: [-0.21, 0.34, 0.07] }, { e: [0.23, 0.46, -0.01], h: [0.21, 0.34, 0.07] }],
        top: function (U) {
          var y = 0.86 + L, r = 0.16;
          head(U, { y: y, r: r, skin: 'skin', brows: 'calm', earrings: false, hair: false });
          lathe(U, 'helmet', [[r * 1.1, r * 0.3], [r * 1.12, r * 0.45], [r * 1.0, r * 0.8], [r * 0.6, r * 1.12], [0, r * 1.23]], y, 22);
          var sg = new U.T.LatheGeometry([[r * 1.45, -r * 0.55], [r * 1.18, -r * 0.1], [r * 1.11, r * 0.4]].map(function (p) { return new U.T.Vector2(p[0], p[1]); }), 16, 0.95, 2 * PI - 1.9); sg.translate(0, y, 0); both(U, 'helmet', sg);
          var vg = new U.T.SphereGeometry(r * 1.4, 20, 3, PI / 2 - 1.25, 2.5, 0.6, 0.46); vg.translate(0, y, 0); U.add('visor', vg);
          collar(U, 'collar', 0.63 + L, 5, 0.15, 0.17, 0.026);
        } });
    }
  };

  /* the colours: the League in blue, red and gold, the villains in purple, green and black (3D-D54), with skin tones. The
     set's own palettes in themes.js have blue #1f6fb2 and gold #ffcc33 for the League; the villains' purple and green are new */
  var BLUE = '#2f6fd6', SKY = '#58a8f0', RED = '#ee3f3f', GOLD = '#f2c230', PURPLE = '#5a2d82', DPURPLE = '#3b1f58', BLACK = '#1b1722', GREEN = '#46d65a', GLOW = '#7dff6a';
  var FL = { flame: '#ff8a2a', flameC: '#ffd84a' };
  var CAST = {
    w: {
      k: ['core', { suit: BLUE, body: BLUE, cape: RED, boot: GOLD, hand: GOLD, gold: GOLD, star: GOLD, ring: GOLD, skin: '#d9a27c', hair: '#2e2016' }],
      q: ['comet', { suit: RED, body: RED, cape: GOLD, boot: BLUE, hand: BLUE, mask: BLUE, belt: BLUE, gold: GOLD, emblem: GOLD, comet: GOLD, trail: '#fff0b0', skin: '#f0c4a0', hair: '#6a2f16' }],
      r: ['hq', { base: '#dbe6f2', wall: '#f2f6fb', trim: BLUE, dome: BLUE, antenna: '#c9d2dc', beacon: RED, star: GOLD, window: '#a8d8ff', door: RED }],
      b: ['volt', { suit: BLUE, body: BLUE, boot: GOLD, hand: GOLD, mask: GOLD, gold: GOLD, stripe: GOLD, bolt: GOLD, skin: '#c68a5e', hair: '#e9c46a' }],
      n: ['rocket', Object.assign({ suit: BLUE, body: BLUE, boot: RED, hand: RED, helmet: RED, goggle: '#a8d8ff', gold: GOLD, emblem: GOLD, pack: GOLD, nozzle: '#59616c', puff: '#f2f4f8', skin: '#a86e48', hair: '#2a1d14' }, FL)],
      p: ['rookie', { suit: SKY, body: SKY, cape: RED, boot: RED, hand: RED, mask: GOLD, gold: GOLD, skin: '#e8b48c', hair: '#7a4a24' }]
    },
    b: {
      k: ['overlord', { suit: PURPLE, body: PURPLE, armor: DPURPLE, boot: BLACK, hand: BLACK, trim: BLACK, helm: '#2a2236', spike: '#15121a', collar: '#3b1f58', cape: BLACK, emblem: GREEN, skin: '#c99a7a' }],
      q: ['eclipse', { suit: DPURPLE, body: DPURPLE, boot: BLACK, hand: BLACK, trim: BLACK, collar: '#3b1f58', cape: BLACK, emblem: GREEN, orb: '#241834', ring: GREEN, skin: '#e6bfa2', hair: '#17121e' }],
      r: ['lair', { base: BLACK, wall: '#4a2870', roof: DPURPLE, spike: '#15121a', window: '#5cf06e', door: '#120e16' }],
      b: ['staticMan', { suit: BLACK, body: BLACK, boot: GREEN, hand: GREEN, belt: GREEN, spike: '#1e3a26', collar: '#3b1f58', bolt: GREEN, skin: '#8a5a3c', hair: '#17121e' }],
      n: ['blaster', Object.assign({ suit: DPURPLE, body: DPURPLE, boot: BLACK, hand: BLACK, belt: BLACK, nozzle: '#3a3442', armor: DPURPLE, spike: '#15121a', collar: '#3b1f58', gauntlet: GLOW, glow: '#c8ffbc', puff: '#3a3145', skin: '#d2a07c', hair: '#3a2418' }, FL)],
      p: ['henchman', { suit: '#4a3a63', body: '#4a3a63', boot: BLACK, hand: BLACK, belt: BLACK, helmet: '#2c2438', visor: GREEN, collar: '#3b1f58', skin: '#c08a64' }]
    }
  };
  var MAT = { suit: [0.5, 0.05], body: [0.5, 0.05], cape: [0.65, 0], boot: [0.45, 0.1], hand: [0.5, 0.05], gold: [0.35, 0.5], star: [0.35, 0.5],
    ring: [0.35, 0.3], emblem: [0.4, 0.2], stripe: [0.4, 0.2], mask: [0.5, 0], comet: [0.3, 0.4], trail: [0.4, 0], bolt: [0.35, 0.3], helmet: [0.4, 0.15], goggle: [0.2, 0.1],
    pack: [0.35, 0.5], nozzle: [0.4, 0.6], flame: [0.3, 0], flameC: [0.3, 0], puff: [0.8, 0], wall: [0.7, 0], base: [0.7, 0], trim: [0.5, 0.1], dome: [0.45, 0.15],
    window: [0.3, 0], antenna: [0.3, 0.7], beacon: [0.35, 0], door: [0.55, 0.05], roof: [0.5, 0.1], spike: [0.4, 0.4], collar: [0.5, 0.2], helm: [0.4, 0.4],
    armor: [0.4, 0.4], orb: [0.25, 0.3], gauntlet: [0.3, 0], glow: [0.3, 0], visor: [0.25, 0.1], belt: [0.45, 0.1] };
  Rama3D.register('heroes', { chars: C, cast: CAST, mat: MAT });
})();
