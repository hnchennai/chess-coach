/* ---------- Rani speaks (RS1, docs/specs/rani-speaks.product.md): Rani reads her lines aloud with the voice that is already
   on the phone. Android: the phone's own text to speech, through the plugin @capacitor-community/text-to-speech (Android's
   WebView has no speechSynthesis). Web: the browser's speechSynthesis. Nothing is downloaded, nothing is sent anywhere, no AI
   (RS-D15). Pure parts (what is spoken for a line, which voice, the "one line at a time, once" rules) need no DOM and are
   tested in tests/rs1.test.js. Everything fails silently: a phone with no speech or no English voice just has none (RS-D13). ---------- */
(function (root, factory) {
  var V = factory();
  if (typeof module === 'object' && module.exports) module.exports = V; else root.Voice = V;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var RATE = 0.9; /* RS-D3: a little slower than normal */
  function noop() {}

  /* ---------- the pure rules ---------- */
  /* RS-D8: a chess move in words. "Nf3" knight to f3, "exd5" e takes d5, "O-O" castles kingside, "O-O-O" castles queenside,
     "+" check, "#" checkmate, "=Q" becomes a queen. A piece told apart by its file or rank ("Rad1"): rook from a to d1. */
  var PIECE = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
  var SAN = /(^|[^\w-])(O-O-O|0-0-0|O-O|0-0|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][18]=[QRBN])([+#]?)(?![\w-])/g;
  function sanWords(core, sfx) {
    var w, m;
    if (/^(O-O-O|0-0-0)$/.test(core)) w = 'castles queenside';
    else if (/^(O-O|0-0)$/.test(core)) w = 'castles kingside';
    else if ((m = /^([KQRBN])([a-h]?[1-8]?)(x?)([a-h][1-8])$/.exec(core))) w = PIECE[m[1]] + (m[2] ? ' from ' + m[2] : '') + (m[3] ? ' takes ' : ' to ') + m[4];
    else if ((m = /^([a-h])x([a-h][1-8])(?:=([QRBN]))?$/.exec(core))) w = m[1] + ' takes ' + m[2] + (m[3] ? ' becomes a ' + PIECE[m[3]] : '');
    else if ((m = /^([a-h][18])=([QRBN])$/.exec(core))) w = m[1] + ' becomes a ' + PIECE[m[2]];
    else return core + sfx;
    return w + (sfx === '#' ? ' checkmate' : sfx === '+' ? ' check' : '');
  }
  var ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: '.', mdash: ', ', ndash: ', ', middot: ' ', times: ' takes ', rarr: ' ', larr: ' ' };
  function entity(all, name) {
    if (name[0] === '#') { var n = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10); try { return n > 0 ? String.fromCodePoint(n) : ' '; } catch (e) { return ' '; } }
    return ENT.hasOwnProperty(name) ? ENT[name] : ' ';
  }
  /* RS-D7, criterion 6: the words of one piece of a line, as she says them. In: the text or HTML that is on screen. Out: words,
     numbers and plain punctuation only. No tag, entity, symbol, piece figurine or emoji ever comes out. */
  function toSpeech(h) {
    var s = h == null ? '' : String(h);
    /* a line of moves with its Watch button (app.js mline), and its label: not in her bubble (app.js chipText), not read */
    s = s.replace(/<span class="mline">[\s\S]*?<button[^>]*class="mvplay"[^>]*>[\s\S]*?<\/button><\/span>/g, ' ').replace(/(The line|Their plan|Full line):\s*/g, '');
    s = s.replace(/<button[^>]*class="mvplay"[^>]*>[\s\S]*?<\/button>/g, ' ');
    /* a move shown as a piece picture and a square (app.js mvc, figs): its move, from data-san */
    s = s.replace(/<button[^>]*class="mvc"[^>]*data-san="([^"]*)"[^>]*>[\s\S]*?<\/button>/g, ' $1 ');
    s = s.replace(/<span class="san"[^>]*data-san="([^"]*)"[^>]*>(?:<span class="fig">[^<]*<\/span>)?[^<]*<\/span>/g, ' $1 ');
    /* RS-D19: a move that is being explained, in bold and followed by "means" or "is" (the notation lesson: "Nf3 means knight
       to f3"), keeps its letters: "N f 3". Any other move is read as words (RS-D8). */
    s = s.replace(/<b>(O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)<\/b>(?=\s+(?:means|is)\b)/g, function (all, m) { return m.replace(/[^A-Za-z0-9]/g, '').split('').join(' '); });
    s = s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
    s = s.replace(/<\/?(b|i|u|em|strong|span|small|sup|sub|a|code|mark)\b[^>]*>/gi, '').replace(/<[^>]*>/g, ' ');
    s = s.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, entity);
    s = s.replace(/[‘’ʼ]/g, "'").replace(/…/g, '.').replace(/[–—]/g, ', ').replace(/×/g, ' takes ');
    s = s.replace(SAN, function (all, pre, core, sfx, at) {
      var w = sanWords(core, sfx), before = s.slice(0, at) + pre, num = /\d\.+\s*$/.test(before); /* "2.Nf3": a move number, not a sentence end */
      var start = !num && (!/\S/.test(before) || /[.!?]\s*$/.test(before));
      return pre + (num && pre === '.' ? ' ' : '') + (start ? w.charAt(0).toUpperCase() + w.slice(1) : w);
    });
    /* a pawn move with check or mate ("e4+", "d8#"): the square stays as it is, the sign is said */
    s = s.replace(/(^|[^\w-])([a-h][1-8])([+#])(?![\w-])/g, function (all, pre, sq, sfx) { return pre + sq + (sfx === '#' ? ' checkmate' : ' check'); });
    /* a sign that stands alone (the notation lesson: "+ is check") has a name; "&" is "and" */
    s = s.replace(/(^|\s)\+(?=\s|$)/g, '$1plus').replace(/(^|\s)#(?=\s|$)/g, '$1hash').replace(/(^|\s)=(?=\s|$)/g, '$1equals').replace(/&/g, ' and ');
    s = s.replace(/[^\p{L}\p{N}\s.,;:!?'()%-]/gu, ' ');
    s = s.replace(/\s+/g, ' ').replace(/\s+([.,;:!?)])/g, '$1').replace(/\(\s+/g, '(').replace(/([.,;:!?])(?:\s*[.,;:])+/g, '$1').replace(/^[\s.,;:)-]+/, '').trim();
    return /[\p{L}\p{N}]/u.test(s) ? s : '';
  }
  /* A whole line: the headline, then the text, then the tip (RS-D7). Each is a sentence of its own. */
  function lineText(parts) {
    return (Array.isArray(parts) ? parts : []).map(toSpeech).filter(Boolean).map(function (p) { return /[.!?]$/.test(p) ? p : p.replace(/[,;:]$/, '') + '.'; }).join(' ');
  }
  /* RS-D3, RS-D13: Indian English if the phone has it, else another English, else null */
  function tag(l) { return typeof l === 'string' ? l.replace(/_/g, '-') : ''; }
  function isEn(l) { return /^en(-|$)/i.test(tag(l)); }
  /* The English tags of a list, best first: en-IN, en-GB, en-US, then the others as listed */
  function langs(list) {
    var en = (Array.isArray(list) ? list : []).filter(isEn).map(tag), want = ['en-in', 'en-gb', 'en-us'], out = [], i, j;
    function add(l) { if (out.indexOf(l) < 0) out.push(l); }
    for (i = 0; i < want.length; i++) for (j = 0; j < en.length; j++) if (en[j].toLowerCase() === want[i]) add(en[j].slice(0, 2).toLowerCase() + '-' + en[j].slice(3).toUpperCase());
    for (j = 0; j < en.length; j++) if (want.indexOf(en[j].toLowerCase()) < 0) add(en[j]);
    return out;
  }
  function pickLang(list) { var l = langs(list); return l.length ? l[0] : null; }
  function pickVoice(list) {
    var en = [], i;
    try { for (i = 0; list && i < list.length; i++) if (list[i] && isEn(list[i].lang)) en.push(list[i]); } catch (e) { return null; }
    function by(l) { for (var k = 0; k < en.length; k++) if (tag(en[k].lang).toLowerCase() === l) return en[k]; return null; }
    function own() { for (var k = 0; k < en.length; k++) if (en[k].default) return en[k]; return null; }
    return by('en-in') || own() || by('en-gb') || by('en-us') || en[0] || null;
  }

  /* ---------- settings and the app's facts (app.js sets them) ---------- */
  var DEF = { on: function () { return false; }, ready: noop, win: null, retry: [600, 1500, 4000, 10000] };
  var cfg = Object.assign({}, DEF);
  function W() { return cfg.win || (typeof window !== 'undefined' ? window : globalThis); }
  function doc() { return W().document || null; }
  function hidden() { var d = doc(); return !!(d && (d.hidden || d.visibilityState === 'hidden')); }
  var log = []; /* what was said and stopped (the e2e tests read it): { kind: 'say' | 'stop' | 'error', ... } */
  function note(o) { o.at = Date.now(); log.push(o); if (log.length > 200) log.splice(0, log.length - 200); }

  /* ---------- the engine: Android = the plugin, web = speechSynthesis. Which one, and whether it has an English voice, is found
     out once (the Android answer comes late: the phone's speech engine starts by itself after the app). ---------- */
  var eng = null, gen = 0, talk = null; /* eng: { kind, lang, voice } once a usable English voice is known; talk: { slot, id, n } */
  function plugin() {
    try { var C = W().Capacitor; if (C && typeof C.isNativePlatform === 'function' && C.isNativePlatform()) return (C.Plugins && C.Plugins.TextToSpeech) || false; } catch (e) { return false; }
    return null; /* not the app: the browser's own speech */
  }
  function found(e) { var was = !!eng; eng = e; if (!!e !== was) { try { cfg.ready(!!e); } catch (x) {} } }
  function probeWeb() {
    try {
      var w = W(), S = w.speechSynthesis;
      if (!S || typeof S.speak !== 'function' || typeof S.getVoices !== 'function' || typeof w.SpeechSynthesisUtterance !== 'function') return found(null);
      var v = pickVoice(S.getVoices());
      found(v ? { kind: 'web', lang: tag(v.lang), voice: v } : null);
    } catch (e) { found(null); }
  }
  function probeApp(P, g, n) {
    function again() { if (g !== gen || eng) return; var t = cfg.retry[n]; if (t != null) setTimeout(function () { probeApp(P, g, n + 1); }, t); }
    try {
      var r = P.getSupportedLanguages();
      if (!r || typeof r.then !== 'function') return again();
      r.then(function (x) {
        if (g !== gen) return;
        confirm(P, g, langs(x && x.languages), again);
      }).catch(again);
    } catch (e) { again(); }
  }
  /* Fix round 1: a listed language may not be usable (the plugin's speak refuses it): each tag is confirmed with
     isLanguageSupported, best first. rest: the tags after the one taken, for one more pick if speak is refused. */
  function confirm(P, g, list, none) {
    if (g !== gen || eng) return;
    if (!list.length) return none();
    var l = list[0], rest = list.slice(1);
    function take() { if (g === gen && !eng) found({ kind: 'app', lang: l, plugin: P, rest: rest }); }
    function next() { confirm(P, g, rest, none); }
    if (typeof P.isLanguageSupported !== 'function') return take();
    try {
      var r = P.isLanguageSupported({ lang: l });
      if (!r || typeof r.then !== 'function') return next();
      r.then(function (x) { if (x && x.supported === true) take(); else next(); }, function () { next(); });
    } catch (e) { next(); }
  }
  /* Asked at the start, and again when the app has a reason to (Settings opens): a voice installed meanwhile is found */
  function probe() {
    if (eng) return;
    var P = plugin(), g = ++gen;
    if (P) probeApp(P, g, 0); else if (P === null) probeWeb();
  }
  function available() { return !!eng; }

  function quiet() {
    if (!talk) return false;
    talk = null;
    try {
      if (eng && eng.kind === 'app') { var r = eng.plugin.stop(); if (r && typeof r.catch === 'function') r.catch(noop); }
      else if (eng) W().speechSynthesis.cancel();
    } catch (e) {}
    return true;
  }
  /* RS-D10: she stops at once. keep: a place ('say': her note) whose line is left to finish. */
  function stop(keep) { if (talk && keep && talk.slot === keep) return; if (quiet()) note({ kind: 'stop' }); }
  var seq = 0;
  function utter(slot, id, text, retry) {
    quiet();
    var me = { slot: slot, id: id, n: ++seq }, e0 = eng;
    /* the line ended, or failed (swallowed: RS-D13). A line that was stopped for a newer one is neither. */
    function over(bad) { if (talk !== me) return; talk = null; if (bad) note({ kind: 'error', slot: slot, id: id }); }
    /* Fix round 1, Android: speak was refused: once, the next English tag is taken and this line is read with it */
    function refused(err) {
      var mine = talk === me; over(true);
      /* only the language refusal moves her to the next tag; any other error is swallowed and the next line is tried as normal (scenario 10) */
      if (!/language/i.test(String((err && err.message) || err || ''))) return;
      if (retry || eng !== e0 || e0.moved || !e0.rest || !e0.rest.length) return;
      e0.moved = true; e0.lang = e0.rest[0];
      if (mine) utter(slot, id, text, true);
    }
    talk = me;
    try {
      if (eng.kind === 'app') {
        var r = eng.plugin.speak({ text: text, lang: eng.lang, rate: RATE, pitch: 1, volume: 1, queueStrategy: 0 });
        if (r && typeof r.then === 'function') r.then(function () { over(false); }, refused);
      } else {
        var w = W(), u = new w.SpeechSynthesisUtterance(text);
        u.text = text; u.lang = eng.lang; u.voice = eng.voice; u.rate = RATE;
        u.onend = function () { over(false); }; u.onerror = function () { over(true); };
        w.speechSynthesis.cancel(); /* never two voices at once (criterion 7) */
        w.speechSynthesis.speak(u);
      }
      note({ kind: 'say', text: text, lang: eng.lang, rate: RATE, slot: slot, id: id });
    } catch (e) { over(true); }
  }

  /* ---------- one line at a time (RS-D9 to RS-D11) ----------
     show(slot, id, parts, o): the line now in one of Rani's places (slot: the game, a set, a lesson, a review). id changes
     with the move, the step or the page, not only with the words. parts: [headline, text, tip], or null for a line she does
     not read (it still stops the line before it). Returns 'same' (a redraw: nothing happens), 'read' or 'stop'.
     o.again: read each time the player comes to it (a lesson page, a review step); without it a line is read once, ever.
     o.quiet: Settings or the level check is over it: it counts as shown and is not read. */
  var cur = {}, done = [];
  function show(slot, id, parts, o) {
    o = o || {};
    /* a redraw: nothing happens. Fix round 1: unless she is reading the line of another place (the player left a review or
       a lesson for the game): that one stops (RS-D10). Her own note ('say') is not a place on a screen. */
    if (cur[slot] === id) { if (talk && talk.slot !== slot && talk.slot !== 'say') stop(); return 'same'; }
    var was = done.indexOf(slot + '|' + id) > -1;
    var on = false; try { on = !!cfg.on(); } catch (e) {}
    /* PS1 fix round 1 (PS-D30): a line marked o.later (the sprint's result card) that would be read now but for the app
       being in the background (or on its way there, o.away) is not counted as shown: she stops, and reads it when the
       player is back and it is shown again. Every other line keeps RS-D10: shown in the background, it is not read later. */
    if (o.later && parts && on && eng && !o.quiet && (o.again || !was) && (hidden() || o.away) && lineText(parts)) { cur[slot] = null; stop(); return 'stop'; }
    cur[slot] = id;
    if (!was) { done.push(slot + '|' + id); if (done.length > 400) done.splice(0, done.length - 400); }
    var text = parts && on && eng && !o.quiet && !hidden() && (o.again || !was) ? lineText(parts) : '';
    if (!text) { stop(); return 'stop'; }
    utter(slot, id, text);
    return 'read';
  }
  function seen(slot, id) { cur[slot] = id; if (done.indexOf(slot + '|' + id) < 0) done.push(slot + '|' + id); }
  /* Her own note ("I'll read my lines aloud."): read once per key */
  function say(key, parts) { return show('say', key, parts); }

  /* ---------- wiring (browser only) ---------- */
  var listening = null, synth = null;
  function listen() {
    var d = doc();
    if (d && listening !== d && d.addEventListener) {
      listening = d;
      /* RS-D10: the app goes to the background, or the screen goes off: she stops */
      d.addEventListener('visibilitychange', function () { if (hidden()) stop(); });
    }
    try {
      var S = W().speechSynthesis;
      if (S && synth !== S && plugin() === null) { synth = S; if (S.addEventListener) S.addEventListener('voiceschanged', function () { if (W().speechSynthesis === S) probeWeb(); }); }
    } catch (e) {}
  }
  function reset(c) { quiet(); cfg = Object.assign({}, DEF, c || {}); eng = null; talk = null; cur = {}; done = []; gen++; log.length = 0; listen(); probe(); }
  listen(); probe();

  return { toSpeech: toSpeech, lineText: lineText, pickLang: pickLang, pickVoice: pickVoice, RATE: RATE,
    configure: function (c) { cfg = Object.assign({}, cfg, c || {}); }, reset: reset, probe: probe, available: available,
    show: show, seen: seen, say: say, stop: stop, talking: function () { return !!talk; }, lang: function () { return eng ? eng.lang : null; }, log: log };
});
