// Unit tests for slice OT1, Opening trainer part 1 (docs/specs/opening-trainer.product.md): www/js/openings.js (the picks, the
// rhythm, the due list, the set, the wording, the merge), www/js/profile.js (prof.open: migrate and merge), www/js/flow.js (a
// counted line's result line in a saved set) and the build files.
// Run: sh scripts/build.sh && node --test tests/ot1.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const O = require('../www/js/openings.js');
const P = require('../www/js/profile.js');
const F = require('../www/js/flow.js');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const DAY = 86400000;
const NOW = new Date(2026, 11, 25, 15, 30).getTime(); // an afternoon on this phone
const day = (n, from) => { const d = new Date(from == null ? NOW : from); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
// course.js is a plain script: read in its own context; a copy, so the lines are this realm's plain objects
const ctx = {}; vm.createContext(ctx); vm.runInContext(read('www/js/course.js'), ctx);
// OT2 (OT-D20, D21): the app now has 30 lines; part 1's rules are tested on its 7 (the 23 new ones start unticked: tests/ot2.test.js)
const BOOK = JSON.parse(JSON.stringify(ctx.COURSE.BOOK)).filter((b) => !b.off), IDS = BOOK.map((b) => b.id);
const clean = (o, id, now) => O.record(o, id, 0, now);

test('the app has today’s 7 lines, and the module does not change them', () => {
  assert.equal(BOOK.length, 7);
  assert.ok(BOOK.every((b) => (b.side === 'w' || b.side === 'b') && b.name && b.moves.length));
});

test('criterion 1 (OT-D1, D5, D17): the start state: every line picked, never tried, due now', () => {
  for (const x of [undefined, null, 7, 'x', [], {}, { lines: 3, pick: 'no' }]) {
    const o = O.norm(x);
    assert.deepEqual(o, { lines: {}, pick: {} });
    assert.ok(IDS.every((id) => O.picked(o, id)));
    assert.deepEqual(O.due(o, BOOK, NOW).map((b) => b.id), IDS, 'all due, in the list’s order');
    assert.equal(O.label(O.due(o, BOOK, NOW).length), 'Your openings (7)');
  }
});

test('criterion 2 (OT-D2, D3): a tick off leaves the count and the set, keeps the line’s state, and comes back where it was', () => {
  let o = clean(O.norm(null), IDS[5], NOW).open;
  const kept = JSON.stringify(o.lines[IDS[5]]);
  o = O.setPick(o, IDS[5], false, NOW + 1000);
  o = O.setPick(o, IDS[0], false, NOW + 1000);
  assert.equal(O.picked(o, IDS[5]), false); assert.equal(O.picked(o, IDS[0]), false);
  assert.equal(JSON.stringify(o.lines[IDS[5]]), kept, 'its place in the rhythm is kept');
  assert.deepEqual(O.due(o, BOOK, NOW + 2000).map((b) => b.id), IDS.slice(1, 5).concat(IDS[6]));
  assert.equal(O.isDue(o, IDS[0], NOW + 2000), false, 'not picked: never due');
  assert.equal(O.record(o, IDS[0], 0, NOW + 2000).res, null, 'not picked: practice');
  assert.equal(O.record(o, IDS[0], 0, NOW + 2000).open.lines[IDS[0]], undefined);
  o = O.setPick(o, IDS[5], true, NOW + 3000); o = O.setPick(o, IDS[0], true, NOW + 3000);
  assert.equal(JSON.stringify(o.lines[IDS[5]]), kept);
  assert.equal(O.isDue(o, IDS[5], NOW + 4000), false, 'where it was: due tomorrow');
  assert.equal(O.isDue(o, IDS[5], day(1)), true);
  assert.equal(O.isDue(o, IDS[0], NOW + 4000), true, 'never tried: due now');
  // all ticks may be off
  IDS.forEach((id) => { o = O.setPick(o, id, false, NOW + 5000); });
  assert.deepEqual(O.due(o, BOOK, NOW + 6000), []); assert.equal(O.label(0), 'Your openings (0)');
  // the inputs are never changed
  const a = O.norm(null); O.setPick(a, IDS[0], false, NOW); O.record(a, IDS[1], 0, NOW); assert.deepEqual(a, { lines: {}, pick: {} });
});

test('criterion 3 (OT-D6, D9): clean due runs come back in 1, 3, 7, 14, 30, 30 calendar days, from the start of that day', () => {
  let o = O.norm(null), now = NOW; const id = IDS[0], said = [];
  for (const gap of [1, 3, 7, 14, 30, 30, 30]) {
    const r = clean(o, id, now);
    assert.ok(r.res, 'a due line counts'); assert.equal(r.res.days, gap); assert.equal(r.res.mistakes, 0);
    assert.equal(r.open.lines[id].due, day(gap, now), 'the start of the local day, ' + gap + ' days on'); assert.equal(r.open.lines[id].t, now);
    said.push(O.line(r.res));
    o = r.open;
    assert.equal(O.isDue(o, id, day(gap, now) - 1), false, 'not due the evening before'); assert.equal(O.isDue(o, id, day(gap, now)), true, 'due from the morning');
    now = day(gap, now) + 7 * 3600000; // that morning at 7
  }
  assert.deepEqual(said, ['You know this one. I will ask again tomorrow.', 'You know this one. I will ask again in 3 days.', 'You know this one. I will ask again in 7 days.',
    'You know this one. I will ask again in 14 days.', 'You know this one. I will ask again in 30 days.', 'You know this one. I will ask again in 30 days.', 'You know this one. I will ask again in 30 days.']);
  assert.deepEqual(O.STEPS, [1, 3, 7, 14, 30]);
});

test('criterion 3 (OT-D7, scenario 7): a mistake at any step: tomorrow, and the steps start again from 1 day', () => {
  let o = O.norm(null), now = NOW; const id = IDS[2];
  for (const gap of [1, 3, 7, 14]) { o = clean(o, id, now).open; now = day(gap, now) + 3600000; } // it now waits 14 days
  assert.equal(O.isDue(o, id, now), true);
  let r = O.record(o, id, 1, now);
  assert.equal(r.res.days, 1); assert.equal(r.res.mistakes, 1); assert.equal(r.open.lines[id].due, day(1, now));
  assert.equal(O.line(r.res), '1 mistake. This one comes back tomorrow.');
  now = day(1, now) + 3600000;
  r = clean(r.open, id, now);
  assert.equal(r.res.days, 1, 'the steps started over'); assert.equal(O.line(r.res), 'You know this one. I will ask again tomorrow.');
  r = clean(r.open, id, day(1, now) + 1);
  assert.equal(r.res.days, 3);
  assert.equal(O.line(O.record(O.norm(null), id, 2, NOW).res), '2 mistakes. This one comes back tomorrow.');
  assert.equal(O.line(O.record(O.norm(null), id, 11, NOW).res), '11 mistakes. This one comes back tomorrow.');
});

test('criterion 4 (OT-D10, D11): practice of a line that is not due changes nothing, clean or not', () => {
  const id = IDS[3], o = clean(O.norm(null), id, NOW).open, was = JSON.stringify(o);
  for (const m of [0, 3]) { const r = O.record(o, id, m, NOW + 60000); assert.equal(r.res, null); assert.equal(JSON.stringify(r.open), was); assert.equal(O.line(r.res), null); }
  assert.ok(O.record(o, id, 0, day(1)).res, 'due again: it counts');
});

test('criterion 5 (OT-D12, D13): the set is up to 4 due picked lines, the longest overdue first', () => {
  let o = O.norm(null);
  assert.deepEqual(O.set(o, BOOK, NOW).map((b) => b.id), IDS.slice(0, 4), 'never tried: the list’s order');
  assert.equal(O.SET, 4);
  // three lines were tried on other days: due 5, 2 and 9 days ago; one is due tomorrow
  o = O.norm({ lines: { [IDS[6]]: { step: 1, due: day(-5), t: day(-6) }, [IDS[5]]: { step: 2, due: day(-2), t: day(-5) }, [IDS[4]]: { step: 3, due: day(-9), t: day(-16) }, [IDS[3]]: { step: 1, due: day(1), t: NOW - 1000 } }, pick: {} });
  assert.deepEqual(O.due(o, BOOK, NOW).map((b) => b.id), [IDS[0], IDS[1], IDS[2], IDS[4], IDS[6], IDS[5]], 'never tried first (always due), then the longest overdue');
  assert.deepEqual(O.set(o, BOOK, NOW).map((b) => b.id), [IDS[0], IDS[1], IDS[2], IDS[4]]);
  o = O.setPick(O.setPick(O.setPick(o, IDS[0], false, NOW), IDS[1], false, NOW), IDS[2], false, NOW);
  assert.deepEqual(O.set(o, BOOK, NOW).map((b) => b.id), [IDS[4], IDS[6], IDS[5]], 'fewer than 4 due: all of them');
});

test('criterion 7: the wording is the table’s, letter for letter, with no dash', () => {
  assert.deepEqual(O.COPY, { title: 'Your openings', pick: 'Pick your openings', white: 'As White', black: 'As Black', due: 'Due' });
  assert.equal(O.label(3), 'Your openings (3)');
  const src = read('src/js/openings.js');
  assert.ok(!/—|–/.test(src));
  const app = read('src/js/app.js'), body = read('src/body.html');
  assert.match(body, /id="mistakesBtn">Your mistakes<\/button>\s*<button class="btn" type="button" data-train="openings" id="openingsBtn">Your openings<\/button>/, 'OT-D12: next to Your mistakes');
  for (const l of app.split('\n').concat(body.split('\n'))) if (/OT1|OT-D/.test(l)) assert.ok(!/—|–/.test(l), l.slice(0, 80));
});

test('criterion 9: a broken value reads as the start state; a broken line or tick is dropped; an unknown line is kept', () => {
  const o = O.norm({ lines: { [IDS[0]]: { step: 2, due: day(3), t: NOW }, [IDS[1]]: { step: 'x', due: -4, t: NOW }, [IDS[2]]: { step: 2, due: day(3) }, [IDS[3]]: 'no', [IDS[4]]: { step: 99, due: day(3), t: NOW }, 'ot2-line': { step: 1, due: day(1), t: NOW }, '<b>': { step: 1, due: 1, t: 1 } },
    pick: { [IDS[0]]: { on: false, t: NOW }, [IDS[1]]: { on: 'no', t: NOW }, [IDS[2]]: false, 'ot2-line': { on: true, t: 5 } } });
  assert.deepEqual(o.lines[IDS[0]], { step: 2, due: day(3), t: NOW });
  assert.equal(o.lines[IDS[1]], undefined); assert.equal(o.lines[IDS[2]], undefined, 'never tried'); assert.equal(o.lines[IDS[3]], undefined);
  assert.equal(o.lines[IDS[4]].step, 5, 'no step beyond the last');
  assert.deepEqual(o.lines['ot2-line'], { step: 1, due: day(1), t: NOW }, 'a line this app does not know (a newer app) is kept');
  assert.equal(o.lines['<b>'], undefined);
  assert.deepEqual(o.pick, { [IDS[0]]: { on: false, t: NOW }, 'ot2-line': { on: true, t: 5 } });
  assert.equal(O.picked(o, IDS[1]), true); assert.equal(O.picked(o, IDS[2]), true);
});

test('criterion 9 (OT-D17, scenario 13): the merge: per line the copy tried later wins; per tick the newer choice wins', () => {
  const a = O.norm({ lines: { x: { step: 3, due: day(7), t: NOW }, y: { step: 1, due: day(1), t: NOW - DAY }, z: { step: 2, due: day(3), t: NOW } },
    pick: { x: { on: false, t: NOW }, y: { on: true, t: NOW - 5 }, w: { on: false, t: 9 } } });
  const b = O.norm({ lines: { x: { step: 0, due: day(-2), t: NOW - DAY }, y: { step: 0, due: day(1) + DAY, t: NOW + 5 }, q: { step: 5, due: day(20), t: NOW - 3 * DAY } },
    pick: { x: { on: true, t: NOW - 1 }, y: { on: false, t: NOW }, v: { on: false, t: 3 } } });
  const m = O.merge(a, b), back = O.merge(b, a);
  assert.deepEqual(m.lines, { x: a.lines.x, y: b.lines.y, z: a.lines.z, q: b.lines.q });
  assert.deepEqual(m.pick, { x: a.pick.x, y: b.pick.y, w: a.pick.w, v: b.pick.v });
  assert.deepEqual(back, m, 'the same whichever phone merges');
  assert.deepEqual(O.merge(a, null), a); assert.deepEqual(O.merge(undefined, b), b); assert.deepEqual(O.merge('x', 3), { lines: {}, pick: {} });
  // a tick changed twice in the same millisecond on one phone is still the newer choice
  let o = O.setPick(O.norm(null), 'x', false, NOW); o = O.setPick(o, 'x', true, NOW);
  assert.equal(O.picked(o, 'x'), true); assert.ok(o.pick.x.t > NOW);
  assert.equal(O.picked(O.merge(O.setPick(O.norm(null), 'x', false, NOW), o), 'x'), true);
});

test('fix round 1, item 2: a wrong clock never locks a line out', () => {
  const id = IDS[0], far = (due, t) => ({ lines: { [id]: { step: 5, due, t } }, pick: {} });
  // saved while the phone's clock was years ahead: its own time and date agree, so only "now" shows it is wrong
  const ahead = NOW + 900 * DAY, bad = O.norm(far(day(30, ahead), ahead));
  assert.ok(bad.lines[id], 'kept at load: it may be another phone’s honest record');
  assert.equal(O.isDue(bad, id, NOW), true, 'due later than 31 days from now: due now');
  assert.deepEqual(O.due(bad, BOOK, NOW).map((b) => b.id), IDS, 'and in its place among the never tried');
  const r = clean(bad, id, NOW);
  assert.deepEqual(r.res, { mistakes: 0, days: 1 }, 'its steps start again'); assert.deepEqual(r.open.lines[id], { step: 1, due: day(1), t: NOW }, 'when a line is recorded, t is now');
  // the longest real gap still holds
  const real = clean(O.norm(far(day(0), NOW - 14 * DAY)), id, NOW).open;
  assert.equal(real.lines[id].due, day(30)); assert.equal(O.isDue(real, id, NOW + 1000), false); assert.equal(O.isDue(real, id, day(30) - 1), false); assert.equal(O.isDue(real, id, day(30)), true);
  // a record whose date is more than 31 days after its own time is broken: never tried, at load and before a merge compares
  for (const due of [day(32), day(400), 1e300, Infinity]) assert.equal(O.norm(far(due, NOW)).lines[id], undefined, String(due));
  assert.equal(O.norm(far(day(1), 1e300)).lines[id], undefined);
  const good = O.norm(far(day(3), NOW - DAY));
  assert.deepEqual(O.merge(good, far(1e300, NOW + 5)).lines[id], good.lines[id]); assert.deepEqual(O.merge(far(day(90), NOW + 5), good).lines[id], good.lines[id]);
  // fix round 2: with "now" known, a record from a clock that ran ahead is kept and made sane (never dropped): see the tests below
  assert.deepEqual(O.merge(bad, null, NOW).lines[id], { step: 5, due: day(30), t: NOW });
});

test('fix round 2, item 1: a phone whose clock is 2 days ahead loses nothing in a merge (the constitution: a merge never deletes progress)', () => {
  // phone A, clock 2 days ahead, has real progress on 5 lines; phone B (right clock) has tried one of them earlier
  const aNow = NOW + 2 * DAY; let A = O.norm(null);
  IDS.slice(0, 5).forEach((id, i) => { A = O.norm({ lines: Object.assign({}, A.lines, { [id]: { step: i + 1, due: day(O.STEPS[i], aNow), t: aNow + i } }), pick: A.pick }); });
  const B = clean(O.norm(null), IDS[0], NOW - 3 * DAY).open;
  const m = O.merge(B, A, NOW), back = O.merge(A, B, NOW);
  assert.deepEqual(back, m, 'the same whichever phone merges'); assert.deepEqual(O.merge(B, A, NOW), m, 'and every time');
  IDS.slice(0, 5).forEach((id, i) => {
    assert.ok(m.lines[id], id + ' is kept'); assert.equal(m.lines[id].step, i + 1, 'with its step'); assert.equal(m.lines[id].t, NOW, 't is clamped to now');
    assert.equal(m.lines[id].due, Math.min(day(O.STEPS[i], aNow), day(30)), 'its date is kept (30 days from now at the most)');
  });
  assert.deepEqual(O.norm(JSON.parse(JSON.stringify(m))), m, 'a load after the merge keeps every record');
  assert.deepEqual(O.merge(m, m, NOW), m);
  // time moves on: a real try on B, later than the merge, wins over the merged copy and over the cloud's copy of it
  const later = day(3) + 3600000; assert.equal(O.isDue(m, IDS[0], later), true);
  const B2 = O.record(m, IDS[0], 1, later).open;
  assert.deepEqual(B2.lines[IDS[0]], { step: 0, due: day(1, later), t: later });
  assert.deepEqual(O.merge(B2, m, later + 1000).lines[IDS[0]], B2.lines[IDS[0]]); assert.deepEqual(O.merge(m, B2, later + 1000).lines[IDS[0]], B2.lines[IDS[0]]);
  // without "now" nothing is touched
  assert.deepEqual(O.merge(null, A).lines, A.lines);
  // through the profile
  const old = { v: 5, level: 'club', rating: 1300, rn: 4, games: [], puz: {}, course: {}, days: {}, reviewed: [], t: 5, mist: [] }, now = Date.now(), ahead = now + 2 * DAY;
  const pa = { lines: Object.fromEntries(IDS.slice(0, 5).map((id, i) => [id, { step: i + 1, due: day(O.STEPS[i], ahead), t: ahead }])), pick: {} };
  const pm = P.merge(Object.assign({}, old, { open: { lines: {}, pick: {} } }), Object.assign({}, old, { open: pa })).open;
  IDS.slice(0, 5).forEach((id, i) => { assert.equal(pm.lines[id].step, i + 1, id); assert.ok(pm.lines[id].t <= Date.now() && pm.lines[id].t >= now); });
});

test('fix round 2, item 1: a clock years ahead: the record is kept, t clamped, its date capped, and the line is due 30 days from now at the latest', () => {
  const id = IDS[0], ahead = NOW + 900 * DAY, bad = O.norm({ lines: { [id]: { step: 5, due: day(30, ahead), t: ahead } }, pick: {} });
  const good = O.norm({ lines: { [id]: { step: 2, due: day(3), t: NOW - DAY } }, pick: {} });
  for (const m of [O.merge(good, bad, NOW), O.merge(bad, good, NOW), O.merge(bad, null, NOW), O.merge(undefined, bad, NOW)]) {
    assert.deepEqual(m.lines[id], { step: 5, due: day(30), t: NOW }, 'kept: its step, t = now, due capped 30 days after it');
    assert.deepEqual(O.norm(JSON.parse(JSON.stringify(m))).lines[id], m.lines[id], 'a load after the merge keeps it');
    assert.equal(O.isDue(m, id, day(30) - 1), false); assert.equal(O.isDue(m, id, day(30)), true, 'due at the latest 30 days from now');
  }
  // what is not a real record is still dropped
  for (const x of [{ step: 5, due: 1e300, t: ahead }, { step: 5, due: Infinity, t: ahead }, { step: 'x', due: day(1, ahead), t: ahead }, { step: 1, due: day(1, ahead), t: '9' }, { step: 1, due: day(40, ahead), t: ahead }])
    assert.equal(O.merge({ lines: { [id]: x }, pick: {} }, null, NOW).lines[id], undefined, JSON.stringify(x));
  // the round 1 rule stays: before any merge, a due more than 31 days after now reads as due now
  assert.equal(O.isDue(bad, id, NOW), true);
  // a tick's time is not touched
  assert.deepEqual(O.merge({ lines: {}, pick: { [id]: { on: false, t: ahead } } }, null, NOW).pick[id], { on: false, t: ahead });
});

test('fix round 2, item 2: a line id that is also a name on every object (toString, valueOf) merges like any other', () => {
  const a = { lines: { toString: { step: 1, due: day(1), t: NOW }, valueOf: { step: 2, due: day(3), t: NOW - DAY } }, pick: { hasOwnProperty: { on: false, t: 5 } } };
  const b = { lines: { valueOf: { step: 0, due: day(1), t: NOW } }, pick: { toString: { on: false, t: 7 } } };
  for (const m of [O.merge(null, a), O.merge(a, null)]) { assert.deepEqual(m.lines, a.lines); assert.deepEqual(m.pick, a.pick); }
  const m = O.merge(a, b);
  assert.deepEqual(m.lines, { toString: a.lines.toString, valueOf: b.lines.valueOf }); assert.deepEqual(m.pick, { hasOwnProperty: a.pick.hasOwnProperty, toString: b.pick.toString });
  assert.deepEqual(O.merge(b, a), m); assert.deepEqual(O.merge(b, a, NOW + 1), m);
});

test('fix round 1, item 3: the mistakes count stops at 999, as the saved set’s check allows', () => {
  const r = O.record(O.norm(null), IDS[0], 5000, NOW);
  assert.deepEqual(r.res, { mistakes: 999, days: 1 }); assert.equal(O.line(r.res), '999 mistakes. This one comes back tomorrow.');
  assert.equal(O.record(O.norm(null), IDS[0], 999, NOW).res.mistakes, 999); assert.equal(O.record(O.norm(null), IDS[0], 1e300, NOW).res.mistakes, 999);
});

test('fix round 1, item 5: __proto__, constructor and prototype are never line ids', () => {
  const raw = JSON.parse('{"lines":{"__proto__":{"step":1,"due":5,"t":9},"constructor":{"step":1,"due":5,"t":9},"prototype":{"step":1,"due":5,"t":9},"ok_1":{"step":1,"due":5,"t":9}},"pick":{"__proto__":{"on":false,"t":1},"constructor":{"on":false,"t":1}}}');
  const o = O.norm(raw);
  assert.deepEqual(Object.keys(o.lines), ['ok_1']); assert.deepEqual(Object.keys(o.pick), []);
  assert.equal(Object.getPrototypeOf(o.lines), Object.prototype); assert.equal(Object.getPrototypeOf(o.pick), Object.prototype); assert.equal({}.step, undefined);
  for (const id of ['__proto__', 'constructor', 'prototype', 'toString']) {
    assert.equal(O.picked(o, id), true, id);
    if (id !== 'toString') { assert.deepEqual(O.setPick(o, id, false, NOW), o, id); assert.equal(O.record(o, id, 0, NOW).res, null, id); assert.equal(O.isDue(o, id, NOW), false, id); }
  }
  assert.ok(O.record(o, 'toString', 0, NOW).res, 'an odd but harmless name is a line like any other'); assert.equal(O.isDue(o, 'toString', NOW), true);
  const m = O.merge(raw, raw); assert.deepEqual(Object.keys(m.lines), ['ok_1']); assert.equal(Object.getPrototypeOf(m.lines), Object.prototype);
});

test('criterion 9 (OT-D17): the profile: a save from before the update reads as 7 picked, none tried; migrate keeps the state; merge follows the rule', () => {
  const old = { v: 5, level: 'club', rating: 1300, rn: 4, games: [], puz: {}, course: {}, days: {}, reviewed: [], t: 5, mist: [] };
  const p = P.migrate(old);
  assert.deepEqual(p.open, { lines: {}, pick: {} }); assert.equal(O.due(p.open, BOOK, NOW).length, 7);
  assert.deepEqual(P.blank().open, { lines: {}, pick: {} });
  assert.deepEqual(P.migrate(Object.assign({}, old, { open: 'broken' })).open, { lines: {}, pick: {} });
  const st = { lines: { [IDS[0]]: { step: 2, due: day(3), t: NOW } }, pick: { [IDS[1]]: { on: false, t: NOW } } };
  assert.deepEqual(P.migrate(Object.assign({}, old, { open: st })).open, st);
  assert.deepEqual(JSON.parse(JSON.stringify(P.migrate(Object.assign({}, old, { open: st })))).open, st, 'a backup keeps it');
  const phone = Object.assign({}, old, { t: 100, open: { lines: { [IDS[0]]: { step: 1, due: day(1), t: NOW - DAY }, [IDS[2]]: { step: 4, due: day(14), t: NOW } }, pick: { [IDS[1]]: { on: false, t: NOW } } } });
  const cloud = Object.assign({}, old, { t: 900, open: { lines: { [IDS[0]]: { step: 2, due: day(3), t: NOW }, [IDS[2]]: { step: 0, due: day(-1), t: NOW - 2 * DAY } }, pick: { [IDS[1]]: { on: true, t: NOW - 60000 }, [IDS[3]]: { on: false, t: 50 } } } });
  const m = P.merge(phone, cloud);
  assert.deepEqual(m.open.lines, { [IDS[0]]: cloud.open.lines[IDS[0]], [IDS[2]]: phone.open.lines[IDS[2]] }, 'whichever phone tried it later, not the newer save');
  assert.deepEqual(m.open.pick, { [IDS[1]]: phone.open.pick[IDS[1]], [IDS[3]]: cloud.open.pick[IDS[3]] });
  assert.deepEqual(P.merge(phone, old).open, P.migrate(phone).open, 'a copy from before the update undoes nothing');
  assert.deepEqual(P.merge(old, cloud).open, P.migrate(cloud).open);
  assert.equal(P.V, 5); assert.equal(m.rating, 1300, 'criterion 8: nothing else moves');
});

test('a counted line’s result line is saved with a waiting set, and comes back checked (a restart shows the same words)', () => {
  const facts = { unit: () => null, puzzle: () => false, quiz: () => false, book: (id) => IDS.includes(id), fen: () => true, trainOpen: true };
  const set = (o) => Object.assign({ kind: 'book', title: 'Your openings', count: 2, i: 0, right: 1, wrong: 0, counted: true, ok: true, items: IDS.slice(0, 2) }, o);
  const e = F.entryOf({ set: set({ rhy: [0, 3] }) });
  assert.deepEqual(e.rhy, [0, 3]); assert.equal(F.entryOk('train', e, facts), true);
  assert.deepEqual(F.readResume(JSON.parse(JSON.stringify(F.writeResume({ learn: null, train: e }))), facts).train, e);
  assert.ok(!('rhy' in F.entryOf({ set: set({}) })), 'practice: today’s message');
  assert.ok(!('rhy' in F.entryOf({ set: set({ counted: false, right: 0, rhy: [0, 3] }) })), 'only with a counted line');
  for (const bad of [[0], [0, 0], [-1, 1], [1.5, 1], ['1', 1], [0, 31], 'x', {}, [2, 3]]) assert.equal(F.entryOk('train', Object.assign({}, e, { rhy: bad }), facts), false, JSON.stringify(bad));
  assert.equal(F.entryOk('train', Object.assign({}, e, { rhy: [2, 1] }), facts), true);
  assert.equal(F.entryOk('train', Object.assign({}, F.entryOf({ set: { kind: 'puzzles', title: 'T', count: 1, i: 0, right: 1, wrong: 0, counted: true, ok: true, items: ['p1'] } }), { rhy: [0, 1] }), Object.assign({}, facts, { puzzle: () => true })), false, 'an opening line’s only');
});

test('criterion 11 (OT-D19): the built app loads the rules before the profile, src and www match, and the module has no network code', () => {
  const html = read('www/index.html');
  assert.ok(html.indexOf('js/openings.js') > -1 && html.indexOf('js/openings.js') < html.indexOf('js/profile.js'));
  for (const f of ['openings.js', 'profile.js', 'flow.js', 'app.js', 'course.js']) assert.equal(read('www/js/' + f), read('src/js/' + f), f);
  assert.doesNotMatch(read('src/js/openings.js'), /fetch\(|XMLHttpRequest|WebSocket|import\(|document\.|localStorage/, 'pure: no network, no DOM');
});

test('criterion 8 (OT-D16): the drill’s own counting is as before: the rhythm’s step never touches the rating or the set’s score', () => {
  const app = read('src/js/app.js'), done = app.slice(app.indexOf('function bookDone()'), app.indexOf('function puzzleHintData()'));
  assert.ok(done.includes('s.ok = B.mistakes === 0; if (B.mistakes === 0) s.right++; else s.wrong++;'), 'the score line is today’s');
  assert.ok(!/prof\.rating|prof\.rn|dayRec|prof\.puz/.test(done), 'no rating, no puzzle record, no day count');
});
