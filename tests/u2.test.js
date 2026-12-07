// Unit checks for slice U2, the next step always visible (docs/specs/next-step.product.md): the one new wording letter for
// letter and in one place, the two pure rules (Flow.rowNext, Flow.revealBy), and the page's reading order.
// Run: node --test tests/u2.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Flow = require('../src/js/flow.js');
const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const body = read('body.html'), app = read('js/app.js'), css = read('head.html');

test('U2 wording: "Lesson finished", letter for letter, kept in one place', () => {
  assert.equal(Flow.COPY.lessonDone, 'Lesson finished');
  const files = ['head.html', 'body.html'].concat(fs.readdirSync(path.join(SRC, 'js')).filter((f) => /\.js$/.test(f)).map((f) => 'js/' + f));
  const hits = files.filter((f) => /Lesson finished/.test(read(f)));
  assert.deepEqual(hits, ['js/flow.js'], 'the words are written in flow.js only');
  assert.equal((read('js/flow.js').match(/Lesson finished/g) || []).length, 1, 'and once');
  assert.match(app, /Flow\.COPY\.lessonDone/, 'app.js reads them from there');
  assert.ok(!Flow.COPY.lessonDone.includes(String.fromCharCode(0x2014)), 'no em dash');
});

test('U2-D1, U2-D8: Next (and Try again) show in the row under the board on phones and in full screen, never on a wide screen outside it', () => {
  const on = { wide: false, fs: false, canNext: true, ended: false };
  assert.equal(Flow.rowNext(on), true, 'a phone, an answered puzzle');
  assert.equal(Flow.rowNext(Object.assign({}, on, { wide: true })), false, 'a wide screen keeps the card’s own Next');
  assert.equal(Flow.rowNext(Object.assign({}, on, { wide: true, fs: true })), true, 'full screen at any width, as before (FS-D10)');
  assert.equal(Flow.rowNext(Object.assign({}, on, { fs: true })), true, 'full screen on a phone');
  assert.equal(Flow.rowNext(Object.assign({}, on, { canNext: false })), false, 'not before the answer');
  assert.equal(Flow.rowNext(Object.assign({}, on, { ended: true })), false, 'not once the set is over: its end card has the next step');
  assert.equal(Flow.rowNext(null), false);
  assert.equal(Flow.rowNext({ fs: true, canNext: true }), true, 'full screen needs no width');
  assert.equal(Flow.rowNext({ canNext: true }), false, 'an unknown width is not a phone');
});

test('U2-D5: how far the page scrolls for an end card: a game’s as before; a lesson’s, a set’s or a drill’s until its main button is inside the screen', () => {
  // full: how far the card's foot is under the screen; board: how far the page may go before the board's top leaves; main: how far the main button's foot is under the screen (null: a game's card)
  assert.equal(Flow.revealBy({ full: 120, board: 63, main: null }), 63, 'a game’s card: as far as the whole board allows');
  assert.equal(Flow.revealBy({ full: 40, board: 63, main: null }), 40, 'a game’s card: the whole card when the board allows it');
  assert.equal(Flow.revealBy({ full: -10, board: 63, main: null }), 0, 'already on screen: no scroll');
  assert.equal(Flow.revealBy({ full: 120, board: -5, main: null }), 0, 'a game’s card: never when the board is already off screen');
  assert.equal(Flow.revealBy({ full: 300, board: 63, main: 118 }), 118, 'a lesson’s card: the board gives way until the main button is inside');
  assert.equal(Flow.revealBy({ full: 50, board: 63, main: 20 }), 50, 'the whole card when the board allows it');
  assert.equal(Flow.revealBy({ full: 300, board: 63, main: 20 }), 63, 'more than the main button needs only as far as the board allows');
  assert.equal(Flow.revealBy({ full: 300, board: -5, main: 118 }), 118, 'the main button comes in even when the board is already off screen');
  assert.equal(Flow.revealBy({ full: 300, board: 63, main: -40 }), 63, 'the main button already inside: as a game’s card');
  assert.equal(Flow.revealBy({ full: -10, board: 63, main: -200 }), 0);
  assert.equal(Flow.revealBy(null), 0);
});

test('U2-D3: in the page Rani’s bubble comes after every button row and before the review’s end card (reading and Tab order)', () => {
  const at = (id) => { const i = body.indexOf('id="' + id + '"'); assert.ok(i > 0, id + ' is in the page'); return i; };
  const strip = at('coachStrip');
  for (const row of ['playControls', 'friendBar', 'navControls', 'quizControls']) assert.ok(at(row) < strip, row + ' comes before the bubble');
  assert.ok(at('board') < at('pieceLine') && at('pieceLine') < at('gameEnd') && at('gameEnd') < at('playControls'), 'the "You" line and the game’s end card stay between the board and the buttons');
  assert.ok(strip < at('reviewEnd'), 'the bubble comes before the review’s end card');
  assert.equal((body.match(/id="coachStrip"/g) || []).length, 1, 'there is one bubble');
  assert.match(app, /function placeStrip\(/, 'full screen puts it back before the "You" line while it is open (app.js placeStrip)');
});

test('U2-D3, U2-D7: the phone layout has no line clamp on the bubble, and up to 600px wide the rows under the board wrap only when their buttons do not fit', () => {
  assert.ok(!/\.coachstrip \.bub span \{[^}]*line-clamp: 2/.test(css), 'the two-line clamp is gone');
  // fix round 2: a row wraps only when its buttons do not fit (large text); the u2 e2e cases check one line at normal text
  assert.match(css, /html:not\(\[data-fs\]\) \.boardcol > \.controls \{ flex-wrap: wrap; gap: 6px; \}\s*html:not\(\[data-fs\]\) \.boardcol > #navControls \{ flex-wrap: nowrap; \}/, 'outside full screen (full screen has its own rule); a review’s and a lesson’s row keep one line');
  assert.match(css, /@media \(min-width: 861px\) and \(min-height: 500px\) \{ html:not\(\[data-fs\]\) #fullNext, html:not\(\[data-fs\]\) #fullRetry \{ display: none; \} \}/, 'wide screens never show the row’s Next outside full screen');
});

// ---------- Fix round 1 (.crew/u2-fix-round-1.md) ----------
test('U2-D11: the arrow at the screen’s bottom edge is 44px tall where it has room, gives up height to the board or a button above it, down to 36px (a real tap size), and stays away with less room (fix round 2)', () => {
  const at = (boxes) => Flow.cueRoom({ low: 640, l: 156, r: 204, boxes });
  assert.equal(at([]), 44, 'nothing near: 44px');
  assert.equal(at([{ l: 16, r: 344, t: 523, b: 567 }]), 44, 'the rows well above: 44px');
  assert.equal(at([{ l: 16, r: 344, t: 488, b: 604 }]), 36, 'the rows 36px above the edge: 36px, over no button');
  assert.equal(at([{ l: 16, r: 344, t: 488, b: 605 }]), 0, '35px of room: no arrow');
  assert.equal(at([{ l: 16, r: 344, t: 488, b: 610 }]), 0, '30px: no arrow');
  assert.equal(at([{ l: 16, r: 344, t: 600, b: 680 }]), 0, 'a button under the edge itself: no arrow');
  assert.equal(at([{ l: 0, r: 150, t: 500, b: 640 }, { l: 210, r: 360, t: 500, b: 640 }]), 44, 'boxes beside it do not count');
  assert.equal(at([{ l: 16, r: 344, t: 700, b: 744 }]), 44, 'a box below the screen does not count');
  assert.equal(Flow.cueRoom(null), 0);
  assert.equal(Flow.cueRoom({ low: 640, l: 156, r: 204, boxes: [{ l: 0, r: 360, t: 120, b: 600 }, { l: 16, r: 344, t: 560, b: 596 }] }), 40, 'the lowest box decides');
});

test('U2-D11: the arrow is a real button between the rows and Rani’s words, with FS1’s spoken words; the page no longer scrolls by itself for her words', () => {
  const at = (id) => body.indexOf('id="' + id + '"');
  assert.ok(at('stripCue') > 0 && at('quizControls') < at('stripCue') && at('stripCue') < at('coachStrip'), 'after the rows, right before the bubble (Tab order)');
  assert.match(body, /<button class="stripcue" id="stripCue" type="button" hidden><svg [^>]*aria-hidden="true"/, 'a button, hidden until needed, with a drawn arrow');
  assert.ok(!/Show message/.test(body), 'no new words in the page');
  assert.match(app, /\$\('stripCue'\)\.setAttribute\('aria-label', FS_COPY\.show\)/, 'its spoken label is FS1’s "Show message"');
  assert.ok(!/function revealStrip\(/.test(app), 'N-1’s scroll for a Beginner’s strip is gone');
  assert.match(app, /window\.addEventListener\('scroll', stripCue, \{ passive: true \}\)/, 'one passive scroll listener');
  assert.ok(!/stripcue[^}]*animation/.test(css), 'no animation');
});

test('U2-D13: one small guard: the rows ignore taps (and a double click’s second click) for 0.6 s after a tap that changes them; a held Enter is one press', () => {
  assert.match(app, /function rowChanger\(b\) \{ return \/\^\(qSafe\|qBlunder\|fullNext\|fullRetry\)\$\/\.test\(b\.id\) \|\| \(b\.id === 'navNext' && st\.mode === 'lesson' && !!st\.ls && st\.ls\.i === st\.ls\.unit\.lesson\.length - 1\); \}/, 'a lesson: only Finish');
  assert.match(app, /if \(\(e\.pointerType === 'touch' \|\| e\.pointerType === 'pen' \|\| e\.detail > 1\) && Date\.now\(\) < rowHold\) \{ rowHold = Date\.now\(\) \+ 600;/, 'a tap, or the second click of a double click, inside the 0.6 s; it counts from the last one');
  assert.match(app, /if \(rowChanger\(b\)\) rowHold = Date\.now\(\) \+ 600;/);
  assert.match(app, /document\.addEventListener\('click', rowGuard, true\);\s*document\.addEventListener\('keydown', rowGuard, true\);/);
});

test('U2-D14: up to 600px wide a row’s button is never under 44px wide nor under its words', () => {
  assert.match(css, /html:not\(\[data-fs\]\) \.boardcol > \.controls > \.btn \{ flex: 1 0 auto; [^}]*min-width: 44px; \}/);
});
