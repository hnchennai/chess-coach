// E2E for slice FS2: 3D comfort (docs/specs/full-screen-board.product.md, FS-D14 to FS-D18, FS-D25 to FS-D29; scenarios 8, 9
// and 10; acceptance criteria 11 to 17). The full screen layout itself is FS1's: fs1.spec.js. Built on the helpers of g2.spec.js.
// The cases marked "Fix" are fix round 1 (each was red on aa86c04), "Round 2" fix round 2 (red on 1149f4d). A case with nothing
// to check at a size is listed as "skip".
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
// U5-D8 moved this: "Pinch to zoom" is on touch screens only. The cases that read the line use a mouse (no touch: true), so
// they see the line without it: its first sentence, the same words (the touch line is checked in u5.spec.js C11).
const WORDS = { reset: 'Reset view', hint: 'Drag to turn.' };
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
// Reset view (#resetView), as the player finds it: where it is, what it says, and the picture, the board and the switch beside it
const reset = (page) => page.evaluate(() => {
  const b = document.getElementById('resetView'), cv = document.querySelector('.b3dcanvas'), v = document.getElementById('v3dBtn');
  if (!b) return null;
  const box = (e) => { const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height }; };
  const on = b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden', r = box(b), mid = on ? document.elementFromPoint(r.x + r.w / 2, r.y + r.h / 2) : null;
  return Object.assign(r, { on, tag: b.tagName, type: b.type, text: b.textContent.trim(), label: b.getAttribute('aria-label'), title: b.getAttribute('title'), disabled: b.getAttribute('aria-disabled'), tab: b.tabIndex,
    cv: cv && cv.getClientRects().length ? box(cv) : null, board: box(document.getElementById('board')), v3d: box(v), sameRow: b.parentNode === v.parentNode, hit: !!mid && b.contains(mid), focus: document.activeElement === b,
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth });
});
// the overlap of two boxes, in px of area (0: they do not cover each other)
const overlap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
const pressReset = (page) => page.evaluate(() => document.getElementById('resetView').click());
const canvasMid = (page, k) => page.evaluate((f) => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * f]; }, k || 0.5);
const wheel = (page, at, dy, n) => page.evaluate(([x, y, d, k]) => { for (let i = 0; i < k; i++) document.querySelector('.b3dcanvas').dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: d, clientX: x, clientY: y })); }, [at[0], at[1], dy, n || 1]);
// The line above the board (in full screen: the top line), measured
const line = (page) => page.evaluate(() => {
  const r = (id) => { const e = document.getElementById(id); if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const cv = document.querySelector('.b3dcanvas'), c = cv.getBoundingClientRect(), nm = document.getElementById('fullName');
  return { fs: document.documentElement.dataset.fs || null, top: r('fullTop'), board: r('board'), cv: { x: c.left, y: c.top, r: c.right, b: c.bottom, w: c.width, h: c.height }, v3d: r('v3dBtn'), reset: r('resetView'), full: r('fullBtn'), level: r('oppLevel'), who: r('oppName'), text: r('fullText'), exit: r('fullExit'),
    cut: nm && nm.getClientRects().length ? nm.scrollWidth > nm.clientWidth : null, vw: innerWidth, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, vh: innerHeight };
});
// The gesture line, by its id (U5-D11: on a sideways phone in full screen it stands in the button row, not on the picture)
const hint = (page) => page.evaluate((txt) => {
  const e = document.getElementById('hint3d');
  if (!e || e.textContent.trim() !== txt || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null;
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
    if (vp.width !== 360) return { skip: 'criterion 11 gives these numbers for 360x800 only; the fit and the margin rule are checked at this size by the next two cases' };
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
    assert.ok(Math.abs(f1.az - -0.48) < 1e-9 && Math.abs(f1.pol - (f0.pol + 0.12)) < 1e-9 && Math.abs(f1.zoom - 1 / 1.08) < 1e-9, 'full screen: a drag turns and a wheel zooms from the fit’s view: ' + JSON.stringify([f1.az, f1.pol, f1.zoom]));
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
    if (vp.width !== 360 && vp.width !== 1280) return { skip: 'the baseline of the normal box was taken at 360x800 and 1280x900' };
    // The page starts with the classic set, whose pixels are not compared, and every themed set is built after the model file
    // is in. (A set built while the model file is still loading is drawn a few pixels differently from one page load to the
    // next: seen once for Ramayana when the page started with it.)
    const page = await open3d(vp, { game: START, set: 'classic' });
    // the marble board (and the classic pieces) come from a model file, a moment after the first picture: wait until the model
    // is in and the picture has stood still for two seconds. The classic set's own snapshot is taken last.
    await page.waitForLoadState('networkidle');
    const pic = () => page.evaluate(() => { window.Board3D.debug.view(0, 0.6); return document.querySelector('.b3dcanvas').toDataURL('image/png'); });
    const still = async () => { for (let i = 0, last = '', same = 0; i < 40 && same < 4; i++) { await page.waitForTimeout(500); const u = await pic(); same = u === last ? same + 1 : 0; last = u; } };
    await still();
    const all = await sets(page), key = String(vp.width), now = { cam: {}, tags: {}, pix: {} }, other = [];
    for (const id of all.filter((x) => x !== 'classic').concat('classic')) {
      if (await st(page, 'theme') !== id) await pickSet(page, id);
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
  ['C14, S9: Reset view shows only after a turn or a zoom: an icon button beside the 2D or 3D switch, 44px, with a spoken label, never over the board; it puts the camera back and hides', async (vp) => {
    const page = await open3d(vp, { game: START });
    for (const where of ['normal', 'full screen']) {
      if (where === 'full screen') await enter(page);
      const c0 = await cam(page);
      let r = await reset(page);
      assert.ok(r && !r.on, where + ': no Reset view before the player has turned or zoomed');
      const mid = await canvasMid(page, 0.6);
      // a turn (a real mouse drag)
      await page.mouse.move(mid[0], mid[1]); await page.mouse.down(); await page.mouse.move(mid[0] + 40, mid[1] + 10, { steps: 4 }); await page.mouse.move(mid[0] + 90, mid[1] - 30, { steps: 4 }); await page.mouse.up();
      const c1 = await cam(page);
      assert.ok(Math.abs(c1.az - c0.az) > 0.5 && Math.abs(c1.pol - c0.pol) > 0.1, where + ': the drag turned the board');
      r = await reset(page);
      assert.ok(r.on, where + ': Reset view shows after the turn');
      assert.deepEqual([r.tag, r.type, r.text, r.label, r.title, r.disabled], ['BUTTON', 'button', '', WORDS.reset, WORDS.reset, null], where + ': a real button, an icon with no visible words; its spoken label and tooltip are "Reset view"');
      assert.ok(r.h >= 44 && r.w >= 44, where + ': at least 44px: ' + r.w + 'x' + r.h);
      assert.ok(r.tab >= 0, where + ': reachable by keyboard');
      assert.equal(r.sameRow, true, where + ': in the same line as the 2D or 3D switch');
      assert.ok(r.r <= r.v3d.x + 0.5 && r.v3d.x - r.r <= 12 && Math.abs((r.y + r.b) / 2 - (r.v3d.y + r.v3d.b) / 2) <= 1, where + ': right beside the switch, on its left, level with it: ' + JSON.stringify([r.r, r.v3d.x]));
      assert.equal(overlap(r, r.cv), 0, where + ': not over the 3D picture'); assert.equal(overlap(r, r.board), 0, where + ': not over the board');
      assert.ok(r.x >= -0.5 && r.r <= r.vw + 0.5 && r.y >= -0.5 && r.sw <= r.vw, where + ': inside the screen: ' + JSON.stringify([r.x, r.r, r.vw]));
      assert.equal(r.hit, true, where + ': nothing lies over it');
      // where it used to lie (a 103x44 box in the picture's top right corner) the board takes the press: that corner's squares are free
      assert.equal(await page.evaluate((c) => [[c.r - 52, c.y + 22], [c.r - 8, c.y + 8], [c.r - 98, c.y + 40]].every(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && e.classList.contains('b3dcanvas'); }), r.cv), true, where + ': the picture’s top right corner belongs to the board again');
      await shot(page, 'reset-' + where.replace(' ', ''));
      // a tap on it: the camera glides back, and it hides at once
      await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2);
      assert.equal((await reset(page)).on, false, where + ': it hides once it is used');
      await idle3d(page);
      camEq(await cam(page), c0, where + ': the camera is back at the fit’s start');
      // a zoom alone shows it too (the wheel); a tap on it puts the zoom back
      await wheel(page, mid, 100);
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
      await pressReset(page); await idle3d(page);
      camEq(await cam(page), c0, where + ': back again');
    }
    // the flat board never has it; back on the 3D board the player's turn is still there, and so is Reset view
    const mid = await canvasMid(page, 0.6);
    await ptr(page, 'mouse', [mid, [mid[0] + 50, mid[1]]]);
    assert.equal((await reset(page)).on, true);
    await page.locator('#v3dBtn').click(); await page.waitForFunction(() => !document.getElementById('board').classList.contains('is3d'));
    assert.equal((await reset(page)).on, false, 'the flat board has no Reset view');
    await page.locator('#v3dBtn').click(); await wait3d(page); await idle3d(page);
    assert.equal((await reset(page)).on, true, 'after 2D and back the board is still turned and Reset view shows again');
    // leaving full screen with a turned board: still turned, still offered; it then goes back to the normal fit's start
    await leave(page);
    assert.equal((await reset(page)).on, true, 'after leaving full screen it still shows');
    await pressReset(page); await idle3d(page);
    const n = await cam(page); assert.deepEqual([n.fit, n.az, n.zoom], ['normal', 0, 1]); assert.ok(Math.abs(n.pol - 0.6) < 1e-12, 'the normal fit’s start');
    return page;
  }],
  ['C14, FS-D18: with reduce motion on, Reset view jumps: the camera is back in the same step', async (vp) => {
    const page = await open3d(vp, { game: START });
    await enter(page);
    const c0 = await cam(page), mid = await page.evaluate(() => { const b = document.querySelector('.b3dcanvas').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    // without reduce motion it glides: right after the tap the camera is still on its way
    await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] + 40]]);
    let now = await page.evaluate(() => { document.getElementById('resetView').click(); const D = window.Board3D.debug; return { idle: D.idle(), cam: D.cam() }; });
    assert.equal(now.idle, false, 'motion allowed: the camera glides back');
    assert.ok(Math.abs(now.cam.az) > 0.3, 'it has not arrived in the same step');
    await idle3d(page); camEq(await cam(page), c0, 'it arrives at the start');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] + 40]]);
    now = await page.evaluate(() => { document.getElementById('resetView').click(); const D = window.Board3D.debug; return { idle: D.idle(), cam: D.cam() }; });
    assert.equal(now.idle, true, 'reduce motion: nothing is moving after the tap');
    camEq(now.cam, c0, 'reduce motion: the camera is back at once');
    return page;
  }],
  // ---------- criterion 15, FS-D17: the gesture line ----------
  ['C15: the gesture line shows once, on the first 3D board: not while the board loads, never over a tap, read out once; it goes with the first drag and never comes back', async (vp) => {
    // a watcher that is there before the app: was the line ever on screen while "Loading 3D board" was up, and how often was it read out
    const watch = [(txt) => {
      window.__w = { both: 0, said: 0, last: '', log: [], was: '' };
      const t0 = performance.now();
      const tick = () => {
        // what happened when, for the message of a check that fails: the line up, its words in the live region, loading, the page hidden, a note, a sheet
        const hh = document.getElementById('hint3d'), nt = document.getElementById('raniNote'), sh = document.querySelector('.sheet:not([hidden])');
        const now = [hh ? (hh.hidden ? 'down' : 'up') : 'none', [...document.querySelectorAll('.sr[aria-live="polite"]')].some((e) => e.textContent.trim() === txt) ? 'said' : '-', document.querySelector('.b3d.loading') ? 'loading' : '-', document.hidden ? 'hidden' : '-', nt && !nt.hidden ? 'note' : '-', sh ? 'sheet' : '-'].join(' ');
        if (now !== window.__w.was) { window.__w.was = now; window.__w.log.push(Math.round(performance.now() - t0) + 'ms ' + now); }
        const h = [...document.querySelectorAll('.b3d *')].find((x) => !x.children.length && x.textContent.trim() === txt && x.tagName !== 'BUTTON' && x.getClientRects().length);
        if (h && document.querySelector('.b3d.loading')) window.__w.both++;
        const l = [...document.querySelectorAll('.sr[aria-live="polite"], .sr[role="status"]')].map((e) => e.textContent.trim()).filter((t) => t === txt).length ? txt : '';
        if (l && !window.__w.last) window.__w.said++;
        window.__w.last = l;
        setTimeout(tick, 8);
      };
      tick();
      // frames can be held back (as in fix 5a): while they are, the line's 5 seconds cannot start
      const real = window.requestAnimationFrame.bind(window); let q = [], n = 0; window.__hold = false;
      window.requestAnimationFrame = (cb) => { if (!window.__hold) return real(cb); q.push(cb); return 900000 + (++n); };
      window.__release = () => { window.__hold = false; const a = q; q = []; a.forEach((cb) => real(cb)); };
    }, WORDS.hint];
    const page = await newPage(vp, club(), { game: START, tab: 'play', set: 'ramayana', init: watch });
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KHINT), null, 'a new device');
    await openGame(page, vp);
    assert.equal(await hint(page), null, 'the flat board has no gesture line');
    // The line is examined with the frames held back from the moment 3D is switched on: its 5 seconds start with the first
    // frame, so it cannot time out under the checks however busy the machine is (it once did, in a loaded run).
    await page.evaluate(() => { window.__hold = true; document.getElementById('v3dBtn').click(); });
    await page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { polling: 100, timeout: 30000 });
    let h = await hint(page);
    assert.ok(h, 'the line shows on the first 3D board');
    assert.equal(h.text, WORDS.hint, 'its words, letter for letter');
    assert.equal(h.pe, 'none', 'it takes no taps');
    assert.match(String(h.under), /b3dcanvas/, 'a tap in its middle lands on the board');
    assert.ok(h.x >= h.host.x && h.r <= h.host.r && h.y >= h.host.y && h.b <= h.host.b, 'inside the 3D picture: ' + JSON.stringify(h));
    assert.ok(h.size >= 12, 'readable: ' + h.size + 'px');
    await page.waitForTimeout(300);
    let w = await page.evaluate(() => window.__w);
    assert.equal(w.both, 0, 'never on screen while "Loading 3D board" was up: ' + JSON.stringify(w.log));
    assert.equal(w.said, 1, 'read out politely, once: ' + JSON.stringify(w.log));
    assert.equal(await live(page) >= 1, true, 'in a polite live region: ' + JSON.stringify(w.log));
    // Frames again. In one step after the board is drawn: a tap through the line reaches the board, and a tap is not a drag:
    // the line stays and is not marked. Then the first drag: gone, and marked on the device.
    const r = await page.evaluate(([txt, k]) => new Promise((done) => {
      window.__release();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const cv = document.querySelector('.b3dcanvas'), b = cv.getBoundingClientRect(), up = () => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === txt && x.getClientRects().length);
        const ev = (n, x, y, held) => cv.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: held ? 1 : 0 }));
        const p = window.Board3D.screenOf('e2'); ev('pointerdown', p.x, p.y, true); ev('pointerup', p.x, p.y, false);
        const out = { ready: window.Board3D.debug.ready(), sel: window.__coach.st.sel };
        window.Board3D.debug.tap('a5');
        out.afterTap = up(); out.keyAfterTap = localStorage.getItem(k);
        const mx = b.left + b.width / 2, my = b.top + b.height / 2; ev('pointerdown', mx, my, true); ev('pointermove', mx + 40, my, true); ev('pointerup', mx + 40, my, false);
        out.afterDrag = up(); out.keyAfterDrag = localStorage.getItem(k);
        done(out);
      }));
    }), [WORDS.hint, KHINT]);
    assert.deepEqual([r.ready, r.sel], [true, 'e2'], 'a tap reaches the board through the line');
    assert.equal(r.afterTap, true, 'a tap leaves the line'); assert.equal(r.keyAfterTap, null, 'not yet marked as seen');
    assert.equal(r.afterDrag, false, 'gone after the first drag'); assert.equal(r.keyAfterDrag, 'true', 'marked on the device');
    assert.equal(await hint(page), null);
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
    const hf = await hint(page);
    assert.ok(hf, 'in full screen too');
    // U5-D11: a sideways phone in full screen has it in the right column, just above the buttons, 0px over the board
    if (await page.evaluate(() => matchMedia('(orientation: landscape) and (max-height: 499.98px)').matches)) {
      const k = await page.evaluate(() => { const bx = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; }; return { board: bx('#board'), row: bx('.boardcol > .controls:not([hidden])') }; });
      assert.ok(k.board && k.row, 'the board and the buttons: ' + JSON.stringify(k));
      assert.ok(hf.x >= k.board.r - 0.5, 'U5-D11: right of the board: ' + JSON.stringify([hf, k]));
      assert.ok(hf.b <= k.row.y + 0.5 && k.row.y - hf.b <= 12, 'U5-D11: just above the buttons: ' + JSON.stringify([hf, k]));
      const ov = Math.max(0, Math.min(hf.r, k.board.r) - Math.max(hf.x, k.board.x)) * Math.max(0, Math.min(hf.b, k.board.b) - Math.max(hf.y, k.board.y));
      assert.equal(ov, 0, 'U5-D11: 0px over the board');
    }
    await shot(page, 'hint-full');
    await page.waitForTimeout(Math.max(0, 3500 - (Date.now() - t1)));
    assert.ok(await hint(page), 'still there after 3.5 seconds');
    await page.waitForFunction((k) => localStorage.getItem(k) === 'true', KHINT, { timeout: 4000 });
    const took = Date.now() - t1;
    assert.ok(took >= 4200 && took <= 9000, 'it goes after 5 seconds: ' + took + 'ms');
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
    if (vp.width !== 360 && vp.width !== 412) return { skip: 'criterion 17 is for the test phone sizes (360x800 and 412x915)' };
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
  // ---------- fix round 1 ----------
  ['Fix 1: Reset view never lies over the board and the far-corner squares take their taps: after a small turn, one zoom notch and full zoom in, in the normal box and in full screen, from both sides', async (vp) => {
    const sizes = vp.width === 360 ? [vp, { width: 360, height: 640 }, { width: 360, height: 568 }] : [vp];
    let page, taps = 0;
    for (const size of sizes) {
      if (page) await page.context().close();
      page = await open3d(vp, { game: START, size });
      for (const where of ['normal', 'full screen']) {
        if (where === 'full screen') await enter(page);
        for (const side of ['White', 'Black']) {
          const corners = side === 'White' ? ['g8', 'h8'] : ['a1', 'b1']; // the far right corner of the picture, where the button used to lie
          for (const state of ['a small turn', 'one zoom notch in', 'full zoom in']) {
            const what = size.width + 'x' + size.height + ', ' + where + ', ' + side + ', ' + state, mid = await canvasMid(page, 0.6);
            if (state === 'a small turn') await ptr(page, 'mouse', [mid, [mid[0] + 12, mid[1]]]); else await wheel(page, mid, -100, state === 'full zoom in' ? 9 : 1);
            const r = await reset(page), c = await cam(page);
            assert.equal(r.on, true, what + ': Reset view shows (' + JSON.stringify([c.az, c.zoom]) + ')');
            assert.equal(overlap(r, r.cv), 0, what + ': Reset view is not over the 3D picture: ' + JSON.stringify([r.x, r.y, r.r, r.b, r.cv]));
            assert.equal(overlap(r, r.board), 0, what + ': nor over the board');
            assert.ok(r.x >= -0.5 && r.r <= r.vw + 0.5 && r.y >= -0.5 && r.b <= r.vh + 0.5 && r.sw <= r.vw, what + ': inside the screen');
            for (const sq of corners) {
              const p = await scr(page, sq), inPic = p.x > r.cv.x + 6 && p.x < r.cv.r - 6 && p.y > r.cv.y + 6 && p.y < r.cv.b - 6;
              if (!inPic) { assert.equal(state, 'full zoom in', what + ': ' + sq + ' is in the picture'); continue; } // zoomed right in, the corner squares are outside the picture
              await page.mouse.click(p.x, p.y);
              const nm = await st(page, 'nm');
              assert.equal(nm && nm.sq, sq, what + ': a tap on ' + sq + ' picks ' + sq);
              taps++;
            }
            await page.evaluate(() => { window.Board3D.resetView(); window.Board3D.debug.tap('a5'); }); await idle3d(page);
            assert.equal((await reset(page)).on, false, what + ': hidden again once the view is back');
          }
          await flip(page);
        }
      }
    }
    notes.push(vp.width + ': Reset view clear of the picture in ' + sizes.length * 12 + ' states; ' + taps + ' taps on far-corner squares picked their square');
    return page;
  }],
  ['Fix 1: the line above the board keeps its height and the board its place when Reset view shows; the level tag gives way on a narrow phone; the full screen top line stays 48px and the title shortens', async (vp) => {
    let page;
    for (const touch of [true, false]) {
      if (page) await page.context().close();
      page = await open3d(vp, { game: START, touch });
      const what = vp.width + 'x' + vp.height + (touch ? ' touch' : ' mouse'), mid = await canvasMid(page, 0.6);
      const a = await line(page);
      assert.equal(a.reset, null, what + ': no icon yet');
      if (vp.width === 360 || vp.width === 412) assert.deepEqual([a.top.h, a.board.y], touch ? [44, 120] : [32, 108], what + ': the line and the board are where FS1 put them');
      await ptr(page, 'mouse', [mid, [mid[0] + 30, mid[1]]]);
      const b = await line(page);
      assert.ok(b.reset && b.reset.w >= 44 && b.reset.h >= 44, what + ': the icon shows, 44px: ' + JSON.stringify(b.reset));
      assert.deepEqual([b.top.h, b.top.y, b.board.y, b.board.h, b.cv.y, b.cv.h], [a.top.h, a.top.y, a.board.y, a.board.h, a.cv.y, a.cv.h], what + ': the line is as high and the board is where it was');
      assert.deepEqual([b.v3d.x, b.v3d.r, b.full.x, b.full.r], [a.v3d.x, a.v3d.r, a.full.x, a.full.r], what + ': the switch and the Full screen button have not moved (round 2)');
      assert.ok(b.reset.r <= b.v3d.x + 0.5 && b.v3d.r <= b.full.x + 0.5 + 12, what + ': the icon, the switch, the Full screen button, in that order, none over another: ' + JSON.stringify([b.reset.x, b.reset.r, b.v3d.x, b.v3d.r, b.full.x]));
      assert.ok(Math.abs((b.v3d.y + b.v3d.b) / 2 - (a.v3d.y + a.v3d.b) / 2) <= 0.5, what + ': one line, nothing wraps');
      assert.ok(b.who && b.who.r <= b.reset.x + 0.5 && b.who.x >= 0 && b.who.w >= 20, what + ': the name is still there, clear of the icon: ' + JSON.stringify([b.who.x, b.who.r, b.reset.x]));
      assert.ok(b.full.r <= b.vw + 0.5 && b.sw <= b.vw, what + ': inside the screen, no sideways scroll');
      assert.equal(overlap(b.reset, b.cv), 0, what + ': the icon is not over the picture');
      if (vp.width === 360) assert.equal(b.level, null, what + ': the level tag gives way while the icon shows');
      await page.evaluate(() => window.Board3D.resetView()); await idle3d(page);
      const c = await line(page);
      assert.equal(c.reset, null); assert.deepEqual([c.v3d.x, c.level && c.level.x], [a.v3d.x, a.level && a.level.x], what + ': everything is back where it was');
      // full screen: the top line
      await enter(page);
      const f0 = await line(page);
      assert.equal(f0.reset, null); assert.equal(f0.top.h, 48, what + ', full screen: the top line is 48px');
      await ptr(page, 'mouse', [mid, [mid[0] + 30, mid[1]]]);
      const f1 = await line(page);
      assert.ok(f1.reset && f1.reset.w >= 44 && f1.reset.h >= 44, what + ', full screen: the icon shows, 44px');
      assert.deepEqual([f1.top.h, f1.board.y, f1.board.h, f1.cv.y, f1.cv.h, f1.cv.w], [48, f0.board.y, f0.board.h, f0.cv.y, f0.cv.h, f0.cv.w], what + ', full screen: the line does not grow and the picture does not move');
      assert.ok(f1.reset.y >= f1.top.y - 0.5 && f1.reset.b <= f1.top.b + 0.5 && f1.reset.r <= f1.vw + 0.5, what + ', full screen: the icon is in the top line, inside the screen');
      assert.ok(f1.exit.r <= f1.text.x + 0.5 && f1.text.r <= f1.reset.x + 0.5 && f1.reset.r <= f1.v3d.x + 0.5, what + ', full screen: Exit, the title, the icon, the switch, none over another: ' + JSON.stringify([f1.text.r, f1.reset.x, f1.reset.r, f1.v3d.x]));
      assert.deepEqual([f1.v3d.x, f1.v3d.r], [f0.v3d.x, f0.v3d.r], what + ', full screen: the switch has not moved (round 2)');
      assert.ok(f1.text.w >= 60, what + ', full screen: the title keeps room: ' + f1.text.w);
      assert.equal(overlap(f1.reset, f1.cv), 0); assert.ok(f1.sw <= f1.vw && f1.sh <= f1.vh, what + ', full screen: the page does not scroll');
      if (touch) await shot(page, 'fix1-reset-topline');
      await pressReset(page); await idle3d(page);
      const f2 = await line(page);
      assert.equal(f2.reset, null); assert.deepEqual([f2.v3d.x, f2.text.w], [f0.v3d.x, f0.text.w], what + ', full screen: the top line is as it was');
    }
    return page;
  }],
  ['Fix 1: keyboard: Shift+Tab from the 2D or 3D switch reaches Reset view in at most 2 presses; Enter resets and it stays in place, spent; a second or a held Enter does nothing; it goes when the focus leaves it', async (vp) => {
    const page = await open3d(vp, { game: START });
    for (const where of ['normal', 'full screen']) {
      if (where === 'full screen') await enter(page);
      const c0 = await cam(page), mid = await canvasMid(page, 0.6);
      await ptr(page, 'mouse', [mid, [mid[0] + 50, mid[1] - 20]]);
      await page.locator('#v3dBtn').focus();
      let n = 0; while (n < 2 && !(await reset(page)).focus) { await page.keyboard.press('Shift+Tab'); n++; }
      let r = await reset(page);
      assert.equal(r.focus, true, where + ': Shift+Tab from the switch reaches Reset view in at most 2 presses (it is on the switch\u2019s left)');
      const state = () => page.evaluate(() => ({ is3d: document.getElementById('board').classList.contains('is3d'), sw: document.getElementById('v3dBtn').textContent, fs: document.documentElement.dataset.fs || null, on: window.Board3D.isOn() }));
      const s0 = await state();
      await page.keyboard.press('Enter'); await idle3d(page);
      camEq(await cam(page), c0, where + ': Enter puts the camera back');
      r = await reset(page);
      assert.deepEqual([r.on, r.focus, r.disabled], [true, true, 'true'], where + ': it stays where it is, with the focus, spent (aria-disabled), so the focus lands on nothing else');
      if (where === 'normal') await shot(page, 'fix1-reset-spent');
      // a second Enter, and a held one, do nothing: still the 3D board, still in or out of full screen
      await page.keyboard.press('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter'); await page.keyboard.press('Space');
      await page.waitForTimeout(150);
      assert.deepEqual(await state(), s0, where + ': a second or held Enter does not switch to the flat board and does not enter or leave full screen');
      camEq(await cam(page), c0, where + ': the camera stays at the start');
      // a new turn brings it back to life, with the focus still on it; Enter resets again
      await ptr(page, 'mouse', [mid, [mid[0] - 40, mid[1]]]);
      r = await reset(page); assert.deepEqual([r.on, r.focus, r.disabled], [true, true, null], where + ': after a new turn it is live again');
      await page.keyboard.press('Enter'); await idle3d(page);
      camEq(await cam(page), c0, where + ': Enter resets again');
      // the focus leaves: it goes
      await page.keyboard.press('Tab');
      r = await reset(page);
      assert.deepEqual([r.on, r.disabled], [false, null], where + ': when the focus leaves it, it hides');
      assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'v3dBtn', where + ': Tab goes on to the switch');
      assert.deepEqual(await state(), s0);
    }
    // Round 2: after a keyboard reset (the icon spent, the focus on it) a real mouse click on the switch lands on the switch
    const mid = await canvasMid(page, 0.6);
    await ptr(page, 'mouse', [mid, [mid[0] + 50, mid[1] - 20]]);
    await page.locator('#v3dBtn').focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter'); await idle3d(page);
    const sp = await reset(page);
    assert.deepEqual([sp.on, sp.focus, sp.disabled], [true, true, 'true'], 'spent, with the focus');
    await page.mouse.click(sp.v3d.x + sp.v3d.w / 2, sp.v3d.y + sp.v3d.h / 2);
    await page.waitForFunction(() => !document.getElementById('board').classList.contains('is3d'), null, { timeout: 3000 }).catch(() => {});
    assert.deepEqual(await page.evaluate(() => [document.getElementById('board').classList.contains('is3d'), document.getElementById('v3dBtn').textContent, document.documentElement.dataset.fs || null]), [false, '3D view', '1'], 'the click on "2D view" switched to the flat board, still in full screen (the switch did not move away under the mouse)');
    assert.equal((await reset(page)).on, false);
    return page;
  }],
  ['Fix 2: after a pinch, a finger left on the board does nothing until all fingers are up (real touches)', async (vp) => {
    const page = await open3d(vp, { game: START, touch: true });
    const cdp = await page.context().newCDPSession(page);
    // touchStart and touchMove list the fingers that are down; touchEnd lists the fingers that lift (none: all of them). The
    // browser hands touch moves to the page with the next frame, so each step waits for two frames.
    const T = async (type, pts) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x: Math.round(x), y: Math.round(y), id })) }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); };
    for (const where of ['normal', 'full screen']) {
      if (where === 'full screen') await enter(page);
      const [x, y] = await canvasMid(page, 0.6), c0 = await cam(page), view = (c) => [c.az, c.pol, c.zoom];
      await T('touchStart', [[x - 40, y, 1]]); await T('touchStart', [[x - 40, y, 1], [x + 40, y, 2]]);
      await T('touchMove', [[x - 40, y, 1], [x + 70, y, 2]]);
      const c1 = await cam(page);
      assert.ok(c1.zoom < 0.8 && c1.az === c0.az && c1.pol === c0.pol, where + ': the pinch zooms in and does not turn: ' + JSON.stringify(view(c1)));
      await T('touchEnd', [[x + 70, y, 2]]); // the second finger lifts, the first stays
      assert.deepEqual(view(await cam(page)), view(c1), where + ': one finger lifts: nothing changes');
      await T('touchMove', [[x - 37, y, 1]]);
      assert.deepEqual(view(await cam(page)), view(c1), where + ': the finger that stayed moves 3px: nothing changes');
      await T('touchMove', [[x - 10, y + 14, 1]]); await T('touchMove', [[x - 10, y + 30, 1]]);
      assert.deepEqual(view(await cam(page)), view(c1), where + ': it moves 30px: the board does not turn');
      await T('touchEnd', []);
      assert.deepEqual(view(await cam(page)), view(c1)); assert.equal(await st(page, 'sel'), null, where + ': and it picks nothing');
      // with all fingers up, one finger turns the board as always
      await T('touchStart', [[x, y, 1]]); await T('touchMove', [[x + 20, y, 1]]); await T('touchMove', [[x + 40, y, 1]]); await T('touchEnd', []);
      const c2 = await cam(page);
      assert.ok(c2.az < c1.az - 0.1 && c2.zoom === c1.zoom, where + ': a new finger turns the board: ' + JSON.stringify(view(c2)));
      await pressReset(page); await idle3d(page); camEq(await cam(page), c0, where + ': Reset view');
    }
    return page;
  }],
  ['Fix 3: Reset view and the pointer: a press ends the glide at once and picks the square that was pressed; two fingers put down in the glide leave the truth; a reset in the middle of a drag wins without a snap back', async (vp) => {
    const page = await open3d(vp, { game: START });
    for (const where of ['normal', 'full screen']) {
      if (where === 'full screen') await enter(page);
      const c0 = await cam(page), mid = await canvasMid(page, 0.6);
      // a press at the square's place as the picture is drawn at that moment (round 2: the tap is for what was pressed)
      const tapAfterReset = (sq) => { document.getElementById('resetView').click(); const p = window.Board3D.screenOf(sq), cv = document.querySelector('.b3dcanvas'), o = { bubbles: true, cancelable: true, pointerId: 31, pointerType: 'mouse', isPrimary: true, clientX: p.x, clientY: p.y, button: 0 }; cv.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ buttons: 1 }, o))); cv.dispatchEvent(new PointerEvent('pointerup', o)); const D = window.Board3D.debug; return { sel: window.__coach.st.sel, idle: D.idle(), cam: D.cam(), turned: window.Board3D.isTurned() }; };
      // 3a: in the same step as Reset view
      await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] - 30]]);
      let r = await page.evaluate(tapAfterReset, 'e2');
      assert.equal(r.sel, 'e2', where + ': a tap right after Reset view picks the square that was pressed');
      assert.deepEqual([r.idle, r.turned], [true, false], where + ': the glide ended with the press');
      camEq(r.cam, c0, where + ': the camera is at the start');
      await page.evaluate(() => window.Board3D.debug.tap('a5'));
      // 3a: 100ms into the glide (the reviewer's case): a press on e2 where it is drawn then
      await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] - 30]]);
      await pressReset(page); await page.waitForTimeout(100);
      await page.evaluate(() => { const p = window.Board3D.screenOf('e2'), cv = document.querySelector('.b3dcanvas'), o = { bubbles: true, cancelable: true, pointerId: 32, pointerType: 'mouse', isPrimary: true, clientX: p.x, clientY: p.y, button: 0 }; cv.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ buttons: 1 }, o))); cv.dispatchEvent(new PointerEvent('pointerup', o)); });
      assert.equal(await st(page, 'sel'), 'e2', where + ': a tap 100ms after Reset view picks e2');
      camEq(await cam(page), c0, where + ': and the camera is at the start');
      assert.equal((await reset(page)).on, false);
      await page.evaluate(() => window.Board3D.debug.tap('a5'));
      // 3b: two fingers down during the glide, lifted without moving: what the app shows is what is true
      await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] - 30]]);
      r = await page.evaluate(([x, y]) => { document.getElementById('resetView').click(); const cv = document.querySelector('.b3dcanvas'), ev = (n, id, px) => cv.dispatchEvent(new PointerEvent(n, { bubbles: true, pointerId: id, pointerType: 'touch', clientX: px, clientY: y })); ev('pointerdown', 41, x - 30); ev('pointerdown', 42, x + 30); ev('pointerup', 42, x + 30); ev('pointerup', 41, x - 30); return { turned: window.Board3D.isTurned(), shown: !document.getElementById('resetView').hidden, cam: window.Board3D.debug.cam() }; }, mid);
      assert.equal(r.turned, r.shown, where + ': Reset view shows exactly when the view is turned (turned ' + r.turned + ', shown ' + r.shown + ')');
      assert.equal(r.turned, false, where + ': the press ended the glide at the start'); camEq(r.cam, c0, where + ': two fingers in the glide: the camera is at the start');
      await idle3d(page); assert.equal(await st(page, 'sel'), null);
      // 3c: Reset view from the keyboard while the mouse is turning the board: the turn goes on from the start
      await ptr(page, 'mouse', [mid, [mid[0] + 40, mid[1]]], { id: 51, hold: true });
      assert.ok(Math.abs((await cam(page)).az - (c0.az - 0.32)) < 1e-9);
      await page.locator('#resetView').focus(); await page.keyboard.press('Enter');
      let c = await cam(page);
      assert.deepEqual([c.az, c.zoom, c.turned], [0, 1, false], where + ': Reset view in the middle of a drag jumps to the start'); assert.ok(Math.abs(c.pol - c0.pol) < 1e-12);
      await page.evaluate(([x, y]) => document.querySelector('.b3dcanvas').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 51, pointerType: 'mouse', clientX: x, clientY: y, buttons: 1 })), [mid[0] + 41, mid[1]]);
      c = await cam(page);
      assert.ok(Math.abs(c.az - (c0.az - 0.008)) < 1e-9 && Math.abs(c.pol - c0.pol) < 1e-9, where + ': the next move of the mouse turns from the start, no snap back: ' + JSON.stringify([c.az, c.pol]));
      await page.evaluate(([x, y]) => document.querySelector('.b3dcanvas').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 51, pointerType: 'mouse', clientX: x, clientY: y })), [mid[0] + 41, mid[1]]);
      assert.equal(await st(page, 'sel'), null, 'the drag picks nothing');
      await page.evaluate(() => { document.activeElement.blur(); window.Board3D.resetView(); }); await idle3d(page);
      camEq(await cam(page), c0, where + ': back at the start'); assert.equal((await reset(page)).on, false);
    }
    return page;
  }],
  ['Fix 4: a wheel notch in and one out is the start again: zoom snaps to 1 and Reset view is hidden', async (vp) => {
    const page = await open3d(vp, { game: START });
    const c0 = await cam(page), mid = await canvasMid(page, 0.6);
    await wheel(page, mid, -100);
    let c = await cam(page); assert.ok(Math.abs(c.zoom - 1 / 1.08) < 1e-9, 'a notch in is the exact opposite of a notch out: ' + c.zoom); assert.equal((await reset(page)).on, true, 'a notch in: Reset view shows');
    await wheel(page, mid, 100);
    c = await cam(page);
    assert.equal(c.zoom, 1, 'a notch in and a notch out: the zoom is exactly 1 again (was 1.0044)');
    // Round 2: three notches in and three out (was 1.013, Reset view showing)
    await wheel(page, mid, -100, 3); assert.equal((await reset(page)).on, true); await wheel(page, mid, 100, 3);
    assert.equal((await cam(page)).zoom, 1, 'three notches in and three out: 1'); assert.equal((await reset(page)).on, false, 'and Reset view is hidden');
    await wheel(page, mid, 100, 2); await wheel(page, mid, -100, 2);
    assert.equal((await cam(page)).zoom, 1, 'two out and two in: 1'); assert.equal((await reset(page)).on, false);
    assert.equal(c.turned, false); assert.equal((await reset(page)).on, false, 'and Reset view is hidden');
    camEq(c, c0, 'the camera is the start camera');
    // the other way round, and a pinch that ends within a hundredth of the start
    await wheel(page, mid, 100); await wheel(page, mid, -100);
    assert.equal((await cam(page)).zoom, 1, 'a notch out and a notch in'); assert.equal((await reset(page)).on, false);
    await ptr(page, 'touch', [[mid[0] - 50, mid[1]]], { id: 11, hold: true }); await ptr(page, 'touch', [[mid[0] + 50, mid[1]]], { id: 12, hold: true });
    await page.evaluate(([x, y]) => { const cv = document.querySelector('.b3dcanvas'), ev = (n, id, px) => cv.dispatchEvent(new PointerEvent(n, { bubbles: true, pointerId: id, pointerType: 'touch', clientX: px, clientY: y })); ev('pointermove', 12, x + 80); ev('pointermove', 12, x + 50.6); ev('pointerup', 12, x + 50.6); ev('pointerup', 11, x - 50); }, mid);
    assert.equal((await cam(page)).zoom, 1, 'a pinch out and back to within a hundredth: 1'); assert.equal((await reset(page)).on, false);
    // a real zoom still zooms
    await wheel(page, mid, 100, 2); assert.ok(Math.abs((await cam(page)).zoom - 1.1664) < 1e-9); assert.equal((await reset(page)).on, true);
    return page;
  }],
  ['Fix 5a: the gesture line’s 5 seconds start when the board has drawn a frame with the line up, not before (a slow phone)', async (vp) => {
    // frames can be held back, as on a phone that is busy building the 3D board
    const hold = [() => { const real = window.requestAnimationFrame.bind(window); let q = [], n = 0; window.__hold = false; window.requestAnimationFrame = (cb) => { if (!window.__hold) return real(cb); q.push(cb); return 900000 + (++n); }; window.__release = () => { window.__hold = false; const a = q; q = []; a.forEach((cb) => real(cb)); }; }, null];
    const page = await newPage(vp, club(), { game: START, tab: 'play', set: 'ramayana', init: hold });
    await openGame(page, vp);
    await page.evaluate(() => { window.__hold = true; document.getElementById('v3dBtn').click(); });
    await page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { polling: 100, timeout: 30000 });
    const t0 = Date.now();
    await page.waitForTimeout(2500); // the line is up, the board has not been drawn yet
    await page.evaluate(() => window.__release());
    const t1 = Date.now();
    await page.waitForTimeout(Math.max(0, t0 + 6000 - Date.now()));
    assert.ok(await hint(page), 'six seconds after the line went up and ' + (Date.now() - t1) + 'ms after the first frame: still there');
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), KHINT), null, 'not marked yet');
    await page.waitForFunction((k) => localStorage.getItem(k) === 'true', KHINT, { timeout: 5000 });
    const took = Date.now() - t1;
    assert.ok(took >= 4200 && took <= 9000, 'it goes 5 seconds after the first frame: ' + took + 'ms');
    assert.equal(await hint(page), null);
    notes.push(vp.width + ': gesture line: frames held for ' + (t1 - t0) + 'ms; the line went ' + took + 'ms after the first frame');
    return page;
  }],
  ['Fix 5b: a sheet over the board, or the page in the background, before the gesture line has gone: not seen; it is taken down unsaved and shows again when the board is back', async (vp) => {
    const page = await newPage(vp, club(), { game: START, tab: 'play', set: 'ramayana', v3d: true });
    await openGame(page, vp); await wait3d(page);
    const shown = () => page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { timeout: 3000 });
    const key = () => page.evaluate((k) => localStorage.getItem(k), KHINT);
    await shown();
    // Settings opens over the board
    await page.evaluate(() => window.__coach.openSettings());
    assert.equal(await hint(page), null, 'under the Settings sheet the line is taken down');
    assert.equal(await live(page), 0, 'and out of the live region');
    await page.waitForTimeout(5600);
    assert.equal(await key(), null, 'more than 5 seconds under the sheet: not marked as seen');
    await page.evaluate(() => document.querySelector('#settingsSheet [data-act="settingsclose"]').click());
    await shown();
    // the page goes to the background a second later, for longer than the line's 5 seconds
    await page.waitForTimeout(1000);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal(await hint(page), null, 'in the background the line is taken down');
    await page.waitForTimeout(4700);
    assert.equal(await key(), null, 'not marked as seen in the background');
    await page.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    await shown();
    assert.equal(await key(), null);
    // under the sheet once more and back: it shows again each time until it has really been seen
    await page.evaluate(() => window.__coach.openSettings()); assert.equal(await hint(page), null);
    await page.evaluate(() => document.querySelector('#settingsSheet [data-act="settingsclose"]').click()); await shown();
    // on screen at last: the first turn takes it away for good
    const mid = await canvasMid(page);
    await ptr(page, 'mouse', [mid, [mid[0] + 40, mid[1]]]);
    assert.equal(await hint(page), null); assert.equal(await key(), 'true', 'seen: marked on the device');
    await page.evaluate(() => window.__coach.openSettings()); await page.evaluate(() => document.querySelector('#settingsSheet [data-act="settingsclose"]').click());
    await page.waitForTimeout(300); assert.equal(await hint(page), null, 'and it never comes back');
    return page;
  }],
  // ---------- fix round 2 ----------
  ['Round 2, fix 1: nothing moves when Reset view shows, hides or is spent: the switch and the Full screen button keep their place; a second tap where the icon was does nothing', async (vp) => {
    const touch = vp.width !== 1280;
    const page = await open3d(vp, { game: START, touch });
    const what0 = vp.width + 'x' + vp.height + (touch ? ' touch' : ' mouse');
    const rects = () => page.evaluate(() => { const r = (id) => { const e = document.getElementById(id); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }; return { v3d: r('v3dBtn'), full: r('fullBtn'), icon: r('resetView') }; });
    const state = async () => Object.assign(await page.evaluate(() => ({ is3d: document.getElementById('board').classList.contains('is3d'), sw: document.getElementById('v3dBtn').textContent, fs: document.documentElement.dataset.fs || null, sel: window.__coach.st.sel })), { n: (await hist(page)).length });
    const tap = (x, y) => (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
    for (const where of ['normal', 'full screen']) {
      if (where === 'full screen') await enter(page);
      const what = what0 + ', ' + where, mid = await canvasMid(page, 0.6), a = await rects(), s0 = await state();
      assert.equal(a.icon, null); assert.ok(a.v3d && (where === 'normal' ? a.full : !a.full), what + ': the switch' + (where === 'normal' ? ' and the Full screen button are' : ' is') + ' on screen');
      for (const wait of [200, 500]) {
        await ptr(page, 'mouse', [mid, [mid[0] + 30, mid[1] - 10]]);
        const b = await rects();
        assert.ok(b.icon, what + ': the icon shows');
        assert.deepEqual([b.v3d, b.full], [a.v3d, a.full], what + ': with the icon showing the switch and the Full screen button are where they were');
        // a real double tap on the icon: the first resets and hides it, the second lands where it was
        const x = b.icon[0] + b.icon[2] / 2, y = b.icon[1] + b.icon[3] / 2;
        await tap(x, y);
        const c = await rects();
        assert.equal(c.icon, null, what + ': one tap hides it');
        assert.deepEqual([c.v3d, c.full], [a.v3d, a.full], what + ': hidden again, nothing has moved');
        await page.waitForTimeout(wait);
        await tap(x, y);
        await page.waitForTimeout(250);
        assert.deepEqual(await state(), s0, what + ': a second tap ' + wait + 'ms later at the same point changes nothing: the 3D board stays, full screen is as it was, no move, nothing picked');
        await idle3d(page);
        assert.equal((await cam(page)).turned, false, what + ': and the view is at its start');
      }
      // spent (the keyboard): still nothing moves
      await ptr(page, 'mouse', [mid, [mid[0] + 30, mid[1] - 10]]);
      await page.locator('#resetView').focus(); await page.keyboard.press('Enter'); await idle3d(page);
      const d = await rects();
      assert.ok(d.icon, what + ': spent, it is still there'); assert.deepEqual([d.v3d, d.full], [a.v3d, a.full], what + ': spent, the switch and the Full screen button are where they were');
      const dim = await page.evaluate(() => { const b = document.getElementById('resetView'); return [getComputedStyle(b).opacity, getComputedStyle(b.querySelector('svg')).opacity, b.getAttribute('aria-disabled')]; });
      assert.deepEqual(dim, ['1', '0.4', 'true'], what + ': spent: the picture is dimmed, the button (and its focus ring) is not');
      await page.evaluate(() => document.activeElement.blur());
      assert.deepEqual(await rects(), a, what + ': and after it has gone');
    }
    return page;
  }],
  ['Round 2, fix 2: a press in the middle of Reset view’s glide picks what was pressed: the f3 knight, 60ms and 150ms in', async (vp) => {
    const page = await open3d(vp, {}); // GAME12: a white knight on f3, White to move
    for (const where of ['normal', 'full screen']) {
      if (where === 'full screen') await enter(page);
      const c0 = await cam(page), mid = await canvasMid(page, 0.6);
      for (const ms of [60, 150]) {
        await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] - 30]]);
        const r = await page.evaluate((t) => {
          const D = window.Board3D.debug, cv = document.querySelector('.b3dcanvas'), home = window.Board3D.screenOf('f3');
          document.getElementById('resetView').click();
          const held = D.glideAt(t), p = window.Board3D.screenOf('f3'); // the glide is held t ms in, drawn: where f3 is on screen now
          const o = { bubbles: true, cancelable: true, pointerId: 61, pointerType: 'touch', isPrimary: true, clientX: p.x, clientY: p.y, button: 0 };
          cv.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ buttons: 1 }, o))); cv.dispatchEvent(new PointerEvent('pointerup', o));
          const end = window.Board3D.screenOf('f3');
          return { held, sel: window.__coach.st.sel, nm: window.__coach.st.nm && window.__coach.st.nm.sq, turned: window.Board3D.isTurned(), idle: D.idle(), cam: D.cam(), away: Math.hypot(end.x - p.x, end.y - p.y), before: Math.hypot(home.x - p.x, home.y - p.y) };
        }, ms);
        assert.equal(r.held, true, where + ': the glide was under way ' + ms + 'ms in');
        assert.ok(r.away > 8, where + ', ' + ms + 'ms: the knight is drawn ' + r.away.toFixed(1) + 'px from where it comes to rest');
        assert.equal(r.sel, 'f3', where + ', ' + ms + 'ms into the glide: the press picks the f3 knight (it named ' + r.nm + ')');
        assert.deepEqual([r.turned, r.idle], [false, true], where + ': and the glide ended with the press');
        camEq(r.cam, c0, where + ': the camera is at the start');
        // the knight stays picked when the next press in a glide lands on the table, on no square
        await ptr(page, 'mouse', [mid, [mid[0] + 80, mid[1] - 30]]);
        const r2 = await page.evaluate((t) => {
          const D = window.Board3D.debug, cv = document.querySelector('.b3dcanvas'), b = cv.getBoundingClientRect();
          document.getElementById('resetView').click(); D.glideAt(t);
          const o = { bubbles: true, cancelable: true, pointerId: 62, pointerType: 'touch', isPrimary: true, clientX: b.left + 2, clientY: b.bottom - 2, button: 0 };
          cv.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ buttons: 1 }, o))); cv.dispatchEvent(new PointerEvent('pointerup', o));
          return { sel: window.__coach.st.sel, turned: window.Board3D.isTurned() };
        }, ms);
        assert.deepEqual(r2, { sel: 'f3', turned: false }, where + ', ' + ms + 'ms: a press on the table ends the glide and drops nothing');
        await page.evaluate(() => window.Board3D.debug.tap('a5')); assert.equal(await st(page, 'sel'), null);
      }
    }
    return page;
  }],
  ['Round 2, fix 4a: the gesture line is read out once per page load though it comes back', async (vp) => {
    const watch = [(txt) => { window.__w = { said: 0, last: '' }; const tick = () => { const l = [...document.querySelectorAll('.sr[aria-live="polite"], .sr[role="status"]')].some((e) => e.textContent.trim() === txt) ? txt : ''; if (l && !window.__w.last) window.__w.said++; window.__w.last = l; requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, WORDS.hint];
    const page = await newPage(vp, club(), { game: START, tab: 'play', set: 'ramayana', v3d: true, init: watch });
    await openGame(page, vp); await wait3d(page);
    const shown = () => page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { timeout: 3000 });
    const key = () => page.evaluate((k) => localStorage.getItem(k), KHINT);
    const settings = (open) => page.evaluate((o) => (o ? window.__coach.openSettings() : document.querySelector('#settingsSheet [data-act="settingsclose"]').click()), open);
    await shown(); await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => window.__w.said), 1, 'read out when it first shows');
    // a: Settings opened and closed three times: the line comes back each time, its words are not said again
    for (let i = 0; i < 3; i++) { await settings(true); assert.equal(await hint(page), null); await page.waitForTimeout(150); await settings(false); await shown(); await page.waitForTimeout(250); }
    assert.equal(await page.evaluate(() => window.__w.said), 1, 'the line came back three times and was read out once in all');
    assert.equal(await live(page), 0, 'nothing is left in the live region');
    assert.ok(await hint(page), 'and the line itself is on screen');
    return page;
  }],
  ['Round 2, fix 4b: a turn made while the gesture line is covered does not mark it seen; the first turn made while it is up does, also when the view was turned already', async (vp) => {
    const page = await newPage(vp, club(), { game: START, tab: 'play', set: 'ramayana', v3d: true });
    await openGame(page, vp); await wait3d(page);
    const shown = () => page.waitForFunction((t) => [...document.querySelectorAll('.b3d *')].some((x) => !x.children.length && x.textContent.trim() === t && x.getClientRects().length), WORDS.hint, { timeout: 3000 });
    const key = () => page.evaluate((k) => localStorage.getItem(k), KHINT);
    const settings = (open) => page.evaluate((o) => (o ? window.__coach.openSettings() : document.querySelector('#settingsSheet [data-act="settingsclose"]').click()), open);
    await shown();
    // the board is turned while the line is covered (the sheet is up): not seen
    await settings(true); assert.equal(await hint(page), null);
    const mid = await canvasMid(page);
    await ptr(page, 'mouse', [mid, [mid[0] + 40, mid[1]]]);
    assert.ok((await cam(page)).az < -0.3, 'the board was turned under the sheet');
    assert.equal(await key(), null, 'a turn while the line is not on screen does not mark it seen');
    await settings(false); await shown();
    assert.equal(await key(), null, 'the line is back, still not seen');
    // on screen: the next step of a turn takes it away for good, though the view was turned already
    await ptr(page, 'mouse', [mid, [mid[0] + 20, mid[1]]]);
    assert.equal(await hint(page), null, 'the first turn made while the line is up takes it away');
    assert.equal(await key(), 'true', 'and now it is marked on the device');
    return page;
  }],
  // ---------- the layout around the picture (FS-D24, FS1's rules still hold with the new parts) ----------
  // U6-D2 (in place of FS-D24): upright, the 3D picture now runs on under the bubble, which lies on its table: what stays is
  // that the bubble, Rani's picture and the name line are never over a 3D square (sq: the board's four corners on screen)
  ['FS-D14, FS-D24, U6-D2: in full screen the bubble is never over a 3D square, the picture’s size does not follow the message, and a long message fits or scrolls with its fade', async (vp) => {
    const sizes = vp.width === 360 ? [vp, { width: 360, height: 640 }, { width: 360, height: 568 }] : [vp];
    let page;
    for (const size of sizes) {
      if (page) await page.context().close();
      const what = size.width + 'x' + size.height;
      page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana', size, ls: SEEN });
      await openGame(page, size); await move(page, 'a2', 'a3'); await idle(page); await page.waitForFunction(() => /replied/.test(document.getElementById('coachStrip').textContent));
      await page.locator('#v3dBtn').click(); await wait3d(page); await enter(page); await page.waitForTimeout(200);
      const geo = () => page.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }; const bub = document.querySelector('#coachStrip .bub'); const D = window.Board3D.debug, p = [[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([x, z]) => D.project(x, 0, z)); return { sq: { x: Math.min(...p.map((q) => q.x)), r: Math.max(...p.map((q) => q.x)), y: Math.min(...p.map((q) => q.y)), b: Math.max(...p.map((q) => q.y)) }, cv: r('.b3dcanvas'), bub: r('#coachStrip .bub'), rani: r('#fullRani'), row: r('#playControls'), cut: bub ? bub.scrollHeight > bub.clientHeight + 1 : null, fade: document.getElementById('coachStrip').classList.contains('more'), text: bub ? bub.textContent : '', vh: innerHeight, sh: document.documentElement.scrollHeight }; });
      const ov = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
      let g = await geo();
      assert.ok(g.cv && g.bub && g.rani && g.row, what + ': the picture, the bubble, Rani and the buttons are on screen');
      assert.equal(ov(g.bub, g.sq), 0, what + ': the bubble is not over a 3D square'); assert.equal(ov(g.rani, g.sq), 0, what + ': nor Rani’s picture');
      assert.match(g.text, /replied/); assert.ok(!g.cut || g.fade, what + ': the long message shows whole, or scrolls with a fade');
      assert.ok(g.sh <= g.vh, what + ': the page does not scroll');
      const cv = g.cv, sq = g.sq;
      await page.locator('#coachStrip .bub b').click(); await page.waitForTimeout(150); g = await geo();
      assert.equal(g.bub, null); assert.deepEqual(g.cv, cv, what + ': the picture does not change when the bubble hides');
      await page.locator('#fullRani').click(); g = await geo(); assert.ok(g.bub); assert.deepEqual(g.cv, cv, what + ': nor when it shows again');
      // a tapped piece's name line shows in the bubble's place, under the squares
      const kn = await page.evaluate(() => { const g = new window.Chess(); window.__coach.hist().forEach((m) => g.move(m)); return g.SQUARES.find((q) => { const p = g.get(q); return p && p.color === 'w' && p.type === 'n'; }); });
      await page.evaluate((q) => window.Board3D.debug.tap(q), kn);
      const nm = await page.evaluate(() => { const e = document.getElementById('pieceLine'); if (!e || e.hidden || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, t: e.textContent }; });
      assert.ok(nm && /Hanuman/.test(nm.t), what + ': the name line shows for the tapped piece: ' + JSON.stringify(nm));
      assert.equal(ov(nm, sq), 0, what + ': the name line is not over a 3D square');
      await shot(page, 'full-name-line');
    }
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
