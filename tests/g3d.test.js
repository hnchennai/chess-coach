// Unit tests for slice G3D: Greek Myths 3D character figures (docs/specs/character-sets-3d.product.md, 3D-D12 to 3D-D16).
// Run: sh scripts/build.sh && node --test tests/g3d.test.js
// The figures are built here from the shipped files (www/vendor/three.min.js, www/js/ramayana3d.js, www/js/mahabharata3d.js,
// www/js/panchatantra3d.js, www/js/greek3d.js) in a plain VM, with no browser: the geometry is measured, not drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '../www');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'vendor/three.min.js'), 'utf8'), ctx);
for (const f of ['ramayana3d', 'mahabharata3d', 'panchatantra3d']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js/' + f + '.js'), 'utf8'), ctx);
let missing = null; // before the slice there is no greek3d.js: every Greek Myths test then fails on its own
try { vm.runInContext(fs.readFileSync(path.join(WWW, 'js/greek3d.js'), 'utf8'), ctx); } catch (e) { missing = e; }
const R = vm.runInContext('Rama3D', ctx), T = vm.runInContext('THREE', ctx);

const SET = 'greek';
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NAME = { w: { k: 'Zeus', q: 'Athena', r: 'Parthenon', b: 'Apollo', n: 'Pegasus', p: 'Hoplite' },
  b: { k: 'Hades', q: 'Medusa', r: 'Labyrinth', b: 'Cerberus', n: 'Minotaur', p: 'Shade' } };
// the figure scale on the board per role (FIG_SCALE in src/js/board3d.js)
const FIG_SCALE = { k: 0.86, q: 0.84, r: 0.8, b: 0.8, n: 0.82, p: 0.7 };
// the people among the cast: painted statues with skin tones (3D-D12)
const PEOPLE = ['wk', 'wq', 'wb', 'wp', 'bk', 'bq', 'bn'];

// What the base commit (0807e74) built for Ramayana, Royal Ivory, Mahabharata and Panchatantra: part keys in order,
// triangles and height. Criterion 5: the other figure sets must build exactly the same.
const BASE = {
  ramayanawk: ['cloth,gold,skin,white,gem,hair,eye,lip,tilak,wood,saffron', 10054, 1.351], ramayanawq: ['cloth,gold,gem,skin,hair,eye,white,lip,tilak,lotus', 11010, 1.037],
  ramayanawr: ['stone,stone2,wood,saffron,gold', 560, 1.21], ramayanawb: ['cloth,gold,skin,white,cloth2,gem,hair,eye,lip,tilak,wood,saffron', 10054, 1.336],
  ramayanawn: ['cloth,gold,fur,gem,furL,eye,white,hair,lip', 9642, 1.351], ramayanawp: ['cloth,gold,fur,gem,furL,eye,white,hair,lip,stone', 8292, 1.03],
  ramayanabk: ['cloth,gold,armor,gem,skin,hair,eye,white,lip,steel', 53052, 1.539], ramayanabq: ['cloth,gold,gem,skin,hair,eye,white,lip', 9234, 1.037],
  ramayanabr: ['cloth,gold,skin,gem,hair,eye,lip,white,horn,wood,steel', 7122, 1.201], ramayanabb: ['cloth,gold,armor,gem,skin,eye,white,hair,lip', 8292, 1.107],
  ramayanabn: ['deer,hair,eye,gold,white', 6242, 1.226], ramayanabp: ['cloth,gold,armor,gem,skin,hair,eye,white,lip,horn,wood,steel', 7370, 1.058],
  royalwk: ['paint,gold,ivory,paint2,gem,hair,eye,white,lip,steel', 14924, 1.585], royalwq: ['paint2,gold,ivory,gem,hair,eye,white,lip,paint,lotus', 11250, 1.07],
  royalwr: ['ivory,gold,paint,eye,white,paint2,gem,hair,lip', 14900, 1.28], royalwb: ['ivory,gold,eye,paint,paint2,gem,hair,white,lip,steel', 13044, 1.28],
  royalwn: ['ivory,gold,eye,paint,paint2,gem,hair,white,lip,steel', 13258, 1.142], royalwp: ['paint,gold,ivory,gem,hair,eye,white,lip,paint2,steel', 10730, 1.043],
  royalbk: ['paint,gold,ivory,paint2,gem,hair,eye,white,lip,steel', 14924, 1.585], royalbq: ['paint2,gold,ivory,gem,hair,eye,white,lip,paint,lotus', 11250, 1.07],
  royalbr: ['ivory,gold,paint,eye,white,paint2,gem,hair,lip', 14900, 1.28], royalbb: ['ivory,gold,eye,paint,paint2,gem,hair,white,lip,steel', 13044, 1.28],
  royalbn: ['ivory,gold,eye,paint,paint2,gem,hair,white,lip,steel', 13258, 1.142], royalbp: ['paint,gold,ivory,gem,hair,eye,white,lip,paint2,steel', 10730, 1.043],
  mahabharatawk: ['cloth,gold,skin,white,cloth2,gem,hair,eye,lip,tilak,canopy', 14362, 1.575],
  mahabharatawq: ['cloth,gold,gem,skin,hair,eye,white,lip,tilak,diyaC,flame,flameC', 10332, 1.037],
  mahabharatawr: ['horse,hoof,eyeH,mane,cloth2,gold,plume,wood,car,cloth,skinK,white,gem,hair,eye,lip,tilak,feather,featherB,featherC,rein,flag,fur,furL', 23242, 1.465],
  mahabharatawb: ['cloth,gold,armor,cloth2,gem,skin,hair,eye,white,lip,tilak,bowW,wood,steel,saffron', 11764, 1.144],
  mahabharatawn: ['cloth,gold,skin,cloth2,gem,hair,eye,white,lip', 12530, 1.201],
  mahabharatawp: ['cloth,gold,cloth2,gem,skin,hair,eye,white,lip,paint,shield,steel', 11692, 1.043],
  mahabharatabk: ['cape,cloth,gold,armor,gem,skin,hair,eye,white,lip', 11664, 1.129],
  mahabharatabq: ['cloth,gold,gem,skin,hair,eye,lip,band', 8770, 1.101],
  mahabharatabr: ['stone,wall,pillar,gold,door,dome,flag', 2970, 1.2],
  mahabharatabb: ['sun,cloth,gold,kavacha,gem,skin,hair,eye,white,lip,wood,saffron', 11210, 1.351],
  mahabharatabn: ['cloth,gold,armor,gem,skin,hair,eye,white,lip,mani,steel', 8824, 1.12],
  mahabharatabp: ['cloth,gold,armor,gem,skin,eye,white,hair,lip,wood,steel', 8930, 1.115],
  panchatantrawk: ['trim,fur,furL,mane,furD,nose,eye,white,gold,gem', 15378, 1.191],
  panchatantrawq: ['trim,fan,eyeG,eyeB,eyeC,fan2,body,wing,leg,beak,white,eye', 23746, 0.979],
  panchatantrawr: ['trim,bark,leaf,leaf3,leaf2,root', 4664, 1.135],
  panchatantrawb: ['trim,wood,fur,furL,wing,claw,face,iris,eye,white,beak', 4858, 0.979],
  panchatantrawn: ['trim,fur,furL,skinD,fruit,iris,eye,white', 8750, 0.956],
  panchatantrawp: ['trim,fur,furL,pink,tip,white,nose,eye', 6072, 1.07],
  panchatantrabk: ['trim,fur,furL,furD,nose,eye,white', 5844, 0.994],
  panchatantrabq: ['trim,body,belly,eye,white,tongue', 6228, 1.014],
  panchatantrabr: ['trim,rock,rock2,hole', 1848, 0.986],
  panchatantrabb: ['trim,stone,leg,feather,wing,nape,beak,eye,white', 3822, 0.97],
  panchatantrabn: ['trim,skin,scute,skinL,mouth,teeth,iris,eye', 7716, 0.929],
  panchatantrabp: ['trim,pink,fur,furL,grain,nose,eye,white', 5606, 0.967]
};

const tris = (parts) => parts.reduce((n, p) => n + p.geo.attributes.position.count / 3, 0);
function boxOf(parts) { const b = new T.Box3(); parts.forEach((p) => { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox); }); return b; }
function each(parts, fn) { parts.forEach((p) => { const a = p.geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) fn(a[i], a[i + 1], a[i + 2], p); }); }
function area(p) { const a = p.geo.attributes.position.array, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(); let s = 0; for (let i = 0; i < a.length; i += 9) { A.fromArray(a, i); B.fromArray(a, i + 3).sub(A); C.fromArray(a, i + 6).sub(A); s += B.cross(C).length() / 2; } return s; }
function hsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return { h: 0, s: 0, l };
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}
// how many of the kit's spheres (K.sph: SphereGeometry(r, 14, 10)) a part is made of
const SPH = new T.SphereGeometry(1, 14, 10).toNonIndexed().attributes.position.count / 3;
const CYL = new T.CylinderGeometry(1, 1, 1, 12).toNonIndexed().attributes.position.count / 3;
// the widest gap between neighbouring values: two clusters (two prongs, two blades) leave a clear gap
function gap(vals) { const s = vals.slice().sort((a, b) => a - b); let g = 0; for (let i = 1; i < s.length; i++) g = Math.max(g, s[i] - s[i - 1]); return g; }
const all = {};
// A figure, built once. Only for a set that says it has figures.
const fig = (set, c, t) => { assert.ok(!missing && R.has(set), set + ' has 3D figures' + (missing ? ' (' + missing.code + ')' : '')); return all[set + c + t] || (all[set + c + t] = R.build(T, c, t, set)); };
const part = (c, t, key) => { const p = fig(SET, c, t).find((q) => q.key === key); assert.ok(p, NAME[c][t] + ': has a ' + key); return p; };
const height = (c, t) => boxOf(fig(SET, c, t)).max.y;

// Criterion 1
test('Greek Myths has 3D figures, and the sets that had them still do', () => {
  assert.equal(R.has('greek'), true);
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra']) assert.equal(R.has(s), true, s);
  for (const s of ['classic', undefined]) assert.equal(R.has(s), false, String(s)); // not Norse, Egypt, Chola, Wizard, Dragon or Heroes: they have figures since N3D, E3D, C3D, W3D, D3D and H3D
});

test('all 12 Greek Myths colour and role pairs build a figure, every part with real geometry and a colour', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = fig(SET, c, t), who = NAME[c][t];
    assert.ok(Array.isArray(parts) && parts.length >= 4, who + ': a figure of several parts, not a fallback');
    for (const p of parts) {
      const a = p.geo.attributes.position;
      assert.ok(a && a.count > 0 && a.count % 3 === 0, who + ' ' + p.key + ': non-empty triangles');
      assert.ok([...a.array].every(Number.isFinite), who + ' ' + p.key + ': finite positions');
      assert.ok(p.geo.attributes.normal && [...p.geo.attributes.normal.array].every(Number.isFinite), who + ' ' + p.key + ': finite normals');
      assert.match(p.color, /^#[0-9a-f]{6}$/i, who + ' ' + p.key + ': a colour');
      assert.ok(p.rough >= 0 && p.rough <= 1 && p.metal >= 0 && p.metal <= 1, who + ' ' + p.key + ': a material');
    }
    assert.equal(new Set(parts.map((p) => p.key)).size, parts.length, who + ': one part per material key');
  }
});

// Criterion 2: about 1 unit tall; the Labyrinth may be lower and wider, but no lower than the pawns
test('each figure stands about 1 unit tall on the ground and fits the pedestal; the Labyrinth is no lower than the pawns', () => {
  const pawnTop = Math.max(height('w', 'p') * FIG_SCALE.p, height('b', 'p') * FIG_SCALE.p); // on the board
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = fig(SET, c, t), b = boxOf(parts), who = NAME[c][t];
    if (c === 'b' && t === 'r') assert.ok(b.max.y * FIG_SCALE[t] >= pawnTop && b.max.y <= 1.6, who + ': ' + (b.max.y * FIG_SCALE[t]).toFixed(3) + ' on the board, the pawns ' + pawnTop.toFixed(3));
    else assert.ok(b.max.y >= 0.95 && b.max.y <= 1.6, who + ': height ' + b.max.y.toFixed(3));
    assert.ok(b.min.y >= -0.04 && b.min.y <= 0.03, who + ': stands on the ground (lowest point ' + b.min.y.toFixed(3) + ')');
    assert.ok(b.min.x >= -0.72 && b.max.x <= 0.72, who + ': width ' + b.min.x.toFixed(2) + ' to ' + b.max.x.toFixed(2));
    assert.ok(b.min.z >= -0.5 && b.max.z <= 0.5, who + ': depth ' + b.min.z.toFixed(2) + ' to ' + b.max.z.toFixed(2));
    // what touches the ground stays on the pedestal (radius 0.3 for a 0.8 scale figure is 0.375 in figure units)
    let far = 0; each(parts, (x, y, z) => { if (y < 0.05) far = Math.max(far, Math.hypot(x, z)); });
    assert.ok(far <= 0.45, who + ': feet, hooves, robes and steps on the pedestal (' + far.toFixed(3) + ')');
  }
});

test('each figure faces the player (+z): the eyes are on the front, the Parthenon roof front and the Labyrinth entrance too', () => {
  const FRONT = { wr: 'pediment', br: 'hole' };
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const who = NAME[c][t], key = FRONT[c + t] || 'eye', p = part(c, t, key);
    let z = 0, n = 0; each([p], (x, y, zz) => { z += zz; n++; });
    assert.ok(z / n > 0.02, who + ': the ' + key + ' is on the front (' + (z / n).toFixed(3) + ')');
  }
});

// Criterion 2
test('white and black of the same role are clearly different: another character, lighter against darker', () => {
  const NOT_MAIN = new Set(['gold', 'bronze', 'gem', 'eye', 'white', 'lip', 'hair', 'beard', 'glow', 'hole', 'horn', 'snake', 'wreath', 'shadow']);
  const main = (parts) => parts.filter((p) => !NOT_MAIN.has(p.key)).map((p) => ({ key: p.key, color: p.color, a: area(p) })).sort((x, y) => y.a - x.a)[0];
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t), mw = main(w), mb = main(b);
    assert.notEqual(mw.color, mb.color, t + ': the main colours differ');
    const pw = new Set(w.map((p) => p.key + p.color)), pb = new Set(b.map((p) => p.key + p.color));
    assert.ok([...pw].filter((k) => !pb.has(k)).length >= 3, t + ': at least three parts differ in shape or colour');
    assert.ok(tris(w) !== tris(b) || w.map((p) => p.key).join() !== b.map((p) => p.key).join(), t + ': different shapes, not a recolour');
    assert.ok(hsl(mw.color).l >= hsl(mb.color).l + 0.08, NAME.w[t] + ' (' + mw.key + ' ' + mw.color + ') reads lighter than ' + NAME.b[t] + ' (' + mb.key + ' ' + mb.color + ')');
  }
});

// 3D-D12: painted statues, the Olympians in white, blue and gold, the underworld in dark purple and bronze, skin tones
test('3D-D12: the Olympians wear white, blue and gold; the underworld dark purple and bronze; the people have skin tones', () => {
  const is = (p, f) => f(hsl(p.color), p);
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t);
    assert.ok(w.some((p) => is(p, (h) => h.l >= 0.86)), NAME.w[t] + ': white');
    assert.ok(w.some((p) => is(p, (h) => h.h >= 195 && h.h <= 235 && h.s >= 0.3 && h.l >= 0.25 && h.l <= 0.75)), NAME.w[t] + ': blue');
    assert.ok(w.some((p) => p.key === 'gold' && is(p, (h) => h.h >= 35 && h.h <= 55 && h.s >= 0.5)), NAME.w[t] + ': gold');
    assert.ok(b.some((p) => is(p, (h) => h.h >= 255 && h.h <= 300 && h.s >= 0.15 && h.l <= 0.4)), NAME.b[t] + ': dark purple');
    assert.ok(b.some((p) => p.key === 'bronze' && p.metal >= 0.5 && is(p, (h) => h.h >= 18 && h.h <= 42 && h.s >= 0.3 && h.l <= 0.55)), NAME.b[t] + ': bronze');
  }
  for (const ct of PEOPLE) {
    const skin = fig(SET, ct[0], ct[1]).find((p) => p.key === 'skin'), who = NAME[ct[0]][ct[1]];
    assert.ok(skin, who + ': has skin');
    const h = hsl(skin.color);
    assert.ok(h.h >= 12 && h.h <= 42 && h.s >= 0.2 && h.l >= 0.35 && h.l <= 0.8, who + ': a skin tone (' + skin.color + ')');
  }
});

// The cast table: what a player must see on each figure
test('the cast: Zeus raises a gold thunderbolt and has a beard; Hades has a dark beard, a dark crown and a two-pronged bident', () => {
  const zb = boxOf([part('w', 'k', 'bolt')]), zeus = boxOf(fig(SET, 'w', 'k')), eyeTop = boxOf([part('w', 'k', 'eye')]).max.y;
  assert.ok(Math.abs(hsl(part('w', 'k', 'bolt').color).h - 45) <= 12, 'Zeus: the thunderbolt is gold');
  assert.ok(zb.max.y >= eyeTop + 0.15 && zb.max.y >= zeus.max.y - 0.02, 'Zeus: the thunderbolt is raised above his head (' + zb.max.y.toFixed(2) + ')');
  assert.ok(boxOf([part('w', 'k', 'beard')]).max.y < eyeTop, 'Zeus: a beard below the eyes');
  assert.ok(hsl(part('b', 'k', 'beard').color).l <= 0.25, 'Hades: a dark beard');
  assert.ok(hsl(part('b', 'k', 'crown').color).l <= 0.35, 'Hades: a dark crown');
  const bid = part('b', 'k', 'bident'), bb = boxOf([bid]), top = [];
  each([bid], (x, y) => { if (y > bb.max.y - 0.06) top.push(x); });
  assert.ok(bb.max.y >= 1.0 && gap(top) >= 0.025, 'Hades: the bident has two prongs at the top (gap ' + gap(top).toFixed(3) + ')');
});

test('the cast: Athena and the Hoplite carry a crested helmet, a round shield and a spear; the Hoplite is not a Pandava or a vanara', () => {
  for (const t of ['q', 'p']) {
    const who = NAME.w[t], sh = boxOf([part('w', t, 'shield')]), w = sh.max.x - sh.min.x, h = sh.max.y - sh.min.y;
    assert.ok(Math.abs(w - h) <= 0.04 && w >= 0.25, who + ': a round shield (' + w.toFixed(2) + ' by ' + h.toFixed(2) + ')');
    const cr = boxOf([part('w', t, 'crest')]), hel = boxOf([part('w', t, 'helmet')]);
    assert.ok(cr.max.y > hel.max.y, who + ': the crest rises over the helmet');
    const sp = boxOf([part('w', t, 'spear')]);
    assert.ok(sp.max.y - sp.min.y >= 0.6, who + ': a long spear');
  }
  const keys = (s, c, t) => R.build(T, c, t, s).map((p) => p.key).join();
  const hop = keys(SET, 'w', 'p');
  for (const [s, c] of [['mahabharata', 'w'], ['mahabharata', 'b'], ['ramayana', 'w'], ['ramayana', 'b'], ['royal', 'w']]) assert.notEqual(hop, keys(s, c, 'p'), 'the Hoplite is built differently from the ' + s + ' ' + c + ' pawn');
  assert.ok(!fig(SET, 'w', 'p').some((p) => p.key === 'paint' || p.key === 'fur'), 'the Hoplite has no turban and no fur');
  const aSh = boxOf([part('w', 'q', 'shield')]), hSh = boxOf([part('w', 'p', 'shield')]);
  assert.ok((hSh.max.x + hSh.min.x) / 2 > -0.12 && (hSh.max.z + hSh.min.z) / 2 > 0.12, 'the Hoplite holds his shield in front of him, unlike the Pandava and Athena');
  assert.ok((aSh.max.x + aSh.min.x) / 2 < -0.15, 'Athena holds her shield at her side');
});

test('the cast: Medusa has green snakes for hair, a calm face, a human body in a dark robe and no snake tail', () => {
  const sn = part('b', 'q', 'snake'), h = hsl(sn.color), eyes = boxOf([part('b', 'q', 'eye')]);
  assert.ok(h.h >= 75 && h.h <= 160 && h.s >= 0.25, 'Medusa: green snakes (' + sn.color + ')');
  assert.ok(boxOf([sn]).min.y >= eyes.min.y - 0.12, 'Medusa: the snakes are her hair, on her head');
  assert.ok(sn.geo.attributes.position.count / 3 >= 8 * 100, 'Medusa: many snakes');
  assert.ok(hsl(part('b', 'q', 'robe').color).l <= 0.35, 'Medusa: a dark robe');
  const low = new Set(); each(fig(SET, 'b', 'q'), (x, y, z, p) => { if (y < 0.12) low.add(p.key); });
  assert.deepEqual([...low].filter((k) => !['robe', 'bronze', 'gold'].includes(k)), [], 'Medusa: only her robe reaches the ground, no snake tail');
  assert.ok(!fig(SET, 'b', 'q').some((p) => /tail/.test(p.key)), 'Medusa: no tail');
});

test('the cast: the Parthenon stands on steps with a row of columns under a triangular roof front; the Labyrinth has maze walls and a dark entrance', () => {
  const cols = part('w', 'r', 'column').geo.attributes.position.count / 3;
  assert.ok(cols >= 6 * CYL, 'Parthenon: at least six columns (' + (cols / CYL).toFixed(1) + ')');
  assert.ok(boxOf([part('w', 'r', 'step')]).min.y <= 0.01, 'Parthenon: on steps');
  const ped = boxOf([part('w', 'r', 'pediment')]), all3 = boxOf(fig(SET, 'w', 'r'));
  assert.ok(ped.max.y >= all3.max.y - 0.12 && ped.max.x - ped.min.x >= 0.4, 'Parthenon: a wide triangular roof front at the top');
  const hole = part('b', 'r', 'hole');
  assert.ok(hsl(hole.color).l <= 0.08, 'Labyrinth: a dark entrance');
  assert.ok(part('b', 'r', 'maze').geo.attributes.position.count / 3 >= 12 * 12, 'Labyrinth: maze walls');
  const lab = boxOf(fig(SET, 'b', 'r'));
  assert.ok(lab.max.x - lab.min.x >= 0.5, 'Labyrinth: squat and wide');
});

test('the cast: Apollo is young, with a green laurel wreath and a gold lyre; Cerberus is a dog with three heads', () => {
  assert.ok(!fig(SET, 'w', 'b').some((p) => p.key === 'beard'), 'Apollo: young, no beard');
  const wr = hsl(part('w', 'b', 'wreath').color);
  assert.ok(wr.h >= 75 && wr.h <= 150, 'Apollo: a green laurel wreath');
  const ly = part('w', 'b', 'gold'), lb = boxOf([part('w', 'b', 'string')]);
  assert.ok(ly && lb.max.z > 0.05, 'Apollo: a gold lyre with strings, held in front');
  const noses = part('b', 'b', 'nose').geo.attributes.position.count / 3 / SPH, eyes = part('b', 'b', 'eye').geo.attributes.position.count / 3 / SPH;
  assert.equal(noses, 3, 'Cerberus: three noses');
  assert.equal(eyes, 6, 'Cerberus: six eyes');
});

test('the cast: Pegasus is a white horse rearing with its wings raised; the Minotaur has a horned bull head and a double axe', () => {
  const horse = part('w', 'n', 'horse'), wing = boxOf([part('w', 'n', 'wing')]), body = boxOf([horse]);
  assert.ok(hsl(horse.color).l >= 0.86, 'Pegasus: a white horse');
  assert.ok(wing.max.y >= body.max.y - 0.05 && wing.max.y >= 0.95, 'Pegasus: the wings are raised (' + wing.max.y.toFixed(2) + ')');
  let ground = false, up = false; each([part('w', 'n', 'hoof')], (x, y) => { if (y < 0.05) ground = true; if (y > 0.3) up = true; });
  assert.ok(ground && up, 'Pegasus: rearing, hind hooves on the ground and front hooves raised');
  const horn = boxOf([part('b', 'n', 'horn')]), head = boxOf([part('b', 'n', 'fur')]);
  assert.ok(horn.max.y >= 0.95 && horn.max.x - horn.min.x >= 0.25, 'Minotaur: wide horns on top');
  assert.ok(head.max.y >= 0.85, 'Minotaur: a bull head');
  const axe = part('b', 'n', 'axe'), ab = boxOf([axe]), xs = [];
  each([axe], (x) => xs.push(x));
  assert.ok(gap(xs) >= 0.03 && ab.max.x - ab.min.x >= 0.18, 'Minotaur: a double axe, two blades either side of the haft (gap ' + gap(xs).toFixed(3) + ')');
  assert.ok(boxOf([part('b', 'n', 'skin')]).max.y <= 0.85, 'Minotaur: a man’s body under the bull head');
});

test('3D-D13: the Shade is a solid pale violet hooded ghost with a wispy base and no feet', () => {
  const g = part('b', 'p', 'ghost'), h = hsl(g.color), gb = boxOf([g]);
  assert.ok(h.h >= 255 && h.h <= 300 && h.l >= 0.6 && h.s >= 0.25, 'Shade: pale violet (' + g.color + ')');
  assert.ok(!fig(SET, 'b', 'p').some((p) => 'opacity' in p || 'transparent' in p), 'Shade: solid, not see-through');
  assert.ok(gb.min.y <= 0.02, 'Shade: the ghost reaches down to the base');
  assert.ok(!fig(SET, 'b', 'p').some((p) => /skin|foot|leg/.test(p.key)), 'Shade: no feet');
  assert.ok(part('b', 'p', 'wisp').geo.attributes.position.count / 3 >= 3 * 100, 'Shade: wisps at the base');
  assert.ok(boxOf([part('b', 'p', 'shadow')]).max.y >= 0.75, 'Shade: a hood with a dark inside round the face');
});

// The board's material cache key (src/js/board3d.js) leaves out metalness: a part key, colour and roughness must not
// stand for two materials that differ only in metalness, or one figure would show the other's material.
test('no Greek part shares a material cache key with another part that differs only in metalness', () => {
  const seen = {};
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', SET]) for (const c of ['w', 'b']) for (const t of ROLES)
    for (const p of R.build(T, c, t, s)) {
      const k = p.key + p.color + p.rough;
      if (seen[k] !== undefined) assert.equal(p.metal, seen[k].metal, s + c + t + ' ' + p.key + ' vs ' + seen[k].who);
      else seen[k] = { metal: p.metal, who: s + c + t };
    }
});

// Criterion 3
test('triangle budget: the heaviest figure and the whole set stay within Ramayana plus 20%', () => {
  const m = {}, r = {};
  for (const c of ['w', 'b']) for (const t of ROLES) { m[c + t] = tris(fig(SET, c, t)); r[c + t] = tris(fig('ramayana', c, t)); }
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), maxR = Math.max(...Object.values(r)), maxG = Math.max(...Object.values(m));
  assert.equal(maxR, r.bk, 'Ravana is the heaviest Ramayana figure');
  assert.equal(maxR, 53052, 'Ravana as at the base');
  assert.ok(maxG <= 63662, 'heaviest Greek Myths figure ' + maxG + ' vs Ravana + 20% (63,662)');
  assert.ok(sum(m) <= 169109, 'Greek Myths set ' + sum(m) + ' vs the Ramayana set + 20% (169,109)');
  console.log('# triangles: ' + Object.entries(m).map(([k, v]) => NAME[k[0]][k[1]] + ' ' + v).join(', ') + '; Greek Myths total ' + sum(m) + ', heaviest ' + maxG + '; Ramayana total ' + sum(r) + ', Ravana ' + maxR);
});

test('the figures are the same every time they are built', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const a = fig(SET, c, t), b = R.build(T, c, t, SET);
    assert.deepEqual(b.map((p) => p.key + p.color + p.geo.attributes.position.count), a.map((p) => p.key + p.color + p.geo.attributes.position.count), NAME[c][t]);
  }
});

// Criterion 5 (also covers Mahabharata and Panchatantra)
test('Ramayana, Royal Ivory, Mahabharata and Panchatantra build exactly what they built before', () => {
  for (const set of ['ramayana', 'royal', 'mahabharata', 'panchatantra']) for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = R.build(T, c, t, set), want = BASE[set + c + t];
    assert.deepEqual([parts.map((p) => p.key).join(','), tris(parts), +boxOf(parts).max.y.toFixed(3)], want, set + c + t);
  }
  assert.ok(R.build(T, 'w', 'k', 'classic') === null, 'no figure for a set without one'); // Classic: it will never get figures (Norse and Egypt have them since N3D and E3D)
});

// Criterion 6 (3D-D15)
test('the Greek Myths note, letter for letter, and the names unchanged', () => {
  const c2 = {}; c2.window = c2; vm.createContext(c2);
  for (const f of ['avatar', 'themes']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js', f + '.js'), 'utf8'), c2);
  const S = vm.runInContext('Avatar.SETS', c2);
  assert.equal(S.greek.note, 'Olympians against the underworld and its monsters. Full 3D characters in 3D view.');
  assert.ok(!/[—–]/.test(S.greek.note), 'no em dash');
  for (const c of ['w', 'b']) for (const t of ROLES) assert.equal(S.greek[c][t][1], NAME[c][t], 'names unchanged: ' + c + t);
  assert.equal(S.greek.name, 'Greek Myths');
  assert.equal(S.mahabharata.note, 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.', 'the Mahabharata note as before');
  assert.equal(S.panchatantra.note, 'Forest friends against river rascals. Full 3D characters in 3D view.', 'the Panchatantra note as before');
});

// Criterion 7, and the file is shipped
test('the figures load with the app, from code only: no model files, no network, no new dependencies', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/greek3d.js'), 'utf8');
  assert.ok(!/https?:|fetch\(|XMLHttpRequest|Loader|\.glb|\.gltf|import\(|require\(/.test(src), 'no requests or model loaders');
  assert.ok(!/[—–]/.test(src), 'no em or en dashes');
  assert.equal(fs.readFileSync(path.join(WWW, 'js/greek3d.js'), 'utf8'), src, 'www/js/greek3d.js is built from src/');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'), at = (f) => html.indexOf('<script src="js/' + f + '.js"></script>');
  assert.ok(at('panchatantra3d') > at('mahabharata3d') && at('greek3d') > at('panchatantra3d'), 'index.html loads greek3d.js after panchatantra3d.js');
  assert.match(fs.readFileSync(path.join(__dirname, '../scripts/build.sh'), 'utf8'), /ramayana3d mahabharata3d panchatantra3d greek3d /, 'build.sh lists it right after panchatantra3d');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies)).sort(), ['@capacitor-community/admob', '@capacitor-community/in-app-review', '@capacitor-community/text-to-speech' /* RS1 (RS-D15): Rani reads aloud */, '@capacitor/android', '@capacitor/app', '@capacitor/assets',
    '@capacitor/cli', '@capacitor/core', '@capacitor/local-notifications', '@capacitor/push-notifications', '@capacitor/share'], 'no new dependencies (the list at 0807e74)');
});
