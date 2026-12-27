// Unit tests for slice OT2, Opening trainer part 2 (docs/specs/opening-trainer.product.md, part 2): the 30 lines and Rani's
// reasons in www/js/course.js (OT-D20), which lines start ticked (OT-D21, www/js/openings.js), the reason of a move (OT-D22),
// and the lines the drill, the voice, Train's list and the lesson use in www/js/app.js (OT-D22 to D26).
// tests/fixtures/ot2-lines.json is the approved text, word for word (scripts/book-lines.js writes course.js from it).
// Run: sh scripts/build.sh && node --test tests/ot2.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const O = require('../www/js/openings.js');
const P = require('../www/js/profile.js');
const { Chess } = require('../www/vendor/chess.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const DAY = 86400000;
const NOW = new Date(2026, 11, 27, 15, 30).getTime();
const day = (n) => { const d = new Date(NOW); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
const ctx = {}; vm.createContext(ctx); vm.runInContext(read('www/js/course.js'), ctx);
const BOOK = JSON.parse(JSON.stringify(ctx.COURSE.BOOK));
const LINES = JSON.parse(read('tests/fixtures/ot2-lines.json'));
const OLD = BOOK.filter((b) => !b.off), NEW = BOOK.filter((b) => b.off);
// The 7 lines of part 1, as they were before this slice (criterion 1: unchanged).
const WAS = [
  { id: 'it1', side: 'w', name: 'Italian: Giuoco Piano', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1'] },
  { id: 'it2', side: 'w', name: 'Italian: Two Knights', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Be7', 'O-O', 'O-O', 'Re1', 'd6', 'c3'] },
  { id: 'it3', side: 'w', name: 'Italian vs Hungarian Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7', 'd4', 'd6', 'd5', 'Nb8', 'Nc3', 'Nf6', 'O-O'] },
  { id: 'b1', side: 'b', name: 'Black vs Italian', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O'] },
  { id: 'b2', side: 'b', name: 'Black vs Ruy Lopez', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6'] },
  { id: 'b3', side: 'b', name: 'Black: Queen’s Gambit Declined', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6'] },
  { id: 'b4', side: 'b', name: 'Black vs London', moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3', 'Nc6'] }
];
const mine = (b) => b.moves.filter((m, i) => (i % 2 === 0) === (b.side === 'w'));

test('criterion 1 (OT-D20): 30 lines: today’s 7 unchanged, 14 new as White and 9 new as Black', () => {
  assert.equal(BOOK.length, 30); assert.equal(OLD.length, 7); assert.equal(NEW.length, 23);
  assert.equal(NEW.filter((b) => b.side === 'w').length, 14); assert.equal(NEW.filter((b) => b.side === 'b').length, 9);
  assert.deepEqual(OLD.map((b) => ({ id: b.id, side: b.side, name: b.name, moves: b.moves })), WAS, 'the 7 old ids, names and moves, in their order');
  assert.equal(new Set(BOOK.map((b) => b.id)).size, 30, 'no id twice'); assert.equal(new Set(BOOK.map((b) => b.name)).size, 30, 'no name twice');
  BOOK.forEach((b) => { assert.match(b.id, /^[A-Za-z0-9_-]{1,40}$/, b.id); assert.ok(b.side === 'w' || b.side === 'b', b.id); assert.ok(b.off === undefined || b.off === true, b.id + ': the flag is true or not there'); });
});

test('criterion 1 (OT-D20): every line replays with the chess rules: each move legal and written as the rules write it, the last move the player’s, one reason per player move', () => {
  let reasons = 0;
  for (const b of BOOK) {
    const g = new Chess();
    b.moves.forEach((san, i) => {
      const legal = g.moves();
      assert.ok(legal.includes(san), b.id + ' move ' + (i + 1) + ': ' + san + ' is not a legal move as written (' + legal.join(' ') + ')');
      const m = g.move(san); assert.ok(m, b.id + ' ' + san); assert.equal(m.san, san, b.id + ': what the drill compares');
    });
    assert.equal((b.moves.length % 2 === 1) === (b.side === 'w'), true, b.id + ' ends on the player’s move');
    assert.ok(!g.game_over(), b.id + ': the game is still on');
    assert.ok(Array.isArray(b.why), b.id + ' has reasons');
    assert.equal(b.why.length, mine(b).length, b.id + ': one reason per player move');
    b.why.forEach((w, k) => { assert.equal(typeof w, 'string'); assert.ok(w.trim() === w && w.length > 0, b.id + ' reason ' + k); });
    reasons += b.why.length;
  }
  assert.equal(reasons, 200);
  const chk = BOOK.filter((b) => b.moves.some((m) => /[+#]/.test(m)));
  assert.ok(chk.length >= 1, 'a line with a check: its move is written with the + the rules give');
});

test('criterion 2 (OT-D20): the text is the approved draft, word for word, in its order; no dash; nothing the card would read as markup', () => {
  assert.equal(LINES.length, 30);
  assert.deepEqual(BOOK.map((b) => ({ id: b.id, side: b.side, name: b.name, isNew: b.off === true, moves: b.moves, why: b.why })), LINES);
  for (const b of BOOK) for (const s of [b.name].concat(b.why)) {
    assert.ok(!/[\u2012-\u2015]/.test(s), 'no em or en dash: ' + s);
    assert.ok(!/[<>&]/.test(s), 'plain text: ' + s);
  }
  assert.ok(BOOK.filter((b) => /'/.test(b.name)).length === 0, 'names use the ’ character, as today');
});

test('criterion 2: course.js is what scripts/book-lines.js writes from the approved file (not typed by hand)', () => {
  const out = execFileSync(process.execPath, [path.join(__dirname, '../scripts/book-lines.js'), '--print'], { encoding: 'utf8' });
  assert.equal(out, read('src/js/course.js'));
  assert.equal(read('www/js/course.js'), read('src/js/course.js'));
});

test('criterion 3 (OT-D21): with no pick record an old line reads as ticked and a new line as unticked', () => {
  for (const x of [undefined, null, {}, 'x', { lines: {}, pick: {} }]) {
    OLD.forEach((b) => { assert.equal(O.picked(x, b), true, b.id); assert.equal(O.picked(x, b.id), true, 'by its id, as part 1 asks'); });
    NEW.forEach((b) => assert.equal(O.picked(x, b), false, b.id));
    assert.deepEqual(O.due(x, BOOK, NOW).map((b) => b.id), WAS.map((b) => b.id), 'a profile from before the update: today’s 7 are due, the 23 are not');
    assert.equal(O.label(O.due(x, BOOK, NOW).length), 'Your openings (7)');
    NEW.forEach((b) => { assert.equal(O.isDue(x, b, NOW), false, b.id); assert.equal(O.record(x, b, 0, NOW).res, null, b.id + ': not picked, so practice'); });
  }
});

test('criterion 3 (OT-D21, D28): an existing pick record wins; a new line ticked for the first time is due now', () => {
  const lo = NEW.find((b) => b.name === 'London System'), b4 = OLD.find((b) => b.name === 'Black vs London');
  assert.ok(lo && b4);
  let o = O.setPick(null, b4, false, NOW - DAY); // scenario 5: unticked before the update
  assert.equal(O.picked(o, b4), false); assert.equal(O.picked(o, lo), false);
  assert.deepEqual(O.due(o, BOOK, NOW).map((b) => b.id), WAS.map((b) => b.id).filter((id) => id !== 'b4'));
  o = O.setPick(o, lo, !O.picked(o, lo), NOW); // scenario 4: Ravi ticks London System
  assert.deepEqual(o.pick[lo.id], { on: true, t: NOW });
  assert.equal(O.picked(o, lo), true); assert.equal(O.isDue(o, lo, NOW), true, 'OT-D5: never tried, due now');
  assert.equal(O.due(o, BOOK, NOW).length, 7, 'the count goes up by one');
  const r = O.record(o, lo, 0, NOW); assert.deepEqual(r.res, { mistakes: 0, days: 1 }); assert.equal(O.isDue(r.open, lo, NOW + 1000), false); assert.equal(O.isDue(r.open, lo, day(1)), true);
  o = O.setPick(r.open, lo, false, NOW + 2000);
  assert.equal(O.picked(o, lo), false); assert.deepEqual(o.lines[lo.id], r.open.lines[lo.id], 'OT-D3: unticked, it keeps its place');
  // a record that says "on" wins on an old line, and one that says "off" on a new one
  const both = { lines: {}, pick: { [b4.id]: { on: true, t: 5 }, [lo.id]: { on: false, t: 5 } } };
  assert.equal(O.picked(both, b4), true); assert.equal(O.picked(both, lo), false);
  // every tick on: all 30 due, in the list's order, 4 to a set
  let all = null; BOOK.forEach((b) => { all = O.setPick(all, b, true, NOW); });
  assert.deepEqual(O.due(all, BOOK, NOW).map((b) => b.id), BOOK.map((b) => b.id)); assert.equal(O.set(all, BOOK, NOW).length, 4);
  // the inputs are never changed
  const a = O.norm(null); O.setPick(a, lo, true, NOW); O.record(a, lo, 0, NOW); assert.deepEqual(a, { lines: {}, pick: {} });
});

test('criterion 3 (OT-D21): no pick record is written by an update, the profile’s version stays 5 and the merge is part 1’s', () => {
  const old = { v: 5, level: 'club', rating: 1300, rn: 4, games: [], puz: {}, course: {}, days: {}, reviewed: [], t: 5, mist: [] };
  assert.equal(P.V, 5);
  assert.deepEqual(P.migrate(old).open, { lines: {}, pick: {} }, 'reading an old save writes no pick');
  assert.deepEqual(P.blank().open, { lines: {}, pick: {} });
  assert.deepEqual(O.norm({ pick: {}, lines: {} }), { lines: {}, pick: {} });
  const lo = NEW[0], phone = { lines: {}, pick: { [lo.id]: { on: true, t: NOW } } }, cloud = { lines: {}, pick: { [lo.id]: { on: false, t: NOW - 5 } } };
  assert.deepEqual(O.merge(phone, cloud, NOW).pick, phone.pick, 'the newer choice wins'); assert.deepEqual(O.merge(cloud, phone, NOW).pick, phone.pick);
  assert.deepEqual(O.merge(phone, null, NOW), phone, 'a phone that never touched the tick undoes nothing');
  assert.doesNotMatch(read('src/js/openings.js').replace(/\/\*[\s\S]*?\*\//g, ''), /fetch\(|XMLHttpRequest|WebSocket|import\(|document\.|localStorage|COURSE/, 'pure: no network, no DOM, no list of its own');
});

test('criterion 4 (OT-D22): the reason of the move at a place in the line: the player’s k-th own move has reason k', () => {
  for (const b of BOOK) {
    let k = 0;
    b.moves.forEach((m, ply) => { if ((ply % 2 === 0) === (b.side === 'w')) assert.equal(O.why(b, ply), b.why[k++], b.id + ' ply ' + ply); });
    assert.equal(k, b.why.length);
  }
  const it1 = BOOK[0];
  assert.equal(O.why(it1, 4), 'The bishop aims at f7, the weakest square near Black\'s king.', 'scenario 1: 3. Bc4');
  // a line with no reason for a move: '' (the drill then says today's sentence)
  for (const bad of [null, {}, { side: 'w' }, { side: 'w', why: 'x' }, { side: 'w', why: [] }, { side: 'w', why: [7] }, { side: 'w', why: ['  '] }]) assert.equal(O.why(bad, 0), '', JSON.stringify(bad));
  assert.equal(O.why(it1, 99), ''); assert.equal(O.why(it1, -1), ''); assert.equal(O.why(it1, 1.5), '');
});

test('criteria 4 to 8: the app uses them (the browser suite tests/e2e/ot2.spec.js plays them)', () => {
  const app = read('src/js/app.js');
  const mv = app.slice(app.indexOf('function bookMove('), app.indexOf('function bookHintData('));
  assert.match(mv, /Openings\.why\(B\.line, B\.ply\)/, 'OT-D22: the reason of the move just played');
  assert.match(mv, /cap1\(describe\(mv, 'your'\)\) \+ '\.'/, 'no reason: today’s sentence');
  assert.match(mv, /title: 'Not the book move'/, 'a wrong move: as today');
  assert.equal(O.NONE, 'No openings picked. Tap "Pick your openings" to add some.', 'OT-D25: the words at none ticked');
  assert.match(app, /Openings\.NONE/);
  const lesson = app.split('\n').filter((l) => l.includes("if (a.type === 'book')"))[0];
  assert.ok(lesson && /COURSE\.BOOK\.filter\(function \(b\) \{ return !b\.off; \}\)/.test(lesson), 'OT-D26: the lesson picks from today’s 7');
  assert.equal(read('www/js/app.js'), app); assert.equal(read('www/js/openings.js'), read('src/js/openings.js'));
});

// Fix round 1, OT-D30: the reason for a line's last move shows with the line's result (the browser suite plays it).
test('criterion 11 (OT-D30): the line’s end message carries the last move’s reason before the result; a line restored as done does not', () => {
  const app = read('src/js/app.js');
  const mv = app.slice(app.indexOf('function bookMove('), app.indexOf('function bookHintData('));
  const done = app.slice(app.indexOf('function bookDone('), app.indexOf('function openCount('));
  const msg = app.slice(app.indexOf('function bookMsg('), app.indexOf('function puzzleHintData('));
  const start = app.slice(app.indexOf('function startBook('), app.indexOf('function bookAuto('));
  assert.match(mv, /B\.lastWhy = /, 'the last move’s reason is kept for the result');
  assert.match(done, /said\(bookMsg\(B\.mistakes, s\.rhy, B\.lastWhy\)\)/, 'and given to the result message, which is read');
  assert.match(msg, /function bookMsg\(mist, rhy, why\)/);
  assert.match(msg, /m\.why = why/, 'its own field: the title and the result text stay as they were');
  assert.match(start, /bookMsg\(0, st\.ses\.rhy\)/, 'after a restart: the result only');
  assert.doesNotMatch(start, /lastWhy|Openings\.why/, 'after a restart: no reason');
  // the card shows it as its own paragraph before the text; Rani's bubble by the board puts it before the text; the voice reads it between the title and the text
  assert.match(app, /\(msg\.why \? '<p>' \+ speak\(msg\.why\) \+ '<\/p>' : ''\) \+ \(msg\.text \? '<p>' \+ speak\(msg\.text\) \+ '<\/p>' : ''\)/);
  assert.match(app, /\[m\.quietTitle \? '' [^\]]*m\.title, m\.why \? m\.why \+ \(m\.text \? ' ' \+ m\.text : ''\) : m\.text, m\.tip\]/, 'voice: title, reason then result, tip (three places, as voiceLine reads them)');
});

// Fix round 1, item 2: openings.js reads a bare id as a line that starts ticked (part 1's callers gave ids). In the app every
// call must give the line itself, or a new line would read as ticked and recordable for everyone.
test('OT-D21: app.js never gives Openings.picked / isDue / record / setPick a bare id as the line', () => {
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
  // the second argument: anything that ends in .id, a dataset value, or a name that says it is an id
  const BAD = /Openings\s*\.\s*(picked|isDue|record|setPick)\s*\(\s*[^,()]+,\s*(?:[^,()]*\.id|[^,()]*\.dataset\.[A-Za-z]+|[^,()]*\[\s*['"]id['"]\s*\]|id|[A-Za-z_$]*Id)\s*[,)]/;
  const calls = (s) => (strip(s).match(/Openings\s*\.\s*(picked|isDue|record|setPick)\s*\(/g) || []).length;
  // the check itself: it sees the mistake, and passes the right calls
  for (const bad of ['Openings.picked(prof.open, b.id)', 'Openings.isDue(prof.open, b.id, now)', 'Openings.record(prof.open, B.line.id, 0, Date.now())', 'Openings.setPick(prof.open, ln.id, true, Date.now())', 'Openings.picked( prof.open , x.line.id )', 'Openings.picked(prof.open, id)', 'Openings.isDue(prof.open, e.dataset.book, now)', 'Openings.record(o, lineId, 0, now)', "Openings.picked(o, b['id'])"]) assert.match(bad, BAD, bad);
  for (const good of ['Openings.picked(prof.open, b)', 'Openings.isDue(prof.open, b, now)', 'Openings.record(prof.open, B.line, B.mistakes + B.hints, Date.now())', 'Openings.setPick(prof.open, ln, !Openings.picked(prof.open, ln), Date.now())']) assert.doesNotMatch(good, BAD, good);
  for (const f of ['src/js/app.js', 'www/js/app.js']) {
    const src = strip(read(f)), hit = src.match(BAD);
    assert.equal(hit, null, f + ': a bare id reads as a line that starts ticked: ' + (hit && hit[0]));
    assert.ok(calls(src) >= 6, f + ': the calls are there to check (' + calls(src) + ')');
  }
});
