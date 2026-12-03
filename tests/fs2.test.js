// Unit checks for slice FS2, 3D comfort (docs/specs/full-screen-board.product.md, FS-D14 to FS-D18): the new wording letter
// for letter, the tap slop rule (FS-D16), the two camera fits' numbers (FS-D14) and the parts' styles. The 3D board itself is
// checked in a browser: tests/e2e/fs2.spec.js. Run: node --test tests/fs2.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const body = read('body.html'), app = read('js/app.js'), css = read('head.html'), b3d = read('js/board3d.js'), profile = read('js/profile.js');
// board3d.js in a plain VM: it touches nothing of the page until the 3D view is switched on
const ctx = { addEventListener() {}, Math, performance: { now: () => 0 } }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(b3d, ctx);
const B = vm.runInContext('Board3D', ctx);
const rule = (sel) => { const m = css.match(new RegExp('(?:^|\\n)' + sel.replace(/[.[\]:]/g, '\\$&') + '\\s*\\{([^}]*)\\}')); assert.ok(m, sel + ' has a rule'); return m[1]; };

test('FS2 wording: "Reset view" and "Drag to turn. Pinch to zoom.", letter for letter, in one place, and nothing else new', () => {
  assert.match(app, /V3D_COPY = \{ reset: 'Reset view', hint: 'Drag to turn\. Pinch to zoom\.' \}/, 'the two lines, in one place');
  for (const f of [app, body, css, b3d]) for (const t of ['Reset view', 'Drag to turn. Pinch to zoom.']) assert.equal(f.split("'" + t + "'").length - 1 + f.split('>' + t + '<').length - 1 + f.split('"' + t + '"').length - 1, f === app ? 1 : 0, t + ' is written once, in app.js');
  assert.ok(!/—/.test('Reset view' + 'Drag to turn. Pinch to zoom.'), 'no em dash');
  assert.match(app, /b3reset = document\.createElement\('button'\); b3reset\.type = 'button'/, 'Reset view is a real button');
  assert.match(app, /w\.textContent = V3D_COPY\.reset/, 'with its words as its text');
  assert.match(app, /b3hint\.textContent = V3D_COPY\.hint/);
});
test('FS-D17: the gesture line is remembered on the device only, under the app’s own prefix, and read out in a polite live region', () => {
  assert.match(app, /K3DHINT = 'suresh-chess-coach\.hint3d'/);
  assert.ok(!/hint3d/.test(profile), 'not part of the profile');
  assert.match(body, /<div class="sr" id="view3dLive" aria-live="polite"><\/div>/);
  assert.match(app, /setTimeout\(function \(\) \{ hintGone\(true\); \}, 5000\)/, 'it goes after 5 seconds');
  assert.match(rule('.b3dhint'), /pointer-events:\s*none/, 'it takes no taps');
  assert.match(css, /\.b3d\.loading \.b3dreset, \.b3d\.loading \.b3dhint \{ display: none; \}/, 'neither part shows while "Loading 3D board" is up');
});
test('FS-D15: Reset view is a 44px target in the top right corner of the 3D picture', () => {
  const r = rule('.b3dreset');
  assert.match(r, /min-height:\s*44px/); assert.match(r, /min-width:\s*44px/);
  assert.match(r, /position:\s*absolute;\s*top:\s*0;\s*right:\s*0/);
});
test('FS-D16: a finger or a pen may slide 14px and still be a tap; a mouse keeps 7px, counted as today', () => {
  const s = B.debug.slid;
  for (const t of ['touch', 'pen']) {
    assert.equal(s(t, 0, 0), false); assert.equal(s(t, 10, 0), false, t + ': 10px is a tap (scenario 8)'); assert.equal(s(t, 14, 0), false, t + ': 14px is a tap'); assert.equal(s(t, 0, -14), false);
    assert.equal(s(t, 9, 9), false, t + ': 12.7px on the slant is a tap'); assert.equal(s(t, -9.8, 9.8), false, t + ': 13.9px');
    assert.equal(s(t, 14.1, 0), true, t + ': more than 14px turns'); assert.equal(s(t, 10, 10), true, t + ': 14.1px on the slant turns'); assert.equal(s(t, 0, 15), true);
  }
  for (const t of ['mouse', '', undefined]) {
    assert.equal(s(t, 7, 0), false, 'mouse: 7px is a tap'); assert.equal(s(t, 3, -4), false, 'mouse: 3 across and 4 up is a tap');
    assert.equal(s(t, 8, 0), true, 'mouse: 8px turns'); assert.equal(s(t, 4, 4), true, 'mouse: 4 across and 4 down turns, as today'); assert.equal(s(t, 0, -7.5), true);
  }
});
test('FS-D14: the normal fit is today’s camera whatever the picture’s shape; the full fit looks from higher up through a lens set across the picture', () => {
  const f = B.debug.fitOf;
  for (const a of [0.5, 0.763, 1, 1.5]) assert.deepEqual(JSON.parse(JSON.stringify(f('normal', a))), { pol: 0.6, fov: 32 }, 'normal, shape ' + a);
  const across = (fov, a) => 2 * Math.atan(Math.tan(fov * Math.PI / 360) * a) * 180 / Math.PI;
  for (const a of [0.6, 360 / 472, 412 / 545, 1]) { const x = f('full', a); assert.equal(x.pol, 0.4, 'full: the camera starts higher'); assert.ok(Math.abs(across(x.fov, a) - 18) < 1e-9, 'full, shape ' + a + ': 18 degrees across the picture, ' + x.fov.toFixed(2) + ' top to bottom'); }
  assert.ok(Math.abs(f('full', 1.6).fov - 18) < 1e-9, 'a picture wider than tall is fitted as a square one');
  assert.ok(f('full', 1).pol < f('normal', 1).pol && f('full', 1).fov < f('normal', 1).fov);
  assert.equal(f('other', 1), null);
});
test('the 3D board is told its fit and never looks at the page for it; reduce motion is read the way the app reads it', () => {
  assert.ok(!/data-fs|dataset\.fs|fullTop|boardcol/.test(b3d), 'board3d.js does not sniff the page for full screen');
  assert.match(app, /function fit3d\(\) \{ if \(window\.Board3D && Board3D\.setFit\) Board3D\.setFit\(document\.documentElement\.dataset\.fs === '1' \? 'full' : 'normal'\); \}/);
  assert.equal(app.split('fit3d();').length - 1, 2, 'told when the 3D board starts and when full screen is entered or left');
  assert.match(b3d, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches/);
  assert.match(app, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches/, 'the same media query as the app');
  for (const k of ['setFit', 'resetView', 'isTurned']) assert.equal(typeof B[k], 'function', 'Board3D.' + k);
  assert.equal(B.isTurned(), false, 'a new board is not turned');
});
