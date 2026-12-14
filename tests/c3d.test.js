// Unit tests for slice C3D: Chola Empire 3D character figures (docs/specs/character-sets-3d.product.md, 3D-D32 to 3D-D37).
// Run: sh scripts/build.sh && node --test tests/c3d.test.js
// The figures are built here from the shipped files (www/vendor/three.min.js, www/js/ramayana3d.js, www/js/mahabharata3d.js,
// www/js/panchatantra3d.js, www/js/greek3d.js, www/js/norse3d.js, www/js/egypt3d.js, www/js/chola3d.js) in a plain VM, with
// no browser: the geometry is measured, not drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '../www');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'vendor/three.min.js'), 'utf8'), ctx);
for (const f of ['ramayana3d', 'mahabharata3d', 'panchatantra3d', 'greek3d', 'norse3d', 'egypt3d']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js/' + f + '.js'), 'utf8'), ctx);
let missing = null; // before the slice there is no chola3d.js: every Chola Empire test then fails on its own
try { vm.runInContext(fs.readFileSync(path.join(WWW, 'js/chola3d.js'), 'utf8'), ctx); } catch (e) { missing = e; }
const R = vm.runInContext('Rama3D', ctx), T = vm.runInContext('THREE', ctx);

const SET = 'chola';
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NAME = { w: { k: 'Raja Raja Chola', q: 'Kundavai', r: 'Thanjavur temple', b: 'Royal scholar', n: 'War elephant', p: 'Chola soldier' },
  b: { k: 'Chalukya king', q: 'Chalukya queen', r: 'Kalyani fort', b: 'Minister', n: 'Cavalry', p: 'Chalukya soldier' } };
// the figure scale on the board per role (FIG_SCALE in src/js/board3d.js)
const FIG_SCALE = { k: 0.86, q: 0.84, r: 0.8, b: 0.8, n: 0.82, p: 0.7 };
// the people standing on their own feet (3D-D32): skin tones on the arms and chest
const PEOPLE = ['wk', 'wq', 'wb', 'wp', 'bk', 'bq', 'bb', 'bp'];
// the riders (3D-D34): a mahout on the war elephant, a horseman on the horse
const RIDERS = ['wn', 'bn'];
// lower and wider figures (criterion 2): the knights and the fort
const LOW = ['wn', 'bn', 'br'];

// What the base commit (bad3785) built for Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths, Norse Sagas and
// Ancient Egypt: part keys in order, triangles and height. Criterion 5: the other figure sets must build exactly the same.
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
  norsebp: ['fur,skin,iron,eye,white,hair,lip,beard,helmet,horn,ice', 10694, 1.136],
  egyptwk: ['kilt,skin,gold,collar,eye,white,hair,lip,nemes,nemes2,beard,crook,flail', 12650, 1.032],
  egyptwq: ['gold,wing3,wing,wing2,dress,skin,collar,hair,eye,white,lip,throne', 11824, 1.19],
  egyptwr: ['base,band,stone,gold,door', 68, 1],
  egyptwb: ['kilt,skin,gold,collar,ibis,wig,mask,eye,white,beak,pen,ankh', 10652, 0.989],
  egyptwn: ['kilt,skin,gold,collar,falcon,wig,falconL,eye,white,falconD,beak,crownR,crownW,was,ankh', 11810, 1.204],
  egyptwp: ['kilt,skin,gold,collar,eye,white,hair,lip,cloth,cloth2,shield,rim,scarab,wood,spearhead', 10940, 1.029],
  egyptbk: ['kilt,skin,gold,collar,setHead,snout,eye,white,ear,was', 8502, 1.152],
  egyptbq: ['dress,gold,skin,collar,hair,eye,white,lip,scorp,ankh', 13702, 1.183],
  egyptbr: ['plinth,gold,lion,nemes,nemes2,white,eye', 5450, 0.904],
  egyptbb: ['serpent,gold,ring,mouth,teeth,eye,white,tongue', 7696, 0.964],
  egyptbn: ['kilt,skin,gold,collar,jackal,wig,nose,eye,white,earIn,was', 10370, 1.132],
  egyptbp: ['wrap,wrap2,eye,lip,collar,gold,arm', 9216, 0.976]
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
const size = (b) => [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
// the widest gap between neighbouring values: two clusters (two tusks, two ears) leave a clear gap
function gap(vals) { const s = vals.slice().sort((a, b) => a - b); let g = 0; for (let i = 1; i < s.length; i++) g = Math.max(g, s[i] - s[i - 1]); return g; }
// how many clusters the values fall into, a cluster ending where the next value is more than g away
function groups(vals, g) { const s = vals.slice().sort((a, b) => a - b); let n = s.length ? 1 : 0; for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > g) n++; return n; }
// the width (along x) and depth (along z) of a set of points between two heights
function widthAt(pts, y0, y1) { const q = pts.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[0]); return q.length ? Math.max(...q) - Math.min(...q) : 0; }
function depthAt(pts, y0, y1) { const q = pts.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[2]); return q.length ? Math.max(...q) - Math.min(...q) : 0; }
// the shortest distance from a part's box to the figure's skin (a thing held in the hand touches the hand)
function held(c, t, key) {
  const b = boxOf([part(c, t, key)]), skin = verts([part(c, t, 'skin')]);
  return Math.min(...skin.map((v) => b.distanceToPoint(new T.Vector3(v[0], v[1], v[2]))));
}
const all = {};
// A figure, built once. Only for a set that says it has figures.
const fig = (set, c, t) => { assert.ok(!missing && R.has(set), set + ' has 3D figures' + (missing ? ' (' + missing.code + ')' : '')); return all[set + c + t] || (all[set + c + t] = R.build(T, c, t, set)); };
const part = (c, t, key) => { const p = fig(SET, c, t).find((q) => q.key === key); assert.ok(p, NAME[c][t] + ': has a ' + key); return p; };
const has = (c, t, key) => fig(SET, c, t).some((q) => q.key === key);
const height = (c, t) => boxOf(fig(SET, c, t)).max.y;
const is = (p, f) => f(hsl(p.color), p);
const FACE = new Set(['eye', 'white', 'lip', 'tilak', 'kumkum', 'mouth', 'eyeA']);
const GOLD = (h, p) => h.h >= 35 && h.h <= 52 && h.s >= 0.45 && h.l >= 0.35 && (!p || p.metal >= 0.5);
const SAFF = (h) => h.h >= 16 && h.h <= 34 && h.s >= 0.6 && h.l >= 0.4 && h.l <= 0.65;
const RED = (h) => (h.h <= 12 || h.h >= 345) && h.s >= 0.45 && h.l >= 0.25 && h.l <= 0.6;
const TEAL = (h) => h.h >= 160 && h.h <= 195 && h.s >= 0.3 && h.l >= 0.1 && h.l <= 0.5;
const SILVERG = (h, p) => h.h >= 95 && h.h <= 175 && h.s >= 0.06 && h.s <= 0.4 && h.l >= 0.5 && h.l <= 0.85 && (!p || p.metal >= 0.3);
const LINEN = (h) => h.s <= 0.45 && h.l >= 0.86;
const DARK = (h) => h.l <= 0.16;
const SKIN = (h) => h.h >= 12 && h.h <= 42 && h.s >= 0.2 && h.l >= 0.22 && h.l <= 0.8;

// Criterion 1
test('Chola Empire has 3D figures, and the sets that had them still do', () => {
  assert.equal(R.has('chola'), true);
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt']) assert.equal(R.has(s), true, s);
  for (const s of ['classic', undefined]) assert.equal(R.has(s), false, String(s)); // not Wizard, Dragon or Heroes: they have figures since W3D, D3D and H3D
});

test('all 12 Chola Empire colour and role pairs build a figure, every part with real geometry and a colour', () => {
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

// Criterion 2: about 1 unit tall; the knights and the fort may be lower and wider, but no lower than the pawns
test('each figure stands about 1 unit tall on the ground and fits the pedestal; the knights and the fort are no lower than the pawns', () => {
  const pawnTop = Math.max(height('w', 'p') * FIG_SCALE.p, height('b', 'p') * FIG_SCALE.p); // on the board
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = fig(SET, c, t), b = boxOf(parts), who = NAME[c][t];
    if (LOW.includes(c + t)) assert.ok(b.max.y * FIG_SCALE[t] >= pawnTop && b.max.y <= 1.6, who + ': ' + (b.max.y * FIG_SCALE[t]).toFixed(3) + ' on the board, the pawns ' + pawnTop.toFixed(3));
    else assert.ok(b.max.y >= 0.95 && b.max.y <= 1.6, who + ': height ' + b.max.y.toFixed(3));
    assert.ok(b.min.y >= -0.04 && b.min.y <= 0.03, who + ': stands on the ground (lowest point ' + b.min.y.toFixed(3) + ')');
    assert.ok(b.min.x >= -0.72 && b.max.x <= 0.72, who + ': width ' + b.min.x.toFixed(2) + ' to ' + b.max.x.toFixed(2));
    assert.ok(b.min.z >= -0.5 && b.max.z <= 0.5, who + ': depth ' + b.min.z.toFixed(2) + ' to ' + b.max.z.toFixed(2));
    // what touches the ground stays on the pedestal (radius 0.3 for a 0.8 scale figure is 0.375 in figure units)
    let far = 0; each(parts, (x, y, z) => { if (y < 0.05) far = Math.max(far, Math.hypot(x, z)); });
    assert.ok(far <= 0.45, who + ': feet, robes, bases and legs on the pedestal (' + far.toFixed(3) + ')');
  }
  for (const ct of LOW) { const b = boxOf(fig(SET, ct[0], ct[1])); assert.ok(Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) >= 0.5, NAME[ct[0]][ct[1]] + ': wide'); }
});

test('each figure faces the player (+z): the eyes are on the front, the temple’s and the fort’s doors too', () => {
  const FRONT = { wr: 'door', br: 'door' };
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const who = NAME[c][t], key = FRONT[c + t] || 'eye', p = part(c, t, key);
    let z = 0, n = 0; each([p], (x, y, zz) => { z += zz; n++; });
    assert.ok(z / n > 0.02, who + ': the ' + key + ' is on the front (' + (z / n).toFixed(3) + ')');
  }
});

// Criterion 2
test('white and black of the same role are clearly different: another character, lighter against darker', () => {
  const NOT_MAIN = new Set(['gold', 'gem', 'gem2', 'eye', 'white', 'lip', 'hair', 'skin', 'door', 'tiger', 'stripe', 'boar', 'tusk', 'eyeA', 'kumkum', 'ash', 'jasmine', 'brass']);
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

// 3D-D32: painted like the Mahabharata set; the Cholas in saffron, red and gold, the Chalukyas in teal and silver-green
test('3D-D32: the Cholas wear saffron, red and gold; the Chalukyas teal, silver-green and gold; the people have skin tones', () => {
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t), cw = w.filter((p) => !FACE.has(p.key)), cb = b.filter((p) => !FACE.has(p.key));
    assert.ok(w.some((p) => p.key === 'gold' && is(p, GOLD)), NAME.w[t] + ': gold');
    assert.ok(cw.some((p) => is(p, SAFF) || is(p, RED)), NAME.w[t] + ': saffron or red');
    assert.ok(!w.some((p) => is(p, TEAL)), NAME.w[t] + ': no teal on the Chola side');
    assert.ok(b.some((p) => p.key === 'gold' && is(p, GOLD)), NAME.b[t] + ': gold');
    assert.ok(cb.some((p) => is(p, TEAL)), NAME.b[t] + ': teal');
    assert.ok(cb.some((p) => is(p, SILVERG)), NAME.b[t] + ': silver-green');
    assert.ok(!cb.some((p) => is(p, SAFF) || is(p, RED)), NAME.b[t] + ': no saffron or red on the Chalukya side');
  }
  for (const t of ['k', 'q', 'n', 'p']) { const cw = fig(SET, 'w', t).filter((p) => !FACE.has(p.key)); assert.ok(cw.some((p) => is(p, SAFF)) && cw.some((p) => is(p, RED)), NAME.w[t] + ': saffron and red'); }
  for (const ct of PEOPLE.concat(RIDERS)) {
    const skin = fig(SET, ct[0], ct[1]).find((p) => p.key === 'skin'), who = NAME[ct[0]][ct[1]];
    assert.ok(skin, who + ': has skin');
    assert.ok(is(skin, SKIN), who + ': a skin tone (' + skin.color + ')');
    if (RIDERS.includes(ct)) continue;
    let w = 0; each([skin], (x, y) => { if (y > 0.35 && y < 0.7) w = Math.max(w, Math.abs(x)); });
    assert.ok(w >= 0.15, who + ': arms and a body, not a head alone (' + w.toFixed(3) + ')');
  }
  for (const ct of PEOPLE.concat(RIDERS)) assert.ok(has(ct[0], ct[1], 'lip') && has(ct[0], ct[1], 'hair'), NAME[ct[0]][ct[1]] + ': a painted face');
});

// 3D-D35: the Chola tiger on Chola shields and flags, the Chalukya boar (varaha) on Chalukya ones
// an emblem on the front of what carries it: inside its outline, on the side facing the player, an animal seen side on
function emblem(c, t, key, on) {
  const who = NAME[c][t], e = part(c, t, key), eb = boxOf([e]), hb = boxOf([part(c, t, on)]);
  hb.expandByScalar(0.012);
  assert.ok(hb.containsPoint(eb.min) && hb.containsPoint(eb.max), who + ': the ' + key + ' sits on the ' + on);
  assert.ok(center(eb)[2] > center(hb)[2], who + ': the ' + key + ' on the front of the ' + on);
  const [w, h] = size(eb);
  assert.ok(w >= 1.15 * h && w >= 0.06, who + ': the ' + key + ' seen side on, long and low (' + w.toFixed(3) + ' by ' + h.toFixed(3) + ')');
  return e;
}
test('3D-D35: a striped tiger on the Chola soldier’s shield and on the war elephant’s flag; a boar on the Chalukya soldier’s shield, the king’s banner and the fort’s flag', () => {
  for (const [c, t, on] of [['w', 'p', 'shield'], ['w', 'n', 'flag']]) {
    const tg = emblem(c, t, 'tiger', on), st = part(c, t, 'stripe'), sb = boxOf([st]), tb = boxOf([tg]).expandByScalar(0.01);
    assert.ok(is(tg, SAFF), NAME[c][t] + ': an orange tiger (' + tg.color + ')');
    assert.ok(is(st, DARK) && tb.containsPoint(sb.min) && tb.containsPoint(sb.max), NAME[c][t] + ': dark stripes on the tiger');
    assert.ok(groups(verts([st]).map((v) => v[0]), 0.004) >= 3, NAME[c][t] + ': three or more stripes');
    assert.ok(!has(c, t, 'boar'), NAME[c][t] + ': no boar on the Chola side');
  }
  for (const [c, t, on] of [['b', 'p', 'shield'], ['b', 'k', 'banner'], ['b', 'r', 'flag']]) {
    const bo = emblem(c, t, 'boar', on);
    assert.ok(is(bo, GOLD), NAME[c][t] + ': a gold boar (' + bo.color + ')');
    const tusk = boxOf([part(c, t, 'tusk')]), bb = boxOf([bo]).expandByScalar(0.012);
    assert.ok(bb.containsPoint(tusk.min) && bb.containsPoint(tusk.max) && is(part(c, t, 'tusk'), (h) => h.l >= 0.8), NAME[c][t] + ': the boar has pale tusks');
    assert.ok(!has(c, t, 'tiger'), NAME[c][t] + ': no tiger on the Chalukya side');
  }
  for (const t of ROLES) { assert.ok(!has('w', t, 'boar'), NAME.w[t] + ': no boar'); assert.ok(!has('b', t, 'tiger'), NAME.b[t] + ': no tiger'); }
});

// The cast table: what a player must see on each figure
test('the cast: Raja Raja Chola wears a tall kireedam crown, gold jewellery and a silk veshti, and holds a sword', () => {
  const eye = boxOf([part('w', 'k', 'eye')]), crown = verts([part('w', 'k', 'gold')], (x, y) => y >= eye.max.y + 0.07);
  const cy = crown.map((v) => v[1]), top = Math.max(...cy), bottom = Math.min(...cy);
  assert.ok(top - bottom >= 0.3, 'Raja Raja Chola: a tall crown (' + (top - bottom).toFixed(3) + ')');
  assert.ok(widthAt(crown, top - 0.08, top) <= 0.5 * widthAt(crown, bottom, bottom + 0.06), 'Raja Raja Chola: the kireedam rises to a point');
  const rama = boxOf(R.build(T, 'w', 'k', 'ramayana').filter((p) => p.key === 'gold')).max.y - boxOf(R.build(T, 'w', 'k', 'ramayana').filter((p) => p.key === 'eye')).max.y;
  assert.ok(top - eye.max.y >= rama + 0.05, 'Raja Raja Chola: a taller crown than Rama’s');
  const gold = verts([part('w', 'k', 'gold')]);
  assert.ok(widthAt(gold.filter((v) => v[2] >= 0.1), 0.48, 0.66) >= 0.14, 'Raja Raja Chola: necklaces on his chest');
  assert.ok(gold.some((v) => Math.abs(v[0]) >= 0.17 && v[1] >= 0.45 && v[1] <= 0.6), 'Raja Raja Chola: armlets');
  const v = part('w', 'k', 'veshti'), vb = boxOf([v]);
  assert.ok((is(v, SAFF) || is(v, RED)) && vb.min.y <= 0.03 && vb.max.y >= 0.38 && vb.max.y <= 0.5, 'Raja Raja Chola: a saffron silk veshti from the waist to the feet');
  assert.ok(part('w', 'k', 'veshti').rough <= 0.5, 'Raja Raja Chola: silk, with a sheen');
  assert.ok(boxOf([part('w', 'k', 'border')]).min.y <= 0.06, 'Raja Raja Chola: a border at the hem');
  const sw = boxOf([part('w', 'k', 'steel')]);
  assert.ok(Math.max(...size(sw)) >= 0.3 && held('w', 'k', 'steel') <= 0.03, 'Raja Raja Chola: a sword in his hand');
});

test('the cast: Kundavai wears a silk saree with jasmine in her hair, and holds a lit brass standing lamp, not Draupadi’s clay lamp', () => {
  const s = part('w', 'q', 'saree'), sb = boxOf([s]);
  assert.ok((is(s, RED) || is(s, SAFF)) && sb.min.y <= 0.03 && sb.max.y >= 0.4, 'Kundavai: a long silk saree');
  const eye = boxOf([part('w', 'q', 'eye')]), j = part('w', 'q', 'jasmine'), jb = boxOf([j]);
  assert.ok(is(j, (h) => h.l >= 0.88), 'Kundavai: white jasmine');
  assert.ok(jb.max.z <= 0.02 && jb.max.y >= eye.min.y && jb.min.y >= eye.min.y - 0.3 && jb.max.x - jb.min.x >= 0.1, 'Kundavai: the jasmine round the hair at the back of her head');
  assert.ok(groups(verts([j]).map((v) => Math.atan2(v[1] - center(jb)[1], v[0])), 0.05) >= 1 && tris([j]) >= 600, 'Kundavai: many jasmine buds');
  const br = part('w', 'q', 'brass'), bb = boxOf([br]), bv = verts([br]);
  assert.ok(is(br, GOLD), 'Kundavai: a brass lamp (' + br.color + ')');
  assert.ok(bb.min.y <= 0.03 && bb.max.y - bb.min.y >= 0.55, 'Kundavai: a tall standing lamp, from the ground (' + (bb.max.y - bb.min.y).toFixed(3) + ' tall)');
  assert.ok(widthAt(bv, 0.03, 0.06) >= 0.1 && widthAt(bv, 0.3, 0.34) <= 0.05, 'Kundavai: the lamp’s wide foot and slim stem');
  assert.ok(Math.abs(center(bb)[0]) >= 0.15, 'Kundavai: the lamp stands at her side');
  assert.ok(held('w', 'q', 'brass') <= 0.01, 'Kundavai: she holds the lamp');
  const fl = part('w', 'q', 'lampF'), fv = verts([fl]), fb = boxOf([fl]), cx = center(bb)[0], cz = center(bb)[2];
  assert.ok(is(fl, (h) => h.l >= 0.5 && h.h >= 30 && h.h <= 60), 'Kundavai: yellow flames');
  assert.ok(fb.min.y >= bb.max.y - 0.3 && fb.max.y <= bb.max.y, 'Kundavai: the flames on the lamp’s top, under its finial');
  assert.ok(groups(fv.map((v) => Math.atan2(v[2] - cz, v[0] - cx)), 0.3) >= 4, 'Kundavai: a lamp with several wicks lit (' + groups(fv.map((v) => Math.atan2(v[2] - cz, v[0] - cx)), 0.3) + ')');
  const dr = R.build(T, 'w', 'q', 'mahabharata'), db = boxOf(dr.filter((p) => p.key === 'diyaC'));
  assert.ok(!has('w', 'q', 'diyaC') && db.min.y >= 0.3 && db.max.y - db.min.y <= 0.15, 'Draupadi holds a small clay lamp up; Kundavai’s lamp stands on the ground');
});

test('the cast: the Thanjavur temple is a vimana: a stepped pyramid tower with a round dome and a finial on top, on a base; not a gopuram', () => {
  const base = boxOf([part('w', 'r', 'base')]), st = verts([part('w', 'r', 'stone'), part('w', 'r', 'stone2')]), sb = boxOf([part('w', 'r', 'stone'), part('w', 'r', 'stone2')]);
  assert.ok(base.min.y <= 0.01 && base.max.y <= 0.13 && base.max.x - base.min.x >= sb.max.x - sb.min.x, 'Thanjavur temple: on a base, wider than the tower');
  assert.ok(is(part('w', 'r', 'kaavi'), RED), 'Thanjavur temple: a red band round the base');
  const dome = part('w', 'r', 'dome'), dm = boxOf([dome]);
  // the tower: from the shrine walls up to the dome, square tiers, each one narrower than the one below
  // the width and depth at each height where the tower has corners
  const y0 = sb.min.y + 0.36, y1 = dm.min.y - 0.02, lv = {};
  st.filter((v) => v[1] >= y0 && v[1] <= y1).forEach((v) => { const y = v[1].toFixed(3); (lv[y] = lv[y] || []).push(v); });
  const w = Object.keys(lv).sort((a, b) => a - b).map((y) => [widthAt(lv[y], -1, 9), depthAt(lv[y], -1, 9)]), n = w.length - 1;
  for (let i = 1; i <= n; i++) assert.ok(w[i][0] <= w[i - 1][0] + 0.001, 'Thanjavur temple: the tower narrows as it rises (' + w.map((x) => x[0].toFixed(2)).join(' ') + ')');
  assert.ok(new Set(w.map((x) => x[0].toFixed(2))).size >= 5, 'Thanjavur temple: stepped, tier on tier');
  assert.ok(w[n][0] <= 0.55 * w[0][0], 'Thanjavur temple: a pyramid tower');
  w.forEach((x) => assert.ok(Math.abs(x[0] - x[1]) <= 0.1 * x[0] + 0.01, 'Thanjavur temple: square tiers, as deep as wide'));
  assert.ok(y1 - y0 >= 0.4, 'Thanjavur temple: a tall tower');
  // the dome: round, on top of the tower
  const dv = verts([dome]), mid = (dm.min.y + dm.max.y) / 2, ring = dv.filter((v) => Math.abs(v[1] - mid) <= 0.02), cx = center(dm)[0], cz = center(dm)[2];
  const rr = ring.map((v) => Math.hypot(v[0] - cx, v[2] - cz));
  assert.ok(Math.max(...rr) <= 1.1 * Math.min(...rr) && new Set(ring.map((v) => Math.round(Math.atan2(v[2] - cz, v[0] - cx) * 10))).size >= 16, 'Thanjavur temple: a round dome, not a barrel roof');
  assert.ok(dm.min.y >= sb.max.y - 0.05 && Math.abs(size(dm)[0] - size(dm)[2]) <= 0.01, 'Thanjavur temple: the dome sits on top of the tower');
  const gold = verts([part('w', 'r', 'gold')]), gtop = Math.max(...gold.map((v) => v[1]));
  assert.ok(Math.abs(gtop - height('w', 'r')) <= 0.001 && widthAt(gold, dm.max.y, 9) <= 0.09 && widthAt(gold, dm.max.y, 9) > 0, 'Thanjavur temple: one gold finial on the dome');
  assert.ok(hsl(part('w', 'r', 'door').color).l <= 0.2, 'Thanjavur temple: a dark shrine door');
});

test('the cast: the Royal scholar wears a white veshti and shoulder cloth, sacred ash on his forehead, and holds a palm-leaf manuscript', () => {
  const v = part('w', 'b', 'veshti'), vb = boxOf([v]);
  assert.ok(is(v, LINEN) && vb.min.y <= 0.03 && vb.max.y >= 0.38, 'Royal scholar: a white veshti');
  const sh = part('w', 'b', 'shawl'), shv = verts([sh]), sb = boxOf([sh]);
  assert.ok(is(sh, LINEN) && sb.min.y <= 0.45 && sb.max.y >= 0.6, 'Royal scholar: a white shoulder cloth across his chest');
  const hi = shv.filter((p) => p[1] >= sb.max.y - 0.06 && p[2] > 0), lo = shv.filter((p) => p[1] <= sb.min.y + 0.06 && p[2] > 0);
  const mx = (q) => q.reduce((a, p) => a + p[0], 0) / q.length;
  assert.ok(Math.abs(mx(hi) - mx(lo)) >= 0.08, 'Royal scholar: the cloth over one shoulder, slanting across');
  const eye = boxOf([part('w', 'b', 'eye')]), ash = part('w', 'b', 'ash'), av = verts([ash], (x, y, z) => z > 0.1 && y > eye.max.y);
  assert.ok(is(ash, (h) => h.l >= 0.8 && h.s <= 0.25), 'Royal scholar: white ash');
  assert.ok(av.length && widthAt(av, -1, 9) >= 0.08, 'Royal scholar: ash marks across his forehead');
  assert.ok(groups(av.map((p) => p[1]), 0.004) >= 3, 'Royal scholar: three lines of ash (' + groups(av.map((p) => p[1]), 0.004) + ')');
  assert.ok(is(part('w', 'b', 'kumkum'), RED) && boxOf([part('w', 'b', 'kumkum')]).min.y >= eye.max.y, 'Royal scholar: a red dot on the ash');
  const lf = part('w', 'b', 'leaf'), lb = boxOf([lf]), d = size(lb).sort((a, b) => a - b);
  assert.ok(is(lf, (h) => h.h >= 30 && h.h <= 60 && h.l >= 0.5 && h.l <= 0.85), 'Royal scholar: pale palm leaves (' + lf.color + ')');
  assert.ok(d[2] >= 0.18 && d[0] <= 0.06, 'Royal scholar: long narrow leaves, a manuscript');
  assert.ok(boxOf([part('w', 'b', 'wood')]).intersectsBox(lb.clone().expandByScalar(0.01)), 'Royal scholar: wooden covers on the leaves');
  assert.ok(held('w', 'b', 'leaf') <= 0.03 && lb.max.z >= 0.15, 'Royal scholar: held up in front of him');
  assert.ok(!fig(SET, 'w', 'b').some((p) => /turban|helmet|crown/.test(p.key)), 'Royal scholar: bare-headed, his hair tied');
});

test('the cast: the War elephant wears a decorated cloth, a mahout rides on its neck with a tiger flag; not the Royal Ivory elephant', () => {
  const hide = part('w', 'n', 'hide'), hv = verts([hide]), hb = boxOf([hide]);
  assert.ok(is(hide, (h) => h.s <= 0.14 && h.l >= 0.3 && h.l <= 0.6), 'War elephant: grey (' + hide.color + ')');
  const feet = hv.filter((v) => v[1] <= 0.03);
  assert.ok(widthAt(feet, -1, 9) >= 0.2 && depthAt(feet, -1, 9) >= 0.15, 'War elephant: four legs on the ground');
  assert.ok(hv.some((v) => v[1] >= 0.08 && v[1] <= 0.3 && Math.hypot(v[0], v[2]) >= 0.32), 'War elephant: a trunk hanging in front');
  const tusk = part('w', 'n', 'tusk'), tv = verts([tusk]);
  // two tusks: apart along some line across the ground (the elephant is turned to the player)
  const apart = Math.max(...[...Array(12).keys()].map((i) => { const a = i * Math.PI / 12; return gap(tv.map((v) => v[0] * Math.cos(a) + v[2] * Math.sin(a))); }));
  assert.ok(is(tusk, (h) => h.l >= 0.85) && apart >= 0.04, 'War elephant: two white tusks (' + apart.toFixed(3) + ' apart)');
  const cl = part('w', 'n', 'cloth'), cb = boxOf([cl]);
  assert.ok(is(cl, RED) && cb.max.y >= 0.7 && cb.min.y <= 0.5 && cb.max.y <= hb.max.y + 0.05, 'War elephant: a red cloth over its back and down its sides');
  assert.ok(boxOf([part('w', 'n', 'cloth2')]).intersectsBox(cb) && is(part('w', 'n', 'cloth2'), SAFF), 'War elephant: saffron on the cloth');
  const plate = boxOf([part('w', 'n', 'plate')]);
  assert.ok(is(part('w', 'n', 'plate'), GOLD) && plate.max.y - plate.min.y >= 0.12, 'War elephant: a gold plate on its forehead');
  // the mahout: a man sitting on the neck, his head above the elephant
  const sk = boxOf([part('w', 'n', 'skin')]), eye = boxOf([part('w', 'n', 'eye')]);
  assert.ok(sk.min.y >= 0.55 && eye.min.y >= hb.max.y + 0.05, 'War elephant: the mahout sits up on its neck');
  assert.ok(has('w', 'n', 'turban'), 'War elephant: the mahout wears a turban');
  const fl = boxOf([part('w', 'n', 'flag')]), pole = boxOf([part('w', 'n', 'pole')]);
  assert.ok(is(part('w', 'n', 'flag'), RED) && fl.min.y >= hb.max.y, 'War elephant: a red flag held high');
  assert.ok(held('w', 'n', 'pole') <= 0.02 && pole.max.y >= fl.max.y - 0.02, 'War elephant: the mahout holds the flag pole');
  const ri = R.build(T, 'w', 'r', 'royal');
  assert.notEqual(fig(SET, 'w', 'n').map((p) => p.key).join(), ri.map((p) => p.key).join(), 'built differently from the Royal Ivory elephant');
  assert.ok(Math.abs(hsl(hide.color).s - hsl(ri.find((p) => p.key === 'ivory').color).s) >= 0.3, 'grey, not ivory');
  assert.ok(!fig(SET, 'w', 'n').some((p) => /howdah|canopy|dome|paint/.test(p.key)), 'War elephant: no howdah, unlike the Royal Ivory elephant');
});

test('the cast: the Chola soldier has a turban, a round tiger shield and a spear, and does not look like the other pawns', () => {
  const eye = boxOf([part('w', 'p', 'eye')]), tu = part('w', 'p', 'turban'), tb = boxOf([tu]);
  assert.ok(tb.min.y >= eye.min.y - 0.02 && (is(tu, RED) || is(tu, SAFF)), 'Chola soldier: a red or saffron turban on his head');
  assert.ok(!fig(SET, 'w', 'p').some((p) => /helmet|crest/.test(p.key)), 'Chola soldier: a turban, no helmet');
  const sh = boxOf([part('w', 'p', 'shield')]), [sx, sy] = size(sh);
  assert.ok(sy >= 0.85 * sx && sy <= 1.15 * sx && sx >= 0.24, 'Chola soldier: a big round shield');
  assert.ok(is(part('w', 'p', 'shield'), RED), 'Chola soldier: a red shield');
  const wood = boxOf([part('w', 'p', 'wood')]), head = boxOf([part('w', 'p', 'steel')]);
  assert.ok(wood.max.y - wood.min.y >= 0.6 && head.min.y >= wood.max.y - 0.05, 'Chola soldier: a spear, its point at the top');
  assert.ok(held('w', 'p', 'wood') <= 0.02, 'Chola soldier: holds the spear');
  assert.ok(boxOf([part('w', 'p', 'veshti')]).min.y >= 0.18 && verts([part('w', 'p', 'skin')], (x, y) => y <= 0.1).length > 0, 'Chola soldier: bare legs and feet below a short veshti');
  const keys = (s, c, t) => R.build(T, c, t, s).map((p) => p.key).join(), g = keys(SET, 'w', 'p');
  for (const [s, c] of [['mahabharata', 'w'], ['mahabharata', 'b'], ['ramayana', 'w'], ['ramayana', 'b'], ['royal', 'w'], ['greek', 'w'], ['norse', 'w'], ['egypt', 'w']]) assert.notEqual(g, keys(s, c, 'p'), 'the Chola soldier is built differently from the ' + s + ' ' + c + ' pawn');
  const pandava = R.build(T, 'w', 'p', 'mahabharata').filter((p) => p.key === 'skin');
  assert.equal(verts(pandava, (x, y) => y <= 0.25).length, 0, 'the Pandava warrior has a long robe, no bare legs');
});

test('the cast: the Chalukya king wears a crown and teal silk, with a sword and a boar banner', () => {
  const eye = boxOf([part('b', 'k', 'eye')]), crown = verts([part('b', 'k', 'gold')], (x, y, z) => y >= eye.max.y + 0.07 && Math.hypot(x, z) <= 0.25); // on his head, not the banner’s finial
  const cy = crown.map((v) => v[1]), top = Math.max(...cy), bottom = Math.min(...cy);
  assert.ok(top - bottom >= 0.08, 'Chalukya king: a crown on his head');
  const rrc = verts([part('w', 'k', 'gold')], (x, y, z) => y >= boxOf([part('w', 'k', 'eye')]).max.y + 0.07 && Math.hypot(x, z) <= 0.25).map((v) => v[1]);
  assert.ok(top - bottom <= 0.75 * (Math.max(...rrc) - Math.min(...rrc)), 'Chalukya king: a lower crown than Raja Raja Chola’s kireedam');
  assert.ok(widthAt(crown, top - 0.06, top) >= 0.14, 'Chalukya king: a broad crown, not rising to a point');
  const s = part('b', 'k', 'silk'), sb = boxOf([s]);
  assert.ok(is(s, TEAL) && sb.min.y <= 0.03 && sb.max.y >= 0.6, 'Chalukya king: teal silk, from the feet to the chest');
  const sw = boxOf([part('b', 'k', 'steel')]);
  assert.ok(Math.max(...size(sw)) >= 0.3 && held('b', 'k', 'steel') <= 0.03, 'Chalukya king: a sword in his hand');
  const pole = boxOf([part('b', 'k', 'pole')]), ban = boxOf([part('b', 'k', 'banner')]);
  assert.ok(pole.max.y - pole.min.y >= 0.9 && held('b', 'k', 'pole') <= 0.02, 'Chalukya king: holds a tall banner pole');
  assert.ok(ban.min.y >= 0.7 && ban.max.y <= pole.max.y + 0.02 && is(part('b', 'k', 'banner'), TEAL), 'Chalukya king: a teal banner at the top of the pole');
});

test('the cast: the Chalukya queen wears a teal saree, a large jewelled necklace and a crown', () => {
  const s = part('b', 'q', 'saree'), sb = boxOf([s]);
  assert.ok(is(s, TEAL) && sb.min.y <= 0.03 && sb.max.y >= 0.4, 'Chalukya queen: a long teal saree');
  const neck = (c) => verts([part(c, 'q', 'gold')], (x, y, z) => y >= 0.45 && y <= 0.68 && z >= 0.08 && Math.abs(x) <= 0.17); // the chest: above the belt, not the bangles
  const q = neck('b'), k = neck('w');
  assert.ok(widthAt(q, -1, 9) >= 0.2 && Math.min(...q.map((v) => v[1])) <= 0.5, 'Chalukya queen: a large necklace, wide and long on her chest (' + widthAt(q, -1, 9).toFixed(3) + ')');
  assert.ok(widthAt(q, -1, 9) >= widthAt(k, -1, 9) + 0.04, 'Chalukya queen: a larger necklace than Kundavai’s');
  const gems = fig(SET, 'b', 'q').filter((p) => /^gem/.test(p.key)), gv = verts(gems, (x, y, z) => y >= 0.42 && y <= 0.66 && z >= 0.1);
  assert.ok(groups(gv.map((v) => v[0]), 0.006) >= 5, 'Chalukya queen: jewels set along the necklace');
  const eye = boxOf([part('b', 'q', 'eye')]), crown = verts([part('b', 'q', 'gold')], (x, y) => y >= eye.max.y + 0.07);
  assert.ok(crown.length && Math.max(...crown.map((v) => v[1])) - Math.min(...crown.map((v) => v[1])) >= 0.06, 'Chalukya queen: a crown');
  assert.ok(!has('b', 'q', 'jasmine') && !has('b', 'q', 'brass'), 'Chalukya queen: not dressed like Kundavai');
});

test('the cast: the Kalyani fort has stone walls, round bastions, a gate and a boar flag', () => {
  const wall = part('b', 'r', 'wall'), wb = boxOf([wall]);
  assert.ok(is(wall, (h) => h.s <= 0.3 && h.l >= 0.25 && h.l <= 0.6) && wb.min.y <= 0.03 && size(wb)[0] >= 0.4, 'Kalyani fort: stone walls');
  const bas = part('b', 'r', 'bastion'), bv = verts([bas]), bb = boxOf([bas]);
  assert.ok(groups(bv.map((v) => v[0]), 0.05) >= 2 && bb.max.y >= wb.max.y + 0.03, 'Kalyani fort: two or more bastions, taller than the walls');
  const one = bv.filter((v) => v[0] > 0.12 && v[2] > 0 && Math.abs(v[1] - 0.2) <= 0.02), c1 = [(Math.max(...one.map((v) => v[0])) + Math.min(...one.map((v) => v[0]))) / 2, (Math.max(...one.map((v) => v[2])) + Math.min(...one.map((v) => v[2]))) / 2];
  const rr = one.map((v) => Math.hypot(v[0] - c1[0], v[2] - c1[1]));
  assert.ok(rr.length >= 8 && Math.max(...rr) <= 1.1 * Math.min(...rr), 'Kalyani fort: round bastions');
  const door = boxOf([part('b', 'r', 'door')]);
  assert.ok(Math.abs(center(door)[0]) <= 0.03 && door.min.y <= 0.08 && size(door)[1] >= 0.14 && hsl(part('b', 'r', 'door').color).l <= 0.2, 'Kalyani fort: a dark gate in the middle of the front wall');
  const fl = boxOf([part('b', 'r', 'flag')]);
  assert.ok(fl.min.y >= bb.max.y && is(part('b', 'r', 'flag'), TEAL), 'Kalyani fort: a teal flag flying above the fort');
});

test('the cast: the Minister wears a turban and a teal robe, and holds a scroll and a writing stylus', () => {
  const eye = boxOf([part('b', 'b', 'eye')]), tu = boxOf([part('b', 'b', 'turban')]);
  assert.ok(tu.min.y >= eye.min.y - 0.02 && tu.max.y >= eye.max.y + 0.12, 'Minister: a turban on his head');
  assert.ok(!fig(SET, 'b', 'b').some((p) => /helmet|crown/.test(p.key)), 'Minister: no crown, no helmet');
  const r = part('b', 'b', 'robe'), rb = boxOf([r]);
  assert.ok(is(r, TEAL) && rb.min.y <= 0.03 && rb.max.y >= 0.6, 'Minister: a long teal robe');
  const sc = part('b', 'b', 'scroll'), sb = boxOf([sc]);
  assert.ok(is(sc, (h) => h.l >= 0.75) && Math.max(...size(sb)) >= 0.1 && held('b', 'b', 'scroll') <= 0.02, 'Minister: a pale scroll in his hand');
  const st = boxOf([part('b', 'b', 'stylus')]), d = size(st).sort((a, b) => a - b);
  assert.ok(d[2] >= 0.09 && d[1] <= 0.05 && held('b', 'b', 'stylus') <= 0.02, 'Minister: a thin stylus in his other hand');
  assert.ok(Math.abs(center(st)[0] - center(sb)[0]) >= 0.03 || st.distanceToPoint(new T.Vector3(...center(sb))) >= 0.02, 'Minister: the stylus and the scroll are two things');
});

test('the cast: the Cavalry is a horse with a Chalukya horseman holding a lance; not the Royal Ivory horse', () => {
  const horse = part('b', 'n', 'horse'), hb = boxOf([horse]);
  assert.ok(is(horse, (h) => h.l <= 0.35), 'Cavalry: a dark horse (' + horse.color + ')');
  assert.ok(Math.hypot(size(hb)[0], size(hb)[2]) >= 0.5, 'Cavalry: a horse seen from the side');
  const hoof = verts([part('b', 'n', 'hoof')], (x, y) => y <= 0.06);
  assert.ok(Math.max(widthAt(hoof, -1, 9), depthAt(hoof, -1, 9)) >= 0.25, 'Cavalry: on four legs, front and back apart');
  assert.ok(has('b', 'n', 'mane') && has('b', 'n', 'saddle'), 'Cavalry: a mane and a saddle cloth');
  const sk = boxOf([part('b', 'n', 'skin')]), eye = boxOf([part('b', 'n', 'eye')]);
  assert.ok(sk.min.y >= 0.5 && eye.min.y >= 0.9, 'Cavalry: the horseman sits up on the horse');
  assert.ok(is(part('b', 'n', 'tunic'), TEAL) && is(part('b', 'n', 'helmet'), SILVERG), 'Cavalry: a Chalukya horseman, teal tunic and a silver-green helmet');
  const l = boxOf([part('b', 'n', 'lance')]), tip = boxOf([part('b', 'n', 'steel')]);
  assert.ok(size(l)[1] >= 0.7 && tip.min.y >= l.max.y - 0.05 && held('b', 'n', 'lance') <= 0.02, 'Cavalry: a long lance held upright, its point at the top');
  assert.ok(is(part('b', 'n', 'pennant'), TEAL) && boxOf([part('b', 'n', 'pennant')]).min.y >= l.max.y - 0.3, 'Cavalry: a teal pennant under the point');
  const ri = R.build(T, 'b', 'n', 'royal');
  assert.notEqual(fig(SET, 'b', 'n').map((p) => p.key).join(), ri.map((p) => p.key).join(), 'built differently from the Royal Ivory horse rider');
});

test('the cast: the Chalukya soldier has a helmet, a tall boar shield and a sword, unlike the Chola soldier', () => {
  const eye = boxOf([part('b', 'p', 'eye')]), he = part('b', 'p', 'helmet'), hb = boxOf([he]), hv = verts([he]);
  assert.ok(is(he, SILVERG) && hb.max.y >= eye.max.y + 0.15, 'Chalukya soldier: a silver-green helmet');
  assert.ok(widthAt(hv, hb.max.y - 0.04, hb.max.y) <= 0.4 * widthAt(hv, hb.min.y, hb.min.y + 0.05), 'Chalukya soldier: a pointed helmet');
  assert.ok(!has('b', 'p', 'turban'), 'Chalukya soldier: a helmet, no turban');
  const sh = boxOf([part('b', 'p', 'shield')]), [sx, sy] = size(sh);
  assert.ok(sy >= 1.3 * sx && is(part('b', 'p', 'shield'), TEAL), 'Chalukya soldier: a tall teal shield, not a round one');
  const sw = boxOf([part('b', 'p', 'steel')]);
  assert.ok(Math.max(...size(sw)) >= 0.25 && held('b', 'p', 'steel') <= 0.03, 'Chalukya soldier: a sword in his hand');
  assert.ok(is(part('b', 'p', 'tunic'), TEAL), 'Chalukya soldier: a teal tunic');
  assert.ok(!has('b', 'p', 'wood'), 'Chalukya soldier: a sword, not a spear');
});

// The board's material cache key (src/js/board3d.js) leaves out metalness: a part key, colour and roughness must not
// stand for two materials that differ only in metalness, or one figure would show the other's material.
test('no part in any figure set shares a material cache key with another part that differs only in metalness', () => {
  const seen = {};
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', SET]) for (const c of ['w', 'b']) for (const t of ROLES)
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
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), maxR = Math.max(...Object.values(r)), maxC = Math.max(...Object.values(m));
  assert.equal(maxR, r.bk, 'Ravana is the heaviest Ramayana figure');
  assert.equal(maxR, 53052, 'Ravana as at the base');
  assert.ok(maxC <= 63662, 'heaviest Chola Empire figure ' + maxC + ' vs Ravana + 20% (63,662)');
  assert.ok(sum(m) <= 169109, 'Chola Empire set ' + sum(m) + ' vs the Ramayana set + 20% (169,109)');
  console.log('# triangles: ' + Object.entries(m).map(([k, v]) => NAME[k[0]][k[1]] + ' ' + v).join(', ') + '; Chola Empire total ' + sum(m) + ', heaviest ' + maxC + '; Ramayana total ' + sum(r) + ', Ravana ' + maxR);
});

test('the figures are the same every time they are built', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const a = fig(SET, c, t), b = R.build(T, c, t, SET);
    assert.deepEqual(b.map((p) => p.key + p.color + p.geo.attributes.position.count), a.map((p) => p.key + p.color + p.geo.attributes.position.count), NAME[c][t]);
  }
});

// Criterion 5 (covers every earlier figure set)
test('Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths, Norse Sagas and Ancient Egypt build exactly what they built before', () => {
  for (const set of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt']) for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = R.build(T, c, t, set), want = BASE[set + c + t];
    assert.deepEqual([parts.map((p) => p.key).join(','), tris(parts), +boxOf(parts).max.y.toFixed(3)], want, set + c + t);
  }
  assert.ok(R.build(T, 'w', 'k', 'classic') === null, 'no figure for a set without one'); // Classic: it will never get figures
});

// Criterion 6 (3D-D36)
test('the Chola Empire note, letter for letter, and the names unchanged', () => {
  const c2 = {}; c2.window = c2; vm.createContext(c2);
  for (const f of ['avatar', 'themes']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js', f + '.js'), 'utf8'), c2);
  const S = vm.runInContext('Avatar.SETS', c2);
  assert.equal(S.chola.note, 'Raja Raja Chola’s Cholas against the Chalukyas. Full 3D characters in 3D view.');
  assert.ok(!/[—–]/.test(S.chola.note), 'no em dash');
  for (const c of ['w', 'b']) for (const t of ROLES) assert.equal(S.chola[c][t][1], NAME[c][t], 'names unchanged: ' + c + t);
  assert.equal(S.chola.name, 'Chola Empire');
  assert.equal(S.mahabharata.note, 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.', 'the Mahabharata note as before');
  assert.equal(S.panchatantra.note, 'Forest friends against river rascals. Full 3D characters in 3D view.', 'the Panchatantra note as before');
  assert.equal(S.greek.note, 'Olympians against the underworld and its monsters. Full 3D characters in 3D view.', 'the Greek Myths note as before');
  assert.equal(S.norse.note, 'Asgard against the giants of Jotunheim. Full 3D characters in 3D view.', 'the Norse Sagas note as before');
  assert.equal(S.egypt.note, 'The Pharaoh’s court against the forces of chaos. Full 3D characters in 3D view.', 'the Ancient Egypt note as before');
});

// Criterion 7, and the file is shipped
test('the figures load with the app, from code only: no model files, no network, no new dependencies', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/chola3d.js'), 'utf8');
  assert.ok(!/https?:|fetch\(|XMLHttpRequest|Loader|\.glb|\.gltf|import\(|require\(/.test(src), 'no requests or model loaders');
  assert.ok(!/[—–]/.test(src), 'no em or en dashes');
  assert.equal(fs.readFileSync(path.join(WWW, 'js/chola3d.js'), 'utf8'), src, 'www/js/chola3d.js is built from src/');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'), at = (f) => html.indexOf('<script src="js/' + f + '.js"></script>');
  assert.ok(at('egypt3d') > at('norse3d') && at('chola3d') > at('egypt3d'), 'index.html loads chola3d.js after egypt3d.js');
  assert.match(fs.readFileSync(path.join(__dirname, '../scripts/build.sh'), 'utf8'), /ramayana3d mahabharata3d panchatantra3d greek3d norse3d egypt3d chola3d /, 'build.sh lists it right after egypt3d');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies)).sort(), ['@capacitor-community/admob', '@capacitor-community/in-app-review', '@capacitor-community/text-to-speech' /* RS1 (RS-D15): Rani reads aloud */, '@capacitor/android', '@capacitor/app', '@capacitor/assets',
    '@capacitor/cli', '@capacitor/core', '@capacitor/local-notifications', '@capacitor/push-notifications', '@capacitor/share'], 'no new dependencies (the list at bad3785)');
});
