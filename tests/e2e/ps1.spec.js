// E2E for slice PS1, Puzzle sprint (docs/specs/puzzle-sprint.product.md): PS-D1 to PS-D30, scenarios 1 to 16, acceptance
// criteria 1 to 15 (the merge of two saves and the climb's rule are also in tests/ps1.test.js).
// Deterministic: Math.random is a seeded generator, so a run deals the same puzzles each time; the test reads the puzzle on
// the board and plays its line (or a move that is wrong), so no case depends on which puzzle came. No case waits 3 minutes:
// the run's clock is moved forward through window.__coach.sprint.advance(ms). The 1 second miss display is real time.
// Scenario 15 (offline): the runner fails any case in which a request leaves the app's own files, and one case runs offline.
// Run: PS1_VP=412x915 node tests/e2e/ps1.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// PS1_VP: 360x800 | 412x915 | 1280x900. PS1_ONLY=<regex> runs matching cases. PS1_SHOTS=<dir> saves screenshots.
// Built on the helpers of g2.spec.js.
const assert = require('assert/strict');
const path = require('path');
const G = require('./g2.spec.js');
const { newPage, st, goTab, closeX, endCard, prof, club, PH, NOW, DAY, PKEY } = G;

const ALL = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }];
const VIEWPORTS = ALL.filter((v) => !process.env.PS1_VP || v.width + 'x' + v.height === process.env.PS1_VP);
const ONLY = process.env.PS1_ONLY ? new RegExp(process.env.PS1_ONLY) : null;
const SHOTS = process.env.PS1_SHOTS || '';
const RKEY = 'suresh-chess-coach.resume.v1';
// The spec's "Wording" table, letter for letter.
const W = { title: 'Puzzle sprint', text: 'Solve as many as you can in 3 minutes. Three misses end the run.', best: (n) => 'Best: ' + n, start: 'Start sprint',
  line: (t, s, m) => t + ' · Solved ' + s + ' · Misses ' + m + ' of 3', time: 'Time is up.', misses: 'Three misses.', left: 'Run ended.',
  isNew: (n) => 'You solved ' + n + '. New best!', none: (n) => 'You solved ' + n + '.', other: (n, b) => 'You solved ' + n + '. Your best is ' + b + '.', again: 'Sprint again', review: 'Review missed', home: 'Home' };

// Runs before the app: a seeded Math.random, and (a.voices) a fake speechSynthesis that records every line (as rs1.spec.js)
function init(a) {
  let s = a.seed >>> 0;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  if (a.voices) {
    const V = window.__v = { said: [] };
    const S = { getVoices() { return a.voices; }, addEventListener() {}, speak(u) { V.said.push(u.text); }, cancel() {} };
    Object.defineProperty(window, 'speechSynthesis', { value: S, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t || ''; };
  }
  if (a.app) { // the native app's App plugin (as g2c.spec.js): its listeners are kept, so the test can fire pause and resume
    const A = window.__app = { ls: {} };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: { addListener(n, f) { (A.ls[n] = A.ls[n] || []).push(f); return Promise.resolve({ remove() {} }); }, minimizeApp() { return Promise.resolve(); } },
      // in the app she speaks through the TextToSpeech plugin (rs1.spec.js): its lines join the same list
      TextToSpeech: { getSupportedLanguages: () => Promise.resolve({ languages: ['en-IN'] }), isLanguageSupported: () => Promise.resolve({ supported: true }), speak(o) { (window.__v = window.__v || { said: [] }).said.push(o.text); return Promise.resolve(); }, stop: () => Promise.resolve() } } };
  }
}
const open = (vp, p, o) => newPage(vp, p, Object.assign({ tab: 'train', init: [init, { seed: (o && o.seed) || 11, voices: (o && o.voices) || null, app: !!(o && o.app) }] }, o && o.voices ? { voice: true } : {}));
const settle = (page, ms) => page.waitForTimeout(ms == null ? 300 : ms);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(200); await page.screenshot({ path: path.join(SHOTS, page.viewportSize().width + '_' + name + '.png') }); } };
const profNow = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__coach.getProf())));
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), PKEY);
const dkey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const noDash = (s) => assert.ok(!/—|–/.test(s), 'no dash: ' + s);
// The run, as the app holds it
const run = (page) => page.evaluate(() => {
  const c = window.__coach.st, s = c.ses, P = c.pz;
  if (!s || s.kind !== 'sprint') return { on: false, kind: s ? s.kind : null };
  return { on: true, finished: !!s.finished, right: s.right, wrong: s.wrong, n: s.items.length, ids: s.items.map((p) => p.id), ratings: s.items.map((p) => p.rating), why: s.sp.why, missed: s.sp.missed.map((p) => p.id),
    left: window.__coach.sprint.left(), busy: !!c.busy, mode: c.mode, scr: c.scr, tab: c.tab, fs: !!c.fs, arrows: (c.arrows || []).map((a) => a.from + a.to),
    pz: P ? { id: P.p.id, sol: P.p.sol.slice(), step: P.step, wait: P.wait, done: P.done, fen: P.g.fen(), pfen: P.p.fen, hist: P.g.history().length, side: P.side, rating: P.p.rating } : null };
});
// The clock line where the player reads it: the Close bar on a phone's board screen, the top line in full screen, the line
// above the board on a wide screen. { text, on: inside the screen }, and the board's own box.
const seen = (page) => page.evaluate(() => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { on: e.getClientRects().length > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight + 0.5 && r.right <= window.innerWidth + 0.5 && r.width > 0, top: r.top, bottom: r.bottom, h: r.height, w: r.width, clip: e.scrollWidth > e.clientWidth + 1 }; };
  const fs = document.documentElement.dataset.fs === '1', act = document.documentElement.dataset.scr === 'act';
  const el = document.getElementById(fs ? 'fullPlace' : act ? 'actPlace' : 'modeText'), name = document.getElementById(fs ? 'fullName' : act ? 'actName' : 'modeTag');
  const card = document.querySelector('#sessionCard .sp-line');
  return { where: el.id, text: el.textContent, line: box(el), name: name.textContent, board: box(document.getElementById('board')), card: card && card.getClientRects().length ? card.textContent : null,
    scrollW: document.documentElement.scrollWidth, vw: window.innerWidth };
});
const lineOf = async (page) => { const v = await seen(page); return v.where === 'modeText' ? v.text.replace(/^Puzzle sprint: /, '') : v.text; };
const shown = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length > 0).map((e) => e.id || e.textContent.trim()), sel);
async function tap(page, from, to) { await page.locator('#board .sq[data-sq="' + from + '"]').click(); await page.locator('#board .sq[data-sq="' + to + '"]').click(); }
const ready = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.ses && c.ses.kind === 'sprint' && !c.ses.finished && c.mode === 'puzzle' && c.pz && !c.pz.wait && !c.pz.done; }, null, { timeout: 15000 });
const dealt = (page, n) => page.waitForFunction((k) => { const c = window.__coach.st; return c.ses && c.ses.kind === 'sprint' && c.ses.items.length === k && c.pz && !c.pz.wait && !c.pz.done; }, n, { timeout: 15000 });
const over = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.ses && c.ses.kind === 'sprint' && c.ses.finished && !!document.querySelector('#sessionCard .ec-btns'); }, null, { timeout: 15000 });
const advance = (page, ms) => page.evaluate((m) => window.__coach.sprint.advance(m), ms);
async function start(page, vp) {
  if ((await st(page, 'tab')) !== 'train') await goTab(page, 'train');
  await page.locator('#sprintBtn').click(); await ready(page);
}
// Plays the puzzle's whole line. o.stay: the next puzzle is not waited for.
async function solve(page) {
  const b = await run(page);
  for (let k = 0; k < 8; k++) {
    await ready(page);
    const mv = await page.evaluate(() => { const P = window.__coach.st.pz; return P.p.sol[P.step]; });
    await tap(page, mv.slice(0, 2), mv.slice(2, 4));
    if ((await run(page)).right > b.right) break;
  }
  const a = await run(page); assert.equal(a.right, b.right + 1, 'solved'); assert.equal(a.wrong, b.wrong);
  await dealt(page, b.n + 1);
  return b.pz;
}
// A legal move that is not the puzzle's and does not mate
const wrongMove = (page) => page.evaluate(() => {
  const P = window.__coach.st.pz, g = new Chess(P.g.fen()), want = P.p.sol[P.step].slice(0, 4);
  for (const m of g.moves({ verbose: true })) { if (m.from + m.to === want) continue; g.move(m); const mate = g.in_checkmate(); g.undo(); if (!mate) return [m.from, m.to]; }
  return null;
});
// o.stay: stops right after the tap (the answer is showing)
async function miss(page, o) {
  await ready(page); const b = await run(page), mv = await wrongMove(page); assert.ok(mv, 'a wrong move exists');
  await tap(page, mv[0], mv[1]);
  const a = await run(page); assert.equal(a.wrong, b.wrong + 1, 'PS-D6: a miss at once'); assert.equal(a.right, b.right); assert.equal(a.busy, false, 'no engine wait');
  b.pz.t = Date.now(); // when the miss was made
  if (o && o.stay) return b.pz;
  if (a.wrong < 3) await dealt(page, b.n + 1); else await over(page);
  return b.pz;
}
const card = async (page) => { const c = await endCard(page, '#sessionCard'); c.text = await page.evaluate(() => { const e = document.querySelector('#sessionCard .ec-text'); return e ? e.textContent : null; }); c.eyebrow = await page.evaluate(() => { const e = document.querySelector('#sessionCard .eyebrow'); return e ? e.textContent : null; }); return c; };
const trainCard = (page) => page.evaluate(() => {
  const c = document.getElementById('sprintCard'), on = (e) => !!e && e.getClientRects().length > 0, b = document.getElementById('sprintBtn'), r = b.getBoundingClientRect(), cr = c.getBoundingClientRect();
  return { on: on(c), words: [...c.querySelectorAll('p')].filter(on).map((e) => e.textContent), btn: b.textContent, btnOn: on(b), h: r.height, primary: b.classList.contains('primary'), left: cr.left, right: cr.right, vw: window.innerWidth, scrollW: document.documentElement.scrollWidth,
    prev: c.previousElementSibling.querySelector('.eyebrow').id };
});
const toTrain = async (page, vp) => { if (PH(vp) && (await st(page, 'scr')) === 'act') await closeX(page); if ((await st(page, 'tab')) !== 'train') await goTab(page, 'train'); await settle(page, 200); };
// The engine is never asked in a run: every call is counted
// (the app's start-up look at the waiting game, a new game at the start position, is not the run's: only other positions count)
const watchEngine = (page) => page.evaluate(() => { window.__eng = []; ['analyse', 'play'].forEach((k) => { const f = window.Brain[k]; window.Brain[k] = function (fen) { if (String(fen).indexOf('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR') !== 0) window.__eng.push(k + ' ' + fen); return f.apply(this, arguments); }; }); });
const engineCalls = async (page) => { const e = await page.evaluate(() => window.__eng); assert.deepEqual(e, [], 'the engine is never asked about a run\u2019s position'); return 0; };
const hide = (page, hidden) => page.evaluate((h) => { Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true }); Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
const resumeCards = (page) => shown(page, '.rs-card');
// The native app's pause or resume, as the App plugin fires it
const fire = (page, name) => page.evaluate((n) => { const l = (window.__app.ls[n] || []); if (!l.length) throw new Error('no ' + n + ' listener'); l.forEach((f) => f()); }, name);
// The next puzzle a run deals is this one: it must be one of the openers (rated under 700). Math.random gives its place once.
const force = (page, id) => page.evaluate((x) => {
  const easy = window.__coach.PZ.filter((p) => window.Sprint.usable(p) && p.rating < 700), k = easy.findIndex((p) => p.id === x); if (k < 0) throw new Error(x + ' is not an opener');
  const old = Math.random; Math.random = () => { Math.random = old; return (k + 0.5) / easy.length; };
}, id);
const opener = (page, n) => page.evaluate((k) => window.__coach.PZ.filter((p) => window.Sprint.usable(p) && p.rating < 700)[k].id, n);
const gears = (page) => shown(page, '#settingsBtn, #actGear, [data-act="settings"]');
const slots = (page) => page.evaluate(() => [...document.querySelectorAll('.tipslot')].filter((e) => e.getClientRects().length > 0 && e.innerHTML !== '').map((e) => e.id || e.dataset.slot));

const cases = [
  ['S1, criterion 1: Train shows the Puzzle sprint card with the table’s words and no Best line before a first run; a Beginner reads the same', async (vp) => {
    for (const p of [club({ rating: 1100, rn: 7 }), prof({ unlockAll: true })]) {
      const page = await open(vp, p);
      await toTrain(page, vp);
      const c = await trainCard(page);
      assert.equal(c.on, true); assert.deepEqual(c.words, [W.title, W.text], 'heading and text, no Best'); assert.equal(c.btn, W.start); assert.equal(c.btnOn, true);
      assert.ok(c.h >= 44, 'tap target ' + c.h); assert.equal(c.primary, false, 'Train keeps one main button');
      assert.ok(c.left >= 0 && c.right <= c.vw + 0.5 && c.scrollW <= c.vw, 'nothing cut off');
      assert.equal(c.prev, 'ratedHead', 'under the rated puzzles card');
      c.words.concat([c.btn]).forEach(noDash);
      assert.equal((await profNow(page)).sprintBest, null);
      await shot(page, 'train-card');
      if (p.level === 'beginner') return page;
      assert.deepEqual(page.errors, []); await page.context().close();
    }
  }],
  ['S2, criteria 2 and 15: the clock reads 3:00 and counts down, Solved 0, Misses 0 of 3; no Hint, Next, Try again or take back; the line stays with the board, in full screen too', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await start(page, vp);
    let r = await run(page), v = await seen(page);
    assert.equal(r.n, 1); assert.equal(r.mode, 'puzzle'); assert.ok(r.left > 179000 && r.left <= 180000, 'left ' + r.left);
    assert.equal(await lineOf(page), W.line('3:00', 0, 0));
    assert.equal(v.line.on, true, 'the clock line is on screen: ' + JSON.stringify(v.line)); assert.equal(v.board.on, true, 'the whole board is on screen: ' + JSON.stringify(v.board));
    assert.equal(v.line.clip, false, 'the line is not cut'); assert.ok(v.scrollW <= v.vw, 'no sideways scroll');
    assert.ok(v.name === W.title || v.where === 'modeText', 'named Puzzle sprint');
    if (!PH(vp)) { assert.equal(v.text, W.title + ': ' + W.line('3:00', 0, 0)); assert.equal(v.card, W.line('3:00', 0, 0), 'the set card beside the board has the line too'); }
    else { // fix round 1, item 8: on a phone the clock line and "to move" each show once
      assert.equal(v.card, null, 'the set card is not under the board in a run');
      const txt = await page.evaluate(() => document.body.innerText);
      assert.equal(txt.split('Solved 0 · Misses 0 of 3').length - 1, 1, 'the clock line shows once'); assert.equal(txt.split(' to move').length - 1, 1, '"to move" shows once');
    }
    assert.deepEqual(await gears(page), [], 'PS-D27: no Settings gear in a run');
    assert.deepEqual(await shown(page, '#hintBtn, #undoBtn, #reviewBtn, #fullNext, #fullRetry, #sessionCard [data-act="next"], #sessionCard [data-act="retry"]'), [], 'PS-D15');
    assert.ok(!/rated|rating/i.test(await page.evaluate(() => document.querySelector('.boardcol').innerText + document.getElementById('actBar').innerText + document.getElementById('sessionCard').innerText)), 'no rating word in a run');
    // PS-D14: the position to solve, their last move marked, nothing replayed
    assert.equal(r.pz.fen.split(' ').slice(0, 4).join(' '), r.pz.pfen.split(' ').slice(0, 4).join(' ')); assert.equal(r.pz.wait, false); assert.equal(r.pz.hist, 1);
    assert.equal(await page.evaluate(() => document.querySelectorAll('#board .sq.last').length), 2, 'their last move is marked');
    assert.deepEqual(r.arrows, []);
    assert.ok(r.pz.rating < 700, 'scenario 16: an easy start, ' + r.pz.rating);
    await shot(page, 'run-start');
    // the clock counts down in real time, and with the time moved forward
    await page.waitForFunction((t) => window.__coach.sprint.left() < t - 1100, r.left, { timeout: 5000 });
    assert.equal(await lineOf(page), W.line('2:59', 0, 0), 'it counts down by itself');
    await advance(page, 18500);
    const t2 = await lineOf(page); assert.ok(t2 === W.line('2:41', 0, 0) || t2 === W.line('2:40', 0, 0), t2);
    // full screen: the same line in the top line, with the board
    await page.evaluate(() => document.getElementById('fullBtn').click()); await settle(page);
    v = await seen(page);
    assert.equal(v.where, 'fullPlace'); assert.equal(v.name, W.title); assert.ok(/^2:(41|40|39) · Solved 0 · Misses 0 of 3$/.test(v.text), v.text);
    assert.equal(v.line.on, true, 'full screen: the clock line is on screen'); assert.equal(v.board.on, true, 'full screen: the whole board is on screen'); assert.equal(v.line.clip, false);
    assert.deepEqual(await shown(page, '#hintBtn, #undoBtn, #fullNext, #fullRetry'), []); assert.deepEqual(await gears(page), [], 'PS-D27: full screen');
    await advance(page, 5000);
    assert.ok(/^2:3[4-6] /.test((await seen(page)).text), 'full screen: it counts down');
    await shot(page, 'run-fullscreen');
    await solve(page); r = await run(page); assert.equal(r.fs, true, 'the run stays in full screen'); assert.ok(/Solved 1 · Misses 0 of 3$/.test((await seen(page)).text));
    return page;
  }],
  ['S3, criterion 3: a puzzle of more than one move needs the whole line; the reply comes by itself; the next puzzle comes without a tap', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await watchEngine(page); await start(page, vp);
    let r = await run(page), guard = 0;
    while (r.pz.sol.length < 3) { await solve(page); r = await run(page); assert.ok(++guard < 25, 'a longer puzzle comes'); }
    const b = r, mv = b.pz.sol[0];
    await tap(page, mv.slice(0, 2), mv.slice(2, 4));
    r = await run(page); assert.equal(r.right, b.right, 'the first move alone does not solve it'); assert.equal(r.wrong, b.wrong); assert.equal(r.n, b.n);
    await ready(page); r = await run(page);
    assert.equal(r.pz.id, b.pz.id); assert.equal(r.pz.step, 2, 'the reply came by itself'); assert.equal(r.pz.hist, b.pz.hist + 2);
    for (let i = 2; i < b.pz.sol.length; i += 2) { await ready(page); const m = b.pz.sol[i]; await tap(page, m.slice(0, 2), m.slice(2, 4)); }
    r = await run(page); assert.equal(r.right, b.right + 1, 'the whole line: Solved goes up by 1');
    await dealt(page, b.n + 1); r = await run(page);
    assert.notEqual(r.pz.id, b.pz.id, 'the next puzzle shows by itself');
    assert.ok(new RegExp('Solved ' + (b.right + 1) + ' ').test(await lineOf(page)));
    assert.equal(await engineCalls(page), 0, 'criterion 4: the engine is never asked');
    return page;
  }],
  ['S4, criteria 4 and 5: a wrong move is a miss at once; the winning move shows as an arrow for about 1 second with the clock stopped; the next puzzle follows', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await watchEngine(page); await start(page, vp); await advance(page, 10000);
    const p = await miss(page, { stay: true }), t0 = p.t;
    let r = await run(page);
    assert.equal(r.wrong, 1); assert.equal(r.finished, false); assert.equal(r.pz.id, p.id); assert.equal(r.pz.wait, true);
    assert.deepEqual(r.arrows, [p.sol[0].slice(0, 4)], 'the winning move is the arrow');
    assert.ok(await page.evaluate(() => document.getElementById('arrow').childElementCount > 0), 'the arrow is drawn');
    assert.equal(r.pz.fen.split(' ')[0], p.fen.split(' ')[0], 'the wrong move is taken back');
    const line0 = await lineOf(page); assert.ok(/ · Solved 0 · Misses 1 of 3$/.test(line0), line0);
    await advance(page, 5000); // the clock is stopped: moving the time forward changes nothing
    const r2 = await run(page); assert.equal(r2.left, r.left, 'PS-D10: the clock does not move while the answer shows'); assert.equal(await lineOf(page), line0);
    await shot(page, 'miss');
    await dealt(page, 2);
    const took = Date.now() - t0; assert.ok(took >= 800 && took < 2200, 'about 1 second: ' + took);
    r = await run(page); assert.notEqual(r.pz.id, p.id); assert.deepEqual(r.arrows, []); assert.equal(r.left <= r2.left, true);
    await advance(page, 3000); assert.ok((await run(page)).left <= r2.left - 3000, 'the clock runs again');
    assert.equal(await engineCalls(page), 0, 'no engine call');
    return page;
  }],
  ['S5, criterion 4: another move that gives checkmate counts as solved', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await watchEngine(page); await start(page, vp);
    // the puzzle on the board becomes: White to move, Qxf7 mates, and the puzzle's own listed move is a3
    await page.evaluate(() => { const c = window.__coach.st, P = c.pz, g = new Chess(); ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'].forEach((m) => g.move(m)); P.g = g; P.side = 'w'; P.step = 0; P.p = Object.assign({}, P.p, { sol: ['a2a3', 'a7a6', 'a3a4'] }); c.ses.items[c.ses.items.length - 1] = P.p; });
    await tap(page, 'h5', 'f7');
    let r = await run(page); assert.equal(r.right, 1, 'PS-D6: a mate counts'); assert.equal(r.wrong, 0);
    await dealt(page, 2);
    assert.equal(await engineCalls(page), 0);
    return page;
  }],
  ['S6, S9, criteria 6, 7, 8: 12 solved and 1 miss, then 0:00: "Time is up." and "You solved 12. New best!"; Train shows Best: 12; the rating is as it was', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await watchEngine(page); await start(page, vp);
    for (let i = 0; i < 5; i++) await solve(page);
    await miss(page);
    for (let i = 0; i < 7; i++) await solve(page);
    let r = await run(page); assert.equal(r.right, 12); assert.equal(r.wrong, 1); assert.equal(r.n, 14);
    assert.ok(r.ratings[13] > r.ratings[0] + 400, 'scenario 16: later puzzles are rated higher: ' + r.ratings); assert.equal(new Set(r.ids).size, r.ids.length, 'no puzzle twice');
    await advance(page, r.left - 1500); assert.equal((await run(page)).finished, false); assert.ok(/^0:0[12] /.test(await lineOf(page)));
    await advance(page, 2000); await over(page); await settle(page);
    r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'time'); assert.equal(r.left, 0); assert.equal(r.fs, false);
    const c = await card(page);
    assert.equal(c.shown, true); assert.equal(c.title, W.time); assert.equal(c.text, W.isNew(12)); assert.equal(c.main, W.again); assert.deepEqual(c.small, [W.review, W.home]); assert.equal(c.eyebrow, W.title);
    [c.title, c.text, c.main].concat(c.small).forEach(noDash);
    assert.equal(await lineOf(page), W.line('0:00', 12, 1));
    const v = await page.evaluate(() => { const b = (q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height, left: r.left, right: r.right }; }; return { main: b('#sessionCard .ec-main'), smalls: [...document.querySelectorAll('#sessionCard .ec-small')].map((e) => e.getBoundingClientRect().height), vh: window.innerHeight, vw: window.innerWidth, scrollW: document.documentElement.scrollWidth, focus: document.activeElement && document.activeElement.className }; });
    assert.ok(v.main.h >= 44 && v.smalls.every((h) => h >= 44), 'tap targets'); assert.ok(v.main.bottom <= v.vh && v.main.top >= 0, 'the main button is on screen'); assert.ok(v.scrollW <= v.vw && v.main.left >= 0 && v.main.right <= v.vw);
    await shot(page, 'result-time');
    let p = await profNow(page);
    assert.equal(p.sprintBest, 12); assert.equal((await saved(page)).sprintBest, 12, 'saved on the device');
    assert.equal(p.rating, 1100, 'scenario 9: the rating'); assert.equal(p.rn, 7, 'and the rated count');
    assert.equal(await engineCalls(page), 0);
    // a tap on the board after the end does nothing; the clock is not running
    await advance(page, 60000); assert.equal((await run(page)).left, 0);
    // Home, then Train: Best: 12
    await page.locator('#sessionCard [data-act="home"]').click(); await settle(page);
    assert.equal(await st(page, 'tab'), 'coach'); assert.equal((await run(page)).on, false);
    await toTrain(page, vp);
    const t = await trainCard(page); assert.deepEqual(t.words, [W.title, W.text, W.best(12)]); assert.equal(t.btn, W.start);
    await shot(page, 'train-best');
    return page;
  }],
  ['S7, criterion 7: with a best of 14, a run of 2 says "You solved 2. Your best is 14." and the best stays 14; Sprint again starts a new run', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7, sprintBest: 14 }));
    await toTrain(page, vp); assert.deepEqual((await trainCard(page)).words, [W.title, W.text, W.best(14)]);
    await start(page, vp); const first = (await run(page)).pz;
    await solve(page); await solve(page);
    await advance(page, 200000); await over(page); await settle(page);
    let c = await card(page); assert.equal(c.title, W.time); assert.equal(c.text, W.other(2, 14)); assert.deepEqual(c.small, [W.home], 'scenario 14: no miss, no Review missed');
    assert.equal((await profNow(page)).sprintBest, 14);
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page);
    const r = await run(page); assert.equal(r.right, 0); assert.equal(r.wrong, 0); assert.equal(r.n, 1); assert.ok(r.left > 178000);
    assert.equal(await lineOf(page), W.line('3:00', 0, 0)); assert.ok(r.pz.rating < 700 && first.rating < 700, 'scenario 16: both runs start easy');
    // a run that equals the best is not a new best; one that beats it is
    for (let i = 0; i < 15; i++) await solve(page);
    await advance(page, 200000); await over(page); await settle(page);
    c = await card(page); assert.equal(c.text, W.isNew(15)); assert.equal((await profNow(page)).sprintBest, 15);
    return page;
  }],
  ['S8, criterion 6: with 2 misses and 1:30 left, a third miss shows the winning move for 1 second, then "Three misses."', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await start(page, vp); await solve(page); await miss(page); await miss(page);
    let r = await run(page); await advance(page, r.left - 90000);
    assert.ok(/^1:30 · Solved 1 · Misses 2 of 3$/.test(await lineOf(page)), await lineOf(page));
    const p = await miss(page, { stay: true }), t0 = p.t;
    r = await run(page); assert.equal(r.wrong, 3); assert.equal(r.finished, false, 'PS-D18: the answer shows first'); assert.deepEqual(r.arrows, [p.sol[r.pz.step].slice(0, 4)]);
    assert.ok(!(await card(page)).title, 'no result card yet');
    await over(page); const took = Date.now() - t0; assert.ok(took >= 800 && took < 2200, 'about 1 second: ' + took);
    await settle(page);
    r = await run(page); assert.equal(r.why, 'misses'); assert.equal(r.n, 4, 'no puzzle after the third miss');
    const c = await card(page); assert.equal(c.title, W.misses); assert.equal(c.text, W.isNew(1)); assert.deepEqual(c.small, [W.review, W.home]);
    assert.ok(/^1:(30|29) · Solved 1 · Misses 3 of 3$/.test(await lineOf(page)), 'time was left');
    const pr = await profNow(page); assert.equal(pr.rating, 1100); assert.equal(pr.rn, 7); assert.equal(pr.sprintBest, 1);
    await shot(page, 'result-misses');
    return page;
  }],
  ['S10, criterion 9: 3 solved and 2 missed: the day’s puzzle count is up by 5; the 2 missed are due tomorrow in Review missed; the solved ones and one cut off by the clock have no record', async (vp) => {
    const days = {}; days[dkey()] = { puz: 4, games: 1, course: 0, solved: 3 };
    const page = await open(vp, club({ rating: 1100, rn: 7, days, puz: { m0: { n: 2, ok: 1, box: 0, due: NOW + 9 * DAY } } }));
    await toTrain(page, vp); assert.equal(await page.evaluate(() => document.getElementById('reviewDueBtn').textContent), 'Review missed (0)');
    await start(page, vp);
    const solved = [], missed = [];
    solved.push((await solve(page)).id); missed.push((await miss(page)).id); solved.push((await solve(page)).id); solved.push((await solve(page)).id); missed.push((await miss(page)).id);
    // one more is on the board, half played or not: the clock cuts it off
    const cut = (await run(page)).pz.id;
    await advance(page, 200000); await over(page); await settle(page);
    const p = await profNow(page), d = p.days[dkey()];
    assert.equal(d.puz, 9, 'the day count is up by 5'); assert.equal(d.solved, 6, 'solved ones count as solved'); assert.equal(d.games, 1);
    assert.deepEqual(Object.keys(p.puz).sort(), ['m0'].concat(missed).sort(), 'only the missed ones have a record');
    missed.forEach((id) => { const r = p.puz[id]; assert.deepEqual([r.n, r.ok, r.box, r.sp], [1, 0, 0, 1]); assert.ok(Math.abs(r.due - (Date.now() + DAY)) < 60000, 'due tomorrow'); });
    solved.concat([cut]).forEach((id) => assert.equal(p.puz[id], undefined));
    assert.equal(p.rating, 1100); assert.equal(p.rn, 7);
    assert.deepEqual((await saved(page)).days[dkey()], d);
    // tomorrow they are in Train's Review missed
    assert.equal(await page.evaluate((t) => { const P = window.__coach.getProf(); return window.__coach.PZ.filter((q) => { const r = P.puz[q.id]; return r && r.due && r.due <= t && r.box < 2 && (r.n - r.ok) > 0; }).length; }, Date.now() + DAY + 60000), 2);
    return page;
  }],
  ['S11, criterion 10: Back ends the run: "Run ended." and the score, at once, and no Resume card anywhere, also after a restart', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await start(page, vp); await solve(page); await solve(page); await miss(page);
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), RKEY), null, 'nothing waits while a run is on');
    const used = await page.evaluate(() => window.__coach.backPressed());
    assert.equal(used, true);
    let r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'left'); assert.equal(r.right, 2);
    if (PH(vp)) assert.equal(r.scr, 'act', 'the card shows at once, on the board screen');
    await over(page); await settle(page);
    const c = await card(page); assert.equal(c.shown, true); assert.equal(c.title, W.left); assert.equal(c.text, W.isNew(2)); assert.deepEqual(c.small, [W.review, W.home]);
    const l = r.left; await advance(page, 30000); assert.equal((await run(page)).left, l, 'the clock is not running');
    assert.equal((await profNow(page)).sprintBest, 2);
    await shot(page, 'result-left');
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), RKEY), null);
    // every tab: no Resume card
    if (PH(vp)) await closeX(page);
    for (const t of ['train', 'coach', 'path', 'play', 'progress']) { await goTab(page, t); await settle(page, 150); assert.deepEqual(await resumeCards(page), [], 'no Resume card on ' + t); }
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), RKEY), null);
    await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); await settle(page);
    for (const t of ['train', 'coach']) { await goTab(page, t); await settle(page, 150); assert.deepEqual(await resumeCards(page), []); }
    assert.equal((await profNow(page)).sprintBest, 2);
    return page;
  }],
  ['S11, PS-D8: Close on a phone, Back in full screen and another tab on a wide screen each end the run and leave no Resume card', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    // Back in full screen
    await start(page, vp); await solve(page);
    await page.evaluate(() => document.getElementById('fullBtn').click()); await settle(page); assert.equal((await run(page)).fs, true);
    assert.equal(await page.evaluate(() => window.__coach.backPressed()), true);
    await over(page); await settle(page);
    let r = await run(page); assert.equal(r.why, 'left'); assert.equal(r.fs, false, 'the result card is not under full screen');
    let c = await card(page); assert.equal(c.title, W.left); assert.equal(c.text, W.isNew(1));
    await page.evaluate(() => localStorage.removeItem('suresh-chess-coach.fullscreen'));
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page);
    if ((await run(page)).fs) { await page.evaluate(() => document.getElementById('fullExit').click()); await settle(page); }
    await solve(page); await solve(page);
    if (PH(vp)) {
      await closeX(page); // Close: the run ends, the card shows at once on the board screen
      r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'left'); assert.equal(r.scr, 'act');
      c = await card(page); assert.equal(c.title, W.left); assert.equal(c.text, W.isNew(2));
      await closeX(page); await settle(page); // Close again leaves the card
      assert.equal(await st(page, 'scr'), 'tabs'); assert.equal((await run(page)).on, false); assert.deepEqual(await resumeCards(page), []);
    } else {
      await goTab(page, 'coach'); await settle(page); // another tab
      r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'left'); assert.equal(r.right, 2);
      assert.deepEqual(await resumeCards(page), []);
      await goTab(page, 'train'); await settle(page);
      c = await card(page); assert.equal(c.shown, true); assert.equal(c.title, W.left); assert.equal(c.text, W.isNew(2));
      // another set takes the board in a run: the run ends, its score kept
      await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page);
      for (let i = 0; i < 3; i++) await solve(page);
      await page.locator('#ratedBtn').click(); await settle(page, 1500);
      assert.equal((await run(page)).kind, 'puzzles'); assert.equal((await profNow(page)).sprintBest, 3, 'the score so far is kept');
    }
    assert.equal((await profNow(page)).sprintBest, PH(vp) ? 2 : 3); assert.equal(await page.evaluate((k) => (localStorage.getItem(k) || '').toLowerCase().indexOf('sprint') > -1, RKEY), false, 'a run is never saved to wait');
    return page;
  }],
  ['S12, criterion 10: the app goes to the background: the run is over with its score, the clock is not running, and "Run ended." is there on return', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await start(page, vp); for (let i = 0; i < 3; i++) await solve(page);
    await hide(page, true);
    let r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'left'); assert.equal(r.right, 3);
    const l = r.left; await advance(page, 60000); await settle(page, 500); assert.equal((await run(page)).left, l, 'the clock is not running');
    assert.equal((await profNow(page)).sprintBest, 3);
    await hide(page, false); await settle(page);
    r = await run(page); assert.equal(r.finished, true); assert.equal(r.right, 3);
    const c = await card(page); assert.equal(c.shown, true); assert.equal(c.title, W.left); assert.equal(c.text, W.isNew(3)); assert.deepEqual(c.small, [W.home]);
    assert.deepEqual(await resumeCards(page), []); assert.equal(await page.evaluate((k) => localStorage.getItem(k), RKEY), null);
    // hidden in the second a miss shows: still over, and no puzzle is dealt afterwards
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page);
    await miss(page, { stay: true }); await hide(page, true); await settle(page, 1400); await hide(page, false);
    r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'left'); assert.equal(r.n, 1); assert.equal(r.wrong, 1);
    return page;
  }],
  ['S13, criterion 11: Review missed on the result card opens this run’s missed puzzles as an untimed set with the normal feedback', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await start(page, vp); await solve(page);
    const m1 = await miss(page), m2 = await miss(page); await solve(page);
    await advance(page, 200000); await over(page); await settle(page);
    assert.deepEqual((await card(page)).small, [W.review, W.home]);
    await page.locator('#sessionCard [data-act="sprintreview"]').click();
    await page.waitForFunction(() => { const c = window.__coach.st; return c.ses && c.ses.kind === 'puzzles' && c.pz && !c.pz.wait; }, null, { timeout: 15000 }); await settle(page);
    const s = await page.evaluate(() => { const c = window.__coach.st, s = c.ses; return { kind: s.kind, title: s.title, count: s.count, review: !!s.opts.review, rated: s.rated, ids: s.items.map((p) => p.id), sprint: !!c.pz.sprint, text: s.msg && s.msg.text }; });
    assert.equal(s.kind, 'puzzles'); assert.equal(s.title, 'Review missed puzzles', 'as Train’s Review missed set'); assert.equal(s.count, 2); assert.equal(s.review, true); assert.equal(s.sprint, false);
    assert.deepEqual(s.ids.slice().sort(), [m1.id, m2.id].sort());
    const v = await seen(page); assert.ok(!/Solved \d+ · Misses/.test(v.text), 'untimed: no clock line: ' + v.text);
    assert.deepEqual(await shown(page, '#hintBtn'), ['hintBtn'], 'the normal puzzle: Hint is back');
    // solve the first one: the normal feedback and Next
    const sol = await page.evaluate(() => window.__coach.st.pz.p.sol.slice());
    for (let i = 0; i < sol.length; i += 2) { await page.waitForFunction(() => { const c = window.__coach.st; return c.pz && !c.pz.wait && !c.busy; }, null, { timeout: 30000 }); await tap(page, sol[i].slice(0, 2), sol[i].slice(2, 4)); }
    await page.waitForFunction(() => window.__coach.st.pz.done, null, { timeout: 30000 }); await settle(page);
    const f = await page.evaluate(() => { const s = window.__coach.st.ses; return { title: s.msg.title, canNext: s.canNext, right: s.right }; });
    assert.equal(f.title, 'Solved!'); assert.equal(f.canNext, true); assert.equal(f.right, 1);
    assert.equal((await G.nextBtn(page).count()) > 0 && await G.nextBtn(page).isVisible(), true, 'Next is there');
    await shot(page, 'review-missed');
    return page;
  }],
  ['S15, criterion 14: offline, the whole sprint works', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await watchEngine(page);
    // the app's fonts are bundled files that load on first use; on a phone they are always on the device, but the browser's
    // offline mode also cuts off the local test server, so every font face is loaded before going offline (as f1.spec.js)
    await page.evaluate(() => Promise.all(Array.from(document.fonts).map((f) => f.load().catch(() => null))));
    await page.context().setOffline(true);
    await start(page, vp); await solve(page); await miss(page); await solve(page);
    await advance(page, 200000); await over(page); await settle(page);
    const c = await card(page); assert.equal(c.title, W.time); assert.equal(c.text, W.isNew(2));
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page); await solve(page);
    assert.equal(await engineCalls(page), 0); assert.deepEqual(page.outside, []);
    await page.context().setOffline(false);
    return page;
  }],
  ['S16, criterion 12, PS-D13: two runs both start easy, a run climbs, no puzzle comes twice, and today’s unsolved daily puzzle is left out', async (vp) => {
    const firsts = [], openers = [];
    for (const seed of [3, 4, 5, 6]) {
      const page = await open(vp, club({ rating: 1900, rn: 30 }), { seed });
      await start(page, vp);
      for (let i = 0; i < 9; i++) await solve(page);
      const r = await run(page);
      assert.ok(r.ratings.slice(0, 3).every((x) => x < 700), 'easy start whatever the rating (PS-D3): ' + r.ratings);
      assert.ok(Math.abs(r.ratings[3] - 680) <= 60, 'PS-D13: the fourth aims near 680: ' + r.ratings);
      for (let i = 7; i < r.ratings.length; i++) assert.ok(r.ratings[i] > r.ratings[i - 4], 'it climbs: ' + r.ratings);
      openers.push(...r.ratings.slice(0, 3));
      assert.equal(new Set(r.ids).size, r.ids.length);
      firsts.push(r.ids[0]);
      assert.deepEqual(page.errors, []); await page.context().close();
    }
    // PS-D13: the openers come from all puzzles under 700, not only from near 500
    assert.ok(Math.max(...openers) - Math.min(...openers) > 120, 'openers vary: ' + openers); assert.ok(openers.some((x) => x > 620) || openers.some((x) => x < 440), 'beyond 500 plus or minus 60: ' + openers);
    assert.ok(new Set(firsts).size >= 3, 'different first puzzles: ' + firsts);
    // the same random numbers deal the same first puzzle, unless it is today's daily puzzle and still unsolved
    const X = firsts[0];
    let page = await open(vp, club({ rating: 1900, rn: 30, daily: { d: dkey(), id: X, r: 'solved', n: 1 } }), { seed: 3 });
    await start(page, vp); assert.equal((await run(page)).ids[0], X, 'a solved daily puzzle can be dealt');
    await page.context().close();
    page = await open(vp, club({ rating: 1900, rn: 30, daily: { d: dkey(), id: X, r: null, n: 0 } }), { seed: 3 });
    await start(page, vp); const r = await run(page);
    assert.notEqual(r.ids[0], X, 'PS-D13: today’s unsolved daily puzzle is left out'); assert.ok(r.ratings[0] < 700);
    return page;
  }],
  ['Criterion 13, PS-D11: Rani is silent while the clock runs and reads the result card, once', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7, voice: true, voiceAsked: true }), { voices: [{ lang: 'en-IN', name: 'Rishi', default: true }] });
    const said = () => page.evaluate(() => window.__v.said.slice());
    await start(page, vp); await solve(page); await miss(page); await solve(page); await settle(page, 400);
    assert.deepEqual(await said(), [], 'nothing is read in a run');
    await advance(page, 200000); await over(page); await settle(page, 600);
    const s = await said(); assert.equal(s.length, 1, JSON.stringify(s)); assert.ok(s[0].indexOf(W.time) > -1 && s[0].indexOf(W.isNew(2)) > -1, s[0]);
    await page.evaluate(() => window.__coach.note('x')); await settle(page, 300);
    assert.equal((await said()).length, 1, 'read once');
    return page;
  }],
  // ---------- fix round 1 ----------
  ['PS-D19, PS-D21 (owner): no best until a run solves at least 1: "You solved 0." and no Best line; a saved 0 reads as no best; a 0 run with a best of 14 names it', async (vp) => {
    let page = await open(vp, club({ rating: 1100, rn: 7 }));
    await start(page, vp); await miss(page);
    await advance(page, 200000); await over(page); await settle(page);
    let c = await card(page); assert.equal(c.title, W.time); assert.equal(c.text, W.none(0)); noDash(c.text);
    assert.equal((await profNow(page)).sprintBest, null, 'nothing is saved as best'); assert.equal((await saved(page)).sprintBest, null);
    await page.locator('#sessionCard [data-act="home"]').click(); await settle(page); await toTrain(page, vp);
    assert.deepEqual((await trainCard(page)).words, [W.title, W.text], 'no Best line');
    await shot(page, 'result-none');
    assert.deepEqual(page.errors, []); await page.context().close();
    // a profile holding 0 (the earlier build, or a merge)
    page = await open(vp, club({ rating: 1100, rn: 7, sprintBest: 0 }));
    await toTrain(page, vp); assert.deepEqual((await trainCard(page)).words, [W.title, W.text]); assert.equal((await profNow(page)).sprintBest, null);
    await start(page, vp); await advance(page, 200000); await over(page); await settle(page);
    assert.equal((await card(page)).text, W.none(0));
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page); await solve(page); await advance(page, 200000); await over(page); await settle(page);
    assert.equal((await card(page)).text, W.isNew(1), 'the first run above 0 is a new best'); assert.equal((await profNow(page)).sprintBest, 1);
    assert.deepEqual(page.errors, []); await page.context().close();
    page = await open(vp, club({ rating: 1100, rn: 7, sprintBest: 14 }));
    await start(page, vp); await advance(page, 200000); await over(page); await settle(page);
    assert.equal((await card(page)).text, W.other(0, 14)); assert.equal((await profNow(page)).sprintBest, 14);
    return page;
  }],
  ['PS-D26 (owner): Progress leaves sprint misses out of its theme scores and weakest theme; they count from the next try outside a sprint', async (vp) => {
    let page = await open(vp, club({ rating: 1100, rn: 7 }));
    const X = await opener(page, 40);
    // fix round 2: a run with misses and no other puzzle history: Progress keeps its empty note, no "0/0" row
    await start(page, vp); await miss(page); await miss(page); await miss(page); await settle(page);
    if (PH(vp)) await closeX(page); await goTab(page, 'progress'); await settle(page);
    const ts = await page.evaluate(() => { const e = document.getElementById('themeStats'); return { text: e.innerText, rows: e.querySelectorAll('.thstat').length, note: !!e.querySelector('.empty-note') }; });
    assert.equal(ts.rows, 0, 'no theme row: ' + ts.text); assert.equal(ts.note, true, 'the empty note'); assert.ok(!/0\/0/.test(ts.text), ts.text);
    assert.deepEqual(page.errors, []); await page.context().close();
    const puz = {}; puz[X] = { n: 3, ok: 2, box: 1, due: NOW + 9 * DAY };
    page = await open(vp, club({ rating: 1100, rn: 7, puz }));
    const weak = async () => { if (PH(vp) && (await st(page, 'scr')) === 'act') await closeX(page); await goTab(page, 'progress'); await settle(page); return page.evaluate(() => document.getElementById('panel-progress').innerText); };
    assert.ok(/weakest theme is .*\(67% solved\)/.test(await weak()), 'before: 2 of 3');
    await toTrain(page, vp); await force(page, X); await start(page, vp);
    assert.equal((await run(page)).pz.id, X, 'the seeded puzzle is dealt');
    await miss(page); await miss(page); await miss(page); await settle(page);
    let p = await profNow(page);
    assert.deepEqual([p.puz[X].n, p.puz[X].ok, p.puz[X].box, p.puz[X].sp], [4, 2, 0, 1], 'PS-D17: recorded as a rated miss, marked as a sprint miss');
    assert.ok(Math.abs(p.puz[X].due - (Date.now() + DAY)) < 60000, 'due tomorrow: still joins Review missed');
    assert.equal(Object.keys(p.puz).length, 3);
    const t1 = await weak();
    assert.ok(/weakest theme is .*\(67% solved\)/.test(t1), 'after the run: still 2 of 3, not 2 of 4, and no theme at 0%: ' + (/weakest theme[^\n]*/.exec(t1) || [''])[0]);
    // the next try outside a sprint: the sprint miss counts from now (2 of 5 after a miss, 3 of 5 after a solve)
    await toTrain(page, vp);
    await page.evaluate((x) => { const P = window.__coach.getProf(); P.puz[x].due = Date.now() - 1000; Object.keys(P.puz).forEach((k) => { if (k !== x) P.puz[k].due = Date.now() + 5 * 86400000; }); }, X);
    await goTab(page, 'coach'); await goTab(page, 'train'); await settle(page);
    assert.equal(await page.evaluate(() => document.getElementById('reviewDueBtn').textContent), 'Review missed (1)');
    await page.locator('#reviewDueBtn').click();
    await page.waitForFunction(() => { const c = window.__coach.st; return c.ses && c.ses.kind === 'puzzles' && c.pz && !c.pz.wait; }, null, { timeout: 15000 }); await settle(page);
    const sol = await page.evaluate(() => window.__coach.st.pz.p.sol.slice()); assert.equal(await page.evaluate(() => window.__coach.st.pz.p.id), X);
    for (let i = 0; i < sol.length; i += 2) { await page.waitForFunction(() => { const c = window.__coach.st; return c.pz && !c.pz.wait && !c.busy; }, null, { timeout: 30000 }); await tap(page, sol[i].slice(0, 2), sol[i].slice(2, 4)); }
    await page.waitForFunction(() => window.__coach.st.pz.done, null, { timeout: 30000 }); await settle(page);
    p = await profNow(page); assert.deepEqual([p.puz[X].n, p.puz[X].ok, 'sp' in p.puz[X]], [5, 3, false], 'the try outside a sprint clears the mark');
    assert.ok(/weakest theme is .*\(60% solved\)/.test(await weak()), 'now 3 of 5');
    return page;
  }],
  ['PS-D27 (owner): the Settings gear is hidden during a run and back on the result card; any way into Settings or the quick check ends the run', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await toTrain(page, vp); assert.ok((await gears(page)).length >= 1, 'a gear before the run');
    await start(page, vp); await solve(page);
    assert.deepEqual(await gears(page), [], 'no gear in a run');
    await shot(page, 'run-nogear');
    const bar = await seen(page); assert.equal(bar.line.on, true); assert.equal(bar.line.clip, false);
    await advance(page, 200000); await over(page); await settle(page);
    assert.ok((await gears(page)).length >= 1, 'the gear is back on the result card');
    // an entry that is still reachable (the app's own call): the run ends, "Run ended."
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page); await solve(page); await solve(page);
    await page.evaluate(() => window.__coach.openSettings()); await settle(page);
    let r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'left'); assert.equal(r.right, 2);
    await page.locator('[data-act="settingsclose"]').click(); await settle(page);
    assert.equal((await card(page)).title, W.left);
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page); await solve(page);
    await page.evaluate(() => window.__coach.openPlacement(true)); await settle(page);
    r = await run(page); assert.ok(!r.on || (r.finished && r.why === 'left'), 'the quick check ends the run'); assert.equal((await profNow(page)).sprintBest, 2);
    return page;
  }],
  ['PS-D28: a move at or after 0:00 does not count: not a solving move, not a third miss; the card says "Time is up."', async (vp) => {
    // the time is put past 0 and the move is made in the same task, before the clock's own tick can end the run
    const late = (page, mv) => page.evaluate((m) => { const c = window.__coach.st.ses.sp.clock; c.used = 180000 + 5; const press = (q) => { const e = document.querySelector('#board .sq[data-sq="' + q + '"]'), r = e.getBoundingClientRect(), o = { bubbles: true, pointerId: 1, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); }; press(m[0]); press(m[1]); const s = window.__coach.st.ses; return { finished: !!s.finished, why: s.sp.why, right: s.right, wrong: s.wrong }; }, mv);
    let page = await open(vp, club({ rating: 1100, rn: 7, sprintBest: 2 }));
    await start(page, vp); await solve(page); await solve(page);
    let b = await run(page), p0 = await profNow(page);
    // a move that would solve it (or be its first right move)
    let a = await late(page, [b.pz.sol[0].slice(0, 2), b.pz.sol[0].slice(2, 4)]);
    assert.deepEqual(a, { finished: true, why: 'time', right: 2, wrong: 0 }, 'the run ended on time before the move was judged');
    await over(page); await settle(page);
    let c = await card(page); assert.equal(c.title, W.time); assert.equal(c.text, W.other(2, 2), 'not a new best');
    let p1 = await profNow(page); assert.equal(p1.sprintBest, 2); assert.deepEqual(p1.days[dkey()], p0.days[dkey()], 'the day count'); assert.deepEqual(p1.puz, p0.puz);
    assert.deepEqual(page.errors, []); await page.context().close();
    // a move that would be the third miss
    page = await open(vp, club({ rating: 1100, rn: 7 }));
    await start(page, vp); await solve(page); await miss(page); await miss(page);
    b = await run(page); p0 = await profNow(page); const mv = await wrongMove(page);
    a = await late(page, mv);
    assert.deepEqual(a, { finished: true, why: 'time', right: 1, wrong: 2 });
    await over(page); await settle(page);
    c = await card(page); assert.equal(c.title, W.time); assert.equal(c.text, W.isNew(1));
    p1 = await profNow(page); assert.deepEqual(p1.days[dkey()], p0.days[dkey()]); assert.deepEqual(p1.puz, p0.puz, 'Review missed is as it was'); assert.equal(p1.puz[b.pz.id], undefined);
    assert.equal((await run(page)).missed.length, 2);
    return page;
  }],
  ['PS-D30: a run ended while the page is hidden: Rani reads the result card when the player returns, once', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7, voice: true, voiceAsked: true }), { voices: [{ lang: 'en-IN', name: 'Rishi', default: true }] });
    const said = () => page.evaluate(() => window.__v.said.slice());
    await start(page, vp); await solve(page); await solve(page);
    await hide(page, true); await settle(page, 500);
    assert.equal((await run(page)).why, 'left'); assert.deepEqual(await said(), [], 'nothing is said in the background');
    await hide(page, false); await settle(page, 600);
    let s = await said(); assert.equal(s.length, 1, JSON.stringify(s)); assert.ok(s[0].indexOf(W.left) > -1 && s[0].indexOf(W.isNew(2)) > -1, s[0]);
    await page.evaluate(() => window.__coach.note('x')); await settle(page, 300); await hide(page, true); await hide(page, false); await settle(page, 300);
    assert.equal((await said()).length, 1, 'read once');
    // fix round 2: the page went away with no pageshow after it (the away mark would stay): the next run, played on screen, is read
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await settle(page, 200);
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page); await solve(page);
    await advance(page, 200000); await over(page); await settle(page, 600);
    s = await said(); assert.equal(s.length, 2, JSON.stringify(s)); assert.ok(s[1].indexOf(W.time) > -1 && s[1].indexOf(W.other(1, 2)) > -1, s[1]);
    return page;
  }],
  ['PS-D30, PS-D8: the app’s pause ends the run and she does not start speaking as the app leaves; she reads the card on return (pause before hidden, and hidden before pause)', async (vp) => {
    for (const order of ['pause-hidden', 'hidden-pause', 'pause-only']) {
      const page = await open(vp, club({ rating: 1100, rn: 7, voice: true, voiceAsked: true }), { voices: [{ lang: 'en-IN', name: 'Rishi', default: true }], app: true });
      const said = () => page.evaluate(() => window.__v.said.slice());
      await start(page, vp); await solve(page);
      if (order === 'hidden-pause') { await hide(page, true); await fire(page, 'pause'); }
      else { await fire(page, 'pause'); assert.equal((await run(page)).why, 'left', 'the pause listener ends the run'); if (order === 'pause-hidden') await hide(page, true); }
      await settle(page, 500);
      let r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'left'); assert.equal(r.right, 1);
      assert.deepEqual(await said(), [], order + ': she says nothing as the app leaves');
      if (order === 'hidden-pause') { await fire(page, 'resume'); await hide(page, false); } else if (order === 'pause-hidden') { await hide(page, false); await fire(page, 'resume'); } else await fire(page, 'resume');
      await settle(page, 600);
      const s = await said(); assert.equal(s.length, 1, order + ': ' + JSON.stringify(s)); assert.ok(s[0].indexOf(W.left) > -1 && s[0].indexOf(W.isNew(1)) > -1, s[0]);
      assert.equal((await card(page)).title, W.left);
      if (order === 'pause-only') return page;
      assert.deepEqual(page.errors, []); await page.context().close();
    }
  }],
  ['PS-D8, PS-D18: Back, the page hidden, or the page going away during the third miss’s 1 second: the run is over as "Three misses." and nothing more is dealt; pagehide ends a run', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    for (const how of ['back', 'hide']) {
      if (how === 'back') await start(page, vp); else { await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page); }
      await solve(page); await miss(page); await miss(page); await miss(page, { stay: true });
      let r = await run(page); assert.equal(r.finished, false); assert.equal(r.wrong, 3);
      if (how === 'back') assert.equal(await page.evaluate(() => window.__coach.backPressed()), true); else await hide(page, true);
      r = await run(page); assert.equal(r.finished, true, how); assert.equal(r.why, 'misses', how + ': it ended on the third miss'); assert.equal(r.n, 4);
      await settle(page, 1500); if (how === 'hide') await hide(page, false); await settle(page);
      r = await run(page); assert.equal(r.n, 4, 'nothing is dealt afterwards'); assert.equal(r.right, 1); assert.equal(r.wrong, 3);
      const c = await card(page); assert.equal(c.shown, true); assert.equal(c.title, W.misses); assert.equal(c.text, how === 'back' ? W.isNew(1) : W.other(1, 1));
      assert.deepEqual(await resumeCards(page), []);
    }
    // pagehide
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready(page); await solve(page); await solve(page);
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    let r = await run(page); assert.equal(r.finished, true); assert.equal(r.why, 'left'); assert.equal(r.right, 2); assert.equal((await profNow(page)).sprintBest, 2);
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow'))); await settle(page);
    assert.equal((await card(page)).title, W.left); assert.equal((await card(page)).text, W.isNew(2));
    return page;
  }],
  ['PS-D16, PS-D17: a puzzle with a record keeps it byte for byte on a sprint solve; a sprint miss on it gives the rated-miss record', async (vp) => {
    let page = await open(vp, club({ rating: 1100, rn: 7 }));
    const X = await opener(page, 77); await page.context().close();
    const rec = { n: 4, ok: 3, box: 2, due: NOW + 6 * DAY }, puz = {}; puz[X] = rec;
    page = await open(vp, club({ rating: 1100, rn: 7, puz }));
    const before = await page.evaluate((x) => JSON.stringify(window.__coach.getProf().puz[x]), X);
    await toTrain(page, vp); await force(page, X); await start(page, vp);
    assert.equal((await run(page)).pz.id, X); await solve(page);
    assert.equal(await page.evaluate((x) => JSON.stringify(window.__coach.getProf().puz[x]), X), before, 'PS-D16: byte for byte');
    assert.equal(JSON.stringify((await saved(page)).puz[X]), before, 'and in the save');
    await advance(page, 200000); await over(page); await settle(page);
    assert.deepEqual(page.errors, []); await page.context().close();
    page = await open(vp, club({ rating: 1100, rn: 7, puz }));
    await toTrain(page, vp); await force(page, X); await start(page, vp);
    assert.equal((await run(page)).pz.id, X); await miss(page);
    const r = (await profNow(page)).puz[X];
    assert.deepEqual([r.n, r.ok, r.box, r.sp], [5, 3, 0, 1], 'PS-D17: one more try, box 0, as a rated miss'); assert.ok(Math.abs(r.due - (Date.now() + DAY)) < 60000, 'due tomorrow');
    const pr = await profNow(page); assert.equal(pr.rating, 1100); assert.equal(pr.rn, 7);
    return page;
  }],
  ['PS-D24: no tip or ad slot during a run; the result card has the slot every activity end has', async (vp) => {
    const page = await open(vp, club({ rating: 1100, rn: 7 }));
    await start(page, vp); await solve(page);
    assert.deepEqual(await slots(page), [], 'no slot in a run');
    await page.evaluate(() => document.getElementById('fullBtn').click()); await settle(page); assert.deepEqual(await slots(page), [], 'nor in full screen');
    await page.evaluate(() => { const b = document.getElementById('fullExit'); if (b) b.click(); }); await settle(page);
    await miss(page, { stay: true }); assert.deepEqual(await slots(page), [], 'nor while a miss shows');
    await dealt(page, 3); await advance(page, 200000); await over(page); await settle(page, 500);
    const s = await slots(page); assert.equal(s.length, 1, 'one slot on the result card: ' + JSON.stringify(s));
    await shot(page, 'result-slot');
    return page;
  }],
];

G.run(cases, VIEWPORTS, ONLY);
