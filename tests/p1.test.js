// Unit tests for slice P1, the bigger puzzle bank (docs/specs/puzzle-bank.product.md, P1-D1 to P1-D11).
// Run: node --test tests/p1.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const { Chess } = require('../www/vendor/chess.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
global.window = global.window || {};
eval(read('src/js/puzzles.js'));
const BANK = global.window.PUZZLE_BANK;
const OLD = 353, OLD_SHA = '077337abe7d584ab2678fc802973dd84ed670cba65ce4f617dd297fd11526036'; // the bank on main 5079daa
const NEW = BANK.slice(OLD);
const THEMES = ['hanging', 'mateIn1', 'mateIn2', 'mateIn3', 'backRank', 'fork', 'pin', 'skewer', 'discovered', 'discoveredCheck', 'sacrifice', 'promotion', 'advantage'];
const has = (p, t) => p.t.split(',').indexOf(t) > -1;
const uci = (g, u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });

test('AC1 (P1-D1, P1-D3): 3,300 or more puzzles; the first 353 are unchanged', () => {
  assert.ok(BANK.length >= 3300, 'bank holds ' + BANK.length);
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(BANK.slice(0, OLD))).digest('hex'), OLD_SHA);
});

test('AC2: ids are unique, new ids never look like an old one, no position twice', () => {
  const ids = new Set(), fens = new Set();
  BANK.forEach((p, i) => {
    assert.ok(p.i != null, 'puzzle ' + i + ' has an id');
    const id = 'm' + p.i; assert.ok(!ids.has(id), 'id twice: ' + id); ids.add(id);
    const k = p.f.split(' ').slice(0, 4).join(' '); assert.ok(!fens.has(k), 'position twice: ' + p.f); fens.add(k);
  });
  NEW.forEach((p) => assert.match(String(p.i), /^L[0-9A-Za-z]{5}$/, 'a new id is L plus the Lichess id: ' + p.i));
});

test('AC3, AC4 (P1-D7, P1-D10): every new puzzle replays; mates end in checkmate', () => {
  for (const p of NEW) {
    assert.ok(p.p && p.l, p.i + ' carries the earlier position and the last move');
    assert.equal(p.b, undefined, 'P1-D8: no "should have played" move');
    const g0 = new Chess(p.p); assert.ok(uci(g0, p.l), p.i + ': the last move is legal');
    assert.equal(g0.fen(), p.f, p.i + ': earlier position plus last move gives the puzzle position');
    const sol = p.s.split(' '), g = new Chess(p.f);
    assert.ok(sol.length % 2 === 1 && sol.length <= 5, p.i + ': the player moves first and last, at most three times');
    for (const m of sol) assert.ok(uci(g, m), p.i + ': ' + m + ' is legal');
    const n = (sol.length + 1) / 2;
    ['mateIn1', 'mateIn2', 'mateIn3'].forEach((t, k) => { if (has(p, t)) { assert.equal(n, k + 1, p.i + ' ' + t); assert.ok(g.in_checkmate(), p.i + ' ends in mate'); } });
    if (has(p, 'backRank')) assert.ok(g.in_checkmate(), p.i + ': back-rank mate ends in mate');
  }
});

test('AC5 (P1-D4, P1-D5): the app\'s own themes only; ratings 400 to 2200', () => {
  for (const p of NEW) {
    const ts = p.t.split(','); assert.ok(ts.length && ts.every((t) => THEMES.indexOf(t) > -1), p.i + ' themes ' + p.t);
    assert.ok(Number.isInteger(p.r) && p.r >= 400 && p.r < 2200, p.i + ' rating ' + p.r);
  }
});

test('AC6 (P1-D6): every theme, every lesson and every rating step is well stocked', () => {
  const n = (f) => BANK.filter(f).length;
  ['hanging', 'mateIn1', 'mateIn2', 'mateIn3', 'backRank', 'fork', 'pin', 'skewer', 'discovered', 'sacrifice', 'promotion', 'advantage']
    .forEach((t) => assert.ok(n((p) => has(p, t)) >= 150, t + ': ' + n((p) => has(p, t))));
  for (let lo = 600; lo < 2000; lo += 200) assert.ok(n((p) => p.r >= lo && p.r < lo + 200) >= 200, lo + ': ' + n((p) => p.r >= lo && p.r < lo + 200));
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(read('src/js/course.js'), ctx);
  const units = vm.runInContext('COURSE', ctx).UNITS.filter((u) => u.practice && u.practice.type === 'puzzles');
  assert.ok(units.length >= 10);
  for (const u of units) {
    const q = u.practice, k = n((p) => p.r >= (q.min || 0) && p.r <= (q.max || 9999) && q.themes.some((t) => has(p, t)));
    assert.ok(k >= 40, u.id + ' practice finds ' + k);
  }
});

test('AC7: the puzzle file is under 800 KB and www has the same file', () => {
  assert.ok(fs.statSync(path.join(__dirname, '../src/js/puzzles.js')).size < 800 * 1024);
  assert.equal(read('www/js/puzzles.js'), read('src/js/puzzles.js'));
});

test('AC9 (P1-D11): the credit line and the README name the source and the licence', () => {
  const line = 'Puzzles mined from engine games and verified by Stockfish, and from the Lichess puzzle database (CC0).';
  assert.ok(read('src/body.html').includes(line)); assert.ok(read('www/index.html').includes(line));
  assert.match(read('README.md'), /Lichess puzzle database[^\n]*CC0[^\n]*database\.lichess\.org/);
  assert.ok(read('scripts/puzzle-bank.js').includes('database.lichess.org'));
});

// ---------- fix round 1 (independent review) ----------
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const balance = (g, me) => { let s = 0; g.board().forEach((row) => row.forEach((q) => { if (q) s += (q.color === me ? 1 : -1) * VAL[q.type]; })); return s; };

test('P1-D12: no puzzle asks the player for a knight, bishop or rook promotion (the app always makes a queen)', () => {
  for (const p of BANK) p.s.split(' ').forEach((m, k) => { if (k % 2 === 0) assert.ok(!m[4] || m[4] === 'q', p.i + ' ' + m); });
});

test('P1-D13: a new "Free pieces" puzzle rated 1050 or less is one move long', () => {
  const easy = NEW.filter((p) => has(p, 'hanging') && p.r <= 1050);
  const pool = BANK.filter((p) => has(p, 'hanging') && p.r <= 1050); // the Beginners' practice pool (course.js: hanging, up to 1050)
  assert.ok(easy.length >= 20 && pool.length >= 100, 'easy free-piece puzzles: ' + easy.length + ' new, ' + pool.length + ' in all');
  for (const p of pool) assert.equal(p.s.split(' ').length, 1, p.i);
  for (const p of easy) assert.equal(p.s.split(' ').length, 1, p.i);
});

test('P1-D14: a new "Win material" puzzle ends in mate or with the player ahead of where they stood', () => {
  for (const p of NEW.filter((q) => has(q, 'advantage'))) {
    const g = new Chess(p.f), me = g.turn(), before = balance(new Chess(p.p), me);
    p.s.split(' ').forEach((m) => uci(g, m));
    assert.ok(g.in_checkmate() || balance(g, me) > before, p.i);
  }
});

test('P1-D15: the level check deals only from the first 353 puzzles, exactly as before', () => {
  const Placement = require('../www/js/placement.js');
  for (const kind of ['knows', 'often', 'club']) for (let k = 0; k < 40; k++) {
    const got = Placement.pick(BANK, kind, 'seed-' + k + ':1').map((p) => p.id);
    assert.ok(got.length && got.every((id) => /^m\d+$/.test(id)), kind + ' ' + got);
    assert.deepEqual(got, Placement.pick(BANK.slice(0, OLD), kind, 'seed-' + k + ':1').map((p) => p.id));
  }
});

test('AC8: a solved new puzzle survives a save, a load and a merge with the cloud copy', () => {
  const P = require('../www/js/profile.js');
  const id = 'm' + NEW[0].i, rec = { n: 2, ok: 1, box: 1, due: 123 };
  const a = P.migrate({ v: P.V, puz: { [id]: rec, m5: { n: 1, ok: 1, box: 2, due: 0 } }, rating: 900, t: 5 });
  assert.deepEqual(a.puz[id], rec);
  const m = P.merge(a, P.migrate({ v: P.V, puz: { m7: { n: 1, ok: 0, box: 0, due: 9 } }, rating: 900, t: 4 }));
  assert.deepEqual(m.puz[id], rec); assert.ok(m.puz.m5 && m.puz.m7);
});
