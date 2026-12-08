// Unit checks for slice U5, polish (docs/specs/polish.product.md, U5-D1 to U5-D8, acceptance criteria 1 to 22): the words
// (U5-D2 credit, U5-D3 "Welcome", U5-D4 the set notes), the board's coordinate colours (criterion 6, every theme), where the
// cheer's stars go on an upright phone (criterion 20, delight.js starSpots), the 3D material cache key (criterion 22) and the
// U4 request-log test (criterion 22). The behaviour on screen is in tests/e2e/u5.spec.js.
// Run: node --test tests/u5.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const D = require('../www/js/delight.js');

// The sets as the app has them: avatar.js, then themes.js adds the rest (as u4.test.js)
function sets() {
  const ctx = { window: {}, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('src/js/avatar.js') + '\nwindow.Avatar = Avatar;', ctx);
  vm.runInContext(read('src/js/themes.js'), ctx);
  return ctx.Avatar.SETS;
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => { const v = c.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const over = (rgba, bg) => [0, 1, 2].map((i) => rgba[3] * rgba[i] + (1 - rgba[3]) * bg[i]);

test('U5-D4: every set note about 3D characters ends "Full 3D characters in 3D view." (Royal Ivory no longer says "figures")', () => {
  const S = sets();
  assert.ok(S.royal.note.endsWith('Full 3D characters in 3D view.'), S.royal.note);
  assert.ok(!/figures/.test(S.royal.note), 'no "figures"');
  for (const k of Object.keys(S)) if (/Full 3D/.test(S[k].note)) assert.ok(S[k].note.endsWith('Full 3D characters in 3D view.'), k + ': ' + S[k].note);
  assert.equal(S.classic.note, 'Standard Staunton pieces. In 3D view: a marble set on a marble board.', 'Classic’s note is about the marble set and stays');
});

test('U5-D2 and U5-D3: the in-app credit names the original artists, as the README; the first-open card says "Welcome"', () => {
  const body = read('src/body.html'), credit = [...body.matchAll(/<p class="credit">([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')).find((t) => t.includes('A Beautiful Game'));
  assert.ok(credit.includes('original assets by Moeen Sayed and Mujtaba Sayed for SideFX'), credit);
  assert.ok(/Moeen Sayed and Mujtaba Sayed for SideFX/.test(read('README.md')), 'the README has the same names');
  for (const w of ['“A Beautiful Game” by the MaterialX Project (ASWF)', 'Ed Mackey', 'CC BY 4.0', 'Three.js (MIT)']) assert.ok(credit.includes(w), 'keeps: ' + w);
  assert.ok(!/—/.test(credit), 'no em dash');
  const app = read('src/js/app.js');
  assert.ok(app.includes("title: 'Welcome', text: 'Start with today’s plan on Home, or make a move to play.'"), 'the card: "Welcome" and its sentence');
  assert.ok(!app.includes('Ready when you are'), 'the old title is gone');
});

// Fix round 1, fix 10: a letter has its own square's colour right behind it (the coordinate's background), so what a square
// shows (last move, selected, hint, check) never changes the letter's colour or its contrast. Pinned: the light theme's colours.
test('Criterion 6: each coordinate is 4.5:1 or more on its own square colour, which it keeps behind it in every state; one colour per square, every theme', () => {
  const css = read('src/head.html');
  const block = (re) => { const m = css.match(re); assert.ok(m, 'theme block ' + re); return m[1]; };
  const themes = { light: block(/:root \{([\s\S]*?)\n\}/), 'dark (system)': block(/:root:not\(\[data-theme="light"\]\) \{([\s\S]*?)\n {2}\}/), 'dark (chosen)': block(/:root\[data-theme="dark"\] \{([\s\S]*?)\n\}/) };
  for (const [name, b] of Object.entries(themes)) {
    const v = (k) => { const m = b.match(new RegExp('--' + k + ':\\s*([^;]+);')); assert.ok(m, name + ': --' + k); return m[1].trim(); };
    const r = { light: ratio(hex(v('coord-light')), hex(v('sq-light'))), dark: ratio(hex(v('coord-dark')), hex(v('sq-dark'))) };
    for (const [k, x] of Object.entries(r)) assert.ok(x >= 4.5, name + ' theme, ' + k + ' squares: ' + x.toFixed(2));
    assert.ok(!/--coord-dark-last/.test(b), name + ': no second colour for a last-move square');
  }
  const light = themes.light, pin = (k) => light.match(new RegExp('--' + k + ':\\s*([^;]+);'))[1].trim();
  assert.deepEqual([pin('coord-light'), pin('coord-dark')], ['#5E3F24', '#24160C'], 'the light theme’s coordinate colours');
  assert.ok(/\.sq\.l \.coord \{ color: var\(--coord-light\); background: var\(--sq-light\);[^}]*\}/.test(css), 'a light square’s letter has the light square behind it');
  assert.ok(/\.sq\.d \.coord \{ color: var\(--coord-dark\); background: var\(--sq-dark\);[^}]*\}/.test(css), 'a dark square’s letter has the dark square behind it');
  assert.ok(!/\.sq\.d\.last \.coord/.test(css), 'no colour of its own for a last-move square');
});

test('Criterion 20: on an upright phone (the board edge to edge) the stars spread over two rows above and below the board, never on it', () => {
  const r = { left: 0, top: 108, right: 360, bottom: 468, width: 360, height: 360 }, size = 16, gap = size * D.REACH;
  const spots = D.starSpots(r, 360, 800, size);
  const below = spots.filter((s) => s.y > r.bottom), above = spots.filter((s) => s.y < r.top);
  assert.ok(below.length >= 3 && above.length >= 3, 'both sides: ' + JSON.stringify(spots));
  for (const side of [below, above]) assert.ok(new Set(side.map((s) => Math.round(s.y))).size >= 2, 'two rows, not one: ' + JSON.stringify(side));
  for (const s of spots) {
    const h = size * D.REACH / 2;
    assert.ok(s.y + h <= r.top || s.y - h >= r.bottom, 'off the squares: ' + JSON.stringify(s));
    assert.ok(s.dy * (s.y - (r.top + r.bottom) / 2) > 0, 'flies outward');
  }
  for (const a of spots) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= gap - 0.01, 'stars apart');
  // only a row of free space under the board (a full row of words above): still two rows where the second row is free
  const avoid = [{ left: 0, top: 60, right: 360, bottom: 100 }];
  const s2 = D.starSpots(r, 360, 800, size, avoid);
  assert.ok(s2.length >= 4 && s2.every((s) => s.y > r.bottom), 'under the board only: ' + JSON.stringify(s2));
  assert.ok(new Set(s2.map((s) => Math.round(s.y))).size >= 2, 'in two rows: ' + JSON.stringify(s2));
  // a wide screen and a sideways phone keep their stars where they were (the positions before U5)
  const at = (r, vw, vh, size) => D.starSpots(r, vw, vh, size).map((s) => [+s.x.toFixed(1), +s.y.toFixed(1)]);
  assert.deepEqual(at({ left: 148, top: 195, right: 726, bottom: 773, width: 578, height: 578 }, 1280, 900, 18), [[133.8, 180.8], [236, 180.8], [487.3, 180.8], [638, 180.8], [740.1, 207.6], [764.5, 358.3], [740.1, 609.7], [764.5, 811.5], [638, 787.1], [386.7, 787.1], [236, 811.5], [133.8, 760.4], [133.8, 609.7], [133.8, 358.3]], 'wide: as before');
  assert.deepEqual(at({ left: 284, top: 30, right: 631, bottom: 377, width: 347, height: 347 }, 915, 412, 18), [[269.9, 15.8], [296.4, 15.8], [469.9, 15.8], [618.6, 15.8], [645.1, 15.8], [669.5, 116.8], [645.1, 290.3], [645.1, 391.1], [618.6, 391.1], [445.1, 391.1], [296.4, 391.1], [269.9, 391.1], [245.6, 290.3], [269.9, 116.8]], 'sideways: as before');
});

test('Criterion 22: the 3D material cache key has the metalness; the U4 request-log test lets no font address through', () => {
  const b3 = read('src/js/board3d.js'), call = b3.match(/mat\('fig'[^;]*?std\(pt\.color, pt\.rough, pt\.metal\)/);
  assert.ok(call, 'the figure part material call');
  assert.ok(/mat\('fig' \+ pt\.key \+ pt\.color \+ pt\.rough \+ '\|' \+ pt\.metal,/.test(call[0]), 'the key: key, colour, roughness and metalness: ' + call[0]);
  const u4 = read('tests/e2e/u4.spec.js'), c8 = u4.slice(u4.indexOf("['C8: the request log"), u4.indexOf("['Shots (fix round 1)"));
  assert.ok(c8.length > 100, 'the request-log case');
  assert.ok(!/fonts\\\.\(googleapis\|gstatic\)/.test(c8), 'no font exclusion');
});

test('The spec is in the repo: docs/specs/polish.product.md with U5-D1 to U5-D11; criterion 3 and U5-D7 withdrawn (fix round 1)', () => {
  const s = read('docs/specs/polish.product.md');
  for (let i = 1; i <= 11; i++) assert.ok(s.includes('| U5-D' + i + ' |'), 'U5-D' + i);
  assert.ok(/approved by Suresh/.test(s));
  assert.ok(s.includes('3. Withdrawn: the board keeps its full width; long messages scroll with the fade (Suresh, 2026-12-07)'), 'criterion 3 withdrawn');
  assert.ok(/\| U5-D7 \| Withdrawn/.test(s), 'U5-D7 withdrawn');
  for (const n of [5, 13, 14]) assert.ok(new RegExp('\\n' + n + '\\. [^\\n]*U5-D(9|10|11)').test(s), 'criterion ' + n + ' names its decision');
  assert.ok(!/—/.test(s), 'no em dash');
});
