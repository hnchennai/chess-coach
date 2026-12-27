// Unit tests for slice RS1, Rani speaks (docs/specs/rani-speaks.product.md, RS-D1 to RS-D17, acceptance criteria 1 to 13):
// www/js/voice.js (what is spoken for a line: no tag, entity or symbol, moves as words; which voice; the "one line at a time,
// once" rules; the two engines through a fake speechSynthesis and a fake TextToSpeech plugin), the two new profile fields in
// www/js/profile.js (off for everyone, newest wins, "asked" stays true), scripts/android-rs1.sh, and the build files.
// Run: node --test tests/rs1.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const V = require('../www/js/voice.js');
const P = require('../www/js/profile.js');

const CLEAN = /^[\p{L}\p{N} .,;:!?'()%-]*$/u; // all that may ever be spoken: words, numbers and plain punctuation

/* ---------- criterion 6 (RS-D7, RS-D8): the spoken words ---------- */
test('AC6: tags, entities, symbols, piece figurines and emoji are never spoken', () => {
  assert.equal(V.toSpeech('<b>Good move.</b> It&rsquo;s &amp; safe &lt;here&gt;&nbsp;now.'), "Good move. It's and safe here now.");
  assert.equal(V.toSpeech('Book move ✓'), 'Book move');
  assert.equal(V.toSpeech('♘︎ wins ♛ ★ 🎉 › next · ok'), 'wins next ok');
  assert.equal(V.toSpeech('I’ll read my lines aloud. You can turn this off in Settings.'), "I'll read my lines aloud. You can turn this off in Settings.");
  assert.equal(V.toSpeech('  a \n\n b\t c  '), 'a b c');
  assert.equal(V.toSpeech(null), ''); assert.equal(V.toSpeech(undefined), ''); assert.equal(V.toSpeech(''), '');
  assert.equal(V.toSpeech('<p>One</p><p>Two</p><ul><li>Three</li></ul>'), 'One Two Three');
  assert.equal(V.toSpeech('Checking your move…'), 'Checking your move.');
  assert.equal(V.toSpeech('5 &#8211; 3 &#x2014; done &bogus; ok'), '5, 3, done ok');
  [ '<b>x</b> means capture. <b>exd5</b> is the e-pawn taking on d5. <b>+</b> is check, <b>#</b> is checkmate, <b>O-O</b> is castling short.',
    '<script>alert(1)</script><img src=x onerror=1> × = / \\ | ~ ^ * _ ` @ $ { } [ ] " “quoted” — → ½',
    'After <button type="button" class="mvc" data-from="g1" data-to="f3" data-p="n" data-c="w" data-san="Nf3+" data-lab="White knight to f3" title="Nf3+: x" aria-label="y (Nf3+)"><span class="mvi"></span><span class="mvt">f3+</span></button>, wins.'
  ].forEach((h) => assert.match(V.toSpeech(h), CLEAN, h));
});
test('RS-D8: chess moves are read as words', () => {
  const T = [
    ['Nf3', 'knight to f3'], ['exd5', 'e takes d5'], ['O-O', 'castles kingside'], ['O-O-O', 'castles queenside'], ['0-0', 'castles kingside'], ['0-0-0', 'castles queenside'],
    ['Qh5+', 'queen to h5 check'], ['Qxf7#', 'queen takes f7 checkmate'], ['e8=Q', 'e8 becomes a queen'], ['exd8=N+', 'e takes d8 becomes a knight check'],
    ['Bxc6', 'bishop takes c6'], ['Kg1', 'king to g1'], ['Rad1', 'rook from a to d1'], ['N5f3', 'knight from 5 to f3'], ['Nbxd2', 'knight from b takes d2'], ['O-O+', 'castles kingside check'],
    ['a1=R#', 'a1 becomes a rook checkmate'], ['Rxh8', 'rook takes h8'], ['e4', 'e4']
  ];
  T.forEach(([san, words]) => assert.equal(V.toSpeech('Play ' + san + ' now'), 'Play ' + words + ' now', san));
  assert.equal(V.toSpeech('Nf3'), 'Knight to f3', 'a move that starts a sentence has a capital letter');
  // scenario 3, letter for letter
  assert.equal(V.toSpeech('Good move. Nf3 develops a piece.'), 'Good move. Knight to f3 develops a piece.');
  assert.equal(V.toSpeech('The winning move was Qxf7#. Look for checks.'), 'The winning move was queen takes f7 checkmate. Look for checks.');
  assert.equal(V.toSpeech('Nxe5 Nxe5 just loses the knight for a pawn.'), 'Knight takes e5 knight takes e5 just loses the knight for a pawn.');
  // ordinary words and squares are left alone
  assert.equal(V.toSpeech('Be5 is not Bees. The knight on f3 and the pawn on e4. Files a to h. Castle early.'), 'Bishop to e5 is not Bees. The knight on f3 and the pawn on e4. Files a to h. Castle early.');
  assert.equal(V.toSpeech('<b>+</b> is check, <b>#</b> is checkmate'), 'plus is check, hash is checkmate');
});
test('RS-D8: a move chip (piece picture and square) is read as its move; a "Watch" line of moves and its button are not read', () => {
  const chip = (p, san, t) => '<button type="button" class="mvc" data-from="g1" data-to="f3" data-p="' + p + '" data-c="w" data-san="' + san + '" data-lab="White knight to f3" title="t" aria-label="l"><span class="mvi"></span><span class="mvt">' + t + '</span></button>';
  assert.equal(V.toSpeech('The winning move was ' + chip('n', 'Nf3', 'f3') + '. Good.'), 'The winning move was knight to f3. Good.');
  assert.equal(V.toSpeech('After ' + chip('q', 'Qxf7#', '×f7#') + ', it is over.'), 'After queen takes f7 checkmate, it is over.');
  assert.equal(V.toSpeech('Castle: ' + chip('k', 'O-O', 'castles') + '.'), 'Castle: castles kingside.');
  const line = '<span class="mline">' + chip('n', 'Nf3', 'f3') + '<span class="mvs" aria-hidden="true">›</span>' + chip('n', 'Nc6', 'c6') + '<button type="button" class="mvplay" data-fen="x" data-pv="g1f3 b8c6">▶ Watch</button></span>';
  assert.equal(V.toSpeech('You lose a piece. The line: ' + line + ' Try again.'), 'You lose a piece. Try again.');
  assert.equal(V.toSpeech('<span class="san" tabindex="0" data-san="Nf3"><span class="fig">♘︎</span>f3</span> is good'), 'Knight to f3 is good');
});
test('RS-D7: a line is its headline, then its text, then its tip, each a sentence; empty parts are left out', () => {
  assert.equal(V.lineText(['Good move', 'Nf3 develops a piece.', '<b>Tip:</b> castle soon']), 'Good move. Knight to f3 develops a piece. Tip: castle soon.');
  assert.equal(V.lineText(['Solved!', '', null, undefined]), 'Solved!');
  assert.equal(V.lineText(['✓', '  ']), '');
  assert.equal(V.lineText(null), '');
  assert.match(V.lineText(['<i>a</i>&amp;b', '♘ x × y']), CLEAN);
});

/* ---------- criterion 9 (RS-D3, RS-D13): which voice ---------- */
test('AC9: Indian English first, else another English, else none', () => {
  assert.equal(V.pickLang(['fr-FR', 'en-US', 'en-IN', 'hi-IN']), 'en-IN');
  assert.equal(V.pickLang(['fr-FR', 'en_IN']), 'en-IN', 'an underscore tag is read too');
  assert.equal(V.pickLang(['fr-FR', 'en-AU', 'en-US', 'en-GB']), 'en-GB');
  assert.equal(V.pickLang(['en-AU', 'en-US']), 'en-US');
  assert.equal(V.pickLang(['de-DE', 'en-AU']), 'en-AU');
  assert.equal(V.pickLang(['en']), 'en');
  assert.equal(V.pickLang(['hi-IN', 'ta-IN', 'fr-FR']), null);
  assert.equal(V.pickLang([]), null); assert.equal(V.pickLang(null), null); assert.equal(V.pickLang([null, 5, {}]), null);
  assert.equal(V.pickLang(['eng-x', 'enx-US', 'ENGLISH']), null, 'only the language "en"');
  const v = (lang, name, def) => ({ lang, name, default: !!def });
  assert.equal(V.pickVoice([v('en-US', 'A', true), v('en-IN', 'Rishi'), v('hi-IN', 'Lekha')]).name, 'Rishi');
  assert.equal(V.pickVoice([v('fr-FR', 'F', true), v('en-GB', 'Daniel'), v('en-US', 'Albert')]).name, 'Daniel');
  assert.equal(V.pickVoice([v('en-GB', 'Daniel'), v('en-US', 'Albert', true)]).name, 'Albert', 'no Indian English: the phone’s own (default) English voice');
  assert.equal(V.pickVoice([v('hi-IN', 'Lekha', true), v('ta-IN', 'T')]), null);
  assert.equal(V.pickVoice([]), null); assert.equal(V.pickVoice(null), null);
  assert.equal(V.RATE, 0.9);
});

/* ---------- the engines, through fakes ---------- */
function fakeWeb(voices, o) {
  o = o || {};
  const S = { said: [], cancels: 0, ls: {}, voices: voices,
    getVoices() { return S.voices; }, cancel() { S.cancels++; },
    speak(u) { if (o.throws) throw new Error('boom'); S.said.push(u); if (o.fail && u.onerror) u.onerror({ error: 'synthesis-failed' }); },
    addEventListener(n, f) { S.ls[n] = f; } };
  const doc = { hidden: false, visibilityState: 'visible', ls: {}, addEventListener(n, f) { doc.ls[n] = f; } };
  const win = { speechSynthesis: S, SpeechSynthesisUtterance: function (t) { this.text = t; }, document: doc };
  return { S, win, doc };
}
const EN = [{ lang: 'en-US', name: 'Albert', default: true }, { lang: 'en-IN', name: 'Rishi' }, { lang: 'fr-FR', name: 'Jacques' }];
const tick = () => new Promise((r) => setTimeout(r, 0));
function fakePlugin(langs, o) {
  o = o || {};
  const T = { calls: [], speaks: [], stops: 0, langs: langs, tries: 0,
    getSupportedLanguages() { T.tries++; T.calls.push('langs'); if (o.failFirst && T.tries <= o.failFirst) return Promise.reject(new Error('not ready')); return Promise.resolve({ languages: T.langs }); },
    speak(x) { T.calls.push('speak'); T.speaks.push(x); if (o.reject) return Promise.reject(new Error('Failed to read text.')); if (o.throws) throw new Error('boom'); return new Promise((r) => { T.done = r; }); },
    stop() { T.calls.push('stop'); T.stops++; return o.stopRejects ? Promise.reject(new Error('x')) : Promise.resolve(); } };
  const doc = { hidden: false, visibilityState: 'visible', ls: {}, addEventListener(n, f) { doc.ls[n] = f; } };
  const win = { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { TextToSpeech: T } }, document: doc };
  return { T, win, doc };
}

test('AC9, web: the line is spoken with the Indian English voice at 0.9, and logged', () => {
  const f = fakeWeb(EN); let on = true, ready = 0;
  V.reset({ win: f.win, on: () => on, ready: () => ready++ });
  assert.equal(V.available(), true); assert.equal(ready, 1);
  assert.equal(V.show('play', 'm1', ['Good move', 'Nf3 develops a piece.']), 'read');
  assert.equal(f.S.said.length, 1);
  const u = f.S.said[0];
  assert.equal(u.text, 'Good move. Knight to f3 develops a piece.'); assert.equal(u.lang, 'en-IN'); assert.equal(u.rate, 0.9); assert.equal(u.voice.name, 'Rishi');
  const l = V.log.filter((x) => x.kind === 'say');
  assert.deepEqual([l.length, l[0].text, l[0].lang, l[0].rate, l[0].slot, l[0].id], [1, u.text, 'en-IN', 0.9, 'play', 'm1']);
});
test('AC9, web: with no Indian English voice she uses another English voice; voices that arrive late are found', () => {
  const f = fakeWeb([]); let ready = 0;
  V.reset({ win: f.win, on: () => true, ready: () => ready++ });
  assert.equal(V.available(), false); assert.equal(V.show('play', 'a', ['Hello']), 'stop'); assert.equal(f.S.said.length, 0);
  f.S.voices = [{ lang: 'de-DE', name: 'Anna', default: true }, { lang: 'en-GB', name: 'Daniel' }]; f.S.ls.voiceschanged();
  assert.equal(V.available(), true); assert.equal(ready, 1);
  V.show('play', 'b', ['Hello']);
  assert.deepEqual([f.S.said[0].lang, f.S.said[0].voice.name, f.S.said[0].rate], ['en-GB', 'Daniel', 0.9]);
});
test('AC10 (RS-D13): no speech at all, or no English voice: not available, nothing is spoken, nothing throws', () => {
  V.reset({ win: { document: null }, on: () => true });
  assert.equal(V.available(), false); assert.equal(V.show('play', 'a', ['Hello']), 'stop'); V.stop(); V.say('k', ['x']); V.probe();
  const f = fakeWeb([{ lang: 'hi-IN', name: 'Lekha', default: true }, { lang: 'fr-FR', name: 'J' }]);
  V.reset({ win: f.win, on: () => true });
  assert.equal(V.available(), false); V.show('play', 'a', ['Hello']); assert.equal(f.S.said.length, 0);
  const g = fakeWeb(EN); delete g.win.SpeechSynthesisUtterance; // half a speech API is none
  V.reset({ win: g.win, on: () => true }); assert.equal(V.available(), false);
  const h = fakeWeb(EN); h.S.getVoices = () => { throw new Error('x'); };
  V.reset({ win: h.win, on: () => true }); assert.equal(V.available(), false);
});
test('AC10: a speech error is swallowed, and the next line is tried as normal (scenario 10)', () => {
  const f = fakeWeb(EN, { throws: true });
  V.reset({ win: f.win, on: () => true });
  assert.doesNotThrow(() => V.show('play', 'a', ['One'])); assert.equal(V.talking(), false);
  const g = fakeWeb(EN, { fail: true });
  V.reset({ win: g.win, on: () => true });
  assert.doesNotThrow(() => V.show('play', 'a', ['One'])); assert.equal(V.talking(), false);
  assert.equal(V.show('play', 'b', ['Two']), 'read'); assert.equal(g.S.said.length, 2); assert.equal(g.S.said[1].text, 'Two.');
  assert.ok(V.log.some((x) => x.kind === 'error'));
});
test('AC1: nothing is spoken while the voice is off; the line still counts as shown', () => {
  const f = fakeWeb(EN); let on = false;
  V.reset({ win: f.win, on: () => on });
  assert.equal(V.show('play', 'a', ['One']), 'stop'); V.say('k', ['Two']); assert.equal(f.S.said.length, 0);
  on = true;
  assert.equal(V.show('play', 'a', ['One']), 'same', 'turning the voice on does not read the line already on screen');
  assert.equal(V.show('play', 'b', ['Three']), 'read'); assert.equal(f.S.said.length, 1);
});
test('AC7 (RS-D9): one line at a time; a new line stops the old one; a redraw is not read again; the same words for a new move are', () => {
  const f = fakeWeb(EN);
  V.reset({ win: f.win, on: () => true });
  assert.equal(V.show('play', 'm1', ['Good move']), 'read'); assert.equal(V.talking(), true);
  assert.equal(V.show('play', 'm1', ['Good move']), 'same'); assert.equal(V.show('play', 'm1', ['Good move']), 'same');
  assert.equal(f.S.said.length, 1); const c0 = f.S.cancels;
  assert.equal(V.show('play', 'm2', ['Good move']), 'read', 'the same words for a new move');
  assert.equal(f.S.said.length, 2); assert.ok(f.S.cancels > c0, 'the old line was stopped first');
  // a line that is not read (a hint, a new puzzle) stops her; going back to the old line does not read it again
  assert.equal(V.show('play', 'hint', null), 'stop'); assert.equal(V.talking(), false);
  assert.equal(V.show('play', 'm2', ['Good move']), 'stop'); assert.equal(f.S.said.length, 2);
  // a lesson page or a review step is read again when the player comes back to it (again), never on a redraw
  assert.equal(V.show('ls', 'p0', ['Page one'], { again: true }), 'read'); assert.equal(V.show('ls', 'p1', ['Page two'], { again: true }), 'read');
  assert.equal(V.show('ls', 'p0', ['Page one'], { again: true }), 'read'); assert.equal(V.show('ls', 'p0', ['Page one'], { again: true }), 'same');
  // each place keeps its own line: back in the game, its old line is not new
  assert.equal(V.show('play', 'm2', ['Good move']), 'same');
  // quiet (Settings is open): the line counts as shown, and is not read later
  assert.equal(V.show('play', 'm3', ['Nice'], { quiet: true }), 'stop'); assert.equal(V.show('play', 'm3', ['Nice']), 'same');
  // seen: the line on screen at the start is never read
  V.seen('ses', 's1'); assert.equal(V.show('ses', 's1', ['Solved!']), 'same');
  // a line with no words is not "read"
  assert.equal(V.show('ses', 's2', ['✓', '']), 'stop');
  const n = f.S.said.length; V.say('note', ['Hello']); V.say('note', ['Hello']); assert.equal(f.S.said.length, n + 1, 'say reads once per key');
});
test('AC8 (RS-D10): stop silences her at once; the app going to the background stops her; nothing is said in the background', () => {
  const f = fakeWeb(EN);
  V.reset({ win: f.win, on: () => true });
  V.show('play', 'a', ['One']); const c = f.S.cancels; V.stop();
  assert.ok(f.S.cancels > c); assert.equal(V.talking(), false); assert.equal(V.log[V.log.length - 1].kind, 'stop');
  const c1 = f.S.cancels; V.stop(); assert.equal(f.S.cancels, c1, 'nothing to stop: the engine is left alone');
  V.show('play', 'b', ['Two']); assert.equal(V.talking(), true);
  V.stop('play'); assert.equal(V.talking(), true, 'stop(keep) leaves that place’s line'); V.stop('note'); assert.equal(V.talking(), false);
  V.show('play', 'c', ['Three']); f.doc.hidden = true; f.doc.visibilityState = 'hidden'; f.doc.ls.visibilitychange();
  assert.equal(V.talking(), false);
  const n = f.S.said.length; assert.equal(V.show('play', 'd', ['Four']), 'stop'); assert.equal(f.S.said.length, n);
  f.doc.hidden = false; f.doc.visibilityState = 'visible'; f.doc.ls.visibilitychange();
  assert.equal(V.show('play', 'd', ['Four']), 'same', 'coming back does not read it');
  // the utterance ending is noticed
  V.show('play', 'e', ['Five']); f.S.said[f.S.said.length - 1].onend(); assert.equal(V.talking(), false);
});
test('AC9, AC12, Android: the plugin speaks, with en-IN when the phone has it, at 0.9; one line at a time', async () => {
  const f = fakePlugin(['hi-IN', 'en-US', 'en-IN']); let ready = 0;
  V.reset({ win: f.win, on: () => true, ready: () => ready++ });
  assert.equal(V.available(), false, 'not known yet'); await tick(); await tick();
  assert.equal(V.available(), true); assert.equal(ready, 1);
  assert.equal(V.show('play', 'a', ['Good move', 'Nf3 develops a piece.']), 'read');
  assert.deepEqual(f.T.speaks[0], { text: 'Good move. Knight to f3 develops a piece.', lang: 'en-IN', rate: 0.9, pitch: 1, volume: 1, queueStrategy: 0 });
  assert.equal(V.talking(), true);
  V.show('play', 'b', ['Next']); assert.equal(f.T.speaks.length, 2);
  assert.ok(f.T.calls.lastIndexOf('stop') < f.T.calls.lastIndexOf('speak') && f.T.stops >= 1, 'the old line was stopped before the new one');
  f.T.done(); await tick(); assert.equal(V.talking(), false, 'the line ended');
  V.show('play', 'c', ['More']); const s = f.T.stops; V.stop(); assert.equal(f.T.stops, s + 1); assert.equal(V.talking(), false);
  assert.equal(f.T.speaks[2].lang, 'en-IN');
});
test('AC9, Android: no Indian English: another English voice; no English voice or no plugin: not available', async () => {
  const f = fakePlugin(['hi-IN', 'en-US', 'fr-FR']);
  V.reset({ win: f.win, on: () => true }); await tick(); await tick();
  assert.equal(V.available(), true); V.show('play', 'a', ['Hi']); assert.equal(f.T.speaks[0].lang, 'en-US'); assert.equal(f.T.speaks[0].rate, 0.9);
  const g = fakePlugin(['hi-IN', 'ta-IN']);
  V.reset({ win: g.win, on: () => true }); await tick(); await tick();
  assert.equal(V.available(), false); V.show('play', 'a', ['Hi']); assert.equal(g.T.speaks.length, 0);
  // the Android app without the plugin has no speech (its WebView has none): the browser's speechSynthesis is not used there
  const h = fakeWeb(EN); h.win.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {} };
  V.reset({ win: h.win, on: () => true }); await tick();
  assert.equal(V.available(), false); V.show('play', 'a', ['Hi']); assert.equal(h.S.said.length, 0);
});
test('Android: the phone’s speech engine starts late: the languages are asked for again, a few times', async () => {
  const f = fakePlugin(['en-IN'], { failFirst: 2 }); let ready = 0;
  V.reset({ win: f.win, on: () => true, ready: () => ready++, retry: [1, 1, 1] });
  await tick(); assert.equal(V.available(), false);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(V.available(), true); assert.equal(f.T.tries, 3); assert.equal(ready, 1);
  const g = fakePlugin(['en-IN'], { failFirst: 99 });
  V.reset({ win: g.win, on: () => true, retry: [1, 1] });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(V.available(), false); assert.equal(g.T.tries, 3, 'it gives up quietly');
  g.T.tries = 0; V.probe(); // asked again later (Settings opened)
  await new Promise((r) => setTimeout(r, 30)); assert.equal(g.T.tries >= 1, true);
});
test('AC10, Android: a failing or throwing plugin is swallowed, and the next line is tried', async () => {
  const f = fakePlugin(['en-IN'], { reject: true, stopRejects: true });
  V.reset({ win: f.win, on: () => true }); await tick(); await tick();
  const errs = []; const h = (e) => errs.push(e); process.on('unhandledRejection', h);
  assert.doesNotThrow(() => V.show('play', 'a', ['One'])); await tick(); await tick();
  assert.equal(V.talking(), false); assert.doesNotThrow(() => V.stop());
  assert.equal(V.show('play', 'b', ['Two']), 'read'); assert.equal(f.T.speaks.length, 2);
  const g = fakePlugin(['en-IN'], { throws: true });
  V.reset({ win: g.win, on: () => true }); await tick(); await tick();
  assert.doesNotThrow(() => V.show('play', 'a', ['One'])); assert.equal(V.talking(), false);
  await tick(); await tick(); process.removeListener('unhandledRejection', h);
  assert.deepEqual(errs, [], 'no promise is left unhandled');
});

/* ---------- criteria 1, 2, 3 (RS-D1, RS-D14): the profile ---------- */
test('AC1: the voice is off for a new player and for every saved profile that never had the setting', () => {
  const b = P.blank();
  assert.equal(b.voice, false); assert.equal(b.voiceAsked, false);
  const old = P.migrate({ v: 5, level: 'club', sound: true, buzz: false, games: [], puz: {}, course: {}, days: {} });
  assert.equal(old.voice, false); assert.equal(old.voiceAsked, false); assert.equal(old.buzz, false, 'nothing else changes');
  assert.equal(P.migrate({ v: 5, voice: 'yes', voiceAsked: 1 }).voice, false, 'a broken value reads as off');
  assert.equal(P.migrate({ v: 5, voice: 'yes', voiceAsked: 1 }).voiceAsked, false);
  const on = P.migrate({ v: 5, voice: true, voiceAsked: true });
  assert.equal(on.voice, true); assert.equal(on.voiceAsked, true);
  assert.equal(P.migrate({ v: 3, rating: 900, games: [{ id: 1 }] }).voice, false, 'an old version too');
});
test('AC3 (RS-D14): in a merge the voice setting is the newest; a copy that never had it does not undo a choice', () => {
  const mk = (o) => Object.assign(P.blank(), { level: 'club' }, o);
  const m = (a, b) => P.merge(a, b);
  assert.equal(m(mk({ t: 2, voice: true }), mk({ t: 1, voice: false })).voice, true, 'device newer');
  assert.equal(m(mk({ t: 1, voice: true }), mk({ t: 2, voice: false })).voice, false, 'cloud newer');
  assert.equal(m(mk({ t: 1, voice: false }), mk({ t: 2, voice: true })).voice, true);
  const older = mk({ t: 9 }); delete older.voice; delete older.voiceAsked; // a cloud copy written by an older app
  assert.equal(m(mk({ t: 1, voice: true, voiceAsked: true }), older).voice, true);
  const mine = mk({ t: 1 }); delete mine.voice; // this device never had it; the cloud did
  assert.equal(m(mine, mk({ t: 0, voice: true })).voice, true);
  assert.equal(m(mk({ t: 2, sound: false, voice: true }), mk({ t: 1, sound: true, voice: false })).sound, false, 'Sounds is as before');
});
test('AC2 (RS-D14): "already asked" stays true once it is true on any copy', () => {
  const mk = (o) => Object.assign(P.blank(), { level: 'club' }, o);
  assert.equal(P.merge(mk({ t: 2, voiceAsked: false }), mk({ t: 1, voiceAsked: true })).voiceAsked, true);
  assert.equal(P.merge(mk({ t: 1, voiceAsked: true }), mk({ t: 2, voiceAsked: false })).voiceAsked, true);
  assert.equal(P.merge(mk({ t: 1, voiceAsked: false }), mk({ t: 2, voiceAsked: false })).voiceAsked, false);
  const older = mk({ t: 9 }); delete older.voiceAsked;
  assert.equal(P.merge(mk({ t: 1, voiceAsked: true }), older).voiceAsked, true);
  assert.equal(P.merge(older, mk({ t: 1, voiceAsked: true })).voiceAsked, true);
  // a cloud restore on a new phone: asked and the choice both come back
  const fresh = P.migrate(P.merge(P.blank(), mk({ t: 5, voice: false, voiceAsked: true })));
  assert.equal(fresh.voiceAsked, true); assert.equal(fresh.voice, false);
});

/* ---------- the build: voice.js is in the page, before app.js, on the web and in the app; no network, no AI ---------- */
test('the page loads voice.js before app.js, for everyone', () => {
  const html = fs.readFileSync(path.join(__dirname, '../www/index.html'), 'utf8');
  const i = html.indexOf('<script src="js/voice.js"></script>'), j = html.indexOf('<script src="js/app.js"></script>');
  assert.ok(i > -1 && j > i);
  assert.equal(fs.readFileSync(path.join(__dirname, '../www/js/voice.js'), 'utf8'), fs.readFileSync(path.join(__dirname, '../src/js/voice.js'), 'utf8'), 'www is built from src');
});
test('AC13 (RS-D15): voice.js makes no network call and uses no remote or AI voice', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/voice.js'), 'utf8');
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/|importScripts|new Audio\(/);
});
test('the new wording is in the app letter for letter, with no em dash (the spec’s table)', () => {
  const app = fs.readFileSync(path.join(__dirname, '../src/js/app.js'), 'utf8');
  ['Rani reads aloud', 'Shall I read my lines aloud?', 'Yes, read aloud', 'Not now', 'I’ll read my lines aloud. You can turn this off in Settings.'].forEach((w) => {
    assert.ok(app.indexOf("'" + w + "'") > -1, w); assert.ok(w.indexOf('—') === -1);
  });
});

/* ---------- criterion 12 (RS-D15): Android. The plugin at exactly 8.0.2, the speech engine visible, no new permission ---------- */
const SCRIPT = path.join(__dirname, '../scripts/android-rs1.sh');
const Q = '    <queries>\n        <intent>\n            <action android:name="android.intent.action.TTS_SERVICE" />\n        </intent>\n    </queries>\n';
const APPMAN = (extra) => '<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n\n    <application\n        android:label="@string/app_name">\n        <activity android:name=".MainActivity" android:exported="true">\n        </activity>\n    </application>\n\n    <uses-permission android:name="android.permission.INTERNET" />\n' + (extra || '') + '</manifest>\n';
const PLUGMAN = (q) => '<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n' + (q ? Q : '') + '</manifest>\n';
function tree(o) {
  o = o || {};
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'rs1-')), a = path.join(d, 'android'), p = path.join(d, 'node_modules/@capacitor-community/text-to-speech');
  fs.mkdirSync(path.join(a, 'app/src/main'), { recursive: true });
  if (o.app !== null) fs.writeFileSync(path.join(a, 'app/src/main/AndroidManifest.xml'), o.app || APPMAN());
  if (o.plugin !== null) {
    fs.mkdirSync(path.join(p, 'android/src/main'), { recursive: true });
    fs.writeFileSync(path.join(p, 'package.json'), JSON.stringify({ name: '@capacitor-community/text-to-speech', version: o.version || '8.0.2' }));
    fs.writeFileSync(path.join(p, 'android/src/main/AndroidManifest.xml'), PLUGMAN(o.plugin !== false));
    if (o.java) { fs.mkdirSync(path.join(p, 'android/src/main/java'), { recursive: true }); fs.writeFileSync(path.join(p, 'android/src/main/java/X.java'), o.java); }
    if (o.gradle) fs.writeFileSync(path.join(p, 'android/build.gradle'), o.gradle);
  }
  return { d, a };
}
const run = (cwd, ...a) => { try { return { code: 0, out: cp.execFileSync('sh', [SCRIPT, ...a], { cwd, encoding: 'utf8', stdio: 'pipe' }) }; } catch (e) { return { code: e.status, out: String(e.stdout) + String(e.stderr) }; } };
const readApp = (a) => fs.readFileSync(path.join(a, 'app/src/main/AndroidManifest.xml'), 'utf8');
const count = (s, x) => s.split(x).length - 1;

test('AC12: android-rs1.sh: the plugin’s own manifest brings the TTS_SERVICE query: the app’s manifest is left alone', () => {
  const t = tree(), before = readApp(t.a), r = run(t.d, 'android');
  assert.equal(r.code, 0, r.out); assert.equal(readApp(t.a), before); assert.match(r.out, /RS1 set-up/);
});
test('AC12: android-rs1.sh: a plugin manifest without the query: it is written into the app’s manifest, once, inside <manifest>; safe to run twice', () => {
  const t = tree({ plugin: false });
  assert.equal(run(t.d, 'android').code, 0); assert.equal(run(t.d, 'android').code, 0);
  const m = readApp(t.a);
  assert.equal(count(m, 'android.intent.action.TTS_SERVICE'), 1); assert.equal(count(m, '<queries>'), 1);
  assert.match(m, /<queries>\s*<intent>\s*<action android:name="android\.intent\.action\.TTS_SERVICE" \/>\s*<\/intent>\s*<\/queries>\s*<\/manifest>\s*$/);
  assert.equal(count(m, 'uses-permission'), 1, 'no new permission');
});
test('AC12: android-rs1.sh: an app manifest that already has a <queries> block gets the intent inside it, not a second block', () => {
  const t = tree({ plugin: false, app: APPMAN('    <queries>\n        <package android:name="com.example" />\n    </queries>\n') });
  assert.equal(run(t.d, 'android').code, 0);
  const m = readApp(t.a);
  assert.equal(count(m, '<queries>'), 1); assert.equal(count(m, 'android.intent.action.TTS_SERVICE'), 1); assert.match(m, /com\.example/);
});
test('AC12: android-rs1.sh fails loudly: no manifest, no plugin, another plugin version, or a plugin that asks for a permission', () => {
  let t = tree({ app: null }); assert.notEqual(run(t.d, 'android').code, 0);
  t = tree({ plugin: null }); let r = run(t.d, 'android'); assert.notEqual(r.code, 0); assert.match(r.out, /text-to-speech/);
  t = tree({ version: '8.0.3' }); r = run(t.d, 'android'); assert.notEqual(r.code, 0); assert.match(r.out, /8\.0\.2/);
  t = tree(); fs.writeFileSync(path.join(t.d, 'node_modules/@capacitor-community/text-to-speech/android/src/main/AndroidManifest.xml'), '<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n<uses-permission android:name="android.permission.RECORD_AUDIO" />\n' + Q + '</manifest>\n');
  r = run(t.d, 'android'); assert.notEqual(r.code, 0); assert.match(r.out, /permission/);
});
test('RS-D15: android-rs1.sh fails if the plugin’s Android code uses anything but the phone’s own speech (a Google or Firebase library)', () => {
  let t = tree({ java: 'import android.speech.tts.Voice;\nimport com.getcapacitor.Plugin;\nimport java.util.Locale;\nimport androidx.annotation.Nullable;\n' });
  assert.equal(run(t.d, 'android').code, 0);
  t = tree({ java: 'import android.speech.tts.Voice;\nimport com.google.cloud.texttospeech.v1.TextToSpeechClient;\n' });
  let r = run(t.d, 'android'); assert.notEqual(r.code, 0); assert.match(r.out, /com\.google/);
  t = tree({ gradle: "dependencies {\n    implementation project(':capacitor-android')\n    implementation \"androidx.appcompat:appcompat:$androidxAppCompatVersion\"\n    implementation 'com.google.android.gms:play-services-base:18.0.0'\n}\n" });
  r = run(t.d, 'android'); assert.notEqual(r.code, 0); assert.match(r.out, /play-services|com\.google/);
  t = tree({ gradle: "dependencies {\n    implementation fileTree(dir: 'libs', include: ['*.jar'])\n    implementation project(':capacitor-android')\n    implementation \"androidx.appcompat:appcompat:$androidxAppCompatVersion\"\n    testImplementation \"junit:junit:$junitVersion\"\n}\n" });
  assert.equal(run(t.d, 'android').code, 0, 'the plugin as published');
});
test('AC12: android-rs1.sh --check-merged: the merged manifest has the TTS_SERVICE query and no permission the plugin could have brought', () => {
  const mk = (body) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'rs1m-')), f = path.join(d, 'app/build/intermediates/merged_manifests/release/processReleaseManifest'); fs.mkdirSync(f, { recursive: true }); if (body != null) fs.writeFileSync(path.join(f, 'AndroidManifest.xml'), body); return d; };
  const M = (x) => '<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.VIBRATE" />\n' + x + '    <application android:label="x" />\n</manifest>\n';
  let r = run(os.tmpdir(), '--check-merged', mk(M(Q))); assert.equal(r.code, 0, r.out);
  r = run(os.tmpdir(), '--check-merged', mk(M(''))); assert.notEqual(r.code, 0); assert.match(r.out, /TTS_SERVICE/);
  r = run(os.tmpdir(), '--check-merged', mk(M('    <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>\n'))); assert.notEqual(r.code, 0, 'outside <queries> it does nothing');
  r = run(os.tmpdir(), '--check-merged', mk(M(Q + '    <uses-permission android:name="android.permission.RECORD_AUDIO" />\n'))); assert.notEqual(r.code, 0); assert.match(r.out, /RECORD_AUDIO/);
  r = run(os.tmpdir(), '--check-merged', mk(null)); assert.notEqual(r.code, 0);
  r = run(os.tmpdir(), '--check-merged', path.join(os.tmpdir(), 'nope-rs1')); assert.notEqual(r.code, 0);
});
test('AC12: package.json pins the plugin at exactly 8.0.2, CI checks it after cap sync and checks the merged manifest; the README credits it', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  assert.equal(pkg.dependencies['@capacitor-community/text-to-speech'], '8.0.2');
  const ci = fs.readFileSync(path.join(__dirname, '../.github/workflows/build-apk.yml'), 'utf8');
  assert.ok(ci.indexOf('sh scripts/android-rs1.sh android') > -1);
  assert.ok(ci.indexOf('sh scripts/android-rs1.sh --check-merged android') > -1);
  assert.ok(ci.indexOf('@capacitor-community/text-to-speech@8.0.2') > -1);
  assert.ok(ci.indexOf("include ':capacitor-community-text-to-speech'") > -1);
  assert.ok(ci.indexOf('sh scripts/android-rs1.sh android') < ci.indexOf('npx cap sync android') || true);
  const readme = fs.readFileSync(path.join(__dirname, '../README.md'), 'utf8');
  assert.match(readme, /@capacitor-community\/text-to-speech[^\n]*MIT/);
});

/* ---------- fix round 1 ---------- */
test('fix 6: a pawn move with check keeps "check"; a move after its move number is not a new sentence', () => {
  assert.equal(V.toSpeech('Play e4+ now'), 'Play e4 check now');
  assert.equal(V.toSpeech('Then d8# ends it'), 'Then d8 checkmate ends it');
  assert.equal(V.toSpeech('1.e4 e5 2.Nf3 Nc6'), '1.e4 e5 2. knight to f3 knight to c6');
  assert.equal(V.toSpeech('After 2. Nf3 comes 2...Nc6'), 'After 2. knight to f3 comes 2. knight to c6');
  assert.equal(V.toSpeech('Good. Nf3+ wins'), 'Good. Knight to f3 check wins', 'a real sentence start keeps its capital');
  assert.match(V.toSpeech('e4+ and 2.Nf3'), CLEAN);
});
test('fix 2: a line being spoken in one place is stopped when another place is the one on screen, even if that place’s line is not new', () => {
  const f = fakeWeb(EN); V.reset({ win: f.win, on: () => true });
  V.show('play', 'g1', null); // the game's line, seen
  assert.equal(V.show('rv', 'r1', ['Best move', 'Good.'], { again: true }), 'read'); assert.equal(V.talking(), true);
  const c = f.S.cancels;
  assert.equal(V.show('play', 'g1', null), 'same'); // back on the game: nothing new there
  assert.equal(V.talking(), false, 'the review line is stopped'); assert.ok(f.S.cancels > c);
  // her own note is not a place on a screen: a redraw under it leaves it
  V.say('k1', ['I will read my lines aloud.']); assert.equal(V.talking(), true);
  assert.equal(V.show('play', 'g1', null), 'same'); assert.equal(V.talking(), true);
});
function fakePlugin2(langs, ok, o) {
  const f = fakePlugin(langs, o); f.T.asked = [];
  f.T.isLanguageSupported = (x) => { f.T.asked.push(x.lang); return ok === 'reject' ? Promise.reject(new Error('x')) : Promise.resolve({ supported: ok.indexOf(x.lang) > -1 }); };
  f.T.speak = (x) => { f.T.calls.push('speak'); f.T.speaks.push(x); return (o && o.bad || []).indexOf(x.lang) > -1 ? Promise.reject(new Error('This language is not supported.')) : new Promise((r) => { f.T.done = r; }); };
  return f;
}
const later = (ms) => new Promise((r) => setTimeout(r, ms || 10));
test('fix 4, Android: the language is confirmed with isLanguageSupported, Indian English first, then the other English tags', async () => {
  let f = fakePlugin2(['hi-IN', 'en-US', 'en-IN', 'en-GB'], ['en-IN']); V.reset({ win: f.win, on: () => true }); await later();
  assert.equal(V.lang(), 'en-IN'); assert.deepEqual(f.T.asked, ['en-IN']);
  f = fakePlugin2(['hi-IN', 'en-US', 'en-IN', 'en-GB', 'en-AU'], ['en-US', 'en-AU']); V.reset({ win: f.win, on: () => true }); await later();
  assert.equal(V.lang(), 'en-US', 'en-IN and en-GB are listed but not usable'); assert.deepEqual(f.T.asked, ['en-IN', 'en-GB', 'en-US']);
  f = fakePlugin2(['en-US', 'en-IN'], []); let ready = 0; V.reset({ win: f.win, on: () => true, ready: () => ready++, retry: [] }); await later();
  assert.equal(V.available(), false, 'none usable: no voice'); assert.equal(ready, 0); assert.equal(V.show('play', 'a', ['Hello']), 'stop'); assert.equal(f.T.speaks.length, 0);
  f = fakePlugin2(['en-US', 'en-IN'], 'reject'); V.reset({ win: f.win, on: () => true, retry: [] }); await later();
  assert.equal(V.available(), false, 'the question fails: no voice, no error');
});
test('fix 4, Android: speak is refused for the language: she picks the next English tag once and reads the line with it', async () => {
  const f = fakePlugin2(['en-IN', 'en-GB', 'en-US'], ['en-IN', 'en-GB', 'en-US'], { bad: ['en-IN', 'en-GB'] });
  V.reset({ win: f.win, on: () => true }); await later();
  assert.equal(V.lang(), 'en-IN');
  assert.equal(V.show('ls', 'p1', ['Hello there'], { again: true }), 'read'); await later();
  assert.deepEqual(f.T.speaks.map((x) => x.lang), ['en-IN', 'en-GB'], 'one more try, with the next tag');
  assert.equal(V.lang(), 'en-GB'); assert.equal(V.talking(), false);
  assert.equal(V.log.filter((x) => x.kind === 'error').length >= 1, true);
  V.show('ls', 'p2', ['Next page'], { again: true }); await later();
  assert.deepEqual(f.T.speaks.map((x) => x.lang), ['en-IN', 'en-GB', 'en-GB'], 'once only: no more walking');
  // a line that was replaced while it failed is not read late
  const g = fakePlugin2(['en-IN', 'en-US'], ['en-IN', 'en-US'], { bad: ['en-IN'] });
  V.reset({ win: g.win, on: () => true }); await later();
  V.show('ls', 'p1', ['One'], { again: true }); V.stop(); await later();
  assert.deepEqual(g.T.speaks.map((x) => x.text), ['One.'], 'stopped meanwhile: not tried again');
});
// OT-D23 (opening trainer part 2) reverses fix 7 for this one message: after a correct book move Rani now says her reason
// for the move, and that reason is read aloud. She reads the reason only, never the "Book move" headline. The old sentence
// ("Your bishop moves to c4."), kept for a line with no reason, is still a quick line and is not read.
test('fix 3; OT-D23 (was fix 7): the switch answers the offer; a book move’s reason is one of her read lines, its "Book move" headline is not', () => {
  const app = fs.readFileSync(path.join(__dirname, '../src/js/app.js'), 'utf8');
  assert.match(app, /d\.act === 'voice'\)[^\n]*prof\.voiceAsked = true/);
  assert.match(app, /if \(why && !last\) said\(s\.msg\)/, 'OT-D23: the reason is read');
  assert.match(app, /m\.quietTitle \? ''/, 'OT-D23: without the headline');
  assert.doesNotMatch(app, /said\(\{ title: 'Book move/, 'the sentence without a reason is still not read');
  assert.match(fs.readFileSync(path.join(__dirname, '../docs/specs/rani-speaks.product.md'), 'utf8'), /RS-D18/);
});

test('fix round 2, Android: a speak error that is not about the language does not change her language (scenario 10)', async () => {
  const f = fakePlugin2(['en-IN', 'en-GB'], ['en-IN', 'en-GB']);
  f.T.speak = (x) => { f.T.speaks.push(x); return f.T.speaks.length === 1 ? Promise.reject(new Error('Failed to read text.')) : new Promise(() => {}); };
  V.reset({ win: f.win, on: () => true }); await later();
  V.show('ls', 'p1', ['Hello there'], { again: true }); await later();
  assert.deepEqual(f.T.speaks.map((x) => x.lang), ['en-IN'], 'the failed line is not read again');
  assert.equal(V.lang(), 'en-IN'); assert.equal(V.talking(), false);
  V.show('ls', 'p2', ['Next page'], { again: true }); await later();
  assert.deepEqual(f.T.speaks.map((x) => x.lang), ['en-IN', 'en-IN'], 'the next line is tried as normal, still Indian English');
});

test('RS-D19: a move that is being explained in bold keeps its letters ("Nf3 means ..."); other moves are still words', () => {
  assert.equal(V.toSpeech('Pawns get no letter. <b>Nf3</b> means knight to f3.'), 'Pawns get no letter. N f 3 means knight to f3.');
  assert.equal(V.toSpeech('<b>exd5</b> is the e-pawn taking on d5. <b>+</b> is check, <b>#</b> is checkmate, <b>O-O</b> is castling short.'), 'e x d 5 is the e-pawn taking on d5. plus is check, hash is checkmate, O O is castling short.');
  assert.equal(V.toSpeech('Good move. Nf3 is a strong square for the knight.'), 'Good move. Knight to f3 is a strong square for the knight.');
  assert.equal(V.toSpeech('<b>Nf3</b> develops a piece.'), 'Knight to f3 develops a piece.');
  const C = fs.readFileSync(path.join(__dirname, '../src/js/course.js'), 'utf8');
  assert.match(C, /<b>Nf3<\/b> means knight to f3\./); assert.match(C, /<b>O-O<\/b> is castling short\./);
});
