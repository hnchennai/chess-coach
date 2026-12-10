// U6: the 3D board's move dots and capture rings show on dark squares (reported by Suresh on a phone, Greek Myths, 2026-12-09:
// the plain green dot could not be seen on the dark green marble). Each mark is green with a pale edge under it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('U6: a 3D move dot and a capture ring are green on a pale edge', () => {
  const b3 = read('src/js/board3d.js');
  const rim = (b3.match(/var HL_RIM = '(#[0-9a-f]{6})'/) || [])[1];
  assert.ok(rim, 'the pale edge colour');
  const line = b3.split('\n').find((l) => /s\.targets \|\| \{\}/.test(l));
  assert.match(line, /addHl\(q, HL_RIM, [\d.]+, cap \? 'ringrim' : 'dotrim'\); addHl\(q, '(#[0-9a-f]{6})', 1, cap \? 'ring' : 'dot'\)/, 'the edge is drawn first, the green mark on it');
  const green = line.match(/addHl\(q, '(#[0-9a-f]{6})'/)[1];
  assert.ok(ratio(rim, green) >= 4.5, 'green against its edge: ' + ratio(rim, green).toFixed(2));
  // the edge is wider than the mark it carries
  const r = (re) => b3.match(re).slice(1).map(Number);
  const [dot] = r(/dotGeo = new T\.CircleGeometry\(([\d.]+),/), [dotRim] = r(/dotRimGeo = new T\.CircleGeometry\(([\d.]+),/);
  const [ri, ro] = r(/ringGeo = new T\.RingGeometry\(([\d.]+), ([\d.]+),/), [rri, rro] = r(/ringRimGeo = new T\.RingGeometry\(([\d.]+), ([\d.]+),/);
  assert.ok(dotRim - dot >= 0.04, 'dot edge'); assert.ok(ri - rri >= 0.02 && rro - ro >= 0.02, 'ring edge'); assert.ok(rro < 0.5, 'the ring stays inside its square');
  assert.equal(read('www/js/board3d.js'), b3, 'www is built from src');
});

// U6-D2 to U6-D5: the 3D picture fills the full screen; deeper zoom with a two-finger slide (docs/specs/full-board-3d.product.md).
// The picture itself is checked in a browser: tests/e2e/u6.spec.js.
const vm = require('node:vm');
const src = (f) => read('src/' + f);
const loadB3 = () => { const ctx = { addEventListener() {}, Math, performance: { now: () => 0 } }; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src('js/board3d.js'), ctx); return vm.runInContext('Board3D', ctx); };

test('U6-D4: in the full fit a pinch goes in to 0.45; the normal box keeps 0.6; out to 1.25 in both', () => {
  const B = loadB3(), z = B.debug.zoomTo;
  assert.equal(z(0.3), 0.6, 'normal: 0.6 at the closest'); assert.equal(z(0.5), 0.6); assert.equal(z(2), 1.25); assert.equal(z(0.995), 1, 'next to 1 is 1');
  B.setFit('full');
  assert.equal(z(0.3), 0.45, 'full: 0.45 at the closest'); assert.equal(z(0.5), 0.5); assert.equal(z(2), 1.25); assert.equal(z(1.005), 1);
  B.setFit('normal'); assert.equal(z(0.5), 0.6, 'back in the normal box: 0.6 again');
  assert.deepEqual(JSON.parse(JSON.stringify(B.debug.fitOf('full', 0.5))), { pol: 0.4, fov: B.debug.fitOf('full', 0.5).fov }, 'fitOf still says pol and fov only');
});

test('U6-D3: a picture whose top part holds the board has the lens of that part, widened to its whole height', () => {
  const B = loadB3(), L = B.debug.lensOf, F = B.debug.fitOf, t = (deg) => Math.tan(deg * Math.PI / 360);
  // no frame, or a frame as tall as the picture: the lens of today (bit for bit)
  for (const n of ['normal', 'full']) for (const [w, h] of [[412, 788], [360, 696], [915, 364]]) {
    assert.equal(L(n, w, h, 0), F(n, w / h).fov, n + ' ' + w + 'x' + h + ': no frame'); assert.equal(L(n, w, h, h), F(n, w / h).fov, n + ': a frame of the whole height');
  }
  // a frame f px of h: one px of the picture covers the same angle as one px of a picture f px tall (the board is as big)
  for (const n of ['normal', 'full']) for (const [w, h, f] of [[412, 788, 537.3], [412, 811, 545], [360, 696, 472], [360, 464, 360]]) {
    const per = t(L(n, w, h, f)) / h, was = t(F(n, w / f).fov) / f;
    assert.ok(Math.abs(per - was) < 1e-12, n + ' ' + w + 'x' + h + ' frame ' + f + ': ' + per + ' vs ' + was);
  }
});

test('U6-D2, U6-D3: the CSS, the app and the 3D board agree on the frame; the gesture line stays under the letters', () => {
  const css = src('head.html'), app = src('js/app.js'), b3 = src('js/board3d.js'), dl = src('js/delight.js');
  assert.match(css, /\nhtml\[data-fs\] \.boardrow > \.board\.is3d \{ grid-row: 2 \/ 5; justify-self: stretch; align-self: stretch; width: auto; height: auto; \}/, 'upright: from under the top line to the bottom row');
  assert.match(css, /@media \(orientation: landscape\) \{[^@]*html\[data-fs\] \.boardrow > \.board, html\[data-fs\] \.boardrow > \.board\.is3d \{ grid-column: 2; grid-row: 2 \/ 4;/, 'sideways and wide: as before');
  assert.match(css, /@media \(orientation: portrait\) \{ html\[data-fs\] \.b3dhint:not\(\.b3side\) \{ bottom: auto; top: calc\(var\(--fsband\) \+ var\(--fsb\)\); transform: translate\(-50%, -100%\); \} \}/, 'the line ends where the board’s square ends');
  assert.match(css, /grid-template-rows: auto var\(--fsband\) var\(--fsb\) minmax\(0, 1fr\) auto;/, 'the five rows the frame is read from');
  assert.match(app, /function frame3d\(\) \{\s*if \(document\.documentElement\.dataset\.fs !== '1' \|\| !b3host\) return 0;[\s\S]*?gridTemplateRows[\s\S]*?return t\.length === 5 \? t\[1\] \+ t\[2\] : 0;/, 'the frame: the band and the square');
  assert.match(app, /onTurn: function \(\) \{ if \(hintOn\) hintGone\(true\); \}, frame: frame3d \}/, 'the 3D board is told how to ask');
  assert.match(b3, /frameK = f > 0 && f < h \? f \/ h : 1;/);
  assert.match(b3, /\(sp\.y1 - sp\.y0\) \/ frameK <= 1\.94/, 'the board is fitted to the frame’s height');
  assert.match(b3, /if \(frameK < 1\) oy \+= \(1 - frameK\) \* h \/ 2;/, 'and centred in it');
  assert.ok(!/data-fs|dataset\.fs|fullTop|boardcol/.test(b3), 'board3d.js still does not look at the page for it');
  // criterion 8: the stars go around the squares' part at the board's own view, around the whole picture otherwise
  assert.match(app, /Delight\.cheer\(\{ board: \$\('board'\), strip: \$\('coachStrip'\), frame: starFrame \}\)/);
  assert.match(app, /function starFrame\(\) \{\s*if \(!st\.v3d \|\| !b3host \|\| b3host\.hidden \|\| !window\.Board3D \|\| Board3D\.isTurned\(\)\) return null;/);
  assert.match(dl, /n = stars\(o\.board, o\.frame\);/);
  for (const f of ['js/app.js', 'js/board3d.js', 'js/delight.js']) assert.equal(read('www/' + f), src(f), 'www/' + f + ' is built from src');
});

test('U6-D5: the slide is the full fit’s, under zoom 1, once a frame from both fingers; Reset view and a change of fit clear it', () => {
  const b3 = src('js/board3d.js');
  assert.match(b3, /function slideOK\(\) \{ return fitName === 'full' && zoom < 1; \}/);
  assert.match(b3, /function slide\(\) \{[\s\S]*?if \(slideOK\(\) && \(mx !== drag\.mx \|\| my !== drag\.my\)\) \{ pan\.x \+= mx - drag\.mx; pan\.y \+= my - drag\.my;/, 'the picture moves as far as the fingers’ middle');
  assert.match(b3, /if \(dirty\) \{ placeCam\(\);/); assert.ok(b3.indexOf('slide();') < b3.indexOf('if (dirty) { placeCam();'), 'once a frame, before the picture is drawn');
  assert.match(b3, /pan\.x = clamp\(pan\.x, -w \/ 2 \/ k, w \/ 2 \/ k\); pan\.y = clamp\(pan\.y, \(oy - h \/ 2\) \/ k, \(oy \+ h \/ 2\) \/ k\);/, 'the board’s middle stays in the picture');
  assert.match(b3, /function panBack\(\) \{ return !!\(pan\.x \|\| pan\.y\) && !slideOK\(\) && !home; \}/, 'at zoom 1 or further out it eases back');
  assert.match(b3, /if \(panBack\(\)\) \{ if \(calm\(\)\) pan\.x = pan\.y = 0;/, 'with reduce motion at once');
  assert.match(b3, /az = azGoal = 0; pol = f\.pol; zoom = 1; pan\.x = pan\.y = 0; home = null;/, 'Reset view at once clears it');
  assert.match(b3, /pan\.x = home\.px \* \(1 - e\); pan\.y = home\.py \* \(1 - e\);/, 'and its glide takes it back');
  assert.match(b3, /zoom = zoomTo\(zoom\); pan\.x = pan\.y = 0; if \(home\) \{ home\.px = home\.py = 0; home\.zoom = Math\.max\(home\.zoom, FITS\[n\]\.zmin\); \}/, 'a change of fit leaves no slide, and a zoom inside its range');
  assert.match(b3, /\|\| !!\(pan\.x \|\| pan\.y\)\); \} \/\* U6-D5: or slid \*\//, 'Reset view shows while a slide is on');
  assert.match(b3, /idle: function \(\) \{ return !anims\.length && !home && Math\.abs\(azGoal - az\) <= 0\.001 && !panBack\(\); \}/);
  const B = loadB3(); B.setFit('full'); assert.deepEqual(JSON.parse(JSON.stringify([B.isTurned()])), [false], 'a new board in full screen is not turned or slid');
});
