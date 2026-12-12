// Unit tests for slice P3D: Panchatantra 3D character figures (docs/specs/character-sets-3d.product.md, 3D-D7 to 3D-D10).
// Run: sh scripts/build.sh && node --test tests/p3d.test.js
// The figures are built here from the shipped files (www/vendor/three.min.js, www/js/ramayana3d.js, www/js/mahabharata3d.js,
// www/js/panchatantra3d.js) in a plain VM, with no browser: the geometry is measured, not drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '../www');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'vendor/three.min.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'js/ramayana3d.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'js/mahabharata3d.js'), 'utf8'), ctx);
let missing = null; // before the slice there is no panchatantra3d.js: every Panchatantra test then fails on its own
try { vm.runInContext(fs.readFileSync(path.join(WWW, 'js/panchatantra3d.js'), 'utf8'), ctx); } catch (e) { missing = e; }
const R = vm.runInContext('Rama3D', ctx), T = vm.runInContext('THREE', ctx);

const SET = 'panchatantra';
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NAME = { w: { k: 'Lion king', q: 'Peacock', r: 'Banyan tree', b: 'Wise owl', n: 'Monkey', p: 'Hare' },
  b: { k: 'Jackal', q: 'Snake', r: 'Dark cave', b: 'Crow', n: 'Crocodile', p: 'Mouse' } };
// the figure scale on the board per role (FIG_SCALE in src/js/board3d.js)
const FIG_SCALE = { k: 0.86, q: 0.84, r: 0.8, b: 0.8, n: 0.82, p: 0.7 };
// 3D-D8: the side trim, from the set palette in themes.js: forest green (pw rim) and river brown-orange (pb accent)
const TRIM = { w: '#4f8f1f', b: '#e08a3a' };

// What the base commit (926c0a0) built for Ramayana, Royal Ivory and Mahabharata: part keys in order, triangles and height.
// Criterion 5: the other figure sets must build exactly the same.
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
  mahabharatabp: ['cloth,gold,armor,gem,skin,eye,white,hair,lip,wood,steel', 8930, 1.115]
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
const all = {};
// A figure, built once. Only for a set that says it has figures.
const fig = (set, c, t) => { assert.ok(!missing && R.has(set), set + ' has 3D figures' + (missing ? ' (' + missing.code + ')' : '')); return all[set + c + t] || (all[set + c + t] = R.build(T, c, t, set)); };
const height = (c, t) => boxOf(fig(SET, c, t)).max.y;

// Criterion 1
test('Panchatantra has 3D figures, and the sets that had them still do', () => {
  assert.equal(R.has('panchatantra'), true);
  for (const s of ['ramayana', 'royal', 'mahabharata']) assert.equal(R.has(s), true, s);
  for (const s of ['classic', 'greek', 'norse', 'chola', 'egypt', 'wizard', 'dragon', 'heroes', undefined]) assert.equal(R.has(s), false, String(s));
});

test('all 12 Panchatantra colour and role pairs build a figure, every part with real geometry and a colour', () => {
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

// Criterion 2: about 1 unit tall in pose; the cave and the crocodile may be lower and wider, but no lower than the pawns
test('each animal stands about 1 unit tall on the ground and fits the pedestal; the cave and the crocodile are no lower than the pawns', () => {
  const pawnTop = Math.max(height('w', 'p') * FIG_SCALE.p, height('b', 'p') * FIG_SCALE.p); // on the board
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = fig(SET, c, t), b = boxOf(parts), who = NAME[c][t], low = c === 'b' && (t === 'r' || t === 'n');
    if (low) assert.ok(b.max.y * FIG_SCALE[t] >= pawnTop && b.max.y <= 1.6, who + ': ' + (b.max.y * FIG_SCALE[t]).toFixed(3) + ' on the board, the pawns ' + pawnTop.toFixed(3));
    else assert.ok(b.max.y >= 0.95 && b.max.y <= 1.6, who + ': height ' + b.max.y.toFixed(3));
    assert.ok(b.min.y >= -0.04 && b.min.y <= 0.03, who + ': stands on the ground (lowest point ' + b.min.y.toFixed(3) + ')');
    assert.ok(b.min.x >= -0.72 && b.max.x <= 0.72, who + ': width ' + b.min.x.toFixed(2) + ' to ' + b.max.x.toFixed(2));
    assert.ok(b.min.z >= -0.5 && b.max.z <= 0.5, who + ': depth ' + b.min.z.toFixed(2) + ' to ' + b.max.z.toFixed(2));
    // what touches the ground stays on the pedestal (radius 0.3 for a 0.8 scale figure is 0.375 in figure units)
    let far = 0; each(parts, (x, y, z) => { if (y < 0.05) far = Math.max(far, Math.hypot(x, z)); });
    assert.ok(far <= 0.45, who + ': feet, tails, roots and rocks on the pedestal (' + far.toFixed(3) + ')');
  }
});

test('each animal faces the player (+z); the cave opening is on the front', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    if (c === 'w' && t === 'r') continue; // a tree has no front
    const parts = fig(SET, c, t), who = NAME[c][t], key = c === 'b' && t === 'r' ? 'hole' : 'eye';
    const p = parts.find((q) => q.key === key);
    assert.ok(p, who + ': has a ' + key);
    let z = 0, n = 0; each([p], (x, y, zz) => { z += zz; n++; });
    assert.ok(z / n > 0.02, who + ': the ' + key + ' is on the front (' + (z / n).toFixed(3) + ')');
  }
});

// Criterion 2 and 3D-D8
test('white and black of the same role are clearly different: another animal, lighter against darker', () => {
  const NOT_MAIN = new Set(['trim', 'gold', 'gem', 'eye', 'white', 'iris', 'nose', 'tongue', 'mouth', 'teeth', 'beak', 'claw', 'pink', 'fruit']);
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

test('3D-D8: every figure wears its side trim, green for the forest and brown-orange for the river, as a band at the base', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const who = NAME[c][t], trim = fig(SET, c, t).find((p) => p.key === 'trim');
    assert.ok(trim, who + ': has a trim');
    assert.equal(trim.color, TRIM[c], who + ': the ' + (c === 'w' ? 'forest' : 'river') + ' trim colour');
    const h = hsl(trim.color);
    if (c === 'w') assert.ok(h.h >= 75 && h.h <= 150, who + ': green (' + h.h.toFixed(0) + ')');
    else assert.ok(h.h >= 15 && h.h <= 40 && h.s >= 0.4, who + ': brown-orange (' + h.h.toFixed(0) + ')');
    const tb = boxOf([trim]);
    assert.ok(tb.min.y <= 0.06 && tb.max.x - tb.min.x >= 0.4, who + ': a band round the base (' + tb.min.y.toFixed(3) + ', ' + (tb.max.x - tb.min.x).toFixed(2) + ' wide)');
  }
});

// Criterion 3
test('triangle budget: the heaviest figure and the whole set stay within Ramayana plus 20%', () => {
  const m = {}, r = {};
  for (const c of ['w', 'b']) for (const t of ROLES) { m[c + t] = tris(fig(SET, c, t)); r[c + t] = tris(fig('ramayana', c, t)); }
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), maxR = Math.max(...Object.values(r)), maxP = Math.max(...Object.values(m));
  assert.equal(maxR, r.bk, 'Ravana is the heaviest Ramayana figure');
  assert.equal(maxR, 53052, 'Ravana as at the base');
  assert.ok(maxP <= 63662, 'heaviest Panchatantra figure ' + maxP + ' vs Ravana + 20% (63,662)');
  assert.ok(sum(m) <= 169109, 'Panchatantra set ' + sum(m) + ' vs the Ramayana set + 20% (169,109)');
  console.log('# triangles: ' + Object.entries(m).map(([k, v]) => NAME[k[0]][k[1]] + ' ' + v).join(', ') + '; Panchatantra total ' + sum(m) + ', heaviest ' + maxP + '; Ramayana total ' + sum(r) + ', Ravana ' + maxR);
});

test('the figures are the same every time they are built', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const a = fig(SET, c, t), b = R.build(T, c, t, SET);
    assert.deepEqual(b.map((p) => p.key + p.color + p.geo.attributes.position.count), a.map((p) => p.key + p.color + p.geo.attributes.position.count), NAME[c][t]);
  }
});

// Criterion 5 (also covers Mahabharata)
test('Ramayana, Royal Ivory and Mahabharata build exactly what they built before', () => {
  for (const set of ['ramayana', 'royal', 'mahabharata']) for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = R.build(T, c, t, set), want = BASE[set + c + t];
    assert.deepEqual([parts.map((p) => p.key).join(','), tris(parts), +boxOf(parts).max.y.toFixed(3)], want, set + c + t);
  }
  assert.ok(R.build(T, 'w', 'k', 'greek') === null, 'no figure for a set without one');
});

// Criterion 6 (3D-D9)
test('the Panchatantra note, letter for letter, and the names unchanged', () => {
  const c2 = {}; c2.window = c2; vm.createContext(c2);
  for (const f of ['avatar', 'themes']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js', f + '.js'), 'utf8'), c2);
  const S = vm.runInContext('Avatar.SETS', c2);
  assert.equal(S.panchatantra.note, 'Forest friends against river rascals. Full 3D characters in 3D view.');
  assert.ok(!/[—–]/.test(S.panchatantra.note), 'no em dash');
  for (const c of ['w', 'b']) for (const t of ROLES) assert.equal(S.panchatantra[c][t][1], NAME[c][t], 'names unchanged: ' + c + t);
  assert.equal(S.mahabharata.note, 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.', 'the Mahabharata note as before');
  assert.equal(S.panchatantra.pw[3], TRIM.w, 'the forest trim is the set palette green');
  assert.equal(S.panchatantra.pb[5], TRIM.b, 'the river trim is the set palette brown-orange');
});

// Criterion 7, and the file is shipped
test('the figures load with the app, from code only: no model files, no network, no new dependencies', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/panchatantra3d.js'), 'utf8');
  assert.ok(!/https?:|fetch\(|XMLHttpRequest|Loader|\.glb|\.gltf|import\(|require\(/.test(src), 'no requests or model loaders');
  assert.ok(!/[—–]/.test(src), 'no em or en dashes');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'), at = (f) => html.indexOf('<script src="js/' + f + '.js"></script>');
  assert.ok(at('mahabharata3d') > at('ramayana3d') && at('panchatantra3d') > at('mahabharata3d'), 'index.html loads panchatantra3d.js after mahabharata3d.js');
  assert.match(fs.readFileSync(path.join(__dirname, '../scripts/build.sh'), 'utf8'), /ramayana3d mahabharata3d panchatantra3d /, 'build.sh lists it right after mahabharata3d');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies)).sort(), ['@capacitor-community/admob', '@capacitor-community/in-app-review', '@capacitor-community/text-to-speech' /* RS1 (RS-D15): Rani reads aloud */, '@capacitor/android', '@capacitor/app', '@capacitor/assets',
    '@capacitor/cli', '@capacitor/core', '@capacitor/local-notifications', '@capacitor/push-notifications', '@capacitor/share'], 'no new dependencies (the list at 926c0a0)');
});
