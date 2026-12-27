// E2E for slice RS1, Rani speaks (docs/specs/rani-speaks.product.md): RS-D1 to RS-D17, scenarios 1 to 10, acceptance
// criteria 1 to 11 and 13 (12 is the Android build: tests/rs1.test.js and CI).
// Speech is checked through two seams: a fake speechSynthesis in the page that records every utterance (text, lang, rate,
// voice) and every cancel, so "nothing is spoken" is real, and for the Android path a fake Capacitor with a fake TextToSpeech
// plugin (and no speechSynthesis, as Android's WebView). Voice.log says what the app asked for.
// Run: RS1_VP=412x915 node tests/e2e/rs1.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// RS1_VP: 360x800 | 412x915 | 1280x900. RS1_ONLY=<regex> runs matching cases. RS1_SHOTS=<dir> saves the screenshots.
// Built on the helpers of g2.spec.js.
const assert = require('assert/strict');
const path = require('path');
const G = require('./g2.spec.js');
const { newPage, st, hist, idle, goTab, solvePuzzle, prof, club, game, PH, PKEY } = G;

const ALL = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }];
const VIEWPORTS = ALL.filter((v) => !process.env.RS1_VP || v.width + 'x' + v.height === process.env.RS1_VP);
const ONLY = process.env.RS1_ONLY ? new RegExp(process.env.RS1_ONLY) : null;
const SHOTS = process.env.RS1_SHOTS || '';
// the spec's "New wording", letter for letter
const WORDS = { sw: 'Rani reads aloud', ask: 'Shall I read my lines aloud?', yes: 'Yes, read aloud', no: 'Not now', note: 'I’ll read my lines aloud. You can turn this off in Settings.' };
const NOTE_SAID = "I'll read my lines aloud. You can turn this off in Settings.";
const CLEAN = /^[\p{L}\p{N} .,;:!?'()%-]+$/u; // all that may ever be spoken (criterion 6)
const SAN = /\b(?:[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8]|O-O)\b/;
const EN_IN = [{ lang: 'en-US', name: 'Albert', default: true }, { lang: 'hi-IN', name: 'Lekha' }, { lang: 'en-IN', name: 'Rishi' }, { lang: 'fr-FR', name: 'Jacques' }];
const dkey = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

// Runs before the app. Web: a fake speechSynthesis with o.voices. o.none: a browser with no speech at all. o.android: a fake
// Capacitor (Android) with a fake TextToSpeech plugin that has o.langs, a fake App plugin, and no speechSynthesis.
// o.failSpeak: the speech fails in the middle of every line. o.noPlugin: the Android app without the plugin.
function fakes(o) {
  const V = window.__v = { said: [], cancels: 0, speaking: false, overlap: 0, end: null, calls: [] };
  const rec = (x) => { if (V.speaking) V.overlap++; x.t = performance.now(); V.said.push(x); V.calls.push('speak'); };
  const off = () => { try { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); window.SpeechSynthesisUtterance = undefined; } catch (e) {} };
  if (o.android) {
    off(); window.__app = {};
    const T = {
      getSupportedLanguages() { return o.langs ? Promise.resolve({ languages: o.langs }) : Promise.reject(new Error('Not yet initialized')); },
      speak(x) {
        rec({ text: x.text, lang: x.lang, rate: x.rate, queue: x.queueStrategy });
        if (o.failSpeak) return Promise.reject(new Error('Failed to read text.'));
        V.speaking = true; return new Promise((r) => { V.end = () => { V.speaking = false; r(); }; });
      },
      stop() { V.cancels++; V.calls.push('stop'); V.speaking = false; return Promise.resolve(); }
    };
    const App = { addListener(n, f) { (window.__app[n] = window.__app[n] || []).push(f); return Promise.resolve({ remove() {} }); }, minimizeApp() { return Promise.resolve(); } };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: o.noPlugin ? { App } : { App, TextToSpeech: T } };
  } else if (o.none) off();
  else {
    const S = {
      getVoices() { return o.voices; }, addEventListener() {},
      speak(u) {
        rec({ text: u.text, lang: u.lang, rate: u.rate, voice: u.voice && u.voice.name });
        if (o.failSpeak) { setTimeout(() => { if (u.onerror) u.onerror({ error: 'synthesis-failed' }); }, 30); return; }
        V.speaking = true; V.end = () => { V.speaking = false; if (u.onend) u.onend({}); };
      },
      cancel() { V.cancels++; V.calls.push('stop'); V.speaking = false; }
    };
    Object.defineProperty(window, 'speechSynthesis', { value: S, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t || ''; };
  }
  // sounds (U3) are recorded too: a fake AudioContext, so "move sounds still play" is real (criterion 11)
  const A = window.__au = { starts: 0 };
  const P = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
  const N = () => ({ gain: P(), frequency: P(), Q: P(), connect() {}, type: '' });
  const base = performance.now();
  window.AudioContext = class { constructor() { this.state = 'suspended'; this.destination = N(); } get currentTime() { return (performance.now() - base) / 1000; }
    createOscillator() { const n = N(); n.start = () => { A.starts++; }; n.stop = () => {}; return n; } createGain() { return N(); } createBiquadFilter() { return N(); }
    resume() { this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); } };
  window.webkitAudioContext = undefined;
}
const open = (vp, p, o) => { o = o || {}; const f = Object.assign({ voices: EN_IN }, o.fake || {}); return newPage(vp, p, Object.assign({}, o, { voice: true, init: [fakes, f] })); };
const on = (o) => Object.assign({ voice: true, voiceAsked: true }, o); // a player who said yes
const asked = (o) => Object.assign({ voiceAsked: true }, o); // answered, voice off: no offer in the way
const V = (page) => page.evaluate(() => ({ said: window.__v.said.map((x) => Object.assign({}, x)), cancels: window.__v.cancels, speaking: window.__v.speaking, overlap: window.__v.overlap, calls: window.__v.calls.slice() }));
const said = async (page) => (await V(page)).said.map((x) => x.text);
const waitSaid = (page, n) => page.waitForFunction((k) => window.__v.said.length >= k, n, { timeout: 30000 });
const endSpeech = (page) => page.evaluate(() => { if (window.__v.end && window.__v.speaking) window.__v.end(); });
const line = (page, parts) => page.evaluate((p) => window.Voice.lineText(p), parts);
const settle = (page, ms) => page.waitForTimeout(ms == null ? 500 : ms);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const reload = async (page) => { await page.reload(); await page.waitForFunction(() => window.__coach && window.Placement); await settle(page, 400); };
const savedProf = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), PKEY);
const noteNow = (page) => page.evaluate(() => {
  const e = document.getElementById('raniNote'); if (!e || e.hidden || !e.getClientRects().length) return null;
  const r = e.getBoundingClientRect();
  return { text: e.querySelector('p').textContent, btns: [...e.querySelectorAll('button')].map((b) => ({ t: b.textContent, h: b.getBoundingClientRect().height, act: b.dataset.act })), box: { l: r.left, r: r.right, t: r.top, b: r.bottom }, vw: window.innerWidth, vh: window.innerHeight };
});
const home = async (page) => { if ((await st(page, 'tab')) !== 'coach') await goTab(page, 'coach'); await settle(page, 300); };
const soundRows = async (page) => { await page.evaluate(() => window.__coach.openSettings()); return page.evaluate(() => [...document.querySelectorAll('#soundSet .switchrow')].map((b) => ({ t: b.textContent.trim(), on: b.getAttribute('aria-checked'), role: b.getAttribute('role'), act: b.dataset.act, h: b.getBoundingClientRect().height }))); };
const closeSet = (page) => page.locator('#settingsSheet [data-act="settingsclose"]').first().click();
const allClean = async (page) => { for (const t of await said(page)) { assert.match(t, CLEAN, 'criterion 6: ' + t); assert.doesNotMatch(t, /&[a-z#0-9]+;|<|>/i); } const v = await V(page); assert.equal(v.overlap, 0, 'criterion 7: never two voices at once'); };
// the board of the open game: wide screens always show it; a phone opens the board screen
async function openGame(page, vp) { if (PH(vp) && (await st(page, 'scr')) !== 'act') { await goTab(page, 'play'); await page.locator('#resumePlay .rs-go, #newBtn').first().click(); } await idle(page); }
async function tap(page, from, to) {
  const n = (await hist(page)).length;
  await page.locator('#board .sq[data-sq="' + from + '"]').click(); await page.locator('#board .sq[data-sq="' + to + '"]').click();
  await page.waitForFunction((k) => window.__coach.hist().length > k, n);
}
// the player's move is graded and the partner has answered
const graded = async (page) => { await page.waitForFunction(() => { const c = window.__coach.st; return c.fb && !c.fb.tmp && !c.busy && window.__coach.hist().length % 2 === 0; }, null, { timeout: 60000 }); await settle(page, 300); };
const lessonParts = (page) => page.evaluate(() => { const L = window.__coach.st.ls; return [L.unit.title, L.unit.lesson[L.i].text]; });
const lessonNext = (page, vp) => page.locator(PH(vp) ? '#navNext' : '#unitView [data-lnav="1"]').click();
const lessonBack = (page, vp) => page.locator(PH(vp) ? '#navPrev' : '#unitView [data-lnav="-1"]').click();
const hide = (page, h) => page.evaluate((x) => { Object.defineProperty(document, 'hidden', { value: x, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: x ? 'hidden' : 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);
// Fix round 2: is a tip line of hers on screen (the coach card's, or the session card's)? Then it is read, on a phone too.
const tipVis = (page) => page.evaluate(() => [document.getElementById('vTip')].concat([].slice.call(document.querySelectorAll('#sessionCard .tip'))).some((e) => e && !e.hidden && e.getClientRects().length > 0));
// a missed puzzle's line: a piece move ("knight to f3"), a pawn capture ("e takes d5"), castling, or a quiet pawn move, which ends the sentence ("e4.")
const NOTQ = /^Not quite\. The winning move was (?:(?:king|queen|rook|bishop|knight|castles|[a-h][1-8]?) |[a-h][1-8]\. )/;
const REVIEW = game(['e4', 'e5', 'Nf3', 'Nc6'], { notes: { 0: { cls: 'best', text: 'A strong first move. It takes the center.', tip: '<b>Next:</b> bring a knight out.', side: 'u' }, 1: { why: [{ c: 'g', h: 'It answers in the center.' }] }, 2: { cls: 'good', text: 'Nf3 develops a piece.', side: 'u' }, 3: { why: [{ c: 'g', h: 'It defends e5.' }] } }, ann: { 0: 'best', 2: 'good' } });

const cases = [
  // ---------- criterion 1 (RS-D1): off for everyone until the player says yes ----------
  ['AC1: the voice is off for an existing player and for a new one: nothing is spoken in a lesson, a game or a puzzle', async (vp) => {
    const page = await open(vp, club({ voiceAsked: true })); // an existing player (the offer answered "Not now": see AC2 for the offer itself)
    assert.equal((await page.evaluate(() => window.__coach.getProf().voice)), false);
    await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await settle(page);
    await lessonNext(page, vp); await settle(page);
    await page.evaluate(() => window.__coach.newGame()); await openGame(page, vp);
    await tap(page, 'e2', 'e4'); await graded(page);
    assert.deepEqual(await said(page), [], 'nothing was ever spoken');
    // a profile from before RS1 (no voice field at all) and a brand new player
    const p2 = await open(vp, club());
    assert.equal(await page.evaluate(() => window.__coach.getProf().voice), false);
    await p2.evaluate(() => window.__coach.startPart('fork', 'learn')); await settle(p2);
    assert.deepEqual(await said(p2), []); assert.deepEqual(p2.errors, []); await p2.context().close();
    const p3 = await open(vp, null);
    await settle(p3, 600); assert.deepEqual(await said(p3), []);
    assert.equal(await noteNow(p3), null, 'RS-D6: no offer while the level check is open (no level yet)');
    assert.deepEqual(p3.errors, []); await p3.context().close();
    return page;
  }],
  // ---------- criterion 2 (RS-D5, RS-D6), scenario 1: the one-time offer ----------
  ['AC2, S1: the offer shows once on Home with the exact wording; Yes turns the voice on, shows the note and speaks it; it never comes back', async (vp) => {
    const page = await open(vp, club());
    await home(page); await page.waitForFunction(() => !document.getElementById('raniNote').hidden);
    const n = await noteNow(page);
    assert.equal(n.text, WORDS.ask); assert.deepEqual(n.btns.map((b) => b.t), [WORDS.yes, WORDS.no]);
    n.btns.forEach((b) => assert.ok(b.h >= 44, 'tap target ' + b.h));
    assert.ok(n.box.l >= 0 && n.box.r <= n.vw && n.box.b <= n.vh, 'the note is inside the screen: ' + JSON.stringify(n.box));
    assert.deepEqual(await said(page), [], 'the question itself is not read (the voice is off)');
    assert.ok(!(await savedProf(page)).voiceAsked, 'nothing is saved by showing it');
    await shot(page, 'offer-' + vp.width);
    await page.locator('#raniNote button', { hasText: WORDS.yes }).click();
    await waitSaid(page, 1);
    const n2 = await noteNow(page);
    assert.equal(n2.text, WORDS.note); assert.deepEqual(n2.btns.map((b) => b.t), ['OK']);
    const v = await V(page);
    assert.equal(v.said.length, 1); assert.equal(v.said[0].text, NOTE_SAID); assert.equal(v.said[0].lang, 'en-IN'); assert.equal(v.said[0].rate, 0.9);
    const p = await savedProf(page); assert.equal(p.voice, true); assert.equal(p.voiceAsked, true);
    await shot(page, 'offer-yes-' + vp.width);
    await page.locator('#raniNote button', { hasText: 'OK' }).click(); await settle(page, 200);
    assert.equal(await noteNow(page), null);
    assert.equal((await V(page)).speaking, false, 'the note closed: she stops');
    // the switch in Settings is on
    const rows = await soundRows(page); assert.equal(rows[rows.length - 1].t, WORDS.sw); assert.equal(rows[rows.length - 1].on, 'true'); await closeSet(page);
    // never again: other tabs and back, and after a restart
    await goTab(page, 'path'); await home(page); assert.equal(await noteNow(page), null);
    await reload(page); await home(page); await settle(page, 600); assert.equal(await noteNow(page), null, 'after a restart');
    assert.equal((await said(page)).length, 0, 'a restart reads nothing by itself');
    await allClean(page);
    return page;
  }],
  ['AC2, S5: "Not now" keeps the voice off; the offer never shows again, after a restart too; the Settings switch can still turn it on', async (vp) => {
    const page = await open(vp, prof());
    await home(page); await page.waitForFunction(() => !document.getElementById('raniNote').hidden);
    await page.locator('#raniNote button', { hasText: WORDS.no }).click(); await settle(page, 300);
    assert.equal(await noteNow(page), null, 'no note after "Not now"');
    let p = await savedProf(page); assert.equal(p.voice, false); assert.equal(p.voiceAsked, true);
    assert.deepEqual(await said(page), []);
    await goTab(page, 'path'); await home(page); assert.equal(await noteNow(page), null);
    await reload(page); await home(page); await settle(page, 600); assert.equal(await noteNow(page), null, 'after a restart');
    let rows = await soundRows(page); const r = rows[rows.length - 1];
    assert.equal(r.t, WORDS.sw); assert.equal(r.on, 'false');
    await page.locator('#soundSet [data-act="voice"]').click();
    rows = await page.evaluate(() => [...document.querySelectorAll('#soundSet .switchrow')].map((b) => b.getAttribute('aria-checked'))); assert.equal(rows[rows.length - 1], 'true');
    p = await savedProf(page); assert.equal(p.voice, true);
    assert.deepEqual(await said(page), [], 'turning the switch on says nothing by itself');
    return page;
  }],
  ['AC2 (RS-D5): closing the offer without an answer (Esc, the back button) saves nothing; it is not shown again this session; it comes back at the next app start', async (vp) => {
    const page = await open(vp, club());
    await home(page); await page.waitForFunction(() => !document.getElementById('raniNote').hidden);
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.textContent), WORDS.yes, 'a question takes the keyboard focus, as the level offer');
    await page.keyboard.press('Escape'); await settle(page, 300);
    assert.equal(await noteNow(page), null);
    let p = await savedProf(page); assert.ok(!p.voiceAsked && !p.voice, 'nothing saved');
    await goTab(page, 'path'); await home(page); await settle(page, 300); assert.equal(await noteNow(page), null, 'not again this session');
    await reload(page); await home(page); await page.waitForFunction(() => !document.getElementById('raniNote').hidden);
    assert.equal((await noteNow(page)).text, WORDS.ask, 'back at the next app start');
    assert.equal(await page.evaluate(() => window.__coach.backPressed()), true); await settle(page, 200);
    assert.equal(await noteNow(page), null, 'the phone’s back button closes it too');
    p = await savedProf(page); assert.ok(!p.voiceAsked && !p.voice);
    return page;
  }],
  ['AC2 (RS-D6): the offer shows on Home only, waits behind another note, and never shows over an activity', async (vp) => {
    const page = await open(vp, club());
    await settle(page, 700);
    await home(page); await page.waitForFunction(() => !document.getElementById('raniNote').hidden);
    assert.equal((await noteNow(page)).text, WORDS.ask);
    // leaving Home takes the unanswered offer away (nothing saved)
    await goTab(page, 'path'); await settle(page, 300);
    assert.equal(await noteNow(page), null, 'it is a Home note: it goes when the player leaves Home');
    await goTab(page, 'progress'); await settle(page, 300); assert.equal(await noteNow(page), null, 'not on Progress');
    assert.ok(!(await savedProf(page)).voiceAsked);
    await page.context().close();
    // another note is up: the offer waits its turn
    const p2 = await open(vp, club(), { fake: { voices: [] } }); // no voice known yet
    await home(p2); await p2.evaluate(() => window.__coach.note('Hello there.')); await settle(p2, 200);
    await p2.evaluate((v) => { window.speechSynthesis.getVoices = () => v; window.Voice.probe(); }, EN_IN); await settle(p2, 400);
    assert.equal((await noteNow(p2)).text, 'Hello there.', 'the other note stays');
    await p2.locator('#raniNote button', { hasText: 'OK' }).click(); await p2.waitForFunction((t) => { const e = document.querySelector('#raniNote p'); return e && e.textContent === t; }, WORDS.ask);
    assert.deepEqual(p2.errors, []); await p2.context().close();
    // an activity is open: no offer over it; it shows when the player is back on Home
    const p3 = await open(vp, club(), { fake: { voices: [] } });
    await p3.evaluate(() => window.__coach.startPart('fork', 'learn')); await settle(p3, 300);
    await p3.evaluate((v) => { window.speechSynthesis.getVoices = () => v; window.Voice.probe(); }, EN_IN); await settle(p3, 500);
    assert.equal(await noteNow(p3), null, 'not over a lesson');
    if (PH(vp)) await G.closeX(p3);
    await goTab(p3, 'coach'); await p3.waitForFunction(() => !document.getElementById('raniNote').hidden);
    assert.equal((await noteNow(p3)).text, WORDS.ask);
    assert.deepEqual(p3.errors, []); await p3.context().close();
    return open(vp, asked(club()));
  }],
  // ---------- criterion 3 (RS-D4, RS-D12, RS-D16): the Settings switch ----------
  ['AC3: "Rani reads aloud" is a switch in the Sounds card, last; it turns the voice on and off and is kept after a restart', async (vp) => {
    const page = await open(vp, asked(club()));
    let rows = await soundRows(page);
    assert.deepEqual(rows.map((r) => r.t), ['Sounds', WORDS.sw], 'web: Sounds, then Rani reads aloud');
    assert.deepEqual(rows.map((r) => r.role), ['switch', 'switch']); assert.equal(rows[1].on, 'false'); assert.ok(rows[1].h >= 44);
    await shot(page, 'settings-off-' + vp.width);
    await page.locator('#soundSet [data-act="voice"]').click();
    assert.equal(await page.locator('#soundSet [data-act="voice"]').getAttribute('aria-checked'), 'true');
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.act), 'voice', 'the focus stays on the switch');
    assert.equal((await savedProf(page)).voice, true);
    assert.equal(await page.locator('#soundSet [data-act="sound"]').getAttribute('aria-checked'), 'true', 'RS-D12: Sounds is its own switch');
    await shot(page, 'settings-on-' + vp.width);
    await reload(page);
    rows = await soundRows(page); assert.equal(rows[1].on, 'true', 'kept after a restart');
    await page.locator('#soundSet [data-act="voice"]').click();
    assert.equal((await savedProf(page)).voice, false);
    await reload(page); rows = await soundRows(page); assert.equal(rows[1].on, 'false');
    // RS-D16: the same name whichever coach picture is chosen
    const names = await page.evaluate(() => { const out = []; document.querySelectorAll('#lookSet [data-coach], #settingsSheet [data-coach]').forEach((b) => { b.click(); out.push(document.querySelector('#soundSet [data-act="voice"]').textContent.trim()); }); return out; });
    names.forEach((t) => assert.equal(t, WORDS.sw));
    await page.context().close();
    // Android: Sounds, Vibration, Rani reads aloud
    const p2 = await open(vp, asked(club()), { fake: { android: true, langs: ['en-IN', 'en-US'] } });
    await settle(p2, 500);
    assert.deepEqual((await soundRows(p2)).map((r) => r.t), ['Sounds', 'Vibration', WORDS.sw]);
    assert.deepEqual(p2.errors, []);
    return p2;
  }],
  // ---------- criterion 4, scenario 2: a lesson page ----------
  ['AC4, S2: a lesson page is read once, headline then text; Next stops it at once and reads the next page; Back reads the page again', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.startPart('fork', 'learn'));
    await waitSaid(page, 1); await settle(page, 400);
    let v = await V(page);
    assert.equal(v.said.length, 1, 'once'); assert.equal(v.said[0].text, await line(page, await lessonParts(page)));
    assert.equal(v.said[0].lang, 'en-IN'); assert.equal(v.said[0].rate, 0.9); assert.equal(v.speaking, true);
    const title = await page.evaluate(() => window.__coach.st.ls.unit.title);
    assert.ok(v.said[0].text.startsWith(await line(page, [title])), 'the headline comes first');
    const c0 = v.cancels;
    await lessonNext(page, vp); await waitSaid(page, 2); await settle(page, 300);
    v = await V(page);
    assert.equal(v.said.length, 2); assert.ok(v.cancels > c0, 'the first page was stopped'); assert.equal(v.overlap, 0);
    assert.ok(v.calls.lastIndexOf('stop') < v.calls.lastIndexOf('speak'));
    assert.equal(v.said[1].text, await line(page, await lessonParts(page))); assert.notEqual(v.said[1].text, v.said[0].text);
    await lessonBack(page, vp); await waitSaid(page, 3); await settle(page, 300);
    v = await V(page); assert.equal(v.said.length, 3); assert.equal(v.said[2].text, v.said[0].text, 'back on the first page: read again');
    await shot(page, 'lesson-' + vp.width);
    await allClean(page);
    return page;
  }],
  // ---------- criterion 4, scenario 3: Rani's comment on the player's move ----------
  ['AC4, S3: her comment on the player’s move is read once (headline, text, tip), with moves as words; passing lines and the partner’s line are not', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.newGame()); await openGame(page, vp);
    await settle(page, 300); assert.deepEqual(await said(page), [], 'the start of a game is not her comment on a move');
    await tap(page, 'g1', 'f3'); await graded(page); await waitSaid(page, 1);
    let v = await V(page);
    const fb = await st(page, 'fb');
    assert.equal(v.said.length, 1, 'once: ' + JSON.stringify(v.said.map((x) => x.text)));
    assert.equal(v.said[0].text, await line(page, PH(vp) ? [fb.title, fb.text] : [fb.title, fb.text, fb.tip]), 'the tip line is on the coach card, not in her bubble');
    assert.doesNotMatch(v.said[0].text, /Checking your move|Why the|Engine replied|You played/, 'RS-D11, RS-D17');
    assert.doesNotMatch(v.said[0].text, SAN, 'no move is spelled as notation');
    if (!PH(vp)) { // wide: the coach card is on screen: what is spoken is what it shows
      const dom = await page.evaluate(() => { const g = (id) => document.getElementById(id), tip = g('vTip'); return [g('vTitle').textContent, g('vText').innerHTML, tip.hidden ? '' : tip.innerHTML]; });
      assert.equal(v.said[0].text, await line(page, dom), 'the visible words');
    }
    // a redraw does not read it again: a resize, Settings opened and closed
    const size = page.viewportSize();
    await page.setViewportSize({ width: size.width + 40, height: size.height - 40 }); await settle(page, 300); await page.setViewportSize(size); await settle(page, 300);
    assert.equal((await said(page)).length, 1, 'criterion 7: a redraw');
    // a second move: read again, and the first line is stopped
    const c0 = (await V(page)).cancels;
    await tap(page, 'e2', 'e4'); await graded(page); await waitSaid(page, 2); await settle(page, 300);
    v = await V(page); assert.equal(v.said.length, 2); assert.ok(v.cancels > c0); assert.equal(v.overlap, 0);
    await shot(page, 'game-' + vp.width);
    await allClean(page);
    return page;
  }],
  ['S3: "Good move. Nf3 develops a piece." is heard as "Good move. Knight to f3 develops a piece."', async (vp) => {
    const page = await open(vp, on(club()));
    assert.equal(await line(page, ['Good move.', 'Nf3 develops a piece.']), 'Good move. Knight to f3 develops a piece.');
    assert.equal(await line(page, ['Good move', 'Nf3 develops a piece.']), 'Good move. Knight to f3 develops a piece.');
    return page;
  }],
  ['AC7 (RS-D9): the same words for a new move are read again', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.newGame()); await openGame(page, vp);
    // two graded moves, then both comments forced to the same words would need the engine: the rule is unit tested (rs1.test.js)
    // Here: the same line object redrawn many times is read once, and a new comment is a new line
    await tap(page, 'e2', 'e4'); await graded(page); await waitSaid(page, 1);
    for (let i = 0; i < 3; i++) { await page.evaluate(() => window.dispatchEvent(new Event('resize'))); await settle(page, 120); }
    assert.equal((await said(page)).length, 1);
    await tap(page, 'd2', 'd4'); await graded(page); await waitSaid(page, 2);
    assert.equal((await said(page)).length, 2);
    await allClean(page);
    return page;
  }],
  // ---------- criterion 4, scenario 4: puzzle feedback ----------
  ['AC4, S4: puzzle feedback is read once: a solved puzzle, then a missed one; the puzzle’s opening line and Next are not read; Next stops her', async (vp) => {
    const page = await open(vp, on(club({ puz: { m0: { n: 1, ok: false, t: Date.now() - 3 * 86400000, due: Date.now() - 1000 }, m1: { n: 1, ok: false, t: Date.now() - 3 * 86400000, due: Date.now() - 1000 } } })));
    await page.evaluate(() => window.__coach.trainStart('rated'));
    await page.waitForFunction(() => window.__coach.st.pz && !window.__coach.st.pz.wait); await settle(page, 1200);
    assert.deepEqual(await said(page), [], 'the puzzle’s opening line ("White to move") is not feedback');
    await solvePuzzle(page); await waitSaid(page, 1); await settle(page, 400);
    let v = await V(page); let msg = (await st(page, 'ses')).msg;
    assert.match(msg.title, /^Solved/);
    assert.equal(v.said[v.said.length - 1].text, await line(page, PH(vp) ? [msg.title, msg.text] : [msg.title, msg.text, msg.tip]));
    const heard = v.said.length; assert.ok(v.said.every((x) => !/keep going|Your move again|to move/.test(x.text)), 'passing lines are not read: ' + JSON.stringify(v.said.map((x) => x.text)));
    assert.equal(v.said.filter((x) => /^Solved/.test(x.text)).length, 1, 'once');
    // Next: she stops, the new puzzle's opening line is not read
    const c0 = v.cancels; assert.equal(v.speaking, true);
    await G.nextBtn(page).click(); await page.waitForFunction(() => window.__coach.st.pz && !window.__coach.st.pz.done && !window.__coach.st.pz.wait); await settle(page, 1200);
    v = await V(page); assert.equal(v.speaking, false, 'Next stops her'); assert.ok(v.cancels > c0); assert.equal(v.said.length, heard);
    // a wrong move: "Not quite", with the winning move in words
    const bad = await page.evaluate(() => {
      const z = window.__coach.st.pz, sol = z.p.sol[0], C = new window.Chess(z.g.fen()), ms = C.moves({ verbose: true }).filter((m) => m.from + m.to !== sol.slice(0, 4) && !m.promotion);
      // a quiet move that is surely wrong: one that is not a capture or a check, when there is one
      const q = ms.filter((m) => !m.captured && m.san.indexOf('+') < 0 && m.san.indexOf('#') < 0)[0] || ms[0]; return q.from + q.to;
    });
    await page.locator('#board .sq[data-sq="' + bad.slice(0, 2) + '"]').click(); await page.locator('#board .sq[data-sq="' + bad.slice(2, 4) + '"]').click();
    await page.waitForFunction(() => window.__coach.st.pz.done, null, { timeout: 60000 }); await settle(page, 500);
    msg = (await st(page, 'ses')).msg; v = await V(page);
    assert.equal(v.said.length, heard + 1, 'the new feedback, once');
    const tv = await tipVis(page); if (!PH(vp)) assert.equal(tv, !!msg.tip);
    assert.equal(v.said[heard].text, await line(page, tv ? [msg.title, msg.text, msg.tip] : [msg.title, msg.text]));
    if (/^Not quite/.test(msg.title)) { assert.match(v.said[heard].text, NOTQ); assert.equal(/review list tomorrow\.$/.test(v.said[heard].text), tv, 'the tip line comes last, where it shows (the card)'); }
    await shot(page, 'puzzle-' + vp.width);
    await allClean(page);
    return page;
  }],
  // The rated set deals a puzzle at random, so the case above meets a quiet pawn move ("e4.") only now and then: here it is dealt on purpose
  ['AC4: a missed puzzle whose winning move is a quiet pawn move: "The winning move was e4."', async (vp) => {
    const page = await open(vp, on(club()));
    const want = await page.evaluate(() => {
      const c = window.__coach, r = c.getProf().rating, pool = c.PZ.filter((p) => !p.hand && Math.abs(p.rating - r) <= 120);
      const k = pool.findIndex((p) => { const m = new window.Chess(p.fen).move({ from: p.sol[0].slice(0, 2), to: p.sol[0].slice(2, 4) }); return m && /^[a-h][1-8]$/.test(m.san); });
      const real = Math.random; Math.random = () => (k + 0.5) / pool.length; c.trainStart('rated'); Math.random = real;
      return pool[k].id;
    });
    await page.waitForFunction(() => window.__coach.st.pz && !window.__coach.st.pz.wait); await settle(page, 600);
    assert.equal(await page.evaluate(() => window.__coach.st.pz.p.id), want, 'the quiet pawn move puzzle was dealt');
    const bad = await page.evaluate(() => {
      const z = window.__coach.st.pz, sol = z.p.sol[0], ms = new window.Chess(z.g.fen()).moves({ verbose: true }).filter((m) => m.from + m.to !== sol.slice(0, 4) && !m.promotion);
      const q = ms.filter((m) => !m.captured && m.san.indexOf('+') < 0 && m.san.indexOf('#') < 0)[0] || ms[0]; return q.from + q.to;
    });
    await page.locator('#board .sq[data-sq="' + bad.slice(0, 2) + '"]').click(); await page.locator('#board .sq[data-sq="' + bad.slice(2, 4) + '"]').click();
    await page.waitForFunction(() => window.__coach.st.pz.done, null, { timeout: 60000 }); await settle(page, 500);
    const msg = (await st(page, 'ses')).msg, v = await V(page);
    assert.match(msg.title, /^Not quite/); assert.equal(v.said.length, 1, 'read once');
    assert.match(v.said[0].text, /^Not quite\. The winning move was [a-h][1-8]\. /);
    assert.match(v.said[0].text, NOTQ);
    await allClean(page);
    return page;
  }],
  ['AC4: the daily puzzle’s feedback is read once', async (vp) => {
    const page = await open(vp, on(club({ daily: { d: dkey(0), id: 'm0', r: null, n: 0 } })));
    await home(page);
    await page.locator('#dailyCard button').click();
    await page.waitForFunction(() => { const s = window.__coach.st.ses; return s && s.opts && s.opts.daily && window.__coach.st.pz && !window.__coach.st.pz.wait; });
    await settle(page, 400);
    await solvePuzzle(page); await waitSaid(page, 1); await settle(page, 500);
    const v = await V(page), msg = (await st(page, 'ses')).msg;
    assert.equal(v.said.filter((x) => /^Solved/.test(x.text)).length, 1); assert.equal(v.said[v.said.length - 1].text, await line(page, PH(vp) ? [msg.title, msg.text] : [msg.title, msg.text, msg.tip]));
    await allClean(page);
    return page;
  }],
  ['AC4: an endgame drill’s result is read once; its "Your move" lines are not', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.startPart('kq', 'apply'));
    await page.waitForFunction(() => window.__coach.st.mode === 'drill' && !window.__coach.st.busy);
    await settle(page, 300); assert.deepEqual(await said(page), []);
    await page.evaluate(() => { window.__coach.st.dr.g.load('7k/8/6K1/8/8/8/8/Q7 w - - 0 1'); });
    await page.locator('#board .sq[data-sq="a1"]').click(); await page.locator('#board .sq[data-sq="a8"]').click();
    await page.waitForFunction(() => window.__coach.st.dr.done); await waitSaid(page, 1); await settle(page, 600);
    const v = await V(page), msg = (await st(page, 'ses')).msg;
    assert.equal(v.said.length, 1); assert.equal(v.said[0].text, await line(page, [msg.title, msg.text])); assert.match(v.said[0].text, /^Checkmate in \d+ moves!/);
    await allClean(page);
    return page;
  }],
  // ---------- criterion 4: a review comment ----------
  ['AC4: a review comment on the player’s move is read once per step (headline, text, tip); the partner’s move and the start are not (RS-D17)', async (vp) => {
    const page = await open(vp, on(club()), { game: REVIEW });
    await openGame(page, vp);
    await page.locator('#reviewBtn').click(); await page.waitForFunction(() => window.__coach.st.mode === 'review'); await settle(page, 400);
    // a review opens on the last move (the partner's here): nothing is read
    assert.deepEqual(await said(page), []);
    await page.locator('#navFirst').click(); await settle(page, 300);
    assert.deepEqual(await said(page), [], 'the start of the game');
    await page.locator('#navNext').click(); await waitSaid(page, 1); await settle(page, 300);
    let v = await V(page);
    assert.equal(v.said.length, 1); assert.equal(v.said[0].text, ('Best move. A strong first move. It takes the center.' + ((await tipVis(page)) ? ' Next: bring a knight out.' : '')).replace('Best move', await page.evaluate(() => document.getElementById('vTitle').textContent)));
    const c0 = v.cancels;
    await page.locator('#navNext').click(); await settle(page, 400); // the partner's move
    v = await V(page); assert.equal(v.said.length, 1, 'the partner’s move is not read'); assert.ok(v.cancels > c0, 'and the old line stops'); assert.equal(v.speaking, false);
    await page.locator('#navNext').click(); await waitSaid(page, 2); await settle(page, 300);
    v = await V(page); assert.equal(v.said.length, 2); assert.match(v.said[1].text, /Knight to f3 develops a piece\.$/);
    await page.evaluate(() => window.dispatchEvent(new Event('resize'))); await settle(page, 200); assert.equal((await said(page)).length, 2, 'a redraw');
    await shot(page, 'review-' + vp.width);
    await allClean(page);
    return page;
  }],
  // ---------- criterion 5 (RS-D2, RS-D11, RS-D17): nothing else ----------
  ['AC5: Home, Learn, Train, Progress, Settings, her small notes, a hint, a set’s end card and the tip slot are never read', async (vp) => {
    const page = await open(vp, on(club()));
    await settle(page, 400);
    for (const t of ['coach', 'path', 'train', 'progress', 'play', 'coach']) { await goTab(page, t); await settle(page, 250); }
    await page.evaluate(() => window.__coach.openSettings()); await settle(page, 200); await closeSet(page);
    await page.evaluate(() => window.__coach.note('Welcome back.')); await settle(page, 300);
    await page.locator('#raniNote button', { hasText: 'OK' }).click();
    assert.deepEqual(await said(page), [], 'tabs, Settings and a small note');
    // a hint in a game
    await page.evaluate(() => window.__coach.newGame()); await openGame(page, vp);
    await page.locator('#hintBtn').click(); await page.waitForFunction(() => /^Hint 1/.test((window.__coach.st.fb || {}).title || ''), null, { timeout: 60000 }); await settle(page, 300);
    assert.deepEqual(await said(page), [], 'a hint is not her comment on a move');
    // a board drill's quick lines and a set's end card
    await page.evaluate(() => window.__coach.startPart('board', 'practice'));
    await page.waitForFunction(() => window.__coach.st.sq); await settle(page, 300);
    for (let i = 0; i < 12; i++) {
      const done = await page.evaluate(() => !window.__coach.st.ses || window.__coach.st.ses.finished); if (done) break;
      const t = await page.evaluate(() => window.__coach.st.sq && !window.__coach.st.sq.done ? window.__coach.st.sq.target : null);
      if (t) await page.locator('#board .sq[data-sq="' + t + '"]').click();
      await settle(page, 750);
    }
    await page.waitForFunction(() => window.__coach.st.ses && window.__coach.st.ses.finished, null, { timeout: 20000 }); await settle(page, 400);
    assert.deepEqual(await said(page), [], 'a board drill’s quick lines and the set’s end card');
    return page;
  }],
  // ---------- criterion 8 (RS-D10), scenarios 6 and 7: she stops ----------
  ['AC8, S6: opening Settings stops her; closing Settings does not start the line again', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(page, 1); await settle(page, 200);
    assert.equal((await V(page)).speaking, true);
    await page.locator(PH(vp) ? '#actGear' : '#settingsBtn').click(); await settle(page, 200);
    let v = await V(page); assert.equal(v.speaking, false, 'Settings: she stops'); assert.ok(v.cancels >= 1);
    await closeSet(page); await settle(page, 400);
    v = await V(page); assert.equal(v.said.length, 1, 'not started again'); assert.equal(v.speaking, false);
    // the next page is read as normal
    await lessonNext(page, vp); await waitSaid(page, 2);
    return page;
  }],
  ['AC8, S7: turning the switch off stops her at once and she reads nothing more, after a restart too; move sounds still play (RS-D12)', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(page, 1);
    await page.evaluate(() => window.__coach.openSettings());
    // (Settings already stopped her: speak again under it to see the switch itself stop her)
    await page.evaluate(() => window.Voice.say('test' + Date.now(), ['Still talking'])); assert.equal((await V(page)).speaking, true);
    await page.locator('#soundSet [data-act="voice"]').click();
    let v = await V(page); assert.equal(v.speaking, false, 'the switch stops her'); assert.equal((await savedProf(page)).voice, false);
    await closeSet(page); const n = v.said.length;
    await lessonNext(page, vp); await settle(page, 400); assert.equal((await said(page)).length, n, 'nothing more');
    await reload(page);
    await page.evaluate(() => window.__coach.startPart('pin', 'learn')); await settle(page, 500);
    assert.deepEqual(await said(page), [], 'after a restart too');
    // a move still sounds
    await page.evaluate(() => window.__coach.newGame()); await openGame(page, vp);
    const a0 = await page.evaluate(() => window.__au.starts);
    await tap(page, 'e2', 'e4'); await settle(page, 300);
    assert.ok((await page.evaluate(() => window.__au.starts)) > a0, 'the move sound played');
    assert.deepEqual(await said(page), []);
    return page;
  }],
  ['AC8: she stops when the player leaves the screen (Close on a phone, another tab on a wide screen), and is not started again by coming back', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(page, 1); await settle(page, 200);
    assert.equal((await V(page)).speaking, true);
    if (PH(vp)) await G.closeX(page); else await goTab(page, 'progress');
    await settle(page, 300);
    let v = await V(page); assert.equal(v.speaking, false, 'left the screen: she stops'); assert.equal(v.said.length, 1);
    if (PH(vp)) { await goTab(page, 'path'); await page.locator('#resumePath .rs-go').click(); } else await goTab(page, 'path');
    await settle(page, 500);
    v = await V(page); assert.equal(v.said.length, 1, 'back on the same page: not read again'); assert.equal(v.speaking, false);
    return page;
  }],
  ['AC8: she stops when the app goes to the background, says nothing there, and does not start again on return', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(page, 1);
    await hide(page, true); await settle(page, 200);
    let v = await V(page); assert.equal(v.speaking, false); assert.ok(v.cancels >= 1);
    await hide(page, false); await settle(page, 400);
    v = await V(page); assert.equal(v.said.length, 1); assert.equal(v.speaking, false);
    return page;
  }],
  // ---------- criterion 9 (RS-D3) ----------
  ['AC9: Indian English when the browser has it, else another English voice, at 0.9', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(page, 1);
    let v = (await V(page)).said[0]; assert.deepEqual([v.lang, v.voice, v.rate], ['en-IN', 'Rishi', 0.9]);
    await page.context().close();
    const p2 = await open(vp, on(club()), { fake: { voices: [{ lang: 'de-DE', name: 'Anna', default: true }, { lang: 'en-GB', name: 'Daniel' }, { lang: 'ta-IN', name: 'Vani' }] } });
    await p2.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(p2, 1);
    v = (await V(p2)).said[0]; assert.deepEqual([v.lang, v.voice, v.rate], ['en-GB', 'Daniel', 0.9]);
    return p2;
  }],
  // ---------- criterion 10 (RS-D13), scenarios 9 and 10 ----------
  ['AC10, S9: no speech at all, or no English voice: no switch, no offer, nothing spoken, no error; a saved "on" does nothing', async (vp) => {
    for (const fake of [{ none: true }, { voices: [{ lang: 'hi-IN', name: 'Lekha', default: true }, { lang: 'ta-IN', name: 'Vani' }] }, { voices: [] }, { android: true, langs: ['hi-IN', 'ta-IN'] }, { android: true, noPlugin: true }, { android: true, langs: null }]) {
      const page = await open(vp, club({ voice: true }), { fake });
      await home(page); await settle(page, 800);
      assert.equal(await noteNow(page), null, 'no offer: ' + JSON.stringify(fake));
      const rows = (await soundRows(page)).map((r) => r.t);
      assert.deepEqual(rows, fake.android ? ['Sounds', 'Vibration'] : ['Sounds'], 'no switch: ' + JSON.stringify(fake));
      await closeSet(page);
      await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await settle(page, 400);
      await lessonNext(page, vp); await settle(page, 300);
      assert.deepEqual(await said(page), []);
      assert.deepEqual(page.errors, [], JSON.stringify(fake)); assert.deepEqual(page.outside, []);
      await page.context().close();
    }
    return open(vp, asked(club()));
  }],
  ['AC10, S10: the speech fails in the middle of a line: nothing shows, nothing breaks, the next line is tried as normal (web and Android)', async (vp) => {
    for (const fake of [{ failSpeak: true }, { android: true, langs: ['en-IN'], failSpeak: true }]) {
      const page = await open(vp, on(club()), { fake });
      await settle(page, 500);
      const before = await page.evaluate(() => document.body.innerText);
      await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(page, 1); await settle(page, 300);
      assert.equal(await noteNow(page), null, 'no note about it');
      assert.equal(await page.evaluate(() => window.Voice.talking()), false);
      await lessonNext(page, vp); await waitSaid(page, 2); await settle(page, 200);
      assert.equal((await said(page)).length, 2, 'the next line was tried');
      assert.ok(await page.evaluate(() => window.Voice.log.some((x) => x.kind === 'error')));
      assert.ok(before.length > 0); assert.deepEqual(page.errors, [], JSON.stringify(fake)); assert.deepEqual(page.dialogs, []);
      await page.context().close();
    }
    return open(vp, asked(club()));
  }],
  // ---------- criterion 11 (RS-D12): sounds, the buzz and the cheer as before ----------
  ['AC11: with the voice on, a move still sounds and a solved puzzle still cheers; with Sounds off she still speaks', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.newGame()); await openGame(page, vp);
    const a0 = await page.evaluate(() => window.__au.starts);
    await tap(page, 'e2', 'e4'); await graded(page); await waitSaid(page, 1);
    assert.ok((await page.evaluate(() => window.__au.starts)) > a0, 'the move sound');
    assert.ok((await page.evaluate(() => window.Delight.log.filter((x) => x.kind === 'move').length)) >= 1);
    await page.evaluate(() => window.__coach.trainStart('rated')); await page.waitForFunction(() => window.__coach.st.pz && !window.__coach.st.pz.wait);
    await solvePuzzle(page); await settle(page, 900);
    const k = await page.evaluate(() => window.Delight.log.map((x) => x.kind));
    assert.equal(k.filter((x) => x === 'cheer').length, 1, 'the cheer'); assert.equal(k.filter((x) => x === 'chime').length, 1, 'the chime');
    await page.context().close();
    const p2 = await open(vp, on(club({ sound: false })));
    await p2.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(p2, 1);
    assert.equal(await p2.evaluate(() => window.__au.starts), 0, 'Sounds off: no sound'); assert.equal((await said(p2)).length, 1, 'and she still speaks');
    return p2;
  }],
  // ---------- scenario 8: a Beginner hears the plain words they see ----------
  ['S8: a Beginner hears the same plain words they see, with no notation and no "Stockfish" or "engine"', async (vp) => {
    const page = await open(vp, on(prof()));
    await page.evaluate(() => window.__coach.newGame()); await openGame(page, vp);
    await tap(page, 'g1', 'f3'); await graded(page); await waitSaid(page, 1); await settle(page, 300);
    const v = await V(page);
    assert.equal(v.said.length, 1);
    assert.doesNotMatch(v.said[0].text, SAN); assert.doesNotMatch(v.said[0].text, /Stockfish|[Ee]ngine/);
    if (!PH(vp)) {
      const dom = await page.evaluate(() => { const g = (id) => document.getElementById(id), tip = g('vTip'); return [g('vTitle').textContent, g('vText').innerHTML, tip.hidden ? '' : tip.innerHTML]; });
      assert.equal(v.said[0].text, await line(page, dom), 'the words on the coach card');
    } else {
      const bub = await page.evaluate(() => { const b = document.querySelector('#coachStrip .bub'); return b ? b.textContent : ''; });
      const words = v.said[0].text.split(/[.!?]/)[0];
      assert.ok(bub.indexOf(words) > -1, 'her bubble shows what she says: "' + words + '" in "' + bub + '"');
    }
    await allClean(page);
    return page;
  }],
  // ---------- the Android path (RS-D15): the plugin ----------
  ['Android: the offer, Yes and a lesson through the plugin: en-IN, 0.9, one line at a time; the app going to the background (pause) stops her', async (vp) => {
    const page = await open(vp, club(), { fake: { android: true, langs: ['hi-IN', 'en-US', 'en-IN'] } });
    await home(page); await page.waitForFunction(() => !document.getElementById('raniNote').hidden);
    assert.equal((await noteNow(page)).text, WORDS.ask);
    await page.locator('#raniNote button', { hasText: WORDS.yes }).click(); await waitSaid(page, 1);
    let v = await V(page);
    assert.deepEqual(v.said[0], Object.assign({}, v.said[0], { text: NOTE_SAID, lang: 'en-IN', rate: 0.9, queue: 0 }));
    await page.locator('#raniNote button', { hasText: 'OK' }).click();
    await page.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(page, 2); await settle(page, 200);
    await lessonNext(page, vp); await waitSaid(page, 3); await settle(page, 200);
    v = await V(page); assert.equal(v.overlap, 0); assert.equal(v.said.length, 3); assert.equal(v.said[2].lang, 'en-IN'); assert.equal(v.said[2].rate, 0.9);
    assert.equal(v.speaking, true);
    assert.ok(await page.evaluate(() => (window.__app.pause || []).length >= 1), 'the app listens for pause');
    await page.evaluate(() => window.__app.pause.forEach((f) => f())); await settle(page, 100);
    assert.equal((await V(page)).speaking, false, 'pause: she stops');
    await page.evaluate(() => (window.__app.resume || []).forEach((f) => f())); await settle(page, 300);
    assert.equal((await said(page)).length, 3, 'resume does not start her again');
    await page.context().close();
    // no Indian English on the phone: its other English voice
    const p2 = await open(vp, on(club()), { fake: { android: true, langs: ['en-US', 'es-ES'] } });
    await settle(p2, 500);
    await p2.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(p2, 1);
    assert.equal((await V(p2)).said[0].lang, 'en-US'); assert.equal((await V(p2)).said[0].rate, 0.9);
    await allClean(p2);
    return p2;
  }],
  // ---------- fix round 1 ----------
  ['Fix 1: with a game in progress the first lesson page is read: through the seam, and through real taps (Learn, the lesson, Start)', async (vp) => {
    const page = await open(vp, on(club()), { game: game(['e4', 'e5', 'Nf3', 'Nc6']) });
    await settle(page, 400);
    await page.evaluate(() => window.__coach.startPart('fork', 'learn'));
    await waitSaid(page, 1); await settle(page, 500);
    let v = await V(page);
    assert.equal(v.said.length, 1); assert.equal(v.said[0].text, await line(page, await lessonParts(page)));
    assert.equal(v.speaking, true, 'and she is not cut off: ' + JSON.stringify(await page.evaluate(() => window.Voice.log.map((x) => x.kind))));
    await page.context().close();
    const p2 = await open(vp, on(club()), { game: game(['e4', 'e5', 'Nf3', 'Nc6']) });
    await settle(p2, 400);
    await goTab(p2, 'path');
    await settle(p2, 300);
    await p2.locator('#levels [data-unit="kq"]').click(); // the player's own level is open in the list
    await p2.locator('#unitView [data-part="learn"]').first().click();
    await p2.waitForFunction(() => window.__coach.st.mode === 'lesson');
    await waitSaid(p2, 1); await settle(p2, 500);
    v = await V(p2);
    assert.equal(v.said.length, 1); assert.equal(v.said[0].text, await line(p2, await lessonParts(p2))); assert.equal(v.speaking, true);
    await lessonNext(p2, vp); await waitSaid(p2, 2); await settle(p2, 300);
    assert.equal((await V(p2)).speaking, true);
    await allClean(p2);
    return p2;
  }],
  ['Fix 2 (AC8): she stops when the player leaves a review or a lesson for the game (Resume game on a wide screen, Close on a phone)', async (vp) => {
    // a review opened in the middle of a game
    const page = await open(vp, on(club()), { game: REVIEW });
    await openGame(page, vp);
    await page.locator('#reviewBtn').click(); await page.waitForFunction(() => window.__coach.st.mode === 'review');
    await page.locator('#navFirst').click(); await page.locator('#navNext').click(); await waitSaid(page, 1); await settle(page, 200);
    assert.equal((await V(page)).speaking, true);
    if (PH(vp)) await G.closeX(page); else await page.locator('#modeExit').click();
    await settle(page, 300);
    let v = await V(page); assert.equal(v.speaking, false, 'left the review: she stops'); assert.equal(v.said.length, 1);
    await page.context().close();
    // a lesson page, then back to the game
    const p2 = await open(vp, on(club()), { game: REVIEW });
    await p2.evaluate(() => window.__coach.startPart('fork', 'learn')); await waitSaid(p2, 1); await settle(p2, 400);
    assert.equal((await V(p2)).speaking, true);
    if (PH(vp)) await G.closeX(p2); else { await goTab(p2, 'play'); const b = p2.locator('#modeExit'); if (await b.isVisible()) await b.click(); }
    await settle(p2, 300);
    v = await V(p2); assert.equal(v.speaking, false, 'left the lesson: she stops'); assert.equal(v.said.length, 1);
    return p2;
  }],
  ['Fix 3 (RS-D18): any use of the switch is the answer to the offer', async (vp) => {
    const page = await open(vp, club());
    await home(page); await page.waitForFunction(() => !document.getElementById('raniNote').hidden);
    await page.keyboard.press('Escape'); await settle(page, 200);
    await page.evaluate(() => window.__coach.openSettings());
    await page.locator('#soundSet [data-act="voice"]').click(); await page.locator('#soundSet [data-act="voice"]').click();
    let p = await savedProf(page); assert.equal(p.voice, false); assert.equal(p.voiceAsked, true, 'on then off: asked');
    await closeSet(page);
    await reload(page); await home(page); await settle(page, 700);
    assert.equal(await noteNow(page), null, 'no offer after a restart');
    await page.context().close();
    // the offer is up, Settings is opened over it, the switch is turned on
    const p2 = await open(vp, club());
    await home(p2); await p2.waitForFunction(() => !document.getElementById('raniNote').hidden);
    await p2.evaluate(() => window.__coach.openSettings());
    await p2.locator('#soundSet [data-act="voice"]').click();
    await closeSet(p2); await settle(p2, 300);
    assert.equal(await noteNow(p2), null, 'the offer is gone');
    p = await savedProf(p2); assert.equal(p.voice, true); assert.equal(p.voiceAsked, true);
    assert.deepEqual(await said(p2), []);
    return p2;
  }],
  ['Fix 5 (RS-D7): in a review a Beginner on a phone hears the headline in her bubble; the tip is read only where it shows', async (vp) => {
    const page = await open(vp, on(prof()), { game: REVIEW });
    await openGame(page, vp);
    await page.locator('#reviewBtn').click(); await page.waitForFunction(() => window.__coach.st.mode === 'review');
    await page.locator('#navFirst').click(); await page.locator('#navNext').click(); await waitSaid(page, 1); await settle(page, 300);
    const t = (await said(page))[0];
    const tipShown = await page.evaluate(() => { const e = document.getElementById('vTip'), b = document.getElementById('coachStrip'); return !!(e && !e.hidden && e.getClientRects().length); }); // fix round 2: read wherever the tip line is on screen
    assert.equal(/Next: bring a knight out\.$/.test(t), tipShown, 'the tip is read only where it shows: ' + t);
    if (PH(vp)) {
      const bub = await page.evaluate(() => { const b = document.querySelector('#coachStrip .bub'); return [b.querySelector('b').textContent, b.querySelector('span').innerHTML]; });
      const tip = await page.evaluate(() => { const e = document.getElementById('vTip'); return e && !e.hidden && e.getClientRects().length ? e.innerHTML : ''; });
      assert.equal(t, await line(page, tip ? bub.concat([tip]) : bub), 'her bubble, word for word, then the tip line under the board when it is on screen');
      assert.match(t, /^You moved /);
    } else {
      const dom = await page.evaluate(() => { const g = (id) => document.getElementById(id), tip = g('vTip'); return [g('vTitle').textContent, g('vText').innerHTML, tip.hidden ? '' : tip.innerHTML]; });
      assert.equal(t, await line(page, dom), 'the coach card, word for word');
    }
    await allClean(page);
    return page;
  }],
  // OT-D23 (opening trainer part 2) reverses fix 7 for this one message: after a correct book move Rani says her reason for the
  // move, and that reason is read aloud, once. She reads the reason only, not the "Book move" headline.
  ['OT-D23 (was fix 7): the opening drill’s reason after a book move is read, without its "Book move" headline', async (vp) => {
    const page = await open(vp, on(club()));
    await page.evaluate(() => window.__coach.startPart('rep', 'apply'));
    await page.waitForFunction(() => window.__coach.st.mode === 'book' && window.__coach.st.bk && !window.__coach.st.bk.wait); await settle(page, 300);
    const mv = await page.evaluate(() => { const B = window.__coach.st.bk, C = new window.Chess(B.g.fen()), m = C.move(B.line.moves[B.ply]); return m.from + m.to; });
    await page.locator('#board .sq[data-sq="' + mv.slice(0, 2) + '"]').click(); await page.locator('#board .sq[data-sq="' + mv.slice(2, 4) + '"]').click();
    await page.waitForFunction(() => window.__coach.st.bk.ply >= 2 && !window.__coach.st.bk.wait); await settle(page, 600);
    const why = await page.evaluate(() => { const B = window.__coach.st.bk; return B.line.why[0]; }), heard = await said(page);
    assert.ok(why && why.length > 10, 'the line has a reason for its first move');
    assert.deepEqual(heard, [await line(page, [why])], 'the reason, once, still once after the other side’s reply');
    assert.ok(!/book move/i.test(heard[0]), 'not the headline');
    return page;
  }],
  // ---------- criterion 13: phones and wide, light and dark ----------
  ['AC13: light and dark: the offer and the switch are readable, inside the screen, with 44px tap targets', async (vp) => {
    for (const scheme of ['light', 'dark']) {
      const page = await open(vp, club());
      await page.emulateMedia({ colorScheme: scheme });
      await home(page); await page.waitForFunction(() => !document.getElementById('raniNote').hidden);
      const n = await noteNow(page);
      assert.ok(n.box.l >= 0 && n.box.r <= n.vw && n.box.b <= n.vh && n.box.t >= 0, scheme + ' ' + JSON.stringify(n.box));
      n.btns.forEach((b) => assert.ok(b.h >= 44));
      const c = await page.evaluate(() => { const p = document.querySelector('#raniNote p'), cs = getComputedStyle(p), bg = getComputedStyle(document.getElementById('raniNote')).backgroundColor; return { fg: cs.color, bg, sw: document.documentElement.scrollWidth, vw: window.innerWidth }; });
      assert.notEqual(c.fg, c.bg); assert.ok(c.sw <= c.vw, 'no sideways scroll');
      await shot(page, 'offer-' + scheme + '-' + vp.width);
      await page.locator('#raniNote button', { hasText: WORDS.no }).click();
      const rows = await soundRows(page); assert.ok(rows[rows.length - 1].h >= 44); assert.equal(rows[rows.length - 1].t, WORDS.sw);
      const sw = await page.evaluate(() => { const b = document.querySelector('#soundSet [data-act="voice"]').getBoundingClientRect(); return { l: b.left, r: b.right, vw: window.innerWidth }; });
      assert.ok(sw.l >= 0 && sw.r <= sw.vw);
      await shot(page, 'settings-' + scheme + '-' + vp.width);
      assert.deepEqual(page.errors, []); assert.deepEqual(page.outside, []);
      await page.context().close();
    }
    return open(vp, asked(club()));
  }]
];

G.run(cases, VIEWPORTS, ONLY);
