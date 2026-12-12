// Unit tests for slice N3D: Norse Sagas 3D character figures (docs/specs/character-sets-3d.product.md, 3D-D18 to 3D-D23).
// Run: sh scripts/build.sh && node --test tests/n3d.test.js
// The figures are built here from the shipped files (www/vendor/three.min.js, www/js/ramayana3d.js, www/js/mahabharata3d.js,
// www/js/panchatantra3d.js, www/js/greek3d.js, www/js/norse3d.js) in a plain VM, with no browser: the geometry is measured, not drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '../www');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'vendor/three.min.js'), 'utf8'), ctx);
for (const f of ['ramayana3d', 'mahabharata3d', 'panchatantra3d', 'greek3d']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js/' + f + '.js'), 'utf8'), ctx);
let missing = null; // before the slice there is no norse3d.js: every Norse Sagas test then fails on its own
try { vm.runInContext(fs.readFileSync(path.join(WWW, 'js/norse3d.js'), 'utf8'), ctx); } catch (e) { missing = e; }
const R = vm.runInContext('Rama3D', ctx), T = vm.runInContext('THREE', ctx);

const SET = 'norse';
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NAME = { w: { k: 'Odin', q: 'Freyja', r: 'Longship', b: 'Thor', n: 'Sleipnir', p: 'Viking' },
  b: { k: 'Surtr', q: 'Hel', r: 'Utgard', b: 'Loki', n: 'Fenrir', p: 'Frost giant' } };
// the figure scale on the board per role (FIG_SCALE in src/js/board3d.js)
const FIG_SCALE = { k: 0.86, q: 0.84, r: 0.8, b: 0.8, n: 0.82, p: 0.7 };
// the people among the cast with ordinary skin tones (3D-D18); Surtr, Hel and the frost giant have their own (checked below)
const PEOPLE = ['wk', 'wq', 'wb', 'wp', 'bb'];

// What the base commit (7ce389b) built for Ramayana, Royal Ivory, Mahabharata, Panchatantra and Greek Myths: part keys in
// order, triangles and height. Criterion 5: the other figure sets must build exactly the same.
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
  panchatantrabp: ['trim,pink,fur,furL,grain,nose,eye,white', 5606, 0.967],
  greekwk: ['robe,blue,gold,skin,hair,eye,white,lip,beard,bolt', 20100, 1.304],
  greekwq: ['robe,blue,gold,skin,hair,eye,white,lip,helmet,crest,spear,shield', 11660, 1.354],
  greekwr: ['step,cella,door,column,marble,blue,gold,roof,pediment', 2218, 1.06],
  greekwb: ['robe,gold,skin,blue,hair,eye,white,lip,wreath,string', 20228, 1.031],
  greekwn: ['horse,hoof,eye,mane,rein,gold,wing,wingL', 14128, 1.024],
  greekwp: ['tunic,skin,gold,sandal,hair,eye,white,lip,helmet,crest,spear,shield,blue', 11716, 1.141],
  greekbk: ['cloak,robe,bronze,skin,hair,eye,white,lip,beard,crown,gem,bident', 15918, 1.408],
  greekbq: ['robe,bronze,skin,robe2,eye,white,hair,lip,snake', 11734, 1.081],
  greekbr: ['block,block2,maze,bronze,hole', 4352, 1.031],
  greekbb: ['fur,furL,bronze,nose,eye,mouth,teeth', 8912, 0.967],
  greekbn: ['kilt,skin,bronze,fur,muzzle,nostril,eye,horn,wood,axe', 7584, 1.122],
  greekbp: ['ghost,wisp,shadow,eye,bronze', 4426, 1.041]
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
const center = (b) => [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2];
// the kit's shapes, in triangles: a cylinder (K.cyl: 12 sides), a sphere (K.sph: 14 by 10)
const CYL = new T.CylinderGeometry(1, 1, 1, 12).toNonIndexed().attributes.position.count / 3;
const SPH = new T.SphereGeometry(1, 14, 10).toNonIndexed().attributes.position.count / 3;
// the pieces of a part that is made of n-triangle shapes one after another (merge keeps the order): their boxes
function pieces(p, n) {
  const a = p.geo.attributes.position.array, out = [];
  for (let i = 0; i < a.length; i += n * 9) { const b = new T.Box3(); for (let j = i; j < i + n * 9 && j < a.length; j += 3) b.expandByPoint(new T.Vector3(a[j], a[j + 1], a[j + 2])); out.push(b); }
  return out;
}
// the widest gap between neighbouring values: two clusters (two braids, two eyes) leave a clear gap
function gap(vals) { const s = vals.slice().sort((a, b) => a - b); let g = 0; for (let i = 1; i < s.length; i++) g = Math.max(g, s[i] - s[i - 1]); return g; }
const all = {};
// A figure, built once. Only for a set that says it has figures.
const fig = (set, c, t) => { assert.ok(!missing && R.has(set), set + ' has 3D figures' + (missing ? ' (' + missing.code + ')' : '')); return all[set + c + t] || (all[set + c + t] = R.build(T, c, t, set)); };
const part = (c, t, key) => { const p = fig(SET, c, t).find((q) => q.key === key); assert.ok(p, NAME[c][t] + ': has a ' + key); return p; };
const has = (c, t, key) => fig(SET, c, t).some((q) => q.key === key);
const height = (c, t) => boxOf(fig(SET, c, t)).max.y;
const is = (p, f) => f(hsl(p.color), p);
const STEEL = (h) => h.h >= 195 && h.h <= 225 && h.s >= 0.12 && h.s <= 0.5 && h.l >= 0.3 && h.l <= 0.7;
const GREY = (h) => h.s <= 0.12 && h.l >= 0.3 && h.l <= 0.85;
const ICY = (h) => h.h >= 185 && h.h <= 210 && h.s >= 0.35 && h.l >= 0.25 && h.l <= 0.9;
const FIRE = (h) => h.h >= 15 && h.h <= 40 && h.s >= 0.8 && h.l >= 0.45;

// Criterion 1
test('Norse Sagas has 3D figures, and the sets that had them still do', () => {
  assert.equal(R.has('norse'), true);
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek']) assert.equal(R.has(s), true, s);
  for (const s of ['classic', undefined]) assert.equal(R.has(s), false, String(s)); // not Egypt, Chola, Wizard, Dragon or Heroes: they have figures since E3D, C3D, W3D, D3D and H3D
});

test('all 12 Norse Sagas colour and role pairs build a figure, every part with real geometry and a colour', () => {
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

// Criterion 2: about 1 unit tall; the Longship and Utgard may be lower and wider, but no lower than the pawns
test('each figure stands about 1 unit tall on the ground and fits the pedestal; the Longship and Utgard are no lower than the pawns', () => {
  const pawnTop = Math.max(height('w', 'p') * FIG_SCALE.p, height('b', 'p') * FIG_SCALE.p); // on the board
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = fig(SET, c, t), b = boxOf(parts), who = NAME[c][t];
    if (t === 'r') assert.ok(b.max.y * FIG_SCALE[t] >= pawnTop && b.max.y <= 1.6, who + ': ' + (b.max.y * FIG_SCALE[t]).toFixed(3) + ' on the board, the pawns ' + pawnTop.toFixed(3));
    else assert.ok(b.max.y >= 0.95 && b.max.y <= 1.6, who + ': height ' + b.max.y.toFixed(3));
    assert.ok(b.min.y >= -0.04 && b.min.y <= 0.03, who + ': stands on the ground (lowest point ' + b.min.y.toFixed(3) + ')');
    assert.ok(b.min.x >= -0.72 && b.max.x <= 0.72, who + ': width ' + b.min.x.toFixed(2) + ' to ' + b.max.x.toFixed(2));
    assert.ok(b.min.z >= -0.5 && b.max.z <= 0.5, who + ': depth ' + b.min.z.toFixed(2) + ' to ' + b.max.z.toFixed(2));
    // what touches the ground stays on the pedestal (radius 0.3 for a 0.8 scale figure is 0.375 in figure units)
    let far = 0; each(parts, (x, y, z) => { if (y < 0.05) far = Math.max(far, Math.hypot(x, z)); });
    assert.ok(far <= 0.45, who + ': feet, hooves, robes, keel and walls on the pedestal (' + far.toFixed(3) + ')');
  }
});

test('each figure faces the player (+z): the eyes are on the front, the Longship’s dragon head and Utgard’s gate too', () => {
  const FRONT = { wr: 'dragon', br: 'hole' };
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const who = NAME[c][t], key = FRONT[c + t] || 'eye', p = part(c, t, key);
    let z = 0, n = 0; each([p], (x, y, zz) => { z += zz; n++; });
    assert.ok(z / n > 0.02, who + ': the ' + key + ' is on the front (' + (z / n).toFixed(3) + ')');
  }
});

// Criterion 2
test('white and black of the same role are clearly different: another character, lighter against darker', () => {
  const NOT_MAIN = new Set(['gold', 'iron', 'gem', 'eye', 'white', 'lip', 'hair', 'hair2', 'beard', 'hole', 'horn', 'snake', 'crack', 'flame', 'glow', 'teeth', 'chain', 'patch', 'raven', 'braid', 'necklace', 'skin', 'skin2', 'icetip']);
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

// 3D-D18: painted statues; Asgard in steel blue, grey and gold; the giants' side in icy blue, fire orange for Surtr; skin tones
test('3D-D18: Asgard wears steel blue, grey and gold; the giants’ side icy blue, Surtr fire orange; the people have skin tones', () => {
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t);
    assert.ok(w.some((p) => is(p, STEEL)), NAME.w[t] + ': steel blue');
    assert.ok(w.some((p) => !['eye', 'white'].includes(p.key) && is(p, GREY)), NAME.w[t] + ': grey');
    assert.ok(w.some((p) => p.key === 'gold' && p.metal >= 0.5 && is(p, (h) => h.h >= 33 && h.h <= 50 && h.s >= 0.45)), NAME.w[t] + ': gold');
    assert.ok(!w.some((p) => is(p, ICY) && hsl(p.color).s >= 0.6), NAME.w[t] + ': no bright icy blue on the Asgard side');
    if (t === 'k') {
      assert.ok(b.some((p) => is(p, FIRE)), 'Surtr: fire orange');
      assert.ok(!b.some((p) => is(p, ICY)), 'Surtr: no icy blue, he is the fire giant');
    } else assert.ok(b.some((p) => is(p, ICY)), NAME.b[t] + ': icy blue');
    assert.ok(!b.some((p) => p.key === 'gold'), NAME.b[t] + ': no Asgard gold on the giants’ side');
  }
  for (const ct of PEOPLE) {
    const skin = fig(SET, ct[0], ct[1]).find((p) => p.key === 'skin'), who = NAME[ct[0]][ct[1]];
    assert.ok(skin, who + ': has skin');
    const h = hsl(skin.color);
    assert.ok(h.h >= 12 && h.h <= 42 && h.s >= 0.2 && h.l >= 0.35 && h.l <= 0.8, who + ': a skin tone (' + skin.color + ')');
  }
});

// 3D-D19: no horned helmets on the Asgard side; horns only on the giants' side
test('3D-D19: no horns on the Asgard side; Thor’s helmet has wings, the Viking’s a nose guard; the frost giant’s helmet has horns', () => {
  for (const t of ROLES) assert.ok(!fig(SET, 'w', t).some((p) => /horn/.test(p.key)), NAME.w[t] + ': no horns');
  const thorHelm = boxOf([part('w', 'b', 'helmet')]), wing = part('w', 'b', 'wing'), wb = boxOf([wing]), xs = [];
  each([wing], (x) => xs.push(x));
  assert.ok(wb.min.y >= thorHelm.min.y - 0.02 && wb.max.y > thorHelm.max.y, 'Thor: the wings rise from the helmet');
  assert.ok(gap(xs) >= 0.15 && wb.max.x - wb.min.x >= thorHelm.max.x - thorHelm.min.x, 'Thor: a wing on each side of the helmet (gap ' + gap(xs).toFixed(3) + ')');
  const vEye = boxOf([part('w', 'p', 'eye')]), ng = boxOf([part('w', 'p', 'noseguard')]), vHelm = boxOf([part('w', 'p', 'helmet')]);
  assert.ok(Math.abs(center(ng)[0]) <= 0.01 && ng.max.z >= vEye.max.z && ng.min.y <= vEye.min.y && ng.max.y >= vHelm.min.y, 'Viking: a nose guard down the middle of the face, from the helmet');
  assert.ok(vHelm.max.y - vHelm.min.y <= 0.2, 'Viking: a round iron helmet, no crest or wings');
  assert.ok(!has('w', 'p', 'crest') && !has('w', 'p', 'wing'), 'Viking: no crest, no wings');
  const gHelm = boxOf([part('b', 'p', 'helmet')]), horn = part('b', 'p', 'horn'), hb = boxOf([horn]), hx = [];
  each([horn], (x) => hx.push(x));
  assert.ok(hb.max.y > gHelm.max.y && gap(hx) >= 0.1, 'Frost giant: two horns rising from his helmet');
  assert.ok(!fig(SET, 'b', 'b').some((p) => /horn|helmet/.test(p.key)), 'Loki: no horned helmet');
});

// The cast table: what a player must see on each figure
test('the cast: Odin has a grey beard, an eye patch over one eye, a cloak, the spear Gungnir and a raven on his shoulder', () => {
  const beard = part('w', 'k', 'beard'), eye = part('w', 'k', 'eye'), eb = boxOf([eye]), patch = boxOf([part('w', 'k', 'patch')]);
  assert.ok(is(beard, (h) => h.s <= 0.15 && h.l >= 0.5) && boxOf([beard]).max.y < eb.max.y, 'Odin: a grey beard below the eyes');
  const eyes = pieces(eye, SPH).map(center), px = center(patch)[0];
  assert.equal(eyes.length, 2, 'Odin: two eyes in the face');
  const hid = eyes.filter((e) => Math.abs(e[0] - px) <= 0.03 && patch.max.z >= e[2] + 0.005 && patch.min.y <= e[1] && patch.max.y >= e[1]);
  assert.equal(hid.length, 1, 'Odin: the patch covers one eye, not both (patch at x ' + px.toFixed(3) + ')');
  assert.ok(hsl(part('w', 'k', 'patch').color).l <= 0.2, 'Odin: a dark eye patch');
  const cloak = boxOf([part('w', 'k', 'cloak')]);
  assert.ok(center(cloak)[2] < 0 && cloak.min.y <= 0.3, 'Odin: a long cloak behind him');
  const sp = boxOf([part('w', 'k', 'spear')]), tip = boxOf([part('w', 'k', 'gold')]);
  assert.ok(sp.max.y - sp.min.y >= 0.9 && tip.max.y >= sp.max.y, 'Odin: the long spear Gungnir with a gold tip');
  const rv = part('w', 'k', 'raven'), rb = boxOf([rv]), head = boxOf([part('w', 'k', 'skin')]);
  assert.ok(hsl(rv.color).l <= 0.2, 'Odin: a black raven');
  assert.ok(Math.abs(center(rb)[0]) >= 0.12 && rb.min.y >= 0.55 && rb.max.y <= head.max.y + 0.05, 'Odin: the raven sits on his shoulder (' + center(rb).map((v) => v.toFixed(2)) + ')');
  assert.ok(Math.sign(center(rb)[0]) !== Math.sign(center(sp)[0]), 'Odin: the raven on one shoulder, the spear in the other hand');
});

test('the cast: Freyja has long fair braids, a gold necklace and a cloak', () => {
  const br = part('w', 'q', 'braid'), bb = boxOf([br]), xs = [], eyeY = boxOf([part('w', 'q', 'eye')]).min.y;
  assert.ok(is(br, (h) => h.h >= 30 && h.h <= 55 && h.s >= 0.4 && h.l >= 0.55), 'Freyja: fair braids (' + br.color + ')');
  each([br], (x, y) => { if (y < 0.65) xs.push(x); });
  assert.ok(bb.min.y <= 0.5 && bb.max.y >= eyeY, 'Freyja: long braids, from her head to below her chest (' + bb.min.y.toFixed(2) + ')');
  assert.ok(xs.length && gap(xs) >= 0.12, 'Freyja: two braids, one on each side');
  const nk = part('w', 'q', 'necklace'), nb = boxOf([nk]);
  assert.ok(is(nk, (h) => h.h >= 33 && h.h <= 50 && h.s >= 0.45) && nk.metal >= 0.5, 'Freyja: a gold necklace');
  assert.ok(nb.min.y >= 0.5 && nb.max.y <= 0.75 && nb.max.z >= 0.1, 'Freyja: the necklace round her neck, on the front');
  const cloak = boxOf([part('w', 'q', 'cloak')]);
  assert.ok(center(cloak)[2] < 0 && cloak.min.y <= 0.3, 'Freyja: a long cloak behind her');
});

test('the cast: the Longship has a dragon-head prow, round shields along its side and a striped square sail', () => {
  const ship = boxOf(fig(SET, 'w', 'r')), dr = boxOf([part('w', 'r', 'dragon')]), hull = boxOf([part('w', 'r', 'hull')]);
  assert.ok(dr.max.y >= hull.max.y + 0.2 && Math.abs(center(dr)[0]) >= 0.25, 'Longship: the dragon head rises at one end of the hull');
  assert.ok(part('w', 'r', 'dragon').geo.attributes.position.count / 3 >= 600, 'Longship: a carved head, not a stick');
  assert.ok(hull.max.x - hull.min.x >= 0.6 && hull.max.y <= 0.35, 'Longship: a long low hull');
  const shields = ['shield', 'shield2'].flatMap((k) => pieces(part('w', 'r', k), CYL));
  assert.ok(shields.length >= 8, 'Longship: round shields along the sides (' + shields.length + ')');
  for (const s of shields) { const w = Math.max(s.max.x - s.min.x, s.max.z - s.min.z), h = s.max.y - s.min.y; assert.ok(Math.abs(w - h) <= 0.03, 'Longship: each shield round'); assert.ok(s.max.y >= hull.max.y - 0.08 && s.min.y <= hull.max.y + 0.05, 'Longship: each shield on the side rail'); }
  const sail = boxOf([part('w', 'r', 'sail')]), st = part('w', 'r', 'stripe'), stb = pieces(st, 12);
  const sw = Math.hypot(sail.max.x - sail.min.x, sail.max.z - sail.min.z), sh = sail.max.y - sail.min.y;
  assert.ok(sw >= 0.35 && Math.abs(sw - sh) / sh <= 0.3, 'Longship: a square sail (' + sw.toFixed(2) + ' by ' + sh.toFixed(2) + ')');
  assert.ok(stb.length >= 3 && stb.every((b) => b.min.y >= sail.min.y - 0.01 && b.max.y <= sail.max.y + 0.01), 'Longship: stripes on the sail (' + stb.length + ')');
  assert.ok(is(st, STEEL) && hsl(part('w', 'r', 'sail').color).l >= 0.85, 'Longship: steel blue stripes on a white sail');
  assert.ok(ship.max.y >= 0.95, 'Longship: the mast and sail stand above the hull');
});

test('the cast: Utgard is an ice fortress with pointed icy towers and a dark gate', () => {
  const ice = part('b', 'r', 'icetip'), wall = boxOf([part('b', 'r', 'wall')]), tips = [];
  const tb = pieces(ice, new T.ConeGeometry(1, 1, 6).toNonIndexed().attributes.position.count / 3);
  for (const b of tb) if (b.max.y > wall.max.y + 0.1) tips.push(b);
  assert.ok(tips.length >= 4, 'Utgard: at least four pointed towers above the walls (' + tips.length + ')');
  assert.ok(is(ice, (h) => ICY(h) && h.l >= 0.7), 'Utgard: pale ice on the tower points');
  assert.ok(is(part('b', 'r', 'wall'), ICY), 'Utgard: icy blue walls');
  assert.ok(hsl(part('b', 'r', 'hole').color).l <= 0.1, 'Utgard: a dark gate');
  const all3 = boxOf(fig(SET, 'b', 'r'));
  assert.ok(all3.max.x - all3.min.x >= 0.5, 'Utgard: wide');
});

test('the cast: Thor has a red beard, a winged helmet and his hammer raised; Loki is slim with a sly smile, a cloak and a snake round his shoulders', () => {
  assert.ok(is(part('w', 'b', 'beard'), (h) => (h.h <= 25 || h.h >= 345) && h.s >= 0.45 && h.l >= 0.3 && h.l <= 0.6), 'Thor: a red beard');
  const ham = boxOf([part('w', 'b', 'hammer')]), eyeTop = boxOf([part('w', 'b', 'eye')]).max.y;
  assert.ok(ham.max.y >= eyeTop + 0.2 && ham.max.y >= height('w', 'b') - 0.02, 'Thor: the hammer raised above his head (' + ham.max.y.toFixed(2) + ')');
  assert.ok(ham.max.x - ham.min.x >= 0.1 || ham.max.z - ham.min.z >= 0.1, 'Thor: a hammer head, not a stick');
  const lipL = boxOf([part('b', 'b', 'lip')]);
  assert.ok(Math.abs(center(lipL)[0]) >= 0.004, 'Loki: a sly, crooked smile');
  const chest = (c) => { let w = 0; each([part(c, 'b', 'tunic')], (x, y) => { if (y > 0.45 && y < 0.6) w = Math.max(w, Math.abs(x)); }); return w; };
  assert.ok(chest('b') <= chest('w') - 0.02, 'Loki: slim, narrower than Thor (' + chest('b').toFixed(3) + ' vs ' + chest('w').toFixed(3) + ')');
  const cloak = boxOf([part('b', 'b', 'cloak')]);
  assert.ok(center(cloak)[2] < 0 && cloak.min.y <= 0.3, 'Loki: a long cloak behind him');
  const sn = part('b', 'b', 'snake'), sb = boxOf([sn]);
  assert.ok(sb.min.y >= 0.45 && sb.max.y <= 0.85 && sb.max.x - sb.min.x >= 0.3 && sb.min.z < -0.03 && sb.max.z > 0.05, 'Loki: the snake round his shoulders, behind his neck and over the front');
  assert.ok(is(sn, (h) => h.h >= 75 && h.h <= 160 && h.s >= 0.25), 'Loki: a green snake');
});

test('the cast: Sleipnir is a grey horse with eight legs, standing, all eight seen from the player’s side; Fenrir is a seated wolf with a broken chain', () => {
  const horse = part('w', 'n', 'horse');
  assert.ok(is(horse, GREY), 'Sleipnir: a grey horse');
  const hv = pieces(part('w', 'n', 'hoof'), CYL);
  assert.equal(hv.length, 8, 'Sleipnir: eight hooves');
  assert.ok(hv.every((b) => b.min.y <= 0.02), 'Sleipnir: standing, all eight hooves on the ground');
  const xs = hv.map((b) => center(b)[0]).sort((a, b) => a - b), gaps = xs.slice(1).map((x, i) => x - xs[i]);
  assert.ok(Math.min(...gaps) >= 0.04, 'Sleipnir: all eight legs apart from the front (smallest gap ' + Math.min(...gaps).toFixed(3) + ': ' + xs.map((x) => x.toFixed(2)) + ')');
  const fen = boxOf(fig(SET, 'b', 'n')), fur = part('b', 'n', 'fur');
  assert.ok(hsl(fur.color).l <= 0.35, 'Fenrir: a dark wolf');
  assert.ok(fen.max.y >= 0.95, 'Fenrir: seated upright, as tall as the others');
  assert.ok(boxOf([part('b', 'n', 'teeth')]).max.z >= 0.15, 'Fenrir: fangs at the front');
  const col = boxOf([part('b', 'n', 'collar')]), ch = boxOf([part('b', 'n', 'chain')]);
  assert.ok(col.min.y >= 0.5, 'Fenrir: a collar round the neck');
  assert.ok(ch.max.y >= col.min.y - 0.02 && ch.min.y <= col.min.y - 0.1, 'Fenrir: the chain hangs from the collar');
  assert.ok(ch.min.y >= 0.12, 'Fenrir: the chain ends in mid-air: broken, not tied down');
  assert.ok(is(part('b', 'n', 'eye'), ICY), 'Fenrir: icy blue eyes');
});

test('3D-D20: Hel is half pale, half dark blue-grey, face and robe, with a calm face and no bones', () => {
  const half = (key) => center(boxOf([part('b', 'q', key)]))[0];
  assert.ok(Math.sign(half('skin')) === -Math.sign(half('skin2')) && Math.abs(half('skin') - half('skin2')) >= 0.08, 'Hel: the face in two halves');
  assert.ok(Math.sign(half('robe')) === -Math.sign(half('robe2')) && Math.abs(half('robe') - half('robe2')) >= 0.12, 'Hel: the robe in two halves');
  assert.equal(Math.sign(half('skin')), Math.sign(half('robe')), 'Hel: the pale face half above the pale robe half');
  for (const k of ['skin', 'robe']) assert.ok(hsl(part('b', 'q', k).color).l >= 0.7, 'Hel: the ' + k + ' half is pale');
  const DARK = (h) => h.h >= 195 && h.h <= 230 && h.s >= 0.08 && h.s <= 0.4 && h.l >= 0.18 && h.l <= 0.45;
  for (const k of ['skin2', 'robe2']) assert.ok(is(part('b', 'q', k), DARK), 'Hel: the ' + k + ' half is dark blue-grey (' + part('b', 'q', k).color + ')');
  assert.ok(!fig(SET, 'b', 'q').some((p) => /bone|skull|teeth|rib/.test(p.key)), 'Hel: no bones');
  const brows = boxOf([part('b', 'q', 'brow')]), eyes = boxOf([part('b', 'q', 'eye')]);
  assert.ok(brows.min.y > eyes.max.y - 0.005 && brows.max.y - brows.min.y <= 0.02, 'Hel: level brows above the eyes, a calm face');
});

test('the cast: Surtr is a fire giant with dark skin, glowing orange cracks and a flaming sword', () => {
  const skin = part('b', 'k', 'skin');
  assert.ok(hsl(skin.color).l <= 0.25, 'Surtr: dark skin (' + skin.color + ')');
  const cr = part('b', 'k', 'crack'), cb = boxOf([cr]);
  assert.ok(is(cr, FIRE) && cr.rough <= 0.4, 'Surtr: glowing orange cracks');
  assert.ok(cb.min.y <= 0.4 && cb.max.y >= 0.85, 'Surtr: cracks on his body and face');
  const bl = boxOf([part('b', 'k', 'blade')]), fl = part('b', 'k', 'flame'), eyeTop = boxOf([part('b', 'k', 'eye')]).max.y;
  assert.ok(bl.max.y >= eyeTop + 0.15 && bl.max.y - bl.min.y >= 0.35, 'Surtr: a long sword held up');
  assert.ok(is(fl, FIRE) && boxOf([fl]).max.y >= bl.max.y - 0.05, 'Surtr: flames along the sword');
  assert.ok(boxOf(fig(SET, 'b', 'k')).max.x - boxOf(fig(SET, 'b', 'k')).min.x >= 0.5, 'Surtr: a giant, broad');
});

test('the cast: the Viking has a round iron helmet, a round shield and an axe, and does not look like the Hoplite or the Indian pawns', () => {
  const sh = boxOf([part('w', 'p', 'shield')]), w = sh.max.x - sh.min.x, h = sh.max.y - sh.min.y;
  assert.ok(Math.abs(w - h) <= 0.04 && w >= 0.25, 'Viking: a round shield (' + w.toFixed(2) + ' by ' + h.toFixed(2) + ')');
  assert.ok(center(sh)[0] <= -0.15, 'Viking: the shield on his arm at his side, not held in front like the Hoplite’s');
  const ax = part('w', 'p', 'axe'), ab = boxOf([ax]), haft = boxOf([part('w', 'p', 'wood')]);
  assert.ok(ab.max.y - ab.min.y >= 0.08 && ab.max.y >= haft.max.y - 0.08, 'Viking: an axe head at the top of the haft');
  assert.ok(haft.max.y - haft.min.y >= 0.3, 'Viking: an axe haft');
  assert.ok(is(part('w', 'p', 'helmet'), GREY) && part('w', 'p', 'helmet').metal >= 0.5, 'Viking: an iron helmet');
  assert.ok(has('w', 'p', 'trousers') && !has('w', 'p', 'spear'), 'Viking: trousers, and no spear');
  const keys = (s, c, t) => R.build(T, c, t, s).map((p) => p.key).join();
  const vik = keys(SET, 'w', 'p');
  for (const [s, c] of [['greek', 'w'], ['greek', 'b'], ['mahabharata', 'w'], ['mahabharata', 'b'], ['ramayana', 'w'], ['ramayana', 'b'], ['royal', 'w']]) assert.notEqual(vik, keys(s, c, 'p'), 'the Viking is built differently from the ' + s + ' ' + c + ' pawn');
});

test('the cast: the frost giant has icy blue skin, a horned helmet and an ice club', () => {
  const skin = part('b', 'p', 'skin');
  assert.ok(is(skin, ICY), 'Frost giant: icy blue skin (' + skin.color + ')');
  const ice = part('b', 'p', 'ice'), ib = boxOf([ice]);
  assert.ok(is(ice, (h) => ICY(h) && h.l >= 0.7), 'Frost giant: a pale ice club');
  assert.ok(Math.max(ib.max.y - ib.min.y, ib.max.x - ib.min.x) >= 0.35, 'Frost giant: a big club');
  assert.ok(is(part('b', 'p', 'horn'), (h) => h.l >= 0.7), 'Frost giant: pale horns');
});

// The board's material cache key (src/js/board3d.js) leaves out metalness: a part key, colour and roughness must not
// stand for two materials that differ only in metalness, or one figure would show the other's material.
test('no part in any figure set shares a material cache key with another part that differs only in metalness', () => {
  const seen = {};
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', SET]) for (const c of ['w', 'b']) for (const t of ROLES)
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
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), maxR = Math.max(...Object.values(r)), maxN = Math.max(...Object.values(m));
  assert.equal(maxR, r.bk, 'Ravana is the heaviest Ramayana figure');
  assert.equal(maxR, 53052, 'Ravana as at the base');
  assert.ok(maxN <= 63662, 'heaviest Norse Sagas figure ' + maxN + ' vs Ravana + 20% (63,662)');
  assert.ok(sum(m) <= 169109, 'Norse Sagas set ' + sum(m) + ' vs the Ramayana set + 20% (169,109)');
  console.log('# triangles: ' + Object.entries(m).map(([k, v]) => NAME[k[0]][k[1]] + ' ' + v).join(', ') + '; Norse Sagas total ' + sum(m) + ', heaviest ' + maxN + '; Ramayana total ' + sum(r) + ', Ravana ' + maxR);
});

test('the figures are the same every time they are built', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const a = fig(SET, c, t), b = R.build(T, c, t, SET);
    assert.deepEqual(b.map((p) => p.key + p.color + p.geo.attributes.position.count), a.map((p) => p.key + p.color + p.geo.attributes.position.count), NAME[c][t]);
  }
});

// Criterion 5 (also covers Mahabharata, Panchatantra and Greek Myths)
test('Ramayana, Royal Ivory, Mahabharata, Panchatantra and Greek Myths build exactly what they built before', () => {
  for (const set of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek']) for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = R.build(T, c, t, set), want = BASE[set + c + t];
    assert.deepEqual([parts.map((p) => p.key).join(','), tris(parts), +boxOf(parts).max.y.toFixed(3)], want, set + c + t);
  }
  assert.ok(R.build(T, 'w', 'k', 'classic') === null, 'no figure for a set without one'); // Classic: it will never get figures (Egypt has them since E3D)
});

// Criterion 6 (3D-D22)
test('the Norse Sagas note, letter for letter, and the names unchanged', () => {
  const c2 = {}; c2.window = c2; vm.createContext(c2);
  for (const f of ['avatar', 'themes']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js', f + '.js'), 'utf8'), c2);
  const S = vm.runInContext('Avatar.SETS', c2);
  assert.equal(S.norse.note, 'Asgard against the giants of Jotunheim. Full 3D characters in 3D view.');
  assert.ok(!/[—–]/.test(S.norse.note), 'no em dash');
  for (const c of ['w', 'b']) for (const t of ROLES) assert.equal(S.norse[c][t][1], NAME[c][t], 'names unchanged: ' + c + t);
  assert.equal(S.norse.name, 'Norse Sagas');
  assert.equal(S.mahabharata.note, 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.', 'the Mahabharata note as before');
  assert.equal(S.panchatantra.note, 'Forest friends against river rascals. Full 3D characters in 3D view.', 'the Panchatantra note as before');
  assert.equal(S.greek.note, 'Olympians against the underworld and its monsters. Full 3D characters in 3D view.', 'the Greek Myths note as before');
});

// Criterion 7, and the file is shipped
test('the figures load with the app, from code only: no model files, no network, no new dependencies', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/norse3d.js'), 'utf8');
  assert.ok(!/https?:|fetch\(|XMLHttpRequest|Loader|\.glb|\.gltf|import\(|require\(/.test(src), 'no requests or model loaders');
  assert.ok(!/[—–]/.test(src), 'no em or en dashes');
  assert.equal(fs.readFileSync(path.join(WWW, 'js/norse3d.js'), 'utf8'), src, 'www/js/norse3d.js is built from src/');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'), at = (f) => html.indexOf('<script src="js/' + f + '.js"></script>');
  assert.ok(at('greek3d') > at('panchatantra3d') && at('norse3d') > at('greek3d'), 'index.html loads norse3d.js after greek3d.js');
  assert.match(fs.readFileSync(path.join(__dirname, '../scripts/build.sh'), 'utf8'), /ramayana3d mahabharata3d panchatantra3d greek3d norse3d /, 'build.sh lists it right after greek3d');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies)).sort(), ['@capacitor-community/admob', '@capacitor-community/in-app-review', '@capacitor-community/text-to-speech' /* RS1 (RS-D15): Rani reads aloud */, '@capacitor/android', '@capacitor/app', '@capacitor/assets',
    '@capacitor/cli', '@capacitor/core', '@capacitor/local-notifications', '@capacitor/push-notifications', '@capacitor/share'], 'no new dependencies (the list at 7ce389b)');
});
