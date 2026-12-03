// E2E for slice FS2: 3D comfort (docs/specs/full-screen-board.product.md, FS-D14 to FS-D18; scenarios 8, 9 and 10; acceptance
// criteria 11 to 17). The full screen layout itself is FS1's: fs1.spec.js. Built on the helpers of g2.spec.js.
// The 3D board is measured through Board3D.debug (the camera, where a point of the board is on screen, the tags), not by
// matching pixels. Gestures are real pointer events on the canvas, with the pointer's own type (touch, pen, mouse).
// Run: FS2_VP=360 node tests/e2e/fs2.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// FS2_VP: 360 | 412 | 1280 | 915 (915 is a phone held sideways, 915x412). FS2_ONLY=<regex> runs matching cases.
// FS2_SHOTS=<dir> saves screenshots. G2_WWW=<dir> runs against another build (red runs).
// Criterion 12 (the normal 3D box draws the same picture as before): fs2-normal-before.json holds the camera of the normal box
// as the commit before this slice (a3d0ce0) placed it, at 360x800 and 1280x900, for both sides and four views, and where every
// tag of two sets was on screen. It was written by FS2_BASE=write against that build with a read-only camera probe added
// (Board3D.debug.cam, debug.project: the build itself had no way to read its camera). The camera numbers are the hard check, on
// any machine. FS2_PIX=1 also compares a hash of the canvas pixels of the opening view, for the themed sets: only on the machine
// that wrote the file (another GPU draws other pixels). Not for the classic set: the build before this slice itself drew its
// marble pieces a few pixels differently from one page load to the next (measured: old build against old build), so a hash
// proves nothing there; its camera is checked like every other set's.
const assert = require('assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const G = require('./g2.spec.js');
const { newPage, st, hist, idle, goTab, move, club, game, PH, GAME12 } = G;

const VIEWPORTS = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }, { width: 915, height: 412 }].filter((v) => !process.env.FS2_VP || String(v.width) === process.env.FS2_VP);
const ONLY = process.env.FS2_ONLY ? new RegExp(process.env.FS2_ONLY) : null;
const SHOTS = process.env.FS2_SHOTS || '';
const BASE_FILE = path.join(__dirname, 'fs2-normal-before.json');
const WRITE = process.env.FS2_BASE === 'write', PIX = process.env.FS2_PIX === '1';
const BASE = fs.existsSync(BASE_FILE) ? JSON.parse(fs.readFileSync(BASE_FILE, 'utf8')) : null;
const KHINT = 'suresh-chess-coach.hint3d', KFS = 'suresh-chess-coach.fullscreen';
// The spec's "New wording", letter for letter (FS2's two lines)
const WORDS = { reset: 'Reset view', hint: 'Drag to turn. Pinch to zoom.' };
// A device that has already seen the gesture line (every case but the gesture line's own)
const SEEN = { [KHINT]: 'true' };
const UP = (vp) => vp.height > vp.width;
const notes = [];
process.on('exit', () => { if (notes.length) console.log('\nMeasured:\n' + notes.join('\n')); });

const openGame = async (page, vp) => {
  if (PH(vp)) { await goTab(page, 'play'); await page.locator('#resumePlay .rs-go, #newBtn').first().click(); }
  await idle(page);
};
const wait3d = (page) => page.waitForFunction(() => { const b = document.getElementById('v3dBtn'); return /2D view/.test(b.textContent) && !document.querySelector('.b3d.loading') && window.Board3D && window.Board3D.debug && window.Board3D.debug.ready(); }, null, { timeout: 30000 });
const idle3d = (page) => page.waitForFunction(() => window.Board3D.debug.ready() && window.Board3D.debug.idle(), null, { timeout: 15000 });
const fits = (page) => page.waitForFunction(() => { const c = document.querySelector('.b3dcanvas'), h = document.querySelector('.b3d').getBoundingClientRect(), i = window.Board3D.debug.info(); return Math.abs(c.getBoundingClientRect().height - h.height) <= 1 && i.h > 0 && Math.abs(i.w / i.h - h.width / h.height) < 0.01; }, null, { timeout: 5000 });
const enter = async (page) => { await page.locator('#fullBtn').click(); await page.waitForFunction(() => document.documentElement.dataset.fs === '1'); await fits(page); await idle3d(page); };
const leave = async (page) => { await page.locator('#fullExit').click(); await page.waitForFunction(() => !document.documentElement.dataset.fs); await fits(page); await idle3d(page); };
// a game in the 3D view, the board on screen. o: newPage's options (set, game, touch, ls, size)
const open3d = async (vp, o) => {
  o = Object.assign({ game: GAME12, tab: 'play', v3d: true, set: 'ramayana', ls: SEEN }, o);
  const page = await newPage(vp, club(), o);
  await openGame(page, o.size || vp); await wait3d(page); await fits(page); await idle3d(page);
  return page;
};
const pickSet = async (page, id) => {
  await page.evaluate((s) => {
    if (!document.querySelector('#lookSet [data-set]')) { window.__coach.openSettings(); document.querySelector('#settingsSheet [data-act="settingsclose"]').click(); }
    document.querySelector('#lookSet [data-set="' + s + '"]').click();
  }, id);
  await page.waitForFunction((s) => window.__coach.st.theme === s && window.Board3D.debug.ready() && window.Board3D.debug.idle(), id, { timeout: 30000 });
};
const flip = async (page) => { await page.evaluate(() => document.getElementById('flipBtn').click()); await idle3d(page); };
const sets = (page) => page.evaluate(() => Object.keys(window.Avatar.SETS));
const cam = (page) => page.evaluate(() => window.Board3D.debug.cam());
const tags3d = (page) => page.evaluate(() => window.Board3D.debug.tags().filter((t) => !t.gone));
// Where the board is on screen: its height down the middle, the far and the near row's width, every far square's height,
// every tag's size (its diameter), and what is cut by the picture's edge
const measure = (page) => page.evaluate(() => {
  const D = window.Board3D.debug, P = D.project, cv = document.querySelector('.b3dcanvas').getBoundingClientRect();
  const s = window.__coach.st, white = (s.user === 'w') !== !!s.flipped, k = white ? 1 : -1; // the far row is z = -4 from White's side
  const far = P(0, 0, -4 * k), near = P(0, 0, 4 * k), sq = [];
  for (let f = -4; f < 4; f++) { const a = P(f + 0.5, 0, -4 * k), b = P(f + 0.5, 0, -3 * k); sq.push(Math.abs(b.y - a.y)); }
  const tags = D.tags().filter((t) => !t.gone && t.visible), d = tags.map((t) => 2 * t.sr), tops = D.tops ? D.tops() : [];
  // cut at the top: a figure's own highest point (from its shapes, not their boxes) or its tag is over the picture's upper edge
  const cut = tags.filter((t) => t.sy - t.sr < cv.top - 0.5).map((t) => t.sq).concat(tops.filter((t) => t.room < 0).map((t) => t.sq));
  return { canvas: [cv.width, cv.height], boardH: near.y - far.y, nearW: Math.abs(P(4, 0, 4 * k).x - P(-4, 0, 4 * k).x), farW: Math.abs(P(4, 0, -4 * k).x - P(-4, 0, -4 * k).x), farSq: Math.min(...sq), tagMin: Math.min(...d), tagMax: Math.max(...d), tags: tags.length, cut,
    top: Math.min(...tags.map((t) => t.sy - t.sr - cv.top), ...tops.map((t) => t.room)), edge: [far.y - cv.top, cv.bottom - near.y] };
});
const fx = (n) => +n.toFixed(1);
const position = (page) => page.evaluate(() => { const g = new window.Chess(); window.__coach.hist().forEach((m) => g.move(m)); const out = []; g.SQUARES.forEach((s) => { const p = g.get(s); if (p) out.push({ sq: s, color: p.color, type: p.type }); }); return out; });
const nearBox = (t, b) => Math.hypot(Math.max(b.l - t.sx, 0, t.sx - b.r), Math.max(b.t - t.sy, 0, t.sy - b.b));
const insideTag = (t) => t.sx - t.sr >= t.rect.left - 0.5 && t.sx + t.sr <= t.rect.right + 0.5 && t.sy - t.sr >= t.rect.top - 0.5 && t.sy + t.sr <= t.rect.bottom + 0.5;
// The tag margin rule of the set specs (h3d.spec.js tagsOk): one tag per piece, drawn, for its role, facing the player, touching
// its own piece (the union of the piece's part boxes), in front of it and inside the picture. FS2 adds: no figure is cut at the top
// (its highest point on screen, from the shapes' own points: Board3D.debug.tops), with at least 2px to spare.
async function tagsOk(page, why) {
  const list = await tags3d(page), pos = await position(page);
  assert.equal(list.length, pos.length, why + ': one tag per piece');
  for (const t of list) {
    const want = pos.find((q) => q.sq === t.sq);
    assert.ok(want && want.type === t.role && want.color === t.color, why + ' ' + t.sq + ': the tag is for the piece');
    assert.equal(t.visible, true, why + ' ' + t.sq + ': drawn');
    assert.ok(t.facing > 0.9999, why + ' ' + t.sq + ': faces the camera');
    assert.ok(nearBox(t, t.box) <= t.sr * 1.2, why + ' ' + t.sq + ': touching its own piece');
    assert.ok(t.depth < t.pdepth, why + ' ' + t.sq + ': in front of its own piece');
    assert.ok(insideTag(t), why + ' ' + t.sq + ': inside the 3D picture: ' + JSON.stringify([fx(t.sx), fx(t.sy), fx(t.sr), t.rect]));
  }
  for (const t of await page.evaluate(() => window.Board3D.debug.tops())) assert.ok(t.room >= 2, why + ' ' + t.sq + ': the figure is not cut at the top: ' + fx(t.room) + 'px of room');
  return list;
}
const VIEWS = [[-1.2, 0.28], [1.2, 0.28], [-1.2, 1.12], [1.2, 1.12], [0, 1.12], [0, 0.28], [0.6, 0.7], [-0.6, 0.85]];
// A press on the canvas with its pointer type. pts: [[x, y], ...]: down on the first, a move to each next, up on the last.
const ptr = (page, type, pts, o) => page.evaluate(([t, p, opt]) => {
  const cv = document.querySelector('.b3dcanvas');
  const ev = (n, q) => cv.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, pointerId: opt.id || 7, pointerType: t, isPrimary: true, clientX: q[0], clientY: q[1], button: 0, buttons: n === 'pointerup' ? 0 : 1 }));
  ev('pointerdown', p[0]); for (const q of p.slice(1)) ev('pointermove', q); if (!opt.hold) ev('pointerup', p[p.length - 1]);
}, [type, pts, o || {}]);
const scr = (page, sq) => page.evaluate((s) => window.Board3D.screenOf(s), sq);
// a square of the player's own that is on screen at (x, y): its middle
const reset = (page) => page.evaluate(() => {
  const b = [...document.querySelectorAll('.b3d button')].find((e) => /Reset view/.test(e.textContent)), cv = document.querySelector('.b3dcanvas');
  if (!b) return null;
  const on = b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden', r = b.getBoundingClientRect(), c = cv.getBoundingClientRect(), mid = on ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
  return { on, tag: b.tagName, type: b.type, text: b.textContent.trim(), label: b.getAttribute('aria-label'), tab: b.tabIndex, x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, cv: { x: c.left, y: c.top, r: c.right, b: c.bottom }, hit: !!mid && b.contains(mid), focus: document.activeElement === b };
});
const hint = (page) => page.evaluate((txt) => {
  const e = [...document.querySelectorAll('.b3d *')].find((x) => !x.children.length && x.textContent.trim() === txt && x.tagName !== 'BUTTON');
  if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null;
  const r = e.getBoundingClientRect(), c = document.querySelector('.b3d').getBoundingClientRect(), cs = getComputedStyle(e);
  return { text: e.textContent, x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, host: { x: c.left, y: c.top, r: c.right, b: c.bottom }, pe: cs.pointerEvents, color: cs.color, bg: cs.backgroundColor, size: parseFloat(cs.fontSize), loading: !!document.querySelector('.b3d.loading'), under: (document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) || {}).className || '' };
}, WORDS.hint);
const live = (page) => page.evaluate((txt) => [...document.querySelectorAll('[aria-live="polite"], [role="status"]')].filter((e) => e.textContent.trim() === txt).length, WORDS.hint);
const rgba = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s).pop().split(',').map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] == null ? 1 : m[3] }; };
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const camEq = (a, b, why, tol) => {
  for (const k of ['pos', 'quat', 'proj']) for (let i = 0; i < b[k].length; i++) assert.ok(Math.abs(a[k][i] - b[k][i]) <= (tol || 1e-9), why + ': the camera’s ' + k + '[' + i + '] is ' + a[k][i] + ', was ' + b[k][i]);
  assert.deepEqual(a.view, b.view, why + ': the picture’s offset'); assert.deepEqual([a.w, a.h], [b.w, b.h], why + ': the canvas size');
};
const shot = async (page, name) => { if (!SHOTS) return; await page.waitForTimeout(300); const v = page.viewportSize(); await page.screenshot({ path: path.join(SHOTS, v.width + 'x' + v.height + '_' + name + '.png') }); };
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
// n frames forced through the drawing (the camera placed, the scene drawn, the frame finished), each one timed
const frames = (page, n) => page.evaluate((k) => { const D = window.Board3D.debug; if (D.frames) return D.frames(k); const a = []; for (let i = 0; i < k; i++) a.push(D.bench(1, true)); return a; }, n);
const START = game([]);
const BASE_VIEWS = [[0, 0.6], [0.6, 0.8], [-1.2, 0.28], [1.2, 1.12]];
// The normal box as it is drawn now: the camera at four views from this side, and (tags: true) every tag at the opening view
const snapNormal = async (page, withTags) => {
  const out = { cam: {}, pix: '' };
  for (const v of BASE_VIEWS) {
    const url = await page.evaluate(([a, p]) => { window.Board3D.debug.view(a, p); return document.querySelector('.b3dcanvas').toDataURL('image/png'); }, v);
    const c = await cam(page);
    out.cam[v.join(',')] = { pos: c.pos, quat: c.quat, proj: c.proj, view: c.view, w: c.w, h: c.h };
    // the pixels of the opening view only: at the turned views the old build itself draws a few pixels differently from one page load to the next
    if (v === BASE_VIEWS[0]) out.pix = crypto.createHash('sha1').update(url).digest('hex');
  }
  await page.evaluate(() => window.Board3D.debug.view(0, 0.6));
  if (withTags) out.tags = (await tags3d(page)).map((t) => [t.sq, +t.sx.toFixed(3), +t.sy.toFixed(3), +t.sr.toFixed(3), t.side, t.visible ? 1 : 0]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return out;
};
const TAG_SETS = ['ramayana', 'heroes'];

const cases = [
  // ---------- criterion 11, FS-D14: the full screen camera fit ----------
  ['C11: full screen 3D at 360x800: the board is at least 300px tall, no far square is under 30px tall, every tag is at least 16px, from both sides, for every set', async (vp) => {
    if (vp.width !== 360) return newPage(vp, club(), {});
    const page = await open3d(vp, {});
    const before = await measure(page);
    await shot(page, 'normal-ramayana');
    await enter(page);
    const check = async (pg, what) => {
      const m = await measure(pg);
      assert.ok(m.boardH >= 300, what + ': the board is at least 300px tall on screen: ' + fx(m.boardH));
      assert.ok(m.farSq >= 30, what + ': no far square is under 30px tall: ' + fx(m.farSq));
      assert.ok(m.tagMin >= 16, what + ': every tag is at least 16px: ' + fx(m.tagMin));
      assert.ok(m.nearW >= m.canvas[0] * 0.97 && m.nearW <= m.canvas[0] + 0.5, what + ': the board fills the width: ' + fx(m.nearW) + ' of ' + m.canvas[0]);
      assert.deepEqual(m.cut, [], what + ': no figure or tag is cut at the top');
      return m;
    };
    let m = await check(page, 'Ramayana, mid-game, White’s side');
    assert.ok(m.boardH >= before.boardH + 40 && m.farSq > before.farSq + 5 && m.tagMin > before.tagMin, 'S1: clearly bigger than the normal box: ' + JSON.stringify([fx(before.boardH), fx(m.boardH), fx(before.farSq), fx(m.farSq), fx(before.tagMin), fx(m.tagMin)]));
    notes.push('360x800 normal box (Ramayana, mid-game): canvas ' + before.canvas.join('x') + ', board ' + fx(before.boardH) + 'px tall, smallest far square ' + fx(before.farSq) + 'px tall, tags ' + fx(before.tagMin) + ' to ' + fx(before.tagMax) + 'px');
    notes.push('360x800 full screen (Ramayana, mid-game): canvas ' + m.canvas.join('x') + ', board ' + fx(m.boardH) + 'px tall, smallest far square ' + fx(m.farSq) + 'px tall, tags ' + fx(m.tagMin) + ' to ' + fx(m.tagMax) + 'px, far row ' + fx(m.farW) + 'px wide, near row ' + fx(m.nearW) + 'px');
    await shot(page, 'full-ramayana');
    await flip(page); await check(page, 'Ramayana, mid-game, Black’s side'); await flip(page);
    // every set at the opening position (all 32 pieces, the far row full), from both sides
    await page.context().close();
    const p2 = await open3d(vp, { game: START });
    await enter(p2);
    let worst = { tagMin: 99 };
    for (const id of (await sets(p2)).filter((s) => s !== 'classic')) {
      await pickSet(p2, id);
      for (const side of ['White', 'Black']) { const q = await check(p2, id + ', opening, ' + side + '’s side'); if (q.tagMin < worst.tagMin) worst = Object.assign({ id, side }, q); await flip(p2); }
    }
    notes.push('360x800 full screen, every themed set at the opening, both sides: the smallest tag of all is ' + fx(worst.tagMin) + 'px (' + worst.id + ', ' + worst.side + ')');
    return p2;
  }],
  ['C11: the tag margin rule holds in full screen at this size: every set from both sides at the fit’s own view, and turned to every limit; no figure is cut at the top', async (vp) => {
    const sizes = vp.width === 360 ? [vp, { width: 360, height: 640 }, { width: 360, height: 568 }] : [vp];
    let page;
    for (const size of sizes) {
      if (page) await page.context().close();
      const what = size.width + 'x' + size.height;
      page = await open3d(vp, { game: START, size });
      await enter(page);
      assert.equal((await cam(page)).fit, 'full', what + ': the full screen fit');
      for (const id of (await sets(page)).filter((s) => s !== 'classic')) {
        await pickSet(page, id);
        for (const side of ['White', 'Black']) {
          await tagsOk(page, what + ' ' + id + ' ' + side);
          if (TAG_SETS.indexOf(id) > -1) {
            for (const [az, pol] of VIEWS) { await page.evaluate(([a, p]) => window.Board3D.debug.view(a, p), [az, pol]); const list = await tags3d(page); for (const t of list) assert.ok(insideTag(t), what + ' ' + id + ' ' + side + ' turned ' + az + ', ' + pol + ' ' + t.sq + ': the tag is inside the 3D picture'); }
            await page.evaluate(() => window.Board3D.resetView()); await idle3d(page);
          }
          await flip(page);
        }
      }
      const m = await measure(page);
      notes.push(what + ' full screen (opening, last set): canvas ' + m.canvas.map(fx).join('x') + ', board ' + fx(m.boardH) + 'px tall, smallest far square ' + fx(m.farSq) + 'px, tags ' + fx(m.tagMin) + ' to ' + fx(m.tagMax) + 'px, room above the tallest figure or tag ' + fx(m.top) + 'px');
    }
    return page;
  }],
  ['C11, FS-D14: the fit is told, not guessed: full screen has its own camera, the switch keeps it, leaving gives the normal camera back; the player’s turn and zoom ride on both', async (vp) => {
    const page = await open3d(vp, {});
    const n0 = await cam(page);
    assert.equal(n0.fit, 'normal', 'the normal box uses the normal fit'); assert.equal(n0.fov, 32); assert.ok(Math.abs(n0.pol - 0.6) < 1e-12 && n0.az === 0 && n0.zoom === 1, 'today’s opening view');
    await enter(page);
    const f0 = await cam(page), m = await measure(page);
    assert.equal(f0.fit, 'full', 'full screen uses its own fit');
    assert.ok(f0.pol < n0.pol - 0.1, 'the camera looks from higher up: ' + f0.pol + ' vs ' + n0.pol);
    assert.ok(m.farW / m.nearW > 0.84, 'the far rows are taller and wider: the far row is ' + fx(m.farW) + ' of ' + fx(m.nearW));
    assert.ok(m.nearW >= m.canvas[0] * (UP(vp) ? 0.97 : 0.9), 'the board fills the width: ' + fx(m.nearW) + ' of ' + fx(m.canvas[0]));
    assert.deepEqual(m.cut, [], 'nothing is cut at the top');
    // the switch to the flat board and back keeps the full fit (scenario 3)
    await page.locator('#v3dBtn').click(); await page.waitForFunction(() => !document.getElementById('board').classList.contains('is3d'));
    await page.locator('#v3dBtn').click(); await wait3d(page); await fits(page); await idle3d(page);
    camEq(await cam(page), f0, 'after 2D and back in full screen');
    // the player turns and zooms on top of the fit
    const c = await page.evaluate(() => { const r = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await ptr(page, 'mouse', [c, [c[0] + 30, c[1] - 10], [c[0] + 60, c[1] - 20]]);
    await page.evaluate(([x, y]) => document.querySelector('.b3dcanvas').dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -100, clientX: x, clientY: y })), c);
    const f1 = await cam(page);
    assert.ok(Math.abs(f1.az - -0.48) < 1e-9 && Math.abs(f1.pol - (f0.pol + 0.12)) < 1e-9 && Math.abs(f1.zoom - 0.93) < 1e-9, 'full screen: a drag turns and a wheel zooms from the fit’s view: ' + JSON.stringify([f1.az, f1.pol, f1.zoom]));
    // leaving keeps the player's own turn and zoom, on the normal fit
    await leave(page);
    const n1 = await cam(page);
    assert.equal(n1.fit, 'normal'); assert.equal(n1.fov, 32);
    assert.ok(Math.abs(n1.az - f1.az) < 1e-9 && Math.abs(n1.zoom - f1.zoom) < 1e-9 && Math.abs(n1.pol - (0.6 + 0.12)) < 1e-9, 'the turn and zoom are kept, from the normal fit’s view: ' + JSON.stringify([n1.az, n1.pol, n1.zoom]));
    await page.evaluate(() => window.Board3D.resetView()); await idle3d(page);
    camEq(await cam(page), n0, 'Reset view in the normal box: today’s camera');
    await enter(page); camEq(await cam(page), f0, 'and full screen again: its own camera');
    return page;
  }],
  // ---------- criterion 12: the normal box draws the same picture ----------
  ['C12: the normal 3D box places its camera exactly as before for every set, from both sides, at four views; the tags of two sets are where they were; a visit to full screen changes nothing', async (vp) => {
    if (vp.width !== 360 && vp.width !== 1280) return newPage(vp, club(), {});
    const page = await open3d(vp, { game: START, set: 'ramayana' });
    // the marble board (and the classic pieces) come from a model file, a moment after the first picture: wait until the model
    // is in and the picture has stood still for two seconds. The classic set is taken last.
    await page.waitForLoadState('networkidle');
    const pic = () => page.evaluate(() => { window.Board3D.debug.view(0, 0.6); return document.querySelector('.b3dcanvas').toDataURL('image/png'); });
    const still = async () => { for (let i = 0, last = '', same = 0; i < 40 && same < 4; i++) { await page.waitForTimeout(500); const u = await pic(); same = u === last ? same + 1 : 0; last = u; } };
    await still();
    const all = await sets(page), key = String(vp.width), now = { cam: {}, tags: {}, pix: {} }, other = [];
    for (const id of all.filter((x) => x !== 'classic').concat('classic')) {
      if (id !== 'ramayana') await pickSet(page, id);
      if (id === 'classic') await still(); else await page.waitForTimeout(150);
      for (const side of ['w', 'b']) {
        const s = await snapNormal(page, TAG_SETS.indexOf(id) > -1);
        if (!now.cam[side]) now.cam[side] = s.cam;
        now.pix[id + side] = s.pix;
        if (s.tags) now.tags[id + side] = s.tags;
        if (!WRITE) {
          assert.ok(BASE && BASE[key], 'the baseline file has this size');
          for (const v of Object.keys(BASE[key].cam[side])) camEq(s.cam[v], BASE[key].cam[side][v], id + ', ' + side + ', view ' + v);
          if (s.tags) {
            const was = BASE[key].tags[id + side];
            assert.equal(s.tags.length, was.length, id + ' ' + side + ': as many tags');
            s.tags.forEach((t, i) => { assert.deepEqual([t[0], t[4], t[5]], [was[i][0], was[i][4], was[i][5]], id + ' ' + side + ': tag ' + t[0]); for (const j of [1, 2, 3]) assert.ok(Math.abs(t[j] - was[i][j]) <= 0.002, id + ' ' + side + ': tag ' + t[0] + ' is where it was on screen: ' + t[j] + ' vs ' + was[i][j]); });
          }
          if (PIX && id !== 'classic' && s.pix !== BASE[key].pix[id + side]) other.push(id + ' ' + side); // the classic set: see the head of this file
        }
        await flip(page);
      }
    }
    if (WRITE) { const b = BASE || { note: 'The normal 3D box before FS2 (commit a3d0ce0): see the head of fs2.spec.js. Written by FS2_BASE=write. Do not edit.' }; b[key] = now; fs.writeFileSync(BASE_FILE, JSON.stringify(b)); notes.push('wrote ' + BASE_FILE + ' for ' + key); return page; }
    // into full screen and out again: the normal box is drawn as before
    await pickSet(page, 'ramayana'); await page.waitForTimeout(150);
    await enter(page); await leave(page);
    const s = await snapNormal(page, true);
    for (const v of Object.keys(BASE[key].cam.w)) camEq(s.cam[v], BASE[key].cam.w[v], 'after full screen, view ' + v);
    if (PIX && s.pix !== BASE[key].pix.ramayanaw) other.push('ramayana w after full screen');
    assert.deepEqual(other, [], 'the canvas pixels of the opening view are the same as before (same machine)');
    notes.push(key + ': normal box camera equal to the baseline for ' + all.length + ' sets x 2 sides x ' + BASE_VIEWS.length + ' views' + (PIX ? ', and the canvas pixels of the opening view are identical (sha1) for the ' + (all.length - 1) + ' themed sets from both sides, and after a visit to full screen' : ''));
    return page;
  }],
  // ---------- criterion 13, FS-D16, scenario 8: tap slop ----------
  ['C13, S8: a touch that slides up to 14px picks the square under its start and does not turn the board; more turns it; a pen is a touch; a mouse keeps 7px', async (vp) => {
    const page = await open3d(vp, { game: START, touch: true });
    for (const where of ['normal', 'full screen']) {
      if (where === 'full screen') await enter(page);
      const c0 = await cam(page);
      const sel = () => st(page, 'sel');
      const still = async (why) => { const c = await cam(page); assert.deepEqual([c.az, c.pol, c.zoom], [c0.az, c0.pol, c0.zoom], where + ', ' + why + ': the board did not turn'); const r = await reset(page); assert.ok(!r || !r.on, where + ', ' + why + ': no Reset view'); };
      const unsel = async () => { await page.evaluate(() => window.Board3D.debug.tap('a5')); assert.equal(await sel(), null); };
      const back = async () => { await page.evaluate(() => window.Board3D.resetView()); await idle3d(page); };
      const e2 = await scr(page, 'e2'), P = [e2.x, e2.y];
      // scenario 8: Arjun taps a piece and his finger slides 10px
      await ptr(page, 'touch', [P, [P[0] + 5, P[1]], [P[0] + 10, P[1]]]); assert.equal(await sel(), 'e2', where + ': a touch that slides 10px picks the piece'); await still('10px'); await unsel();
      await ptr(page, 'touch', [P, [P[0], P[1] - 14]]); assert.equal(await sel(), 'e2', where + ': 14px still picks'); await still('14px'); await unsel();
      await ptr(page, 'touch', [P, [P[0] + 9, P[1] + 9]]); assert.equal(await sel(), 'e2', where + ': 9px across and 9px down (12.7px) still picks'); await still('9 and 9'); await unsel();
      await ptr(page, 'pen', [P, [P[0] - 12, P[1]]]); assert.equal(await sel(), 'e2', where + ': a pen is a touch'); await still('pen 12px'); await unsel();
      // more than 14px turns the board as today and picks nothing
      await ptr(page, 'touch', [P, [P[0] + 15, P[1]]]); assert.equal(await sel(), null, where + ': 15px picks nothing');
      let c = await cam(page); assert.ok(c.az !== c0.az, where + ': 15px turns the board'); assert.ok((await reset(page)).on, where + ': and Reset view shows'); await back();
      await ptr(page, 'touch', [P, [P[0] + 10.5, P[1] + 10.5]]); assert.equal(await sel(), null, where + ': 10.5px across and down (14.8px) picks nothing'); c = await cam(page); assert.ok(c.az !== c0.az && c.pol !== c0.pol, where + ': it turns the board'); await back();
      // a long drag turns by the same rule as today (0.008 a px across, 0.006 a px down), counted from the last point that was still a tap
      await ptr(page, 'touch', [P, [P[0] + 14, P[1]], [P[0] + 64, P[1] - 30]]); c = await cam(page);
      assert.ok(Math.abs(c.az - (c0.az - 50 * 0.008)) < 1e-9 && Math.abs(c.pol - (c0.pol + 30 * 0.006)) < 1e-9, where + ': a finger turns the board from where its slide became a turn (no jump): ' + JSON.stringify([c.az, c.pol])); assert.equal(await sel(), null); await back();
      // a mouse keeps 7px
      await ptr(page, 'mouse', [P, [P[0] + 7, P[1]]]); assert.equal(await sel(), 'e2', where + ': a mouse press that slides 7px picks'); await still('mouse 7px'); await unsel();
      await ptr(page, 'mouse', [P, [P[0] + 8, P[1]]]); assert.equal(await sel(), null, where + ': a mouse press that slides 8px picks nothing'); c = await cam(page); assert.ok(Math.abs(c.az - (c0.az - 8 * 0.008)) < 1e-9, where + ': it turns the board, as today'); await back();
      await ptr(page, 'mouse', [P, [P[0] + 4, P[1] + 4]]); assert.equal(await sel(), null, where + ': a mouse press that slides 4px across and 4px down turns, as today'); await back();
      // the square under the START point: a slide from the edge of e3 into e4 plays e3
      await ptr(page, 'touch', [P]); assert.equal(await sel(), 'e2');
      const edge = await page.evaluate(() => { const D = window.Board3D.debug, a = D.project(0.5, 0, 1), b = D.project(0.5, 0, 1.5); return { x: a.x, y: a.y, mid: b.y }; }); // the line between e3 and e4, and e3's middle
      const from = [edge.x, edge.y + 4], to = [edge.x, edge.y - 8];
      const n = (await hist(page)).length;
      await ptr(page, 'touch', [from, to]);
      await page.waitForFunction((k) => window.__coach.hist().length > k, n);
      assert.equal((await hist(page))[n], 'e3', where + ': the tap counts for the square under its start (e3), not the one the finger ended on (e4)');
      await still('the slide into e4');
      await idle(page); await idle3d(page);
      await page.evaluate(() => document.getElementById('undoBtn').click()); await idle(page); await idle3d(page);
      assert.equal((await hist(page)).length, n, 'taken back');
    }
    return page;
  }],
  // ---------- criterion 14, FS-D15, scenario 9: Reset view ----------
  ['C14, S9: Reset view shows only after a turn or a zoom, in a top corner of the picture: a real button, 44px, reachable by keyboard; it puts the camera back and hides; taps beside it still reach the board', async (vp) => {
    const page = await open3d(vp, { game: START });
    for (const where of ['normal', 'full screen']) {
      if (where === 'full screen') await enter(page);
      const c0 = await cam(page);
      let r = await reset(page);
      assert.ok(!r || !r.on, where + ': no Reset view before the player has turned or zoomed');
      const mid = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * 0.6]; });
      // a turn (a real mouse drag)
      await page.mouse.move(mid[0], mid[1]); await page.mouse.down(); await page.mouse.move(mid[0] + 40, mid[1] + 10, { steps: 4 }); await page.mouse.move(mid[0] + 90, mid[1] - 30, { steps: 4 }); await page.mouse.up();
      const c1 = await cam(page);
      assert.ok(Math.abs(c1.az - c0.az) > 0.5 && Math.abs(c1.pol - c0.pol) > 0.1, where + ': the drag turned the board');
      r = await reset(page);
      assert.ok(r && r.on, where + ': Reset view shows after the turn');
      assert.deepEqual([r.tag, r.type, r.text], ['BUTTON', 'button', WORDS.reset], where + ': a real button with the words "Reset view"');
      assert.ok(!r.label || r.label === WORDS.reset, where + ': its spoken label is its words');
      assert.ok(r.h >= 44 && r.w >= 44, where + ': at least 44px: ' + r.w + 'x' + r.h);
      assert.ok(r.tab >= 0, where + ': reachable by keyboard');
      assert.ok(r.y >= r.cv.y - 0.5 && r.y - r.cv.y <= 8 && r.b <= r.cv.y + (r.cv.b - r.cv.y) / 3, where + ': at the top of the picture: ' + JSON.stringify([r.y, r.cv.y]));
      assert.ok((r.cv.r - r.r >= -0.5 && r.cv.r - r.r <= 8) || (r.x - r.cv.x >= -0.5 && r.x - r.cv.x <= 8), where + ': in a corner of it: ' + JSON.stringify([r.x, r.r, r.cv]));
      assert.equal(r.hit, true, where + ': nothing lies over it');
      await shot(page, 'reset-' + where.replace(' ', ''));
      // a tap on a square outside the button's box still reaches the board
      const own = await page.evaluate((box) => { const s = window.__coach.st, g = new window.Chess(); window.__coach.hist().forEach((m) => g.move(m)); for (const q of g.SQUARES) { const p = g.get(q); if (!p || p.color !== s.user || !g.moves({ square: q }).length) continue; const o = window.Board3D.screenOf(q); if (o.x > box.cv.x + 12 && o.x < box.cv.r - 12 && o.y > box.b + 30 && o.y < box.cv.b - 12 && (o.x < box.x - 30 || o.x > box.r + 30 || o.y > box.b + 30)) return { sq: q, x: o.x, y: o.y }; } return null; }, r);
      assert.ok(own, where + ': a square of the player’s is on screen outside the button');
      await page.mouse.click(own.x, own.y);
      assert.ok(await st(page, 'sel'), where + ': a tap outside the button picks a piece (the button swallows nothing but its own box)');
      await page.evaluate(() => window.Board3D.debug.tap('a5'));
      // just under the button's box the canvas takes the press
      assert.equal(await page.evaluate((b) => { const e = document.elementFromPoint(b.x + b.w / 2, b.b + 3); return !!e && e.classList.contains('b3dcanvas'); }, r), true, where + ': 3px under the button is the board again');
      // the keyboard: focus it, press Enter
      await page.evaluate(() => [...document.querySelectorAll('.b3d button')].find((e) => /Reset view/.test(e.textContent)).focus());
      assert.equal((await reset(page)).focus, true, where + ': it takes the focus');
      await page.keyboard.press('Enter');
      r = await reset(page); assert.equal(r.on, false, where + ': it hides once it is used');
      assert.notEqual(await page.evaluate(() => document.activeElement === document.body || !document.activeElement), true, where + ': the focus does not fall to the page');
      await idle3d(page);
      camEq(await cam(page), c0, where + ': the camera is back at the fit’s start');
      // a zoom alone shows it too (the wheel); a tap on it puts the zoom back
      await page.evaluate(([x, y]) => document.querySelector('.b3dcanvas').dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 100, clientX: x, clientY: y })), mid);
      r = await reset(page); assert.equal(r.on, true, where + ': Reset view shows after a zoom');
      assert.ok(Math.abs((await cam(page)).zoom - 1.08) < 1e-9);
      await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2);
      assert.equal((await reset(page)).on, false, where + ': hidden after the tap');
      await idle3d(page);
      camEq(await cam(page), c0, where + ': the zoom is back too');
      // a pinch (two fingers) zooms and shows it
      await ptr(page, 'touch', [[mid[0] - 40, mid[1]]], { id: 11, hold: true }); await ptr(page, 'touch', [[mid[0] + 40, mid[1]]], { id: 12, hold: true });
      await page.evaluate(([x, y]) => { const cv = document.querySelector('.b3dcanvas'), ev = (n, id, px) => cv.dispatchEvent(new PointerEvent(n, { bubbles: true, pointerId: id, pointerType: 'touch', clientX: px, clientY: y })); ev('pointermove', 12, x + 80); ev('pointerup', 12, x + 80); ev('pointerup', 11, x - 40); }, mid);
      const cz = await cam(page);
      assert.ok(cz.zoom < 0.99 && cz.az === c0.az, where + ': a pinch zooms in: ' + cz.zoom);
      assert.equal((await reset(page)).on, true, where + ': Reset view shows after a pinch');
      assert.equal(await st(page, 'sel'), null, 'a pinch picks nothing');
      await page.evaluate(() => [...document.querySelectorAll('.b3d button')].find((e) => /Reset view/.test(e.textContent)).click()); await idle3d(page);
      camEq(await cam(page), c0, where + ': back again');
    }
    // the switch to the flat board and back keeps what the player did: Reset view is there again
    const mid = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * 0.6]; });
    await ptr(page, 'mouse', [mid, [mid[0] + 50, mid[1]]]);
    assert.equal((await reset(page)).on, true);
    await page.locator('#v3dBtn').click(); await page.waitForFunction(() => !document.getElementById('board').classList.contains('is3d'));
    await page.locator('#v3dBtn').click(); await wait3d(page); await idle3d(page);
    assert.equal((await reset(page)).on, true, 'after 2D and back the board is still turned and Reset view still shows');
    // leaving full screen with a turned board: still turned, still offered; it then goes back to the normal fit's start
    await leave(page);
    assert.equal((await reset(page)).on, true, 'after leaving full screen it still shows');
    await page.evaluate(() => [...document.querySelectorAll('.b3d button')].find((e) => /Reset view/.test(e.textContent)).click()); await idle3d(page);
    const n = await cam(page); assert.deepEqual([n.fit, n.az, n.zoom], ['normal', 0, 1]); assert.ok(Math.abs(n.pol - 0.6) < 1e-12, 'the normal fit’s start');
    return page;
  }],
  ['C14, FS-D18: with reduce motion on, Reset view jumps: the camera is back in the same step', async (vp) => {
    const page = await open3d(vp, { game: START });
    await enter(page);
    const c0 = await cam(page), mid = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    // without reduce motion it glides: right after the tap the camera is still on its way
    await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] + 40]]);
    let now = await page.evaluate(() => { [...document.querySelectorAll('.b3d button')].find((e) => /Reset view/.test(e.textContent)).click(); const D = window.Board3D.debug; return { idle: D.idle(), cam: D.cam() }; });
    assert.equal(now.idle, false, 'motion allowed: the camera glides back');
    assert.ok(Math.abs(now.cam.az) > 0.3, 'it has not arrived in the same step');
    await idle3d(page); camEq(await cam(page), c0, 'it arrives at the start');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] + 40]]);
    now = await page.evaluate(() => { [...document.querySelectorAll('.b3d button')].find((e) => /Reset view/.test(e.textContent)).click(); const D = window.Board3D.debug; return { idle: D.idle(), cam: D.cam() }; });
    assert.equal(now.idle, true, 'reduce motion: nothing is moving after the tap');
    camEq(now.cam, c0, 'reduce motion: the camera is back at once');
    return page;
  }],
  // ---------- criterion 15, FS-D17: the gesture line ----------
  ['C15: the gesture line shows once, on the first 3D board: not while the board loads, never over a tap, read out once; it goes with the first drag and never comes back', async (vp) => {
    // a watcher that is there before the app: was the line ever on screen while "Loading 3D board" was up, and how often was it read out
    const watch = [(txt) => {
      window.__w = { both: 0, said: 0, last: '' };
      const tick = () => {
        const h = [...document.querySelectorAll('.b3d *')].find((x) => !x.children.length && x.textContent.trim() === txt && x.tagName !== 'BUTTON' && x.getClientRects().length);
        if (h && document.querySelector('.b3d.loading')) window.__w.both++;
        const l = [...document.querySelectorAll('.sr[aria-live="polite"], .sr[role="status"]')].map((e) => e.textContent.trim()).filter((t) => t === txt).length ? txt : '';
        if (l && !window.__w.last) window.__w.said++;
        window.__w.last = l;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, WORDS.hint];
    const page = await newPage(vp, club(), { game: START, tab: 'play', set: 'ramayana', init: watch });
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KHINT), null, 'a new device');
    await openGame(page, vp);
    assert.equal(await hint(page), null, 'the flat board has no gesture line');
    await page.locator('#v3dBtn').click(); await wait3d(page);
    await page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { timeout: 3000 });
    let h = await hint(page);
    assert.ok(h, 'the line shows on the first 3D board');
    assert.equal(h.text, WORDS.hint, 'its words, letter for letter');
    assert.equal(h.pe, 'none', 'it takes no taps');
    assert.match(String(h.under), /b3dcanvas/, 'a tap in its middle lands on the board');
    assert.ok(h.x >= h.host.x && h.r <= h.host.r && h.y >= h.host.y && h.b <= h.host.b, 'inside the 3D picture: ' + JSON.stringify(h));
    assert.ok(h.size >= 12, 'readable: ' + h.size + 'px');
    await page.waitForTimeout(200);
    let w = await page.evaluate(() => window.__w);
    assert.equal(w.both, 0, 'never on screen while "Loading 3D board" was up');
    assert.equal(w.said, 1, 'read out politely, once');
    assert.equal(await live(page) >= 1, true, 'in a polite live region');
    // a tap through it reaches the board; a tap is not a drag: the line stays
    const e2 = await scr(page, 'e2'); await ptr(page, 'mouse', [[e2.x, e2.y]]); assert.equal(await st(page, 'sel'), 'e2'); await page.evaluate(() => window.Board3D.debug.tap('a5'));
    assert.ok(await hint(page), 'a tap leaves the line');
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KHINT), null, 'not yet marked as seen');
    // the first drag: gone, and marked on the device
    const mid = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    await ptr(page, 'mouse', [mid, [mid[0] + 40, mid[1]]]);
    assert.equal(await hint(page), null, 'gone after the first drag');
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KHINT), 'true', 'marked on the device');
    assert.equal(await page.evaluate((k) => /hint3d/.test(localStorage.getItem(k) || ''), G.PKEY), false, 'on the device only, not in the profile');
    // never again: the flat board and back, full screen, a restart
    await page.locator('#v3dBtn').click(); await page.waitForFunction(() => !document.getElementById('board').classList.contains('is3d'));
    await page.locator('#v3dBtn').click(); await wait3d(page); await page.waitForTimeout(300);
    assert.equal(await hint(page), null, 'not after 2D and back');
    await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement);
    await openGame(page, vp); await wait3d(page); await page.waitForTimeout(400);
    assert.equal(await hint(page), null, 'not after a restart');
    w = await page.evaluate(() => window.__w); assert.equal(w.said, 0, 'and not read out again');
    return page;
  }],
  ['C15: the gesture line is readable on any table colour, in light and dark: its own dark plate, contrast of at least 4.5 to 1 whatever is behind it', async (vp) => {
    const page = await newPage(vp, club(), { game: START, tab: 'play', set: 'ramayana', v3d: true });
    await openGame(page, vp); await wait3d(page);
    const shown = () => page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { timeout: 3000 });
    await shown();
    const ok = (h, what) => { for (const behind of [{ r: 255, g: 255, b: 255, a: 1 }, { r: 0, g: 0, b: 0, a: 1 }]) { const bg = over(rgba(h.bg), behind), c = contrast(over(rgba(h.color), bg), bg); assert.ok(c >= 4.5, what + ': contrast over ' + (behind.r ? 'white' : 'black') + ': ' + c.toFixed(2)); } };
    let h = await hint(page); assert.ok(h, 'light: the line shows'); ok(h, 'light');
    const light = [h.color, h.bg];
    await shot(page, 'hint-light');
    await page.emulateMedia({ colorScheme: 'dark' });
    h = await hint(page);
    if (!h) { await page.evaluate((k) => localStorage.removeItem(k), KHINT); await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); await openGame(page, vp); await wait3d(page); await shown(); h = await hint(page); }
    assert.ok(h, 'dark: the line shows'); ok(h, 'dark');
    assert.deepEqual([h.color, h.bg], light, 'the same plate in light and dark (the 3D picture\u2019s own colours do not follow the theme)');
    await shot(page, 'hint-dark');
    return page;
  }],
  ['C15: with no drag the gesture line goes after 5 seconds and never shows again; a board that closes first has not shown it yet', async (vp) => {
    const page = await newPage(vp, club(), { game: START, tab: 'play', set: 'heroes', v3d: true });
    // on a phone the 3D choice is on but no board is on screen yet: the line waits for the first board the player sees
    if (PH(vp)) { await page.waitForTimeout(800); assert.equal(await page.evaluate((k) => localStorage.getItem(k), KHINT), null, 'a phone’s tab page: nothing shown, nothing marked'); }
    await openGame(page, vp); await wait3d(page);
    await page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { timeout: 3000 });
    const t0 = Date.now();
    // the board goes away before the 5 seconds are over (the flat board): the line has not been "seen"; it shows again with the next 3D board
    await page.locator('#v3dBtn').click(); await page.waitForFunction(() => !document.getElementById('board').classList.contains('is3d'));
    assert.equal(await hint(page), null); assert.equal(await page.evaluate((k) => localStorage.getItem(k), KHINT), null, 'closed after ' + (Date.now() - t0) + 'ms: not marked');
    await page.locator('#v3dBtn').click(); await wait3d(page);
    await page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { timeout: 3000 });
    const t1 = Date.now();
    await enter(page); // full screen keeps it (the same picture, resized)
    assert.ok(await hint(page), 'in full screen too');
    await shot(page, 'hint-full');
    await page.waitForTimeout(Math.max(0, 3500 - (Date.now() - t1)));
    assert.ok(await hint(page), 'still there after 3.5 seconds');
    await page.waitForFunction((k) => localStorage.getItem(k) === 'true', KHINT, { timeout: 4000 });
    const took = Date.now() - t1;
    assert.ok(took >= 4200 && took <= 7000, 'it goes after 5 seconds: ' + took + 'ms');
    assert.equal(await hint(page), null, 'gone');
    assert.equal(await live(page), 0, 'and no longer in the live region');
    await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement);
    await openGame(page, vp); await wait3d(page); await page.waitForTimeout(400);
    assert.equal(await hint(page), null, 'never again');
    return page;
  }],
  // ---------- criterion 16, FS-D18, scenario 10: reduce motion ----------
  ['C16, S10: with reduce motion on a 3D move is complete at once: no hop, no grow, no drop, no flip sweep; without it they are still there', async (vp) => {
    // 1. e4 d5: the player (White) can take on d5
    const page = await open3d(vp, { game: game(['e4', 'd5']) });
    const state = () => page.evaluate(() => { const D = window.Board3D.debug; return { idle: D.idle(), cam: D.cam(), pcs: D.tags().map((t) => ({ sq: t.sq, gone: t.gone, x: t.px, y: t.py, z: t.pz })) }; });
    const tap2 = (a, b) => page.evaluate(([x, y]) => { const D = window.Board3D.debug; D.tap(x); D.tap(y); return { idle: D.idle(), pcs: D.tags().map((t) => ({ sq: t.sq, gone: t.gone, x: t.px, y: t.py, z: t.pz })), n: D.pieces().length }; }, [a, b]);
    const X = (sq) => 'abcdefgh'.indexOf(sq[0]) - 3.5, Z = (sq) => 3.5 - (+sq[1] - 1);
    // motion allowed (as today): the capture hops and the taken pawn drops
    let s = await tap2('e4', 'd5');
    assert.equal(s.idle, false, 'motion allowed: the move is animated');
    await idle(page); await idle3d(page);
    await page.evaluate(() => document.getElementById('undoBtn').click()); await idle(page); await idle3d(page);
    assert.deepEqual(await hist(page), ['e4', 'd5']);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // a capture: the piece is on its square and the taken pawn is gone, in the same step
    s = await tap2('e4', 'd5');
    assert.equal(s.idle, true, 'reduce motion: nothing is moving after the move');
    const mover = s.pcs.filter((p) => p.sq === 'd5' && !p.gone);
    assert.equal(mover.length, 1, 'one piece on d5, the taken pawn is out of the scene');
    assert.ok(Math.abs(mover[0].x - X('d5')) < 1e-9 && Math.abs(mover[0].z - Z('d5')) < 1e-9 && Math.abs(mover[0].y) < 1e-9, 'it stands on d5: ' + JSON.stringify(mover[0]));
    assert.equal(s.pcs.filter((p) => p.gone).length, 0, 'no piece is on its way out');
    assert.equal(s.pcs.length, 31, '31 pieces');
    // the engine's reply arrives the same way: watch every frame until it has come
    await page.evaluate(() => { window.__mv = 0; const t = () => { if (!window.Board3D.debug.idle()) window.__mv++; if (window.__coach.st.busy || window.__coach.hist().length < 4) requestAnimationFrame(t); else window.__done = true; }; requestAnimationFrame(t); });
    await page.waitForFunction(() => window.__done, null, { timeout: 30000 });
    assert.equal(await page.evaluate(() => window.__mv), 0, 'reduce motion: the reply was never seen moving');
    for (const p of (await state()).pcs) assert.ok(Math.abs(p.x - X(p.sq)) < 1e-9 && Math.abs(p.z - Z(p.sq)) < 1e-9 && Math.abs(p.y) < 1e-9 && !p.gone, 'every piece stands on its square: ' + JSON.stringify(p));
    // Take back (pieces come back: no grow) and Flip with a turned board (no sweep)
    s = await page.evaluate(() => { document.getElementById('undoBtn').click(); const D = window.Board3D.debug; return { idle: D.idle(), n: D.tags().filter((t) => !t.gone).length }; });
    assert.deepEqual(s, { idle: true, n: 32 }, 'reduce motion: Take back puts the pieces back at once (no grow)');
    await idle(page);
    const mid = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    await ptr(page, 'mouse', [mid, [mid[0] + 60, mid[1]]]);
    const a0 = (await cam(page)).az;
    s = await page.evaluate(() => { document.getElementById('flipBtn').click(); const D = window.Board3D.debug; return { idle: D.idle(), az: D.cam().az }; });
    assert.equal(s.idle, true, 'reduce motion: Flip does not sweep the camera');
    assert.ok(Math.abs(s.az - a0) < 1e-9, 'the board is seen from the other side at the same turn: ' + s.az + ' vs ' + a0);
    // and with motion allowed again the sweep is back (as today)
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    s = await page.evaluate(() => { document.getElementById('flipBtn').click(); return window.Board3D.debug.idle(); });
    assert.equal(s, false, 'motion allowed: Flip sweeps, as today');
    await idle3d(page);
    return page;
  }],
  // ---------- criterion 17: frame time ----------
  ['C17: a 3D frame in full screen takes no more than 10 percent longer than in the normal box (the same position and set, 30 frames each, the median, measured twice)', async (vp) => {
    if (vp.width !== 360 && vp.width !== 412) return newPage(vp, club(), {});
    const page = await open3d(vp, {});
    await page.waitForTimeout(500);
    await frames(page, 5); // warm up
    const runs = [];
    for (let i = 0; i < 2; i++) {
      const n = median(await frames(page, 30)); const ni = await page.evaluate(() => window.Board3D.debug.info());
      await enter(page);
      const f = median(await frames(page, 30)); const fi = await page.evaluate(() => window.Board3D.debug.info());
      await leave(page);
      runs.push({ n, f, ratio: f / n, normal: ni.w + 'x' + ni.h, full: fi.w + 'x' + fi.h });
    }
    const best = runs.slice().sort((a, b) => a.ratio - b.ratio)[0];
    notes.push(vp.width + 'x' + vp.height + ' frame time (Ramayana, mid-game, median of 30 frames, headless Chromium, software GL): ' + runs.map((r) => 'normal ' + r.normal + ' ' + r.n.toFixed(1) + 'ms, full screen ' + r.full + ' ' + r.f.toFixed(1) + 'ms, ratio ' + r.ratio.toFixed(3)).join(' | '));
    assert.ok(best.ratio <= 1.10, 'full screen is within 10 percent of the normal box: ' + JSON.stringify(runs.map((r) => +r.ratio.toFixed(3))));
    return page;
  }],
  // ---------- the layout around the picture (FS-D24, FS1's rules still hold with the new parts) ----------
  ['FS-D14, FS-D24: in full screen the bubble is never over the 3D picture, the picture’s size does not follow the message, and a long message fits or scrolls with its fade', async (vp) => {
    const sizes = vp.width === 360 ? [vp, { width: 360, height: 640 }, { width: 360, height: 568 }] : [vp];
    let page;
    for (const size of sizes) {
      if (page) await page.context().close();
      const what = size.width + 'x' + size.height;
      page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana', size, ls: SEEN });
      await openGame(page, size); await move(page, 'a2', 'a3'); await idle(page); await page.waitForFunction(() => /replied/.test(document.getElementById('coachStrip').textContent));
      await page.locator('#v3dBtn').click(); await wait3d(page); await enter(page); await page.waitForTimeout(200);
      const geo = () => page.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }; const bub = document.querySelector('#coachStrip .bub'); return { cv: r('.b3dcanvas'), bub: r('#coachStrip .bub'), rani: r('#fullRani'), row: r('#playControls'), cut: bub ? bub.scrollHeight > bub.clientHeight + 1 : null, fade: document.getElementById('coachStrip').classList.contains('more'), text: bub ? bub.textContent : '', vh: innerHeight, sh: document.documentElement.scrollHeight }; });
      const ov = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
      let g = await geo();
      assert.ok(g.cv && g.bub && g.rani && g.row, what + ': the picture, the bubble, Rani and the buttons are on screen');
      assert.equal(ov(g.bub, g.cv), 0, what + ': the bubble is not over the 3D picture'); assert.equal(ov(g.rani, g.cv), 0, what + ': nor Rani’s picture');
      assert.match(g.text, /replied/); assert.ok(!g.cut || g.fade, what + ': the long message shows whole, or scrolls with a fade');
      assert.ok(g.sh <= g.vh, what + ': the page does not scroll');
      const cv = g.cv;
      await page.locator('#coachStrip .bub b').click(); await page.waitForTimeout(150); g = await geo();
      assert.equal(g.bub, null); assert.deepEqual(g.cv, cv, what + ': the picture does not change when the bubble hides');
      await page.locator('#fullRani').click(); g = await geo(); assert.ok(g.bub); assert.deepEqual(g.cv, cv, what + ': nor when it shows again');
      // a tapped piece's name line shows in the bubble's place, under the picture
      const kn = await page.evaluate(() => { const g = new window.Chess(); window.__coach.hist().forEach((m) => g.move(m)); return g.SQUARES.find((q) => { const p = g.get(q); return p && p.color === 'w' && p.type === 'n'; }); });
      await page.evaluate((q) => window.Board3D.debug.tap(q), kn);
      const nm = await page.evaluate(() => { const e = document.getElementById('pieceLine'); if (!e || e.hidden || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, t: e.textContent }; });
      assert.ok(nm && /Hanuman/.test(nm.t), what + ': the name line shows for the tapped piece: ' + JSON.stringify(nm));
      assert.equal(ov(nm, cv), 0, what + ': the name line is not over the 3D picture');
      await shot(page, 'full-name-line');
    }
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
