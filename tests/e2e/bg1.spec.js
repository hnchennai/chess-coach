// E2E for slice BG1, Bring your games (docs/specs/bring-your-games.product.md): BG-D1 to BG-D23, scenarios 1 to 14,
// acceptance criteria 1 to 14.
// Scenario 13 (offline), criterion 1: the runner fails any case in which a request leaves the app's own files, and the cases
// that bring a game count every request of any kind from the tap on "Bring a game" to the open review: there is none.
// Deterministic: all cases but one grade through the test seam window.__coach.bring.grader(fn). fn(i, sans, user) gives the
// note of move i (or a promise of it, so a test can stop the reading at a move); with no fn, or when fn gives nothing, the
// app's own grader grades the move. The last case uses the app's own grader (Stockfish) on a short game.
// Run: BG1_VP=412x915 node tests/e2e/bg1.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// BG1_VP: 360x800 | 412x915 | 1280x900. BG1_ONLY=<regex> runs matching cases. BG1_SHOTS=<dir> saves screenshots.
// Built on the helpers of g2.spec.js.
const assert = require('assert/strict');
const path = require('path');
const G = require('./g2.spec.js');
const B = require('../../www/js/bring.js');
const { Chess } = require('../../www/vendor/chess.js');
const { newPage, st, hist, savedGame, goTab, closeX, text, resume, prof, club, improver, game, PAST, SANS22, PH, NOW, DAY, PKEY, GKEY } = G;

const ALL = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }];
const VIEWPORTS = ALL.filter((v) => !process.env.BG1_VP || v.width + 'x' + v.height === process.env.BG1_VP);
const ONLY = process.env.BG1_ONLY ? new RegExp(process.env.BG1_ONLY) : null;
const SHOTS = process.env.BG1_SHOTS || '';
const BKEY = 'suresh-chess-coach.brought.v1';
// The spec's wording table, letter for letter.
const W = { button: 'Bring a game', title: 'Bring a game', line: 'Paste a game from Lichess, Chess.com or any chess app. Rani will review it and turn your blunders into puzzles.',
  open: 'Open a file', read: 'Read game', which: 'Which game?', side: 'Which side were you?', reading: (k, n) => 'Rani is reading your game. Move ' + k + ' of ' + n + '.', cancel: 'Cancel',
  list: 'Games you brought', none: 'Brought game', errRead: 'I could not read a game in that text.', errStart: 'I can only read games that start from the normal starting position.' };

// A legal game of n plies, the same every run (a small fixed sequence picks each move); it never ends before n.
function longGame(n, seed) {
  const g = new Chess(); let s = seed;
  while (g.history().length < n) {
    const ms = g.moves(); let k = 0, ok = false;
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    for (; k < ms.length && !ok; k++) { g.move(ms[(s + k) % ms.length]); if (g.game_over() || g.in_check()) g.undo(); else ok = true; }
    assert.ok(ok, 'a move at ply ' + g.history().length);
  }
  return g.history();
}
const pgn = (sans, tags, res) => Object.keys(tags || {}).map((k) => '[' + k + ' "' + tags[k] + '"]').join('\n') + '\n\n' + sans.map((m, i) => (i % 2 ? '' : (i / 2 + 1) + '. ') + m).join(' ') + (res ? ' ' + res : '') + '\n';
const fenAt = (sans, k) => { const g = new Chess(); sans.slice(0, k).forEach((m) => g.move(m)); return g.fen(); };
const key = (fen) => 'my:' + fen.split(' ').slice(0, 4).join(' ');
// another legal move at ply k, as the grader's "best": { from, to, san } (never a promotion, never the move played)
const other = (sans, k) => { const g = new Chess(); sans.slice(0, k).forEach((m) => g.move(m)); const m = g.moves({ verbose: true }).filter((x) => x.san !== sans[k] && !x.promotion)[0]; return { from: m.from, to: m.to, san: m.san }; };
const G40 = longGame(80, 7), G40B = longGame(80, 99), SHORT = longGame(12, 3);
const TAGS = { Event: 'Rated Blitz game', Site: 'https://lichess.org/abcdefgh', Date: '2026.12.12', White: 'Asha', Black: 'Ravi', Result: '0-1', Variant: 'Standard' };
const PGN40 = pgn(G40, TAGS, '0-1');
const BL = { 10: other(G40, 10), 30: other(G40, 30) }; // Asha (White) blundered twice; Black's "blunder" at 21 must make no puzzle
const mistEnt = (fen, best, was, o) => Object.assign({ id: key(fen), fen, best, was, t: NOW - DAY, n: 0, ok: 0, due: NOW - DAY, done: false }, o);
// a kept game, as the app saves it
const kept = (sans, user, o, t) => { const ann = {}, notes = {}; sans.forEach((s, i) => { const own = i % 2 === (user === 'w' ? 0 : 1); notes[i] = own ? { side: 'u', cls: 'good', san: s, text: 'Kept note ' + i + '.', tip: '', tag: null, ev: 0, best: null } : { side: 'e', why: [{ c: '', h: 'Kept reason ' + i + '.' }], ev: 0 }; if (own) ann[i] = 'good'; }); return B.entry(Object.assign({ w: '', b: '', res: '', d: 0, sans }, o), user, ann, notes, t); };

const settle = (page, ms) => page.waitForTimeout(ms == null ? 350 : ms);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const profNow = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__coach.getProf())));
const list = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), BKEY);
const dueNow = (page) => page.evaluate(() => window.Mistakes.due(window.__coach.getProf().mist, Date.now()).length);
const reload = async (page) => { await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); await settle(page); };
// The test seam: every move gets a canned note at once. o.blund: { ply: best } (graded a blunder, whoever's move it is);
// o.holds: plies at which the reading waits for release().
const fake = (page, o) => page.evaluate((o) => {
  const T = window.__bg = { calls: [], waiting: null, holds: (o && o.holds) || [] };
  T.release = () => { const w = T.waiting; T.waiting = null; if (w) w(); };
  window.__coach.bring.grader((i, sans, user) => {
    T.calls.push(i);
    const own = i % 2 === (user === 'w' ? 0 : 1), bl = o && o.blund && o.blund[i];
    const note = own ? { side: 'u', cls: bl ? 'blund' : 'good', san: sans[i], text: 'My note ' + i + '.', tip: '', tag: null, ev: 0, best: bl || null } : { side: 'e', why: [{ c: '', h: 'Their reason ' + i + '.' }], ev: 0 };
    if (T.holds.indexOf(i) > -1) return new Promise((res) => { T.waiting = () => res(note); });
    return note;
  });
}, o || null);
const held = (page, i) => page.waitForFunction((k) => window.__bg.waiting && window.__bg.calls[window.__bg.calls.length - 1] === k, i, { timeout: 30000 });
const release = (page) => page.evaluate(() => window.__bg.release());
const calls = (page) => page.evaluate(() => window.__bg.calls.length);
// Play's start page (a phone leaves the board screen first; a wide screen closes an open review: "Close review")
const toPlay = async (page, vp) => {
  if (PH(vp) && (await st(page, 'scr')) === 'act') await closeX(page);
  await goTab(page, 'play'); await settle(page, 250);
  if (!PH(vp) && (await st(page, 'mode')) === 'review') { assert.equal(await page.locator('#modeExit').textContent(), 'Close review'); await page.locator('#modeExit').click(); await settle(page, 250); }
};
const openBring = async (page, vp) => { await toPlay(page, vp); await page.locator('#bringBtn').click(); await page.waitForSelector('#bringSheet:not([hidden]) #bgText'); await settle(page, 300); };
// the sheet, as the player reads it
const sheet = (page) => page.evaluate(() => {
  const sh = document.getElementById('bringSheet'), on = (e) => !!e && e.getClientRects().length > 0, q = (s) => sh.querySelector(s), tx = (s) => { const e = q(s); return e && on(e) ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  if (!sh || sh.hidden) return { open: false };
  const pn = q('.sheet-panel').getBoundingClientRect(), msg = q('#bgMsg'), box = q('#bgText');
  return { open: true, step: window.__coach.bring.step(), title: tx('#bgTitle'), line: tx('#bgLine'), q: tx('#bgQ'), prog: tx('#bgProg'), msg: msg ? msg.textContent : null, msgRole: msg ? msg.getAttribute('role') : null,
    msgUnder: msg && box && on(msg) ? msg.getBoundingClientRect().top >= box.getBoundingClientRect().bottom - 1 : null, typed: box ? box.value : null,
    btns: [...sh.querySelectorAll('#bgBody button')].filter(on).map((b) => ({ t: b.textContent.replace(/\s+/g, ' ').trim(), h: Math.round(b.getBoundingClientRect().height), primary: b.classList.contains('primary') })),
    x: (() => { const r = q('[data-act="bgclose"]').getBoundingClientRect(); return { w: r.width, h: r.height }; })(),
    inside: pn.left >= 0 && pn.right <= window.innerWidth + 0.5 && pn.top >= 0 && pn.bottom <= window.innerHeight + 0.5, sideways: document.documentElement.scrollWidth > window.innerWidth, dash: /[\u2013\u2014]/.test(sh.textContent) };
});
const paste = async (page, t) => { await page.locator('#bgText').fill(t); await page.locator('#bringSheet [data-act="bgread"]').click(); await settle(page, 200); };
const pickSide = async (page, c) => { await page.locator('#bringSheet [data-bgside="' + c + '"]').click(); };
// the reading is over: the sheet is gone and the review is on the board
const reviewOpen = async (page) => { await page.waitForFunction(() => document.getElementById('bringSheet').hidden && window.__coach.st.mode === 'review' && !!window.__coach.st.rv, null, { timeout: 120000 }); await settle(page); };
const rv = (page) => page.evaluate(() => { const r = window.__coach.st.rv; return r ? { ply: r.ply, past: r.past, user: r.user, n: r.sans.length, notes: Object.keys(r.notes).length, ann: r.ann, blund: r.counts ? r.counts.blund : null, nav: document.getElementById('navPos').textContent, analysing: /Analyzing/.test(document.getElementById('vTitle').textContent) } : null; });
// the words about a move, wherever the review shows them: on screen now (words), and in the page at all (all: a phone's board
// screen shows Rani's bubble, a wide screen her card)
const PARTS = ['coach', 'oppCard', 'coachStrip', 'oppName', 'modeText', 'oppLevel'];
const words = (page) => page.evaluate((ids) => ids.map((id) => { const e = document.getElementById(id); return e && e.getClientRects().length ? e.innerText : ''; }).join(' | '), PARTS);
const all = (page) => page.evaluate((ids) => ids.map((id) => { const e = document.getElementById(id); return e && !e.hidden ? e.textContent : ''; }).join(' | '), PARTS);
// every request the page makes, of any kind (criterion 1). Left out: the app's own typeface files, which sit in the app's
// package and are read from it the first time a typeface is drawn (the box and the move chips use the mono face).
const watch = (page) => { const seen = []; page.on('request', (r) => { if (!/^http:\/\/127\.0\.0\.1:\d+\/fonts\/[a-z0-9\-\/]+\.woff2$/.test(r.url())) seen.push(r.url()); }); return seen; };
const nextPly = async (page) => { await page.evaluate(() => document.getElementById('navNext').click()); await settle(page, 200); };
// Play's two new things, as the player sees them
const play = (page) => page.evaluate(() => {
  const on = (e) => !!e && !e.hidden && e.getClientRects().length > 0, b = document.getElementById('bringBtn'), c = document.getElementById('broughtPlay'), rc = document.getElementById('recentPlay');
  return { button: on(b) ? b.textContent.trim() : null, buttonH: on(b) ? Math.round(b.getBoundingClientRect().height) : 0, primary: on(b) && b.classList.contains('primary'),
    title: on(c) ? c.querySelector('.eyebrow').textContent : null, rows: on(c) ? [...c.querySelectorAll('.bgrow')].map((r) => r.querySelector('.bg-line').textContent.replace(/\s+/g, ' ').trim()) : [],
    revs: on(c) ? [...c.querySelectorAll('.bgrow button')].map((x) => ({ t: x.textContent.trim(), h: Math.round(x.getBoundingClientRect().height) })) : [],
    under: on(c) && on(rc) ? c.getBoundingClientRect().top >= rc.getBoundingClientRect().bottom - 1 : null, after: !!(c && rc && (rc.compareDocumentPosition(c) & 4)),
    recent: on(rc) ? rc.querySelectorAll('.hrow').length : 0, sideways: document.documentElement.scrollWidth > window.innerWidth };
});
const dayText = (page, t) => page.evaluate((x) => new Date(x).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), t);
const row = async (page, t, rest) => (await dayText(page, t)) + ' · ' + rest;
const noDash = (s) => assert.ok(!/—|–/.test(s), 'no dash: ' + s);
const touchOk = (h, what) => assert.ok(h >= 44, what + ' is at least 44px tall: ' + h);
// what a brought game must never move (BG-D20, D21). The saved game: its moves, sides, grades and notes. Left out, as for
// any review of a past game today: closing a review looks at the position on the board again and saves that look (evalW, t).
const gameFacts = (g) => g && { sans: g.sans, user: g.user, level: g.level, ann: g.ann, notes: g.notes, tags: g.tags, recorded: g.recorded, goal: g.goal, flipped: g.flipped, fb: g.fb, opp: g.opp };
const facts = async (page) => { const p = await profNow(page); return ({ games: p.games, days: p.days, rating: p.rating, rn: p.rn, reviewed: p.reviewed, level: p.level, levelT: p.levelT, course: p.course, puz: p.puz, badges: p.badges, sprintBest: p.sprintBest, game: gameFacts(await savedGame(page)), hist: await hist(page) }); };
const same = (a, b, why) => { Object.keys(b).forEach((k) => assert.deepEqual(a[k], b[k], (why || 'BG-D20, D21') + ': ' + k)); assert.deepEqual(a, b, why); };
// A fake speechSynthesis that records every line (as rs1.spec.js).
function fakeSpeech(voices) {
  const V = window.__v = { said: [], end: null };
  const S = { getVoices() { return voices; }, addEventListener() {}, speak(u) { V.said.push(u.text); V.end = () => { if (u.onend) u.onend({}); }; }, cancel() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: S, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t || ''; };
}
const said = (page) => page.evaluate(() => window.__v.said.slice());
const RECORD = () => [PAST({ id: 'g1', r: 'W' }), PAST({ id: 'g2', r: 'W', d: NOW - 2 * DAY }), PAST({ id: 'g3', r: 'L', d: NOW - 3 * DAY })];

const cases = [
  // ---------- scenarios 1, 2, 3, 10, 11, 13, 14; criteria 1, 5, 6, 7, 8, 9, 10, 11, 14 ----------
  ['S1 to S3, S10, S11, S13, S14: a pasted 40 move game: the side, the count going up, the review at move 1 with every move graded, the row, 2 puzzles; nothing else moves; it survives a restart', async (vp) => {
    const page = await newPage(vp, club({ games: RECORD(), rating: 1337, rn: 12, reviewed: ['g1'] }), { game: game(SANS22), tab: 'play' });
    const reqs = watch(page);
    // the game in progress is at rest: the engine is up and has looked at the position on the board (that look is saved with the game)
    await page.waitForFunction(() => window.Brain.state() === 'ready' && !window.__coach.st.busy, null, { timeout: 60000 }); await settle(page, 3000);
    await fake(page, { blund: Object.assign({ 21: other(G40, 21) }, BL), holds: [0, 38] });
    await toPlay(page, vp);
    let p = await play(page);
    assert.equal(p.button, W.button); assert.equal(p.title, null, 'no list while there is no brought game'); assert.equal(p.primary, false, 'one main button on Play, not this one'); assert.equal(p.sideways, false);
    if (PH(vp)) touchOk(p.buttonH, 'Bring a game');
    await shot(page, 'play-empty-' + vp.width);
    const before = await facts(page);
    assert.equal((await profNow(page)).mist.length, 0);
    // scenario 1: the screen, the paste, the side
    await toPlay(page, vp); await settle(page, 600); const r0 = reqs.length;
    await openBring(page, vp);
    let s = await sheet(page);
    assert.equal(s.title, W.title); assert.equal(s.line, W.line); assert.deepEqual(s.btns.map((b) => b.t), [W.open, W.read]); assert.deepEqual(s.btns.map((b) => b.primary), [false, true], 'one main button');
    assert.equal(s.msg, ''); assert.ok(s.inside && !s.sideways, 'inside the screen ' + JSON.stringify(s)); assert.equal(s.dash, false);
    s.btns.forEach((b) => touchOk(b.h, b.t)); assert.ok(s.x.w >= 44 && s.x.h >= 44);
    await shot(page, 'paste-' + vp.width);
    await paste(page, PGN40);
    s = await sheet(page);
    assert.equal(s.step, 'side'); assert.equal(s.title, W.title); assert.equal(s.q, W.side); assert.deepEqual(s.btns.map((b) => b.t), ['White (Asha)', 'Black (Ravi)']);
    s.btns.forEach((b) => touchOk(b.h, b.t)); assert.ok(s.inside && !s.sideways);
    await shot(page, 'side-' + vp.width);
    assert.equal(await list(page), null, 'nothing is kept before the reading ends'); same(await facts(page), before);
    // scenario 2: the count goes up, with Cancel
    await pickSide(page, 'w'); await held(page, 0);
    s = await sheet(page);
    assert.equal(s.step, 'read'); assert.equal(s.prog, W.reading(1, 40)); assert.deepEqual(s.btns.map((b) => b.t), [W.cancel]); touchOk(s.btns[0].h, W.cancel); assert.ok(s.inside && !s.sideways);
    await shot(page, 'reading-' + vp.width);
    await release(page); await held(page, 38);
    assert.equal((await sheet(page)).prog, W.reading(20, 40));
    assert.equal(await list(page), null); assert.equal((await profNow(page)).mist.length, 0, 'BG-D14: puzzles are made when the reading ends');
    await release(page); await reviewOpen(page);
    // scenario 3: the review at the first move, every move already graded
    assert.equal(await calls(page), 80, 'every move was graded once');
    let r = await rv(page);
    assert.deepEqual([r.ply, r.past, r.user, r.n, r.notes, r.nav, r.blund], [0, true, 'w', 80, 80, 'Start', 2]);
    assert.equal(await st(page, 'tab'), 'play'); if (PH(vp)) assert.equal(await st(page, 'scr'), 'act');
    assert.ok(!/engine/i.test(await words(page)), 'the start of the review: ' + await words(page));
    await shot(page, 'review-start-' + vp.width);
    await nextPly(page); r = await rv(page); assert.equal(r.ply, 1); assert.equal(r.analysing, false);
    assert.ok((await words(page)).includes('My note 0.'), 'her own move, as graded'); assert.ok((await all(page)).includes('You played '), await all(page));
    await nextPly(page); r = await rv(page); assert.equal(r.ply, 2); assert.equal(r.analysing, false);
    let w = await words(page) + ' | ' + await all(page);
    assert.ok(w.includes('Their reason 1.'), w); assert.ok(!/engine/i.test(w), 'BG-D12: the other side is never "the engine": ' + w); assert.ok(w.includes('Ravi'), 'the other player’s name from the text: ' + w); noDash(w);
    await shot(page, 'review-other-' + vp.width);
    for (let i = 0; i < 6; i++) await nextPly(page);
    assert.equal(await calls(page), 80, 'criterion 7: stepping grades nothing: it was all done');
    assert.deepEqual(reqs.slice(r0), [], 'criterion 1, scenario 13: no request of any kind, from the tap to the review');
    // the list on Play, the puzzles on Train
    await toPlay(page, vp);
    p = await play(page);
    assert.equal(p.title, W.list); assert.deepEqual(p.rows, [await row(page, new Date(2026, 11, 12).getTime(), 'Asha vs Ravi · White · 40 moves · Lost')]); assert.deepEqual(p.revs.map((x) => x.t), ['Review']);
    assert.equal(p.after, true, 'under Recent games'); if (PH(vp)) { assert.equal(p.under, true); assert.equal(p.recent, 3); touchOk(p.revs[0].h, 'Review'); } assert.equal(p.sideways, false);
    p.rows.forEach(noDash);
    await shot(page, 'play-list-' + vp.width);
    const m = (await profNow(page)).mist;
    assert.deepEqual(m.map((e) => [e.fen, e.best, e.was, e.n, e.done]), [10, 30].map((k) => [fenAt(G40, k), BL[k].from + BL[k].to, G40[k], 0, false]), 'BG-D14, D15: her two blunders, and not the other side’s');
    assert.equal(await dueNow(page), 2);
    await goTab(page, 'train'); await settle(page, 250);
    assert.equal(await page.locator('#mistakesBtn').textContent(), 'Your mistakes (2)');
    // scenarios 10 and 11: the game in progress and every number are as they were
    same(await facts(page), before, 'BG-D20, D21');
    await goTab(page, 'play'); await settle(page, 250);
    if (PH(vp)) assert.equal((await resume(page, 'resumePlay')).button, 'Resume game');
    assert.deepEqual(await hist(page), SANS22);
    // BG-D19: on this phone only, in its own key; the profile holds no name
    const l = await list(page);
    assert.equal(l.length, 1); assert.deepEqual([l[0].w, l[0].b, l[0].user, l[0].res, l[0].sans.length, Object.keys(l[0].notes).length], ['Asha', 'Ravi', 'w', 'L', 80, 80]);
    const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => /Asha|Ravi/.test(localStorage.getItem(k))));
    assert.deepEqual(keys, [BKEY], 'the names are in no other key');
    // scenario 14: a restart
    await reload(page); await fake(page);
    await toPlay(page, vp);
    assert.deepEqual((await play(page)).rows, p.rows);
    await page.locator('#broughtPlay .bgrow button').click(); await reviewOpen(page);
    r = await rv(page);
    assert.deepEqual([r.ply, r.past, r.user, r.n, r.notes, r.blund], [0, true, 'w', 80, 80, 2]);
    for (let i = 0; i < 80; i++) await page.evaluate(() => document.getElementById('navNext').click());
    await settle(page); r = await rv(page); assert.equal(r.ply, 80); assert.equal(await calls(page), 0, 'nothing is graded again');
    assert.deepEqual((await profNow(page)).reviewed, ['g1'], 'BG-D20: a brought game’s review counts nowhere');
    same(await facts(page), before);
    return page;
  }],
  // ---------- scenario 4, criterion 6 ----------
  ['S4: Cancel at move 20, the X, Esc, the back button and a closed app: back on Play, nothing kept', async (vp) => {
    const page = await newPage(vp, club({ games: RECORD() }), { tab: 'play' });
    const before = await facts(page);
    for (const how of ['cancel', 'x', 'esc', 'back', 'restart']) {
      await fake(page, { blund: BL, holds: [38] });
      await openBring(page, vp); await paste(page, PGN40); await pickSide(page, 'w'); await held(page, 38);
      assert.equal((await sheet(page)).prog, W.reading(20, 40), how);
      if (how === 'cancel') await page.locator('#bringSheet [data-act="bgcancel"]').click();
      else if (how === 'x') await page.locator('#bringSheet [data-act="bgclose"]').click();
      else if (how === 'esc') await page.keyboard.press('Escape');
      else if (how === 'back') assert.equal(await page.evaluate(() => window.__coach.backPressed()), true);
      else { await reload(page); await fake(page); }
      await settle(page);
      assert.equal((await sheet(page)).open, false, how); assert.equal(await st(page, 'mode'), 'play', how);
      if (how !== 'restart') { assert.equal(await st(page, 'tab'), 'play', how + ': back on Play'); assert.ok(await page.locator('#bringBtn').isVisible(), how); }
      if (PH(vp)) assert.equal(await st(page, 'scr'), 'tabs', how);
      if (how !== 'restart') { await release(page); await settle(page, 500); assert.equal(await calls(page), 39, how + ': the reading stopped'); }
      assert.equal(await list(page), null, how + ': no game'); assert.equal((await profNow(page)).mist.length, 0, how + ': no puzzle'); same(await facts(page), before, how);
      await toPlay(page, vp);
      const p = await play(page); assert.equal(p.title, null, how); assert.equal(p.button, W.button);
    }
    return page;
  }],
  // ---------- scenario 5, criteria 1 and 3 ----------
  ['S5: a file with 3 games: "Which game?" lists 3 rows, one is brought; a file with 60 lists 50; a file over 2 MB is not read', async (vp) => {
    const page = await newPage(vp, club(), { tab: 'play' });
    const reqs = watch(page);
    await fake(page);
    const three = pgn(G40, TAGS, '0-1') + '\n' + pgn(G40B, { White: 'Meena', Black: 'Asha', Result: '1/2-1/2', Date: '2026.11.03' }, '1/2-1/2') + '\n' + pgn(SHORT, {}, '*');
    await toPlay(page, vp); await settle(page, 600); const r0 = reqs.length;
    await openBring(page, vp);
    await page.setInputFiles('#bgFile', { name: 'games.pgn', mimeType: 'application/x-chess-pgn', buffer: Buffer.from(three) });
    await page.waitForFunction(() => window.__coach.bring.step() === 'pick'); await settle(page, 200);
    let s = await sheet(page);
    assert.equal(s.title, W.title); assert.equal(s.q, W.which);
    assert.deepEqual(s.btns.map((b) => b.t), ['1 Asha vs Ravi · 0-1 · ' + await dayText(page, new Date(2026, 11, 12).getTime()), '2 Meena vs Asha · 1/2-1/2 · ' + await dayText(page, new Date(2026, 10, 3).getTime()), '3 ' + W.none]);
    s.btns.forEach((b) => touchOk(b.h, b.t)); assert.ok(s.inside && !s.sideways); assert.equal(s.dash, false);
    await shot(page, 'which-' + vp.width);
    await page.locator('#bringSheet [data-bgpick="1"]').click(); await settle(page, 200);
    s = await sheet(page); assert.equal(s.q, W.side); assert.deepEqual(s.btns.map((b) => b.t), ['White (Meena)', 'Black (Asha)']);
    await pickSide(page, 'b'); await reviewOpen(page);
    const r = await rv(page); assert.deepEqual([r.ply, r.user, r.n, r.notes], [0, 'b', 80, 80]);
    assert.deepEqual(reqs.slice(r0), [], 'criterion 1: an opened file makes no request of any kind');
    const l = await list(page); assert.equal(l.length, 1, 'one game is brought at a time'); assert.deepEqual(l[0].sans, G40B);
    await toPlay(page, vp);
    assert.deepEqual((await play(page)).rows, [await row(page, new Date(2026, 10, 3).getTime(), 'Meena vs Asha · Black · 40 moves · Draw')]);
    // 60 games: the first 50
    let many = ''; for (let i = 0; i < 60; i++) many += pgn(SHORT, { White: 'W' + i, Black: 'B' + i }, '1-0') + '\n';
    await openBring(page, vp);
    await page.setInputFiles('#bgFile', { name: 'many.txt', mimeType: 'text/plain', buffer: Buffer.from(many) });
    await page.waitForFunction(() => window.__coach.bring.step() === 'pick'); await settle(page, 200);
    s = await sheet(page); assert.equal(s.btns.length, 50); assert.equal(s.btns[49].t, '50 W49 vs B49 · 1-0'); assert.ok(s.inside && !s.sideways);
    await page.locator('#bringSheet [data-act="bgclose"]').click(); await settle(page, 200);
    // too large
    await openBring(page, vp);
    await page.setInputFiles('#bgFile', { name: 'big.pgn', mimeType: 'application/x-chess-pgn', buffer: Buffer.from(PGN40 + '{' + 'x'.repeat(2 * 1024 * 1024) + '}') });
    await page.waitForFunction((t) => document.getElementById('bgMsg').textContent === t, W.errRead);
    assert.equal((await sheet(page)).step, 'paste'); assert.equal((await list(page)).length, 1);
    // a file with one game goes straight to the side
    await page.setInputFiles('#bgFile', { name: 'one.pgn', mimeType: 'application/x-chess-pgn', buffer: Buffer.from(pgn(SHORT, { White: 'Asha', Black: 'Ravi' }, '*')) });
    await page.waitForFunction(() => window.__coach.bring.step() === 'side');
    s = await sheet(page); assert.deepEqual(s.btns.map((b) => b.t), ['White (Asha)', 'Black (Ravi)']); assert.equal(s.msg, null);
    return page;
  }],
  // ---------- scenarios 6 and 7, criterion 4 ----------
  ['S6, S7: a shopping list, a short, a long or an illegal game, a variant, a set-up position: the two error lines under the box, and nothing else changes', async (vp) => {
    const page = await newPage(vp, club({ games: RECORD() }), { game: game(SANS22), tab: 'play' });
    await fake(page);
    const before = await facts(page);
    await openBring(page, vp);
    const long = []; for (let i = 0; i < 601; i++) long.push(['Nf3', 'Nf6', 'Ng1', 'Ng8'][i % 4]);
    const bad = [['milk\neggs\n2 loaves of bread', W.errRead], ['', W.errRead], ['1. e4 e5 2. Nf3', W.errRead], [long.join(' '), W.errRead], ['1. e4 e5 2. Ke3 Nc6 3. d4 d5', W.errRead],
      [pgn(SHORT, { Variant: 'Chess960', SetUp: '1', FEN: 'bnrqkbnr/pppppppp/8/8/8/8/PPPPPPPP/BNRQKBNR w KQkq - 0 1' }, '*'), W.errStart], [pgn(SHORT, { SetUp: '1', FEN: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1' }, '*'), W.errStart]];
    for (const [t, err] of bad) {
      await paste(page, t);
      const s = await sheet(page);
      assert.equal(s.step, 'paste', t.slice(0, 30)); assert.equal(s.msg, err, t.slice(0, 30)); assert.equal(s.msgRole, 'alert'); assert.equal(s.msgUnder, true, 'under the box'); assert.equal(s.typed, t, 'her text stays');
      assert.ok(s.inside && !s.sideways); noDash(s.msg);
      assert.equal(await list(page), null); same(await facts(page), before); assert.equal((await profNow(page)).mist.length, 0);
    }
    await shot(page, 'error-' + vp.width);
    assert.ok((await text(page)).includes(W.errStart), 'on screen');
    // a game that can be read clears the line
    await paste(page, pgn(SHORT, {}, ''));
    let s = await sheet(page); assert.equal(s.step, 'side'); assert.deepEqual(s.btns.map((b) => b.t), ['White', 'Black'], 'BG-D9: no names in the text');
    await page.locator('#bringSheet [data-act="bgclose"]').click(); await settle(page, 200);
    // many games, a bad one tapped: the same lines, the list stays
    await openBring(page, vp);
    await paste(page, pgn(SHORT, { White: 'A', Black: 'B' }, '1-0') + '\n' + pgn(SHORT, { White: 'C', Black: 'D', Variant: 'Atomic' }, '1-0') + '\n' + pgn(['e4', 'e5', 'Ke3'], { White: 'E', Black: 'F' }, '1-0'));
    s = await sheet(page); assert.equal(s.step, 'pick'); assert.equal(s.btns.length, 3);
    await page.locator('#bringSheet [data-bgpick="1"]').click(); await settle(page, 200);
    s = await sheet(page); assert.equal(s.step, 'pick'); assert.equal(s.msg, W.errStart);
    await page.locator('#bringSheet [data-bgpick="2"]').click(); await settle(page, 200);
    s = await sheet(page); assert.equal(s.step, 'pick'); assert.equal(s.msg, W.errRead); assert.equal(s.btns.length, 3, 'the list stays');
    assert.ok(await page.evaluate(() => { const r = document.getElementById('bgMsg').getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight; }), 'the line is in view');
    await shot(page, 'which-error-' + vp.width);
    assert.equal(await list(page), null); same(await facts(page), before);
    return page;
  }],
  // ---------- scenario 8, criterion 9 ----------
  ['S8: 10 brought games and one more: the oldest row is gone, its puzzles stay', async (vp) => {
    const ten = []; for (let i = 0; i < 10; i++) ten.push(kept(longGame(10 + 2 * i, 20 + i), 'w', { w: 'Old' + i, b: 'Foe', res: '1-0' }, NOW - (20 - i) * DAY));
    const oldest = ten[0], pz = mistEnt(fenAt(oldest.sans, 4), other(oldest.sans, 4).from + other(oldest.sans, 4).to, oldest.sans[4]);
    const page = await newPage(vp, club({ mist: [pz] }), { tab: 'play', ls: { [BKEY]: JSON.stringify(ten) } });
    await fake(page, { blund: BL });
    await toPlay(page, vp);
    let p = await play(page);
    assert.equal(p.rows.length, 10); assert.ok(p.rows[0].includes('Old9 vs Foe'), 'newest first: ' + p.rows[0]); assert.ok(p.rows[9].includes('Old0 vs Foe · White · 5 moves · Won'), p.rows[9]); assert.equal(p.sideways, false);
    await shot(page, 'play-ten-' + vp.width);
    await openBring(page, vp); await paste(page, PGN40); await pickSide(page, 'w'); await reviewOpen(page);
    await toPlay(page, vp);
    p = await play(page);
    assert.equal(p.rows.length, 10); assert.ok(p.rows[0].includes('Asha vs Ravi')); assert.ok(p.rows[9].includes('Old1 vs Foe')); assert.ok(!p.rows.some((x) => x.includes('Old0 ')), 'the oldest is gone');
    const l = await list(page); assert.equal(l.length, 10); assert.ok(!l.some((e) => e.id === oldest.id));
    const m = (await profNow(page)).mist; assert.equal(m.length, 3); assert.ok(m.some((e) => e.id === pz.id), 'its puzzle is still in Your mistakes');
    // an older game's Review opens that game, with its saved notes
    await page.locator('#broughtPlay .bgrow button').nth(9).click(); await reviewOpen(page);
    const r = await rv(page); assert.deepEqual([r.ply, r.n, r.notes], [0, ten[1].sans.length, ten[1].sans.length]);
    await nextPly(page); assert.ok((await words(page)).includes('Kept note 0.'));
    return page;
  }],
  // ---------- scenario 9, criterion 8 ----------
  ['S9: the same game again as White: once in the list, no puzzle twice, one solved once is due now again; as Black it is another game', async (vp) => {
    const solved = mistEnt(fenAt(G40, 10), BL[10].from + BL[10].to, G40[10], { n: 1, ok: 1, due: NOW + 2 * DAY, t: NOW - 3 * DAY });
    const page = await newPage(vp, club({ mist: [solved] }), { tab: 'play' });
    await fake(page, { blund: Object.assign({ 21: other(G40, 21) }, BL) });
    assert.equal(await dueNow(page), 0);
    await openBring(page, vp); await paste(page, PGN40); await pickSide(page, 'w'); await reviewOpen(page);
    let m = (await profNow(page)).mist;
    assert.equal(m.length, 2, 'none is kept twice'); assert.equal(await dueNow(page), 2, 'LM-D5: the one still on the list is due now');
    assert.deepEqual(m.filter((e) => e.id === solved.id).map((e) => [e.ok, e.n, e.done]), [[0, 1, false]]);
    const first = (await list(page))[0].id;
    await page.waitForTimeout(20);
    await openBring(page, vp); await paste(page, PGN40);
    assert.equal((await sheet(page)).q, W.side, 'BG-D9: asked every time');
    await pickSide(page, 'w'); await reviewOpen(page);
    let l = await list(page); assert.equal(l.length, 1, 'once in the list'); assert.notEqual(l[0].id, first, 'the new copy took its place');
    assert.equal((await profNow(page)).mist.length, 2);
    await toPlay(page, vp); assert.equal((await play(page)).rows.length, 1);
    await openBring(page, vp); await paste(page, PGN40); await pickSide(page, 'b'); await reviewOpen(page);
    l = await list(page); assert.deepEqual(l.map((e) => e.user), ['b', 'w']); assert.deepEqual(l.map((e) => e.res), ['W', 'L']);
    m = (await profNow(page)).mist; assert.equal(m.length, 3, 'as Black, her one blunder'); assert.ok(m.some((e) => e.fen === fenAt(G40, 21)));
    return page;
  }],
  // ---------- scenario 12, criterion 12 ----------
  ['S12: a Beginner sees neither the button nor the list; one level up sees both', async (vp) => {
    const one = [kept(SHORT, 'w', { w: 'Asha', b: 'Ravi' }, NOW - DAY)];
    let page = await newPage(vp, prof({ unlockAll: true }), { tab: 'play', ls: { [BKEY]: JSON.stringify(one) } });
    await toPlay(page, vp);
    let p = await play(page);
    assert.equal(p.button, null); assert.equal(p.title, null); assert.deepEqual(p.rows, []);
    assert.ok(!(await text(page)).includes(W.button)); assert.ok(!/games you brought/i.test(await text(page)));
    assert.equal((await list(page)).length, 1, 'the list is kept for when they move up');
    assert.deepEqual(page.errors, []); assert.deepEqual(page.outside, []);
    await page.context().close();
    page = await newPage(vp, improver(), { tab: 'play', ls: { [BKEY]: JSON.stringify(one) } });
    await toPlay(page, vp);
    p = await play(page);
    assert.equal(p.button, W.button); assert.equal(p.title, W.list); assert.equal(p.rows.length, 1);
    return page;
  }],
  // ---------- BG-D19: a broken saved list ----------
  ['BG-D19: a broken saved list reads as an empty list, and a broken game is left out', async (vp) => {
    let page = await newPage(vp, club(), { tab: 'play', ls: { [BKEY]: '{"not":"a list"' } });
    await toPlay(page, vp);
    let p = await play(page); assert.equal(p.title, null); assert.equal(p.button, W.button);
    assert.deepEqual(page.errors, []); await page.context().close();
    const good = kept(SHORT, 'b', { w: 'Asha', b: 'Ravi' }, NOW - DAY), bad = Object.assign(kept(SHORT, 'w', {}, NOW - 2 * DAY), { sans: ['e4', 'e5', 'Ke3', 'Nc6'] });
    page = await newPage(vp, club(), { tab: 'play', ls: { [BKEY]: JSON.stringify([bad, good, 7, null]) } });
    await toPlay(page, vp);
    p = await play(page); assert.equal(p.rows.length, 1); assert.ok(p.rows[0].includes('Asha vs Ravi · Black · 6 moves'));
    return page;
  }],
  // ---------- BG-D19: the phone's storage is full ----------
  ['the phone’s storage is full: the new game is still kept; the oldest games give up their notes and are graded again when opened', async (vp) => {
    const two = [kept(longGame(12, 41), 'w', { w: 'Old1', b: 'Foe' }, NOW - 2 * DAY), kept(longGame(14, 42), 'b', { w: 'Foe', b: 'Old2' }, NOW - 3 * DAY)];
    // room for one game's notes only: a write with more is refused, as a full phone refuses it
    const full = (k) => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key === k && JSON.parse(v).filter((e) => Object.keys(e.notes).length).length > 1) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, key, v); }; };
    const page = await newPage(vp, club(), { tab: 'play', ls: { [BKEY]: JSON.stringify(two) }, init: [full, BKEY] });
    await fake(page, { blund: BL });
    await openBring(page, vp); await paste(page, PGN40); await pickSide(page, 'w'); await reviewOpen(page);
    const l = await list(page);
    assert.deepEqual(l.map((e) => [e.w, e.sans.length, Object.keys(e.notes).length, Object.keys(e.ann).length]), [['Asha', 80, 80, 40], ['Old1', 12, 0, 6], ['Foe', 14, 0, 7]], 'no game is lost; the grades stay');
    assert.equal((await profNow(page)).mist.length, 2);
    await reload(page); await fake(page);
    await toPlay(page, vp);
    assert.equal((await play(page)).rows.length, 3);
    await page.locator('#broughtPlay .bgrow button').nth(1).click(); await reviewOpen(page);
    let r = await rv(page); assert.deepEqual([r.ply, r.n, r.notes], [0, 12, 0]);
    await nextPly(page); await page.waitForFunction(() => Object.keys(window.__coach.st.rv.notes).length === 1 && !/Analyzing/.test(document.getElementById('vTitle').textContent), null, { timeout: 60000 });
    assert.equal((await rv(page)).ply, 1, 'as a past game: this move is graded now');
    return page;
  }],
  // ---------- criterion 13 ----------
  ['BG-D13: Rani is silent while reading, and reads aloud in the review as in any review', async (vp) => {
    const page = await newPage(vp, club({ voice: true, voiceAsked: true, games: RECORD() }), { tab: 'play', voice: true, init: [fakeSpeech, [{ lang: 'en-IN', name: 'Rishi', default: true }]] });
    await fake(page, { blund: BL, holds: [0, 38] });
    await openBring(page, vp); await settle(page, 800);
    const n0 = (await said(page)).length;
    await paste(page, PGN40); await pickSide(page, 'w'); await held(page, 0); await settle(page, 800);
    await release(page); await held(page, 38); await settle(page, 800);
    assert.deepEqual((await said(page)).slice(n0), [], 'nothing is read while she reads the game');
    await release(page); await reviewOpen(page);
    await nextPly(page); await settle(page, 800);
    const lines = (await said(page)).slice(n0);
    assert.ok(lines.some((x) => x.includes('My note 0.')), 'her note on the first move is read: ' + JSON.stringify(lines));
    return page;
  }],
  ['BG-D22: no ad banner on the paste box, the list, the side question, the reading screen or the review (the app with ads)', async (vp) => {
    const page = await newPage(vp, club({ games: RECORD() }), { tab: 'coach', ads: true });
    await fake(page, { blund: BL, holds: [0] });
    const ad = () => page.evaluate(() => window.__ad.shown);
    if (PH(vp)) await page.waitForFunction(() => window.__ad.shown, null, { timeout: 15000 }); // a phone's Home has the banner: the fake plugin works (a wide screen has the board beside every tab, so no banner anywhere)
    await toPlay(page, vp); await page.locator('#bringBtn').click(); await page.waitForSelector('#bringSheet:not([hidden]) #bgText'); await settle(page, 1500);
    assert.equal(await ad(), false, 'the paste box');
    assert.equal(await page.evaluate(() => window.__coach.ads().banner !== 'shown'), true);
    await paste(page, PGN40 + '\n' + PGN40); await settle(page, 1500); assert.equal((await sheet(page)).step, 'pick'); assert.equal(await ad(), false, 'the list');
    await page.locator('#bringSheet [data-bgpick="0"]').click(); await settle(page, 1500); assert.equal(await ad(), false, 'the side');
    await pickSide(page, 'w'); await held(page, 0); await settle(page, 1500);
    assert.equal(await ad(), false, 'the reading screen');
    await release(page); await reviewOpen(page); await settle(page, 1500);
    assert.equal(await ad(), false, 'a review has no banner');
    return page;
  }],
  // ---------- the app's own grader (criteria 7 and 8 without the seam) ----------
  ['the same grader as a game played here: a real blunder becomes a puzzle, the other side’s moves make none and are never "the engine"', async (vp) => {
    const page = await newPage(vp, club(), { tab: 'play' });
    await page.waitForFunction(() => window.Brain.state() === 'ready', null, { timeout: 60000 });
    const reqs = watch(page);
    const sans = ['e4', 'e5', 'Qh5', 'Nc6', 'Qxf7+', 'Kxf7', 'Nf3', 'Nf6'];
    await toPlay(page, vp); await settle(page, 600); const r0 = reqs.length;
    await openBring(page, vp); await paste(page, '1. e4 e5 2. Qh5 Nc6 3. Qxf7+?? Kxf7 4. Nf3 Nf6 *');
    let s = await sheet(page); assert.deepEqual(s.btns.map((b) => b.t), ['White', 'Black']);
    await pickSide(page, 'w');
    await page.waitForFunction(() => { const e = document.getElementById('bgProg'); return !!e && /^Rani is reading your game\. Move [1-4] of 4\.$/.test(e.textContent); });
    await reviewOpen(page);
    const r = await rv(page);
    assert.deepEqual(reqs.slice(r0), [], 'criterion 1: the engine is already on the phone: no request of any kind');
    assert.deepEqual([r.ply, r.n, r.notes], [0, 8, 8]); assert.equal(r.ann[4], 'blund', 'giving the queen away is a blunder: ' + JSON.stringify(r.ann)); assert.deepEqual(Object.keys(r.ann), ['0', '2', '4', '6'], 'only her own moves have a grade');
    const m = (await profNow(page)).mist;
    assert.ok(m.some((e) => e.fen === fenAt(sans, 4) && e.was === 'Qxf7+'), JSON.stringify(m)); assert.ok(m.every((e) => e.fen.split(' ')[1] === 'w'), 'BG-D15');
    for (let i = 1; i <= 8; i++) { await nextPly(page); const w = await words(page) + (i % 2 === 0 ? ' | ' + await all(page) : ''); assert.equal((await rv(page)).analysing, false); if (i % 2 === 0) assert.ok(!/engine/i.test(w), 'ply ' + i + ': ' + w); noDash(w); }
    await toPlay(page, vp);
    assert.deepEqual((await play(page)).rows, [await row(page, Date.now(), W.none + ' · White · 4 moves')], 'no names, no result, the day it was brought');
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
