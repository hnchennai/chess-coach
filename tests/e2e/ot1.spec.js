// E2E for slice OT1, Opening trainer part 1 (docs/specs/opening-trainer.product.md): OT-D1 to OT-D19, scenarios 1 to 12,
// acceptance criteria 1 to 11 (scenario 13, two phones merging, is in tests/ot1.test.js: it is the profile's merge).
// Scenario 12 (offline): the runner fails any case in which a request leaves the app's own files, and one case plays with the
// browser offline. "Tomorrow" is a second page with the first page's saved profile and a clock set to the next morning.
// Run: OT1_VP=412x915 node tests/e2e/ot1.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// OT1_VP: 360x800 | 412x915 | 1280x900. OT1_ONLY=<regex> runs matching cases. OT1_SHOTS=<dir> saves screenshots.
// Built on the helpers of g2.spec.js.
const assert = require('assert/strict');
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const G = require('./g2.spec.js');
const { Chess } = require('../../www/vendor/chess.js');
const { newPage, st, goTab, closeX, club, PH, NOW, DAY, PKEY } = G;

const SIZES = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }];
const VIEWPORTS = SIZES.filter((v) => !process.env.OT1_VP || v.width + 'x' + v.height === process.env.OT1_VP);
const ONLY = process.env.OT1_ONLY ? new RegExp(process.env.OT1_ONLY) : null;
const SHOTS = process.env.OT1_SHOTS || '';
// The spec's wording table, letter for letter.
const W = { btn: (n) => 'Your openings (' + n + ')', title: 'Your openings', pick: 'Pick your openings', white: 'As White', black: 'As Black', due: 'Due',
  tomorrow: 'You know this one. I will ask again tomorrow.', days: (n) => 'You know this one. I will ask again in ' + n + ' days.', one: '1 mistake. This one comes back tomorrow.', many: (n) => n + ' mistakes. This one comes back tomorrow.',
  clean: 'Line complete, no mistakes', done: 'Line complete' };
// today's words of a drill (practice that does not count keeps them)
const OLD = { clean: 'You know this one.', many: (n) => n + ' mistake' + (n === 1 ? '' : 's') + '. Repeat it until it’s automatic.', drill: 'Opening drill', lesson: 'Opening repertoire' };

const COURSE = (() => { const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '../../www/js/course.js'), 'utf8'), c); return JSON.parse(JSON.stringify({ BOOK: c.COURSE.BOOK, UNITS: c.COURSE.UNITS.map((u) => ({ id: u.id, apply: u.apply ? u.apply.type : null })) })); })();
// OT2 (OT-D20, D21, D25): the app now has 30 lines. Part 1's 7 are the ticked ones of a profile from before the update, so they
// are the lines of this suite (BOOK); the 23 new ones start unticked and show in the picker only (ALL). tests/e2e/ot2.spec.js.
const ALL = COURSE.BOOK, BOOK = ALL.filter((b) => !b.off), IDS = BOOK.map((b) => b.id), LONDON = BOOK.find((b) => b.name === 'Black vs London');
const dayStart = (n, from) => { const d = new Date(from == null ? Date.now() : from); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
const rec = (step, due, t) => ({ step, due, t: t == null ? NOW - DAY : t });
const open = (lines, pick) => ({ lines: lines || {}, pick: pick || {} });
const touch = (vp) => (PH(vp) ? { touch: true } : {});

const settle = (page, ms) => page.waitForTimeout(ms == null ? 400 : ms);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const profNow = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__coach.getProf())));
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), PKEY);
const reload = async (page) => { await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); await settle(page); };
const noDash = (s) => assert.ok(!/—|–/.test(s), 'no dash: ' + s);
const toTrain = async (page, vp) => { if (PH(vp) && (await st(page, 'scr')) === 'act') await closeX(page); await goTab(page, 'train'); await settle(page, 250); };
// Train, as the player reads it: the button, the list of lines and the button under it
const train = (page) => page.evaluate(() => {
  const b = document.getElementById('openingsBtn'), pk = document.getElementById('openPickBtn'), r = b ? b.getBoundingClientRect() : null, prev = b && b.previousElementSibling, pr = pk ? pk.getBoundingClientRect() : null, list = document.getElementById('bookList');
  const rows = [...list.querySelectorAll('[data-book]')].map((e) => { const m = e.querySelector('.duemark'), q = e.getBoundingClientRect(); return { id: e.dataset.book, text: e.textContent.replace(/\s+/g, ' ').trim(), due: m ? m.textContent : null, h: q.height, l: q.left, r: q.right }; });
  return { text: b && b.textContent, disabled: b && b.disabled, prev: prev && prev.id, h: r && r.height, prevH: prev && prev.getBoundingClientRect().height, l: r && r.left, r: r && r.right, vw: window.innerWidth, sw: document.documentElement.scrollWidth,
    rows, pick: pk && pk.textContent, pickH: pr && pr.height, pickUnder: !!(pk && pr.top >= list.getBoundingClientRect().bottom - 1), pickCard: !!(pk && pk.closest('.card') === list.closest('.card')),
    btns: [...b.parentNode.children].map((e) => e.textContent.replace(/ \(\d+\)/, '')) };
});
// the picker sheet
const sheet = (page) => page.evaluate(() => {
  const sh = document.getElementById('openSheet'); if (!sh || sh.hidden) return null;
  const pn = sh.querySelector('.sheet-panel'), r = pn.getBoundingClientRect(), out = { title: sh.querySelector('h2').textContent, groups: [], l: r.left, r: r.right, b: r.bottom, vw: window.innerWidth, vh: window.innerHeight, sw: document.documentElement.scrollWidth,
    save: [...sh.querySelectorAll('button')].filter((x) => /save|done/i.test(x.textContent)).length, focusIn: pn.contains(document.activeElement), closeH: sh.querySelector('[data-act="openclose"]').getBoundingClientRect().height, closeW: sh.querySelector('[data-act="openclose"]').getBoundingClientRect().width, role: pn.getAttribute('role'), modal: pn.getAttribute('aria-modal') };
  sh.querySelectorAll('.opgroup').forEach((g) => out.groups.push({ name: g.querySelector('h3').textContent, rows: [...g.querySelectorAll('[data-oppick]')].map((e) => ({ id: e.dataset.oppick, name: e.querySelector('.opname').textContent, on: e.getAttribute('aria-checked') === 'true', role: e.getAttribute('role'), h: e.getBoundingClientRect().height })) }));
  return out;
});
const openPicker = async (page) => { await page.locator('#openPickBtn').click(); await page.waitForFunction(() => { const s = document.getElementById('openSheet'); return s && !s.hidden; }); await settle(page, 300); };
const closePicker = async (page) => { await page.locator('#openSheet [data-act="openclose"]').click(); await page.waitForFunction(() => document.getElementById('openSheet').hidden); await settle(page, 200); };
const tick = async (page, id) => { await page.locator('#openSheet [data-oppick="' + id + '"]').click(); await settle(page, 150); };
const dueNow = (page) => page.evaluate(() => window.Openings.due(window.__coach.getProf().open, window.COURSE.BOOK, Date.now()).map((b) => b.id));
// the drill on the board and its message, as the player reads it
const drill = (page) => page.evaluate(() => {
  const s = window.__coach.st.ses, b = window.__coach.st.bk, m = s && s.msg, c = document.getElementById('sessionCard'), eb = c.querySelector('.eyebrow');
  return { set: s && s.title, i: s && s.i, count: s && s.count, items: s && s.items.map((x) => x.id), line: b && b.line.id, done: !!(b && b.done), mistakes: b && b.mistakes, right: s && s.right, wrong: s && s.wrong, finished: !!(s && s.finished),
    title: m && m.title, text: m && m.text, eyebrow: eb ? eb.textContent : null, page: document.body.innerText };
});
const onBoard = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'book' && !!c.bk; }, null, { timeout: 30000 });
async function tap(page, from, to) { await page.locator('#board .sq[data-sq="' + from + '"]').click(); await page.locator('#board .sq[data-sq="' + to + '"]').click(); }
// Plays the line on the board to its end. o.wrong: { n: k } plays k wrong moves before the player's n-th move (1 is the first);
// o.hint: { n: k } taps Hint k times before it; o.stop: n leaves after the player's n-th move (the line is not finished).
async function playLine(page, line, o) {
  o = o || {}; const g = new Chess(); let mine = 0, bad = 0;
  await onBoard(page);
  assert.equal(await page.evaluate(() => window.__coach.st.bk.line.id), line.id, 'the line on the board');
  for (let i = 0; i < line.moves.length; i++) {
    if (g.turn() !== line.side) { assert.ok(g.move(line.moves[i]), line.moves[i]); continue; }
    await page.waitForFunction((k) => { const c = window.__coach.st; return c.mode === 'book' && c.bk.ply === k && !c.bk.wait && !c.busy; }, i, { timeout: 30000 });
    mine++;
    for (let h = 1; h <= ((o.hint || {})[mine] || 0); h++) { await page.locator('#hintBtn').click(); await page.waitForFunction((n) => window.__coach.st.hintLvl === n && !window.__coach.st.busy, h, { timeout: 30000 }); await settle(page, 150); }
    for (let w = 0; w < ((o.wrong || {})[mine] || 0); w++) {
      const m = g.moves({ verbose: true }).filter((x) => x.san !== line.moves[i] && !x.promotion)[w];
      bad++; await tap(page, m.from, m.to);
      await page.waitForFunction((n) => { const c = window.__coach.st; return c.bk.mistakes === n && !c.bk.wait; }, bad, { timeout: 30000 });
    }
    const mv = g.move(line.moves[i]); assert.ok(mv, line.moves[i]);
    await tap(page, mv.from, mv.to);
    if (o.stop === mine) { await page.waitForFunction((k) => window.__coach.st.bk.ply > k, i); return null; }
  }
  await page.waitForFunction(() => window.__coach.st.bk.done, null, { timeout: 30000 });
  await settle(page, 300);
  return drill(page);
}
const startSet = async (page, vp) => { await toTrain(page, vp); await page.locator('#openingsBtn').click(); await onBoard(page); await settle(page, 300); };
const fromList = async (page, vp, id) => { await toTrain(page, vp); await page.locator('#bookList [data-book="' + id + '"]').click(); await onBoard(page); await settle(page, 300); };
const next = async (page) => { await G.nextBtn(page).click(); await settle(page, 300); };
const shows = (d, words) => assert.ok(d.page.includes(words), 'on screen: ' + words);
// A fake speechSynthesis that records every line (as rs1.spec.js): "read once" is real.
function fakeSpeech(voices) {
  const V = window.__v = { said: [], end: null };
  const S = { getVoices() { return voices; }, addEventListener() {}, speak(u) { V.said.push(u.text); V.end = () => { if (u.onend) u.onend({}); }; }, cancel() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: S, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t || ''; };
}
const said = (page) => page.evaluate(() => window.__v.said.slice());

const cases = [
  // ---------- scenario 1, criteria 1, 2, 6, 11 ----------
  ['S1, AC1: a profile from before the update: "Your openings (7)" next to "Your mistakes", every line Due, and all 7 ticked in "Pick your openings"', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), Object.assign({ tab: 'train' }, touch(vp)));
    await toTrain(page, vp);
    const t = await train(page);
    assert.equal(t.text, W.btn(7)); assert.equal(t.disabled, false); assert.equal(t.prev, 'mistakesBtn', 'OT-D12: next to Your mistakes');
    assert.deepEqual(t.btns, ['Start 10 rated puzzles', 'Review missed', 'Your mistakes', 'Your openings', 'Safe or blunder?']);
    assert.equal(t.h, t.prevH, 'as tall as its neighbour'); if (PH(vp)) assert.ok(t.h >= 44, 'criterion 11: 44px on touch, ' + t.h);
    assert.ok(t.l >= 0 && t.r <= t.vw && t.sw <= t.vw, 'inside the screen, no sideways scroll ' + JSON.stringify([t.l, t.r, t.vw, t.sw]));
    assert.deepEqual(t.rows.map((r) => [r.id, r.due]), IDS.map((id) => [id, W.due]), 'criterion 6: every picked due line shows Due');
    assert.deepEqual(t.rows.map((r) => r.text), BOOK.map((b) => b.name + ' ' + W.due));
    t.rows.forEach((r) => { assert.ok(r.l >= 0 && r.r <= t.vw, r.id); if (PH(vp)) assert.ok(r.h >= 44, r.id + ' ' + r.h); });
    assert.equal(t.pick, W.pick); assert.ok(t.pickUnder && t.pickCard, 'OT-D2: under the list of lines, in its card'); if (PH(vp)) assert.ok(t.pickH >= 44);
    assert.deepEqual((await profNow(page)).open, open(), 'none tried, no tick changed');
    await shot(page, 'train-' + vp.width);
    await openPicker(page);
    let s = await sheet(page);
    assert.equal(s.title, W.pick); assert.deepEqual(s.groups.map((g) => g.name), [W.white, W.black]);
    assert.deepEqual(s.groups[0].rows.map((r) => r.id), ALL.filter((b) => b.side === 'w').map((b) => b.id)); assert.deepEqual(s.groups[1].rows.map((r) => r.id), ALL.filter((b) => b.side === 'b').map((b) => b.id));
    assert.deepEqual(s.groups[0].rows.concat(s.groups[1].rows).map((r) => r.name), ALL.filter((b) => b.side === 'w').concat(ALL.filter((b) => b.side === 'b')).map((b) => b.name));
    assert.ok(s.groups.every((g) => g.rows.every((r) => r.role === 'checkbox')));
    assert.deepEqual(s.groups[0].rows.concat(s.groups[1].rows).filter((r) => r.on).map((r) => r.id), IDS, 'scenario 1: all 7 ticked (OT-D21: the 23 new lines start unticked)');
    assert.equal(s.save, 0, 'OT-D2: no Save button'); assert.equal(s.role, 'dialog'); assert.equal(s.modal, 'true'); assert.ok(s.focusIn, 'focus is in the sheet');
    assert.ok(s.l >= 0 && s.r <= s.vw && s.b <= s.vh + 1 && s.sw <= s.vw, 'the sheet is inside the screen ' + JSON.stringify(s));
    // fix round 1, item 4: the picker's rows and its close button are 44px or more at every size (360x800 among them), no sideways scroll
    s.groups.forEach((g) => g.rows.forEach((r) => assert.ok(r.h >= 44, r.id + ' ' + r.h))); assert.ok(s.closeH >= 44 && s.closeW >= 44, 'the close button ' + s.closeW + 'x' + s.closeH);
    assert.equal(s.groups[0].rows.length + s.groups[1].rows.length, 30, 'OT-D20: the picker shows all 30'); assert.ok(s.sw <= s.vw, 'no sideways scroll');
    noDash(await page.evaluate(() => document.getElementById('openSheet').innerText));
    await shot(page, 'picker-' + vp.width);
    // Esc closes it, and focus goes back to the button; the dark part closes it too
    await page.keyboard.press('Escape'); await settle(page, 200);
    assert.equal(await sheet(page), null); assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'openPickBtn');
    await openPicker(page); await page.mouse.click(5, 5); await settle(page, 200); assert.equal(await sheet(page), null, 'a tap beside the sheet closes it');
    await openPicker(page); assert.equal(await page.evaluate(() => window.__coach.backPressed()), true); await settle(page, 200); assert.equal(await sheet(page), null, 'the phone’s back button closes it'); assert.equal(await st(page, 'tab'), 'train');
    assert.deepEqual((await profNow(page)).open, open(), 'looking changed nothing');
    return page;
  }],
  // ---------- scenarios 2, 3, 4, 5, 11, 12; criteria 3, 4, 5, 7, 8, 9 ----------
  ['S2 to S5, S11, S12: the set of 4, a clean line, 2 wrong moves, a Hint, a line left half way; offline, and after a restart', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12, puz: { m0: { n: 2, ok: 1, box: 0, due: NOW + 9 * DAY } } }), { tab: 'train' });
    await toTrain(page, vp);
    const before = await profNow(page);
    // scenario 12. The app's files are always on the phone; here the browser's offline mode also cuts off the test server, so
    // every file the app fetches on first use is loaded before it (as f1.spec.js does for the fonts)
    await page.waitForFunction(() => window.Brain.state() === 'ready', null, { timeout: 60000 });
    await page.evaluate(() => Promise.all(Array.from(document.fonts).map((f) => f.load().catch(() => null))));
    const failed = []; page.on('requestfailed', (r) => failed.push(r.url()));
    await page.context().setOffline(true);
    await startSet(page, vp);
    let d = await drill(page);
    assert.equal(d.set, W.title); assert.equal(d.eyebrow, W.title, 'scenario 2: the set’s title'); assert.equal(d.count, 4); assert.deepEqual(d.items, IDS.slice(0, 4), 'OT-D13: up to 4, the longest overdue first');
    // scenario 3: no mistakes
    d = await playLine(page, BOOK[0]);
    assert.equal(d.title, W.clean, 'the title above stays today’s'); assert.equal(d.text, W.tomorrow); shows(d, W.tomorrow); noDash(d.text);
    let p = await profNow(page);
    assert.deepEqual(p.open.lines[IDS[0]].step, 1); assert.equal(p.open.lines[IDS[0]].due, dayStart(1), 'OT-D9: from the start of tomorrow');
    assert.equal((await dueNow(page)).length, 6); assert.equal(await page.evaluate(() => document.getElementById('openingsBtn').textContent), W.btn(6), 'scenario 3: the count is 6');
    assert.deepEqual((await saved(page)).open, p.open, 'saved at once');
    await shot(page, 'clean-' + vp.width);
    // scenario 4: 2 wrong moves
    await next(page);
    d = await playLine(page, BOOK[1], { wrong: { 2: 2 } });
    assert.equal(d.title, W.done); assert.equal(d.text, W.many(2)); shows(d, W.many(2)); assert.equal(d.mistakes, 2);
    p = await profNow(page); assert.deepEqual([p.open.lines[IDS[1]].step, p.open.lines[IDS[1]].due], [0, dayStart(1)]);
    await shot(page, 'mistakes-' + vp.width);
    // scenario 5: Hint once, the rest right
    await next(page);
    d = await playLine(page, BOOK[2], { hint: { 3: 1 } });
    assert.equal(d.title, W.done); assert.equal(d.text, W.one, 'OT-D8: a Hint is a mistake'); shows(d, W.one); assert.equal(d.mistakes, 0, 'the drill’s own count of wrong moves is as before');
    p = await profNow(page); assert.deepEqual([p.open.lines[IDS[2]].step, p.open.lines[IDS[2]].due], [0, dayStart(1)]);
    assert.deepEqual([d.right, d.wrong], [2, 1], 'OT-D16: the set’s score counts wrong moves, as before');
    assert.equal((await dueNow(page)).length, 4);
    // scenario 11: the fourth is left half way
    await next(page);
    assert.equal(await playLine(page, BOOK[3], { stop: 2, wrong: { 1: 1 } }), null);
    await toTrain(page, vp);
    let t = await train(page);
    assert.equal(t.text, W.btn(4)); assert.deepEqual(t.rows.filter((r) => r.due).map((r) => r.id), IDS.slice(3), 'criterion 6: Due marks exactly the picked due lines');
    p = await profNow(page); assert.equal(p.open.lines[IDS[3]], undefined, 'OT-D10: nothing was counted');
    // criterion 8: nothing else moved
    for (const k of ['rating', 'rn', 'puz', 'days', 'course', 'games', 'mist', 'sprintBest']) assert.deepEqual(p[k], before[k], k);
    // scenario 12: a restart (the app's files are on the phone: the test server is reached again)
    assert.deepEqual(failed, [], 'offline: the app asked for nothing');
    await page.context().setOffline(false);
    const keep = JSON.stringify(p.open);
    await reload(page); await toTrain(page, vp);
    t = await train(page); assert.equal(t.text, W.btn(4)); assert.equal(JSON.stringify((await profNow(page)).open), keep);
    // the next set: the lines left, the unfinished one among them
    await page.locator('#openingsBtn').click(); await onBoard(page);
    d = await drill(page); assert.equal(d.count, 4); assert.deepEqual(d.items, IDS.slice(3));
    return page;
  }],
  // ---------- scenario 6, criterion 3 ----------
  ['S6: clean runs of due lines from the list: tomorrow, then 3, 7, 14, 30 and 30 days', async (vp) => {
    const lines = { [IDS[6]]: rec(2, dayStart(5)) }; for (let i = 1; i <= 5; i++) lines[IDS[i]] = rec(i, dayStart(0));
    const page = await newPage(vp, club({ open: open(lines) }), { tab: 'train' });
    await toTrain(page, vp); assert.equal((await train(page)).text, W.btn(6)); assert.equal((await train(page)).rows[6].due, null);
    const gaps = [1, 3, 7, 14, 30, 30];
    for (let i = 0; i < 6; i++) {
      await fromList(page, vp, IDS[i]);
      const d = await playLine(page, BOOK[i]);
      assert.equal(d.set, OLD.drill, 'OT-D11: from the list'); assert.equal(d.title, W.clean); assert.equal(d.text, i ? W.days(gaps[i]) : W.tomorrow, IDS[i]); shows(d, d.text);
      const l = (await profNow(page)).open.lines[IDS[i]];
      assert.deepEqual([l.step, l.due], [Math.min(5, i + 1), dayStart(gaps[i])], IDS[i]);
    }
    await toTrain(page, vp); const t = await train(page);
    assert.equal(t.text, W.btn(0)); assert.equal(t.disabled, true, 'scenario 10'); assert.deepEqual(t.rows.map((r) => r.due), IDS.map(() => null));
    return page;
  }],
  // ---------- scenarios 6 and 7 across a day ----------
  ['S6, S7: a mistake on a line at 14 days: tomorrow; the next morning a clean run says tomorrow again, and yesterday’s clean line says 3 days', async (vp) => {
    const first = await newPage(vp, club({ open: open({ [IDS[4]]: rec(4, dayStart(0)) }, Object.fromEntries([1, 2, 3, 5, 6].map((i) => [IDS[i], { on: false, t: NOW - DAY }]))) }), { tab: 'train' });
    await toTrain(first, vp); assert.equal((await train(first)).text, W.btn(2));
    await startSet(first, vp);
    let d = await drill(first); assert.equal(d.count, 2); assert.deepEqual(d.items, [IDS[0], IDS[4]]);
    d = await playLine(first, BOOK[0]); assert.equal(d.text, W.tomorrow);
    await next(first);
    d = await playLine(first, BOOK[4], { wrong: { 1: 1 } }); assert.equal(d.text, W.one);
    await next(first); await first.waitForFunction(() => window.__coach.st.ses && window.__coach.st.ses.finished); await settle(first);
    const p = await saved(first);
    assert.deepEqual([p.open.lines[IDS[4]].step, p.open.lines[IDS[4]].due], [0, dayStart(1)], 'the steps start again');
    assert.equal(await first.evaluate(() => document.getElementById('openingsBtn').textContent), W.btn(0));
    assert.deepEqual(first.errors, []); assert.deepEqual(first.outside, []); await first.context().close();
    // the next morning at 9
    const at = dayStart(1) + 9 * 3600000;
    const page = await newPage(vp, p, { tab: 'train', clock: at });
    await toTrain(page, vp);
    const t = await train(page); assert.equal(t.text, W.btn(2), 'both are due again'); assert.deepEqual(t.rows.filter((r) => r.due).map((r) => r.id), [IDS[0], IDS[4]]);
    await startSet(page, vp);
    d = await playLine(page, BOOK[0]); assert.equal(d.text, W.days(3), 'scenario 6'); shows(d, W.days(3));
    await next(page);
    d = await playLine(page, BOOK[4]); assert.equal(d.text, W.tomorrow, 'scenario 7: the steps started over');
    const q = await profNow(page);
    assert.deepEqual([q.open.lines[IDS[0]].step, q.open.lines[IDS[0]].due, q.open.lines[IDS[4]].step, q.open.lines[IDS[4]].due], [2, dayStart(3, at), 1, dayStart(1, at)]);
    return page;
  }],
  // ---------- scenario 8, criterion 4 ----------
  ['S8: a line that is not due, practised from the list with 3 mistakes, with a Hint and clean: nothing changes, and the message is today’s', async (vp) => {
    const page = await newPage(vp, club({ open: open({ [IDS[2]]: rec(2, dayStart(3)) }) }), { tab: 'train' });
    await toTrain(page, vp);
    let t = await train(page); assert.equal(t.text, W.btn(6)); assert.equal(t.rows[2].due, null, 'not due: no mark'); assert.equal(t.rows[2].text, BOOK[2].name);
    const keep = JSON.stringify((await profNow(page)).open);
    await fromList(page, vp, IDS[2]);
    let d = await playLine(page, BOOK[2], { wrong: { 1: 2, 4: 1 } });
    assert.equal(d.title, W.done); assert.equal(d.text, OLD.many(3)); assert.equal(JSON.stringify((await profNow(page)).open), keep, 'its date and step are as before');
    await fromList(page, vp, IDS[2]);
    d = await playLine(page, BOOK[2], { hint: { 2: 2 } });
    assert.equal(d.title, W.clean); assert.equal(d.text, OLD.clean, 'practice: a Hint is as today'); assert.equal(JSON.stringify((await profNow(page)).open), keep);
    await fromList(page, vp, IDS[2]);
    d = await playLine(page, BOOK[2]);
    assert.equal(d.title, W.clean); assert.equal(d.text, OLD.clean); assert.equal(JSON.stringify((await profNow(page)).open), keep);
    assert.equal(JSON.stringify((await saved(page)).open), keep);
    await toTrain(page, vp); t = await train(page); assert.equal(t.text, W.btn(6));
    return page;
  }],
  // ---------- scenarios 9 and 10, criteria 2, 5, 6 ----------
  ['S9, S10: a line unticked leaves the count and the set and keeps its state; ticked again it is where it was; with every tick off the button is disabled', async (vp) => {
    assert.ok(LONDON, 'the line of the spec’s scenario');
    const was = rec(3, dayStart(-2), NOW - 9 * DAY);
    const page = await newPage(vp, club({ open: open({ [LONDON.id]: was }) }), { tab: 'train' });
    await toTrain(page, vp); assert.equal((await train(page)).text, W.btn(7));
    await openPicker(page); await tick(page, LONDON.id);
    let s = await sheet(page);
    assert.deepEqual(s.groups[1].rows.map((r) => [r.id, r.on]), ALL.filter((b) => b.side === 'b').map((b) => [b.id, !b.off && b.id !== LONDON.id]), 'the tick changes at once (OT-D21: the new lines are unticked)');
    assert.equal(await page.evaluate(() => document.getElementById('openingsBtn').textContent), W.btn(6), 'not counted in N');
    let sv = await saved(page);
    assert.equal(sv.open.pick[LONDON.id].on, false, 'OT-D2: saved at once, no Save button'); assert.deepEqual(sv.open.lines[LONDON.id], was, 'OT-D3: it keeps its place');
    await closePicker(page);
    let t = await train(page);
    assert.equal(t.text, W.btn(6)); assert.equal(t.rows.length, 6); assert.equal(t.rows.find((r) => r.id === LONDON.id), undefined, 'OT-D25 (part 2, in place of OT-D14\'s "stays in the list"): Train lists the ticked lines only');
    // never in the set: the 6 others, 4 at a time
    await startSet(page, vp);
    let d = await drill(page); assert.ok(!d.items.includes(LONDON.id)); assert.deepEqual(d.items, IDS.filter((id) => id !== LONDON.id).slice(0, 4));
    // (part 1 practised it from the list here while unticked; OT-D25 took unticked lines off the list. An unticked line is
    // still played, as practice, in the Openings lesson's practice step and in a set that waited: tests/e2e/ot2.spec.js,
    // "an old line that is unticked still comes up in the Openings lesson’s practice" and "A line unticked while its set waits".)
    // a restart keeps the choice
    await reload(page); await toTrain(page, vp); assert.equal((await train(page)).text, W.btn(6));
    // ticked again: where it was (overdue for 2 days: the first of the set)
    await openPicker(page); await tick(page, LONDON.id); await closePicker(page);
    t = await train(page); assert.equal(t.text, W.btn(7)); assert.equal(t.rows.find((r) => r.id === LONDON.id).due, W.due);
    assert.deepEqual((await profNow(page)).open.lines[LONDON.id], was);
    assert.deepEqual((await dueNow(page)).slice(-1), [LONDON.id], 'never tried lines first, then the longest overdue');
    // every tick off
    await openPicker(page); for (const id of IDS) await tick(page, id);
    s = await sheet(page); assert.ok(s.groups.every((g) => g.rows.every((r) => !r.on)), 'OT-D3: all ticks may be off');
    await closePicker(page);
    t = await train(page); assert.equal(t.text, W.btn(0)); assert.equal(t.disabled, true, 'scenario 10'); assert.equal(t.rows.length, 0, 'OT-D25: no line ticked, no line listed');
    const mode = await st(page, 'mode');
    await page.evaluate(() => window.__coach.trainStart('openings')); await settle(page, 200);
    assert.equal(await st(page, 'mode'), mode, 'nothing due: nothing starts');
    await shot(page, 'none-' + vp.width);
    return page;
  }],
  // ---------- criterion 4: the course lesson's practice ----------
  ['AC4, OT-D16: a due line finished in the lesson’s "Opening repertoire" practice counts for the rhythm; the lesson’s set is as before', async (vp) => {
    const unit = COURSE.UNITS.find((u) => u.apply === 'book'); assert.ok(unit, 'the lesson with the opening lines');
    const page = await newPage(vp, club({ unlockAll: true, showAll: true }), { tab: 'path' });
    await settle(page);
    await page.evaluate((id) => window.__coach.startPart(id, 'apply'), unit.id); await onBoard(page); await settle(page, 300);
    let d = await drill(page);
    assert.equal(d.set, OLD.lesson); assert.equal(d.count, 4, 'the lesson’s own 4 lines');
    const line = BOOK.find((b) => b.id === d.line);
    d = await playLine(page, line);
    assert.equal(d.title, W.clean); assert.equal(d.text, W.tomorrow); assert.equal(d.right, 1);
    const p = await profNow(page); assert.deepEqual([p.open.lines[line.id].step, p.open.lines[line.id].due], [1, dayStart(1)]);
    return page;
  }],
  // ---------- criterion 10 ----------
  ['AC10: with "Rani reads aloud" on, the result line of a counted line is read once', async (vp) => {
    const page = await newPage(vp, club({ voice: true, voiceAsked: true }), { tab: 'train', voice: true, init: [fakeSpeech, [{ lang: 'en-IN', name: 'Rishi', default: true }]] });
    await settle(page); await startSet(page, vp); await settle(page, 900);
    const n = (await said(page)).length;
    await playLine(page, BOOK[0]);
    await page.waitForFunction((k) => window.__v.said.length > k, n, { timeout: 15000 }); await settle(page, 1200);
    // OT-D23 (part 2): she now reads her reason after each book move too; the result line is the last thing she reads, once
    const all = (await said(page)).slice(n), s = all.filter((x) => x.includes(W.tomorrow));
    assert.equal(s.length, 1, 'read once: ' + JSON.stringify(all)); assert.equal(all[all.length - 1], s[0], 'and last'); assert.ok(s[0].startsWith(W.clean), s[0]); noDash(s[0]);
    return page;
  }],
  // ---------- a counted line after a restart ----------
  ['A counted line that waits (the app is closed before Next) comes back with the same words, and is not counted twice', async (vp) => {
    const page = await newPage(vp, club({ open: open(Object.assign(Object.fromEntries(IDS.slice(2).map((id) => [id, rec(1, dayStart(2))])), { [IDS[0]]: rec(1, dayStart(-1)), [IDS[1]]: rec(1, dayStart(0)) })) }), { tab: 'train' });
    await startSet(page, vp);
    let d = await playLine(page, BOOK[0]);
    assert.equal(d.text, W.days(3));
    const keep = JSON.stringify((await profNow(page)).open);
    await reload(page); await toTrain(page, vp);
    await page.locator('#resumeTrain .rs-go').click(); await onBoard(page); await settle(page, 400);
    d = await drill(page);
    assert.equal(d.line, IDS[0]); assert.equal(d.done, true); assert.equal(d.title, W.clean); assert.equal(d.text, W.days(3), 'the same words'); shows(d, W.days(3));
    assert.equal(JSON.stringify((await profNow(page)).open), keep, 'not counted again');
    await next(page); await onBoard(page);
    assert.equal((await drill(page)).line, IDS[1]);
    return page;
  }],
  // ---------- fix round 1, item 1: OT-D13a ----------
  ['OT-D13a: the end card’s button after a "Your openings" set starts the next due lines (through a restart too); with none due it plays the same lines again as practice', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), { tab: 'train' });
    const again = async () => { await page.waitForFunction(() => window.__coach.st.ses && window.__coach.st.ses.finished); await settle(page); const b = page.locator('[data-again="1"]:visible').first(), words = await b.textContent(); await b.click(); await onBoard(page); await settle(page, 300); return words; };
    await startSet(page, vp);
    for (let i = 0; i < 4; i++) { const d = await playLine(page, BOOK[i]); assert.equal(d.text, W.tomorrow); if (i < 3) await next(page); }
    // the app is closed on the last line's result, and opened again
    await reload(page); await toTrain(page, vp);
    await page.locator('#resumeTrain .rs-go').click(); await onBoard(page); await settle(page, 400);
    let d = await drill(page); assert.equal(d.line, IDS[3]); assert.equal(d.text, W.tomorrow); assert.equal(d.set, W.title);
    await next(page);
    const words = await again();
    d = await drill(page);
    assert.equal(d.set, W.title); assert.equal(d.count, 3); assert.deepEqual(d.items, IDS.slice(4), 'the 3 lines still due, none of the 4 just played');
    for (let i = 4; i < 7; i++) { d = await playLine(page, BOOK[i]); assert.equal(d.text, W.tomorrow, IDS[i]); await next(page); }
    assert.deepEqual(await dueNow(page), []);
    const keep = JSON.stringify((await profNow(page)).open);
    assert.equal(await again(), words, 'the button’s words stay today’s');
    d = await drill(page);
    assert.equal(d.set, W.title); assert.deepEqual(d.items, IDS.slice(4), 'none due: the same lines again');
    d = await playLine(page, BOOK[4], { wrong: { 1: 1 } });
    assert.equal(d.text, OLD.many(1), 'practice: today’s message'); assert.equal(JSON.stringify((await profNow(page)).open), keep, 'nothing counted');
    assert.equal(await page.evaluate(() => document.getElementById('openingsBtn').textContent), W.btn(0));
    return page;
  }],
  // ---------- fix round 1, item 4: a live sprint (PS-D8, PS-D27) ----------
  ['PS-D8, PS-D27: the picker opened during a sprint ends the run with its score kept; "Your openings" started during a run ends it as any other set does', async (vp) => {
    const page = await newPage(vp, club({ rating: 1100, rn: 7 }), { tab: 'train' });
    const run = () => page.evaluate(() => { const s = window.__coach.st.ses; return s && s.kind === 'sprint' ? { on: true, finished: !!s.finished, why: s.sp.why, right: s.right } : { on: false, kind: s ? s.kind : null }; });
    const ready = () => page.waitForFunction(() => { const c = window.__coach.st; return c.ses && c.ses.kind === 'sprint' && !c.ses.finished && c.mode === 'puzzle' && c.pz && !c.pz.wait && !c.pz.done; }, null, { timeout: 15000 });
    const solve = async () => { const b = (await run()).right; for (let k = 0; k < 8 && (await run()).right === b; k++) { await ready(); const mv = await page.evaluate(() => { const P = window.__coach.st.pz; return P.p.sol[P.step]; }); await tap(page, mv.slice(0, 2), mv.slice(2, 4)); await settle(page, 150); } assert.equal((await run()).right, b + 1, 'solved'); await ready(); };
    const shown = (sel) => page.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length > 0).length, sel);
    await toTrain(page, vp);
    await page.locator('#sprintBtn').click(); await ready();
    await solve();
    if (PH(vp)) {
      // a phone: a run is on the board screen, where Train's buttons are not (PS-D8: leaving it ends the run)
      assert.equal(await shown('#openPickBtn, #openingsBtn'), 0, 'neither button is on the board screen');
      await closeX(page); await settle(page);
      assert.equal((await profNow(page)).sprintBest, 1, 'the score is kept'); assert.equal((await run()).on && !(await run()).finished, false);
      await toTrain(page, vp); await openPicker(page); assert.ok(await sheet(page)); await closePicker(page);
      return page;
    }
    await openPicker(page);
    let r = await run();
    assert.equal(r.finished, true, 'PS-D27: nothing covers a running clock'); assert.equal(r.why, 'left'); assert.equal(r.right, 1); assert.equal((await profNow(page)).sprintBest, 1, 'the score is kept');
    assert.ok(await sheet(page), 'the picker is open'); await closePicker(page);
    await page.locator('#sessionCard [data-act="sprint"]').click(); await ready();
    await solve(); await solve();
    await page.locator('#openingsBtn').click(); await onBoard(page); await settle(page, 400);
    r = await run(); assert.equal(r.on, false); assert.equal(r.kind, 'book', 'the set took the board, as any other set start');
    assert.equal((await drill(page)).set, W.title); assert.equal((await profNow(page)).sprintBest, 2, 'the score so far is kept');
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
