// Unit tests for slice LM1, Learn from your mistakes (docs/specs/learn-from-mistakes.product.md): www/js/mistakes.js (the list,
// the rhythm LM-D11, the cap LM-D6, the merge LM-D13), the profile's field (migrate, merge), flow.js (the end card's button,
// the saved set), and the wording in app.js (letter for letter).
// Run: node --test tests/lm1.test.js   (after sh scripts/build.sh)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const M = require('../www/js/mistakes.js');
const P = require('../www/js/profile.js');
const F = require('../www/js/flow.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const NOW = new Date(2026, 11, 14, 21, 30).getTime(); // 14 Dec 2026, 9.30 pm on this phone's clock
const day = (n) => new Date(2026, 11, 14 + n).getTime(); // the start of the local day, n days on
const FEN1 = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const FEN2 = 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq e6 0 2';
const it = (fen, best, was) => ({ fen, best, was });
const fenN = (i) => '8/8/8/8/8/8/' + 'PPPPPPPP'.slice(0, 1 + (i % 8)) + (i % 8 === 7 ? '' : 7 - (i % 8)) + '/K' + (i < 8 ? '6k' : i < 16 ? '5k1' : i < 24 ? '4k2' : i < 32 ? '3k3' : '2k4') + ' w - - 0 1';

test('LM-D3, D11: a new blunder is one entry, due now, not yet solved', () => {
  const r = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW);
  assert.equal(r.list.length, 1); assert.deepEqual(r.ids, [r.list[0].id]);
  const e = r.list[0];
  assert.equal(e.fen, FEN1); assert.equal(e.best, 'e2e4'); assert.equal(e.was, 'f3');
  assert.equal(e.n, 0); assert.equal(e.ok, 0); assert.equal(e.done, false); assert.ok(e.due <= NOW);
  assert.equal(M.due(r.list, NOW).length, 1);
});

test('LM-D5: the same position is kept once (move counters do not make it another position); a repeat is due now and unsolved', () => {
  let l = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list;
  l = M.record(l, l[0].id, true, NOW).list; // solved once: due in 3 days
  assert.equal(M.due(l, NOW).length, 0); assert.equal(l[0].ok, 1);
  const again = FEN1.replace(' 0 1', ' 4 9');
  const r = M.add(l, [it(again, 'd2d4', 'a3'), it(FEN1, 'd2d4', 'a3')], NOW + 1000);
  assert.equal(r.list.length, 1, 'never kept twice'); assert.equal(r.ids.length, 1, 'and it is one of this game’s');
  assert.equal(r.list[0].ok, 0); assert.equal(r.list[0].n, 1, 'the tries stay'); assert.equal(M.due(r.list, NOW + 1000).length, 1);
  assert.equal(r.list[0].best, 'd2d4'); assert.equal(r.list[0].was, 'a3');
});

test('LM-D6: never more than 30; the oldest goes first', () => {
  let l = [];
  for (let i = 0; i < 30; i++) l = M.add(l, [it(fenN(i), 'a1b1', 'Kb1')], NOW + i * 1000).list;
  assert.equal(l.length, 30);
  const first = M.key(fenN(0)), second = M.key(fenN(1));
  assert.ok(l.some((e) => e.id === first));
  const r = M.add(l, [it(fenN(30), 'a1b1', 'Kb1')], NOW + 99000);
  assert.equal(r.list.length, 30); assert.ok(!r.list.some((e) => e.id === first), 'the oldest went'); assert.ok(r.list.some((e) => e.id === second));
  assert.ok(r.list.some((e) => e.id === r.ids[0]), 'the new one is in');
  assert.equal(M.MAX, 30);
});

test('LM-D11: missed: due tomorrow, and the count of solves starts again', () => {
  let l = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list; const id = l[0].id;
  l = M.record(l, id, true, NOW).list; assert.equal(l[0].ok, 1);
  const r = M.record(l, id, false, day(3) + 5000);
  assert.equal(r.state, 'missed'); assert.equal(r.list[0].ok, 0); assert.equal(r.list[0].n, 2);
  assert.equal(r.list[0].due, day(4), 'the start of tomorrow');
  assert.equal(M.due(r.list, day(4) - 1).length, 0, 'not today'); assert.equal(M.due(r.list, day(4)).length, 1, 'tomorrow, from the morning');
});

test('LM-D11: solved the first time: due again in 3 days; solved the second time: done, it leaves the list', () => {
  let l = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list; const id = l[0].id;
  let r = M.record(l, id, true, NOW);
  assert.equal(r.state, 'again'); assert.equal(r.list[0].due, day(3)); assert.equal(r.list[0].done, false);
  assert.equal(M.due(r.list, day(3) - 1).length, 0); assert.equal(M.due(r.list, day(3)).length, 1);
  r = M.record(r.list, id, true, day(3) + 60000);
  assert.equal(r.state, 'learned'); assert.equal(r.list[0].done, true);
  assert.equal(M.due(r.list, day(300)).length, 0, 'gone for good'); assert.equal(M.live(r.list).length, 0);
});

test('LM-D11: a solve of one that is not due is practice (solved on two days, never twice on one)', () => {
  let l = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list; const id = l[0].id;
  l = M.record(l, id, true, NOW).list;
  const r = M.record(l, id, true, NOW + 1000);
  assert.equal(r.state, null); assert.deepEqual(r.list, l);
  assert.equal(M.record(l, 'my:nothing', true, NOW).state, null, 'an unknown one changes nothing');
});

test('record and add never change their input', () => {
  const l = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list, copy = JSON.parse(JSON.stringify(l));
  M.record(l, l[0].id, false, NOW); M.add(l, [it(FEN2, 'e2e4', 'g4')], NOW); M.merge(l, l);
  assert.deepEqual(l, copy);
});

test('LM-D7: a set is up to 10 due ones, the ones waiting longest first', () => {
  let l = [];
  for (let i = 0; i < 14; i++) l = M.add(l, [it(fenN(i), 'a1b1', 'Kb1')], NOW + i * 1000).list;
  assert.equal(M.due(l, NOW + 99000).length, 14);
  const s = M.set(l, NOW + 99000);
  assert.equal(s.length, 10); assert.equal(s[0].id, M.key(fenN(0))); assert.equal(M.SET, 10);
});

test('only what can be a puzzle is kept: a broken entry reads as none', () => {
  assert.deepEqual(M.norm(undefined), []); assert.deepEqual(M.norm(null), []); assert.deepEqual(M.norm('x'), []); assert.deepEqual(M.norm({}), []);
  const good = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list[0];
  const bad = [null, 5, {}, Object.assign({}, good, { best: 'zz' }), Object.assign({}, good, { fen: 7 }), Object.assign({}, good, { id: 'other' }), Object.assign({}, good, { was: '<b>x</b>' })];
  assert.deepEqual(M.norm(bad.concat([good, good])), [good], 'and the same one twice is once');
  assert.deepEqual(M.add([], [it('junk', 'e2e4', 'f3'), it(FEN1, 'e9e4', 'f3'), null], NOW).list, []);
});

test('LM-D13: merge: per puzzle the copy with more tries wins; a tie keeps the device’s', () => {
  const base = M.add([], [it(FEN1, 'e2e4', 'f3'), it(FEN2, 'd2d4', 'g4')], NOW).list, a1 = base[0].id, a2 = base[1].id;
  const dev = M.record(base, a1, false, NOW).list; // one try on the device
  let cl = M.record(base, a1, true, NOW).list; cl = M.record(cl, a1, false, day(3)).list; // two in the cloud
  const m = M.merge(dev, cl);
  assert.equal(m.length, 2);
  assert.deepEqual(m.filter((e) => e.id === a1)[0], cl.filter((e) => e.id === a1)[0]);
  assert.deepEqual(M.merge(cl, dev).filter((e) => e.id === a1)[0], cl.filter((e) => e.id === a1)[0], 'whichever side it is on');
  const t1 = M.record(base, a2, true, NOW).list, t2 = M.record(base, a2, false, NOW).list;
  assert.equal(M.merge(t1, t2).filter((e) => e.id === a2)[0].ok, 1, 'a tie: the device’s copy');
});

test('LM-D13: merge: a puzzle on one side only is kept; a finished one stays finished, whichever copy has more tries', () => {
  const one = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list, two = M.add([], [it(FEN2, 'd2d4', 'g4')], NOW + 5).list, id = one[0].id;
  assert.equal(M.merge(one, two).length, 2); assert.equal(M.merge(one, []).length, 1); assert.equal(M.merge([], two).length, 1);
  let fin = M.record(one, id, true, NOW).list; fin = M.record(fin, id, true, day(3)).list; assert.equal(fin[0].done, true);
  let busy = one; for (let i = 0; i < 5; i++) busy = M.record(busy, id, false, day(i)).list; // 5 tries, never solved
  assert.equal(M.merge(busy, fin)[0].done, true); assert.equal(M.merge(fin, busy)[0].done, true);
  assert.equal(M.due(M.merge(busy, fin), day(400)).length, 0, 'it never comes back');
  // LM-D15: blundered again in a later game: it comes back, due now, to be solved on two days again
  const again = M.add(M.merge(busy, fin), [it(FEN1, 'd2d4', 'a3')], day(9));
  assert.deepEqual(again.ids, [id]); assert.equal(again.list.length, 1);
  const e = again.list[0];
  assert.deepEqual([e.done, e.ok, e.due, e.t, e.best, e.was], [false, 0, day(9), day(9), 'd2d4', 'a3']); assert.equal(M.due(again.list, day(9)).length, 1);
  let r = M.record(again.list, id, true, day(9)); assert.equal(r.state, 'again');
  r = M.record(r.list, id, true, day(12)); assert.equal(r.state, 'learned');
});

test('LM-D6 in a merge: two full copies give 30, the newest', () => {
  let a = [], b = [];
  for (let i = 0; i < 30; i++) a = M.add(a, [it(fenN(i), 'a1b1', 'Kb1')], NOW + i * 1000).list;
  for (let i = 20; i < 40; i++) b = M.add(b, [it(fenN(i), 'a1b1', 'Kb1')], NOW + i * 1000).list;
  const m = M.merge(a, b);
  assert.equal(M.live(m).length, 30); assert.ok(!m.some((e) => e.id === M.key(fenN(0)))); assert.ok(m.some((e) => e.id === M.key(fenN(39))));
});

test('criterion 10: the profile: a save from before the update reads as none; the field survives migrate and a round trip', () => {
  assert.deepEqual(P.blank().mist, []);
  const old = { v: 5, level: 'club', rating: 1300, rn: 4, games: [], puz: { a: { n: 1, ok: 1, box: 1, due: 5 } }, course: {}, days: {}, reviewed: [], t: 5 };
  const m = P.migrate(old); assert.deepEqual(m.mist, []); assert.equal(m.rating, 1300); assert.deepEqual(m.puz, old.puz);
  assert.deepEqual(P.migrate(Object.assign({}, old, { mist: 'junk' })).mist, []);
  const list = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list;
  const back = P.migrate(JSON.parse(JSON.stringify(Object.assign({}, old, { mist: list }))));
  assert.deepEqual(back.mist, list); assert.equal(back.v, 5);
});

test('criterion 10: the profile merge keeps the copy with more tries, never brings back a finished one, and changes no rating', () => {
  const base = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list, id = base[0].id;
  let fin = M.record(base, id, true, NOW).list; fin = M.record(fin, id, true, day(3)).list;
  const dev = { v: 5, level: 'club', rating: 1300, rn: 4, t: 10, mist: fin }, cloud = { v: 5, level: 'club', rating: 1300, rn: 4, t: 20, mist: base };
  const m = P.merge(dev, cloud);
  assert.equal(m.mist.length, 1); assert.equal(m.mist[0].done, true); assert.equal(m.rating, 1300); assert.equal(m.rn, 4);
  assert.equal(P.merge(cloud, dev).mist[0].done, true);
  assert.deepEqual(P.merge(dev, { v: 5, level: 'club', t: 30 }).mist, fin, 'a copy from before the update undoes nothing');
  assert.deepEqual(P.merge({ v: 5, level: 'club', t: 30 }, cloud).mist, base);
  assert.deepEqual(P.merge(dev, null).mist, fin);
});

test('LM-D8: the end card’s button, one and more, letter for letter; none with no new blunder puzzle', () => {
  assert.equal(F.mistakesLabel(1), 'Practice your blunder'); assert.equal(F.mistakesLabel(2), 'Practice your 2 blunders'); assert.equal(F.mistakesLabel(7), 'Practice your 7 blunders');
  const plain = F.afterGame({ goal: null }), with2 = F.afterGame({ goal: null, mist: 2 });
  assert.deepEqual(F.afterGame({ goal: null, mist: 0 }), plain, 'nothing else on the end card changes');
  assert.deepEqual(with2.main, plain.main, 'the main button stays');
  assert.deepEqual(with2.small.map((b) => b.label), ['Practice your 2 blunders'].concat(plain.small.map((b) => b.label)));
  assert.equal(with2.small[0].go, 'mistakes');
  for (const c of [{ goal: 'failed' }, { goal: 'done', nextPart: 'practice' }, { goal: 'done', next: { title: 'Forks' } }]) {
    const a = F.afterGame(c), b = F.afterGame(Object.assign({ mist: 1 }, c));
    assert.deepEqual(b.main, a.main); assert.deepEqual(b.small.slice(1), a.small); assert.equal(b.small[0].label, 'Practice your blunder'); assert.equal(b.line, a.line);
  }
});

test('a "Your mistakes" set that waits on Train is saved and checked as itself; other sets keep their saved shape', () => {
  const ids = ['my:a', 'my:b'];
  const facts = { unit: () => null, puzzle: (id) => id === 'p1' || id === 'p2', quiz: () => false, book: () => false, fen: () => true, trainOpen: true, mistake: (id) => ids.includes(id) };
  const set = { kind: 'puzzles', title: 'Your mistakes', count: 2, i: 0, right: 0, wrong: 0, counted: false, items: ids, mist: true };
  const e = F.entryOf({ set });
  assert.equal(e.mist, true); assert.equal(F.entryOk('train', e, facts), true);
  assert.equal(F.entryOk('learn', e, facts), false);
  assert.equal(F.entryOk('train', Object.assign({}, e, { items: ['my:a', 'my:gone'] }), facts), false, 'one that is no longer kept: the set is dropped');
  assert.equal(F.entryOk('train', Object.assign({}, e, { rated: true }), facts), false);
  assert.equal(F.entryOk('train', Object.assign({}, e, { review: true }), facts), false);
  assert.equal(F.entryOk('train', Object.assign({}, e, { mist: 1 }), facts), false);
  assert.equal(F.entryOk('train', e, Object.assign({}, facts, { mistake: undefined })), false);
  const plain = F.entryOf({ set: { kind: 'puzzles', title: 'Review missed puzzles', count: 2, i: 0, right: 0, wrong: 0, counted: false, items: ['p1', 'p2'], review: true } });
  assert.ok(!('mist' in plain)); assert.equal(F.entryOk('train', plain, facts), true);
  assert.equal(F.entryOk('train', Object.assign({}, plain, { items: ids }), facts), false, 'a bank set never holds one');
  const back = F.readResume(JSON.parse(JSON.stringify(F.writeResume({ learn: null, train: e }))), facts);
  assert.deepEqual(back.train, e);
});

test('criterion 7: the wording is the table’s, letter for letter, and there is no em dash', () => {
  const app = read('src/js/app.js'), body = read('src/body.html'), flow = read('src/js/flow.js'), mis = read('src/js/mistakes.js');
  for (const w of ['Your mistakes (', '\'Your mistakes\'', 'You blundered here in your game. Find a better move.', 'That is the move. I will ask you once more in 3 days.',
    'That is the move. You have learned this one.', 'The best move was ', 'This one comes back tomorrow.']) assert.ok(app.includes(w), w);
  assert.ok(flow.includes('Practice your blunder') && flow.includes('Practice your ') && flow.includes(' blunders'));
  assert.match(body, /id="reviewDueBtn">Review missed<\/button>\s*<button class="btn" type="button" data-train="mistakes" id="mistakesBtn">Your mistakes<\/button>/, 'LM-D7: after Review missed');
  assert.ok(!mis.includes('—'));
  for (const src of [app, flow]) for (const l of src.split('\n')) if (/mistak|blunder puzzle|LM-D/i.test(l) && /LM1|LM-D/.test(l)) assert.ok(!l.includes('—'), l.slice(0, 80));
});

test('the built app loads the list’s rules before the profile, and src and www match', () => {
  const html = read('www/index.html');
  assert.ok(html.indexOf('js/mistakes.js') > -1 && html.indexOf('js/mistakes.js') < html.indexOf('js/profile.js'));
  for (const f of ['mistakes.js', 'profile.js', 'flow.js', 'app.js']) assert.equal(read('www/js/' + f), read('src/js/' + f), f);
  assert.doesNotMatch(read('src/js/mistakes.js'), /fetch\(|XMLHttpRequest|WebSocket|import\(/, 'no network');
});

test('LM-D1, scenario 12: puzzles are made in one place only, the step that records a finished computer game; a friend game never reaches it', () => {
  const app = read('src/js/app.js');
  // BG1 (BG-D14, approved 2026-12-23) adds the one other place: the end of a brought game's reading (bgDone), by the same rules
  assert.equal((app.match(/Mistakes\.add\(/g) || []).length, 2);
  const bgd = app.slice(app.indexOf('  function bgDone('), app.indexOf('  function bgReview('));
  assert.ok(bgd.includes('Mistakes.add(prof.mist, bl, now)') && bgd.includes('var bl = blundersOf('), 'the other one is bgDone');
  const fin = app.slice(app.indexOf('  function finishGame() {'), app.indexOf('  /* LM1 (LM-D2, D3): the player'));
  assert.ok(fin.includes('var bl = gameBlunders()') && fin.includes('Mistakes.add(prof.mist, bl.filter('), 'in finishGame, with the game put in the history');
  assert.ok(fin.indexOf('prof.games.unshift(') < fin.indexOf('Mistakes.add(') && fin.indexOf('Mistakes.add(') < fin.indexOf('saveProfile()'), 'LM-D4: the same step');
  // the friend game's own record (frSettle) is the only other place a game goes into the history
  const pushes = app.split('\n').filter((l) => l.includes('prof.games.unshift('));
  assert.equal(pushes.length, 2); assert.equal(pushes.filter((l) => /Mistakes|gameBlunders/.test(l)).length, 0);
  assert.match(app, /function userMove\(from, to\) \{[\s\S]{0,400}if \(st\.mode === 'friend'\) return friendMove\(from, to\);/, 'a friend move is never graded, so it has no blunder note');
  // only a move graded a blunder, with its best move, by the player
  assert.match(app, /function gameBlunders\(\) \{ return blundersOf\(G\.history\(\), st\.ann, st\.notes, st\.user\); \}/); // BG1: the rule moved, unchanged, into blundersOf so a brought game uses the same one
  assert.match(app, /ann\[k\] !== 'blund' \|\| !n \|\| n\.side !== 'u' \|\| !n\.best/);
  // LM-D10: the rating is touched only by a bank puzzle
  const rec = app.slice(app.indexOf('  function recordMistake('), app.indexOf('  function mistSolved('));
  assert.ok(!/prof\.rating|prof\.rn|prof\.puz\b/.test(rec)); assert.ok(/d\.puz\+\+/.test(rec));
  assert.match(app, /function recordPuzzle\(p, ok\) \{\n    if \(p\.mist\) return recordMistake\(p, ok\);/);
});

test('LM-D15 in a merge: between a learned record and a live one of the same position, the later event wins, both directions', () => {
  const base = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list, id = base[0].id;
  let fin = M.record(base, id, true, NOW).list; fin = M.record(fin, id, true, day(3) + 500).list; // learned on day 3
  assert.equal(fin[0].done, true); assert.equal(fin[0].dt, day(3) + 500, 'the time it was learned');
  const later = M.add(fin, [it(FEN1, 'e2e4', 'f3')], day(5)).list; // blundered again on day 5, on one device
  assert.equal(later[0].done, false);
  assert.equal(M.merge(later, fin)[0].done, false, 'the new blunder is later than the learning'); assert.equal(M.merge(fin, later)[0].done, false);
  assert.deepEqual(M.merge(fin, later), later); assert.deepEqual(M.merge(later, fin), later);
  // the other device still has the copy from before it was learned, with more tries: the learning is later
  let stale = base; for (let i = 0; i < 6; i++) stale = M.record(stale, id, false, NOW + i).list;
  assert.equal(M.merge(stale, fin)[0].done, true); assert.equal(M.merge(fin, stale)[0].done, true);
  // learned again after the new blunder: done wins over the day 5 copy
  let fin2 = M.record(later, id, true, day(5)).list; fin2 = M.record(fin2, id, true, day(8)).list; assert.equal(fin2[0].done, true);
  assert.equal(M.merge(later, fin2)[0].done, true); assert.equal(M.merge(fin2, later)[0].done, true);
  assert.equal(M.merge(fin, fin2)[0].dt, day(8)); assert.equal(M.merge(fin2, fin)[0].dt, day(8), 'two learned records: the later one');
});

test('LM-D5 in a merge (review finding 6): a repeat wins over the stale copy on another device, whichever has more tries, both directions', () => {
  const base = M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).list, id = base[0].id;
  let stale = M.record(base, id, true, NOW).list; // solved once, 1 try, not due
  let busy = base; for (let i = 0; i < 4; i++) busy = M.record(busy, id, false, NOW + i).list; // 4 tries
  const rep = M.add(base, [it(FEN1, 'd2d4', 'a3')], day(2)).list; // the repeat, on a device with 0 tries
  for (const other of [stale, busy]) for (const m of [M.merge(rep, other), M.merge(other, rep)]) {
    assert.deepEqual([m[0].ok, m[0].due, m[0].best, m[0].t], [0, day(2), 'd2d4', day(2)], 'due now and unsolved, as the repeat left it');
  }
  // the same making on both sides: the copy with more tries (LM-D13), a tie keeps the device's
  assert.equal(M.merge(stale, busy)[0].n, 4); assert.equal(M.merge(busy, stale)[0].n, 4);
});

test('LM-D19: a puzzle whose blunder left the game is removed if never tried, kept if tried or learned', () => {
  let l = M.add([], [it(FEN1, 'e2e4', 'f3'), it(FEN2, 'd2d4', 'g4')], NOW).list; const a = l[0].id, b = l[1].id;
  assert.deepEqual(M.drop(l, [a]).map((e) => e.id), [b]);
  l = M.record(l, a, false, NOW).list;
  assert.equal(M.drop(l, [a, b, 'my:none']).length, 1, 'the tried one stays'); assert.equal(M.drop(l, [a, b])[0].id, a);
  assert.deepEqual(M.drop(l, []), l); assert.deepEqual(M.drop(l, null), l);
});

test('LM-D22: the newest 200 learned records are kept (the live cap stays 30), so a phone away for long does not bring one back', () => {
  let l = [];
  const N = 205;
  const pos = []; for (let a = 0; a < 15 && pos.length < N; a++) for (let b = 0; b < 15 && pos.length < N; b++) pos.push('8/8/8/8/' + ['7p', '6p1', '5p2', '4p3', '3p4', '2p5', '1p6', 'p7', '6pp', '5pp1', '4pp2', '3pp3', '2pp4', '1pp5', 'pp6'][a] + '/' + ['7P', '6P1', '5P2', '4P3', '3P4', '2P5', '1P6', 'P7', '6PP', '5PP1', '4PP2', '3PP3', '2PP4', '1PP5', 'PP6'][b] + '/8/K6k w - - 0 1');
  assert.equal(new Set(pos).size, N);
  for (let i = 0; i < N; i++) { const id = M.key(pos[i]); l = M.add(l, [it(pos[i], 'a1b1', 'Kb1')], NOW + i * 1000).list; l = M.record(l, id, true, NOW + i * 1000).list; l = M.record(l, id, true, day(3) + i * 1000).list; }
  assert.equal(l.length, 200); assert.ok(l.every((e) => e.done)); assert.equal(M.DONE_MAX, 200); assert.equal(M.MAX, 30);
  assert.ok(!l.some((e) => e.id === M.key(pos[0])), 'only past 200 does the one learned first go'); assert.ok(l.some((e) => e.id === M.key(pos[5])) && l.some((e) => e.id === M.key(pos[N - 1])));
  // the 40th learned, long ago, and a phone that still has it live: it stays learned
  const stale = M.add([], [it(pos[40], 'a1b1', 'Kb1')], NOW + 40000).list;
  assert.equal(M.merge(l, stale).filter((e) => e.id === M.key(pos[40]))[0].done, true); assert.equal(M.merge(stale, l).filter((e) => e.id === M.key(pos[40]))[0].done, true);
  assert.equal(P.migrate({ v: 5, mist: l }).mist.length, 200);
});

test('LM-D21: add says what state an older puzzle had before this game touched it, and put gives it back', () => {
  let l = M.add([], [it(FEN1, 'e2e4', 'f3'), it(FEN2, 'd2d4', 'g4')], NOW).list; const a = l[0].id, b = l[1].id;
  l = M.record(l, a, true, NOW).list; // a: solved once, due in 3 days
  l = M.record(l, b, true, NOW).list; l = M.record(l, b, true, day(3)).list; // b: learned
  const before = JSON.parse(JSON.stringify(l));
  const r = M.add(l, [it(FEN1, 'd2d4', 'a3'), it(FEN2, 'e2e4', 'h4'), it(FEN1.replace('w KQkq', 'w KQk'), 'e2e4', 'f3')], day(5));
  assert.equal(r.made.length, 1, 'only the new position is this game’s own');
  assert.deepEqual(Object.keys(r.was).sort(), [a, b].sort()); assert.deepEqual(r.was[a], before.filter((e) => e.id === a)[0]); assert.deepEqual(r.was[b], before.filter((e) => e.id === b)[0]);
  assert.equal(M.due(r.list, day(5)).length, 3);
  const back = M.put(r.list, [r.was[a], r.was[b]]);
  assert.deepEqual(back.filter((e) => e.id === a)[0], r.was[a], 'solved once, due in 3 days, as before the game');
  assert.deepEqual(back.filter((e) => e.id === b)[0], r.was[b], 'learned again, with the time it was learned'); assert.equal(back.length, 3);
  assert.deepEqual(M.put(r.list, [null, { id: 'junk' }]), r.list); assert.deepEqual(M.add([], [it(FEN1, 'e2e4', 'f3')], NOW).was, {});
});

test('LM-D23: a best move that promotes to a rook, bishop or knight makes no puzzle; a queen does', () => {
  const PR = '8/4P3/8/8/8/8/8/K6k w - - 0 1';
  for (const u of ['e7e8n', 'e7e8r', 'e7e8b']) { const r = M.add([], [it(PR, u, 'Kb1')], NOW); assert.deepEqual(r.list, [], u); assert.deepEqual(r.ids, []); }
  assert.equal(M.add([], [it(PR, 'e7e8q', 'Kb1')], NOW).list.length, 1); assert.equal(M.add([], [it(PR, 'e7e8', 'Kb1')], NOW).list.length, 1);
  const kept = Object.assign(M.add([], [it(PR, 'e7e8q', 'Kb1')], NOW).list[0], { best: 'e7e8n' });
  assert.deepEqual(M.norm([kept]), [], 'and one already kept is not dealt');
  assert.match(read('src/js/app.js'), /best: keyOf\(m\)/, 'the app passes the promotion piece on');
});

test('LM-D20: one rule for "as good as the best move", shared by the grader and the blunder puzzles; LM-D17: a Beginner reads the move in plain words', () => {
  const app = read('src/js/app.js');
  assert.match(app, /function asGood\(best, mine\) \{ return best - mine <= BEST_LOSS \|\| \(best > MW && mine > MW\); \}/);
  assert.equal((app.match(/BEST_LOSS/g) || []).length, 2, 'the margin is written once and used once');
  assert.match(app, /if \(asGood\(best\.score, mine\)\) cls = 'best';/, 'the grader');
  assert.match(app, /P\.p\.mist \? asGood\(/, 'the blunder puzzle');
  assert.ok(app.includes("best > MW ? mine > MW && mine >= best - 2 : (mine >= best - 60 && mine >= 200)"), 'the bank puzzles’ own rule is unchanged');
  assert.ok(app.includes("'You played ' + "), 'the move line');
  assert.match(app, /mvPlain: 'You played ' \+ PNAME\[/);
});
