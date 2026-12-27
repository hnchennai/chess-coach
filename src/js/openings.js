/* ---------- OT1: Opening trainer, part 1 (docs/specs/opening-trainer.product.md). The player's own opening lines come back on a
   growing rhythm: which lines are picked (OT-D1 to D3), when each is due (OT-D4 to D11), the due list and the set (OT-D12,
   D13), the result line's words (OT-D15) and the merge (OT-D17). Kept in the profile as prof.open.
   Pure: no DOM, no network, no chess rules (the drill in app.js plays and judges a line as before).
   prof.open = { lines: { id: { step, due, t } }, pick: { id: { on, t } } }
     lines: one record per line that was tried while it was due. No record: never tried, so due now (OT-D5).
       step: clean due runs in a row, 0 to 5 (the gap it now waits is STEPS[step - 1]); due: from when it is asked again (the
       start of a local day, OT-D9); t: when it was tried. A merge keeps the copy tried later.
     pick: one record per tick the player ever changed. No record: picked (OT-D1), but for a line of part 2 that starts
       unticked (OT-D21, below). on: the choice; t: when it was made. A merge keeps the newer choice. A line unticked keeps
       its record in lines (OT-D3).
   A line id this app does not know (a newer app's line) is kept as it is.
   OT2 (part 2, OT-D20 to D29): the app has 30 lines. The 23 new ones start unticked: the app's line says so ({ id, off: true },
   COURSE.BOOK), and this file is told by being given the line where part 1 gave its id. picked, setPick, isDue and record
   take either: an id reads as a line that starts ticked. No pick record is ever written for it: a record is only ever the
   player's own tap, so it always wins (OT-D21). why(): Rani's reason for one of the player's moves (OT-D22). ---------- */
(function (root, factory) {
  var O = factory();
  if (typeof module === 'object' && module.exports) module.exports = O; else root.Openings = O;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var STEPS = [1, 3, 7, 14, 30], SET = 4, MAX = 300, ID = /^[A-Za-z0-9_-]{1,40}$/, NOT_ID = /^(__proto__|constructor|prototype)$/, FAR = 31, MOST = 999;
  /* The spec's wording table, letter for letter. */
  var COPY = { title: 'Your openings', pick: 'Pick your openings', white: 'As White', black: 'As Black', due: 'Due' };
  /* OT2's wording (part 2's table). NONE: Train's list with no line ticked (OT-D25). */
  var NONE = 'No openings picked. Tap "Pick your openings" to add some.';

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x) { return typeof x === 'number' && isFinite(x) && x >= 0 ? x : -1; }
  /* The start of this phone's day, days on (OT-D9, as LM-D16). */
  function dayStart(now, days) { var d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime(); }
  function isId(id) { id = String(id); return ID.test(id) && !NOT_ID.test(id); }
  function own(t, id) { return Object.prototype.hasOwnProperty.call(t, id) ? t[id] : null; }
  /* A wrong clock never locks a line out (fix round 1): the longest real gap is 30 days, so a date more than 31 days on is
     not one the rhythm gave. due against the record's own time: a broken record, read as never tried (at load and before a
     merge compares). due against now (live): the record of a clock that ran ahead reads as due now, its steps from the start. */
  function near(due, from) { return due <= dayStart(from, FAR); } /* false for a time that is no date (1e300) */
  function live(l, now) { return l && near(l.due, now) ? l : null; }
  function lineRec(x) {
    if (!isObj(x) || num(x.step) < 0 || num(x.due) < 0 || !(num(x.t) > 0) || !near(x.due, x.t)) return null;
    return { step: Math.min(STEPS.length, Math.floor(x.step)), due: x.due, t: x.t };
  }
  function pickRec(x) { return isObj(x) && typeof x.on === 'boolean' && num(x.t) >= 0 ? { on: x.on, t: x.t } : null; }
  function table(x, rec) {
    var out = {}, n = 0;
    if (isObj(x)) Object.keys(x).forEach(function (id) { var r = isId(id) && n < MAX ? rec(x[id]) : null; if (r) { out[id] = r; n++; } });
    return out;
  }
  /* Any saved value -> a clean state (a new object). A profile from before the update, or a broken value, reads as the start:
     every line picked, none tried (OT-D17, criterion 9). */
  function norm(x) { return { lines: table(isObj(x) ? x.lines : null, lineRec), pick: table(isObj(x) ? x.pick : null, pickRec) }; }

  /* OT2: a line of the app ({ id, off }) or its id. off: it starts unticked (OT-D21). */
  function lid(b) { return isObj(b) ? b.id : b; }
  function startsOff(b) { return isObj(b) && b.off === true; }
  function picked(o, b) {
    var p = isObj(o) && isObj(o.pick) ? own(o.pick, lid(b)) : null;
    if (p && p.on === false) return false;
    if (p && p.on === true) return true; /* OT-D21: the player's own choice wins */
    return !startsOff(b);
  }
  /* OT-D2: one tap, saved at once by the caller. A second choice in the same instant is still the newer one. */
  function setPick(o, b, on, now) {
    var out = norm(o), id = lid(b); if (!isId(id)) return out;
    var old = own(out.pick, id);
    out.pick[id] = { on: !!on, t: Math.max(num(now), old ? old.t + 1 : 0, 0) };
    return out;
  }
  /* OT-D3, D5: only a picked line is in the rhythm; one never tried is due now. */
  function isDue(o, b, now) { var s = norm(o), id = lid(b), l = live(own(s.lines, id), now); return isId(id) && picked(s, b) && (!l || l.due <= now); }
  /* OT-D12, D13: the picked lines due now, the longest overdue first (one never tried has always been due); the list's own
     order breaks a tie. book: the app's lines ({ id, off, ... }); the same objects come back. */
  function due(o, book, now) {
    var s = norm(o), since = function (b) { var l = live(own(s.lines, b.id), now); return l ? l.due : 0; };
    return (book || []).map(function (b, i) { return { b: b, i: i }; }).filter(function (x) { return isDue(s, x.b, now); })
      .sort(function (x, y) { return since(x.b) - since(y.b) || x.i - y.i; }).map(function (x) { return x.b; });
  }
  function set(o, book, now) { return due(o, book, now).slice(0, SET); }

  /* A line was finished (OT-D10: only then). mistakes: wrong moves and hints (OT-D8). Returns { open, res }.
     res is null when it did not count: the line is not picked, or it is not due (practice, OT-D11); open is then unchanged.
     It counted: res = { mistakes, days }: clean, one step up, due in 1, 3, 7, 14, then 30 days (OT-D6); with a mistake, due
     tomorrow and the steps start again (OT-D7). */
  function record(o, b, mistakes, now) {
    var out = norm(o), id = lid(b);
    if (!isId(id) || !isDue(out, b, now)) return { open: out, res: null };
    var m = Math.min(MOST, Math.max(0, Math.floor(+mistakes || 0))) /* 999 at most: what a saved set's check allows (flow.js) */, old = live(own(out.lines, id), now), step = m ? 0 : Math.min(STEPS.length, (old ? old.step : 0) + 1), days = m ? 1 : STEPS[step - 1];
    out.lines[id] = { step: step, due: dayStart(now, days), t: now };
    return { open: out, res: { mistakes: m, days: days } };
  }
  /* OT-D15: the result line of a line that counted (null: it did not, the message is the drill's own). */
  function line(res) {
    if (!res) return null;
    if (res.mistakes) return res.mistakes + (res.mistakes === 1 ? ' mistake' : ' mistakes') + '. This one comes back tomorrow.';
    return 'You know this one. I will ask again ' + (res.days === 1 ? 'tomorrow' : 'in ' + res.days + ' days') + '.';
  }
  function label(n) { return COPY.title + ' (' + n + ')'; }
  /* OT2 (OT-D22): Rani's reason for the move at ply (0 is the line's first move), which must be one of the player's own:
     why[k] is the reason for the player's k-th own move. '' when the line has none for it (the drill then says its own
     sentence, as before part 2). */
  function why(b, ply) {
    if (!isObj(b) || !Array.isArray(b.why) || typeof ply !== 'number' || ply < 0 || Math.floor(ply) !== ply) return '';
    if ((ply % 2 === 0) !== (b.side === 'w')) return '';
    var w = b.why[Math.floor(ply / 2)];
    return typeof w === 'string' && w.trim() ? w : '';
  }

  /* Two copies (OT-D17): per line the copy tried later wins; per tick the newer choice wins. A tie on the time is settled by
     the records themselves, so both phones end with the same state whichever merges. */
  function later(x, y) { return y.t !== x.t ? y.t > x.t : JSON.stringify(y) > JSON.stringify(x); }
  function join(a, b) { var out = {}; Object.keys(a).forEach(function (k) { out[k] = a[k]; }); Object.keys(b).forEach(function (k) { var x = own(out, k); if (!x || later(x, b[k])) out[k] = b[k]; }); return out; }
  /* now (the profile's merge gives it): a line record tried after now is from a clock that ran ahead. It is kept, with its
     step (a merge never deletes progress): its time becomes now, so it cannot win every merge to come, and its date is 30
     days after that at the most, so no later load reads it as broken. */
  function clamp(lines, now) {
    if (!(num(now) > 0)) return lines;
    var out = {};
    Object.keys(lines).forEach(function (k) { var l = lines[k], t = Math.min(l.t, now); out[k] = t === l.t ? l : { step: l.step, due: Math.min(l.due, dayStart(t, STEPS[STEPS.length - 1])), t: t }; });
    return out;
  }
  function merge(a, b, now) { var x = norm(a), y = norm(b); return { lines: join(clamp(x.lines, now), clamp(y.lines, now)), pick: join(x.pick, y.pick) }; }

  return { STEPS: STEPS, SET: SET, COPY: COPY, NONE: NONE, norm: norm, picked: picked, setPick: setPick, isDue: isDue, due: due, set: set, record: record, line: line, label: label, why: why, merge: merge };
});
