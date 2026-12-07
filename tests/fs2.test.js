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
  // U5-D8 moved this test: a mouse gets the line without "Pinch to zoom" (its first sentence, the same words), so the copy has a third entry
  const m = app.match(/V3D_COPY = \{ reset: '([^']*)', hint: '([^']*)', drag: '([^']*)' \}/);
  assert.ok(m, 'the two lines, in one place');
  assert.deepEqual([m[1], m[2], m[3]], ['Reset view', 'Drag to turn. Pinch to zoom.', 'Drag to turn.']);
  assert.ok(m[2].startsWith(m[3] + ' '), 'the mouse line is the touch line’s first sentence: no new words');
  for (const t of [m[1], m[2]]) assert.ok(!/\u2014/.test(t), 'no em dash in: ' + t);
  for (const f of [app, body, css, b3d]) for (const t of ['Reset view', 'Drag to turn. Pinch to zoom.']) assert.equal(f.split("'" + t + "'").length - 1 + f.split('>' + t + '<').length - 1 + f.split('"' + t + '"').length - 1, f === app ? 1 : 0, t + ' is written once, in app.js');
  assert.match(app, /b\.setAttribute\('aria-label', V3D_COPY\.reset\); b\.title = V3D_COPY\.reset;/, 'Reset view’s spoken label and tooltip are its words');
  assert.match(app, /b3hint\.textContent = hintWords\(\)/);
  assert.match(app, /function hintWords\(\) \{ return window\.matchMedia && matchMedia\('\(any-pointer: coarse\)'\)\.matches \? V3D_COPY\.hint : V3D_COPY\.drag; \}/, 'U5-D8: "Pinch to zoom" on a touch screen only');
});
test('FS-D17, FS-D25: the gesture line is remembered on the device only, under the app’s own prefix, and read out in a polite live region', () => {
  assert.match(app, /K3DHINT = 'suresh-chess-coach\.hint3d'/);
  assert.ok(!/hint3d/.test(profile), 'not part of the profile');
  assert.match(body, /<div class="sr" id="view3dLive" aria-live="polite"><\/div>/);
  assert.match(app, /Board3D\.drawn\(function \(\) \{ if \(hintOn && n === hintN && !hintT\) hintT = setTimeout\(function \(\) \{ hintGone\(true\); \}, 5000\); \}\);/, 'its 5 seconds start once the board has drawn a frame with the line up');
  assert.match(app, /function hint3d\(\) \{\s*if \(!b3hint \|\| hintOver\) return;/, 'over for good: nothing is read from the layout any more');
  assert.match(app, /document\.addEventListener\('visibilitychange', hint3d\)/, 'a page in the background has not shown it');
  assert.match(app, /function adSync\(\) \{\s*hint3d\(\);/, 'nor a board under a sheet, the level check or a note (the moments adSync already has)');
  assert.match(rule('.b3dhint'), /pointer-events:\s*none/, 'it takes no taps');
  assert.match(css, /\.b3d\.loading \.b3dhint \{ display: none; \}/, 'it does not show while "Loading 3D board" is up');
});
test('FS-D15: Reset view is a 44px icon button on the left of the 2D or 3D switch, in the page, not on the 3D picture', () => {
  const row = body.match(/<button class="fsb" id="resetView" type="button" hidden>(<svg[\s\S]*?<\/svg>)<\/button>\s*<button class="v3d" id="v3dBtn"[^>]*>3D<span class="vw"> view<\/span><\/button>\s*<button class="fsb" id="fullBtn"/); // U5-D1: " view" is hidden under 400px
  assert.ok(row, 'Reset view, the switch, Full screen, in that order in the same row: the tab order is the order on screen');
  assert.match(row[1], /aria-hidden="true"/, 'an icon only: no visible words');
  assert.ok(!/<text|Reset/.test(row[1]));
  const r = rule('.fsb');
  assert.match(r, /width:\s*44px;\s*height:\s*44px/, 'a 44px target');
  assert.ok(!/b3dreset/.test(app + css + body + b3d), 'nothing of it is left on the picture');
  assert.equal((body.match(/id="resetView"/g) || []).length, 1, 'it is in the page, once'); assert.ok(!/id\s*=\s*'resetView'/.test(app), 'and not made by app.js');
  assert.match(app, /if \(b\.getAttribute\('aria-disabled'\) === 'true' \|\| !window\.Board3D\) return;/, 'spent, it does nothing');
  assert.match(css, /#resetView\[aria-disabled="true"\] svg \{ opacity: \.4; \}/, 'spent: the picture is dimmed, not the button (the focus ring keeps its contrast)');
  assert.ok(!/#resetView\[aria-disabled="true"\] \{[^}]*opacity/.test(css));
  assert.match(css, /html\[data-fs\] #resetView \{ grid-column: 3; grid-row: 1;/, 'in full screen it has its own column, left of the switch');
  assert.match(css, /html\[data-fs\] #v3dBtn \{ grid-column: 4; grid-row: 1; \}/, 'and the switch keeps the last column');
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
  for (const k of ['setFit', 'resetView', 'isTurned', 'drawn']) assert.equal(typeof B[k], 'function', 'Board3D.' + k);
  assert.equal(B.isTurned(), false, 'a new board is not turned');
});
