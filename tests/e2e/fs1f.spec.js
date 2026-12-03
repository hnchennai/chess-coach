// E2E for slice FS1, the friend board in full screen (docs/specs/full-screen-board.product.md FS-D10, FS-D13, scenario 13,
// criteria 4 and 7): a friend's draw offer and its buttons show in the bottom row, they work, the Resign question fits, and a
// friend game that ends closes full screen for its end card. Fix round 1: the offer's line and the question never move the
// board (fix 9), and the friend sheet opens over full screen (fix 12).
// Two players in two browser contexts on the friend harness (tests/e2e/fc3.spec.js): a fake window.Capacitor and a fake
// Firebase that runs the REAL server ops in memory (functions/src/ops.js; needs functions/node_modules). Nothing reaches the
// internet and no emulator is used.
// Run: FS_VP=412 node tests/e2e/fs1f.spec.js (or FC_VP=412). One viewport per process: 360 | 412 | 1280. FC_ONLY=<regex>.
// FS_SHOTS=<dir> saves a screenshot of the draw offer.
process.env.FC_VP = process.env.FC_VP || process.env.FS_VP || '';
const assert = require('assert/strict');
const H = require('./fc3.spec.js');
const { player, goPlay, challenge, linkOf, acceptSheet, doAccept, frStore } = H;

// Friends.COPY, letter for letter (friend-challenges.product.md): nothing here is new wording
const W = { accept: 'Accept', decline: 'Decline', resign: 'Resign', keep: 'Keep playing', offerDraw: 'Offer draw', name: 'Name your friend', drawOffered: 'Your friend offers a draw.', resignAsk: 'Resign this game?' };
const UP = (vp) => vp.height > vp.width;
async function startGame(A, B, col, nameA) {
  const before = Object.keys((await frStore(B)).games);
  const code = await challenge(A, col);
  await B.evaluate((u) => window.__fc.open(u), linkOf(code));
  await acceptSheet(B);
  await doAccept(B, nameA == null ? null : nameA);
  const s = await frStore(B);
  return Object.keys(s.games).find((id) => s.games[id].st === 'active' && !before.includes(id));
}
const refresh = (page) => page.evaluate(() => window.__fc.resume());
const tick = (page) => page.evaluate(() => window.__coach.frTick());
async function tickFor(page, cond, arg) {
  for (let i = 0; i < 6; i++) { await tick(page); if (await page.waitForFunction(cond, arg, { timeout: 2500 }).then(() => true, () => false)) return; }
  throw new Error('tickFor: never true: ' + String(cond).slice(0, 120));
}
async function openBoard(page, gid) {
  await goPlay(page);
  await page.locator('#friendCard [data-act="fopen"][data-g="' + gid + '"]').click();
  await page.waitForFunction((g) => window.__coach.st.mode === 'friend' && window.__coach.st.fid === g, gid);
}
const sq = (page, s) => page.locator('#grid .sq[data-sq="' + s + '"]').click();
const fbClick = (page, act) => page.locator('#friendBar [data-act="' + act + '"]').click();
const fsOn = (page) => page.evaluate(() => document.documentElement.dataset.fs || null);
// The full screen friend board, measured in one step
const geo = (page) => page.evaluate(() => {
  const $ = (s) => document.querySelector(s), de = document.documentElement, on = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const r = (e) => { if (typeof e === 'string') e = $(e); if (!on(e)) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
  const bar = $('#friendBar');
  return { fs: de.dataset.fs || null, vw: innerWidth, vh: innerHeight, sw: de.scrollWidth, sh: de.scrollHeight, top: r('#fullTop'), board: r('#board'), bar: r(bar), msg: r('#fbMsg'), msgText: $('#fbMsg') ? $('#fbMsg').textContent : null,
    ask: r('#fbAsk'), askText: $('#fbAsk') ? $('#fbAsk').textContent : null, name: on($('#fullName')) ? $('#fullName').textContent : null, place: on($('#fullPlace')) ? $('#fullPlace').textContent : null,
    btns: on(bar) ? [...bar.querySelectorAll('button')].filter(on).map((b) => Object.assign(r(b), { t: b.textContent.trim(), cut: b.scrollWidth > b.clientWidth + 1 })) : [],
    others: ['#playControls', '#navControls', '#quizControls', 'header', '.actbar', '.tabs', '.side', '#gameEnd'].filter((s) => on($(s))) };
});
const overlap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
function barOk(g, vp, what, labels) {
  assert.equal(g.fs, '1', what + ': in full screen');
  assert.ok(g.sw <= g.vw && g.sh <= g.vh, what + ': the page cannot scroll');
  assert.deepEqual(g.others, [], what + ': the friend bar is the only row; no header, tabs, side panel or card');
  assert.deepEqual(g.btns.map((b) => b.t), labels, what + ': the friend game’s own buttons');
  assert.ok(g.bar.x >= -0.5 && g.bar.r <= g.vw + 0.5 && g.bar.b <= g.vh + 0.5, what + ': the bar is inside the screen');
  const ys = g.btns.map((b) => Math.round(b.y));
  assert.ok(Math.max(...ys) - Math.min(...ys) <= 1, what + ': the buttons are on one row: ' + JSON.stringify(g.btns.map((b) => [b.t, Math.round(b.x), Math.round(b.y), Math.round(b.w)])));
  g.btns.forEach((b, i) => { assert.ok(b.h >= 44, what + ': ' + b.t + ' is at least 44px high'); assert.equal(b.cut, false, what + ': ' + b.t + ' is not cut off'); assert.ok(b.x >= -0.5 && b.r <= g.vw + 0.5, what + ': ' + b.t + ' is inside the screen'); assert.equal(overlap(b, g.board), 0, what + ': ' + b.t + ' is clear of the board'); if (i) assert.ok(b.x >= g.btns[i - 1].r - 0.5, what + ': no button lies over another'); });
  if (UP(vp)) { assert.ok(g.bar.y >= g.board.b - 0.5, what + ': upright, under the board'); assert.ok(Math.abs(g.board.w - g.vw) <= 0.5, what + ': the board is as wide as the screen'); }
  else { assert.ok(g.bar.x >= g.board.r - 0.5, what + ': wide, beside the board'); assert.ok(Math.abs(g.board.h - (g.vh - g.top.b)) <= 1, what + ': the board’s side is the height under the top line'); }
}

const cases = [
  ['S13, FS-D10: a friend offers a draw while Meena is in full screen: the offer and its buttons show in the bottom row and work; Resign asks there; the game’s end closes full screen', async (vp, fb) => {
    const A = await player(vp, fb, { who: 'A' }), B = await player(vp, fb, { who: 'B' });
    const gid = await startGame(A, B, 'w', null); // B has not named the friend yet: "Name your friend" is one more button
    await refresh(A); await openBoard(A, gid);
    await sq(A, 'e2'); await sq(A, 'e4');
    await A.waitForFunction(() => window.__coach.st.fg && window.__coach.st.fg.history().length === 1);
    // Meena (B) opens the game and goes to full screen
    await refresh(B); await openBoard(B, gid);
    await B.waitForFunction(() => window.__coach.st.fg && window.__coach.st.fg.history().length === 1, null, { timeout: 15000 });
    await B.locator('#fullBtn').click(); await B.waitForFunction(() => document.documentElement.dataset.fs === '1');
    let g = await geo(B);
    barOk(g, vp, 'her move', [W.offerDraw, W.resign, W.name]);
    const bd = g.board, same = (x, what) => { for (const k of ['x', 'y', 'w', 'h']) assert.equal(x.board[k], bd[k], 'fix 9: the board does not move ' + what + ' (' + k + ')'); };
    assert.match(g.name, /^Friend game/, 'the top line names the friend game: ' + g.name); assert.match(g.place, /^Your move/, 'and whose move it is: ' + g.place);
    // the friend offers a draw
    await A.waitForFunction(() => { const b = document.querySelector('#friendBar [data-act="foffer"]'); return !!b && !b.disabled; }, null, { timeout: 15000 });
    await fbClick(A, 'foffer');
    await tickFor(B, (t) => document.getElementById('fbMsg').textContent === t, W.drawOffered);
    g = await geo(B);
    barOk(g, vp, 'a draw offer', [W.accept, W.decline, W.resign, W.name]);
    assert.equal(g.msgText, W.drawOffered, 'S13: the offer shows in the bottom row');
    assert.ok(g.msg && g.msg.y >= g.bar.y - 0.5 && g.msg.b <= g.btns[0].y + 0.5 && g.msg.r <= g.vw + 0.5, 'above its buttons, as under the board today');
    assert.equal(overlap(g.msg, g.board), 0, 'the offer covers no square');
    same(g, 'when the draw offer’s line comes');
    if (process.env.FS_SHOTS) await B.screenshot({ path: require('path').join(process.env.FS_SHOTS, vp.width + 'x' + vp.height + '_8_friend_draw_offer.png') });
    await fbClick(B, 'fdecline');
    await B.waitForFunction(() => document.getElementById('fbMsg').textContent === '' && !!document.querySelector('#friendBar [data-act="foffer"]'), null, { timeout: 10000 });
    assert.equal(fb.store.get('games', gid).draw, null, 'Decline works as outside full screen');
    g = await geo(B); barOk(g, vp, 'declined', [W.offerDraw, W.resign, W.name]); same(g, 'when the line goes');
    // Resign asks first, in the same row (FS-D13)
    await fbClick(B, 'fresign');
    g = await geo(B);
    assert.equal(g.askText, W.resignAsk); assert.ok(g.ask && g.ask.r <= g.vw + 0.5 && g.ask.b <= g.btns[0].y + 0.5, 'the question is above its two buttons');
    barOk(g, vp, 'the Resign question', [W.resign, W.keep, W.name]); same(g, 'for the Resign question');
    assert.equal(overlap(g.ask, g.board), 0, 'the question covers no square');
    await fbClick(B, 'fresignno');
    g = await geo(B); barOk(g, vp, 'kept playing', [W.offerDraw, W.resign, W.name]); same(g, 'after Keep playing');
    // fix 12 (FS-D13): the friend sheet (Name your friend) opens over full screen; Esc closes it and keeps full screen
    await fbClick(B, 'fname');
    await B.waitForFunction(() => !document.getElementById('friendSheet').hidden);
    assert.equal(await B.evaluate(() => { const sh = document.getElementById('friendSheet'), p = sh.firstElementChild.getBoundingClientRect(), t = document.elementFromPoint(p.left + p.width / 2, p.top + Math.min(p.height / 2, 40)); return !!t && sh.contains(t); }), true, 'the friend sheet is on top of the full screen board');
    await B.keyboard.press('Escape');
    assert.deepEqual(await B.evaluate(() => [document.getElementById('friendSheet').hidden, document.documentElement.dataset.fs]), [true, '1'], 'Esc closes the sheet and keeps full screen');
    // FS-D7: the friend resigns: full screen closes by itself and the end card shows
    await fbClick(A, 'fresign'); await fbClick(A, 'fresignyes');
    await tickFor(B, () => !document.documentElement.dataset.fs);
    await B.waitForFunction(() => { const e = document.getElementById('gameEnd'); return !e.hidden && e.getClientRects().length > 0; });
    assert.equal(await fsOn(B), null);
    assert.equal(await B.evaluate(() => localStorage.getItem('suresh-chess-coach.fullscreen')), 'true', 'the saved choice stays on');
    return [A, B];
  }]
];

if (require.main === module) H.run(cases);
