// E2E for slice FC6a of friend challenges: Delete my friend game data and the Friend game ID line in Settings (docs/specs/
// friend-challenges.product.md FC-D16, FC-D17, FC-D22, FC-D42 to FC-D45, scenario 10, criterion 9; tech spec section 9
// "Settings" and section 4 note (b)). Players in browser contexts on the FC3 harness (tests/e2e/fc3.spec.js): a fake
// window.Capacitor (App, Share, PushNotifications) and a fake Firebase running the REAL server ops (functions/src/ops.js on
// memstore), so deleteMe really ends the friends' games. Nothing reaches the internet.
// Run: FC_VP=412 node tests/e2e/fc6.spec.js. One viewport per process: 360 | 412 | 1280. FC_ONLY=<regex>. FC_SHOTS=<dir>.
// Not checked here (needs a phone): the real unregister() of @capacitor/push-notifications 8.1.3 (it never resolves: here a fake
// that never resolves either), the Android back button itself (backPressed is what its listener calls), the real Firebase.
process.env.FC_VP = process.env.FC_VP || '';
const assert = require('assert/strict');
const H = require('./fc3.spec.js');
const { player, goPlay, card, challenge, linkOf, acceptSheet, doAccept, frStore, shot, G } = H;
const { Chess } = require('../../functions/node_modules/chess.js');

// FC-D45, letter for letter
const W6 = {
  del: 'Delete my friend game data', id: 'Friend game ID: ', ask: 'Delete your friend game data?',
  text: 'Your open friend games end, and your friends win them. Your game history stays on this phone.',
  yes: 'Delete', keep: 'Keep my data', busy: 'One moment.', done: 'Your friend game data is deleted.',
  offline: 'Friend games need the internet. Try again when you are online.', error: 'Something went wrong. Please try again.', setting: 'Friend games (test)'
};
// @capacitor/push-notifications 8.1.3: unregister() never resolves its call (tech spec section 4, FC5 fix round 1)
function hangUnregister() {
  const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications; if (!P) return;
  P.unregister = function () { window.__fc.push.calls.push('unregister'); window.__unreg = (window.__unreg || 0) + 1; return new Promise(() => {}); };
}
const PUSH = { push: { perm: 'granted' }, extra: [[hangUnregister, null]] };
// A claude.ai cloud whose first pull answers only when released (as tests/e2e/fc4.spec.js): friend games wait to be recorded
function fakeCloud() {
  let release; const held = new Promise((r) => { release = r; });
  window.__releaseCloud = () => release();
  const doc = () => ({ get: () => held.then(() => ({ exists: false, data: () => null })), set: () => Promise.resolve() });
  window.claude = { use: (k) => Promise.resolve(k === 'db' ? { doc } : { id: () => Promise.resolve('cloud-user') }) };
}
// Fix round 1, fix 3: the requests after the tap are a last sync with the old ID, then only its token refresh and deleteMe
function afterTap(list, uid) {
  const i = list.findIndex((x) => x[0] !== 'sync');
  assert.ok(list.slice(0, i < 0 ? list.length : i).every((x) => x[1] === uid), 'the last sync is with the old ID');
  return list.slice(i < 0 ? list.length : i);
}
const openSet = (page) => page.evaluate(() => window.__coach.openSettings());
const closeSet = (page) => page.locator('[data-act="settingsclose"]').click();
// The Friend games card in Settings, as the player sees it (null when it is not on screen)
const fset = (page) => page.evaluate(() => {
  const el = document.getElementById('friendSet'), on = (e) => !!e && e.getClientRects().length > 0, t = (id) => { const e = document.getElementById(id); return on(e) ? e.textContent : null; };
  if (!on(el)) return null;
  const bs = [...el.querySelectorAll('button')].filter(on), a = document.activeElement;
  const box = el.getBoundingClientRect();
  const ids = [...el.querySelectorAll('.fs-id')].filter(on).map((e) => e.textContent);
  return { id: ids.length ? ids.join(' | ') : null, ids, ask: t('fsAsk'), text: t('fsText'), msg: (document.getElementById('fsMsg') || {}).textContent || '', role: document.getElementById('fsMsg') ? document.getElementById('fsMsg').getAttribute('role') : null,
    buttons: bs.map((b) => b.textContent + (b.disabled ? ' (off)' : '') + (b.getAttribute('aria-busy') === 'true' ? ' (busy)' : '')), spin: !!el.querySelector('[data-act="fdel"] .fg-spin'),
    focus: a && el.contains(a) ? a.dataset.act || a.id : null, keepDesc: (el.querySelector('[data-act="fdelno"]') || { getAttribute: () => null }).getAttribute('aria-describedby'), minH: Math.min(99, ...bs.map((b) => b.getBoundingClientRect().height)),
    right: box.right, left: box.left, vw: window.innerWidth, scrollW: document.documentElement.scrollWidth, open: !document.getElementById('settingsSheet').hidden };
});
function fits(s, msg) {
  assert.ok(s.left >= 0 && s.right <= s.vw + 0.5, msg + ': the card fits the width');
  assert.ok(s.scrollW <= s.vw, msg + ': no sideways scroll');
  assert.ok(s.minH >= 44, msg + ': buttons at least 44px high');
}
const waitMsg = (page, m, ms) => page.waitForFunction((x) => { const e = document.getElementById('fsMsg'); return e && e.textContent === x; }, m, { timeout: ms || 15000 });
// Every request one phone sent from call index i on, as [what, uid]: the token refresh with the uid of its refresh token, or the op with the uid of its ID token
const sentFrom = (fb, who, i) => fb.calls.slice(i).filter((c) => c.who === who).map((c) => {
  if (c.url.startsWith('https://token.fc.test/')) return ['refresh', fb.refresh.get(new URLSearchParams(c.body).get('refresh_token')) || '?'];
  if (c.url.startsWith('https://auth.fc.test/')) return ['signUp', null];
  const m = /^Bearer (.+)$/.exec(c.headers.authorization || '');
  return [JSON.parse(c.body).data.op, (m && fb.tokens.get(m[1])) || '?'];
});
const refresh = (page) => page.evaluate(() => window.__fc.resume());
async function serverMoves(fb, gid, sans) {
  for (const san of sans) {
    const g = fb.store.get('games', gid), c = new Chess(); g.moves.forEach((m) => c.move(m));
    const m = c.move(san); assert.ok(m, 'legal: ' + san);
    await fb.ops.handle({ uid: g.moves.length % 2 ? g.b : g.w }, { op: 'move', g: gid, ply: g.moves.length, from: m.from, to: m.to });
  }
}
// X challenges as col, Y accepts by a warm link (naming X, or not). Returns the new game id.
async function startGame(X, Y, col, nameX) {
  const before = Object.keys((await frStore(Y)).games);
  const code = await challenge(X, col);
  await Y.evaluate((u) => window.__fc.open(u), linkOf(code));
  await acceptSheet(Y);
  await doAccept(Y, nameX == null ? null : nameX);
  const st = await frStore(Y);
  return Object.keys(st.games).find((id) => !before.includes(id));
}
// The history rows: Play's Recent games on phones, Progress on wide screens (as tests/e2e/fc4.spec.js reads them)
async function recentText(page, vp) {
  if (vp.width > 860) await page.locator('#tab-progress').click(); else await goPlay(page);
  return page.evaluate(() => [...document.querySelectorAll('#recentPlay .hrow, #history .hrow')].filter((r) => r.getClientRects().length).map((r) => r.innerText.replace(/\s+/g, ' ')).join(' | '));
}
// Tap Delete my friend game data, then Delete in the confirm step
async function deleteAll(page) {
  await page.locator('#friendSet [data-act="fdel"]').click();
  await page.waitForFunction(() => !!document.querySelector('#friendSet [data-act="fdelyes"]'));
  await page.locator('#friendSet [data-act="fdelyes"]').click();
}

const cases = [
  ['FC-D42, FC-D45: no ID and nothing pending shows neither line; with an ID: "Friend game ID: xxxxxxxx" and Delete my friend game data; the test toggle row stays', async (vp, fb) => {
    const A = await player(vp, fb, { who: 'A' });
    await openSet(A);
    let s = await fset(A);
    assert.deepEqual([s.id, s.buttons], [null, [W6.setting]], 'only the test toggle');
    await closeSet(A);
    await challenge(A, 'w');
    const uid = (await frStore(A)).uid;
    await openSet(A);
    s = await fset(A);
    assert.equal(s.id, W6.id + uid.slice(0, 8));
    assert.deepEqual(s.buttons, [W6.setting, W6.del]);
    assert.equal(s.role, 'status', 'one persistent status line');
    assert.equal(s.msg, '');
    fits(s, 'with an ID');
    await shot(A, 'settings_id');
    assert.ok(!(await A.evaluate(() => document.body.innerText)).includes('—'), 'no em dash');
    return [A];
  }],
  ['FC-D42: the lines show while the store has an ID even with the feature off (release build: no toggle, no card), with no request; the web build shows nothing', async (vp, fb) => {
    const uid = 'Zq9xY8w7V6u5T4s3R2q1P0onm';
    const A = await player(vp, fb, { who: 'A', release: true, store: { v: 1, uid, rt: 'rt-zq', test: true, games: {} } });
    await goPlay(A);
    assert.equal(await card(A), null, 'no Friend games card: the feature is off');
    await openSet(A);
    const s = await fset(A);
    assert.deepEqual([s.id, s.buttons], [W6.id + 'Zq9xY8w7', [W6.del]], 'no toggle in a release build, but deletion stays reachable');
    fits(s, 'release build');
    assert.equal(A.fb.length, 0, 'opening Settings sends nothing');
    const web = await player(vp, fb, { who: 'web', native: false });
    await openSet(web);
    assert.equal(await web.evaluate(() => { const e = document.getElementById('friendSet'); return e.hidden && e.innerHTML === ''; }), true, 'the web build: nothing');
    assert.ok(!(await web.evaluate(() => document.body.innerText)).includes('Friend game'), 'no friend words');
    assert.equal(fb.calls.length, 0);
    return [A, web];
  }],
  ['Offline at the tap changes nothing; the confirm step (focus on Keep my data); Keep my data, Esc and back change nothing', async (vp, fb) => {
    const A = await player(vp, fb, { who: 'A' });
    await challenge(A, 'b');
    const before = await frStore(A), n0 = fb.calls.length;
    await openSet(A);
    await A.context().setOffline(true);
    await A.locator('#friendSet [data-act="fdel"]').click();
    let s = await fset(A);
    assert.equal(s.msg, W6.offline);
    assert.equal(s.ask, null, 'no confirm step offline');
    assert.deepEqual(await frStore(A), before, 'nothing changed');
    await A.context().setOffline(false);
    await A.locator('#friendSet [data-act="fdel"]').click();
    s = await fset(A);
    assert.deepEqual([s.ask, s.text, s.buttons, s.focus, s.msg], [W6.ask, W6.text, [W6.setting, W6.yes, W6.keep], 'fdelno', ''], 'the confirm step, focus on Keep my data');
    fits(s, 'confirm');
    await shot(A, 'settings_confirm');
    await A.locator('#friendSet [data-act="fdelno"]').click();
    s = await fset(A);
    assert.deepEqual([s.ask, s.buttons, s.focus], [null, [W6.setting, W6.del], 'fdel'], 'Keep my data: back, focus on the button');
    await A.locator('#friendSet [data-act="fdel"]').click();
    await A.keyboard.press('Escape');
    s = await fset(A);
    assert.ok(s && s.open, 'Esc closes the confirm step, not Settings');
    assert.equal(s.ask, null); assert.equal(s.focus, 'fdel');
    await A.locator('#friendSet [data-act="fdel"]').click();
    assert.equal(await A.evaluate(() => window.__coach.backPressed()), true, 'back is used');
    s = await fset(A);
    assert.ok(s && s.open && s.ask === null, 'back closes the confirm step, not Settings');
    // offline at Delete in the confirm step: the line, nothing changes
    await A.locator('#friendSet [data-act="fdel"]').click();
    await A.context().setOffline(true);
    await A.locator('#friendSet [data-act="fdelyes"]').click();
    s = await fset(A);
    assert.deepEqual([s.msg, s.ask], [W6.offline, null]);
    await A.context().setOffline(false);
    assert.deepEqual(await frStore(A), before, 'nothing changed');
    assert.equal(fb.calls.length, n0, 'no request at all');
    await A.keyboard.press('Escape');
    assert.equal((await fset(A)), null, 'Esc without a confirm step closes Settings');
    return [A];
  }],
  ['Scenario 10, FC-D17, FC-D22, FC-D44: Delete ends open games for the friends (a win, or on time past the deadline), keeps history, names and records; unregister is called and not awaited; no other op with the old ID', async (vp, fb) => {
    const D = await player(vp, fb, Object.assign({ who: 'D' }, PUSH)), A = await player(vp, fb, { who: 'A' }), C = await player(vp, fb, { who: 'C' });
    // g0: finished earlier (A resigns): in D's history as "vs Priya (friend)", record W 1
    const g0 = await startGame(A, D, 'w', 'Priya');
    await fb.ops.handle({ uid: fb.store.get('games', g0).w }, { op: 'resign', g: g0 });
    await refresh(D);
    await D.waitForFunction((g) => window.__coach.getProf().games.some((x) => x.id === 'f-' + g), g0, { timeout: 15000 });
    // g1: active, A (White) to move. g2: active, D (White) moved, C to move and past the deadline (FC-D22). g3: D's open invite.
    const g1 = await startGame(A, D, 'w', null);
    const g2 = await startGame(D, C, 'w', null);
    await serverMoves(fb, g2, ['e4']);
    const d2 = fb.store.get('games', g2); fb.store.put('games', g2, Object.assign({}, d2, { dl: Date.now() + fb.off - 60000 }));
    await challenge(D, 'r');
    await refresh(D); await D.waitForTimeout(400);
    const uidD = (await frStore(D)).uid, profBefore = await D.evaluate(() => window.__coach.getProf().games.map((g) => g.id));
    const stBefore = await frStore(D), opp = stBefore.games[g1].opp;
    assert.deepEqual([stBefore.friends[opp].n, stBefore.friends[opp].res], ['Priya', { [g0]: 'w' }]);
    assert.equal(Object.values(stBefore.games).filter((g) => g.st !== 'over').length, 3, 'three open games');
    const i0 = fb.calls.length;
    await openSet(D);
    await deleteAll(D);
    await waitMsg(D, W6.done);
    const s = await fset(D);
    assert.deepEqual([s.id, s.buttons, s.ask], [null, [W6.setting], null], 'after: neither line, the toggle stays');
    assert.equal(await D.evaluate(() => document.getElementById('settingsSheet').contains(document.activeElement)), true, 'focus stays in Settings');
    fits(s, 'done');
    await shot(D, 'settings_done');
    assert.equal(await D.evaluate(() => window.__unreg), 1, 'unregister was called once, and the delete did not wait for it');
    assert.deepEqual(afterTap(sentFrom(fb, 'D', i0), uidD), [['refresh', uidD], ['deleteMe', uidD]], 'a last sync, then only the token refresh and deleteMe');
    assert.ok(!(await D.evaluate(() => window.__coach.getProf().games.map((g) => g.id))).includes('f-' + g1), 'FC-D47: a game the delete forfeits is not in the history');
    const st = await frStore(D);
    assert.deepEqual([st.uid, st.games, st.del, st.tok, st.ask, st.since], [null, {}, [], null, false, 0]);
    assert.equal(JSON.parse(await D.evaluate((k) => localStorage.getItem(k), H.FKEY)).rt, null, 'the refresh token is gone once deleteMe answered ok');
    assert.deepEqual([st.friends[opp].n, st.friends[opp].res], ['Priya', { [g0]: 'w' }], 'FC-D44: the nickname and the record stay');
    assert.deepEqual(await D.evaluate(() => window.__coach.getProf().games.map((g) => g.id)), profBefore, 'the history is untouched');
    assert.equal(fb.store.get('users', uidD).gone, true, 'the server holds only a tombstone');
    // the friends' phones
    await closeSet(D);
    await goPlay(D);
    assert.deepEqual((await card(D)).rows, [], 'no friend rows on Play');
    assert.match(await recentText(D, vp), /vs Priya \(friend\)/, 'history rows still say vs Priya (friend)');
    await refresh(A);
    await A.waitForFunction((g) => { const s = window.__coach.fr(); return s.games[g] && s.games[g].st === 'over'; }, g1, { timeout: 15000 });
    const a1 = (await frStore(A)).games[g1];
    assert.deepEqual(a1.res, { r: 'w', why: 'abandoned' });
    assert.deepEqual(await A.evaluate((g) => window.Friends.endCopy(window.__coach.fr().games[g]), g1), { title: 'You win!', text: 'Your friend left the game.' });
    await A.waitForFunction((g) => window.__coach.getProf().games.some((x) => x.id === 'f-' + g && x.r === 'W'), g1, { timeout: 15000 });
    await refresh(C);
    await C.waitForFunction((g) => { const s = window.__coach.fr(); return s.games[g] && s.games[g].st === 'over'; }, g2, { timeout: 15000 });
    assert.deepEqual((await frStore(C)).games[g2].res, { r: 'w', why: 'time' }, 'FC-D22: past its deadline it ends on time: C (to move) loses');
    assert.equal((await C.evaluate((g) => window.Friends.endCopy(window.__coach.fr().games[g]), g2)).title, 'Out of time');
    // nothing more from D with the old ID: resume, the 60 s tick, Play, Settings again
    const i1 = fb.calls.length;
    await refresh(D); await D.evaluate(() => window.__coach.frTick()); await goPlay(D); await openSet(D); await D.waitForTimeout(600);
    assert.deepEqual(sentFrom(fb, 'D', i1), [], 'no request at all');
    assert.equal((await fset(D)).msg, '', 'the done line does not come back');
    return [D, A, C];
  }],
  ['After a delete a Challenge signs up a new ID and registers push for it (allowed before: no new dialog, fix 4)', async (vp, fb) => {
    const D = await player(vp, fb, Object.assign({ who: 'D' }, PUSH));
    await challenge(D, 'w');
    await D.waitForTimeout(400);
    const old = (await frStore(D)).uid;
    await openSet(D); await deleteAll(D); await waitMsg(D, W6.done); await closeSet(D);
    const asks = (await D.evaluate(() => window.__fc.push.calls)).filter((c) => c.startsWith('requestPermissions')).length;
    const i0 = fb.calls.length;
    await challenge(D, 'b');
    for (let i = 0; i < 40 && !sentFrom(fb, 'D', i0).some((x) => x[0] === 'hello'); i++) await D.waitForTimeout(100);
    const st = await frStore(D);
    assert.ok(st.uid && st.uid !== old, 'a new ID');
    const sent = sentFrom(fb, 'D', i0);
    assert.deepEqual(sent.map((x) => x[0]), ['signUp', 'invite', 'hello']);
    assert.ok(sent.slice(1).every((x) => x[1] === st.uid), 'all with the new ID');
    const pc = await D.evaluate(() => window.__fc.push.calls);
    assert.equal(pc.filter((c) => c.startsWith('requestPermissions')).length, asks, 'no new system dialog: the permission was already given');
    assert.ok(pc.filter((c) => c === 'register').length >= 2, 'registered again for the new ID');
    await openSet(D);
    assert.equal((await fset(D)).id, W6.id + st.uid.slice(0, 8));
    return [D];
  }],
  ['Busy: the button is disabled with aria-busy and a spinner, the line says "One moment.", and a second tap sends nothing', async (vp, fb) => {
    const A = await player(vp, fb, { who: 'A' });
    await challenge(A, 'w');
    fb.after.deleteMe = 1500;
    await openSet(A); await deleteAll(A);
    await A.waitForFunction(() => { const b = document.querySelector('#friendSet [data-act="fdel"]'); return b && b.disabled; });
    const s = await fset(A);
    assert.deepEqual([s.buttons, s.spin, s.msg], [[W6.setting, W6.del + ' (off) (busy)'], true, W6.busy]);
    fits(s, 'busy');
    await A.evaluate(() => { const b = document.querySelector('#friendSet [data-act="fdel"]'); b.disabled = false; b.click(); b.click(); });
    await waitMsg(A, W6.done);
    assert.equal(sentFrom(fb, 'A', 0).filter((x) => x[0] === 'deleteMe').length, 1, 'one deleteMe');
    assert.equal(await A.evaluate(() => !!document.querySelector('#friendSet [data-act="fdelyes"]')), false, 'no confirm step came back');
    return [A];
  }],
  ['A network failure mid-delete keeps the marker (local data gone at once); opening Settings again finishes it; only deleteMe is ever sent with the old ID', async (vp, fb) => {
    const A = await player(vp, fb, { who: 'A' });
    await challenge(A, 'w');
    const uid = (await frStore(A)).uid, i0 = fb.calls.length;
    await openSet(A);
    fb.down = true;
    await deleteAll(A);
    await waitMsg(A, W6.offline, 20000);
    let st = await frStore(A), s = await fset(A);
    assert.deepEqual([st.uid, st.games, st.del.map((d) => d.uid)], [null, {}, [uid]], 'the ID and games left the phone; the delete waits');
    assert.deepEqual([s.id, s.buttons], [W6.id + uid.slice(0, 8), [W6.setting, W6.del]], 'its ID still shows (data is still on the server), and the button to try again');
    assert.equal(s.focus, 'fdel', 'focus back on the button');
    assert.notEqual(fb.store.get('users', uid) && fb.store.get('users', uid).gone, true, 'the server has not deleted yet');
    fb.down = false;
    await closeSet(A);
    await goPlay(A);
    assert.deepEqual((await card(A)).rows, [], 'no rows meanwhile');
    await openSet(A);
    await waitMsg(A, W6.done);
    st = await frStore(A);
    assert.deepEqual(st.del, []);
    assert.equal(fb.store.get('users', uid).gone, true);
    assert.ok(sentFrom(fb, 'A', i0).every((x) => (x[0] === 'sync' || x[0] === 'refresh' || x[0] === 'deleteMe') && x[1] === uid), 'only a last sync, refresh and deleteMe: ' + JSON.stringify(sentFrom(fb, 'A', i0)));
    assert.deepEqual((await fset(A)).buttons, [W6.setting]);
    return [A];
  }],
  ['An unfinished delete survives a restart: the next start finishes it with no other op; a refresh refused because the Auth user is gone counts as done; a server failure says so', async (vp, fb) => {
    const A = await player(vp, fb, Object.assign({ who: 'A' }, PUSH));
    await challenge(A, 'w');
    await A.waitForTimeout(300);
    const uid = (await frStore(A)).uid;
    await openSet(A);
    fb.down = true;
    await deleteAll(A);
    await waitMsg(A, W6.offline, 20000);
    fb.down = false;
    const i0 = fb.calls.length;
    await A.reload(); await A.waitForFunction(() => window.__coach && window.Placement);
    await A.waitForFunction(() => window.__coach.fr().del.length === 0, null, { timeout: 15000 });
    await A.waitForTimeout(500);
    assert.deepEqual(sentFrom(fb, 'A', i0), [['refresh', uid], ['deleteMe', uid]], 'at start: only the delete');
    assert.equal(fb.store.get('users', uid).gone, true);
    assert.equal(await A.evaluate(() => window.__fc.push.calls.filter((c) => !c.startsWith('addListener')).length), 0, 'no push work at start for the deleted ID');
    // B: the server finished it (or daily did) and the Auth user is gone: the refresh is refused, which counts as done
    const B = await player(vp, fb, { who: 'B' });
    await challenge(B, 'w');
    const ub = (await frStore(B)).uid;
    await openSet(B);
    fb.down = true; await deleteAll(B); await waitMsg(B, W6.offline, 20000); fb.down = false;
    await fb.ops.handle({ uid: ub }, { op: 'deleteMe' });
    for (const [rt, u] of [...fb.refresh]) if (u === ub) fb.refresh.delete(rt);
    const i1 = fb.calls.length;
    await closeSet(B); await openSet(B);
    await waitMsg(B, W6.done);
    assert.deepEqual(sentFrom(fb, 'B', i1), [['refresh', '?']], 'the refused refresh, no deleteMe');
    assert.deepEqual((await frStore(B)).del, []);
    // E: a server failure keeps the marker and says the approved line
    const E = await player(vp, fb, { who: 'E' });
    await challenge(E, 'w');
    fb.err.deleteMe = true;
    await openSet(E); await deleteAll(E);
    await waitMsg(E, W6.error);
    assert.equal((await frStore(E)).del.length, 1);
    assert.deepEqual((await fset(E)).buttons, [W6.setting, W6.del]);
    fb.err.deleteMe = 0;
    await E.locator('#friendSet [data-act="fdel"]').click();
    await waitMsg(E, W6.done);
    assert.equal(await E.evaluate(() => !!document.querySelector('#friendSet [data-act="fdelyes"]')), false, 'a delete already confirmed is retried without asking again');
    assert.deepEqual((await frStore(E)).del, []);
    return [A, B, E];
  }],
  // ---------- fix round 1 ----------
  ['Fix 2: a finished game not yet recorded (cloud pull still pending) goes into the history and the record before the delete clears the store', async (vp, fb) => {
    const D = await player(vp, fb, { who: 'D', extra: [[fakeCloud, null]] }), A = await player(vp, fb, { who: 'A' });
    const gid = await startGame(D, A, 'w', null);
    await refresh(D);
    await fb.ops.handle({ uid: fb.store.get('games', gid).b }, { op: 'resign', g: gid });
    await refresh(D);
    await D.waitForFunction((g) => { const s = window.__coach.fr(); return s.games[g] && s.games[g].st === 'over'; }, gid, { timeout: 15000 });
    await D.waitForTimeout(300);
    assert.equal(await D.evaluate(() => window.__coach.getProf().games.length), 0, 'not recorded yet: the cloud pull is pending');
    const opp = (await frStore(D)).games[gid].opp;
    await openSet(D); await deleteAll(D); await waitMsg(D, W6.done);
    const pg = await D.evaluate(() => window.__coach.getProf().games.map((g) => g.id + ':' + g.r));
    assert.deepEqual(pg, ['f-' + gid + ':W'], 'in the history');
    assert.deepEqual((await frStore(D)).friends[opp].res, { [gid]: 'w' }, 'and in the record');
    return [D, A];
  }],
  ['Fix 3, FC-D47: a game the friend ended while this phone had not synced reaches the history; a game the delete forfeits does not', async (vp, fb) => {
    const D = await player(vp, fb, { who: 'D' }), A = await player(vp, fb, { who: 'A' });
    const g1 = await startGame(D, A, 'w', null), g2 = await startGame(D, A, 'b', null);
    await refresh(D); await D.waitForTimeout(300);
    await fb.ops.handle({ uid: fb.store.get('games', g1).b }, { op: 'resign', g: g1 }); // the friend resigns; D has not synced since
    assert.equal((await frStore(D)).games[g1].st, 'active');
    await openSet(D); await deleteAll(D); await waitMsg(D, W6.done);
    const pg = await D.evaluate(() => window.__coach.getProf().games.map((g) => g.id + ':' + g.r));
    assert.deepEqual(pg, ['f-' + g1 + ':W'], 'the win is in the history; the forfeited open game is not');
    const rec = Object.values((await frStore(D)).friends).map((f) => f.res);
    assert.deepEqual(rec, [{ [g1]: 'w' }], 'the record has the real result only');
    assert.ok(!rec.some((r) => r[g2]), 'nothing for the forfeited game');
    return [D, A];
  }],
  ['Fix 4: a player who said Don’t allow is not asked again after a delete (FC-D41)', async (vp, fb) => {
    const D = await player(vp, fb, { who: 'D', push: { perm: 'prompt', answer: 'denied' }, extra: [[hangUnregister, null]] });
    await challenge(D, 'w');
    await D.waitForFunction(() => window.__fc.push.calls.some((c) => c.startsWith('requestPermissions')));
    await openSet(D); await deleteAll(D); await waitMsg(D, W6.done); await closeSet(D);
    await challenge(D, 'b');
    await D.waitForTimeout(800);
    const pc = await D.evaluate(() => window.__fc.push.calls);
    assert.equal(pc.filter((c) => c.startsWith('requestPermissions')).length, 1, 'no second system dialog');
    assert.equal(pc.filter((c) => c === 'register').length, 0, 'and no register');
    return [D];
  }],
  ['Fix 5: a phone that was never asked for push gets no unregister call', async (vp, fb) => {
    const uid = 'neverAsked0123456789', rt = 'rt-never-asked';
    fb.refresh.set(rt, uid);
    const D = await player(vp, fb, { who: 'D', store: { v: 1, test: true, uid, rt, ask: false, games: {} }, push: { perm: 'prompt' }, extra: [[hangUnregister, null]] });
    await openSet(D); await deleteAll(D); await waitMsg(D, W6.done);
    assert.equal(await D.evaluate(() => window.__unreg || 0), 0, 'no unregister');
    assert.deepEqual(await D.evaluate(() => window.__fc.push.calls), [], 'no push plugin call at all');
    return [D];
  }],
  ['Fix 6: a challenge link parked during the level check is dropped by the delete (no peek, no new ID)', async (vp, fb) => {
    const C = await player(vp, fb, { who: 'C' }), D = await player(vp, fb, { who: 'D' });
    const code = await challenge(C, 'w');
    await challenge(D, 'w');
    await D.evaluate(() => window.__coach.openPlacement(true));
    await D.waitForFunction(() => window.Placement.isOpen());
    await D.evaluate((u) => window.__fc.open(u), linkOf(code));
    await D.evaluate(() => window.__coach.openSettings());
    await D.evaluate(() => document.querySelector('#friendSet [data-act="fdel"]').click());
    await D.evaluate(() => document.querySelector('#friendSet [data-act="fdelyes"]').click());
    await waitMsg(D, W6.done);
    const i0 = fb.calls.length;
    await D.keyboard.press('Escape');
    await D.keyboard.press('Escape');
    await D.waitForFunction(() => !window.Placement.isOpen());
    await goPlay(D); await D.waitForTimeout(1000);
    assert.deepEqual(sentFrom(fb, 'D', i0), [], 'no peek and no sign-up without a fresh tap');
    assert.equal((await frStore(D)).uid, null);
    return [C, D];
  }],
  ['Fix 7: while an older delete has not finished, Settings shows its ID too, then the ID in use, one line each', async (vp, fb) => {
    const D = await player(vp, fb, { who: 'D' });
    await challenge(D, 'w');
    const old = (await frStore(D)).uid;
    fb.err.deleteMe = true;
    await openSet(D); await deleteAll(D); await waitMsg(D, W6.error); await closeSet(D);
    await challenge(D, 'b');
    const now = (await frStore(D)).uid;
    await openSet(D); await waitMsg(D, W6.error);
    const s = await fset(D);
    assert.deepEqual(s.ids, [W6.id + old.slice(0, 8), W6.id + now.slice(0, 8)]);
    fits(s, 'two ID lines');
    fb.err.deleteMe = 0;
    return [D];
  }],
  ['Fix 8: the confirm steps’ focused buttons are described by their question (Delete and Resign)', async (vp, fb) => {
    const D = await player(vp, fb, { who: 'D' }), A = await player(vp, fb, { who: 'A' });
    const gid = await startGame(D, A, 'w', null);
    await openSet(D);
    await D.locator('#friendSet [data-act="fdel"]').click();
    const s = await fset(D);
    assert.equal(s.focus, 'fdelno');
    assert.ok((s.keepDesc || '').split(' ').includes('fsAsk'), 'Keep my data is described by the question: ' + s.keepDesc);
    await D.keyboard.press('Escape'); await closeSet(D);
    await refresh(D);
    await goPlay(D);
    await D.locator('#friendCard [data-act="fopen"][data-g="' + gid + '"]').click();
    await D.waitForFunction(() => window.__coach.st.mode === 'friend');
    await D.locator('#friendBar [data-act="fresign"]').click();
    const r = await D.evaluate(() => { const a = document.activeElement; return [a && a.dataset.act, a && a.getAttribute('aria-describedby')]; });
    assert.equal(r[0], 'fresignno');
    assert.ok((r[1] || '').split(' ').includes('fbAsk'), 'Keep playing is described by "Resign this game?": ' + r[1]);
    return [D, A];
  }],
  // ---------- fix round 2 ----------
  ['Round 2, fix 1: between the tap and the commit (the last sync running) the old ID does nothing else: no Challenge, link, Accept, move, resume or tick op', async (vp, fb) => {
    const C = await player(vp, fb, { who: 'C' }), D = await player(vp, fb, { who: 'D' }), A = await player(vp, fb, { who: 'A' });
    const gid = await startGame(D, A, 'w', null); // D is White, to move
    const code = await challenge(C, 'w');
    await refresh(D);
    await goPlay(D);
    await D.locator('#friendCard [data-act="fopen"][data-g="' + gid + '"]').click();
    await D.waitForFunction(() => window.__coach.st.mode === 'friend');
    const uid = (await frStore(D)).uid, games0 = Object.keys(fb.store.dump().games).length;
    await openSet(D);
    fb.after.sync = 3000;
    const i0 = fb.calls.length;
    await deleteAll(D);
    await D.waitForFunction(() => { const b = document.querySelector('#friendSet [data-act="fdel"]'); return b && b.disabled; });
    // the window: try everything that would send with the old ID
    await D.evaluate(() => { const q = (s) => document.querySelector(s); q('#grid .sq[data-sq="e2"]').click(); q('#grid .sq[data-sq="e4"]').click(); });
    await D.evaluate(() => { window.__fc.resume(); window.__coach.frTick(); window.dispatchEvent(new Event('online')); });
    await D.evaluate((u) => window.__fc.open(u), linkOf(code));
    await D.waitForTimeout(300);
    await D.evaluate(() => { const a = document.querySelector('#friendSheet [data-act="faccept"]'); if (a) a.click(); });
    await D.evaluate(() => { const b = document.querySelector('[data-act="fchallenge"]'); if (b) b.click(); });
    await D.waitForTimeout(200);
    await D.evaluate(() => { const b = document.querySelector('#friendSheet [data-act="fsend"]'); if (b) b.click(); });
    fb.after.sync = 0;
    await waitMsg(D, W6.done, 20000);
    await D.waitForTimeout(600);
    const sent = sentFrom(fb, 'D', i0);
    assert.ok(!sent.some((x) => ['invite', 'peek', 'accept', 'move', 'hello', 'signUp'].includes(x[0])), 'nothing but the last sync and the delete: ' + JSON.stringify(sent));
    assert.equal(sent.filter((x) => x[0] === 'sync').length, 1, 'one last sync');
    assert.deepEqual(afterTap(sent, uid), [['refresh', uid], ['deleteMe', uid]]);
    assert.equal(Object.keys(fb.store.dump().games).length, games0, 'no game or invite created');
    assert.deepEqual(fb.store.get('games', gid).moves, [], 'no move reached the server');
    assert.equal((await frStore(D)).uid, null, 'no new ID either: the parked link was dropped');
    return [C, D, A];
  }],
  ['Round 2, fix 2: a restart during the window does not forget the confirmed delete: the next start commits it and deletes, with no other op', async (vp, fb) => {
    const D = await player(vp, fb, Object.assign({ who: 'D' }, PUSH)), A = await player(vp, fb, { who: 'A' });
    const gid = await startGame(D, A, 'w', null);
    await refresh(D); await D.waitForTimeout(300);
    const uid = (await frStore(D)).uid;
    await openSet(D);
    // the app is killed while the last sync is out: that fetch never settles, and the page goes before the 10 s timer, so nothing
    // in it can commit (a plain reload would abort the fetch and let its failure run the commit first)
    await D.evaluate(() => { const f = window.fetch; window.fetch = (u, i) => (i && typeof i.body === 'string' && i.body.includes('"op":"sync"') ? new Promise(() => {}) : f(u, i)); });
    await deleteAll(D);
    await D.waitForTimeout(600);
    const i1 = fb.calls.length;
    await D.reload(); await D.waitForFunction(() => window.__coach && window.Placement);
    await D.waitForFunction(() => { const s = window.__coach.fr(); return s.uid === null && s.del.length === 0; }, null, { timeout: 15000 });
    await goPlay(D); await D.waitForTimeout(800);
    assert.deepEqual(sentFrom(fb, 'D', i1), [['refresh', uid], ['deleteMe', uid]], 'at start: only the delete');
    assert.equal(fb.store.get('users', uid).gone, true);
    assert.deepEqual(fb.store.get('games', gid).res, { r: 'b', why: 'abandoned' }, 'the friend wins');
    assert.equal(await D.evaluate(() => window.__fc.push.calls.filter((c) => !c.startsWith('addListener')).length), 1, 'only the unregister at start, no register');
    return [D, A];
  }],
  ['Round 2, fix 3: a failure inside the commit clears the busy state, says the approved line, and the button works again', async (vp, fb) => {
    const D = await player(vp, fb, { who: 'D' });
    await challenge(D, 'w');
    await D.evaluate(() => { window.__sd = window.Friends.startDelete; window.Friends.startDelete = () => { throw new Error('forced'); }; });
    await openSet(D); await deleteAll(D);
    await waitMsg(D, W6.error);
    let s = await fset(D);
    assert.deepEqual(s.buttons, [W6.setting, W6.del], 'the button is back, not busy');
    await D.evaluate(() => { window.Friends.startDelete = window.__sd; });
    await D.locator('#friendSet [data-act="fdel"]').click();
    await D.locator('#friendSet [data-act="fdelyes"]').click();
    await waitMsg(D, W6.done);
    assert.equal((await frStore(D)).uid, null);
    return [D];
  }],
  // ---------- fix round 3 ----------
  ['Round 3, fix 2: during the window a move on the board or a Challenge tap shows "One moment." where its status shows', async (vp, fb) => {
    const D = await player(vp, fb, { who: 'D' }), A = await player(vp, fb, { who: 'A' });
    const gid = await startGame(D, A, 'w', null);
    await refresh(D);
    await goPlay(D);
    await D.locator('#friendCard [data-act="fopen"][data-g="' + gid + '"]').click();
    await D.waitForFunction(() => window.__coach.st.mode === 'friend');
    await openSet(D);
    fb.after.sync = 3000;
    await deleteAll(D);
    await D.waitForFunction(() => { const b = document.querySelector('#friendSet [data-act="fdel"]'); return b && b.disabled; });
    await D.evaluate(() => { const q = (s) => document.querySelector(s); q('#grid .sq[data-sq="e2"]').click(); q('#grid .sq[data-sq="e4"]').click(); });
    assert.equal(await D.evaluate(() => document.getElementById('fbMsg').textContent), W6.busy, 'the board says One moment.');
    await D.evaluate(() => { const b = document.querySelector('[data-act="fchallenge"]'); if (b) b.click(); });
    assert.equal(await D.evaluate(() => document.getElementById('friendStatus').textContent), W6.busy, 'the card says One moment.');
    assert.equal(await D.evaluate(() => !document.getElementById('friendSheet').hidden), false, 'no Challenge sheet');
    fb.after.sync = 0;
    await waitMsg(D, W6.done, 20000);
    assert.notEqual(await D.evaluate(() => document.getElementById('friendStatus').textContent), W6.busy, 'the line goes after the commit');
    return [D, A];
  }]
];

if (require.main === module) H.run(cases);
