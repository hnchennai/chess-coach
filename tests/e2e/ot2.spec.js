// E2E for slice OT2, Opening trainer part 2 (docs/specs/opening-trainer.product.md, part 2): OT-D20 to OT-D29, scenarios 1 to
// 10, acceptance criteria 1 to 11 (OT-D30, fix round 1: the last move's reason shows with the line's result). Part 1's own suite
// is tests/e2e/ot1.spec.js.
// Scenario 9 and criterion 10 (offline, no network request): the runner fails any case in which a request leaves the app's own
// files, and one case plays with the browser offline.
// Run: OT2_VP=412x915 node tests/e2e/ot2.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// OT2_VP: 360x800 | 412x915 | 1280x900. OT2_ONLY=<regex> runs matching cases. OT2_SHOTS=<dir> saves screenshots.
// Built on the helpers of g2.spec.js.
const assert = require('assert/strict');
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const G = require('./g2.spec.js');
const { Chess } = require('../../www/vendor/chess.js');
const { newPage, st, goTab, closeX, club, PH, NOW, DAY, PKEY } = G;

const SIZES = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }];
const VIEWPORTS = SIZES.filter((v) => !process.env.OT2_VP || v.width + 'x' + v.height === process.env.OT2_VP);
const ONLY = process.env.OT2_ONLY ? new RegExp(process.env.OT2_ONLY) : null;
const SHOTS = process.env.OT2_SHOTS || '';
// The words: part 2's table, and the ones of part 1 and of the drill that must not change.
const W = { book: 'Book move ✓', none: 'No openings picked. Tap "Pick your openings" to add some.', btn: (n) => 'Your openings (' + n + ')', due: 'Due', white: 'As White', black: 'As Black',
  wrong: 'Not the book move', tomorrow: 'You know this one. I will ask again tomorrow.', one: '1 mistake. This one comes back tomorrow.', clean: 'Line complete, no mistakes', done: 'Line complete', practice: 'You know this one.', lesson: 'Opening repertoire' };

const COURSE = (() => { const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '../../www/js/course.js'), 'utf8'), c); return JSON.parse(JSON.stringify({ BOOK: c.COURSE.BOOK, UNITS: c.COURSE.UNITS.map((u) => ({ id: u.id, apply: u.apply ? u.apply.type : null })) })); })();
const BOOK = COURSE.BOOK, OLD = BOOK.filter((b) => !b.off), NEW = BOOK.filter((b) => b.off), OLDIDS = OLD.map((b) => b.id);
const LINES = JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/ot2-lines.json'), 'utf8')); // the approved text
const byName = (n) => { const b = BOOK.find((x) => x.name === n); assert.ok(b, n); return b; };
const IT1 = byName('Italian: Giuoco Piano'), LONDON = byName('London System'), B4 = byName('Black vs London'), KNIGHT = byName('Black vs the Knight Attack');
const dayStart = (n, from) => { const d = new Date(from == null ? Date.now() : from); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
const rec = (step, due, t) => ({ step, due, t: t == null ? NOW - DAY : t });
const open = (lines, pick) => ({ lines: lines || {}, pick: pick || {} });
const allOn = () => Object.fromEntries(NEW.map((b) => [b.id, { on: true, t: NOW - DAY }]));
const touch = (vp) => (PH(vp) ? { touch: true } : {});

const settle = (page, ms) => page.waitForTimeout(ms == null ? 400 : ms);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const profNow = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__coach.getProf())));
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), PKEY);
const noDash = (s) => assert.ok(!/—|–/.test(s), 'no dash: ' + s);
const toTrain = async (page, vp) => { if (PH(vp) && (await st(page, 'scr')) === 'act') await closeX(page); await goTab(page, 'train'); await settle(page, 250); };
// Train, as the player reads it
const train = (page) => page.evaluate(() => {
  const b = document.getElementById('openingsBtn'), list = document.getElementById('bookList'), none = document.getElementById('bookNone'), nr = none ? none.getBoundingClientRect() : null;
  const rows = [...list.querySelectorAll('[data-book]')].map((e) => { const m = e.querySelector('.duemark'), q = e.getBoundingClientRect(); return { id: e.dataset.book, text: e.textContent.replace(/\s+/g, ' ').trim(), due: m ? m.textContent : null, h: q.height, l: q.left, r: q.right }; });
  return { text: b.textContent, disabled: b.disabled, rows, listText: list.innerText.trim(), none: none ? { text: none.textContent, l: nr.left, r: nr.right, h: nr.height, shown: none.getClientRects().length > 0 } : null, vw: window.innerWidth, sw: document.documentElement.scrollWidth };
});
const sheet = (page) => page.evaluate(() => {
  const sh = document.getElementById('openSheet'); if (!sh || sh.hidden) return null;
  const pn = sh.querySelector('.sheet-panel'), r = pn.getBoundingClientRect(), out = { groups: [], l: r.left, r: r.right, t: r.top, b: r.bottom, vw: window.innerWidth, vh: window.innerHeight, sw: document.documentElement.scrollWidth, scrolls: pn.scrollHeight > pn.clientHeight + 1 };
  sh.querySelectorAll('.opgroup').forEach((g) => out.groups.push({ name: g.querySelector('h3').textContent, rows: [...g.querySelectorAll('[data-oppick]')].map((e) => { const q = e.getBoundingClientRect(); return { id: e.dataset.oppick, name: e.querySelector('.opname').textContent, on: e.getAttribute('aria-checked') === 'true', h: q.height, l: q.left, r: q.right }; }) }));
  return out;
});
const openPicker = async (page) => { await page.locator('#openPickBtn').click(); await page.waitForFunction(() => { const s = document.getElementById('openSheet'); return s && !s.hidden; }); await settle(page, 300); };
const closePicker = async (page) => { await page.locator('#openSheet [data-act="openclose"]').click(); await page.waitForFunction(() => document.getElementById('openSheet').hidden); await settle(page, 200); };
const tick = async (page, id) => { await page.locator('#openSheet [data-oppick="' + id + '"]').click(); await settle(page, 150); };
// the drill and its message: what the app holds, and what is on screen (the card on a wide screen, Rani's bubble by the board on a phone)
const drill = (page) => page.evaluate(() => {
  const s = window.__coach.st.ses, b = window.__coach.st.bk, m = s && s.msg, vis = (e) => !!e && e.getClientRects().length > 0;
  const card = document.getElementById('sessionCard'), bub = document.querySelector('#coachStrip .bub'), box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, cut: e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 }; };
  const seen = [card, bub].filter(vis).map((e) => ({ text: e.innerText.replace(/\s+/g, ' ').trim(), box: box(e) }));
  return { set: s && s.title, count: s && s.count, items: s && s.items.map((x) => x.id), line: b && b.line.id, ply: b && b.ply, wait: !!(b && b.wait), done: !!(b && b.done), mistakes: b && b.mistakes, hints: b && b.hints, right: s && s.right, wrong: s && s.wrong,
    title: m && m.title, text: m && m.text, why: m && m.why, mv: m && m.mv, seen, vw: window.innerWidth, vh: window.innerHeight, sw: document.documentElement.scrollWidth };
});
// the message is on screen, whole: in a place the player sees, inside the screen, not cut
const onScreen = (d, words, what) => {
  const at = d.seen.filter((x) => x.text.includes(words));
  assert.ok(at.length >= 1, (what || '') + ' on screen: "' + words + '" in ' + JSON.stringify(d.seen.map((x) => x.text)));
  at.forEach((x) => assert.ok(x.box.l >= 0 && x.box.r <= d.vw + 0.5 && !x.box.cut, (what || '') + ' inside the screen, not cut: ' + JSON.stringify(x.box)));
  assert.ok(d.sw <= d.vw, 'no sideways scroll');
};
const onBoard = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'book' && !!c.bk; }, null, { timeout: 30000 });
const myTurn = (page, ply) => page.waitForFunction((k) => { const c = window.__coach.st; return c.mode === 'book' && c.bk.ply === k && !c.bk.wait && !c.busy; }, ply, { timeout: 30000 });
async function tap(page, from, to) { await page.locator('#board .sq[data-sq="' + from + '"]').click(); await page.locator('#board .sq[data-sq="' + to + '"]').click(); }
// Plays the line on the board to its end, checking Rani's reason after each of the player's moves (OT-D22): the message at
// once, and again when the other side has replied and it is the player's turn. The last move's reason (OT-D30) is checked with
// the line's result: on the same message, before the result text, on screen and whole. o.wrong: { n: k } plays k wrong moves
// before the player's n-th move; o.hint: { n: k } taps Hint k times before it; o.each(d, n, reason) sees every checked message.
async function playLine(page, line, o) {
  o = o || {}; const g = new Chess(); let mine = 0, bad = 0;
  await onBoard(page);
  assert.equal(await page.evaluate(() => window.__coach.st.bk.line.id), line.id, 'the line on the board');
  for (let i = 0; i < line.moves.length; i++) {
    if (g.turn() !== line.side) { assert.ok(g.move(line.moves[i]), line.moves[i]); continue; }
    await myTurn(page, i);
    mine++;
    for (let h = 1; h <= ((o.hint || {})[mine] || 0); h++) {
      await page.locator('#hintBtn').click(); await page.waitForFunction((n) => window.__coach.st.hintLvl === n && !window.__coach.st.busy, h, { timeout: 30000 }); await settle(page, 150);
      if (o.onHint) await o.onHint(mine, h);
    }
    for (let w = 0; w < ((o.wrong || {})[mine] || 0); w++) {
      const m = (o.bad && o.bad[mine]) ? g.moves({ verbose: true }).find((x) => x.san === o.bad[mine]) : g.moves({ verbose: true }).filter((x) => x.san !== line.moves[i] && !x.promotion)[w];
      assert.ok(m, 'a wrong move to play');
      bad++; await tap(page, m.from, m.to);
      await page.waitForFunction((n) => { const c = window.__coach.st; return c.bk.mistakes === n && !c.bk.wait; }, bad, { timeout: 30000 });
      if (o.onWrong) await o.onWrong(mine, m);
    }
    const mv = g.move(line.moves[i]); assert.ok(mv, line.moves[i]); assert.equal(mv.san, line.moves[i]);
    await tap(page, mv.from, mv.to);
    if (i + 1 < line.moves.length) {
      const why = line.why[mine - 1];
      await page.waitForFunction((k) => window.__coach.st.bk.ply > k, i, { timeout: 30000 });
      let d = await drill(page);
      assert.equal(d.title, W.book, line.id + ' move ' + mine); assert.equal(d.text, why, line.id + ' move ' + mine + ': Rani’s reason'); assert.equal(d.mv, mv.san);
      await myTurn(page, i + 2); await settle(page, 60);
      d = await drill(page);
      assert.equal(d.title, W.book); assert.equal(d.text, why, line.id + ' move ' + mine + ': still shown after the reply (OT-D22)');
      onScreen(d, why, line.id + ' move ' + mine);
      if (o.each) await o.each(d, mine, why);
    }
  }
  await page.waitForFunction(() => window.__coach.st.bk.done, null, { timeout: 30000 });
  await settle(page, 300);
  const d = await drill(page), lastWhy = line.why[line.why.length - 1];
  assert.equal(mine, line.why.length, line.id + ': the last move played is the one of the last reason');
  assert.match(d.title, /^Line complete/, line.id);
  assert.equal(d.why, lastWhy, line.id + ': OT-D30, the last move’s reason is with the result');
  assert.ok(d.text && d.text !== lastWhy, line.id + ': the result text is still there');
  onScreen(d, lastWhy + ' ' + d.text, line.id + ' last move: the reason, then the result,');
  return d;
}
const fromList = async (page, vp, id) => { await toTrain(page, vp); await page.locator('#bookList [data-book="' + id + '"]').click(); await onBoard(page); await settle(page, 300); };
const next = async (page) => { await G.nextBtn(page).click(); await settle(page, 300); };
const reload = async (page) => { await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); await settle(page); };
const resume = async (page, vp) => { await toTrain(page, vp); await page.locator('#resumeTrain .rs-go').click(); await onBoard(page); await settle(page, 400); };
const startSet = async (page, vp) => { await toTrain(page, vp); await page.locator('#openingsBtn').click(); await onBoard(page); await settle(page, 300); };
const lastOf = (line) => line.why[line.why.length - 1];
// A fake speechSynthesis that records every line (as rs1.spec.js and ot1.spec.js)
function fakeSpeech(voices) {
  const V = window.__v = { said: [], end: null };
  const S = { getVoices() { return voices; }, addEventListener() {}, speak(u) { V.said.push(u.text); V.end = () => { if (u.onend) u.onend({}); }; }, cancel() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: S, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t || ''; };
}
const said = (page) => page.evaluate(() => window.__v.said.slice());
const spoken = (page, parts) => page.evaluate((p) => window.Voice.lineText(p), parts);
const VOICES = [{ lang: 'en-IN', name: 'Rishi', default: true }];

const cases = [
  // ---------- scenario 1; criteria 1, 2, 4 ----------
  ['S1, AC4: in "Italian: Giuoco Piano", after 3. Bc4 Asha reads Rani’s reason under "Book move ✓", and it stays while Black replies; so for every move of the line', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), Object.assign({ tab: 'train' }, touch(vp)));
    await fromList(page, vp, IT1.id);
    const seen = [];
    const d = await playLine(page, IT1, { each: async (x, n, why) => { seen.push(why); if (n === 3) { assert.equal(why, 'The bishop aims at f7, the weakest square near Black\'s king.', 'the spec’s scenario, word for word'); await shot(page, 'reason-' + vp.width); } noDash(why); } });
    assert.deepEqual(seen, LINES.find((l) => l.id === IT1.id).why.slice(0, -1), 'the approved text, in its order');
    assert.equal(d.title, W.clean); assert.equal(d.text, W.tomorrow, 'part 1’s result line, unchanged'); assert.equal(d.right, 1); assert.equal(d.mistakes, 0);
    return page;
  }],
  // ---------- scenario 2; criterion 5 ----------
  ['S2, AC5: 3. Bb5 in that line is "Not the book move", as today; Bc4 then shows the Bc4 reason; the line counts one mistake', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), { tab: 'train' });
    await fromList(page, vp, IT1.id);
    const d = await playLine(page, IT1, { wrong: { 3: 1 }, bad: { 3: 'Bb5' }, onWrong: async (n, m) => {
      const x = await drill(page);
      assert.equal(m.san, 'Bb5'); assert.equal(x.title, W.wrong); assert.equal(x.mv, 'You played Bb5'); assert.match(x.text, /^The repertoire move is .*Bc4.*: it .* Play it to continue\.$/, 'today’s words: ' + x.text);
      assert.ok(!x.text.includes(IT1.why[2]), 'the reason waits for the right move'); onScreen(x, W.wrong);
    } });
    assert.equal(d.mistakes, 1); assert.equal(d.title, W.done); assert.equal(d.text, W.one); assert.equal(d.wrong, 1);
    return page;
  }],
  ['AC5: a Hint is as today (and a mistake for the rhythm, OT-D8); the reason shows when the move is then played', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), { tab: 'train' });
    await fromList(page, vp, IT1.id);
    let hinted = 0;
    const d = await playLine(page, IT1, { hint: { 2: 1 }, onHint: async () => {
      const x = await drill(page); hinted++;
      assert.ok(!x.seen.some((s) => s.text.includes(IT1.why[1])), 'a Hint does not give the reason away: ' + JSON.stringify(x.seen.map((s) => s.text)));
      assert.equal(await page.evaluate(() => window.__coach.st.hintLvl), 1);
    } });
    assert.equal(hinted, 1); assert.equal(d.hints, 1); assert.equal(d.mistakes, 0); assert.equal(d.text, W.one, 'OT-D8, as part 1'); assert.equal(d.right, 1, 'the set’s score is as today');
    return page;
  }],
  // ---------- scenarios 3, 4; criteria 3, 7 ----------
  ['S3, S4, AC3, AC7: after the update with 7 ticked and 2 due: "Your openings (2)", a list of 7, the picker has 30 with 23 unticked; ticking "London System" adds it with "Due" and the count goes up by one', async (vp) => {
    const lines = Object.fromEntries(OLDIDS.slice(2).map((id) => [id, rec(2, dayStart(3))]));
    const page = await newPage(vp, club({ open: open(lines) }), Object.assign({ tab: 'train' }, touch(vp)));
    await toTrain(page, vp);
    let t = await train(page);
    assert.equal(t.text, W.btn(2)); assert.equal(t.disabled, false);
    assert.deepEqual(t.rows.map((r) => [r.id, r.due]), OLD.map((b, i) => [b.id, i < 2 ? W.due : null]), 'a list of 7, the Due mark as today');
    assert.equal(t.none, null);
    assert.deepEqual((await profNow(page)).open, open(lines), 'OT-D21: the update writes no pick record');
    await openPicker(page);
    let s = await sheet(page);
    assert.deepEqual(s.groups.map((g) => g.name), [W.white, W.black]);
    assert.deepEqual(s.groups[0].rows.map((r) => r.name), BOOK.filter((b) => b.side === 'w').map((b) => b.name)); assert.deepEqual(s.groups[1].rows.map((r) => r.name), BOOK.filter((b) => b.side === 'b').map((b) => b.name));
    assert.equal(s.groups[0].rows.length, 17); assert.equal(s.groups[1].rows.length, 13);
    const rows = s.groups[0].rows.concat(s.groups[1].rows);
    assert.equal(rows.length, 30); assert.deepEqual(rows.filter((r) => r.on).map((r) => r.id), OLDIDS); assert.equal(rows.filter((r) => !r.on).length, 23);
    rows.forEach((r) => { assert.ok(r.h >= 44, r.id + ' ' + r.h); assert.ok(r.l >= 0 && r.r <= s.vw, r.id); noDash(r.name); });
    assert.ok(s.l >= 0 && s.r <= s.vw && s.t >= 0 && s.b <= s.vh + 1 && s.sw <= s.vw, 'the sheet is inside the screen ' + JSON.stringify([s.l, s.r, s.t, s.b]));
    await shot(page, 'picker-' + vp.width);
    // the last line of the list can be reached and ticked
    const lastId = s.groups[1].rows[s.groups[1].rows.length - 1].id;
    await page.locator('#openSheet [data-oppick="' + lastId + '"]').scrollIntoViewIfNeeded(); await tick(page, lastId);
    s = await sheet(page); assert.equal(s.groups[1].rows.find((r) => r.id === lastId).on, true); await tick(page, lastId);
    // scenario 4
    await page.locator('#openSheet [data-oppick="' + LONDON.id + '"]').scrollIntoViewIfNeeded(); await tick(page, LONDON.id);
    s = await sheet(page); assert.equal(s.groups[0].rows.find((r) => r.id === LONDON.id).on, true, 'the tick changes at once');
    assert.equal((await saved(page)).open.pick[LONDON.id].on, true, 'saved at once');
    await closePicker(page);
    t = await train(page);
    assert.equal(t.text, W.btn(3), '"Your openings" goes up by one');
    assert.equal(t.rows.length, 8); assert.deepEqual(t.rows.find((r) => r.id === LONDON.id), Object.assign({}, t.rows.find((r) => r.id === LONDON.id), { text: LONDON.name + ' ' + W.due, due: W.due }), 'in Train’s list, with Due');
    assert.deepEqual(t.rows.map((r) => r.id), BOOK.filter((b) => !b.off || b.id === LONDON.id).map((b) => b.id), 'in the order of the lines');
    t.rows.forEach((r) => { assert.ok(r.l >= 0 && r.r <= t.vw, r.id); if (PH(vp)) assert.ok(r.h >= 44, r.id + ' ' + r.h); }); assert.ok(t.sw <= t.vw);
    // OT-D28: ticked for the first time it is due now: played clean it counts, and comes back tomorrow
    await fromList(page, vp, LONDON.id);
    const d = await playLine(page, LONDON);
    assert.equal(d.title, W.clean); assert.equal(d.text, W.tomorrow);
    const p = await profNow(page); assert.deepEqual([p.open.lines[LONDON.id].step, p.open.lines[LONDON.id].due], [1, dayStart(1)]);
    await toTrain(page, vp); t = await train(page); assert.equal(t.text, W.btn(2)); assert.equal(t.rows.find((r) => r.id === LONDON.id).due, null);
    return page;
  }],
  // ---------- scenario 5; criterion 3 ----------
  ['S5, AC3: "Black vs London" unticked before the update stays unticked after it; a line ticked before it stays ticked', async (vp) => {
    const pick = { [B4.id]: { on: false, t: NOW - 3 * DAY }, [OLDIDS[0]]: { on: true, t: NOW - 3 * DAY } };
    const page = await newPage(vp, club({ open: open({}, pick) }), { tab: 'train' });
    await toTrain(page, vp);
    const t = await train(page);
    assert.equal(t.text, W.btn(6)); assert.deepEqual(t.rows.map((r) => r.id), OLDIDS.filter((id) => id !== B4.id), 'OT-D25: the ticked lines only');
    await openPicker(page);
    const s = await sheet(page), rows = s.groups[0].rows.concat(s.groups[1].rows);
    assert.equal(rows.find((r) => r.id === B4.id).on, false); assert.deepEqual(rows.filter((r) => r.on).map((r) => r.id), OLDIDS.filter((id) => id !== B4.id));
    await closePicker(page);
    assert.deepEqual((await profNow(page)).open.pick, pick, 'a tick the player changed is never touched');
    return page;
  }],
  // ---------- scenario 6; criterion 7 ----------
  ['S6, AC7: with every line unticked Train’s list is the one line of text and "Your openings" is disabled; a tick brings the list back', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), Object.assign({ tab: 'train' }, touch(vp)));
    await toTrain(page, vp); await openPicker(page);
    for (const id of OLDIDS) await tick(page, id);
    const s = await sheet(page); assert.ok(s.groups.every((g) => g.rows.every((r) => !r.on)), 'all 30 unticked');
    await closePicker(page);
    let t = await train(page);
    assert.equal(t.rows.length, 0); assert.ok(t.none && t.none.shown, 'the text is there'); assert.equal(t.none.text, W.none, 'letter for letter'); assert.equal(t.listText, W.none, 'nothing else in the list');
    assert.ok(t.none.l >= 0 && t.none.r <= t.vw && t.sw <= t.vw, 'inside the screen'); noDash(t.none.text);
    assert.equal(t.text, W.btn(0)); assert.equal(t.disabled, true);
    assert.equal(await page.evaluate(() => { const b = document.getElementById('openPickBtn'); return b.getClientRects().length > 0 && !b.disabled; }), true, 'the button the text names is right there');
    await shot(page, 'none-' + vp.width);
    await openPicker(page); await page.locator('#openSheet [data-oppick="' + KNIGHT.id + '"]').scrollIntoViewIfNeeded(); await tick(page, KNIGHT.id); await closePicker(page);
    t = await train(page);
    assert.equal(t.none, null); assert.deepEqual(t.rows.map((r) => [r.id, r.due]), [[KNIGHT.id, W.due]]); assert.equal(t.text, W.btn(1)); assert.equal(t.disabled, false);
    return page;
  }],
  // ---------- scenario 7; criterion 6 ----------
  ['S7, AC6 (OT-D23): with Rani’s voice on she reads the reason after a correct move, the reason only, once; "Not the book move" is read as today', async (vp) => {
    const page = await newPage(vp, club({ voice: true, voiceAsked: true }), { tab: 'train', voice: true, init: [fakeSpeech, VOICES] });
    await settle(page); await fromList(page, vp, IT1.id); await settle(page, 900);
    const n = (await said(page)).length;
    const g = new Chess(); let m = g.move(IT1.moves[0]);
    await myTurn(page, 0); await tap(page, m.from, m.to);
    await page.waitForFunction((k) => window.__v.said.length > k, n, { timeout: 15000 });
    await myTurn(page, 2); await settle(page, 900);
    let s = (await said(page)).slice(n);
    assert.deepEqual(s, [await spoken(page, [IT1.why[0]])], 'the reason, read once, still once after Black’s reply');
    assert.ok(s[0].includes('Take the centre and open lines for your bishop and queen'), s[0]); assert.ok(!/book move/i.test(s[0]), 'not the headline: ' + s[0]);
    // a wrong move, then the right one
    g.move(IT1.moves[1]);
    const bad = g.moves({ verbose: true }).find((x) => x.san === 'Nc3'); await tap(page, bad.from, bad.to);
    await page.waitForFunction(() => { const c = window.__coach.st; return c.bk.mistakes === 1 && !c.bk.wait; }); await settle(page, 600);
    s = (await said(page)).slice(n); assert.equal(s.length, 2); assert.ok(s[1].startsWith(W.wrong), 'as today: ' + s[1]);
    m = g.move(IT1.moves[2]); await tap(page, m.from, m.to);
    await myTurn(page, 4); await settle(page, 900);
    s = (await said(page)).slice(n); assert.deepEqual(s.slice(2), [await spoken(page, [IT1.why[1]])], 'then the reason of the right move');
    return page;
  }],
  ['S7, AC6: with the voice off nothing is read', async (vp) => {
    const page = await newPage(vp, club({ voiceAsked: true }), { tab: 'train', voice: true, init: [fakeSpeech, VOICES] });
    await settle(page); await fromList(page, vp, IT1.id);
    const g = new Chess();
    for (const i of [0, 2]) { const m = g.move(IT1.moves[i]); await myTurn(page, i); await tap(page, m.from, m.to); g.move(IT1.moves[i + 1]); await myTurn(page, i + 2); }
    await settle(page, 900);
    assert.equal((await drill(page)).text, IT1.why[1], 'the reason is on screen'); assert.deepEqual(await said(page), []);
    return page;
  }],
  // ---------- scenario 8; criterion 8; OT-D27 ----------
  ['S8, AC8 (OT-D26, D27): the Openings lesson’s practice picks its 4 lines from today’s 7, every time; the reasons show there too', async (vp) => {
    const unit = COURSE.UNITS.find((u) => u.apply === 'book'); assert.ok(unit, 'the lesson with the opening lines');
    const page = await newPage(vp, club({ unlockAll: true, showAll: true, open: open({}, allOn()) }), { tab: 'path' });
    await settle(page);
    const got = new Set();
    for (let k = 0; k < 25; k++) {
      const d = await page.evaluate((id) => { window.__coach.startPart(id, 'apply'); const s = window.__coach.st.ses; return { title: s.title, count: s.count, items: s.items.map((x) => x.id) }; }, unit.id);
      assert.equal(d.title, W.lesson); assert.equal(d.count, 4); assert.equal(new Set(d.items).size, 4);
      d.items.forEach((id) => { assert.ok(OLDIDS.includes(id), 'run ' + k + ': ' + id + ' is not one of today’s 7 (all 30 are ticked here)'); got.add(id); });
    }
    assert.ok(got.size >= 6, 'and it still shuffles among them: ' + [...got]);
    await onBoard(page); await settle(page, 300);
    const cur = (await drill(page)).line, line = BOOK.find((b) => b.id === cur);
    const d = await playLine(page, line);
    assert.equal(d.title, W.clean); assert.equal(d.text, W.tomorrow, 'OT-D16: a due line finished in the lesson counts, as in part 1');
    return page;
  }],
  // ---------- criteria 1, 9; OT-D27 ----------
  ['AC1, OT-D27: a "Your openings" set of new lines: each plays on the board with its reasons, a line with a check among them', async (vp) => {
    // only these 4 are due: the line with "Bb5+", and three more new ones
    const four = [KNIGHT, byName('White vs Sicilian: Open'), byName('Queen’s Gambit: Accepted'), byName('Black: Nimzo-Indian')];
    const pick = Object.assign(Object.fromEntries(OLDIDS.map((id) => [id, { on: false, t: NOW - DAY }])), Object.fromEntries(four.map((b) => [b.id, { on: true, t: NOW - DAY }])));
    const page = await newPage(vp, club({ open: open({}, pick) }), { tab: 'train' });
    await toTrain(page, vp);
    let t = await train(page); assert.equal(t.text, W.btn(4)); assert.deepEqual(t.rows.map((r) => r.id), BOOK.filter((b) => four.includes(b)).map((b) => b.id));
    await page.locator('#openingsBtn').click(); await onBoard(page); await settle(page, 300);
    const order = (await drill(page)).items; assert.deepEqual(order.slice().sort(), four.map((b) => b.id).sort());
    assert.ok(KNIGHT.moves.includes('Bb5+'), 'the line with a check');
    for (let i = 0; i < 4; i++) {
      const line = BOOK.find((b) => b.id === order[i]);
      const d = await playLine(page, line);
      assert.equal(d.title, W.clean, line.id); assert.equal(d.text, W.tomorrow, line.id); assert.equal(d.mistakes, 0, line.id);
      if (i < 3) await next(page);
    }
    await toTrain(page, vp); t = await train(page); assert.equal(t.text, W.btn(0)); assert.equal(t.disabled, true);
    return page;
  }],
  ['AC1: every one of the 30 lines plays on the board from Train’s list, move for move, with its reason after each move', async (vp) => {
    // none due (all tried yesterday, due in 3 days): each run is practice and changes nothing
    const lines = Object.fromEntries(BOOK.map((b) => [b.id, rec(2, dayStart(3))]));
    const page = await newPage(vp, club({ open: open(lines, allOn()) }), Object.assign({ tab: 'train' }, touch(vp)));
    await toTrain(page, vp);
    const t = await train(page);
    assert.equal(t.rows.length, 30); assert.deepEqual(t.rows.map((r) => r.text), BOOK.map((b) => b.name)); assert.equal(t.text, W.btn(0));
    t.rows.forEach((r) => { assert.ok(r.l >= 0 && r.r <= t.vw, r.id); if (PH(vp)) assert.ok(r.h >= 44, r.id + ' ' + r.h); }); assert.ok(t.sw <= t.vw, 'no sideways scroll with 30 lines');
    await shot(page, 'train30-' + vp.width);
    let reasons = 0;
    for (const line of BOOK) {
      await fromList(page, vp, line.id);
      const d = await playLine(page, line, { each: async () => { reasons++; } });
      assert.equal(d.title, W.clean, line.id); assert.equal(d.text, W.practice, line.id + ': practice, today’s words'); assert.equal(d.mistakes, 0, line.id);
    }
    assert.equal(reasons, 200 - 30, 'every reason but each line’s last was read on the board after its move; the 30 last ones with the result (playLine, OT-D30)');
    assert.deepEqual((await profNow(page)).open, open(lines, allOn()), 'practice changed nothing');
    return page;
  }],
  // ---------- OT-D30 (fix round 1): scenario 10; criterion 11 ----------
  ['S10, AC11 (OT-D30): the last move’s reason shows with the result, before it, on the same card: counted and clean, as practice, after a wrong last move, after a Hint on it', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), Object.assign({ tab: 'train' }, touch(vp)));
    const IT2 = byName('Italian: Two Knights'), IT3 = byName('Italian vs Hungarian Defense');
    // counted, no mistake
    await fromList(page, vp, IT1.id);
    let d = await playLine(page, IT1);
    assert.equal(lastOf(IT1), 'The rook backs up the e4 pawn and waits behind the centre.', 'the approved reason of 7. Re1');
    assert.equal(d.title, W.clean, 'the title is unchanged'); assert.equal(d.why, lastOf(IT1)); assert.equal(d.text, W.tomorrow, 'the result wording is unchanged'); assert.equal(d.mv, undefined);
    d.seen.forEach((x) => { assert.ok(x.text.includes(W.clean), 'the title is on it: ' + x.text); assert.ok(x.text.indexOf(lastOf(IT1)) < x.text.indexOf(W.tomorrow), 'the reason first: ' + x.text); assert.equal(x.text.split(lastOf(IT1)).length, 2, 'once: ' + x.text); assert.ok(!x.text.includes(W.book), 'not a "Book move" message: ' + x.text); });
    assert.ok(d.seen.length >= 1); noDash(d.seen[0].text);
    assert.equal(await G.nextBtn(page).isVisible(), true, 'no extra tap: Next is there with it');
    await shot(page, 'last-reason-' + vp.width);
    // practice (it is not due now): the reason, then the drill's own words
    await fromList(page, vp, IT1.id);
    d = await playLine(page, IT1);
    assert.equal(d.title, W.clean); assert.equal(d.why, lastOf(IT1)); assert.equal(d.text, W.practice, 'practice: today’s words');
    // a wrong move on the last move, then the right one
    await fromList(page, vp, IT2.id);
    const nLast = IT2.why.length;
    d = await playLine(page, IT2, { wrong: { [nLast]: 1 }, onWrong: async () => { const x = await drill(page); assert.equal(x.title, W.wrong); assert.ok(!x.seen.some((q) => q.text.includes(lastOf(IT2))), 'the reason waits for the right move'); } });
    assert.equal(d.mistakes, 1); assert.equal(d.title, W.done); assert.equal(d.why, lastOf(IT2)); assert.equal(d.text, W.one);
    // a Hint on the last move
    await fromList(page, vp, IT3.id);
    d = await playLine(page, IT3, { hint: { [IT3.why.length]: 1 }, onHint: async () => { const x = await drill(page); assert.ok(!x.seen.some((q) => q.text.includes(lastOf(IT3))), 'a Hint does not give the reason away'); } });
    assert.equal(d.hints, 1); assert.equal(d.why, lastOf(IT3)); assert.equal(d.text, W.one, 'OT-D8, as part 1');
    return page;
  }],
  ['S10, AC11 (OT-D30): a line that comes back as done after a restart shows the result only, as today', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), { tab: 'train' });
    await startSet(page, vp);
    const first = BOOK.find((b) => b.id === OLDIDS[0]);
    let d = await playLine(page, first);
    assert.equal(d.why, lastOf(first)); assert.equal(d.text, W.tomorrow);
    const keep = JSON.stringify((await profNow(page)).open);
    await reload(page); await resume(page, vp);
    d = await drill(page);
    assert.equal(d.line, first.id); assert.equal(d.done, true); assert.equal(d.title, W.clean); assert.equal(d.text, W.tomorrow); assert.equal(d.why, undefined, 'the result only');
    assert.ok(d.seen.length >= 1 && d.seen.every((x) => !x.text.includes(lastOf(first))), 'no reason on screen: ' + JSON.stringify(d.seen.map((x) => x.text)));
    onScreen(d, W.tomorrow);
    assert.equal(JSON.stringify((await profNow(page)).open), keep, 'not counted again');
    return page;
  }],
  ['S10, AC11 (OT-D30): with Rani’s voice on she reads the last move’s reason, then the result, once each, in that order', async (vp) => {
    const page = await newPage(vp, club({ voice: true, voiceAsked: true }), { tab: 'train', voice: true, init: [fakeSpeech, VOICES] });
    await settle(page); await fromList(page, vp, IT1.id); await settle(page, 900);
    const n = (await said(page)).length;
    const d = await playLine(page, IT1);
    await settle(page, 1200);
    const all = (await said(page)).slice(n), end = all[all.length - 1], why = await spoken(page, [lastOf(IT1)]), res = await spoken(page, [W.tomorrow]);
    assert.equal(d.text, W.tomorrow);
    const each = []; for (const w of IT1.why.slice(0, -1)) each.push(await spoken(page, [w]));
    assert.deepEqual(all, each.concat([await spoken(page, [W.clean, lastOf(IT1), W.tomorrow])]), 'each move’s reason once, then the line’s end: its title as today, the reason, the result');
    assert.ok(end.indexOf(why) > 0 && end.indexOf(why) < end.indexOf(res), 'the reason, then the result: ' + end);
    assert.equal(all.join(' | ').split(why).length, 2, 'the reason once'); assert.equal(all.join(' | ').split(res).length, 2, 'the result once');
    assert.ok(!/book move/i.test(end), end);
    return page;
  }],
  ['S10, AC11 (OT-D30): with the voice off nothing is read at the end of a line; the reason and the result are on screen', async (vp) => {
    const page = await newPage(vp, club({ voiceAsked: true }), { tab: 'train', voice: true, init: [fakeSpeech, VOICES] });
    await settle(page); await fromList(page, vp, IT1.id);
    const d = await playLine(page, IT1);
    await settle(page, 900);
    assert.equal(d.why, lastOf(IT1)); assert.equal(d.text, W.tomorrow); assert.deepEqual(await said(page), []);
    return page;
  }],
  // ---------- fix round 1, item 1: a line that is not ticked, played where it can still be played ----------
  ['OT-D11, D25, D26: an old line that is unticked still comes up in the Openings lesson’s practice: it plays as practice, its record and "Your openings (N)" do not change', async (vp) => {
    const unit = COURSE.UNITS.find((u) => u.apply === 'book'); assert.ok(unit);
    // "Black vs London" is unticked and would be due (asked for since yesterday) if it were ticked
    const o = open({ [B4.id]: rec(1, dayStart(-1), NOW - 3 * DAY) }, { [B4.id]: { on: false, t: NOW - 2 * DAY } });
    const page = await newPage(vp, club({ unlockAll: true, showAll: true, open: o }), { tab: 'path' });
    await settle(page); await toTrain(page, vp);
    let t = await train(page); assert.equal(t.text, W.btn(6)); assert.ok(!t.rows.some((r) => r.id === B4.id), 'OT-D25: not in Train’s list');
    let first = null;
    for (let k = 0; k < 400 && first !== B4.id; k++) first = await page.evaluate((id) => { window.__coach.startPart(id, 'apply'); return window.__coach.st.ses.items[0].id; }, unit.id);
    assert.equal(first, B4.id, 'the lesson’s practice starts with the unticked line');
    await onBoard(page); await settle(page, 300);
    let d = await playLine(page, B4, { wrong: { 2: 1 } });
    assert.equal(d.set, W.lesson); assert.equal(d.mistakes, 1); assert.equal(d.title, W.done); assert.equal(d.text, '1 mistake. Repeat it until it’s automatic.', 'practice: the drill’s own words, not the rhythm’s');
    assert.deepEqual((await profNow(page)).open, o, 'the line’s record is untouched, and no pick is written'); assert.deepEqual((await saved(page)).open, o);
    // and clean: still practice
    first = null;
    for (let k = 0; k < 400 && first !== B4.id; k++) first = await page.evaluate((id) => { window.__coach.startPart(id, 'apply'); return window.__coach.st.ses.items[0].id; }, unit.id);
    assert.equal(first, B4.id); await onBoard(page); await settle(page, 300);
    d = await playLine(page, B4);
    assert.equal(d.title, W.clean); assert.equal(d.text, W.practice, 'practice: "You know this one.", no date');
    assert.deepEqual((await profNow(page)).open, o);
    await toTrain(page, vp); t = await train(page); assert.equal(t.text, W.btn(6), '"Your openings (N)" is unchanged');
    return page;
  }],
  // ---------- fix round 1, item 3: a set that waits, across a restart ----------
  ['A waiting "Your openings" set that holds new lines survives a restart and goes on with its new line, which then counts', async (vp) => {
    const four = [KNIGHT, byName('White vs Sicilian: Open'), byName('Queen’s Gambit: Accepted'), byName('Black: Nimzo-Indian')];
    const pick = Object.assign(Object.fromEntries(OLDIDS.map((id) => [id, { on: false, t: NOW - DAY }])), Object.fromEntries(four.map((b) => [b.id, { on: true, t: NOW - DAY }])));
    const page = await newPage(vp, club({ open: open({}, pick) }), { tab: 'train' });
    await startSet(page, vp);
    const order = (await drill(page)).items; assert.deepEqual(order.slice().sort(), four.map((b) => b.id).sort());
    order.forEach((id) => assert.ok(NEW.some((b) => b.id === id), id + ' is a new line'));
    let d = await playLine(page, BOOK.find((b) => b.id === order[0])); assert.equal(d.text, W.tomorrow);
    await next(page); await onBoard(page); assert.equal((await drill(page)).line, order[1]);
    await reload(page); await toTrain(page, vp);
    assert.equal((await train(page)).text, W.btn(3));
    await resume(page, vp);
    d = await drill(page);
    assert.equal(d.set, 'Your openings'); assert.deepEqual(d.items, order, 'the same 4 lines'); assert.equal(d.line, order[1], 'it goes on with its new line'); assert.equal(d.done, false); assert.equal(d.right, 1);
    d = await playLine(page, BOOK.find((b) => b.id === order[1]));
    assert.equal(d.title, W.clean); assert.equal(d.text, W.tomorrow, 'still ticked and due: it counts');
    const p = await profNow(page); assert.deepEqual([p.open.lines[order[1]].step, p.open.lines[order[1]].due], [1, dayStart(1)]);
    await toTrain(page, vp); assert.equal((await train(page)).text, W.btn(2));
    return page;
  }],
  ['A line unticked while its "Your openings" set waits comes back as practice after a restart and records nothing', async (vp) => {
    const four = [KNIGHT, byName('White vs Sicilian: Open'), byName('Queen’s Gambit: Accepted'), byName('Black: Nimzo-Indian')];
    const pick = Object.assign(Object.fromEntries(OLDIDS.map((id) => [id, { on: false, t: NOW - DAY }])), Object.fromEntries(four.map((b) => [b.id, { on: true, t: NOW - DAY }])));
    const page = await newPage(vp, club({ open: open({}, pick) }), Object.assign({ tab: 'train' }, touch(vp)));
    await startSet(page, vp);
    const order = (await drill(page)).items, second = BOOK.find((b) => b.id === order[1]);
    let d = await playLine(page, BOOK.find((b) => b.id === order[0])); assert.equal(d.text, W.tomorrow);
    await next(page); await onBoard(page); assert.equal((await drill(page)).line, order[1]);
    // the app is closed; opened again, the player unticks the line the set waits on; closed and opened once more
    await reload(page); await toTrain(page, vp);
    await openPicker(page); await page.locator('#openSheet [data-oppick="' + order[1] + '"]').scrollIntoViewIfNeeded(); await tick(page, order[1]); await closePicker(page);
    let t = await train(page); assert.equal(t.text, W.btn(2)); assert.ok(!t.rows.some((r) => r.id === order[1]), 'off Train’s list');
    await reload(page);
    const keep = (await profNow(page)).open;
    assert.equal(keep.pick[order[1]].on, false); assert.equal(keep.lines[order[1]], undefined);
    await resume(page, vp);
    d = await drill(page);
    assert.deepEqual(d.items, order, 'the set is the one that waited'); assert.equal(d.line, order[1]); assert.equal(d.done, false);
    d = await playLine(page, second);
    assert.equal(d.title, W.clean); assert.equal(d.text, W.practice, 'practice: the drill’s own words, no date');
    assert.deepEqual((await profNow(page)).open, keep, 'nothing recorded'); assert.deepEqual((await saved(page)).open, keep);
    await toTrain(page, vp); t = await train(page); assert.equal(t.text, W.btn(2), 'the due count is as it was');
    return page;
  }],
  // ---------- scenario 9; criterion 10 ----------
  ['S9, AC10: offline: the list, the picker, a new line and its reasons all work, and nothing is asked of the network', async (vp) => {
    const page = await newPage(vp, club({ rating: 1337, rn: 12 }), { tab: 'train' });
    await settle(page);
    // as ot1.spec.js: the app's own files are on the phone, so they are loaded before the network goes (the test server is one too)
    await page.waitForFunction(() => window.Brain.state() === 'ready', null, { timeout: 60000 });
    await page.evaluate(() => Promise.all(Array.from(document.fonts).map((f) => f.load().catch(() => null))));
    const asked = []; page.on('request', (r) => { if (!/^(data|blob|about):/.test(r.url())) asked.push(r.url()); });
    await page.context().setOffline(true);
    await toTrain(page, vp); await openPicker(page);
    await page.locator('#openSheet [data-oppick="' + LONDON.id + '"]').scrollIntoViewIfNeeded(); await tick(page, LONDON.id); await closePicker(page);
    assert.equal((await train(page)).text, W.btn(8));
    await fromList(page, vp, LONDON.id);
    const d = await playLine(page, LONDON);
    assert.equal(d.text, W.tomorrow);
    assert.deepEqual(asked, [], 'offline: the app asked for nothing at all');
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
