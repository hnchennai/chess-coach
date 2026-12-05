// Unit tests for slice U3, Delight (docs/specs/delight.product.md, U3-D1 to U3-D10, acceptance criteria 1 to 9):
// www/js/delight.js (which sound a move makes, which moves are a single move, the buzz rule, the slide's pieces, where the
// stars go, the sound engine through a fake AudioContext, the buzz through a fake navigator.vibrate), the two new settings in
// www/js/profile.js (on for everyone who never set them, newest wins in a merge), and scripts/android-u3.sh (VIBRATE).
// Run: node --test tests/u3.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { Chess } = require('../www/vendor/chess.js');
const D = require('../www/js/delight.js');
const P = require('../www/js/profile.js');

const after = (sans) => { const g = new Chess(); sans.forEach((s) => g.move(s)); return g; };
const lastOf = (sans) => { const g = after(sans); return g.history({ verbose: true }).slice(-1)[0]; };

/* ---------- criterion 2: one sound per move, check > capture > move ---------- */
test('AC2: a quiet move is the move sound, a capture the capture sound, a check the check sound', () => {
  assert.equal(D.soundOf(lastOf(['e4'])), 'move');
  assert.equal(D.soundOf(lastOf(['e4', 'd5', 'exd5'])), 'capture');
  assert.equal(D.soundOf(lastOf(['e4', 'e5', 'Bc4', 'Nc6', 'Bxf7+'])), 'check', 'a capture that gives check is the check sound');
  assert.equal(D.soundOf(lastOf(['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'])), 'check', 'mate is a check too');
  assert.equal(D.soundOf(lastOf(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O'])), 'move', 'castling');
  assert.equal(D.soundOf(lastOf(['e4', 'a6', 'e5', 'd5', 'exd6'])), 'capture', 'en passant');
});

/* ---------- U3-D8: a single move sounds and slides; a jump of many moves does not ---------- */
test('U3-D8: oneMove finds the one legal move between two positions, and nothing for a jump', () => {
  const a = after(['e4', 'e5']).fen(), b = after(['e4', 'e5', 'Nf3']).fen(), c = after(['e4', 'e5', 'Nf3', 'Nc6']).fen();
  const m = D.oneMove(Chess, a, b);
  assert.deepEqual([m.from, m.to, m.san], ['g1', 'f3', 'Nf3']);
  assert.equal(D.oneMove(Chess, a, c), null, 'two moves at once');
  assert.equal(D.oneMove(Chess, c, a), null, 'a take back');
  assert.equal(D.oneMove(Chess, b, a), null, 'one move back');
  assert.equal(D.oneMove(Chess, a, a), null, 'no change');
  assert.equal(D.oneMove(Chess, new Chess().fen(), after(['d4', 'd5', 'c4']).fen()), null, 'a new position');
  assert.equal(D.oneMove(Chess, null, a), null); assert.equal(D.oneMove(Chess, a, ''), null);
  // a lesson's next step written with the other side to move still counts (only the pieces are compared)
  const lessonNext = b.replace(' b ', ' w ');
  assert.equal(D.oneMove(Chess, a, lessonNext).san, 'Nf3');
  assert.equal(D.oneMove(Chess, '8/8/8/8/8/8/8/8 w - - 0 1', a), null, 'a broken position never throws');
});

/* ---------- U3-D9, criterion 3: the buzz is for a capture in a game, a puzzle or a drill, by either side ---------- */
test('AC3: a capture buzzes in a game, a friend game, a puzzle, a drill, an opening drill and the level check; never in a review or a lesson', () => {
  const cap = lastOf(['e4', 'd5', 'exd5']), quiet = lastOf(['e4']);
  ['play', 'friend', 'puzzle', 'drill', 'book', 'placement'].forEach((mode) => assert.equal(D.buzzes(mode, cap), true, mode));
  ['review', 'lesson', 'squares', 'reach', 'quiz', undefined].forEach((mode) => assert.equal(D.buzzes(mode, cap), false, String(mode)));
  assert.equal(D.buzzes('play', quiet), false, 'a quiet move');
  assert.equal(D.buzzes('play', lastOf(['e4', 'a6', 'e5', 'd5', 'exd6'])), true, 'en passant');
});

/* ---------- criterion 6: castling slides both pieces; the taken piece's square ---------- */
test('AC6: the pieces that slide: one, or the king and the rook when castling; the square of the taken piece', () => {
  assert.deepEqual(D.slidePairs(lastOf(['e4'])), [['e2', 'e4']]);
  assert.deepEqual(D.slidePairs(lastOf(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O'])), [['e1', 'g1'], ['h1', 'f1']]);
  assert.deepEqual(D.slidePairs(lastOf(['d4', 'd5', 'Nc3', 'Nc6', 'Bf4', 'Bf5', 'Qd2', 'Qd7', 'O-O-O'])), [['e1', 'c1'], ['a1', 'd1']]);
  assert.deepEqual(D.slidePairs(lastOf(['e4', 'e5', 'Nf3', 'Nf6', 'Be2', 'Be7', 'd3', 'O-O'])), [['e8', 'g8'], ['h8', 'f8']], 'black castles');
  assert.equal(D.takenSq(lastOf(['e4'])), null);
  assert.equal(D.takenSq(lastOf(['e4', 'd5', 'exd5'])), 'd5');
  assert.equal(D.takenSq(lastOf(['e4', 'a6', 'e5', 'd5', 'exd6'])), 'd5', 'en passant: the pawn beside');
});

/* ---------- criterion 5: the stars sit outside the squares ---------- */
const boxOf = (s, size) => ({ l: s.x - size / 2, t: s.y - size / 2, r: s.x + size / 2, b: s.y + size / 2 });
const hits = (a, r) => a.l < r.right && a.r > r.left && a.t < r.bottom && a.b > r.top;
test('AC5: every star is outside the board, on every side that has room, and on the screen', () => {
  const cases = [
    { r: { left: 0, top: 108, right: 360, bottom: 468, width: 360, height: 360 }, vw: 360, vh: 800, sides: ['t', 'b'] }, // phone, edge to edge
    { r: { left: 148, top: 195, right: 726, bottom: 773, width: 578, height: 578 }, vw: 1280, vh: 900, sides: ['t', 'b', 'l', 'r'] }, // desktop
    { r: { left: 284, top: 30, right: 631, bottom: 377, width: 347, height: 347 }, vw: 915, vh: 412, sides: ['t', 'b', 'l', 'r'] }, // sideways full screen
    { r: { left: 0, top: 0, right: 412, bottom: 412, width: 412, height: 412 }, vw: 412, vh: 915, sides: ['b'] } // touching the top
  ];
  for (const c of cases) {
    const size = 18, spots = D.starSpots(c.r, c.vw, c.vh, size);
    assert.ok(spots.length >= 6, 'enough stars: ' + spots.length);
    assert.ok(D.REACH >= 1.3, 'room for a star at its largest while it bursts (the CSS: scale 1.1 turned 12 degrees, 1.1 x (cos 12 + sin 12) = 1.31)');
    for (const s of spots) {
      const b = boxOf(s, size * D.REACH); // the star at its largest, while it bursts
      assert.ok(!hits(b, c.r), 'a star covers a square: ' + JSON.stringify(s) + ' in ' + JSON.stringify(c.r));
      assert.ok(b.l >= 0 && b.t >= 0 && b.r <= c.vw && b.b <= c.vh, 'on the screen: ' + JSON.stringify(b));
      assert.ok(s.dx * (s.x - (c.r.left + c.r.right) / 2) >= 0 && s.dy * (s.y - (c.r.top + c.r.bottom) / 2) >= 0, 'it flies outward, never over the board');
    }
    const side = (s) => (s.y < c.r.top ? 't' : s.y > c.r.bottom ? 'b' : s.x < c.r.left ? 'l' : 'r');
    assert.deepEqual([...new Set(spots.map(side))].sort(), c.sides.slice().sort(), 'sides with room: ' + JSON.stringify(c.r));
  }
  assert.deepEqual(D.starSpots({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }, 100, 100, 18), [], 'no room anywhere: no stars');
  assert.deepEqual(D.starSpots({ left: 20, top: 20, right: 120, bottom: 120, width: 100, height: 100 }, 140, 140, 18), [], 'a gap thinner than a whole star: none there');
});

/* ---------- the sound engine, through a fake AudioContext (criteria 2, 8, 9) ---------- */
function fakeAudio(o) {
  o = o || {};
  const rec = { made: 0, starts: [], oscs: [], resumes: 0, suspends: 0 };
  class Param { setValueAtTime() {} exponentialRampToValueAtTime() {} linearRampToValueAtTime() {} cancelScheduledValues(t) { this.cut = t; } setTargetAtTime() {} }
  class Node { constructor() { this.gain = new Param(); this.frequency = new Param(); this.Q = new Param(); } connect() {} }
  class Osc extends Node { start(t) { this.t0 = t; rec.starts.push(t); rec.oscs.push(this); } stop(t) { this.end = t; } }
  class Ctx {
    constructor() { if (o.throws) throw new Error('no audio'); rec.made++; this.state = o.state || 'running'; this.currentTime = 0; this.destination = new Node(); }
    createOscillator() { return new Osc(); } createGain() { return new Node(); } createBiquadFilter() { return new Node(); }
    resume() { rec.resumes++; this.state = 'running'; return Promise.resolve(); } suspend() { rec.suspends++; this.state = 'suspended'; return Promise.resolve(); }
  }
  return { rec, Ctx };
}
function env(o) {
  o = o || {};
  const a = fakeAudio(o), vib = [];
  const doc = { hidden: !!o.hidden, visibilityState: o.hidden ? 'hidden' : 'visible', ls: {}, addEventListener(n, f) { (this.ls[n] = this.ls[n] || []).push(f); } };
  globalThis.document = doc;
  Object.defineProperty(globalThis, 'navigator', { value: Object.assign(o.noVibrate ? {} : { vibrate(ms) { vib.push(ms); return true; } }, { userActivation: { hasBeenActive: !o.untouched } }), configurable: true, writable: true });
  delete globalThis.AudioContext; delete globalThis.webkitAudioContext;
  if (!o.noAudio) globalThis.AudioContext = a.Ctx;
  const set = { sound: o.sound !== false, buzz: o.buzz !== false, android: o.android !== false, still: !!o.still };
  D.reset({ sound: () => set.sound, buzz: () => set.buzz, android: () => set.android, still: () => set.still });
  D.log.length = 0;
  return { a, vib, doc, set };
}
const kinds = () => D.log.map((x) => x.kind);

/* ---------- fix round 1, fix 2: a new move sound replaces the one playing; nothing is ever delayed ---------- */
test('Fix 2: a move sound during another starts at once and cuts the old one short (about 10 ms fade); never queued', () => {
  const e = env(); D.unlock(); const c = () => e.a.rec;
  const ctx = { set t(v) { D._ctx().currentTime = v; } };
  D.play('check'); const first = c().oscs.slice();
  ctx.t = 0.05; D.play('move');
  const second = c().oscs.slice(first.length);
  assert.ok(Math.min(...second.map((o) => o.t0)) <= 0.05 + 0.03, 'starts within 30 ms: ' + second.map((o) => o.t0));
  for (const o of first) assert.ok(o.end <= 0.05 + 0.03, 'the check sound is cut: ends ' + o.end);
  // twelve fast steps: each starts at once, and the last ends soon after the last step
  const n0 = c().oscs.length;
  for (let i = 0; i < 12; i++) { ctx.t = 0.1 + i * 0.04; D.play(i % 3 ? 'move' : 'capture'); }
  const all = c().oscs.slice(n0);
  for (let i = 0; i < all.length; i++) assert.ok(all[i].t0 <= 0.1 + 0.04 * 11 + 0.03 + 0.06);
  const last = 0.1 + 11 * 0.04;
  assert.ok(Math.max(...all.map((o) => o.end)) <= last + 0.2, 'nothing plays 0.2 s after the last step: ' + Math.max(...all.map((o) => o.end)));
  const logged = D.log.filter((x) => SOUNDS3.includes(x.kind));
  assert.ok(logged.every((x) => x.delay <= 0.03), 'every logged sound started at once');
});
test('Fix 2: a move sound during the chime is skipped, never cut into it', () => {
  const e = env(); D.unlock();
  D.play('check'); const n = e.a.rec.oscs.length; D.play('chime');
  const chime = e.a.rec.oscs.slice(n);
  D._ctx().currentTime = 0.4; assert.equal(D.play('move'), false, 'skipped while the chime rings');
  for (const o of chime) assert.ok(o.end >= o.t0 + 0.3, 'the chime is not cut');
  D._ctx().currentTime = 1.2; assert.equal(D.play('move'), true, 'after it, as usual');
});
const SOUNDS3 = ['move', 'capture', 'check'];

/* ---------- fix round 1, Q5: which sets cheer ---------- */
test('Q5: a set with no pass mark cheers when at least half was solved; a pass-mark set when passed; never "Almost there"', () => {
  assert.equal(D.setCheers({ right: 0, count: 10, pass: null }), false, '0 of 10');
  assert.equal(D.setCheers({ right: 4, count: 10, pass: null }), false, '4 of 10');
  assert.equal(D.setCheers({ right: 5, count: 10, pass: null }), true, '5 of 10');
  assert.equal(D.setCheers({ right: 1, count: 1 }), true);
  assert.equal(D.setCheers({ right: 0, count: 1 }), false);
  assert.equal(D.setCheers({ right: 8, count: 10, pass: 8 }), true, 'passed');
  assert.equal(D.setCheers({ right: 7, count: 10, pass: 8 }), false, '"Almost there"');
  assert.equal(D.setCheers({ right: 0, count: 0, pass: null }), false, 'an empty set');
});

/* ---------- fix round 1, fix 1: the stars keep off every button and text near the board ---------- */
test('Fix 1: no star (at its largest, flying out) overlaps a button or text block given to avoid; fewer stars, or none, if need be', () => {
  const r = { left: 0, top: 108, right: 360, bottom: 468, width: 360, height: 360 }, size = 18;
  const avoid = [{ left: 0, top: 60, right: 360, bottom: 100 }, { left: 0, top: 476, right: 360, bottom: 540 }];
  assert.deepEqual(D.starSpots(r, 360, 800, size, avoid), [], 'a full row above and the bubble below: no stars');
  const some = [{ left: 0, top: 60, right: 200, bottom: 100 }];
  const spots = D.starSpots(r, 360, 800, size, some);
  assert.ok(spots.length > 0, 'room at the right of the top row and under the board');
  for (const s of spots) {
    const b = boxOf(s, size * D.REACH), fly = { l: b.l - D.FLY, t: b.t - D.FLY, r: b.r + D.FLY, b: b.b + D.FLY };
    for (const a of some) assert.ok(!hits(fly, a), JSON.stringify(s));
  }
});
test('Fix round 2, Q6: the stars find the free gaps between buttons and words (candidates every star or so), and never crowd each other', () => {
  const r = { left: 0, top: 108, right: 360, bottom: 468, width: 360, height: 360 }, size = 16;
  const avoid = [{ left: 0, top: 60, right: 120, bottom: 100 }, { left: 240, top: 60, right: 360, bottom: 100 }, { left: 60, top: 480, right: 360, bottom: 530 }];
  const spots = D.starSpots(r, 360, 800, size, avoid);
  assert.ok(spots.some((x) => x.y < r.top && x.x > 120 && x.x < 240), 'a star in the gap above: ' + JSON.stringify(spots));
  assert.ok(spots.length >= 4, 'at least 4: ' + spots.length);
  assert.ok(spots.length <= D.MAX_STARS, 'never more than ' + D.MAX_STARS);
  for (const a of spots) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= size * D.REACH, 'stars apart');
});
test('Fix 5: no buzz before the first tap (the browser would block it and say so)', () => {
  const e = env(); navigator.userActivation = { hasBeenActive: false };
  assert.equal(D.buzz(), false); assert.deepEqual(e.vib, []);
  navigator.userActivation.hasBeenActive = true; assert.equal(D.buzz(), true);
});

test('AC9: before the first tap nothing is made and nothing plays (the browser\u2019s autoplay rule: no warning)', () => {
  let e = env({ untouched: true });
  assert.equal(D.play('move'), false); assert.equal(e.a.rec.made, 0);
  // a browser that reports user activation: made only once the page has been touched
  e = env(); navigator.userActivation = { hasBeenActive: false };
  D.unlock(); assert.equal(e.a.rec.made, 0, 'a key like Escape is no activation');
  navigator.userActivation.hasBeenActive = true;
  assert.equal(D.play('move'), true, 'touched (sticky activation): it plays'); assert.equal(e.a.rec.made, 1);
});
test('AC2: each sound plays once per call, through one AudioContext, made on the first tap', () => {
  const e = env();
  assert.equal(e.a.rec.made, 0, 'nothing is made before a tap');
  D.unlock();
  assert.equal(e.a.rec.made, 1);
  ['move', 'capture', 'check', 'chime'].forEach((k, i) => { D._ctx().currentTime = i; assert.equal(D.play(k), true, k); });
  D._ctx().currentTime = 9; D.unlock(); D.play('move');
  assert.equal(e.a.rec.made, 1, 'one AudioContext only');
  assert.deepEqual(kinds(), ['move', 'capture', 'check', 'chime', 'move']);
  assert.ok(e.a.rec.starts.length >= 5, 'oscillators started');
  assert.equal(D.play('wrong'), false, 'U3-D3: no other sound exists (a wrong answer has none)');
});

test('AC4, fix round 2 fix 4: the chime starts about 120 ms after the winning move sound, cutting its tail; never two at once; ends by about 0.75 s', () => {
  const e = env(); D.unlock();
  D.play('check'); const n = e.a.rec.oscs.length, start = Math.min(...e.a.rec.starts);
  D.play('chime');
  const chime = e.a.rec.oscs.slice(n), c0 = Math.min(...chime.map((o) => o.t0));
  assert.ok(c0 - start <= 0.121 && c0 - start >= 0.1, 'the chime starts about 120 ms after the move sound: ' + (c0 - start));
  for (const o of e.a.rec.oscs.slice(0, n)) assert.ok(o.end <= c0 + 0.02, 'the check sound is faded out as the chime starts: ' + o.end);
  assert.ok(Math.max(...chime.map((o) => o.end)) - start <= 0.75, 'over by about 0.75 s: ' + (Math.max(...chime.map((o) => o.end)) - start));
  assert.ok(D.LEN.chime >= 0.45 && D.LEN.chime <= 0.75, 'about 0.6 s: ' + D.LEN.chime);
  assert.ok(D.LEN.move <= 0.2 && D.LEN.capture <= 0.2 && D.LEN.check <= 0.35, 'move sounds are short');
});

test('AC8: Sounds off: nothing plays and no AudioContext is made; on again: it plays', () => {
  const e = env({ sound: false });
  D.unlock(); assert.equal(D.play('move'), false); assert.equal(D.play('chime'), false);
  assert.equal(e.a.rec.made, 0); assert.deepEqual(kinds(), []);
  e.set.sound = true; D.unlock(); assert.equal(D.play('move'), true);
});

test('AC8: no sound while the page is hidden (background, screen off); the context is suspended and comes back', () => {
  const e = env(); D.unlock();
  e.doc.hidden = true; e.doc.visibilityState = 'hidden'; e.doc.ls.visibilitychange.forEach((f) => f());
  assert.equal(e.a.rec.suspends, 1, 'suspended when hidden');
  assert.equal(D.play('move'), false); assert.equal(D.play('chime'), false);
  assert.deepEqual(kinds(), []);
  e.doc.hidden = false; e.doc.visibilityState = 'visible'; e.doc.ls.visibilitychange.forEach((f) => f());
  assert.ok(e.a.rec.resumes >= 1, 'resumed when visible');
  assert.equal(D.play('move'), true);
});

test('AC8: a context still waiting for a tap plays nothing late: the sound is skipped, not queued', () => {
  const e = env({ state: 'suspended' });
  D.unlock(); // the tap resumes it
  assert.equal(D.play('move'), true);
  const f = env({ state: 'suspended' });
  globalThis.AudioContext.prototype.resume = function () { f.a.rec.resumes++; return Promise.resolve(); }; // a browser that refuses
  D.unlock();
  assert.equal(D.play('move'), false); assert.equal(f.a.rec.starts.length, 0);
});

test('AC9: a browser without sound: the app goes on silently, with no error', () => {
  env({ noAudio: true });
  assert.doesNotThrow(() => { D.unlock(); assert.equal(D.play('move'), false); assert.equal(D.play('chime'), false); });
  env({ throws: true });
  assert.doesNotThrow(() => { D.unlock(); assert.equal(D.play('capture'), false); });
  assert.deepEqual(kinds(), []);
});

test('AC3: the buzz is one short vibration (40 ms) on Android with Vibration on; never on the web, when off or hidden', () => {
  let e = env(); assert.equal(D.buzz(), true); assert.deepEqual(e.vib, [40]); assert.deepEqual(kinds(), ['buzz']);
  e = env({ buzz: false }); assert.equal(D.buzz(), false); assert.deepEqual(e.vib, []);
  e = env({ android: false }); assert.equal(D.buzz(), false); assert.deepEqual(e.vib, []);
  e = env({ hidden: true }); assert.equal(D.buzz(), false); assert.deepEqual(e.vib, []);
  e = env({ noVibrate: true }); assert.doesNotThrow(() => assert.equal(D.buzz(), false));
  e = env({ sound: false }); assert.equal(D.buzz(), true, 'scenario 7: Sounds off, Vibration still buzzes');
});

test('AC7: reduce motion: sounds and the buzz still work; the cheer is the chime only', () => {
  const e = env({ still: true }); D.unlock();
  assert.equal(D.play('move'), true); assert.equal(D.buzz(), true);
  D.cheer({});
  assert.deepEqual(kinds(), ['move', 'buzz', 'chime', 'cheer']);
  assert.equal(D.log[D.log.length - 1].moving, false, 'no stars, no jump');
});

/* ---------- criterion 1: Sounds and Vibration in the profile ---------- */
test('AC1: Sounds and Vibration are on for a new player and for a save from before U3; off stays off', () => {
  assert.equal(P.blank().sound, true); assert.equal(P.blank().buzz, true);
  for (const old of [{ v: 5, level: 'club' }, { v: 4, games: [] }, { v: 5, sound: null, buzz: 'x' }]) {
    const m = P.migrate(old); assert.equal(m.sound, true, JSON.stringify(old)); assert.equal(m.buzz, true, JSON.stringify(old));
  }
  const off = P.migrate({ v: 5, sound: false, buzz: false });
  assert.deepEqual([off.sound, off.buzz], [false, false]);
  const again = P.migrate(JSON.parse(JSON.stringify(off)));
  assert.deepEqual([again.sound, again.buzz], [false, false], 'survives a save and a load');
  assert.equal(P.V, 5, 'no shape change: the version stays');
});

test('AC1: the cloud save: newest wins for Sounds and Vibration, each on its own; a copy that never had them changes nothing', () => {
  const a = { v: 5, sound: false, buzz: true, t: 10 }, b = { v: 5, sound: true, buzz: false, t: 20 };
  let m = P.merge(a, b); assert.deepEqual([m.sound, m.buzz], [true, false], 'cloud newer');
  m = P.merge(b, a); assert.deepEqual([m.sound, m.buzz], [true, false], 'device newer');
  m = P.merge({ v: 5, sound: false, buzz: false, t: 10 }, { v: 5, t: 99 }); assert.deepEqual([m.sound, m.buzz], [false, false], 'an older app’s newer copy does not undo a choice');
  m = P.merge({ v: 5, t: 99 }, { v: 5, sound: false, buzz: false, t: 10 }); assert.deepEqual([m.sound, m.buzz], [false, false], 'the device never set them: the cloud choice');
  m = P.merge({ v: 5, t: 1 }, null); assert.deepEqual([m.sound, m.buzz], [true, true]);
});

/* ---------- U3-D2: VIBRATE in the Android manifest (scripts/android-u3.sh) ---------- */
const SCRIPT = path.join(__dirname, '../scripts/android-u3.sh');
const MAN = '<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n\n    <application android:label="@string/app_name">\n    </application>\n\n    <uses-permission android:name="android.permission.INTERNET" />\n</manifest>\n';
const VIB = '<uses-permission android:name="android.permission.VIBRATE" />';
const sh = (...a) => { try { return { code: 0, out: cp.execFileSync('sh', [SCRIPT, ...a], { encoding: 'utf8', stdio: 'pipe' }) }; } catch (e) { return { code: e.status, out: String(e.stdout) + String(e.stderr) }; } };
function tree(m) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'u3-')); fs.mkdirSync(path.join(d, 'app/src/main'), { recursive: true }); if (m != null) fs.writeFileSync(path.join(d, 'app/src/main/AndroidManifest.xml'), m); return d; }
const man = (d) => fs.readFileSync(path.join(d, 'app/src/main/AndroidManifest.xml'), 'utf8');

test('U3-D2: android-u3.sh adds the normal VIBRATE permission once, inside <manifest>; safe to run twice', () => {
  const d = tree(MAN);
  let r = sh(d); assert.equal(r.code, 0, r.out);
  assert.equal(man(d).split(VIB).length - 1, 1);
  assert.match(man(d), /VIBRATE" \/>\s*<\/manifest>\s*$/);
  r = sh(d); assert.equal(r.code, 0, r.out);
  assert.equal(man(d).split(VIB).length - 1, 1, 'still once');
  assert.equal(man(d).replace('    ' + VIB + '\n', ''), MAN, 'nothing else changes');
  r = sh(tree(null)); assert.notEqual(r.code, 0, 'no manifest: the step fails'); assert.match(r.out, /not found/);
});

test('U3-D2: android-u3.sh --check-merged needs VIBRATE in the merged manifest', () => {
  const d = tree(MAN), mdir = path.join(d, 'app/build/intermediates/merged_manifests/release');
  fs.mkdirSync(mdir, { recursive: true });
  fs.writeFileSync(path.join(mdir, 'AndroidManifest.xml'), MAN);
  let r = sh('--check-merged', d); assert.notEqual(r.code, 0, 'missing: fails'); assert.match(r.out, /VIBRATE/);
  fs.writeFileSync(path.join(mdir, 'AndroidManifest.xml'), MAN.replace('</manifest>', '    ' + VIB + '\n</manifest>'));
  r = sh('--check-merged', d); assert.equal(r.code, 0, r.out);
});

test('U3-D2: the CI workflow runs android-u3.sh after cap add and checks the merged manifest', () => {
  const y = fs.readFileSync(path.join(__dirname, '../.github/workflows/build-apk.yml'), 'utf8');
  assert.ok(y.indexOf('sh scripts/android-u3.sh android') > y.indexOf('npx cap add android'), 'set-up step');
  assert.ok(y.indexOf('sh scripts/android-u3.sh --check-merged android') > y.indexOf('assembleRelease'), 'check after Gradle');
});

/* ---------- the build loads delight.js before app.js ---------- */
test('the build loads js/delight.js on the web and on Android, before app.js', () => {
  const html = fs.readFileSync(path.join(__dirname, '../www/index.html'), 'utf8');
  const i = html.indexOf('<script src="js/delight.js"></script>');
  assert.ok(i > -1 && i < html.indexOf('js/app.js') && i > html.indexOf('js/coach3d.js'));
});
