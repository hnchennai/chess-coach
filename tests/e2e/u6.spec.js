// E2E for slice U6: the 3D board uses the whole full screen (docs/specs/full-board-3d.product.md, U6-D2 to U6-D5; acceptance
// criteria 1 to 9). Built on the helpers of g2.spec.js, in the style of fs2.spec.js: the 3D board is measured through
// Board3D.screenOf and Board3D.debug (the camera, where a point of the board is on screen), not by matching pixels. Taps,
// pinches and slides are real touches (the browser's own touch input, Input.dispatchTouchEvent), so the page gets real touch
// pointer events where the finger is: on the picture, or on whatever lies over it.
// Run: U6_VP=412 node tests/e2e/u6.spec.js   (serves www/ itself; needs Playwright with Chromium). One run per process.
// U6_VP: 412 (412x892, Suresh's phone, and 412x915) | 360 (360x800 and the short phones 360x640, 360x568) | 915 (sideways
// 915x412 and a wide 1280x900: not changed). U6_ONLY=<regex> runs matching cases. U6_SHOTS=<dir> saves screenshots.
// G2_WWW=<dir> runs against another build (red runs).
// u6-before.json: what main (d075218) drew at zoom 1, unturned, for both sides at every size above: the 3D host, the gesture
// line, a1, h1, a8 and h8 on screen (Board3D.screenOf) and the squares Rani's bubble or her picture lay over (none). Written by
// U6_BASE=write G2_WWW=<main's www> for each U6_VP (criteria 2, 3 and 4 compare with it, within 1px).
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const G = require('./g2.spec.js');
const { newPage, st, idle, goTab, club, game, PH, GAME12 } = G;

const SIZES = { 412: [[412, 892], [412, 915]], 360: [[360, 800], [360, 640], [360, 568]], 915: [[915, 412], [1280, 900]] };
const VIEWPORTS = Object.keys(SIZES).filter((k) => !process.env.U6_VP || k === process.env.U6_VP).map((k) => ({ width: SIZES[k][0][0], height: SIZES[k][0][1] }));
const ONLY = process.env.U6_ONLY ? new RegExp(process.env.U6_ONLY) : null;
const SHOTS = process.env.U6_SHOTS || '';
const BASE_FILE = path.join(__dirname, 'u6-before.json');
const WRITE = process.env.U6_BASE === 'write';
const BASE = fs.existsSync(BASE_FILE) ? JSON.parse(fs.readFileSync(BASE_FILE, 'utf8')) : {};
const KHINT = 'suresh-chess-coach.hint3d', KFS = 'suresh-chess-coach.fullscreen';
const SEEN = { [KHINT]: 'true' };
const UP = (s) => s.height > s.width;
const sizes = (vp) => SIZES[vp.width].map(([w, h]) => ({ width: w, height: h }));
const tag = (s) => s.width + 'x' + s.height;
const notes = [];
process.on('exit', () => { if (notes.length) console.log('\nMeasured:\n' + notes.join('\n')); });

const wait3d = (page) => page.waitForFunction(() => { const b = document.getElementById('v3dBtn'); return b.getAttribute('aria-pressed') === 'true' && !document.querySelector('.b3d.loading') && window.Board3D && window.Board3D.debug && window.Board3D.debug.ready(); }, null, { timeout: 30000 });
const idle3d = (page) => page.waitForFunction(() => window.Board3D.debug.ready() && window.Board3D.debug.idle(), null, { timeout: 15000 });
const fits = (page) => page.waitForFunction(() => { const c = document.querySelector('.b3dcanvas'), h = document.querySelector('.b3d').getBoundingClientRect(), i = window.Board3D.debug.info(); return Math.abs(c.getBoundingClientRect().height - h.height) <= 1 && i.h > 0 && Math.abs(i.w / i.h - h.width / h.height) < 0.01; }, null, { timeout: 5000 });
const cam = (page) => page.evaluate(() => window.Board3D.debug.cam());
const frames = (page, n) => page.evaluate((k) => new Promise((r) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n || 2);
const shot = async (page, name) => { if (!SHOTS) return; await page.waitForTimeout(350); await page.screenshot({ path: path.join(SHOTS, tag(page.viewportSize()) + '_' + name + '.png') }); };
// A game in the 3D view, in full screen (the saved choice), GAME12 (White to move). o: newPage's options
const open = async (vp, size, o) => {
  o = Object.assign({ game: GAME12, tab: 'play', set: 'greek', v3d: true, size, ls: Object.assign({ [KFS]: 'true' }, SEEN) }, o);
  const page = await newPage(vp, club(), o);
  if (PH(size)) { await goTab(page, 'play'); await page.locator('#resumePlay .rs-go, #newBtn').first().click(); }
  await idle(page); await wait3d(page);
  if (!(await page.evaluate(() => document.documentElement.dataset.fs === '1'))) await page.locator('#fullBtn').click(); // a wide screen shows the board without opening it
  await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
  await fits(page); await idle3d(page);
  return page;
};
// a2-a3 played on the 3D board; the engine replies and Rani says so in her bubble (a long message)
const reply = async (page) => {
  await page.evaluate(() => { window.Board3D.debug.tap('a2'); window.Board3D.debug.tap('a3'); });
  await page.waitForFunction(() => window.__coach.hist().length >= 23);
  await idle(page); await page.waitForFunction(() => /replied/.test(document.getElementById('coachStrip').textContent), null, { timeout: 20000 });
  await idle3d(page); await frames(page);
};
const flip = async (page) => { await page.evaluate(() => document.getElementById('flipBtn').click()); await idle3d(page); };
// Real touches. touchStart and touchMove list the fingers that are down; touchEnd the fingers that stay (none: all lift). The
// browser hands a touch to the page with the next frame, so each step waits for two frames (as fs2.spec.js Fix 2).
const touch = async (page, type, pts) => {
  const c = page.__cdp || (page.__cdp = await page.context().newCDPSession(page));
  await c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })) });
  await frames(page);
};
const tap = async (page, x, y) => { await touch(page, 'touchStart', [[x, y]]); await touch(page, 'touchEnd', []); };
// two fingers: down at a and b, then both moved by (dx, dy) and spread by ds (the distance grows by 2 * ds), in n steps, then up
const two = async (page, a, b, dx, dy, ds, n, hold) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L;
  await touch(page, 'touchStart', [a]); await touch(page, 'touchStart', [a, b]);
  const R = Math.round;
  for (let i = 1; i <= n; i++) { const k = i / n, sx = dx * k, sy = dy * k, s = ds * k; await touch(page, 'touchMove', [[R(a[0] + sx - ex * s), R(a[1] + sy - ey * s)], [R(b[0] + sx + ex * s), R(b[1] + sy + ey * s)]]); }
  if (!hold) await touch(page, 'touchEnd', []);
};
// The squares a box lies over: any of 25 points of a square (corners, edges, middle) that is in the picture (a zoomed board
// reaches past its edges, out of sight) and inside the box. In the page.
const SQ_FN = `(bx) => { const D = window.Board3D.debug, out = [], c = document.querySelector('.b3dcanvas').getBoundingClientRect();
  for (let f = 0; f < 8; f++) for (let k = 1; k <= 8; k++) { let hit = false;
    for (let i = 0; i <= 4 && !hit; i++) for (let j = 0; j <= 4 && !hit; j++) { const p = D.project(f - 4 + i / 4, 0, 4 - k + j / 4); hit = p.x > c.left && p.x < c.right && p.y > c.top && p.y < c.bottom && bx.some((b) => p.x > b.x + 0.5 && p.x < b.r - 0.5 && p.y > b.y + 0.5 && p.y < b.b - 0.5); }
    if (hit) out.push('abcdefgh'[f] + k); }
  return out; }`;
// Everything measured in one step: the host, the top line, the bottom row, the gesture line, four squares on screen, the squares
// under the bubble and Rani's picture, the board's middle on screen and the camera
const snap = (page) => page.evaluate((fn) => {
  const under = (0, eval)('(' + fn + ')');
  const on = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const box = (e) => { if (typeof e === 'string') e = document.querySelector(e); if (!on(e)) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
  const row = ['#playControls', '#navControls', '#quizControls', '#friendBar'].map((s) => document.querySelector(s)).find(on);
  const sq = {}; for (const q of ['a1', 'h1', 'a8', 'h8']) { const p = window.Board3D.screenOf(q); sq[q] = [p.x, p.y]; }
  const bub = box('#coachStrip .bub'), rani = box('#fullRani'), mid = window.Board3D.debug.project(0, 0, 0);
  return { host: box('.b3d'), cv: box('.b3dcanvas'), top: box('#fullTop'), row: box(row), line: box('#hint3d'), sq, bub, rani, cover: under([bub, rani].filter(Boolean)), mid: [mid.x, mid.y], cam: window.Board3D.debug.cam(), vw: innerWidth, vh: innerHeight };
}, SQ_FN);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= (tol == null ? 1 : tol), msg + ': ' + a + ' vs ' + b);
const boxNear = (a, b, msg) => { assert.ok(a && b, msg + ': both on screen: ' + JSON.stringify([a, b])); for (const k of ['x', 'y', 'r', 'b']) near(a[k], b[k], 1, msg + ' (' + k + ')'); };
const fx = (n) => +n.toFixed(1);
// Own pieces (White) on screen whose middle is clear of the bubble, Rani's picture and every other piece's tag: a tap there is
// for that square. Sorted from left to right.
const free = (page) => page.evaluate(() => {
  const on = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const cv = document.querySelector('.b3dcanvas').getBoundingClientRect(), strip = document.getElementById('coachStrip'), sb = on(strip) ? strip.getBoundingClientRect() : null;
  const tags = window.Board3D.debug.tags().filter((t) => t.visible && !t.gone), g = new window.Chess(); window.__coach.hist().forEach((m) => g.move(m));
  return g.SQUARES.filter((q) => { const p = g.get(q); return p && p.color === 'w'; }).map((q) => { const p = window.Board3D.screenOf(q); return { sq: q, x: p.x, y: p.y }; })
    .filter((p) => p.x > cv.left + 12 && p.x < cv.right - 12 && p.y > cv.top + 12 && p.y < cv.bottom - 12 && (!sb || p.y < sb.top - 12 || p.x > sb.right + 12))
    .filter((p) => tags.every((t) => t.sq === p.sq || Math.hypot(t.sx - p.x, t.sy - p.y) > t.sr + 4))
    .sort((a, b) => a.x - b.x);
});
const resetOn = (page) => page.evaluate(() => { const b = document.getElementById('resetView'); return !!b && b.getClientRects().length > 0 && !b.hidden; });
const pressReset = async (page) => { await page.evaluate(() => document.getElementById('resetView').click()); await idle3d(page); await frames(page); };
const squaresUnder = (page, bx) => page.evaluate(([fn, b]) => (0, eval)('(' + fn + ')')(b), [SQ_FN, bx]);
// Exact, for small boxes over big zoomed squares (SQ_FN samples points): how many of the boxes lie over the squares where they
// show (the board's four corners on screen, a convex shape, inside the picture). Separating axes: the box's two and the
// shape's four edge normals; a box that only touches an edge (0.5px) does not count.
const onSquares = (page, bx) => page.evaluate((list) => {
  const D = window.Board3D.debug, c = document.querySelector('.b3dcanvas').getBoundingClientRect();
  const q = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([x, z]) => D.project(x, 0, z));
  return list.filter((b0) => {
    const b = { x: Math.max(b0.x, c.left) + 0.5, y: Math.max(b0.y, c.top) + 0.5, r: Math.min(b0.r, c.right) - 0.5, b: Math.min(b0.b, c.bottom) - 0.5 };
    if (b.x >= b.r || b.y >= b.b) return false;
    const bp = [[b.x, b.y], [b.r, b.y], [b.r, b.b], [b.x, b.b]], axes = [[1, 0], [0, 1]].concat(q.map((p, i) => { const n = q[(i + 1) % 4]; return [n.y - p.y, p.x - n.x]; }));
    return axes.every(([ax, ay]) => { const pa = bp.map(([x, y]) => x * ax + y * ay), qa = q.map((p) => p.x * ax + p.y * ay); return Math.max(...pa) > Math.min(...qa) && Math.max(...qa) > Math.min(...pa); });
  }).length;
}, bx);
// Rani's cheer, measured 120ms in: the stars, and how many lie on a button, a link or a picture outside the board (img, svg,
// canvas), on a word, or on the 3D picture
const burst = async (page) => {
  await page.evaluate(() => { document.querySelectorAll('.cheerfx').forEach((e) => e.remove()); window.__coach.cheer(); });
  await page.waitForSelector('.cheerfx .star', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(120);
  return page.evaluate(() => {
    const r = (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
    const stars = [...document.querySelectorAll('.cheerfx .star')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map(r);
    const hit = (a, c) => a.x < c.r && a.r > c.x && a.y < c.b && a.b > c.y;
    const keep = [...document.querySelectorAll('button, a, img, svg, canvas')].filter((e) => e.getClientRects().length && !e.closest('.cheerfx') && !e.closest('#board')).map(r);
    const words = [], tw = document.createTreeWalker(document.body, 4), rg = document.createRange();
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const pe = n.parentElement; if (!pe || !/\S/.test(n.nodeValue) || pe.closest('.cheerfx, #board') || !pe.getClientRects().length || getComputedStyle(pe).visibility === 'hidden') continue; rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width && q.height) words.push({ x: q.left, y: q.top, r: q.right, b: q.bottom }); }
    const pic = r(document.querySelector('.b3dcanvas'));
    return { stars, onPic: stars.filter((x) => hit(x, pic)).length, onControl: stars.filter((x) => keep.some((k) => hit(x, k))).length, onWord: stars.filter((x) => words.some((k) => hit(x, k))).length };
  });
};
// The squares' box on screen (the board's four corners) and the part of the picture the board is fitted to (frameK of its height)
const boardBox = (page) => page.evaluate(() => {
  const D = window.Board3D.debug, p = [[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([x, z]) => D.project(x, 0, z)), c = document.querySelector('.b3dcanvas').getBoundingClientRect();
  return { x: Math.min(...p.map((q) => q.x)), r: Math.max(...p.map((q) => q.x)), y: Math.min(...p.map((q) => q.y)), b: Math.max(...p.map((q) => q.y)), pic: { x: c.left, y: c.top, r: c.right, b: c.bottom, fb: c.top + c.height * D.cam().frame } };
});
// A square on screen: its four corners and middle, whether it is all in the picture and clear of the bubble, Rani's picture, the
// name line and the bottom row, and a point in it that no other piece's tag covers (its middle when it can)
const sqSpot = (page, sq) => page.evaluate((sq) => {
  const D = window.Board3D.debug, f = sq.charCodeAt(0) - 97, k = +sq[1], at = (i, j) => D.project(f - 4 + i, 0, 4 - k + j);
  const on = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const bx = (s) => { const e = document.querySelector(s); if (!on(e)) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
  const c = bx('.b3dcanvas'), over = ['#coachStrip .bub', '#fullRani', '#pieceLine'].map(bx).concat([...document.querySelectorAll('button, a')].filter((e) => on(e) && !e.closest('.b3d')).map((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; })).filter(Boolean);
  const inPic = (p) => p.x >= c.x - 0.5 && p.x <= c.r + 0.5 && p.y >= c.y - 0.5 && p.y <= c.b + 0.5, clear = (p) => over.every((b) => !(p.x > b.x && p.x < b.r && p.y > b.y && p.y < b.b));
  const corners = [at(0, 0), at(1, 0), at(0, 1), at(1, 1)], mid = at(0.5, 0.5);
  const tags = D.tags().filter((t) => t.visible && !t.gone && t.sq !== sq), free = (p) => tags.every((t) => Math.hypot(t.sx - p.x, t.sy - p.y) > t.sr + 3);
  let pt = null; for (const [i, j] of [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.7], [0.3, 0.7], [0.7, 0.7], [0.5, 0.3], [0.3, 0.3], [0.7, 0.3]]) { const p = at(i, j); if (inPic(p) && clear(p) && free(p)) { pt = p; break; } }
  return { all: corners.every(inPic), midOk: inPic(mid) && clear(mid), cornersClear: corners.every(clear), mid, pt };
}, sq);

const cases = [
  // ---------- criteria 1 to 4: where things are, measured against main ----------
  ['C1 to C4: upright, the picture runs from the top line to the bottom row; at zoom 1 the board, the squares under the bubble and the gesture line are where main had them (both sides); sideways and wide unchanged', async (vp) => {
    let page;
    const out = {};
    for (const size of sizes(vp)) {
      if (page) await page.context().close();
      const what = tag(size);
      // the gesture line shows once, on the first 3D board (no "seen" key): measured first, while it is up
      page = await open(vp, size, { ls: { [KFS]: 'true' } });
      await page.waitForFunction(() => { const h = document.getElementById('hint3d'); return !!h && !h.hidden && h.getClientRects().length > 0; }, null, { timeout: 10000 });
      const a = await snap(page);
      await reply(page);
      const w = await snap(page);
      await flip(page);
      const b = await snap(page);
      out[what] = { host: a.host, line: a.line, w: { sq: w.sq, cover: w.cover }, b: { sq: b.sq, cover: b.cover } };
      notes.push(what + ': host ' + JSON.stringify(Object.values(a.host).map(fx)) + ', bottom row from ' + fx(a.row.y) + ', line ' + JSON.stringify(Object.values(a.line).map(fx)) + ', a1 ' + w.sq.a1.map(fx) + ', bubble over ' + w.cover.length + ' / ' + b.cover.length + ' squares (White / Black), bubble ' + (w.bub ? fx(w.bub.y) + '-' + fx(w.bub.b) : 'none'));
      if (WRITE) continue;
      const base = BASE[what];
      assert.ok(base, what + ': u6-before.json has main’s numbers');
      if (UP(size)) {
        // C1 (U6-D2): from under the top line down to the bottom row
        near(a.host.y, a.top.b, 1, 'C1 ' + what + ': the 3D picture starts at the top line’s lower edge');
        near(a.host.b, a.row.y, 1, 'C1 ' + what + ': it ends at the bottom row’s upper edge');
        near(a.host.x, 0, 0.5, 'C1 ' + what + ': from the left edge'); near(a.host.r, a.vw, 0.5, 'C1 ' + what + ': to the right edge');
        assert.deepEqual([a.cv.y, a.cv.b], [a.host.y, a.host.b], 'C1 ' + what + ': the canvas fills it');
      } else boxNear(a.host, base.host, 'sideways and wide: the 3D picture is where it was ' + what);
      // C2 (U6-D3): the board at zoom 1, unturned, from both sides, is where main drew it
      for (const side of ['w', 'b']) for (const q of ['a1', 'h1', 'a8', 'h8']) {
        const now = (side === 'w' ? w : b).sq[q], was = base[side].sq[q];
        assert.ok(Math.abs(now[0] - was[0]) <= 1 && Math.abs(now[1] - was[1]) <= 1, 'C2 ' + what + ' ' + (side === 'w' ? 'White' : 'Black') + ': ' + q + ' is at ' + now.map(fx) + ', main had ' + was.map(fx));
      }
      // C3: the bubble and Rani's picture lie over no square they did not lie over on main (main: none)
      for (const side of ['w', 'b']) { const extra = (side === 'w' ? w : b).cover.filter((q) => base[side].cover.indexOf(q) < 0); assert.deepEqual(extra, [], 'C3 ' + what + ' ' + side + ': the bubble covers squares main did not'); }
      // C4: the gesture line is where it was (upright: under the board's letters, never under the bubble; sideways: U5-D11)
      boxNear(a.line, base.line, 'C4 ' + what + ': the gesture line');
      if (UP(size) && w.bub) assert.ok(a.line.b <= w.bub.y + 0.5, 'C4 ' + what + ': the line is above the bubble: ' + JSON.stringify([a.line, w.bub]));
    }
    if (WRITE) { const all = fs.existsSync(BASE_FILE) ? JSON.parse(fs.readFileSync(BASE_FILE, 'utf8')) : {}; Object.assign(all, out); fs.writeFileSync(BASE_FILE, JSON.stringify(all, null, 1) + '\n'); notes.push('wrote ' + Object.keys(out).join(', ') + ' to u6-before.json'); }
    return page;
  }],
  // ---------- criterion 5: taps around the bubble (real touches) ----------
  ['C5: a square the bubble does not cover takes its tap; a tap on the bubble hides the words; a drag that starts on the bubble does not turn the board', async (vp) => {
    if (!UP(vp)) return { skip: 'upright: the bubble lies on the picture only there' };
    let page;
    for (const size of [sizes(vp)[0], sizes(vp)[sizes(vp).length - 1]]) {
      if (page) await page.context().close();
      const what = tag(size);
      // the classic set: a tapped piece has no name line, so the bubble keeps its words while the squares are tapped
      page = await open(vp, size, { touch: true, set: 'classic' });
      await reply(page);
      const c0 = await cam(page), list = await free(page);
      assert.ok(list.length >= 4, what + ': pieces to tap: ' + JSON.stringify(list));
      for (const p of [list[0], list[list.length - 1]]) {
        await tap(page, Math.round(p.x), Math.round(p.y));
        assert.equal(await st(page, 'sel'), p.sq, what + ': a tap on ' + p.sq + ' picks it');
      }
      const sel = await st(page, 'sel');
      assert.equal(await page.evaluate(() => { const b = document.querySelector('#coachStrip .bub'); return !!b && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden'; }), true, what + ': the bubble is up');
      const bub = await page.evaluate(() => { const b = document.querySelector('#coachStrip .bub').getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; });
      // a drag that starts on the bubble, up over the picture
      const sx = Math.round((bub.x + bub.r) / 2), sy = Math.round(bub.y + 12);
      await touch(page, 'touchStart', [[sx, sy]]); for (let i = 1; i <= 6; i++) await touch(page, 'touchMove', [[sx + 10 * i, sy - 30 * i]]); await touch(page, 'touchEnd', []);
      const c1 = await cam(page);
      assert.deepEqual([c1.az, c1.pol, c1.zoom], [c0.az, c0.pol, c0.zoom], what + ': a drag that starts on the bubble does not turn the board');
      assert.equal(await resetOn(page), false, what + ': nor show Reset view');
      // a tap on the bubble's words hides them, as today, and picks nothing
      await tap(page, sx, sy);
      assert.equal(await page.evaluate(() => document.getElementById('coachStrip').classList.contains('away')), true, what + ': a tap on the bubble hides the words');
      assert.equal(await st(page, 'sel'), sel, what + ': and does not touch the board');
    }
    return page;
  }],
  // ---------- criterion 6: how close a pinch goes ----------
  ['C6: in full screen a pinch zooms in to 0.45, the normal box stops at 0.6; Reset view returns to 1', async (vp) => {
    const size = sizes(vp)[0], what = tag(size);
    const page = await open(vp, size, { touch: true });
    const mid = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height * 0.35)]; });
    await two(page, [mid[0] - 30, mid[1]], [mid[0] + 30, mid[1]], 0, 0, 90, 8);
    let c = await cam(page);
    assert.equal(c.zoom, 0.45, what + ', full screen: a wide pinch stops at 0.45');
    assert.equal(await resetOn(page), true, what + ': Reset view shows');
    await pressReset(page); c = await cam(page);
    assert.deepEqual([c.zoom, c.turned], [1, false], what + ': Reset view returns to 1');
    // the normal box: as before, 0.6
    await page.locator('#fullExit').click(); await page.waitForFunction(() => !document.documentElement.dataset.fs); await fits(page); await idle3d(page);
    const nm = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; });
    await two(page, [nm[0] - 30, nm[1]], [nm[0] + 30, nm[1]], 0, 0, 90, 8);
    c = await cam(page);
    assert.deepEqual([c.fit, c.zoom], ['normal', 0.6], what + ', normal box: a wide pinch stops at 0.6');
    await pressReset(page); c = await cam(page);
    assert.deepEqual([c.zoom, c.turned], [1, false], what + ', normal box: Reset view returns to 1');
    return page;
  }],
  // ---------- criterion 7: the two-finger slide ----------
  ['C7: two fingers that move together slide the zoomed picture; a tap after it picks the square under the finger; the board stops at the picture’s edges; no slide at zoom 1; Reset view clears it; nothing of it is left in the normal box', async (vp) => {
    const size = sizes(vp)[0], what = tag(size);
    const page = await open(vp, size, { touch: true });
    const pic = () => page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; });
    const P = await pic(), m = [Math.round(P.x + P.w / 2), Math.round(P.y + Math.min(P.h, P.w) * 0.45)];
    const start = await snap(page);
    // at zoom 1 two fingers that move together do not slide the picture
    await two(page, [m[0] - 40, m[1]], [m[0] + 40, m[1]], 60, 20, 0, 6);
    let s = await snap(page);
    assert.deepEqual([s.cam.zoom, s.sq.a1.map(fx), s.sq.h8.map(fx)], [1, start.sq.a1.map(fx), start.sq.h8.map(fx)], what + ': no slide at zoom 1');
    // zoom in (a pinch), then slide: e4 follows the fingers
    await two(page, [m[0] - 40, m[1]], [m[0] + 40, m[1]], 0, 0, 30, 6);
    const z = await snap(page);
    assert.ok(z.cam.zoom < 0.75, what + ': zoomed in: ' + z.cam.zoom);
    const e0 = await page.evaluate(() => window.Board3D.screenOf('e4'));
    await two(page, [m[0] - 50, m[1]], [m[0] + 50, m[1]], 48, -30, 0, 8);
    s = await snap(page);
    const e1 = await page.evaluate(() => window.Board3D.screenOf('e4'));
    near(s.cam.zoom, z.cam.zoom, 1e-9, what + ': the slide does not zoom');
    near(e1.x - e0.x, 48, 1, what + ': the picture moves across with the fingers'); near(e1.y - e0.y, -30, 1, what + ': and up');
    assert.equal(await resetOn(page), true, what + ': Reset view shows while the picture is slid');
    // a tap after the slide picks the square under the finger
    const list = await free(page);
    assert.ok(list.length, what + ': a piece to tap after the slide');
    const p = list[0];
    await tap(page, Math.round(p.x), Math.round(p.y));
    assert.equal(await st(page, 'sel'), p.sq, what + ': after the slide a tap on ' + p.sq + ' (at ' + fx(p.x) + ',' + fx(p.y) + ') picks it');
    // the limit (U6-D5, fix round 1, fix 2): slid far to the right and down, the board stops with its left and top edges at the
    // picture's; far to the left and up, with its right edge at the picture's and its lower edge at the lower edge of the part
    // the board is fitted to (upright: clear of the bubble). It never leaves the picture.
    for (const [dx, dy, edge] of [[1, 1, 'right and down'], [-1, -1, 'left and up']]) {
      for (let i = 0; i < 7; i++) await two(page, [m[0] - 40 - dx * 120, m[1] - dy * 60], [m[0] + 40 - dx * 120, m[1] - dy * 60], dx * 240, dy * 120, 0, 8);
      const bb = await boardBox(page);
      if (dx > 0) { near(bb.x, bb.pic.x, 1, what + ': slid far ' + edge + ', the board’s left edge stops at the picture’s'); near(bb.y, bb.pic.y, 1, what + ': its top edge at the picture’s top'); }
      else { near(bb.r, bb.pic.r, 1, what + ': slid far ' + edge + ', the board’s right edge stops at the picture’s'); near(bb.b, bb.pic.fb, 1, what + ': its lower edge at the lower edge of the part it is fitted to'); }
    }
    // Reset view clears it: the board is back where it started
    await pressReset(page); s = await snap(page);
    assert.deepEqual([s.cam.zoom, s.cam.turned, s.cam.pan], [1, false, [0, 0]], what + ': Reset view: zoom 1, no slide');
    for (const q of ['a1', 'h8']) assert.ok(Math.abs(s.sq[q][0] - start.sq[q][0]) <= 0.5 && Math.abs(s.sq[q][1] - start.sq[q][1]) <= 0.5, what + ': ' + q + ' is back');
    // zoom 1 again (a pinch out) eases the slide back to nothing
    await two(page, [m[0] - 40, m[1]], [m[0] + 40, m[1]], 0, 0, 30, 6);
    await two(page, [m[0] - 50, m[1]], [m[0] + 50, m[1]], -60, 40, 0, 6);
    assert.notDeepEqual((await cam(page)).pan, [0, 0], what + ': slid again');
    await two(page, [m[0] - 60, m[1]], [m[0] + 60, m[1]], 0, 0, -38, 6);
    await idle3d(page); s = await snap(page);
    assert.ok(s.cam.zoom >= 1, what + ': pinched back out: ' + s.cam.zoom);
    assert.deepEqual(s.cam.pan, [0, 0], what + ': at zoom 1 or further out the slide eases back to nothing');
    // leaving full screen with a slide on: the normal box has none; there two fingers that move together do not slide either
    await two(page, [m[0] - 40, m[1]], [m[0] + 40, m[1]], 0, 0, 50, 6);
    await two(page, [m[0] - 50, m[1]], [m[0] + 50, m[1]], 50, 30, 0, 6);
    assert.notDeepEqual((await cam(page)).pan, [0, 0], what + ': slid before leaving');
    await page.locator('#fullExit').click(); await page.waitForFunction(() => !document.documentElement.dataset.fs); await fits(page); await idle3d(page);
    let n = await cam(page);
    assert.deepEqual([n.fit, n.pan, n.view[2]], ['normal', [0, 0], 0], what + ': no slide in the normal box after leaving full screen');
    assert.ok(n.zoom >= 0.6, what + ': the zoom is inside the normal box’s range: ' + n.zoom);
    const nm = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; });
    await two(page, [nm[0] - 40, nm[1]], [nm[0] + 40, nm[1]], 50, 20, 0, 6);
    n = await cam(page); assert.deepEqual([n.pan, n.view[2]], [[0, 0], 0], what + ': the normal box does not slide');
    // 2D and back: full screen, slide, the flat board, leave full screen, the 3D view again: no slide in the normal box
    await pressReset(page);
    await page.locator('#fullBtn').click(); await page.waitForFunction(() => document.documentElement.dataset.fs === '1'); await fits(page); await idle3d(page);
    await two(page, [m[0] - 40, m[1]], [m[0] + 40, m[1]], 0, 0, 50, 6);
    await two(page, [m[0] - 50, m[1]], [m[0] + 50, m[1]], -50, 30, 0, 6);
    assert.notDeepEqual((await cam(page)).pan, [0, 0], what + ': slid again in full screen');
    await page.locator('#v3dBtn').click(); await page.waitForFunction(() => !document.getElementById('board').classList.contains('is3d'));
    await page.locator('#fullExit').click(); await page.waitForFunction(() => !document.documentElement.dataset.fs);
    await page.locator('#v3dBtn').click(); await wait3d(page); await fits(page); await idle3d(page);
    n = await cam(page);
    assert.deepEqual([n.fit, n.pan, n.view[2]], ['normal', [0, 0], 0], what + ': 2D and back: no slide in the normal box');
    return page;
  }],
  // ---------- criterion 8: what lies near the picture ----------
  ['C8: Rani’s cheer stars, Reset view, "thinking" and a move preview’s label lie over no square, button or word with the taller picture', async (vp) => {
    const size = sizes(vp)[0], what = tag(size);
    const page = await open(vp, size, { touch: true });
    await reply(page);
    const sqUnder = (bx) => squaresUnder(page, bx);
    // the stars: none on a square, a button, a picture or a word (how many: F1). Upright phones: 4 or more at the board's own
    // view (U3 fix round 2, Q6)
    let s = await burst(page);
    notes.push('C8 ' + what + ': ' + s.stars.length + ' stars in full screen 3D at the board’s own view');
    assert.deepEqual([await onSquares(page, s.stars), s.onControl, s.onWord], [0, 0, 0], what + ': no star on a square, a button, a picture or a word: ' + JSON.stringify(s));
    if (UP(size)) assert.ok(s.stars.length >= 4, what + ': 4 stars or more on an upright phone: ' + s.stars.length);
    // Reset view (after a pinch and a slide), in the top line, over no square; the stars still on no square
    const P = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height * 0.35)]; });
    await two(page, [P[0] - 30, P[1]], [P[0] + 30, P[1]], 0, 0, 60, 6);
    await two(page, [P[0] - 40, P[1]], [P[0] + 40, P[1]], -40, 60, 0, 6);
    s = await burst(page);
    notes.push('C8 ' + what + ': ' + s.stars.length + ' stars zoomed in and slid');
    assert.deepEqual([await onSquares(page, s.stars), s.onControl, s.onWord], [0, 0, 0], what + ', zoomed in and slid: no star on a square, a button or a word: ' + JSON.stringify(s));
    const top = await page.evaluate(() => { const b = document.getElementById('fullTop').getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; });
    const rv = await page.evaluate(() => { const b = document.getElementById('resetView').getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; });
    assert.ok(rv.y >= top.y - 0.5 && rv.b <= top.b + 0.5, what + ': Reset view is in the top line: ' + JSON.stringify([rv, top]));
    assert.deepEqual(await sqUnder([rv]), [], what + ': Reset view lies over no square, zoomed in');
    await pressReset(page);
    // "thinking", while the engine thinks
    const [th] = await Promise.all([
      page.waitForFunction(() => { const t = document.getElementById('fullThink'); if (!t || !t.getClientRects().length || !window.__coach.st.busy) return false; const b = t.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; }, null, { polling: 'raf', timeout: 10000 }),
      page.evaluate(() => { window.Board3D.debug.tap('g2'); window.Board3D.debug.tap('g3'); })
    ]);
    const tb = await th.jsonValue();
    assert.ok(tb.y >= top.y - 0.5 && tb.b <= top.b + 0.5, what + ': "thinking" is in the top line');
    assert.deepEqual(await sqUnder([tb]), [], what + ': "thinking" lies over no square');
    await idle(page); await idle3d(page);
    // a move preview's label
    const CHIP = '<button type="button" class="mvc" data-from="g1" data-to="f3" data-p="n" data-c="w" data-san="Nf3" data-lab="White knight to f3" data-fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" title="Nf3: White knight to f3. Tap to see it on the board." aria-label="White knight to f3 (Nf3)"><span class="mvi"></span><span class="mvt">f3</span></button>';
    await page.waitForFunction(() => { const b = document.querySelector('#coachStrip .bub > span'); return !!b && b.getClientRects().length > 0; }, null, { timeout: 20000 });
    await page.evaluate((h) => { const s = document.createElement('span'); s.id = 'testChip'; s.innerHTML = h; document.querySelector('#coachStrip .bub > span').appendChild(s); }, CHIP);
    await page.locator('#testChip .mvc').click(); await page.waitForFunction(() => !!window.__coach.st.pv && !document.getElementById('pvTag').hidden);
    const pv = await page.evaluate(() => { const b = document.getElementById('pvTag').getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; });
    assert.ok(pv.y >= top.y - 0.5 && pv.b <= top.b + 0.5, what + ': the preview label is in the top line');
    assert.deepEqual(await sqUnder([pv]), [], what + ': the preview label lies over no square');
    return page;
  }],
  // ---------- fix round 1 ----------
  // Fix 1: the stars go around the board's part of the picture (where they went on main) at every angle; zoomed in or slid,
  // around the squares as they show. u6-before.json "stars <size>": main's counts and stars (U6_BASE=write, main's www). As many
  // as main or more, less only main's stars that would now lie on a square: main's picture ended where the board's part ends
  // and hid the zoomed squares below it, which the taller picture (U6-D2) shows. The board is at main's pixels at every zoom.
  ['F1: Rani’s cheer stars, upright: at the board’s own view, turned and at zoom 0.6 as many as on main or more (less main’s that would now lie on a square); zoomed right in and slid, none on a square; never on a square, a button, a picture or a word', async (vp) => {
    if (!UP(vp)) return { skip: 'upright phones: only there the picture runs on under the bubble' };
    let page;
    const out = {};
    for (const size of [sizes(vp)[0], ...(vp.width === 360 ? [{ width: 360, height: 640 }] : [])]) {
      if (page) await page.context().close();
      const what = tag(size), n = {};
      page = await open(vp, size, { touch: true });
      await reply(page);
      const P = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(), f = window.Board3D.debug.cam().frame || 1; return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height * f * 0.45)]; });
      const base = BASE['stars ' + what], spots = {};
      assert.ok(WRITE || (base && base.n && base.spots), what + ': u6-before.json has main’s stars');
      const check = async (k) => {
        const s = await burst(page); n[k] = s.stars.length; spots[k] = s.stars.map((b) => ({ x: fx(b.x), y: fx(b.y), r: fx(b.r), b: fx(b.b) }));
        if (SHOTS && k === 'turned') await page.screenshot({ path: path.join(SHOTS, what + '_fix1_stars_turned.png') });
        assert.deepEqual([await onSquares(page, s.stars), s.onControl, s.onWord], [0, 0, 0], what + ', ' + k + ': no star on a square, a button, a picture or a word: ' + JSON.stringify(s));
        if (WRITE || !base.spots[k]) return;
        const lost = await onSquares(page, base.spots[k]);
        notes.push('F1 ' + what + ', ' + k + ': ' + n[k] + ' stars; main ' + base.n[k] + ', of which ' + lost + ' would now lie on a square');
        if (k !== 'zoom 0.45, slid') assert.ok(n[k] >= base.n[k] - lost, what + ', ' + k + ': ' + n[k] + ' stars, main had ' + base.n[k] + ' (' + lost + ' of them would now lie on a square)');
      };
      await check('own view');
      // turned: one finger across the board
      await touch(page, 'touchStart', [P]); for (let i = 1; i <= 6; i++) await touch(page, 'touchMove', [[P[0] + 20 * i, P[1] + 5 * i]]); await touch(page, 'touchEnd', []);
      await idle3d(page);
      assert.equal((await cam(page)).turned, true, what + ': turned');
      await check('turned');
      await pressReset(page);
      // zoom 0.6: two fingers 60px apart spread to 100px
      await two(page, [P[0] - 30, P[1]], [P[0] + 30, P[1]], 0, 0, 20, 4); await idle3d(page);
      near((await cam(page)).zoom, 0.6, 1e-9, what + ': zoom 0.6');
      await check('zoom 0.6');
      // right in, and slid
      await two(page, [P[0] - 30, P[1]], [P[0] + 30, P[1]], 0, 0, 90, 8);
      await two(page, [P[0] - 40, P[1]], [P[0] + 40, P[1]], -40, 60, 0, 6); await idle3d(page);
      await check('zoom 0.45, slid');
      notes.push('F1 ' + what + ': stars ' + JSON.stringify(n));
      out['stars ' + what] = { n, spots };
    }
    if (WRITE) { const all = fs.existsSync(BASE_FILE) ? JSON.parse(fs.readFileSync(BASE_FILE, 'utf8')) : {}; Object.assign(all, out); fs.writeFileSync(BASE_FILE, JSON.stringify(all, null, 1) + '\n'); notes.push('wrote ' + Object.keys(out).join(', ') + ' to u6-before.json'); }
    return page;
  }],
  // Fix 2: the slide's limit. At zoom 0.45, from both sides, every corner square (and the one next to it) can be slid fully into
  // the picture (upright: the part the board is fitted to, above the bubble), its middle clear of the bubble and every button,
  // and a tap there is for it (its piece's name shows); pushed further, the board stays: it never leaves the picture.
  ['F2: zoomed right in, a slide brings every corner square fully into the picture, clear of the bubble and the buttons, and a tap there picks it; the board never leaves the picture (both sides)', async (vp) => {
    const size = vp.width === 360 ? { width: 360, height: 568 } : sizes(vp)[0], what = tag(size);
    const page = await open(vp, size, { touch: true, game: game([]) });
    const R = Math.round;
    for (const side of ['White', 'Black']) {
      if (side === 'Black') { await pressReset(page); await flip(page); }
      let bb = await boardBox(page);
      const C = [R((bb.pic.x + bb.pic.r) / 2), R((bb.pic.y + bb.pic.fb) / 2)], MX = Math.min(C[0] - 50, size.width - C[0] - 50), MY = Math.min(C[1] - bb.pic.y - 10, size.height - C[1] - 10);
      await two(page, [C[0] - 30, C[1]], [C[0] + 30, C[1]], 0, 0, 90, 8); await idle3d(page);
      assert.equal((await cam(page)).zoom, 0.45, what + ' ' + side + ': zoomed right in');
      for (const sq of ['a1', 'a2', 'h1', 'h2', 'a7', 'a8', 'h7', 'h8']) {
        const lim = (v, m) => Math.max(-m, Math.min(m, v));
        let s = await sqSpot(page, sq), dir = [0, 0];
        for (let i = 0; i < 12; i++) {
          const dx = lim(C[0] - s.mid.x, MX), dy = lim(C[1] - s.mid.y, MY);
          if (Math.abs(dx) + Math.abs(dy) < 2) break;
          dir = [Math.sign(dx), Math.sign(dy)];
          const was = s.mid;
          await two(page, [C[0] - 40, C[1]], [C[0] + 40, C[1]], R(dx), R(dy), 0, 4);
          s = await sqSpot(page, sq);
          if (Math.hypot(s.mid.x - was.x, s.mid.y - was.y) < 0.5) break; // the limit
        }
        // pushed on the same way as far as a stroke goes: the board stays where the limit holds it
        await two(page, [C[0] - 40, C[1]], [C[0] + 40, C[1]], R(dir[0] * MX), R(dir[1] * MY), 0, 4);
        s = await sqSpot(page, sq); bb = await boardBox(page);
        assert.ok(s.all, what + ' ' + side + ': ' + sq + ' is fully in the picture: ' + JSON.stringify(s));
        assert.ok(s.midOk, what + ' ' + side + ': ' + sq + '’s middle is on screen, clear of the bubble and every button: ' + JSON.stringify(s));
        assert.ok(bb.x <= C[0] && bb.r >= C[0] && bb.y <= C[1] && bb.b >= C[1], what + ' ' + side + ', ' + sq + ': the board has not left the picture: ' + JSON.stringify([bb, C]));
        if (sq === 'a1' && side === 'White') await shot(page, 'fix1_a1_at_045');
        assert.ok(s.pt, what + ' ' + side + ': a point of ' + sq + ' to tap');
        await page.evaluate(() => { window.__coach.st.nm = null; });
        await tap(page, R(s.pt.x), R(s.pt.y));
        assert.equal(await page.evaluate(() => (window.__coach.st.nm || {}).sq || null), sq, what + ' ' + side + ': a tap at ' + fx(s.pt.x) + ',' + fx(s.pt.y) + ' picks ' + sq);
        near((await cam(page)).zoom, 0.45, 1e-9, what + ' ' + side + ': still zoomed right in');
      }
    }
    return page;
  }],
  // Fix 3: the mouse wheel keeps 0.6 as its closest zoom in every fit (only a pinch reaches 0.45, in full screen); a wheel notch
  // in from a pinch's 0.45 does not jump
  ['F3: in full screen the wheel zooms in to 0.6, no closer; a pinch still reaches 0.45, and the wheel from there does not jump', async (vp) => {
    if (vp.width !== 915) return { skip: 'the wide screen (1280x900)' };
    const size = { width: 1280, height: 900 }, what = tag(size);
    const page = await open(vp, size, { touch: true });
    const C = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; });
    const wheel = (dy, k) => page.evaluate(([x, y, d, n]) => { for (let i = 0; i < n; i++) document.querySelector('.b3dcanvas').dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: d, clientX: x, clientY: y })); }, [C[0], C[1], dy, k]);
    await wheel(-100, 30); await frames(page);
    let c = await cam(page);
    assert.deepEqual([c.fit, c.zoom], ['full', 0.6], what + ', full screen: the wheel in as far as it goes stops at 0.6');
    await pressReset(page);
    await two(page, [C[0] - 30, C[1]], [C[0] + 30, C[1]], 0, 0, 90, 8);
    assert.equal((await cam(page)).zoom, 0.45, what + ': a pinch reaches 0.45');
    await wheel(-100, 1); assert.equal((await cam(page)).zoom, 0.45, what + ': a wheel notch in from 0.45 stays at 0.45');
    await wheel(100, 1); near((await cam(page)).zoom, 0.45 * 1.08, 1e-9, what + ': a notch out from there: 0.45 x 1.08');
    return page;
  }],
  // Fix 4: three fingers down, one lifts: the two that stay go on from where they are (start distance, start zoom and their
  // middle taken again), so their next move makes no jump in zoom or slide. Exact pointer events on the picture.
  ['F4: three fingers, one lifts: a 1px move of the two that stay changes the zoom and the slide by about nothing', async (vp) => {
    const size = sizes(vp)[0], what = tag(size);
    const page = await open(vp, size, { touch: true });
    const r = await page.evaluate(async () => {
      const cv = document.querySelector('.b3dcanvas'), b = cv.getBoundingClientRect(), D = window.Board3D.debug;
      const fr = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const ev = (type, id, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      const cx = b.left + b.width / 2, cy = b.top + b.height * 0.3, c = () => { const k = D.cam(); return { zoom: k.zoom, pan: k.pan }; };
      ev('pointerdown', 11, cx - 50, cy); ev('pointerdown', 12, cx + 50, cy); await fr();
      ev('pointermove', 11, cx - 80, cy); ev('pointermove', 12, cx + 80, cy); await fr(); // 100px apart to 160: zoom 0.625
      const z1 = c();
      ev('pointerdown', 13, cx - 100, cy + 240); await fr(); // a third finger
      ev('pointerup', 11, cx - 80, cy); await fr(); // the first lifts: 12 and 13 stay, 300px apart (not 100)
      const z2 = c();
      ev('pointermove', 13, cx - 100, cy + 241); await fr(); // 1px
      const z3 = c();
      ev('pointerup', 12, cx + 80, cy); ev('pointerup', 13, cx - 100, cy + 241); await fr();
      return { z1, z2, z3 };
    });
    notes.push('F4 ' + what + ': ' + JSON.stringify(r));
    assert.ok(r.z1.zoom < 1, what + ': zoomed in by the pinch: ' + r.z1.zoom);
    near(r.z3.zoom, r.z2.zoom, 0.01, what + ': after a finger lifts, a 1px move does not jump the zoom');
    near(r.z3.pan[0], r.z2.pan[0], 1, what + ': nor slide the picture across'); near(r.z3.pan[1], r.z2.pan[1], 1, what + ': nor down');
    return page;
  }],
  // Fix 7: a tap during the slide's ease-back (zoom 1 again) is for the square that was under the finger when it pressed, as a
  // press during Reset view's glide (FS-D28). Exact pointer events.
  ['F7: a tap while the slide eases back picks the square that was under the finger at the press', async (vp) => {
    const size = sizes(vp)[0], what = tag(size);
    const page = await open(vp, size, { touch: true, game: game([]) });
    const r = await page.evaluate(async () => {
      const cv = document.querySelector('.b3dcanvas'), b = cv.getBoundingClientRect(), D = window.Board3D.debug;
      const fr = (n) => new Promise((res) => { let k = n || 2; const f = () => (k-- > 0 ? requestAnimationFrame(f) : res()); f(); });
      const ev = (type, id, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 21, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      const cx = b.left + b.width / 2, cy = b.top + b.height * 0.3;
      // pinch to 0.5, slide to the right, pinch back to 1: the ease-back starts
      ev('pointerdown', 21, cx - 50, cy); ev('pointerdown', 22, cx + 50, cy); await fr();
      ev('pointermove', 21, cx - 100, cy); ev('pointermove', 22, cx + 100, cy); await fr();
      for (let i = 1; i <= 4; i++) { ev('pointermove', 21, cx - 100 + 30 * i, cy); ev('pointermove', 22, cx + 100 + 30 * i, cy); await fr(); }
      const slid = D.cam().pan[0];
      ev('pointermove', 21, cx + 70, cy); ev('pointermove', 22, cx + 170, cy); await fr(1);
      ev('pointerup', 21, cx + 70, cy); ev('pointerup', 22, cx + 170, cy);
      // a press on a White piece in the near rows that no other piece's tag covers, as the picture is now
      const tags = D.tags().filter((t) => t.visible && !t.gone), at = (q) => window.Board3D.screenOf(q);
      const q = ['a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1'].find((s) => { const p = at(s); return p.x > b.left + 20 && p.x < b.right - 20 && p.y > b.top + 20 && p.y < b.bottom - 20 && tags.every((t) => t.sq === s || Math.hypot(t.sx - p.x, t.sy - p.y) > t.sr + 4); });
      const p0 = at(q), pan0 = D.cam().pan[0];
      window.__coach.st.nm = null;
      ev('pointerdown', 23, p0.x, p0.y); await fr(8);
      const pan1 = D.cam().pan[0], p1 = at(q), z = D.cam().zoom;
      ev('pointerup', 23, p0.x, p0.y); await fr();
      return { slid, q, pan0, pan1, moved: Math.hypot(p1.x - p0.x, p1.y - p0.y), sqw: Math.abs(at('b1').x - at('a1').x), zoom: z, nm: (window.__coach.st.nm || {}).sq || null };
    });
    notes.push('F7 ' + what + ': ' + JSON.stringify(r));
    assert.ok(r.q, what + ': a piece to press');
    assert.ok(r.zoom >= 1 && r.moved > r.sqw, what + ': the picture eased back by more than a square while the finger was down: ' + JSON.stringify(r));
    assert.equal(r.nm, r.q, what + ': the tap is for ' + r.q + ', under the finger at the press');
    return page;
  }],
  // ---------- the screenshots for the review ----------
  ['Shots: Greek Myths, full screen 3D: un-zoomed with Rani’s message, zoomed right in, slid to the a-file; light and dark', async (vp) => {
    if (!SHOTS) return { skip: 'U6_SHOTS is not set' };
    if (!UP(vp)) return { skip: 'upright phones' };
    let page;
    for (const size of [sizes(vp)[0], ...(vp.width === 360 ? [{ width: 360, height: 640 }] : [])]) for (const dark of [false, true]) {
      if (page) await page.context().close();
      page = await open(vp, size, { touch: true });
      if (dark) await page.emulateMedia({ colorScheme: 'dark' });
      await reply(page);
      const lines = await page.evaluate(() => { const b = document.querySelector('#coachStrip .bub'); const rg = document.createRange(); rg.selectNodeContents(b); const ys = new Set(); for (const q of rg.getClientRects()) if (q.width > 1) ys.add(Math.round(q.top)); return ys.size; });
      notes.push('shots ' + tag(size) + (dark ? ' dark' : ' light') + ': the bubble has ' + lines + ' lines');
      const k = dark ? 'dark' : 'light';
      await shot(page, k + '_1_unzoomed');
      const P = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + Math.min(b.height, b.width) * 0.45)]; });
      await two(page, [P[0] - 30, P[1]], [P[0] + 30, P[1]], 0, 0, 90, 8); await idle3d(page);
      await shot(page, k + '_2_zoom045');
      for (let i = 0; i < 3; i++) await two(page, [P[0] - 160, P[1]], [P[0] - 100, P[1]], 240, 0, 0, 8);
      await idle3d(page);
      await shot(page, k + '_3_slid_afile');
    }
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
