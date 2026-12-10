// E2E for slice FS1: the full screen board (docs/specs/full-screen-board.product.md, FS-D1 to FS-D13, FS-D19 to FS-D24;
// scenarios 1 to 7, 11 and 12; acceptance criteria 1 to 10). Scenario 13 (a friend's draw offer) needs the friend harness:
// fs1f.spec.js. The cases marked "Fix" are fix round 1 (each was red on 032bd31); "Round 2" marks fix round 2 (red on 7018dbc).
// Not here (FS2): the 3D camera fit, Reset view, tap slop, the gesture line, reduce motion.
// Built on the helpers of g2.spec.js. Geometry is measured (bounding boxes), not read from class names.
// Run: FS_VP=412 node tests/e2e/fs1.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// FS_VP: 360 | 412 | 1280 | 915 (915 is a phone held sideways, 915x412). FS_ONLY=<regex> runs matching cases.
// G2_WWW=<dir> runs against another build (red runs).
const assert = require('assert/strict');
const G = require('./g2.spec.js');
const { newPage, st, hist, idle, goTab, move, solvePuzzle, visibleIds, club, prof, done, game, PH, GAME12, MATE1 } = G;

const VIEWPORTS = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }, { width: 915, height: 412 }].filter((v) => !process.env.FS_VP || String(v.width) === process.env.FS_VP);
const ONLY = process.env.FS_ONLY ? new RegExp(process.env.FS_ONLY) : null;
// FS_PRE13=1: for red runs against a build from before fix 13 (032bd31): the shared layout check does not ask for Rani's
// picture button, so every other case fails for its own reason. Never set for a real run.
const PRE13 = process.env.FS_PRE13 === '1';
// FS_PRER2=1: the same for red runs against the build before fix round 2 (7018dbc): the shared check does not ask that Rani's
// button has no tooltip. Never set for a real run.
const PRER2 = process.env.FS_PRER2 === '1';
const KFS = 'suresh-chess-coach.fullscreen';
// The spec's "New wording", letter for letter (FS1's three lines).
const WORDS = { enter: 'Full screen', exit: 'Exit full screen', say: 'Full screen board', show: 'Show message', hide: 'Hide message' };
const UP = (vp) => vp.height > vp.width; // upright: the board is as wide as the screen. Else the board is beside the buttons
const SIDE = (vp) => vp.height < 500; // a phone held sideways: outside full screen too the board is pinned beside its column (G-D32)
// The normal board screen before FS1 (a Club player, GAME12, no message yet), measured on main: [left, top, width, height]
const BEFORE = { 360: { board: [0, 108, 360, 360], ctl: 516 }, 412: { board: [0, 108, 412, 412], ctl: 568 }, 1280: { board: [148, 195.5, 578, 578], ctl: 825.5 }, 915: { board: [24, 57, 347, 347], ctl: 154 } };
// 2 full moves played: White (the player) is on move 3
const GAME3 = game(['e4', 'e5', 'Nf3', 'Nc6']);

// The board of the open activity: wide screens always show it; a phone opens the board screen.
const openGame = async (page, vp) => {
  if (PH(vp)) { await goTab(page, 'play'); await page.locator('#resumePlay .rs-go, #newBtn').first().click(); }
  await idle(page);
};
const fsOn = (page) => page.evaluate(() => document.documentElement.dataset.fs || null);
const enter = async (page) => { await page.locator('#fullBtn').click(); await page.waitForFunction(() => document.documentElement.dataset.fs === '1'); };
const leave = async (page) => { await page.locator('#fullExit').click(); await page.waitForFunction(() => !document.documentElement.dataset.fs); };
const saved = (page) => page.evaluate((k) => localStorage.getItem(k), KFS);
const wait3d = (page) => page.waitForFunction(() => { const b = document.getElementById('v3dBtn'); return /2D view/.test(b.textContent) && !document.querySelector('.b3d.loading') && window.Board3D && window.Board3D.debug && window.Board3D.debug.ready(); }, null, { timeout: 30000 });
// Everything measured in one synchronous step. A box is null when the element is not on screen.
const geo = (page) => page.evaluate(() => {
  const $ = (s) => document.querySelector(s), de = document.documentElement;
  const on = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const r = (s) => { const e = typeof s === 'string' ? $(s) : s; if (!on(e)) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
  const tx = (s) => (on($(s)) ? $(s).textContent.replace(/\s+/g, ' ').trim() : null);
  const rows = ['#playControls', '#navControls', '#quizControls', '#friendBar'].filter((s) => on($(s)));
  const btns = [].concat(...rows.map((s) => [...$(s).querySelectorAll('button')])).filter(on).map((b) => Object.assign(r(b), { t: b.textContent.trim(), id: b.id, off: b.disabled }));
  const sp = $('#coachStrip .bub span'), a = document.activeElement;
  return { fs: de.dataset.fs || null, vw: innerWidth, vh: innerHeight, sw: de.scrollWidth, sh: de.scrollHeight, sy: scrollY,
    top: r('#fullTop'), exit: r('#fullExit'), text: r('#fullText'), name: tx('#fullName'), place: tx('#fullPlace'), think: on($('#fullThink')), label: $('#fullText') ? $('#fullText').getAttribute('aria-label') : null,
    v3d: r('#v3dBtn'), v3dText: tx('#v3dBtn'), fullBtn: r('#fullBtn'), board: r('#board'), is3d: $('#board').classList.contains('is3d'), host: r('.b3d'), canvas: r('.b3dcanvas'),
    // U6: the 3D squares' box on screen (the board's four corners), as the picture now runs on under the bubble (U6-D2)
    sq: (() => { const D = window.Board3D && window.Board3D.debug; if (!$('#board').classList.contains('is3d') || !on($('.b3dcanvas')) || !D || !D.ready()) return null; const p = [[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([x, z]) => D.project(x, 0, z)), xs = p.map((q) => q.x), ys = p.map((q) => q.y); const b = { x: Math.min(...xs), y: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) }; return Object.assign(b, { w: b.r - b.x, h: b.b - b.y }); })(),
    // strip: the bubble's words; rani: her picture, a button in full screen; zone: the two together
    strip: r('#coachStrip .bub'), zone: r('#coachStrip'), rani: r('#fullRani'), raniLabel: $('#fullRani') ? $('#fullRani').getAttribute('aria-label') : null, raniOpen: $('#fullRani') ? $('#fullRani').getAttribute('aria-expanded') : null, raniTitle: $('#fullRani') ? $('#fullRani').getAttribute('title') : null,
    stripText: tx('#coachStrip .bub'), clamp: sp && on(sp) ? { cut: sp.scrollHeight > sp.clientHeight + 1, lines: getComputedStyle(sp).webkitLineClamp } : null,
    stripCut: on($('#coachStrip .bub')) ? $('#coachStrip .bub').scrollHeight > $('#coachStrip .bub').clientHeight + 1 : null, fade: $('#coachStrip').classList.contains('more') && on($('#coachStrip .bub')) && getComputedStyle($('#coachStrip .bub')).webkitMaskImage !== 'none',
    pname: r('#pieceLine'), pnameText: tx('#pieceLine'), rows, row: rows.length ? r(rows[0]) : null, btns, focus: a ? a.id || a.className || a.tagName : null,
    gear: on($('#actGear')) || on($('#settingsBtn')), caps: on($('#oppCaps')) || on($('#youCaps')), mode: window.__coach.st.mode, scr: de.dataset.scr || null };
});
// What is on screen in full screen that is not the top line, the board, the bubble (or the name line in its place) or the bottom row
const strays = (page) => page.evaluate(() => {
  // U3 (U3-D4, criterion 5): the gold stars of Rani's cheer burst around the board for about 0.6 s, full screen too (.cheerfx)
  const OK = '#fullTop, #board, #coachStrip, #pieceLine, #playControls, #navControls, #quizControls, #friendBar, .cheerfx', out = [];
  for (const e of document.querySelectorAll('body *')) {
    if (!e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue;
    const b = e.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) continue; // the spoken-only live regions are 1px
    if (b.bottom <= 0 || b.right <= 0 || b.top >= innerHeight || b.left >= innerWidth) continue;
    if (e.closest(OK) || e.querySelector(OK)) continue;
    out.push(e.id || String(e.className) || e.tagName);
  }
  return out;
});
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= (tol == null ? 1 : tol), msg + ': ' + a + ' vs ' + b);
const inside = (b, g, msg) => assert.ok(b.x >= -0.5 && b.y >= -0.5 && b.r <= g.vw + 0.5 && b.b <= g.vh + 0.5, msg + ' is inside the screen: ' + JSON.stringify(b));
// the overlap of two boxes, in px of area (0: they do not cover each other)
const overlap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
// The full screen layout, whatever the activity: nothing scrolls, the three parts are where FS-D8 to FS-D12 put them
function layoutOk(g, vp, what) {
  assert.equal(g.fs, '1', what + ': in full screen');
  assert.ok(g.sw <= g.vw && g.sh <= g.vh, what + ': the page cannot scroll: ' + g.sw + 'x' + g.sh + ' in ' + g.vw + 'x' + g.vh);
  assert.equal(g.sy, 0, what + ': the page is not scrolled');
  assert.ok(g.top && g.exit && g.text && g.v3d && g.board, what + ': the top line (Exit, the place, the switch) and the board are on screen');
  near(g.top.y, 0, 0.5, what + ': the top line is at the top'); near(g.top.w, g.vw, 0.5, what + ': the top line spans the screen');
  assert.ok(g.top.h <= 56, what + ': the top line is slim: ' + g.top.h);
  assert.ok(g.exit.x < g.text.x && g.text.r <= g.v3d.x + 0.5, what + ': Exit at the left, the place in the middle, the switch at the right');
  assert.ok(g.exit.w >= 44 && g.exit.h >= 44, what + ': Exit is at least 44px: ' + g.exit.w + 'x' + g.exit.h);
  for (const k of ['exit', 'text', 'v3d']) assert.ok(g[k].y >= g.top.y - 0.5 && g[k].b <= g.top.b + 0.5, what + ': ' + k + ' is in the top line');
  assert.equal(g.fullBtn, null, what + ': the Full screen button is not shown in full screen');
  assert.equal(g.gear, false, what + ': no Settings gear'); assert.equal(g.caps, false, what + ': no captured pieces');
  inside(g.board, g, what + ': the board');
  assert.ok(g.board.y >= g.top.b - 0.5, what + ': the board is under the top line');
  if (g.row) {
    inside(g.row, g, what + ': the bottom row');
    for (const b of g.btns) { inside(b, g, what + ': button ' + b.t); assert.ok(b.h >= 44, what + ': button ' + b.t + ' is at least 44px high: ' + b.h); assert.equal(overlap(b, g.board), 0, what + ': button ' + b.t + ' is clear of the board'); }
    if (UP(vp)) { assert.ok(g.row.y >= g.board.b - 0.5, what + ': upright, the buttons are under the board'); near(g.row.b, g.vh, 12, what + ': upright, the buttons are at the bottom of the screen'); }
    else assert.ok(g.row.x >= g.board.r - 0.5, what + ': sideways and wide, the buttons are beside the board');
  }
  if (g.zone && !PRE13) {
    // fix 13: Rani's picture is always there with a message, a button of at least 44px, clear of the board in both views
    assert.ok(g.rani && g.rani.w >= 44 && g.rani.h >= 44, what + ': Rani’s picture is a button of at least 44px: ' + JSON.stringify(g.rani));
    // U6-D2: upright in full screen the 3D picture runs on under Rani's bubble: she lies on it, never on a square (g.sq)
    inside(g.rani, g, what + ': Rani’s picture'); assert.equal(overlap(g.rani, g.sq || g.board), 0, what + ': Rani’s picture covers no square');
    assert.deepEqual([g.raniOpen, g.raniLabel, PRER2 ? null : g.raniTitle], g.strip || (PRER2 && g.pname) ? ['true', 'Hide message', null] : ['false', 'Show message', null], what + ': it says what a tap does');
    if (g.row) assert.ok(g.rani.b <= g.row.y + 0.5, what + ': Rani’s picture is above the buttons');
  }
  if (g.strip) {
    inside(g.strip, g, what + ': the bubble');
    assert.equal(overlap(g.strip, g.sq || g.board), 0, what + ': the bubble covers no square of the flat board or of the 3D board (fix 5; U6-D2: it lies on the 3D picture)');
    if (!UP(vp)) assert.ok(g.strip.x >= g.board.r - 0.5, what + ': sideways and wide, the bubble is beside the board');
    if (g.row) assert.ok(g.strip.b <= g.row.y + 0.5, what + ': the bubble is above the buttons');
  }
}
// The flat board's size (criterion 3)
function flatOk(g, vp, what) {
  near(g.board.w, g.board.h, 0.5, what + ': the flat board is square');
  if (UP(vp)) { near(g.board.w, g.vw, 0.5, what + ': upright, the board is as wide as the screen'); near(g.board.x, 0, 0.5, what + ': from the left edge'); }
  else { near(g.board.h, g.vh - g.top.b, 1, what + ': the board’s side is the height under the top line'); near(g.board.y, g.top.b, 1, what + ': right under the top line'); near(g.board.b, g.vh, 1, what + ': down to the bottom'); }
}
const oneRow = (g, what) => { const ys = g.btns.map((b) => Math.round(b.y)); assert.ok(g.btns.length > 0 && Math.max(...ys) - Math.min(...ys) <= 1, what + ': the buttons are on one row: ' + JSON.stringify(g.btns.map((b) => [b.t, Math.round(b.x), Math.round(b.y), Math.round(b.w)]))); for (let i = 1; i < g.btns.length; i++) assert.ok(g.btns[i].x >= g.btns[i - 1].r - 0.5, what + ': no button lies over another'); };
const labels = (g) => g.btns.map((b) => b.t);
// Fix 4: games with 0, 3 and 8 of the player's pieces captured, White (the player) to move, and a quiet move to play
const CAPS = { 0: { sans: ['f4', 'a5', 'e4', 'a4', 'Ke2', 'd6', 'Qe1', 'h5'], mv: ['e4', 'e5'] },
  3: { sans: ['a4', 'h5', 'c4', 'Rh7', 'Nh3', 'Na6', 'd4', 'Rb8', 'd5', 'g6', 'Qd4', 'Nc5', 'Na3', 'Nxa4', 'e3', 'Nxb2', 'Qh8', 'Nxc4'], mv: ['h8', 'g7'] },
  8: { sans: ['a4', 'g6', 'c3', 'Nc6', 'Ra3', 'h5', 'Qb3', 'Nd4', 'h3', 'Nxb3', 'a5', 'Nxd2', 'Rb3', 'Nxf1', 'e4', 'a6', 'Ke2', 'Rh6', 'Bg5', 'e5', 'Bd2', 'Nxd2', 'Kd1', 'Nxe4', 'h4', 'Qxh4', 'Ke2', 'Nxf2', 'Na3', 'Qxh1'], mv: ['a3', 'b5'] } };
// A move chip as the app draws it (mvc() in app.js, with the position it was played in): tapping it opens a preview on the
// board, with its long label ("Nf3 (Hanuman), from the position it was played in · tap the board to go back")
const CHIP = '<button type="button" class="mvc" data-from="g1" data-to="f3" data-p="n" data-c="w" data-san="Nf3" data-lab="White knight to f3" data-fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" title="Nf3: White knight to f3. Tap to see it on the board." aria-label="White knight to f3 (Nf3)"><span class="mvi"></span><span class="mvt">f3</span></button>';
// The fake native App plugin (as g2c.spec.js): back is the recorded backButton listener
function fakeApp() {
  const A = window.__app = { ls: {}, calls: [] };
  const P = { addListener(n, f) { (A.ls[n] = A.ls[n] || []).push(f); return Promise.resolve({ remove() {} }); }, minimizeApp() { A.calls.push('minimizeApp'); return Promise.resolve(); } };
  const cap = window.Capacitor || (window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {} });
  cap.Plugins = cap.Plugins || {}; cap.Plugins.App = P;
}
const back = (page) => page.evaluate(() => { const ls = window.__app.ls.backButton || []; if (ls.length !== 1) throw new Error('backButton listeners: ' + ls.length); ls[0]({ canGoBack: false }); });
const mins = (page) => page.evaluate(() => window.__app.calls.filter((c) => c === 'minimizeApp').length);
// No WebGL on this phone (scenario 12)
function noWebgl() { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return /webgl/.test(String(t)) ? null : g.apply(this, arguments); }; }
const topAt = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s), b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 40)); return !!t && e.contains(t); }, sel);

const cases = [
  // ---------- criterion 1, FS-D1, FS-D5 ----------
  ['C1: a "Full screen" button sits in the line above the board beside the 3D view button, in both views: 44px, a spoken label', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    if (PH(vp)) assert.equal(await page.locator('#fullBtn').isVisible(), false, 'a phone tab page has no board and no button');
    await openGame(page, vp);
    for (const view of ['2D', '3D']) {
      if (view === '3D') { await page.locator('#v3dBtn').click(); await wait3d(page); }
      const b = await page.evaluate(() => {
        const e = document.getElementById('fullBtn'), v = document.getElementById('v3dBtn'), bd = document.getElementById('board').getBoundingClientRect(), r = e.getBoundingClientRect(), vr = v.getBoundingClientRect();
        return { tag: e.tagName, type: e.type, w: r.width, h: r.height, x: r.left, y: r.top, r: r.right, b: r.bottom, label: e.getAttribute('aria-label') || e.textContent.trim(), title: e.title, sameLine: e.parentNode === v.parentNode, vx: vr.left, vr: vr.right, vy: vr.top, vb: vr.bottom,
          boardTop: bd.top, boardRight: bd.right, shown: e.getClientRects().length > 0, hit: e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)), vw: innerWidth, sw: document.documentElement.scrollWidth };
      });
      assert.equal(b.shown, true, view + ': on screen');
      assert.deepEqual([b.tag, b.type], ['BUTTON', 'button']);
      assert.equal(b.label, WORDS.enter, view + ': its spoken label');
      assert.ok(b.w >= 44 && b.h >= 44, view + ': at least 44px: ' + b.w + 'x' + b.h);
      assert.equal(b.sameLine, true, view + ': in the same line as the 3D view button');
      assert.ok(b.x >= b.vr - 0.5 && b.x - b.vr <= 16, view + ': right beside the 3D view button: ' + b.vr + ' then ' + b.x);
      assert.ok(Math.abs((b.y + b.b) / 2 - (b.vy + b.vb) / 2) <= 1, view + ': level with it');
      if (SIDE(vp)) assert.ok(b.x >= b.boardRight - 0.5, view + ': in the line beside the pinned board, not on it (FS-D5)');
      else assert.ok(b.b <= b.boardTop + 0.5, view + ': above the board, not on it (FS-D5): ' + b.b + ' vs ' + b.boardTop);
      assert.ok(b.r <= b.vw + 0.5 && b.sw <= b.vw, view + ': inside the screen, no sideways scroll');
      assert.equal(b.hit, true, view + ': nothing lies over it');
    }
    return page;
  }],
  ['C1, FS-D4: the button is there wherever a board shows: a lesson, a puzzle, a review, a quiz; the line still fits while the engine thinks', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    const there = async (what) => { const g = await geo(page); assert.ok(g.fullBtn && g.fullBtn.w >= 44 && g.fullBtn.h >= 44, what + ': the button is on screen'); assert.ok(g.fullBtn.r <= g.vw + 0.5 && g.sw <= g.vw, what + ': inside the screen'); assert.ok(SIDE(vp) ? g.fullBtn.x >= g.board.r - 0.5 : g.fullBtn.b <= g.board.y + 0.5, what + ': above the board (beside it on a phone held sideways), never on it'); };
    await openGame(page, vp); await there('game');
    // while the engine thinks the line above the board holds one more word
    const [h] = await Promise.all([page.waitForFunction(() => { const t = document.getElementById('thinking'); if (t.hidden) return false; const b = document.getElementById('fullBtn').getBoundingClientRect(), bd = document.getElementById('board').getBoundingClientRect(); return { r: b.right, w: b.width, vw: innerWidth, sw: document.documentElement.scrollWidth, bt: bd.top }; }, null, { polling: 'raf', timeout: 10000 }), move(page, 'a2', 'a3')]);
    const T = await h.jsonValue();
    assert.ok(T.r <= T.vw + 0.5 && T.sw <= T.vw && T.w >= 44, 'thinking: the line above the board still fits: ' + JSON.stringify(T));
    await idle(page);
    assert.equal((await geo(page)).board.y, T.bt, 'the board does not move when "thinking" comes and goes');
    await page.locator('#reviewBtn').click(); await page.waitForFunction(() => window.__coach.st.mode === 'review'); await there('review');
    await page.evaluate(() => window.__coach.startPart('rules', 'learn')); await page.waitForFunction(() => window.__coach.st.mode === 'lesson'); await there('lesson');
    await page.evaluate(() => window.__coach.trainStart('rated')); await page.waitForFunction(() => window.__coach.st.mode === 'puzzle'); await there('puzzle');
    await page.evaluate(() => window.__coach.trainStart('safety')); await page.waitForFunction(() => window.__coach.st.mode === 'quiz'); await there('quiz');
    return page;
  }],

  // ---------- criteria 2 and 3, FS-D2, FS-D8, scenario 1 ----------
  ['C2, C3, S1: full screen shows the top line, the board, the bubble and the bottom row and nothing else; the page cannot scroll; the flat board fills its place', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME3, tab: 'play' });
    await openGame(page, vp);
    const before = await geo(page);
    await enter(page);
    let g = await geo(page);
    layoutOk(g, vp, 'game'); flatOk(g, vp, 'game');
    assert.deepEqual(await strays(page), [], 'nothing else is on screen');
    assert.deepEqual(await visibleIds(page, 'header, .actbar, .tabs, .tab, .side, #modebar, #evalbar, #gameEnd, #sync, #slotStrip, .card, .panel, .coach'), [], 'the header, the Close bar, the tabs, the side panel and the cards are hidden');
    assert.deepEqual([g.name, g.place], ['Your game', 'Move 3, your turn'], 'S1: the top line says where the player is (the Close bar’s words)');
    assert.equal(g.label, 'Your game, Move 3, your turn', 'and reads it as one line');
    assert.equal(g.think, false, 'no "thinking" while it is the player’s turn');
    assert.deepEqual(labels(g), ['Hint 1 of 3', 'Take back', 'Review', 'Flip'], 'S1: the game’s buttons (Review where it shows today)');
    assert.ok(g.board.w >= before.board.w - 0.5, 'the flat board is not smaller than before: ' + g.board.w + ' vs ' + before.board.w);
    // it cannot be scrolled by hand or by script
    await page.mouse.move(g.vw / 2, g.vh / 2); await page.mouse.wheel(0, 600); await page.evaluate(() => window.scrollTo(0, 400)); await page.waitForTimeout(100);
    g = await geo(page);
    assert.equal(g.sy, 0, 'still not scrolled'); layoutOk(g, vp, 'after a scroll try');
    // a move: "thinking" shows in the top line while the engine thinks, then the place moves on
    const [h] = await Promise.all([page.waitForFunction(() => { const t = document.getElementById('fullThink'); return !!t && t.getClientRects().length > 0 && window.__coach.st.busy && t.textContent; }, null, { polling: 'raf', timeout: 10000 }), move(page, 'd2', 'd3')]);
    assert.match(await h.jsonValue(), /^thinking/, 'FS-D8: "thinking" in the top line');
    await idle(page); await page.waitForFunction(() => document.getElementById('fullPlace').textContent === 'Move 4, your turn');
    g = await geo(page);
    assert.equal(g.think, false); layoutOk(g, vp, 'after a move'); flatOk(g, vp, 'after a move');
    assert.deepEqual(await strays(page), [], 'still nothing else on screen');
    return page;
  }],
  ['C2: a Beginner in full screen: the same four parts, no engine words, the buttons on one row', async (vp) => {
    const page = await newPage(vp, prof({ unlockAll: true, course: done('rules', 'special', 'board') }), { game: GAME3, tab: 'play' });
    await openGame(page, vp); await enter(page);
    const g = await geo(page);
    layoutOk(g, vp, 'beginner'); flatOk(g, vp, 'beginner'); oneRow(g, 'beginner');
    assert.deepEqual(await strays(page), []);
    assert.equal(g.name, 'Your game'); assert.doesNotMatch(g.place, /engine/i, 'D23: a Beginner never reads "engine"');
    return page;
  }],

  // ---------- criteria 3 and 8, FS-D12, scenarios 1, 3 and 11 ----------
  ['C3, C8, S1, S3: the 3D board fills the board area in full screen; the switch keeps full screen; the 3D picture is never rebuilt', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME3, tab: 'play', v3d: true, set: 'ramayana' });
    await openGame(page, vp); await wait3d(page);
    const before = await geo(page);
    await page.evaluate(() => { window.__cv = window.Board3D.debug.context().canvas; window.__ld = 0; new MutationObserver(() => { if (document.querySelector('.b3d.loading')) window.__ld++; }).observe(document.querySelector('.b3d'), { attributes: true, attributeFilter: ['class'] }); });
    const same = () => page.evaluate(() => ({ cv: window.Board3D.debug.context().canvas === window.__cv, ld: window.__ld, on: window.Board3D.isOn(), ready: window.Board3D.debug.ready(), lost: window.Board3D.debug.context().lostN }));
    const fits = () => page.waitForFunction(() => { const c = document.querySelector('.b3dcanvas'), h = document.querySelector('.b3d').getBoundingClientRect(), d = window.devicePixelRatio || 1; return Math.abs(c.width - Math.round(h.width * d)) <= 1 && Math.abs(c.height - Math.round(h.height * d)) <= 1; }, null, { timeout: 5000 });
    await enter(page); await fits();
    let g = await geo(page);
    layoutOk(g, vp, '3D'); assert.equal(g.is3d, true); assert.equal(g.v3dText, '2D view');
    assert.deepEqual(await strays(page), [], '3D: nothing else on screen');
    for (const k of ['x', 'y', 'w', 'h']) { near(g.host[k], g.board[k], 0.5, '3D: the picture fills the board area (' + k + ')'); near(g.canvas[k], g.board[k], 0.5, '3D: the canvas fills it (' + k + ')'); }
    if (UP(vp)) {
      // FS1: the whole space between the top line and the bottom row (the camera fit is FS2)
      // U6-D2 (in place of fix 5): down to the bottom row, under the bubble; the squares end above the bubble's zone
      near(g.board.w, g.vw, 0.5, 'upright 3D: as wide as the screen'); near(g.board.y, g.top.b, 1, 'upright 3D: from the top line'); near(g.board.b, g.row.y, 1, 'upright 3D: down to the bottom row (U6-D2)');
      assert.ok(g.sq && g.sq.b < g.row.y - 40, 'upright 3D: the squares end where the bubble’s zone begins: ' + JSON.stringify(g.sq));
      assert.ok(g.board.h > before.board.h + 100, 'S1: the 3D board area is clearly bigger than before: ' + g.board.h + ' vs ' + before.board.h);
    } else flatOk(g, vp, 'sideways and wide 3D');
    assert.deepEqual(await same(), { cv: true, ld: 0, on: true, ready: true, lost: 0 }, 'C8: entering did not rebuild the 3D picture (same canvas, no "Loading 3D board")');
    assert.deepEqual(labels(g), ['Hint 1 of 3', 'Take back', 'Review', 'Flip']);
    // S3 the other way round: the switch in the top line shows the flat board, still in full screen
    await page.locator('#v3dBtn').click(); await page.waitForFunction(() => !document.getElementById('board').classList.contains('is3d'));
    const g3 = g;
    g = await geo(page); layoutOk(g, vp, 'switched to 2D'); flatOk(g, vp, 'switched to 2D'); assert.equal(g.v3dText, '3D view');
    // U6-D2, U6-D3 (in place of fix 5's "the 3D picture's lower edge is the flat board's"): the 3D squares end no lower than the
    // flat board, so the bubble's zone holds no square in either view
    if (UP(vp)) assert.ok(g3.sq.b <= g.board.b + 0.5, 'the 3D squares end no lower than the flat board: ' + g3.sq.b + ' vs ' + g.board.b);
    else near(g3.board.b, g.board.b, 0.5, 'sideways and wide: the 3D picture’s lower edge is the flat board’s lower edge');
    // S3: Arjun taps the 3D switch on the flat board: the 3D board shows, still in full screen
    await page.locator('#v3dBtn').click(); await wait3d(page); await fits();
    g = await geo(page); layoutOk(g, vp, 'switched to 3D'); assert.equal(g.is3d, true);
    assert.equal((await same()).cv, true, 'the same canvas after the switch');
    await page.evaluate(() => { window.__ld = 0; });
    await leave(page); await fits();
    g = await geo(page);
    assert.equal(g.fs, null);
    for (const k of ['x', 'y', 'w', 'h']) near(g.board[k], before.board[k], 0.5, 'leaving: the 3D board is back where it was (' + k + ')');
    assert.deepEqual(await same(), { cv: true, ld: 0, on: true, ready: true, lost: 0 }, 'C8: leaving did not rebuild it either');
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), 'suresh-chess-coach.view3d'), 'true', 'the 3D choice is still saved');
    return page;
  }],

  // ---------- criterion 4, FS-D10 ----------
  ['C4: a game’s buttons are on one row and work as outside full screen: Flip, Take back, Hint, Review', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp); await enter(page);
    let g = await geo(page);
    assert.deepEqual(labels(g), ['Hint 1 of 3', 'Take back', 'Review', 'Flip']); oneRow(g, 'game'); layoutOk(g, vp, 'game');
    await page.locator('#flipBtn').click();
    assert.equal(await st(page, 'flipped'), true, 'Flip flips the board'); await page.locator('#flipBtn').click();
    await page.locator('#hintBtn').click(); await page.waitForFunction(() => window.__coach.st.hintLvl === 1, null, { timeout: 20000 });
    g = await geo(page);
    assert.equal(labels(g)[0], 'Hint 2 of 3'); assert.match(g.stripText, /^Hint 1/, 'the hint is in the bubble'); oneRow(g, 'after a hint'); layoutOk(g, vp, 'after a hint');
    const n = (await hist(page)).length;
    await move(page, 'a2', 'a3'); await idle(page); await page.waitForFunction((k) => window.__coach.hist().length === k + 2, n);
    await page.locator('#undoBtn').click(); await page.waitForFunction((k) => window.__coach.hist().length === k, n);
    assert.equal(await fsOn(page), '1', 'Take back keeps full screen');
    await page.locator('#reviewBtn').click(); await page.waitForFunction(() => window.__coach.st.mode === 'review');
    g = await geo(page);
    layoutOk(g, vp, 'review'); flatOk(g, vp, 'review'); oneRow(g, 'review');
    assert.deepEqual(labels(g), ['«', '‹ Prev', 'Next ›', '»'], 'FS-D10: a review’s Prev and Next');
    assert.deepEqual(await strays(page), [], 'review: nothing else on screen');
    const ply = await page.evaluate(() => window.__coach.st.rv.ply);
    await page.locator('#navPrev').click();
    assert.equal(await page.evaluate(() => window.__coach.st.rv.ply), ply - 1, 'Prev steps back');
    await page.locator('#navFirst').click();
    assert.equal(await page.evaluate(() => window.__coach.st.rv.ply), 0);
    g = await geo(page); layoutOk(g, vp, 'review at the start'); oneRow(g, 'review at the start');
    assert.match(g.name + ' ' + g.place, /Review/i, 'the top line names the review');
    assert.equal(g.place, await page.evaluate(() => document.getElementById('navPos').textContent), 'and says the place the row under the board says outside full screen');
    return page;
  }],
  ['C4, S6: a quiz has Safe and Blunder, then Next; a solved puzzle has Next, and the next puzzle opens still in full screen', async (vp) => {
    const page = await newPage(vp, club(), {});
    if (PH(vp)) await goTab(page, 'train');
    await page.evaluate(() => window.__coach.trainStart('safety')); await page.waitForFunction(() => window.__coach.st.mode === 'quiz' && !window.__coach.st.busy);
    await enter(page);
    let g = await geo(page);
    layoutOk(g, vp, 'quiz'); flatOk(g, vp, 'quiz'); oneRow(g, 'quiz');
    assert.deepEqual(labels(g), ['Safe', 'Blunder'], 'FS-D10: the quiz buttons');
    assert.ok(g.strip && g.stripText.length > 5, 'the question is in the bubble: ' + g.stripText);
    await page.locator('#qSafe').click(); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    g = await geo(page);
    assert.deepEqual(labels(g), ['Next ›'], 'fix 8: after the answer the bottom row is Next only (a quiz has no Flip)'); oneRow(g, 'quiz answered'); layoutOk(g, vp, 'quiz answered');
    await page.locator('#fullNext').click(); await page.waitForFunction(() => window.__coach.st.ses.i === 1 && !window.__coach.st.ses.canNext);
    g = await geo(page);
    assert.deepEqual(labels(g), ['Safe', 'Blunder']); assert.equal(g.fs, '1', 'Next keeps full screen'); assert.match(g.place, /2 of/, 'the top line moved on: ' + g.place);
    assert.notEqual(g.focus, 'BODY', 'focus is not dropped when Next goes');
    // S6: a puzzle set
    await page.evaluate(() => window.__coach.trainStart('rated')); await page.waitForFunction(() => window.__coach.st.mode === 'puzzle' && !!window.__coach.st.pz);
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1'); // the saved choice opens it in full screen
    g = await geo(page);
    layoutOk(g, vp, 'puzzle'); flatOk(g, vp, 'puzzle'); oneRow(g, 'puzzle');
    assert.deepEqual(labels(g), ['Hint 1 of 3', 'Flip'], 'a puzzle’s buttons, as under the board today');
    await solvePuzzle(page); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    g = await geo(page);
    assert.ok(labels(g).includes('Next ›'), 'S6: the bottom row shows Next: ' + labels(g)); oneRow(g, 'puzzle solved'); layoutOk(g, vp, 'puzzle solved');
    assert.deepEqual(await strays(page), [], 'puzzle solved: nothing else on screen');
    assert.ok(g.strip, 'Rani’s word on the solved puzzle is in the bubble');
    await page.locator('#fullNext').click();
    await page.waitForFunction(() => { const c = window.__coach.st; return c.ses && c.ses.i === 1 && c.pz && !c.pz.done; }, null, { timeout: 20000 });
    g = await geo(page);
    assert.equal(g.fs, '1', 'S6: the next puzzle opens still in full screen'); layoutOk(g, vp, 'next puzzle'); assert.equal(g.place, 'Puzzle 2 of 10');
    assert.ok(!labels(g).includes('Next ›'), 'Next is gone until this one is solved');
    return page;
  }],
  ['C4, S7, FS-D6: full screen was left on: a lesson opens in full screen with the step’s text in the bubble; Next works; the last step closes it for the end card', async (vp) => {
    const page = await newPage(vp, club(), { ls: { [KFS]: 'true' } });
    assert.equal(await fsOn(page), null, 'the app does not open in full screen before a board is opened');
    await page.evaluate(() => window.__coach.startPart('rules', 'learn')); await page.waitForFunction(() => window.__coach.st.mode === 'lesson');
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    let g = await geo(page);
    assert.equal(g.focus, 'fullExit', 'opening in full screen puts the focus on Exit full screen');
    await page.waitForFunction((w) => document.getElementById('fullLive').textContent === w + '. ' + document.getElementById('fullName').textContent, WORDS.say, { timeout: 3000 }); // fix 11: with the activity's name
    layoutOk(g, vp, 'lesson'); flatOk(g, vp, 'lesson'); oneRow(g, 'lesson');
    assert.deepEqual(await strays(page), [], 'lesson: nothing else on screen');
    const step = await page.evaluate(() => { const L = window.__coach.st.ls, d = document.createElement('div'); d.innerHTML = L.unit.lesson[L.i].text; return { title: L.unit.title, text: d.textContent.replace(/\s+/g, ' ').trim(), n: L.unit.lesson.length }; });
    assert.ok(g.stripText.replace(/\s+/g, '').includes(step.text.replace(/\s+/g, '').slice(0, 40)), 'S7: the step’s text is in the bubble: ' + g.stripText);
    assert.equal(g.clamp.cut, false, 'the whole step text shows');
    assert.deepEqual([g.name, g.place], [step.title, 'Lesson \u00B7 step 1 of ' + step.n]);
    assert.deepEqual(labels(g), ['‹ Prev', 'Next ›'], 'FS-D10: a lesson step’s Next');
    await page.locator('#navNext').click();
    assert.equal(await page.evaluate(() => window.__coach.st.ls.i), 1, 'Next opens the next step');
    g = await geo(page); layoutOk(g, vp, 'lesson step 2'); assert.equal(g.place, 'Lesson \u00B7 step 2 of ' + step.n);
    for (let i = 0; i < 14 && (await st(page, 'mode')) === 'lesson'; i++) { layoutOk(await geo(page), vp, 'lesson step'); await page.locator('#navNext').click(); }
    await page.waitForFunction(() => !document.documentElement.dataset.fs);
    assert.equal(await page.locator('#learnEnd').isVisible(), true, 'the lesson’s end card shows as today');
    assert.equal(await saved(page), 'true', 'an end card closing full screen does not change the saved choice');
    return page;
  }],

  // ---------- criterion 5, FS-D11, scenario 2 ----------
  ['C5, S2: the bubble shows Rani’s whole message, hides on a tap, returns with the next new message, and never covers the flat board', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp);
    await move(page, 'a2', 'a3'); await idle(page); await page.waitForFunction(() => /replied/.test(document.getElementById('coachStrip').textContent));
    const normal = await geo(page);
    await enter(page);
    let g = await geo(page);
    assert.ok(g.strip, 'the bubble is on screen'); layoutOk(g, vp, 'bubble');
    assert.equal(g.clamp.cut, false, 'FS-D11: nothing is cut off'); assert.equal(g.clamp.lines, 'none', 'not clamped to two lines'); assert.equal(g.stripCut, false, 'and the bubble itself needs no scrolling for this message');
    if (normal.clamp && normal.clamp.cut) assert.equal(g.stripText, normal.stripText, 'the same words as the strip under the board, now whole');
    assert.match(g.stripText, /replied/, 'the whole message, to its last sentence');
    const text1 = g.stripText, shown = g;
    await page.locator('#coachStrip .bub b').click();
    g = await geo(page);
    assert.equal(g.strip, null, 'a tap hides the bubble'); layoutOk(g, vp, 'bubble hidden'); assert.equal(g.fs, '1');
    assert.ok(g.rani, 'fix 13: Rani’s picture stays'); for (const k of ['x', 'b', 'w', 'h']) near(g.rani[k], shown.rani[k], 0.5, 'where it was (' + k + ')');
    const bd = g.board;
    // fix 7: the passing "Checking your move" line does not bring it back; the next real message does
    const [chk] = await Promise.all([page.waitForFunction(() => { const c = window.__coach.st; if (!c.fb || !/^Checking your move/.test(c.fb.title || '')) return false; const b = document.querySelector('#coachStrip .bub'); return { words: !!b && b.getClientRects().length > 0, pic: !!document.getElementById('fullRani') }; }, null, { polling: 'raf', timeout: 10000 }), move(page, 'a3', 'a4')]);
    assert.deepEqual(await chk.jsonValue(), { words: false, pic: true }, 'fix 7: "Checking your move" leaves the bubble hidden');
    await idle(page);
    await page.waitForFunction((t) => { const s = document.querySelector('#coachStrip .bub'); return !!s && s.getClientRects().length > 0 && s.textContent.replace(/\s+/g, ' ').trim() !== t; }, text1, { timeout: 20000 });
    g = await geo(page);
    assert.doesNotMatch(g.stripText, /^Checking your move/);
    assert.ok(g.strip, 'S2: it shows again when Rani says something new'); layoutOk(g, vp, 'bubble back');
    for (const k of ['x', 'y', 'w', 'h']) assert.equal(g.board[k], bd[k], 'the board does not move when the bubble comes back (' + k + ')');
    // hidden again, then leaving and entering full screen shows the current message
    await page.locator('#coachStrip .bub b').click(); assert.equal((await geo(page)).strip, null);
    await leave(page);
    if (PH(vp)) assert.ok((await geo(page)).strip, 'outside full screen the strip under the board is as before');
    await enter(page);
    assert.ok((await geo(page)).strip, 'entering again shows the message');
    return page;
  }],
  ['C5: a very long message stays clear of the flat board and inside the screen', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp); await enter(page);
    // the longest lesson step of the course, as its bubble
    const id = await page.evaluate(() => { let best = null, n = 0; (window.COURSE.UNITS || []).forEach((u) => (u.lesson || []).forEach((s, i) => { if ((s.text || '').length > n) { n = s.text.length; best = [u.id, i]; } })); return best; });
    await page.evaluate((u) => window.__coach.startPart(u, 'learn'), id[0]); await page.waitForFunction(() => window.__coach.st.mode === 'lesson');
    for (let i = 0; i < id[1]; i++) await page.locator('#navNext').click();
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    const g = await geo(page);
    assert.ok(g.strip && g.stripText.length > 120, 'a long message: ' + (g.stripText || '').length + ' letters');
    layoutOk(g, vp, 'long message'); flatOk(g, vp, 'long message'); assert.equal(g.clamp.lines, 'none');
    return page;
  }],
  ['C5, FS-D11: the name line for a tapped themed piece shows in the bubble’s place, clear of the board', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana' });
    await openGame(page, vp); await move(page, 'a2', 'a3'); await idle(page);
    await enter(page);
    const g0 = await geo(page); assert.ok(g0.strip, 'a bubble is up');
    await page.locator('#board .sq[data-sq="g1"]').click();
    const g = await geo(page);
    assert.ok(g.pname && g.pnameText.length > 3, 'the name line is on screen: ' + g.pnameText);
    inside(g.pname, g, 'the name line'); assert.equal(overlap(g.pname, g.board), 0, 'it covers no square');
    assert.ok(overlap(g.pname, g0.strip) > 0 || Math.abs(g.pname.b - g0.strip.b) <= 12, 'in the bubble’s place: ' + JSON.stringify([g.pname, g0.strip]));
    if (UP(vp)) assert.ok(g.pname.y >= g.board.b - 0.5 && g.pname.b <= g.row.y + 0.5, 'upright: between the board and the buttons'); else assert.ok(g.pname.x >= g.board.r - 0.5, 'sideways and wide: beside the board');
    assert.equal(g.strip, null, 'the bubble’s words make room for it'); assert.ok(g.rani && overlap(g.rani, g.pname) === 0, 'Rani’s picture stays beside it');
    // Round 2, fix 3: while the name line stands there Rani’s picture offers the message again, and a tap on it shows it
    assert.deepEqual([g.raniOpen, g.raniLabel, g.raniTitle], ['false', WORDS.show, null], 'with the name line up the button does not say "Hide message"; it has no tooltip (spoken only)');
    await page.locator('#fullRani').click();
    let g2 = await geo(page);
    assert.equal(g2.pname, null, 'a tap on Rani’s picture: the name line makes way'); assert.ok(g2.strip && g2.stripText === g0.stripText, 'and the message shows again'); assert.deepEqual([g2.raniOpen, g2.raniLabel], ['true', WORDS.hide]);
    // focus on the picture, then no message is left: focus goes to Exit full screen, not to the page
    await page.locator('#fullRani').focus();
    await page.evaluate(() => { const c = window.__coach.st; c.fb = null; c.opp = null; document.getElementById('flipBtn').click(); });
    g2 = await geo(page);
    assert.deepEqual([g2.zone, g2.focus], [null, 'fullExit'], 'the strip is empty and focus is on Exit full screen');
    for (const k of ['x', 'y', 'w', 'h']) assert.equal(g.board[k], g0.board[k], 'the board does not move (' + k + ')');
    assert.deepEqual(await strays(page), []);
    return page;
  }],

  // ---------- criterion 6, FS-D9, scenario 4 ----------
  ['C6, S4: Exit full screen, Esc and the back button each leave full screen and keep the activity; focus and the spoken line', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', init: [fakeApp, null] });
    await openGame(page, vp);
    const n = (await hist(page)).length, scr0 = (await geo(page)).scr;
    const kept = async (what) => { const g = await geo(page); assert.equal(g.fs, null, what + ': full screen is left'); assert.deepEqual([g.mode, g.scr, (await hist(page)).length], ['play', scr0, n], what + ': the game is as it was, its board still open'); assert.equal(g.focus, 'fullBtn', what + ': focus is back on the Full screen button'); assert.ok(g.fullBtn, what + ': which is on screen again'); return g; };
    await page.locator('#fullBtn').focus(); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    let g = await geo(page);
    assert.equal(g.focus, 'fullExit', 'entering: focus goes to Exit full screen');
    assert.equal(await page.evaluate(() => { const e = document.getElementById('fullExit'); return e.getAttribute('aria-label') || e.textContent.trim(); }), WORDS.exit, 'its spoken label');
    await page.waitForFunction((w) => document.getElementById('fullLive').textContent === w, WORDS.say + '. Your game', { timeout: 3000 }); // fix 11: "Full screen board", then the activity's name
    assert.equal(await page.evaluate(() => document.getElementById('fullLive').getAttribute('aria-live')), 'polite', 'entering is announced');
    assert.deepEqual(await page.evaluate(() => { const n = document.getElementById('fullName'), hs = [...document.querySelectorAll('[role="heading"][aria-level="1"], h1')].filter((e) => e.getClientRects().length > 0); return [n.getAttribute('role'), n.getAttribute('aria-level'), n.textContent, hs.length]; }), ['heading', '1', 'Your game', 1], 'fix 11: the activity’s name is the screen’s one heading');
    assert.deepEqual(await page.evaluate(() => { const e = document.getElementById('fullExit'); return [e.matches(':focus-visible'), parseFloat(getComputedStyle(e).outlineOffset) < 0]; }), [true, true], 'fix 11: Exit’s focus ring is drawn inside the button, so the top of the screen cannot clip it');
    await page.keyboard.press('Enter'); await page.waitForFunction(() => !document.documentElement.dataset.fs); // Exit full screen, by keyboard
    await kept('Exit full screen');
    assert.equal(await page.evaluate(() => document.getElementById('fullLive').textContent), '', 'the spoken line is not left behind');
    await enter(page); await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.documentElement.dataset.fs);
    await kept('Esc');
    await enter(page); await back(page);
    await kept('back'); assert.equal(await mins(page), 0, 'back was used up: the app did not leave');
    // S4: back again does what it did before FS1
    await back(page);
    g = await geo(page);
    if (PH(vp)) { assert.equal(g.scr, null, 'a phone: back again closes the board screen, as today'); assert.equal(await page.locator('#resumePlay').isVisible(), true, 'with its Resume game card'); }
    else assert.equal(await st(page, 'tab'), 'coach', 'wide: back again opens Home, as today');
    assert.equal((await hist(page)).length, n, 'nothing was lost');
    return page;
  }],

  // ---------- criterion 7, FS-D6, FS-D7, scenario 5 ----------
  ['C7, FS-D6: the choice is saved on the device: the next board opens the same way, after a restart too; Exit saves the other choice', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    assert.equal(await saved(page), null, 'nothing saved before the first tap');
    await openGame(page, vp); assert.equal(await fsOn(page), null, 'a board opens the normal way by default');
    await enter(page);
    assert.equal(await saved(page), 'true', 'saved on the device');
    assert.equal(await page.evaluate((k) => JSON.stringify(Object.keys(JSON.parse(localStorage.getItem(k)))).includes('fullscreen'), G.PKEY), false, 'on the device only, not in the profile (as the 3D choice)');
    await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement);
    if (PH(vp)) assert.equal(await fsOn(page), null, 'a phone opens on Home: no board, no full screen');
    await openGame(page, vp); if (!PH(vp)) await page.locator('#reviewBtn').click();
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    layoutOk(await geo(page), vp, 'after a restart');
    await leave(page);
    assert.equal(await saved(page), 'false', 'Exit full screen saves the other choice');
    await page.evaluate(() => window.__coach.trainStart('rated')); await page.waitForFunction(() => window.__coach.st.mode === 'puzzle' && !!window.__coach.st.pz);
    assert.equal(await fsOn(page), null, 'the next board opens the normal way');
    return page;
  }],
  ['C7, FS-D7, S5: checkmate in full screen: it closes by itself, the result card shows as today, and the saved choice stays on', async (vp) => {
    const page = await newPage(vp, club(), { game: MATE1, tab: 'play' });
    await openGame(page, vp); await enter(page);
    await move(page, 'h5', 'f7');
    await page.waitForFunction(() => !document.documentElement.dataset.fs);
    await page.waitForFunction(() => { const e = document.getElementById('gameEnd'); return !e.hidden && e.getClientRects().length > 0 && !!e.querySelector('[data-act="again"]'); });
    const card = await page.evaluate(() => { const e = document.getElementById('gameEnd'), b = e.getBoundingClientRect(), bd = document.getElementById('board').getBoundingClientRect(); return { title: e.querySelector('.ec-title').textContent, top: b.top, left: b.left, boardBottom: bd.bottom, boardRight: bd.right, focus: document.activeElement.className || document.activeElement.id, vh: innerHeight }; });
    assert.equal(card.title, 'Checkmate. You win!', 'S5: the result card shows');
    assert.ok(SIDE(vp) ? card.left >= card.boardRight - 0.5 : card.top >= card.boardBottom - 0.5, 'under the board (beside it on a phone held sideways), as today');
    assert.equal(await saved(page), 'true', 'FS-D7: the saved choice did not change');
    assert.equal(await page.locator('#fullBtn').isVisible(), true, 'the Full screen button is back');
    // the player may still look at the final position in full screen: the button works, and Exit brings the card back
    await enter(page); layoutOk(await geo(page), vp, 'the final position'); await leave(page);
    assert.equal(await page.locator('#gameEnd').isVisible(), true);
    await page.evaluate((k) => localStorage.setItem(k, 'true'), KFS);
    // the next board opens the same way: a new game from the card opens in full screen
    await page.locator('#gameEnd [data-act="again"]').click();
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1' && window.__coach.hist().length < 2);
    layoutOk(await geo(page), vp, 'the next game');
    return page;
  }],

  // ---------- criterion 9, FS-D13 ----------
  ['C9, FS-D13: Settings, a note from Rani and the level check open over full screen; Esc and back close them first and keep full screen', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', init: [fakeApp, null] });
    await openGame(page, vp); await enter(page);
    await page.evaluate(() => window.__coach.openSettings());
    assert.equal(await page.locator('#settingsSheet .sheet-panel').isVisible(), true); assert.equal(await topAt(page, '#settingsSheet .sheet-panel'), true, 'Settings is on top of the full screen board');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#settingsSheet').isVisible(), false, 'Esc closes Settings'); assert.equal(await fsOn(page), '1', 'and keeps full screen');
    await page.evaluate(() => window.__coach.openSettings()); await back(page);
    assert.equal(await page.locator('#settingsSheet').isVisible(), false, 'back closes Settings first'); assert.equal(await fsOn(page), '1');
    await page.evaluate(() => window.__coach.note('A note from Rani.'));
    assert.equal(await page.locator('#raniNote').isVisible(), true); assert.equal(await topAt(page, '#raniNote'), true, 'a note is on top of the full screen board');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#raniNote').isVisible(), false, 'Esc closes the note'); assert.equal(await fsOn(page), '1', 'and keeps full screen');
    await page.evaluate(() => window.__coach.note('Another note.')); await back(page);
    assert.equal(await page.locator('#raniNote').isVisible(), false, 'back closes the note first'); assert.equal(await fsOn(page), '1');
    layoutOk(await geo(page), vp, 'after the sheets');
    await page.evaluate(() => window.__coach.openPlacement(true));
    assert.equal(await page.locator('#placement').isVisible(), true); assert.equal(await topAt(page, '#placement'), true, 'the level check is on top of the full screen board');
    await back(page);
    assert.equal(await fsOn(page), '1', 'back on the level check never leaves full screen under it');
    assert.equal(await mins(page), 0);
    return page;
  }],
  ['C9: no ad banner shows in full screen (wide: Progress has one before and after)', async (vp) => {
    const page = await newPage(vp, club(), { ads: true, tab: 'progress' });
    if (PH(vp)) {
      if (vp.height >= 500) await page.waitForFunction(() => window.__ad.shown, null, { timeout: 15000 }); // Home has its banner (never under 500px high, A-D4)
      await goTab(page, 'play'); await page.locator('#newBtn').click(); await idle(page); await enter(page);
      await page.waitForTimeout(1500);
      assert.equal(await G.adShown(page), false, 'no banner in full screen');
      return page;
    }
    await page.waitForFunction(() => window.__ad.shown, null, { timeout: 15000 });
    await enter(page);
    await page.waitForFunction(() => !window.__ad.shown, null, { timeout: 5000 });
    await page.waitForTimeout(1500);
    assert.equal(await G.adShown(page), false, 'no banner in full screen');
    assert.deepEqual(await strays(page), []);
    await leave(page);
    await page.waitForFunction(() => window.__ad.shown, null, { timeout: 15000 }); // and it is back, as before
    return page;
  }],

  // ---------- scenario 12 ----------
  ['S12: 3D cannot start on this phone: the flat board shows in full screen and the switch says "3D unavailable"', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', init: [noWebgl, null] });
    await openGame(page, vp); await enter(page);
    await page.locator('#v3dBtn').click();
    await page.waitForFunction(() => document.getElementById('v3dBtn').textContent === '3D unavailable');
    const g = await geo(page);
    assert.equal(g.is3d, false, 'the flat board shows'); layoutOk(g, vp, '3D unavailable'); flatOk(g, vp, '3D unavailable'); oneRow(g, '3D unavailable');
    assert.equal(await page.locator('#board .sq[data-sq="e1"]').isVisible(), true);
    assert.deepEqual(await strays(page), []);
    return page;
  }],

  // ---------- criterion 10 ----------
  ['C10: outside full screen the board screen is where it was: the board, the buttons under it, the 3D view button; entering and leaving changes nothing', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp); await page.waitForTimeout(200);
    const B = BEFORE[vp.width];
    const same = async (what) => {
      const g = await geo(page);
      assert.deepEqual([g.board.x, g.board.y, g.board.w, g.board.h].map((x) => Math.round(x * 100) / 100), B.board, what + ': the board is where it was before FS1');
      assert.equal(Math.round(g.row.y * 100) / 100, B.ctl, what + ': the buttons under it too');
      assert.deepEqual(labels(g), ['Hint 1 of 3', 'Take back', 'Review', 'Flip']);
      assert.deepEqual([g.v3d.h, g.v3dText], [32, '3D view'], what + ': the 3D view button is as it was');
      assert.equal(g.exit, null, what + ': no Exit full screen outside full screen'); assert.equal(g.text, null);
      assert.ok(g.sw <= g.vw, what + ': no sideways scroll');
      return g;
    };
    const a = await same('before');
    await page.evaluate(() => window.scrollTo(0, 120)); const y = await page.evaluate(() => window.scrollY);
    assert.ok(y > 0, 'the page is scrolled');
    await page.evaluate(() => document.getElementById('fullBtn').click()); // a click that does not scroll the button into view first
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    assert.equal((await geo(page)).sy, 0); await leave(page);
    assert.equal(await page.evaluate(() => window.scrollY), y, 'the page is scrolled where it was');
    await page.evaluate(() => window.scrollTo(0, 0));
    const b = await same('after');
    assert.deepEqual(b.fullBtn, a.fullBtn);
    if (PH(vp)) assert.equal(await page.locator('#actBar').isVisible(), true, 'the Close bar is back'); else assert.equal(await page.locator('.side .tabs').isVisible(), true, 'the side panel is back');
    return page;
  }],

  // ==================== fix round 1 (each case was red on 032bd31) ====================
  // ---------- fix 1: a new end closes full screen, whatever end the player had tapped Full screen over ----------
  ['Fix 1, Fix 12: Full screen tapped over a Learn end card (Exit shows the card again), then a checkmate: full screen closes and the result shows', async (vp) => {
    const page = await newPage(vp, club(), { game: MATE1, tab: 'play' });
    await page.evaluate(() => window.__coach.startPart('rules', 'learn')); await G.finishLesson(page);
    const cardUp = () => page.waitForFunction(() => { const e = document.getElementById('learnEnd'); return !e.hidden && e.getClientRects().length > 0; });
    await cardUp();
    await enter(page); // the player wants to look at the board: allowed over an end card
    layoutOk(await geo(page), vp, 'over the Learn end card');
    await leave(page); await cardUp(); // Exit shows the card again
    await enter(page);
    await move(page, 'h5', 'f7'); // the game on the board ends
    await page.waitForFunction(() => !document.documentElement.dataset.fs, null, { timeout: 8000 });
    await page.waitForFunction(() => { const e = document.querySelector('#gameEnd .ec-title'); return !!e && e.getClientRects().length > 0 && e.textContent === 'Checkmate. You win!'; });
    assert.equal(await saved(page), 'true', 'the saved choice did not change');
    return page;
  }],
  // ---------- fix 2: a lesson game's goal ----------
  ['Fix 2: a lesson game in full screen: the bubble shows the goal until Rani speaks about a move; a decided goal closes full screen for its card; Keep playing, then full screen again', async (vp) => {
    const page = await newPage(vp, club(), { ls: { [KFS]: 'true' }, init: [() => { Math.random = () => 0.25; }, null] }); // the lesson game deals White
    await page.evaluate(() => window.__coach.startPart('opening', 'apply'));
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1' && !!window.__coach.st.goal);
    const gl = await page.evaluate(() => { const c = window.__coach.st; return { text: c.goal.text, status: c.goal.status, user: c.user, card: document.querySelector('#goalCard .eyebrow').textContent }; });
    assert.deepEqual([gl.status, gl.user], ['active', 'w']); assert.match(gl.card, /^Course goal · /);
    let g = await geo(page);
    layoutOk(g, vp, 'lesson game'); flatOk(g, vp, 'lesson game');
    assert.equal(g.stripText, gl.card + gl.text, 'fix 2b: the bubble is the goal, in the card’s own words: ' + g.stripText);
    assert.equal(g.stripCut, false, 'all of it');
    await move(page, 'e2', 'e4'); await idle(page);
    await page.waitForFunction((t) => { const b = document.querySelector('#coachStrip .bub'); return !!b && !b.textContent.includes(t); }, gl.text, { timeout: 20000 });
    assert.equal(await fsOn(page), '1', 'Rani’s next message replaces it; still in full screen');
    // the goal is decided while the game goes on (the facts set as checkGoal sets them; Flip draws the screen again)
    await page.evaluate(() => { window.__coach.st.goal.status = 'done'; }); await page.locator('#flipBtn').click();
    await page.waitForFunction(() => !document.documentElement.dataset.fs, null, { timeout: 5000 });
    const card = await page.evaluate(() => { const c = document.getElementById('goalCard'), b = c.getBoundingClientRect(); return { on: c.getClientRects().length > 0, keep: !!c.querySelector('[data-act="keep"]'), text: c.textContent, inView: b.top < innerHeight && b.bottom > 0 }; });
    assert.deepEqual([card.on, card.keep], [true, true], 'fix 2a: the goal card shows, with its choice'); assert.match(card.text, /Goal reached!/);
    assert.equal(await saved(page), 'true', 'the saved choice did not change');
    await page.locator('#goalCard [data-act="keep"]').click();
    await enter(page);
    await page.locator('#flipBtn').click();
    assert.equal(await fsOn(page), '1', 'after Keep playing the player may be in full screen again');
    // Round 2, fix 1: as Black the engine's first move does not replace the goal; the player's own first graded move does
    await page.context().close();
    const B = await newPage(vp, club(), { ls: { [KFS]: 'true' }, init: [() => { Math.random = () => 0.75; }, null] }); // the lesson game deals Black
    await B.evaluate(() => window.__coach.startPart('opening', 'apply'));
    await B.waitForFunction(() => { const c = window.__coach.st; return document.documentElement.dataset.fs === '1' && !!c.goal && c.user === 'b' && window.__coach.hist().length === 1 && !c.busy; }, null, { timeout: 20000 });
    await B.waitForTimeout(300);
    const want = await B.evaluate(() => document.querySelector('#goalCard .eyebrow').textContent + window.__coach.st.goal.text);
    g = await geo(B);
    assert.equal(g.stripText, want, 'after the engine’s first move the bubble is still the goal: ' + g.stripText); layoutOk(g, vp, 'lesson game as Black');
    const [chk] = await Promise.all([B.waitForFunction(() => { const c = window.__coach.st; return c.fb && /^Checking your move/.test(c.fb.title || '') ? { text: document.querySelector('#coachStrip .bub').textContent } : false; }, null, { polling: 'raf', timeout: 10000 }), move(B, 'e7', 'e5')]);
    assert.equal((await chk.jsonValue()).text, want, 'and while her first move is being checked');
    await idle(B);
    await B.waitForFunction((t) => { const b = document.querySelector('#coachStrip .bub'); return !!b && b.textContent !== t && !/^Course goal/.test(b.textContent); }, want, { timeout: 20000 });
    assert.equal(await fsOn(B), '1', 'Rani’s verdict on the player’s first move replaces it');
    return B;
  }],
  // ---------- fix 3: a finished game's review ----------
  ['Fix 3: a finished game’s review opens in full screen with the choice saved; its last move stays in full screen; Exit shows the review’s end card', async (vp) => {
    const page = await newPage(vp, club(), { game: MATE1, tab: 'play' });
    await openGame(page, vp); await enter(page);
    await move(page, 'h5', 'f7');
    await page.waitForFunction(() => !document.documentElement.dataset.fs);
    await page.locator('#gameEnd [data-act="review"]').click(); await page.waitForFunction(() => window.__coach.st.mode === 'review');
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1', null, { timeout: 5000 }); // FS-D4, FS-D6: reviews too
    let g = await geo(page); layoutOk(g, vp, 'finished game review'); oneRow(g, 'finished game review');
    await page.waitForTimeout(200); // the game's own end card has been read by now
    await page.evaluate(() => { window.__said = []; new MutationObserver(() => { const t = document.getElementById('endLive').textContent; if (t) window.__said.push(t); }).observe(document.getElementById('endLive'), { childList: true, characterData: true, subtree: true }); });
    await page.locator('#navFirst').click();
    const n = await page.evaluate(() => window.__coach.st.rv.sans.length);
    for (let i = 0; i < n; i++) await page.locator('#navNext').click();
    assert.equal(await page.evaluate(() => window.__coach.st.rv.ply), n, 'on the last move');
    g = await geo(page);
    assert.equal(g.fs, '1', 'the last move does not close full screen'); layoutOk(g, vp, 'review, last move');
    assert.equal(await page.locator('#reviewEnd').isVisible(), false, 'its card waits underneath');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => window.__said), [], 'Round 2, fix 2: nothing is read out for a card that is not on screen');
    const shownBefore = await page.evaluate(() => window.__coach.reveals());
    await leave(page);
    await page.waitForFunction(() => { const e = document.getElementById('reviewEnd'); return !e.hidden && e.getClientRects().length > 0 && !!e.querySelector('.ec-title'); });
    // Round 2, fix 2: on Exit the card is shown as an end card is: in view above the tab bar, its title focused, read once
    await page.waitForFunction(() => window.__said.length > 0, null, { timeout: 3000 }); await page.waitForTimeout(400);
    const card = await page.evaluate(() => { const e = document.getElementById('reviewEnd'), b = e.getBoundingClientRect(), nav = document.querySelector('.tabs'), fixed = nav.getClientRects().length > 0 && getComputedStyle(nav).position === 'fixed', a = document.activeElement;
      return { top: b.top, bottom: b.bottom, limit: fixed ? nav.getBoundingClientRect().top : innerHeight, title: e.querySelector('.ec-title').textContent, said: window.__said.slice(), focus: !!a && a.classList.contains('ec-title') && e.contains(a) }; });
    assert.ok(card.top >= 0 && card.top < card.limit, 'the card’s top is on screen above the tab bar: ' + JSON.stringify(card));
    assert.equal(await page.evaluate(() => window.__coach.reveals()) - shownBefore, 1, 'it was brought into view once, as an end card is (as far as the board can stay on screen)');
    assert.equal(card.said.length, 1, 'read once'); assert.ok(card.said[0].startsWith(card.title), 'its words: ' + card.said[0]);
    assert.equal(card.focus, true, 'its title has the focus');
    return page;
  }],
  // ---------- fix 4: the normal line above the board ----------
  ['Fix 4: the line above the board is one line at every phone width, touch and mouse: its height and the board’s place are abb0fda’s unwrapped ones and never change with "thinking"', async (vp) => {
    if (vp.width !== 360) return newPage(vp, club(), {}); // the case sets its own sizes: once is enough
    // abb0fda, measured with this case's own steps (scratchpad fs1/fix1-baseline-line-abb0fda.txt): the line is 44px with a touch
    // pointer and 32px with a mouse and the board is at y 120 / 108 while nothing wraps; it grew to 36 or 54px (the board to
    // 112 or 130) with a long level name, with captures, or while "thinking" showed. Now it is the unwrapped size always.
    const WANT = { touch: [44, 120], mouse: [32, 108] };
    // short(q): the element's text is wider than its box (an ellipsis is drawn), by any fraction of a pixel
    const meas = () => { const short = (q) => { const e = document.querySelector(q); if (!e || !e.getClientRects().length) return false; const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().width - e.getBoundingClientRect().width > 0.02; }; const $ = (q) => document.querySelector(q), r = $('.boardcol .player').getBoundingClientRect(), b = $('#board').getBoundingClientRect(), bx = (q) => { const e = $(q); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }, w = bx('.boardcol .who'), t = bx('#oppLevel'), c = bx('#oppCaps'), f = bx('#fullBtn'), v = bx('#v3dBtn');
      return { h: r.height, y: b.top, over: document.documentElement.scrollWidth - innerWidth, who: w.height, tag: t ? t.height : 0, caps: c ? c.height : 0, right: Math.max(f.right, v.right) - innerWidth, btn: Math.min(f.width, f.height), name: $('#oppName').getBoundingClientRect().width > 20, capsW: c ? c.width : 0, cutName: short('#oppName'), cutTag: short('#oppLevel') }; };
    let page;
    for (const [w, h, touch] of [[320, 568, true], [360, 800, true], [412, 915, true], [360, 800, false]]) for (const level of [1, 5]) for (const caps of [0, 3, 8]) {
      if (page) await page.context().close();
      const what = w + (touch ? ' touch' : ' mouse') + ', level ' + level + ', ' + caps + ' captures';
      page = await newPage(vp, club(), { game: game(CAPS[caps].sans, { level }), tab: 'play', size: { width: w, height: h }, touch });
      assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), touch, what + ': the pointer');
      await openGame(page, { width: w, height: h }); await page.waitForTimeout(100);
      const ok = (m, when) => {
        assert.deepEqual([m.h, m.y], WANT[touch ? 'touch' : 'mouse'], what + ', ' + when + ': the line’s height and the board’s y');
        assert.ok(m.over <= 0 && m.right <= 0.5, what + ', ' + when + ': nothing runs off the screen');
        assert.ok(m.who <= 24 && m.tag <= 20 && m.caps <= 30, what + ', ' + when + ': the name, the level and the captured pieces are each one line: ' + JSON.stringify(m));
        assert.ok(m.btn >= 44 && m.name, what + ', ' + when + ': the button is 44px and the name is there');
        assert.equal(m.cutName, false, what + ', ' + when + ': the name is whole');
        if (m.capsW >= 1) assert.equal(m.cutTag, false, what + ', ' + when + ': the level is whole while a captured piece still shows (the pieces give way first)');
      };
      ok(await page.evaluate(meas), 'idle');
      const [hd] = await Promise.all([page.waitForFunction((f) => (document.getElementById('thinking').hidden ? false : eval('(' + f + ')()')), String(meas), { polling: 'raf', timeout: 15000 }), move(page, CAPS[caps].mv[0], CAPS[caps].mv[1])]);
      ok(await hd.jsonValue(), 'thinking');
    }
    return page;
  }],
  // ---------- fixes 5 and 6: the bubble's zone on short and tall upright windows ----------
  // U6-D2 (in place of FS-D24): the 3D picture now runs on under the bubble, so the bubble lies on the picture's table: what
  // stays is that it never lies over a square and the picture's size never follows the message
  ['Fix 5: 3D upright at five sizes: the bubble and Rani’s picture never lie over a 3D square, and the picture’s size never follows the message', async (vp) => {
    if (vp.width !== 360) return newPage(vp, club(), {});
    let page;
    for (const [w, h] of [[360, 800], [360, 740], [360, 640], [360, 568], [320, 568]]) {
      if (page) await page.context().close();
      const size = { width: w, height: h }, what = w + 'x' + h;
      page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana', size });
      await openGame(page, size); await move(page, 'a2', 'a3'); await idle(page); await page.waitForFunction(() => /replied/.test(document.getElementById('coachStrip').textContent));
      await page.locator('#v3dBtn').click(); await wait3d(page); await enter(page); await page.waitForTimeout(200);
      let g = await geo(page);
      layoutOk(g, size, what);
      assert.ok(g.strip && g.rani && g.canvas && g.sq, what + ': the bubble, the picture, the canvas and the squares are on screen');
      assert.equal(overlap(g.strip, g.sq), 0, what + ': the bubble is not over a 3D square'); assert.equal(overlap(g.rani, g.sq), 0, what + ': nor Rani’s picture');
      assert.ok(g.sq.b <= g.strip.y + 0.5, what + ': the bubble is under the squares'); near(g.canvas.b, g.row.y, 1, what + ': the picture runs down to the bottom row (U6-D2)');
      const cv = g.canvas, mid = { x: g.strip.x + g.strip.w / 2, y: g.strip.y + g.strip.h / 2 };
      await page.locator('#coachStrip .bub b').click(); await page.waitForTimeout(150);
      g = await geo(page);
      assert.equal(g.strip, null); for (const k of ['x', 'y', 'w', 'h']) assert.equal(g.canvas[k], cv[k], what + ': the 3D picture does not change size when the bubble hides (' + k + ')');
      // where the bubble was is the picture's table now: with a piece picked, a tap there picks no square and plays nothing (a
      // tap on any other square would move the piece, pick another or let it go)
      const from = await page.evaluate(() => { const g = new window.Chess(); window.__coach.hist().forEach((m) => g.move(m)); const f = g.moves({ verbose: true })[0].from; window.Board3D.debug.tap(f); return f; });
      const was = await page.evaluate(() => [window.__coach.st.sel, window.__coach.hist().length]);
      assert.equal(was[0], from, what + ': a piece is picked first (' + from + ')');
      await page.mouse.click(mid.x, mid.y); await page.waitForTimeout(150);
      assert.deepEqual(await page.evaluate(() => [window.__coach.st.sel, window.__coach.hist().length]), was, what + ': a tap where the bubble was lands on no square');
      await page.locator('#fullRani').click(); g = await geo(page);
      assert.ok(g.strip, what + ': Rani’s picture brings the message back'); for (const k of ['x', 'y', 'w', 'h']) assert.equal(g.canvas[k], cv[k], what + ': nor when it shows again (' + k + ')');
    }
    return page;
  }],
  ['Fix 6: short upright windows: at 360x640 the long game message shows whole; at 360x568 it scrolls inside the bubble with a fade, and Rani’s picture stays in view', async (vp) => {
    if (vp.width !== 360) return newPage(vp, club(), {});
    const open = async (size) => {
      const page = await newPage(vp, club(), { game: GAME12, tab: 'play', size });
      await openGame(page, size); await move(page, 'a2', 'a3'); await idle(page); await page.waitForFunction(() => /replied/.test(document.getElementById('coachStrip').textContent));
      await enter(page); await page.waitForTimeout(150);
      return page;
    };
    // Round 2, fix 4a: the band above the board is decided from the window alone: a third of the free height while the bubble's
    // zone keeps 190px (360x800: as before), nothing on an upright tablet whose zone is short (768x1024)
    let page = await newPage(vp, club(), { ls: { [KFS]: 'true' }, size: { width: 768, height: 1024 } });
    await page.evaluate(() => window.__coach.startPart('rules', 'learn')); await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    let t = await geo(page);
    layoutOk(t, { width: 768, height: 1024 }, '768x1024'); near(t.board.y, t.top.b, 0.5, '768x1024: no band above the board, the bubble gets the room'); near(t.board.w, 768, 0.5, 'the board is as wide as the screen');
    assert.deepEqual([t.stripCut, t.fade], [false, false], '768x1024: the lesson step shows whole, no fade');
    const by = t.board.y; await page.locator('#navNext').click(); assert.equal((await geo(page)).board.y, by, 'the board does not move when the words change');
    await page.context().close();
    page = await newPage(vp, club(), { game: GAME12, tab: 'play' }); await openGame(page, vp); await enter(page);
    near((await geo(page)).board.y, 160, 0.5, '360x800: the band is a third of the free height, as before'); await page.context().close();
    page = await open({ width: 360, height: 640 });
    let g = await geo(page);
    layoutOk(g, { width: 360, height: 640 }, '360x640'); flatOk(g, { width: 360, height: 640 }, '360x640');
    assert.match(g.stripText, /replied/); assert.equal(g.stripCut, false, '360x640: the whole message is visible, nothing to scroll'); assert.equal(g.fade, false, 'and no fade');
    near(g.board.y, g.top.b, 0.5, 'under 700px tall the board sits right under the top line: the bubble gets all the free height');
    await page.context().close();
    page = await open({ width: 360, height: 568 });
    g = await geo(page);
    layoutOk(g, { width: 360, height: 568 }, '360x568'); flatOk(g, { width: 360, height: 568 }, '360x568');
    assert.equal(g.stripCut, true, '360x568: the message is longer than its room'); assert.equal(g.fade, true, 'a fade at the bubble’s lower edge says there is more');
    assert.ok(g.rani.y >= g.board.b - 0.5 && g.rani.b <= g.row.y + 0.5, 'Rani’s picture is in view, between the board and the buttons');
    const y = g.board.y;
    await page.evaluate(() => { const b = document.querySelector('#coachStrip .bub'); b.scrollTop = b.scrollHeight; });
    await page.waitForFunction(() => !document.getElementById('coachStrip').classList.contains('more'), null, { timeout: 3000 }); // read to the end: no fade
    await page.locator('#coachStrip .bub b').click({ force: true });
    assert.equal((await geo(page)).board.y, y, 'the board does not move when the bubble hides');
    return page;
  }],
  // ---------- fix 7: the passing line ----------
  ['Fix 7: a hidden bubble does not come back for "Checking your move", only for Rani’s next real message', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp); await move(page, 'a2', 'a3'); await idle(page); await page.waitForFunction(() => /replied/.test(document.getElementById('coachStrip').textContent));
    await enter(page);
    const words = () => page.evaluate(() => { const b = document.querySelector('#coachStrip .bub'); return !!b && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden' ? b.textContent : null; });
    const before = await words(); assert.match(before, /replied/);
    await page.locator('#coachStrip .bub b').click(); assert.equal(await words(), null, 'hidden by a tap');
    const [chk] = await Promise.all([page.waitForFunction(() => { const c = window.__coach.st; if (!c.fb || !/^Checking your move/.test(c.fb.title || '')) return false; const b = document.querySelector('#coachStrip .bub'); return { shown: !!b && b.getClientRects().length > 0 }; }, null, { polling: 'raf', timeout: 10000 }), move(page, 'a3', 'a4')]);
    assert.deepEqual(await chk.jsonValue(), { shown: false }, 'while "Checking your move" is the line, the bubble stays hidden');
    await idle(page);
    await page.waitForFunction(() => { const b = document.querySelector('#coachStrip .bub'); return !!b && b.getClientRects().length > 0; }, null, { timeout: 20000 });
    const after = await words();
    assert.ok(after && after !== before && !/^Checking your move/.test(after), 'the next real message brings it back: ' + after);
    return page;
  }],
  // ---------- fix 10: a move preview's label in the top line ----------
  ['Fix 10: a move chip’s preview label stays inside the top line: two lines at most, clear of Exit and the switch', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana' });
    await openGame(page, vp); await move(page, 'a2', 'a3'); await idle(page); await enter(page);
    await page.evaluate((h) => { const s = document.createElement('span'); s.id = 'testChip'; s.innerHTML = h; document.querySelector('#coachStrip .bub > span').appendChild(s); }, CHIP);
    await page.locator('#testChip .mvc').click(); await page.waitForFunction(() => !!window.__coach.st.pv && !document.getElementById('pvTag').hidden);
    const t = await page.evaluate(() => {
      const r = (e) => e.getBoundingClientRect(), p = document.getElementById('pvTag'), top = r(document.getElementById('fullTop')), x = r(document.getElementById('fullExit')), v = r(document.getElementById('v3dBtn')), b = r(p);
      // the lines of text that are painted: all of them, or (when the label clips itself) those inside its box
      const rg = document.createRange(); rg.selectNodeContents(p);
      const clips = getComputedStyle(p).overflowY === 'hidden', seen = [];
      for (const q of rg.getClientRects()) { if (q.width < 1 || (clips && (q.top < b.top - 0.5 || q.bottom > b.bottom + 0.5))) continue; if (!seen.some((y) => Math.abs(y[0] - q.top) < 3)) seen.push([q.top, q.bottom]); }
      return { y: b.top, b: b.bottom, x: b.left, r: b.right, top: top.top, bottom: top.bottom, exitR: x.right, v3dX: v.left, text: p.textContent, lines: seen.length, first: Math.min(...seen.map((q) => q[0])), last: Math.max(...seen.map((q) => q[1])) };
    });
    assert.ok(t.text.length > 55, 'the long label: ' + t.text);
    assert.ok(t.lines >= 1 && t.lines <= 2, 'two lines at most: ' + t.lines + ' ' + JSON.stringify(t));
    assert.ok(t.y >= t.top - 0.5 && t.b <= t.bottom + 0.5 && t.first >= t.top - 0.5 && t.last <= t.bottom + 0.5, 'the label and its text are inside the 48px top line: ' + JSON.stringify(t));
    assert.ok(t.x >= t.exitR - 0.5 && t.r <= t.v3dX + 0.5, 'over the place text only');
    await page.keyboard.press('Escape');
    assert.deepEqual(await page.evaluate(() => [!!window.__coach.st.pv, document.documentElement.dataset.fs]), [false, '1'], 'Esc ends the preview first and keeps full screen');
    return page;
  }],
  // ---------- fixes 12 and 13: the other activities, Rani's picture as a button ----------
  ['Fix 12, Fix 13: a board drill and a piece drill in full screen: the instruction in the bubble, no bottom row; Rani’s picture hides and shows it, by tap and by keyboard', async (vp) => {
    const page = await newPage(vp, club(), { ls: { [KFS]: 'true' } });
    await page.evaluate(() => window.__coach.startPart('board', 'practice')); await page.waitForFunction(() => window.__coach.st.mode === 'squares' && document.documentElement.dataset.fs === '1');
    let g = await geo(page);
    layoutOk(g, vp, 'board drill'); flatOk(g, vp, 'board drill');
    assert.deepEqual([g.row, g.btns.length], [null, 0], 'a board drill has no buttons under the board, in full screen too'); assert.deepEqual(await strays(page), []);
    assert.match(g.stripText, /^Tap [a-h][1-8]/, 'the instruction is in the bubble: ' + g.stripText);
    const pic = g.rani, bd = g.board;
    assert.deepEqual(await page.evaluate(() => { const b = document.getElementById('fullRani'); return [b.tagName, b.type, b.getAttribute('aria-controls'), !!document.getElementById('fullBub')]; }), ['BUTTON', 'button', 'fullBub', true], 'Rani’s picture is a real button for the message');
    await page.locator('#coachStrip .bub b').click(); // a tap on the words hides them
    g = await geo(page);
    assert.equal(g.strip, null, 'hidden'); assert.deepEqual([g.raniOpen, g.raniLabel], ['false', WORDS.show]); layoutOk(g, vp, 'board drill, message hidden');
    // Round 2, fix 4b: a dot in the accent colour on the picture says a message is waiting
    assert.deepEqual(await page.evaluate(() => { const d = getComputedStyle(document.getElementById('fullRani'), '::after'), x = document.createElement('i'); x.style.color = 'var(--accent)'; document.body.appendChild(x); const acc = getComputedStyle(x).color; x.remove(); return [d.display !== 'none', d.backgroundColor === acc, parseFloat(d.width) >= 8, d.animationName, d.transitionDuration]; }), [true, true, true, 'none', '0s'], 'the waiting dot: shown, accent, no motion');
    for (const k of ['x', 'y', 'w', 'h']) { near(g.rani[k], pic[k], 0.5, 'Rani’s picture stays where it is (' + k + ')'); assert.equal(g.board[k], bd[k], 'and the board (' + k + ')'); }
    await page.locator('#fullRani').click(); // a tap on the picture shows it again
    g = await geo(page);
    assert.match(g.stripText || '', /^Tap [a-h][1-8]/, 'the message is back'); assert.deepEqual([g.raniOpen, g.raniLabel], ['true', WORDS.hide]);
    await page.locator('#fullRani').focus(); await page.keyboard.press('Enter'); // the keyboard path
    g = await geo(page); assert.equal(g.strip, null, 'Enter hides it'); assert.equal(g.focus, 'fullRani'); assert.equal(g.raniOpen, 'false');
    await page.keyboard.press('Space');
    g = await geo(page); assert.ok(g.strip, 'Space shows it'); assert.equal(g.focus, 'fullRani', 'focus stays on the picture'); assert.equal(g.raniOpen, 'true');
    await leave(page);
    assert.equal(await page.evaluate(() => !!document.getElementById('fullRani') || !!document.querySelector('#coachStrip button:not(.mvc):not(.mvplay)')), false, 'outside full screen Rani’s picture is no button, as before');
    await page.evaluate((k) => localStorage.setItem(k, 'true'), KFS);
    // the piece drill
    await page.evaluate(() => window.__coach.startPart('rules', 'practice')); await page.waitForFunction(() => window.__coach.st.mode === 'reach' && document.documentElement.dataset.fs === '1');
    g = await geo(page);
    layoutOk(g, vp, 'piece drill'); flatOk(g, vp, 'piece drill'); assert.equal(g.row, null); assert.ok(g.strip && g.stripText.length > 5, 'its instruction is in the bubble: ' + g.stripText); assert.deepEqual(await strays(page), []);
    return page;
  }],
  ['Fix 12: an opening drill and an endgame drill in full screen: Hint and Flip, the instruction in the bubble; the drill’s end closes full screen for its card', async (vp) => {
    const page = await newPage(vp, club(), { ls: { [KFS]: 'true' } });
    await page.evaluate(() => window.__coach.startPart('rep', 'apply')); await page.waitForFunction(() => window.__coach.st.mode === 'book' && document.documentElement.dataset.fs === '1' && !window.__coach.st.busy);
    let g = await geo(page);
    layoutOk(g, vp, 'opening drill'); flatOk(g, vp, 'opening drill'); oneRow(g, 'opening drill'); assert.deepEqual(labels(g), ['Hint 1 of 3', 'Flip']); assert.ok(g.strip && g.stripText.length > 5, 'the instruction: ' + g.stripText); assert.deepEqual(await strays(page), []);
    // An endgame drill from Train's own list. (Not a lesson's drill: on wide screens that one opens the Train tab while its card is
    // in the Learn panel, on abb0fda too, so its card is not on screen there. Not part of FS1; reported.)
    await leave(page); await page.evaluate((k) => localStorage.setItem(k, 'true'), KFS);
    if (PH(vp)) await page.evaluate(() => window.__coach.closeAct());
    await goTab(page, 'train'); await page.locator('#drillList [data-drill]').first().click();
    await page.waitForFunction(() => window.__coach.st.mode === 'drill' && document.documentElement.dataset.fs === '1' && !window.__coach.st.busy);
    g = await geo(page);
    layoutOk(g, vp, 'endgame drill'); flatOk(g, vp, 'endgame drill'); oneRow(g, 'endgame drill'); assert.deepEqual(labels(g), ['Hint 1 of 3', 'Flip']); assert.ok(g.strip && g.stripText.length > 3, 'the instruction: ' + g.stripText);
    assert.equal(g.place, 'Endgame drill');
    // the drill ends (its move limit is reached: the limit is set to this move, then one legal move is played)
    const mv = await page.evaluate(() => { const D = window.__coach.st.dr; D.limit = D.moves + 1; const m = D.g.moves({ verbose: true }).filter((x) => !/[+#]/.test(x.san))[0]; return [m.from, m.to]; });
    await page.locator('#board .sq[data-sq="' + mv[0] + '"]').click(); await page.locator('#board .sq[data-sq="' + mv[1] + '"]').click();
    await page.waitForFunction(() => { const s = window.__coach.st.ses; return !!s && (!!s.end || s.finished); }, null, { timeout: 20000 });
    await page.waitForFunction(() => !document.documentElement.dataset.fs, null, { timeout: 5000 });
    await page.waitForFunction(() => { const c = document.getElementById('sessionCard'); return c.getClientRects().length > 0 && !!c.querySelector('.ec-title'); });
    assert.equal(await saved(page), 'true');
    return page;
  }],
  ['Fix 12: a missed puzzle has Try again beside Next (FS-D23) and Try again works; the set’s end closes full screen for its card', async (vp) => {
    const page = await newPage(vp, club(), { ls: { [KFS]: 'true' } });
    await page.evaluate(() => window.__coach.trainStart('rated')); await page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'puzzle' && c.pz && !c.pz.wait && !c.busy && document.documentElement.dataset.fs === '1'; }, null, { timeout: 20000 });
    const bad = await page.evaluate(() => { const P = window.__coach.st.pz, want = P.p.sol[P.step].slice(0, 4), m = P.g.moves({ verbose: true }).filter((x) => x.from + x.to !== want)[0]; return { id: P.p.id, mv: [m.from, m.to] }; });
    await page.locator('#board .sq[data-sq="' + bad.mv[0] + '"]').click(); await page.locator('#board .sq[data-sq="' + bad.mv[1] + '"]').click();
    await page.waitForFunction(() => { const s = window.__coach.st.ses; return s.canNext && s.canRetry; }, null, { timeout: 20000 });
    let g = await geo(page);
    assert.match(labels(g)[0], /^Hint/); assert.deepEqual(labels(g).slice(1), ['Flip', 'Try again', 'Next ›'], 'the missed puzzle’s row: ' + labels(g));
    oneRow(g, 'missed puzzle'); layoutOk(g, vp, 'missed puzzle');
    await page.locator('#fullRetry').click();
    await page.waitForFunction(() => { const c = window.__coach.st; return !c.ses.canNext && c.pz && !c.pz.done; });
    g = await geo(page);
    assert.equal(await page.evaluate(() => window.__coach.st.pz.p.id), bad.id, 'Try again deals the same puzzle'); assert.equal(g.fs, '1'); assert.ok(!labels(g).includes('Try again') && !labels(g).includes('Next ›'));
    assert.notEqual(g.focus, 'BODY', 'focus is not dropped');
    // a set that ends: the daily puzzle is a set of one
    await leave(page); await page.evaluate((k) => localStorage.setItem(k, 'true'), KFS);
    if (PH(vp)) { await page.evaluate(() => window.__coach.closeAct()); }
    await goTab(page, 'coach'); await page.locator('#dailyCard [data-act="daily"]').click();
    await page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'puzzle' && c.ses && c.ses.count === 1 && document.documentElement.dataset.fs === '1'; }, null, { timeout: 20000 });
    await solvePuzzle(page); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    await page.locator('#fullNext').click();
    await page.waitForFunction(() => !document.documentElement.dataset.fs && window.__coach.st.ses && window.__coach.st.ses.finished, null, { timeout: 8000 });
    await page.waitForFunction(() => { const c = document.getElementById('sessionCard'); return c.getClientRects().length > 0 && !!c.querySelector('.ec-title'); });
    assert.equal(await saved(page), 'true', 'a set’s end closes full screen without changing the saved choice');
    return page;
  }],
  ['Fix 12: a touch screen (pointer coarse): the button, the full screen layout and the one-row buttons', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', touch: true });
    assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), true);
    await openGame(page, vp); await move(page, 'a2', 'a3'); await idle(page);
    let g = await geo(page);
    assert.ok(g.fullBtn.w >= 44 && g.fullBtn.h >= 44 && g.fullBtn.r <= g.vw + 0.5 && g.sw <= g.vw, 'the button on a touch screen: ' + JSON.stringify(g.fullBtn));
    await page.locator('#fullBtn').tap(); await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    g = await geo(page);
    layoutOk(g, vp, 'touch'); flatOk(g, vp, 'touch'); oneRow(g, 'touch'); assert.deepEqual(await strays(page), []);
    assert.ok(g.v3d.h >= 44, 'the switch is 44px on a touch screen');
    await page.locator('#coachStrip .bub b').tap(); assert.equal((await geo(page)).strip, null, 'a tap hides the bubble');
    await page.locator('#fullRani').tap(); assert.ok((await geo(page)).strip, 'a tap on Rani’s picture shows it');
    await page.locator('#fullExit').tap(); await page.waitForFunction(() => !document.documentElement.dataset.fs);
    return page;
  }],
  ['Fix 12: turning the phone in full screen (412x915 to 915x412 and back) keeps full screen and lays it out for the new shape', async (vp) => {
    if (vp.width !== 412) return newPage(vp, club(), {});
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp); await move(page, 'a2', 'a3'); await idle(page); await enter(page);
    const side = { width: 915, height: 412 };
    await page.setViewportSize(side); await page.waitForTimeout(250);
    let g = await geo(page); layoutOk(g, side, 'sideways'); flatOk(g, side, 'sideways'); assert.deepEqual(await strays(page), []);
    await page.setViewportSize(vp); await page.waitForTimeout(250);
    g = await geo(page); layoutOk(g, vp, 'upright again'); flatOk(g, vp, 'upright again'); oneRow(g, 'upright again');
    assert.equal(await hist(page).then((h) => h.length), 24, 'the game is as it was');
    return page;
  }],
  ['Fix 12: with the choice saved the app itself does not open in full screen, after a restart either (wide: the board is on screen, normal)', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', ls: { [KFS]: 'true' } });
    for (const when of ['at the start', 'after a restart']) {
      if (when === 'after a restart') { await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); }
      await idle(page); await page.waitForTimeout(200);
      assert.equal(await fsOn(page), null, when + ': not in full screen');
      if (!PH(vp)) { const g = await geo(page); assert.ok(g.fullBtn && g.board, when + ': wide, the normal board with its Full screen button'); assert.equal(await page.locator('.side .tabs').isVisible(), true); }
    }
    assert.equal(await saved(page), 'true', 'the saved choice is untouched');
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
