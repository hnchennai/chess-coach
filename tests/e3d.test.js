// Unit tests for slice E3D: Ancient Egypt 3D character figures (docs/specs/character-sets-3d.product.md, 3D-D25 to 3D-D30).
// Run: sh scripts/build.sh && node --test tests/e3d.test.js
// The figures are built here from the shipped files (www/vendor/three.min.js, www/js/ramayana3d.js, www/js/mahabharata3d.js,
// www/js/panchatantra3d.js, www/js/greek3d.js, www/js/norse3d.js, www/js/egypt3d.js) in a plain VM, with no browser: the
// geometry is measured, not drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '../www');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'vendor/three.min.js'), 'utf8'), ctx);
for (const f of ['ramayana3d', 'mahabharata3d', 'panchatantra3d', 'greek3d', 'norse3d']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js/' + f + '.js'), 'utf8'), ctx);
let missing = null; // before the slice there is no egypt3d.js: every Ancient Egypt test then fails on its own
try { vm.runInContext(fs.readFileSync(path.join(WWW, 'js/egypt3d.js'), 'utf8'), ctx); } catch (e) { missing = e; }
const R = vm.runInContext('Rama3D', ctx), T = vm.runInContext('THREE', ctx);

const SET = 'egypt';
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NAME = { w: { k: 'Pharaoh', q: 'Isis', r: 'Pyramid', b: 'Thoth', n: 'Horus', p: 'Scarab guard' },
  b: { k: 'Set', q: 'Serket', r: 'Sphinx', b: 'Apep', n: 'Anubis', p: 'Mummy' } };
// the figure scale on the board per role (FIG_SCALE in src/js/board3d.js)
const FIG_SCALE = { k: 0.86, q: 0.84, r: 0.8, b: 0.8, n: 0.82, p: 0.7 };
// the figures with human bodies (3D-D25, 3D-D26): skin tones on the arms and chest
const PEOPLE = ['wk', 'wq', 'wb', 'wn', 'wp', 'bk', 'bq', 'bn'];
// the gods with animal heads (3D-D26): the part that is the head
const GODS = { wb: 'ibis', wn: 'falcon', bk: 'setHead', bn: 'jackal' };

// What the base commit (e32c969) built for Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths and Norse Sagas:
// part keys in order, triangles and height. Criterion 5: the other figure sets must build exactly the same.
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
  greekbp: ['ghost,wisp,shadow,eye,bronze', 4426, 1.041],
  norsewk: ['cloak,robe,gold,skin,hair,eye,white,lip,beard,patch,strap,spear,raven,beak', 13238, 1.411],
  norsewq: ['cloak,robe,gold,skin,apron,hair,eye,white,lip,gem,braid,necklace', 19042, 1.031],
  norsewr: ['hull,deck,hull2,dragon,eye,shield2,iron,shield,mast,rope,gold,sail,stripe', 6798, 1.098],
  norsewb: ['tunic,trousers,boot,gold,skin,iron,hair,eye,white,lip,beard,helmet,wing,wood,hammer', 14332, 1.155],
  norsewn: ['horse,mane,hoof,eye,nose,rein,gold,saddle', 10512, 1.024],
  norsewp: ['tunic,trousers,wrap,boot,leather,skin,gold,hair,eye,white,lip,beard,helmet,noseguard,shield,paint,iron,wood,axe', 14026, 1.079],
  norsebk: ['kilt,skin,iron,eye,white,hair,lip,flame,flame2,crown,crack,blade', 11092, 1.56],
  norsebq: ['robe,skin,hair,robe2,skin2,hair2,eye,white,brow,lip,crown,gem,trim', 8442, 1.046],
  norsebr: ['rock,wall,hole,ice,icetip', 1146, 1.166],
  norsebb: ['cloak,tunic,trousers,boot,iron,skin,hair,eye,white,lip,beard,snake,snakeEye', 9116, 1.029],
  norsebn: ['fur,furL,mouth,nose,teeth,eye,furD,collar,chain', 8568, 1.062],
  norsebp: ['fur,skin,iron,eye,white,hair,lip,beard,helmet,horn,ice', 10694, 1.136]
};

const tris = (parts) => parts.reduce((n, p) => n + p.geo.attributes.position.count / 3, 0);
function boxOf(parts) { const b = new T.Box3(); parts.forEach((p) => { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox); }); return b; }
function each(parts, fn) { parts.forEach((p) => { const a = p.geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) fn(a[i], a[i + 1], a[i + 2], p); }); }
function verts(parts, keep) { const out = []; each(parts, (x, y, z) => { if (!keep || keep(x, y, z)) out.push([x, y, z]); }); return out; }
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
// the widest gap between neighbouring values: two clusters (two ears, two prongs) leave a clear gap
function gap(vals) { const s = vals.slice().sort((a, b) => a - b); let g = 0; for (let i = 1; i < s.length; i++) g = Math.max(g, s[i] - s[i - 1]); return g; }
// stripes: the points of two parts down the front of a headcloth, in height order; how often the colour changes
function stripes(a, b, keep) {
  const pts = verts([a], keep).map((v) => [v[1], 0]).concat(verts([b], keep).map((v) => [v[1], 1])).sort((p, q) => p[0] - q[0]);
  let n = 0; for (let i = 1; i < pts.length; i++) if (pts[i][1] !== pts[i - 1][1]) n++; return n;
}
// a curve that bows: the middle of the points (sorted along axis i) lies off the straight line from end to end, along axis j
function bow(pts, i, j) {
  const s = pts.slice().sort((p, q) => p[i] - q[i]), lo = s[0][i], hi = s[s.length - 1][i], w = (hi - lo) * 0.12;
  const avg = (c) => { const q = s.filter((p) => Math.abs(p[i] - c) <= w); return q.reduce((a, p) => a + p[j], 0) / q.length; };
  const a = avg(lo + w), b = avg(hi - w), m = avg((lo + hi) / 2);
  return m - (a + b) / 2;
}
// the width (along x) of a set of points between two heights
function widthAt(pts, y0, y1) { const q = pts.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[0]); return q.length ? Math.max(...q) - Math.min(...q) : 0; }
const all = {};
// A figure, built once. Only for a set that says it has figures.
const fig = (set, c, t) => { assert.ok(!missing && R.has(set), set + ' has 3D figures' + (missing ? ' (' + missing.code + ')' : '')); return all[set + c + t] || (all[set + c + t] = R.build(T, c, t, set)); };
const part = (c, t, key) => { const p = fig(SET, c, t).find((q) => q.key === key); assert.ok(p, NAME[c][t] + ': has a ' + key); return p; };
const has = (c, t, key) => fig(SET, c, t).some((q) => q.key === key);
const height = (c, t) => boxOf(fig(SET, c, t)).max.y;
const is = (p, f) => f(hsl(p.color), p);
const GOLD = (h, p) => h.h >= 35 && h.h <= 52 && h.s >= 0.45 && h.l >= 0.35 && (!p || p.metal >= 0.5);
const TURQ = (h) => h.h >= 175 && h.h <= 200 && h.s >= 0.35 && h.l >= 0.35 && h.l <= 0.6;
const LINEN = (h) => h.s <= 0.45 && h.l >= 0.86;
const LAPIS = (h) => h.h >= 205 && h.h <= 235 && h.s >= 0.35 && h.l >= 0.2 && h.l <= 0.55;
const TEAL_D = (h) => h.h >= 150 && h.h <= 192 && h.s >= 0.25 && h.l <= 0.33;
const BLACK = (h) => h.l <= 0.12;
const RED = (h) => (h.h <= 15 || h.h >= 345) && h.s >= 0.45 && h.l >= 0.25 && h.l <= 0.6;
const SKIN = (h) => h.h >= 12 && h.h <= 42 && h.s >= 0.2 && h.l >= 0.22 && h.l <= 0.8;

// Criterion 1
test('Ancient Egypt has 3D figures, and the sets that had them still do', () => {
  assert.equal(R.has('egypt'), true);
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse']) assert.equal(R.has(s), true, s);
  for (const s of ['classic', undefined]) assert.equal(R.has(s), false, String(s)); // not Chola, Wizard, Dragon or Heroes: they have figures since C3D, W3D, D3D and H3D
});

test('all 12 Ancient Egypt colour and role pairs build a figure, every part with real geometry and a colour', () => {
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

// Criterion 2: about 1 unit tall; the Sphinx may be lower and wider, but no lower than the pawns
test('each figure stands about 1 unit tall on the ground and fits the pedestal; the Sphinx is no lower than the pawns', () => {
  const pawnTop = Math.max(height('w', 'p') * FIG_SCALE.p, height('b', 'p') * FIG_SCALE.p); // on the board
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = fig(SET, c, t), b = boxOf(parts), who = NAME[c][t];
    if (c + t === 'br') assert.ok(b.max.y * FIG_SCALE[t] >= pawnTop && b.max.y <= 1.6, who + ': ' + (b.max.y * FIG_SCALE[t]).toFixed(3) + ' on the board, the pawns ' + pawnTop.toFixed(3));
    else assert.ok(b.max.y >= 0.95 && b.max.y <= 1.6, who + ': height ' + b.max.y.toFixed(3));
    assert.ok(b.min.y >= -0.04 && b.min.y <= 0.03, who + ': stands on the ground (lowest point ' + b.min.y.toFixed(3) + ')');
    assert.ok(b.min.x >= -0.72 && b.max.x <= 0.72, who + ': width ' + b.min.x.toFixed(2) + ' to ' + b.max.x.toFixed(2));
    assert.ok(b.min.z >= -0.5 && b.max.z <= 0.5, who + ': depth ' + b.min.z.toFixed(2) + ' to ' + b.max.z.toFixed(2));
    // what touches the ground stays on the pedestal (radius 0.3 for a 0.8 scale figure is 0.375 in figure units)
    let far = 0; each(parts, (x, y, z) => { if (y < 0.05) far = Math.max(far, Math.hypot(x, z)); });
    assert.ok(far <= 0.45, who + ': feet, robes, bases and coils on the pedestal (' + far.toFixed(3) + ')');
  }
  const sph = boxOf(fig(SET, 'b', 'r')), w = Math.hypot(sph.max.x - sph.min.x, sph.max.z - sph.min.z);
  assert.ok(w >= sph.max.y * 0.7, 'Sphinx: long, a lying lion (' + w.toFixed(2) + ' long, ' + sph.max.y.toFixed(2) + ' high)');
});

test('each figure faces the player (+z): the eyes are on the front, the Pyramid’s door too', () => {
  const FRONT = { wr: 'door' };
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const who = NAME[c][t], key = FRONT[c + t] || 'eye', p = part(c, t, key);
    let z = 0, n = 0; each([p], (x, y, zz) => { z += zz; n++; });
    assert.ok(z / n > 0.02, who + ': the ' + key + ' is on the front (' + (z / n).toFixed(3) + ')');
  }
});

// Criterion 2
test('white and black of the same role are clearly different: another character, lighter against darker', () => {
  const NOT_MAIN = new Set(['gold', 'gem', 'eye', 'white', 'lip', 'hair', 'skin', 'beak', 'door', 'scarab', 'collar', 'mouth', 'teeth', 'tongue', 'earIn']);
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

// 3D-D25: painted statues; the court in skin tones, white linen, gold and turquoise; the chaos side in dark teal, black and gold
test('3D-D25: the Pharaoh’s court wears white linen, gold and turquoise; the forces of chaos dark teal, black and gold; the people have skin tones', () => {
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t);
    assert.ok(w.some((p) => p.key === 'gold' && is(p, GOLD)), NAME.w[t] + ': gold');
    assert.ok(w.some((p) => is(p, TURQ)), NAME.w[t] + ': turquoise');
    assert.ok(w.some((p) => !['eye', 'white'].includes(p.key) && is(p, LINEN)), NAME.w[t] + ': white linen or white stone');
    assert.ok(!w.some((p) => is(p, TEAL_D)), NAME.w[t] + ': no dark teal on the court’s side');
    assert.ok(b.some((p) => p.key === 'gold' && is(p, GOLD)), NAME.b[t] + ': gold');
    assert.ok(b.some((p) => is(p, TEAL_D)), NAME.b[t] + ': dark teal');
    if (t !== 'p') assert.ok(b.some((p) => !['eye', 'white', 'door', 'mouth'].includes(p.key) && is(p, BLACK)), NAME.b[t] + ': black'); // the Mummy: pale bandages (3D-D28)
    assert.ok(!b.some((p) => is(p, TURQ) && hsl(p.color).l >= 0.4), NAME.b[t] + ': no bright turquoise on the chaos side');
  }
  for (const ct of PEOPLE) {
    const skin = fig(SET, ct[0], ct[1]).find((p) => p.key === 'skin'), who = NAME[ct[0]][ct[1]];
    assert.ok(skin, who + ': has skin');
    assert.ok(is(skin, SKIN), who + ': a skin tone (' + skin.color + ')');
    let w = 0; each([skin], (x, y) => { if (y > 0.35 && y < 0.7) w = Math.max(w, Math.abs(x)); });
    assert.ok(w >= 0.15, who + ': arms and a body, not a head alone (' + w.toFixed(3) + ')');
  }
  for (const ct of ['wk', 'wb', 'wn', 'wp']) assert.ok(is(part(ct[0], ct[1], 'kilt'), LINEN), NAME[ct[0]][ct[1]] + ': a white linen kilt');
});

// 3D-D26: the gods have human bodies with animal heads
test('3D-D26: Thoth, Horus, Set and Anubis have human bodies with animal heads, no human face', () => {
  for (const ct of Object.keys(GODS)) {
    const who = NAME[ct[0]][ct[1]], hd = part(ct[0], ct[1], GODS[ct]), hb = boxOf([hd]), skin = boxOf([part(ct[0], ct[1], 'skin')]);
    assert.ok(hb.min.y >= 0.6 && hb.max.y >= 0.95, who + ': the animal head sits on the shoulders (' + hb.min.y.toFixed(2) + ' to ' + hb.max.y.toFixed(2) + ')');
    assert.ok(skin.max.y <= hb.min.y + 0.12, who + ': the human skin stops at the neck');
    assert.ok(!has(ct[0], ct[1], 'lip') && !has(ct[0], ct[1], 'hair'), who + ': no human mouth, brows or hair');
    const front = boxOf(fig(SET, ct[0], ct[1]).filter((p) => p.key === GODS[ct] || /beak|snout/.test(p.key))).max.z;
    assert.ok(front >= 0.2, who + ': a beak or a muzzle that sticks out in front (' + front.toFixed(3) + ')');
  }
  for (const ct of ['wk', 'wq', 'wp', 'bq']) assert.ok(has(ct[0], ct[1], 'lip'), NAME[ct[0]][ct[1]] + ': a human face');
});

// The cast table: what a player must see on each figure
test('the cast: the Pharaoh wears a striped gold and blue headcloth and a false beard, the crook and flail crossed on his chest', () => {
  const n1 = part('w', 'k', 'nemes'), n2 = part('w', 'k', 'nemes2'), eye = boxOf([part('w', 'k', 'eye')]);
  assert.ok(is(n1, (h) => GOLD(h)) && is(n2, LAPIS), 'Pharaoh: gold and blue stripes (' + n1.color + ', ' + n2.color + ')');
  const front = (x, y, z) => Math.abs(x) <= 0.05 && z > 0 && y > eye.max.y;
  assert.ok(stripes(n1, n2, front) >= 4, 'Pharaoh: the headcloth striped, gold and blue in turn (' + stripes(n1, n2, front) + ' changes)');
  const nb = boxOf([n1, n2]);
  assert.ok(nb.max.x - nb.min.x >= 0.38 && nb.min.y <= 0.62, 'Pharaoh: the headcloth flares out at the sides and its lappets fall to the chest');
  const beard = boxOf([part('w', 'k', 'beard')]), lip = boxOf([part('w', 'k', 'lip')]);
  assert.ok(beard.max.y <= lip.min.y + 0.005 && beard.max.y - beard.min.y >= 0.06 && beard.max.x - beard.min.x <= 0.06 && Math.abs(center(beard)[0]) <= 0.01, 'Pharaoh: a long narrow false beard below the mouth');
  const ends = (key) => { const v = verts([part('w', 'k', key)]).sort((a, b) => a[1] - b[1]); return [v[0], v[v.length - 1]]; };
  const [cLo, cHi] = ends('crook'), [fLo, fHi] = ends('flail'), cb = boxOf([part('w', 'k', 'crook')]), fb = boxOf([part('w', 'k', 'flail')]);
  for (const [b, n] of [[cb, 'crook'], [fb, 'flail']]) assert.ok(b.min.y <= 0.5 && b.max.y >= 0.68 && b.max.z >= 0.18, 'Pharaoh: the ' + n + ' held up across his chest');
  assert.ok(Math.sign(cHi[0]) !== Math.sign(fHi[0]), 'Pharaoh: the crook and the flail rise to opposite shoulders');
  assert.ok(Math.sign(cLo[0]) !== Math.sign(cHi[0]) && Math.sign(fLo[0]) !== Math.sign(fHi[0]), 'Pharaoh: crossed, each one running across the chest');
  const hook = verts([part('w', 'k', 'crook')], (x, y) => y >= cb.max.y - 0.04);
  assert.ok(widthAt(hook, -1, 9) >= 0.035, 'Pharaoh: the crook has a hook at the top');
  assert.ok(widthAt(verts([part('w', 'k', 'flail')], (x, y) => y >= fb.max.y - 0.12), -1, 9) >= 0.04, 'Pharaoh: the flail has strands hanging from its top');
});

test('the cast: Isis wears a white dress and a throne-shaped headdress, coloured wings spread at her sides', () => {
  const dress = part('w', 'q', 'dress'), db = boxOf([dress]);
  assert.ok(is(dress, LINEN) && db.min.y <= 0.03 && db.max.y >= 0.6, 'Isis: a long white dress');
  const th = part('w', 'q', 'throne'), tb = boxOf([th]), eye = boxOf([part('w', 'q', 'eye')]);
  assert.ok(tb.min.y >= eye.max.y + 0.08 && Math.abs(center(tb)[0]) <= 0.02, 'Isis: the throne sits on top of her head');
  const cz = center(tb)[2], back = verts([th], (x, y, z) => z < cz - 0.01), seat = verts([th], (x, y, z) => z > cz + 0.01);
  assert.ok(Math.max(...back.map((v) => v[1])) - Math.max(...seat.map((v) => v[1])) >= 0.04, 'Isis: a throne: a high back behind a low seat');
  const wings = fig(SET, 'w', 'q').filter((p) => /^wing/.test(p.key)), wb = boxOf(wings);
  assert.ok(new Set(wings.filter((p) => hsl(p.color).s >= 0.3).map((p) => p.color)).size >= 3, 'Isis: wings in three or more colours');
  assert.ok(wb.min.x <= -0.33 && wb.max.x >= 0.33, 'Isis: the wings spread out at both sides (' + wb.min.x.toFixed(2) + ' to ' + wb.max.x.toFixed(2) + ')');
  assert.ok(gap(verts(wings, (x, y) => y > 0.55).map((v) => v[0])) >= 0.2, 'Isis: one wing on each side');
  assert.ok(wb.max.y >= 0.55 && wb.min.y <= 0.35, 'Isis: long wings, from the shoulders down');
});

test('the cast: the Pyramid is smooth, four-sided, with a gold cap, on a low base', () => {
  const st = part('w', 'r', 'stone'), sb = boxOf([st]), n = st.geo.attributes.normal.array, dirs = new Set();
  for (let i = 0; i < n.length; i += 3) dirs.add([n[i], n[i + 1], n[i + 2]].map((v) => v.toFixed(2)).join());
  assert.ok(dirs.size <= 6, 'Pyramid: flat, smooth faces (' + dirs.size + ' face directions)');
  const top = verts([st], (x, y) => y >= sb.max.y - 0.001), bottom = verts([st], (x, y) => y <= sb.min.y + 0.001);
  assert.ok(widthAt(top, -1, 9) <= 0.16 && widthAt(bottom, -1, 9) >= 0.45, 'Pyramid: wide at the foot, narrow at the top');
  const rim = bottom.filter((v) => Math.hypot(v[0], v[2]) > 0.01);
  assert.equal(new Set(rim.map((v) => Math.hypot(v[0], v[2]).toFixed(3))).size, 1, 'Pyramid: its foot corners all as far from the middle');
  assert.equal(new Set(rim.map((v) => ((Math.atan2(v[2], v[0]) * 180 / Math.PI + 360) % 90).toFixed(0))).size, 1, 'Pyramid: four sides, square at the foot');
  const gold = part('w', 'r', 'gold'), gb = boxOf([gold]);
  assert.ok(is(gold, GOLD) && Math.abs(gb.max.y - height('w', 'r')) <= 0.001 && gb.min.y >= sb.max.y - 0.25, 'Pyramid: a gold cap on the top');
  const base = boxOf([part('w', 'r', 'base')]);
  assert.ok(base.min.y <= 0.01 && base.max.y <= 0.13 && base.max.x - base.min.x >= sb.max.x - sb.min.x, 'Pyramid: on a low base, wider than the pyramid');
  assert.ok(hsl(part('w', 'r', 'door').color).l <= 0.2, 'Pyramid: a dark doorway');
});

test('the cast: Thoth has an ibis head with a long thin curved beak, a white kilt, an ankh and a reed pen', () => {
  const beak = part('w', 'b', 'beak'), bb = boxOf([beak]), eye = boxOf([part('w', 'b', 'eye')]);
  assert.ok(bb.max.z - bb.min.z >= 0.14 && bb.max.x - bb.min.x <= 0.05, 'Thoth: a long thin beak (' + (bb.max.z - bb.min.z).toFixed(3) + ' long)');
  assert.ok(bb.min.y <= eye.min.y - 0.08, 'Thoth: the beak curves down');
  const curve = bow(verts([beak]), 2, 1);
  assert.ok(curve >= 0.006, 'Thoth: the beak is curved, not straight (' + curve.toFixed(4) + ')');
  const skin = verts([part('w', 'b', 'skin')]);
  for (const key of ['ankh', 'pen']) {
    const b = boxOf([part('w', 'b', key)]);
    const d = Math.min(...skin.map((v) => b.distanceToPoint(new T.Vector3(v[0], v[1], v[2]))));
    assert.ok(d <= 0.02, 'Thoth: the ' + key + ' in his hand (' + d.toFixed(3) + ')');
  }
  const ankh = part('w', 'b', 'ankh'), ab = boxOf([ankh]), av = verts([ankh]);
  assert.ok(ab.max.y - ab.min.y >= 0.09 && widthAt(av, ab.min.y + 0.5 * (ab.max.y - ab.min.y), ab.max.y) >= 0.04, 'Thoth: an ankh, a loop above a cross');
  assert.ok(widthAt(av, ab.min.y, ab.min.y + 0.3 * (ab.max.y - ab.min.y)) <= 0.03, 'Thoth: the ankh’s straight foot');
  const pen = boxOf([part('w', 'b', 'pen')]);
  assert.ok(Math.max(pen.max.x - pen.min.x, pen.max.y - pen.min.y, pen.max.z - pen.min.z) >= 0.12, 'Thoth: a reed pen');
  assert.ok(is(part('w', 'b', 'ibis'), (h) => h.l >= 0.8) && is(beak, (h) => h.l <= 0.2), 'Thoth: a white ibis head with a black beak');
});

test('the cast: Horus has a falcon head with a hooked beak, the white and red double crown, and a was sceptre', () => {
  const beak = boxOf([part('w', 'n', 'beak')]), eye = boxOf([part('w', 'n', 'eye')]), fal = boxOf([part('w', 'n', 'falcon')]);
  assert.ok(beak.max.z - beak.min.z <= 0.09 && beak.max.z >= fal.max.z - 0.005 && beak.min.y <= eye.min.y - 0.02, 'Horus: a short hooked beak at the front, pointing down');
  const W = part('w', 'n', 'crownW'), Rd = part('w', 'n', 'crownR'), wb = boxOf([W]), rb = boxOf([Rd]);
  assert.ok(is(W, LINEN) && is(Rd, RED), 'Horus: a white crown and a red crown (' + W.color + ', ' + Rd.color + ')');
  assert.ok(wb.max.y >= rb.max.y + 0.03 && rb.min.y <= wb.min.y + 0.03 && wb.min.y >= eye.max.y, 'Horus: the white crown rises out of the red one, on his head');
  const cz = center(rb)[2], rBack = verts([Rd], (x, y, z) => z < cz - 0.02), rFront = verts([Rd], (x, y, z) => z > cz + 0.02);
  assert.ok(Math.max(...rBack.map((v) => v[1])) >= Math.max(...rFront.map((v) => v[1])) + 0.05, 'Horus: the red crown’s tall back');
  wasOk('w', 'n');
});

// a was sceptre: a long straight staff, an animal head at the top bent forward, a fork at the foot, held in a hand
function wasOk(c, t) {
  const who = NAME[c][t], w = part(c, t, 'was'), wb = boxOf([w]), v = verts([w]);
  assert.ok(wb.max.y - wb.min.y >= 0.75 && wb.min.y <= 0.06, who + ': a tall was sceptre, standing on the ground');
  const foot = v.filter((p) => p[1] <= wb.min.y + 0.035);
  assert.ok(Math.max(gap(foot.map((p) => p[0])), gap(foot.map((p) => p[2]))) >= 0.012, who + ': the sceptre’s forked foot');
  const topW = Math.max(widthAt(v, wb.max.y - 0.06, 9), (() => { const q = v.filter((p) => p[1] >= wb.max.y - 0.06).map((p) => p[2]); return Math.max(...q) - Math.min(...q); })());
  assert.ok(topW >= 0.05, who + ': the sceptre’s head at the top (' + topW.toFixed(3) + ')');
  const skin = verts([part(c, t, 'skin')]), d = Math.min(...skin.map((p) => wb.distanceToPoint(new T.Vector3(p[0], p[1], p[2]))));
  assert.ok(d <= 0.02, who + ': holds the sceptre (' + d.toFixed(3) + ')');
}

test('the cast: the Scarab guard has a striped headcloth, a shield with a scarab on it and a spear, and does not look like the other pawns', () => {
  const c1 = part('w', 'p', 'cloth'), c2 = part('w', 'p', 'cloth2'), eye = boxOf([part('w', 'p', 'eye')]);
  const front = (x, y, z) => Math.abs(x) <= 0.05 && z > 0 && y > eye.max.y;
  assert.ok(stripes(c1, c2, front) >= 4, 'Scarab guard: a striped headcloth (' + stripes(c1, c2, front) + ' changes)');
  assert.ok(!fig(SET, 'w', 'p').some((p) => /helmet|crest|noseguard/.test(p.key)), 'Scarab guard: a headcloth, no helmet');
  const sh = boxOf([part('w', 'p', 'shield')]), sc = boxOf([part('w', 'p', 'scarab')]);
  assert.ok(sh.max.y - sh.min.y >= 1.25 * (sh.max.x - sh.min.x) || sh.max.y - sh.min.y >= 1.25 * (sh.max.z - sh.min.z), 'Scarab guard: a tall shield with a round top, not a round shield');
  assert.ok(Math.abs(center(sh)[0]) >= 0.15, 'Scarab guard: the shield on his arm at his side');
  assert.ok(sc.min.y >= sh.min.y && sc.max.y <= sh.max.y && sc.max.z >= sh.max.z - 0.003 && sc.max.y - sc.min.y >= 0.06, 'Scarab guard: the scarab on the front of the shield');
  assert.ok(is(part('w', 'p', 'scarab'), LAPIS), 'Scarab guard: a blue scarab');
  const wood = boxOf([part('w', 'p', 'wood')]), head = boxOf([part('w', 'p', 'spearhead')]);
  assert.ok(wood.max.y - wood.min.y >= 0.5 && head.min.y >= wood.max.y - 0.05, 'Scarab guard: a spear, its point at the top');
  const keys = (s, c, t) => R.build(T, c, t, s).map((p) => p.key).join();
  const g = keys(SET, 'w', 'p');
  for (const [s, c] of [['greek', 'w'], ['greek', 'b'], ['norse', 'w'], ['norse', 'b'], ['mahabharata', 'w'], ['mahabharata', 'b'], ['ramayana', 'w'], ['ramayana', 'b'], ['royal', 'w']]) assert.notEqual(g, keys(s, c, 'p'), 'the Scarab guard is built differently from the ' + s + ' ' + c + ' pawn');
});

test('the cast: Set has the Set-animal head (a long curved snout, tall square-topped ears), a dark kilt and a was sceptre', () => {
  const sn = part('b', 'k', 'snout'), sb = boxOf([sn]), hd = boxOf([part('b', 'k', 'setHead')]);
  assert.ok(sb.max.z - sb.min.z >= 0.12 && sb.max.z >= hd.max.z - 0.005, 'Set: a long snout in front');
  const curve = bow(verts([sn]), 2, 1);
  assert.ok(curve >= 0.006, 'Set: the snout curves down (' + curve.toFixed(4) + ')');
  assert.ok(is(part('b', 'k', 'setHead'), RED), 'Set: a red Set-animal head (' + part('b', 'k', 'setHead').color + ')');
  const ear = part('b', 'k', 'ear'), eb = boxOf([ear]), ev = verts([ear]);
  assert.ok(gap(ev.map((v) => v[0])) >= 0.04, 'Set: two ears');
  assert.ok(eb.min.y >= hd.min.y && eb.max.y >= hd.max.y + 0.1, 'Set: tall ears on top of the head');
  const one = ev.filter((v) => v[0] > 0), oy = boxOf([ear]).max.y, mid = (eb.min.y + oy) / 2;
  const topW = widthAt(one, oy - 0.03, oy), midW = widthAt(one, mid - 0.01, mid + 0.01);
  assert.ok(topW >= midW * 1.3, 'Set: square-topped ears, wider at the top (' + topW.toFixed(3) + ' vs ' + midW.toFixed(3) + ')');
  assert.ok(is(part('b', 'k', 'kilt'), (h) => h.l <= 0.3), 'Set: a dark kilt');
  wasOk('b', 'k');
});

test('3D-D27: Serket is a woman in a dress with a scorpion on top of her head, no scorpion body', () => {
  const dress = boxOf([part('b', 'q', 'dress')]);
  assert.ok(dress.min.y <= 0.03 && dress.max.y >= 0.6, 'Serket: a long dress');
  assert.ok(is(part('b', 'q', 'dress'), TEAL_D), 'Serket: a dark teal dress');
  const sc = part('b', 'q', 'scorp'), sb = boxOf([sc]), eye = boxOf([part('b', 'q', 'eye')]);
  assert.ok(sb.min.y >= eye.max.y + 0.06, 'Serket: the scorpion on top of her head');
  assert.ok(sb.max.y - sb.min.y >= 0.07 && Math.hypot(sb.max.x - sb.min.x, sb.max.z - sb.min.z) >= 0.15, 'Serket: a scorpion with its tail raised');
  assert.ok(is(sc, GOLD), 'Serket: a gold scorpion');
  assert.ok(!fig(SET, 'b', 'q').some((p) => /leg|claw|sting|tail|scorp2/.test(p.key)), 'Serket: no scorpion body');
  assert.ok(height('b', 'q') <= 1.35, 'Serket: a woman’s height with the scorpion on her head');
});

test('the cast: the Sphinx is a lying lion with a pharaoh’s head in a striped headcloth', () => {
  const lion = part('b', 'r', 'lion'), lb = boxOf([lion]), lv = verts([lion]);
  assert.ok(Math.hypot(lb.max.x - lb.min.x, lb.max.z - lb.min.z) >= 0.6, 'Sphinx: a long lion body');
  const ys = lv.map((v) => v[1]).sort((a, b) => a - b);
  assert.ok(ys[Math.floor(ys.length / 2)] <= 0.42, 'Sphinx: lying down, the body low');
  const n1 = part('b', 'r', 'nemes'), n2 = part('b', 'r', 'nemes2'), nb = boxOf([n1, n2]);
  assert.ok(is(n1, GOLD) && is(n2, TEAL_D), 'Sphinx: a gold and dark teal headcloth');
  assert.ok(nb.max.y >= height('b', 'r') - 0.02 && nb.min.y >= 0.35, 'Sphinx: the headcloth on the raised head');
  assert.ok(is(lion, (h) => h.l <= 0.3), 'Sphinx: dark stone');
});

test('the cast: Apep is a great serpent, coiled, its head raised, dark with gold markings, with no hood', () => {
  const sp = part('b', 'b', 'serpent'), sb = boxOf([sp]), sv = verts([sp]);
  assert.ok(is(sp, (h) => h.l <= 0.2), 'Apep: dark');
  const low = sv.filter((v) => v[1] <= 0.22), angles = new Set(low.map((v) => Math.floor((Math.atan2(v[2], v[0]) + Math.PI) / (Math.PI / 6))));
  assert.ok(angles.size >= 11, 'Apep: coiled round at the bottom (' + angles.size + ' of 12 sides)');
  assert.ok(sb.max.y >= 0.9 && boxOf([part('b', 'b', 'eye')]).min.y >= 0.8, 'Apep: the head raised high');
  const gold = part('b', 'b', 'gold'), gb = boxOf([gold]);
  assert.ok(is(gold, GOLD) && gb.min.y <= 0.2 && gb.max.y >= 0.6, 'Apep: gold markings along the body');
  assert.ok(gold.geo.attributes.position.count / 3 >= 1000, 'Apep: many gold markings, not one');
  const neck = sv.filter((v) => v[1] >= 0.62);
  assert.ok(widthAt(neck, -1, 9) <= 0.14, 'Apep: no hood, a slim raised neck (' + widthAt(neck, -1, 9).toFixed(3) + ')');
  const pan = R.build(T, 'b', 'q', 'panchatantra').map((p) => p.key).join();
  assert.notEqual(fig(SET, 'b', 'b').map((p) => p.key).join(), pan, 'Apep is built differently from the Panchatantra cobra');
});

test('the cast: Anubis has a black jackal head, a gold collar and a was sceptre, and is easy to tell from Set', () => {
  const j = part('b', 'n', 'jackal'), jb = boxOf([j]), eye = boxOf([part('b', 'n', 'eye')]);
  assert.ok(is(j, BLACK), 'Anubis: a black jackal head (' + j.color + ')');
  assert.ok(jb.max.z >= 0.22, 'Anubis: a long muzzle');
  const ears = verts([j], (x, y) => y >= eye.max.y + 0.06);
  assert.ok(gap(ears.map((v) => v[0])) >= 0.04 && jb.max.y >= eye.max.y + 0.15, 'Anubis: two tall ears');
  const tip = ears.filter((v) => v[0] > 0 && v[1] >= jb.max.y - 0.025);
  assert.ok(widthAt(tip, -1, 9) <= 0.03, 'Anubis: pointed ears');
  const gold = part('b', 'n', 'gold'), gv = verts([gold], (x, y, z) => y >= 0.56 && y <= 0.72 && z >= 0.08);
  assert.ok(gv.length && widthAt(gv, -1, 9) >= 0.18, 'Anubis: a broad gold collar round his neck');
  wasOk('b', 'n');
  // Set and Anubis apart: ear shape, snout, colours
  assert.ok(Math.abs(hsl(j.color).l - hsl(part('b', 'k', 'setHead').color).l) >= 0.15, 'the jackal head and the Set head in different colours');
  const muzzle = verts([j], (x, y, z) => z >= 0.1), straight = Math.abs(bow(muzzle, 2, 1));
  assert.ok(straight <= 0.006, 'Anubis: a straight muzzle, unlike Set’s curved snout (' + straight.toFixed(4) + ')');
  assert.ok(!has('b', 'n', 'ear') && !has('b', 'k', 'earIn'), 'Anubis and Set: ears built differently');
});

test('3D-D28: the Mummy stands upright in pale bandages, arms crossed over the chest, calm', () => {
  const wrap = part('b', 'p', 'wrap');
  assert.ok(is(wrap, (h) => h.l >= 0.65 && h.s <= 0.4), 'Mummy: pale bandages (' + wrap.color + ')');
  const bands = boxOf([part('b', 'p', 'wrap2')]);
  assert.ok(bands.min.y <= 0.2 && bands.max.y >= 0.8, 'Mummy: bandages wound from head to foot');
  const arm = part('b', 'p', 'arm'), ab = boxOf([arm]), av = verts([arm], (x, y, z) => z >= 0.1);
  assert.ok(ab.min.y >= 0.4 && ab.max.y <= 0.72, 'Mummy: the arms over the chest');
  assert.ok(av.some((v) => Math.abs(v[0]) <= 0.02 && v[2] >= 0.15) && ab.min.x <= -0.08 && ab.max.x >= 0.08, 'Mummy: the arms crossed in front');
  assert.ok(ab.max.z <= 0.3, 'Mummy: not the arms-forward pose');
  const eyes = verts([part('b', 'p', 'eye')]), ey = eyes.map((v) => v[1]);
  assert.ok(Math.max(...ey) - Math.min(...ey) <= 0.03, 'Mummy: calm, closed eyes');
  assert.ok(!fig(SET, 'b', 'p').some((p) => /teeth|fang|mouth|tongue/.test(p.key)), 'Mummy: no open mouth or teeth');
});

// The board's material cache key (src/js/board3d.js) leaves out metalness: a part key, colour and roughness must not
// stand for two materials that differ only in metalness, or one figure would show the other's material.
test('no part in any figure set shares a material cache key with another part that differs only in metalness', () => {
  const seen = {};
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', SET]) for (const c of ['w', 'b']) for (const t of ROLES)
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
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), maxR = Math.max(...Object.values(r)), maxE = Math.max(...Object.values(m));
  assert.equal(maxR, r.bk, 'Ravana is the heaviest Ramayana figure');
  assert.equal(maxR, 53052, 'Ravana as at the base');
  assert.ok(maxE <= 63662, 'heaviest Ancient Egypt figure ' + maxE + ' vs Ravana + 20% (63,662)');
  assert.ok(sum(m) <= 169109, 'Ancient Egypt set ' + sum(m) + ' vs the Ramayana set + 20% (169,109)');
  console.log('# triangles: ' + Object.entries(m).map(([k, v]) => NAME[k[0]][k[1]] + ' ' + v).join(', ') + '; Ancient Egypt total ' + sum(m) + ', heaviest ' + maxE + '; Ramayana total ' + sum(r) + ', Ravana ' + maxR);
});

test('the figures are the same every time they are built', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const a = fig(SET, c, t), b = R.build(T, c, t, SET);
    assert.deepEqual(b.map((p) => p.key + p.color + p.geo.attributes.position.count), a.map((p) => p.key + p.color + p.geo.attributes.position.count), NAME[c][t]);
  }
});

// Criterion 5 (also covers Mahabharata, Panchatantra, Greek Myths and Norse Sagas)
test('Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths and Norse Sagas build exactly what they built before', () => {
  for (const set of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse']) for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = R.build(T, c, t, set), want = BASE[set + c + t];
    assert.deepEqual([parts.map((p) => p.key).join(','), tris(parts), +boxOf(parts).max.y.toFixed(3)], want, set + c + t);
  }
  assert.ok(R.build(T, 'w', 'k', 'classic') === null, 'no figure for a set without one'); // Classic: it will never get figures
});

// Criterion 6 (3D-D29)
test('the Ancient Egypt note, letter for letter, and the names unchanged', () => {
  const c2 = {}; c2.window = c2; vm.createContext(c2);
  for (const f of ['avatar', 'themes']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js', f + '.js'), 'utf8'), c2);
  const S = vm.runInContext('Avatar.SETS', c2);
  assert.equal(S.egypt.note, 'The Pharaoh’s court against the forces of chaos. Full 3D characters in 3D view.');
  assert.ok(!/[—–]/.test(S.egypt.note), 'no em dash');
  for (const c of ['w', 'b']) for (const t of ROLES) assert.equal(S.egypt[c][t][1], NAME[c][t], 'names unchanged: ' + c + t);
  assert.equal(S.egypt.name, 'Ancient Egypt');
  assert.equal(S.mahabharata.note, 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.', 'the Mahabharata note as before');
  assert.equal(S.panchatantra.note, 'Forest friends against river rascals. Full 3D characters in 3D view.', 'the Panchatantra note as before');
  assert.equal(S.greek.note, 'Olympians against the underworld and its monsters. Full 3D characters in 3D view.', 'the Greek Myths note as before');
  assert.equal(S.norse.note, 'Asgard against the giants of Jotunheim. Full 3D characters in 3D view.', 'the Norse Sagas note as before');
});

// Criterion 7, and the file is shipped
test('the figures load with the app, from code only: no model files, no network, no new dependencies', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/egypt3d.js'), 'utf8');
  assert.ok(!/https?:|fetch\(|XMLHttpRequest|Loader|\.glb|\.gltf|import\(|require\(/.test(src), 'no requests or model loaders');
  assert.ok(!/[—–]/.test(src), 'no em or en dashes');
  assert.equal(fs.readFileSync(path.join(WWW, 'js/egypt3d.js'), 'utf8'), src, 'www/js/egypt3d.js is built from src/');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'), at = (f) => html.indexOf('<script src="js/' + f + '.js"></script>');
  assert.ok(at('norse3d') > at('greek3d') && at('egypt3d') > at('norse3d'), 'index.html loads egypt3d.js after norse3d.js');
  assert.match(fs.readFileSync(path.join(__dirname, '../scripts/build.sh'), 'utf8'), /ramayana3d mahabharata3d panchatantra3d greek3d norse3d egypt3d /, 'build.sh lists it right after norse3d');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies)).sort(), ['@capacitor-community/admob', '@capacitor-community/in-app-review', '@capacitor-community/text-to-speech' /* RS1 (RS-D15): Rani reads aloud */, '@capacitor/android', '@capacitor/app', '@capacitor/assets',
    '@capacitor/cli', '@capacitor/core', '@capacitor/local-notifications', '@capacitor/push-notifications', '@capacitor/share'], 'no new dependencies (the list at e32c969)');
});
