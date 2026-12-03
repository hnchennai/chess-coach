// Unit checks for slice FS1, the full screen board (docs/specs/full-screen-board.product.md): the new wording letter for
// letter, and no full screen id that app.js also writes elsewhere (an id clash with the friend settings' delete text was
// caught by fc6.spec.js while FS1 was built). Run: node --test tests/fs1.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const body = read('body.html'), app = read('js/app.js'), css = read('head.html');
const ids = (s) => (s.match(/\bid=\\?["']([A-Za-z][\w-]*)\\?["']/g) || []).map((m) => m.replace(/^id=\\?["']|\\?["']$/g, ''));

test('FS1 wording: "Full screen", "Exit full screen", the spoken "Full screen board" and Rani\u2019s picture\u2019s "Show message" / "Hide message", letter for letter', () => {
  assert.match(body, /<button[^>]*id="fullBtn"[^>]*aria-label="Full screen"[^>]*title="Full screen"/);
  assert.match(body, /<button[^>]*id="fullExit"[^>]*aria-label="Exit full screen"[^>]*title="Exit full screen"/);
  assert.match(app, /FS_COPY = \{ say: 'Full screen board', show: 'Show message', hide: 'Hide message' \}/, 'the spoken-only words, in one place');
  assert.equal((app.match(/'(Show message|Hide message|Full screen board)'/g) || []).length, 3, 'and as text nowhere else in app.js');
  assert.match(body, /<b id="fullName" role="heading" aria-level="1">/, 'the activity\u2019s name is the screen\u2019s heading');
  assert.match(body, /id="fullLive" aria-live="polite"/, 'entering is read out politely');
  const mine = (body.match(/<!-- FS1[\s\S]*?-->|<[^>]*id="full[^>]*>[^<]*/g) || []).join('\n');
  assert.ok(mine.length > 200 && !/\u2014/.test(mine), 'no em dash in the new markup');
});
test('no element id is used twice in the page, and no full screen id is one app.js writes elsewhere', () => {
  const page = ids(body), seen = new Set(), twice = [];
  for (const i of page) { if (seen.has(i)) twice.push(i); seen.add(i); }
  assert.deepEqual(twice, [], 'ids used twice in body.html');
  const FS = ['fullTop', 'fullExit', 'fullText', 'fullName', 'fullPlace', 'fullThink', 'fullBtn', 'fullNext', 'fullRetry', 'fullLive'], wrote = new Set(ids(app));
  for (const i of FS) { assert.ok(seen.has(i), i + ' is in the page'); assert.ok(!wrote.has(i), i + ' is not an id app.js writes somewhere else'); }
  assert.ok(wrote.has('fsText') && wrote.has('fsAsk'), 'the friend settings keep their own ids (fsAsk, fsText)');
});
test('the full screen layer lies under the sheets, the level check, Rani\u2019s notes, a dragged piece and a move tip, and over the tabs', () => {
  const z = (sel) => { const m = css.match(new RegExp(sel.replace(/[.[\]]/g, '\\$&') + '\\s*\\{[^}]*z-index:\\s*(\\d+)')); assert.ok(m, sel + ' has a z-index'); return +m[1]; };
  const layer = z('html[data-fs] .boardcol');
  for (const over of ['.sheet', '.placement', '.raninote', '.ghost', '.santip']) assert.ok(z(over) > layer, over + ' is above the full screen board');
  assert.ok(layer > z('.actbar'), 'above the Close bar');
  assert.match(css, /html\[data-fs\], html\[data-fs\] body \{ overflow: hidden; \}/, 'the page cannot scroll in full screen');
});
