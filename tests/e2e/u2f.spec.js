// E2E for slice U2, the friend game's bar on a phone (docs/specs/next-step.product.md U2-D7, criterion 7): outside full
// screen the bar's buttons are one row at 360 wide in every state (her move, a draw offer to answer, the Resign question),
// under the board, and the offer's line and the question stand above their buttons as before.
// Two players in two browser contexts on the friend harness (tests/e2e/fc3.spec.js): a fake window.Capacitor and a fake
// Firebase that runs the REAL server ops in memory (functions/src/ops.js; needs functions/node_modules). Nothing reaches the
// internet and no emulator is used.
// Run: FS_VP=360 node tests/e2e/u2f.spec.js (or FC_VP=360). One viewport per process: 360 | 412 | 1280. FC_ONLY=<regex>.
// U2_SHOTS=<dir> saves a screenshot of the draw offer.
process.env.FC_VP = process.env.FC_VP || process.env.U2_VP || process.env.FS_VP || '';
const assert = require('assert/strict');
const H = require('./fc3.spec.js');
const { player, goPlay, challenge, linkOf, acceptSheet, doAccept, frStore } = H;

// Friends.COPY, letter for letter (friend-challenges.product.md): nothing here is new wording
const W = { accept: 'Accept', decline: 'Decline', resign: 'Resign', keep: 'Keep playing', offerDraw: 'Offer draw', name: 'Name your friend', drawOffered: 'Your friend offers a draw.', resignAsk: 'Resign this game?' };
const PH = (vp) => vp.width <= 860 || vp.height < 500;
async function startGame(A, B, col) {
  const before = Object.keys((await frStore(B)).games);
  const code = await challenge(A, col);
  await B.evaluate((u) => window.__fc.open(u), linkOf(code));
  await acceptSheet(B);
  await doAccept(B, null); // B has not named the friend yet: "Name your friend" is one more button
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
// The friend board outside full screen, measured in one step
const geo = (page) => page.evaluate(() => {
  const $ = (s) => document.querySelector(s), de = document.documentElement, on = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const r = (e) => { if (typeof e === 'string') e = $(e); if (!on(e)) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
  const bar = $('#friendBar'), tw = (b) => { const g = document.createRange(); g.selectNodeContents(b); return g.getBoundingClientRect().width; };
  return { fs: de.dataset.fs || null, vw: innerWidth, vh: innerHeight, sw: de.scrollWidth, board: r('#board'), bar: r(bar), msg: r('#fbMsg'), msgText: $('#fbMsg') ? $('#fbMsg').textContent : null,
    ask: r('#fbAsk'), askText: $('#fbAsk') ? $('#fbAsk').textContent : null,
    btns: on(bar) ? [...bar.querySelectorAll('button')].filter(on).map((b) => Object.assign(r(b), { t: b.textContent.trim(), cut: b.scrollWidth > b.clientWidth + 1, tw: tw(b) })) : [],
    others: ['#playControls', '#navControls', '#quizControls'].filter((s) => on($(s))) };
});
function barOk(g, vp, what, labels) {
  assert.equal(g.fs, null, what + ': not in full screen');
  assert.ok(g.sw <= g.vw, what + ': no sideways scroll');
  assert.deepEqual(g.others, [], what + ': the friend bar is the only button row');
  assert.deepEqual(g.btns.map((b) => b.t), labels, what + ': the friend game’s own buttons');
  const ys = g.btns.map((b) => Math.round(b.y));
  assert.ok(Math.max(...ys) - Math.min(...ys) <= 1, what + ': the buttons are on one row: ' + JSON.stringify(g.btns.map((b) => [b.t, Math.round(b.x), Math.round(b.y), Math.round(b.w)])));
  g.btns.forEach((b, i) => {
    assert.ok(b.h >= 44, what + ': ' + b.t + ' is at least 44px high'); assert.equal(b.cut, false, what + ': ' + b.t + ' is not cut off');
    assert.ok(b.w - b.tw >= 8, what + ': ' + b.t + ' keeps room around its words: ' + b.w + ' for ' + b.tw);
    assert.ok(b.x >= -0.5 && b.r <= g.vw + 0.5, what + ': ' + b.t + ' is inside the screen'); if (i) assert.ok(b.x >= g.btns[i - 1].r - 0.5, what + ': no button lies over another');
  });
  if (PH(vp)) assert.ok(g.bar.y >= g.board.b - 0.5, what + ': under the board');
}

const cases = [
  ['C7, U2-D7: a friend game on a phone: the bar’s buttons are one row in every state (her move, a draw offer, the Resign question)', async (vp, fb) => {
    const A = await player(vp, fb, { who: 'A' }), B = await player(vp, fb, { who: 'B' });
    const gid = await startGame(A, B, 'w');
    await refresh(A); await openBoard(A, gid);
    await sq(A, 'e2'); await sq(A, 'e4');
    await A.waitForFunction(() => window.__coach.st.fg && window.__coach.st.fg.history().length === 1);
    await refresh(B); await openBoard(B, gid);
    await B.waitForFunction(() => window.__coach.st.fg && window.__coach.st.fg.history().length === 1, null, { timeout: 15000 });
    let g = await geo(B);
    barOk(g, vp, 'her move', [W.offerDraw, W.resign, W.name]);
    const y0 = g.btns[0].b;
    // the friend offers a draw: four buttons, the offer's line above them
    await A.waitForFunction(() => { const b = document.querySelector('#friendBar [data-act="foffer"]'); return !!b && !b.disabled; }, null, { timeout: 15000 });
    await fbClick(A, 'foffer');
    await tickFor(B, (t) => document.getElementById('fbMsg').textContent === t, W.drawOffered);
    g = await geo(B);
    barOk(g, vp, 'a draw offer', [W.accept, W.decline, W.resign, W.name]);
    assert.equal(g.msgText, W.drawOffered); assert.ok(g.msg && g.msg.b <= g.btns[0].y + 0.5, 'the offer’s line is above its buttons, as before');
    if (process.env.U2_SHOTS) await B.screenshot({ path: require('path').join(process.env.U2_SHOTS, vp.width + 'x' + vp.height + '_friend_draw_offer.png') });
    await fbClick(B, 'fdecline');
    await B.waitForFunction(() => document.getElementById('fbMsg').textContent === '' && !!document.querySelector('#friendBar [data-act="foffer"]'), null, { timeout: 10000 });
    g = await geo(B); barOk(g, vp, 'declined', [W.offerDraw, W.resign, W.name]); assert.equal(g.btns[0].b, y0, 'the row is back where it was');
    // Resign asks first: the question on its own line, its buttons on one row under it
    await fbClick(B, 'fresign');
    g = await geo(B);
    assert.equal(g.askText, W.resignAsk); assert.ok(g.ask && g.ask.r <= g.vw + 0.5 && g.ask.b <= g.btns[0].y + 0.5, 'the question is above its buttons');
    barOk(g, vp, 'the Resign question', [W.resign, W.keep, W.name]);
    await fbClick(B, 'fresignno');
    g = await geo(B); barOk(g, vp, 'kept playing', [W.offerDraw, W.resign, W.name]);
    return [A, B];
  }]
];

if (require.main === module) H.run(cases);
