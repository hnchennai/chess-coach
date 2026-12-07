// E2E for slice U5: polish (docs/specs/polish.product.md, U5-D1 to U5-D8; acceptance criteria 1 to 22). Cases are named by
// criterion ("C1" is acceptance criterion 1). Built on the helpers of g2.spec.js and u2.spec.js. Lengths and places are
// measured (bounding boxes, scroll sizes), names are read from the browser's accessibility tree.
// Criterion 13 is a question for Suresh (no code); criterion 15 did not reproduce (C15 keeps the evidence as a check).
// Run: U5_VP=360 node tests/e2e/u5.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// U5_VP: 360 | 412 | 1280. The other sizes (320 wide, 360x568, 130% text, a phone held sideways) are opened inside the cases
// that need them, from the 360 run. U5_ONLY=<regex> runs matching cases. U5_SHOTS=<dir> saves screenshots for the review.
// G2_WWW=<dir> runs against another build (red runs).
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const G = require('./g2.spec.js');
const U = require('./u2.spec.js');
const { newPage, st, goTab, idle, club, prof, PH, GAME12, MATE1, move, solvePuzzle } = G;

const VIEWPORTS = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }].filter((v) => !process.env.U5_VP || String(v.width) === process.env.U5_VP.split('x')[0]);
const ONLY = process.env.U5_ONLY ? new RegExp(process.env.U5_ONLY) : null;
const SHOTS = process.env.U5_SHOTS || '';
const KFS = 'suresh-chess-coach.fullscreen', KHINT = 'suresh-chess-coach.hint3d';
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
    // 360x800, normal text: a puzzle's and an endgame drill's name are whole in the Close bar and the full screen top line
    await fresh({ width: 360, height: 800 }); await startRated(page);
    let n = await names(page); assert.equal(n.actName.cut, false, 'puzzle, Close bar: ' + JSON.stringify(n.actName));
    await enterFs(page); n = await names(page); assert.equal(n.fullName.cut, false, 'puzzle, full screen: ' + JSON.stringify(n.fullName));
    await shot(page, 'c1_puzzle_fs');
    await fresh({ width: 360, height: 800 }); await goTab(page, 'train'); await page.locator('#drillList .puz').last().click(); await page.waitForFunction(() => window.__coach.st.mode === 'drill'); await idle(page);
    n = await names(page); namesOk(n, 'drill');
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
      assert.ok(last[1] < first[2] && first[1] < last[2], size.width + 'x' + size.height + ' 130%: "»" on the row’s line, not its own: ' + JSON.stringify(row));
      if (size.width === 740) await shot(page, 'c1_review_row_130');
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
    return page;
  }],
  // Not fixed (a question for Suresh): at 360x568 the bubble can only get more room if the board is narrower than the screen,
  // and FS1's criterion 3 has the upright board as wide as the screen (fs1.spec.js Fix 6 checks the scrolling bubble and its
  // fade). The case measures what is cut and checks the bubble is there; the "not cut" check waits for the answer.
  ['C3 (measured, a question): at 360x568 in full screen, how much of Rani’s bubble is cut (a lesson’s steps, the three hints, a missed puzzle)', async (vp) => {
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
    const wide = () => page.evaluate(() => { const t = document.getElementById('vTitle'), r = t.getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, vw: innerWidth, title: t.textContent, right: r.right }; });
    for (let i = 0; i < 3; i++) {
      const w = await wide();
      assert.ok(w.sw <= w.vw && w.right <= w.vw + 0.5, 'no sideways scroll, the title inside: ' + JSON.stringify(w));
      await page.locator('#navNext').click(); await page.waitForTimeout(200);
    }
    await page.evaluate(() => document.getElementById('coach').scrollIntoView()); await shot(page, 'c4_verdict_320_130');
    return page;
  }],
  // A sideways phone in full screen is measured, not asserted: the picture is as high as the screen and the letters touch its
  // top and bottom edges, so there is no free strip for the line on it (a question for Suresh, see the report).
  ['C5: the 3D gesture line covers none of the near row’s file letters (upright, wide, sideways; full screen and not)', async (vp) => {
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
      note('C5 ' + what + ': line ' + Math.round(m.line.t) + '-' + Math.round(m.line.b) + ', letters ' + Math.round(m.letters.t) + '-' + Math.round(m.letters.b) + ', overlap ' + ov.toFixed(1) + 'px');
      if (fsOn && size.width > size.height && size.width < 1000) continue; // a sideways phone in full screen: the question
      assert.ok(ov <= 0.5, what + ': the line covers the letters by ' + ov.toFixed(1) + 'px');
      if (size.width === 360 && !fsOn) await shot(page, 'c5_line_360');
    }
    return page;
  }],
  // ---------- B. Accessibility and focus ----------
  ['C6: the board’s coordinates are 4.5:1 or more on light and dark squares (and on a last-move square), light and dark theme', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await openGame(page, vp);
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme }); await page.waitForTimeout(100);
      for (const last of [false, true]) {
        const r = await page.evaluate(([fn, last]) => {
          const C = eval('(' + fn + ')')(), out = [];
          document.querySelectorAll('#board .sq .coord').forEach((c) => {
            const sq = c.closest('.sq'), had = sq.classList.contains('last'); if (last && !had) sq.classList.add('last');
            const bg = C.p(getComputedStyle(sq).backgroundColor), ov = getComputedStyle(sq, '::before'), lay = sq.classList.contains('last') && ov.content !== 'none' ? C.p(ov.backgroundColor) : null;
            const under = lay ? C.over(lay, bg) : bg, fg = C.p(getComputedStyle(c).color), a = C.lum(fg), b = C.lum(under);
            out.push({ sq: sq.dataset.sq, kind: sq.classList.contains('l') ? 'light' : 'dark', ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) });
            if (last && !had) sq.classList.remove('last');
          });
          return out;
        }, [contrastFn.toString(), last]);
        assert.ok(r.length >= 15, 'coordinates on screen: ' + r.length);
        for (const k of ['light', 'dark']) {
          const min = Math.min(...r.filter((x) => x.kind === k).map((x) => x.ratio));
          note('C6 ' + scheme + ' theme, ' + k + ' squares' + (last ? ' with the last move' : '') + ': ' + min.toFixed(2) + ':1');
          assert.ok(min >= 4.5, scheme + ' theme, ' + k + ' squares' + (last ? ', last move' : '') + ': ' + min.toFixed(2));
        }
      }
      await shot(page, 'c6_coords_' + scheme);
    }
    return page;
  }],
  ['C7: with reduce motion the eval bar does not animate (wide, the phone’s board screen, full screen)', async (vp) => {
    const page = await newPage(vp, club(), { game: GAME12, tab: 'play' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openGame(page, vp);
    const tr = () => page.evaluate(() => { const c = getComputedStyle(document.getElementById('evalfill')); return c.transitionDuration.split(',').map(parseFloat); });
    assert.ok((await tr()).every((d) => d === 0), 'no transition: ' + JSON.stringify(await tr()));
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
  ['C9: turning from phone to wide never puts the focus on the tab bar; a keyboard answer to a quiz on wide keeps the focus on Next', async (vp) => {
    if (vp.width === 412) return { skip: 'the switch is checked from the 360 run, the quiz at 1280' };
    let page;
    if (vp.width === 360) {
      const want = { actGear: { id: 'settingsBtn' }, actText: { id: 'modeExit' }, actClose: { id: 'modeExit' }, hintBtn: { id: 'hintBtn' } };
      for (const id of Object.keys(want)) {
        if (page) await page.context().close();
        page = await newPage(vp, club(), { game: GAME12, tab: 'play' }); await openGame(page, vp);
        await page.locator('#' + id).focus(); await page.waitForTimeout(1100); // the player's last tap is more than a second ago
        await page.setViewportSize({ width: 1280, height: 900 }); await page.waitForTimeout(400);
        const a = await active(page);
        assert.ok(!a.inTabs && !a.body, id + ': the focus is not on the tab bar or the page: ' + JSON.stringify(a));
        assert.equal(a.id, want[id].id, id + ': its place on the wide screen: ' + JSON.stringify(a));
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
    await page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'quiz' && c.qz && c.qz.mv && !c.busy; }, null, { timeout: 20000 });
    for (const k of ['qSafe', 'qBlunder']) {
      await page.locator('#' + k).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
      const a = await active(page);
      assert.deepEqual([a.act, a.card], ['next', 'sessionCard'], k + ' by keyboard: the focus is on the card’s Next: ' + JSON.stringify(a));
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => { const c = window.__coach.st; return c.mode === 'quiz' && c.qz && c.qz.mv && !c.qz.answered && !c.busy; }, null, { timeout: 20000 });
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
  ['C14: after the winning move the coach shows the end message, no stale tip; on a phone the bubble is above the end card, on screen', async (vp) => {
    const page = await newPage(vp, club(), { game: MATE1, tab: 'play' });
    await openGame(page, vp);
    await move(page, 'h5', 'f7');
    await page.waitForFunction(() => window.__coach.st.recorded && !window.__coach.st.busy, null, { timeout: 20000 }); await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const on = (e) => !!e && e.getClientRects().length > 0, q = (s) => document.querySelector(s), box = (e) => { const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom }; };
      return { fb: window.__coach.st.fb, vTitle: on(q('#vTitle')) ? q('#vTitle').textContent : null, vTip: on(q('#vTip')), strip: on(q('#coachStrip .bub')) ? Object.assign(box(q('#coachStrip .bub')), { text: q('#coachStrip .bub').textContent }) : null,
        end: on(q('#gameEnd')) ? box(q('#gameEnd')) : null, vh: innerHeight, page: document.body.innerText };
    });
    assert.equal(r.fb.title, 'Checkmate. You win!', 'the end message');
    assert.ok(!r.fb.tip, 'no tip after the last move: ' + r.fb.tip);
    assert.ok(!/Careful with the queen/.test(r.page), 'the opening tip is gone from the screen');
    if (PH(vp)) {
      assert.ok(r.strip && /Checkmate\. You win!/.test(r.strip.text), 'Rani says it: ' + JSON.stringify(r.strip));
      assert.ok(r.end && r.strip.b <= r.end.t, 'the bubble is above the end card: ' + JSON.stringify([r.strip, r.end]));
      assert.ok(r.strip.b <= r.vh && r.strip.t >= 0, 'and on screen: ' + JSON.stringify(r.strip));
    } else {
      assert.equal(r.vTitle, 'Checkmate. You win!', 'the coach card says it');
      assert.equal(r.vTip, false, 'no tip in the coach card');
    }
    await shot(page, 'c14_mate');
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
  ['C18: U5-D3 "Welcome", U5-D4 the notes, U5-D2 the credit, U5-D7 "Solved!" once on a screen', async (vp) => {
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
    await page.context().close();
    page = await U.open(vp, club(), {});
    await startRated(page); await solvePuzzle(page); await page.waitForTimeout(500);
    const seen = await page.evaluate(() => { let n = 0; const tw = document.createTreeWalker(document.body, 4); for (let t = tw.nextNode(); t; t = tw.nextNode()) { const e = t.parentElement; if (/Solved/.test(t.nodeValue) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden') n++; } return n; });
    assert.equal(seen, 1, 'U5-D7: "Solved!" once');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#sessionCard h3')].map((h) => h.textContent).join('|')), 'Solved!', 'the message title keeps it');
    await shot(page, 'c18_solved');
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
    return page;
  }],
  ['C20: on an upright phone the cheer’s stars spread around the board (not one row) and cover no square, button or word', async (vp) => {
    if (!PH(vp)) return { skip: 'upright phones' };
    let page;
    for (const size of [{ width: 360, height: 640 }, vp]) {
      if (page) await page.context().close();
      page = await U.open(size, club(), { game: MATE1, tab: 'play', size });
      await openGame(page, size);
      await page.locator('#board .sq[data-sq="h5"]').click(); await page.locator('#board .sq[data-sq="f7"]').click();
      await page.waitForSelector('.cheerfx .star', { timeout: 20000 }); await page.waitForTimeout(120);
      const r = await page.evaluate(() => {
        const b = document.getElementById('board').getBoundingClientRect(), stars = [...document.querySelectorAll('.cheerfx .star')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect());
        const hit = (a, c) => a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top;
        const keep = [...document.querySelectorAll('button, a, img, svg, canvas')].filter((e) => e.getClientRects().length && !e.closest('.cheerfx')).map((e) => e.getBoundingClientRect());
        return { n: stars.length, rows: [...new Set(stars.map((s) => Math.round(s.top + s.height / 2)))].length, onBoard: stars.filter((s) => hit(s, b)).length, onControl: stars.filter((s) => keep.some((k) => hit(s, k))).length };
      });
      const what = size.width + 'x' + size.height;
      note('C20 ' + what + ': ' + r.n + ' stars in ' + r.rows + ' rows');
      assert.ok(r.n >= 4, what + ': stars: ' + JSON.stringify(r));
      assert.ok(r.rows >= 2, what + ': not one row: ' + JSON.stringify(r));
      assert.deepEqual([r.onBoard, r.onControl], [0, 0], what + ': none on a square or a button: ' + JSON.stringify(r));
      await shot(page, 'c20_stars');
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
