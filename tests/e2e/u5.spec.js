// E2E for slice U5: polish (docs/specs/polish.product.md, U5-D1 to U5-D11; acceptance criteria 1 to 22). Cases are named by
// criterion ("C1" is acceptance criterion 1). Built on the helpers of g2.spec.js and u2.spec.js. Lengths and places are
// measured (bounding boxes, scroll sizes), names are read from the browser's accessibility tree.
// Fix round 1: Suresh's answers are U5-D9 (C13), U5-D10 (C14), U5-D11 (C5); criterion 3 and U5-D7 are withdrawn (C3 only
// measures, C18 checks "Solved!" as on main). Criterion 15 did not reproduce (C15 keeps the evidence as a check).
// Fix round 2: C14b (U5-D10 for a Beginner), C1c (the Close bar's room), C1d (a lesson's row), C6b (the letters' chips), C13b
// and C13 (the goal button's ring and name), C14 at 1280 too, C20's title.
// Run: U5_VP=360 node tests/e2e/u5.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// U5_VP: 360 | 412 | 1280. The other sizes (320 wide, 360x568, 130% text, a phone held sideways) are opened inside the cases
// that need them, from the 360 run. U5_ONLY=<regex> runs matching cases. U5_SHOTS=<dir> saves screenshots for the review.
// G2_WWW=<dir> runs against another build (red runs).
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const G = require('./g2.spec.js');
const U = require('./u2.spec.js');
const { newPage, st, goTab, idle, club, prof, PH, GAME12, MATE1, move, solvePuzzle, game } = G;

const VIEWPORTS = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }].filter((v) => !process.env.U5_VP || String(v.width) === process.env.U5_VP.split('x')[0]);
const ONLY = process.env.U5_ONLY ? new RegExp(process.env.U5_ONLY) : null;
const SHOTS = process.env.U5_SHOTS || '';
const KFS = 'suresh-chess-coach.fullscreen', KHINT = 'suresh-chess-coach.hint3d';
const RULES = 'How the pieces move', OPENING = 'Opening principles', GOAL = 'Course goal';
// The spec's "New wording", letter for letter, and the existing words it moves
const WORDS = { v3: '3D', v2: '2D', v3full: '3D view', v2full: '2D view', welcome: 'Welcome', credit: 'original assets by Moeen Sayed and Mujtaba Sayed for SideFX',
  readyText: 'Start with today’s plan on Home, or make a move to play.', hintTouch: 'Drag to turn. Pinch to zoom.', hintMouse: 'Drag to turn.', reset: 'Reset view',
  royalEnd: 'Full 3D characters in 3D view.' };
const notes = [];
const note = (s) => { notes.push(s); console.log('  measured: ' + s); };
process.on('exit', () => { if (notes.length) console.log('\nMeasured:\n' + notes.join('\n')); });
const shot = async (page, name, o) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(250); await page.screenshot(Object.assign({ path: path.join(SHOTS, page.viewportSize().width + 'x' + page.viewportSize().height + '_' + name + '.png') }, o || {})); };
// Android's large text, as u2.spec.js does it: every font in the page 1.3 times (the board's own letters stay)
const big = (page) => page.evaluate(() => { const all = [document.documentElement, ...document.querySelectorAll('body *')].filter((e) => !e.closest('#board')), fz = all.map((e) => parseFloat(getComputedStyle(e).fontSize)); all.forEach((e, i) => { if (fz[i]) e.style.fontSize = (fz[i] * 1.3) + 'px'; }); });
const openGame = async (page, vp) => { if (PH(vp)) { await goTab(page, 'play'); await U.hit(page, '#resumePlay .rs-go, #newBtn'); } await idle(page); };
const puzzleReady = (page) => page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'puzzle' && c.pz && !c.pz.wait && !c.pz.done && !c.busy; }, null, { timeout: 20000 });
const startRated = async (page) => { await goTab(page, 'train'); await U.hit(page, '#panel-train [data-train="rated"]:visible'); await puzzleReady(page); };
const startLesson = async (page) => { await page.evaluate(() => window.__coach.startPart('rules', 'learn')); await page.waitForFunction(() => window.__coach.st.mode === 'lesson'); };
const enterFs = async (page) => { await page.locator('#fullBtn').click(); await page.waitForFunction(() => document.documentElement.dataset.fs === '1'); await page.waitForTimeout(150); };
const fsOpen = (page) => page.waitForFunction(() => document.documentElement.dataset.fs === '1');
// Rani's bubble: its title, its words, and its title's place (the first line a reader sees)
// (on a wide screen, where there is no bubble, the coach card: its title and words)
const bubble = (page) => page.evaluate(() => { let b = document.querySelector('#coachStrip .bub'); if (!b || !b.getClientRects().length) { const c = document.getElementById('coach'); if (innerWidth <= 860 || !c || !c.getClientRects().length) return null; const h = document.getElementById('vTitle').getBoundingClientRect(); return { title: document.getElementById('vTitle').textContent, text: c.textContent.replace(/\s+/g, ' ').trim(), tTop: h.top, tBottom: h.bottom, vh: innerHeight, card: true }; } const t = b.querySelector('b'), r = (t && t.getClientRects().length ? t : b).getBoundingClientRect(); return { title: t ? t.textContent : '', text: b.textContent.replace(/\s+/g, ' ').trim(), tTop: r.top, tBottom: r.bottom, vh: innerHeight }; });
// The rows of a box's children: the distinct tops (to the pixel) of the visible ones
const rowsOf = (boxes) => [...new Set(boxes.map((b) => Math.round(b.t)))].length;
// the 3D board is up (the switch is pressed, the picture has drawn)
const wait3d = (page) => page.waitForFunction(() => { const b = document.getElementById('v3dBtn'); return b.getAttribute('aria-pressed') === 'true' && !document.querySelector('.b3d.loading') && window.Board3D && window.Board3D.debug && window.Board3D.debug.ready(); }, null, { timeout: 30000 });
const active = (page) => page.evaluate(() => { const a = document.activeElement; return a ? { id: a.id, act: (a.dataset && a.dataset.act) || null, inTabs: !!a.closest('.tabs'), body: a === document.body, card: a.closest('[id]') ? a.closest('[id]').id : null, text: a.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) } : null; });
// The names in the Close bar and the full screen top line: cut or not, the ellipsis, the name read for the group
const names = (page) => page.evaluate(() => {
  const on = (e) => !!e && e.getClientRects().length > 0, o = {};
  for (const [id, grp] of [['actName', 'actText'], ['actPlace', 'actText'], ['fullName', 'fullText'], ['fullPlace', 'fullText']]) {
    const e = document.getElementById(id); if (!on(e) || !e.textContent) continue;
    o[id] = { text: e.textContent, cut: e.scrollWidth > e.clientWidth + 0.5, ellipsis: getComputedStyle(e).textOverflow, label: document.getElementById(grp).getAttribute('aria-label') || '', sw: e.scrollWidth, cw: e.clientWidth };
  }
  return o;
});
const namesOk = (o, what) => {
  for (const k of Object.keys(o)) if (o[k].cut) {
    assert.equal(o[k].ellipsis, 'ellipsis', what + ' ' + k + ': a cut name ends in an ellipsis');
    assert.ok(o[k].label.includes(o[k].text), what + ' ' + k + ': its full text is the name read out: ' + JSON.stringify(o[k]));
  }
};
// The 3D board's near-row file letters on screen (the labels sit at z 4.24 to 4.66, 0.42 wide), and the gesture line's box
const letters3d = (page) => page.evaluate(() => {
  const D = window.Board3D.debug, box = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 };
  for (let i = 0; i < 8; i++) for (const z of [4.24, 4.66]) for (const dx of [-0.21, 0.21]) { const p = D.project(i - 3.5 + dx, 0.02, z); box.l = Math.min(box.l, p.x); box.r = Math.max(box.r, p.x); box.t = Math.min(box.t, p.y); box.b = Math.max(box.b, p.y); }
  const h = document.getElementById('hint3d'), hr = h && !h.hidden && h.getClientRects().length ? h.getBoundingClientRect() : null;
  return { letters: box, line: hr ? { l: hr.left, t: hr.top, r: hr.right, b: hr.bottom, text: h.textContent } : null };
});
// WCAG contrast of two CSS colours (rgb or rgba over an opaque background)
const contrastFn = () => {
  const p = (s) => s.match(/[\d.]+/g).map(Number);
  const lum = (c) => { const v = c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const over = (top, bot) => { const a = top.length > 3 ? top[3] : 1; return [0, 1, 2].map((i) => a * top[i] + (1 - a) * bot[i]); };
  return { p, lum, over };
};

const cases = [
  // ---------- A. Space ----------
  ['C1: the names fit where a shorter layout fits them; a cut name ends in an ellipsis and is read in full; "»" never wraps', async (vp) => {
    if (vp.width !== 360) return { skip: 'the phone sizes are opened from the 360 run' };
    let page;
    const fresh = async (size, lg) => { if (page) await page.context().close(); page = await newPage(vp, club(), { game: GAME12, size }); if (lg) await big(page); return page; };
    // 360x800, normal text: a puzzle's and an endgame drill's name are whole in the full screen top line. In the Close bar
    // (fix round 2, fix 2: it keeps its room round the tiles again) they are cut with their ellipsis and read in full, as on
    // main, where they do not fit either (main: 240px for the name; the puzzle's is 243, the drill's 252)
    await fresh({ width: 360, height: 800 }); await startRated(page);
    let n = await names(page); namesOk(n, 'puzzle'); note('C1 puzzle, Close bar at 360: ' + n.actName.sw + ' wide in ' + n.actName.cw);
    await enterFs(page); n = await names(page); assert.equal(n.fullName.cut, false, 'puzzle, full screen: ' + JSON.stringify(n.fullName));
    await shot(page, 'c1_puzzle_fs');
    await fresh({ width: 360, height: 800 }); await goTab(page, 'train'); await page.locator('#drillList .puz').last().click(); await page.waitForFunction(() => window.__coach.st.mode === 'drill'); await idle(page);
    n = await names(page); namesOk(n, 'drill'); note('C1 drill, Close bar at 360: ' + n.actName.sw + ' wide in ' + n.actName.cw);
    await enterFs(page); n = await names(page); assert.equal(n.fullName.cut, false, 'drill, full screen: ' + JSON.stringify(n.fullName));
    // where a name cannot fit (an opening's long name at 360; large text at 320) it ends in an ellipsis and is read in full
    for (const [size, lg] of [[{ width: 360, height: 800 }, false], [{ width: 360, height: 800 }, true], [{ width: 320, height: 640 }, true]]) {
      const what = size.width + (lg ? ' 130%' : '');
      await fresh(size, lg); await goTab(page, 'train'); await page.locator('#bookList .puz').last().click(); await page.waitForFunction(() => window.__coach.st.mode === 'book');
      namesOk(await names(page), what + ' opening'); await enterFs(page); namesOk(await names(page), what + ' opening, full screen');
      await fresh(size, lg); await startRated(page); namesOk(await names(page), what + ' puzzle'); await enterFs(page); namesOk(await names(page), what + ' puzzle, full screen');
    }
    // "»" stays on the line of the other review buttons: upright and sideways phones, large text
    for (const size of [{ width: 360, height: 800 }, { width: 320, height: 640 }, { width: 740, height: 360 }, { width: 640, height: 360 }]) {
      await fresh(size, true); await openGame(page, size);
      await U.hit(page, '#reviewBtn'); await page.waitForFunction(() => window.__coach.st.mode === 'review');
      const row = await page.evaluate(() => [...document.querySelectorAll('#navControls > *')].filter((e) => e.getClientRects().length).map((e) => [e.id, Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().bottom)]));
      const last = row.find((r) => r[0] === 'navLast'), first = row.find((r) => r[0] === 'navFirst');
      assert.ok(last && first, 'the review row: ' + JSON.stringify(row));
      // fix round 1, fix 3: sideways, the row may wrap (as on main); "»" then keeps Next's line, never a line of its own
      const mates = row.filter((r) => r[0] !== 'navLast' && last[1] < r[2] && r[1] < last[2]);
      assert.ok(mates.length > 0, size.width + 'x' + size.height + ' 130%: "»" not on a line of its own: ' + JSON.stringify(row));
      if (size.width === 740) await shot(page, 'c1_review_row_130');
    }
    return page;
  }],
  // Fix round 1, fix 3: U5's one-line row slid "Move 11 (22/22)" under "Next ›" at 640 wide. The row wraps again (as on
  // main), the place text stays whole on one line, and "»" keeps Next's line. Main's rows: 640: 2 and 3 (130%), 670: 2 and 2.
  ['C1b (fix 3): on a sideways phone the review row keeps "Move 11 (22/22)" whole on one line, clear of Next; "»" stays with Next', async (vp) => {
    if (vp.width !== 360) return { skip: 'the sideways sizes are opened from the 360 run' };
    let page;
    const MAIN = { '640x360': 2, '640x360 130%': 3, '670x360': 2, '670x360 130%': 2 };
    for (const size of [{ width: 640, height: 360 }, { width: 670, height: 360 }]) for (const lg of [false, true]) {
      if (page) await page.context().close();
      page = await newPage(vp, club(), { game: GAME12, size }); if (lg) await big(page);
      await openGame(page, size);
      await U.hit(page, '#reviewBtn'); await page.waitForFunction(() => window.__coach.st.mode === 'review'); await page.waitForTimeout(200);
      const r = await page.evaluate(() => {
        const on = (e) => e && e.getClientRects().length > 0, bx = (e) => { const b = e.getBoundingClientRect(); return { id: e.id, l: b.left, t: b.top, r: b.right, b: b.bottom }; };
        const items = [...document.querySelectorAll('#navControls > *')].filter(on).map(bx), pos = document.getElementById('navPos'), rg = document.createRange();
        rg.selectNodeContents(pos);
        return { items, text: pos.textContent, sw: pos.scrollWidth, cw: pos.clientWidth, lines: [...new Set([...rg.getClientRects()].filter((q) => q.width).map((q) => Math.round(q.top)))].length };
      });
      const what = size.width + 'x' + size.height + (lg ? ' 130%' : ''), id = (k) => r.items.find((x) => x.id === k), pos = id('navPos'), nx = id('navNext'), last = id('navLast');
      assert.equal(r.text, 'Move 11 (22/22)', what + ': the place text');
      assert.ok(r.sw <= r.cw + 0.5, what + ': the place text is whole (' + r.sw + ' wide in ' + r.cw + ')');
      assert.equal(r.lines, 1, what + ': on one line');
      for (const o of r.items) if (o !== pos) assert.ok(o.r <= pos.l + 0.5 || o.l >= pos.r - 0.5 || o.b <= pos.t + 0.5 || o.t >= pos.b - 0.5, what + ': ' + o.id + ' is clear of the place text: ' + JSON.stringify([o, pos]));
      assert.ok(last.t < nx.b && nx.t < last.b, what + ': "»" on Next’s line: ' + JSON.stringify([nx, last]));
      const rows = rowsOf(r.items.filter((o) => o.id !== 'navPos').concat([pos]).map((o) => ({ t: (o.t + o.b) / 2 })));
      note('C1b ' + what + ': ' + rows + ' rows (main ' + MAIN[what] + ')');
      assert.ok(rows <= MAIN[what], what + ': no more rows than main: ' + rows);
      await shot(page, 'c1b_review_row' + (lg ? '_130' : ''), { clip: { x: 300, y: Math.max(0, pos.t - 70), width: size.width - 300, height: 160 } });
    }
    return page;
  }],
  // Fix round 2, fix 2: under 400px the Close bar's name had moved onto the Close tile's edge (0px) to fit a drill's name. The
  // name and the bar's focus ring keep 6px or more from the Close and Settings tiles again (main: the name 8px, its ring 3px).
  ['C1c (fix round 2, fix 2): under 400px wide the Close bar keeps 6px or more between the name, its focus ring and the Close and Settings tiles', async (vp) => {
    if (vp.width !== 360) return { skip: 'the phone sizes are opened from the 360 run' };
    let page;
    for (const size of [{ width: 360, height: 800 }, { width: 320, height: 640 }]) {
      if (page) await page.context().close();
      page = await newPage(vp, club(), { size, dpr: SHOTS ? 3 : 1 });
      await goTab(page, 'train'); await page.locator('#drillList .puz').last().click(); await page.waitForFunction(() => window.__coach.st.mode === 'drill'); await idle(page);
      await page.keyboard.press('Shift'); await page.evaluate(() => document.getElementById('actText').focus()); // a keyboard focus: the ring shows
      const r = await page.evaluate(() => {
        const bx = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, $ = (id) => document.getElementById(id), rg = document.createRange();
        // the words as drawn (a cut name's text runs on, hidden, past its box)
        const ink = (e) => { rg.selectNodeContents(e); const q = [...rg.getClientRects()].filter((x) => x.width), b = e.getBoundingClientRect(); return { l: Math.max(b.left, Math.min(...q.map((x) => x.left))), r: Math.min(b.right, Math.max(...q.map((x) => x.right))) }; };
        const t = $('actText'), cs = getComputedStyle(t);
        return { fv: t.matches(':focus-visible'), close: bx($('actClose')), gear: bx($('actGear')), text: bx(t), name: bx($('actName')), place: bx($('actPlace')), words: [ink($('actName')), ink($('actPlace'))], ow: parseFloat(cs.outlineWidth), oo: parseFloat(cs.outlineOffset) };
      });
      const what = size.width + 'x' + size.height;
      assert.ok(r.fv, what + ': the bar’s text has the keyboard focus ring');
      const out = r.oo + r.ow, ring = { l: r.text.l - out, r: r.text.r + out }, inner = { l: r.text.l - r.oo, r: r.text.r + r.oo };
      const gaps = { name: Math.min(r.name.l, r.place.l) - r.close.r, nameGear: r.gear.l - Math.max(r.name.r, r.place.r), ring: ring.l - r.close.r, ringGear: r.gear.l - ring.r };
      note('C1c ' + what + ': the name ' + gaps.name.toFixed(1) + 'px from Close and ' + gaps.nameGear.toFixed(1) + 'px from Settings; its ring ' + gaps.ring.toFixed(1) + 'px and ' + gaps.ringGear.toFixed(1) + 'px');
      for (const k of Object.keys(gaps)) assert.ok(gaps[k] >= 6 - 0.01, what + ': ' + k + ' ' + gaps[k].toFixed(1) + 'px, 6px or more: ' + JSON.stringify(r));
      for (const w of r.words) assert.ok(w.l >= inner.l - 0.01 && w.r <= inner.r + 0.01, what + ': the words are inside the ring: ' + JSON.stringify([w, inner]));
      namesOk(await names(page), what + ' drill');
      await shot(page, 'c1c_closebar_focus', { clip: { x: 0, y: 0, width: size.width, height: 60 } });
    }
    return page;
  }],
  // Fix round 2, fix 3: a lesson hides "»", so Next keeps no room for it (U5 gave Next a 52px right margin for "»" on a
  // sideways phone outside full screen). Main's rows at 640x360: 1, and 1 with 130% text.
  ['C1d (fix round 2, fix 3): in a lesson on a sideways phone (outside full screen) Next keeps no room for the hidden "»"; as many rows as main', async (vp) => {
    if (vp.width !== 360) return { skip: 'the sideways size is opened from the 360 run' };
    const MAIN = { '640x360': 1, '640x360 130%': 1 };
    let page;
    for (const lg of [false, true]) {
      const size = { width: 640, height: 360 }, what = '640x360' + (lg ? ' 130%' : '');
      if (page) await page.context().close();
      page = await newPage(vp, club(), { size }); if (lg) await big(page);
      await startLesson(page); await page.waitForTimeout(300);
      const r = await page.evaluate(() => ({ fs: document.documentElement.dataset.fs === '1', last: document.getElementById('navLast').hidden, mr: getComputedStyle(document.getElementById('navNext')).marginRight,
        items: [...document.querySelectorAll('#navControls > *')].filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return { id: e.id, t: (b.top + b.bottom) / 2 }; }) }));
      assert.ok(!r.fs && r.last, what + ': a lesson outside full screen, "»" hidden: ' + JSON.stringify(r));
      assert.equal(r.mr, '0px', what + ': Next’s right margin');
      const rows = rowsOf(r.items);
      note('C1d ' + what + ': the lesson row in ' + rows + ' row(s) (main ' + MAIN[what] + ')');
      assert.ok(rows <= MAIN[what], what + ': no more rows than main: ' + rows);
      await shot(page, 'c1d_lesson_row' + (lg ? '_130' : ''));
    }
    return page;
  }],
  ['C2, U5-D1: under 400px wide the view button shows "3D" and "2D", wider "3D view" and "2D view"; its name is always the full words', async (vp) => {
    const sizes = vp.width === 360 ? [vp, { width: 320, height: 640 }] : [vp];
    let page;
    for (const size of sizes) {
      if (page) await page.context().close();
      page = await newPage(vp, club(), { game: GAME12, tab: 'play', size, set: 'ramayana', ls: { [KHINT]: 'true' } });
      await openGame(page, size);
      const narrow = size.width < 400, what = size.width + 'x' + size.height;
      const seen = () => page.evaluate(() => document.getElementById('v3dBtn').innerText.trim());
      const named = (n) => page.getByRole('button', { name: n, exact: true }).evaluateAll((els) => els.map((e) => e.id));
      assert.equal(await seen(), narrow ? WORDS.v3 : WORDS.v3full, what + ': the words on the button');
      assert.deepEqual(await named(WORDS.v3full), ['v3dBtn'], what + ': its name');
      await page.locator('#v3dBtn').click(); await wait3d(page);
      assert.equal(await seen(), narrow ? WORDS.v2 : WORDS.v2full, what + ': in 3D');
      assert.deepEqual(await named(WORDS.v2full), ['v3dBtn'], what + ': its name in 3D');
      await enterFs(page);
      assert.equal(await seen(), narrow ? WORDS.v2 : WORDS.v2full, what + ': full screen');
      assert.deepEqual(await named(WORDS.v2full), ['v3dBtn'], what + ': its name in full screen');
      await shot(page, 'c2_fs_3d');
    }
    // Fix round 1, fix 11: on a touch screen the narrow "3D" button is at least 44px wide (G3's touch size), in the line above
    // the board and in full screen
    for (const size of sizes.filter((x) => x.width < 400)) {
      await page.context().close();
      page = await U.open(size, club(), { game: GAME12, tab: 'play', size, ls: { [KHINT]: 'true' } });
      await openGame(page, size);
      const w = () => page.evaluate(() => { const b = document.getElementById('v3dBtn').getBoundingClientRect(); return [b.width, b.height]; });
      let x = await w(); assert.ok(x[0] >= 44 && x[1] >= 44, size.width + ': touch, the button is 44px or more: ' + x);
      await U.hit(page, '#fullBtn'); await fsOpen(page);
      x = await w(); assert.ok(x[0] >= 44 && x[1] >= 44, size.width + ': touch, full screen: ' + x);
    }
    return page;
  }],
  // Criterion 3 is withdrawn (Suresh, 2026-12-07): the board keeps its full width; a long message scrolls in the bubble with
  // the fade, as on main (fs1.spec.js Fix 6 checks it). The case only measures how much scrolls.
  ['C3 (withdrawn, measured only): at 360x568 in full screen, how much of Rani’s bubble is cut (a lesson’s steps, the three hints, a missed puzzle)', async (vp) => {
    if (vp.width !== 360) return { skip: '360x568 is opened from the 360 run' };
    const size = { width: 360, height: 568 }, ls = { [KFS]: 'true' }, cuts = [];
    const bub0 = (page) => page.evaluate(() => { const b = document.querySelector('#coachStrip .bub'); if (!b || !b.getClientRects().length) return null; return { cut: b.scrollHeight > b.clientHeight + 1, sh: b.scrollHeight, ch: b.clientHeight, text: b.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) }; });
    const bub = async (page, what) => { const b = await bub0(page); if (b && b.cut) cuts.push(what + ' ' + b.sh + '/' + b.ch + 'px'); return b; };
    let page = await U.open(size, club(), { size, ls });
    await startLesson(page); await page.waitForTimeout(300);
    for (let i = 0; i < 8 && (await st(page, 'mode')) === 'lesson'; i++) {
      const b = await bub(page, 'lesson step ' + (i + 1)); assert.ok(b, 'lesson step ' + (i + 1) + ': the bubble shows');
      if (i === 1) await shot(page, 'c3_lesson_step2');
      await U.hit(page, '#navNext'); await page.waitForTimeout(300);
    }
    await page.context().close();
    page = await U.open(size, club(), { game: GAME12, tab: 'play', size, ls });
    await openGame(page, size);
    for (let i = 1; i <= 3; i++) { await U.hit(page, '#hintBtn'); await page.waitForTimeout(400); await idle(page); const b = await bub(page, 'hint ' + i); assert.ok(b, 'hint ' + i + ': the bubble shows'); }
    await shot(page, 'c3_hint3');
    await page.context().close();
    page = await U.open(size, club(), { size, ls });
    await startRated(page);
    const bad = await page.evaluate(() => { const P = window.__coach.st.pz, want = P.p.sol[P.step].slice(0, 4), m = P.g.moves({ verbose: true }).filter((x) => x.from + x.to !== want)[0]; return [m.from, m.to]; });
    await page.locator('#board .sq[data-sq="' + bad[0] + '"]').click(); await page.locator('#board .sq[data-sq="' + bad[1] + '"]').click();
    await page.waitForFunction(() => window.__coach.st.ses.canNext, null, { timeout: 20000 }); await page.waitForTimeout(300);
    const b = await bub(page, 'missed puzzle'); assert.ok(b, 'missed puzzle: the bubble shows');
    note('C3 360x568 full screen, cut (needed/shown): ' + (cuts.join(', ') || 'none'));
    return page;
  }],
  ['C4: the verdict card fits the screen at 320 wide with 130% text (no sideways scroll), while a review is analysed and after', async (vp) => {
    if (vp.width !== 360) return { skip: '320 wide is opened from the 360 run' };
    const size = { width: 320, height: 568 }, page = await newPage(vp, club(), { game: GAME12, tab: 'play', size });
    await big(page); await openGame(page, size);
    await U.hit(page, '#reviewBtn'); await page.waitForFunction(() => window.__coach.st.mode === 'review');
    // fix round 1, fix 9: and no word of the title is broken across two lines ("Engine’s" stays whole)
    const wide = () => page.evaluate(() => {
      const t = document.getElementById('vTitle'), r = t.getBoundingClientRect(), rg = document.createRange(), broken = [];
      const tw = document.createTreeWalker(t, 4);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) for (const m of n.nodeValue.matchAll(/\S+/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); if (new Set([...rg.getClientRects()].filter((q) => q.width).map((q) => Math.round(q.top))).size > 1) broken.push(m[0]); }
      return { sw: document.documentElement.scrollWidth, vw: innerWidth, title: t.textContent, right: r.right, broken };
    });
    for (let i = 0; i < 3; i++) {
      const w = await wide();
      assert.ok(w.sw <= w.vw && w.right <= w.vw + 0.5, 'no sideways scroll, the title inside: ' + JSON.stringify(w));
      assert.deepEqual(w.broken, [], 'no word broken across lines: ' + JSON.stringify(w));
      await page.locator('#navNext').click(); await page.waitForTimeout(200);
    }
    await page.evaluate(() => document.getElementById('coach').scrollIntoView()); await shot(page, 'c4_verdict_320_130');
    return page;
  }],
  // U5-D11 (fix round 1, fix 5): a sideways phone in full screen has no free strip on the picture (the letters touch its top
  // and bottom edges): there the line stands in the right column, above the buttons, off the board and clear of the bubble.
  ['C5, U5-D11: the 3D gesture line covers none of the near row’s file letters; sideways in full screen it is above the buttons', async (vp) => {
    if (vp.width !== 360) return { skip: 'all sizes are opened from the 360 run' };
    let page;
    for (const size of [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }, { width: 915, height: 412 }, { width: 640, height: 360 }]) for (const fsOn of [false, true]) {
      if (page) await page.context().close();
      page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana', v3d: true, size, ls: fsOn ? { [KFS]: 'true' } : {} });
      await openGame(page, size); await wait3d(page);
      await page.waitForFunction(() => { const h = document.getElementById('hint3d'); return h && !h.hidden; }, null, { timeout: 10000 });
      await page.waitForTimeout(400);
      const m = await letters3d(page), what = size.width + 'x' + size.height + (fsOn ? ' full screen' : '');
      assert.ok(m.line, what + ': the line is up');
      const ov = Math.max(0, Math.min(m.line.b, m.letters.b) - Math.max(m.line.t, m.letters.t)) * (Math.min(m.line.r, m.letters.r) > Math.max(m.line.l, m.letters.l) ? 1 : 0);
      note('C5 ' + what + ': line ' + Math.round(m.line.l) + ',' + Math.round(m.line.t) + '-' + Math.round(m.line.r) + ',' + Math.round(m.line.b) + ', letters ' + Math.round(m.letters.t) + '-' + Math.round(m.letters.b) + ', overlap ' + ov.toFixed(1) + 'px');
      assert.ok(ov <= 0.5, what + ': the line covers the letters by ' + ov.toFixed(1) + 'px');
      if (fsOn && size.width > size.height && size.width < 1000) {
        // with a message in the bubble too (Hint), the line stays where it is: right column, just above the buttons
        await page.locator('#hintBtn').click(); await page.waitForTimeout(300);
        const k = await page.evaluate(() => {
          const bx = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
          return { line: bx('#hint3d'), board: bx('#board'), row: bx('.boardcol > .controls:not([hidden])'), bub: bx('#coachStrip .bub'), name: bx('.boardcol > .pbot .pname') };
        });
        const hit = (a, c) => !!a && !!c && a.l < c.r - 0.5 && a.r > c.l + 0.5 && a.t < c.b - 0.5 && a.b > c.t + 0.5;
        assert.ok(k.line, what + ': the line is still up with the hint: ' + JSON.stringify(k));
        assert.ok(k.line.l >= k.board.r - 0.5, what + ': the line is right of the board: ' + JSON.stringify(k));
        assert.ok(k.line.b <= k.row.t + 0.5 && k.row.t - k.line.b <= 12, what + ': just above the buttons: ' + JSON.stringify(k));
        assert.ok(!hit(k.line, k.bub) && !hit(k.line, k.name), what + ': clear of the bubble and the name line: ' + JSON.stringify(k));
        await shot(page, 'c5_side_fs_line');
      }
      if (size.width === 360 && !fsOn) await shot(page, 'c5_line_360');
    }
    return page;
  }],
  // ---------- B. Accessibility and focus ----------
  // Fix round 1, fix 10: also on a selected square and a hint square; and a letter keeps one colour whatever its square shows
  // (U5's first version turned a dark square's letter from near-white to near-black when it became the last move). The letter
  // is read against what is right behind it: its own background where it has one, else the square under its overlay.
  ['C6: the board’s coordinates are 4.5:1 or more on light and dark squares (plain, last move, selected, hint), light and dark theme; one colour each', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp);
    const STATES = { plain: null, 'last move': 'last', selected: 'sel', hint: 'hl' };
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme }); await page.waitForTimeout(100);
      const fgs = { light: new Set(), dark: new Set() };
      for (const [state, cls] of Object.entries(STATES)) {
        const r = await page.evaluate(([fn, cls]) => {
          const C = eval('(' + fn + ')')(), out = [];
          document.querySelectorAll('#board .sq .coord').forEach((c) => {
            const sq = c.closest('.sq'), had = ['last', 'sel', 'hl'].filter((k) => sq.classList.contains(k));
            had.forEach((k) => sq.classList.remove(k)); if (cls) sq.classList.add(cls);
            const bg = C.p(getComputedStyle(sq).backgroundColor), ov = getComputedStyle(sq, '::before'), lay = cls && ov.content !== 'none' ? C.p(ov.backgroundColor) : null;
            const own = C.p(getComputedStyle(c).backgroundColor), mine = own.length > 3 && own[3] === 0 ? null : own;
            const under = mine || (lay ? C.over(lay, bg) : bg), fg = C.p(getComputedStyle(c).color), a = C.lum(fg), b = C.lum(under);
            out.push({ sq: sq.dataset.sq, kind: sq.classList.contains('l') ? 'light' : 'dark', fg: getComputedStyle(c).color, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) });
            if (cls) sq.classList.remove(cls); had.forEach((k) => sq.classList.add(k));
          });
          return out;
        }, [contrastFn.toString(), cls]);
        assert.ok(r.length >= 15, 'coordinates on screen: ' + r.length);
        for (const k of ['light', 'dark']) {
          const g = r.filter((x) => x.kind === k), min = Math.min(...g.map((x) => x.ratio));
          g.forEach((x) => fgs[k].add(x.fg));
          note('C6 ' + scheme + ' theme, ' + k + ' squares, ' + state + ': ' + min.toFixed(2) + ':1');
          assert.ok(min >= 4.5, scheme + ' theme, ' + k + ' squares, ' + state + ': ' + min.toFixed(2));
        }
      }
      for (const k of ['light', 'dark']) assert.equal(fgs[k].size, 1, scheme + ' theme, ' + k + ' squares: one letter colour in every state: ' + [...fgs[k]]);
      await page.evaluate(() => { const s = document.querySelector('#board .sq[data-sq="a1"]'); s.classList.add('sel'); document.querySelector('#board .sq[data-sq="b1"]').classList.add('last'); document.querySelector('#board .sq[data-sq="a2"]').classList.add('hl'); });
      await shot(page, 'c6_coords_' + scheme);
      await page.evaluate(() => { document.querySelector('#board .sq[data-sq="a1"]').classList.remove('sel'); document.querySelector('#board .sq[data-sq="b1"]').classList.remove('last'); document.querySelector('#board .sq[data-sq="a2"]').classList.remove('hl'); });
    }
    return page;
  }],
  // Fix round 2, fix 4: the letter's own-colour chip (fix round 1, fix 10) painted over the hint ring and the corner of the
  // keyboard focus ring, and showed as a thin edge round a token's role badge. The chip now stays inside the rings (the letters
  // 4px in at least, the chip's 1px edge on the inner sides only), and a file letter under a badge (bottom right of a token,
  // G1), which covers it, is not drawn.
  ['C6b (fix round 2, fix 4): a coordinate’s chip stays off the hint ring and the focus ring; a letter under a token’s badge is not drawn (no chip, no sliver)', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana', dpr: SHOTS ? 3 : 1 });
    await openGame(page, vp);
    await idle(page); await page.waitForTimeout(300);
    // a hint on a2, the last move's marks on b1 and e1 (set again before each look: a render clears them)
    const mark = () => page.evaluate(() => { const q = (s) => document.querySelector('#board .sq[data-sq="' + s + '"]'); q('a2').classList.add('hl'); q('b1').classList.add('last'); q('e1').classList.add('last'); });
    await page.keyboard.press('Shift'); await page.focus('#board .sq[data-sq="a3"]'); // a keyboard focus: the square's ring shows
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme }); await page.waitForTimeout(100);
      await mark();
      const r = await page.evaluate(() => {
        const px = (v) => parseFloat(v) || 0, sq = (s) => document.querySelector('#board .sq[data-sq="' + s + '"]');
        const hs = getComputedStyle(sq('a2'), '::before').boxShadow.match(/(-?[\d.]+)px/g).map(px), hint = hs[hs.length - 1]; // inset 0 0 0 4px: the spread
        const f = sq('a3'), fc = getComputedStyle(f), focus = Math.max(0, -px(fc.outlineOffset)), fv = f.matches(':focus-visible');
        const band = Math.max(hint, focus), bad = [], badge = [], rims = [];
        // the glyph's ink: its advance box from a Range, its ink from the canvas's measure of the same font
        const g2 = document.createElement('canvas').getContext('2d'), rg = document.createRange();
        const ink = (c) => { const cs = getComputedStyle(c); g2.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const m = g2.measureText(c.textContent); rg.selectNodeContents(c); const q = rg.getBoundingClientRect(), base = q.top + m.fontBoundingBoxAscent; return { l: q.left - m.actualBoundingBoxLeft, r: q.left + m.actualBoundingBoxRight, t: base - m.actualBoundingBoxAscent, b: base + m.actualBoundingBoxDescent }; };
        const corners = (k) => [[k.l, k.t], [k.r, k.t], [k.l, k.b], [k.r, k.b]];
        for (const c of document.querySelectorAll('#board .coord')) {
          const s0 = c.closest('.sq'), sb = s0.getBoundingClientRect(), b = c.getBoundingClientRect(), cs = getComputedStyle(c);
          const chip = cs.visibility !== 'hidden' && (!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) || cs.boxShadow !== 'none');
          // the chip: the box, and its shadow (x, y, blur, spread) where it reaches past the box
          const v = cs.boxShadow === 'none' ? [0, 0, 0, 0] : cs.boxShadow.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+px/g).map(px).concat([0, 0, 0, 0]).slice(0, 4);
          const ext = { l: Math.max(0, v[3] - v[0]), t: Math.max(0, v[3] - v[1]), r: Math.max(0, v[0] + v[3]), b: Math.max(0, v[1] + v[3]) };
          const tag = s0.querySelector('.ptag circle'), disc = s0.querySelector('.pc svg > g > circle');
          if (tag && c.classList.contains('f')) {
            const t = tag.getBoundingClientRect(), cx = (t.left + t.right) / 2, cy = (t.top + t.bottom) / 2, rr = t.width / 2;
            badge.push({ sq: s0.dataset.sq, drawn: cs.visibility !== 'hidden', far: +Math.max(...corners(ink(c)).map(([x, y]) => Math.hypot(x - cx, y - cy))).toFixed(1), r: +rr.toFixed(1) });
            continue;
          }
          if (disc && c.classList.contains('r')) { const t = disc.getBoundingClientRect(), cx = (t.left + t.right) / 2, cy = (t.top + t.bottom) / 2; rims.push(+(Math.min(...corners(ink(c)).map(([x, y]) => Math.hypot(x - cx, y - cy))) - t.width / 2).toFixed(1)); }
          if (!chip) continue;
          const room = { l: b.left - ext.l - sb.left, t: b.top - ext.t - sb.top, r: sb.right - b.right - ext.r, b: sb.bottom - b.bottom - ext.b };
          const min = Math.min(room.l, room.t, room.r, room.b);
          if (min < band - 0.01) bad.push({ sq: s0.dataset.sq, c: c.textContent, room: +min.toFixed(2) });
        }
        const room0 = (() => { const c = sq('a8').querySelector('.coord'), b = c.getBoundingClientRect(), sb = sq('a8').getBoundingClientRect(); return +(b.left - sb.left).toFixed(1); })();
        return { hint, focus, fv, band, bad, badge, room0, rims };
      });
      const what = vp.width + ' ' + scheme;
      assert.ok(r.fv, what + ': the focus ring shows');
      note('C6b ' + what + ': rings ' + r.hint + 'px (hint) and ' + r.focus + 'px (focus); a chip’s outer edge ' + r.room0 + 'px from the square’s edge; a file letter’s ink under a badge, its far corner from the badge’s centre (badge radius) ' + JSON.stringify(r.badge.map((x) => x.sq + (x.drawn ? ' drawn' : '') + ' ' + x.far + ' (' + x.r + ')')) + '; a rank digit’s ink from a token’s rim (negative: over it) ' + JSON.stringify(r.rims));
      assert.deepEqual(r.bad, [], what + ': every chip is inside the rings (' + r.band + 'px): ' + JSON.stringify(r.bad));
      assert.ok(r.badge.length >= 4, what + ': letters under a badge: ' + JSON.stringify(r.badge));
      // the badge covers the letter (at 1280 all but a sliver of its ink: the far corner of its ink box is past the badge's
      // edge): it is not drawn there, so no chip and no sliver show round the badge
      for (const x of r.badge) assert.equal(x.drawn, false, what + ' ' + x.sq + ': the letter under the badge is not drawn: ' + JSON.stringify(x));
      if (SHOTS) {
        const z = await page.evaluate(() => { const b = document.querySelector('#board .sq[data-sq="a1"]').getBoundingClientRect(); return { x: b.left, y: b.top - 2 * b.height, w: 5 * b.width, h: 3 * b.height }; });
        await mark(); await shot(page, 'c6b_coords_' + scheme, { clip: { x: z.x, y: z.y, width: z.w, height: z.h } });
      }
    }
    return page;
  }],
  ['C7: with reduce motion the eval bar does not animate (wide, the phone’s board screen, full screen)', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openGame(page, vp);
    const tr = () => page.evaluate(() => { const c = getComputedStyle(document.getElementById('evalfill')); return c.transitionDuration.split(',').map(parseFloat); });
    assert.ok((await tr()).every((d) => d === 0), (PH(vp) ? 'the board screen' : 'wide') + ': no transition: ' + JSON.stringify(await tr()));
    // fix round 1, fix 11: full screen too, as the title says
    await enterFs(page);
    assert.ok((await tr()).every((d) => d === 0), 'full screen: no transition: ' + JSON.stringify(await tr()));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    assert.ok((await tr()).some((d) => d > 0), 'it still moves without reduce motion');
    return page;
  }],
  ['C8: Reset view is read out when it is pressed (its existing words)', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana', v3d: true, ls: { [KHINT]: 'true' } });
    await openGame(page, vp); await wait3d(page);
    const c = await page.locator('.b3dcanvas').boundingBox(), x = c.x + c.width / 2, y = c.y + c.height * 0.55;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y, { steps: 4 }); await page.mouse.move(x + 90, y - 20, { steps: 4 }); await page.mouse.up();
    await page.waitForFunction(() => { const b = document.getElementById('resetView'); return b && !b.hidden && b.getClientRects().length; }, null, { timeout: 10000 });
    await page.evaluate(() => { document.getElementById('view3dLive').textContent = ''; });
    await page.locator('#resetView').click();
    await page.waitForFunction((t) => document.getElementById('view3dLive').textContent === t, WORDS.reset, { timeout: 3000 });
    assert.equal(await page.evaluate(() => document.getElementById('view3dLive').getAttribute('aria-live')), 'polite', 'a polite live region');
    return page;
  }],
  // Fix round 1, fix 8: in a game the mode bar's button is "Train instead" (Enter would leave the game), so it is no twin of
  // the Close bar's Close: a control with no twin on wide gives the focus to the coach card's heading (#stripCue too).
  // Fix 7: after the card's Next by keyboard on wide, the focus is on the new question's Safe, not on the page.
  ['C9: turning from phone to wide never puts the focus on the tab bar or a button that leaves; a keyboard quiz on wide keeps the focus on its controls', async (vp) => {
    if (vp.width === 412) return { skip: 'the switch is checked from the 360 run, the quiz at 1280' };
    let page;
    if (vp.width === 360) {
      const want = { actGear: 'settingsBtn', actText: 'vTitle', actClose: 'vTitle', hintBtn: 'hintBtn', stripCue: 'vTitle' };
      for (const id of Object.keys(want)) {
        if (page) await page.context().close();
        const size = id === 'stripCue' ? { width: 360, height: 640 } : vp; // the arrow shows where the bubble is under the fold
        page = await newPage(vp, club(), { game: GAME12, tab: 'play', size }); await openGame(page, size);
        if (id === 'stripCue') { // the second hint is longer than the room under the board at 360x640: the arrow shows
          for (let i = 0; i < 2; i++) { await page.locator('#hintBtn').click(); await page.waitForTimeout(400); }
          await page.waitForFunction(() => { const c = document.getElementById('stripCue'); return c && !c.hidden && c.getClientRects().length; }, null, { timeout: 5000 });
        }
        await page.locator('#' + id).focus(); await page.waitForTimeout(1100); // the player's last tap is more than a second ago
        assert.equal((await active(page)).id, id, id + ': has the focus before the turn');
        await page.setViewportSize({ width: 1280, height: 900 }); await page.waitForTimeout(400);
        const a = await active(page);
        assert.ok(!a.inTabs && !a.body, id + ': the focus is not on the tab bar or the page: ' + JSON.stringify(a));
        assert.ok(!/Train instead/.test(a.text), id + ': not on "Train instead": ' + JSON.stringify(a));
        assert.equal(a.id, want[id], id + ': its place on the wide screen: ' + JSON.stringify(a));
      }
      await page.context().close();
      page = await newPage(vp, club(), {}); await startRated(page); await solvePuzzle(page); await page.waitForTimeout(400);
      await page.locator('#fullNext').focus(); await page.waitForTimeout(1100);
      await page.setViewportSize({ width: 1280, height: 900 }); await page.waitForTimeout(400);
      const a = await active(page);
      assert.deepEqual([a.act, a.card, a.inTabs], ['next', 'sessionCard', false], 'Next under the board: the card’s Next on the wide screen: ' + JSON.stringify(a));
      return page;
    }
    page = await newPage(vp, club(), { tab: 'train' });
    await page.locator('#panel-train [data-train="safety"]').click();
    const ready = () => page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'quiz' && c.qz && c.qz.mv && !c.qz.answered && !c.busy; }, null, { timeout: 20000 });
    await ready();
    // the keyboard alone from here: Tab to Safe, Enter, Enter on the card's Next, and the next question's controls
    for (let i = 0; i < 200 && (await active(page)).id !== 'qSafe'; i++) await page.keyboard.press('Tab'); // past the 64 squares
    assert.equal((await active(page)).id, 'qSafe', 'Tab reaches Safe');
    for (const k of ['qSafe', 'qBlunder']) {
      if (k === 'qBlunder') { await page.keyboard.press('Tab'); assert.equal((await active(page)).id, 'qBlunder', 'Tab from Safe reaches Blunder'); }
      await page.keyboard.press('Enter'); await page.waitForTimeout(400);
      let a = await active(page);
      assert.deepEqual([a.act, a.card], ['next', 'sessionCard'], k + ' by keyboard: the focus is on the card’s Next: ' + JSON.stringify(a));
      await page.keyboard.press('Enter');
      await ready(); await page.waitForTimeout(300);
      a = await active(page);
      assert.equal(a.id, 'qSafe', 'after Next: the focus is on the new question’s Safe, not the page: ' + JSON.stringify(a));
      await page.keyboard.press('Tab'); a = await active(page);
      assert.ok(!a.body && !/Start 10 rated/.test(a.text), 'and Tab goes on inside the question: ' + JSON.stringify(a));
      await page.keyboard.press('Shift+Tab');
    }
    return page;
  }],
  ['C10: the focus ring of the open stage card’s title does not touch the line under it', async (vp) => {
    const page = await newPage(vp, club(), {});
    const b = page.locator('#stageCard button[aria-expanded]');
    if (await b.getAttribute('aria-expanded') !== 'true') await b.click();
    await page.waitForTimeout(400); // the card's inside has faded in (it starts 4px higher)
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const b = document.querySelector('#stageCard button[aria-expanded]'), cs = getComputedStyle(b), r = b.getBoundingClientRect(), body = document.getElementById(b.getAttribute('aria-controls'));
      const tw = document.createTreeWalker(body, 4), rg = document.createRange(); let top = null;
      for (let n = tw.nextNode(); n && top == null; n = tw.nextNode()) { if (!/\S/.test(n.nodeValue) || !n.parentElement.getClientRects().length) continue; rg.selectNodeContents(n); const q = rg.getClientRects()[0]; if (q) top = q.top; }
      return { focused: document.activeElement === b && b.matches(':focus-visible'), ring: r.bottom + parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth), text: top };
    });
    assert.equal(r.focused, true, 'the title has the keyboard focus');
    note('C10 ' + vp.width + ': ring bottom ' + r.ring.toFixed(1) + ', next line ' + r.text.toFixed(1));
    assert.ok(r.ring < r.text, 'a gap between the ring and the next line: ' + JSON.stringify(r));
    await page.evaluate(() => document.getElementById('stageCard').scrollIntoView()); await shot(page, 'c10_stage_ring');
    return page;
  }],
  ['C11, U5-D8: "Pinch to zoom" is in the gesture line on touch screens only; a mouse gets "Drag to turn."', async (vp) => {
    let page;
    for (const touch of [false, true]) {
      if (page) await page.context().close();
      page = await newPage(vp, club(), { game: GAME12, tab: 'play', set: 'ramayana', v3d: true, touch });
      await openGame(page, vp); await wait3d(page);
      await page.waitForFunction(() => { const h = document.getElementById('hint3d'); return h && !h.hidden; }, null, { timeout: 10000 });
      const w = touch ? WORDS.hintTouch : WORDS.hintMouse;
      assert.equal(await page.evaluate(() => document.getElementById('hint3d').textContent), w, (touch ? 'touch' : 'mouse') + ': the line');
      await page.waitForFunction((t) => document.getElementById('view3dLive').textContent === t, w, { timeout: 3000 });
    }
    return page;
  }],
  // ---------- C. Clarity ----------
  ['C12, U5-D6: the note under the set grid starts with the set’s name and picking another set moves nothing below it', async (vp) => {
    const page = await newPage(vp, club(), { set: 'classic' });
    await page.evaluate(() => window.__coach.openSettings('look')); await page.waitForTimeout(300);
    const S = await page.evaluate(() => Object.fromEntries(Object.keys(window.Avatar.SETS).map((k) => [k, { name: Avatar.SETS[k].name, note: Avatar.SETS[k].note }])));
    const look = () => page.evaluate(() => { const p = document.querySelector('#lookSet .setpicked'), g = document.querySelector('#lookSet .setgrid').getBoundingClientRect(), n = p.nextElementSibling.getBoundingClientRect(); return { line: p.innerText.trim(), hidden: p.getAttribute('aria-hidden'), below: +(n.top - g.bottom).toFixed(2), h: +p.getBoundingClientRect().height.toFixed(2) }; });
    let first = null;
    for (const id of ['classic', 'royal', 'ramayana', 'heroes', 'chola', 'wizard']) {
      await page.locator('#lookSet [data-set="' + id + '"]').click(); await page.waitForTimeout(150);
      const l = await look();
      assert.equal(l.line, S[id].name + ': ' + S[id].note, id + ': the line');
      assert.equal(l.hidden, 'true', 'a screen reader has the note as the tile’s description');
      if (!first) first = l; else assert.equal(l.below, first.below, id + ': what is below the line has moved ' + (l.below - first.below) + 'px');
    }
    note('C12 ' + vp.width + ': the note line is ' + first.h + 'px for every set; 0px move below it');
    await shot(page, 'c12_note');
    return page;
  }],
  // U5-D9 (Suresh, fix round 1, fix 4): in full screen during a lesson (its steps, and its game, whose goal card full screen
  // hides) the name in the top line is a button: a tap or Enter shows the course goal again in Rani's bubble, in the goal's own
  // words; the next coach message replaces it. Its name is the name plus "Course goal". Not there in an ordinary game.
  ['C13, U5-D9: in full screen during a lesson, the name in the top line is a button that shows the course goal again', async (vp) => {
    if (vp.width !== 360) return { skip: 'a phone in full screen, from the 360 run' };
    let page = await U.open(vp, club(), { ls: { [KFS]: 'true' } });
    const goalBtn = () => page.getByRole('button', { name: RULES + ', ' + GOAL, exact: true });
    await startLesson(page); await fsOpen(page); await page.waitForTimeout(300);
    const unitGoal = await page.evaluate(() => window.__coach.st.ls.unit.goal);
    assert.equal(await goalBtn().count(), 1, 'the lesson’s name is a button named "' + RULES + ', ' + GOAL + '"');
    const box = await goalBtn().boundingBox();
    assert.ok(box.height >= 44, 'a 44px touch target: ' + JSON.stringify(box));
    assert.ok(!(await bubble(page)).title.startsWith(GOAL), 'the bubble has the lesson step');
    // fix round 2, fix 5: a screen reader says the lesson's name once in the top line's group, not once for a heading and again
    // for the button: the button is in the screen's one heading (a heading that holds a button, as WAI-ARIA's accordion: its
    // name is the button's), and the name under the button is not read. Counted: the nodes that say it themselves (leaves).
    const tree = await page.locator('#fullText').ariaSnapshot(), said = tree.split('\n').slice(1).filter((l) => l.includes(RULES) && !/:\s*$/.test(l));
    note('C13 the top line for a screen reader: ' + tree.replace(/\n\s*/g, ' | '));
    assert.equal(said.length, 1, 'the lesson’s name is said once in the group: ' + tree);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('[role="heading"][aria-level="1"], h1')].filter((e) => e.getClientRects().length > 0).map((e) => e.contains(document.getElementById('fullGoal')))), [true], 'the screen’s one heading holds the button');
    await U.hit(page, '#fullGoal'); await page.waitForTimeout(200);
    let b = await bubble(page);
    assert.equal(b.title, GOAL + ' · ' + RULES, 'a tap: the goal’s title in the bubble');
    assert.ok(b.text.includes(unitGoal), 'and the goal: ' + JSON.stringify(b));
    await shot(page, 'c13_goal_lesson');
    await U.hit(page, '#navNext'); await page.waitForTimeout(300);
    b = await bubble(page); assert.ok(!b.title.startsWith(GOAL), 'the next step replaces it: ' + JSON.stringify(b));
    await page.locator('#fullGoal').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    b = await bubble(page); assert.equal(b.title, GOAL + ' · ' + RULES, 'Enter shows it too');
    // the lesson's game: the goal shows until the first move (FS1), then the name brings it back
    await page.context().close();
    page = await U.open(vp, club(), { ls: { [KFS]: 'true' } });
    await page.evaluate(() => window.__coach.startPart('opening', 'apply')); await fsOpen(page); await idle(page);
    const gameGoal = await page.evaluate(() => window.__coach.st.goal.text);
    const black = await page.evaluate(() => window.__coach.st.user === 'b'); // the lesson's game gives either side
    await move(page, black ? 'd7' : 'e2', black ? 'd5' : 'e4'); await page.waitForFunction(() => !window.__coach.st.busy && window.__coach.st.fb && !window.__coach.st.fb.tmp, null, { timeout: 20000 }); await idle(page);
    b = await bubble(page); assert.ok(!b.title.startsWith(GOAL), 'after the first move Rani speaks of the move: ' + JSON.stringify(b));
    const name = await page.evaluate(() => document.getElementById('fullName').textContent);
    assert.equal(await page.getByRole('button', { name: name + ', ' + GOAL, exact: true }).count(), 1, 'the game’s name is the button');
    await U.hit(page, '#fullGoal'); await page.waitForTimeout(200);
    b = await bubble(page); assert.equal(b.title, GOAL + ' · ' + OPENING, 'the goal again'); assert.ok(b.text.includes(gameGoal), JSON.stringify(b));
    await shot(page, 'c13_goal_game');
    // an ordinary game: no button
    await page.context().close();
    page = await U.open(vp, club(), { game: GAME12, tab: 'play', ls: { [KFS]: 'true' } }); await openGame(page, vp); await fsOpen(page);
    assert.equal(await page.locator('#fullGoal').isVisible(), false, 'no goal button in an ordinary game');
    assert.deepEqual(await page.evaluate(() => [document.getElementById('fullName').getAttribute('role'), document.getElementById('fullName').getAttribute('aria-hidden')]), ['heading', null], 'there the name is the heading, as before');
    return page;
  }],
  // Fix round 2, fix 5: the goal button's keyboard ring (3px, inside the button) ran over the first letter of the name and of
  // the line below it; the words now stand 2px or more inside the ring, and the ring 6px or more off the Exit tile (as the
  // Close bar's, C1c). 360x800 and 320x640, and 130% text (its sides).
  ['C13b (fix round 2, fix 5): the goal button’s focus ring runs over no letter of the top line and keeps off the Exit tile', async (vp) => {
    if (vp.width !== 360) return { skip: 'a phone in full screen, from the 360 run' };
    let page;
    for (const [size, lg] of [[{ width: 360, height: 800 }, false], [{ width: 320, height: 640 }, false], [{ width: 360, height: 800 }, true]]) {
      if (page) await page.context().close();
      page = await newPage(vp, club(), { size, ls: { [KFS]: 'true' }, dpr: SHOTS ? 3 : 1 });
      if (lg) await big(page);
      await startLesson(page); await fsOpen(page); await page.waitForTimeout(300);
      await page.keyboard.press('Shift'); await page.evaluate(() => document.getElementById('fullGoal').focus());
      const r = await page.evaluate(() => {
        const $ = (id) => document.getElementById(id), bx = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, rg = document.createRange();
        // the words' ink: a Range gives each line's run and its baseline (its top plus the font's ascent), the canvas the ink
        const g2 = document.createElement('canvas').getContext('2d');
        const ink = (e) => { const cs = getComputedStyle(e); g2.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const m = g2.measureText(e.textContent); rg.selectNodeContents(e); const b = e.getBoundingClientRect(); return [...rg.getClientRects()].filter((q) => q.width).map((q) => { const base = q.top + m.fontBoundingBoxAscent; return { l: Math.max(b.left, q.left - m.actualBoundingBoxLeft), t: base - m.actualBoundingBoxAscent, r: Math.min(b.right, q.left + m.actualBoundingBoxRight), b: base + m.actualBoundingBoxDescent }; }); };
        const g = $('fullGoal'), cs = getComputedStyle(g);
        return { fv: g.matches(':focus-visible'), goal: bx(g), exit: bx($('fullExit')), words: ink($('fullName')).concat(ink($('fullPlace'))), ow: parseFloat(cs.outlineWidth), oo: parseFloat(cs.outlineOffset) };
      });
      const what = size.width + 'x' + size.height + (lg ? ' 130%' : '');
      assert.ok(r.fv, what + ': the ring shows');
      const inner = { l: r.goal.l - r.oo, t: r.goal.t - r.oo, r: r.goal.r + r.oo, b: r.goal.b + r.oo }, outer = r.goal.l - r.oo - r.ow;
      const air = Math.min(...r.words.map((w) => Math.min(w.l - inner.l, inner.r - w.r))), airV = Math.min(...r.words.map((w) => Math.min(w.t - inner.t, inner.b - w.b)));
      note('C13b ' + what + ': the words’ ink ' + air.toFixed(1) + 'px inside the ring at the sides, ' + airV.toFixed(1) + 'px at the top and bottom; the ring ' + (outer - r.exit.r).toFixed(1) + 'px from the Exit tile');
      assert.ok(air >= 2 - 0.01, what + ': no letter under the ring’s sides: ' + JSON.stringify([r.words, inner]));
      // 130% text: two lines of large text fill the 48px top line, with no room left for a 3px ring above and below them (the
      // ring then touches the tops of the capitals and the descenders below, measured); the sides are checked
      if (!lg) assert.ok(airV >= 0.5, what + ': nor under its top or bottom: ' + JSON.stringify([r.words, inner]));
      assert.ok(outer - r.exit.r >= 6 - 0.01, what + ': the ring 6px or more from the Exit tile: ' + JSON.stringify(r));
      await shot(page, 'c13b_goal_focus' + (lg ? '_130' : ''), { clip: { x: 0, y: 0, width: size.width, height: 60 } });
    }
    return page;
  }],
  // U5-D10 (Suresh, fix round 1, fix 2): the end card keeps the end message; Rani's line (the bubble on a phone, the coach card
  // on wide) has her own comment on the last move ("Best move"), without the stale tip, and none of the end card's words. Her
  // bubble stays under the button rows (U2-D3), so the end card's buttons are where they are on main (main: Review this game
  // 24px on screen at 360x640, 50px at 360x800 and 1280x900; New game 0px, 44px and 44px).
  ['C14, U5-D10: after the winning move the end card has the end message; Rani has her own comment, no stale tip, no repeat', async (vp) => {
    const MAIN = { '360x640': { review: 24, newgame: 0 }, '360x800': { review: 50, newgame: 44 }, '1280x900': { review: 50, newgame: 44 } };
    let page;
    for (const size of (vp.width === 360 ? [{ width: 360, height: 640 }, vp] : [vp])) {
      if (page) await page.context().close();
      page = await newPage(vp, club(), { game: MATE1, tab: 'play', size });
      await openGame(page, size);
      await move(page, 'h5', 'f7');
      await page.waitForFunction(() => window.__coach.st.recorded && !window.__coach.st.busy, null, { timeout: 20000 }); await page.waitForTimeout(1500);
      const r = await page.evaluate(() => {
        const on = (e) => !!e && e.getClientRects().length > 0, q = (s) => document.querySelector(s), nav = q('.tabs');
        const bot = nav && on(nav) && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().top : innerHeight;
        const vis = (re) => { const b = [...document.querySelectorAll('#gameEnd .ec-btns button')].find((x) => on(x) && re.test(x.textContent)); if (!b) return null; const r = b.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, bot) - Math.max(r.top, 0)); };
        return { fb: window.__coach.st.fb, coach: on(q('#coach')) ? q('#coach').innerText : '', strip: on(q('#coachStrip .bub')) ? q('#coachStrip .bub').textContent : null,
          endT: on(q('#gameEnd .ec-title')) ? q('#gameEnd .ec-title').textContent : null, endX: on(q('#gameEnd .ec-text')) ? q('#gameEnd .ec-text').textContent : null,
          review: vis(/Review this game/), newgame: vis(/New game/), page: document.body.innerText };
      });
      const what = size.width + 'x' + size.height;
      assert.deepEqual([r.endT, r.endX], ['Checkmate. You win!', 'Great finish. Review it, then try a stronger opponent.'], what + ': the end card keeps the end message');
      assert.equal(r.fb.title, 'Best move', what + ': Rani’s own comment on the winning move');
      assert.ok(!r.fb.tip, what + ': no tip after the last move: ' + r.fb.tip);
      assert.ok(!/Careful with the queen/.test(r.page), what + ': the opening tip is gone from the screen');
      const line = PH(size) ? r.strip : r.coach;
      assert.ok(line && /Best move/.test(line), what + ': her line says it: ' + line);
      assert.ok(!line.includes(r.endT) && !line.includes(r.endX), what + ': her line repeats none of the end card’s words: ' + line);
      if (MAIN[what]) {
        note('C14 ' + what + ': on screen, Review this game ' + r.review + 'px (main ' + MAIN[what].review + '), New game ' + r.newgame + 'px (main ' + MAIN[what].newgame + ')');
        assert.ok(r.review >= MAIN[what].review - 0.5 && r.newgame >= MAIN[what].newgame - 0.5, what + ': the end card’s buttons are as visible as on main: ' + JSON.stringify([r.review, r.newgame]));
      }
      await shot(page, 'c14_mate');
    }
    return page;
  }],
  // Fix round 2, fix 1: U5-D10 for a Beginner, whose lines say the move in plain words (Words.say). The player's mating move
  // read "Checkmate. You won!" on the coach card beside the end card's "Checkmate. You win!" (wide), and a mate by Rani's
  // partner added "Checkmate. Rani’s partner won." to the bubble beside the end card's "Checkmate" (phones). The end card has
  // the result; Rani's line has her own comment on the move, or nothing new. Main's buttons: 50px and 44px on screen.
  ['C14b, U5-D10 for a Beginner (fix round 2, fix 1): after a win or a loss Rani’s line says neither who won nor the end card’s words', async (vp) => {
    if (vp.width === 412) return { skip: '360x800 and 1280' };
    const MAIN = { review: 50, newgame: 44 }, SAY = ['Checkmate. You won!', 'Checkmate. Rani’s partner won.'];
    const END = { win: ['Checkmate. You win!', 'Great finish. Review it.'], loss: ['Checkmate', 'Rani’s partner wins this one. Review it to find the turning point.'] };
    let page;
    for (const kind of ['win', 'loss']) {
      if (page) await page.context().close();
      // the loss: 1. f3 e5 2. g4 Qh4# (Rani's partner at level 3 takes the mate)
      page = await newPage(vp, prof(), { game: kind === 'win' ? MATE1 : game(['f3', 'e5'], { level: 3 }), tab: 'play' });
      await openGame(page, vp);
      if (kind === 'win') await move(page, 'h5', 'f7'); else await move(page, 'g2', 'g4');
      await page.waitForFunction(() => window.__coach.st.recorded && !window.__coach.st.busy, null, { timeout: 30000 }); await page.waitForTimeout(1500);
      const r = await page.evaluate(() => {
        const on = (e) => !!e && e.getClientRects().length > 0, q = (s) => document.querySelector(s), nav = q('.tabs');
        const bot = nav && on(nav) && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().top : innerHeight;
        const vis = (re) => { const b = [...document.querySelectorAll('#gameEnd .ec-btns button')].find((x) => on(x) && re.test(x.textContent)); if (!b) return null; const r = b.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, bot) - Math.max(r.top, 0)); };
        return { fb: window.__coach.st.fb, coach: (on(q('#coach')) ? q('#coach').innerText : '') + ' ' + (on(q('#oppCard')) ? q('#oppCard').innerText : ''), strip: on(q('#coachStrip .bub')) ? q('#coachStrip .bub').textContent : null,
          endT: on(q('#gameEnd .ec-title')) ? q('#gameEnd .ec-title').textContent : null, endX: on(q('#gameEnd .ec-text')) ? q('#gameEnd .ec-text').textContent : null,
          review: vis(/Review this game/), newgame: vis(/New game/), plain: document.getElementById('vMove').classList.contains('words') };
      });
      const what = vp.width + ' ' + kind, line = (PH(vp) ? r.strip : r.coach) || '';
      assert.ok(r.plain, what + ': a Beginner (plain words)');
      assert.deepEqual([r.endT, r.endX], END[kind], what + ': the end card has the result');
      assert.ok(line.includes(r.fb.title), what + ': her line has her own comment on the move (' + r.fb.title + '): ' + line);
      for (const w of SAY.concat([r.endT, r.endX])) assert.ok(!line.includes(w), what + ': her line does not say "' + w + '": ' + line);
      note('C14b ' + what + ': Rani’s line "' + line.replace(/\s+/g, ' ').trim().slice(0, 90) + '"; on screen, Review this game ' + r.review + 'px, New game ' + r.newgame + 'px (main ' + MAIN.review + ', ' + MAIN.newgame + ')');
      assert.ok(r.review >= MAIN.review - 0.5 && r.newgame >= MAIN.newgame - 0.5, what + ': the end card’s buttons are as visible as on main: ' + JSON.stringify([r.review, r.newgame]));
      await shot(page, 'c14b_beginner_' + kind);
    }
    return page;
  }],
  ['C15 (not reproduced, kept as a check): after Flip the hint’s arrow and the last move’s arrow stand on the same squares', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp);
    const arrow = () => page.evaluate(() => {
      const svg = document.getElementById('arrow'), r = svg.getBoundingClientRect(), ln = svg.querySelector('line'), pg = svg.querySelector('polygon'); if (!ln) return null;
      const at = (x, y) => { const px = r.left + x / 8 * r.width, py = r.top + y / 8 * r.height; const e = [...document.querySelectorAll('#board .sq')].find((s) => { const b = s.getBoundingClientRect(); return px >= b.left && px < b.right && py >= b.top && py < b.bottom; }); return e ? e.dataset.sq : null; };
      const p0 = pg.getAttribute('points').split(' ')[0].split(',').map(Number);
      return at(+ln.getAttribute('x1'), +ln.getAttribute('y1')) + at(p0[0], p0[1]);
    });
    const want = async () => page.evaluate(() => window.__coach.st.arrows.map((a) => a.from + a.to)[0]);
    assert.equal(await arrow(), await want(), 'the last move');
    await page.locator('#flipBtn').click(); assert.equal(await arrow(), await want(), 'the last move, flipped');
    for (let i = 0; i < 3; i++) { await page.locator('#hintBtn').click(); await page.waitForTimeout(300); await idle(page); }
    assert.equal(await arrow(), await want(), 'the hint');
    await page.locator('#flipBtn').click(); assert.equal(await arrow(), await want(), 'the hint, flipped back');
    return page;
  }],
  ['C16 (verified): when 3D cannot start the button says "3D unavailable" and the flat board stays in use', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play', init: [() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : o.apply(this, arguments); }; }, null] });
    await openGame(page, vp);
    await page.locator('#v3dBtn').click();
    await page.waitForFunction(() => /3D unavailable/.test(document.getElementById('v3dBtn').textContent), null, { timeout: 15000 });
    const r = await page.evaluate(() => ({ seen: document.getElementById('v3dBtn').innerText.trim(), pressed: document.getElementById('v3dBtn').getAttribute('aria-pressed'), grid: document.getElementById('grid').getClientRects().length > 0, host: !!document.querySelector('.b3d:not([hidden])') }));
    assert.deepEqual(r, { seen: '3D unavailable', pressed: 'false', grid: true, host: false }, 'the note on the button, the flat board');
    assert.deepEqual(await page.getByRole('button', { name: '3D unavailable', exact: true }).evaluateAll((e) => e.map((x) => x.id)), ['v3dBtn'], 'and its name');
    for (let i = 0; i < 3; i++) { await page.locator('#hintBtn').click(); await page.waitForTimeout(300); await idle(page); }
    const a = await page.evaluate(() => window.__coach.st.arrows[0]);
    await move(page, a.from, a.to);
    return page;
  }],
  ['C17: on a wide screen a lesson’s drill opens in the lesson flow (Learn), not on the Train tab', async (vp) => {
    const page = await newPage(vp, club(), { tab: 'path' });
    await page.evaluate(() => window.__coach.startPart('kq', 'apply'));
    await page.waitForFunction(() => window.__coach.st.mode === 'drill'); await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ tab: window.__coach.st.tab, card: document.getElementById('sessionCard').parentNode.id, shown: document.getElementById('sessionCard').getClientRects().length > 0 }));
    assert.deepEqual(r, { tab: 'path', card: 'panel-path', shown: true }, 'the drill’s card is on the Learn tab, on screen');
    return page;
  }],
  // U5-D7 is withdrawn (fix round 1, fix 1): "Solved!" shows as on main; Rani's bubble leads with it at every size, inside the
  // screen at 360x640 (and in full screen at 360x640 and 360x568; outside full screen at 360x568 the bubble starts under the
  // fold, as on main)
  ['C18: U5-D3 "Welcome", U5-D4 the notes, U5-D2 the credit; "Solved!" leads Rani’s bubble at every size (U5-D7 withdrawn)', async (vp) => {
    let page = await newPage(vp, prof(), {});
    const fb = await st(page, 'fb');
    assert.deepEqual([fb.title, fb.text], [WORDS.welcome, WORDS.readyText], 'U5-D3: the first open Play card');
    if (!PH(vp)) assert.equal(await page.evaluate(() => document.getElementById('vTitle').textContent), WORDS.welcome, 'on the coach card');
    const credit = await page.evaluate(() => [...document.querySelectorAll('.credit')].map((e) => e.textContent.replace(/\s+/g, ' ')).find((t) => t.includes('A Beautiful Game')) || '');
    assert.ok(credit.includes(WORDS.credit), 'U5-D2: ' + credit);
    assert.ok(credit.includes('“A Beautiful Game” by the MaterialX Project (ASWF)') && credit.includes('Ed Mackey') && credit.includes('CC BY 4.0'), 'the rest of the credit stays');
    const S = await page.evaluate(() => Object.fromEntries(Object.keys(window.Avatar.SETS).map((k) => [k, Avatar.SETS[k].note])));
    assert.ok(S.royal.endsWith(WORDS.royalEnd), 'U5-D4: Royal Ivory: ' + S.royal);
    for (const k of Object.keys(S)) if (/Full 3D/.test(S[k])) assert.ok(S[k].endsWith(WORDS.royalEnd), k + ': ' + S[k]);
    const sizes = vp.width === 360 ? [[{ width: 360, height: 640 }, false, true], [{ width: 360, height: 640 }, true, true], [{ width: 360, height: 568 }, true, true], [{ width: 360, height: 568 }, false, false], [vp, false, true]] : [[vp, false, true]];
    for (const [size, fsOn, inView] of sizes) {
      await page.context().close();
      page = await U.open(size, club(), { size, ls: fsOn ? { [KFS]: 'true' } : {} });
      await startRated(page); if (fsOn) await fsOpen(page);
      await solvePuzzle(page); await page.waitForTimeout(600);
      // a wide screen has no bubble for a puzzle: the set's card says it (its title), as on main
      const what = size.width + 'x' + size.height + (fsOn ? ' full screen' : ''), b = PH(size) ? await bubble(page) : await page.evaluate(() => { const h = document.querySelector('#sessionCard h3'); if (!h || !h.getClientRects().length) return null; const r = h.getBoundingClientRect(); return { title: h.textContent, tTop: r.top, tBottom: r.bottom, vh: innerHeight, card: 'sessionCard' }; });
      assert.ok(b && /^Solved/.test(b.title), what + ': Rani’s bubble (wide: the set’s card) leads with "Solved!": ' + JSON.stringify(b));
      note('C18 ' + what + ': "Solved!" in the bubble at ' + Math.round(b.tTop) + '-' + Math.round(b.tBottom) + ' (screen ' + b.vh + ')');
      if (inView) assert.ok(b.tTop >= 0 && b.tBottom <= b.vh, what + ': and on screen: ' + JSON.stringify(b));
      if (size.height === 640 && !fsOn) await shot(page, 'c18_solved');
    }
    return page;
  }],
  // ---------- D. Finish ----------
  ['C19: the set tiles, Home’s "Coach and pieces" row and the fold buttons change on hover where the device can hover; not on touch', async (vp) => {
    const touch = PH(vp), page = touch ? await U.open(vp, club(), {}) : await newPage(vp, club(), {});
    const look = (sel) => page.evaluate((s) => { const c = getComputedStyle(document.querySelector(s)); return [c.backgroundColor, c.borderColor, c.boxShadow].join(' | '); }, sel);
    const rows = ['#lookCard .lookrow', '#stageCard .foldbtn', '#methodsCard .foldbtn'];
    const check = async (sel) => { await page.locator(sel).scrollIntoViewIfNeeded(); await page.mouse.move(0, 0); await page.waitForTimeout(250); const a = await look(sel); await page.locator(sel).hover(); await page.waitForTimeout(250); const b = await look(sel); await page.mouse.move(0, 0); return a !== b; };
    for (const sel of rows) assert.equal(await check(sel), !touch, sel + (touch ? ': no hover on touch' : ': a hover state'));
    await page.evaluate(() => window.__coach.openSettings('look')); await page.waitForTimeout(300);
    assert.equal(await check('#lookSet [data-set="ramayana"]'), !touch, 'a set tile' + (touch ? ': no hover on touch' : ': a hover state'));
    // fix round 1, fix 11: the rule is the set tiles'; the coach choice above them (its own grid) is as before
    const coach = await page.evaluate(() => { const b = [...document.querySelectorAll('#lookSet [data-coach]')].find((x) => !x.classList.contains('on')); return b ? b.dataset.coach : null; });
    assert.ok(coach, 'a coach tile that is not picked');
    assert.equal(await check('#lookSet [data-coach="' + coach + '"]'), false, 'a coach tile: no hover change');
    return page;
  }],
  // Fix round 1, fix 6: counted per side (above, below): in full screen upright (a solved puzzle: a game's end closes full
  // screen), where main's single row sat under the board over the bubble, a side with two or more stars has two rows or more.
  // Fix round 2, fix 6: the title says what is checked.
  ['C20: on an upright phone the cheer’s stars cover no square, button, word or picture; in full screen each side with stars has two rows or more; at a game’s end none is over Rani’s bubble', async (vp) => {
    if (!PH(vp)) return { skip: 'upright phones' };
    let page;
    const runs = [[{ width: 360, height: 640 }, 'game'], [vp, 'game'], [vp, 'puzzle, full screen']];
    if (vp.width === 360) runs.push([{ width: 360, height: 640 }, 'puzzle, full screen']);
    for (const [size, kind] of runs) {
      if (page) await page.context().close();
      if (kind === 'game') {
        page = await U.open(size, club(), { game: MATE1, tab: 'play', size });
        await openGame(page, size);
        await page.locator('#board .sq[data-sq="h5"]').click(); await page.locator('#board .sq[data-sq="f7"]').click();
      } else {
        page = await U.open(size, club(), { size, ls: { [KFS]: 'true' } });
        await startRated(page); await fsOpen(page); await solvePuzzle(page);
      }
      await page.waitForSelector('.cheerfx .star', { timeout: 20000 }); await page.waitForTimeout(120);
      const r = await page.evaluate(() => {
        const b = document.getElementById('board').getBoundingClientRect(), stars = [...document.querySelectorAll('.cheerfx .star')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect());
        const hit = (a, c) => a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top;
        const keep = [...document.querySelectorAll('button, a, img, svg, canvas')].filter((e) => e.getClientRects().length && !e.closest('.cheerfx')).map((e) => e.getBoundingClientRect());
        const words = []; const tw = document.createTreeWalker(document.body, 4), rg = document.createRange();
        for (let n = tw.nextNode(); n; n = tw.nextNode()) { const pe = n.parentElement; if (!pe || !/\S/.test(n.nodeValue) || pe.closest('.cheerfx, #board') || !pe.getClientRects().length || getComputedStyle(pe).visibility === 'hidden') continue; rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width && q.height) words.push(q); }
        const per = {}; for (const s of stars) { const k = s.bottom <= b.top ? 'above' : s.top >= b.bottom ? 'below' : 'beside'; (per[k] = per[k] || new Set()).add(Math.round(s.top + s.height / 2)); }
        const count = {}; for (const s of stars) { const k = s.bottom <= b.top ? 'above' : s.top >= b.bottom ? 'below' : 'beside'; count[k] = (count[k] || 0) + 1; }
        const bub = document.querySelector('#coachStrip .bub'), bb = bub && bub.getClientRects().length ? bub.getBoundingClientRect() : null;
        return { fs: document.documentElement.dataset.fs === '1', onBubble: bb ? stars.filter((s) => hit(s, bb)).length : 0, n: stars.length, count, rows: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.size])), onBoard: stars.filter((s) => hit(s, b)).length, onControl: stars.filter((s) => keep.some((k) => hit(s, k))).length, onWord: stars.filter((s) => words.some((k) => hit(s, k))).length };
      });
      const what = size.width + 'x' + size.height + ' ' + kind;
      note('C20 ' + what + ': ' + r.n + ' stars, per side ' + JSON.stringify(r.count) + ' in rows ' + JSON.stringify(r.rows) + ', ' + r.onBubble + ' over the bubble’s box (its blank part, U3-D12)');
      if (kind !== 'game') assert.ok(r.fs, what + ': in full screen');
      assert.ok(r.n >= 4, what + ': stars: ' + JSON.stringify(r));
      // full screen upright: the bubble is right under the board, where main's single row sat: two rows on each side. A game's
      // end (never in full screen, FS-D22) has its "You" line and the end card 42px under the board: one row is all the free
      // space there holds (main: the same row), and it is not over Rani's bubble (her bubble is under the end card's buttons)
      if (kind !== 'game') for (const k of Object.keys(r.count)) if (r.count[k] >= 2) assert.ok(r.rows[k] >= 2, what + ': the stars ' + k + ' the board are in two rows or more, not one: ' + JSON.stringify(r));
      if (kind === 'game') assert.equal(r.onBubble, 0, what + ': none over Rani’s bubble: ' + JSON.stringify(r));
      assert.deepEqual([r.onBoard, r.onControl, r.onWord], [0, 0, 0], what + ': none on a square, a button, a picture or a word: ' + JSON.stringify(r));
      await shot(page, 'c20_stars' + (kind === 'game' ? '' : '_fs'));
    }
    return page;
  }],
  ['C21: the layout shift at load (measured at 1280)', async (vp) => {
    if (vp.width !== 1280) return { skip: 'measured at 1280' };
    const res = {};
    let page;
    for (const [n, p, o] of [['Beginner Home', prof(), {}], ['Club Home', club(), {}], ['Club, a game', club(), { game: GAME12, tab: 'play' }], ['Club, Train', club(), { tab: 'train' }]]) {
      if (page) await page.context().close();
      page = await newPage(vp, p, Object.assign({ init: [() => { window.__cls = 0; window.__board = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; if ((e.sources || []).some((s) => s.node && s.node.id === 'board')) window.__board += e.value; } }).observe({ type: 'layout-shift', buffered: true }); }, null] }, o));
      await page.waitForTimeout(2500);
      res[n] = await page.evaluate(() => [+window.__cls.toFixed(3), +window.__board.toFixed(3)]);
    }
    note('C21 layout shift at load, 1280x900 (all, of which the shifts that moved the board): ' + Object.keys(res).map((k) => k + ' ' + res[k][0] + ' (' + res[k][1] + ')').join(', '));
    // Fixed (cheap: the mode bar's room is kept from the first paint): the board no longer moves at load. Reported, not fixed:
    // a Beginner's board grows at the first render (no eval bar for a Beginner, known only from the profile), and Home's cards
    // fill in under the board's column (their height comes from the profile)
    for (const k of Object.keys(res)) if (k !== 'Beginner Home') assert.equal(res[k][1], 0, k + ': the board does not move at load');
    return page;
  }]
];

if (require.main === module) G.run(cases, VIEWPORTS, ONLY);
else module.exports = { cases };
