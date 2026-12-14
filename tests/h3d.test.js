// Unit tests for slice H3D: Hero League 3D character figures (docs/specs/character-sets-3d.product.md, 3D-D53 to 3D-D58).
// Run: sh scripts/build.sh && node --test tests/h3d.test.js
// The figures are built here from the shipped files (www/vendor/three.min.js, www/js/ramayana3d.js, www/js/mahabharata3d.js,
// www/js/panchatantra3d.js, www/js/greek3d.js, www/js/norse3d.js, www/js/egypt3d.js, www/js/chola3d.js, www/js/wizard3d.js,
// www/js/dragon3d.js, www/js/heroes3d.js) in a plain VM, with no browser: the geometry is measured, not drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '../www');
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'vendor/three.min.js'), 'utf8'), ctx);
for (const f of ['ramayana3d', 'mahabharata3d', 'panchatantra3d', 'greek3d', 'norse3d', 'egypt3d', 'chola3d', 'wizard3d', 'dragon3d']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js/' + f + '.js'), 'utf8'), ctx);
let missing = null; // before the slice there is no heroes3d.js: every Hero League test then fails on its own
try { vm.runInContext(fs.readFileSync(path.join(WWW, 'js/heroes3d.js'), 'utf8'), ctx); } catch (e) { missing = e; }
const R = vm.runInContext('Rama3D', ctx), T = vm.runInContext('THREE', ctx);

const SET = 'heroes';
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NAME = { w: { k: 'Captain Core', q: 'Comet', r: 'Headquarters', b: 'Volt', n: 'Rocket', p: 'Rookie' },
  b: { k: 'Overlord', q: 'Eclipse', r: 'Lair', b: 'Static', n: 'Blaster', p: 'Henchman' } };
// the figure scale on the board per role (FIG_SCALE in src/js/board3d.js)
const FIG_SCALE = { k: 0.86, q: 0.84, r: 0.8, b: 0.8, n: 0.82, p: 0.7 };
// the people standing, the people mid-launch (3D-D55) and the buildings
const PEOPLE = ['wk', 'wq', 'wb', 'wp', 'bk', 'bq', 'bb', 'bp'];
const FLYERS = ['wn', 'bn'];
// lower and wider figures (criterion 2): the knights
const LOW = ['wn', 'bn'];

// What the base commit (d9fa726) built for Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths, Norse Sagas, Ancient
// Egypt, Chola Empire, Wizard Academy and Dragon Kingdoms: part keys in order, triangles and height. Criterion 5: the other
// figure sets must build exactly the same.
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
  wizardbp: ['cloak,trim,skin,shoe,hair,eye,white,lip,hood,wand,spark', 10068, 1.129],
  dragonwk: ['armor,gold,cuirass,skin,pauldron,hand,cape,hair,eye,white,lip,crown,cap,gem,blade,grip', 11700, 1.245],
  dragonwq: ['gown,gold,skin,hand,panel,hair,eye,white,lip,crown,cap,gem,flame,flameC', 9286, 1.072],
  dragonwr: ['stone,stone2,turret,roof,gold,pole,banner,window,door', 5656, 1.2],
  dragonwb: ['armor,tabard,gold,cuirass,skin,pauldron,hand,cape,eye,white,hair,lip,helm,plume,plume2,blade,grip', 8028, 1.164],
  dragonwn: ['scale,leg,claw,belly,eye,white,nostril,horn,fin,wing,wingB', 6864, 1.13],
  dragonwp: ['armor,boot,tabard,belt,skin,mail,hand,eye,white,hair,lip,helmet,shield,gold,wood,spearhead', 6736, 1.032],
  dragonbk: ['iron,ember,cuirass,skin,pauldron,spike,hand,hair,eye,white,lip,crown,blade,grip', 6084, 1.279],
  dragonbq: ['gown,ember,skin,hand,spike,hair,eye,white,lip,crown,flame,flameC', 5972, 1.09],
  dragonbr: ['stone2,stone,iron,merlon,spike,window,door', 572, 1.12],
  dragonbb: ['iron,ember,cuirass,skin,pauldron,spike,hand,eye,white,hair,lip,helm,horn,blade,grip', 4948, 1.187],
  dragonbn: ['scale,leg,claw,belly,eye,white,horn,spike,wing,wingB', 4690, 1.181],
  dragonbp: ['leather,iron,tunic,ember,belt,skin,hand,eye,white,hair,lip,helmet,spike,shield,wood,axe', 5060, 1.103]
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
const BLUE = (h) => h.h >= 200 && h.h <= 228 && h.s >= 0.45 && h.l >= 0.3 && h.l <= 0.75; // the League's blue
const RED = (h) => (h.h <= 8 || h.h >= 350) && h.s >= 0.6 && h.l >= 0.5; // the League's bright painted red (not blood red)
const GOLD = (h) => h.h >= 38 && h.h <= 52 && h.s >= 0.6 && h.l >= 0.45; // gold, painted
const PURPLE = (h) => h.h >= 262 && h.h <= 300 && h.s >= 0.2 && h.l <= 0.45; // the villains' purple
const GREEN = (h) => h.h >= 95 && h.h <= 140 && h.s >= 0.5 && h.l >= 0.4; // the villains' bright green
const DARK = (h) => h.l <= 0.3; // the villains' black and dark purple
const FLAME = (h) => h.h >= 15 && h.h <= 55 && h.s >= 0.8 && h.l >= 0.5; // a flame: bright orange and yellow
const SKIN = (h) => h.h >= 12 && h.h <= 42 && h.s >= 0.2 && h.l >= 0.22 && h.l <= 0.85;
const eyesOf = (c, t) => boxOf([part(c, t, 'eye')]);
// how light a figure reads: the mean lightness of its surface, by area (the face and eyes left out)
const lightness = (parts) => { let s = 0, a = 0; parts.filter((p) => !FACE.has(p.key)).forEach((p) => { const w = area(p); s += w * hsl(p.color).l; a += w; }); return s / a; };
// the two hands (each a glove: the fist and its cuff): the points split into two groups, each group's middle
function fists(c, t) {
  const pts = verts([part(c, t, 'hand')]);
  let a = pts.reduce((m, v) => (v[0] < m[0] ? v : m)), b = pts.reduce((m, v) => (v[0] > m[0] ? v : m)), ga = [], gb = [];
  for (let it = 0; it < 6; it++) {
    ga = []; gb = []; pts.forEach((v) => (Math.hypot(v[0] - a[0], v[1] - a[1], v[2] - a[2]) <= Math.hypot(v[0] - b[0], v[1] - b[1], v[2] - b[2]) ? ga : gb).push(v));
    a = center(boxPts(ga)); b = center(boxPts(gb));
  }
  return [a, b];
}
// a zigzag: how many times a line turns back across its length (axis: the length, 'x' or 'y'), from the middles of its points
// in twelve steps along it; a turn counts when the line moves 0.01 or more each way
function zigs(pts, axis) {
  const L = axis === 'x' ? 0 : 1, W = 1 - L, lo = Math.min(...pts.map((p) => p[L])), hi = Math.max(...pts.map((p) => p[L])), n = 12, m = [];
  for (let i = 0; i < n; i++) { const q = pts.filter((p) => p[L] >= lo + (hi - lo) * i / n && (i === n - 1 ? p[L] <= hi : p[L] < lo + (hi - lo) * (i + 1) / n)); if (q.length) m.push(q.reduce((s, p) => s + p[W], 0) / q.length); }
  let c = 0, prev = 0;
  for (let i = 1; i < m.length; i++) { const d = m[i] - m[i - 1]; if (Math.abs(d) < 0.01) continue; if (prev && Math.sign(d) !== Math.sign(prev)) c++; prev = d; }
  return c;
}

// Criterion 1
test('Hero League has 3D figures, and the sets that had them still do', () => {
  assert.equal(R.has('heroes'), true);
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola', 'wizard', 'dragon']) assert.equal(R.has(s), true, s);
  for (const s of ['classic', undefined]) assert.equal(R.has(s), false, String(s)); // Classic: the standard pieces, it never gets figures
});

test('all 12 Hero League colour and role pairs build a figure, every part with real geometry and a colour', () => {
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
    assert.ok(far <= 0.45, who + ': feet, capes, bases and flame trails on the pedestal (' + far.toFixed(3) + ')');
  }
  for (const ct of LOW) { const b = boxOf(fig(SET, ct[0], ct[1])); assert.ok(Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) >= 0.5, NAME[ct[0]][ct[1]] + ': wide'); }
});

test('each figure faces the player (+z): the eyes are on the front, the buildings’ doors too', () => {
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

// 3D-D54: the sides differ by shape: rounded shapes and open poses against pointed collars, spikes and hunched poses
test('3D-D54: the villains have pointed collars and spikes; no League figure has either', () => {
  for (const t of ['k', 'q', 'b', 'n', 'p']) {
    const co = part('b', t, 'collar'), n = pieces([co]);
    assert.ok(n >= 3, NAME.b[t] + ': a pointed collar of several points (' + n + ')');
    for (const pc of pieceList([co])) assert.ok(pointed(pc) >= 2.1, NAME.b[t] + ': each collar point comes to a point (' + pointed(pc).toFixed(2) + ')');
    assert.ok(is(co, DARK), NAME.b[t] + ': a dark collar (' + co.color + ')');
    const eye = eyesOf('b', t);
    assert.ok(boxOf([co]).max.y >= eye.min.y - 0.1 && boxOf([co]).min.z <= 0.02, NAME.b[t] + ': the collar stands up behind the head');
  }
  for (const t of ['k', 'r', 'b', 'n']) {
    const sp = part('b', t, 'spike'), n = pieces([sp]);
    assert.ok(n >= 4, NAME.b[t] + ': spikes (' + n + ')');
    for (const pc of pieceList([sp])) assert.ok(pointed(pc) >= 2.1, NAME.b[t] + ': each spike comes to a point (' + pointed(pc).toFixed(2) + ')');
  }
  for (const t of ROLES) assert.ok(!has('w', t, 'spike') && !has('w', t, 'collar'), NAME.w[t] + ': no spikes or pointed collar on the League');
});

test('3D-D54: the League’s bodies are round, the villains’ angular', () => {
  // how many directions round its own middle the body's points take between two heights, in steps of 1/8 of a radian: a
  // round body (28 sides) many, an angular one (8 sides) few, even leaning forward
  const dirs = (pts, y0, y1) => { const q = pts.filter((v) => v[1] >= y0 && v[1] <= y1), c = center(boxPts(q)); return new Set(q.filter((v) => Math.hypot(v[0] - c[0], v[2] - c[2]) > 0.05).map((v) => Math.round(Math.atan2(v[2] - c[2], v[0] - c[0]) * 8))).size; };
  for (const c of ['w', 'b']) for (const t of ['k', 'q', 'b', 'p']) {
    const b = verts([part(c, t, 'body')]), bb = boxPts(b), y = bb.min.y + 0.1, n = dirs(b, y, y + 0.08);
    if (c === 'w') assert.ok(n >= 24, NAME.w[t] + ': a round body (' + n + ' directions)');
    else assert.ok(n <= 14, NAME.b[t] + ': an angular body (' + n + ' directions)');
  }
  // the buildings: a round tower against an angular fortress
  const hq = verts([part('w', 'r', 'wall')]), lair = verts([part('b', 'r', 'wall')]);
  assert.ok(facets(hq, 0.35, 0.45) >= 20, 'Headquarters: round (' + facets(hq, 0.35, 0.45) + ')');
  assert.ok(facets(lair, 0.35, 0.45) <= 8, 'Lair: angular (' + facets(lair, 0.35, 0.45) + ')');
});

test('3D-D54: the villains stand hunched, the League upright with open poses', () => {
  for (const t of ['k', 'q', 'b', 'p']) {
    const ew = center(eyesOf('w', t)), eb = center(eyesOf('b', t));
    assert.ok(ew[2] <= 0.17, NAME.w[t] + ': upright, the head over the hips (' + ew[2].toFixed(3) + ')');
    assert.ok(eb[2] >= ew[2] + 0.04, NAME.b[t] + ': hunched, the head forward (' + eb[2].toFixed(3) + ' against ' + ew[2].toFixed(3) + ')');
    // open: the arms held out from the body, or a hand raised high
    const wv = fig(SET, 'w', t).filter((p) => p.key === 'suit' || p.key === 'hand'), reach = Math.max(...verts(wv, (x, y) => y >= 0.3 && y <= 1.3).map((v) => Math.abs(v[0])));
    const hb = boxOf([part('w', t, 'hand')]);
    assert.ok(reach >= 0.27 || hb.max.y >= ew[1], NAME.w[t] + ': an open pose (reach ' + reach.toFixed(3) + ', hands up to ' + hb.max.y.toFixed(3) + ')');
  }
});

// 3D-D40 and 3D-D53: painted statues in bright painted colours; the League in blue, red and gold, the villains in purple,
// green and black (3D-D54)
test('3D-D53: the League in blue, red and gold, the villains in purple, green and black; the people have skin tones', () => {
  let reds = 0, purples = 0;
  for (const t of ROLES) {
    const w = fig(SET, 'w', t), b = fig(SET, 'b', t), cw = w.filter((p) => !FACE.has(p.key)), cb = b.filter((p) => !FACE.has(p.key));
    assert.ok(cw.some((p) => is(p, BLUE) && area(p) >= 0.03), NAME.w[t] + ': blue');
    assert.ok(cw.some((p) => is(p, GOLD)), NAME.w[t] + ': gold');
    if (cw.some((p) => is(p, RED) && area(p) >= 0.01)) reds++;
    assert.ok(!cw.some((p) => is(p, GREEN) || is(p, PURPLE)), NAME.w[t] + ': no green or purple on the League');
    assert.ok(cb.some((p) => is(p, DARK) && area(p) >= 0.1), NAME.b[t] + ': black or dark purple');
    assert.ok(cb.some((p) => is(p, GREEN)), NAME.b[t] + ': green');
    if (cb.some((p) => is(p, PURPLE) && area(p) >= 0.03)) purples++;
    assert.ok(!cb.some((p) => is(p, (h) => h.l >= 0.8) && area(p) >= 0.03), NAME.b[t] + ': nothing large and light on the villains');
    assert.ok(!cb.some((p) => is(p, BLUE) || is(p, RED)), NAME.b[t] + ': no League blue or red on the villains');
  }
  assert.ok(reds >= 5, 'red on the League figures (' + reds + ' of 6)');
  assert.ok(purples >= 5, 'purple on the villains (' + purples + ' of 6)');
  for (const ct of PEOPLE.concat(FLYERS)) {
    const skin = fig(SET, ct[0], ct[1]).find((p) => p.key === 'skin'), who = NAME[ct[0]][ct[1]];
    assert.ok(skin, who + ': has skin');
    assert.ok(is(skin, SKIN), who + ': a skin tone (' + skin.color + ')');
    assert.ok(has(ct[0], ct[1], 'lip') && has(ct[0], ct[1], 'eye'), who + ': a painted face');
  }
  // painted, not shiny metal: the suits and capes
  for (const c of ['w', 'b']) for (const t of ROLES) for (const p of fig(SET, c, t)) if (/suit|cape/.test(p.key)) assert.ok(p.metal <= 0.2, NAME[c][t] + ' ' + p.key + ': painted');
});

// 3D-D53: bold capes, masks and chest emblems
test('3D-D53: capes, masks and chest emblems: each League hero shows at least two of them, the villains their own', () => {
  const chest = (c, t, key) => { const b = boxOf([part(c, t, key)]), e = eyesOf(c, t); return b.max.y <= e.min.y - 0.12 && b.min.y >= 0.35 && center(b)[2] >= 0.1; };
  const EMB = { wk: 'ring', wq: 'emblem', wb: 'stripe', bk: 'emblem', bq: 'emblem' };
  for (const ct of Object.keys(EMB)) assert.ok(chest(ct[0], ct[1], EMB[ct]), NAME[ct[0]][ct[1]] + ': an emblem on the chest');
  for (const ct of ['wq', 'wb', 'wp']) {
    const m = part(ct[0], ct[1], 'mask'), e = eyesOf(ct[0], ct[1]), mb = boxOf([m]);
    assert.ok(mb.min.y <= e.min.y && mb.max.y >= e.max.y && mb.max.z >= e.min.z - 0.01, NAME[ct[0]][ct[1]] + ': an eye mask round the eyes');
    assert.ok(e.max.z >= mb.max.z - 0.01, NAME[ct[0]][ct[1]] + ': the eyes still show');
  }
  for (const ct of ['wk', 'wq', 'wp', 'bk', 'bq']) {
    const cp = part(ct[0], ct[1], 'cape'), cb = boxOf([cp]), e = eyesOf(ct[0], ct[1]);
    assert.ok(cb.max.y >= e.min.y - 0.35 && cb.min.z <= -0.12, NAME[ct[0]][ct[1]] + ': a cape from the shoulders down the back');
  }
  for (const ct of ['wk', 'wq', 'wb', 'wn', 'wp']) assert.ok(['cape', 'mask', 'ring', 'emblem', 'stripe', 'helmet'].filter((k) => has(ct[0], ct[1], k)).length >= 2, NAME[ct[0]][ct[1]] + ': two or more of cape, mask, emblem');
});

// Kids play this set: friendly faces on both sides, no teeth, no blood, and no weapons beyond the bolts, the orb and the
// gauntlet named in the cast table
test('friendly for kids: no teeth, skulls or blood, no blood red, and no weapons', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) for (const p of fig(SET, c, t)) {
    assert.ok(!/skull|bone|blood|gore|fang|teeth|tooth|tongue|mouth|claw/i.test(p.key), NAME[c][t] + ': no ' + p.key);
    assert.ok(!/sword|blade|gun|pistol|rifle|barrel|trigger|muzzle|axe|spear|knife|club|mace|bow|arrow|whip|bomb/i.test(p.key), NAME[c][t] + ': no weapon (' + p.key + ')');
    assert.ok(!is(p, (h) => (h.h <= 8 || h.h >= 345) && h.s >= 0.5 && h.l >= 0.25 && h.l <= 0.55) || p.key === 'lip', NAME[c][t] + ' ' + p.key + ': no blood red (' + p.color + ')');
  }
});

// 3D-D53: an original set. What can be checked in the shapes: none of the well known emblems, props and costumes.
test('3D-D53 originality: no shield, bat, spider, hammer, lasso, skull, horns or chest reactor; no letter emblem', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) for (const p of fig(SET, c, t)) {
    assert.ok(!/shield|bat|spider|web|hammer|lasso|rope|horn|reactor|disc|letter|lens/i.test(p.key), NAME[c][t] + ': no ' + p.key);
    // nothing on any chest glows: a glowing chest disc would be light and round
    if (/emblem|ring|star|stripe/.test(p.key)) assert.ok(hsl(p.color).l <= 0.72 && p.rough >= 0.3, NAME[c][t] + ' ' + p.key + ': a painted emblem, not a glowing one (' + p.color + ')');
  }
  // Captain Core: a gold star inside a gold ring, both painted; the ring is open in the middle, round the star
  const st = part('w', 'k', 'star'), ri = part('w', 'k', 'ring'), sb = boxOf([st]), rb = boxOf([ri]), rc = center(rb);
  assert.ok(is(st, GOLD) && is(ri, GOLD), 'Captain Core: a gold star and ring');
  assert.equal(points(verts([st])), 5, 'Captain Core: a five-pointed star');
  assert.ok(rb.containsPoint(new T.Vector3(...center(sb))) && size(rb)[0] >= size(sb)[0] * 1.15, 'Captain Core: the star inside the ring');
  const inner = Math.min(...verts([ri]).map((v) => Math.hypot(v[0] - rc[0], v[1] - rc[1])));
  assert.ok(inner >= size(rb)[0] * 0.35, 'Captain Core: a ring, not a disc (' + inner.toFixed(3) + ')');
  assert.ok(!has('w', 'k', 'mask'), 'Captain Core: an open face');
  // Volt: a zigzag stripe across the chest, no circle round it
  const sv = verts([part('w', 'b', 'stripe')]), svb = boxPts(sv);
  assert.ok(size(svb)[0] >= 0.25 && zigs(sv, 'x') >= 3, 'Volt: a zigzag stripe right across the chest (' + zigs(sv, 'x') + ' turns)');
  assert.ok(!has('w', 'b', 'ring') && !has('w', 'b', 'disc'), 'Volt: no circle round the bolt');
  assert.ok(is(part('w', 'b', 'suit'), BLUE) && is(part('w', 'b', 'stripe'), GOLD), 'Volt: blue and gold');
  // Overlord: a spiked helm, not a horned golden one
  assert.ok(is(part('b', 'k', 'helm'), DARK), 'Overlord: a dark helm, not gold');
  // Henchman: a plain jumpsuit (one colour on legs, body and arms) and a simple rounded helmet with a visor; nothing like a
  // white film trooper: dark, with an open face
  const js = part('b', 'p', 'suit'), jb = boxOf([js]);
  assert.ok(jb.min.y <= 0.2 && jb.max.y >= 0.55 && size(jb)[0] >= 0.4 && part('b', 'p', 'body').color === js.color, 'Henchman: one jumpsuit, legs, body and arms');
  for (const k of ['armor', 'plate', 'pauldron', 'cape', 'spike', 'emblem', 'stripe']) assert.ok(!has('b', 'p', k), 'Henchman: plain, no ' + k);
  const hm = part('b', 'p', 'helmet'), hv = verts([hm]), hb = boxOf([hm]), eye = eyesOf('b', 'p');
  assert.ok(is(hm, DARK) && is(js, (h) => h.l <= 0.45), 'Henchman: dark, not white (' + hm.color + ', ' + js.color + ')');
  const top = hv.filter((v) => v[1] >= hb.max.y - 0.05 && v[1] <= hb.max.y - 0.02), hc = center(boxPts(top));
  assert.ok(facets(top, hb.max.y - 0.05, hb.max.y - 0.02, hc[0], hc[2]) >= 14, 'Henchman: a rounded helmet');
  const vs = boxOf([part('b', 'p', 'visor')]);
  assert.ok(vs.min.y >= eye.max.y - 0.005 && vs.max.z >= hb.max.z - 0.02, 'Henchman: the visor raised above the eyes, the face open');
});

// The cast table: what a player must see on each figure
test('the cast: Captain Core in a blue suit and red cape, a gold star in a ring on the chest, fists on hips, tallest of the League', () => {
  assert.ok(is(part('w', 'k', 'suit'), BLUE), 'Captain Core: a blue suit');
  const cp = part('w', 'k', 'cape'), cb = boxOf([cp]);
  assert.ok(is(cp, RED) && cb.min.y <= 0.15, 'Captain Core: a long red cape (' + cp.color + ')');
  const rb = boxOf([part('w', 'k', 'ring')]);
  assert.ok(Math.abs(center(rb)[0]) <= 0.01 && rb.min.y >= 0.45 && rb.max.y <= 0.72, 'Captain Core: the emblem in the middle of the chest');
  const hands = fists('w', 'k');
  for (const h of hands) assert.ok(Math.abs(h[0]) >= 0.12 && Math.abs(h[0]) <= 0.26 && h[1] >= 0.4 && h[1] <= 0.6, 'Captain Core: fists on his hips (' + h.map((x) => x.toFixed(2)) + ')');
  assert.ok(hands[0][0] * hands[1][0] < 0, 'Captain Core: one on each hip');
  for (const t of ['q', 'b', 'p']) assert.ok(center(eyesOf('w', 'k'))[1] >= center(eyesOf('w', t))[1] + 0.06, 'Captain Core stands taller than ' + NAME.w[t]);
});

test('the cast: Comet in a flowing cape with a comet emblem, one arm raised holding a gold comet', () => {
  const cp = boxOf([part('w', 'q', 'cape')]);
  assert.ok(Math.abs(center(cp)[0]) >= 0.03, 'Comet: the cape flows out to one side (' + center(cp)[0].toFixed(3) + ')');
  assert.ok(is(part('w', 'q', 'emblem'), GOLD), 'Comet: a gold comet emblem');
  const co = part('w', 'q', 'comet'), cb = boxOf([co]), eye = eyesOf('w', 'q');
  assert.ok(is(co, GOLD), 'Comet: a gold comet (' + co.color + ')');
  assert.ok(cb.min.y >= eye.min.y - 0.05, 'Comet: the comet held up high (' + cb.min.y.toFixed(3) + ')');
  assert.ok(held('w', 'q', 'comet') <= 0.03, 'Comet: in her hand');
  const tr = boxOf([part('w', 'q', 'trail')]);
  assert.ok(tr.intersectsBox(cb.clone().expandByScalar(0.02)) && size(tr)[1] >= 0.1, 'Comet: the comet trails a tail');
  const hands = fists('w', 'q').sort((a, b) => b[1] - a[1]);
  assert.ok(hands[0][1] >= eye.min.y - 0.1 && hands[1][1] <= 0.6, 'Comet: one arm raised, the other down');
});

test('the cast: Headquarters is a rounded blue and white tower with a big star and an antenna on top', () => {
  const wl = part('w', 'r', 'wall'), wb = boxOf([wl]);
  assert.ok(is(wl, (h) => h.l >= 0.85) && wb.min.y <= 0.15 && size(wb)[1] >= 0.55, 'Headquarters: a tall white tower');
  assert.ok(fig(SET, 'w', 'r').some((p) => is(p, BLUE) && area(p) >= 0.05), 'Headquarters: blue');
  const st = part('w', 'r', 'star'), sb = boxOf([st]);
  assert.ok(is(st, GOLD) && size(sb)[0] >= 0.14 && sb.max.z >= 0.15, 'Headquarters: a big gold star on the front (' + size(sb)[0].toFixed(3) + ')');
  assert.equal(points(verts([st])), 5, 'Headquarters: a five-pointed star');
  const an = boxOf([part('w', 'r', 'antenna')]);
  assert.ok(an.max.y >= height('w', 'r') - 0.06 && size(an)[0] <= 0.08 && size(an)[1] >= 0.12, 'Headquarters: a thin antenna on top');
  assert.ok(pieces([part('w', 'r', 'window')]) >= 3, 'Headquarters: windows');
  assert.ok(height('w', 'r') >= 1.05, 'Headquarters: tall (' + height('w', 'r').toFixed(3) + ')');
});

test('the cast: Volt in blue and gold with a zigzag bolt across the chest, raising a gold bolt', () => {
  const bo = part('w', 'b', 'bolt'), bb = boxOf([bo]), eye = eyesOf('w', 'b');
  assert.ok(is(bo, GOLD), 'Volt: a gold bolt (' + bo.color + ')');
  assert.ok(bb.max.y >= eye.max.y + 0.05 && size(bb)[1] >= 0.18, 'Volt: the bolt raised high');
  assert.ok(held('w', 'b', 'bolt') <= 0.03, 'Volt: in his hand');
  assert.ok(zigs(verts([bo])) >= 2, 'Volt: a zigzag bolt (' + zigs(verts([bo])) + ' turns)');
  assert.ok(fig(SET, 'w', 'b').filter((p) => is(p, GOLD)).reduce((s, p) => s + area(p), 0) >= 0.04, 'Volt: gold gloves, boots and stripe');
});

test('the cast: Rocket is a hero mid-launch on a jet pack, fist forward, with flame trails; no vehicle (3D-D55)', () => {
  const bt = boxOf([part('w', 'n', 'boot')]), eye = eyesOf('w', 'n');
  assert.ok(bt.min.y >= 0.2, 'Rocket: off the ground, mid-launch (' + bt.min.y.toFixed(3) + ')');
  const fe = center(bt), he = center(eye);
  assert.ok(Math.hypot(he[0] - fe[0], he[2] - fe[2]) >= 0.2, 'Rocket: leaning into the launch, the head ahead of the feet');
  const pk = boxOf([part('w', 'n', 'pack')]), fl = boxOf([part('w', 'n', 'flame')]);
  assert.ok(fl.min.y <= 0.03 && fl.intersectsBox(pk.clone().expandByScalar(0.05)), 'Rocket: flame trails from the jet pack down to the ground');
  assert.ok(is(part('w', 'n', 'flame'), FLAME) && is(part('w', 'n', 'flameC'), FLAME), 'Rocket: bright flames');
  // the fist forward: one hand reaches out ahead of the head, in the way he flies
  const d = [he[0] - fe[0], he[2] - fe[2]], L = Math.hypot(d[0], d[1]), ahead = (p) => ((p[0] - fe[0]) * d[0] + (p[2] - fe[2]) * d[1]) / L;
  const hands = fists('w', 'n');
  assert.ok(Math.max(...hands.map(ahead)) >= ahead(he) + 0.05, 'Rocket: a fist forward, ahead of his head');
  assert.ok(!has('w', 'n', 'gauntlet'), 'Rocket: no gauntlet');
});

test('the cast: Rookie, a young sidekick with an eye mask and a short cape (3D-D56)', () => {
  const cp = boxOf([part('w', 'p', 'cape')]), eye = eyesOf('w', 'p');
  assert.ok(cp.min.y >= 0.25, 'Rookie: a short cape (down to ' + cp.min.y.toFixed(3) + ')');
  assert.ok(has('w', 'p', 'mask'), 'Rookie: an eye mask');
  for (const t of ['k', 'q', 'b']) assert.ok(center(eye)[1] <= center(eyesOf('w', t))[1] - 0.04, 'Rookie: smaller than ' + NAME.w[t]);
  const r = size(boxOf([part('w', 'p', 'skin')])), rk = size(boxOf([part('w', 'k', 'skin')]));
  assert.ok(r[1] / (eye.max.y + 0.15) >= rk[1] / (eyesOf('w', 'k').max.y + 0.15), 'Rookie: young, a bigger head for his size');
});

test('the cast: Overlord in purple armour, a high pointed collar, a long black cape, a green emblem, a spiked helm, arms folded', () => {
  const ar = part('b', 'k', 'suit'), eye = eyesOf('b', 'k');
  assert.ok(is(ar, PURPLE), 'Overlord: purple armour (' + ar.color + ')');
  const co = boxOf([part('b', 'k', 'collar')]);
  assert.ok(co.max.y >= eye.max.y, 'Overlord: a high collar, up past his eyes');
  const cp = part('b', 'k', 'cape');
  assert.ok(is(cp, DARK) && boxOf([cp]).min.y <= 0.12, 'Overlord: a long black cape');
  assert.ok(is(part('b', 'k', 'emblem'), GREEN), 'Overlord: a green emblem');
  assert.ok(pieces([part('b', 'k', 'spike')], (x, y) => y >= eye.max.y + 0.04) >= 4, 'Overlord: a spiked helm');
  const hands = fists('b', 'k');
  for (const h of hands) assert.ok(h[2] >= 0.12 && Math.abs(h[0]) <= 0.17 && h[1] >= 0.42 && h[1] <= 0.75, 'Overlord: the hands folded in front of his chest (' + h.map((x) => x.toFixed(2)) + ')');
  assert.ok(Math.abs(hands[0][0] - hands[1][0]) >= 0.12, 'Overlord: each hand at the other arm');
  for (const t of ['q', 'b', 'p']) assert.ok(height('b', 'k') >= height('b', t) + 0.04, 'Overlord taller than ' + NAME.b[t]);
});

test('the cast: Eclipse, a dark caped villainess with a crescent emblem, holding a dark orb ringed in green', () => {
  const cp = part('b', 'q', 'cape');
  assert.ok(is(cp, DARK), 'Eclipse: a dark cape');
  const em = part('b', 'q', 'emblem');
  assert.ok(is(em, GREEN), 'Eclipse: a green crescent emblem');
  const ev = verts([em]), eb = boxPts(ev), ec = center(eb);
  assert.ok(!ev.some((v) => Math.hypot(v[0] - ec[0] - size(eb)[0] * 0.2, v[1] - ec[1]) <= size(eb)[0] * 0.15), 'Eclipse: a crescent, hollow on one side');
  const orb = part('b', 'q', 'orb'), ob = boxOf([orb]), ri = boxOf([part('b', 'q', 'ring')]);
  assert.ok(is(orb, DARK), 'Eclipse: a dark orb (' + orb.color + ')');
  assert.ok(is(part('b', 'q', 'ring'), GREEN) && ri.containsPoint(new T.Vector3(...center(ob))) && size(ri)[0] >= size(ob)[0] * 1.2, 'Eclipse: a green ring round the orb');
  assert.ok(held('b', 'q', 'orb') <= 0.03 && ob.max.z >= 0.15, 'Eclipse: the orb held in front of her');
});

test('the cast: Lair is a dark angular fortress with spikes and green-lit windows, purple and black', () => {
  const wl = part('b', 'r', 'wall');
  assert.ok(is(wl, PURPLE), 'Lair: purple walls (' + wl.color + ')');
  assert.ok(fig(SET, 'b', 'r').some((p) => is(p, DARK) && p.key !== 'wall' && area(p) >= 0.05), 'Lair: black');
  assert.ok(pieces([part('b', 'r', 'spike')]) >= 6, 'Lair: spikes');
  const wi = part('b', 'r', 'window');
  assert.ok(is(wi, GREEN) && pieces([wi]) >= 3, 'Lair: three or more green-lit windows');
  assert.ok(!has('b', 'r', 'merlon') && !has('b', 'r', 'antenna') && !has('b', 'r', 'star'), 'Lair: not the Dark keep, not Headquarters');
  assert.ok(height('b', 'r') >= 1.0, 'Lair: tall (' + height('b', 'r').toFixed(3) + ')');
});

test('the cast: Static in black and green with spiky hair and a jagged green bolt', () => {
  const su = part('b', 'b', 'suit'), eye = eyesOf('b', 'b');
  assert.ok(is(su, DARK), 'Static: a black suit (' + su.color + ')');
  assert.ok(pieces([part('b', 'b', 'spike')], (x, y) => y >= eye.max.y) >= 5, 'Static: spiky hair');
  const bo = part('b', 'b', 'bolt');
  assert.ok(is(bo, GREEN), 'Static: a green bolt (' + bo.color + ')');
  assert.ok(held('b', 'b', 'bolt') <= 0.03, 'Static: in his hand');
  const tj = zigs(verts([bo])), tv = zigs(verts([part('w', 'b', 'bolt')]));
  assert.ok(tj >= 4 && tj > tv, 'Static: a jagged bolt (' + tj + ' turns), more than Volt’s (' + tv + ')');
  assert.ok(boxOf([bo]).max.y <= boxOf([part('w', 'b', 'bolt')]).max.y - 0.1, 'Static: the bolt held low, not raised like Volt’s');
});

test('the cast: Blaster is a villain mid-launch on rocket boots, with a glowing green gauntlet and flame trails; no gun (3D-D55)', () => {
  const bt = part('b', 'n', 'boot'), bb = boxOf([bt]);
  assert.ok(bb.min.y >= 0.15, 'Blaster: off the ground, mid-launch (' + bb.min.y.toFixed(3) + ')');
  const fl = boxOf([part('b', 'n', 'flame')]);
  assert.ok(fl.min.y <= 0.03 && fl.intersectsBox(bb.clone().expandByScalar(0.03)), 'Blaster: flame trails from the rocket boots down to the ground');
  assert.equal(pieceList([part('b', 'n', 'flame')]).filter((pc) => boxPts(pc).intersectsBox(bb.clone().expandByScalar(0.03))).length >= 2, true, 'Blaster: a flame under each boot');
  const ga = part('b', 'n', 'gauntlet'), gb = boxOf([ga]);
  assert.ok(is(ga, GREEN) && hsl(ga.color).l >= 0.55 && ga.metal <= 0.2, 'Blaster: a glowing green gauntlet, a bright colour (' + ga.color + ')');
  assert.ok(gb.intersectsBox(boxOf([part('b', 'n', 'hand')]).expandByScalar(0.02)) || pieces([part('b', 'n', 'hand')]) === 1, 'Blaster: the gauntlet on his hand');
  for (const pc of pieceList([ga])) assert.ok(pointed(pc) <= 2.2, 'Blaster: the gauntlet is a glove, no long barrel (' + pointed(pc).toFixed(2) + ')');
  assert.ok(Math.max(...size(gb)) <= 0.2, 'Blaster: a glove, not a cannon');
  assert.ok(!has('b', 'n', 'pack'), 'Blaster: rocket boots, no jet pack');
});

test('3D-D55: the knights are people mid-launch, not vehicles or mounts', () => {
  for (const ct of FLYERS) {
    const keys = fig(SET, ct[0], ct[1]).map((p) => p.key), who = NAME[ct[0]][ct[1]];
    for (const k of keys) assert.ok(!/horse|griffin|bat|dragon|scale|wing|saddle|rein|car|wheel|board|ship|vehicle|seat|mount/.test(k), who + ': no ' + k);
    assert.ok(keys.includes('skin') && keys.includes('suit') && keys.includes('hand'), who + ': a person');
    const fl = part(ct[0], ct[1], 'flame');
    assert.ok(is(fl, FLAME) && fl.metal <= 0.1 && fl.rough <= 0.5, who + ': bright painted flames, not lights');
    assert.ok(pieces([fl]) >= 2, who + ': two flame trails');
  }
});

// The board's material cache key (src/js/board3d.js) leaves out metalness: a part key, colour and roughness must not
// stand for two materials that differ only in metalness, or one figure would show the other's material.
test('no part in any figure set shares a material cache key with another part that differs only in metalness', () => {
  const seen = {};
  for (const s of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola', 'wizard', 'dragon', SET]) for (const c of ['w', 'b']) for (const t of ROLES)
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
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), maxR = Math.max(...Object.values(r)), maxH = Math.max(...Object.values(m));
  assert.equal(maxR, r.bk, 'Ravana is the heaviest Ramayana figure');
  assert.equal(maxR, 53052, 'Ravana as at the base');
  assert.ok(maxH <= 63662, 'heaviest Hero League figure ' + maxH + ' vs Ravana + 20% (63,662)');
  assert.ok(sum(m) <= 169109, 'Hero League set ' + sum(m) + ' vs the Ramayana set + 20% (169,109)');
  console.log('# triangles: ' + Object.entries(m).map(([k, v]) => NAME[k[0]][k[1]] + ' ' + v).join(', ') + '; Hero League total ' + sum(m) + ', heaviest ' + maxH + '; Ramayana total ' + sum(r) + ', Ravana ' + maxR);
});

test('the figures are the same every time they are built', () => {
  for (const c of ['w', 'b']) for (const t of ROLES) {
    const a = fig(SET, c, t), b = R.build(T, c, t, SET);
    assert.deepEqual(b.map((p) => p.key + p.color + p.geo.attributes.position.count), a.map((p) => p.key + p.color + p.geo.attributes.position.count), NAME[c][t]);
  }
});

// Criterion 5 (covers every earlier figure set) and the standard-piece set
test('Ramayana, Royal Ivory, Mahabharata, Panchatantra, Greek Myths, Norse Sagas, Ancient Egypt, Chola Empire, Wizard Academy and Dragon Kingdoms build exactly what they built before', () => {
  for (const set of ['ramayana', 'royal', 'mahabharata', 'panchatantra', 'greek', 'norse', 'egypt', 'chola', 'wizard', 'dragon']) for (const c of ['w', 'b']) for (const t of ROLES) {
    const parts = R.build(T, c, t, set), want = BASE[set + c + t];
    assert.deepEqual([parts.map((p) => p.key).join(','), tris(parts), +boxOf(parts).max.y.toFixed(3)], want, set + c + t);
  }
  for (const c of ['w', 'b']) assert.ok(R.build(T, c, 'k', 'classic') === null, 'classic: no figure, the standard pieces as before');
});

// Criterion 6 (3D-D57)
test('the Hero League note, letter for letter, and the names unchanged', () => {
  const c2 = {}; c2.window = c2; vm.createContext(c2);
  for (const f of ['avatar', 'themes']) vm.runInContext(fs.readFileSync(path.join(WWW, 'js', f + '.js'), 'utf8'), c2);
  const S = vm.runInContext('Avatar.SETS', c2);
  assert.equal(S.heroes.note, 'An original team of superheroes. Full 3D characters in 3D view.');
  assert.ok(!/[—–]/.test(S.heroes.note), 'no em dash');
  for (const c of ['w', 'b']) for (const t of ROLES) assert.equal(S.heroes[c][t][1], NAME[c][t], 'names unchanged: ' + c + t);
  assert.equal(S.heroes.name, 'Hero League');
  assert.equal(S.dragon.note, 'An original medieval fantasy war. Full 3D characters in 3D view.', 'the Dragon Kingdoms note as before');
  assert.equal(S.wizard.note, 'An original academy of spellcasters. Full 3D characters in 3D view.', 'the Wizard Academy note as before');
  assert.equal(S.chola.note, 'Raja Raja Chola’s Cholas against the Chalukyas. Full 3D characters in 3D view.', 'the Chola Empire note as before');
  assert.equal(S.mahabharata.note, 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.', 'the Mahabharata note as before');
  assert.equal(S.panchatantra.note, 'Forest friends against river rascals. Full 3D characters in 3D view.', 'the Panchatantra note as before');
  assert.equal(S.greek.note, 'Olympians against the underworld and its monsters. Full 3D characters in 3D view.', 'the Greek Myths note as before');
  assert.equal(S.norse.note, 'Asgard against the giants of Jotunheim. Full 3D characters in 3D view.', 'the Norse Sagas note as before');
  assert.equal(S.egypt.note, 'The Pharaoh’s court against the forces of chaos. Full 3D characters in 3D view.', 'the Ancient Egypt note as before');
  assert.equal(S.classic.note, 'Standard Staunton pieces. In 3D view: a marble set on a marble board.', 'the Classic note as before');
});

// Criterion 7, and the file is shipped
test('the figures load with the app, from code only: no model files, no network, no new dependencies', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/heroes3d.js'), 'utf8');
  assert.ok(!/https?:|fetch\(|XMLHttpRequest|Loader|\.glb|\.gltf|import\(|require\(/.test(src), 'no requests or model loaders');
  assert.ok(!/[—–]/.test(src), 'no em or en dashes');
  assert.ok(!/PointLight|SpotLight|Light\(|emissive/.test(src), 'flames, glows and windows are colours, not lights');
  assert.equal(fs.readFileSync(path.join(WWW, 'js/heroes3d.js'), 'utf8'), src, 'www/js/heroes3d.js is built from src/');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'), at = (f) => html.indexOf('<script src="js/' + f + '.js"></script>');
  assert.ok(at('dragon3d') > at('wizard3d') && at('heroes3d') > at('dragon3d'), 'index.html loads heroes3d.js after dragon3d.js');
  assert.match(fs.readFileSync(path.join(__dirname, '../scripts/build.sh'), 'utf8'), /ramayana3d mahabharata3d panchatantra3d greek3d norse3d egypt3d chola3d wizard3d dragon3d heroes3d /, 'build.sh lists it right after dragon3d');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies)).sort(), ['@capacitor-community/admob', '@capacitor-community/in-app-review', '@capacitor-community/text-to-speech' /* RS1 (RS-D15): Rani reads aloud */, '@capacitor/android', '@capacitor/app', '@capacitor/assets',
    '@capacitor/cli', '@capacitor/core', '@capacitor/local-notifications', '@capacitor/push-notifications', '@capacitor/share'], 'no new dependencies (the list at d9fa726)');
});
