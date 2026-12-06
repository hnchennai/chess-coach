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
  return { n: bs.length, lines: b.innerText.split('\n').map((s) => s.trim()).filter(Boolean), h: r.height, w: r.width, sets: c.querySelectorAll('[data-set], img, .pv').length, card: c.getBoundingClientRect().height };
});
// The set picker in Settings: every tile, measured in one step
const picker = (page) => page.evaluate(() => {
  const sec = document.querySelector('#settingsSheet .lookset'), tiles = [...document.querySelectorAll('#lookSet [data-set]')];
  const on = (e) => !!e && e.getClientRects().length > 0;
  return { h: sec.getBoundingClientRect().height, heads: [...document.querySelectorAll('#lookSet .setgrp, #lookSet h3, #lookSet h4')].filter(on).length,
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
  ['S2 / C2: a tap on the row opens Settings with "Coach and pieces" at the top of the view and focus on its heading; Esc and Close bring focus back to the row', async (vp) => {
    const page = await newPage(vp, club(), { set: 'ramayana', tab: 'coach' });
    const at = () => page.evaluate(() => {
      const pn = document.querySelector('#settingsSheet .sheet-panel'), sec = document.querySelector('#settingsSheet .lookset'), h = document.getElementById('lookSetTitle');
      const p = pn.getBoundingClientRect(), s = sec.getBoundingClientRect(), t = h.getBoundingClientRect();
      return { sec: s.top - p.top, head: t.top - p.top, headBottom: t.bottom, panelBottom: p.bottom, text: h.textContent, scrolled: pn.scrollTop };
    });
    const check = async (how) => {
      await page.waitForFunction(() => !document.getElementById('settingsSheet').hidden);
      await page.waitForTimeout(300); // the sheet slides up (220ms)
      const f = await active(page);
      assert.equal(f.id, 'lookSetTitle', how + ': focus is on the "Coach and pieces" heading: ' + JSON.stringify(f));
      const g = await at();
      assert.equal(g.text, 'Coach and pieces');
      assert.ok(g.sec >= -1 && g.sec <= 24, how + ': the section is at the top of the view: ' + JSON.stringify(g));
      assert.ok(g.headBottom <= g.panelBottom, how + ': its heading is on screen');
      assert.ok(g.scrolled > 0, how + ': the sheet scrolled past "Your level" to get there');
    };
    await page.locator(ROW).click();
    await check('tap');
    await shot(page, 'row-opens-settings');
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
    // the gear still opens Settings at the top, as before
    await openGear(page); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.querySelector('#settingsSheet .sheet-panel').scrollTop), 0, 'the gear opens Settings at the top');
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
    }
    await shot(page, 'home-stage4');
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
    assert.equal(xs.length, 2, 'two columns: ' + xs);
    P.tiles.forEach((t, i) => {
      assert.equal(t.x, xs.sort((a, b) => a - b)[i % 2], t.id + ': left to right, then the next row');
      assert.ok(t.h >= 44, t.id + ': at least 44px tall: ' + t.h);
      assert.ok(t.img && t.img.ok, t.id + ': its picture is drawn: ' + JSON.stringify(t.img));
      assert.equal(t.img.alt, '', t.id + ': the picture is not read out (the name is)');
      assert.ok(t.img.w >= 100 && t.img.h >= 70, t.id + ': the picture is not tiny: ' + t.img.w + 'x' + t.img.h);
      assert.equal(t.name, S[t.id].name, t.id + ': its name');
      assert.equal(t.group, S[t.id].group, t.id + ': its group in small text');
      assert.ok(!t.text.includes(S[t.id].note), t.id + ': the note is not on the tile (U4-D8)');
      assert.equal(t.pv, false, t.id + ': no flat emblems while the picture loads');
    });
    const rows = [...new Set(P.tiles.map((t) => t.y))];
    assert.equal(rows.length, Math.ceil(ORDER.length / 2), 'rows of two');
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
    await page.locator('#lookSet [data-set="wizard"]').click();
    const P = await picker(page);
    assert.deepEqual(P.tiles.filter((t) => t.pressed === 'true').map((t) => t.id), ['wizard'], 'that tile is marked');
    assert.equal(await sheetOpen(page), true, 'Settings stays open');
    assert.equal((await active(page)).set, 'wizard', 'focus is on the picked tile');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('suresh-chess-coach.pieces'))), 'wizard', 'saved on the device');
    assert.equal(await page.evaluate(() => window.__coach.getProf().theme), 'wizard', 'and in the profile');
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
  // ---------- the screenshots for the review (U4_SHOTS only) ----------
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
