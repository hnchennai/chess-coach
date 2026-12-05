// E2E for slice U3, Delight, in friend games (docs/specs/delight.product.md U3-D11, criterion 4; fix round 1, fix 3): any win
// on the open friend board cheers once (the friend resigning, the friend running out of time); the loser gets no cheer; a game
// won while its board is not open does not cheer. Built on the FC3 harness (tests/e2e/fc3.spec.js): two players in two browser
// contexts, a fake window.Capacitor and a fake Firebase that runs the REAL server ops (functions/src/ops.js on memstore) with its
// own clock. No Firestore emulator; nothing reaches the internet. A win by the friend leaving ("abandoned") is not reachable here:
// it needs the friend's own data delete (FC6a), which this harness does not drive.
// Run: FC_VP=412 node tests/e2e/u3f.spec.js   One viewport per process: 360 | 412 | 1280. FC_ONLY=<regex>.
const assert = require('assert/strict');
const H = require('./fc3.spec.js');
const { player, goPlay, challenge, linkOf, acceptSheet, doAccept, frStore, DAY } = H;

const who = (name) => ({ who: name });
async function startGame(A, B, col) {
  const before = Object.keys((await frStore(B)).games);
  const code = await challenge(A, col);
  await B.evaluate((u) => window.__fc.open(u), linkOf(code));
  await acceptSheet(B);
  await doAccept(B, null);
  const st = await frStore(B);
  return Object.keys(st.games).find((id) => st.games[id].st === 'active' && !before.includes(id));
}
const tick = (page) => page.evaluate(() => window.__coach.frTick());
async function tickFor(page, cond, arg) {
  for (let i = 0; i < 8; i++) { await tick(page); if (await page.waitForFunction(cond, arg, { timeout: 2500 }).then(() => true, () => false)) return; }
  throw new Error('tickFor: never true: ' + String(cond).slice(0, 120));
}
async function openBoard(page, gid) {
  await goPlay(page);
  await page.waitForFunction((g) => !!document.querySelector('#friendCard [data-act="fopen"][data-g="' + g + '"]'), gid, { timeout: 15000 });
  await page.locator('#friendCard [data-act="fopen"][data-g="' + gid + '"]').click();
  await page.waitForFunction((g) => window.__coach.st.mode === 'friend' && window.__coach.st.fid === g, gid);
}
const fbClick = (page, act) => page.locator('#friendBar [data-act="' + act + '"]').click();
const ended = () => { const e = document.getElementById('gameEnd'); return !!(e && !e.hidden && e.querySelector('.ec-title')); };
const cheers = (page) => page.evaluate(() => window.Delight.log.filter((x) => x.kind === 'cheer').length);
const result = (page) => page.evaluate(() => (window.__coach.getProf().games[0] || {}).r || null);

const cases = [
  ['U3-D11: the friend resigns while my board is open: one cheer for me, none for the friend', async (vp, fb) => {
    const A = await player(vp, fb, who('A')), B = await player(vp, fb, who('B'));
    const gid = await startGame(A, B, 'w');
    await openBoard(A, gid);
    await openBoard(B, gid);
    await fbClick(B, 'fresign'); await fbClick(B, 'fresignyes');
    await B.waitForFunction(ended, null, { timeout: 15000 });
    await tickFor(A, ended);
    await A.waitForTimeout(900);
    assert.equal(await result(A), 'W'); assert.equal(await result(B), 'L');
    assert.equal(await cheers(A), 1, 'the winner, board open: one cheer');
    assert.equal(await cheers(B), 0, 'the one who resigned: none');
    await tick(A); await A.waitForTimeout(600);
    assert.equal(await cheers(A), 1, 'a later sync does not cheer again');
    return [A, B];
  }],
  ['U3-D11: a win on time (the friend ran out of time) on the open board cheers once', async (vp, fb) => {
    const A = await player(vp, fb, who('A')), B = await player(vp, fb, who('B'));
    const gid = await startGame(A, B, 'w');
    await openBoard(B, gid);
    fb.off = 3 * DAY + 60000; // White (A) is out of time
    await openBoard(A, gid);
    await A.locator('#grid .sq[data-sq="e2"]').click(); await A.locator('#grid .sq[data-sq="e4"]').click(); // too late: A loses on time
    await A.waitForFunction(ended, null, { timeout: 15000 });
    assert.deepEqual(fb.store.get('games', gid).res, { r: 'b', why: 'time' });
    await tickFor(B, ended);
    await B.waitForTimeout(900);
    assert.equal(await result(B), 'W');
    assert.equal(await cheers(B), 1, 'the time win cheers');
    assert.equal(await cheers(A), 0, 'the loss on time does not');
    return [A, B];
  }],
  ['U3-D11: a win that arrives while the board is not open (Play page) is recorded with no cheer', async (vp, fb) => {
    const A = await player(vp, fb, who('A')), B = await player(vp, fb, who('B'));
    const gid = await startGame(A, B, 'w');
    await openBoard(B, gid);
    await fbClick(B, 'fresign'); await fbClick(B, 'fresignyes');
    await B.waitForFunction(ended, null, { timeout: 15000 });
    await goPlay(A); await A.evaluate(() => window.__fc.resume());
    await A.waitForFunction(() => window.__coach.getProf().games.length === 1, null, { timeout: 15000 });
    await A.waitForTimeout(900);
    assert.equal(await result(A), 'W');
    assert.equal(await cheers(A), 0, 'no board open: no cheer');
    return [A, B];
  }]
];

if (require.main === module) H.run(cases);
