/* ---------- LM1: Learn from your mistakes (docs/specs/learn-from-mistakes.product.md). The player's own blunders as one-move
   puzzles: the list kept in the profile (prof.mist), its rhythm (LM-D11), its cap (LM-D6) and its merge (LM-D13).
   Pure: no DOM, no network, no chess rules (the app checks that a position and its answer can be played before it adds one).
   One entry: { id, fen, best, was, t, n, ok, due, done } and, once learned, dt
     id: the position ('my:' + the FEN without its move counters), so the same position is never kept twice (LM-D5)
     fen: the position before the blunder; best: the answer, the best move found at grading (uci); was: the move played (SAN)
     t: when it was made, or made again by a repeat; n: tries counted; ok: solves in a row that counted (0 or 1)
     due: from when it is asked; done: solved on two days (it has left the list, and is kept so a merge never brings it back)
     dt: when it was learned. A merge compares t and dt: the later event wins (LM-D15) ---------- */
(function (root, factory) {
  var M = factory();
  if (typeof module === 'object' && module.exports) module.exports = M; else root.Mistakes = M;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var MAX = 30, DONE_MAX = 200, SET = 10, AGAIN_DAYS = 3;
  var FEN = /^[1-8pnbrqkPNBRQK\/]{15,80} [wb] (?:-|[KQkq]{1,4}) (?:-|[a-h][36]) \d{1,3} \d{1,4}$/, UCI = /^[a-h][1-8][a-h][1-8]q?$/ /* LM-D23: never a promotion to a rook, bishop or knight: the puzzle board always promotes to a queen */, SAN = /^[A-Za-z0-9+#=\-]{2,10}$/;

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x) { x = +x; return isFinite(x) && x > 0 ? x : 0; }
  function key(fen) { return 'my:' + String(fen).split(' ').slice(0, 4).join(' '); }
  /* The start of this phone's day, days on: "tomorrow" and "in 3 days" hold from the morning (LM-D11). */
  function dayStart(now, days) { var d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime(); }
  function entry(x) {
    if (!isObj(x) || typeof x.fen !== 'string' || !FEN.test(x.fen) || x.id !== key(x.fen) || typeof x.best !== 'string' || !UCI.test(x.best) || typeof x.was !== 'string' || !SAN.test(x.was)) return null;
    var e = { id: x.id, fen: x.fen, best: x.best, was: x.was, t: num(x.t), n: Math.floor(num(x.n)), ok: +x.ok === 1 && x.done !== true ? 1 : 0, due: num(x.due), done: x.done === true };
    if (e.done) e.dt = Math.max(num(x.dt), e.t); /* learned after it was made */
    return e;
  }
  /* LM-D6: at most 30 that are still asked, the oldest goes first. The finished ones are kept apart (LM-D22: the 200 learned
     last), only so that a merge knows them. Oldest first. */
  function cap(list) {
    var by = function (a, b) { return a.t - b.t; }, when = function (a, b) { return a.dt - b.dt; };
    var keep = function (done) { return list.filter(function (e) { return e.done === done; }).sort(done ? when : by).slice(done ? -DONE_MAX : -MAX); };
    return keep(true).concat(keep(false)).sort(by);
  }
  /* Any saved value -> a clean list. A profile from before the update, or a broken value, reads as none (criterion 10). */
  function norm(x) {
    if (!Array.isArray(x)) return [];
    var seen = {}, out = [];
    x.forEach(function (r) { var e = entry(r); if (e && !seen[e.id]) { seen[e.id] = 1; out.push(e); } });
    return cap(out);
  }
  function live(list) { return norm(list).filter(function (e) { return !e.done; }); }
  /* LM-D7: the ones due now, the ones waiting longest first. */
  function due(list, now) { return live(list).filter(function (e) { return e.due <= now; }).sort(function (a, b) { return a.due - b.due || a.t - b.t; }); }
  function set(list, now) { return due(list, now).slice(0, SET); }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  /* A finished game's blunders (LM-D4). items: [{ fen, best, was }], in the order they were played. A new position is a new
     entry, due now (LM-D11). A position already kept is put back to "due now, not yet solved" (LM-D5), and so is a learned
     one: it comes back, to be solved on two days again (LM-D15). Each of these is a new making (t), which a merge sees.
     Returns { list, ids, made, was }: ids are this game's, for its end card (LM-D8); made: the ones that were not kept before;
     was: for each older one this game touched, the state it had before (LM-D21: a take back gives it back, see put). */
  function add(list, items, now) {
    var out = norm(list), ids = [], made = [], was = {};
    (items || []).forEach(function (it, i) {
      if (!isObj(it) || typeof it.fen !== 'string') return;
      var e = entry({ id: key(it.fen), fen: it.fen, best: it.best, was: it.was, t: now + i, n: 0, ok: 0, due: now, done: false }); if (!e) return;
      var old = find(out, e.id);
      if (old && made.indexOf(old.id) === -1 && !was[old.id]) was[old.id] = JSON.parse(JSON.stringify(old));
      if (old) { old.fen = e.fen; old.best = e.best; old.was = e.was; old.t = e.t; old.ok = 0; old.due = now; old.done = false; delete old.dt; }
      else { out.push(e); if (made.indexOf(e.id) === -1) made.push(e.id); }
      if (ids.indexOf(e.id) === -1) ids.push(e.id);
    });
    out = cap(out);
    var kept = function (id) { return !!find(out, id); };
    return { list: out, ids: ids.filter(kept), made: made.filter(kept), was: was };
  }
  /* LM-D21: entries go back in as they are given (the state an older puzzle had before a game touched it). */
  function put(list, entries) {
    var out = norm(list);
    (entries || []).forEach(function (x) { var e = entry(x); if (!e) return; var old = find(out, e.id); if (old) out[out.indexOf(old)] = e; else out.push(e); });
    return cap(out);
  }
  /* LM-D19: puzzles whose blunder is no longer in the game (a take back after its end): removed if never tried. */
  function drop(list, ids) {
    ids = ids || [];
    return norm(list).filter(function (e) { return ids.indexOf(e.id) === -1 || e.n > 0 || e.done; });
  }

  /* One counted try (LM-D11). Returns { list, state }: 'missed' (due tomorrow, the solves start again), 'again' (solved the
     first time: due in 3 days), 'learned' (solved the second time: done), or null when nothing changed (it is not kept, it
     is finished, or a solve of one that is not due yet: practice). */
  function record(list, id, ok, now) {
    var out = norm(list), e = find(out, id);
    if (!e || e.done || (ok && e.due > now)) return { list: out, state: null };
    e.n++;
    if (!ok) { e.ok = 0; e.due = dayStart(now, 1); return { list: out, state: 'missed' }; }
    if (e.ok >= 1) { e.ok = 0; e.done = true; e.dt = now; return { list: cap(out), state: 'learned' }; }
    e.ok = 1; e.due = dayStart(now, AGAIN_DAYS);
    return { list: out, state: 'again' };
  }

  /* Two copies (device a, cloud b). The later event wins (LM-D15, LM-D5): a making (t: a new blunder, a repeat, a learned one
     blundered again) or a learning (dt). A learned record wins over a live copy made before it was learned, so a finished one
     never comes back by itself; a live copy made after the learning wins. Two copies of the same making (LM-D13): the one
     with more tries, a tie keeps the device's. */
  function newer(x, y) {
    if (x.done && y.done) return y.dt > x.dt;
    if (x.done) return y.t > x.dt;
    if (y.done) return y.dt >= x.t;
    return y.t !== x.t ? y.t > x.t : y.n > x.n;
  }
  function merge(a, b) {
    var out = norm(a);
    norm(b).forEach(function (y) {
      var x = find(out, y.id);
      if (!x) { out.push(y); return; }
      if (newer(x, y)) out[out.indexOf(x)] = y;
    });
    return cap(out);
  }

  return { MAX: MAX, DONE_MAX: DONE_MAX, SET: SET, key: key, norm: norm, live: live, due: due, set: set, add: add, drop: drop, put: put, record: record, merge: merge };
});
