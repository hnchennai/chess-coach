// E2E for slice LM1, Learn from your mistakes (docs/specs/learn-from-mistakes.product.md): LM-D1 to LM-D14, scenarios 1 to 11,
// acceptance criteria 1 to 12 (a friend game, scenario 12, is in tests/lm1.test.js: it needs the Android friend server).
// Scenario 11 (offline): the runner fails any case in which a request leaves the app's own files; mistakes.js has no network code.
// Deterministic: a game is seeded one move before mate with its grades and notes (as the app saves them on every move), and
// the player's last move ends it; a list is seeded in the profile. The engine only judges a plainly wrong move.
// Run: LM1_VP=412x915 node tests/e2e/lm1.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// LM1_VP: 360x800 | 412x915 | 1280x900. LM1_ONLY=<regex> runs matching cases. LM1_SHOTS=<dir> saves screenshots.
// Built on the helpers of g2.spec.js.
const assert = require('assert/strict');
const path = require('path');
const G = require('./g2.spec.js');
const { Chess } = require('../../www/vendor/chess.js');
const { newPage, st, hist, idle, goTab, closeX, endCard, text, resume, prof, club, game, PH, NOW, DAY, PKEY } = G;

const ALL = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }];
const VIEWPORTS = ALL.filter((v) => !process.env.LM1_VP || v.width + 'x' + v.height === process.env.LM1_VP);
const ONLY = process.env.LM1_ONLY ? new RegExp(process.env.LM1_ONLY) : null;
const SHOTS = process.env.LM1_SHOTS || '';
// The spec's "New wording", letter for letter.
const W = { btn: (n) => 'Your mistakes (' + n + ')', title: 'Your mistakes', one: 'Practice your blunder', more: (n) => 'Practice your ' + n + ' blunders',
  open: 'You blundered here in your game. Find a better move.', played: (san) => 'You played ' + san, solved: 'Solved!', alt: 'Solved (another way!)',
  first: 'That is the move. I will ask you once more in 3 days.', second: 'That is the move. You have learned this one.', retry: 'That is the move.', miss: 'Not quite', best: 'The best move was ', tip: 'This one comes back tomorrow.' };

const fenAfter = (sans) => { const g = new Chess(); sans.forEach((m) => assert.ok(g.move(m), m)); return g.fen(); };
const key = (fen) => 'my:' + fen.split(' ').slice(0, 4).join(' ');
const ent = (fen, best, was, o) => Object.assign({ id: key(fen), fen, best, was, t: NOW - DAY, n: 0, ok: 0, due: NOW - DAY, done: false }, o);
const dayStart = (n) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
const dkey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const note = (cls, san, from, to, bs) => ({ side: 'u', cls, san, text: 'A note.', tip: '', tag: null, ev: 0, best: { from, to, san: bs } });
const ENG = { side: 'e', why: [], ev: 0 };
// 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6: White (the player) mates with Qxf7. Move 1 and move 3 were graded blunders, move 2 a mistake.
const SANS = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'];
const START = fenAfter([]), AFTER4 = fenAfter(SANS.slice(0, 4)), MATEPOS = fenAfter(SANS);
const GAME2 = () => game(SANS, { level: 4, ann: { 0: 'blund', 2: 'mist', 4: 'blund' }, notes: { 0: note('blund', 'e4', 'd2', 'd4', 'd4'), 1: ENG, 2: note('mist', 'Bc4', 'g1', 'f3', 'Nf3'), 3: ENG, 4: note('blund', 'Qh5', 'g1', 'f3', 'Nf3'), 5: ENG } });
const GAME1 = () => game(SANS, { level: 4, ann: { 0: 'good', 2: 'mist', 4: 'blund' }, notes: { 0: note('good', 'e4', 'd2', 'd4', 'd4'), 1: ENG, 2: note('mist', 'Bc4', 'g1', 'f3', 'Nf3'), 3: ENG, 4: note('blund', 'Qh5', 'g1', 'f3', 'Nf3'), 5: ENG } });
const GAME0 = () => game(SANS, { level: 4, ann: { 0: 'best', 2: 'mist', 4: 'inacc' }, notes: { 0: { side: 'u', cls: 'best', san: 'e4', text: 'Good.', ev: 0, best: null }, 1: ENG, 2: note('mist', 'Bc4', 'g1', 'f3', 'Nf3'), 3: ENG, 4: note('inacc', 'Qh5', 'g1', 'f3', 'Nf3'), 5: ENG } });
// 4. a3 a6 were played on: White can still mate. 4. a3 was graded a blunder (the mate was there).
const GAMETB = () => game(SANS.concat(['a3', 'a6']), { level: 4, ann: { 0: 'best', 6: 'blund' }, notes: { 0: { side: 'u', cls: 'best', san: 'e4', text: 'Good.', ev: 0, best: null }, 6: note('blund', 'a3', 'h5', 'f7', 'Qxf7#'), 7: ENG } });
// 40 other positions with White to move (after 1. e4 or 1. d4 and each reply), for a full list
const MANY = (() => { const out = []; for (const first of ['e4', 'd4']) { const g = new Chess(); g.move(first); for (const m of g.moves()) { const h = new Chess(); h.move(first); h.move(m); out.push(h.fen()); } } return out; })();
const full = (n, o) => MANY.slice(0, n).map((f, i) => ent(f, 'g1f3', 'a3', Object.assign({ t: NOW - 50 * DAY + i * 1000, due: NOW - 50 * DAY + i * 1000 }, o)));

const settle = (page, ms) => page.waitForTimeout(ms == null ? 400 : ms);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const profNow = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__coach.getProf())));
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), PKEY);
const reload = async (page) => { await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); await settle(page); };
const dueNow = (page) => page.evaluate(() => window.Mistakes.due(window.__coach.getProf().mist, Date.now()).length);
// the board of the open game: wide screens always show it; a phone opens the board screen
async function openGame(page, vp) { if (PH(vp) && (await st(page, 'scr')) !== 'act') { await goTab(page, 'play'); await page.locator('#resumePlay .rs-go, #newBtn').first().click(); } await idle(page); }
async function tap(page, from, to) { await page.locator('#board .sq[data-sq="' + from + '"]').click(); await page.locator('#board .sq[data-sq="' + to + '"]').click(); }
// the player's last move ends the game: it is graded, recorded, and its end card is up
async function mate(page, vp, from, to) {
  if (!PH(vp) && (await st(page, 'tab')) !== 'play') await goTab(page, 'play'); // wide: the end card's buttons are on Play (F-D24)
  await openGame(page, vp); await tap(page, from || 'h5', to || 'f7');
  await page.waitForFunction(() => { const c = window.__coach.st; return c.recorded && !c.busy && !document.getElementById('gameEnd').hidden && !!document.querySelector('#gameEnd .ec-btns'); }, null, { timeout: 90000 });
  await settle(page);
  return endCard(page, '#gameEnd');
}
const toTrain = async (page, vp) => { if (PH(vp) && (await st(page, 'scr')) === 'act') await closeX(page); await goTab(page, 'train'); await settle(page, 250); };
const trainBtn = (page) => page.evaluate(() => {
  const b = document.getElementById('mistakesBtn'), r = b.getBoundingClientRect(), prev = b.previousElementSibling, next = b.nextElementSibling, rr = prev.getBoundingClientRect();
  return { text: b.textContent, disabled: b.disabled, on: b.getClientRects().length > 0, prev: prev.id, prevText: prev.textContent, next: next && next.textContent, h: r.height, prevH: rr.height, left: r.left, right: r.right, vw: window.innerWidth, scrollW: document.documentElement.scrollWidth,
    cls: b.className, row: [...b.parentNode.children].map((e) => e.textContent.replace(/ \(\d+\)/, '')) };
});
// the set's card, as the player reads it
const card = (page) => page.evaluate(() => {
  const c = document.getElementById('sessionCard'), on = (e) => !!e && e.getClientRects().length > 0, tx = (q) => { const e = c.querySelector(q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  const chip = c.querySelector('p:not([class]) .mvc'), s = window.__coach.st;
  return { shown: on(c), eyebrow: tx('.eyebrow'), place: tx('.meta span'), score: tx('.meta span + span'), title: tx('h3'), mv: tx('p.mono'), text: tx('p:not([class])'), tip: tx('p.tip'), plain: tx('p.mvline'), san: chip ? chip.dataset.san : null, said: s.ses && s.ses.msg ? s.ses.msg.mv || null : null,
    fen: s.pz ? s.pz.g.fen() : null, side: s.pz ? s.pz.side : null, done: s.pz ? s.pz.done : null, i: s.ses ? s.ses.i : null, count: s.ses ? s.ses.count : null, rated: s.ses ? s.ses.rated : null };
});
const ready = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'puzzle' && c.pz && !c.pz.wait && !c.busy; }, null, { timeout: 30000 });
const done = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.pz && c.pz.done && !c.busy; }, null, { timeout: 90000 });
const play = async (page, from, to) => { await ready(page); await tap(page, from, to); await done(page); await settle(page, 300); return card(page); };
const next = async (page) => { await G.nextBtn(page).click(); await settle(page, 300); };
const startTrain = async (page, vp) => { await toTrain(page, vp); await page.locator('#mistakesBtn').click(); await ready(page); await settle(page, 300); };
const finished = (page) => page.waitForFunction(() => window.__coach.st.ses && window.__coach.st.ses.finished);
const noDash = (s) => assert.ok(!/—|–/.test(s), 'no dash: ' + s);
// A fake speechSynthesis that records every line (as rs1.spec.js): "nothing is read" and "read once" are real.
function fakeSpeech(voices) {
  const V = window.__v = { said: [], end: null };
  const S = { getVoices() { return voices; }, addEventListener() {}, speak(u) { V.said.push(u.text); V.end = () => { if (u.onend) u.onend({}); }; }, cancel() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: S, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t || ''; };
}
const said = (page) => page.evaluate(() => window.__v.said.slice());

const cases = [
  // ---------- scenarios 1 to 4, criteria 1, 6, 7, 8, 9 ----------
  ['S1 to S4: a game with 2 blunders: the end card’s button, the two puzzles, solved and missed, the words, no rating change, Try again is practice', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12, puz: { m0: { n: 2, ok: 1, box: 0, due: NOW + 9 * DAY } } }), { game: GAME2(), tab: 'play' });
    await page.waitForFunction(() => window.Brain.state() === 'ready', null, { timeout: 60000 });
    assert.deepEqual((await profNow(page)).mist, [], 'LM-D4: nothing is made before the game ends');
    const ec = await mate(page, vp);
    assert.equal(ec.main, 'Review this game', 'the main button stays'); assert.deepEqual(ec.small, [W.more(2), 'New game', 'Home'], 'LM-D8: one more button');
    await shot(page, 'end-' + vp.width);
    const box = await page.evaluate(() => { const b = document.querySelector('#gameEnd [data-act="mistakes"]').getBoundingClientRect(), o = document.querySelector('#gameEnd [data-act="home"]').getBoundingClientRect(); return { l: b.left, r: b.right, h: b.height, oh: o.height, vw: window.innerWidth, sw: document.documentElement.scrollWidth, primaries: document.querySelectorAll('#gameEnd .btn.primary').length }; });
    assert.ok(box.l >= 0 && box.r <= box.vw && box.sw <= box.vw, 'inside the screen, no sideways scroll ' + JSON.stringify(box)); assert.equal(box.h, box.oh, 'as tall as the other small buttons'); assert.equal(box.primaries, 1);
    let p = await profNow(page);
    assert.deepEqual(p.mist.map((e) => [e.fen, e.best, e.was, e.n, e.ok, e.done]), [[START, 'd2d4', 'e4', 0, 0, false], [AFTER4, 'g1f3', 'Qh5', 0, 0, false]], 'criterion 1: one per blunder, the position before it, the graded best move; the mistake made none');
    assert.equal(await dueNow(page), 2); assert.equal(p.rating, 1337); assert.equal(p.games.length, 1);
    const before = { rating: p.rating, rn: p.rn, puz: JSON.stringify(p.puz), day: Object.assign({ puz: 0, solved: 0 }, p.days[dkey()]) };
    // scenario 2: the first puzzle
    await page.locator('#gameEnd [data-act="mistakes"]').click(); await ready(page); await settle(page);
    let c = await card(page);
    assert.equal(c.eyebrow, W.title); assert.equal(c.place, '1 of 2'); assert.equal(c.fen, START); assert.equal(c.side, 'w'); assert.equal(c.plain, null, 'the plain words are a Beginner’s');
    assert.equal(c.title, 'White to move'); assert.equal(c.text, W.open); assert.equal(c.mv, W.played('e4')); assert.equal(c.rated, false);
    assert.ok((await text(page)).includes(W.open), 'on screen'); assert.ok(!/rating/.test(c.score), 'no rating on the set');
    if (!PH(vp)) assert.ok(c.shown);
    await shot(page, 'open-' + vp.width);
    // scenario 3: the saved best move
    c = await play(page, 'd2', 'd4');
    assert.equal(c.title, W.solved); assert.equal(c.text, W.first); assert.equal(c.tip, null);
    p = await profNow(page);
    assert.equal(p.rating, before.rating); assert.equal(p.rn, before.rn); assert.equal(JSON.stringify(p.puz), before.puz, 'criterion 8: nothing in the rated puzzles’ records');
    assert.deepEqual([p.mist[0].n, p.mist[0].ok, p.mist[0].due, p.mist[0].done], [1, 1, dayStart(3), false], 'LM-D11: due again in 3 days');
    assert.equal(p.days[dkey()].puz, before.day.puz + 1, 'criterion 8: the day’s puzzle count sees the try'); assert.equal(p.days[dkey()].solved, before.day.solved + 1);
    assert.equal(await dueNow(page), 1, 'scenario 3: one is left');
    await shot(page, 'solved-' + vp.width);
    // scenario 4: a bad move in the second
    await next(page); await ready(page);
    c = await card(page);
    assert.equal(c.place, '2 of 2'); assert.equal(c.fen, AFTER4); assert.equal(c.said, W.played('Qh5')); assert.equal(c.text, W.open);
    assert.match(c.mv, /^You played \S+h5$/, 'the move line, the piece as a figurine as on every move line of the app: ' + c.mv);
    c = await play(page, 'c4', 'a6'); // the bishop is given away: a plainly bad move
    assert.equal(c.title, W.miss); assert.ok(c.text.startsWith(W.best) && c.text.endsWith('.'), c.text); assert.equal(c.san, 'Nf3'); assert.equal(c.tip, W.tip); assert.equal(c.mv, null);
    p = await profNow(page);
    assert.equal(p.rating, before.rating); assert.equal(p.rn, before.rn); assert.equal(JSON.stringify(p.puz), before.puz);
    assert.deepEqual([p.mist[1].n, p.mist[1].ok, p.mist[1].due, p.mist[1].done], [1, 0, dayStart(1), false], 'LM-D11: due tomorrow');
    assert.equal(p.days[dkey()].puz, before.day.puz + 2); assert.equal(p.days[dkey()].solved, before.day.solved + 1);
    await shot(page, 'missed-' + vp.width);
    // LM-D11: Try again is practice
    await G.retryBtn(page).click(); await settle(page, 300);
    c = await play(page, 'g1', 'f3');
    assert.equal(c.title, W.solved); assert.equal(c.text, W.retry, 'the table, letter for letter'); assert.equal(c.tip, W.tip, 'it still comes back tomorrow');
    const q = await profNow(page);
    assert.deepEqual(q.mist, p.mist, 'criterion 9: it does not count as a solve'); assert.deepEqual(q.days[dkey()], p.days[dkey()]); assert.equal(q.rating, before.rating);
    // the set ends as Review missed does; nothing is due, so Train's button is off and the end card's button is gone
    await next(page); await finished(page); await settle(page);
    const end = await endCard(page, '#sessionCard');
    assert.equal(end.main, 'Home'); assert.deepEqual(end.small, []);
    for (const s of [c.text, c.tip, W.open, W.first]) noDash(s);
    assert.deepEqual((await saved(page)).mist, q.mist, 'saved on the device');
    // the finished game's end card after a restart (wide: it is on Play): none of this game's is due, so no button
    if (!PH(vp)) { await reload(page); await goTab(page, 'play'); await settle(page); assert.deepEqual((await endCard(page, '#gameEnd')).small, ['New game', 'Home']); }
    await toTrain(page, vp);
    const b = await trainBtn(page); assert.equal(b.text, W.btn(0)); assert.equal(b.disabled, true);
    assert.deepEqual(page.outside, [], 'scenario 11: the whole flow asked for nothing outside the app’s own files (the runner checks this for every case)');
    return page;
  }],
  // ---------- scenarios 1 and 9, criterion 5 ----------
  ['S1, S9, AC5: Train shows "Your mistakes (N)" after Review missed, off at 0; it starts a set of up to 10 due, the longest waiting first', async (vp) => {
    let page = await newPage(vp, club(), { game: GAME2(), tab: 'play' });
    await toTrain(page, vp);
    let b = await trainBtn(page);
    assert.equal(b.text, W.btn(0)); assert.equal(b.disabled, true, 'scenario 9, and a profile from before the update'); assert.ok(b.on);
    assert.equal(b.prev, 'reviewDueBtn'); assert.equal(b.next, 'Your openings (7)'); assert.deepEqual(b.row.slice(1), ['Review missed', 'Your mistakes', 'Your openings', 'Safe or blunder?']); // OT1 (OT-D12): "Your openings (N)" stands next to it
    assert.equal(b.h, b.prevH); assert.ok(b.h >= 36); assert.ok(b.left >= 0 && b.right <= b.vw && b.scrollW <= b.vw, JSON.stringify(b)); assert.equal(b.cls, 'btn');
    await page.locator('#mistakesBtn').click({ force: true }); await settle(page, 200); assert.equal(await st(page, 'ses'), null, 'off: nothing starts');
    await shot(page, 'train0-' + vp.width);
    await mate(page, vp); await toTrain(page, vp);
    b = await trainBtn(page); assert.equal(b.text, W.btn(2), 'scenario 1'); assert.equal(b.disabled, false);
    await shot(page, 'train2-' + vp.width);
    await page.locator('#mistakesBtn').click(); await ready(page);
    let c = await card(page); assert.equal(c.eyebrow, W.title); assert.equal(c.place, '1 of 2'); assert.equal(c.fen, START);
    assert.deepEqual(page.errors, []); await page.context().close();
    // 12 due, 1 not due yet, 1 finished: (12), and a set of 10
    const list = full(12).concat([ent(MANY[20], 'g1f3', 'a3', { ok: 1, n: 1, due: NOW + 2 * DAY }), ent(MANY[21], 'g1f3', 'a3', { n: 2, done: true })]);
    page = await newPage(vp, club({ mist: list }), { tab: 'train' });
    await toTrain(page, vp);
    b = await trainBtn(page); assert.equal(b.text, W.btn(12)); assert.equal(b.disabled, false);
    await page.locator('#mistakesBtn').click(); await ready(page);
    c = await card(page); assert.equal(c.place, '1 of 10'); assert.equal(c.count, 10);
    assert.deepEqual(await page.evaluate(() => window.__coach.st.ses.items.map((p) => p.id)), list.slice(0, 10).map((e) => e.id));
    return page;
  }],
  // ---------- scenario 5, criteria 9 and 10 ----------
  ['S5, AC9, AC10: solved the second time: "You have learned this one", gone for good, also after a restart; a missed one is due tomorrow', async (vp) => {
    const page = await newPage(vp, club({ rating: 1250, rn: 30, mist: [ent(START, 'd2d4', 'e4', { ok: 1, n: 1, due: NOW - 1000 })] }), { tab: 'train' });
    await toTrain(page, vp);
    assert.equal((await trainBtn(page)).text, W.btn(1));
    await startTrain(page, vp);
    const c = await play(page, 'd2', 'd4');
    assert.equal(c.title, W.solved); assert.equal(c.text, W.second);
    let p = await profNow(page);
    assert.equal(p.mist.length, 1); assert.equal(p.mist[0].done, true); assert.equal(p.mist[0].n, 2); assert.equal(p.rating, 1250); assert.equal(p.rn, 30);
    await next(page); await finished(page);
    await toTrain(page, vp);
    let b = await trainBtn(page); assert.equal(b.text, W.btn(0)); assert.equal(b.disabled, true);
    await reload(page); await toTrain(page, vp);
    b = await trainBtn(page); assert.equal(b.text, W.btn(0), 'after a restart'); assert.equal((await profNow(page)).mist[0].done, true);
    await page.context().close();
    // scenario 4's last line: missed today, due tomorrow (the clock is tomorrow morning)
    const missed = club({ mist: [ent(START, 'd2d4', 'e4', { n: 1, due: dayStart(1) })] });
    const today = await newPage(vp, missed, { tab: 'train' }); await toTrain(today, vp);
    assert.equal((await trainBtn(today)).text, W.btn(0), 'not today'); assert.deepEqual(today.errors, []); await today.context().close();
    const tomorrow = await newPage(vp, missed, { tab: 'train', clock: dayStart(1) + 8 * 3600000 }); await toTrain(tomorrow, vp);
    b = await trainBtn(tomorrow); assert.equal(b.text, W.btn(1), 'tomorrow it is due again'); assert.equal(b.disabled, false);
    return tomorrow;
  }],
  // ---------- scenario 6 ----------
  ['S6: a game with no blunders: no button on the end card, the count does not change (a mistake and an inaccuracy make none)', async (vp) => {
    const keep = [ent(MANY[3], 'g1f3', 'a3', { ok: 1, n: 1, due: NOW + 2 * DAY })];
    const page = await newPage(vp, club({ mist: keep }), { game: GAME0(), tab: 'play' });
    const ec = await mate(page, vp);
    assert.equal(ec.main, 'Review this game'); assert.deepEqual(ec.small, ['New game', 'Home'], 'the end card is as it was');
    assert.equal(await page.locator('#gameEnd [data-act="mistakes"]').count(), 0);
    assert.deepEqual((await profNow(page)).mist, keep); assert.equal((await profNow(page)).games.length, 1);
    await toTrain(page, vp); assert.equal((await trainBtn(page)).text, W.btn(0));
    return page;
  }],
  // ---------- scenario 7, criterion 2 and 6 (one blunder: the singular) ----------
  ['S7, AC6: one blunder gives "Practice your blunder"; the same blunder taken back gives none', async (vp) => {
    let page = await newPage(vp, club(), { game: GAMETB(), tab: 'play' });
    let ec = await mate(page, vp);
    assert.deepEqual(ec.small, [W.one, 'New game', 'Home']);
    let p = await profNow(page);
    assert.deepEqual(p.mist.map((e) => [e.fen, e.best, e.was]), [[MATEPOS, 'h5f7', 'a3']]);
    await page.locator('#gameEnd [data-act="mistakes"]').click(); await ready(page);
    let c = await card(page); assert.equal(c.place, '1 of 1'); assert.equal(c.fen, MATEPOS); assert.equal(c.mv, W.played('a3'));
    // LM-D8 after a restart: the finished game still knows its own blunder puzzle (wide: its end card is on Play)
    if (!PH(vp)) { await reload(page); await goTab(page, 'play'); await settle(page); assert.deepEqual((await endCard(page, '#gameEnd')).small, [W.one, 'New game', 'Home']); }
    assert.deepEqual(page.errors, []); await page.context().close();
    page = await newPage(vp, club(), { game: GAMETB(), tab: 'play' });
    await openGame(page, vp);
    await page.evaluate(() => document.getElementById('undoBtn').click());
    await page.waitForFunction(() => window.__coach.hist().length === 6 && !window.__coach.st.busy, null, { timeout: 30000 }); await settle(page);
    ec = await mate(page, vp);
    assert.deepEqual(ec.small, ['New game', 'Home'], 'scenario 7'); assert.deepEqual((await profNow(page)).mist, []);
    assert.deepEqual(await hist(page), SANS.concat(['Qxf7#']));
    return page;
  }],
  // ---------- criterion 2 ----------
  ['AC2: an unfinished game and the games already in the history make none', async (vp) => {
    const old = { id: 'gold', d: NOW - DAY, r: 'L', user: 'w', level: 3, acc: 40, counts: { best: 0, good: 0, inacc: 0, mist: 0, blund: 2 }, tags: { hung: 2 }, sans: ['f3', 'e5', 'g4', 'Qh4#'], ann: { 0: 'blund', 2: 'blund' } };
    const g = GAME2(); g.sans = SANS.slice(0, 4); delete g.ann[4]; delete g.notes[4]; delete g.notes[5]; // White to move, one blunder so far
    const page = await newPage(vp, club({ games: [old] }), { game: g, tab: 'play' });
    await settle(page, 800);
    assert.deepEqual((await profNow(page)).mist, []);
    await openGame(page, vp); await settle(page);
    await page.evaluate(() => window.__coach.newGame()); await settle(page, 300);
    const yes = page.locator('#newConfirm button').first(); if (await yes.isVisible().catch(() => false)) { await yes.click(); await settle(page, 300); }
    assert.deepEqual((await profNow(page)).mist, [], 'a game dropped before its end'); assert.equal((await profNow(page)).games.length, 1);
    await reload(page); assert.deepEqual((await profNow(page)).mist, []);
    await toTrain(page, vp); assert.equal((await trainBtn(page)).text, W.btn(0));
    return page;
  }],
  // ---------- scenario 8, criterion 4 ----------
  ['S8: with 30 kept, a new game’s blunder drops the oldest: still 30', async (vp) => {
    const list = full(30);
    const page = await newPage(vp, club({ mist: list }), { game: GAME1(), tab: 'play' });
    const ec = await mate(page, vp);
    assert.deepEqual(ec.small, [W.one, 'New game', 'Home']);
    const m = (await profNow(page)).mist;
    assert.equal(m.length, 30); assert.ok(!m.some((e) => e.id === list[0].id), 'the oldest went'); assert.ok(m.some((e) => e.id === list[1].id)); assert.ok(m.some((e) => e.id === key(AFTER4)), 'the new one is in');
    assert.equal((await saved(page)).mist.length, 30);
    return page;
  }],
  // ---------- criterion 3 ----------
  ['AC3: a repeat of a blunder in a position already kept: kept once, due now and unsolved again', async (vp) => {
    const page = await newPage(vp, club({ mist: [ent(START, 'c2c4', 'f3', { ok: 1, n: 3, due: NOW + 2 * DAY, t: NOW - 9 * DAY })] }), { game: GAME2(), tab: 'play' });
    const ec = await mate(page, vp);
    assert.deepEqual(ec.small, [W.more(2), 'New game', 'Home']);
    const m = (await profNow(page)).mist;
    assert.equal(m.length, 2); const e = m.filter((x) => x.id === key(START));
    assert.equal(e.length, 1); assert.deepEqual([e[0].ok, e[0].n, e[0].done, e[0].best, e[0].was], [0, 3, false, 'd2d4', 'e4']); assert.equal(await dueNow(page), 2);
    return page;
  }],
  // ---------- scenario 10, criterion 7 ----------
  ['S10: another move that mates is "Solved (another way!)"', async (vp) => {
    const page = await newPage(vp, club({ rating: 1400, rn: 9, mist: [ent(MATEPOS, 'c4f7', 'a3')] }), { tab: 'train' });
    await settle(page); await startTrain(page, vp);
    let c = await card(page); assert.equal(c.fen, MATEPOS); assert.equal(c.mv, W.played('a3'));
    c = await play(page, 'h5', 'f7');
    assert.equal(c.title, W.alt); assert.equal(c.text, W.first);
    const p = await profNow(page); assert.equal(p.mist[0].ok, 1); assert.equal(p.rating, 1400); assert.equal(p.rn, 9);
    return page;
  }],
  // ---------- criterion 10: a set that waits, a restart ----------
  ['AC10: a "Your mistakes" set comes back after a restart, its counted puzzle never counted twice', async (vp) => {
    const page = await newPage(vp, club({ mist: [ent(START, 'd2d4', 'e4', { t: NOW - 2 * DAY, due: NOW - 2 * DAY }), ent(AFTER4, 'g1f3', 'Qh5')] }), { tab: 'train' });
    await settle(page); await startTrain(page, vp);
    await play(page, 'd2', 'd4');
    const p = await profNow(page); assert.equal(p.mist[0].n, 1);
    await reload(page);
    assert.deepEqual((await profNow(page)).mist, p.mist, 'criterion 10: it survives a restart');
    await toTrain(page, vp);
    const r = await resume(page, 'resumeTrain'); assert.ok(r, 'the set waits on Train'); assert.equal(r.title, G.WORDS.puzzles); assert.equal(r.line, 'Puzzle 1 of 2');
    await page.locator('#resumeTrain .rs-go').click(); await done(page); await settle(page);
    let c = await card(page); assert.equal(c.title, W.solved); assert.equal(c.text, W.first); assert.equal(c.place, '1 of 2');
    assert.deepEqual((await profNow(page)).mist, p.mist, 'not counted twice');
    await next(page); await ready(page);
    c = await card(page); assert.equal(c.place, '2 of 2'); assert.equal(c.fen, AFTER4); assert.equal(c.text, W.open);
    return page;
  }],
  // ---------- criterion 11 ----------
  ['AC11: with "Rani reads aloud" on, the solved line and the missed line are read once each; the opening line is not read', async (vp) => {
    const page = await newPage(vp, club({ voice: true, voiceAsked: true, mist: [ent(START, 'd2d4', 'e4', { t: NOW - 2 * DAY, due: NOW - 2 * DAY }), ent(AFTER4, 'g1f3', 'Qh5')] }), { tab: 'train', voice: true, init: [fakeSpeech, [{ lang: 'en-IN', name: 'Rishi', default: true }]] });
    await settle(page); await startTrain(page, vp); await settle(page, 900);
    assert.deepEqual(await said(page), [], 'the opening line is not read');
    await play(page, 'd2', 'd4'); await page.waitForFunction(() => window.__v.said.length >= 1, null, { timeout: 15000 }); await settle(page, 900);
    let s = await said(page); assert.deepEqual(s, ['Solved! ' + W.first], 'read once');
    await page.evaluate(() => window.__v.end && window.__v.end());
    await next(page); await ready(page); await settle(page, 900);
    assert.equal((await said(page)).length, 1, 'the next opening line is not read');
    await play(page, 'c4', 'a6'); await page.waitForFunction(() => window.__v.said.length >= 2, null, { timeout: 15000 }); await settle(page, 900);
    s = await said(page); assert.equal(s.length, 2, 'read once'); assert.match(s[1], /^Not quite\. The best move was knight to f3\./); noDash(s[1]);
    return page;
  }],
  // ---------- a Beginner (DESIGN.md: no notation) and criterion 12 ----------
  ['AC12: a Beginner gets the same words without the notation line; light and dark, nothing on Train moves sideways', async (vp) => {
    const page = await newPage(vp, prof({ unlockAll: true, mist: [ent(AFTER4, 'g1f3', 'Qh5')] }), { tab: 'train' });
    await page.emulateMedia({ colorScheme: 'dark' }); await toTrain(page, vp);
    const b = await trainBtn(page); assert.equal(b.text, W.btn(1)); assert.ok(b.scrollW <= b.vw && b.right <= b.vw);
    await shot(page, 'train-dark-' + vp.width);
    await startTrain(page, vp);
    let c = await card(page); assert.equal(c.text, W.open); assert.equal(c.mv, null, 'no notation line for a Beginner');
    assert.equal(c.plain, 'You played queen to h5', 'LM-D17: the move in plain words');
    assert.ok((await text(page)).includes(W.open));
    c = await play(page, 'g1', 'f3'); assert.equal(c.title, W.solved); assert.equal(c.text, W.first);
    const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth })); assert.ok(sw.sw <= sw.vw);
    return page;
  }],
  // ---------- fix round 1 ----------
  ['LM-D20: in a level position another move as good as the best is "Solved (another way!)"; a plainly bad one is "Not quite"', async (vp) => {
    const engine = (pg) => pg.waitForFunction(() => window.Brain.state() === 'ready', null, { timeout: 60000 }); // the real engine judges, never the fallback
    const page = await newPage(vp, club({ rating: 1400, rn: 9, mist: [ent(START, 'd2d4', 'f3')] }), { tab: 'train' });
    await engine(page); await startTrain(page, vp);
    let c = await play(page, 'e2', 'e4');
    assert.equal(c.title, W.alt); assert.equal(c.text, W.first);
    let p = await profNow(page); assert.deepEqual([p.mist[0].ok, p.mist[0].n, p.rating, p.rn], [1, 1, 1400, 9]);
    assert.deepEqual(page.errors, []); await page.context().close();
    const bad = await newPage(vp, club({ mist: [ent(START, 'd2d4', 'f3')] }), { tab: 'train' });
    await engine(bad); await startTrain(bad, vp);
    c = await play(bad, 'g2', 'g4');
    assert.equal(c.title, W.miss); assert.equal(c.san, 'd4'); assert.equal(c.tip, W.tip);
    p = await profNow(bad); assert.deepEqual([p.mist[0].ok, p.mist[0].n], [0, 1]);
    return bad;
  }],
  ['LM-D19: take back after the game has ended: the puzzle of a blunder no longer in the game is removed when it was never tried', async (vp) => {
    const page = await newPage(vp, club(), { game: GAMETB(), tab: 'play' });
    let ec = await mate(page, vp);
    assert.deepEqual(ec.small, [W.one, 'New game', 'Home']); assert.equal((await profNow(page)).mist.length, 1);
    const undo = async (n) => { await page.evaluate(() => document.getElementById('undoBtn').click()); await page.waitForFunction((k) => window.__coach.hist().length === k && !window.__coach.st.busy, n, { timeout: 30000 }); await settle(page); };
    await undo(8); // the mating move only: the blunder (4. a3) is still in the game
    assert.equal((await profNow(page)).mist.length, 1, 'still in the game: kept');
    await undo(6); // 4. a3 and its reply
    assert.deepEqual((await profNow(page)).mist, [], 'never tried: removed'); assert.deepEqual((await saved(page)).mist, []);
    ec = await mate(page, vp);
    assert.deepEqual(ec.small, ['New game', 'Home'], 'the end card follows'); assert.deepEqual((await profNow(page)).mist, []);
    await toTrain(page, vp); assert.equal((await trainBtn(page)).text, W.btn(0), 'Train follows');
    return page;
  }],
  ['LM-D19: take back after the game has ended: a puzzle that was tried stays; the game finished again leaves it as it is', async (vp) => {
    if (PH(vp)) return { skip: 'on a phone the finished game’s board cannot be reached again after its puzzle was practised (its end card is gone once seen), so there is nothing to take back; the rule itself is in tests/lm1.test.js' };
    const page = await newPage(vp, club(), { game: GAMETB(), tab: 'play' });
    await mate(page, vp);
    await page.locator('#gameEnd [data-act="mistakes"]').click(); await ready(page);
    const c = await play(page, 'h5', 'h3'); assert.equal(c.title, W.miss); // the mate was there
    const tried = (await profNow(page)).mist; assert.equal(tried[0].n, 1);
    await next(page); await finished(page); await page.locator('#sessionCard [data-act="home"]').click(); await goTab(page, 'play'); await settle(page);
    const undo = async (n) => { await page.evaluate(() => document.getElementById('undoBtn').click()); await page.waitForFunction((k) => window.__coach.hist().length === k && !window.__coach.st.busy, n, { timeout: 30000 }); await settle(page); };
    await undo(8); await undo(6);
    assert.deepEqual((await profNow(page)).mist, tried, 'tried: it stays, as it was');
    const ec = await mate(page, vp);
    assert.deepEqual(ec.small, ['New game', 'Home'], 'it is no longer this game’s'); assert.deepEqual((await profNow(page)).mist, tried);
    // and a blunder still in the game: finishing again does not put its tried puzzle back to "due now"
    const p2 = await newPage(vp, club(), { game: GAMETB(), tab: 'play' });
    await mate(p2, vp);
    await p2.locator('#gameEnd [data-act="mistakes"]').click(); await ready(p2); await play(p2, 'h5', 'h3');
    const t2 = (await profNow(p2)).mist;
    await next(p2); await finished(p2); await p2.locator('#sessionCard [data-act="home"]').click(); await goTab(p2, 'play'); await settle(p2);
    await p2.evaluate(() => document.getElementById('undoBtn').click()); await p2.waitForFunction(() => window.__coach.hist().length === 8 && !window.__coach.st.busy, null, { timeout: 30000 }); await settle(p2);
    await mate(p2, vp);
    assert.deepEqual((await profNow(p2)).mist, t2);
    assert.deepEqual(p2.errors, []); await p2.context().close();
    return page;
  }],
  ['LM-D15: a learned position blundered again in a later game comes back, due now', async (vp) => {
    const page = await newPage(vp, club({ mist: [ent(START, 'c2c4', 'f3', { n: 2, done: true, dt: NOW - 2 * DAY, t: NOW - 9 * DAY })] }), { game: GAME2(), tab: 'play' });
    await toTrain(page, vp); assert.equal((await trainBtn(page)).text, W.btn(0));
    const ec = await mate(page, vp);
    assert.deepEqual(ec.small, [W.more(2), 'New game', 'Home']);
    const e = (await profNow(page)).mist.filter((x) => x.id === key(START));
    assert.equal(e.length, 1); assert.deepEqual([e[0].done, e[0].ok, e[0].best, e[0].was, 'dt' in e[0]], [false, 0, 'd2d4', 'e4', false]); assert.equal(await dueNow(page), 2);
    return page;
  }],
  ['LM-D18: after a restart the finished game’s end card has no button while none of its puzzles is due, and has it again when one is (phones too)', async (vp) => {
    const over = () => game(SANS.concat(['Qxf7#']), { level: 4, recorded: true, unseen: true, mist: [key(AFTER4)], mistMade: [key(AFTER4)] });
    const p = club({ mist: [ent(AFTER4, 'g1f3', 'Qh5', { n: 1, due: dayStart(1) })] }); // missed today
    const see = async (page) => { if (PH(vp)) await openGame(page, vp); else await goTab(page, 'play'); await page.waitForFunction(() => !document.getElementById('gameEnd').hidden && !!document.querySelector('#gameEnd .ec-btns')); await settle(page); return endCard(page, '#gameEnd'); };
    const today = await newPage(vp, p, { game: over(), tab: 'play' });
    assert.deepEqual((await see(today)).small, ['New game', 'Home'], 'none due: not shown');
    assert.deepEqual(today.errors, []); await today.context().close();
    const page = await newPage(vp, p, { game: over(), tab: 'play', clock: dayStart(1) + 9 * 3600000 });
    const ec = await see(page);
    assert.deepEqual(ec.small, [W.one, 'New game', 'Home'], 'due again: it shows again on that card');
    const box = await page.evaluate(() => { const b = document.querySelector('#gameEnd [data-act="mistakes"]').getBoundingClientRect(); return { l: b.left, r: b.right, h: b.height, vw: window.innerWidth, sw: document.documentElement.scrollWidth, lines: Math.round(b.height / 44) }; });
    assert.ok(box.l >= 0 && box.r <= box.vw && box.sw <= box.vw && box.h >= 44 && box.h < 60, 'on one line, inside the screen ' + JSON.stringify(box));
    await shot(page, 'end-restart-' + vp.width);
    await page.locator('#gameEnd [data-act="mistakes"]').click(); await ready(page);
    const c = await card(page); assert.equal(c.place, '1 of 1'); assert.equal(c.fen, AFTER4);
    return page;
  }],
  ['Finding 8: a kept puzzle whose answer or played move cannot be played in its position is dropped when the profile is read, never dealt', async (vp) => {
    const kings = '8/8/8/8/8/8/8/K6k w - - 0 1'; // not a position that can be played (no legal game)
    const page = await newPage(vp, club({ mist: [ent(START, 'e2e5', 'e4', { t: NOW - 3 * DAY }), ent(AFTER4, 'g1f3', 'Qh5'), ent(MATEPOS, 'h5f7', 'Qh7', { t: NOW - 4 * DAY }), ent(kings, 'a1a2', 'Ka2')] }), { tab: 'train' });
    await toTrain(page, vp);
    assert.equal((await trainBtn(page)).text, W.btn(1));
    assert.deepEqual((await profNow(page)).mist.map((e) => e.id), [key(AFTER4)]);
    await page.locator('#mistakesBtn').click(); await ready(page);
    const c = await card(page); assert.equal(c.place, '1 of 1'); assert.equal(c.fen, AFTER4);
    return page;
  }],
  // ---------- fix round 2 ----------
  ['LM-D21: a blunder taken back after the end gives an older puzzle its state back: one solved once, and a learned one (a restart in between on wide)', async (vp) => {
    const undo = async (page, n) => { await page.evaluate(() => document.getElementById('undoBtn').click()); await page.waitForFunction((k) => window.__coach.hist().length === k && !window.__coach.st.busy, n, { timeout: 30000 }); await settle(page); };
    for (const [name, old] of [['solved once', ent(MATEPOS, 'c4f7', 'd3', { ok: 1, n: 1, due: NOW + 2 * DAY, t: NOW - 5 * DAY })], ['learned', ent(MATEPOS, 'c4f7', 'd3', { n: 2, done: true, dt: NOW - 2 * DAY, t: NOW - 9 * DAY })]]) {
      const page = await newPage(vp, club({ mist: [old] }), { game: GAMETB(), tab: 'play' });
      const ec = await mate(page, vp);
      assert.deepEqual(ec.small, [W.one, 'New game', 'Home'], name);
      let m = (await profNow(page)).mist; assert.equal(m.length, 1); assert.deepEqual([m[0].done, m[0].ok, m[0].best, m[0].was], [false, 0, 'h5f7', 'a3'], name + ': the game put it back to due now'); assert.equal(await dueNow(page), 1);
      if (!PH(vp)) { await reload(page); await goTab(page, 'play'); await settle(page); assert.deepEqual((await endCard(page, '#gameEnd')).small, [W.one, 'New game', 'Home']); } // a phone cannot reach a seen end card's board after a restart
      await undo(page, 8);
      assert.equal(await dueNow(page), 1, name + ': the blunder is still in the game');
      await undo(page, 6);
      m = (await profNow(page)).mist; assert.deepEqual(m, [old], name + ': as before the game'); assert.deepEqual((await saved(page)).mist, [old]); assert.equal(await dueNow(page), 0);
      const again = await mate(page, vp);
      assert.deepEqual(again.small, ['New game', 'Home']); assert.deepEqual((await profNow(page)).mist, [old]);
      assert.deepEqual(page.errors, [], name); assert.deepEqual(page.outside, []);
      if (name === 'learned') return page;
      await page.context().close();
    }
  }],
  ['LM-D17: a Beginner’s move line for a capture and for castling, letter for letter', async (vp) => {
    const CASTLE = fenAfter(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']);
    const page = await newPage(vp, prof({ unlockAll: true, mist: [ent(MATEPOS, 'c4f7', 'Qxf7#', { t: NOW - 2 * DAY, due: NOW - 2 * DAY }), ent(CASTLE, 'c2c3', 'O-O')] }), { tab: 'train' });
    await startTrain(page, vp);
    let c = await card(page); assert.equal(c.fen, MATEPOS); assert.equal(c.plain, 'You played queen takes on f7'); assert.equal(c.mv, null);
    await play(page, 'c4', 'f7'); await next(page); await ready(page);
    c = await card(page); assert.equal(c.fen, CASTLE); assert.equal(c.plain, 'You castled'); assert.equal(c.mv, null); assert.equal(c.text, W.open);
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
