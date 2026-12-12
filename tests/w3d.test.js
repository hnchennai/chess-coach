// Unit tests for slice W3D: Wizard Academy 3D character figures (docs/specs/character-sets-3d.product.md, 3D-D39 to 3D-D44).
// Run: sh scripts/build.sh && node --test tests/w3d.test.js
// The figures are built here from the shipped files (www/vendor/three.min.js, www/js/ramayana3d.js, www/js/mahabharata3d.js,
// www/js/panchatantra3d.js, www/js/greek3d.js, www/js/norse3d.js, www/js/egypt3d.js, www/js/chola3d.js, www/js/wizard3d.js) in a
// plain VM, with no browser: the geometry is measured, not drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '../www');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'vendor/three.min.js'), 'utf8'), ctx);
for (const f of ['ramayana3d', 'mahabharata3d', 'panchatantra3d', 'greek3d', 'norse3d', 'egypt3d', 'chola3d']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js/' + f + '.js'), 'utf8'), ctx);
let missing = null; // before the slice there is no wizard3d.js: every Wizard Academy test then fails on its own
try { vm.runInContext(fs.readFileSync(path.join(WWW, 'js/wizard3d.js'), 'utf8'), ctx); } catch (e) { missing = e; }
const R = vm.runInContext('Rama3D', ctx), T = vm.runInContext('THREE', ctx);

const SET = 'wizard';
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NAME = { w: { k: 'Archmage', q: 'Seer', r: 'Spire', b: 'Alchemist', n: 'Griffin rider', p: 'Apprentice' },
  b: { k: 'Shadow mage', q: 'Dark seer', r: 'Black spire', b: 'Hexer', n: 'Night flyer', p: 'Acolyte' } };
// the figure scale on the board per role (FIG_SCALE in src/js/board3d.js)
const FIG_SCALE = { k: 0.86, q: 0.84, r: 0.8, b: 0.8, n: 0.82, p: 0.7 };
// the people standing on their own feet, and the riders (a young mage on the griffin, a hooded rider on the bat)
const PEOPLE = ['wk', 'wq', 'wb', 'wp', 'bk', 'bq', 'bb', 'bp'];
const RIDERS = ['wn', 'bn'];
// lower and wider figures (criterion 2): the knights
const LOW = ['wn', 'bn'];

// What the base commit (441a59c) built for Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths, Norse Sagas, Ancient
// Egypt and Chola Empire: part keys in order, triangles and height. Criterion 5: the other figure sets must build exactly the same.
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
  egyptbp: ['wrap,wrap2,eye,lip,collar,gold,arm', 9216, 0.976],
  cholawk: ['veshti,gold,skin,white,sash,gem,border,hair,eye,lip,tilak,steel', 15596, 1.433],
  cholawq: ['saree,gold,blouse,gem,skin,hair,eye,white,lip,tilak,jasmine,brass,lampF,lampC', 13338, 1.037],
  cholawr: ['base,kaavi,stone,stone2,door,gold,dome', 2188, 1.19],
  cholawb: ['veshti,gold,skin,white,gem,border,shawl,hair,eye,lip,ash,kumkum,leaf,wood,cord', 11404, 1.044],
  cholawn: ['hide,hide2,eyeA,tusk,cloth,cloth2,gold,plate,veshti,skin,gem,hair,eye,white,lip,turban,pole,flag,tiger,stripe', 17916, 1.262],
  cholawp: ['skin,veshti,border,gold,sash,eye,white,hair,lip,turban,shield,tiger,stripe,eyeA,wood,steel', 12962, 1.094],
  cholabk: ['silk,gold,silver,gem,skin,hair,eye,white,lip,steel,pole,banner,boar,tusk,eyeA', 13356, 1.404],
  cholabq: ['saree,gold,blouse,gem,skin,silver,hair,eye,white,lip', 14360, 1.073],
  cholabr: ['wall,bastion,silver,door,flag,boar,tusk,eyeA,gold', 6096, 1.052],
  cholabb: ['robe,gold,silver,gem,skin,eye,white,hair,lip,turban,scroll,stylus', 11056, 1.07],
  cholabn: ['horse,hoof,eyeA,mane,saddle,silver,tunic,gold,gem,skin,eye,white,hair,lip,helmet,lance,steel,pennant', 11184, 1.52],
  cholabp: ['skin,tunic,silver,gold,eye,white,hair,lip,helmet,shield,boar,tusk,eyeA,steel', 10458, 1.182]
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
// how many clusters the values fall into, a cluster ending where the next value is more than g away
function groups(vals, g) { const s = vals.slice().sort((a, b) => a - b); let n = s.length ? 1 : 0; for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > g) n++; return n; }
// how many separate pieces a part is made of (stars, windows, bubbles, spikes, puffs of smoke): triangles that share a corner
// make one piece. keep(x, y, z): only the triangles whose corners all pass.
function blobs(parts, keep) {
  const id = [], at = {}, find = (i) => (id[i] === i ? i : (id[i] = find(id[i]))), join = (a, b) => { id[find(a)] = find(b); }, used = [];
  let n = 0;
  parts.forEach((p) => {
    const a = p.geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) {
      const tri = [0, 1, 2].map((j) => [a[i + j * 3], a[i + j * 3 + 1], a[i + j * 3 + 2]]);
      if (keep && !tri.every((v) => keep(v[0], v[1], v[2]))) continue;
      const ix = tri.map((v) => { const k = v.map((c) => Math.round(c * 1e5)).join(); if (at[k] === undefined) { at[k] = n; id[n] = n; used.push(n); n++; } return at[k]; });
      join(ix[0], ix[1]); join(ix[1], ix[2]);
    }
  });
  return new Set(used.map(find)).size;
}
// the width (along x) and depth (along z) of a set of points between two heights
function widthAt(pts, y0, y1) { const q = pts.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[0]); return q.length ? Math.max(...q) - Math.min(...q) : 0; }
function depthAt(pts, y0, y1) { const q = pts.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[2]); return q.length ? Math.max(...q) - Math.min(...q) : 0; }
// the shortest distance from a part's box to the figure's skin (a thing held in the hand touches the hand)
function held(c, t, key, by) {
  const b = boxOf([part(c, t, key)]), skin = verts([part(c, t, by || 'skin')]);
  return Math.min(...skin.map((v) => b.distanceToPoint(new T.Vector3(v[0], v[1], v[2]))));
}
const all = {};
// A figure, built once. Only for a set that says it has figures.
const fig = (set, c, t) => { assert.ok(!missing && R.has(set), set + ' has 3D figures' + (missing ? ' (' + missing.code + ')' : '')); return all[set + c + t] || (all[set + c + t] = R.build(T, c, t, set)); };
const part = (c, t, key) => { const p = fig(SET, c, t).find((q) => q.key === key); assert.ok(p, NAME[c][t] + ': has a ' + key); return p; };
const has = (c, t, key) => fig(SET, c, t).some((q) => q.key === key);
const height = (c, t) => boxOf(fig(SET, c, t)).max.y;
const is = (p, f) => f(hsl(p.color), p);
const FACE = new Set(['eye', 'white', 'lip', 'eyeV', 'shadow']);
const GOLD = (h, p) => h.h >= 35 && h.h <= 55 && h.s >= 0.45 && h.l >= 0.35 && (!p || p.metal >= 0.5);
const VIOLET = (h) => h.h >= 240 && h.h <= 290 && h.s >= 0.25 && h.l >= 0.25 && h.l <= 0.8; // lilac and violet, the Academy's accents
const GLOWV = (h) => h.h >= 250 && h.h <= 295 && h.s >= 0.5 && h.l >= 0.6; // the Shadow side's lavender and violet glow
const DARK = (h) => h.l <= 0.22 && (h.s <= 0.15 || (h.h >= 235 && h.h <= 300)); // near-black or deep violet
const LIGHT = (h) => h.l >= 0.85; // light robes and stone
const SKIN = (h) => h.h >= 12 && h.h <= 42 && h.s >= 0.2 && h.l >= 0.22 && h.l <= 0.85;
// the eyes of a figure (the Shadow mage's glow in the dark of his hood): where the face is
const eyesOf = (c, t) => boxOf([part(c, t, has(c, t, 'eye') ? 'eye' : 'eyeV')]);

// Criterion 1
test('Wizard Academy has 3D figures, and the sets that had them still do', () => {
  assert.equal(R.has('wizard'), true);
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola']) assert.equal(R.has(s), true, s);
  for (const s of ['classic', undefined]) assert.equal(R.has(s), false, String(s)); // not Dragon or Heroes: they have figures since D3D and H3D
});

test('all 12 Wizard Academy colour and role pairs build a figure, every part with real geometry and a colour', () => {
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

// Criterion 2: about 1 unit tall; the knights may be lower and wider, but no lower than the pawns
test('each figure stands about 1 unit tall on the ground and fits the pedestal; the knights are no lower than the pawns', () => {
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

test('each figure faces the player (+z): the eyes are on the front, the towers’ doors too', () => {
  const FRONT = { wr: 'door', br: 'door', bk: 'eyeV' };
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const who = NAME[c][t], key = FRONT[c + t] || 'eye', p = part(c, t, key);
    let z = 0, n = 0; each([p], (x, y, zz) => { z += zz; n++; });
    assert.ok(z / n > 0.02, who + ': the ' + key + ' is on the front (' + (z / n).toFixed(3) + ')');
  }
});

// Criterion 2
test('white and black of the same role are clearly different: another character, lighter against darker', () => {
  const NOT_MAIN = new Set(['gold', 'star', 'eye', 'white', 'lip', 'hair', 'skin', 'door', 'eyeV', 'shadow', 'beard']);
  const main = (parts) => parts.filter((p) => !NOT_MAIN.has(p.key)).map((p) => ({ key: p.key, color: p.color, a: area(p) })).sort((x, y) => y.a - x.a)[0];
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t), mw = main(w), mb = main(b);
    assert.notEqual(mw.color, mb.color, t + ': the main colours differ');
    const pw = new Set(w.map((p) => p.key + p.color)), pb = new Set(b.map((p) => p.key + p.color));
    assert.ok([...pw].filter((k) => !pb.has(k)).length >= 3, t + ': at least three parts differ in shape or colour');
    assert.ok(tris(w) !== tris(b) || w.map((p) => p.key).join() !== b.map((p) => p.key).join(), t + ': different shapes, not a recolour');
    assert.ok(hsl(mw.color).l >= hsl(mb.color).l + 0.25, NAME.w[t] + ' (' + mw.key + ' ' + mw.color + ') reads lighter than ' + NAME.b[t] + ' (' + mb.key + ' ' + mb.color + ')');
  }
});

// 3D-D41: the sides differ by shape, not only colour: tall pointed hats with gold stars against dark hooded cloaks
test('3D-D41: every Academy person wears a pointed hat with a gold star; no Academy figure wears a hood', () => {
  for (const ct of ['wk', 'wq', 'wb', 'wp', 'wn']) {
    const [c, t] = ct, who = NAME[c][t], sc = RIDERS.includes(ct) ? 0.45 : 1, eye = eyesOf(c, t), hat = part(c, t, 'hat'), hb = boxOf([hat]), hv = verts([hat]);
    assert.ok(is(hat, VIOLET), who + ': a lilac or violet hat (' + hat.color + ')');
    assert.ok(widthAt(hv, hb.max.y - 0.03 * sc, hb.max.y) <= 0.3 * widthAt(hv, hb.min.y, hb.min.y + 0.05 * sc), who + ': the hat rises to a point');
    assert.ok(hb.max.y - eye.max.y >= 0.22 * sc, who + ': a tall hat (' + ((hb.max.y - eye.max.y) / sc).toFixed(3) + ')');
    assert.ok(hb.min.y >= eye.max.y - 0.04 * sc && hb.min.y <= eye.max.y + 0.12 * sc, who + ': the hat sits on the head, above the eyes');
    assert.ok(Math.abs(center(hb)[0] - center(eye)[0]) <= 0.08 * sc + 0.05, who + ': the hat over the face');
    assert.ok(widthAt(hv, hb.min.y, hb.min.y + 0.05 * sc) >= 0.4 * sc, who + ': a brim wider than the head');
    const st = part(c, t, 'star'), sb = boxOf([st]);
    assert.ok(is(st, GOLD), who + ': gold stars (' + st.color + ')');
    assert.ok(hb.clone().expandByScalar(0.02).intersectsBox(sb), who + ': a star on the hat');
    assert.ok(!has(c, t, 'hood'), who + ': no hood on the Academy side');
  }
  const stars = blobs([part('w', 'k', 'star')], (x, y) => y >= eyesOf('w', 'k').max.y);
  assert.ok(stars >= 4, 'Archmage: several gold stars on his hat (' + stars + ')');
  const tall = (c, t) => boxOf([part(c, t, 'hat')]).max.y - eyesOf(c, t).max.y;
  assert.ok(tall('w', 'k') >= tall('w', 'p') + 0.05 && tall('w', 'k') >= 0.4, 'the Archmage’s hat is the tallest, the Apprentice’s small');
  for (const t of ROLES) assert.ok(has('w', t, 'star') && is(part('w', t, 'star'), GOLD), NAME.w[t] + ': a gold star, the Academy’s mark');
});

test('3D-D41: every Shadow person wears a dark hood, open in front; no Shadow figure wears a pointed hat or a gold star', () => {
  for (const ct of ['bk', 'bq', 'bb', 'bp', 'bn']) {
    const [c, t] = ct, who = NAME[c][t], sc = RIDERS.includes(ct) ? 0.45 : 1, eye = eyesOf(c, t), hood = part(c, t, 'hood'), hb = boxOf([hood]), hv = verts([hood]);
    const ey = center(eye)[1], ex = center(eye)[0], ez = eye.max.z;
    assert.ok(is(hood, DARK), who + ': a dark hood (' + hood.color + ')');
    assert.ok(hb.max.y >= eye.max.y + 0.12 * sc, who + ': the hood over the top of the head');
    assert.ok(hb.min.z <= eye.min.z - 0.2 * sc, who + ': the hood round the back of the head');
    assert.ok(hb.min.x <= ex - 0.13 * sc && hb.max.x >= ex + 0.13 * sc, who + ': the hood round both sides of the head');
    assert.ok(!hv.some((v) => Math.abs(v[0] - ex) <= 0.05 * sc && Math.abs(v[1] - ey) <= 0.05 * sc && v[2] >= ez - 0.03 * sc), who + ': the hood open in front, the face (or its shadow) shows');
    assert.ok(widthAt(hv, hb.max.y - 0.04 * sc, hb.max.y) >= 0.35 * size(hb)[0], who + ': a soft round hood, not a pointed hat');
    assert.ok(!has(c, t, 'hat'), who + ': no pointed hat on the Shadow side');
  }
  for (const t of ROLES) assert.ok(!has('b', t, 'hat') && !has('b', t, 'star'), NAME.b[t] + ': no pointed hat, no gold star');
});

// 3D-D40: painted statues, with the set colours as accents (themes.js: lilac, violet and gold for the Academy; deep violet,
// near-black and a lavender glow for the Shadow side)
test('3D-D40: the Academy in light robes and stone with lilac, violet and gold; the Shadow side dark with a violet glow; the people have skin tones', () => {
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t), cw = w.filter((p) => !FACE.has(p.key)), cb = b.filter((p) => !FACE.has(p.key));
    assert.ok(cw.some((p) => is(p, VIOLET)), NAME.w[t] + ': lilac or violet');
    assert.ok(cw.some((p) => is(p, GOLD)), NAME.w[t] + ': gold');
    assert.ok(cw.some((p) => is(p, LIGHT) && area(p) >= 0.1), NAME.w[t] + ': light robes or stone');
    assert.ok(cb.some((p) => is(p, DARK) && area(p) >= 0.1), NAME.b[t] + ': a dark cloak or dark stone');
    assert.ok(b.some((p) => is(p, GLOWV)), NAME.b[t] + ': a violet glow');
    assert.ok(!cb.some((p) => is(p, LIGHT) && area(p) >= 0.05), NAME.b[t] + ': nothing large and light on the Shadow side');
  }
  for (const ct of ['wk', 'wq', 'wb', 'wp']) { const r = part(ct[0], ct[1], 'robe'), rb = boxOf([r]); assert.ok(is(r, LIGHT) && rb.min.y <= 0.03 && rb.max.y >= 0.6, NAME[ct[0]][ct[1]] + ': a long light robe'); }
  for (const ct of ['bk', 'bq', 'bb', 'bp']) { const r = part(ct[0], ct[1], 'cloak'), rb = boxOf([r]); assert.ok(is(r, DARK) && rb.min.y <= 0.03 && rb.max.y >= 0.6, NAME[ct[0]][ct[1]] + ': a long dark cloak'); }
  for (const ct of PEOPLE.concat(RIDERS)) {
    const skin = fig(SET, ct[0], ct[1]).find((p) => p.key === 'skin'), who = NAME[ct[0]][ct[1]];
    assert.ok(skin, who + ': has skin');
    assert.ok(is(skin, SKIN), who + ': a skin tone (' + skin.color + ')');
    if (ct !== 'bk') assert.ok(has(ct[0], ct[1], 'lip') && has(ct[0], ct[1], 'eye'), who + ': a painted face');
  }
});

// Kids play this set: friendly, no skulls, bones or gore, and nothing blood red
test('friendly for kids: no skulls, bones or gore, no blood red, and smiling faces', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) for (const p of fig(SET, c, t)) {
    assert.ok(!/skull|bone|blood|gore|fang/i.test(p.key), NAME[c][t] + ': no ' + p.key);
    assert.ok(!is(p, (h) => (h.h <= 10 || h.h >= 350) && h.s >= 0.5 && h.l >= 0.25 && h.l <= 0.55) || p.key === 'lip', NAME[c][t] + ' ' + p.key + ': no blood red (' + p.color + ')');
  }
});

// The cast table: what a player must see on each figure
test('the cast: the Archmage has a long white beard, a tall pointed hat with gold stars and a staff topped with a glowing crystal', () => {
  const eye = eyesOf('w', 'k'), be = part('w', 'k', 'beard'), bb = boxOf([be]);
  assert.ok(is(be, LIGHT), 'Archmage: a white beard (' + be.color + ')');
  assert.ok(bb.max.y <= eye.min.y && bb.min.y <= 0.55 && center(bb)[2] >= 0.08, 'Archmage: a long beard from his chin down his chest (to ' + bb.min.y.toFixed(3) + ')');
  const st = part('w', 'k', 'staff'), sb = boxOf([st]);
  assert.ok(sb.min.y <= 0.05 && sb.max.y >= eye.max.y, 'Archmage: a staff from the ground to above his eyes');
  assert.ok(held('w', 'k', 'staff') <= 0.01, 'Archmage: he holds the staff');
  const cr = part('w', 'k', 'crystal'), cb = boxOf([cr]);
  assert.ok(cb.min.y >= sb.max.y - 0.08 && Math.abs(center(cb)[0] - center(sb)[0]) <= 0.05, 'Archmage: the crystal on top of the staff');
  assert.ok(is(cr, (h) => h.l >= 0.75 && h.s >= 0.4) && cr.metal <= 0.2, 'Archmage: a glowing crystal (' + cr.color + ')');
  const cv = verts([cr]), mid = center(cb);
  assert.ok(size(cb)[1] >= 1.4 * size(cb)[0], 'Archmage: a long pointed crystal, not a ball');
  assert.ok(cv.every((v) => Math.hypot(v[0] - mid[0], v[2] - mid[2]) <= 0.06), 'Archmage: a slim crystal');
});

test('the cast: the Seer wears a flowing light robe and a pointed hat, and holds a glowing crystal orb in both hands', () => {
  const r = part('w', 'q', 'robe'), rb = boxOf([r]);
  assert.ok(widthAt(verts([r]), 0, 0.05) >= 0.46, 'Seer: a flowing robe, wide at the hem');
  const o = part('w', 'q', 'orb'), ob = boxOf([o]), oc = center(ob), ov = verts([o]), rr = ov.map((v) => Math.hypot(v[0] - oc[0], v[1] - oc[1], v[2] - oc[2]));
  assert.ok(Math.max(...rr) <= 1.05 * Math.min(...rr) && size(ob)[0] >= 0.1, 'Seer: a round orb');
  assert.ok(is(o, (h) => h.l >= 0.75) && o.metal <= 0.2, 'Seer: a glowing orb (' + o.color + ')');
  assert.ok(oc[1] >= 0.4 && oc[1] <= 0.75 && oc[2] >= 0.12, 'Seer: the orb held in front of her');
  const sk = verts([part('w', 'q', 'skin')], (x, y, z) => Math.hypot(x - oc[0], y - oc[1], z - oc[2]) <= size(ob)[0] / 2 + 0.05);
  assert.ok(sk.some((v) => v[0] < oc[0] - 0.03) && sk.some((v) => v[0] > oc[0] + 0.03), 'Seer: both hands on the orb');
  assert.ok(rb.min.y <= 0.03, 'Seer: the robe to the ground');
});

test('the cast: the Spire is a tall round tower with a pointed roof, small windows and a gold star on top', () => {
  const st = part('w', 'r', 'stone'), sb = boxOf([st]), sv = verts([st]);
  assert.ok(is(st, LIGHT) && sb.min.y <= 0.01 && size(sb)[1] >= 0.6, 'Spire: a tall pale stone tower');
  const mid = sb.min.y + size(sb)[1] * 0.5, ring = sv.filter((v) => Math.abs(v[1] - mid) <= 0.03), rr = ring.map((v) => Math.hypot(v[0], v[2]));
  assert.ok(Math.max(...rr) <= 1.1 * Math.min(...rr) && new Set(ring.map((v) => Math.round(Math.atan2(v[2], v[0]) * 10))).size >= 16, 'Spire: a round tower, standing straight');
  const ro = part('w', 'r', 'roof'), rb = boxOf([ro]), rv = verts([ro]);
  assert.ok(is(ro, VIOLET), 'Spire: a violet roof (' + ro.color + ')');
  assert.ok(rb.min.y >= sb.max.y - 0.1 && widthAt(rv, rb.max.y - 0.04, rb.max.y) <= 0.25 * widthAt(rv, rb.min.y, rb.min.y + 0.04), 'Spire: a pointed roof on top of the tower');
  assert.ok(widthAt(rv, rb.min.y, rb.min.y + 0.04) >= size(sb)[0] * 0.95, 'Spire: the roof’s eaves over the tower walls');
  const wi = part('w', 'r', 'window'), wv = verts([wi]);
  assert.ok(blobs([wi]) >= 3, 'Spire: three or more windows (' + blobs([wi]) + ')');
  assert.ok(Math.max(...size(boxOf([wi]))) >= 0.3 && wv.every((v) => Math.hypot(v[0], v[2]) >= 0.08), 'Spire: windows up the tower walls');
  assert.ok(is(wi, (h) => h.l >= 0.55 && h.h >= 35 && h.h <= 60), 'Spire: warm lit windows (' + wi.color + ')');
  const star = part('w', 'r', 'star'), stb = boxOf([star]);
  assert.ok(Math.abs(stb.max.y - height('w', 'r')) <= 0.001 && stb.min.y >= rb.max.y - 0.05, 'Spire: the gold star on the very top');
  assert.ok(Math.min(...size(stb)) <= 0.35 * Math.max(...size(stb)), 'Spire: a flat star, not a ball');
  assert.ok(height('w', 'r') >= 1.1, 'Spire: tall (' + height('w', 'r').toFixed(3) + ')');
});

test('the cast: the Alchemist wears a pointed hat and an apron, and holds up a bubbling potion flask', () => {
  const ap = part('w', 'b', 'apron'), ab = boxOf([ap]);
  assert.ok(ab.min.z >= 0.1 && ab.max.y >= 0.5 && ab.min.y <= 0.3 && size(ab)[0] >= 0.18, 'Alchemist: an apron down his front');
  assert.ok(!is(ap, LIGHT), 'Alchemist: the apron stands out from the light robe (' + ap.color + ')');
  const fl = part('w', 'b', 'flask'), fb = boxOf([fl]);
  assert.ok(fb.min.y >= 0.6 && held('w', 'b', 'flask') <= 0.02, 'Alchemist: the flask held up in his hand');
  const po = boxOf([part('w', 'b', 'potion')]);
  assert.ok(fb.clone().expandByScalar(0.005).containsBox(po), 'Alchemist: the potion inside the flask');
  assert.ok(is(part('w', 'b', 'potion'), (h) => h.s >= 0.5 && h.l >= 0.4), 'Alchemist: a bright potion');
  const bu = part('w', 'b', 'bubble');
  assert.ok(blobs([bu]) >= 3 && boxOf([bu]).min.y >= po.max.y - 0.02, 'Alchemist: bubbles rising from the potion (' + blobs([bu]) + ')');
});

test('the cast: the Griffin rider is a young mage on a griffin, with an eagle head, wings raised and a lion body', () => {
  const li = part('w', 'n', 'lion'), lb = boxOf([li]), lv = verts([li]);
  assert.ok(is(li, (h) => h.h >= 25 && h.h <= 50 && h.s >= 0.3 && h.l >= 0.35 && h.l <= 0.7), 'Griffin: a tawny lion body (' + li.color + ')');
  const paws = lv.filter((v) => v[1] <= 0.06);
  assert.ok(Math.max(widthAt(paws, -1, 9), depthAt(paws, -1, 9)) >= 0.2 && Math.hypot(size(lb)[0], size(lb)[2]) >= 0.4, 'Griffin: a long body on four legs');
  const fe = part('w', 'n', 'feather'), fb = boxOf([fe]);
  assert.ok(is(fe, LIGHT), 'Griffin: a white feathered eagle head');
  const bk = part('w', 'n', 'beak'), bkb = boxOf([bk]);
  assert.ok(is(bk, GOLD) || is(bk, (h) => h.h >= 35 && h.h <= 55 && h.s >= 0.5), 'Griffin: a yellow beak');
  assert.ok(fb.clone().expandByScalar(0.02).intersectsBox(bkb), 'Griffin: the beak on the head');
  const wi = part('w', 'n', 'wing'), wb = boxOf([wi]);
  assert.ok(wb.max.y >= boxOf([part('w', 'n', 'hat')]).min.y && size(wb)[1] >= 0.35, 'Griffin: wings raised high');
  assert.ok(Math.hypot(size(wb)[0], size(wb)[2]) >= 0.4, 'Griffin: two wings spread');
  const sk = boxOf([part('w', 'n', 'skin')]), eye = eyesOf('w', 'n');
  assert.ok(sk.min.y >= 0.4 && eye.min.y >= 0.75, 'Griffin rider: the mage sits up on its back');
  assert.ok(!has('w', 'n', 'beard'), 'Griffin rider: a young mage, no beard');
  assert.ok(has('w', 'n', 'tuft'), 'Griffin: a lion’s tail with a tuft');
});

test('the cast: the Apprentice is a young student in a small pointed hat, with a wand and a star spark', () => {
  const wa = part('w', 'p', 'wand'), wb = boxOf([wa]), d = size(wb).sort((a, b) => a - b);
  assert.ok(d[2] >= 0.15 && d[1] <= 0.05 && held('w', 'p', 'wand') <= 0.02, 'Apprentice: a slim wand in his hand');
  const sp = part('w', 'p', 'spark'), sb = boxOf([sp]);
  assert.ok(wb.clone().expandByScalar(0.04).intersectsBox(sb) && center(sb)[1] >= center(wb)[1], 'Apprentice: the spark at the wand’s tip');
  assert.ok(is(sp, (h) => h.h >= 40 && h.h <= 60 && h.l >= 0.55), 'Apprentice: a gold-yellow star spark (' + sp.color + ')');
  assert.ok(Math.min(...size(sb)) <= 0.5 * Math.max(...size(sb)), 'Apprentice: a star spark, not a ball');
  assert.ok(!has('w', 'p', 'beard'), 'Apprentice: young, no beard');
  assert.ok(height('w', 'p') <= height('w', 'k') - 0.15, 'Apprentice: smaller than the Archmage');
});

test('the cast: the Shadow mage wears a tall dark hooded cloak, his face in shadow with violet eyes, and holds a crooked staff with a violet orb', () => {
  const eye = boxOf([part('b', 'k', 'eyeV')]), sh = part('b', 'k', 'shadow'), shb = boxOf([sh]);
  assert.ok(is(sh, (h) => h.l <= 0.1), 'Shadow mage: his face in shadow (' + sh.color + ')');
  assert.ok(shb.clone().expandByScalar(0.03).containsBox(eye), 'Shadow mage: the eyes in the shadow of the hood');
  assert.ok(is(part('b', 'k', 'eyeV'), GLOWV), 'Shadow mage: violet eyes');
  assert.equal(groups(verts([part('b', 'k', 'eyeV')]).map((v) => v[0]), 0.01), 2, 'Shadow mage: two eyes');
  assert.ok(boxOf([part('b', 'k', 'skin')]).max.y <= 0.75, 'Shadow mage: no face shows, only his hands');
  assert.ok(!has('b', 'k', 'lip'), 'Shadow mage: no mouth to see');
  assert.ok(height('b', 'k') >= height('b', 'q') + 0.1 && height('b', 'k') >= 1.2, 'Shadow mage: tall');
  const st = part('b', 'k', 'staff'), sb = boxOf([st]), sv = verts([st]);
  assert.ok(sb.min.y <= 0.05 && size(sb)[1] >= 0.9 && held('b', 'k', 'staff') <= 0.02, 'Shadow mage: a long staff in his hand');
  const cx = (y0, y1) => { const q = sv.filter((v) => v[1] >= y0 && v[1] <= y1); return q.reduce((s, v) => s + v[0], 0) / q.length; };
  const xs = [0.1, 0.4, 0.7, 1.0].map((y) => cx(y - 0.05, y + 0.05)).filter(Number.isFinite);
  assert.ok(Math.max(...xs) - Math.min(...xs) >= 0.04, 'Shadow mage: a crooked staff, not straight (' + xs.map((x) => x.toFixed(3)).join(' ') + ')');
  const o = part('b', 'k', 'orb'), ob = boxOf([o]);
  assert.ok(is(o, GLOWV) && ob.min.y >= sb.max.y - 0.12, 'Shadow mage: a violet orb on top of the staff');
});

test('the cast: the Dark seer wears a dark hooded cloak and holds a dark orb with a violet glow', () => {
  const eye = eyesOf('b', 'q'), face = verts([part('b', 'q', 'skin')], (x, y, z) => y >= eye.min.y - 0.1 && y <= eye.max.y + 0.05 && z >= 0.08);
  assert.ok(face.length >= 20, 'Dark seer: her face shows in the hood');
  const o = part('b', 'q', 'orb'), ob = boxOf([o]), oc = center(ob), rr = verts([o]).map((v) => Math.hypot(v[0] - oc[0], v[1] - oc[1], v[2] - oc[2]));
  assert.ok(Math.max(...rr) <= 1.05 * Math.min(...rr) && size(ob)[0] >= 0.1, 'Dark seer: a round orb');
  assert.ok(is(o, (h) => h.l <= 0.2), 'Dark seer: a dark orb (' + o.color + ')');
  const gl = part('b', 'q', 'glow'), gb = boxOf([gl]);
  assert.ok(is(gl, GLOWV) && ob.clone().expandByScalar(0.04).containsBox(gb), 'Dark seer: a violet glow round the orb');
  assert.ok(held('b', 'q', 'orb') <= 0.02 && oc[2] >= 0.1, 'Dark seer: she holds the orb in front of her');
  const so = boxOf([part('w', 'q', 'orb')]);
  assert.ok(Math.abs(oc[0] - center(so)[0]) >= 0.05 || Math.abs(oc[1] - center(so)[1]) >= 0.08, 'Dark seer: held another way than the Seer’s orb');
});

test('the cast: the Black spire is a dark crooked tower with spikes and violet-lit windows', () => {
  const st = part('b', 'r', 'stone'), sb = boxOf([st]), sv = verts([st]);
  assert.ok(is(st, DARK) && sb.min.y <= 0.01, 'Black spire: dark stone');
  const cx = (y) => { const q = sv.filter((v) => Math.abs(v[1] - y) <= 0.03); return q.length ? (Math.max(...q.map((v) => v[0])) + Math.min(...q.map((v) => v[0]))) / 2 : NaN; };
  const xs = [0.15, 0.35, 0.55, 0.75].map(cx).filter(Number.isFinite);
  assert.ok(xs.length >= 3 && Math.max(...xs) - Math.min(...xs) >= 0.05, 'Black spire: a crooked tower (' + xs.map((x) => x.toFixed(3)).join(' ') + ')');
  const ws = verts([part('w', 'r', 'stone')]), wx = [0.15, 0.35, 0.55, 0.75].map((y) => { const q = ws.filter((v) => Math.abs(v[1] - y) <= 0.03); return (Math.max(...q.map((v) => v[0])) + Math.min(...q.map((v) => v[0]))) / 2; });
  assert.ok(Math.max(...wx) - Math.min(...wx) <= 0.01, 'Spire: straight, unlike the Black spire');
  const sp = part('b', 'r', 'spike');
  assert.ok(blobs([sp]) >= 6, 'Black spire: six or more spikes (' + blobs([sp]) + ')');
  assert.ok(boxOf([sp]).max.y >= height('b', 'r') - 0.25, 'Black spire: spikes up high');
  const wi = part('b', 'r', 'window');
  assert.ok(is(wi, GLOWV) && blobs([wi]) >= 3, 'Black spire: three or more violet-lit windows');
  assert.ok(!has('b', 'r', 'star') && !has('b', 'r', 'roof'), 'Black spire: no gold star, not the Spire’s roof');
});

test('the cast: the Hexer is hooded and holds a dark flask with violet smoke', () => {
  const eye = eyesOf('b', 'b'), face = verts([part('b', 'b', 'skin')], (x, y, z) => y >= eye.min.y - 0.1 && y <= eye.max.y + 0.05 && z >= 0.08);
  assert.ok(face.length >= 20, 'Hexer: a face in the hood');
  const fl = part('b', 'b', 'flask'), fb = boxOf([fl]);
  assert.ok(is(fl, (h) => h.l <= 0.25) && held('b', 'b', 'flask') <= 0.02, 'Hexer: a dark flask in the hand');
  const sm = part('b', 'b', 'smoke'), smb = boxOf([sm]);
  assert.ok(is(sm, GLOWV), 'Hexer: violet smoke (' + sm.color + ')');
  assert.ok(smb.min.y >= fb.max.y - 0.03 && size(smb)[1] >= 0.1, 'Hexer: the smoke rising from the flask');
  assert.ok(blobs([sm]) >= 3, 'Hexer: puffs of smoke');
  assert.ok(!has('b', 'b', 'apron'), 'Hexer: not the Alchemist');
});

test('the cast: the Night flyer is a hooded rider on a giant bat, wings raised', () => {
  const bat = part('b', 'n', 'bat');
  assert.ok(is(bat, DARK), 'Night flyer: a dark bat (' + bat.color + ')');
  const wi = part('b', 'n', 'wing'), wb = boxOf([wi]);
  assert.ok(is(wi, (h) => h.l <= 0.35), 'Night flyer: dark wings');
  assert.ok(wb.max.y >= boxOf([part('b', 'n', 'hood')]).min.y && Math.hypot(size(wb)[0], size(wb)[2]) >= 0.5, 'Night flyer: the wings raised and spread wide');
  assert.ok(has('b', 'n', 'finger'), 'Night flyer: wing fingers through the skin of the wings');
  assert.ok(!has('b', 'n', 'feather') && !has('b', 'n', 'beak'), 'Night flyer: skin wings, not feathers');
  assert.equal(blobs([part('b', 'n', 'ear')]), 2, 'Night flyer: two pointed ears');
  assert.ok(is(part('b', 'n', 'eyeV'), GLOWV), 'Night flyer: the bat’s violet eyes');
  const sk = boxOf([part('b', 'n', 'skin')]);
  assert.ok(sk.min.y >= 0.4 && eyesOf('b', 'n').min.y >= 0.75, 'Night flyer: the rider sits up on its back');
});

test('the cast: the Acolyte is a small hooded figure with a face and hands and a wand with a violet spark; not the Greek Shade', () => {
  const eye = eyesOf('b', 'p'), face = verts([part('b', 'p', 'skin')], (x, y, z) => y >= eye.min.y - 0.1 && y <= eye.max.y + 0.05 && z >= 0.08);
  assert.ok(face.length >= 20, 'Acolyte: a face in the hood');
  const hands = verts([part('b', 'p', 'skin')], (x, y) => y <= 0.7);
  assert.ok(hands.some((v) => v[0] < -0.1) && hands.some((v) => v[0] > 0.1), 'Acolyte: two hands');
  const wa = part('b', 'p', 'wand'), wb = boxOf([wa]);
  assert.ok(Math.max(...size(wb)) >= 0.15 && held('b', 'p', 'wand') <= 0.02, 'Acolyte: a wand in the hand');
  const sp = part('b', 'p', 'spark'), sb = boxOf([sp]);
  assert.ok(is(sp, GLOWV) && wb.clone().expandByScalar(0.04).intersectsBox(sb) && center(sb)[1] >= center(wb)[1], 'Acolyte: a violet spark at the wand’s tip');
  const shade = R.build(T, 'b', 'p', 'greek'), keys = fig(SET, 'b', 'p').map((p) => p.key);
  assert.ok(!keys.includes('ghost') && !keys.includes('wisp'), 'Acolyte: no ghost robe, no wisps');
  assert.ok(shade.some((p) => p.key === 'ghost' && is(p, (h) => h.l >= 0.6)) && is(part('b', 'p', 'cloak'), (h) => h.l <= 0.25), 'Acolyte: a dark cloak, the Shade a pale ghost');
  assert.ok(!shade.some((p) => p.key === 'skin') && has('b', 'p', 'lip'), 'Acolyte: a painted face, the Shade has none');
  assert.ok(has('b', 'p', 'shoe') && boxOf([part('b', 'p', 'shoe')]).min.y <= 0.02, 'Acolyte: stands on his feet, no wispy base');
  assert.ok(height('b', 'p') <= height('b', 'k') - 0.2, 'Acolyte: small');
});

// The board's material cache key (src/js/board3d.js) leaves out metalness: a part key, colour and roughness must not
// stand for two materials that differ only in metalness, or one figure would show the other's material.
test('no part in any figure set shares a material cache key with another part that differs only in metalness', () => {
  const seen = {};
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola', SET]) for (const c of ['w', 'b']) for (const t of ROLES)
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
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), maxR = Math.max(...Object.values(r)), maxW = Math.max(...Object.values(m));
  assert.equal(maxR, r.bk, 'Ravana is the heaviest Ramayana figure');
  assert.equal(maxR, 53052, 'Ravana as at the base');
  assert.ok(maxW <= 63662, 'heaviest Wizard Academy figure ' + maxW + ' vs Ravana + 20% (63,662)');
  assert.ok(sum(m) <= 169109, 'Wizard Academy set ' + sum(m) + ' vs the Ramayana set + 20% (169,109)');
  console.log('# triangles: ' + Object.entries(m).map(([k, v]) => NAME[k[0]][k[1]] + ' ' + v).join(', ') + '; Wizard Academy total ' + sum(m) + ', heaviest ' + maxW + '; Ramayana total ' + sum(r) + ', Ravana ' + maxR);
});

test('the figures are the same every time they are built', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const a = fig(SET, c, t), b = R.build(T, c, t, SET);
    assert.deepEqual(b.map((p) => p.key + p.color + p.geo.attributes.position.count), a.map((p) => p.key + p.color + p.geo.attributes.position.count), NAME[c][t]);
  }
});

// Criterion 5 (covers every earlier figure set) and the standard-piece sets
test('Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths, Norse Sagas, Ancient Egypt and Chola Empire build exactly what they built before', () => {
  for (const set of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola']) for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = R.build(T, c, t, set), want = BASE[set + c + t];
    assert.deepEqual([parts.map((p) => p.key).join(','), tris(parts), +boxOf(parts).max.y.toFixed(3)], want, set + c + t);
  }
  for (const s of ['classic']) for (const c of ['w', 'b']) assert.ok(R.build(T, c, 'k', s) === null, s + ': no figure, the standard pieces as before'); // not Hero League: it has figures since H3D
});

// Criterion 6 (3D-D43)
test('the Wizard Academy note, letter for letter, and the names unchanged', () => {
  const c2 = {}; c2.window = c2; vm.createContext(c2);
  for (const f of ['avatar', 'themes']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js', f + '.js'), 'utf8'), c2);
  const S = vm.runInContext('Avatar.SETS', c2);
  assert.equal(S.wizard.note, 'An original academy of spellcasters. Full 3D characters in 3D view.');
  assert.ok(!/[—–]/.test(S.wizard.note), 'no em dash');
  for (const c of ['w', 'b']) for (const t of ROLES) assert.equal(S.wizard[c][t][1], NAME[c][t], 'names unchanged: ' + c + t);
  assert.equal(S.wizard.name, 'Wizard Academy');
  assert.equal(S.chola.note, 'Raja Raja Chola’s Cholas against the Chalukyas. Full 3D characters in 3D view.', 'the Chola Empire note as before');
  assert.equal(S.mahabharata.note, 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.', 'the Mahabharata note as before');
  assert.equal(S.panchatantra.note, 'Forest friends against river rascals. Full 3D characters in 3D view.', 'the Panchatantra note as before');
  assert.equal(S.greek.note, 'Olympians against the underworld and its monsters. Full 3D characters in 3D view.', 'the Greek Myths note as before');
  assert.equal(S.norse.note, 'Asgard against the giants of Jotunheim. Full 3D characters in 3D view.', 'the Norse Sagas note as before');
  assert.equal(S.egypt.note, 'The Pharaoh’s court against the forces of chaos. Full 3D characters in 3D view.', 'the Ancient Egypt note as before');
  assert.equal(S.classic.note, 'Standard Staunton pieces. In 3D view: a marble set on a marble board.', 'the Classic note as before'); // not Dragon Kingdoms or Hero League: their notes have the 3D line since D3D and H3D (3D-D50, 3D-D57)
});

// Criterion 7, and the file is shipped
test('the figures load with the app, from code only: no model files, no network, no new dependencies', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/wizard3d.js'), 'utf8');
  assert.ok(!/https?:|fetch\(|XMLHttpRequest|Loader|\.glb|\.gltf|import\(|require\(/.test(src), 'no requests or model loaders');
  assert.ok(!/[—–]/.test(src), 'no em or en dashes');
  assert.ok(!/PointLight|SpotLight|Light\(/.test(src), 'glows are colours, not lights');
  assert.equal(fs.readFileSync(path.join(WWW, 'js/wizard3d.js'), 'utf8'), src, 'www/js/wizard3d.js is built from src/');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'), at = (f) => html.indexOf('<script src="js/' + f + '.js"></script>');
  assert.ok(at('chola3d') > at('egypt3d') && at('wizard3d') > at('chola3d'), 'index.html loads wizard3d.js after chola3d.js');
  assert.match(fs.readFileSync(path.join(__dirname, '../scripts/build.sh'), 'utf8'), /ramayana3d mahabharata3d panchatantra3d greek3d norse3d egypt3d chola3d wizard3d /, 'build.sh lists it right after chola3d');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies)).sort(), ['@capacitor-community/admob', '@capacitor-community/in-app-review', '@capacitor-community/text-to-speech' /* RS1 (RS-D15): Rani reads aloud */, '@capacitor/android', '@capacitor/app', '@capacitor/assets',
    '@capacitor/cli', '@capacitor/core', '@capacitor/local-notifications', '@capacitor/push-notifications', '@capacitor/share'], 'no new dependencies (the list at 441a59c)');
});
