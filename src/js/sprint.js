/* ---------- PS1: Puzzle sprint (docs/specs/puzzle-sprint.product.md). The rules of a run: its words (PS-D12), its clock
   (PS-D1, PS-D25), the climb from easy to hard (PS-D13), the score and the best (PS-D19 to PS-D21).
   Pure: no DOM, no network, no chess rules, no engine. The clock is given the time and the pick is given its random number,
   so both are tested without a browser (tests/ps1.test.js). The app's glue is in app.js (PS1: PUZZLE SPRINT). ---------- */
(function (root, factory) {
  var S = factory();
  if (typeof module === 'object' && module.exports) module.exports = S; else root.Sprint = S;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var LIMIT = 180000 /* PS-D1: 3 minutes */, MISSES = 3 /* PS-D2 */, START = 500, STEP = 60, OPEN = 3, EASY = 700 /* PS-D13 */, SHOW = 1000 /* PS-D10: the answer arrow, about 1 second */;
  /* PS-D12: every word of the sprint, letter for letter from the spec's table */
  var COPY = {
    title: 'Puzzle sprint', text: 'Solve as many as you can in 3 minutes. Three misses end the run.', start: 'Start sprint',
    first: { time: 'Time is up.', misses: 'Three misses.', left: 'Run ended.' },
    again: 'Sprint again', review: 'Review missed', home: 'Home'
  };
  function int(x) { x = Math.floor(+x); return isFinite(x) && x > 0 ? x : 0; }
  function best(n) { return 'Best: ' + int(n); }
  /* "2:41": whole seconds left, counted up, so the clock reads 3:00 at the start and 0:00 only when the time is up */
  function time(ms) { var s = Math.ceil((+ms > 0 ? +ms : 0) / 1000); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function line(ms, solved, misses) { return time(ms) + ' · Solved ' + int(solved) + ' · Misses ' + int(misses) + ' of ' + MISSES; }
  /* PS-D19: while no run has solved a puzzle there is no best to name: "You solved 0." */
  function score(n, bestN, isNew) { return 'You solved ' + int(n) + '.' + (isNew ? ' New best!' : int(bestN) > 0 ? ' Your best is ' + int(bestN) + '.' : ''); }

  /* The clock (PS-D25): real elapsed time, from the times it is given. It runs from run() to stop(); the time between a
     stop and the next run does not count (PS-D10: the miss display). { used: ms counted so far, from: running since, or null } */
  function clock() { return { used: 0, from: null }; }
  function run(c, now) { if (c.from == null) c.from = +now; return c; }
  function stop(c, now) { if (c.from != null) { c.used += Math.max(0, +now - c.from); c.from = null; } return c; }
  function left(c, now) { return Math.max(0, LIMIT - c.used - (c.from != null ? Math.max(0, +now - c.from) : 0)); }
  function over(c, now) { return left(c, now) <= 0; }

  /* The climb (PS-D13), from the fourth puzzle on (the fourth aims near 680). n: how many puzzles the run has dealt before
     this one. top: the highest rating there is. */
  function aim(n, top) { return Math.min(START + STEP * int(n), +top || START); }
  /* A puzzle a run can use: from the bank (not a course's hand-made one, not one of the player's own blunders), with a line
     that needs no engine reply ('*') and no promotion to a rook, bishop or knight (the board always promotes to a queen). */
  function usable(p) {
    if (!p || p.hand || p.mist || !Array.isArray(p.sol) || !p.sol.length || !(+p.rating > 0)) return false;
    for (var i = 0; i < p.sol.length; i++) { var u = p.sol[i]; if (typeof u !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u) || (i % 2 === 0 && u.length === 5 && u[4] !== 'q')) return false; }
    return true;
  }
  /* The next puzzle: a random one near the aim that this run has not had. used: { id: 1 } for the run's own puzzles and any
     left out (today's unsolved daily puzzle). rng: a function giving a number from 0 up to 1. Near: within one step of the
     aim; where there is none (a thin part of the bank, or the top of the climb used up) the window widens a step at a time.
     null: nothing is left. */
  function pick(list, n, used, rng) {
    used = used || {};
    var pool = (Array.isArray(list) ? list : []).filter(function (p) { return usable(p) && !used[p.id]; });
    if (!pool.length) return null;
    var r = +rng(); if (!(r >= 0 && r < 1)) r = 0;
    /* PS-D13: the first three come from every puzzle rated under 700, so the openers vary (none left: the climb's rule) */
    var easy = int(n) < OPEN ? pool.filter(function (p) { return p.rating < EASY; }) : [];
    if (easy.length) return easy[Math.floor(r * easy.length)];
    var top = 0; pool.forEach(function (p) { if (p.rating > top) top = p.rating; });
    var a = aim(n, top), near = [], band = 0;
    while (!near.length) { band += STEP; near = pool.filter(function (p) { return Math.abs(p.rating - a) <= band; }); }
    return near[Math.floor(r * near.length)];
  }

  /* The saved best (prof.sprintBest): null until a run has solved at least 1 puzzle (PS-D19, PS-D21), else a whole number
     from 1. A 0 (an earlier build saved one) reads as none. */
  function normBest(x) {
    if (x == null || typeof x === 'boolean' || typeof x === 'object' || x === '') return null;
    var n = Math.floor(+x); return isFinite(n) && n >= 1 ? n : null;
  }
  /* PS-D20: two copies meet: the higher wins; a copy with no run yet never takes one away. */
  function mergeBest(a, b) { a = normBest(a); b = normBest(b); return a == null ? b : b == null ? a : Math.max(a, b); }
  /* A run has ended with this score. PS-D19: a new best only when it beats the saved best and is above 0 (the first run
     with a score above 0 is one). The best after it is never lower than before; a run of 0 with no best leaves none. */
  function result(saved, n) {
    var old = normBest(saved), s = int(n), isNew = s > 0 && (old == null || s > old);
    return { best: normBest(Math.max(old || 0, s)), isNew: isNew };
  }

  /* PS-D26: a puzzle's record (prof.puz) with sprint misses in it. sp: how many of its tries (n) are sprint misses made since
     the player's last try at it outside a sprint. Progress leaves those out; the next try outside a sprint clears sp, so
     they count from then on. */
  /* never more than the tries that were not solved (n minus ok), never under 0; a broken n or ok reads as 0 */
  function spOf(r) { var n = r ? int(r.n) : 0, ok = r ? int(r.ok) : 0, k = r ? int(r.sp) : 0; return Math.min(k, Math.max(0, n - ok)); }
  function missed(r) { r.sp = spOf(r) + 1; r.n = int(r.n) + 1; return r; } /* one more sprint miss on this record */
  function tried(r) { if (r) delete r.sp; return r; } /* a try outside a sprint */
  function counted(r) { return { n: (r ? int(r.n) : 0) - spOf(r), ok: r ? int(r.ok) : 0 }; } /* what Progress counts */
  /* A saved record's sp, made sane (a broken or too large one is put right; none stays none) */
  function cleanRec(r) { if (r && typeof r === 'object' && 'sp' in r) { var k = spOf(r); if (k > 0) r.sp = k; else delete r.sp; } return r; }

  return { LIMIT: LIMIT, MISSES: MISSES, START: START, STEP: STEP, SHOW: SHOW, COPY: COPY, best: best, time: time, line: line, score: score,
    clock: clock, run: run, stop: stop, left: left, over: over, aim: aim, usable: usable, pick: pick, normBest: normBest, mergeBest: mergeBest, result: result,
    OPEN: OPEN, EASY: EASY, missed: missed, tried: tried, counted: counted, cleanRec: cleanRec };
});
