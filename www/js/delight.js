/* ---------- Delight (U3, docs/specs/delight.product.md): soft sounds, a short buzz on a capture (Android), the 2D piece slide
   and Rani's cheer with gold stars around the board. The sounds are made here with Web Audio (U3-D7: no sound files, original).
   Pure parts (which sound, which moves, which pieces slide, where the stars go) need no DOM and are tested in tests/u3.test.js.
   Everything fails silently: a browser without sound or vibration just has none (scenario 9). ---------- */
(function (root, factory) {
  var D = factory();
  if (typeof module === 'object' && module.exports) module.exports = D; else root.Delight = D;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function W() { return typeof window !== 'undefined' ? window : globalThis; }
  function doc() { return W().document || null; }
  function noop() {}

  /* ---------- the pure rules ---------- */
  /* Criterion 2: one sound per move. Check wins over capture, capture over a plain move (castling is a plain move). */
  function soundOf(m) {
    if (!m) return null;
    if (/[+#]/.test(m.san || '')) return 'check';
    if (m.captured || /[ce]/.test(m.flags || '')) return 'capture';
    return 'move';
  }
  /* U3-D8: the one legal move that turns position a into position b, by the side to move in a (only the pieces of b are
     compared, so a lesson step written with either side to move counts), or null: no change, a jump of many moves, a take
     back, a step back, a new position. */
  function placement(f) { return String(f || '').split(' ')[0]; }
  function oneMove(Chess, a, b) {
    if (!Chess || !a || !b) return null;
    var to = placement(b); if (!to || placement(a) === to) return null;
    try {
      var g = new Chess(); if (!g.load(String(a))) return null;
      var ms = g.moves({ verbose: true });
      for (var i = 0; i < ms.length; i++) { g.move(ms[i]); var hit = placement(g.fen()) === to; g.undo(); if (hit) return ms[i]; }
    } catch (e) {}
    return null;
  }
  /* U3-D9: a capture buzzes in a game, a puzzle or a drill (by either side); not in a review step or on a lesson page. */
  var BUZZ_MODES = { play: 1, friend: 1, puzzle: 1, drill: 1, book: 1, placement: 1 };
  function buzzes(mode, m) { return !!(m && BUZZ_MODES[mode] && (m.captured || /[ce]/.test(m.flags || ''))); }
  /* Criterion 6: the pieces that slide: the piece, and the rook too when castling */
  function slidePairs(m) {
    var out = [[m.from, m.to]], r = m.to[1], f = m.flags || '';
    if (f.indexOf('k') > -1) out.push(['h' + r, 'f' + r]);
    else if (f.indexOf('q') > -1) out.push(['a' + r, 'd' + r]);
    return out;
  }
  /* The square the taken piece stood on (en passant: the pawn beside the target square) */
  function takenSq(m) { if (!m || !(m.captured || /[ce]/.test(m.flags || ''))) return null; return (m.flags || '').indexOf('e') > -1 ? m.to[0] + m.from[1] : m.to; }
  /* Criterion 5 (U3-D4): where the stars go. Centres outside the board's box, on each side with room for a whole star, inside
     the screen. A star grows to 1.1 and turns up to 24 degrees as it bursts, so it can reach REACH x size across: every centre
     keeps half of that plus 2px clear of the board. dx, dy: the way it flies (outward only). r: a DOMRect-like box.
     avoid (fix round 1, fix 1): boxes of buttons, links, labels and text near the board. A star whose largest box, grown by
     its flight (FLY px), touches one is left out: fewer stars, or none. */
  var REACH = 1.35, FLY = 10, MAX_STARS = 14;
  /* Fix round 2 (Q6): candidates every star-width or so along each side, in two rings (just outside the board, and one star
     further out), so a star can find the free gap between two buttons or words. Then at most MAX_STARS, a star-width apart,
     spread evenly around the board. */
  function starSpots(r, vw, vh, size, avoid) {
    var h = size * REACH / 2, off = h + 2, need = 2 * h + 2, gap = size * REACH, cand = [];
    var room = { t: r.top >= need, b: vh - r.bottom >= need, l: r.left >= need, r: vw - r.right >= need };
    function clear(x, y) {
      var a = avoid || [], k = h + FLY;
      for (var j = 0; j < a.length; j++) if (x - k < a[j].right && x + k > a[j].left && y - k < a[j].bottom && y + k > a[j].top) return false;
      return true;
    }
    function fits(x, y) { return x - h >= 0 && y - h >= 0 && x + h <= vw && y + h <= vh && clear(x, y); }
    function add(x, y, dx, dy, at, side, out1) { if (!fits(x, y)) return false; cand.push({ x: x, y: y, dx: dx, dy: dy, at: at, side: side, out1: out1 }); return true; }
    var W2 = r.width, H2 = r.height, P = 2 * (W2 + H2), nx = Math.max(3, Math.floor(W2 / gap)), ny = Math.max(3, Math.floor(H2 / gap)), i, ring, o;
    /* U5 criterion 20: a board with no room at its left and right (an upright phone, the board edge to edge) has its stars
       above and below only: one place per star-width along each side, just outside the board (one star further out where a
       word or a button is in the way). At the end every other star there moves one star further out, so they stand in two
       rows, not one. Wide screens and sideways phones are as before. */
    var up = !room.l && !room.r;
    for (ring = 0; ring < 2; ring++) {
      o = off + ring * gap;
      for (i = 0; i < nx; i++) {
        var x = r.left + (i + 0.5) * W2 / nx, sx = x < (r.left + r.right) / 2 ? -1 : 1, f = (i + 0.5) / nx;
        if (up) {
          if (!ring && room.t && !add(x, r.top - off, sx * 0.5, -1, f * W2, 't')) add(x, r.top - off - gap, sx * 0.5, -1, f * W2, 't', 1);
          if (!ring && room.b && !add(x, r.bottom + off, sx * 0.5, 1, W2 + H2 + (1 - f) * W2, 'b')) add(x, r.bottom + off + gap, sx * 0.5, 1, W2 + H2 + (1 - f) * W2, 'b', 1);
          continue;
        }
        if (room.t) add(x, r.top - o, sx * 0.5, -1, f * W2, 't');
        if (room.b) add(x, r.bottom + o, sx * 0.5, 1, W2 + H2 + (1 - f) * W2, 'b');
      }
      for (i = 0; i < ny; i++) {
        var y = r.top + (i + 0.5) * H2 / ny, sy = y < (r.top + r.bottom) / 2 ? -1 : 1, g = (i + 0.5) / ny;
        if (room.r) add(r.right + o, y, 1, sy * 0.5, W2 + g * H2, 'r');
        if (room.l) add(r.left - o, y, -1, sy * 0.5, 2 * W2 + H2 + (1 - g) * H2, 'l');
      }
      if (room.t && room.l) add(r.left - o, r.top - o, -1, -1, 0, 'c');
      if (room.t && room.r) add(r.right + o, r.top - o, 1, -1, W2, 'c');
      if (room.b && room.r) add(r.right + o, r.bottom + o, 1, 1, W2 + H2, 'c');
      if (room.b && room.l) add(r.left - o, r.bottom + o, -1, 1, 2 * W2 + H2, 'c');
    }
    /* the inner ring first, then a star-width apart from every star already taken */
    var out = [];
    cand.forEach(function (c) { if (out.every(function (q) { return Math.hypot(q.x - c.x, q.y - c.y) >= gap; })) out.push(c); });
    /* no long row of stars on one side: each side keeps about one star per 72px of its length, picked evenly */
    var cap = { t: Math.max(3, Math.round(W2 / 72)), b: Math.max(3, Math.round(W2 / 72)), l: Math.max(3, Math.round(H2 / 72)), r: Math.max(3, Math.round(H2 / 72)), c: 4 };
    out.sort(function (a, b) { return a.at - b.at; });
    out = ['t', 'r', 'b', 'l', 'c'].reduce(function (acc, sd) {
      var g = out.filter(function (c) { return c.side === sd; }), n = cap[sd];
      if (g.length > n) { var st = (g.length - 1) / (n - 1), keep = []; for (var q = 0; q < n; q++) keep.push(g[Math.round(q * st)]); g = keep; }
      return acc.concat(g);
    }, []);
    out.sort(function (a, b) { return a.at - b.at; });
    if (out.length > MAX_STARS) { var k = out.length / MAX_STARS, pick = []; for (i = 0; i < MAX_STARS; i++) pick.push(out[Math.floor(i * k)]); out = pick; }
    if (up) ['t', 'b'].forEach(function (sd) {
      out.filter(function (c) { return c.side === sd; }).forEach(function (c, n) {
        var y = c.y + (sd === 't' ? -gap : gap);
        if (n % 2 && !c.out1 && fits(c.x, y)) c.y = y;
      });
    });
    return out.map(function (c) { return { x: c.x, y: c.y, dx: c.dx, dy: c.dy }; });
  }

  /* ---------- settings and the app's facts (app.js sets them) ---------- */
  var cfg = { sound: function () { return true; }, buzz: function () { return true; }, android: function () { return false; }, still: function () { return false; } };
  var log = []; /* what was played, buzzed and cheered (the e2e tests read it): { kind, at } */
  function note(o) { o.at = Date.now(); log.push(o); if (log.length > 200) log.splice(0, log.length - 200); }
  function hidden() { var d = doc(); return !!(d && (d.hidden || d.visibilityState === 'hidden')); }

  /* ---------- sound (U3-D1, D3, D7): one AudioContext, made and resumed on a tap; soft; nothing in the background ---------- */
  var ctx = null, out = null, broken = false, tapped = false, cur = null; /* cur: the sound playing { kind, end, notes } */
  /* The browser lets sound start only after the player has touched the page (its autoplay rule). Before that no AudioContext
     is made at all, so a partner who moves before the first tap is silent, with no warning. The buzz waits the same way. */
  function touched() { try { var ua = W().navigator && W().navigator.userActivation; if (ua && typeof ua.hasBeenActive === 'boolean') return ua.hasBeenActive; } catch (e) {} return tapped; }
  var LEN = { move: 0.1, capture: 0.15, check: 0.3, chime: 0.6 };
  /* the shared output: a soft overall level and a low-pass with no sharp edges */
  function chain(c) {
    var o = c.createGain(); o.gain.value = 0.45;
    var soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 4200;
    o.connect(soft); soft.connect(c.destination); return o;
  }
  function make() {
    if (ctx || broken) return ctx;
    if (!touched()) return null;
    try {
      var w = W(), C = w.AudioContext || w.webkitAudioContext; if (!C) { broken = true; return null; }
      ctx = new C(); out = chain(ctx);
    } catch (e) { broken = true; ctx = null; }
    return ctx;
  }
  function wake() { try { if (ctx && ctx.state === 'suspended' && !hidden()) { var p = ctx.resume(); if (p && p.catch) p.catch(noop); } } catch (e) {} }
  /* A tap or a key: the browser lets sound start now (the first move always follows a tap) */
  function unlock() { tapped = true; if (!cfg.sound() || hidden()) return; if (make()) wake(); }
  /* one soft note into dst: wave type, start and end pitch (Hz), length (s), peak level; kept in notes so it can be cut */
  function tone(c, dst, notes, t, type, f0, f1, len, peak) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.8);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t + len + 0.02);
    notes.push({ o: o, g: g });
  }
  /* Fix round 1, fix 7: each sound's level, set from offline measurements of its peak through chain() (tests/e2e/u3.spec.js):
     move about -18 dBFS, capture about -16, check and chime about -15. The chime is never quieter than a move. */
  var LEVEL = { move: 0.3, capture: 0.355, check: 0.39, chime: 0.317 }; /* measured: -18.0, -16.0, -15.0, -15.1 dBFS */
  var SOUND = {
    /* move: a small wooden tock, a triangle wave falling from 620 to 280 Hz in 0.1 s */
    move: function (c, d, n, t) { tone(c, d, n, t, 'triangle', 620, 280, 0.1, LEVEL.move); },
    /* capture: a firmer, lower double tock (480 to 170 Hz, then a softer 240 to 120 Hz 40 ms later) */
    capture: function (c, d, n, t) { tone(c, d, n, t, 'triangle', 480, 170, 0.12, LEVEL.capture); tone(c, d, n, t + 0.04, 'sine', 240, 120, 0.11, LEVEL.capture * 0.58); },
    /* check: two gentle bell notes rising, G5 then D6 */
    check: function (c, d, n, t) { tone(c, d, n, t, 'sine', 784, 0, 0.17, LEVEL.check); tone(c, d, n, t + 0.1, 'sine', 1175, 0, 0.2, LEVEL.check * 0.85); },
    /* chime: a happy rising arpeggio, C6 E6 G6 C7, 80 ms apart, each ringing out for 0.32 s (about 0.6 s in all) */
    chime: function (c, d, n, t) { [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(c, d, n, t + i * 0.08, 'sine', f, 0, 0.32, LEVEL.chime); }); }
  };
  /* Fix round 1, fix 2: one sound at a time, never delayed. A move sound that comes while another move sound plays cuts it
     short (a 10 ms fade) and starts at once: the newest move is the one on the board. The chime follows the move that earned
     it (see below), and a move sound while the chime rings is skipped, so the chime is never cut. */
  function hush(v, at) {
    v.notes.forEach(function (x) { try { x.g.gain.cancelScheduledValues(at); x.g.gain.setTargetAtTime(0.0001, at, 0.003); x.o.stop(at + 0.012); } catch (e) {} });
  }
  function play(kind) {
    if (!SOUND[kind] || !cfg.sound() || hidden()) return false;
    try {
      var c = make(); if (!c) return false;
      if (c.state !== 'running') { wake(); return false; } /* never queued to play late */
      var now = c.currentTime + 0.005, t = now, busy = cur && cur.end > now;
      if (busy && cur.kind === 'chime') return false;
      /* fix round 2, fix 4: the chime starts at most 120 ms into the winning move's sound, fading out its tail, so it ends by
         about 0.75 s, with the stars */
      if (busy && kind === 'chime') { t = Math.max(now, Math.min(cur.end, cur.t + 0.12)); if (t < cur.end) hush(cur, t); } else if (busy) hush(cur, now);
      var notes = []; SOUND[kind](c, out, notes, t);
      cur = { kind: kind, t: t, end: t + LEN[kind], notes: notes };
      note({ kind: kind, delay: t - now });
      return true;
    } catch (e) { return false; }
  }
  /* Q5 (Suresh, 2026-12-05): a set cheers when passed. A set with a pass mark: right >= pass. A set with none: at least half
     solved. "Almost there" never cheers. */
  function setCheers(s) { var n = +s.count || 0; if (!n) return false; return s.pass != null ? s.right >= s.pass : s.right * 2 >= n; }
  /* ---------- the buzz (U3-D2, criterion 3): Android only, about 40 ms; after the first tap (fix round 1, fix 5) ---------- */
  function buzz() {
    if (!cfg.buzz() || !cfg.android() || hidden() || !touched()) return false;
    try { var n = W().navigator; if (!n || typeof n.vibrate !== 'function') return false; n.vibrate(40); note({ kind: 'buzz', ms: 40 }); return true; } catch (e) { return false; }
  }

  /* ---------- the 2D slide (U3-D5, criterion 6): transform only, 170 ms ease-out ---------- */
  var SLIDE_MS = 170, slides = [];
  function endSlides() {
    slides.slice().forEach(endOne);
  }
  /* sqEls: square name -> square element (each with its .pc). taken: { html, cls } of the taken piece, shown under the moving
     piece until it lands (criterion 6), on the square it stood on. */
  /* mover (fix round 1, fix 8): a promoting pawn as it was drawn ({ html, cls }): it slides as a pawn and becomes the new
     piece when it lands */
  function slide(sqEls, m, taken, mover) {
    endSlides();
    var s = { els: [], ghost: null, timer: 0, pairs: slidePairs(m) }; slides.push(s);
    try {
      var tq = takenSq(m);
      if (taken && tq && sqEls[tq]) {
        var gh = (doc() || {}).createElement('span'); gh.className = String(taken.cls || '').replace(/\bpc\b/, 'pcgone'); gh.setAttribute('aria-hidden', 'true'); gh.innerHTML = taken.html;
        sqEls[tq].appendChild(gh); s.ghost = gh;
      }
      s.pairs.forEach(function (p) {
        var a = sqEls[p[0]], b = sqEls[p[1]], pc = b && b.querySelector('.pc'); if (!a || !pc) return;
        var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        if (mover && p[0] === m.from && pc.dataset) { s.promo = { pc: pc, html: pc.innerHTML, k: pc.dataset.k }; pc.innerHTML = mover.html; }
        pc.style.transition = 'none'; pc.style.zIndex = '2'; pc.style.translate = (ra.left - rb.left) + 'px ' + (ra.top - rb.top) + 'px';
        s.els.push(pc);
      });
      if (s.els[0]) s.els[0].getBoundingClientRect(); /* the start position is drawn before the slide */
      s.els.forEach(function (pc) { pc.style.transition = 'translate ' + SLIDE_MS + 'ms ease-out'; pc.style.translate = '0px 0px'; });
      s.timer = setTimeout(function () { endOne(s); }, SLIDE_MS + 20);
      note({ kind: 'slide', pairs: s.pairs, ms: SLIDE_MS, ghost: !!s.ghost, promo: !!s.promo });
    } catch (e) { endSlides(); }
  }
  function endOne(s) {
    clearTimeout(s.timer);
    var i = slides.indexOf(s); if (i > -1) slides.splice(i, 1);
    s.els.forEach(function (e) { e.style.transition = ''; e.style.translate = ''; e.style.zIndex = ''; });
    if (s.ghost && s.ghost.parentNode) s.ghost.parentNode.removeChild(s.ghost);
    var q = s.promo; if (q && q.pc.dataset.k === q.k) q.pc.innerHTML = q.html; /* landed: the new piece (unless redrawn since) */
  }

  /* ---------- the cheer (U3-D4, criterion 4): the chime, then (unless reduce motion) Rani jumps and claps in her bubble and
     gold stars burst around the board's frame for about 0.6 s. The stars sit outside the squares and never take a tap. ---------- */
  var STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.2 12.6 7l6.3.6-4.8 4.2 1.4 6.2L10 14.8 4.5 18l1.4-6.2L1.1 7.6 7.4 7z" fill="#F2C744" stroke="#B5851A" stroke-width="1.1" stroke-linejoin="round"/></svg>';
  var fx = null, fxTimer = 0, cheerTimer = 0;
  /* What a star must never draw over (fix round 1, fix 1; fix round 2, Q6 and U3-D12): every visible button, link, switch and
     field, the eval bar, every picture (img, svg, canvas, colour swatch: Rani, Gaja, icons), and every word, measured by the
     text's own boxes, so the blank part of a card, of a bar or of Rani's bubble is free. The board's squares are kept clear by
     starSpots. Only what lies near the board is measured. */
  var KEEP_OFF = 'button, a, input, select, textarea, [role="switch"], [role="button"]:not(.sq), .evalbar, img, svg, canvas, .swatch';
  function keepOff(d, board) {
    var out = [], w = W(), b0 = board.getBoundingClientRect(), m = 90;
    function near(b) { return b.width && b.height && b.right > b0.left - m && b.left < b0.right + m && b.bottom > b0.top - m && b.top < b0.bottom + m; }
    function shown(e) { if (board.contains(e) || (e.closest && e.closest('.cheerfx'))) return false; if (!e.getClientRects().length) return false; return !(w.getComputedStyle && w.getComputedStyle(e).visibility === 'hidden'); }
    var list = d.querySelectorAll(KEEP_OFF), i;
    for (i = 0; i < list.length; i++) { var b = list[i].getBoundingClientRect(); if (near(b) && shown(list[i])) out.push({ left: b.left, top: b.top, right: b.right, bottom: b.bottom }); }
    try {
      var tw = d.createTreeWalker(d.body, 4 /* text */), rg = d.createRange(), n, seen = new Map();
      for (n = tw.nextNode(); n; n = tw.nextNode()) {
        var pe = n.parentElement; if (!pe || !/\S/.test(n.nodeValue)) continue;
        var ok = seen.get(pe); if (ok === undefined) { var pb = pe.getBoundingClientRect(); ok = near(pb) && shown(pe); seen.set(pe, ok); }
        if (!ok) continue;
        rg.selectNodeContents(n);
        var rs = rg.getClientRects();
        for (var j = 0; j < rs.length; j++) if (rs[j].width && rs[j].height) out.push({ left: rs[j].left, top: rs[j].top, right: rs[j].right, bottom: rs[j].bottom });
      }
    } catch (e) {}
    return out;
  }
  /* frame: the box the squares are in, when it is smaller than the board's element (U6: the full screen 3D picture runs on under
     Rani's bubble; the stars go around the squares, as before, not around the whole picture). Missing: the element's box. */
  function stars(board, frame) {
    var d = doc(); if (!d || !board || !board.getClientRects().length) return 0;
    if (fx && fx.parentNode) fx.parentNode.removeChild(fx);
    clearTimeout(fxTimer);
    var b0 = board.getBoundingClientRect(), fr = null; try { fr = frame ? frame() : null; } catch (e) {}
    var r = fr || b0, w = W(), size = Math.max(14, Math.min(22, Math.round(r.width / 22)));
    var spots = starSpots(r, w.innerWidth, w.innerHeight, size, keepOff(d, board)), hk = size * REACH / 2 + FLY;
    fx = d.createElement('div'); fx.className = 'cheerfx'; fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML = spots.map(function (s, i) {
      return '<i class="star" style="left:' + (s.x - size / 2).toFixed(1) + 'px;top:' + (s.y - size / 2).toFixed(1) + 'px;width:' + size + 'px;height:' + size + 'px;--dx:' + (s.dx * 10).toFixed(1) + 'px;--dy:' + (s.dy * 10).toFixed(1) + 'px;animation-delay:' + ((i * 37) % 120) + 'ms">' + STAR + '</i>';
    }).join('');
    d.body.appendChild(fx);
    /* the stars stay with the board if the page scrolls under them (an end card coming into view) */
    var el = fx, raf = w.requestAnimationFrame;
    /* fix round 2, fix 2: every frame of the burst the stars are checked again where they now are (the page may scroll, the
       board may move, an end card may push things about): one that would sit on a button, a word or a picture is hidden for
       the rest of the burst */
    function follow() {
      if (fx !== el || !el.parentNode) return;
      var n = board.getBoundingClientRect(), dx = n.left - b0.left, dy = n.top - b0.top;
      el.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
      var av = keepOff(d, board), stars = el.children;
      spots.forEach(function (s, i) {
        if (!stars[i] || stars[i].style.visibility === 'hidden') return;
        var x = s.x + dx, y = s.y + dy, bad = false;
        for (var j = 0; j < av.length && !bad; j++) bad = x - hk < av[j].right && x + hk > av[j].left && y - hk < av[j].bottom && y + hk > av[j].top;
        if (bad) stars[i].style.visibility = 'hidden';
      });
      raf(follow);
    }
    if (raf) raf(follow);
    fxTimer = setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); if (fx === el) fx = null; }, 760);
    return spots.length;
  }
  /* o: { board, strip } elements (either may be missing or off screen); o.frame: a function giving the squares' box, or null
     for the board's own (stars) */
  function cheer(o) {
    o = o || {};
    play('chime');
    var moving = !cfg.still(), n = 0;
    if (moving) {
      n = stars(o.board, o.frame);
      var s = o.strip;
      if (s && s.classList) { s.classList.remove('cheer'); void s.offsetWidth; s.classList.add('cheer'); clearTimeout(cheerTimer); cheerTimer = setTimeout(function () { s.classList.remove('cheer'); }, 650); }
      try { var C = W().Coach3D; if (C && C.cheer) C.cheer(); } catch (e) {}
    }
    note({ kind: 'cheer', moving: moving, stars: n });
  }

  /* ---------- wiring (browser only) ---------- */
  function reset(c) { cfg = Object.assign({}, cfg, c || {}); ctx = null; out = null; broken = false; cur = null; tapped = false; listen(); }
  var listening = null;
  function listen() {
    var d = doc(); if (!d || listening === d || !d.addEventListener) return; listening = d;
    d.addEventListener('pointerdown', unlock, true); d.addEventListener('keydown', unlock, true); d.addEventListener('touchend', unlock, true);
    /* criterion 8: nothing plays in the background or with the screen off; the context sleeps until the app is back */
    d.addEventListener('visibilitychange', function () {
      try { if (!ctx) return; if (hidden()) { var p = ctx.suspend(); if (p && p.catch) p.catch(noop); } else if (cfg.sound()) wake(); } catch (e) {}
    });
  }
  listen();

  return { soundOf: soundOf, oneMove: oneMove, buzzes: buzzes, slidePairs: slidePairs, takenSq: takenSq, starSpots: starSpots,
    reset: reset, configure: function (c) { cfg = Object.assign({}, cfg, c || {}); }, unlock: unlock, play: play, buzz: buzz,
    slide: slide, endSlides: endSlides, REACH: REACH, FLY: FLY, MAX_STARS: MAX_STARS, KEEP_OFF: KEEP_OFF, sliding: function () { return slides.length > 0; }, cheer: cheer, setCheers: setCheers, LEN: LEN, LEVEL: LEVEL, synth: function (c, dst, kind, t) { var n = []; SOUND[kind](c, dst, n, t || 0); return n; }, chain: chain, _ctx: function () { return ctx; }, SLIDE_MS: SLIDE_MS, log: log };
});
