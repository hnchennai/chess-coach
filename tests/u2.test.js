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

test('U2-D3, U2-D7: the phone layout has no line clamp on the bubble, and the rows under the board cannot wrap up to 600px wide', () => {
  assert.ok(!/\.coachstrip \.bub span \{[^}]*line-clamp: 2/.test(css), 'the two-line clamp is gone');
  const m = css.match(/@media \(max-width: 600px\) \{\s*\n\s*html:not\(\[data-fs\]\) \.boardcol > \.controls \{ flex-wrap: nowrap;/);
  assert.ok(m, 'one row, outside full screen (full screen has its own rule)');
  assert.match(css, /@media \(min-width: 861px\) and \(min-height: 500px\) \{ html:not\(\[data-fs\]\) #fullNext, html:not\(\[data-fs\]\) #fullRetry \{ display: none; \} \}/, 'wide screens never show the row’s Next outside full screen');
});
