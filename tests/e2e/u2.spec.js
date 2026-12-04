// E2E for slice U2: the next step is always visible on phones (docs/specs/next-step.product.md, U2-D1 to U2-D8; scenarios 1
// to 8; acceptance criteria 1 to 8). Cases are named by criterion ("C1" is acceptance criterion 1, "S1" scenario 1).
// The friend game's bar (criterion 7) needs the friend harness: u2f.spec.js. Full screen itself is fs1.spec.js, which must
// stay green (U2-D8).
// Built on the helpers of g2.spec.js. Positions are measured in the viewport (bounding boxes), not read from class names.
// Phone sizes run with a touch pointer (taps, 44px targets); "C8" also opens a mouse page for FS1's pinned numbers.
// Run: FS_VP=360 node tests/e2e/u2.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// FS_VP (or U2_VP): 360 | 412 | 1280 | 915 (915 is a phone held sideways, 915x412). FS_ONLY (or U2_ONLY)=<regex> runs
// matching cases. G2_WWW=<dir> runs against another build (red runs).
const assert = require('assert/strict');
const G = require('./g2.spec.js');
const { newPage, st, idle, goTab, solvePuzzle, club, game, PH, GAME12 } = G;

const VP = process.env.U2_VP || process.env.FS_VP || '';
const VIEWPORTS = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }, { width: 915, height: 412 }].filter((v) => !VP || String(v.width) === VP);
const ONLY = process.env.U2_ONLY || process.env.FS_ONLY ? new RegExp(process.env.U2_ONLY || process.env.FS_ONLY) : null;
// The spec's "New wording", letter for letter (all of it).
const WORDS = { lessonDone: 'Lesson finished' };
const SIDE = (vp) => vp.height < 500; // a phone held sideways: the board is pinned beside its column (G-D32)
// The normal board screen with a mouse (a Club player, GAME12), as fs1.spec.js pins it: [left, top, width, height] and the row's top
const BEFORE = { 360: { board: [0, 108, 360, 360], ctl: 516 }, 412: { board: [0, 108, 412, 412], ctl: 568 }, 1280: { board: [148, 195.5, 578, 578], ctl: 825.5 }, 915: { board: [24, 57, 347, 347], ctl: 154 } };
// about 190 characters: four lines or more in the bubble of a 360 wide phone
const LONG = 'Improve your worst piece: which one is doing the least? Find it a better square, then look at what your opponent wants. Check every capture and every check before you let go of the piece.';
const VERY_LONG = LONG + ' ' + LONG + ' ' + LONG;
// A move chip as the app draws it (mvc() in app.js): a control inside Rani's sentence
const CHIP = '<button type="button" class="mvc" data-from="g1" data-to="f3" data-p="n" data-c="w" data-san="Nf3" data-lab="White knight to f3" data-fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" title="Nf3: White knight to f3. Tap to see it on the board." aria-label="White knight to f3 (Nf3)"><span class="mvi"></span><span class="mvt">f3</span></button>';

// A page for this viewport: phones get a touch pointer
const open = async (vp, p, o) => { const page = await newPage(vp, p, Object.assign({ touch: PH(vp) }, o || {})); page.touch = PH(vp) && !(o && o.touch === false); return page; };
// A real tap (touch) or click (mouse). U2-D13: after a tap that changes the rows (Safe, Blunder, Next, Try again, a lesson's
// Finish) the rows ignore taps for about 0.6 s, so the next tap comes after that, as a person's would.
const hit = async (page, sel) => { await (page.touch ? page.locator(sel).first().tap() : page.locator(sel).first().click()); if (page.touch && /#(qSafe|qBlunder|fullNext|fullRetry|navNext)\b/.test(sel)) await page.waitForTimeout(650); };
const sq = (page, s) => page.locator('#board .sq[data-sq="' + s + '"]').click();
// Everything measured in one synchronous step. A box is null when the element is not on screen.
const geo = (page) => page.evaluate(() => {
  const $ = (s) => document.querySelector(s), de = document.documentElement;
  const on = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const r = (s) => { const e = typeof s === 'string' ? $(s) : s; if (!on(e)) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
  const tx = (e) => e.textContent.replace(/\s+/g, ' ').trim();
  const ROWS = ['#playControls', '#friendBar', '#navControls', '#quizControls'], rows = ROWS.filter((s) => on($(s)));
  const probe = document.createElement('button'); probe.className = 'btn primary'; probe.style.position = 'absolute'; document.body.appendChild(probe); const green = getComputedStyle(probe).backgroundColor; probe.remove();
  // the row's parts: its buttons, and the place text of a review or a lesson
  const kids = [].concat(...rows.map((s) => [...$(s).querySelectorAll('button, .navpos')])).filter(on).map((b) => Object.assign(r(b), { t: tx(b), id: b.id, btn: b.tagName === 'BUTTON', off: !!b.disabled, primary: b.classList.contains('primary'), green: getComputedStyle(b).backgroundColor === green, cut: b.scrollWidth > b.clientWidth + 1, tw: (() => { const rg = document.createRange(); rg.selectNodeContents(b); return rg.getBoundingClientRect().width; })() }));
  const nav = $('.tabs'), navFixed = on(nav) && getComputedStyle(nav).position === 'fixed', bar = $('#actBar'), strip = $('#coachStrip'), sp = $('#coachStrip .bub span'), a = document.activeElement;
  // every button on screen that is a Next, a Try again, or a lesson's Prev (Back) outside the rows under the board
  const others = [...document.querySelectorAll('button')].filter((b) => on(b) && !b.closest(ROWS.join(',')) && (/^(next|retry)$/.test(b.dataset.act || '') || b.dataset.lnav != null)).map((b) => tx(b));
  const lh = sp && on(sp) ? parseFloat(getComputedStyle(sp).lineHeight) : 0;
  return { fs: de.dataset.fs || null, scr: de.dataset.scr || null, vw: innerWidth, vh: innerHeight, sw: de.scrollWidth, sh: de.scrollHeight, sy: scrollY,
    top: on(bar) ? bar.getBoundingClientRect().bottom : 0, low: navFixed ? nav.getBoundingClientRect().top : innerHeight, tabs: on(nav),
    bar: on(bar) ? { name: $('#actName').textContent, place: $('#actPlace').textContent, label: $('#actText').getAttribute('aria-label') } : null,
    board: r('#board'), you: r('.boardcol > .pbot'), rows, row: rows.length ? r(rows[0]) : null, kids, btns: kids.filter((k) => k.btn), others,
    strip: r('#coachStrip .bub'), zone: r(strip), stripText: on($('#coachStrip .bub')) ? tx($('#coachStrip .bub')) : null,
    stripCut: sp && on(sp) ? sp.scrollHeight > sp.clientHeight + 1 : null, stripLines: lh ? Math.round(sp.getBoundingClientRect().height / lh) : 0, clamp: sp && on(sp) ? getComputedStyle(sp).webkitLineClamp : null,
    // reading order: the bubble comes after every button row in the page (true), as it does on screen
    after: ROWS.map((s) => !!($(s).compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_FOLLOWING)),
    lessonCard: on($('#unitView .lessoncard')), sesCard: on($('#sessionCard')), pname: r('#pieceLine'), gameEnd: r('#gameEnd'),
    focus: a ? a.id || a.className || a.tagName : null, mode: window.__coach.st.mode };
});
const labels = (g) => g.btns.map((b) => b.t);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= (tol == null ? 1 : tol), msg + ': ' + a + ' vs ' + b);
// "On screen": under the Close bar and above the bottom of the screen (or the tab bar when it shows), with the page as it is
const seen = (b, g, msg) => assert.ok(!!b && b.x >= -0.5 && b.r <= g.vw + 0.5 && b.y >= g.top - 0.5 && b.b <= g.low + 0.5, msg + ' is on screen: ' + JSON.stringify(b) + ' in ' + JSON.stringify([g.top, g.low, g.vw]));
// One row: every part on the same line, none over another, none cut, all inside the screen
function oneRow(g, what, touch) {
  const k = g.kids; assert.ok(k.length > 0, what + ': the row has buttons');
  const mid = k.map((b) => b.y + b.h / 2);
  assert.ok(Math.max(...mid) - Math.min(...mid) <= 2, what + ': one row: ' + JSON.stringify(k.map((b) => [b.t, Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)])));
  const s = k.slice().sort((a, b) => a.x - b.x);
  for (let i = 1; i < s.length; i++) assert.ok(s[i].x >= s[i - 1].r - 0.5, what + ': ' + s[i].t + ' does not lie over ' + s[i - 1].t);
  for (const b of k) { assert.ok(b.x >= -0.5 && b.r <= g.vw + 0.5, what + ': ' + b.t + ' is inside the screen: ' + b.x + ' to ' + b.r); assert.equal(b.cut, false, what + ': ' + b.t + ' is not cut'); if (b.btn) assert.ok(b.w - b.tw >= 10, what + ': ' + b.t + ' keeps room around its words: ' + b.w + ' for ' + b.tw); if (touch && b.btn) assert.ok(b.h >= 44, what + ': ' + b.t + ' is at least 44px high: ' + b.h); }
  assert.ok(g.row.h <= 64, what + ': the row is one line high: ' + g.row.h);
}
// The bubble: under the button row (beside nothing, over nothing), and whole
function bubbleOk(g, what) {
  assert.ok(g.strip, what + ': Rani’s bubble is there');
  assert.ok(g.strip.y >= g.row.b - 0.5, what + ': the bubble is under the button row: ' + g.strip.y + ' vs ' + g.row.b);
  assert.equal(g.stripCut, false, what + ': the whole message shows (not cut)');
  assert.ok(g.clamp === 'none' || g.clamp === '' || g.clamp == null, what + ': no line clamp: ' + g.clamp);
  assert.deepEqual(g.after, [true, true, true, true], what + ': in the page the bubble comes after every button row (reading and Tab order)');
}
const settle = async (page) => { let y = -1; for (let i = 0; i < 40; i++) { const n = await page.evaluate(() => window.scrollY); if (n === y) return n; y = n; await page.waitForTimeout(150); } return y; };
// An end card as the player meets it: its main button, its title, what was read out
const card = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s), on = (e) => !!e && e.getClientRects().length > 0; if (!on(el)) return null;
  const nav = document.querySelector('.tabs'), fixed = on(nav) && getComputedStyle(nav).position === 'fixed', bar = document.getElementById('actBar');
  const m = el.querySelector('.ec-main'), h = el.querySelector('.ec-title'), mb = m.getBoundingClientRect(), hb = h.getBoundingClientRect();
  return { main: { t: m.textContent.trim(), x: mb.left, y: mb.top, r: mb.right, b: mb.bottom }, title: h.textContent, titleY: hb.top, low: fixed ? nav.getBoundingClientRect().top : innerHeight, top: on(bar) ? bar.getBoundingClientRect().bottom : 0,
    vw: innerWidth, focus: document.activeElement === h, sy: scrollY, said: (window.__said || []).slice(), reveals: window.__coach.reveals() };
}, sel);
// What the screen reader is told through the end cards' live region, from now on
const listen = (page) => page.evaluate(() => { window.__said = []; const e = document.getElementById('endLive'); new MutationObserver(() => { if (e.textContent) window.__said.push(e.textContent); }).observe(e, { childList: true, characterData: true, subtree: true }); });
function cardSeen(c, what) {
  assert.ok(c, what + ': the end card is on screen');
  assert.ok(c.main.x >= -0.5 && c.main.r <= c.vw + 0.5 && c.main.y >= c.top - 0.5 && c.main.b <= c.low + 0.5, what + ': its main button "' + c.main.t + '" is inside the screen: ' + JSON.stringify(c.main) + ' in ' + JSON.stringify([c.top, c.low]));
  assert.equal(c.said.length, 1, what + ': it is read out once: ' + JSON.stringify(c.said));
  assert.ok(c.said[0].includes(c.title), what + ': with its title: ' + c.said[0]);
}
// Whichever Next is on screen (the row's, or on wide screens the card's)
const tapNext = (page) => hit(page, '#fullNext:visible, #sessionCard [data-act="next"]:visible');
const startSet = async (page, vp, kind) => { await goTab(page, 'train'); await hit(page, '#panel-train [data-train="' + kind + '"]:visible'); };
const puzzleReady = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'puzzle' && c.pz && !c.pz.wait && !c.pz.done && !c.busy; }, null, { timeout: 20000 });
async function missPuzzle(page) {
  const bad = await page.evaluate(() => { const P = window.__coach.st.pz, want = P.p.sol[P.step].slice(0, 4), m = P.g.moves({ verbose: true }).filter((x) => x.from + x.to !== want)[0]; return { id: P.p.id, mv: [m.from, m.to] }; });
  await sq(page, bad.mv[0]); await sq(page, bad.mv[1]);
  await page.waitForFunction(() => { const s = window.__coach.st.ses; return s.canNext && s.canRetry; }, null, { timeout: 20000 });
  return bad.id;
}
// An opening line, played from the book
async function playLine(page) {
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(() => { const B = window.__coach.st.bk; if (!B) return null; if (B.done) return { done: true }; if (B.wait || B.g.turn() !== B.side) return { wait: true }; const m = B.g.moves({ verbose: true }).find((x) => x.san === B.line.moves[B.ply]); return { mv: [m.from, m.to], ply: B.ply }; });
    if (!s) throw new Error('no opening line on the board');
    if (s.done) return;
    if (s.wait) { await page.waitForTimeout(120); continue; }
    await sq(page, s.mv[0]); await sq(page, s.mv[1]);
    await page.waitForFunction((p) => { const B = window.__coach.st.bk; return B.done || B.ply > p; }, s.ply, { timeout: 10000 });
  }
  throw new Error('the opening line never ended');
}
const openGame = async (page, vp) => { if (PH(vp)) { await goTab(page, 'play'); await hit(page, '#resumePlay .rs-go, #newBtn'); } await idle(page); };
// The state is changed by hand, then drawn by the app's own render (Flip twice: the board ends as it was)
const redraw = async (page) => { await page.locator('#flipBtn').click(); await page.locator('#flipBtn').click(); };
const startLesson = async (page) => { await page.evaluate(() => window.__coach.startPart('rules', 'learn')); await page.waitForFunction(() => window.__coach.st.mode === 'lesson'); };
const lessonFacts = (page) => page.evaluate(() => { const L = window.__coach.st.ls, d = document.createElement('div'); d.innerHTML = L.unit.lesson[L.i].text; return { i: L.i, n: L.unit.lesson.length, title: L.unit.title, text: d.textContent.replace(/\s+/g, ' ').trim() }; });

// ---------- fix round 1 helpers ----------
const HOLD = 650; // U2-D13: after a tap that changes the rows they ignore taps for about 0.6 s; a person's next tap comes later
const SHOTS = process.env.U2_SHOTS || '';
const shotU = async (page, name, sfx) => { if (!SHOTS) return; await page.waitForTimeout(250); await page.screenshot({ path: require('path').join(SHOTS, name + (sfx || '_fix1') + '.png') }); };
const quizReady = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'quiz' && c.qz && !c.qz.answered && !c.busy; }, null, { timeout: 20000 });
// The middle of the first visible match, in the viewport
const center = (page, sel) => page.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel);
// One real tap (touch), on the middle of the element
const tap1 = async (page, sel) => { const c = await center(page, sel); assert.ok(c, sel + ' is on screen'); await page.touchscreen.tap(c[0], c[1]); };
// A double tap with a real finger: two taps on the same spot, gap ms apart; then the app settles
const dtap = async (page, sel, gap) => { const c = await center(page, sel); assert.ok(c, sel + ' is on screen'); await page.touchscreen.tap(c[0], c[1]); await page.waitForTimeout(gap); await page.touchscreen.tap(c[0], c[1]); await page.waitForTimeout(900); return c; };
// The set's and the board's state. top: the square at the board's top left; up: the one it shows unflipped, from the side of
// the player who solves (a8 for White, h1 for Black)
const facts = (page) => page.evaluate(() => {
  const c = window.__coach.st, s = c.ses, d = window.__coach.getProf().days, k = Object.keys(d).pop(), top = document.querySelector('#board .sq');
  const side = c.mode === 'puzzle' && c.pz ? c.pz.side : c.mode === 'book' && c.bk ? c.bk.side : c.mode === 'quiz' && c.qz ? c.qz.side : c.user;
  return { i: s ? s.i : null, right: s ? s.right : null, wrong: s ? s.wrong : null, puz: d[k] ? d[k].puz : 0, answered: c.qz ? c.qz.answered : null, flipped: c.flipped, canNext: !!(s && s.canNext), title: s && s.msg ? s.msg.title : null, id: c.pz ? c.pz.p.id : null,
    top: top ? top.dataset.sq : null, up: side === 'b' ? 'h1' : 'a8' };
});
// The arrow at the screen's bottom edge (U2-D11)
const cue = (page) => page.evaluate(() => {
  const e = document.getElementById('stripCue'), on = !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  if (!on) return { on: false };
  const b = e.getBoundingClientRect(), board = document.getElementById('board').getBoundingClientRect();
  const hits = [...document.querySelectorAll('.boardcol button, .boardcol .sq')].filter((x) => x !== e && !x.closest('#coachStrip') && x.getClientRects().length).map((x) => [x, x.getBoundingClientRect()]).filter(([, r]) => r.width && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top).map(([x]) => x.id || x.dataset.sq || x.textContent.trim());
  const cs = getComputedStyle(e), strip = document.getElementById('coachStrip'), avEl = [...strip.children].find((x) => !x.classList.contains('bub')), av = avEl ? avEl.getBoundingClientRect() : null;
  // the words it lies over: every line box of text in the bubble that meets it (fix round 2: it never hides her words)
  const words = []; const tw = document.createTreeWalker(strip.querySelector('.bub') || strip, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) words.push(n.textContent.trim().slice(0, 20)); }
  return { words, av: av ? { x: av.left, r: av.right } : null, on, x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom, tag: e.tagName, label: e.getAttribute('aria-label'), tabindex: e.tabIndex, svg: !!e.querySelector('svg'), hits, fixed: cs.position === 'fixed', anim: cs.animationName, boardHit: board.left < b.right && board.right > b.left && board.top < b.bottom && board.bottom > b.top };
});
function cueOk(c, g, what) {
  assert.equal(c.on, true, what + ': the arrow shows');
  assert.equal(c.tag, 'BUTTON', what + ': it is a real button'); assert.ok(c.tabindex >= 0, what + ': reachable by keyboard'); assert.equal(c.label, 'Show message', what + ': its spoken label (FS1’s words)'); assert.equal(c.svg, true);
  assert.equal(c.fixed, true); assert.ok(c.anim === 'none' || !c.anim, what + ': no animation');
  assert.ok(c.av && c.x >= c.av.x - 1 && c.r <= c.av.r + 1, what + ': over Rani’s picture column, beside her words: ' + JSON.stringify([c.x, c.r, c.av]));
  assert.deepEqual(c.words, [], what + ': it hides none of her words');
  near(c.b, g.low, 1, what + ': at the bottom edge of the screen');
  assert.ok(c.w >= 44, what + ': at least 44px wide: ' + c.w); assert.ok(c.h >= 36, what + ': a real tap size, 36px at the least: ' + c.h);
  assert.deepEqual(c.hits, [], what + ': it covers no square and no button: ' + JSON.stringify(c)); assert.equal(c.boardHit, false, what + ': nor the board');
}
// Android's large text, emulated: every font size on the page 1.3 times as large (fix round 2). Measured first, then set.
// The board's pieces are drawings sized to their squares (cqw), not text, so the board is left as it is.
const big = (page) => page.evaluate(() => { const all = [document.documentElement, ...document.querySelectorAll('body *')].filter((e) => !e.closest('#board')), fz = all.map((e) => parseFloat(getComputedStyle(e).fontSize)); all.forEach((e, i) => { if (fz[i]) e.style.fontSize = (fz[i] * 1.3) + 'px'; }); });
// What Rani's bubble shows as HTML: its bold words and every element in her words
const bold = (page) => page.evaluate(() => { const s = document.querySelector('#coachStrip .bub > span'); return { bs: [...s.querySelectorAll('b')].map((b) => b.textContent), tags: [...s.querySelectorAll('*')].map((e) => e.tagName), text: s.textContent }; });

const cases = [
  // ---------- criteria 1 and 2 (U2-D1, U2-D2), scenarios 1, 2 and 8 ----------
  ['C1, C2, S1: a solved puzzle: Next is in the row under the board, on screen without scrolling, and works; the card has no Next of its own (wide: the card keeps it)', async (vp) => {
    const page = await open(vp, club(), {});
    await startSet(page, vp, 'rated'); await puzzleReady(page);
    let g = await geo(page);
    assert.ok(!labels(g).includes('Next ›') && g.others.length === 0, 'no Next before the puzzle is answered: ' + labels(g) + ' ' + g.others);
    await solvePuzzle(page); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    g = await geo(page);
    if (!PH(vp)) { // S8: a wide screen is as it was: the card beside the board keeps its own Next, the row has none
      assert.deepEqual(g.others, ['Next ›'], 'wide: the card has its own Next'); assert.ok(!labels(g).includes('Next ›'), 'wide: no Next in the row under the board: ' + labels(g));
      await hit(page, '#sessionCard [data-act="next"]'); await page.waitForFunction(() => window.__coach.st.ses.i === 1);
      return page;
    }
    assert.equal(g.sy, 0, 'the page is not scrolled');
    assert.match(labels(g)[0], /^Hint/); assert.deepEqual(labels(g).slice(1), ['Flip', 'Next ›'], 'the row, as in full screen: ' + labels(g));
    const nx = g.btns.find((b) => b.id === 'fullNext');
    seen(nx, g, 'Next'); assert.equal(nx.green, true, 'Next is the green button'); assert.equal(g.btns.filter((b) => b.green).length, 1, 'and the only green one in the row');
    if (!SIDE(vp)) assert.ok(nx.y >= g.board.b - 0.5, 'under the board');
    oneRow(g, 'puzzle solved', true);
    assert.deepEqual(g.others, [], 'C2: the card has no Next or Try again of its own');
    assert.equal(g.sesCard, true, 'the set’s card is still there, further down');
    await hit(page, '#fullNext');
    await page.waitForFunction(() => { const c = window.__coach.st; return c.ses && c.ses.i === 1 && c.pz && !c.pz.done; }, null, { timeout: 20000 });
    g = await geo(page);
    assert.ok(!labels(g).includes('Next ›') && g.others.length === 0, 'Next is gone until this one is answered');
    assert.equal(g.bar.place, 'Puzzle 2 of 10', 'Next opened the next puzzle');
    return page;
  }],
  ['C1, S1: the daily puzzle solved at phone size: Next is in the row, on screen, with no Try again (one try a day)', async (vp) => {
    const page = await open(vp, club(), {});
    if (PH(vp)) await goTab(page, 'coach');
    await hit(page, '#dailyCard [data-act="daily"]');
    await puzzleReady(page); await solvePuzzle(page); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    const g = await geo(page);
    if (!PH(vp)) { assert.deepEqual(g.others, ['Next ›']); return page; }
    seen(g.btns.find((b) => b.id === 'fullNext'), g, 'Next'); assert.equal(g.sy, 0);
    assert.ok(!labels(g).includes('Try again'), 'no Try again: ' + labels(g)); assert.deepEqual(g.others, []);
    oneRow(g, 'daily puzzle solved', true);
    return page;
  }],
  ['C1, C2, S2: a missed puzzle: Try again and Next are in the row, both on screen; Try again deals the same puzzle; the card has neither', async (vp) => {
    const page = await open(vp, club(), {});
    await startSet(page, vp, 'rated'); await puzzleReady(page);
    const id = await missPuzzle(page);
    let g = await geo(page);
    if (!PH(vp)) { assert.deepEqual(g.others.slice().sort(), ['Next ›', 'Try again'], 'wide: the card keeps both'); assert.ok(!labels(g).includes('Next ›') && !labels(g).includes('Try again')); return page; }
    assert.equal(g.sy, 0, 'the page is not scrolled');
    assert.match(labels(g)[0], /^Hint/); assert.deepEqual(labels(g).slice(1), ['Flip', 'Try again', 'Next ›'], 'the row, as in full screen (FS-D23): ' + labels(g));
    seen(g.btns.find((b) => b.id === 'fullRetry'), g, 'Try again'); seen(g.btns.find((b) => b.id === 'fullNext'), g, 'Next');
    oneRow(g, 'puzzle missed', true);
    assert.deepEqual(g.others, [], 'C2: the card has no Next or Try again of its own');
    bubbleOk(g, 'puzzle missed');
    await hit(page, '#fullRetry');
    await page.waitForFunction(() => { const c = window.__coach.st; return !c.ses.canNext && c.pz && !c.pz.done; });
    assert.equal(await page.evaluate(() => window.__coach.st.pz.p.id), id, 'Try again deals the same puzzle');
    g = await geo(page); assert.ok(!labels(g).includes('Try again') && !labels(g).includes('Next ›'), 'both are gone again: ' + labels(g));
    return page;
  }],
  ['C1, C2: a quiz answer and an opening line: Next is in the row, on screen, and works', async (vp) => {
    const page = await open(vp, club(), {});
    await startSet(page, vp, 'safety'); await page.waitForFunction(() => window.__coach.st.mode === 'quiz' && !window.__coach.st.busy);
    let g = await geo(page);
    assert.deepEqual(labels(g), ['Safe', 'Blunder']); if (PH(vp)) oneRow(g, 'quiz', true);
    await hit(page, '#qSafe'); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    g = await geo(page);
    if (PH(vp)) {
      assert.deepEqual(labels(g), ['Next ›'], 'after the answer the row is Next'); seen(g.btns[0], g, 'Next'); assert.equal(g.sy, 0); assert.equal(g.btns[0].green, true);
      assert.deepEqual(g.others, [], 'C2: the card has no Next'); oneRow(g, 'quiz answered', true); bubbleOk(g, 'quiz answered');
    } else { assert.deepEqual(g.others, ['Next ›'], 'wide: the card keeps its Next'); assert.deepEqual(labels(g), []); }
    await tapNext(page); await page.waitForFunction(() => window.__coach.st.ses.i === 1 && !window.__coach.st.ses.canNext);
    assert.deepEqual(labels(await geo(page)), ['Safe', 'Blunder'], 'Next opened the next question');
    // an opening line (the repertoire lesson's drill)
    await page.evaluate(() => window.__coach.startPart('rep', 'apply')); await page.waitForFunction(() => window.__coach.st.mode === 'book' && !window.__coach.st.busy);
    await playLine(page); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    g = await geo(page);
    if (PH(vp)) {
      assert.match(labels(g)[0], /^Hint/); assert.deepEqual(labels(g).slice(1), ['Flip', 'Next ›'], 'an opening line’s row: ' + labels(g));
      seen(g.btns.find((b) => b.id === 'fullNext'), g, 'Next'); assert.equal(g.sy, 0); assert.deepEqual(g.others, []); oneRow(g, 'opening line', true);
    } else assert.deepEqual(g.others, ['Next ›']);
    await tapNext(page); await page.waitForFunction(() => window.__coach.st.ses.i === 1 && !window.__coach.st.ses.canNext);
    return page;
  }],

  // ---------- criterion 3 (U2-D4), scenario 3 ----------
  ['C3, S3: a lesson on a phone: one row "Prev, 3 / N, Next" with Next in green, the whole step in the bubble, no lesson card; arrow keys work; "Finish" on the last step (wide: the lesson card stays)', async (vp) => {
    const page = await open(vp, club(), {});
    await startLesson(page);
    await hit(page, '#navNext'); await hit(page, '#navNext');
    let g = await geo(page), L = await lessonFacts(page);
    assert.equal(L.i, 2, 'step 3');
    if (!PH(vp)) { // wide: the lesson card beside the board keeps its own Back and Next; the row is as it was
      assert.equal(g.lessonCard, true, 'wide: the lesson card shows'); assert.deepEqual(g.others, ['‹ Back', 'Next ›'], 'wide: with its own Back and Next');
      assert.deepEqual(g.kids.map((k) => k.t), ['‹ Prev', '3 / ' + L.n, 'Next ›']); assert.equal(g.btns.some((b) => b.green), false, 'wide: the row’s Next is a plain button, as before');
      return page;
    }
    assert.deepEqual(g.kids.map((k) => k.t), ['‹ Prev', '3 / ' + L.n, 'Next ›'], 'one row: Prev, 3 / N, Next');
    oneRow(g, 'lesson', true);
    const nx = g.btns.find((b) => b.id === 'navNext'), pv = g.btns.find((b) => b.id === 'navPrev');
    assert.equal(nx.green, true, 'Next is the green button'); assert.equal(pv.green, false, 'Prev is not');
    seen(nx, g, 'Next'); assert.equal(g.sy, 0, 'without scrolling');
    assert.deepEqual(g.others, [], 'exactly one Prev and one Next: no second Back or Next');
    assert.equal(g.lessonCard, false, 'the lower lesson card is not shown');
    bubbleOk(g, 'lesson');
    assert.ok(g.stripText.replace(/\s+/g, '').includes(L.text.replace(/\s+/g, '')), 'the step’s whole text is in Rani’s bubble: ' + g.stripText + ' / ' + L.text);
    // the text is on screen once
    assert.equal(await page.evaluate((t) => [...document.querySelectorAll('.ltext')].filter((e) => e.getClientRects().length > 0).length, L.text), 0, 'the step’s text is not shown a second time');
    // arrow keys
    await page.keyboard.press('ArrowRight'); assert.equal(await page.evaluate(() => window.__coach.st.ls.i), 3, 'the right arrow key goes on');
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); assert.equal(await page.evaluate(() => window.__coach.st.ls.i), 1, 'the left arrow key goes back');
    g = await geo(page); assert.equal(g.kids[1].t, '2 / ' + L.n); bubbleOk(g, 'lesson step 2');
    // Prev works, and is off on the first step
    await hit(page, '#navPrev'); g = await geo(page); assert.equal(g.kids[1].t, '1 / ' + L.n); assert.equal(g.btns[0].off, true, 'Prev is off on the first step');
    // the last step reads Finish
    for (let i = 0; i < L.n - 1; i++) await hit(page, '#navNext');
    g = await geo(page);
    assert.deepEqual(g.kids.map((k) => k.t), ['‹ Prev', L.n + ' / ' + L.n, 'Finish ✓'], 'the last step: Next reads Finish'); assert.equal(g.btns[1].green, true); oneRow(g, 'last step', true);
    assert.equal(g.bar.place, 'Lesson · step ' + L.n + ' of ' + L.n);
    return page;
  }],

  // ---------- criterion 4 (U2-D5, U2-D6), scenario 4 ----------
  ['C4, S4: "Finish" on the last step: the end card’s main button is inside the screen, its title has the focus, it is read once; the bar keeps the lesson’s name with "Lesson finished" until the player moves on', async (vp) => {
    const page = await open(vp, club(), {});
    await startLesson(page);
    const L = await lessonFacts(page), during = PH(vp) ? (await geo(page)).bar : null;
    for (let i = 0; i < L.n - 1; i++) await hit(page, '#navNext');
    await listen(page);
    const n0 = await page.evaluate(() => window.__coach.reveals());
    await hit(page, '#navNext'); // Finish
    await page.waitForFunction(() => { const e = document.getElementById('learnEnd'); return !e.hidden && e.getClientRects().length > 0; });
    await page.waitForTimeout(200); await settle(page);
    const c = await card(page, '#learnEnd'), g = await geo(page);
    assert.equal(c.title, L.title); assert.equal(c.main.t, 'Start practice');
    if (!PH(vp)) { // wide: the card beside the board, read once and focused as before; no scroll of its own
      assert.equal(c.said.length, 1); assert.equal(c.focus, true); assert.equal(c.reveals, n0, 'wide: the page is not scrolled for it'); assert.equal(c.sy, 0);
      return page;
    }
    cardSeen(c, 'the Learn end card');
    assert.equal(c.focus, true, 'its title has the focus');
    assert.equal(c.reveals, n0 + 1, 'it is brought into view once');
    assert.equal(during.name, L.title, 'during the lesson the bar shows the lesson’s name');
    assert.deepEqual([g.bar.name, g.bar.place], [L.title, WORDS.lessonDone], 'U2-D6: the bar keeps the lesson’s name, with "Lesson finished"');
    assert.equal(g.bar.label, L.title + ', ' + WORDS.lessonDone, 'and reads so');
    assert.equal(g.tabs, true, 'the tabs are back under an end card, as before');
    // the player moves on: "Start practice" starts the practice, and the bar is the practice's
    await hit(page, '#learnEnd .ec-main');
    await page.waitForFunction(() => !!window.__coach.st.ses);
    const b = (await geo(page)).bar;
    assert.notEqual(b.place, WORDS.lessonDone, 'the bar moved on: ' + JSON.stringify(b));
    return page;
  }],
  ['C4, U2-D6: after the last step a move on the board, or Close, ends "Lesson finished": the bar reads the game, the tab page has no bar', async (vp) => {
    const page = await open(vp, club(), {});
    if (!PH(vp)) return page;
    await startLesson(page); await G.finishLesson(page);
    await page.waitForFunction(() => { const e = document.getElementById('learnEnd'); return !e.hidden && e.getClientRects().length > 0; });
    assert.equal((await geo(page)).bar.place, WORDS.lessonDone);
    await page.evaluate(() => window.scrollTo(0, 0));
    await sq(page, 'e2'); await sq(page, 'e4'); await page.waitForFunction(() => window.__coach.hist().length >= 1); await idle(page);
    let g = await geo(page);
    assert.equal(g.bar.name, 'Your game', 'a move on the board: the bar reads the game'); assert.notEqual(g.bar.place, WORDS.lessonDone);
    // again, and Close
    await page.evaluate(() => window.__coach.startPart('rules', 'learn')); await G.finishLesson(page);
    assert.equal((await geo(page)).bar.place, WORDS.lessonDone);
    await hit(page, '#actClose');
    g = await geo(page); assert.equal(g.bar, null, 'Close: the tab page'); assert.equal(g.scr, null);
    // the next board screen is the game's, in the game's words
    await goTab(page, 'play'); await hit(page, '#resumePlay .rs-go');
    g = await geo(page); assert.equal(g.bar.name, 'Your game'); assert.notEqual(g.bar.place, WORDS.lessonDone);
    return page;
  }],

  // ---------- criterion 5 (U2-D5) ----------
  ['C5: a set’s end card is brought into view: its main button is inside the screen, its title has the focus, it is read once', async (vp) => {
    const page = await open(vp, club(), {});
    if (PH(vp)) await goTab(page, 'coach');
    await hit(page, '#dailyCard [data-act="daily"]'); // the daily puzzle is a set of one
    await puzzleReady(page); await solvePuzzle(page); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    await listen(page);
    const n0 = await page.evaluate(() => window.__coach.reveals());
    await tapNext(page);
    await page.waitForFunction(() => { const s = window.__coach.st.ses; return !!s && s.finished; });
    await page.waitForTimeout(200); await settle(page);
    const c = await card(page, '#sessionCard');
    if (!PH(vp)) { assert.equal(c.said.length, 1); assert.equal(c.reveals, n0, 'wide: no scroll of its own, as before'); return page; }
    cardSeen(c, 'the set’s end card');
    assert.equal(c.focus, true, 'its title has the focus');
    assert.equal(c.reveals, n0 + 1, 'it is brought into view once');
    return page;
  }],
  ['C5: a drill’s end card is brought into view: its main button is inside the screen and it is read once', async (vp) => {
    const page = await open(vp, club(), {});
    await goTab(page, 'train'); await hit(page, '#drillList [data-drill]');
    await page.waitForFunction(() => window.__coach.st.mode === 'drill' && !window.__coach.st.busy);
    await listen(page);
    const n0 = await page.evaluate(() => window.__coach.reveals());
    // the drill ends (its move limit is reached: the limit is set to this move, then one legal move is played)
    const mv = await page.evaluate(() => { const D = window.__coach.st.dr; D.limit = D.moves + 1; const m = D.g.moves({ verbose: true }).filter((x) => !/[+#]/.test(x.san))[0]; return [m.from, m.to]; });
    await sq(page, mv[0]); await sq(page, mv[1]);
    await page.waitForFunction(() => { const s = window.__coach.st.ses; return !!s && (!!s.end || s.finished); }, null, { timeout: 20000 });
    await page.waitForFunction(() => { const c = document.getElementById('sessionCard'); return c.getClientRects().length > 0 && !!c.querySelector('.ec-main'); });
    await page.waitForTimeout(200); await settle(page);
    const c = await card(page, '#sessionCard');
    if (!PH(vp)) { assert.equal(c.said.length, 1); assert.equal(c.reveals, n0, 'wide: no scroll of its own, as before'); return page; }
    cardSeen(c, 'the drill’s end card');
    assert.equal(c.reveals, n0 + 1, 'it is brought into view once');
    return page;
  }],

  // ---------- criterion 6 (U2-D3), scenarios 5 and 7 ----------
  ['C6, S5: a game: Rani’s hint of four lines shows whole under the button row, and Hint, Take back, Review and Flip never move when the message comes, grows or goes', async (vp) => {
    const page = await open(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp);
    if (!PH(vp)) { const g = await geo(page); assert.equal(g.zone, null, 'wide: no bubble under the board; Rani’s card is beside it, as before'); return page; }
    const g0 = await geo(page);
    assert.equal(g0.strip, null, 'no message yet');
    assert.deepEqual(labels(g0), ['Hint 1 of 3', 'Take back', 'Review', 'Flip']);
    if (!SIDE(vp)) near(g0.row.y, g0.you.b, 14, 'the buttons are right under the board (after the "You" line)');
    const same = (g, what) => { for (const k of ['x', 'y', 'w', 'h']) assert.equal(g.row[k], g0.row[k], what + ': the button row has not moved (' + k + ')'); g.btns.forEach((b, i) => { assert.equal(b.x, g0.btns[i].x, what + ': ' + b.t + ' is where it was'); assert.equal(b.y, g0.btns[i].y); }); assert.deepEqual([g.board.x, g.board.y, g.board.w], [g0.board.x, g0.board.y, g0.board.w], what + ': nor has the board'); };
    // a real hint
    await hit(page, '#hintBtn'); await page.waitForFunction(() => /^Hint 1/.test((document.querySelector('#coachStrip .bub') || {}).textContent || '') && !window.__coach.st.busy, null, { timeout: 30000 });
    let g = await geo(page);
    assert.equal(g.btns[0].t, 'Hint 2 of 3'); bubbleOk(g, 'hint 1'); assert.deepEqual(g.btns.map((b) => [b.x, b.y]), g0.btns.map((b) => [b.x, b.y]), 'hint 1: no button moved'); assert.equal(g.row.y, g0.row.y);
    // Rani's hint is four lines long
    await page.evaluate((t) => { const c = window.__coach.st; c.fb = Object.assign({}, c.fb, { text: t }); }, LONG); await redraw(page);
    g = await geo(page);
    assert.ok(g.stripLines >= (vp.width <= 412 ? 4 : 2), 'the hint is ' + g.stripLines + ' lines long');
    assert.ok(g.stripText.endsWith('before you let go of the piece.'), 'S5: he reads all of it: ' + g.stripText);
    bubbleOk(g, 'a four-line hint'); same(g, 'a four-line hint');
    if (vp.height >= 800) seen(g.strip, g, 'the whole bubble (at this height)');
    // the message goes
    await page.evaluate(() => { const c = window.__coach.st; c.fb = null; c.fbPre = null; c.hintLvl = 0; c.opp = null; }); await redraw(page);
    g = await geo(page); assert.equal(g.strip, null, 'the message is gone'); same(g, 'no message');
    return page;
  }],
  ['C6: a puzzle and a review: the bubble shows the whole message under the row, and the row stays where it is', async (vp) => {
    const page = await open(vp, club(), { game: GAME12, tab: 'play' });
    if (!PH(vp)) return page;
    await startSet(page, vp, 'rated'); await puzzleReady(page);
    const p0 = await geo(page);
    bubbleOk(p0, 'puzzle');
    await page.evaluate((t) => { window.__coach.st.ses.msg = { title: 'Your turn', text: t }; }, LONG); await redraw(page);
    let g = await geo(page);
    assert.ok(g.stripText.endsWith('before you let go of the piece.'), 'puzzle: the whole message: ' + g.stripText); bubbleOk(g, 'puzzle, long'); assert.equal(g.row.y, p0.row.y, 'puzzle: the row has not moved'); assert.deepEqual(g.btns.map((b) => b.x), p0.btns.map((b) => b.x));
    await page.evaluate(() => { window.__coach.st.ses.msg = null; }); await redraw(page);
    g = await geo(page); assert.equal(g.strip, null); assert.equal(g.row.y, p0.row.y, 'puzzle: nor when the message hides');
    // a review of the game
    await hit(page, '#actClose'); await openGame(page, vp);
    await hit(page, '#reviewBtn'); await page.waitForFunction(() => window.__coach.st.mode === 'review');
    const r0 = await geo(page);
    assert.deepEqual(r0.kids.map((k) => k.id), ['navFirst', 'navPrev', 'navPos', 'navNext', 'navLast']);
    await page.evaluate((t) => { const R = window.__coach.st.rv; R.notes[R.sans.length - 2] = { side: 'u', cls: 'best', text: t }; }, LONG);
    await hit(page, '#navPrev');
    g = await geo(page);
    assert.ok(g.stripText.endsWith('before you let go of the piece.'), 'review: the whole message: ' + g.stripText); bubbleOk(g, 'review, long');
    assert.equal(g.row.y, r0.row.y, 'review: the row has not moved'); assert.equal(g.btns[0].x, r0.btns[0].x);
    await hit(page, '#navFirst'); g = await geo(page); assert.equal(g.row.y, r0.row.y, 'review: nor on the first position');
    return page;
  }],
  ['C6, S7, C10: a very long message on a short phone (360 by 640): the buttons are still on screen under the board, the board does not move, the arrow at the bottom edge shows there is more; a tap on it shows the rest (fix round 1)', async (vp) => {
    if (vp.width !== 360) return open(vp, club(), {});
    const size = { width: 360, height: 640 }, page = await open(vp, club(), { game: GAME12, tab: 'play', size });
    await openGame(page, size);
    const g0 = await geo(page);
    await hit(page, '#hintBtn'); await page.waitForFunction(() => /^Hint 1/.test((document.querySelector('#coachStrip .bub') || {}).textContent || '') && !window.__coach.st.busy, null, { timeout: 30000 });
    await page.evaluate((t) => { const c = window.__coach.st; c.fb = Object.assign({}, c.fb, { text: t }); }, VERY_LONG); await redraw(page);
    await page.waitForTimeout(400);
    const g = await geo(page);
    assert.equal(g.sy, 0, 'the page did not move by itself');
    for (const b of g.btns) seen(b, g, 'button ' + b.t);
    assert.equal(g.row.y, g0.row.y, 'the buttons are where they were'); assert.ok(g.row.y >= g.board.b - 0.5, 'under the board');
    bubbleOk(g, 'very long'); assert.ok(g.strip.b > g.vh, 'the message is longer than the screen');
    assert.equal(g.board.y, g0.board.y, 'the board does not move');
    cueOk(await cue(page), g, 'very long');
    await hit(page, '#stripCue'); await page.waitForTimeout(150); await settle(page);
    const e = await geo(page); assert.ok(e.strip.b <= e.vh + 0.5, 'a tap on the arrow shows the rest: the last line is on screen: ' + e.strip.b);
    return page;
  }],
  ['C6, U2-D3: reading and Tab order follow the screen: after the last button of the row comes Rani’s bubble; in full screen the bubble is before the row again, as it was', async (vp) => {
    const page = await open(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp);
    if (!PH(vp)) return page;
    await hit(page, '#hintBtn'); await page.waitForFunction(() => /^Hint 1/.test((document.querySelector('#coachStrip .bub') || {}).textContent || '') && !window.__coach.st.busy, null, { timeout: 30000 });
    await page.evaluate((h) => { const s = document.createElement('span'); s.id = 'testChip'; s.innerHTML = h; document.querySelector('#coachStrip .bub > span').appendChild(s); }, CHIP);
    let g = await geo(page); bubbleOk(g, 'game');
    await page.locator('#flipBtn').focus(); await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => { const a = document.activeElement; return !!a && a.classList.contains('mvc') && !!a.closest('#coachStrip'); }), true, 'Tab from the row’s last button reaches the move chip in the bubble');
    // full screen keeps its own order: Rani's picture and message, then the bottom row
    await page.evaluate(() => document.getElementById('fullBtn').click()); await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    g = await geo(page);
    assert.deepEqual(g.after, [false, false, false, false], 'full screen: the bubble comes before the bottom row, as before');
    if (g.strip && !SIDE(vp)) assert.ok(g.strip.b <= g.row.y + 0.5, 'full screen: and is above it on screen');
    assert.equal(await page.evaluate(() => { const s = document.getElementById('coachStrip'), n = s.nextElementSibling; return !!n && n.classList.contains('pbot'); }), true, 'full screen: right before the name line’s row, where FS1 has it');
    await page.evaluate(() => document.getElementById('fullExit').click()); await page.waitForFunction(() => !document.documentElement.dataset.fs);
    g = await geo(page); bubbleOk(g, 'after full screen');
    return page;
  }],
  ['C6: the name line of a tapped themed piece and the game’s end card work as before: the line lies over the "You" row, the card is brought into view', async (vp) => {
    const page = await open(vp, club(), { game: G.MATE1, tab: 'play', set: 'heroes' });
    await openGame(page, vp);
    const g0 = await geo(page);
    await sq(page, 'g1'); await page.waitForFunction(() => { const e = document.getElementById('pieceLine'); return !e.hidden && e.getClientRects().length > 0; });
    let g = await geo(page);
    assert.ok(g.pname.y >= g.you.y - 3 && g.pname.b <= g.you.b + 3, 'the name line lies over the "You" row: ' + JSON.stringify([g.pname, g.you]));
    assert.equal(g.row.y, g0.row.y, 'nothing under the board moves for it');
    await sq(page, 'g1'); // put the piece down again
    await G.move(page, 'h5', 'f7'); await idle(page);
    await page.waitForFunction(() => { const e = document.querySelector('#gameEnd .ec-main'); return !!e && e.getClientRects().length > 0; }, null, { timeout: 20000 });
    await page.waitForTimeout(200); await settle(page);
    const c = await card(page, '#gameEnd');
    assert.equal(c.title, 'Checkmate. You win!'); assert.equal(c.main.t, 'Review this game');
    assert.ok(c.main.y >= c.top - 0.5 && c.main.b <= c.low + 0.5, 'the result’s main button is on screen, as before: ' + JSON.stringify(c.main));
    if (PH(vp) && !SIDE(vp)) { g = await geo(page); assert.ok(g.gameEnd.y >= g.you.b - 0.5 && g.gameEnd.b <= g.row.y + 0.5, 'the result card is between the "You" line and the buttons, as before'); }
    return page;
  }],

  // ---------- criterion 7 (U2-D7), scenario 6 ----------
  ['C7, S6: no button row wraps: the game row, the review row, the lesson row, the quiz row and the row with Try again and Next are one line each, 44px high on touch', async (vp) => {
    const page = await open(vp, club(), { game: GAME12, tab: 'play' });
    const T = PH(vp);
    await openGame(page, vp);
    let g = await geo(page);
    assert.deepEqual(labels(g), ['Hint 1 of 3', 'Take back', 'Review', 'Flip']); oneRow(g, 'game', T);
    // after three hints the button reads "Hint shown"
    await page.evaluate(() => { window.__coach.st.hintLvl = 3; }); await redraw(page);
    g = await geo(page); assert.equal(g.btns[0].t, 'Hint shown'); oneRow(g, 'game, hint shown', T);
    await hit(page, '#reviewBtn'); await page.waitForFunction(() => window.__coach.st.mode === 'review');
    g = await geo(page);
    assert.deepEqual(g.kids.map((k) => k.id), ['navFirst', 'navPrev', 'navPos', 'navNext', 'navLast'], 'the review row: first, Prev, the position, Next, last');
    assert.equal(g.kids[2].t, 'Move 11 (22/22)'); oneRow(g, 'review', T);
    await hit(page, '#navFirst'); g = await geo(page); assert.equal(g.kids[2].t, 'Start'); oneRow(g, 'review, start', T);
    await startLesson(page);
    g = await geo(page); assert.deepEqual(g.kids.map((k) => k.id), ['navPrev', 'navPos', 'navNext']); oneRow(g, 'lesson', T);
    if (PH(vp)) await page.evaluate(() => window.__coach.closeAct());
    await startSet(page, vp, 'safety'); await page.waitForFunction(() => window.__coach.st.mode === 'quiz' && !window.__coach.st.busy);
    g = await geo(page); assert.deepEqual(labels(g), ['Safe', 'Blunder']); oneRow(g, 'quiz', T);
    if (PH(vp)) await page.evaluate(() => window.__coach.closeAct());
    await startSet(page, vp, 'rated'); await puzzleReady(page);
    g = await geo(page); oneRow(g, 'puzzle', T);
    await missPuzzle(page);
    g = await geo(page);
    if (PH(vp)) { assert.deepEqual(labels(g).slice(1), ['Flip', 'Try again', 'Next ›']); oneRow(g, 'Try again and Next', T); }
    return page;
  }],
  ['C7: a Beginner’s game row is one line too, and the row never wraps at 320 wide', async (vp) => {
    const page = await open(vp, G.prof({ course: G.done('rules', 'special') }), { game: GAME12, tab: 'play' });
    await openGame(page, vp);
    let g = await geo(page);
    oneRow(g, 'beginner game', PH(vp));
    if (vp.width !== 360) return page;
    await page.setViewportSize({ width: 320, height: 640 }); await page.waitForTimeout(250);
    g = await geo(page); oneRow(g, '320 wide', true); assert.ok(g.sw <= g.vw, 'no sideways scroll at 320');
    return page;
  }],

  // ---------- criterion 8 (U2-D8), scenario 8 ----------
  ['C8: the board’s place does not change: FS1’s pinned numbers with a mouse and with touch; the buttons are at their place with and without a message', async (vp) => {
    const page = await open(vp, club(), { game: GAME12, tab: 'play', touch: false });
    await openGame(page, vp); await page.waitForTimeout(200);
    const B = BEFORE[vp.width];
    let g = await geo(page);
    assert.deepEqual([g.board.x, g.board.y, g.board.w, g.board.h].map((x) => Math.round(x * 100) / 100), B.board, 'mouse: the board is where it was');
    assert.equal(Math.round(g.row.y * 100) / 100, B.ctl, 'mouse: and the buttons under it');
    assert.deepEqual(labels(g), ['Hint 1 of 3', 'Take back', 'Review', 'Flip']);
    assert.ok(g.sw <= g.vw, 'no sideways scroll');
    if (PH(vp)) { // with a message the buttons are still there (they were pushed down by the bubble before U2)
      await page.locator('#hintBtn').click(); await page.waitForFunction(() => /^Hint 1/.test((document.querySelector('#coachStrip .bub') || {}).textContent || '') && !window.__coach.st.busy, null, { timeout: 30000 });
      g = await geo(page);
      assert.deepEqual([g.board.x, g.board.y, g.board.w, g.board.h].map((x) => Math.round(x * 100) / 100), B.board); assert.equal(Math.round(g.row.y * 100) / 100, B.ctl, 'with Rani’s message the buttons are at the same place');
    }
    if (!PH(vp) || SIDE(vp)) return page;
    await page.context().close();
    const t = await open(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(t, vp); await t.waitForTimeout(200);
    g = await geo(t);
    assert.deepEqual([g.board.x, g.board.y, g.board.w, g.board.h], [0, 120, vp.width, vp.width], 'touch: the board is at y 120 (the line above it is 44px), edge to edge');
    return t;
  }],
  ['C8, S8: a wide screen is as it was: the cards beside the board, their own buttons, no bubble under the board, no Next in the row, no scroll for an end card', async (vp) => {
    const page = await open(vp, club(), { game: GAME12, tab: 'play' });
    if (PH(vp)) return page;
    let g = await geo(page);
    assert.deepEqual([g.board.x, g.board.y, g.board.w, g.board.h], BEFORE[1280].board); assert.equal(g.row.y, BEFORE[1280].ctl);
    assert.equal(g.zone, null, 'no bubble under the board'); assert.equal(g.bar, null, 'no Close bar');
    assert.deepEqual(labels(g), ['Hint 1 of 3', 'Take back', 'Review', 'Flip']);
    assert.ok(g.btns.every((b, i) => !i || b.x - g.btns[i - 1].r === 8), 'the row keeps its 8px gaps (the buttons are not stretched)');
    assert.ok(g.btns[3].r < g.board.r - 100, 'the row does not fill the width: its buttons keep their own size');
    await startLesson(page);
    g = await geo(page); assert.equal(g.lessonCard, true); assert.deepEqual(g.others, ['‹ Back', 'Next ›']);
    await G.finishLesson(page);
    const c = await card(page, '#learnEnd'); assert.equal(c.sy, 0); assert.equal(c.main.t, 'Start practice');
    return page;
  }],

  // ---------- Fix round 1 (.crew/u2-fix-round-1.md; U2-D9 to U2-D14, criteria 9 and 10) ----------
  ['Fix 1 (U2-D13, C9): a double tap on Next after a quiz answer never answers the next question (90, 300 and a child’s slower 450 ms); a double tap on Safe or Blunder shows the answer and does not move on; a single tap works at once', async (vp) => {
    const page = await open(vp, club(), {});
    if (vp.width !== 360) return page; // 360x800, real taps
    await startSet(page, vp, 'safety'); await quizReady(page);
    await tap1(page, '#qSafe'); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    for (const gap of [90, 300, 450]) {
      await page.waitForTimeout(HOLD); const f0 = await facts(page);
      await dtap(page, '#fullNext', gap);
      const f = await facts(page);
      assert.equal(f.i, f0.i + 1, gap + ' ms: the first tap opened the next question');
      assert.equal(f.answered, false, gap + ' ms: the second tap did not answer it: ' + JSON.stringify(f));
      assert.deepEqual([f.right, f.wrong, f.puz], [f0.right, f0.wrong, f0.puz], gap + ' ms: the score is unchanged');
      await page.waitForTimeout(HOLD); await tap1(page, '#qSafe'); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    }
    // a double tap on Safe (and on Blunder): the answer shows, the set does not move on
    for (const [sel, gap] of [['#qSafe', 90], ['#qBlunder', 300], ['#qBlunder', 450]]) {
      await page.waitForTimeout(HOLD); await tap1(page, '#fullNext'); await quizReady(page);
      await page.waitForTimeout(HOLD); const f0 = await facts(page);
      await dtap(page, sel, gap);
      const f = await facts(page);
      assert.equal(f.answered, true, sel + ': answered'); assert.equal(f.i, f0.i, sel + ' ' + gap + ' ms: the set did not move on: ' + JSON.stringify(f));
      assert.ok(/safe|blunder/i.test(f.title || ''), 'the feedback shows: ' + f.title);
      assert.deepEqual(labels(await geo(page)), ['Next ›'], 'and Next is in the row');
    }
    // a single tap works at once (no delay after the hold)
    await page.waitForTimeout(HOLD); const f0 = await facts(page);
    await tap1(page, '#fullNext');
    assert.equal((await facts(page)).i, f0.i + 1, 'a single tap on Next works at once');
    return page;
  }],
  ['Fix 2 (U2-D13, C9): a double tap on Next or Try again after a solved or missed puzzle, and on Next after an opening line, never flips the board (90, 300 and 450 ms)', async (vp) => {
    const page = await open(vp, club(), {});
    if (vp.width !== 360) return page;
    await startSet(page, vp, 'rated');
    for (const gap of [90, 300, 450]) {
      await puzzleReady(page); await solvePuzzle(page); await page.waitForFunction(() => window.__coach.st.ses.canNext);
      await page.waitForTimeout(HOLD); let f0 = await facts(page);
      await dtap(page, '#fullNext', gap); let f = await facts(page);
      assert.equal(f.i, f0.i + 1, gap + ' ms, solved: Next opened the next puzzle'); assert.equal(f.flipped, f0.flipped, gap + ' ms, solved: the board was not flipped'); assert.equal(f.top, f.up, gap + ' ms, solved: the board is the right way up');
      await puzzleReady(page); const id = await missPuzzle(page);
      await page.waitForTimeout(HOLD); f0 = await facts(page);
      await dtap(page, '#fullRetry', gap); f = await facts(page);
      assert.equal(f.i, f0.i, gap + ' ms, missed: Try again keeps the puzzle'); assert.equal(f.id, id); assert.equal(f.flipped, f0.flipped, gap + ' ms, Try again: the board was not flipped'); assert.equal(f.top, f.up, gap + ' ms, Try again: the right way up');
      await puzzleReady(page); await missPuzzle(page);
      await page.waitForTimeout(HOLD); f0 = await facts(page);
      await dtap(page, '#fullNext', gap); f = await facts(page);
      assert.equal(f.i, f0.i + 1, gap + ' ms, missed: Next'); assert.equal(f.flipped, f0.flipped, gap + ' ms, missed, Next: the board was not flipped'); assert.equal(f.top, f.up);
    }
    // an opening line
    await page.evaluate(() => window.__coach.startPart('rep', 'apply')); await page.waitForFunction(() => window.__coach.st.mode === 'book' && !window.__coach.st.busy);
    await playLine(page); await page.waitForFunction(() => window.__coach.st.ses.canNext);
    await page.waitForTimeout(HOLD); const f0 = await facts(page);
    await dtap(page, '#fullNext', 90); const f = await facts(page);
    assert.equal(f.i, f0.i + 1, 'opening line: Next'); assert.equal(f.flipped, f0.flipped, 'opening line: the board was not flipped'); assert.equal(f.top, f.up);
    return page;
  }],
  ['Fix 1 (U2-D13): a held Enter key is one press: it answers the question and does not go on; a double tap on the lesson’s Finish does not flip the board', async (vp) => {
    const page = await open(vp, club(), {});
    if (!PH(vp)) return page;
    await startSet(page, vp, 'safety'); await quizReady(page);
    await page.locator('#qSafe').focus(); const f0 = await facts(page);
    await page.keyboard.down('Enter'); await page.waitForTimeout(HOLD); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter');
    const f = await facts(page);
    assert.equal(f.answered, true, 'Enter answered'); assert.equal(f.i, f0.i, 'the held key did not go on: ' + JSON.stringify(f));
    if (vp.width !== 360) return page;
    await page.evaluate(() => window.__coach.closeAct());
    await startLesson(page);
    const n = (await lessonFacts(page)).n;
    for (let i = 0; i < n - 1; i++) await page.keyboard.press('ArrowRight');
    const b0 = await facts(page);
    await dtap(page, '#navNext', 90); // Finish, then a second tap where Flip now is
    assert.notEqual(await page.evaluate(() => window.__coach.st.mode), 'lesson', 'Finish finished the lesson');
    assert.equal((await facts(page)).flipped, b0.flipped, 'the second tap did not flip the board');
    return page;
  }],
  ['Fix 3 (U2-D11, C10, N-1): 360x640 Beginner game: after the partner’s move the page does not scroll, the board and rows stay; the arrow shows at the bottom edge, covers nothing, reads "Show message"; a tap shows her words', async (vp) => {
    if (vp.width !== 360) return open(vp, club(), {});
    const size = { width: 360, height: 640 }, page = await open(vp, G.prof({ course: G.done('rules', 'special') }), { game: GAME12, tab: 'play', size });
    await openGame(page, size);
    const g0 = await geo(page);
    assert.equal((await cue(page)).on, false, 'no arrow before a message');
    await sq(page, 'a2'); await sq(page, 'a3');
    await page.waitForFunction(() => window.__coach.hist().length >= 24 && !window.__coach.st.busy, null, { timeout: 30000 });
    await page.waitForFunction(() => /partner/i.test((document.querySelector('#coachStrip .bub') || {}).textContent || ''), null, { timeout: 10000 });
    await page.waitForTimeout(800);
    const g = await geo(page), c = await cue(page);
    assert.equal(g.sy, 0, 'the page did not scroll by itself');
    assert.equal(g.row.y, g0.row.y, 'the rows did not move'); assert.equal(g.board.y, g0.board.y, 'nor did the board');
    assert.ok(g.strip.b > g.low, 'part of her message is below the screen: ' + g.strip.b);
    cueOk(c, g, 'after the partner’s move');
    await shotU(page, '360x640_beginner_cue', '_fix2'); await page.emulateMedia({ colorScheme: 'dark' }); await shotU(page, '360x640_beginner_cue_dark', '_fix2'); await page.emulateMedia({ colorScheme: 'light' });
    await hit(page, '#stripCue'); await page.waitForTimeout(150); await settle(page);
    const e = await geo(page);
    assert.ok(e.strip.b <= e.low + 0.5 && e.strip.y >= e.top - 0.5, 'a tap shows the whole bubble: ' + JSON.stringify([e.strip, e.top, e.low]));
    assert.equal((await cue(page)).on, false, 'then the arrow goes');
    return page;
  }],
  ['Fix 3 (U2-D11, C10, S7): a very long message on a short phone: the page does not move, the arrow shows there is more; Tab and Enter reach it and show the rest; a new message brings it back; the player’s own scroll clears it; full screen has none', async (vp) => {
    if (vp.width !== 360) return open(vp, club(), {});
    const size = { width: 360, height: 640 }, page = await open(vp, club(), { game: GAME12, tab: 'play', size });
    await openGame(page, size);
    const g0 = await geo(page);
    await hit(page, '#hintBtn'); await page.waitForFunction(() => /^Hint 1/.test((document.querySelector('#coachStrip .bub') || {}).textContent || '') && !window.__coach.st.busy, null, { timeout: 30000 });
    await page.evaluate((t) => { const c = window.__coach.st; c.fb = Object.assign({}, c.fb, { text: t }); }, VERY_LONG); await redraw(page);
    await page.waitForTimeout(400);
    let g = await geo(page);
    assert.equal(g.sy, 0, 'the page did not move by itself'); assert.equal(g.row.y, g0.row.y); assert.equal(g.board.y, g0.board.y, 'the board does not move');
    cueOk(await cue(page), g, 'very long');
    // keyboard: Tab from the row's last button reaches the arrow, Enter shows the rest and the focus goes to her words
    await page.locator('#flipBtn').focus(); await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'stripCue', 'Tab reaches the arrow after the row');
    await page.keyboard.press('Enter'); await page.waitForTimeout(150); await settle(page);
    g = await geo(page);
    assert.ok(g.strip.b <= g.low + 0.5, 'Enter shows the rest: ' + g.strip.b); assert.equal((await cue(page)).on, false, 'the arrow goes');
    assert.equal(await page.evaluate(() => !!document.activeElement.closest('#coachStrip')), true, 'the focus is on her words, not the page');
    // a new message that is below the screen brings it back; the player's own scroll clears it
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(100);
    await page.evaluate((t) => { const c = window.__coach.st; c.fb = Object.assign({}, c.fb, { text: t }); }, LONG + ' ' + LONG); await redraw(page);
    await page.waitForTimeout(100);
    assert.equal((await cue(page)).on, true, 'a new long message: the arrow shows again');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(200);
    assert.equal((await cue(page)).on, false, 'the player scrolled her words into view: the arrow goes');
    // full screen: no arrow
    await page.evaluate(() => window.scrollTo(0, 0)); await page.evaluate((t) => { const c = window.__coach.st; c.fb = Object.assign({}, c.fb, { text: t }); }, VERY_LONG); await redraw(page);
    await page.waitForTimeout(100); assert.equal((await cue(page)).on, true);
    await page.evaluate(() => document.getElementById('fullBtn').click()); await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    await page.waitForTimeout(100); assert.equal((await cue(page)).on, false, 'full screen: no arrow');
    return page;
  }],
  ['Fix 3 (U2-D11): 320x568 missed puzzle: the arrow shows and covers no button; a tap shows "The winning move was"; 360x800 short message and 1280: no arrow', async (vp) => {
    if (vp.width === 1280) { // wide: no arrow, nothing changes
      const page = await open(vp, club(), { game: GAME12, tab: 'play' });
      await page.evaluate((t) => { const c = window.__coach.st; c.fb = { title: 'Hint 1', text: t }; }, VERY_LONG); await redraw(page);
      await page.waitForTimeout(100); assert.equal((await cue(page)).on, false, '1280: no arrow');
      return page;
    }
    if (vp.width !== 360) return open(vp, club(), {});
    let page = await open(vp, club(), {});
    await startSet(page, vp, 'rated'); await puzzleReady(page);
    await page.waitForTimeout(300); let g = await geo(page);
    assert.ok(g.strip && g.strip.b <= g.low, '360x800: the puzzle’s message fits'); assert.equal((await cue(page)).on, false, '360x800: a short message: no arrow');
    await page.context().close();
    const size = { width: 320, height: 568 };
    page = await open(vp, club(), { size });
    await startSet(page, size, 'rated'); await puzzleReady(page);
    await missPuzzle(page); await page.waitForTimeout(300);
    g = await geo(page);
    assert.equal(g.sy, 0, 'the page did not move');
    cueOk(await cue(page), g, '320x568 missed puzzle');
    await shotU(page, '320x568_missed_cue', '_fix2');
    await hit(page, '#stripCue'); await page.waitForTimeout(150); await settle(page);
    const w = await page.evaluate(() => { const s = document.querySelector('#coachStrip .bub span'), r = s.getBoundingClientRect(); return { b: r.bottom, y: r.top, t: s.textContent, vh: innerHeight }; });
    assert.ok(/The winning move was/.test(w.t), w.t);
    assert.ok(w.b <= w.vh + 0.5 && w.y >= 0, 'her words are on screen: ' + JSON.stringify(w));
    assert.equal((await cue(page)).on, false, 'the arrow goes');
    await shotU(page, '320x568_missed_after_tap');
    return page;
  }],
  ['Fix 4 (U2-D9): full screen over the Learn end card: the top line reads the lesson’s name and "Lesson finished", like the Close bar', async (vp) => {
    const page = await open(vp, club(), {});
    if (vp.width !== 360 && vp.width !== 915) return page;
    await startLesson(page);
    const L = await lessonFacts(page);
    await G.finishLesson(page);
    await page.waitForFunction(() => { const e = document.getElementById('learnEnd'); return !e.hidden && e.getClientRects().length > 0; });
    const b = (await geo(page)).bar;
    assert.deepEqual([b.name, b.place], [L.title, WORDS.lessonDone], 'the Close bar');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('#fullBtn').click(); await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    const t = await page.evaluate(() => ({ name: document.getElementById('fullName').textContent, place: document.getElementById('fullPlace').textContent, label: document.getElementById('fullText').getAttribute('aria-label') }));
    assert.deepEqual([t.name, t.place], [L.title, WORDS.lessonDone], 'the full screen top line: ' + JSON.stringify(t));
    assert.equal(t.label, L.title + ', ' + WORDS.lessonDone);
    if (vp.width === 360) await shotU(page, '360x800_fs_learn_end');
    // a move on the board moves on, as the Close bar does
    await sq(page, 'e2'); await sq(page, 'e4'); await page.waitForFunction(() => window.__coach.hist().length >= 1); await idle(page);
    assert.notEqual(await page.evaluate(() => document.getElementById('fullPlace').textContent), WORDS.lessonDone, 'a move: the top line reads the game');
    return page;
  }],
  ['Fix 5 (U2-D10): a lesson step’s bold key words stay bold in Rani’s bubble on phones and in full screen; no other tag gets through', async (vp) => {
    const page = await open(vp, club(), {});
    if (!PH(vp)) return page;
    await startLesson(page);
    const k = await page.evaluate(() => window.__coach.st.ls.unit.lesson.findIndex((s) => /<b>/.test(s.text)));
    assert.ok(k >= 0, 'the lesson has a step with bold words');
    for (let i = 0; i < k; i++) await page.keyboard.press('ArrowRight');
    const want = await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = window.__coach.st.ls.unit.lesson[window.__coach.st.ls.i].text; return [...d.querySelectorAll('b')].map((b) => b.textContent); });
    let b = await bold(page);
    assert.deepEqual(b.bs, want, 'the bold words: ' + JSON.stringify(b)); assert.deepEqual(b.tags, want.map(() => 'B'), 'only <b> in her words');
    if (vp.width === 360) await shotU(page, '360x800_lesson_bold');
    // nothing else is let through as HTML
    await page.evaluate(() => { const L = window.__coach.st.ls; window.__step0 = L.unit.lesson[L.i]; L.unit.lesson[L.i] = Object.assign({}, L.unit.lesson[L.i], { text: 'A <b>key</b> word, <i>slanted</i> <img alt=""><b onclick="void 0">click</b> <script>void 0</script> end.' }); });
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(100); // drawn again (a lesson has no Flip)
    b = await bold(page);
    assert.deepEqual(b.tags, ['B'], 'only the plain <b> stays: ' + JSON.stringify(b)); assert.deepEqual(b.bs, ['key']);
    assert.ok(b.text.includes('slanted') && b.text.includes('click') && b.text.includes('end.'), 'the other words show as text: ' + b.text);
    // full screen too (fix round 2: U2-D10 has no phone limit): the same bold words, nothing else
    await page.evaluate(() => document.getElementById('fullBtn').click()); await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    b = await bold(page); assert.deepEqual(b.tags, ['B'], 'full screen: only the plain <b>: ' + JSON.stringify(b)); assert.deepEqual(b.bs, ['key']);
    // the course's own step again (the next step and back; synthetic clicks, so nothing waits)
    await page.evaluate(() => { const L = window.__coach.st.ls; L.unit.lesson[L.i] = window.__step0; document.getElementById('navNext').click(); document.getElementById('navPrev').click(); }); await page.waitForTimeout(100);
    b = await bold(page); assert.deepEqual(b.bs, want, 'full screen: a course step’s bold words: ' + JSON.stringify(b)); assert.deepEqual(b.tags, want.map(() => 'B'));
    if (vp.width === 360) await shotU(page, '360x800_fs_lesson_bold', '_fix2');
    return page;
  }],
  ['Fix 6 (U2-D14): at 320 and 360 every button of every row is at least 44px wide on touch, one line, its label whole', async (vp) => {
    if (vp.width !== 360) return open(vp, club(), {});
    let page;
    for (const size of [{ width: 320, height: 568 }, { width: 360, height: 800 }]) {
      if (page) await page.context().close();
      page = await open(vp, club(), { game: GAME12, tab: 'play', size });
      const w = size.width + ': ', wide = (g, what) => { oneRow(g, w + what, true); for (const x of g.btns) assert.ok(x.w >= 44, w + what + ': ' + x.t + ' is at least 44px wide: ' + x.w); };
      await openGame(page, size);
      wide(await geo(page), 'game');
      if (size.width === 320) await shotU(page, '320x568_game_row');
      await page.evaluate(() => { window.__coach.st.hintLvl = 3; }); await redraw(page); wide(await geo(page), 'hint shown');
      await hit(page, '#reviewBtn'); await page.waitForFunction(() => window.__coach.st.mode === 'review'); wide(await geo(page), 'review');
      await startLesson(page); wide(await geo(page), 'lesson');
      await page.evaluate(() => window.__coach.closeAct());
      await startSet(page, size, 'safety'); await quizReady(page); wide(await geo(page), 'quiz');
      await page.evaluate(() => window.__coach.closeAct());
      await startSet(page, size, 'rated'); await puzzleReady(page); await missPuzzle(page);
      const g = await geo(page); assert.deepEqual(labels(g).slice(1), ['Flip', 'Try again', 'Next ›']); wide(g, 'Try again and Next');
    }
    return page;
  }],
  ['Fix 7: after a quiz answer the focus goes to Next (on a phone and in full screen), not to the page', async (vp) => {
    const page = await open(vp, club(), {});
    if (!PH(vp)) return page;
    await startSet(page, vp, 'safety'); await quizReady(page);
    await page.locator('#qBlunder').focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__coach.st.ses.canNext);
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'fullNext', 'the focus is on Next');
    await page.waitForTimeout(HOLD); await page.keyboard.press('Enter'); await quizReady(page);
    assert.equal(await page.evaluate(() => window.__coach.st.ses.i), 1, 'Enter on Next opens the next question');
    await page.evaluate(() => document.getElementById('fullBtn').click()); await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    await page.waitForTimeout(HOLD); await page.locator('#qSafe').focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__coach.st.ses.canNext);
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'fullNext', 'full screen: the focus is on Next');
    return page;
  }],

  // ---------- Fix round 2 (.crew/u2-fix-round-2.md) ----------
  ['Fix2 4 (U2-D13): a lesson’s ordinary Next is never held: five taps 200 ms apart move five steps; Prev too', async (vp) => {
    const page = await open(vp, club(), {});
    if (!PH(vp)) return page;
    await startLesson(page);
    for (let i = 0; i < 5; i++) { await tap1(page, '#navNext'); await page.waitForTimeout(200); }
    assert.equal(await page.evaluate(() => window.__coach.st.ls.i), 5, 'five taps, five steps');
    for (let i = 0; i < 3; i++) { await tap1(page, '#navPrev'); await page.waitForTimeout(200); }
    assert.equal(await page.evaluate(() => window.__coach.st.ls.i), 2, 'three taps on Prev, three steps back');
    return page;
  }],
  ['Fix2 2 (U2-D11): the arrow at 360x640 and 320x568 sits over Rani’s picture column, hides none of her words, is 44x44 where there is room and never under 36px tall', async (vp) => {
    if (vp.width !== 360) return open(vp, club(), {});
    let page;
    for (const [size, sel] of [[{ width: 360, height: 640 }, 'game'], [{ width: 320, height: 568 }, 'puzzle']]) {
      if (page) await page.context().close();
      page = await open(vp, club(), { game: GAME12, tab: 'play', size });
      if (sel === 'game') {
        await openGame(page, size);
        await page.evaluate((t) => { const c = window.__coach.st; c.fb = { title: 'Hint 1', text: t }; }, LONG + ' ' + LONG); await redraw(page); await page.waitForTimeout(200);
      } else { await startSet(page, size, 'rated'); await puzzleReady(page); await missPuzzle(page); await page.waitForTimeout(300); }
      const g = await geo(page), c = await cue(page);
      cueOk(c, g, size.width + 'x' + size.height);
      if (sel === 'game') assert.equal(c.h, 44, '360x640: 44px tall: ' + c.h);
      else { assert.ok(/^Not quite/.test(g.stripText), g.stripText); assert.ok(c.h >= 36 && c.h <= 44, '320x568: ' + c.h); }
    }
    return page;
  }],
  ['Fix2 3 (large text): with the text 130 percent large, at 360x800 and 320x568 a row may take two lines but the page never scrolls sideways and every button is whole and at least 44px wide', async (vp) => {
    if (vp.width !== 360) return open(vp, club(), {});
    let page;
    for (const size of [{ width: 360, height: 800 }, { width: 320, height: 568 }]) {
      if (page) await page.context().close();
      page = await open(vp, club(), { game: GAME12, tab: 'play', size });
      await big(page);
      const w = size.width + ', 130%: ', fit = async (what, card) => {
        const g = await geo(page);
        // the screen's own width (a phone widens its layout to what overflows, so innerWidth would follow the overflow).
        // card: a review at 320 has the verdict card's "Analyzing…" title, which is wider than the screen at 130 percent
        // (as on main; not a row: logged in the fix round 2 report). There the rows themselves are checked.
        if (!card) assert.ok(g.sw <= size.width && g.vw <= size.width, w + what + ': no sideways scroll: ' + g.sw + ' / ' + g.vw);
        assert.ok(g.row.x >= -0.5 && g.row.r <= size.width + 0.5, w + what + ': the row is inside the screen: ' + JSON.stringify(g.row));
        for (const x of g.btns) { assert.ok(x.x >= -0.5 && x.r <= size.width + 0.5, w + what + ': ' + x.t + ' is inside the screen: ' + x.x + ' to ' + x.r); assert.equal(x.cut, false, w + what + ': ' + x.t + ' is whole'); assert.ok(x.w >= 44, w + what + ': ' + x.t + ' is 44px wide: ' + x.w); assert.ok(x.w >= x.tw, w + what + ': ' + x.t + ' fits its words'); }
        return g;
      };
      await openGame(page, size); await fit('game');
      if (size.width === 360) await shotU(page, '360x800_game_row_130', '_fix2');
      await page.evaluate(() => { window.__coach.st.hintLvl = 3; const f = document.getElementById('flipBtn'); f.click(); f.click(); }); await fit('hint shown');
      await hit(page, '#reviewBtn'); await page.waitForFunction(() => window.__coach.st.mode === 'review'); await fit('review', size.width === 320);
      await startLesson(page); await fit('lesson');
      await page.evaluate(() => window.__coach.closeAct());
      await startSet(page, size, 'safety'); await quizReady(page); await fit('quiz');
      await page.evaluate(() => window.__coach.closeAct());
      await startSet(page, size, 'rated'); await puzzleReady(page); await missPuzzle(page); await fit('Try again and Next');
    }
    return page;
  }],
  ['Fix2 3: at normal text every row stays one line at 320 and 360 (the rows wrap only when the buttons do not fit)', async (vp) => {
    if (vp.width !== 360) return open(vp, club(), {});
    const size = { width: 320, height: 568 }, page = await open(vp, club(), { game: GAME12, tab: 'play', size });
    await openGame(page, size); oneRow(await geo(page), '320 game', true);
    await hit(page, '#reviewBtn'); await page.waitForFunction(() => window.__coach.st.mode === 'review'); oneRow(await geo(page), '320 review', true);
    return page;
  }]
];

if (require.main === module) G.run(cases, VIEWPORTS, ONLY);
else module.exports = { cases, geo, open, hit, oneRow, bubbleOk, LONG };
