/* ---------- BG1: Bring your games (docs/specs/bring-your-games.product.md). A game played elsewhere comes in as game text
   (PGN): this file reads the text (BG-D4 to D8), keeps the list "Games you brought" (BG-D16 to D19) and holds the wording.
   Pure: no DOM, no network, no storage. The chess rules are chess.js, handed in by the caller (read, norm).
   scan(text)       -> { err: 'read' } or { games: [raw] }: the games of the text, the first 50 (BG-D5). Nothing is played yet.
   read(raw, Chess) -> { err: 'read' | 'start' } or { game: { w, b, res, d, sans } }: one game checked and played (BG-D6, D8).
   One kept game: { id, t, d, w, b, user, res, sans, ann, notes }
     id: 'b' + the time it was brought; t: that time; d: the game's date from the text, or t (BG-D18)
     w, b: the two names from the text ('' when there is none); user: the player's side; res: W, L, D or '' from that side
     sans: the moves; ann: the grade of each of the player's moves; notes: Rani's note for every move, as a review shows them ---------- */
(function (root, factory) {
  var B = factory();
  if (typeof module === 'object' && module.exports) module.exports = B; else root.Bring = B;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var MAX_BYTES = 2 * 1024 * 1024, MIN_PLIES = 4, MAX_PLIES = 600, PICK = 50, KEEP = 10, NAME_MAX = 40, KEY = 'suresh-chess-coach.brought.v1';
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
  var COPY = {
    button: 'Bring a game', title: 'Bring a game',
    line: 'Paste a game from Lichess, Chess.com or any chess app. Rani will review it and turn your blunders into puzzles.',
    open: 'Open a file', read: 'Read game', which: 'Which game?', side: 'Which side were you?', white: 'White', black: 'Black',
    reading: 'Rani is reading your game. Move ', of: ' of ', cancel: 'Cancel', list: 'Games you brought', noNames: 'Brought game',
    vs: ' vs ', moves: ' moves', move: ' move', won: 'Won', lost: 'Lost', draw: 'Draw', review: 'Review', sep: ' \u00B7 ',
    errRead: 'I could not read a game in that text.', errStart: 'I can only read games that start from the normal starting position.'
  };
  var CLS = { best: 1, good: 1, inacc: 1, mist: 1, blund: 1 }, RES = { '1-0': 1, '0-1': 1, '1/2-1/2': 1 };
  var SAN = /^[A-Za-z0-9+#=\-]{2,8}$/, SQ = /^[a-h][1-8]$/, ID = /^b\d{1,16}$/;

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x) { return typeof x === 'number' && isFinite(x) && x > 0 ? x : 0; }
  function str(x, max) { return typeof x === 'string' ? x.slice(0, max) : ''; }
  /* BG-D7: the size in bytes (as a file is measured), so a pasted text and an opened file have the same limit. */
  function tooBig(text) {
    var n = text.length, b = 0, i, c;
    if (n > MAX_BYTES) return true;
    if (n * 3 <= MAX_BYTES) return false;
    for (i = 0; i < n; i++) { c = text.charCodeAt(i); b += c < 0x80 ? 1 : c < 0x800 ? 2 : c >= 0xD800 && c <= 0xDBFF ? (i++, 4) : 3; if (b > MAX_BYTES) return true; }
    return false;
  }
  /* A name from the text: plain short text. "?" (the text's own mark for "not known") and nothing are no name. */
  function name(x) {
    var s = typeof x === 'string' ? x.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim() : '';
    return s === '?' || s === '-' ? '' : s.slice(0, NAME_MAX).trim();
  }
  /* "2026.12.12" -> the start of that day on this phone; 0 when the text has no full, real date. */
  function day(x) {
    var m = /^(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})$/.exec(typeof x === 'string' ? x.trim() : ''); if (!m) return 0;
    var y = +m[1], mo = +m[2], d = +m[3], dt = new Date(y, mo - 1, d);
    return y >= 1000 && dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? dt.getTime() : 0;
  }
  function result(x) { x = typeof x === 'string' ? x.trim().replace(/\u00BD/g, '1/2') : ''; return RES[x] ? x : ''; }

  /* The text's games (BG-D4, D5). Kept of each: its tags and the main line's move words, not yet played. Skipped: comments
     ({...} and ; to the end of the line), side lines ((...), nested), move numbers, marks (!, ?, $1), clock times (they are
     inside comments) and the result mark. A new game starts at a tag after moves, or at a move after a result mark. */
  var TAG = /\[\s*([A-Za-z0-9_]{1,40})\s*"((?:[^"\\\n]|\\.)*)"\s*\]/y, MARK = /^(?:1-0|0-1|1\/2-1\/2|\u00BD-\u00BD|\*)$/;
  function scan(text) {
    if (typeof text !== 'string' || tooBig(text)) return { err: 'read' };
    var games = [], cur = null, i = 0, n = text.length, bol = true, c, j, d, m, tok;
    function open() { if (!cur) cur = { tags: {}, toks: [], mark: '', over: false }; return cur; }
    /* review round 1: a game is its moves. Tags with no moves, and a few loose words with no tags (a greeting, a link), are no game */
    function close() { if (cur && cur.toks.length && (cur.toks.length >= MIN_PLIES || Object.keys(cur.tags).length)) games.push(cur); cur = null; }
    function eol(k) { var e = text.indexOf('\n', k); return e === -1 ? n : e; }
    function brace(k) { var e = text.indexOf('}', k); return e === -1 ? n : e + 1; }
    while (i < n && games.length < PICK) {
      c = text[i];
      if (c === '\n') { bol = true; i++; continue; }
      if (c <= ' ' || c === '\uFEFF' || c === '\u00A0') { i++; continue; }
      if (c === '%' && bol) { i = eol(i); continue; }
      bol = false;
      if (c === ';') { i = eol(i); continue; }
      if (c === '{') { i = brace(i); continue; }
      if (c === '(') {
        for (d = 1, i++; i < n && d; ) { c = text[i]; if (c === '{') { i = brace(i); continue; } if (c === ';') { i = eol(i); continue; } if (c === '(') d++; else if (c === ')') d--; i++; }
        continue;
      }
      if (c === ')' || c === '}') { i++; continue; }
      if (c === '[') {
        TAG.lastIndex = i; m = TAG.exec(text);
        if (!m) { i++; continue; }
        if (cur && (cur.toks.length || cur.over)) close();
        if (!(m[1] in open().tags)) cur.tags[m[1]] = m[2].replace(/\\(.)/g, '$1').slice(0, 200);
        i = TAG.lastIndex; continue;
      }
      for (j = i; j < n; j++) { c = text[j]; if (c <= ' ' || c === '{' || c === '(' || c === ')' || c === ';' || c === '\uFEFF' || c === '\u00A0') break; }
      tok = text.slice(i, j); i = j;
      if (MARK.test(tok)) { if (cur && cur.over) close(); open().mark = result(tok); cur.over = true; continue; }
      if (tok[0] === '$') continue;
      tok = tok.replace(/^\d+\.+/, '').replace(/^\.+/, '').replace(/[!?]+$/, '');
      if (!tok || /^\d+$/.test(tok) || !/[A-Za-z0-9]/.test(tok) || tok === 'e.p.') continue;
      if (cur && cur.over) close();
      if (open().toks.length <= MAX_PLIES) cur.toks.push(tok.slice(0, 12).replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O'));
    }
    close();
    games = games.slice(0, PICK).map(function (g) {
      var t = g.tags, fen = typeof t.FEN === 'string' ? t.FEN.trim().split(/\s+/).slice(0, 4).join(' ') : '', v = typeof t.Variant === 'string' ? t.Variant.trim().toLowerCase() : '';
      /* BG-D8: a set-up position (a FEN that is not the normal start, or SetUp with none) or a chess variant */
      var normal = fen ? fen === START : String(t.SetUp || '').trim() !== '1';
      if (v && v !== 'standard' && v !== 'chess' && v !== 'normal' && !(v === 'from position' && fen === START)) normal = false;
      return { w: name(t.White), b: name(t.Black), res: result(t.Result) || g.mark, d: day(t.Date) || day(t.UTCDate), normal: normal, toks: g.toks };
    });
    return games.length ? { games: games } : { err: 'read' };
  }
  /* One game checked and played from the normal starting position (BG-D6). Every move must be legal; a game need not be
     finished. Chess: chess.js. The moves kept are the app's own spelling of them. */
  function read(raw, Chess) {
    if (!isObj(raw) || !Array.isArray(raw.toks)) return { err: 'read' };
    if (!raw.normal) return { err: 'start' };
    if (raw.toks.length < MIN_PLIES || raw.toks.length > MAX_PLIES) return { err: 'read' };
    var g = new Chess(), i, m;
    for (i = 0; i < raw.toks.length; i++) { try { m = g.move(raw.toks[i], { sloppy: true }); } catch (e) { m = null; } if (!m) return { err: 'read' }; }
    return { game: { w: raw.w, b: raw.b, res: raw.res, d: raw.d, sans: g.history() } };
  }
  function error(code) { return code === 'start' ? COPY.errStart : COPY.errRead; }

  /* The words */
  function names(w, b) { return w && b ? w + COPY.vs + b : COPY.noNames; }
  /* BG-D5: a "Which game?" row: the two names, the result and the date from the text (the app writes the date as a row's) */
  function pickRow(raw) { return { names: names(raw.w, raw.b), res: raw.res, d: raw.d }; }
  /* BG-D9: "White (Asha)", or just "White" */
  function sideLabel(c, nm) { return (c === 'w' ? COPY.white : COPY.black) + (nm ? ' (' + nm + ')' : ''); }
  function moves(plies) { return Math.ceil(plies / 2); }
  /* BG-D10: "Rani is reading your game. Move 12 of 40." */
  function reading(k, n) { return COPY.reading + k + COPY.of + n + '.'; }
  function outcome(res, user) { return res === '1/2-1/2' ? 'D' : res === '1-0' ? (user === 'w' ? 'W' : 'L') : res === '0-1' ? (user === 'b' ? 'W' : 'L') : ''; }
  /* BG-D18: "12 Dec · Asha vs Ravi · White · 40 moves · Lost". ds: the date as the app writes a game row's. */
  function line(e, ds) {
    var n = moves(e.sans.length);
    return [ds, names(e.w, e.b), e.user === 'w' ? COPY.white : COPY.black, n + (n === 1 ? COPY.move : COPY.moves), { W: COPY.won, L: COPY.lost, D: COPY.draw }[e.res] || ''].filter(Boolean).join(COPY.sep);
  }
  /* The other side's name, for the review's board; '' when the text has none */
  function oppName(e) { return e.user === 'w' ? e.b : e.w; }

  /* The list */
  function same(e) { return e.user + '|' + e.sans.join(' '); }
  function entry(game, user, ann, notes, now) {
    return { id: 'b' + now, t: now, d: game.d || now, w: game.w || '', b: game.b || '', user: user, res: outcome(game.res, user), sans: game.sans.slice(), ann: ann || {}, notes: notes || {} };
  }
  /* BG-D17: newest first, at most 10. BG-D16: the same moves with the same side take the earlier copy's place. */
  function add(list, e) {
    var k = same(e);
    return [e].concat((list || []).filter(function (x) { return x.id !== e.id && same(x) !== k; })).slice(0, KEEP);
  }
  function mine(user, i) { return i % 2 === (user === 'w' ? 0 : 1); }
  function noteOf(x, own) {
    if (!isObj(x)) return null;
    if (own) {
      if (x.side !== 'u' || !CLS[x.cls]) return null;
      var b = x.best;
      return { side: 'u', cls: x.cls, san: str(x.san, 12), text: str(x.text, 4000), tip: str(x.tip, 2000), tag: typeof x.tag === 'string' ? x.tag.slice(0, 40) : null, ev: typeof x.ev === 'number' && isFinite(x.ev) ? x.ev : 0,
        best: isObj(b) && SQ.test(b.from) && SQ.test(b.to) && typeof b.san === 'string' && SAN.test(b.san) ? { from: b.from, to: b.to, san: b.san } : null };
    }
    if (x.side !== 'e' || !Array.isArray(x.why)) return null;
    return { side: 'e', why: x.why.filter(function (w) { return isObj(w) && typeof w.h === 'string'; }).slice(0, 12).map(function (w) { return { c: str(w.c, 20), h: w.h.slice(0, 2000) }; }), ev: typeof x.ev === 'number' && isFinite(x.ev) ? x.ev : 0 };
  }
  function clean(x, Chess) {
    if (!isObj(x) || typeof x.id !== 'string' || !ID.test(x.id) || !num(x.t) || (x.user !== 'w' && x.user !== 'b')) return null;
    var s = x.sans, i, n, g;
    if (!Array.isArray(s) || s.length < MIN_PLIES || s.length > MAX_PLIES) return null;
    for (i = 0; i < s.length; i++) if (typeof s[i] !== 'string' || !SAN.test(s[i])) return null;
    if (Chess) { g = new Chess(); for (i = 0; i < s.length; i++) { try { if (!g.move(s[i])) return null; } catch (e) { return null; } } }
    var e = { id: x.id, t: x.t, d: num(x.d) || x.t, w: name(x.w), b: name(x.b), user: x.user, res: x.res === 'W' || x.res === 'L' || x.res === 'D' ? x.res : '', sans: s.slice(), ann: {}, notes: {} };
    for (i = 0; i < s.length; i++) {
      n = isObj(x.notes) ? noteOf(x.notes[i], mine(e.user, i)) : null;
      if (n) e.notes[i] = n;
      if (mine(e.user, i)) { if (n) e.ann[i] = n.cls; else if (isObj(x.ann) && CLS[x.ann[i]] && typeof x.ann[i] === 'string') e.ann[i] = x.ann[i]; }
    }
    return e;
  }
  /* Any saved value -> a clean list (BG-D19): a broken value reads as an empty list, a broken game is left out. With Chess
     the moves are played, so a kept game can always be reviewed. */
  function norm(x, Chess) {
    if (!Array.isArray(x)) return [];
    var ids = {}, keys = {}, out = [];
    x.map(function (r) { return clean(r, Chess); }).filter(Boolean).sort(function (a, b) { return b.t - a.t; }).forEach(function (e) {
      var k = same(e); if (ids[e.id] || keys[k]) return;
      ids[e.id] = keys[k] = 1; out.push(e);
    });
    return out.slice(0, KEEP);
  }
  /* The phone's storage is full: a copy of the list in which the oldest game that still has its notes gives them up (its
     grades stay; its review grades each move again when it is opened, as a past game's does). null: nothing left to give up. */
  function lean(list) {
    var at = -1;
    list.forEach(function (e, i) { if (Object.keys(e.notes || {}).length && (at === -1 || e.t < list[at].t)) at = i; });
    if (at === -1) return null;
    return list.map(function (e, i) { if (i !== at) return e; var c = {}; Object.keys(e).forEach(function (k) { c[k] = e[k]; }); c.notes = {}; return c; });
  }

  return { COPY: COPY, KEY: KEY, MAX_BYTES: MAX_BYTES, MIN_PLIES: MIN_PLIES, MAX_PLIES: MAX_PLIES, PICK: PICK, KEEP: KEEP, NAME_MAX: NAME_MAX,
    scan: scan, read: read, error: error, pickRow: pickRow, sideLabel: sideLabel, moves: moves, reading: reading, outcome: outcome, line: line, oppName: oppName,
    entry: entry, add: add, norm: norm, lean: lean };
});
