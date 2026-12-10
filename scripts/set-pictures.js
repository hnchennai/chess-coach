// U4 (U4-D7): makes the set picker's pictures, one small WebP per piece set, from the app's own 3D pieces: a white king and
// knight with a black king behind, as Board3D builds them for the 3D view (the marble set for Classic, the character figures
// for the themed sets). Run by hand when a set is added or its 3D pieces change; build.sh only copies the files it writes
// (src/img/sets/<id>.webp into www/img/sets). Nothing here ships in the app.
// Run: NODE_PATH=<dir with playwright> node scripts/set-pictures.js [--only <id>[,<id>]] [--out <dir>] [--w 480] [--q 0.8]
//   Needs Playwright with Chromium (headless, WebGL by SwiftShader). It serves www/ (three.js, the marble model) with the
//   source files from src/js, and reaches Board3D's piece builder through a copy of board3d.js that hands it out.
//   The background is see-through, so a picture sits on the tile in light and dark. Prints each file's size and the total.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', path.join(ROOT, 'src/img/sets')));
const ONLY = arg('only', '') ? arg('only').split(',') : null;
// U7-D3: 480x360, about three times a phone tile, so a picture is sharp on a phone that draws 3 dots to the pixel (320x240 until U7)
const W = +arg('w', 480), H = Math.round(W * 3 / 4), SS = 3, Q = +arg('q', 0.8); // the picture's size, drawn 3x larger and scaled down
const JS = ['avatar', 'themes', 'board3d', 'ramayana3d', 'mahabharata3d', 'panchatantra3d', 'greek3d', 'norse3d', 'egypt3d', 'chola3d', 'wizard3d', 'dragon3d', 'heroes3d'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.bin': 'application/octet-stream' };

// board3d.js as the app has it, plus one line that hands the script its scene and piece builder (only in this copy)
function board3d() {
  const src = fs.readFileSync(path.join(ROOT, 'src/js/board3d.js'), 'utf8'), at = '  return { enable: enable,';
  if (src.indexOf(at) < 0) throw new Error('board3d.js changed: its public API line was not found');
  return src.replace(at, '  window.__B3D = { get: function () { return { T: T, scene: scene, renderer: renderer, boardMesh: boardMesh, heirBoard: heirBoard, labels: labels, heir: heir }; }, buildPiece: buildPiece };\n' + at);
}
const PAGE = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="host" style="width:' + W + 'px;height:' + H + 'px"></div>' + JS.map((f) => '<script src="js/' + f + '.js"></script>').join('') + '</body></html>';
function serve() {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    let body = null;
    if (u === '/pics.html') body = PAGE;
    else if (u === '/js/board3d.js') body = board3d();
    else if (/^\/js\/[a-z0-9]+\.js$/.test(u)) body = fs.readFileSync(path.join(ROOT, 'src', u));
    else { const f = path.join(ROOT, 'www', path.normalize(u)); if (f.startsWith(path.join(ROOT, 'www') + path.sep) && fs.existsSync(f)) body = fs.readFileSync(f); }
    if (body == null) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(u)] || 'application/octet-stream' }); res.end(body);
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// In the page: draw one set. Board3D builds its scene (lights, the room it reflects, the marble set) as in the app; the board,
// its labels and the role tags are left out, and a see-through floor keeps the pieces' shadows.
async function shoot(o) {
  const B = window.__B3D.get(), T = B.T, R = B.renderer, scene = B.scene, W = o.W, H = o.H, SS = o.SS;
  B.boardMesh.visible = false; if (B.heirBoard) B.heirBoard.visible = false; if (B.labels) B.labels.visible = false;
  const g = new T.Group(); scene.add(g);
  const floor = new T.Mesh(new T.PlaneGeometry(10, 10), new T.ShadowMaterial({ opacity: 0.28 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; floor.receiveShadow = true; g.add(floor);
  const rim = new T.DirectionalLight(0xfff4e6, 0.9); rim.position.set(3, 4, -6); g.add(rim); // a light from behind: the dark king's edge shows on a dark tile
  const az = o.az, el = o.el, dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const ms = o.pieces.map((p) => {
    const m = window.__B3D.buildPiece(o.set, p[0], p[1]); m.position.set(p[2], 0, p[3]);
    if (m.userData.bill) m.rotation.y = Math.atan2(dir.x, dir.z) + (p[4] || 0); // figures face the player, as placeCam() turns them
    g.add(m); return m;
  });
  g.updateMatrixWorld(true);
  // every vertex of the pieces, in the world
  const pts = [], v = new T.Vector3();
  // (the marble set's model is quantized: three.js r128 reads its numbers raw, so they are scaled back here)
  g.traverse((m) => {
    if (!m.isMesh || m === floor) return;
    const a = m.geometry.attributes.position, A = a.array, k = !a.normalized ? 1 : A instanceof Int16Array ? 1 / 32767 : A instanceof Uint16Array ? 1 / 65535 : A instanceof Int8Array ? 1 / 127 : A instanceof Uint8Array ? 1 / 255 : 1;
    for (let i = 0; i < a.count; i += 2) pts.push(v.set(Math.max(-1, a.getX(i) * k), Math.max(-1, a.getY(i) * k), Math.max(-1, a.getZ(i) * k)).applyMatrix4(m.matrixWorld).clone());
  });
  const box = new T.Box3().setFromPoints(pts), mid = box.getCenter(new T.Vector3());
  const cam = new T.PerspectiveCamera(o.fov, W / H, 0.05, 100);
  const span = (d) => { cam.position.copy(mid).addScaledVector(dir, d); cam.lookAt(mid); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; pts.forEach((p) => { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }); return { x0, x1, y0, y1 }; };
  let lo = 0.5, hi = 40, s;
  for (let i = 0; i < 30; i++) { const d = (lo + hi) / 2; s = span(d); if (s.x1 - s.x0 <= 2 * (1 - o.mx) && s.y1 - s.y0 <= 2 * (1 - o.my)) hi = d; else lo = d; }
  s = span(hi);
  const w = W * SS, h = H * SS;
  cam.setViewOffset(w, h, (s.x0 + s.x1) / 2 * w / 2, -(s.y0 + s.y1) / 2 * h / 2 + o.dy * h, w, h);
  R.setPixelRatio(1); R.setSize(w, h, false); R.setClearColor(0x000000, 0);
  const grab = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(R.domElement, 0, 0); return c; };
  R.render(scene, cam);
  let src = grab();
  // o.glow (U4 fix round 1, Classic): a soft light outline around one piece's dark body, drawn behind the picture. The
  // marble set's black king is near black, and on the dark theme's tile its body was lost; the outline shows its shape there.
  // On the light tile it is light on light and hardly shows. The piece is drawn alone in plain white, kept where the picture
  // is dark and grey, grown a little, blurred, and laid under the picture.
  if (o.glow) {
    const vis = g.children.map((c) => c.visible);
    g.children.forEach((c) => { c.visible = c === ms[o.glow.piece]; });
    scene.overrideMaterial = new T.MeshBasicMaterial({ color: o.glow.color });
    R.render(scene, cam);
    scene.overrideMaterial = null; g.children.forEach((c, i) => { c.visible = vis[i]; });
    const sil = grab(), c = document.createElement('canvas'); c.width = w; c.height = h;
    if (o.glow.dark) { // only the piece's dark grey body (its glass crown, gold band and gold cross show already)
      const sx = sil.getContext('2d'), m = sx.getImageData(0, 0, w, h), p = src.getContext('2d').getImageData(0, 0, w, h).data;
      for (let i = 0; i < p.length; i += 4) if ((0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]) / 255 > o.glow.dark || Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) > 40 || p[i + 2] < p[i] * 0.8) m.data[i + 3] = 0;
      sx.putImageData(m, 0, 0);
    }
    const x = c.getContext('2d');
    o.glow.layers.forEach((l) => { // [grow, blur, strength]: the piece's shape grown by `grow` picture pixels, then blurred
      const t = document.createElement('canvas'); t.width = w; t.height = h; const tx = t.getContext('2d'), r = l[0] * SS;
      for (let k = 0; k < (r ? 24 : 1); k++) tx.drawImage(sil, Math.cos(k * Math.PI / 12) * r, Math.sin(k * Math.PI / 12) * r);
      x.filter = 'blur(' + l[1] * SS + 'px)'; x.globalAlpha = l[2]; x.drawImage(t, 0, 0);
    });
    x.filter = 'none'; x.globalAlpha = 1; x.drawImage(src, 0, 0);
    src = c;
  }
  // scale down in halves, smoothly, to the picture's size
  let cw = w, ch = h;
  while (cw > W) { const nw = Math.max(W, Math.round(cw / 2)), nh = Math.max(H, Math.round(ch / 2)), c = document.createElement('canvas'); c.width = nw; c.height = nh; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, cw, ch, 0, 0, nw, nh); src = c; cw = nw; ch = nh; }
  const url = src.toDataURL('image/webp', o.q);
  scene.remove(g);
  return url.slice(url.indexOf(',') + 1);
}

(async () => {
  const srv = await serve(), port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
    const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto('http://127.0.0.1:' + port + '/pics.html');
    await page.waitForFunction(() => window.Board3D && window.Rama3D && window.__B3D);
    await page.evaluate(async () => {
      await Board3D.enable(document.getElementById('host'), {}); Board3D.disable(); // the scene only; this script draws
      for (let i = 0; i < 400 && !window.__B3D.get().heir; i++) await new Promise((r) => setTimeout(r, 50));
      if (!window.__B3D.get().heir) throw new Error('the marble set did not load (www/models/heirloom.json)');
    });
    const ids = (await page.evaluate(() => Object.keys(Avatar.SETS))).filter((id) => !ONLY || ONLY.includes(id));
    fs.mkdirSync(OUT, { recursive: true });
    let total = 0;
    for (const id of ids) {
      // the white king front left, the white knight front right, the black king behind them; seen a little from the right and above
      const o = { set: id, W, H, SS, az: 0.25, el: 0.36, fov: 24, mx: 0.04, my: 0.04, dy: 0, q: Q,
        pieces: [['w', 'k', -0.46, 0.3], ['w', 'n', 0.5, 0.36], ['b', 'k', -0.1, -0.72]] };
      // Classic (U4 fix round 1): the black marble king's dark body gets a soft white outline, 1.5 picture pixels wide, blurred
      // by 1.1 and at 55%; only its parts darker than 0.3 and grey. The themed sets' dark pieces have colour and need none.
      if (id === 'classic') o.glow = { piece: 2, color: 0xffffff, layers: [[1.5, 1.1, 0.55]], dark: 0.3 };
      const buf = Buffer.from(await page.evaluate(shoot, o), 'base64');
      fs.writeFileSync(path.join(OUT, id + '.webp'), buf);
      total += buf.length;
      console.log(id.padEnd(14) + String(buf.length).padStart(7) + ' bytes');
    }
    console.log('total'.padEnd(14) + String(total).padStart(7) + ' bytes, ' + ids.length + ' pictures in ' + path.relative(ROOT, OUT));
    if (errs.length) { console.error('page errors:\n  ' + errs.join('\n  ')); process.exitCode = 1; }
  } finally { await browser.close(); srv.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
