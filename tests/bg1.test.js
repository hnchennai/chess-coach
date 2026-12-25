// Unit tests for slice BG1, Bring your games (docs/specs/bring-your-games.product.md): www/js/bring.js (the reader BG-D4 to
// D8, the "Which game?" rows BG-D5, the side buttons BG-D9, the list of 10 BG-D16 to D19, the row BG-D18, the wording), and the
// facts in app.js, the profile and the page that keep a brought game out of everything else (BG-D19, D20, D23).
// Run: node --test tests/bg1.test.js   (after sh scripts/build.sh)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const B = require('../www/js/bring.js');
const P = require('../www/js/profile.js');
const { Chess } = require('../www/vendor/chess.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const NOW = new Date(2026, 11, 23, 10, 0).getTime();
const one = (text) => { const s = B.scan(text); if (s.err === 'read') return s; /* review round 1: a few loose words are no game at all: the same line */ assert.equal(s.err, undefined, 'scan: ' + s.err); assert.equal(s.games.length, 1); return B.read(s.games[0], Chess); };
const sansOf = (text) => { const r = one(text); assert.equal(r.err, undefined, 'read: ' + r.err); return r.game.sans; };
const SCHOLAR = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'];
const LICHESS = `[Event "Rated Blitz game"]
[Site "https://lichess.org/abcdefgh"]
[Date "2026.12.12"]
[White "Asha"]
[Black "Ravi"]
[Result "1-0"]
[UTCDate "2026.12.12"]
[Variant "Standard"]
[TimeControl "300+0"]

1. e4 { [%eval 0.2] [%clk 0:05:00] } 1... e5 { [%clk 0:05:00] } 2. Bc4 $1 Nc6?! (2... Nf6 3. d3 (3. Nc3 Nxe4) 3... c6) 3. Qh5!? { a comment with ) and [ in it } 3... Nf6?? ; the rest of this line is a comment 4. Nf3
4. Qxf7# 1-0
`;
// a legal game of n plies: the knights go out and home again (no capture, no check)
const shuffle = (n) => { const c = ['Nf3', 'Nf6', 'Ng1', 'Ng8'], out = []; for (let i = 0; i < n; i++) out.push(c[i % 4]); return out; };
const note = (i, user, cls) => (i % 2 === (user === 'w' ? 0 : 1) ? { side: 'u', cls: cls || 'good', san: 'x', text: 'A note.', tip: '', tag: null, ev: 0, best: null } : { side: 'e', why: [{ c: '', h: 'A reason.' }], ev: 0 });
const graded = (sans, user, cls) => { const ann = {}, notes = {}; sans.forEach((s, i) => { notes[i] = note(i, user, cls && cls[i]); if (notes[i].side === 'u') ann[i] = notes[i].cls; }); return { ann, notes }; };
const ent = (sans, user, o, t) => { const g = graded(sans, user); return B.entry(Object.assign({ w: '', b: '', res: '', d: 0, sans }, o), user, g.ann, g.notes, t || NOW); };

test('the wording is the spec table, letter for letter, with no dash', () => {
  const C = B.COPY;
  assert.equal(C.button, 'Bring a game');
  assert.equal(C.title, 'Bring a game');
  assert.equal(C.line, 'Paste a game from Lichess, Chess.com or any chess app. Rani will review it and turn your blunders into puzzles.');
  assert.equal(C.open, 'Open a file'); assert.equal(C.read, 'Read game');
  assert.equal(C.which, 'Which game?'); assert.equal(C.side, 'Which side were you?');
  assert.equal(C.white, 'White'); assert.equal(C.black, 'Black'); assert.equal(C.cancel, 'Cancel');
  assert.equal(C.list, 'Games you brought'); assert.equal(C.noNames, 'Brought game');
  assert.equal(C.errRead, 'I could not read a game in that text.');
  assert.equal(C.errStart, 'I can only read games that start from the normal starting position.');
  assert.equal(B.reading(12, 40), 'Rani is reading your game. Move 12 of 40.');
  assert.equal(B.sideLabel('w', 'Asha'), 'White (Asha)'); assert.equal(B.sideLabel('b', 'Ravi'), 'Black (Ravi)');
  assert.equal(B.sideLabel('w', ''), 'White'); assert.equal(B.sideLabel('b', ''), 'Black');
  assert.equal(B.error('read'), C.errRead); assert.equal(B.error('start'), C.errStart);
  Object.keys(C).forEach((k) => assert.ok(!/[\u2013\u2014]/.test(C[k]), k));
});

test('BG-D6, D7: the limits', () => {
  assert.equal(B.MAX_BYTES, 2 * 1024 * 1024); assert.equal(B.MIN_PLIES, 4); assert.equal(B.MAX_PLIES, 600); assert.equal(B.PICK, 50); assert.equal(B.KEEP, 10);
  assert.equal(B.KEY, 'suresh-chess-coach.brought.v1');
});

test('BG-D4: the main line only: comments, side lines, marks, clocks, NAGs and the result are skipped', () => {
  const r = one(LICHESS);
  assert.deepEqual(r.game.sans, SCHOLAR);
  assert.equal(r.game.w, 'Asha'); assert.equal(r.game.b, 'Ravi'); assert.equal(r.game.res, '1-0');
  assert.equal(r.game.d, new Date(2026, 11, 12).getTime());
});

test('BG-D4: with and without move numbers, glued numbers, no tags, zeros for castling, long algebraic', () => {
  assert.deepEqual(sansOf('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#'), SCHOLAR);
  assert.deepEqual(sansOf('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#'), SCHOLAR);
  assert.deepEqual(sansOf('1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 4.Qxf7# 1-0'), SCHOLAR);
  assert.deepEqual(sansOf('1 e4 e5\n2 Bc4 Nc6\n3 Qh5 Nf6\n4 Qxf7#'), SCHOLAR);
  assert.deepEqual(sansOf('1. e4 1... e5 2. Bc4 2... Nc6 3. Qh5 3... Nf6 4. Qxf7'), SCHOLAR, 'the check mark is the app’s own');
  assert.deepEqual(sansOf('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. 0-0 Nf6 5. d3 0-0'), ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O', 'Nf6', 'd3', 'O-O']);
  assert.deepEqual(sansOf('e2e4 e7e5 g1f3 b8c6'), ['e4', 'e5', 'Nf3', 'Nc6']);
  assert.deepEqual(sansOf('1. e4 e5 +- 2. Nf3 !! Nc6 *'), ['e4', 'e5', 'Nf3', 'Nc6'], 'loose marks');
  assert.deepEqual(sansOf('\uFEFF[White "A"]\r\n[Black "B"]\r\n\r\n1. e4 e5 2. Nf3 Nc6 1/2-1/2\r\n'), ['e4', 'e5', 'Nf3', 'Nc6'], 'a file from Windows');
});

test('BG-D6: an unfinished game is read; the result and the date are the text’s, or none', () => {
  const r = one('[White "Asha"]\n[Black "?"]\n[Result "*"]\n[Date "2026.??.??"]\n\n1. e4 e5 2. Nf3 Nc6 *');
  assert.equal(r.game.res, ''); assert.equal(r.game.d, 0); assert.equal(r.game.w, 'Asha'); assert.equal(r.game.b, '');
  assert.equal(one('1. e4 e5 2. Nf3 Nc6 0-1').game.res, '0-1', 'no Result tag: the mark after the moves');
  assert.equal(one('[Result "1/2-1/2"]\n1. e4 e5 2. Nf3 Nc6').game.res, '1/2-1/2');
  assert.equal(one('[Date "2026.02.30"]\n1. e4 e5 2. Nf3 Nc6').game.d, 0, 'not a day');
  assert.equal(one('[UTCDate "2025.01.05"]\n1. e4 e5 2. Nf3 Nc6').game.d, new Date(2025, 0, 5).getTime());
});

test('BG-D6, D8: too short, too long, an illegal move, no game: "read"', () => {
  assert.equal(one('1. e4 e5 2. Nf3').err, 'read', '2 moves by each side at least');
  assert.equal(one('1. e4 e5 2. Nf3 Nc6').err, undefined);
  assert.equal(one(shuffle(600).join(' ')).err, undefined, '300 moves by each side is read');
  assert.equal(one(shuffle(601).join(' ')).err, 'read', 'one more is not');
  assert.equal(one(shuffle(5000).join(' ')).err, 'read');
  assert.equal(one('1. e4 e5 2. Ke3 Nc6').err, 'read', 'an illegal move');
  assert.equal(one('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# Kxf7').err, 'read', 'a move after mate');
  assert.equal(one('milk\neggs\n2 loaves of bread\ntea').err, 'read', 'a shopping list');
  for (const t of ['', '   \n\n', '{ only a comment }', '*', null, undefined, 42, {}]) assert.deepEqual(B.scan(t), { err: 'read' }, JSON.stringify(t));
});

test('BG-D7: more than 2 MB is not read; 2 MB is', () => {
  const game = '1. e4 e5 2. Nf3 Nc6 ';
  assert.equal(B.scan(game + '{' + 'x'.repeat(B.MAX_BYTES - game.length - 2) + '}').err, undefined);
  assert.deepEqual(B.scan(game + '{' + 'x'.repeat(B.MAX_BYTES - game.length - 1) + '}'), { err: 'read' });
  assert.deepEqual(B.scan(game + '{' + '\u0BA4'.repeat(B.MAX_BYTES / 3) + '}'), { err: 'read' }, 'bytes, not letters');
});

test('BG-D8: a set-up position or a chess variant: "start", whatever its moves', () => {
  const tags = (t) => t.map((x) => '[' + x[0] + ' "' + x[1] + '"]').join('\n') + '\n\n1. e4 e5 2. Nf3 Nc6 *';
  assert.equal(one(tags([['Variant', 'Chess960'], ['SetUp', '1'], ['FEN', 'bnrqkbnr/pppppppp/8/8/8/8/PPPPPPPP/BNRQKBNR w KQkq - 0 1']])).err, 'start');
  assert.equal(one(tags([['SetUp', '1'], ['FEN', '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1']])).err, 'start');
  assert.equal(one(tags([['FEN', '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1']])).err, 'start');
  assert.equal(one(tags([['Variant', 'Crazyhouse']])).err, 'start');
  assert.equal(one(tags([['Variant', 'From Position'], ['FEN', 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2']])).err, 'start');
  assert.equal(one('[Variant "Chess960"]\n\n1. zz').err, 'start', 'said before anything about the moves');
  assert.equal(one(tags([['Variant', 'Standard']])).err, undefined);
  assert.equal(one(tags([['Variant', 'standard'], ['SetUp', '1'], ['FEN', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1']])).err, undefined, 'the normal starting position, written out');
});

test('BG-D5: many games: one row each, the first 50; with tags or split by the result mark', () => {
  const g = (i) => '[White "W' + i + '"]\n[Black "B' + i + '"]\n[Result "0-1"]\n[Date "2026.12.' + String(1 + (i % 28)).padStart(2, '0') + '"]\n\n1. e4 e5 2. Nf3 Nc6 0-1\n\n';
  const three = B.scan(g(1) + g(2) + g(3));
  assert.equal(three.games.length, 3);
  assert.deepEqual(three.games.map((x) => B.pickRow(x)), [{ names: 'W1 vs B1', res: '0-1', d: new Date(2026, 11, 2).getTime() }, { names: 'W2 vs B2', res: '0-1', d: new Date(2026, 11, 3).getTime() }, { names: 'W3 vs B3', res: '0-1', d: new Date(2026, 11, 4).getTime() }]);
  assert.deepEqual(B.read(three.games[1], Chess).game, { w: 'W2', b: 'B2', res: '0-1', d: new Date(2026, 11, 3).getTime(), sans: ['e4', 'e5', 'Nf3', 'Nc6'] });
  let many = ''; for (let i = 0; i < 120; i++) many += g(i);
  const s = B.scan(many); assert.equal(s.games.length, 50); assert.equal(B.pickRow(s.games[49]).names, 'W49 vs B49');
  const bare = B.scan('1. e4 e5 2. Nf3 Nc6 1-0 1. d4 d5 2. c4 e6 1/2-1/2\n1. c4 c5 2. Nc3 Nc6 *');
  assert.equal(bare.games.length, 3); assert.deepEqual(B.read(bare.games[1], Chess).game.sans, ['d4', 'd5', 'c4', 'e6']);
  assert.deepEqual(B.pickRow(bare.games[0]), { names: 'Brought game', res: '1-0', d: 0 });
  assert.deepEqual(B.pickRow(bare.games[2]), { names: 'Brought game', res: '', d: 0 });
  const mixed = B.scan(g(1) + '[Variant "Chess960"]\n[FEN "bnrqkbnr/pppppppp/8/8/8/8/PPPPPPPP/BNRQKBNR w KQkq - 0 1"]\n\n1. e4 e5 *\n\n' + '[White "X"]\n\n1. e4 Ke7 *');
  assert.equal(mixed.games.length, 3); assert.equal(B.read(mixed.games[0], Chess).err, undefined); assert.equal(B.read(mixed.games[1], Chess).err, 'start'); assert.equal(B.read(mixed.games[2], Chess).err, 'read');
});

test('names are plain short text: a question mark or nothing is no name', () => {
  const r = one('[White "  Asha   Rao\t"]\n[Black "' + 'x'.repeat(90) + '"]\n\n1. e4 e5 2. Nf3 Nc6');
  assert.equal(r.game.w, 'Asha Rao'); assert.equal(r.game.b.length, B.NAME_MAX);
  assert.equal(one('[White "?"]\n[Black ""]\n1. e4 e5 2. Nf3 Nc6').game.w, '');
  assert.equal(one('[White "A \\"Ace\\" B"]\n1. e4 e5 2. Nf3 Nc6').game.w, 'A "Ace" B');
});

test('BG-D18: the row: the date, the names, the side, the moves and the result from the player’s side', () => {
  const sans = shuffle(80);
  const e = ent(sans, 'w', { w: 'Asha', b: 'Ravi', res: '0-1', d: new Date(2026, 11, 12).getTime() });
  assert.equal(B.line(e, '12 Dec'), '12 Dec · Asha vs Ravi · White · 40 moves · Lost');
  assert.equal(e.d, new Date(2026, 11, 12).getTime()); assert.equal(e.t, NOW); assert.equal(e.res, 'L');
  assert.equal(B.line(ent(sans, 'b', { w: 'Asha', b: 'Ravi', res: '0-1' }), '23 Dec'), '23 Dec · Asha vs Ravi · Black · 40 moves · Won');
  assert.equal(B.line(ent(sans, 'b', { w: 'Asha', b: 'Ravi', res: '1/2-1/2' }), '23 Dec'), '23 Dec · Asha vs Ravi · Black · 40 moves · Draw');
  assert.equal(B.line(ent(sans.slice(0, 79), 'w', { w: 'Asha', b: 'Ravi', res: '' }), '23 Dec'), '23 Dec · Asha vs Ravi · White · 40 moves', 'no result in the text: none in the row');
  assert.equal(B.line(ent(sans.slice(0, 5), 'w', { res: '1-0' }), '23 Dec'), '23 Dec · Brought game · White · 3 moves · Won');
  assert.equal(ent(sans, 'w', { d: 0 }).d, NOW, 'no date in the text: the day it was brought');
  assert.ok(!/[\u2013\u2014]/.test(B.line(e, '12 Dec')));
});

test('BG-D17: the list holds 10, newest first; the 11th pushes the oldest out', () => {
  let list = [];
  for (let i = 0; i < 11; i++) list = B.add(list, ent(shuffle(4 + i), 'w', { w: 'G' + i, b: 'x' }, NOW + i));
  assert.equal(list.length, 10);
  assert.deepEqual(list.map((e) => e.w), ['G10', 'G9', 'G8', 'G7', 'G6', 'G5', 'G4', 'G3', 'G2', 'G1']);
});

test('BG-D16: the same moves with the same side take the earlier copy’s place; the other side is another game', () => {
  const a = ent(shuffle(8), 'w', { w: 'Asha', b: 'Ravi' }, NOW), b = ent(shuffle(12), 'w', {}, NOW + 1), again = ent(shuffle(8), 'w', { w: 'Asha', b: 'Ravi' }, NOW + 2), black = ent(shuffle(8), 'b', {}, NOW + 3);
  let list = B.add(B.add([], a), b);
  list = B.add(list, again);
  assert.deepEqual(list.map((e) => e.id), [again.id, b.id]); assert.notEqual(again.id, a.id);
  list = B.add(list, black);
  assert.deepEqual(list.map((e) => e.id), [black.id, again.id, b.id]);
});

test('BG-D19: the saved list is checked when it is read: a broken value is an empty list, a broken game is left out', () => {
  for (const x of [null, undefined, 'x', 7, {}, { 0: 1 }, [null], [[]], ['x']]) assert.deepEqual(B.norm(x, Chess), [], JSON.stringify(x));
  const good = ent(SCHOLAR, 'w', { w: 'Asha', b: 'Ravi', res: '1-0', d: new Date(2026, 11, 12).getTime() }, NOW), old = ent(shuffle(8), 'b', {}, NOW - 5000);
  const back = B.norm(JSON.parse(JSON.stringify([old, good])), Chess);
  assert.deepEqual(back, [good, old], 'as saved, newest first');
  const bad = (o) => Object.assign(JSON.parse(JSON.stringify(good)), o);
  assert.deepEqual(B.norm([bad({ sans: ['e4', 'e5', 'Ke3', 'Nc6'] })], Chess), [], 'moves that cannot be played');
  assert.deepEqual(B.norm([bad({ sans: ['e4', 'e5'] })], Chess), []);
  assert.deepEqual(B.norm([bad({ sans: 'e4 e5 Nf3 Nc6' })], Chess), []);
  assert.deepEqual(B.norm([bad({ sans: shuffle(601) })], Chess), []);
  assert.deepEqual(B.norm([bad({ user: 'x' })], Chess), []);
  assert.deepEqual(B.norm([bad({ id: '<b>' })], Chess), []);
  assert.deepEqual(B.norm([bad({ t: 'soon' })], Chess), []);
  assert.deepEqual(B.norm([good, JSON.parse(JSON.stringify(good))], Chess), [good], 'never twice');
  const odd = B.norm([bad({ w: 5, b: '  Ravi  ', res: 'X', d: -1, ann: { 0: 'blund', 1: 'blund', 2: 'nope', 99: 'best' }, notes: { 0: { side: 'u', cls: 'blund', text: 'T', best: { from: 'd2', to: 'd4', san: 'd4' } }, 1: { side: 'u', cls: 'best' }, 2: 'x', 3: { side: 'e', why: 'no' }, 5: { side: 'e', why: [{ c: 'threat', h: 'H' }, { h: 7 }], ev: 3 } } })], Chess)[0];
  assert.equal(odd.w, ''); assert.equal(odd.b, 'Ravi'); assert.equal(odd.res, ''); assert.equal(odd.d, odd.t);
  assert.deepEqual(odd.ann, { 0: 'blund' }, 'only the player’s own moves, only real grades');
  assert.deepEqual(Object.keys(odd.notes), ['0', '5']); assert.deepEqual(odd.notes[5].why, [{ c: 'threat', h: 'H' }]);
  assert.deepEqual(odd.notes[0].best, { from: 'd2', to: 'd4', san: 'd4' });
  let many = []; for (let i = 0; i < 14; i++) many.push(ent(shuffle(4 + i), 'w', {}, NOW + i));
  assert.equal(B.norm(many, Chess).length, 10);
});

test('a list too large for the phone’s storage gives up the oldest games’ notes first (they are graded again when opened)', () => {
  const a = ent(shuffle(8), 'w', {}, NOW), b = ent(shuffle(12), 'w', {}, NOW + 1);
  const l1 = B.lean([b, a]);
  assert.deepEqual(Object.keys(l1[1].notes), []); assert.equal(Object.keys(l1[0].notes).length, 12); assert.deepEqual(l1[1].ann, a.ann, 'the grades stay');
  assert.equal(Object.keys(a.notes).length, 8, 'the list in memory is not touched');
  const l2 = B.lean(l1); assert.deepEqual(Object.keys(l2[0].notes), []);
  assert.equal(B.lean(l2), null, 'nothing more to give up');
});

test('BG-D19, D20: the list is not in the profile, nor in what goes to the cloud', () => {
  const p = P.blank();
  assert.ok(!('brought' in p) && !('bring' in p));
  const app = read('www/js/app.js');
  assert.ok(app.includes("lsSet(BGKEY") || app.includes('localStorage.setItem(BGKEY'), 'its own key');
  assert.ok(!/push\([^)]*bgList/.test(app), 'never pushed');
  assert.ok(!/prof\.(brought|bring|bg)\b/.test(app), 'never in prof');
  assert.ok(!/snapshot\(\)[^\n]*bgList/.test(app));
});

test('BG-D23, D1: bring.js has no network and no storage code of its own; the page loads it before the app', () => {
  const src = read('www/js/bring.js');
  for (const w of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'importScripts', 'localStorage', 'document.', 'http://', 'https://']) assert.ok(!src.includes(w), w);
  const html = read('www/index.html');
  assert.ok(html.indexOf('js/bring.js') > html.indexOf('vendor/chess.js') && html.indexOf('js/bring.js') < html.indexOf('js/app.js'));
  assert.ok(/<input[^>]+type="file"[^>]+accept="\.pgn,\.txt,text\/plain,application\/x-chess-pgn"/.test(read('www/js/app.js') + html), 'a plain file input');
});

test('BG-D12, D20: in app.js a brought game’s review never counts as a reviewed game, and its other side is never "the engine"', () => {
  const app = read('www/js/app.js');
  assert.ok(/!rv\.bg[^\n]*prof\.reviewed/.test(app), 'the review lesson’s count');
  assert.ok(/rv\.fr \|\| rv\.bg|st\.rv\.fr \|\| st\.rv\.bg/.test(app), 'the friend review’s words');
});

test('no em dash in bring.js', () => { assert.ok(!/[\u2013\u2014]/.test(read('src/js/bring.js').replace(/\/\*[\s\S]*?\*\//g, ''))); });

test('review round 1: words around a game are not a game of their own; a game with tags and no moves is no row', () => {
  const game = '[White "A"]\n[Black "B"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0\n';
  for (const t of [game + '\nthanks', 'foo bar\n' + game, game + '\nsee https://example.org/x\n', game + '\n[Event "empty"]\n[White "C"]\n']) {
    const s = B.scan(t); assert.equal(s.err, undefined, t); assert.equal(s.games.length, 1, JSON.stringify(t)); assert.equal(B.read(s.games[0], Chess).game.sans.length, 6);
  }
  assert.deepEqual(B.scan('thanks'), { err: 'read' });
  // a short game with tags stays a row, so a set-up game still gets its own error line (BG-D8)
  assert.equal(B.scan(game + '[Variant "Chess960"]\n\n1. e4 e5 *').games.length, 2);
});
