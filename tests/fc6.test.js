// Unit tests for slice FC6a of friend challenges: Delete my friend game data and the Friend game ID line (docs/specs/
// friend-challenges.product.md FC-D16, FC-D17, FC-D42 to FC-D45, scenario 10, criterion 9; tech spec section 9 "Settings"
// and section 4 note (b)). The pure parts in www/js/friends.js (the wording, the ID line, the store's unfinished delete, what
// a delete clears and keeps) and the client in www/js/fclient.js (deleteMe with the old ID's refresh token, retries, and no
// other op with that ID afterwards). fetch is a fake: nothing reaches any network.
// Run: node --test tests/fc6.test.js   (after sh scripts/build.sh)
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../www/js/friends.js');
const FC = require('../www/js/fclient.js');

const T = Date.UTC(2026, 10, 28, 6, 0, 0);
const GID = 'AbCdEfGhIjKlMnOpQrSt', GID2 = 'ZyXwVuTsRqPoNmLkJiHg';
const OPP = '0123456789ab';
const UID = '1a2b3c4d5e6f7g8h9i0jKLMNOPQR';
const CFG = { projectId: 'demo-test', apiKey: 'test-key', authBase: 'https://auth.fc.test', tokenBase: 'https://token.fc.test', fnBase: 'https://fn.fc.test' };
const fnUrl = 'https://fn.fc.test/friend';
const gview = (o) => Object.assign({ id: GID, me: 'w', opp: OPP, st: 'active', moves: ['e4'], dl: T + 86400000, draw: null, res: null, v: 3, t: T, exp: null, code: null }, o);

function fakeNet(handlers) {
  const calls = [];
  const fetch = async (url, init) => {
    const c = { url, headers: (init && init.headers) || {}, body: init && init.body };
    calls.push(c);
    for (const [prefix, h] of handlers) {
      if (url.startsWith(prefix)) {
        const r = await h(c);
        if (r instanceof Error) throw r;
        return { status: r.status, json: async () => r.body };
      }
    }
    throw new TypeError('Failed to fetch');
  };
  return { fetch, calls };
}
function memStorage(raw) { const m = { raw: raw === undefined ? null : raw }; return { get: () => m.raw, set: (v) => { m.raw = v; }, m }; }
const full = () => Object.assign(F.blank(), {
  uid: UID, rt: 'rt-old', tok: 'fcm:tok_1', ask: true, since: T - 5000, skew: 1200, test: true, col: 'b',
  launch: { url: 'https://hnchennai.github.io/c/?c=7K3M9QH2XA', t: T - 1000 }, links: ['7K3M9QH2XA'],
  friends: { [OPP]: { n: 'Priya', t: T - 9000, res: { [GID2]: 'w' } } },
  games: { [GID]: F.read({ games: { [GID]: Object.assign(gview(), { pend: { ply: 1, from: 'e7', to: 'e5', t: T } }) } }).games[GID] }
});
const client = (net, st, clock) => FC.make({ config: CFG, fetch: net.fetch, storage: st, now: () => (clock ? clock.t : T), timeoutMs: 300 });
const refreshOk = (uid) => async () => ({ status: 200, body: { id_token: 'id-' + uid, refresh_token: 'rt-' + uid + '-2', expires_in: '3600', user_id: uid } });
const opsOf = (net) => net.calls.map((c) => (c.url === fnUrl ? JSON.parse(c.body).data.op : c.url.split('?')[0]));

test('FC-D45: the approved wording, letter for letter, with no em dashes', () => {
  const C = F.COPY;
  assert.equal(C.delBtn, 'Delete my friend game data');
  assert.equal(C.idLine, 'Friend game ID: ');
  assert.equal(C.delAsk, 'Delete your friend game data?');
  assert.equal(C.delText, 'Your open friend games end, and your friends win them. Your game history stays on this phone.');
  assert.equal(C.delYes, 'Delete');
  assert.equal(C.delKeep, 'Keep my data');
  assert.equal(C.delDone, 'Your friend game data is deleted.');
  assert.equal(C.busy, 'One moment.');
  assert.equal(C.offline, 'Friend games need the internet. Try again when you are online.');
  assert.equal(C.error, 'Something went wrong. Please try again.');
  Object.keys(C).forEach((k) => { if (typeof C[k] === 'string') assert.ok(!/—/.test(C[k]), k); });
});

test('The Friend game ID line: the first 8 characters of the uid; none with no ID and nothing pending', () => {
  assert.deepEqual(F.idLines(Object.assign(F.blank(), { uid: UID, rt: 'r' })), ['Friend game ID: 1a2b3c4d']);
  assert.deepEqual(F.idLines(F.blank()), []);
  assert.equal(F.hasData(F.blank()), false);
  assert.equal(F.hasData(Object.assign(F.blank(), { uid: UID, rt: 'r' })), true);
  // an unfinished delete still holds data on the server: its ID shows (for an email request) and the button stays
  const s = full(); F.startDelete(s, T);
  assert.deepEqual(F.idLines(s), ['Friend game ID: 1a2b3c4d']);
  assert.equal(F.hasData(s), true);
  assert.equal(F.delPending(s), true);
});

test('FC-D44: a delete clears the ID and everything bound to it, keeps the nicknames, records, colour and test toggle, and marks the delete', () => {
  const s = full();
  assert.equal(F.startDelete(s, T), true);
  assert.equal(s.uid, null);
  assert.equal(s.rt, null, 'the old refresh token is no longer the store’s: no other op can use it');
  assert.deepEqual(s.games, {}, 'open games and the waiting move go');
  assert.equal(s.since, 0); assert.equal(s.tok, null); assert.equal(s.ask, false, 'a later Challenge asks for push again (new ID)');
  assert.deepEqual(s.links, []); assert.equal(s.launch, null);
  assert.deepEqual(s.friends, { [OPP]: { n: 'Priya', t: T - 9000, res: { [GID2]: 'w' } } }, 'nicknames and records stay');
  assert.equal(s.col, 'b'); assert.equal(s.test, true);
  assert.equal(s.rechk, true, 'fix 4: asked before, so the next ask checks the permission first');
  assert.deepEqual(s.del, [{ uid: UID, rt: 'rt-old', t: T }], 'the unfinished delete keeps the old refresh token until deleteMe answers ok');
  assert.equal(F.startDelete(F.blank(), T), false, 'no ID: nothing to delete');
});

test('The unfinished delete survives a restart: read keeps good entries, drops broken ones; safeCopy never shows a refresh token', () => {
  const s = full(); F.startDelete(s, T);
  const back = F.read(JSON.stringify(s));
  assert.deepEqual(back.del, [{ uid: UID, rt: 'rt-old', t: T }]);
  assert.deepEqual(F.read(JSON.stringify({ v: 1, del: [{ uid: 'u', rt: 'r', t: 1 }, { uid: '', rt: 'r', t: 1 }, { uid: 'u' }, 'x', null, { uid: 'u2', rt: 'r2', t: 'no' }] })).del,
    [{ uid: 'u', rt: 'r', t: 1 }, { uid: 'u2', rt: 'r2', t: 0 }]);
  assert.deepEqual(F.read(JSON.stringify({ v: 1, del: 'x' })).del, []);
  assert.deepEqual(F.blank().del, []);
  const c = F.safeCopy(back);
  assert.ok(!JSON.stringify(c).includes('rt-old'), 'no refresh token in the copy');
  assert.deepEqual(c.del, [{ uid: UID, t: T }]);
});

test('deleteMe: the old ID’s refresh token gets a fresh ID token, then op deleteMe; ok drops the token and the marker', async () => {
  const st = memStorage(JSON.stringify(full()));
  const net = fakeNet([['https://token.fc.test/v1/token', refreshOk(UID)], [fnUrl, async () => ({ status: 200, body: { result: { now: T } } })]]);
  const c = client(net, st);
  assert.equal(c.startDelete(), true);
  assert.equal(c.signedIn(), false, 'no other op with that ID: the client is signed out at once');
  assert.equal(c.delPending(), true);
  assert.equal(F.read(st.m.raw).del.length, 1, 'saved before any request');
  assert.equal(net.calls.length, 0);
  assert.equal(await c.finishDelete(), true);
  assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token', 'deleteMe']);
  assert.equal(net.calls[0].body, 'grant_type=refresh_token&refresh_token=rt-old');
  assert.equal(net.calls[1].headers.Authorization, 'Bearer id-' + UID);
  assert.deepEqual(JSON.parse(net.calls[1].body), { data: { op: 'deleteMe' } });
  const saved = F.read(st.m.raw);
  assert.deepEqual(saved.del, []); assert.equal(saved.rt, null); assert.equal(saved.uid, null);
  assert.equal(saved.friends[OPP].n, 'Priya');
  assert.equal(c.delPending(), false);
});

test('Network failures keep the marker (a retry is harmless); other failures keep it too; a dead refresh token counts as done', async () => {
  const st = memStorage(JSON.stringify(full()));
  let down = true;
  const net = fakeNet([['https://token.fc.test/v1/token', async () => (down ? new TypeError('Failed to fetch') : refreshOk(UID)())], [fnUrl, async () => ({ status: 200, body: { result: { now: T } } })]]);
  const c = client(net, st); c.startDelete();
  await assert.rejects(c.finishDelete(), (e) => e.code === 'offline');
  assert.equal(F.read(st.m.raw).del.length, 1);
  // deleteMe ran on the server, its answer was lost: the retry on the tombstone answers ok
  down = false;
  let n = 0;
  const net2 = fakeNet([['https://token.fc.test/v1/token', refreshOk(UID)], [fnUrl, async () => (++n === 1 ? new TypeError('reset') : { status: 200, body: { result: { now: T } } })]]);
  const c2 = client(net2, st);
  assert.equal(c2.delPending(), true, 'after a restart');
  await assert.rejects(c2.finishDelete(), (e) => e.code === 'offline');
  assert.equal(await c2.finishDelete(), true);
  assert.deepEqual(F.read(st.m.raw).del, []);
  // a server failure
  const st3 = memStorage(JSON.stringify(full()));
  const net3 = fakeNet([['https://token.fc.test/v1/token', refreshOk(UID)], [fnUrl, async () => ({ status: 500, body: { error: { status: 'INTERNAL', message: 'internal' } } })]]);
  const c3 = client(net3, st3); c3.startDelete();
  await assert.rejects(c3.finishDelete(), (e) => e.code === 'internal' || e.code === 'error');
  assert.equal(F.read(st3.m.raw).del.length, 1);
  // the Auth user is already gone (the server side is done, or daily finishes it): done, no deleteMe
  for (const msg of ['USER_NOT_FOUND', 'TOKEN_EXPIRED', 'INVALID_REFRESH_TOKEN', 'USER_DISABLED']) {
    const st4 = memStorage(JSON.stringify(full()));
    const net4 = fakeNet([['https://token.fc.test/v1/token', async () => ({ status: 400, body: { error: { code: 400, message: msg } } })]]);
    const c4 = client(net4, st4); c4.startDelete();
    assert.equal(await c4.finishDelete(), true, msg);
    assert.deepEqual(F.read(st4.m.raw).del, [], msg);
    assert.deepEqual(opsOf(net4), ['https://token.fc.test/v1/token'], msg);
  }
});

test('UNAUTHENTICATED on deleteMe: refresh once more and try again', async () => {
  let first = true;
  const net = fakeNet([['https://token.fc.test/v1/token', refreshOk(UID)], [fnUrl, async () => { if (first) { first = false; return { status: 401, body: { error: { status: 'UNAUTHENTICATED', message: 'auth' } } }; } return { status: 200, body: { result: { now: T } } }; }]]);
  const st = memStorage(JSON.stringify(full()));
  const c = client(net, st); c.startDelete();
  assert.equal(await c.finishDelete(), true);
  assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token', 'deleteMe', 'https://token.fc.test/v1/token', 'deleteMe']);
});

test('Only one deleteMe at a time: a second call while one runs shares it', async () => {
  let release;
  const held = new Promise((r) => { release = r; });
  const net = fakeNet([['https://token.fc.test/v1/token', refreshOk(UID)], [fnUrl, async () => { await held; return { status: 200, body: { result: { now: T } } }; }]]);
  const c = client(net, memStorage(JSON.stringify(full()))); c.startDelete();
  const a = c.finishDelete(), b = c.finishDelete();
  await new Promise((r) => setTimeout(r, 20));
  release();
  assert.deepEqual(await Promise.all([a, b]), [true, true]);
  assert.equal(opsOf(net).filter((x) => x === 'deleteMe').length, 1);
});

test('No op with the old ID after the tap: a sync in flight does not bring games or the ID back, and sends no next page', async () => {
  let release;
  const held = new Promise((r) => { release = r; });
  const net = fakeNet([
    ['https://token.fc.test/v1/token', refreshOk(UID)],
    [fnUrl, async (call) => {
      const d = JSON.parse(call.body).data;
      if (d.op === 'sync') { await held; return { status: 200, body: { result: { now: T, next: T - 1, more: true, games: [gview({ v: 9 })] } } }; }
      return { status: 200, body: { result: { now: T } } };
    }]
  ]);
  const st = memStorage(JSON.stringify(full()));
  const c = client(net, st);
  const p = c.sync();
  await new Promise((r) => setTimeout(r, 20));
  c.startDelete();
  release();
  await p.catch(() => null);
  await new Promise((r) => setTimeout(r, 20));
  const saved = F.read(st.m.raw);
  assert.deepEqual(saved.games, {}, 'the late answer is not applied');
  assert.equal(saved.uid, null); assert.equal(saved.rt, null);
  assert.equal(saved.since, 0, 'its next is not kept either');
  assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token', 'sync'], 'no second page');
  assert.equal(c.sync(), null, 'no sync without an ID');
  assert.equal(await c.sendTok('fcm:tok_2'), false, 'no push token with no ID');
  await assert.rejects(c.op('move', { g: GID, ply: 1, from: 'e7', to: 'e5' }, { signUp: false }).then((r) => { if (r === null) throw Object.assign(new Error('none'), { code: 'none' }); return r; }), (e) => e.code === 'none');
  assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token', 'sync'], 'nothing more was sent');
});

test('A refresh in flight when the delete starts does not put the old ID back', async () => {
  let release;
  const held = new Promise((r) => { release = r; });
  const net = fakeNet([['https://token.fc.test/v1/token', async () => { await held; return refreshOk(UID)(); }], [fnUrl, async () => ({ status: 200, body: { result: { now: T } } })]]);
  const st = memStorage(JSON.stringify(full()));
  const c = client(net, st);
  const p = c.op('hello', {}, { signUp: false });
  await new Promise((r) => setTimeout(r, 20));
  c.startDelete();
  release();
  assert.equal(await p, null, 'the op is dropped');
  const saved = F.read(st.m.raw);
  assert.equal(saved.uid, null); assert.equal(saved.rt, null);
  assert.deepEqual(saved.del, [{ uid: UID, rt: 'rt-old', t: T }]);
  assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token'], 'the hello never went');
});

test('A Challenge while a delete is still unfinished signs up a new ID; the old refresh token is used only by deleteMe', async () => {
  const net = fakeNet([
    ['https://auth.fc.test/v1/accounts:signUp', async () => ({ status: 200, body: { idToken: 'id-new', refreshToken: 'rt-new', expiresIn: '3600', localId: 'newuid12345' } })],
    ['https://token.fc.test/v1/token', refreshOk(UID)],
    [fnUrl, async () => ({ status: 200, body: { result: { now: T, code: '7K3M9QH2XA', games: [gview({ st: 'invited', moves: [], opp: null, code: '7K3M9QH2XA', exp: T + 7 * 86400000, id: GID2 })] } } })]
  ]);
  const st = memStorage(JSON.stringify(full()));
  const c = client(net, st); c.startDelete();
  await c.op('invite', { col: 'w' });
  assert.deepEqual(opsOf(net), ['https://auth.fc.test/v1/accounts:signUp', 'invite']);
  assert.equal(net.calls[1].headers.Authorization, 'Bearer id-new');
  let s = F.read(st.m.raw);
  assert.equal(s.uid, 'newuid12345'); assert.equal(s.rt, 'rt-new');
  assert.deepEqual(s.del.map((d) => d.uid), [UID], 'the old delete still waits');
  assert.deepEqual(F.idLines(s), ['Friend game ID: 1a2b3c4d', 'Friend game ID: newuid12'], 'the waiting ID, then the ID in use (fix 7)');
  assert.equal(await c.finishDelete(), true);
  assert.equal(net.calls[2].body, 'grant_type=refresh_token&refresh_token=rt-old');
  assert.equal(net.calls[3].headers.Authorization, 'Bearer id-' + UID);
  s = F.read(st.m.raw);
  assert.equal(s.uid, 'newuid12345', 'the new ID is untouched'); assert.equal(s.rt, 'rt-new');
  assert.ok(s.games[GID2], 'and its game');
});

test('Two unfinished deletes go one after the other; the placeholder config refuses before any request', async () => {
  const net = fakeNet([['https://token.fc.test/v1/token', async (c) => refreshOk(/rt-a/.test(c.body) ? 'ua' : 'ub')()], [fnUrl, async () => ({ status: 200, body: { result: { now: T } } })]]);
  const st = memStorage(JSON.stringify(Object.assign(F.blank(), { del: [{ uid: 'ua', rt: 'rt-a', t: 1 }, { uid: 'ub', rt: 'rt-b', t: 2 }] })));
  const c = client(net, st);
  assert.equal(await c.finishDelete(), true);
  assert.deepEqual(net.calls.filter((x) => x.url === fnUrl).map((x) => x.headers.Authorization), ['Bearer id-ua', 'Bearer id-ub']);
  assert.deepEqual(F.read(st.m.raw).del, []);
  const net2 = fakeNet([]);
  const c2 = FC.make({ config: Object.assign({}, CFG, { apiKey: 'PLACEHOLDER' }), fetch: net2.fetch, storage: memStorage(JSON.stringify(Object.assign(F.blank(), { del: [{ uid: 'ua', rt: 'rt-a', t: 1 }] }))), now: () => T });
  await assert.rejects(c2.finishDelete(), (e) => e.code === 'config');
  assert.equal(net2.calls.length, 0);
  assert.equal(await client(fakeNet([]), memStorage()).finishDelete(), true, 'nothing pending: done, no request');
});

// ---------- FC6a fix round 1 ----------
test('Fix 1: a refresh in flight at the Delete tap never falls through to a sign-up (Challenge, peek or accept)', async () => {
  for (const [op, data] of [['invite', { col: 'w' }], ['peek', { code: '7K3M9QH2XA' }], ['accept', { code: '7K3M9QH2XA' }]]) {
    let release;
    const held = new Promise((r) => { release = r; });
    const net = fakeNet([
      ['https://auth.fc.test/v1/accounts:signUp', async () => ({ status: 200, body: { idToken: 'id-new', refreshToken: 'rt-new', expiresIn: '3600', localId: 'newuid12345' } })],
      ['https://token.fc.test/v1/token', async () => { await held; return refreshOk(UID)(); }],
      [fnUrl, async () => ({ status: 200, body: { result: { now: T, games: [] } } })]
    ]);
    const st = memStorage(JSON.stringify(full()));
    const c = client(net, st);
    const p = c.op(op, data);
    await new Promise((r) => setTimeout(r, 20));
    c.startDelete();
    release();
    assert.equal(await p, null, op + ': dropped');
    assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token'], op + ': no sign-up, no op');
    const s = F.read(st.m.raw);
    assert.equal(s.uid, null, op); assert.equal(s.rt, null, op);
  }
});

test('Fix 1: after the tap, an old auth that answers late cannot let two Challenges sign up twice', async () => {
  let releaseOld, releaseNew;
  const heldOld = new Promise((r) => { releaseOld = r; }), heldNew = new Promise((r) => { releaseNew = r; });
  let n = 0;
  const net = fakeNet([
    ['https://auth.fc.test/v1/accounts:signUp', async () => { n++; await heldNew; return { status: 200, body: { idToken: 'id-new' + n, refreshToken: 'rt-new' + n, expiresIn: '3600', localId: 'newuid' + n } }; }],
    ['https://token.fc.test/v1/token', async () => { await heldOld; return refreshOk(UID)(); }],
    [fnUrl, async () => ({ status: 200, body: { result: { now: T, games: [] } } })]
  ]);
  const c = client(net, memStorage(JSON.stringify(full())));
  const old = c.op('hello', {}, { signUp: false });
  await new Promise((r) => setTimeout(r, 20));
  c.startDelete();
  const a = c.op('invite', { col: 'w' });
  await new Promise((r) => setTimeout(r, 20));
  releaseOld(); await old;
  await new Promise((r) => setTimeout(r, 20));
  const b = c.op('invite', { col: 'b' });
  await new Promise((r) => setTimeout(r, 20));
  releaseNew();
  await Promise.all([a, b]);
  assert.equal(n, 1, 'one sign-up');
  assert.equal(opsOf(net).filter((x) => x === 'https://auth.fc.test/v1/accounts:signUp').length, 1);
});

test('Fix 7: one "Friend game ID: xxxxxxxx" line per ID: the IDs whose delete has not finished first, then the ID in use', () => {
  const s = full(); F.startDelete(s, T);
  assert.deepEqual(F.idLines(s), ['Friend game ID: 1a2b3c4d']);
  s.uid = 'newuid12345'; s.rt = 'rt-new';
  assert.deepEqual(F.idLines(s), ['Friend game ID: 1a2b3c4d', 'Friend game ID: newuid12']);
  assert.deepEqual(F.idLines(F.blank()), []);
  assert.deepEqual(F.idLines(Object.assign(F.blank(), { uid: UID, rt: 'r' })), ['Friend game ID: 1a2b3c4d']);
});

// ---------- FC6a fix round 2 ----------
test('Round 2, fixes 1 and 2: between the tap and the commit the old ID is held: only the last sync goes; the intent is saved and survives a restart', async () => {
  const net = fakeNet([['https://token.fc.test/v1/token', refreshOk(UID)], [fnUrl, async () => ({ status: 200, body: { result: { now: T, next: T - 1, more: false, games: [] } } })]]);
  const st = memStorage(JSON.stringify(full()));
  const c = client(net, st);
  assert.equal(c.markDelete(), true);
  assert.equal(F.read(st.m.raw).delGo, UID, 'the confirmed delete is saved before any request');
  await assert.rejects(c.op('invite', { col: 'w' }), (e) => e.code === 'busy');
  await assert.rejects(c.op('move', { g: GID, ply: 1, from: 'e7', to: 'e5' }, { signUp: false }), (e) => e.code === 'busy');
  assert.equal(c.sync(), null, 'an ordinary sync waits');
  await assert.rejects(c.sendTok('fcm:tok_2'), (e) => e.code === 'busy');
  assert.equal(net.calls.length, 0, 'nothing sent');
  await c.sync({ fresh: true, last: true });
  assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token', 'sync'], 'the last sync goes');
  // a restart with the marker: still held until the commit
  const c2 = client(net, st);
  assert.equal(c2.held(), true);
  assert.equal(c2.sync(), null);
  await assert.rejects(c2.op('hello', {}, { signUp: false }), (e) => e.code === 'busy');
  assert.equal(c2.startDelete(), true);
  assert.equal(c2.held(), false);
  assert.equal(F.read(st.m.raw).delGo, null, 'the commit clears the marker');
  assert.deepEqual(F.read(st.m.raw).del.map((d) => d.uid), [UID]);
  // a commit that failed lets go (the player can try again)
  const st3 = memStorage(JSON.stringify(full())), c3 = client(fakeNet([]), st3);
  c3.markDelete(); c3.unmark();
  assert.equal(c3.held(), false); assert.equal(F.read(st3.m.raw).delGo, null);
  assert.equal(F.read(JSON.stringify({ v: 1, delGo: 7 })).delGo, null);
});

// ---------- FC6a fix round 3 ----------
test('Round 3, fix 1a: an accept whose token refresh is in flight at the tap never sends accept during the window', async () => {
  let release;
  const held = new Promise((r) => { release = r; });
  const net = fakeNet([['https://token.fc.test/v1/token', async () => { await held; return refreshOk(UID)(); }], [fnUrl, async () => ({ status: 200, body: { result: { now: T, games: [] } } })]]);
  const c = client(net, memStorage(JSON.stringify(full())));
  const p = c.op('accept', { code: '7K3M9QH2XA' });
  await new Promise((r) => setTimeout(r, 20));
  c.markDelete();
  release();
  assert.equal(await p, null, 'dropped');
  assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token'], 'only the token refresh, no accept');
});

test('Round 3, fix 1b: a move answered UNAUTHENTICATED after the tap is not refreshed and sent again during the window', async () => {
  let release;
  const held = new Promise((r) => { release = r; });
  const net = fakeNet([['https://token.fc.test/v1/token', refreshOk(UID)], [fnUrl, async () => { await held; return { status: 401, body: { error: { status: 'UNAUTHENTICATED', message: 'auth' } } }; }]]);
  const c = client(net, memStorage(JSON.stringify(full())));
  const p = c.op('move', { g: GID, ply: 1, from: 'e7', to: 'e5' }, { signUp: false });
  await new Promise((r) => setTimeout(r, 20));
  c.markDelete();
  release();
  assert.equal(await p, null, 'dropped');
  assert.deepEqual(opsOf(net), ['https://token.fc.test/v1/token', 'move'], 'no second refresh, no second move');
});
