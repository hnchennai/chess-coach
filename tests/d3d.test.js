// Unit tests for slice D3D: Dragon Kingdoms 3D character figures (docs/specs/character-sets-3d.product.md, 3D-D46 to 3D-D51).
// Run: sh scripts/build.sh && node --test tests/d3d.test.js
// The figures are built here from the shipped files (www/vendor/three.min.js, www/js/ramayana3d.js, www/js/mahabharata3d.js,
// www/js/panchatantra3d.js, www/js/greek3d.js, www/js/norse3d.js, www/js/egypt3d.js, www/js/chola3d.js, www/js/wizard3d.js,
// www/js/dragon3d.js) in a plain VM, with no browser: the geometry is measured, not drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '../www');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'vendor/three.min.js'), 'utf8'), ctx);
for (const f of ['ramayana3d', 'mahabharata3d', 'panchatantra3d', 'greek3d', 'norse3d', 'egypt3d', 'chola3d', 'wizard3d']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js/' + f + '.js'), 'utf8'), ctx);
let missing = null; // before the slice there is no dragon3d.js: every Dragon Kingdoms test then fails on its own
try { vm.runInContext(fs.readFileSync(path.join(WWW, 'js/dragon3d.js'), 'utf8'), ctx); } catch (e) { missing = e; }
const R = vm.runInContext('Rama3D', ctx), T = vm.runInContext('THREE', ctx);

const SET = 'dragon';
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NAME = { w: { k: 'High King', q: 'Flame queen', r: 'Keep', b: 'Champion', n: 'Dragon', p: 'Shieldbearer' },
  b: { k: 'Iron King', q: 'Ember queen', r: 'Dark keep', b: 'Blackblade', n: 'Wyvern', p: 'Raider' } };
// the figure scale on the board per role (FIG_SCALE in src/js/board3d.js)
const FIG_SCALE = { k: 0.86, q: 0.84, r: 0.8, b: 0.8, n: 0.82, p: 0.7 };
// the people, the beasts (no riders, 3D-D46) and the towers
const PEOPLE = ['wk', 'wq', 'wb', 'wp', 'bk', 'bq', 'bb', 'bp'];
const BEASTS = ['wn', 'bn'];
// lower and wider figures (criterion 2): the knights
const LOW = ['wn', 'bn'];

// What the base commit (ff807b8) built for Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths, Norse Sagas, Ancient
// Egypt, Chola Empire and Wizard Academy: part keys in order, triangles and height. Criterion 5: the other figure sets must
// build exactly the same.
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
  cholabp: ['skin,tunic,silver,gold,eye,white,hair,lip,helmet,shield,boar,tusk,eyeA,steel', 10458, 1.182],
  wizardwk: ['robe,trim,gold,skin,hair,eye,white,lip,beard,hat,star,staff,crystal', 12012, 1.42],
  wizardwq: ['robe,trim,skin,hair,eye,white,lip,hat,gold,star,orb', 9296, 1.265],
  wizardwr: ['stone,trim,stone2,roof,gold,roof2,window,star,door', 4994, 1.325],
  wizardwb: ['robe,trim,gold,skin,apron,strap,hair,eye,white,lip,hat,star,potion,flask,bubble', 12148, 1.247],
  wizardwn: ['lion,feather,beak,eyeG,tuft,wing,wingL,robe,trim,skin,hair,eye,white,lip,hat,gold,star', 14856, 1.059],
  wizardwp: ['robe,trim,skin,book,page,hair,eye,white,lip,hat,gold,star,wand,spark', 8556, 1.17],
  wizardbk: ['cloak,trim,skin,shadow,eyeV,hood,clasp,staff,orb', 7680, 1.433],
  wizardbq: ['cloak,trim,skin,hair,eye,white,lip,hood,clasp,orb,glow', 10196, 1.129],
  wizardbr: ['stone,stone2,spike,window,door', 4072, 1.237],
  wizardbb: ['cloak,trim,skin,pouch,hair,eye,white,lip,hood,flask,smoke', 13332, 1.138],
  wizardbn: ['rock,bat,batL,finger,ear,eyeV,wing,cloak,trim,skin,hair,eye,white,lip,hood', 10714, 1.052],
  wizardbp: ['cloak,trim,skin,shoe,hair,eye,white,lip,hood,wand,spark', 10068, 1.129]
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
// how many separate pieces a part is made of (spikes, legs, swords, turrets): triangles that share a corner make one piece.
// keep(x, y, z): only the triangles whose corners all pass.
function pieces(parts, keep) {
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
  const by = {}; used.forEach((i) => { const r = find(i); (by[r] = by[r] || []).push(i); });
  return Object.keys(by).length;
}
// the pieces themselves, each as a list of points
function pieceList(parts) {
  const id = [], at = {}, pts = [], find = (i) => (id[i] === i ? i : (id[i] = find(id[i]))), join = (a, b) => { id[find(a)] = find(b); };
  let n = 0;
  parts.forEach((p) => {
    const a = p.geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) {
      const ix = [0, 1, 2].map((j) => { const v = [a[i + j * 3], a[i + j * 3 + 1], a[i + j * 3 + 2]], k = v.map((c) => Math.round(c * 1e5)).join(); if (at[k] === undefined) { at[k] = n; id[n] = n; pts[n] = v; n++; } return at[k]; });
      join(ix[0], ix[1]); join(ix[1], ix[2]);
    }
  });
  const by = {}; for (let i = 0; i < n; i++) { const r = find(i); (by[r] = by[r] || []).push(pts[i]); }
  return Object.values(by);
}
// how long and slim a piece is: its length (the two points farthest apart) over its width across that line (a ball 2, a
// spike or a horn more)
function pointed(pts) {
  let L = 0, A = null, B = null;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]); if (d > L) { L = d; A = pts[i]; B = pts[j]; } }
  const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L, (B[2] - A[2]) / L];
  const off = pts.map((p) => { const v = [p[0] - A[0], p[1] - A[1], p[2] - A[2]], t = v[0] * u[0] + v[1] * u[1] + v[2] * u[2]; return [v[0] - t * u[0], v[1] - t * u[1], v[2] - t * u[2]]; });
  let W = 0; for (let i = 0; i < off.length; i++) for (let j = i + 1; j < off.length; j++) W = Math.max(W, Math.hypot(off[i][0] - off[j][0], off[i][1] - off[j][1], off[i][2] - off[j][2]));
  return L / (W || 1e-9);
}
const boxPts = (pts) => { const b = new T.Box3(); pts.forEach((v) => b.expandByPoint(new T.Vector3(v[0], v[1], v[2]))); return b; };
// the width (along x) of a set of points between two heights
function widthAt(pts, y0, y1) { const q = pts.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[0]); return q.length ? Math.max(...q) - Math.min(...q) : 0; }
// how many different directions round the y axis the points between two heights take: a round shape many, a square or faceted one few
function facets(pts, y0, y1, cx, cz) { return new Set(pts.filter((p) => p[1] >= y0 && p[1] <= y1 && Math.hypot(p[0] - (cx || 0), p[2] - (cz || 0)) > 0.02).map((p) => Math.round(Math.atan2(p[2] - (cz || 0), p[0] - (cx || 0)) * 20))).size; }
// teeth along an edge: how many times the half width along the length (y) of a blade rises to a point and falls again
function teeth(pts, axis) {
  const L = axis === 'x' ? 0 : 1, W = axis === 'x' ? 1 : 0, lo = Math.min(...pts.map((p) => p[L])), hi = Math.max(...pts.map((p) => p[L])), mid = (Math.min(...pts.map((p) => p[W])) + Math.max(...pts.map((p) => p[W]))) / 2;
  const bins = [], n = 40;
  for (let i = 0; i < n; i++) { const q = pts.filter((p) => p[L] >= lo + (hi - lo) * i / n && p[L] < lo + (hi - lo) * (i + 1) / n); if (q.length) bins.push(Math.max(...q.map((p) => Math.abs(p[W] - mid)))); }
  let c = 0; for (let i = 1; i < bins.length - 1; i++) if (bins[i] > bins[i - 1] + 0.002 && bins[i] > bins[i + 1] + 0.002) c++;
  return c;
}
// points round the outline of a flat thing facing +z: how many times its radius from the middle rises to a point (by 0.02 or more)
function points(pts) {
  const b = boxPts(pts), c = center(b), n = 48, r = new Array(n).fill(0);
  pts.forEach((p) => { const a = Math.atan2(p[1] - c[1], p[0] - c[0]), i = Math.floor(((a + Math.PI) / (2 * Math.PI)) * n) % n; r[i] = Math.max(r[i], Math.hypot(p[0] - c[0], p[1] - c[1])); });
  const v = r.filter((x) => x > 0); let k = 0;
  for (let i = 0; i < v.length; i++) { const a = v[(i - 1 + v.length) % v.length], d = v[(i + 1) % v.length]; if (v[i] > a + 0.02 && v[i] > d + 0.02) k++; }
  return k;
}
const all = {};
// A figure, built once. Only for a set that says it has figures.
const fig = (set, c, t) => { assert.ok(!missing && R.has(set), set + ' has 3D figures' + (missing ? ' (' + missing.code + ')' : '')); return all[set + c + t] || (all[set + c + t] = R.build(T, c, t, set)); };
const part = (c, t, key) => { const p = fig(SET, c, t).find((q) => q.key === key); assert.ok(p, NAME[c][t] + ': has a ' + key); return p; };
const has = (c, t, key) => fig(SET, c, t).some((q) => q.key === key);
const height = (c, t) => boxOf(fig(SET, c, t)).max.y;
const is = (p, f) => f(hsl(p.color), p);
// a thing held: the shortest distance from its box to the figure's hands
function held(c, t, key) {
  const b = boxOf([part(c, t, key)]), hand = verts([part(c, t, 'hand')]);
  return Math.min(...hand.map((v) => b.distanceToPoint(new T.Vector3(v[0], v[1], v[2]))));
}
const FACE = new Set(['eye', 'white', 'lip', 'brow']);
const GREEN = (h) => h.h >= 85 && h.h <= 145 && h.s >= 0.25 && h.l >= 0.18 && h.l <= 0.6; // the green kingdom
const GOLD = (h) => h.h >= 33 && h.h <= 52 && h.s >= 0.45 && h.l >= 0.4; // gold, painted or metal
const STEEL = (h, p) => h.s <= 0.15 && h.l >= 0.68 && p.metal >= 0.5; // bright steel
const IRON = (h, p) => h.l <= 0.3 && h.s <= 0.3 && p.metal >= 0.3; // dark iron
const EMBER = (h) => h.h >= 8 && h.h <= 36 && h.s >= 0.7 && h.l >= 0.45; // ember orange
const DARK = (h) => h.l <= 0.3; // the dark side's main colours
const SKIN = (h) => h.h >= 12 && h.h <= 42 && h.s >= 0.2 && h.l >= 0.22 && h.l <= 0.85;
const eyesOf = (c, t) => boxOf([part(c, t, 'eye')]);
// how light a figure reads: the mean lightness of its surface, by area (the face and eyes left out)
const lightness = (parts) => { let s = 0, a = 0; parts.filter((p) => !FACE.has(p.key)).forEach((p) => { const w = area(p); s += w * hsl(p.color).l; a += w; }); return s / a; };

// Criterion 1
test('Dragon Kingdoms has 3D figures, and the sets that had them still do', () => {
  assert.equal(R.has('dragon'), true);
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola', 'wizard']) assert.equal(R.has(s), true, s);
  for (const s of ['classic', undefined]) assert.equal(R.has(s), false, String(s)); // not Heroes: Hero League has figures since H3D
});

test('all 12 Dragon Kingdoms colour and role pairs build a figure, every part with real geometry and a colour', () => {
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
    assert.ok(far <= 0.45, who + ': feet, gowns, bases, legs and tails on the pedestal (' + far.toFixed(3) + ')');
  }
  for (const ct of LOW) { const b = boxOf(fig(SET, ct[0], ct[1])); assert.ok(Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) >= 0.5, NAME[ct[0]][ct[1]] + ': wide'); }
});

test('each figure faces the player (+z): the eyes are on the front, the keeps’ doors too', () => {
  const FRONT = { wr: 'door', br: 'door' };
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const who = NAME[c][t], key = FRONT[c + t] || 'eye', p = part(c, t, key);
    let z = 0, n = 0; each([p], (x, y, zz) => { z += zz; n++; });
    assert.ok(z / n > 0.02, who + ': the ' + key + ' is on the front (' + (z / n).toFixed(3) + ')');
  }
});

// Criterion 2: white and black of the same role clearly different at a glance, by shape and not only by colour
test('white and black of the same role are clearly different: another shape, lighter against darker', () => {
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t);
    const pw = new Set(w.map((p) => p.key + p.color)), pb = new Set(b.map((p) => p.key + p.color));
    assert.ok([...pw].filter((k) => !pb.has(k)).length >= 3, t + ': at least three parts differ in shape or colour');
    const kw = new Set(w.map((p) => p.key)), kb = new Set(b.map((p) => p.key));
    assert.ok([...kw].filter((k) => !kb.has(k)).length + [...kb].filter((k) => !kw.has(k)).length >= 2, t + ': parts one side has and the other has not (' + [...kw].filter((k) => !kb.has(k)) + ' / ' + [...kb].filter((k) => !kw.has(k)) + ')');
    assert.ok(tris(w) !== tris(b), t + ': different shapes, not a recolour');
    assert.ok(lightness(w) >= lightness(b) + 0.2, NAME.w[t] + ' (' + lightness(w).toFixed(2) + ') reads lighter than ' + NAME.b[t] + ' (' + lightness(b).toFixed(2) + ')');
  }
});

// 3D-D48: the kingdoms differ by shape: rounded armour and capes against spiky, angular armour
test('3D-D48: every Iron kingdom figure has spikes; no Green kingdom figure has any', () => {
  for (const t of ROLES) {
    const sp = part('b', t, 'spike'), n = pieces([sp]);
    assert.ok(n >= 4, NAME.b[t] + ': spikes (' + n + ')');
    for (const pc of pieceList([sp])) assert.ok(pointed(pc) >= 2.1, NAME.b[t] + ': each spike comes to a point, long and slim (' + pointed(pc).toFixed(2) + ')');
    assert.ok(is(sp, DARK), NAME.b[t] + ': dark iron spikes (' + sp.color + ')');
    assert.ok(!has('w', t, 'spike'), NAME.w[t] + ': no spikes on the Green kingdom');
  }
});

test('3D-D48: the Green kingdom’s armour is round, the Iron kingdom’s angular; the High King and the Champion wear green capes', () => {
  for (const t of ['k', 'b']) {
    const w = verts([part('w', t, 'cuirass')]), b = verts([part('b', t, 'cuirass')]);
    const fw = facets(w, 0.5, 0.56), fb = facets(b, 0.5, 0.56);
    assert.ok(fw >= 20, NAME.w[t] + ': a round breastplate (' + fw + ' directions)');
    assert.ok(fb <= 10, NAME.b[t] + ': an angular breastplate (' + fb + ' directions)');
    assert.ok(is(part('w', t, 'cuirass'), STEEL), NAME.w[t] + ': bright steel (' + part('w', t, 'cuirass').color + ')');
    assert.ok(is(part('b', t, 'cuirass'), IRON), NAME.b[t] + ': dark iron (' + part('b', t, 'cuirass').color + ')');
    // round shoulder plates against angular ones
    const pw = verts([part('w', t, 'pauldron')]), pb = verts([part('b', t, 'pauldron')]);
    const sw = facets(pw.filter((v) => v[0] > 0.05), 0.5, 0.7, boxPts(pw.filter((v) => v[0] > 0.05)).getCenter(new T.Vector3()).x, 0), sb = facets(pb.filter((v) => v[0] > 0.05), 0.5, 0.7, boxPts(pb.filter((v) => v[0] > 0.05)).getCenter(new T.Vector3()).x, 0);
    assert.ok(sw > sb + 4, NAME.w[t] + ': round shoulder plates (' + sw + '), ' + NAME.b[t] + ' angular ones (' + sb + ')');
    const cp = part('w', t, 'cape'), cb = boxOf([cp]);
    assert.ok(is(cp, GREEN), NAME.w[t] + ': a green cape (' + cp.color + ')');
    assert.ok(cb.max.y >= 0.6 && cb.min.y <= 0.3 && cb.min.z <= -0.12, NAME.w[t] + ': the cape hangs from the shoulders down the back');
    assert.ok(!has('b', t, 'cape'), NAME.b[t] + ': no cape on the Iron kingdom');
  }
});

// 3D-D40 and 3D-D48: painted statues with the set colours as accents (themes.js: green, gold and pale stone for the Green
// kingdom; dark iron, near-black and ember orange for the Iron kingdom)
test('3D-D40: the Green kingdom in green and gold, the Iron kingdom dark with ember orange; the people have skin tones', () => {
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t), cw = w.filter((p) => !FACE.has(p.key)), cb = b.filter((p) => !FACE.has(p.key));
    assert.ok(cw.some((p) => is(p, GREEN) && area(p) >= 0.03), NAME.w[t] + ': green');
    assert.ok(cw.some((p) => is(p, GOLD)), NAME.w[t] + ': gold');
    assert.ok(cb.some((p) => is(p, DARK) && area(p) >= 0.1), NAME.b[t] + ': dark iron or dark stone');
    assert.ok(cb.some((p) => is(p, EMBER)), NAME.b[t] + ': ember orange');
    assert.ok(!cb.some((p) => is(p, (h) => h.l >= 0.8) && area(p) >= 0.03), NAME.b[t] + ': nothing large and light on the Iron kingdom');
    assert.ok(!cb.some((p) => is(p, GREEN) && area(p) >= 0.01), NAME.b[t] + ': no green on the Iron kingdom');
  }
  for (const ct of ['wk', 'wb', 'wp']) assert.ok(fig(SET, ct[0], ct[1]).some((p) => is(p, STEEL) && area(p) >= 0.05), NAME[ct[0]][ct[1]] + ': bright steel');
  for (const ct of ['bk', 'bb', 'bp']) assert.ok(fig(SET, ct[0], ct[1]).some((p) => is(p, IRON) && area(p) >= 0.05), NAME[ct[0]][ct[1]] + ': dark iron');
  for (const ct of PEOPLE) {
    const skin = fig(SET, ct[0], ct[1]).find((p) => p.key === 'skin'), who = NAME[ct[0]][ct[1]];
    assert.ok(skin, who + ': has skin');
    assert.ok(is(skin, SKIN), who + ': a skin tone (' + skin.color + ')');
    assert.ok(has(ct[0], ct[1], 'lip') && has(ct[0], ct[1], 'eye'), who + ': a painted face');
  }
});

// Within each side the people read apart by outline at board size: height, headgear and what they hold
test('the King, the Champion and the pawn on each side differ in height, headgear and what they hold', () => {
  for (const c of ['w', 'b']) {
    const k = height(c, 'k'), q = height(c, 'q'), b = height(c, 'b'), p = height(c, 'p');
    assert.ok(k >= b + 0.08 && b >= p + 0.08, NAME[c].k + ' ' + k.toFixed(3) + ', ' + NAME[c].b + ' ' + b.toFixed(3) + ', ' + NAME[c].p + ' ' + p.toFixed(3));
    assert.ok(k >= q + 0.08, NAME[c].k + ' taller than ' + NAME[c].q);
    // headgear: a crown, a crested or horned helm, a plain helmet
    assert.ok(has(c, 'k', 'crown') && !has(c, 'k', 'helm') && !has(c, 'k', 'helmet'), NAME[c].k + ': a crown');
    assert.ok(has(c, 'q', 'crown') && !has(c, 'q', 'helm'), NAME[c].q + ': a crown');
    assert.ok(has(c, 'b', 'helm') && !has(c, 'b', 'crown') && has(c, 'b', c === 'w' ? 'plume' : 'horn'), NAME[c].b + ': a helm with a ' + (c === 'w' ? 'plume' : 'pair of horns'));
    assert.ok(has(c, 'p', 'helmet') && !has(c, 'p', 'crown') && !has(c, 'p', 'plume') && !has(c, 'p', 'horn'), NAME[c].p + ': a plain helmet');
    // what they hold: one sword, two swords, a shield and a short weapon, a flame
    assert.equal(pieces([part(c, 'k', 'blade')]), 1, NAME[c].k + ': one sword');
    assert.equal(pieces([part(c, 'b', 'blade')]), 2, NAME[c].b + ': two swords');
    assert.ok(has(c, 'p', 'shield') && !has(c, 'p', 'blade'), NAME[c].p + ': a shield, no sword');
    assert.ok(has(c, 'q', 'flame') && !has(c, 'q', 'blade') && !has(c, 'q', 'shield'), NAME[c].q + ': a flame, no weapon');
    assert.ok(!has(c, 'k', 'shield') && !has(c, 'b', 'shield'), NAME[c].k + ' and ' + NAME[c].b + ': no shield');
  }
});

// Kids play this set: proud, not scary; no teeth on show, no skulls, bones or gore, and nothing blood red (3D-D47)
test('friendly for kids: no teeth, skulls, bones or gore, no blood red, and the dragons’ mouths closed', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) for (const p of fig(SET, c, t)) {
    assert.ok(!/skull|bone|blood|gore|fang|teeth|tooth|tongue|mouth/i.test(p.key), NAME[c][t] + ': no ' + p.key);
    assert.ok(!is(p, (h) => (h.h <= 8 || h.h >= 345) && h.s >= 0.5 && h.l >= 0.25 && h.l <= 0.55) || p.key === 'lip', NAME[c][t] + ' ' + p.key + ': no blood red (' + p.color + ')');
  }
});

// The cast table: what a player must see on each figure
test('the cast: the High King wears a rounded gold crown, a green cape and bright steel, and holds a sword point down', () => {
  const eye = eyesOf('w', 'k'), cr = part('w', 'k', 'crown'), cb = boxOf([cr]);
  assert.ok(is(cr, GOLD) && cr.metal >= 0.5, 'High King: a gold crown (' + cr.color + ')');
  assert.ok(cb.min.y >= eye.max.y - 0.02 && cb.max.y >= eye.max.y + 0.15, 'High King: the crown on his head');
  const cv = verts([cr]), top = cb.max.y;
  assert.ok(widthAt(cv, top - 0.02, top) >= 0.03 && pieceList([cr]).every((pc) => { const s = size(boxPts(pc)).sort((a, b) => a - b); return s[2] <= 2.2 * s[1] || s[0] >= 0.02; }), 'High King: a rounded crown, its points topped with balls');
  const bl = part('w', 'k', 'blade'), bb = boxOf([bl]), hb = boxOf([part('w', 'k', 'hand')]);
  assert.ok(is(bl, STEEL), 'High King: a bright steel sword (' + bl.color + ')');
  assert.ok(bb.min.y <= 0.12 && bb.max.y <= hb.max.y && size(bb)[1] >= 0.35, 'High King: the sword held point down, below his hands');
  assert.ok(Math.abs(center(bb)[0]) <= 0.08 && bb.min.z >= 0.1, 'High King: the sword in front of him');
  assert.ok(boxOf([part('w', 'k', 'gold')]).distanceToPoint(new T.Vector3(center(bb)[0], bb.max.y + 0.03, center(bb)[2])) <= 0.03, 'High King: a gold hilt above the blade');
  assert.ok(held('w', 'k', 'gold') <= 0.02, 'High King: his hands on the hilt');
  assert.ok(teeth(verts([bl])) <= 1, 'High King: a smooth blade');
});

test('the cast: the Flame queen wears a long green gown and a crown, a gold flame in her open palm', () => {
  const g = part('w', 'q', 'gown'), gb = boxOf([g]);
  assert.ok(is(g, GREEN) && gb.min.y <= 0.03 && gb.max.y >= 0.55, 'Flame queen: a long green gown');
  assert.ok(widthAt(verts([g]), 0, 0.05) >= 0.44, 'Flame queen: the gown wide at the hem');
  const eye = eyesOf('w', 'q'), cr = part('w', 'q', 'crown'), cb = boxOf([cr]);
  assert.ok(is(cr, GOLD) && cb.min.y >= eye.max.y - 0.02, 'Flame queen: a gold crown on her head');
  const fl = part('w', 'q', 'flame'), fb = boxOf([fl]);
  assert.ok(is(fl, (h) => h.h >= 38 && h.h <= 56 && h.s >= 0.7 && h.l >= 0.5) && fl.metal <= 0.2 && fl.rough <= 0.4, 'Flame queen: a bright gold flame (' + fl.color + ')');
  assert.ok(size(fb)[1] >= 1.3 * Math.max(size(fb)[0], size(fb)[2]), 'Flame queen: a flame rising to a point');
  const hb = boxOf([part('w', 'q', 'hand')]);
  assert.ok(held('w', 'q', 'flame') <= 0.02 && fb.min.y >= hb.min.y && center(fb)[1] >= center(hb)[1] + 0.04, 'Flame queen: the flame sits on her palm');
  assert.ok(fb.min.y >= 0.55, 'Flame queen: her palm held up');
  assert.ok(!has('w', 'q', 'cuirass') && !has('w', 'q', 'armor'), 'Flame queen: a sorceress, not armoured');
});

test('the cast: the Keep is a stone castle tower with round turrets and green banners', () => {
  const st = part('w', 'r', 'stone'), sb = boxOf([st]), sv = verts([st]);
  assert.ok(is(st, (h) => h.l >= 0.7 && h.s <= 0.3) && sb.min.y <= 0.01 && size(sb)[1] >= 0.6, 'Keep: a tall pale stone tower');
  assert.ok(facets(sv, sb.min.y + 0.3, sb.min.y + 0.36) >= 20, 'Keep: a round tower');
  const tu = part('w', 'r', 'turret'), tp = pieceList([tu]).filter((pc) => size(boxPts(pc))[1] >= 0.12);
  assert.ok(tp.length >= 2, 'Keep: two or more round turrets (' + tp.length + ')');
  for (const pc of tp) { const c = center(boxPts(pc)); assert.ok(facets(pc, c[1] - 0.03, c[1] + 0.03, c[0], c[2]) >= 14, 'Keep: each turret round'); }
  const ro = part('w', 'r', 'roof');
  assert.ok(pieces([ro]) >= 2, 'Keep: pointed turret roofs');
  const ba = part('w', 'r', 'banner'), bnb = boxOf([ba]);
  assert.ok(is(ba, GREEN), 'Keep: green banners (' + ba.color + ')');
  assert.ok(pieces([ba]) >= 2 && bnb.min.y >= 0.4, 'Keep: two or more banners, up high');
  assert.ok(boxOf([part('w', 'r', 'gold')]).intersectsBox(bnb.clone().expandByScalar(0.01)), 'Keep: a gold mark on the banners');
  const wi = part('w', 'r', 'window');
  assert.ok(pieces([wi]) >= 3 && is(wi, (h) => h.h >= 30 && h.h <= 60 && h.l >= 0.55), 'Keep: warm lit windows');
  assert.ok(height('w', 'r') >= 1.05, 'Keep: tall (' + height('w', 'r').toFixed(3) + ')');
});

test('the cast: the Champion is a knight in rounded steel armour with a plumed helm and two crossed swords', () => {
  const eye = eyesOf('w', 'b'), hm = part('w', 'b', 'helm'), hb = boxOf([hm]), hv = verts([hm]);
  assert.ok(is(hm, STEEL), 'Champion: a bright steel helm');
  assert.ok(hb.max.y >= eye.max.y + 0.1 && widthAt(hv, hb.max.y - 0.03, hb.max.y) >= 0.25 * size(hb)[0], 'Champion: a round helm over his head');
  const pl = boxOf([part('w', 'b', 'plume')]);
  assert.ok(pl.max.y >= hb.max.y + 0.06 && pl.min.y >= hb.min.y, 'Champion: a plume on top of the helm');
  const sw = pieceList([part('w', 'b', 'blade')]);
  assert.equal(sw.length, 2, 'Champion: two swords');
  const [a, b] = sw.map(boxPts);
  assert.ok(a.intersectsBox(b), 'Champion: the two swords cross');
  const dir = (pc) => { const bx = boxPts(pc), s = size(bx), hi = pc.reduce((m, v) => (v[1] > m[1] ? v : m)), lo = pc.reduce((m, v) => (v[1] < m[1] ? v : m)); return Math.atan2(hi[0] - lo[0], hi[1] - lo[1]); };
  assert.ok(Math.abs(dir(sw[0]) - dir(sw[1])) >= 0.6, 'Champion: the swords cross at an angle');
  assert.ok(Math.min(a.max.y, b.max.y) >= eye.min.y, 'Champion: the swords raised, their points up by his head');
  assert.ok(is(part('w', 'b', 'blade'), STEEL), 'Champion: bright steel swords');
  assert.ok(held('w', 'b', 'blade') <= 0.03, 'Champion: he holds them');
});

test('the cast: the Dragon has four legs and wings, rears with wings raised, green with a gold belly, small horns, no rider', () => {
  const sc = part('w', 'n', 'scale');
  assert.ok(is(sc, GREEN), 'Dragon: green (' + sc.color + ')');
  const legs = pieceList([part('w', 'n', 'leg')]);
  assert.equal(legs.length, 4, 'Dragon: four legs');
  const lows = legs.map((pc) => boxPts(pc).min.y).sort((x, y) => x - y);
  assert.ok(lows[0] <= 0.05 && lows[1] <= 0.05, 'Dragon: standing on its hind legs');
  assert.ok(lows[2] >= 0.3 && lows[3] >= 0.3, 'Dragon: rearing, its front legs off the ground (' + lows.map((x) => x.toFixed(2)).join(' ') + ')');
  const be = part('w', 'n', 'belly'), bb = boxOf([be]);
  assert.ok(is(be, GOLD), 'Dragon: a gold belly (' + be.color + ')');
  assert.ok(boxOf([sc]).containsPoint(new T.Vector3(...center(bb))) || boxOf([sc]).intersectsBox(bb), 'Dragon: the belly on its body');
  const eye = eyesOf('w', 'n'), wi = part('w', 'n', 'wing'), wb = boxOf([wi]);
  assert.ok(eye.min.y >= 0.7, 'Dragon: rearing, its head held high (' + eye.min.y.toFixed(3) + ')');
  assert.ok(wb.max.y >= eye.max.y && size(wb)[1] >= 0.35, 'Dragon: wings raised high');
  assert.ok(Math.hypot(size(wb)[0], size(wb)[2]) >= 0.5, 'Dragon: two wings spread');
  assert.ok(pieces([part('w', 'n', 'wingB')]) >= 2, 'Dragon: wing bones');
  const ho = pieceList([part('w', 'n', 'horn')]);
  assert.ok(ho.length >= 2 && ho.length <= 4 && ho.every((pc) => Math.max(...size(boxPts(pc))) <= 0.12), 'Dragon: small horns');
  assert.ok(!has('w', 'n', 'skin') && !has('w', 'n', 'hand'), 'Dragon: no rider (3D-D46)');
});

test('the cast: the Shieldbearer has a round steel helmet, a big green shield with a gold emblem and a short spear; unlike every earlier pawn', () => {
  const eye = eyesOf('w', 'p'), hm = part('w', 'p', 'helmet'), hb = boxOf([hm]), hv = verts([hm]);
  assert.ok(is(hm, STEEL), 'Shieldbearer: a bright steel helmet (' + hm.color + ')');
  assert.ok(hb.max.y >= eye.max.y + 0.08 && widthAt(hv, hb.max.y - 0.025, hb.max.y) >= 0.3 * size(hb)[0], 'Shieldbearer: a round helmet, no crest or point');
  const sh = part('w', 'p', 'shield'), sb = boxOf([sh]), sv = verts([sh]);
  assert.ok(is(sh, GREEN), 'Shieldbearer: a green shield (' + sh.color + ')');
  assert.ok(size(sb)[1] >= 0.38, 'Shieldbearer: a big shield (' + size(sb)[1].toFixed(3) + ')');
  assert.ok(size(sb)[1] >= 1.3 * Math.max(size(sb)[0], size(sb)[2]), 'Shieldbearer: a tall shield, not a round one');
  assert.ok(widthAt(sv, sb.min.y, sb.min.y + 0.05) <= 0.35 * Math.max(size(sb)[0], size(sb)[2]), 'Shieldbearer: the shield comes to a point at the bottom');
  assert.ok(sb.max.z >= 0.15, 'Shieldbearer: the shield in front');
  const em = boxOf([part('w', 'p', 'gold')]);
  assert.ok(sb.clone().expandByScalar(0.02).containsPoint(new T.Vector3(...center(em))) && em.max.z >= sb.max.z - 0.01, 'Shieldbearer: a gold emblem on the shield’s face');
  const sp = boxOf([part('w', 'p', 'wood')]), hd = boxOf([part('w', 'p', 'spearhead')]);
  assert.ok(size(sp)[1] >= 0.45 && size(sp)[1] <= 1.0 && held('w', 'p', 'wood') <= 0.02, 'Shieldbearer: a short spear in his hand (' + size(sp)[1].toFixed(3) + ')');
  assert.ok(hd.min.y >= sp.max.y - 0.06, 'Shieldbearer: the spearhead on top');
  // the earlier pawns: the Hoplite (crest, round shield), the Viking (nose guard, round shield), the Scarab guard (headcloth),
  // the Chola soldier (turban), the Chalukya soldier (pointed helmet), the Pandava warrior (round shield), the Kaurava (spear)
  const keys = new Set(fig(SET, 'w', 'p').map((p) => p.key));
  for (const k of ['crest', 'noseguard', 'cloth', 'turban', 'scarab', 'tiger', 'boar', 'paint']) assert.ok(!keys.has(k), 'Shieldbearer: no ' + k);
  for (const [set, c] of [['greek', 'w'], ['norse', 'w'], ['egypt', 'w'], ['chola', 'w'], ['chola', 'b'], ['mahabharata', 'w'], ['mahabharata', 'b']]) {
    const other = R.build(T, c, 'p', set), osh = other.find((p) => p.key === 'shield');
    const sig = (parts) => parts.map((p) => p.key).sort().join();
    assert.notEqual(sig(fig(SET, 'w', 'p')), sig(other), 'Shieldbearer: other parts than ' + set + c);
    if (osh) { const ob = size(boxOf([osh])); assert.ok(Math.abs(size(sb)[1] / Math.max(size(sb)[0], size(sb)[2]) - ob[1] / Math.max(ob[0], ob[2])) >= 0.2 || size(sb)[1] >= 1.3 * ob[1], 'Shieldbearer: another shape or size of shield than ' + set + c); }
  }
});

test('the cast: the Iron King wears a spiked iron crown and dark iron armour with ember trim, and holds a jagged sword', () => {
  const eye = eyesOf('b', 'k'), cr = part('b', 'k', 'crown'), cb = boxOf([cr]);
  assert.ok(is(cr, IRON) && cb.min.y >= eye.max.y - 0.02, 'Iron King: an iron crown on his head');
  const up = pieces([part('b', 'k', 'spike')], (x, y) => y >= eye.max.y + 0.05);
  assert.ok(up >= 5, 'Iron King: spikes on his crown (' + up + ')');
  const tr = part('b', 'k', 'ember');
  assert.ok(is(tr, EMBER) && boxOf([tr]).intersectsBox(boxOf([part('b', 'k', 'cuirass')]).expandByScalar(0.02)), 'Iron King: ember-orange trim on his armour');
  const bl = part('b', 'k', 'blade'), bb = boxOf([bl]);
  assert.ok(is(bl, (h) => h.l <= 0.4), 'Iron King: a dark blade (' + bl.color + ')');
  assert.ok(teeth(verts([bl])) >= 3, 'Iron King: a jagged blade (' + teeth(verts([bl])) + ' teeth)');
  assert.ok(size(bb)[1] >= 0.35 && held('b', 'k', 'blade') <= 0.08, 'Iron King: the sword in his hand');
  const wb = boxOf([part('w', 'k', 'blade')]);
  assert.ok(center(bb)[1] >= center(wb)[1] + 0.2, 'Iron King: the sword raised, unlike the High King’s');
});

test('the cast: the Ember queen wears a dark gown and a spiked crown, an orange ember in her open palm', () => {
  const g = part('b', 'q', 'gown'), gb = boxOf([g]);
  assert.ok(is(g, DARK) && gb.min.y <= 0.03 && gb.max.y >= 0.55, 'Ember queen: a long dark gown');
  const eye = eyesOf('b', 'q');
  assert.ok(has('b', 'q', 'crown') && boxOf([part('b', 'q', 'crown')]).min.y >= eye.max.y - 0.03, 'Ember queen: a crown on her head');
  assert.ok(pieces([part('b', 'q', 'spike')], (x, y) => y >= eye.max.y + 0.05) >= 4, 'Ember queen: a spiked crown');
  const fl = part('b', 'q', 'flame'), fb = boxOf([fl]);
  assert.ok(is(fl, EMBER) && fl.metal <= 0.2 && fl.rough <= 0.4, 'Ember queen: an orange ember (' + fl.color + ')');
  const hb = boxOf([part('b', 'q', 'hand')]);
  assert.ok(held('b', 'q', 'flame') <= 0.02 && center(fb)[1] >= center(hb)[1] + 0.03, 'Ember queen: the ember sits on her palm');
  const wf = boxOf([part('w', 'q', 'flame')]);
  assert.ok(Math.abs(center(fb)[0] - center(wf)[0]) >= 0.08 || Math.abs(center(fb)[1] - center(wf)[1]) >= 0.08, 'Ember queen: held another way than the Flame queen’s flame');
  assert.ok(!has('b', 'q', 'cuirass'), 'Ember queen: a sorceress, not armoured');
});

test('the cast: the Dark keep is a square dark tower with battlements, spikes and ember-lit windows; not the Wizard Black spire', () => {
  const st = part('b', 'r', 'stone'), sb = boxOf([st]), sv = verts([st]);
  assert.ok(is(st, DARK) && sb.min.y <= 0.01 && size(sb)[1] >= 0.6, 'Dark keep: a tall dark tower');
  const f = facets(sv, 0.35, 0.45);
  assert.ok(f <= 8, 'Dark keep: square, not round (' + f + ' directions)');
  const cx = (y) => { const q = sv.filter((v) => Math.abs(v[1] - y) <= 0.03); return q.length ? (Math.max(...q.map((v) => v[0])) + Math.min(...q.map((v) => v[0]))) / 2 : NaN; };
  const xs = [0.2, 0.4, 0.6].map(cx).filter(Number.isFinite);
  assert.ok(xs.length >= 2 && Math.max(...xs) - Math.min(...xs) <= 0.01, 'Dark keep: standing straight, not crooked');
  const bt = part('b', 'r', 'merlon');
  assert.ok(pieces([bt]) >= 8 && boxOf([bt]).max.y >= height('b', 'r') - 0.2, 'Dark keep: battlements round the top (' + pieces([bt]) + ')');
  assert.ok(pieces([part('b', 'r', 'spike')]) >= 4, 'Dark keep: spikes');
  const wi = part('b', 'r', 'window');
  assert.ok(is(wi, EMBER) && pieces([wi]) >= 3, 'Dark keep: three or more ember-lit windows');
  const spire = R.build(T, 'b', 'r', 'wizard'), ss = verts(spire.filter((p) => p.key === 'stone'));
  assert.ok(facets(ss, 0.35, 0.45) >= 12, 'the Wizard Black spire is round');
  assert.ok(!has('b', 'r', 'roof') && !has('b', 'r', 'turret') && !has('b', 'r', 'banner'), 'Dark keep: not the Keep');
  assert.ok(height('b', 'r') >= 1.0, 'Dark keep: tall (' + height('b', 'r').toFixed(3) + ')');
});

test('the cast: the Blackblade is a knight in spiky dark armour with a horned helm and two dark swords', () => {
  const eye = eyesOf('b', 'b'), hm = part('b', 'b', 'helm');
  assert.ok(is(hm, IRON) && boxOf([hm]).max.y >= eye.max.y + 0.08, 'Blackblade: a dark iron helm');
  const ho = pieceList([part('b', 'b', 'horn')]);
  assert.equal(ho.length, 2, 'Blackblade: two horns');
  for (const pc of ho) { const b = boxPts(pc); assert.ok(b.min.y >= eye.max.y && b.max.y >= boxOf([hm]).max.y, 'Blackblade: horns rising from the helm'); }
  assert.ok(pieces([part('b', 'b', 'spike')], (x, y) => y <= eye.min.y) >= 4, 'Blackblade: spikes on his armour');
  const sw = pieceList([part('b', 'b', 'blade')]);
  assert.equal(sw.length, 2, 'Blackblade: two swords');
  assert.ok(is(part('b', 'b', 'blade'), (h) => h.l <= 0.4), 'Blackblade: dark swords');
  assert.ok(held('b', 'b', 'blade') <= 0.03, 'Blackblade: he holds them');
  const [a, b] = sw.map(boxPts);
  assert.ok(!a.intersectsBox(b), 'Blackblade: the swords held apart, not crossed like the Champion’s');
  assert.ok(!has('b', 'b', 'plume'), 'Blackblade: no plume');
});

test('the cast: the Wyvern has two legs and wings for arms, rears, dark with ember-orange wing webs, no rider', () => {
  const sc = part('b', 'n', 'scale');
  assert.ok(is(sc, DARK), 'Wyvern: dark (' + sc.color + ')');
  const legs = pieceList([part('b', 'n', 'leg')]);
  assert.equal(legs.length, 2, 'Wyvern: two legs');
  assert.ok(legs.every((pc) => boxPts(pc).min.y <= 0.05), 'Wyvern: standing on its two legs');
  const wi = part('b', 'n', 'wing'), wb = boxOf([wi]);
  assert.ok(is(wi, EMBER) || is(wi, (h) => h.h >= 8 && h.h <= 36 && h.s >= 0.6 && h.l >= 0.4), 'Wyvern: ember-orange wing webs (' + wi.color + ')');
  const eye = eyesOf('b', 'n');
  assert.ok(eye.min.y >= 0.7, 'Wyvern: rearing, its head held high');
  assert.ok(wb.max.y >= eye.min.y && Math.hypot(size(wb)[0], size(wb)[2]) >= 0.5, 'Wyvern: wings raised and spread');
  // wings for arms: a claw at each wing's wrist, up on the wing, and no front legs
  const cl = pieceList([part('b', 'n', 'claw')]).map(boxPts), wrists = cl.filter((b) => b.min.y >= 0.5 && b.intersectsBox(boxOf([part('b', 'n', 'wingB')]).expandByScalar(0.03)));
  assert.ok(wrists.length >= 2, 'Wyvern: a claw at each wing’s wrist (' + wrists.length + ')');
  assert.ok(pieces([part('b', 'n', 'spike')]) >= 4, 'Wyvern: spikes along its back');
  assert.ok(!has('b', 'n', 'skin') && !has('b', 'n', 'hand'), 'Wyvern: no rider (3D-D46)');
  assert.ok(pieceList([part('w', 'n', 'leg')]).length !== legs.length, 'Wyvern and Dragon: another shape');
});

test('the cast: the Raider has a spiky dark helmet, a jagged dark shield and a short axe', () => {
  const eye = eyesOf('b', 'p'), hm = part('b', 'p', 'helmet');
  assert.ok(is(hm, IRON) && boxOf([hm]).max.y >= eye.max.y + 0.06, 'Raider: a dark iron helmet');
  assert.ok(pieces([part('b', 'p', 'spike')], (x, y) => y >= eye.max.y + 0.03) >= 3, 'Raider: spikes on his helmet');
  const sh = part('b', 'p', 'shield'), sv = verts([sh]);
  assert.ok(is(sh, DARK), 'Raider: a dark shield (' + sh.color + ')');
  assert.ok(points(sv) >= 5, 'Raider: a jagged shield, its rim in points (' + points(sv) + ')');
  assert.ok(points(verts([part('w', 'p', 'shield')])) <= 3, 'Shieldbearer: a smooth shield');
  assert.ok(boxOf([sh]).max.z >= 0.12, 'Raider: the shield in front');
  const ax = boxOf([part('b', 'p', 'axe')]), ha = boxOf([part('b', 'p', 'wood')]);
  assert.ok(size(ha)[1] >= 0.2 && size(ha)[1] <= 0.6 && held('b', 'p', 'wood') <= 0.02, 'Raider: a short axe in his hand (' + size(ha)[1].toFixed(3) + ')');
  assert.ok(ax.intersectsBox(ha.clone().expandByScalar(0.02)) && center(ax)[1] >= center(ha)[1], 'Raider: the axe head at the top of the haft');
  assert.ok(is(part('b', 'p', 'axe'), IRON), 'Raider: a dark iron axe head');
});

// The board's material cache key (src/js/board3d.js) leaves out metalness: a part key, colour and roughness must not
// stand for two materials that differ only in metalness, or one figure would show the other's material.
test('no part in any figure set shares a material cache key with another part that differs only in metalness', () => {
  const seen = {};
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola', 'wizard', SET]) for (const c of ['w', 'b']) for (const t of ROLES)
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
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), maxR = Math.max(...Object.values(r)), maxD = Math.max(...Object.values(m));
  assert.equal(maxR, r.bk, 'Ravana is the heaviest Ramayana figure');
  assert.equal(maxR, 53052, 'Ravana as at the base');
  assert.ok(maxD <= 63662, 'heaviest Dragon Kingdoms figure ' + maxD + ' vs Ravana + 20% (63,662)');
  assert.ok(sum(m) <= 169109, 'Dragon Kingdoms set ' + sum(m) + ' vs the Ramayana set + 20% (169,109)');
  console.log('# triangles: ' + Object.entries(m).map(([k, v]) => NAME[k[0]][k[1]] + ' ' + v).join(', ') + '; Dragon Kingdoms total ' + sum(m) + ', heaviest ' + maxD + '; Ramayana total ' + sum(r) + ', Ravana ' + maxR);
});

test('the figures are the same every time they are built', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const a = fig(SET, c, t), b = R.build(T, c, t, SET);
    assert.deepEqual(b.map((p) => p.key + p.color + p.geo.attributes.position.count), a.map((p) => p.key + p.color + p.geo.attributes.position.count), NAME[c][t]);
  }
});

// Criterion 5 (covers every earlier figure set) and the standard-piece sets
test('Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths, Norse Sagas, Ancient Egypt, Chola Empire and Wizard Academy build exactly what they built before', () => {
  for (const set of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola', 'wizard']) for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = R.build(T, c, t, set), want = BASE[set + c + t];
    assert.deepEqual([parts.map((p) => p.key).join(','), tris(parts), +boxOf(parts).max.y.toFixed(3)], want, set + c + t);
  }
  for (const s of ['classic']) for (const c of ['w', 'b']) assert.ok(R.build(T, c, 'k', s) === null, s + ': no figure, the standard pieces as before'); // not Hero League: it has figures since H3D
});

// Criterion 6 (3D-D50)
test('the Dragon Kingdoms note, letter for letter, and the names unchanged', () => {
  const c2 = {}; c2.window = c2; vm.createContext(c2);
  for (const f of ['avatar', 'themes']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js', f + '.js'), 'utf8'), c2);
  const S = vm.runInContext('Avatar.SETS', c2);
  assert.equal(S.dragon.note, 'An original medieval fantasy war. Full 3D characters in 3D view.');
  assert.ok(!/[—–]/.test(S.dragon.note), 'no em dash');
  for (const c of ['w', 'b']) for (const t of ROLES) assert.equal(S.dragon[c][t][1], NAME[c][t], 'names unchanged: ' + c + t);
  assert.equal(S.dragon.name, 'Dragon Kingdoms');
  assert.equal(S.wizard.note, 'An original academy of spellcasters. Full 3D characters in 3D view.', 'the Wizard Academy note as before');
  assert.equal(S.chola.note, 'Raja Raja Chola’s Cholas against the Chalukyas. Full 3D characters in 3D view.', 'the Chola Empire note as before');
  assert.equal(S.mahabharata.note, 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.', 'the Mahabharata note as before');
  assert.equal(S.panchatantra.note, 'Forest friends against river rascals. Full 3D characters in 3D view.', 'the Panchatantra note as before');
  assert.equal(S.greek.note, 'Olympians against the underworld and its monsters. Full 3D characters in 3D view.', 'the Greek Myths note as before');
  assert.equal(S.norse.note, 'Asgard against the giants of Jotunheim. Full 3D characters in 3D view.', 'the Norse Sagas note as before');
  assert.equal(S.egypt.note, 'The Pharaoh’s court against the forces of chaos. Full 3D characters in 3D view.', 'the Ancient Egypt note as before');
  assert.equal(S.classic.note, 'Standard Staunton pieces. In 3D view: a marble set on a marble board.', 'the Classic note as before'); // not Hero League: its note has the 3D line since H3D (3D-D57)
});

// Criterion 7, and the file is shipped
test('the figures load with the app, from code only: no model files, no network, no new dependencies', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/dragon3d.js'), 'utf8');
  assert.ok(!/https?:|fetch\(|XMLHttpRequest|Loader|\.glb|\.gltf|import\(|require\(/.test(src), 'no requests or model loaders');
  assert.ok(!/[—–]/.test(src), 'no em or en dashes');
  assert.ok(!/PointLight|SpotLight|Light\(|emissive/.test(src), 'flames and embers are colours, not lights');
  assert.equal(fs.readFileSync(path.join(WWW, 'js/dragon3d.js'), 'utf8'), src, 'www/js/dragon3d.js is built from src/');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'), at = (f) => html.indexOf('<script src="js/' + f + '.js"></script>');
  assert.ok(at('wizard3d') > at('chola3d') && at('dragon3d') > at('wizard3d'), 'index.html loads dragon3d.js after wizard3d.js');
  assert.match(fs.readFileSync(path.join(__dirname, '../scripts/build.sh'), 'utf8'), /ramayana3d mahabharata3d panchatantra3d greek3d norse3d egypt3d chola3d wizard3d dragon3d /, 'build.sh lists it right after wizard3d');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies)).sort(), ['@capacitor-community/admob', '@capacitor-community/in-app-review', '@capacitor-community/text-to-speech' /* RS1 (RS-D15): Rani reads aloud */, '@capacitor/android', '@capacitor/app', '@capacitor/assets',
    '@capacitor/cli', '@capacitor/core', '@capacitor/local-notifications', '@capacitor/push-notifications', '@capacitor/share'], 'no new dependencies (the list at ff807b8)');
});
