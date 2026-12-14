// Unit tests for slice PS1, Puzzle sprint (docs/specs/puzzle-sprint.product.md): www/js/sprint.js (the climb PS-D13, the
// clock PS-D1 and PS-D25, the score and the best PS-D19, the wording PS-D12), the profile's field (migrate, merge PS-D20),
// and what the app's own code must not do in a run (no engine call, no Resume entry).
// Run: node --test tests/ps1.test.js   (after sh scripts/build.sh)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const S = require('../www/js/sprint.js');
const P = require('../www/js/profile.js');

// The real bank, in the shape the app gives it (app.js "puzzle bank")
const BANK = (() => { const w = {}; new Function('window', read('www/js/puzzles.js'))(w); return w.PUZZLE_BANK.map((p, i) => ({ id: 'm' + (p.i != null ? p.i : i), fen: p.f, sol: p.s.split(' '), themes: p.t.split(','), rating: p.r, pre: p.p || null, last: p.l || null })); })();
// A seeded random number, so every test deals the same run
const rng = (seed) => { let a = (seed * 0x9E3779B9) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }; // mulberry32
const run = (list, n, seed, used) => { const r = rng(seed), out = []; used = Object.assign({}, used); for (let i = 0; i < n; i++) { const p = S.pick(list, i, used, r); if (!p) break; used[p.id] = 1; out.push(p); } return out; };

test('PS-D12: the wording table, letter for letter', () => {
  assert.equal(S.COPY.title, 'Puzzle sprint');
  assert.equal(S.COPY.text, 'Solve as many as you can in 3 minutes. Three misses end the run.');
  assert.equal(S.COPY.start, 'Start sprint');
  assert.equal(S.best(14), 'Best: 14');
  assert.equal(S.line(161000, 6, 1), '2:41 · Solved 6 · Misses 1 of 3');
  assert.deepEqual(S.COPY.first, { time: 'Time is up.', misses: 'Three misses.', left: 'Run ended.' });
  assert.equal(S.score(12, 12, true), 'You solved 12. New best!');
  assert.equal(S.score(12, 14, false), 'You solved 12. Your best is 14.');
  assert.deepEqual([S.COPY.again, S.COPY.review, S.COPY.home], ['Sprint again', 'Review missed', 'Home']);
  assert.equal(S.score(0, null, false), 'You solved 0.', 'PS-D19: no best yet'); assert.equal(S.score(0, 0, false), 'You solved 0.'); assert.equal(S.score(0, 14, false), 'You solved 0. Your best is 14.');
  const all = JSON.stringify(S.COPY) + S.best(1) + S.line(1, 1, 1) + S.score(1, 1, true) + S.score(1, 2, false) + S.score(0, null, false);
  assert.ok(!/[—–]/.test(all), 'no em dash');
  assert.ok(!/rating|rated/i.test(all), 'a Beginner sees the same words: none names the rating');
});

test('PS-D1: the clock reads 3:00 at the start, counts down in whole seconds and never goes under 0:00', () => {
  assert.equal(S.LIMIT, 180000); assert.equal(S.MISSES, 3);
  assert.equal(S.time(180000), '3:00'); assert.equal(S.time(179999), '3:00'); assert.equal(S.time(179000), '2:59');
  assert.equal(S.time(161000), '2:41'); assert.equal(S.time(60000), '1:00'); assert.equal(S.time(9001), '0:10'); assert.equal(S.time(1), '0:01');
  assert.equal(S.time(0), '0:00'); assert.equal(S.time(-500), '0:00'); assert.equal(S.time(NaN), '0:00');
});

test('PS-D25: the clock runs on real elapsed time, stands still while stopped, and ends at 0', () => {
  const c = S.clock();
  assert.equal(S.left(c, 1000), 180000, 'not started: full time');
  S.run(c, 1000); assert.equal(S.left(c, 1000), 180000); assert.equal(S.left(c, 20000), 161000);
  S.run(c, 30000); assert.equal(S.left(c, 31000), 150000, 'run twice changes nothing');
  S.stop(c, 31000); assert.equal(S.left(c, 31000), 150000); assert.equal(S.left(c, 99000), 150000, 'PS-D10: stopped during the miss display');
  S.stop(c, 99000); assert.equal(S.left(c, 99000), 150000, 'stop twice changes nothing');
  S.run(c, 100000); assert.equal(S.left(c, 101000), 149000);
  assert.equal(S.left(c, 100000 + 150000), 0); assert.equal(S.left(c, 999999999), 0, 'never under 0');
  assert.equal(S.over(c, 100000 + 149999), false); assert.equal(S.over(c, 100000 + 150000), true);
  const d = S.clock(); S.run(d, 5000); assert.equal(S.left(d, 4000), 180000, 'a clock that goes back gives no time');
});

test('PS-D13: from the fourth puzzle the aim is near 680 and rises about 60 a puzzle, up to the top of the bank', () => {
  assert.equal(S.OPEN, 3); assert.equal(S.EASY, 700); assert.equal(S.aim(3, 2197), 680); assert.equal(S.aim(4, 2197), 740);
  assert.equal(S.aim(0, 2197), 500); assert.equal(S.aim(1, 2197), 560); assert.equal(S.aim(10, 2197), 1100);
  assert.equal(S.aim(28, 2197), 2180); assert.equal(S.aim(29, 2197), 2197); assert.equal(S.aim(500, 2197), 2197);
});

test('PS-D13, scenario 16: the first puzzle of any run is easy (rated under 700) and later ones are rated higher', () => {
  assert.equal(BANK.length, 3483);
  for (let seed = 1; seed <= 40; seed++) {
    const r = run(BANK, 30, seed);
    assert.equal(r.length, 30);
    assert.ok(r[0].rating < 700 && r[1].rating < 700 && r[2].rating < 700, 'seed ' + seed + ': ' + r.slice(0, 3).map((p) => p.rating));
    r.forEach((p, i) => { if (i >= 3) assert.ok(Math.abs(p.rating - S.aim(i, 2197)) <= 2 * S.STEP, 'seed ' + seed + ' puzzle ' + i + ': ' + p.rating + ' is near ' + S.aim(i, 2197)); });
    for (let i = 8; i < 30; i++) assert.ok(r[i].rating > r[i - 5].rating, 'seed ' + seed + ': puzzle ' + i + ' is rated higher than puzzle ' + (i - 5));
    assert.ok(r[29].rating > 1900);
  }
});

test('PS-D13 (owner, 2026-12-14): puzzles 1 to 3 are drawn at random from every usable bank puzzle rated under 700', () => {
  const easy = BANK.filter((p) => p.rating < 700); assert.ok(easy.length > 100, 'the bank has ' + easy.length + ' under 700');
  // the pick is the random number's place in the whole easy list, for each of the first three (the ones already used left out)
  [0, 0.25, 0.5, 0.999].forEach((x) => { assert.equal(S.pick(BANK, 0, {}, () => x).id, easy[Math.floor(x * easy.length)].id); });
  const u = {}; u[easy[0].id] = 1; const rest = easy.slice(1);
  assert.equal(S.pick(BANK, 2, u, () => 0).id, rest[0].id); assert.equal(S.pick(BANK, 2, u, () => 0.999).id, rest[rest.length - 1].id);
  // so openers come from the whole range under 700, not only near 500
  const seen = []; for (let s = 1; s <= 200; s++) run(BANK, 3, s).forEach((p) => seen.push(p.rating));
  assert.ok(seen.every((x) => x < 700)); assert.ok(Math.min(...seen) < 480 && Math.max(...seen) > 660, 'the whole range: ' + Math.min(...seen) + ' to ' + Math.max(...seen));
  // the fourth is the climb's: near 680
  for (let s = 1; s <= 40; s++) { const p = run(BANK, 4, s)[3]; assert.ok(Math.abs(p.rating - 680) <= S.STEP, 'the fourth is near 680: ' + p.rating); }
  // no easy puzzle left: the climb's rule
  const hard = BANK.filter((p) => p.rating >= 700); assert.ok(Math.abs(S.pick(hard, 0, {}, () => 0.5).rating - 700) <= S.STEP);
});

test('PS-D13: the pick is random near the aim: two runs differ, and the same random numbers give the same run', () => {
  const a = run(BANK, 20, 7), b = run(BANK, 20, 8), c = run(BANK, 20, 7);
  assert.deepEqual(a.map((p) => p.id), c.map((p) => p.id));
  assert.notDeepEqual(a.map((p) => p.id), b.map((p) => p.id));
  const firsts = {}; for (let s = 1; s <= 60; s++) firsts[run(BANK, 1, s)[0].id] = 1;
  assert.ok(Object.keys(firsts).length >= 5, 'the first puzzle is not always the same one');
});

test('PS-D13: no puzzle comes twice in one run, also in a very long one', () => {
  const r = run(BANK, 400, 3), ids = {};
  assert.equal(r.length, 400);
  r.forEach((p) => { assert.ok(!ids[p.id], p.id + ' came twice'); ids[p.id] = 1; });
  assert.ok(r.slice(40).every((p) => p.rating > 1500), 'at the top of the climb it stays with the hardest ones left');
});

test('PS-D13: a puzzle that is left out (today’s unsolved daily puzzle) is never dealt', () => {
  const first = {}; for (let s = 1; s <= 80; s++) first[run(BANK, 1, s)[0].id] = 1;
  const skip = Object.keys(first)[0], u = {}; u[skip] = 1;
  for (let s = 1; s <= 80; s++) assert.ok(run(BANK, 30, s, u).every((p) => p.id !== skip));
});

test('The run uses bank puzzles only: no hand-made course puzzle, none that needs the engine or a promotion to another piece', () => {
  const mk = (id, rating, o) => Object.assign({ id, fen: 'x', sol: ['e2e4'], themes: [], rating }, o);
  const list = [mk('hand1', 500, { hand: true }), mk('star', 500, { sol: ['e2e4', '*', 'e4e5'] }), mk('under', 500, { sol: ['e7e8n'] }), mk('nosol', 500, { sol: [] }), mk('mine', 500, { mist: true }), mk('ok1', 900), mk('q', 1200, { sol: ['e7e8q'] })];
  assert.equal(S.usable(list[0]), false); assert.equal(S.usable(list[1]), false); assert.equal(S.usable(list[2]), false); assert.equal(S.usable(list[3]), false); assert.equal(S.usable(list[4]), false);
  assert.equal(S.usable(list[5]), true); assert.equal(S.usable(list[6]), true);
  const r = rng(1), used = {};
  const a = S.pick(list, 0, used, r); assert.equal(a.id, 'ok1', 'nothing near the aim: the nearest one that can be used'); used[a.id] = 1;
  const b = S.pick(list, 1, used, r); assert.equal(b.id, 'q'); used[b.id] = 1;
  assert.equal(S.pick(list, 2, used, r), null, 'nothing left: no puzzle');
  assert.equal(S.pick([], 0, {}, r), null); assert.equal(S.pick(null, 0, null, r), null);
  assert.ok(BANK.every(S.usable), 'every bank puzzle can be in a run');
});

test('PS-D19: New best only when the score beats the saved best and is above 0', () => {
  assert.deepEqual(S.result(null, 12), { best: 12, isNew: true }, 'the first run with a score above 0');
  assert.deepEqual(S.result(null, 0), { best: null, isNew: false }, 'PS-D19: a run with nothing solved and no best: still no best');
  assert.deepEqual(S.result(0, 0), { best: null, isNew: false }, 'a saved 0 (the earlier build) reads as no best');
  assert.deepEqual(S.result(14, 0), { best: 14, isNew: false });
  assert.deepEqual(S.result(0, 1), { best: 1, isNew: true });
  assert.deepEqual(S.result(14, 12), { best: 14, isNew: false }, 'scenario 7');
  assert.deepEqual(S.result(14, 14), { best: 14, isNew: false }, 'an equal score is not a new best');
  assert.deepEqual(S.result(14, 15), { best: 15, isNew: true });
  assert.deepEqual(S.result('junk', 3), { best: 3, isNew: true });
});

test('PS-D20, D21: the saved best: none until a run solved at least 1, a whole number from 1, the higher of two copies', () => {
  assert.equal(S.normBest(undefined), null); assert.equal(S.normBest(null), null); assert.equal(S.normBest('x'), null); assert.equal(S.normBest(-1), null); assert.equal(S.normBest(NaN), null);
  assert.equal(S.normBest({}), null); assert.equal(S.normBest([]), null); assert.equal(S.normBest(true), null); assert.equal(S.normBest(Infinity), null); assert.equal(S.normBest(''), null);
  assert.equal(S.normBest(0), null, 'PS-D21: a 0 is no best'); assert.equal(S.normBest(0.9), null); assert.equal(S.normBest(1), 1); assert.equal(S.normBest(14), 14); assert.equal(S.normBest(14.9), 14); assert.equal(S.normBest('7'), 7);
  assert.equal(S.mergeBest(null, null), null); assert.equal(S.mergeBest(null, 0), null); assert.equal(S.mergeBest(0, null), null); assert.equal(S.mergeBest(0, 3), 3);
  assert.equal(S.mergeBest(12, 14), 14); assert.equal(S.mergeBest(14, 12), 14); assert.equal(S.mergeBest('junk', 3), 3);
});

test('Criterion 7: the profile keeps the best. A profile without the field reads as no run yet', () => {
  assert.equal(P.blank().sprintBest, null);
  const old = { v: 5, level: 'club', rating: 1300, rn: 4, games: [], puz: {}, course: {}, days: {}, reviewed: [], t: 5 };
  assert.equal(P.migrate(old).sprintBest, null, 'a save from before the sprint');
  assert.equal(P.migrate(Object.assign({}, old, { sprintBest: 14 })).sprintBest, 14);
  assert.equal(P.migrate(Object.assign({}, old, { sprintBest: 0 })).sprintBest, null, 'PS-D21: a 0 from the earlier build reads as no best');
  assert.equal(P.migrate(Object.assign({}, old, { sprintBest: 'junk' })).sprintBest, null, 'a broken value reads as none');
  assert.equal(P.migrate(Object.assign({}, old, { v: 3, sprintBest: 2 })).sprintBest, 2);
  assert.equal(P.V, 5, 'no new profile version: the field is optional');
});

test('Criterion 7, PS-D20: when two saves meet, the higher best wins, whichever is newer', () => {
  const base = { v: 5, level: 'club', rating: 1300, rn: 4, games: [], puz: {}, course: {}, days: {}, reviewed: [] };
  const m = (a, at, b, bt) => P.merge(Object.assign({}, base, { t: at }, a), Object.assign({}, base, { t: bt }, b)).sprintBest;
  assert.equal(m({ sprintBest: 14 }, 10, { sprintBest: 12 }, 99), 14, 'the cloud is newer and lower');
  assert.equal(m({ sprintBest: 12 }, 99, { sprintBest: 14 }, 10), 14, 'the cloud is older and higher');
  assert.equal(m({}, 10, { sprintBest: 9 }, 5), 9, 'this phone never ran one');
  assert.equal(m({ sprintBest: 9 }, 10, {}, 50), 9, 'the cloud copy is from before the sprint');
  assert.equal(m({ sprintBest: 0 }, 10, {}, 50), null, 'a 0 is no best'); assert.equal(m({ sprintBest: 0 }, 10, { sprintBest: 4 }, 5), 4);
  assert.equal(m({}, 10, {}, 50), null);
  assert.equal(P.merge(Object.assign({}, base, { sprintBest: 5 }), null).sprintBest, 5);
  const a = Object.assign({}, base, { t: 1, sprintBest: 3, rating: 1100, rn: 9 }), b = Object.assign({}, base, { t: 2, sprintBest: 8, rating: 1500, rn: 2 });
  const o = P.merge(a, b); assert.equal(o.sprintBest, 8); assert.equal(o.rating, 1100, 'the best does not travel with the rating'); assert.equal(a.sprintBest, 3, 'inputs are not changed');
});

test('The build loads sprint.js before the profile and the app, and www matches src', () => {
  const b = read('scripts/build.sh'), order = / for f in ([a-z0-9 ]+); do/.exec(b)[1].split(' ');
  assert.ok(order.indexOf('sprint') > -1 && order.indexOf('sprint') < order.indexOf('profile') && order.indexOf('sprint') < order.indexOf('app'));
  assert.equal(read('www/js/sprint.js'), read('src/js/sprint.js'));
  assert.ok(read('www/index.html').indexOf('<script src="js/sprint.js"></script>') > -1);
});

test('Criteria 4 and 14: a run never asks the engine, the network or another service; the sprint is never a Resume entry', () => {
  const sp = read('src/js/sprint.js'), app = read('src/js/app.js');
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|import\(|Brain\.|navigator\.sendBeacon/.test(sp), 'sprint.js is pure');
  const from = app.indexOf('/* ---------- PS1: PUZZLE SPRINT'), to = app.indexOf('/* ---------- PS1 END ----------');
  assert.ok(from > -1 && to > from, 'the sprint glue is one marked block in app.js');
  const glue = app.slice(from, to);
  assert.ok(!/Brain\.|fetch\(|XMLHttpRequest/.test(glue), 'no engine call and no request in a run');
  assert.ok(!/prof\.rating\s*[-+*]?=|prof\.rn\s*(\+\+|[-+]?=)/.test(glue), 'PS-D4: a run never writes the puzzle rating or its count');
  assert.ok(/if \(s\.kind === 'sprint'\) return null;/.test(app), 'PS-D8: a run is never an entry that waits (liveEntry)');
  assert.ok(!/[—–]/.test(glue.replace(/\/\*[\s\S]*?\*\//g, '')), 'no em dash in the glue’s words');
});

test('PS-D26: a sprint miss is marked on the record; Progress counts the record without it until a try outside a sprint', () => {
  assert.deepEqual(S.counted({ n: 3, ok: 3, box: 3, due: 1 }), { n: 3, ok: 3 }, 'a record with no sprint miss');
  const fresh = S.missed({ n: 0, ok: 0, box: 0, due: 0 }); assert.deepEqual([fresh.n, fresh.ok, fresh.sp], [1, 0, 1]);
  assert.deepEqual(S.counted(fresh), { n: 0, ok: 0 }, 'a puzzle only ever missed in a sprint: nothing on Progress');
  const old = S.missed({ n: 3, ok: 3, box: 3, due: 1 }); assert.deepEqual([old.n, old.ok, old.sp], [4, 3, 1]);
  assert.deepEqual(S.counted(old), { n: 3, ok: 3 }, 'an older 3 of 3 still shows 3 of 3, not 3 of 4');
  S.missed(old); assert.deepEqual(S.counted(old), { n: 3, ok: 3 }, 'missed in a second sprint'); assert.equal(old.n, 5);
  S.tried(old); assert.equal('sp' in old, false); assert.deepEqual(S.counted(old), { n: 5, ok: 3 }, 'the next try outside a sprint: the sprint misses count from now');
  assert.equal(S.tried(undefined), undefined); assert.deepEqual(S.counted(null), { n: 0, ok: 0 });
  // a broken mark is put right
  assert.deepEqual(S.cleanRec({ n: 2, ok: 1, sp: 9 }), { n: 2, ok: 1, sp: 1 }, 'never more than n minus ok'); assert.deepEqual(S.counted({ n: 2, ok: 1, sp: 9 }), { n: 1, ok: 1 }, '1 of 1');
  assert.deepEqual(S.counted({ n: 'x', ok: 1, sp: 2 }), { n: 0, ok: 1 }); assert.deepEqual(S.counted({ n: 3, ok: 'x', sp: 9 }), { n: 0, ok: 0 }); assert.deepEqual(S.counted({ n: 2, ok: 5, sp: 3 }), { n: 2, ok: 5 }, 'ok above n: no sprint miss fits, nothing negative');
  assert.deepEqual(S.cleanRec({ n: 'x', ok: 0, sp: 2 }), { n: 'x', ok: 0 }); [{ n: NaN, sp: 1 }, { sp: 4 }, { n: -3, ok: -1, sp: 2 }].forEach((r) => { const c = S.counted(r); assert.ok(c.n >= 0 && c.ok >= 0 && c.n === c.n, JSON.stringify(c)); }); assert.deepEqual(S.cleanRec({ n: 2, ok: 1, sp: 'x' }), { n: 2, ok: 1 });
  assert.deepEqual(S.cleanRec({ n: 2, ok: 1, sp: -1 }), { n: 2, ok: 1 }); assert.deepEqual(S.cleanRec({ n: 2, ok: 1 }), { n: 2, ok: 1 }); assert.equal(S.cleanRec(null), null);
});

test('PS-D26: the profile keeps the mark through migrate and merge; the app\u2019s own record of a try clears it', () => {
  const base = { v: 5, level: 'club', rating: 1300, rn: 4, games: [], course: {}, days: {}, reviewed: [] };
  const m = P.migrate(Object.assign({}, base, { puz: { a: { n: 4, ok: 3, box: 0, due: 9, sp: 1 }, b: { n: 1, ok: 0, box: 0, due: 9, sp: 7 }, c: { n: 2, ok: 2, box: 2, due: 9, sp: 'junk' } } }));
  assert.deepEqual(m.puz.a, { n: 4, ok: 3, box: 0, due: 9, sp: 1 }); assert.equal(m.puz.b.sp, 1); assert.equal('sp' in m.puz.c, false);
  // merge: the copy with more tries wins, with its own mark (a later try elsewhere has none; a sprint miss here has one)
  const A = Object.assign({}, base, { t: 1, puz: { a: { n: 4, ok: 3, box: 0, due: 9, sp: 1 }, b: { n: 2, ok: 1, box: 0, due: 9, sp: 1 } } });
  const B = Object.assign({}, base, { t: 2, puz: { a: { n: 3, ok: 3, box: 3, due: 5 }, b: { n: 3, ok: 2, box: 1, due: 9 } } });
  const o = P.merge(A, B); assert.equal(o.puz.a.sp, 1); assert.equal(o.puz.a.n, 4); assert.equal('sp' in o.puz.b, false); assert.equal(o.puz.b.n, 3);
  const app = read('src/js/app.js');
  assert.ok(/function recordPuzzle\(p, ok\) \{[\s\S]{0,260}SP\.tried\(prof\.puz\[p\.id\]\)/.test(app), 'recordPuzzle clears the mark');
  assert.ok(/function themeStats\(\) \{[\s\S]{0,420}SP\.counted\(r\); if \(!\(c\.n > 0\)\) return;/.test(app), 'themeStats counts without sprint misses, and gives no row to a puzzle with no other try');
  assert.ok(/function startSprint\(\) \{[\s\S]{0,260}spAway = false;/.test(app), 'fix round 2: a run that starts clears the away mark');
});

test('PS-D30: a line marked later is not counted as shown while the app is away, and is read when it is shown again', () => {
  const V = require('../www/js/voice.js');
  const said = [], doc = { hidden: false, visibilityState: 'visible', addEventListener() {} };
  const S2 = { getVoices: () => [{ lang: 'en-IN', name: 'R', default: true }], addEventListener() {}, speak(u) { said.push(u.text); }, cancel() {} };
  const win = { document: doc, speechSynthesis: S2, SpeechSynthesisUtterance: function (t) { this.text = t || ''; } };
  V.reset({ win, on: () => true });
  doc.hidden = true; doc.visibilityState = 'hidden';
  assert.equal(V.show('ses', 'sprint1end', ['Run ended.', 'You solved 3. New best!'], { later: true }), 'stop'); assert.equal(said.length, 0);
  doc.hidden = false; doc.visibilityState = 'visible';
  assert.equal(V.show('ses', 'sprint1end', ['Run ended.', 'You solved 3. New best!'], { later: true }), 'read', 'back in front: read'); assert.equal(said.length, 1);
  assert.equal(V.show('ses', 'sprint1end', ['Run ended.', 'You solved 3. New best!'], { later: true }), 'same', 'once');
  // on its way to the background (the app's pause): not started, read on return
  assert.equal(V.show('ses', 'sprint2end', ['Run ended.', 'You solved 1.'], { later: true, away: true }), 'stop'); assert.equal(said.length, 1);
  assert.equal(V.show('ses', 'sprint2end', ['Run ended.', 'You solved 1.'], { later: true, away: false }), 'read'); assert.equal(said.length, 2);
  // a line without the mark keeps RS-D10
  doc.hidden = true; doc.visibilityState = 'hidden'; assert.equal(V.show('play', 'x', ['One']), 'stop');
  doc.hidden = false; doc.visibilityState = 'visible'; assert.equal(V.show('play', 'x', ['One']), 'same');
});
