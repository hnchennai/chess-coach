// E2E for slice U4: a shorter Home and a faster set picker (docs/specs/home-sets.product.md, U4-D1 to U4-D9; scenarios 1 to 8,
// acceptance criteria 1 to 8). Built on the helpers of g2.spec.js (as fs1.spec.js). Lengths and places are measured
// (bounding boxes, the page's height), the state that is announced is read from the browser's accessibility tree.
// Run: U4_VP=360x800 node tests/e2e/u4.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// U4_VP: 360x800 | 412x915 | 1280x900 (or the width alone). U4_ONLY=<regex> runs matching cases. U4_SHOTS=<dir> saves the
// screenshots for the review (Home top to bottom, the row, the picker light and dark, every picture). G2_WWW=<dir>: another build.
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const G = require('./g2.spec.js');
const { newPage, st, goTab, idle, club, improver, prof, PH, GAME12 } = G;

const VIEWPORTS = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }].filter((v) => !process.env.U4_VP || String(v.width) === process.env.U4_VP.split('x')[0]);
const ONLY = process.env.U4_ONLY ? new RegExp(process.env.U4_ONLY) : null;
const SHOTS = process.env.U4_SHOTS || '';
const notes = [];
const note = (s) => { notes.push(s); console.log('  measured: ' + s); };
// Whether the focused element is the one sel finds
const focused = (page, sel) => page.evaluate((s) => !!document.activeElement && document.activeElement === document.querySelector(s), sel);
// Today's order of the sets: Classic, the Indian epics, Indian history, Fables, World myths, Fantasy (the old picker's headings)
const ORDER = ['classic', 'ramayana', 'mahabharata', 'chola', 'royal', 'panchatantra', 'greek', 'norse', 'egypt', 'wizard', 'dragon', 'heroes'];
// Improver and Club Home, top to bottom (G-D7, F-D8). The cards keep this order (criterion 1).
const HOME_ORDER = ['contCard', 'stageHero', 'today', 'stageCard', 'roadCard', 'lookCard', 'methodsCard'];
// Criterion 1: Home's length with the cards folded, by width (about 6,200 at 360 before U4)
const MAX_HOME = { 360: 3200, 412: 3000 };
const GEAR = '#settingsBtn:visible, #actGear:visible';
const ROW = '#lookCard button';
const FOLD = { stage: '#stageCard', methods: '#methodsCard' };

const shot = async (page, name, o) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(250); await page.screenshot(Object.assign({ path: path.join(SHOTS, page.viewportSize().width + '_' + name + '.png') }, o || {})); };
// The picker in Settings, for the review: the sheet scrolled to the grid's top, then to its end
const gridShots = async (page, name) => {
  if (!SHOTS) return;
  for (const [k, end] of [['', false], ['-end', true]]) {
    await page.evaluate((e) => { const pn = document.querySelector('#settingsSheet .sheet-panel'), g = document.querySelector('#lookSet .setgrid'); pn.scrollTop = e ? pn.scrollHeight : pn.scrollTop + g.getBoundingClientRect().top - pn.getBoundingClientRect().top - 60; }, end);
    await shot(page, name + k);
  }
};
const homeLen = (page) => page.evaluate(() => document.documentElement.scrollHeight);
const sheetOpen = (page) => page.evaluate(() => !document.getElementById('settingsSheet').hidden);
const active = (page) => page.evaluate(() => { const a = document.activeElement; return a ? { id: a.id, act: a.dataset.act || null, set: a.dataset.set || null, fold: a.dataset.fold || null, in: a.closest('[id]') ? a.closest('[id]').id : null, text: a.textContent.replace(/\s+/g, ' ').trim() } : null; });
// A folded card as the player sees it: its title button (the only button in the title row), whether it says it is open, and
// whether its inside is on screen. The inside is what aria-controls names.
const fold = (page, card) => page.evaluate((sel) => {
  const c = document.querySelector(sel), b = c && c.querySelector('button[aria-expanded]');
  if (!b) return null;
  const body = document.getElementById(b.getAttribute('aria-controls') || ''), on = (e) => !!e && e.getClientRects().length > 0;
  const r = b.getBoundingClientRect();
  return { expanded: b.getAttribute('aria-expanded'), controls: !!body, bodyShown: on(body), bodyHidden: !!body && body.hidden, text: b.textContent.replace(/\s+/g, ' ').trim(),
    bodyText: body ? body.textContent.replace(/\s+/g, ' ').trim() : '', h: r.height, w: r.width, first: c.firstElementChild && c.firstElementChild.contains(b),
    reach: body ? [...body.querySelectorAll('a, button, [tabindex]')].filter(on).length : 0 };
}, card);
// The order of the visible Home cards, by where they are on the page
const homeOrder = (page) => page.evaluate((ids) => ids.map((id) => [id, document.getElementById(id)]).filter(([, e]) => e && e.getClientRects().length).sort((a, b) => a[1].getBoundingClientRect().top - b[1].getBoundingClientRect().top).map(([id]) => id), HOME_ORDER);
// The Home row (U4-D1)
const row = (page) => page.evaluate(() => {
  const c = document.getElementById('lookCard'), bs = c ? [...c.querySelectorAll('button')] : [], b = bs[0];
  if (!b || !b.getClientRects().length) return null;
  const r = b.getBoundingClientRect();
  return { n: bs.length, lines: b.innerText.split('\n').map((s) => s.trim()).filter(Boolean), h: r.height, w: r.width, sets: c.querySelectorAll('[data-set], .pv').length, card: c.getBoundingClientRect().height,
    pic: (() => { const i = b.querySelector('img'), t = b.querySelector('b'); if (!i) return null; const q = i.getBoundingClientRect(), tr = t.getBoundingClientRect(); // U7-D1
      return { src: i.getAttribute('src'), alt: i.getAttribute('alt'), ok: i.complete && i.naturalWidth > 0, w: q.width, h: q.height, left: q.right <= tr.left, inRow: q.top >= r.top && q.bottom <= r.bottom, n: b.querySelectorAll('img').length }; })() };
});
// The set picker in Settings: every tile, measured in one step
const picker = (page) => page.evaluate(() => {
  const sec = document.querySelector('#settingsSheet .lookset'), tiles = [...document.querySelectorAll('#lookSet [data-set]')];
  const on = (e) => !!e && e.getClientRects().length > 0;
  const ln = document.querySelector('#lookSet .setpicked'), gb = document.querySelector('#lookSet .setgrid').getBoundingClientRect();
  // U5-D6 moved this: the box holds every set's line, only the picked one shows (innerText reads the shown one)
  const line = ln ? { text: ln.innerText.trim(), hidden: ln.getAttribute('aria-hidden'), below: ln.getBoundingClientRect().top >= gb.bottom, shown: on(ln), color: getComputedStyle(ln).color, size: parseFloat(getComputedStyle(ln).fontSize) } : null;
  return { line, h: sec.getBoundingClientRect().height, heads: [...document.querySelectorAll('#lookSet .setgrp, #lookSet h3, #lookSet h4')].filter(on).length,
    grids: new Set(tiles.map((t) => t.parentElement)).size,
    tiles: tiles.map((t) => { const r = t.getBoundingClientRect(), img = t.querySelector('img'), ck = [...t.querySelectorAll('svg, .setck')].filter((e) => on(e) && !e.closest('.pv') && e.tagName !== 'IMG');
      return { id: t.dataset.set, x: Math.round(r.left), y: Math.round(r.top), w: r.width, h: r.height, pressed: t.getAttribute('aria-pressed'), on: t.classList.contains('on'), title: t.getAttribute('title'),
        name: (t.querySelector('b') || {}).textContent || '', group: (t.querySelector('small') || {}).textContent || '', text: t.innerText.replace(/\s+/g, ' ').trim(),
        img: img ? { src: img.getAttribute('src'), ok: img.complete && img.naturalWidth > 0, nw: img.naturalWidth, nh: img.naturalHeight, w: img.getBoundingClientRect().width, h: img.getBoundingClientRect().height, alt: img.getAttribute('alt') } : null,
        pv: on(t.querySelector('.pv')), marks: ck.length }; }) };
});
// The app's sets as the app has them (name, group, note)
const SETS = (page) => page.evaluate(() => Object.fromEntries(Object.keys(window.Avatar.SETS).map((k) => [k, { name: Avatar.SETS[k].name, group: Avatar.SETS[k].group, note: Avatar.SETS[k].note }])));
// What a screen reader is told about an element: the browser's accessibility tree (Chrome DevTools protocol)
async function ax(page, sel) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
    assert.ok(nodeId, 'found ' + sel);
    const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
    const n = nodes[0], prop = (k) => { const p = (n.properties || []).find((x) => x.name === k); return p ? p.value.value : undefined; };
    return { role: n.role && n.role.value, name: n.name && n.name.value, description: n.description && n.description.value, expanded: prop('expanded'), pressed: prop('pressed'), ignored: !!n.ignored };
  } finally { await cdp.detach(); }
}
// Waits until the page stops scrolling (a smooth scrollIntoView)
const settle = async (page) => { let y = -1; for (let i = 0; i < 40; i++) { const n = await page.evaluate(() => window.scrollY); if (n === y) return; y = n; await page.waitForTimeout(80); } };
// The Settings sheet: its title bar (U4-D11), the Close button and the "Coach and pieces" section, measured in one step
const sheetAt = (page) => page.evaluate(() => {
  const pn = document.querySelector('#settingsSheet .sheet-panel'), sec = document.querySelector('#settingsSheet .lookset'), h = document.getElementById('lookSetTitle');
  const bar = document.querySelector('#settingsSheet .sheet-top'), x = document.querySelector('#settingsSheet [data-act="settingsclose"]');
  const p = pn.getBoundingClientRect(), s = sec.getBoundingClientRect(), t = h.getBoundingClientRect(), b = bar.getBoundingClientRect(), xr = x.getBoundingClientRect();
  const hit = document.elementFromPoint(xr.left + xr.width / 2, xr.top + xr.height / 2);
  return { sec: s.top - b.bottom, headTop: t.top, headBottom: t.bottom, barTop: b.top - p.top, barBottom: b.bottom, panelBottom: p.bottom, text: h.textContent, scrolled: pn.scrollTop,
    xIn: xr.top >= Math.max(0, p.top) - 0.5 && xr.bottom <= Math.min(window.innerHeight, p.bottom) + 0.5 && xr.width >= 44 && xr.height >= 44, xTap: !!hit && (hit === x || x.contains(hit)), bg: getComputedStyle(bar).backgroundColor };
});
const barRules = (g, how) => {
  assert.ok(Math.abs(g.barTop) <= 1, how + ': the title bar is at the top of the sheet: ' + JSON.stringify(g));
  assert.ok(g.xIn && g.xTap, how + ': Close is fully in view and takes the tap: ' + JSON.stringify(g));
  assert.match(g.bg, /^rgb\(/, how + ': the title bar is opaque, nothing shows through it: ' + g.bg);
};
const openGear = async (page) => { await page.locator(GEAR).first().click(); await page.waitForFunction(() => !document.getElementById('settingsSheet').hidden); };
// A tile's picture is drawn: every set (criterion 7)
const picsLoaded = (page) => page.waitForFunction(() => [...document.querySelectorAll('#lookSet [data-set] img')].every((i) => i.complete), null, { timeout: 10000 });
// Light and dark (criterion 8): the contrast of two computed colours, as WCAG
const contrast = (page, fg, bg) => page.evaluate(([f, b]) => {
  const rgb = (e, p) => getComputedStyle(e)[p].match(/[\d.]+/g).slice(0, 3).map(Number);
  const back = (e) => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return x; } return document.body; };
  const L = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const fe = document.querySelector(f), a = L(rgb(fe, 'color')), c = L(rgb(back(b ? document.querySelector(b) : fe), 'backgroundColor'));
  return (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
}, [fg, bg || null]);

const cases = [
  // ---------- scenario 1, criterion 1: a short Home, the cards in today's order ----------
  ['S1 / C1: Club and Improver Home keep the cards in today’s order, fold the two long cards and are short (under 3,200 at 360, 3,000 at 412)', async (vp) => {
    let page;
    for (const [who, p] of [['club', club()], ['improver', improver()]]) {
      if (page) await page.context().close();
      page = await newPage(vp, p, { set: 'ramayana', tab: 'coach' });
      await goTab(page, 'coach');
      const len = await homeLen(page);
      note(vp.width + ' ' + who + ' Home: ' + len + 'px long');
      assert.deepEqual(await homeOrder(page), HOME_ORDER, who + ': the cards keep today’s order');
      for (const k of Object.keys(FOLD)) {
        const f = await fold(page, FOLD[k]);
        assert.ok(f, who + ': ' + k + ' card has a title button that says whether it is open');
        assert.deepEqual([f.expanded, f.bodyShown, f.bodyHidden], ['false', false, true], who + ': ' + k + ' card is folded when Home opens');
      }
      const r = await row(page);
      assert.ok(r && r.n === 1 && r.sets === 0, who + ': Coach and pieces is one row, no sets on Home: ' + JSON.stringify(r));
      if (MAX_HOME[vp.width]) assert.ok(len < MAX_HOME[vp.width], who + ': Home is ' + len + 'px long, the most is ' + MAX_HOME[vp.width]);
      if (who === 'improver') await shot(page, 'home-improver-folded', { fullPage: true });
    }
    return page;
  }],
  ['S1 / C2: the Home row says "Coach and pieces" and the coach and set under it ("Queen Rani · Ramayana"); at least 44px; Coach Gaja too', async (vp) => {
    let page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    let r = await row(page);
    assert.deepEqual(r.lines, ['Coach and pieces', 'Queen Rani · Ramayana'], 'the title and the coach and set, nothing else');
    assert.ok(r.h >= 44, 'at least 44px tall: ' + r.h);
    assert.ok(r.card <= 100, 'one row, not a list of sets: the card is ' + r.card + 'px');
    if (SHOTS) { await page.locator('#lookCard').scrollIntoViewIfNeeded(); await shot(page, 'home-row', { clip: await page.locator('#lookCard').boundingBox() }); }
    const a = await ax(page, ROW);
    assert.equal(a.role, 'button', 'a real button');
    assert.ok(/Coach and pieces/.test(a.name) && /Queen Rani/.test(a.name) && /Ramayana/.test(a.name), 'a screen reader hears the title, the coach and the set: ' + a.name);
    await page.context().close();
    page = await newPage(vp, improver(), { set: 'norse', tab: 'coach', ls: { 'suresh-chess-coach.coach': 'gaja' } });
    r = await row(page);
    assert.deepEqual(r.lines, ['Coach and pieces', 'Coach Gaja · Norse Sagas'], 'Coach Gaja and Norse Sagas');
    return page;
  }],
  // ---------- scenario 2, criterion 2: the row opens Settings at Coach and pieces ----------
  ['S2 / C2 / U4-D11: a tap on the row opens Settings with "Coach and pieces" just under the title bar and focus on its heading; the title bar and Close stay in view; Esc and Close bring focus back to the row', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    const check = async (how) => {
      await page.waitForFunction(() => !document.getElementById('settingsSheet').hidden);
      await page.waitForTimeout(300); // the sheet slides up (220ms)
      const f = await active(page);
      assert.equal(f.id, 'lookSetTitle', how + ': focus is on the "Coach and pieces" heading: ' + JSON.stringify(f));
      const g = await sheetAt(page);
      assert.equal(g.text, 'Coach and pieces');
      barRules(g, how);
      assert.ok(g.sec >= -0.5 && g.sec <= 24 && g.headTop >= g.barBottom, how + ': the section and its heading are just under the title bar, not behind it: ' + JSON.stringify(g));
      assert.ok(g.headBottom <= g.panelBottom, how + ': its heading is on screen');
      assert.ok(g.scrolled > 0, how + ': the sheet scrolled past "Your level" to get there');
    };
    await page.locator(ROW).click();
    await check('tap');
    await shot(page, 'row-opens-settings');
    // U4-D11: scrolled to the end, the title bar and Close are still there
    await page.evaluate(() => { const pn = document.querySelector('#settingsSheet .sheet-panel'); pn.scrollTop = pn.scrollHeight; });
    barRules(await sheetAt(page), 'scrolled to the end');
    await page.keyboard.press('Escape');
    assert.equal(await sheetOpen(page), false);
    assert.equal(await focused(page, ROW), true, 'Esc: focus is back on the row');
    await page.keyboard.press('Enter');
    await check('Enter');
    await page.locator('#settingsSheet [data-act="settingsclose"]').click();
    assert.equal(await sheetOpen(page), false);
    assert.equal(await focused(page, ROW), true, 'Close: focus is back on the row');
    await page.keyboard.press('Space');
    await check('Space');
    await page.keyboard.press('Escape');
    // the gear opens Settings at the top, with the title bar where it always was
    await openGear(page); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.querySelector('#settingsSheet .sheet-panel').scrollTop), 0, 'the gear opens Settings at the top');
    barRules(await sheetAt(page), 'gear');
    await shot(page, 'settings-gear_fix1');
    await page.keyboard.press('Escape');
    // a short phone (360x640) and both themes: the row opens Settings with the title bar and the heading in view
    for (const [h, scheme] of vp.width === 360 ? [[800, 'light'], [800, 'dark'], [640, 'light'], [640, 'dark']] : []) {
      await page.setViewportSize({ width: 360, height: h }); await page.emulateMedia({ colorScheme: scheme });
      await page.locator(ROW).scrollIntoViewIfNeeded(); await page.locator(ROW).click();
      await check('360x' + h + ' ' + scheme);
      await shot(page, 'settings-from-row-' + h + '-' + scheme + '_fix1');
      await page.evaluate(() => { const pn = document.querySelector('#settingsSheet .sheet-panel'); pn.scrollTop = pn.scrollHeight; });
      barRules(await sheetAt(page), '360x' + h + ' ' + scheme + ', scrolled to the end');
      await page.keyboard.press('Escape');
    }
    await page.setViewportSize(vp); await page.emulateMedia({ colorScheme: 'light' });
    return page;
  }],
  ['C2: the row follows the coach and the set at once', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    await page.locator(ROW).click(); await page.waitForFunction(() => !document.getElementById('settingsSheet').hidden);
    await page.locator('#lookSet [data-coach="gaja"]').click();
    const txt = () => page.evaluate(() => document.querySelector('#lookCard button').innerText.split('\n').map((s) => s.trim()).filter(Boolean));
    assert.deepEqual(await txt(), ['Coach and pieces', 'Coach Gaja · Ramayana'], 'the coach');
    await page.locator('#lookSet [data-set="norse"]').click();
    assert.deepEqual(await txt(), ['Coach and pieces', 'Coach Gaja · Norse Sagas'], 'the set');
    await page.keyboard.press('Escape');
    assert.deepEqual((await row(page)).lines, ['Coach and pieces', 'Coach Gaja · Norse Sagas']);
    assert.equal(await focused(page, ROW), true, 'after a change, closing still brings focus back to the row: ' + JSON.stringify(await active(page)));
    return page;
  }],
  // ---------- scenario 3, criterion 3: the folded cards ----------
  ['S3 / C3: folded, "Your stage in detail" shows its title and "2. Tactics"; both cards open and close by tap, Enter and Space; the state is announced; a closed inside is out of reach', async (vp) => {
    const page = await newPage(vp, improver(), { set: 'ramayana', tab: 'coach' });
    let f = await fold(page, FOLD.stage);
    assert.ok(/Your stage in detail/i.test(f.text) && /2\. Tactics/.test(f.text), 'the title and the stage: ' + f.text);
    assert.ok(!/in progress|Theory to learn/i.test(f.text), 'only the title row: ' + f.text);
    assert.ok(f.first, 'the title row is the card’s own first row');
    f = await fold(page, FOLD.methods);
    assert.ok(/The most beginner-friendly ways to learn/i.test(f.text), 'the methods card’s title: ' + f.text);
    for (const k of Object.keys(FOLD)) {
      const sel = FOLD[k] + ' button[aria-expanded]', btn = page.locator(sel);
      f = await fold(page, FOLD[k]);
      assert.ok(f.h >= 44, k + ': the title row is at least 44px tall: ' + f.h);
      assert.equal(f.reach, 0, k + ': nothing inside a closed card can be reached');
      let a = await ax(page, sel);
      assert.deepEqual([a.role, a.expanded], ['button', false], k + ': a button that says collapsed');
      const body = '#' + (await btn.getAttribute('aria-controls'));
      assert.equal((await ax(page, body)).ignored, true, k + ': a screen reader does not reach the closed inside');
      // tap
      await btn.click();
      f = await fold(page, FOLD[k]);
      assert.deepEqual([f.expanded, f.bodyShown], ['true', true], k + ': a tap opens it');
      assert.ok(f.reach > 0 || k === 'methods', k + ': the inside can be reached when open');
      assert.ok(f.bodyText.length > 200, k + ': the whole card is there: ' + f.bodyText.slice(0, 60));
      a = await ax(page, sel);
      assert.deepEqual([a.role, a.expanded], ['button', true], k + ': it says expanded');
      assert.equal((await ax(page, body)).ignored, false, k + ': and the inside is read');
      if (k === 'stage') await shot(page, 'home-improver-stage-open', { fullPage: true });
      else await shot(page, 'home-improver-methods-open', { fullPage: true });
      await btn.click();
      assert.deepEqual([(await fold(page, FOLD[k])).expanded, (await fold(page, FOLD[k])).bodyShown], ['false', false], k + ': a second tap closes it');
      assert.equal(await focused(page, sel), true, k + ': focus stays on the title row');
      // keys
      await btn.focus();
      for (const key of ['Enter', 'Enter', 'Space', 'Space']) {
        const was = (await fold(page, FOLD[k])).expanded;
        await page.keyboard.press(key);
        const now = await fold(page, FOLD[k]);
        assert.equal(now.expanded, was === 'true' ? 'false' : 'true', k + ': ' + key + ' turns it');
        assert.equal(now.bodyShown, now.expanded === 'true', k + ': and the inside follows');
        assert.equal(await focused(page, sel), true, k + ': focus stays on the button after ' + key);
      }
    }
    // Tab from the closed stage card goes on to the next card (The road to Expert), never into the closed inside
    await page.locator(FOLD.stage + ' button[aria-expanded]').focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => !!document.activeElement.closest('#roadCard')), true, 'Tab goes to The road to Expert: ' + JSON.stringify(await active(page)));
    return page;
  }],
  ['C3 / U4-D5: an open card stays open while Home is open (a coach change redraws Home), and both are closed each time Home is opened again', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    for (const k of Object.keys(FOLD)) await page.locator(FOLD[k] + ' button[aria-expanded]').click();
    await openGear(page);
    await page.locator('#lookSet [data-coach="gaja"]').click();
    await page.keyboard.press('Escape');
    for (const k of Object.keys(FOLD)) assert.equal((await fold(page, FOLD[k])).expanded, 'true', k + ': still open after Home is drawn again');
    // fix round 1: a redraw does not play the fade-in again (it is for an open by the player only)
    for (const k of Object.keys(FOLD)) assert.equal(await page.evaluate((s) => getComputedStyle(document.getElementById(document.querySelector(s + ' button[aria-expanded]').getAttribute('aria-controls'))).animationName, FOLD[k]), 'none', k + ': no fade-in again on a redraw');
    await goTab(page, 'path');
    await goTab(page, 'coach');
    for (const k of Object.keys(FOLD)) { const f = await fold(page, FOLD[k]); assert.deepEqual([f.expanded, f.bodyShown], ['false', false], k + ': closed when Home is opened again'); }
    // and after an activity: a game opened from Home, then closed (phones: the board screen; wide: the Play tab)
    await page.locator(FOLD.stage + ' button[aria-expanded]').click();
    await goTab(page, 'play'); await page.locator('#newBtn').click(); await idle(page);
    if (PH(vp)) await page.locator('#actClose').click();
    await goTab(page, 'coach');
    assert.equal((await fold(page, FOLD.stage)).expanded, 'false', 'closed after a game too');
    return page;
  }],
  // ---------- scenario 4, criterion 4: a stage on The road to Expert ----------
  ['S4 / C4: a tap on stage 4 of "The road to Expert" opens the stage card on stage 4 and brings it into view; Enter too', async (vp) => {
    const page = await newPage(vp, improver(), { set: 'ramayana', tab: 'coach' });
    for (const how of ['tap', 'Enter']) {
      if (how === 'Enter') { await page.locator(FOLD.stage + ' button[aria-expanded]').click(); await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(page); }
      assert.equal((await fold(page, FOLD.stage)).expanded, 'false', how + ': the stage card starts closed');
      const r4 = page.locator('#roadCard [data-stage="4"]');
      await r4.scrollIntoViewIfNeeded();
      if (how === 'tap') await r4.click(); else { await r4.focus(); await page.keyboard.press('Enter'); }
      await settle(page);
      const f = await fold(page, FOLD.stage);
      assert.deepEqual([f.expanded, f.bodyShown], ['true', true], how + ': the stage card is open');
      assert.ok(/4\. Strategy and openings/.test(f.text) && /Stage 4 preview/i.test(f.text), how + ': on stage 4: ' + f.text);
      const box = await page.locator('#stageCard').boundingBox(), vh = vp.height;
      assert.ok(box.y >= -1 && box.y < vh / 2, how + ': the stage card is brought into view: top at ' + box.y);
      assert.equal(await focused(page, FOLD.stage + ' button[aria-expanded]'), true, how + ': focus moves to the stage card’s title row: ' + JSON.stringify(await active(page)));
    }
    await shot(page, 'home-stage4');
    // the card stops a little under the top edge (and under a phone's status bar): a scroll margin with the safe area in it
    assert.ok(parseFloat(await page.evaluate(() => getComputedStyle(document.getElementById('stageCard')).scrollMarginTop)) >= 4, 'a scroll margin on the stage card');
    // reduce motion: the page jumps to the card, no smooth scroll
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(page);
    const r3 = page.locator('#roadCard [data-stage="3"]');
    await r3.scrollIntoViewIfNeeded();
    const ys = await page.evaluate(async () => { document.querySelector('#roadCard [data-stage="3"]').click(); const a = window.scrollY; await new Promise((r) => setTimeout(r, 400)); return [a, window.scrollY, document.getElementById('stageCard').getBoundingClientRect().top]; });
    assert.equal(ys[0], ys[1], 'reduce motion: the scroll is done at once: ' + ys);
    assert.ok(ys[2] >= 0 && ys[2] <= 40, 'and the stage card is at the top: ' + ys);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    return page;
  }],
  ['Q3 / U4-D12: each time Home opens, the stage card shows the player’s own stage again', async (vp) => {
    const page = await newPage(vp, improver(), { set: 'ramayana', tab: 'coach' });
    const r5 = page.locator('#roadCard [data-stage="5"]');
    await r5.scrollIntoViewIfNeeded(); await r5.click(); await settle(page);
    assert.ok(/Stage 5 preview/i.test((await fold(page, FOLD.stage)).text), 'stage 5 is shown');
    await goTab(page, 'path'); await goTab(page, 'coach');
    const f = await fold(page, FOLD.stage);
    assert.ok(/Your stage in detail/i.test(f.text) && /2\. Tactics/.test(f.text) && !/preview/i.test(f.text), 'Home opened again: the player’s own stage: ' + f.text);
    assert.equal(f.expanded, 'false', 'and folded');
    assert.equal(await page.evaluate(() => document.querySelector('#roadCard .roadrow.sel').dataset.stage), '2', 'the road marks the player’s own stage');
    return page;
  }],
  // ---------- scenario 5, criterion 5: the picker ----------
  ['S5 / C5: the set picker is one grid of every set in today’s order, two columns, no headings, each tile a picture, name and group; the current set is marked by more than colour; under 1,500px at 360', async (vp) => {
    const page = await newPage(vp, improver(), { set: 'ramayana', tab: 'coach' });
    await openGear(page); await picsLoaded(page);
    const P = await picker(page), S = await SETS(page);
    note(vp.width + ' picker (Coach and pieces in Settings): ' + Math.round(P.h) + 'px long');
    if (vp.width === 360) assert.ok(P.h < 1500, 'the picker is ' + Math.round(P.h) + 'px long, the most is 1,500');
    assert.deepEqual(P.tiles.map((t) => t.id), ORDER, 'every set, in today’s order');
    assert.deepEqual(Object.keys(S).sort(), ORDER.slice().sort(), 'and the app has no other set');
    assert.equal(P.heads, 0, 'no group headings');
    assert.equal(P.grids, 1, 'one grid');
    const xs = [...new Set(P.tiles.map((t) => t.x))];
    const COLS = vp.width >= 600 ? 3 : 2; // U7-D2: three where the sheet is at its full width
    assert.equal(xs.length, COLS, COLS + ' columns: ' + xs);
    P.tiles.forEach((t, i) => {
      assert.equal(t.x, xs.sort((a, b) => a - b)[i % COLS], t.id + ': left to right, then the next row');
      assert.ok(t.h >= 44, t.id + ': at least 44px tall: ' + t.h);
      assert.ok(t.img && t.img.ok, t.id + ': its picture is drawn: ' + JSON.stringify(t.img));
      assert.equal(t.img.alt, '', t.id + ': the picture is not read out (the name is)');
      assert.ok(t.img.w >= 100 && t.img.h >= 70, t.id + ': the picture is not tiny: ' + t.img.w + 'x' + t.img.h);
      assert.equal(t.name, S[t.id].name, t.id + ': its name');
      // Q1 / U4-D10: a group that is the same word as the name (Classic) is not repeated
      assert.equal(t.group, S[t.id].group.toLowerCase() === S[t.id].name.toLowerCase() ? '' : S[t.id].group, t.id + ': its group in small text');
      assert.ok(!t.text.includes(S[t.id].note), t.id + ': the note is not on the tile (U4-D8)');
      assert.equal(t.pv, false, t.id + ': no flat emblems while the picture loads');
    });
    assert.equal(P.tiles.find((t) => t.id === 'classic').text, 'Classic', 'Q1 / U4-D10: the Classic tile says its name once');
    assert.equal(P.tiles.filter((t) => t.id !== 'classic' && t.group === S[t.id].group).length, 11, 'the other 11 keep their group');
    // Q4 / U4-D8: one line under the grid says the picked set's note; it is not read twice (the picked tile carries it)
    const muted = await page.evaluate(() => getComputedStyle(document.querySelector('#lookSet [data-set] small')).color);
    assert.ok(P.line && P.line.shown && P.line.below, 'Q4: a line under the grid: ' + JSON.stringify(P.line));
    assert.equal(P.line.text, S.ramayana.name + ': ' + S.ramayana.note, 'Q4: the picked set’s note (U5-D6: after its name)');
    assert.equal(P.line.hidden, 'true', 'Q4: hidden from screen readers, which hear the note on the picked tile');
    assert.ok(P.line.color === muted && P.line.size <= 13, 'Q4: small, muted text: ' + JSON.stringify(P.line));
    const rows = [...new Set(P.tiles.map((t) => t.y))];
    assert.equal(rows.length, Math.ceil(ORDER.length / COLS), 'rows of ' + COLS);
    const on = P.tiles.filter((t) => t.pressed === 'true');
    assert.deepEqual(on.map((t) => t.id), ['ramayana'], 'one tile is marked as picked, the current set');
    assert.ok(on[0].on && on[0].marks > 0, 'marked by a check mark, not by colour alone');
    assert.ok(P.tiles.filter((t) => t.id !== 'ramayana').every((t) => t.pressed === 'false' && t.marks === 0), 'no other tile has the mark');
    // the coach choice and the Piece tags switch stay as they are, above the grid (U4-D9)
    const above = await page.evaluate(() => { const g = document.querySelector('#lookSet [data-set]').getBoundingClientRect().top; return ['[data-coach="rani"]', '[data-coach="gaja"]', '[data-act="tags"]'].map((s) => { const e = document.querySelector('#lookSet ' + s); return !!e && e.getBoundingClientRect().bottom <= g; }); });
    assert.deepEqual(above, [true, true, true], 'Queen Rani, Coach Gaja and Piece tags are above the grid');
    await shot(page, 'picker-light');
    await gridShots(page, 'picker-light-grid');
    return page;
  }],
  ['U4-D8: a tile’s note is its tooltip and is read to a screen reader; the name and group are its name', async (vp) => {
    const page = await newPage(vp, club(), { set: 'classic', tab: 'coach' });
    await openGear(page);
    const S = await SETS(page);
    for (const id of ['ramayana', 'classic', 'heroes']) {
      const sel = '#lookSet [data-set="' + id + '"]', a = await ax(page, sel);
      assert.equal(await page.locator(sel).getAttribute('title'), S[id].note, id + ': the tooltip is the note');
      assert.equal(a.role, 'button');
      assert.ok(a.name.includes(S[id].name) && a.name.includes(S[id].group), id + ': the name and group are read: ' + a.name);
      if (id === 'classic') assert.equal((a.name.match(/Classic/g) || []).length, 1, 'Q1 / U4-D10: "Classic" is read once: ' + a.name);
      assert.equal(a.description, S[id].note, id + ': and then the note');
      assert.equal(a.pressed, id === 'classic' ? 'true' : 'false', id + ': and whether it is picked');
    }
    return page;
  }],
  // ---------- scenario 6, criterion 6: a pick ----------
  ['S6 / C6: picking Wizard Academy marks its tile, keeps Settings open with focus on it, is saved, and the board has the new pieces in 2D and 3D', async (vp) => {
    const page = await newPage(vp, club(), { set: 'classic', v3d: true, game: GAME12, tab: 'play' });
    if (PH(vp)) { await goTab(page, 'play'); await page.locator('#resumePlay .rs-go').click(); }
    await idle(page);
    await page.waitForFunction(() => window.Board3D && Board3D.debug && Board3D.debug.ready(), null, { timeout: 30000 });
    assert.ok(await page.evaluate(() => Board3D.debug.pieces().every((p) => !p.figure)), 'Classic: the marble set');
    await openGear(page);
    const S = await SETS(page);
    assert.equal((await picker(page)).line.text, S.classic.name + ': ' + S.classic.note, 'Q4: the line under the grid has the Classic note (U5-D6: after its name)');
    // fix round 1: a pick changes the picked state in place; the tiles and their pictures are the same elements
    await page.evaluate(() => document.querySelectorAll('#lookSet [data-set], #lookSet [data-set] img').forEach((e, i) => { e.dataset.u4n = String(i); }));
    await page.locator('#lookSet [data-set="wizard"]').click();
    const P = await picker(page);
    assert.deepEqual(P.tiles.filter((t) => t.pressed === 'true').map((t) => t.id), ['wizard'], 'that tile is marked');
    assert.equal(P.line.text, S.wizard.name + ': ' + S.wizard.note, 'Q4: the line under the grid follows the pick (U5-D6: after its name)');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#lookSet [data-set], #lookSet [data-set] img')].map((e) => e.dataset.u4n || 'new').filter((n) => n === 'new').length), 0, 'no tile or picture was made again');
    assert.equal(await sheetOpen(page), true, 'Settings stays open');
    assert.equal((await active(page)).set, 'wizard', 'focus is on the picked tile');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('suresh-chess-coach.pieces'))), 'wizard', 'saved on the device');
    assert.equal(await page.evaluate(() => window.__coach.getProf().theme), 'wizard', 'and in the profile');
    await page.locator('#lookSet [data-coach="gaja"]').click();
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#lookSet [data-set] img')].filter((e) => e.dataset.u4n).length), 12, 'nor on a coach change');
    await page.locator('#lookSet [data-coach="rani"]').click();
    // a keyboard pick
    await page.locator('#lookSet [data-set="dragon"]').focus(); await page.keyboard.press('Enter');
    assert.equal((await active(page)).set, 'dragon', 'Enter picks and keeps focus');
    await page.locator('#lookSet [data-set="wizard"]').focus(); await page.keyboard.press('Space');
    assert.equal((await active(page)).set, 'wizard', 'Space too');
    await page.keyboard.press('Escape');
    assert.equal(await sheetOpen(page), false);
    await page.waitForFunction(() => Board3D.debug.ready() && Board3D.debug.pieces().length === 32 && Board3D.debug.pieces().every((p) => p.figure), null, { timeout: 30000 });
    await page.locator('#v3dBtn').click();
    await page.waitForFunction(() => document.querySelectorAll('#grid svg.tok').length === 32);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#grid svg.tok radialGradient')].every((g) => /^tkwizard/.test(g.id))), 'the flat board has the Wizard Academy pieces');
    assert.equal(await st(page, 'theme'), 'wizard');
    return page;
  }],
  // ---------- scenario 7: a picture that does not load ----------
  ['S7: a picture that cannot load: its tile shows the flat emblems as today and can still be picked', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    let hits = 0;
    await page.context().route(/img\/sets\/wizard\.webp/, (r) => { hits++; return r.abort(); });
    await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement);
    await openGear(page); await picsLoaded(page);
    await page.waitForFunction(() => { const t = document.querySelector('#lookSet [data-set="wizard"]'); return !!t.querySelector('.pv') && !t.querySelector('img'); }, null, { timeout: 5000 });
    assert.ok(hits > 0, 'the picture was asked for and failed');
    const P = await picker(page), w = P.tiles.find((t) => t.id === 'wizard');
    assert.equal(w.pv, true, 'the flat emblems'); assert.equal(w.img, null, 'no broken picture');
    assert.equal(await page.locator('#lookSet [data-set="wizard"] .pv svg.tok').count(), 4, 'today’s four emblems');
    assert.ok(w.h >= 44 && w.name === 'Wizard Academy', 'still a tile with its name');
    assert.ok(P.tiles.filter((t) => t.id !== 'wizard').every((t) => t.img && t.img.ok), 'the other pictures are drawn');
    await page.locator('#lookSet [data-set="wizard"]').click();
    assert.equal(await st(page, 'theme'), 'wizard', 'it can be picked');
    assert.equal((await active(page)).set, 'wizard');
    if (SHOTS) { await page.locator('#lookSet [data-set="wizard"]').scrollIntoViewIfNeeded(); await shot(page, 'picker-picture-failed', { clip: await page.locator('#lookSet [data-set="wizard"]').boundingBox() }); }
    page.errors = page.errors.filter((e) => !/Failed to load resource/.test(e)); // the aborted picture, on purpose
    return page;
  }],
  // ---------- criterion 7: the pictures ----------
  ['C7: every set has its own picture; the Classic picture has white and black pieces; the picker works offline', async (vp) => {
    const page = await newPage(vp, club(), { set: 'classic', tab: 'coach' });
    await page.waitForFunction(() => [...document.querySelectorAll('#lookSet [data-set] img')].length > 0 && [...document.querySelectorAll('#lookSet [data-set] img')].every((i) => i.complete));
    await page.context().setOffline(true);
    await openGear(page);
    const P = await picker(page);
    assert.ok(P.tiles.every((t) => t.img && t.img.ok), 'offline, every picture is there');
    assert.equal(new Set(P.tiles.map((t) => t.img.src)).size, P.tiles.length, 'one picture per set');
    P.tiles.forEach((t) => assert.equal(t.img.src, 'img/sets/' + t.id + '.webp', t.id + ': a file inside the app'));
    // The Classic picture: its pieces are light and dark (before U4 the Classic preview drew all four pieces black)
    const tone = await page.evaluate(() => {
      const img = document.querySelector('#lookSet [data-set="classic"] img'), c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
      let n = 0, light = 0, dark = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 250) continue; n++; const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; if (l > 0.6) light++; if (l < 0.2) dark++; }
      return { n, light: light / n, dark: dark / n };
    });
    note('Classic picture tones: ' + JSON.stringify(tone));
    // the black king stands behind the white pieces, so it is the smaller part (about 5% of the pieces' pixels)
    assert.ok(tone.n > 5000 && tone.light > 0.15 && tone.dark > 0.03, 'the Classic picture has light and dark pieces: ' + JSON.stringify(tone));
    // fix round 1: on the dark theme the black king's outline shows. The picture is set on the dark tile and read where the
    // king's dark grey body (opaque, near black, not the gold) meets the see-through background: the step in brightness from
    // the body to 2px outside it. Before the fix the step was about 1.2:1 (the body was lost on the tile).
    await page.emulateMedia({ colorScheme: 'dark' });
    const edge = await page.evaluate(() => {
      const t = document.querySelector('#lookSet [data-set="classic"]'), img = t.querySelector('img'), bg = getComputedStyle(document.querySelector('#lookSet .settile:not(.on)')).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
      const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H).data;
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const L = (i) => { const a = d[i + 3] / 255, ch = [0, 1, 2].map((k) => d[i + k] * a + bg[k] * (1 - a)); return 0.2126 * lin(ch[0]) + 0.7152 * lin(ch[1]) + 0.0722 * lin(ch[2]); };
      const at = (px, py) => (py * W + px) * 4, body = (px, py) => { const i = at(px, py); return d[i + 3] >= 250 && L(i) < 0.04 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 28; };
      const cs = [];
      for (let py = 3; py < H - 3; py++) for (let px = 3; px < W - 3; px++) {
        if (!body(px, py)) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (d[at(px + dx, py + dy) + 3] >= 250) continue;
          const a = L(at(px, py)), b = L(at(px + 2 * dx, py + 2 * dy)); cs.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)); break;
        }
      }
      cs.sort((a, b) => a - b);
      return { bg: bg.join(','), edges: cs.length, median: +(cs[cs.length >> 1] || 0).toFixed(2), shows: +(cs.filter((v) => v >= 1.5).length / (cs.length || 1)).toFixed(2) };
    });
    note('Classic picture, the dark king on the dark tile: ' + JSON.stringify(edge));
    assert.ok(edge.edges > 25 && edge.median >= 1.6 && edge.shows >= 0.6, 'dark: the black king’s outline shows on the dark tile: ' + JSON.stringify(edge));
    await page.emulateMedia({ colorScheme: 'light' });
    await page.locator('#lookSet [data-set="egypt"]').click();
    assert.equal(await st(page, 'theme'), 'egypt', 'a pick works offline');
    await page.context().setOffline(false);
    return page;
  }],
  // ---------- criterion 8: light and dark, reduce motion, Beginner Home ----------
  ['C8: dark: the tiles’ words are readable (4.5:1) and the mark shows; reduce motion: the fold has no animation', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    const arrow = (sel) => page.evaluate((s) => { const b = document.querySelector(s + ' button[aria-expanded]'), sv = b.querySelector('svg'), body = document.getElementById(b.getAttribute('aria-controls')); const cs = getComputedStyle(sv); return { t: cs.transitionDuration, tr: cs.transform, anim: body.hidden ? null : getComputedStyle(body).animationName }; }, sel);
    let a = await arrow(FOLD.stage);
    assert.ok(a.t !== '0s', 'with motion, the arrow turns: ' + a.t);
    await page.locator(FOLD.stage + ' button[aria-expanded]').click();
    assert.equal((await arrow(FOLD.stage)).anim, 'foldIn', 'with motion, the inside fades in when the player opens it');
    const turned = (await arrow(FOLD.stage)).tr;
    await page.locator(FOLD.stage + ' button[aria-expanded]').click();
    assert.notEqual(turned, (await arrow(FOLD.stage)).tr, 'the arrow turns when the card opens');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    a = await arrow(FOLD.stage);
    assert.equal(a.t, '0s', 'reduce motion: the arrow does not animate');
    await page.locator(FOLD.stage + ' button[aria-expanded]').click();
    a = await arrow(FOLD.stage);
    assert.equal(a.anim, 'none', 'reduce motion: the inside just appears');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // fix round 1: the folded methods card's title looks like the "Coach and pieces" row's title (a row to tap, not a label)
    const look = (sel) => page.evaluate((s) => { const e = [...document.querySelector(s).querySelectorAll('*')].filter((n) => !n.children.length && n.textContent.trim())[0], c = getComputedStyle(e), b = e.closest('button').getBoundingClientRect();
      return { text: e.textContent.trim(), size: c.fontSize, weight: c.fontWeight, transform: c.textTransform, family: c.fontFamily, color: c.color, spacing: c.letterSpacing, h: b.height }; }, sel);
    const mt = await look(FOLD.methods + ' button[aria-expanded]'), lt = await look(ROW);
    assert.equal(mt.text, 'The most beginner-friendly ways to learn', 'the same words');
    assert.deepEqual([mt.size, mt.weight, mt.transform, mt.family, mt.color, mt.spacing], [lt.size, lt.weight, lt.transform, lt.family, lt.color, lt.spacing], 'the methods title is styled as the row title: ' + JSON.stringify([mt, lt]));
    assert.ok(mt.h >= 44, 'at least 44px: ' + mt.h);
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      if (!(await sheetOpen(page))) await openGear(page);
      await picsLoaded(page);
      for (const s of ['#lookSet [data-set="norse"] b', '#lookSet [data-set="norse"] small', '#lookSet [data-set="ramayana"] small', '#lookCard button small']) {
        const c = await contrast(page, s);
        assert.ok(c >= 4.5, scheme + ': ' + s + ' contrast ' + c.toFixed(2));
      }
      assert.ok((await picker(page)).tiles.find((t) => t.id === 'ramayana').marks > 0, scheme + ': the mark');
      await shot(page, 'picker-' + scheme); await gridShots(page, 'picker-' + scheme + '-grid');
      await page.keyboard.press('Escape');
      await shot(page, 'home-' + scheme);
    }
    return page;
  }],
  ['S8 / C8: a Beginner without "Show everything" has Beginner Home as before; with it, the new row and folded cards', async (vp) => {
    let page = await newPage(vp, prof({ course: { rules: { learn: 1, practice: 1, apply: 1 } } }), { set: 'ramayana', tab: 'coach' });
    const b = await page.evaluate((ids) => ({ bhome: document.getElementById('bhome').getClientRects().length > 0, cards: ids.filter((id) => document.getElementById(id).getClientRects().length > 0),
      rows: [...document.querySelectorAll('#panel-coach button[aria-expanded], #lookCard button')].filter((e) => e.getClientRects().length).length }), HOME_ORDER);
    assert.deepEqual(b, { bhome: true, cards: [], rows: 0 }, 'Beginner Home, no full Home cards');
    await page.context().close();
    page = await newPage(vp, prof({ showAll: true }), { set: 'ramayana', tab: 'coach' });
    assert.deepEqual((await row(page)).lines, ['Coach and pieces', 'Queen Rani · Ramayana'], 'Show everything: the row');
    assert.equal((await fold(page, FOLD.stage)).expanded, 'false', 'and the folded stage card');
    return page;
  }],
  ['C8: the request log: Home and the picker ask nothing of any other site (the pictures are files of the app)', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    await page.locator(FOLD.stage + ' button[aria-expanded]').click();
    await page.locator(ROW).click(); await page.waitForFunction(() => !document.getElementById('settingsSheet').hidden);
    await picsLoaded(page);
    await page.locator('#lookSet [data-set="norse"]').click();
    await page.keyboard.press('Escape');
    const log = await page.evaluate(() => ({ origin: location.origin, urls: performance.getEntriesByType('resource').map((e) => e.name) }));
    // U5 criterion 22: no exception for font sites (the app loads no web fonts; the harness answers them, so one would be in this log)
    const away = log.urls.filter((u) => !u.startsWith(log.origin + '/') && !/^(data|blob):/.test(u));
    assert.deepEqual(away, [], 'every request the page made is to the app itself');
    assert.deepEqual(page.outside, [], 'and none was even tried');
    const pics = log.urls.filter((u) => /\/img\/sets\/[a-z]+\.webp$/.test(u)).map((u) => u.split('/').pop()).sort();
    assert.deepEqual(pics, ORDER.map((id) => id + '.webp').sort(), 'the twelve pictures come from the app');
    note('requests on Home and the picker: ' + log.urls.length + ', all to ' + log.origin);
    return page;
  }],
  // ---------- the screenshots for the review (U4_SHOTS only) ----------
  // ---------- U7: the set's picture in the row, three columns on a wide screen, sharper pictures ----------
  ['U7-D1: the Home row shows the picked set’s picture left of the words, 4:3, says nothing new to a screen reader, keeps the row’s height, and follows a pick', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    await page.waitForFunction(() => { const i = document.querySelector('#lookCard img'); return i && i.complete; });
    let r = await row(page);
    assert.ok(r.pic && r.pic.n === 1, 'one picture in the row: ' + JSON.stringify(r));
    assert.ok(/img\/sets\/ramayana\.webp$/.test(r.pic.src) && r.pic.ok, 'the picked set’s picture, drawn: ' + JSON.stringify(r.pic));
    assert.equal(r.pic.alt, '', 'no words of its own');
    assert.ok(Math.abs(r.pic.w / r.pic.h - 4 / 3) < 0.02 && r.pic.w >= 48 && r.pic.w <= 72, 'small and 4:3: ' + JSON.stringify(r.pic));
    assert.ok(r.pic.left && r.pic.inRow, 'left of the words, inside the row: ' + JSON.stringify(r.pic));
    assert.deepEqual(r.lines, ['Coach and pieces', 'Queen Rani · Ramayana'], 'the words are as before');
    assert.ok(r.h >= 44 && r.card <= 100, 'still one row: ' + r.h + ', card ' + r.card);
    const a = await ax(page, ROW);
    assert.ok(a.role === 'button' && /^Coach and pieces/.test(a.name) && !/webp|picture|image/i.test(a.name), 'the button’s name is its words only: ' + JSON.stringify(a));
    if (SHOTS) { await page.locator('#lookCard').scrollIntoViewIfNeeded(); for (const scheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme: scheme }); await shot(page, 'u7-row-' + scheme, { clip: await page.locator('#lookCard').boundingBox() }); } await page.emulateMedia({ colorScheme: 'light' }); }
    await page.evaluate(() => { window.__row = document.querySelector('#lookCard button'); });
    await page.locator(ROW).click(); await page.waitForFunction(() => !document.getElementById('settingsSheet').hidden);
    await page.locator('#lookSet [data-set="norse"]').click();
    await page.waitForFunction(() => { const i = document.querySelector('#lookCard img'); return i && /norse\.webp$/.test(i.getAttribute('src')) && i.complete && i.naturalWidth > 0; });
    await page.locator('#lookSet [data-coach="gaja"]').click();
    await page.keyboard.press('Escape');
    r = await row(page);
    assert.ok(/norse\.webp$/.test(r.pic.src) && r.pic.n === 1, 'the picture follows the pick: ' + JSON.stringify(r.pic));
    assert.equal(await page.evaluate(() => window.__row === document.querySelector('#lookCard button')), true, 'the row is the same button (focus comes back to it)');
    assert.equal(await focused(page, ROW), true, 'and focus is on it');
    return page;
  }],
  ['U7-D1 / S7: a set picture that cannot load: the row shows its words alone, as before U7', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    await page.context().route(/img\/sets\/wizard\.webp/, (r) => r.abort());
    await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); // the pictures load with the page
    await page.locator(ROW).click(); await page.waitForFunction(() => !document.getElementById('settingsSheet').hidden);
    await page.locator('#lookSet [data-set="wizard"]').click();
    await page.waitForFunction(() => !document.querySelector('#lookCard img'));
    await page.keyboard.press('Escape');
    const r = await row(page);
    assert.equal(r.pic, null, 'no broken picture');
    assert.deepEqual(r.lines, ['Coach and pieces', 'Queen Rani · Wizard Academy'], 'the words');
    assert.ok(r.h >= 44, 'at least 44px: ' + r.h);
    assert.equal(await focused(page, ROW), true, 'focus comes back to the row');
    page.errors = page.errors.filter((e) => !/Failed to load resource/.test(e)); // the aborted picture, on purpose
    return page;
  }],
  ['U7-D2 / U7-D3: three columns from 600 wide (two on a phone), words not cut; every picture is 480x360 and no tile draws it larger than it is', async (vp) => {
    const page = await newPage(vp, improver(), { set: 'ramayana', tab: 'coach' });
    await openGear(page); await picsLoaded(page);
    const P = await picker(page), cols = new Set(P.tiles.map((t) => t.x)).size, dpr = await page.evaluate(() => devicePixelRatio);
    assert.equal(cols, vp.width >= 600 ? 3 : 2, 'columns at ' + vp.width);
    note(vp.width + ' picker: ' + cols + ' columns, ' + Math.round(P.h) + 'px long, tile ' + Math.round(P.tiles[0].w) + 'px');
    const cut = await page.evaluate(() => [...document.querySelectorAll('#lookSet [data-set] b, #lookSet [data-set] small')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > e.closest('[data-set]').getBoundingClientRect().right).map((e) => e.textContent));
    assert.deepEqual(cut, [], 'no name or group is cut or runs out of its tile');
    P.tiles.forEach((t) => {
      assert.deepEqual([t.img.nw, t.img.nh], [480, 360], t.id + ': the picture’s own size');
      assert.ok(t.img.w * Math.min(dpr, 2) <= 480, t.id + ': sharp at two dots to the pixel: drawn ' + Math.round(t.img.w) + 'px wide');
      assert.ok(t.h >= 44 && t.w >= 100, t.id + ': a tile is big enough to tap and to see: ' + Math.round(t.w) + 'x' + Math.round(t.h));
    });
    const mark = P.tiles.filter((t) => t.on && t.marks >= 1 && t.pressed === 'true').map((t) => t.id);
    assert.deepEqual(mark, ['ramayana'], 'the picked tile is marked');
    if (SHOTS) for (const scheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme: scheme }); await page.evaluate(() => document.querySelector('#lookSet .setgrid').scrollIntoView({ block: 'start' })); await shot(page, 'u7-picker-' + scheme); }
    await page.emulateMedia({ colorScheme: 'light' });
    return page;
  }],
  ['Shots (fix round 1): folded Home, the picker top and bottom, the Classic tile, light and dark (360 only)', async (vp) => {
    const page = await newPage(vp, club(), { set: 'classic', tab: 'coach' });
    if (!SHOTS || vp.width !== 360) return page;
    await shot(page, 'home-folded_fix1', { fullPage: true });
    await openGear(page); await picsLoaded(page);
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const [k, end] of [['top', false], ['bottom', true]]) {
        await page.evaluate((e) => { const pn = document.querySelector('#settingsSheet .sheet-panel'), g = document.querySelector('#lookSet .setgrid'); pn.scrollTop = e ? pn.scrollTop + document.querySelector('#settingsSheet .lookset').getBoundingClientRect().bottom - pn.getBoundingClientRect().bottom + 24 : pn.scrollTop + g.getBoundingClientRect().top - pn.getBoundingClientRect().top - 120; }, end);
        await shot(page, 'picker-' + k + '-' + scheme + '_fix1');
      }
      const t = page.locator('#lookSet [data-set="classic"]'); await t.scrollIntoViewIfNeeded();
      await shot(page, 'classic-tile-' + scheme + '_fix1', { clip: await t.boundingBox() });
      // the same tile drawn twice as large (the picture at its own size): picked, not picked, and Ramayana next to it
      await page.evaluate(() => { const d = document.createElement('div'); d.id = 'u4zoom'; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:var(--bg);display:flex;gap:8px;padding:8px;align-items:flex-start';
        for (const [id, off] of [['classic', false], ['classic', true], ['ramayana', false]]) { const c = document.querySelector('#lookSet [data-set="' + id + '"]').cloneNode(true); c.style.width = '340px'; c.style.flex = 'none'; if (off) { c.classList.remove('on'); const k = c.querySelector('.setck'); if (k) k.remove(); } d.appendChild(c); }
        document.body.appendChild(d); });
      await page.setViewportSize({ width: 1080, height: 360 });
      await page.waitForFunction(() => [...document.querySelectorAll('#u4zoom img')].every((i) => i.complete));
      await shot(page, 'classic-tile-zoom-' + scheme + '_fix1');
      await page.setViewportSize(vp);
      await page.evaluate(() => document.getElementById('u4zoom').remove());
    }
    return page;
  }],
  ['Shots: every picture at full size, on light and dark', async (vp) => {
    const page = await newPage(vp, club(), { set: 'classic', tab: 'coach' });
    if (!SHOTS || vp.width !== 360) return page;
    await openGear(page); await picsLoaded(page);
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      const html = await page.evaluate(() => [...document.querySelectorAll('#lookSet [data-set] img')].map((i) => '<figure style="margin:8px;display:inline-block;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:6px"><img src="' + i.getAttribute('src') + '" width="' + i.naturalWidth + '" height="' + i.naturalHeight + '"><figcaption style="font:12px sans-serif;color:var(--muted)">' + i.closest('[data-set]').dataset.set + ' ' + i.naturalWidth + 'x' + i.naturalHeight + '</figcaption></figure>').join(''));
      await page.evaluate((h) => { const d = document.createElement('div'); d.id = 'u4pics'; d.style.cssText = 'position:fixed;inset:0;z-index:999;overflow:auto;background:var(--bg)'; d.innerHTML = h; document.body.appendChild(d); }, html);
      await page.waitForFunction(() => [...document.querySelectorAll('#u4pics img')].every((i) => i.complete));
      await page.setViewportSize({ width: 1400, height: 1100 });
      await shot(page, 'pictures-' + scheme);
      await page.setViewportSize(vp);
      await page.evaluate(() => document.getElementById('u4pics').remove());
    }
    return page;
  }]
];

G.run(cases, VIEWPORTS, ONLY);
