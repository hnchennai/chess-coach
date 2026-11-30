/* ---------- Mahabharata 3D figures (slice M3D): Pandavas against Kauravas, original stylised characters built from simple
   shapes with the kit in ramayana3d.js. No model files. Each figure stands at y = 0, about 1 unit tall, facing +z. ---------- */
(function () {
  'use strict';
  if (!window.Rama3D || !Rama3D.register) return;
  var k = Rama3D.kit, body = k.body, head = k.head, Kit = k.Kit;
  var MID = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };

  /* a figure built in its own kit, scaled and moved into K (a charioteer, a horse) */
  function into(K, sub, s, at, ry) {
    Object.keys(sub.p).forEach(function (key) { sub.p[key].forEach(function (g) { g.scale(s, s, s); if (ry) g.rotateY(ry); g.translate(at[0], at[1], at[2]); K.add(key, g); }); });
  }
  function shift(K, g, x, z) { g.translate(x, 0, z); return g; }

  /* ---------- props ---------- */
  /* the royal umbrella (chhatra): a pole from the hand, a shallow dome with a gold rim, hanging drops and a finial */
  function chhatra(K, hand, top) {
    K.limb('gold', [hand[0], hand[1] - 0.12, hand[2]], top, 0.012, 0.012);
    shift(K, K.lathe('canopy', [[0.3, 0], [0.28, 0.035], [0.22, 0.08], [0.12, 0.12], [0.03, 0.135], [0, 0.137]], top[1] - 0.04), top[0], top[2]);
    K.tor('cloth2', 0.21, 0.02, top[0], top[1] + 0.035, top[2], Math.PI / 2);
    K.tor('gold', 0.3, 0.014, top[0], top[1] - 0.04, top[2], Math.PI / 2);
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; K.sph('gold', 0.017, top[0] + Math.cos(a) * 0.3, top[1] - 0.07, top[2] + Math.sin(a) * 0.3, 1, 1.4, 1); }
    K.sph('gold', 0.03, top[0], top[1] + 0.11, top[2]); K.cone('gold', 0.016, 0.05, top[0], top[1] + 0.15, top[2]);
  }
  /* a clay lamp (diya) with a lit flame, held in front of the chest */
  function diya(K, at) {
    K.lathe('diyaC', [[0, 0], [0.05, 0.004], [0.095, 0.03], [0.105, 0.055], [0.09, 0.05], [0.025, 0.035], [0, 0.035]], at[1]).translate(at[0], 0, at[2]);
    K.tor('gold', 0.1, 0.009, at[0], at[1] + 0.055, at[2], Math.PI / 2);
    K.cone('diyaC', 0.03, 0.06, at[0], at[1] + 0.045, at[2] + 0.1, Math.PI / 2 - 0.25);
    K.sph('flame', 0.036, at[0], at[1] + 0.105, at[2] + 0.085, 1, 2.2, 1);
    K.sph('flameC', 0.018, at[0], at[1] + 0.09, at[2] + 0.11, 1, 1.7, 1);
  }
  /* a drawn bow: the grip in the bow hand (out to the side), the string pulled back to the draw hand, an arrow nocked */
  function drawnBow(K, grip, draw) {
    var R = 0.36, A = 0.95, cx = grip[0] + R, g = new K.T.TorusGeometry(R, 0.015, 6, 24, 2 * A);
    g.rotateZ(Math.PI - A); g.translate(cx, grip[1], grip[2]); K.add('bowW', g);
    var ends = [[cx - R * Math.cos(A), grip[1] + R * Math.sin(A), grip[2]], [cx - R * Math.cos(A), grip[1] - R * Math.sin(A), grip[2]]];
    ends.forEach(function (e) { K.sph('gold', 0.022, e[0], e[1], e[2]); K.limb('white', e, draw, 0.004, 0.004); });
    var d = [grip[0] - draw[0], grip[1] - draw[1], grip[2] - draw[2]], tip = [draw[0] + d[0] * 1.32, draw[1] + d[1] * 1.32, draw[2] + d[2] * 1.32];
    K.limb('wood', draw, tip, 0.007, 0.007);
    K.cone('steel', 0.022, 0.07, tip[0] - 0.03, tip[1], tip[2], 0, 0, Math.PI / 2);
    K.box('cloth2', 0.06, 0.028, 0.004, draw[0] + 0.03, draw[1] + 0.016, draw[2], 0, 0, 0.35); K.box('cloth2', 0.06, 0.028, 0.004, draw[0] + 0.03, draw[1] - 0.016, draw[2], 0, 0, -0.35);
  }
  /* a big war club (gada): a ribbed gold head on a shaft from the hand */
  function gada(K, hand, tip, r) {
    K.limb('gold', [hand[0] - (tip[0] - hand[0]) * 0.15, hand[1] - (tip[1] - hand[1]) * 0.15, hand[2] - (tip[2] - hand[2]) * 0.15], tip, 0.02, 0.02);
    K.sph('gold', r, tip[0], tip[1], tip[2], 1, 1.15, 1);
    [-0.45, 0, 0.45].forEach(function (y) { K.tor('gem', r * Math.cos(y) * 1.01, r * 0.1, tip[0], tip[1] + y * r * 1.1, tip[2], Math.PI / 2); });
    K.cone('gold', r * 0.3, r * 0.7, tip[0], tip[1] + r * 1.4, tip[2]);
  }
  /* a crown of spikes: a gold band with a ring of points, the front one tallest, and a gem */
  function spikes(K, y, r) {
    K.add('gold', new K.T.CylinderGeometry(r * 1.0, r * 1.04, r * 0.42, 20, 1, true).translate(0, y + r * 0.62, -r * 0.05));
    K.tor('gold', r * 1.03, r * 0.05, 0, y + r * 0.42, -r * 0.05, Math.PI / 2);
    for (var i = 0; i < 9; i++) { var a = (i / 9) * Math.PI * 2, h = i === 0 ? r * 0.75 : r * 0.5; K.cone('gold', r * 0.13, h, Math.sin(a) * r * 0.98, y + r * 0.83 + h / 2, Math.cos(a) * r * 0.98 - r * 0.05); }
    K.sph('gem', r * 0.13, 0, y + r * 0.6, r * 1.02);
  }
  /* a fan crown (mukuta): a gold band and five gold petals fanned up from the front, a gem, the hair in a bun behind */
  function mukuta(K, y, r) {
    K.add('gold', new K.T.CylinderGeometry(r * 1.02, r * 1.05, r * 0.3, 20, 1, true).translate(0, y + r * 0.5, -r * 0.04));
    for (var i = -2; i <= 2; i++) { var a = i * 0.42; K.sph('gold', r * 0.2, Math.sin(a) * r * 0.55, y + r * 0.95 + Math.cos(a) * r * 0.35, r * 0.62 - Math.abs(i) * r * 0.12, 0.8, 2.1, 0.35); }
    K.sph('gem', r * 0.12, 0, y + r * 0.62, r * 0.98);
    K.sph('hair', r * 0.42, 0, y + r * 0.55, -r * 0.92);
    K.tor('gold', r * 0.3, r * 0.06, 0, y + r * 0.55, -r * 0.92, 0, 0, 0);
  }
  /* a round shield facing the player, with a gold rim, boss and four studs */
  function shield(K, at, R) {
    K.cyl('shield', R, R, 0.03, at[0], at[1], at[2], Math.PI / 2);
    K.tor('gold', R * 0.97, 0.012, at[0], at[1], at[2] + 0.016);
    K.sph('gold', R * 0.26, at[0], at[1], at[2] + 0.02, 1, 1, 0.6);
    for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2 + Math.PI / 4; K.sph('gold', R * 0.09, at[0] + Math.cos(a) * R * 0.62, at[1] + Math.sin(a) * R * 0.62, at[2] + 0.018); }
  }
  /* a white horse, side on, head to +x (built at the size of the Royal Ivory horse) */
  function horse(T) {
    var H = new Kit(); H.T = T;
    H.sph('horse', 0.2, 0, 0.55, 0, 1.5, 0.9, 0.75);
    [[-0.2, 0.07], [0.19, 0.07], [-0.2, -0.07], [0.19, -0.07]].forEach(function (p) { H.limb('horse', [p[0], 0.5, p[1]], [p[0], 0.02, p[1]], 0.035, 0.028); H.cyl('hoof', 0.03, 0.034, 0.04, p[0], 0.02, p[1]); });
    H.limb('horse', [0.2, 0.6, 0], [0.33, 0.84, 0], 0.085, 0.06);
    var hd = new T.SphereGeometry(0.09, 14, 10); hd.scale(1.7, 0.85, 0.8); hd.rotateZ(-0.6); hd.translate(0.41, 0.84, 0); H.add('horse', hd);
    [-1, 1].forEach(function (s) { H.cone('horse', 0.022, 0.07, 0.33, 0.95, s * 0.035, 0, 0, -0.3); H.sph('eyeH', 0.017, 0.39, 0.89, s * 0.062); });
    H.tube('mane', [[0.17, 0.66, 0], [0.24, 0.8, 0], [0.3, 0.93, 0]], 0.03);
    H.tube('mane', [[-0.28, 0.58, 0], [-0.36, 0.45, 0.01], [-0.37, 0.3, 0.02]], 0.03);
    H.box('cloth2', 0.26, 0.05, 0.3, -0.02, 0.71, 0); H.box('gold', 0.28, 0.015, 0.32, -0.02, 0.69, 0);
    H.tor('gold', 0.075, 0.01, 0.43, 0.82, 0, 0, Math.PI / 2, -0.6);
    H.sph('plume', 0.028, 0.27, 0.99, 0, 1, 1.6, 1);
    return H;
  }

  /* ---------- characters ---------- */
  var C = {
    /* King Yudhishthira: calm, crowned, one hand raised in blessing, the royal umbrella held over him */
    yudhishthira: function (K) {
      var e = body(K, { low: 'cloth', skin: 'skin', thread: 1, scarf: 'cloth2', arms: [[0.15, -0.5], [0.95, 0.3]] });
      head(K, { y: 0.86, r: 0.17, skin: 'skin', crown: 'kiree', brows: 'calm', tilak: 1 });
      K.sph('skin', 0.05, e[1][0], e[1][1] + 0.055, e[1][2] + 0.01, 0.85, 1.35, 0.45);
      chhatra(K, e[0], [-0.1, 1.4, -0.1]);
    },
    /* Queen Draupadi: a sari with its pallu, long open hair, a lit lamp held in both hands */
    draupadi: function (K) {
      var e = body(K, { low: 'cloth', top: 'cloth', skin: 'skin', pallu: 1, arms: [{ e: [-0.21, 0.42, 0.06], h: [-0.075, 0.47, 0.2] }, { e: [0.21, 0.42, 0.06], h: [0.075, 0.47, 0.2] }] });
      head(K, { y: 0.86, r: 0.165, skin: 'skin', crown: 'tiara', brows: 'calm', tilak: 1 });
      K.sph('hair', 0.15, 0, 0.64, -0.14, 1.15, 1.9, 0.5);
      diya(K, [0, MID(e[0], e[1])[1] + 0.01, 0.2]);
    },
    /* Krishna's chariot: two white horses, Krishna (blue, peacock feather) driving with the reins, the Hanuman flag */
    ratha: function (K, T) {
      [0.1, -0.1].forEach(function (z, i) { into(K, horse(T), 0.6, [0.22 + i * 0.05, 0, z], 0); });
      // the car: two wheels with spokes, a platform, front and back rails, all over the axle
      [0.19, -0.19].forEach(function (z) {
        K.tor('wood', 0.16, 0.02, -0.2, 0.17, z); K.tor('gold', 0.16, 0.008, -0.2, 0.17, z + (z > 0 ? 0.018 : -0.018));
        K.cyl('gold', 0.035, 0.035, 0.05, -0.2, 0.17, z, Math.PI / 2);
        for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; K.limb('wood', [-0.2, 0.17, z], [-0.2 + Math.cos(a) * 0.15, 0.17 + Math.sin(a) * 0.15, z], 0.008, 0.008); }
      });
      K.cyl('wood', 0.018, 0.018, 0.4, -0.2, 0.17, 0, Math.PI / 2);
      K.box('car', 0.38, 0.04, 0.34, -0.2, 0.29, 0);
      K.box('car', 0.38, 0.13, 0.02, -0.2, 0.37, 0.16); K.box('car', 0.02, 0.13, 0.34, -0.4, 0.37, 0); K.box('car', 0.38, 0.13, 0.02, -0.2, 0.37, -0.16);
      K.box('gold', 0.4, 0.018, 0.025, -0.2, 0.44, 0.16); K.box('gold', 0.025, 0.018, 0.34, -0.4, 0.44, 0);
      [-0.35, -0.2, -0.05].forEach(function (x) { K.sph('gold', 0.018, x, 0.37, 0.172); });
      // the pole to the yoke, between the horses
      K.limb('wood', [-0.02, 0.3, 0], [0.34, 0.42, 0], 0.014, 0.014); K.cyl('wood', 0.012, 0.012, 0.3, 0.34, 0.42, 0, Math.PI / 2);
      // Krishna, standing in the car, facing the player
      var D = new Kit(); D.T = T;
      var e = body(D, { low: 'cloth', top: 'skinK', skin: 'skinK', thread: 1, scarf: 'cloth2', arms: [[1.05, -0.2], [1.05, 0.2]] });
      head(D, { y: 0.86, r: 0.17, skin: 'skinK', crown: 'kiree', brows: 'calm', tilak: 1, mouth: 'smile' });
      D.tube('feather', [[0.06, 1.12, -0.06], [0.1, 1.3, -0.08], [0.12, 1.42, -0.06]], 0.01);
      D.sph('feather', 0.06, 0.125, 1.45, -0.05, 0.75, 1.25, 0.3); D.sph('featherB', 0.035, 0.127, 1.44, -0.035, 0.75, 1.15, 0.3); D.sph('featherC', 0.017, 0.128, 1.435, -0.025, 1, 1.1, 0.4);
      var S = 0.6, at = [-0.2, 0.31, 0.0];
      into(K, D, S, at, 0);
      var hands = e.map(function (p) { return [at[0] + p[0] * S, at[1] + p[1] * S, at[2] + p[2] * S]; });
      // the reins, from his hands to the horses' bridles
      [[0.46, 0.51, 0.1], [0.51, 0.51, -0.1]].forEach(function (b, i) { K.tube('rein', [hands[i], [(hands[i][0] + b[0]) / 2, Math.min(hands[i][1], b[1]) - 0.04, (hands[i][2] + b[2]) / 2], b], 0.006); });
      // the flag pole at the back of the car, and the flag with the monkey (Hanuman) face, facing the player
      K.limb('gold', [-0.37, 0.3, -0.12], [-0.37, 1.42, -0.12], 0.012, 0.012); K.sph('gold', 0.025, -0.37, 1.44, -0.12);
      K.box('flag', 0.27, 0.2, 0.012, -0.235, 1.3, -0.12);
      K.cone('flag', 0.1, 0.09, -0.06, 1.3, -0.12, 0, 0, -Math.PI / 2);
      K.sph('fur', 0.062, -0.235, 1.3, -0.108, 1, 1, 0.35);
      [-1, 1].forEach(function (s) { K.sph('fur', 0.024, -0.235 + s * 0.064, 1.31, -0.11, 1, 1, 0.4); K.sph('furL', 0.013, -0.235 + s * 0.064, 1.31, -0.1, 1, 1, 0.4); K.sph('eyeH', 0.009, -0.235 + s * 0.022, 1.313, -0.087); });
      K.sph('furL', 0.04, -0.235, 1.284, -0.095, 1.15, 0.75, 0.35);
      K.tor('eyeH', 0.016, 0.004, -0.235, 1.278, -0.083, 0, 0, Math.PI, Math.PI);
    },
    /* Arjuna: armour, a fan crown, the bow drawn to the full with an arrow, a quiver on his back */
    arjuna: function (K, T) {
      var e = body(K, { low: 'cloth', top: 'armor', skin: 'skin', scarf: 'cloth2', arms: [[0.3, -1.75], { e: [0.37, 0.66, -0.02], h: [0.08, 0.69, 0.1] }] });
      head(K, { y: 0.86, r: 0.165, skin: 'skin', brows: 'calm', tilak: 1 });
      mukuta(K, 0.86, 0.165);
      K.tor('gold', 0.1, 0.02, 0, 0.6, 0.12, Math.PI / 2 - 0.3);
      drawnBow(K, e[0], e[1]);
      k.quiver(K);
    },
    /* Bhima: a broad, strong body, bare chest, a big gada on his shoulder */
    bhima: function (K, T) {
      var e = body(K, { low: 'cloth', top: 'skin', skin: 'skin', scarf: 'cloth2', shX: 0.235, shY: 0.62, armR: 1.45, waist: 0.2,
        chest: [[0, 0.4], [0.2, 0.4], [0.245, 0.5], [0.25, 0.58], [0.19, 0.65], [0.09, 0.69], [0, 0.69]], arms: [[0.15, -0.35], [0.6, 0.55]] });
      [-1, 1].forEach(function (s) { K.sph('skin', 0.085, s * 0.085, 0.575, 0.165, 1.1, 0.75, 0.5); });
      head(K, { y: 0.88, r: 0.175, skin: 'skin', brows: 'angry', mouth: 'grin', mustache: 1 });
      K.tor('gold', 0.178, 0.018, 0, 0.96, -0.01, Math.PI / 2 - 0.15); K.sph('gem', 0.025, 0, 0.98, 0.18);
      K.sph('hair', 0.07, 0, 1.08, -0.04); K.tor('gold', 0.05, 0.012, 0, 1.06, -0.04, Math.PI / 2);
      gada(K, e[1], [0.37, 1.0, -0.13], 0.115);
    },
    /* a Pandava foot soldier: a saffron turban, a round shield and a sword */
    pandava: function (K) {
      var e = body(K, { low: 'cloth', top: 'cloth2', skin: 'skin', arms: [[0.6, -0.4], [0.2, 0.3]] });
      head(K, { y: 0.86, r: 0.17, skin: 'skin', brows: 'calm', mustache: 1 }); k.turban(K, 0.86, 0.17, false);
      shield(K, [e[0][0] - 0.02, e[0][1] + 0.03, e[0][2] + 0.05], 0.15);
      k.sword(K, e[1]);
    },
    /* King Duryodhana: a crown of spikes, proud brows, armour and a cape, his gada held upright */
    duryodhana: function (K, T) {
      K.add('cape', new T.CylinderGeometry(0.2, 0.28, 0.62, 14, 1, true, Math.PI / 2 + 0.25, Math.PI - 0.5).translate(0, 0.33, -0.02));
      var e = body(K, { low: 'cloth', top: 'armor', skin: 'skin', scarf: 'gold', arms: [[0.2, -0.3], [0.35, 0.5]] });
      head(K, { y: 0.86, r: 0.17, skin: 'skin', brows: 'angry', mouth: 'calm', mustache: 1 });
      spikes(K, 0.86, 0.17);
      gada(K, e[1], [e[1][0] + 0.02, e[1][1] + 0.42, e[1][2] - 0.04], 0.1);
    },
    /* Queen Gandhari: a cloth band over her eyes, a veil, a sari, her palms together, calm */
    gandhari: function (K, T) {
      body(K, { low: 'cloth', top: 'cloth', skin: 'skin', pallu: 1, arms: [{ e: [-0.2, 0.46, 0.05], h: [-0.028, 0.6, 0.17] }, { e: [0.2, 0.46, 0.05], h: [0.028, 0.6, 0.17] }] });
      K.sph('cloth', 0.205, 0, 0.83, -0.09, 1.05, 1.32, 0.72);
      var y = 0.86, r = 0.165;
      head(K, { y: y, r: r, skin: 'skin', crown: 'tiara', brows: 'calm', closed: 1 });
      K.add('band', new T.CylinderGeometry(r * 1.07, r * 1.07, r * 0.36, 28, 1, true).translate(0, y + r * 0.1, 0));
      K.add('band', new T.TorusGeometry(r * 1.07, r * 0.035, 6, 28).rotateX(Math.PI / 2).translate(0, y + r * 0.28, 0));
      K.add('band', new T.TorusGeometry(r * 1.07, r * 0.035, 6, 28).rotateX(Math.PI / 2).translate(0, y - r * 0.08, 0));
      [-1, 1].forEach(function (s) { K.box('band', 0.03, 0.15, 0.012, s * 0.1, y - 0.07, -0.19, 0, 0, s * 0.3); });
    },
    /* Hastinapura: a palace with pillars, an onion dome, two corner towers with small domes and a flag */
    hastinapura: function (K, T) {
      K.box('stone', 0.64, 0.06, 0.46, 0, 0.03, 0); K.box('stone', 0.24, 0.03, 0.07, 0, 0.015, 0.25);
      K.box('wall', 0.5, 0.36, 0.32, 0, 0.24, -0.02);
      for (var i = 0; i < 6; i++) { var x = -0.25 + i * 0.1; K.cyl('pillar', 0.018, 0.022, 0.36, x, 0.24, 0.19); K.box('gold', 0.05, 0.02, 0.05, x, 0.07, 0.19); }
      K.box('gold', 0.58, 0.035, 0.07, 0, 0.435, 0.17); K.box('wall', 0.58, 0.02, 0.07, 0, 0.42, 0.17);
      K.box('door', 0.1, 0.13, 0.01, 0, 0.125, 0.145); K.cyl('door', 0.05, 0.05, 0.01, 0, 0.19, 0.145, Math.PI / 2);
      [-0.15, 0.15].forEach(function (x) { K.box('door', 0.05, 0.09, 0.01, x, 0.25, 0.145); K.cyl('door', 0.025, 0.025, 0.01, x, 0.295, 0.145, Math.PI / 2); });
      K.box('wall', 0.36, 0.16, 0.24, 0, 0.5, -0.03); K.box('gold', 0.4, 0.025, 0.28, 0, 0.59, -0.03);
      [-0.11, 0, 0.11].forEach(function (x) { K.box('door', 0.04, 0.07, 0.01, x, 0.49, 0.095); });
      K.lathe('dome', [[0.14, 0], [0.165, 0.06], [0.16, 0.13], [0.115, 0.21], [0.055, 0.27], [0.015, 0.31], [0, 0.32]], 0.6).translate(0, 0, -0.03);
      K.cyl('gold', 0.14, 0.145, 0.03, 0, 0.61, -0.03);
      K.sph('gold', 0.022, 0, 0.94, -0.03); K.cone('gold', 0.014, 0.08, 0, 0.99, -0.03);
      [-0.27, 0.27].forEach(function (x) {
        K.cyl('wall', 0.055, 0.065, 0.62, x, 0.37, -0.08); K.tor('gold', 0.06, 0.01, x, 0.5, -0.08, Math.PI / 2);
        K.lathe('dome', [[0.07, 0], [0.08, 0.035], [0.06, 0.08], [0.025, 0.115], [0, 0.13]], 0.68).translate(x, 0, -0.08);
        K.cyl('gold', 0.075, 0.075, 0.02, x, 0.685, -0.08); K.cone('gold', 0.01, 0.06, x, 0.83, -0.08);
      });
      K.limb('gold', [0, 0.95, -0.03], [0, 1.2, -0.03], 0.008, 0.008);
      var f = new T.Shape(); f.moveTo(0, 0); f.lineTo(0.2, -0.05); f.lineTo(0, -0.11); f.lineTo(0, 0);
      var fg = new T.ExtrudeGeometry(f, { depth: 0.01, bevelEnabled: false }); fg.translate(0.008, 1.19, -0.035); K.add('flag', fg);
    },
    /* Karna: gold armour (kavacha) and gold earrings (kundala), the sun disc behind his head, a bow */
    karna: function (K, T) {
      K.cyl('sun', 0.2, 0.2, 0.015, 0, 0.98, -0.2, Math.PI / 2);
      for (var i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2; K.cone('sun', 0.03, 0.09, Math.cos(a) * 0.245, 0.98 + Math.sin(a) * 0.245, -0.2, 0, 0, a - Math.PI / 2); }
      var e = body(K, { low: 'cloth', top: 'kavacha', skin: 'skin', arms: [[0.25, -0.35], [0.3, 0.4]] });
      K.tor('sun', 0.05, 0.012, 0, 0.55, 0.165, -0.15); K.sph('sun', 0.03, 0, 0.55, 0.168, 1, 1, 0.5);
      var y = 0.86, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', crown: 'kiree', brows: 'calm', earrings: false });
      [-1, 1].forEach(function (s) { K.tor('kavacha', r * 0.22, r * 0.07, s * r * 1.02, y - r * 0.42, r * 0.05); K.sph('gem', r * 0.06, s * r * 1.02, y - r * 0.64, r * 0.08); });
      k.bow(K, e[0], 'wood');
      k.quiver(K);
    },
    /* Ashwatthama: the gem on his forehead, his hair in a knot, armour, a raised sword */
    ashwatthama: function (K) {
      var e = body(K, { low: 'cloth', top: 'armor', skin: 'skin', arms: [[0.25, -0.3], [0.5, 0.45]] });
      var y = 0.86, r = 0.17;
      head(K, { y: y, r: r, skin: 'skin', brows: 'angry', mouth: 'calm' });
      K.sph('hair', r * 0.45, 0, y + r * 1.08, -r * 0.15); K.tor('gold', r * 0.38, r * 0.07, 0, y + r * 0.92, -r * 0.12, Math.PI / 2);
      K.tor('gold', r * 0.17, r * 0.045, 0, y + r * 0.47, r * 0.93, -0.2);
      K.dodec('mani', r * 0.16, 0, y + r * 0.47, r * 0.98, 0.3, 0.4);
      k.sword(K, e[1]);
    },
    /* a Kaurava foot soldier: a helmet, armour and a spear */
    kaurava: function (K) {
      var e = body(K, { low: 'cloth', top: 'armor', skin: 'skin', arms: [[0, -0.3], [0.3, 0.35]] });
      head(K, { y: 0.86, r: 0.17, skin: 'skin', crown: 'helm', brows: 'angry', mouth: 'calm', mustache: 1, hair: false });
      k.spear(K, e[1]);
    }
  };
  /* the colours follow the set's palettes in themes.js: Pandavas in gold, saffron and cream, Kauravas in deep indigo and violet */
  var CAST = {
    w: {
      k: ['yudhishthira', { skin: '#c99366', cloth: '#f3e6c4', cloth2: '#e8a317', canopy: '#fbf3df', hair: '#1f1712' }],
      q: ['draupadi', { skin: '#b98258', cloth: '#e07b10', hair: '#1a120e', diyaC: '#8a4520', flame: '#ffd21f', flameC: '#fff6c2' }],
      r: ['ratha', { horse: '#f2ece0', hoof: '#6b5a45', mane: '#d9cdb8', eyeH: '#1c1310', skinK: '#3f68b3', cloth: '#f2c230', cloth2: '#e8a317', hair: '#1f1712',
        car: '#e39a1d', plume: '#c0392b', wood: '#8a5524', rein: '#7a4a24', flag: '#ff9a1f', fur: '#8a5a33', furL: '#e8c08e', feather: '#1f8a5b', featherB: '#1f5fbf', featherC: '#14233f' }],
      b: ['arjuna', { skin: '#a8754f', cloth: '#e8a317', cloth2: '#b5302c', armor: '#c99a3e', bowW: '#7a4a24', hair: '#1f1712' }],
      n: ['bhima', { skin: '#b07a50', cloth: '#d9661c', cloth2: '#f1cf7a', hair: '#1a120e' }],
      p: ['pandava', { skin: '#bd8a5e', cloth: '#f1cf7a', cloth2: '#e8a317', paint: '#e8890c', shield: '#d98a12', hair: '#1f1712' }]
    },
    b: {
      k: ['duryodhana', { skin: '#b58059', cloth: '#3a2a7a', armor: '#4b2e9a', cape: '#2a1d55', hair: '#140c0a', gem: '#8f6cf0' }],
      q: ['gandhari', { skin: '#c4936c', cloth: '#4b2e9a', band: '#f2ebd9', hair: '#140c0a', gem: '#8f6cf0' }],
      r: ['hastinapura', { wall: '#4a3d80', stone: '#2f2659', pillar: '#e8dcc0', door: '#160d33', dome: '#7a5bd6', flag: '#8f6cf0' }],
      b: ['karna', { skin: '#a7714a', cloth: '#2f2466', kavacha: '#e9b949', sun: '#ffb52e', hair: '#140c0a', gem: '#d0263f' }],
      n: ['ashwatthama', { skin: '#b9845b', cloth: '#3a2a7a', armor: '#5a3fb0', mani: '#9ff3ff', hair: '#140c0a', gem: '#8f6cf0' }],
      p: ['kaurava', { skin: '#a9764f', cloth: '#3d2f80', armor: '#5b4a9e', hair: '#140c0a', gem: '#8f6cf0' }]
    }
  };
  var MAT = { canopy: [0.6, 0], diyaC: [0.7, 0], flame: [0.3, 0], flameC: [0.3, 0], plume: [0.6, 0], bowW: [0.6, 0.05], horse: [0.5, 0.02], hoof: [0.6, 0], mane: [0.7, 0], eyeH: [0.3, 0],
    skinK: [0.55, 0], car: [0.45, 0.25], rein: [0.7, 0], flag: [0.6, 0.02], feather: [0.4, 0.1], featherB: [0.4, 0.1], featherC: [0.4, 0], fur: [0.85, 0], furL: [0.75, 0],
    shield: [0.45, 0.3], cape: [0.65, 0.02], band: [0.85, 0], wall: [0.85, 0], pillar: [0.6, 0], door: [0.8, 0], dome: [0.45, 0.3], stone: [0.9, 0],
    sun: [0.35, 0.45], kavacha: [0.25, 0.9], mani: [0.1, 0.15], armor: [0.45, 0.35] };
  Rama3D.register('mahabharata', { chars: C, cast: CAST, mat: MAT });
})();
