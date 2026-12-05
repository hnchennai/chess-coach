// E2E for slice U3, Delight (docs/specs/delight.product.md): sounds, the buzz on a capture (Android), the 2D slide and Rani's
// cheer with gold stars. U3-D1 to U3-D10, scenarios 1 to 9, acceptance criteria 1 to 9.
// The sound is checked through two seams: a fake AudioContext in the page (it records every note started, so "nothing plays"
// is real) and Delight.log (which sound, buzz, slide and cheer the app asked for). The buzz: a fake navigator.vibrate and a
// fake Capacitor saying Android. Geometry is measured (bounding boxes and the slide's frames), not read from class names.
// Run: U3_VP=412x915 node tests/e2e/u3.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// U3_VP: 360x800 | 412x915 | 1280x900 | 915x412. U3_ONLY=<regex> runs matching cases. U3_SHOTS=<dir> saves the screenshots.
// Built on the helpers of g2.spec.js.
const assert = require('assert/strict');
const path = require('path');
const G = require('./g2.spec.js');
const { newPage, st, hist, idle, goTab, solvePuzzle, finishLesson, prof, club, game, PH, MATE1, NOW, DAY, PKEY } = G;

const ALL = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }, { width: 915, height: 412 }];
const VIEWPORTS = ALL.filter((v) => !process.env.U3_VP || v.width + 'x' + v.height === process.env.U3_VP);
const ONLY = process.env.U3_ONLY ? new RegExp(process.env.U3_ONLY) : null;
const SHOTS = process.env.U3_SHOTS || '';
const WORDS = { sound: 'Sounds', buzz: 'Vibration' }; // the spec's new wording, letter for letter
const dkey = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

// Runs before the app: a fake AudioContext that records what is started, a fake navigator.vibrate, and (android) a fake
// Capacitor that says Android. noAudio: a browser with no Web Audio at all (scenario 9).
function fakes(o) {
  const A = window.__au = { made: 0, starts: 0, resumes: 0, suspends: 0 };
  window.__vib = [];
  if (o.real) { /* the browser's own AudioContext (Chromium's autoplay rule), recorded but not replaced */ }
  else if (o.noAudio) { try { delete window.AudioContext; delete window.webkitAudioContext; } catch (e) {} window.AudioContext = undefined; window.webkitAudioContext = undefined; }
  else {
    const P = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });
    const N = () => ({ gain: P(), frequency: P(), Q: P(), connect() {}, type: '' });
    window.AudioContext = class { constructor() { A.made++; this.state = 'suspended'; this.currentTime = 0; this.destination = N(); }
      createOscillator() { const n = N(); n.start = () => { A.starts++; }; n.stop = () => {}; return n; } createGain() { return N(); } createBiquadFilter() { return N(); }
      resume() { A.resumes++; this.state = 'running'; return Promise.resolve(); } suspend() { A.suspends++; this.state = 'suspended'; return Promise.resolve(); } };
    window.webkitAudioContext = undefined;
  }
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (ms) => { window.__vib.push(ms); return true; } });
  if (o.android) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {} };
}
const open = (vp, p, o) => { o = o || {}; return newPage(vp, p, Object.assign({}, o, { init: [fakes, { android: !!o.android, noAudio: !!o.noAudio, real: !!o.real }] })); };
const LOG = (page) => page.evaluate(() => window.Delight.log.map((x) => Object.assign({}, x)));
const kinds = async (page, only) => (await LOG(page)).map((x) => x.kind).filter((k) => !only || only.includes(k));
const SOUNDS = ['move', 'capture', 'check', 'chime'];
const au = (page) => page.evaluate(() => Object.assign({ vib: window.__vib.slice() }, window.__au));
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const reload = async (page) => { await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); };
const settle = (page, ms) => page.waitForTimeout(ms == null ? 900 : ms);
const reduce = (page) => page.emulateMedia({ reducedMotion: 'reduce' });

// The board of the open game: wide screens always show it; a phone opens the board screen.
async function openGame(page, vp) {
  if (PH(vp)) { await goTab(page, 'play'); await page.locator('#resumePlay .rs-go, #newBtn').first().click(); }
  await idle(page);
}
// A tap on two squares, as a player does (a real click each); waits for the move to be in the game
async function tap(page, from, to) {
  const n = (await hist(page)).length;
  await page.locator('#board .sq[data-sq="' + from + '"]').click();
  await page.locator('#board .sq[data-sq="' + to + '"]').click();
  await page.waitForFunction((k) => window.__coach.hist().length > k, n);
}
// Records, every frame for ms, where each listed square's piece is drawn (its offset from its own square) and the ghost of a
// taken piece. Started before the action that moves the piece; read with frames(page).
const record = (page, sqs, ms) => page.evaluate(([s, t]) => {
  const out = window.__fr = []; const t0 = performance.now();
  (function f() {
    const now = performance.now(), row = { t: now - t0 };
    for (const q of s) {
      const e = document.querySelector('#board .sq[data-sq="' + q + '"]'), pc = e && e.querySelector('.pc');
      if (!pc) continue; const a = pc.getBoundingClientRect(), b = e.getBoundingClientRect();
      row[q] = Math.round(Math.hypot(a.left + a.width / 2 - (b.left + b.width / 2), a.top + a.height / 2 - (b.top + b.height / 2)));
      row[q + 'g'] = !!e.querySelector('.pcgone');
    }
    out.push(row); if (now - t0 < t) requestAnimationFrame(f);
  })();
}, [sqs, ms]);
const frames = (page) => page.evaluate(() => window.__fr);
// How long a square's piece was away from its square (ms, from the first frame it is away to the first frame it is home)
function slideMs(fr, q) {
  const away = fr.filter((r) => r[q] > 3);
  if (!away.length) return 0;
  const first = away[0].t, back = fr.find((r) => r.t > first && r[q] <= 1);
  return back ? back.t - first : Infinity;
}
// The stars and what they sit around, measured in one step while they show
function starsFn() {
  const fx = document.querySelector('.cheerfx'); const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const sx = scrollX, sy = scrollY; // buttons in page coordinates: the page scrolling is not a button moving
  const btns = [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => { const r = box(b); return { id: b.id || b.textContent.trim().slice(0, 20), l: r.l + sx, t: r.t + sy, r: r.r + sx, b: r.b + sy }; });
  if (!fx) return { fx: false, btns };
  const stars = [...fx.querySelectorAll('.star')].map((s) => {
    const r = box(s), cx = (r.l + r.r) / 2, cy = (r.t + r.b) / 2, hit = document.elementFromPoint(cx, cy);
    return Object.assign(r, { pe: getComputedStyle(s).pointerEvents, hit: hit ? (hit.closest('.cheerfx') ? 'star' : 'below') : null });
  });
  return { fx: true, pe: getComputedStyle(fx).pointerEvents, stars, board: box(document.getElementById('board')), vw: innerWidth, vh: innerHeight, btns };
}
const starsNow = (page) => page.evaluate(starsFn);
// Measures the stars 100 ms after they first show, whatever starts them (read with page.evaluate(() => window.__starsAt))
const watchStars = (page) => page.evaluate((src) => {
  const f = (0, eval)('(' + src + ')'); window.__starsAt = null;
  const o = new MutationObserver(() => { if (document.querySelector('.cheerfx')) { o.disconnect(); setTimeout(() => { window.__starsAt = f(); }, 100); } });
  o.observe(document.body, { childList: true });
}, starsFn.toString());
const overlap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
function starsOk(s, what) {
  assert.ok(s.fx, what + ': the stars show');
  assert.ok(s.stars.length >= 6, what + ': stars around the board: ' + s.stars.length);
  assert.equal(s.pe, 'none', what + ': the stars never take a tap');
  for (const x of s.stars) {
    assert.equal(overlap(x, s.board), 0, what + ': a star covers the board: ' + JSON.stringify(x) + ' board ' + JSON.stringify(s.board));
    assert.equal(x.pe, 'none'); assert.equal(x.hit, 'below', what + ': a tap on a star goes to what is under it');
  }
}
const sameBtns = (a, b, what) => { const k = (x) => x.id + ':' + [x.l, x.t, x.r, x.b].map(Math.round).join(','); assert.deepEqual(b.map(k), a.map(k), what + ': no button moved'); };
const cheers = async (page) => (await LOG(page)).filter((x) => x.kind === 'cheer');
// A puzzle due for review today (Train's "Review missed puzzles" deals it as a set of one)
const DUE = (id) => ({ [id]: { n: 1, ok: 0, box: 0, due: NOW - DAY } });

const cases = [
  // ---------- criterion 1 (U3-D1, D2): the switches ----------
  ['AC1: Sounds is on for a new and an old player, in Settings; Vibration is not on the web; the choice is kept after a restart', async (vp) => {
    const page = await open(vp, club());
    await page.evaluate(() => window.__coach.openSettings());
    const sw = await page.evaluate(() => [...document.querySelectorAll('#settingsSheet [role="switch"]')].filter((e) => e.getClientRects().length).map((e) => ({ t: e.textContent.trim(), on: e.getAttribute('aria-checked'), act: e.dataset.act, h: e.getBoundingClientRect().height })));
    const s = sw.find((x) => x.act === 'sound');
    assert.ok(s, 'the Sounds switch: ' + JSON.stringify(sw));
    assert.equal(s.t, WORDS.sound); assert.equal(s.on, 'true', 'on for a player who never set it'); assert.ok(s.h >= 44, 'tap target');
    assert.equal(sw.find((x) => x.act === 'buzz'), undefined, 'no Vibration switch on the web');
    await page.locator('#settingsSheet [data-act="sound"]').click();
    assert.equal(await page.locator('#settingsSheet [data-act="sound"]').getAttribute('aria-checked'), 'false');
    assert.equal(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).sound, PKEY), false, 'saved in the profile (the cloud save carries it)');
    await reload(page);
    await page.evaluate(() => window.__coach.openSettings());
    assert.equal(await page.locator('#settingsSheet [data-act="sound"]').getAttribute('aria-checked'), 'false', 'after a restart');
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.locator('#settingsSheet [data-act="sound"]').scrollIntoViewIfNeeded();
      if (vp.width === 412) await shot(page, 'settings-web-' + scheme);
    }
    return page;
  }],
  ['AC1: on Android both switches show, on by default; Vibration off is kept after a restart', async (vp) => {
    const page = await open(vp, club(), { android: true });
    await page.evaluate(() => window.__coach.openSettings());
    const sw = () => page.evaluate(() => [...document.querySelectorAll('#settingsSheet [role="switch"]')].filter((e) => e.getClientRects().length && /sound|buzz/.test(e.dataset.act)).map((e) => [e.textContent.trim(), e.getAttribute('aria-checked')]));
    assert.deepEqual(await sw(), [[WORDS.sound, 'true'], [WORDS.buzz, 'true']]);
    await page.locator('#settingsSheet [data-act="buzz"]').click();
    assert.deepEqual(await sw(), [[WORDS.sound, 'true'], [WORDS.buzz, 'false']]);
    await reload(page);
    await page.evaluate(() => window.__coach.openSettings());
    assert.deepEqual(await sw(), [[WORDS.sound, 'true'], [WORDS.buzz, 'false']], 'after a restart');
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.locator('#settingsSheet [data-act="buzz"]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      if (vp.width === 360 || vp.width === 412) await shot(page, 'settings-android-' + scheme + '-' + vp.width);
    }
    return page;
  }],
  // ---------- scenario 1, criteria 2 and 6: e4 sounds and slides, the partner's reply too ----------
  ['S1: e4 plays the move sound once and the pawn slides in 150 to 200 ms; the partner’s reply sounds and slides too', async (vp) => {
    const page = await open(vp, club(), { game: game([]) });
    await openGame(page, vp);
    assert.deepEqual(await kinds(page, SOUNDS), [], 'nothing on opening');
    await page.locator('#board .sq[data-sq="e2"]').click();
    await record(page, ['e4'], 450);
    await page.locator('#board .sq[data-sq="e4"]').click();
    const first = await kinds(page, SOUNDS); // read at once: the partner has not replied yet (it waits at least 250 ms)
    await settle(page, 500);
    const fr = await frames(page), d = slideMs(fr, 'e4');
    assert.ok(d >= 130 && d <= 230, 'the pawn slides in about 150 to 200 ms (frames): ' + d + ' ' + JSON.stringify(fr.slice(0, 6)));
    assert.ok(Math.max(...fr.map((r) => r.e4 || 0)) > 20, 'it starts away from e4 (on e2)');
    assert.deepEqual(first, ['move'], 'one move sound');
    let L = await LOG(page);
    assert.deepEqual(L.find((x) => x.kind === 'slide').pairs, [['e2', 'e4']]);
    assert.ok(L.find((x) => x.kind === 'slide').ms >= 150 && L.find((x) => x.kind === 'slide').ms <= 200);
    assert.ok((await au(page)).starts > 0, 'a note was really started');
    await page.waitForFunction(() => window.__coach.hist().length >= 2, null, { timeout: 30000 });
    await idle(page); await settle(page, 400);
    L = await LOG(page);
    const reply = (await hist(page))[1];
    assert.equal(L.filter((x) => SOUNDS.includes(x.kind)).length, 2, 'the reply made one sound: ' + JSON.stringify(L));
    assert.equal(L.filter((x) => x.kind === 'slide').length, 2, 'the reply slid');
    assert.ok(reply, 'the reply');
    return page;
  }],
  ['AC6: the slide mid-frame (screenshot), drawn with transform only, and a tap during a slide is not lost', async (vp) => {
    const page = await open(vp, club(), { game: game([]) });
    await openGame(page, vp);
    await page.locator('#board .sq[data-sq="e2"]').click();
    // freeze the slide halfway for the picture: the transition is a real Animation, paused at 85 of 170 ms
    await page.evaluate(() => { window.__pause = new MutationObserver(() => { const a = document.getAnimations().filter((x) => x.transitionProperty === 'translate'); if (a.length) { a.forEach((x) => { x.pause(); x.currentTime = 85; }); window.__pause.disconnect(); window.__paused = a.length; } }); window.__pause.observe(document.getElementById('grid'), { attributes: true, subtree: true, attributeFilter: ['style'] }); });
    await page.locator('#board .sq[data-sq="e4"]').click();
    await page.waitForFunction(() => window.__paused, null, { timeout: 3000 });
    const mid = await page.evaluate(() => { const pc = document.querySelector('#board .sq[data-sq="e4"] .pc'), e = pc.parentNode; const a = pc.getBoundingClientRect(), b = e.getBoundingClientRect(); return { off: Math.round(Math.abs(a.top + a.height / 2 - (b.top + b.height / 2))), h: b.height, tr: pc.style.translate, left: pc.style.left, top: pc.style.top }; });
    // e2 is two squares from e4; at 85 of 170 ms an ease-out slide has gone most of the way, but is not there yet
    assert.ok(mid.off > mid.h * 0.3 && mid.off < mid.h * 1.7, 'between e2 and e4: ' + JSON.stringify(mid));
    assert.equal(mid.left + mid.top, '', 'no layout properties are animated');
    if (vp.width === 360) await shot(page, 'slide-mid-360x800');
    await page.evaluate(() => document.getAnimations().forEach((x) => x.finish()));
    await settle(page, 300);
    // a tap while the partner's reply slides (an endgame drill: the board is the player's again as the reply lands): the piece
    // under the finger is selected
    await page.evaluate(() => window.__coach.startPart('kq', 'apply'));
    await page.waitForFunction(() => window.__coach.st.mode === 'drill' && !window.__coach.st.busy);
    await page.locator('#board .sq[data-sq="a1"]').click(); await page.locator('#board .sq[data-sq="a2"]').click();
    await page.evaluate(() => { window.__tapSliding = null; document.getElementById('grid').addEventListener('pointerdown', () => { if (window.__tapSliding === null) window.__tapSliding = window.Delight.sliding(); }, true); });
    await page.waitForFunction(() => window.__coach.st.dr.g.turn() === 'w' && !window.__coach.st.busy && window.Delight.sliding(), null, { timeout: 30000, polling: 'raf' });
    await page.locator('#board .sq[data-sq="b1"]').click();
    assert.equal(await page.evaluate(() => window.__tapSliding), true, 'the tap came during the slide');
    assert.equal(await st(page, 'sel'), 'b1', 'the tap was not lost');
    return page;
  }],
  // ---------- criterion 2: capture, check, one sound per move; U3-D8: review steps, no sound for a jump ----------
  ['AC2: review steps: move, capture and check sounds (check wins over capture), one per step; First and Last make no sound; no buzz in a review (U3-D9)', async (vp) => {
    const sans = ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qe5+', 'Be2', 'Qxe2#'];
    const page = await open(vp, club(), { game: game(sans, { user: 'w' }), android: true });
    await openGame(page, vp);
    await page.locator('#reviewBtn').click();
    await page.waitForFunction(() => window.__coach.st.mode === 'review');
    await settle(page, 300);
    const before = (await kinds(page, SOUNDS)).length;
    await page.locator('#navFirst').click(); await settle(page, 300);
    assert.equal((await kinds(page, SOUNDS)).length, before, 'review start (First): a jump, no sound');
    const got = [];
    for (let i = 0; i < sans.length; i++) {
      const n = (await kinds(page, SOUNDS)).length;
      await page.locator('#navNext').click();
      await page.waitForFunction((p) => window.__coach.st.rv.ply === p, i + 1);
      await settle(page, 250);
      const k = await kinds(page, SOUNDS);
      assert.equal(k.length, n + 1, 'step ' + (i + 1) + ' (' + sans[i] + '): exactly one sound');
      got.push(k[k.length - 1]);
    }
    assert.deepEqual(got, ['move', 'move', 'capture', 'capture', 'move', 'check', 'move', 'check']);
    const n = (await kinds(page, SOUNDS)).length;
    await page.locator('#navFirst').click(); await settle(page, 250);
    await page.locator('#navLast').click(); await settle(page, 250);
    assert.equal((await kinds(page, SOUNDS)).length, n, 'First and Last: no sound');
    assert.deepEqual((await au(page)).vib, [], 'no buzz in a review, even on captures');
    assert.deepEqual(await kinds(page, ['chime', 'cheer']), [], 'the review of a loss: no cheer');
    return page;
  }],
  ['AC6: castling slides the king and the rook; a capture slides onto the square and the taken piece is gone at the end; Next tapped twice fast goes two steps', async (vp) => {
    const sans = ['e4', 'd5', 'exd5', 'Nf6', 'Nf3', 'Nxd5', 'Bc4', 'e6', 'O-O', 'Be7']; // White to move: the partner does not reply on opening
    const page = await open(vp, club(), { game: game(sans, { user: 'w' }) });
    await openGame(page, vp);
    await page.locator('#reviewBtn').click();
    await page.waitForFunction(() => window.__coach.st.mode === 'review');
    await page.locator('#navFirst').click();
    await page.locator('#navNext').click(); await page.locator('#navNext').click();
    await page.waitForFunction(() => window.__coach.st.rv.ply === 2); await settle(page, 300);
    await record(page, ['d5'], 450);
    await page.locator('#navNext').click(); // exd5
    await settle(page, 500);
    let fr = await frames(page), d = slideMs(fr, 'd5');
    assert.ok(d >= 130 && d <= 230, 'the capture slides: ' + d);
    assert.ok(fr.some((r) => r.d5 > 3 && r.d5g), 'the taken pawn is still on d5 while the pawn slides in');
    assert.equal(fr[fr.length - 1].d5g, false, 'and gone at the end');
    assert.equal(await page.locator('#board .sq[data-sq="d5"] .pcgone').count(), 0);
    // two fast taps on Next: both count (the second comes during the first step's slide)
    await page.evaluate(() => { const b = document.getElementById('navNext'); b.click(); window.__mid = window.Delight.sliding(); b.click(); });
    assert.equal(await page.evaluate(() => window.__mid), true);
    await page.waitForFunction(() => window.__coach.st.rv.ply === 5);
    await page.locator('#navLast').click(); await page.waitForFunction(() => window.__coach.st.rv.ply === 10);
    await page.locator('#navPrev').click(); await page.locator('#navPrev').click(); await page.waitForFunction(() => window.__coach.st.rv.ply === 8); await settle(page, 300);
    await record(page, ['g1', 'f1'], 450);
    await page.locator('#navNext').click(); // O-O
    await settle(page, 500);
    fr = await frames(page);
    const L = await LOG(page), sl = L.filter((x) => x.kind === 'slide').pop();
    assert.deepEqual(sl.pairs, [['e1', 'g1'], ['h1', 'f1']]);
    for (const q of ['g1', 'f1']) { const t = slideMs(fr, q); assert.ok(t >= 130 && t <= 230, q + ' slides: ' + t); }
    return page;
  }],
  // ---------- criterion 3 (U3-D2, D9): the buzz ----------
  ['AC3: on Android a capture in a game buzzes once, short (40 ms), by either side; a quiet move does not; Vibration off: none', async (vp) => {
    const page = await open(vp, club(), { game: game(['e4', 'd5']), android: true });
    await openGame(page, vp);
    await tap(page, 'e4', 'd5');
    await page.waitForFunction(() => window.__coach.hist().length >= 4, null, { timeout: 30000 }); await idle(page); await settle(page, 300);
    const caps = await page.evaluate(() => { const g = new Chess(); window.__coach.hist().forEach((s) => g.move(s)); return g.history({ verbose: true }).slice(2).filter((m) => m.captured).length; });
    const a = await au(page);
    assert.ok(caps >= 1);
    assert.deepEqual(a.vib, Array(caps).fill(40), 'one 40 ms buzz per capture (' + caps + ')');
    assert.equal((await kinds(page, ['capture', 'check'])).length >= 1, true, 'the capture sound');
    // Vibration off in Settings: a capture does not buzz
    await page.evaluate(() => window.__coach.openSettings());
    await page.locator('#settingsSheet [data-act="buzz"]').click();
    await page.locator('#settingsSheet [data-act="settingsclose"]').click();
    const m = await page.evaluate(() => { const g = new Chess(); window.__coach.hist().forEach((s) => g.move(s)); return g.moves({ verbose: true }).filter((x) => x.captured)[0] || null; });
    if (m) { await tap(page, m.from, m.to); await settle(page, 300); assert.deepEqual((await au(page)).vib, a.vib, 'Vibration off: no buzz'); }
    return page;
  }],
  ['AC3: on the web a capture never buzzes (Vibration is Android only)', async (vp) => {
    const page = await open(vp, club(), { game: game(['e4', 'd5']) });
    await openGame(page, vp);
    await tap(page, 'e4', 'd5'); await settle(page, 300);
    assert.deepEqual((await au(page)).vib, []);
    // the partner may already have taken back: one capture sound per capture played so far (a check is the check sound)
    const caps = await page.evaluate(() => { const g = new Chess(); window.__coach.hist().forEach((s) => g.move(s)); return g.history({ verbose: true }).slice(2).filter((m) => m.captured && !/[+#]/.test(m.san)).length; });
    assert.ok(caps >= 1); assert.equal((await kinds(page, ['capture'])).length, caps);
    return page;
  }],
  // ---------- criterion 4 (U3-D4, D10), scenarios 4 to 6: the chime and the cheer ----------
  ['AC4: a win (the player mates): the check sound, then the chime and the cheer, once; stars outside the squares; no button moves', async (vp) => {
    const page = await open(vp, club(), { game: MATE1 });
    await openGame(page, vp);
    await page.locator('#board .sq[data-sq="h5"]').click();
    await page.locator('#board .sq[data-sq="f7"]').click();
    await page.waitForFunction(() => document.querySelector('.cheerfx'), null, { timeout: 5000 });
    await page.waitForTimeout(150);
    const s = await starsNow(page);
    starsOk(s, 'win');
    if (vp.width === 360) await shot(page, 'cheer-2d-360x800');
    await settle(page, 1200);
    const b0 = s.btns; // the end card came with the win (as today): the buttons during the cheer and after it are the same
    assert.deepEqual(await kinds(page, SOUNDS.concat(['cheer'])), ['check', 'chime', 'cheer'], 'the mate, then one chime and one cheer');
    assert.equal(await page.locator('.cheerfx').count(), 0, 'the stars are gone after about 0.6 s');
    assert.equal(await page.evaluate(() => document.getElementById('coachStrip').classList.contains('cheer')), false, 'Rani is back to normal');
    const b1 = (await starsNow(page)).btns;
    // the end card came (as today); compare the buttons that were there before and are still there
    sameBtns(b0, b1, 'during and after the cheer');
    const c = await cheers(page); assert.equal(c.length, 1); assert.equal(c[0].moving, true);
    return page;
  }],
  ['S4: the daily puzzle solved: the chime and the cheer once, buttons stay put during it', async (vp) => {
    const page = await open(vp, club({ daily: { d: dkey(0), id: 'm0', r: null, n: 0 } }));
    if ((await st(page, 'tab')) !== 'coach') await goTab(page, 'coach');
    await page.locator('#dailyCard button').click();
    await page.waitForFunction(() => { const s = window.__coach.st.ses; return s && s.opts && s.opts.daily && window.__coach.st.pz && !window.__coach.st.pz.wait; });
    await page.waitForTimeout(400);
    await watchStars(page);
    await solvePuzzle(page);
    await page.waitForFunction(() => window.__starsAt, null, { timeout: 5000 });
    const during = await page.evaluate(() => window.__starsAt);
    starsOk(during, 'daily');
    await settle(page, 1200);
    sameBtns(during.btns, (await starsNow(page)).btns, 'during and after the cheer');
    assert.equal((await kinds(page, ['chime'])).length, 1, 'one chime'); assert.equal((await cheers(page)).length, 1, 'one cheer');
    assert.equal(await page.evaluate(() => window.__coach.getProf().daily.r), 'solved');
    return page;
  }],
  ['S6: a missed puzzle: no chime and no cheer (only the move itself sounds)', async (vp) => {
    const page = await open(vp, club({ daily: { d: dkey(0), id: 'm0', r: null, n: 0 } }));
    if ((await st(page, 'tab')) !== 'coach') await goTab(page, 'coach');
    await page.locator('#dailyCard button').click();
    await page.waitForFunction(() => { const z = window.__coach.st.pz; return z && !z.wait; });
    await page.locator('#board .sq[data-sq="b1"]').click(); await page.locator('#board .sq[data-sq="a1"]').click(); // daily.spec's wrong move for m0
    await page.waitForFunction(() => window.__coach.st.pz.done, null, { timeout: 30000 });
    await settle(page, 1000);
    assert.deepEqual(await kinds(page, ['chime', 'cheer']), []);
    assert.equal(await page.locator('.cheerfx').count(), 0);
    return page;
  }],
  ['AC4: a set of puzzles: the solved puzzle cheers once, then "Session complete" cheers once more', async (vp) => {
    const page = await open(vp, club({ puz: DUE('m0') }));
    await page.evaluate(() => window.__coach.trainStart('review'));
    await solvePuzzle(page); await settle(page, 1000);
    assert.equal((await cheers(page)).length, 1, 'the solved puzzle');
    await page.locator('#fullNext:visible, #sessionCard [data-act="next"]:visible').first().click();
    await page.waitForFunction(() => window.__coach.st.ses && window.__coach.st.ses.finished);
    await settle(page, 1000);
    assert.equal((await cheers(page)).length, 2, 'Session complete');
    assert.equal((await kinds(page, ['chime'])).length, 2);
    return page;
  }],
  ['S5: Finish on a lesson’s last step: the chime and the cheer once', async (vp) => {
    const page = await open(vp, prof());
    await page.evaluate(() => window.__coach.startPart('rules', 'learn'));
    await finishLesson(page); await settle(page, 1000);
    assert.equal((await kinds(page, ['chime'])).length, 1); assert.equal((await cheers(page)).length, 1);
    return page;
  }],
  ['AC4: an endgame drill passed (mate): the chime and the cheer once', async (vp) => {
    const page = await open(vp, club());
    await page.evaluate(() => window.__coach.startPart('kq', 'apply'));
    await page.waitForFunction(() => window.__coach.st.mode === 'drill' && !window.__coach.st.busy);
    // the drill's position, a move before the end: white mates with Qa8
    await page.evaluate(() => { window.__coach.st.dr.g.load('7k/8/6K1/8/8/8/8/Q7 w - - 0 1'); });
    await page.locator('#board .sq[data-sq="a1"]').click(); await page.locator('#board .sq[data-sq="a8"]').click();
    await page.waitForFunction(() => window.__coach.st.dr.done);
    await settle(page, 1000);
    assert.equal((await kinds(page, ['chime'])).length, 1); assert.equal((await cheers(page)).length, 1);
    return page;
  }],
  // ---------- criterion 5: the stars in 3D and in full screen ----------
  ['AC5: the stars sit outside the board in 3D, never take a tap, and no button moves', async (vp) => {
    const page = await open(vp, club(), { game: MATE1, v3d: true });
    await openGame(page, vp);
    await page.waitForFunction(() => window.Board3D && window.Board3D.debug && window.Board3D.debug.ready() && !document.querySelector('.b3d.loading'), null, { timeout: 30000 });
    await page.waitForTimeout(500);
    const b0 = (await starsNow(page)).btns;
    await page.evaluate(() => window.__coach.cheer());
    await page.waitForTimeout(200);
    const s = await starsNow(page);
    starsOk(s, '3D');
    sameBtns(b0, s.btns, '3D cheer');
    if (vp.width === 360) await shot(page, 'cheer-3d-360x800');
    return page;
  }],
  ['AC5: the stars in full screen sit outside the board; buttons stay put', async (vp) => {
    const page = await open(vp, club(), { game: MATE1 });
    await openGame(page, vp);
    await page.locator('#fullBtn').click();
    await page.waitForFunction(() => document.documentElement.dataset.fs === '1');
    await page.waitForTimeout(300);
    const b0 = (await starsNow(page)).btns;
    await page.evaluate(() => window.__coach.cheer());
    await page.waitForTimeout(200);
    const s = await starsNow(page);
    starsOk(s, 'full screen');
    sameBtns(b0, s.btns, 'full screen cheer');
    if (vp.width === 915) await shot(page, 'cheer-fullscreen-915x412');
    return page;
  }],
  // ---------- criterion 7, scenario 8: reduce motion ----------
  ['AC7: reduce motion: the piece moves at once, no stars, Rani still; the sounds play', async (vp) => {
    const page = await open(vp, club(), { game: MATE1, android: true });
    await reduce(page);
    await openGame(page, vp);
    await record(page, ['f7'], 400);
    await page.locator('#board .sq[data-sq="h5"]').click(); await page.locator('#board .sq[data-sq="f7"]').click();
    await page.waitForTimeout(150);
    const strip = await page.evaluate(() => document.getElementById('coachStrip').classList.contains('cheer'));
    await settle(page, 900);
    assert.equal(slideMs(await frames(page), 'f7'), 0, 'no slide');
    assert.deepEqual(await kinds(page, SOUNDS), ['check', 'chime'], 'the sounds play');
    assert.deepEqual(await kinds(page, ['slide']), []);
    assert.equal(strip, false, 'Rani does not jump');
    const c = await cheers(page); assert.equal(c.length, 1); assert.equal(c[0].moving, false); assert.equal(c[0].stars, 0, 'no stars');
    assert.deepEqual((await au(page)).vib, [40], 'the buzz works (Qxf7 is a capture)');
    return page;
  }],
  // ---------- criterion 8, scenario 7: Sounds off, the background ----------
  ['S7, AC8: Sounds off: no note is started (after a restart too); Vibration still buzzes', async (vp) => {
    const page = await open(vp, club(), { game: game(['e4', 'd5']), android: true });
    await page.evaluate(() => window.__coach.openSettings());
    await page.locator('#settingsSheet [data-act="sound"]').click();
    await reload(page);
    await openGame(page, vp);
    await tap(page, 'e4', 'd5'); await settle(page, 400);
    const a = await au(page);
    assert.equal(a.starts, 0, 'no note started'); assert.equal(a.made, 0, 'no AudioContext made');
    assert.deepEqual(await kinds(page, SOUNDS), []);
    assert.ok(a.vib.length >= 1 && a.vib[0] === 40, 'still buzzes');
    return page;
  }],
  ['AC8: no sound while the app is in the background (page hidden)', async (vp) => {
    const sans = ['e4', 'd5', 'exd5', 'Qxd5'];
    const page = await open(vp, club(), { game: game(sans) });
    await openGame(page, vp);
    await page.locator('#reviewBtn').click();
    await page.waitForFunction(() => window.__coach.st.mode === 'review');
    await page.locator('#navFirst').click(); await settle(page, 200);
    const n0 = (await au(page)).starts;
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.evaluate(() => { document.getElementById('navNext').click(); });
    await settle(page, 400);
    assert.equal((await au(page)).starts, n0, 'nothing started while hidden');
    assert.equal(await page.evaluate(() => window.__au.suspends >= 1 || window.__au.made === 0), true, 'the context sleeps');
    return page;
  }],
  // ---------- criterion 9, scenario 9 ----------
  ['S9: a browser with no Web Audio: moves and a win work silently, with no error', async (vp) => {
    const page = await open(vp, club(), { game: MATE1, noAudio: true });
    await openGame(page, vp);
    await page.locator('#board .sq[data-sq="h5"]').click(); await page.locator('#board .sq[data-sq="f7"]').click();
    await settle(page, 1200);
    assert.deepEqual(await kinds(page, SOUNDS), [], 'silent');
    assert.equal((await cheers(page)).length, 1, 'the cheer still comes');
    assert.equal(await page.evaluate(() => window.__coach.getProf().games[0].r), 'W');
    return page;
  }],
  ['AC9: the browser’s own AudioContext: the partner moving before any tap makes no sound and no autoplay warning; after a tap, moves sound', async (vp) => {
    // Black to move on opening: the partner replies before the player has tapped anything (the runner fails on any console warning)
    const page = await open(vp, club(), { game: game(['e4']), real: true });
    await page.waitForFunction(() => window.__coach.hist().length >= 2, null, { timeout: 30000 }); await idle(page);
    await settle(page, 300);
    assert.deepEqual(await kinds(page, SOUNDS), [], 'no sound before the first tap (the browser would refuse it)');
    await openGame(page, vp);
    await tap(page, 'd2', 'd4');
    assert.deepEqual(await kinds(page, SOUNDS), ['move'], 'after a tap the sound plays');
    return page;
  }],
  ['AC9: Coach Gaja cheers too (dark mode), with no console error', async (vp) => {
    const page = await open(vp, club(), { game: MATE1, ls: { 'suresh-chess-coach.coach': 'gaja' } });
    await page.emulateMedia({ colorScheme: 'dark' });
    await openGame(page, vp);
    await page.locator('#board .sq[data-sq="h5"]').click(); await page.locator('#board .sq[data-sq="f7"]').click();
    await page.waitForFunction(() => document.getElementById('coachStrip').classList.contains('cheer'), null, { timeout: 5000 });
    const anim = await page.evaluate(() => { const s = document.querySelector('#coachStrip svg.gaja'); return s ? getComputedStyle(s).animationName : null; });
    assert.ok(anim && anim !== 'none', 'Gaja jumps: ' + anim);
    await settle(page, 1000);
    assert.equal((await cheers(page)).length, 1);
    return page;
  }]
];

if (require.main === module) G.run(cases, VIEWPORTS, ONLY);
