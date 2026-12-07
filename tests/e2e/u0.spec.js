// E2E for slice U0 (bug fix): Hint 3's move chip shows the piece. Before the fix the hint's move had no piece and no colour,
// so the chip's icon was the word "undefined" and its spoken label read "White undefined to b1", also for Black.
// Covers every place the hint's move is built: a puzzle (daily and a rated set), an opening drill, an endgame drill and a game.
// The chip reads as every other move chip does: "×" and "takes on" for a capture, "=Q" for a promotion, "castles" and "castles long".
// Run: U0_VP=412 node tests/e2e/u0.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// U0_VP: 360 | 412 | 1280. U0_ONLY=<regex> runs matching cases. G2_SHOTS=<dir> saves a screenshot. Built on the helpers of g2.spec.js.
const assert = require('assert/strict');
const G = require('./g2.spec.js');
const { newPage, goTab, idle, club, prof, game, done } = G;

const VIEWPORTS = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }].filter((v) => !process.env.U0_VP || String(v.width) === process.env.U0_VP);
const ONLY = process.env.U0_ONLY ? new RegExp(process.env.U0_ONLY) : null;
const dkey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
// m19: Black to move, the answer is Qa5+ (not a capture). m15: Black to move, the answer is Qxb1+. m206: White promotes, g8=Q.
const QA5 = 'm19', QXB1 = 'm15', G8Q = 'm206';
// A line built for this spec (no book line castles long): White's fifth move is O-O-O.
const LONG = ['d4', 'd5', 'Nc3', 'Nc6', 'Bf4', 'Bf5', 'Qd2', 'Qd7', 'O-O-O', 'O-O-O'];
// 11 full moves and White's 12th: Black (the player) is to move.
const SANS23 = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7', 'h3', 'h6', 'Nbd2', 'Re8', 'Nf1', 'Be6', 'Ng3'];

// Tap Hint three times; each tap waits for the one before.
async function hint3(page) {
  for (let n = 1; n <= 3; n++) {
    await page.waitForFunction(() => { const b = document.getElementById('hintBtn'); return b.getClientRects().length > 0 && !b.disabled && !window.__coach.st.busy; }, null, { timeout: 30000 });
    await page.locator('#hintBtn').click();
    await page.waitForFunction((k) => window.__coach.st.hintLvl === k && !window.__coach.st.busy, n, { timeout: 30000 });
  }
  await page.waitForFunction(() => !document.querySelector('.mvc:not([data-dc])')); // the chips have their icons
}
// What Hint 3 says and every move chip on screen. The hinted move is read off the arrow and the board, not off the hint's own data.
const seen = (page) => page.evaluate(() => {
  const s = window.__coach.st, on = (e) => !!e && e.getClientRects().length > 0, fb = s.mode === 'play' ? s.fb : s.ses && s.ses.msg, a = s.arrows[0] || {};
  const pc = document.querySelector('#board .sq[data-sq="' + a.from + '"] .pc, #board .sq[data-sq="' + a.from + '"] .tokw'), sq = document.querySelector('#board .sq[data-sq="' + a.from + '"]');
  return { title: fb && fb.title, mv: fb && fb.mv, text: fb && fb.text, arrows: s.arrows, hls: s.hls, from: a.from, to: a.to, sqLabel: sq ? sq.getAttribute('aria-label') : null, hasPiece: !!pc,
    hintBtn: document.getElementById('hintBtn').textContent, undef: (document.body.innerHTML.match(/undefined/g) || []).length, bodyText: document.body.innerText,
    chips: [...document.querySelectorAll('.mvc')].filter(on).map((b) => ({ html: b.outerHTML, from: b.dataset.from, to: b.dataset.to, p: b.dataset.p, c: b.dataset.c, san: b.dataset.san, lab: b.dataset.lab, title: b.title,
      aria: b.getAttribute('aria-label'), text: b.querySelector('.mvt').textContent, icon: b.querySelector('.mvi').textContent, glyph: (b.querySelector('.mvi .mvg') || {}).className || null })) };
});
// The hint's chip: the right piece and colour everywhere a player can see or hear it, and "undefined" nowhere.
function checkChip(S, who, want) {
  assert.equal(S.title, 'Hint 3: the move', who + ': the third hint');
  assert.equal(S.hintBtn, 'Hint shown', who);
  assert.ok(S.chips.length >= 1, who + ': a move chip is on screen');
  const side = want.c === 'w' ? 'White' : 'Black';
  for (const c of S.chips) {
    assert.ok(!/undefined/.test(c.html), who + ': no "undefined" in the chip: ' + c.html);
    assert.ok(!/undefined/.test(c.icon + c.text + c.title + c.aria + c.lab), who + ': no "undefined" in what is shown or spoken: ' + JSON.stringify(c));
    assert.deepEqual([c.from, c.to], [S.from, S.to], who + ': the chip is the move the arrow shows');
    assert.equal(c.p, want.p, who + ': the chip’s piece');
    assert.equal(c.c, want.c, who + ': the chip’s colour is the side to move');
    // as every other move chip, read off the move's own notation: a capture, a promotion, castling, check or mate
    const cap = /x/.test(c.san), promo = (c.san.match(/=([QRBN])/) || [])[1], sfx = (c.san.match(/[+#]$/) || [''])[0];
    const dest = /^O-O-O/.test(c.san) ? 'castles long' : /^O-O/.test(c.san) ? 'castles' : (cap ? '\u00D7' : '') + S.to + (promo ? '=' + promo : '');
    assert.equal(c.lab, side + ' ' + NAME[want.p] + (cap ? ' takes on ' : ' to ') + S.to, who + ': the spoken label names the colour, the piece and a capture');
    assert.equal(c.text, dest + sfx, who + ': the chip’s text, for ' + c.san);
    assert.equal(c.aria, c.lab + ' (' + c.san + ')', who + ': the spoken label, with the move');
    assert.equal(c.title, c.san + ': ' + c.lab + '. Tap to see it on the board.', who + ': the title');
    // the icon: the piece set's own figure, or the plain glyph in the mover's colour
    if (c.glyph !== null) { assert.equal(c.glyph, 'mvg ' + want.c, who + ': the glyph has the mover’s colour'); assert.equal(c.icon.replace(/︎/g, ''), GLYPH[want.p], who + ': the glyph is the piece'); }
  }
  assert.equal(S.undef, 0, who + ': "undefined" is nowhere on the page');
  assert.ok(!/undefined/.test(S.bodyText), who + ': and not in its text');
  if (want.lab) assert.equal(S.chips[0].lab, want.lab, who + ': the spoken label');
  if (want.text) assert.equal(S.chips[0].text, want.text, who + ': the chip’s text');
}
// The rest of Hint 3 is as it was: the title, the "Try" line, the sentence around the chip, one arrow, no highlight.
function checkRest(S, who, san) {
  assert.equal(S.mv, 'Try ' + san, who + ': the Try line');
  assert.match(S.text, /^The arrow shows it\. <button type="button" class="mvc" [^>]*><span class="mvi"><\/span><span class="mvt">[^<]*<\/span><\/button> .+\. Before you play it, see if you can say why it works\.$/, who + ': the sentence');
  assert.equal(S.arrows.length, 1, who + ': one arrow'); assert.deepEqual(Object.keys(S.arrows[0]).sort(), ['from', 'to'], who + ': the plain hint arrow');
  assert.deepEqual(S.hls, [], who + ': no highlighted square');
}
// Tap the chip: the board preview's tag and the "how to read it" tip have no "undefined" either.
async function tapChip(page, who) {
  await page.locator('.mvc:visible').first().click(); // on a wide screen the first chip in the page is a hidden copy
  await page.waitForFunction(() => !!window.__coach.st.pv);
  const t = await page.evaluate(() => ({ tag: document.getElementById('pvTag').textContent, tip: (document.querySelector('.santip') || {}).innerHTML || '', undef: (document.body.innerHTML.match(/undefined/g) || []).length }));
  assert.ok(t.tag && !/undefined/.test(t.tag), who + ': the preview tag: ' + t.tag);
  assert.equal(t.undef, 0, who + ': "undefined" is nowhere after a tap');
  return t;
}
async function daily(page) {
  if ((await G.st(page, 'tab')) !== 'coach') await goTab(page, 'coach');
  await page.locator('#dailyCard button').click();
  await page.waitForFunction(() => { const s = window.__coach.st.ses; return s && s.opts && s.opts.daily && window.__coach.st.pz; });
}
// The puzzle's answer at this step, worked out from the puzzle itself.
const answer = async (page) => {
  await page.waitForFunction(() => { const z = window.__coach.st.pz; return z && !z.wait && !z.done && !window.__coach.st.busy; }, null, { timeout: 30000 });
  return page.evaluate(() => {
    const z = window.__coach.st.pz, u = z.p.sol[z.step], m = z.g.moves({ verbose: true }).filter((x) => x.from + x.to === u.slice(0, 4))[0];
    return { p: m.piece, c: m.color, san: m.san, from: m.from, to: m.to, id: z.p.id, step: z.step };
  });
};
// An opening drill: play the book's moves until the player is to move at this ply.
async function bookTo(page, ply) {
  for (let i = 0; i < 20; i++) {
    await page.waitForFunction(() => { const b = window.__coach.st.bk; return b && !b.wait && !b.done && b.g.turn() === b.side && !window.__coach.st.busy; }, null, { timeout: 30000 });
    const n = await page.evaluate(() => { const b = window.__coach.st.bk, m = new window.Chess(b.g.fen()).move(b.line.moves[b.ply]); return { ply: b.ply, from: m.from, to: m.to }; });
    if (n.ply >= ply) { assert.equal(n.ply, ply); return; }
    await page.locator('#board .sq[data-sq="' + n.from + '"]').click(); await page.locator('#board .sq[data-sq="' + n.to + '"]').click();
    await page.waitForFunction((k) => window.__coach.st.bk.ply > k, n.ply, { timeout: 30000 });
  }
  throw new Error('the book line did not reach ply ' + ply);
}
// The saved game's board: a phone opens on Home with the Resume game card (G-D25), a wide screen is in the game already.
async function openGame(page, vp) {
  if (G.PH(vp)) await page.locator('#resumeHome .rs-go, #resumeBHome .rs-go').click(); // a Beginner's Home has its own card
  await page.waitForFunction(() => window.__coach.st.mode === 'play' && document.getElementById('hintBtn').getClientRects().length > 0);
  await idle(page);
}

const cases = [
  ['AC1, AC2: the daily puzzle, Black to move: Hint 3’s chip is a black queen and says so', async (vp) => {
    const page = await newPage(vp, club({ daily: { d: dkey(), id: QA5, r: null, n: 0 } }));
    await daily(page);
    const A = await answer(page);
    assert.deepEqual([A.id, A.c, A.p, A.san], [QA5, 'b', 'q', 'Qa5+'], 'the puzzle this case is about');
    await hint3(page);
    const S = await seen(page);
    assert.deepEqual([S.from, S.to], [A.from, A.to]);
    checkChip(S, 'daily', { p: 'q', c: 'b', lab: 'Black queen to a5', text: 'a5+' });
    checkRest(S, 'daily', 'Qa5+');
    await G.shot(page, vp, 'u0-daily-hint3'); // G2_SHOTS=<dir> saves it
    const t = await tapChip(page, 'daily');
    assert.match(t.tip, /class="(tokw|mvg b)[" ]/, 'the tip’s icon is Black’s');
    return page;
  }],
  ['AC1, AC2: the daily puzzle, a capture by Black: the chip is a black queen and reads ×b1+, "takes on"', async (vp) => {
    const page = await newPage(vp, club({ daily: { d: dkey(), id: QXB1, r: null, n: 0 } }));
    await daily(page);
    const A = await answer(page);
    assert.deepEqual([A.id, A.c, A.p, A.san], [QXB1, 'b', 'q', 'Qxb1+']);
    await hint3(page);
    const S = await seen(page);
    checkChip(S, 'capture', { p: 'q', c: 'b', lab: 'Black queen takes on b1', text: '\u00D7b1+' });
    checkRest(S, 'capture', 'Qxb1+');
    assert.equal(S.chips[0].aria, 'Black queen takes on b1 (Qxb1+)');
    return page;
  }],
  ['Follow-up: the daily puzzle, a promotion: the chip is a white pawn and shows =Q', async (vp) => {
    const page = await newPage(vp, club({ daily: { d: dkey(), id: G8Q, r: null, n: 0 } }));
    await daily(page);
    const A = await answer(page);
    assert.deepEqual([A.id, A.c, A.p, A.to], [G8Q, 'w', 'p', 'g8']); assert.match(A.san, /^g8=Q[+#]?$/);
    await hint3(page);
    const S = await seen(page);
    checkChip(S, 'promotion', { p: 'p', c: 'w', lab: 'White pawn to g8', text: A.san });
    assert.match(S.chips[0].text, /^g8=Q/, 'the chip shows what the pawn becomes');
    checkRest(S, 'promotion', A.san);
    await tapChip(page, 'promotion');
    return page;
  }],
  ['Follow-up: castling hints read "castles" (a book line, Black) and "castles long" (a line built here, White)', async (vp) => {
    let page = await newPage(vp, club());
    await goTab(page, 'train');
    await page.locator('#bookList [data-book="b1"]').click();
    await bookTo(page, 11); // Black's sixth move in "Black vs Italian" is O-O
    await hint3(page);
    let S = await seen(page);
    checkChip(S, 'castles', { p: 'k', c: 'b', lab: 'Black king to g8', text: 'castles' }); checkRest(S, 'castles', 'O-O');
    await page.context().close();
    page = await newPage(vp, club());
    await goTab(page, 'train');
    await page.locator('#bookList [data-book="it1"]').click();
    await page.waitForFunction(() => { const b = window.__coach.st.bk; return b && b.line.id === 'it1' && b.ply === 0 && !b.wait; });
    await page.evaluate((moves) => { const b = window.__coach.st.bk; b.line = Object.assign({}, b.line, { moves }); }, LONG);
    await bookTo(page, 8);
    await hint3(page);
    S = await seen(page);
    checkChip(S, 'castles long', { p: 'k', c: 'w', lab: 'White king to c1', text: 'castles long' }); checkRest(S, 'castles long', 'O-O-O');
    return page;
  }],
  ['AC1, AC2: a rated set: Hint 3 on the first move and on a later move of a puzzle', async (vp) => {
    const page = await newPage(vp, club());
    await page.evaluate(() => window.__coach.trainStart('rated'));
    await page.waitForFunction(() => window.__coach.st.mode === 'puzzle' && window.__coach.st.pz);
    // a puzzle with more than one move of the player's: skip on until one comes up
    for (let i = 0; i < 12; i++) {
      await page.waitForFunction(() => { const z = window.__coach.st.pz; return z && !z.wait && !window.__coach.st.busy; }, null, { timeout: 30000 });
      if (await page.evaluate(() => window.__coach.st.pz.p.sol.length >= 3)) break;
      await G.solvePuzzle(page); await page.locator('#sessionCard [data-act="next"]').click();
      await page.waitForFunction(() => { const z = window.__coach.st.pz; return z && !z.done; });
    }
    let A = await answer(page);
    assert.equal(A.step, 0);
    await hint3(page);
    let S = await seen(page);
    assert.deepEqual([S.from, S.to], [A.from, A.to]);
    checkChip(S, 'set, first move', A); checkRest(S, 'set, first move', A.san);
    // play it; the reply comes; the next hint is for the next move
    await page.locator('#board .sq[data-sq="' + A.from + '"]').click(); await page.locator('#board .sq[data-sq="' + A.to + '"]').click();
    await page.waitForFunction(() => { const z = window.__coach.st.pz; return z.step === 2 && !z.wait && !z.done; }, null, { timeout: 30000 });
    A = await answer(page);
    assert.equal(A.step, 2);
    await hint3(page);
    S = await seen(page);
    assert.deepEqual([S.from, S.to], [A.from, A.to]);
    checkChip(S, 'set, later move', A); checkRest(S, 'set, later move', A.san);
    return page;
  }],
  ['AC1, AC2: an opening drill as Black and as White: the chip is the book move’s piece in the player’s colour', async (vp) => {
    let page;
    for (const [id, c, san, lab] of [['b1', 'b', 'e5', 'Black pawn to e5'], ['it1', 'w', 'e4', 'White pawn to e4']]) {
      if (page) await page.context().close();
      page = await newPage(vp, club());
      await goTab(page, 'train');
      await page.locator('#bookList [data-book="' + id + '"]').click();
      await page.waitForFunction((k) => { const b = window.__coach.st.bk; return b && b.line.id === k && !b.wait && b.g.turn() === b.side; }, id, { timeout: 30000 });
      await hint3(page);
      let S = await seen(page);
      checkChip(S, 'book ' + id, { p: 'p', c, lab, text: san }); checkRest(S, 'book ' + id, san);
      await tapChip(page, 'book ' + id);
      await page.locator('#board').click(); await page.waitForFunction(() => !window.__coach.st.pv);
      // the next book move is a knight: play the pawn, wait for the reply, ask again
      await page.locator('#board .sq[data-sq="' + S.from + '"]').click(); await page.locator('#board .sq[data-sq="' + S.to + '"]').click();
      await page.waitForFunction(() => { const b = window.__coach.st.bk; return b.ply >= 2 && !b.wait && b.g.turn() === b.side; }, null, { timeout: 30000 });
      await hint3(page);
      S = await seen(page);
      const n = c === 'w' ? ['Nf3', 'White knight to f3'] : ['Nc6', 'Black knight to c6'];
      checkChip(S, 'book ' + id + ', the knight', { p: 'n', c, lab: n[1], text: n[0].slice(1) }); checkRest(S, 'book ' + id + ', the knight', n[0]);
    }
    return page;
  }],
  ['AC1, AC2: an endgame drill: Hint 3’s chip is the piece on the arrow’s square', async (vp) => {
    const page = await newPage(vp, club());
    await goTab(page, 'train');
    await page.locator('#drillList [data-drill]').first().click();
    await page.waitForFunction(() => window.__coach.st.mode === 'drill' && window.__coach.st.dr);
    await idle(page);
    await hint3(page);
    const S = await seen(page);
    const A = await page.evaluate((sq) => { const d = window.__coach.st.dr, pc = d.g.get(sq); return { p: pc.type, c: pc.color, side: d.side }; }, S.from);
    assert.equal(A.c, A.side, 'the hint is for the player’s side');
    checkChip(S, 'drill', A); checkRest(S, 'drill', S.mv.replace(/^Try /, ''));
    await tapChip(page, 'drill');
    return page;
  }],
  ['AC3: a game against the engine, as White and as Black: Hint 3 is as it was, and its chip is the piece in the player’s colour', async (vp) => {
    let page;
    for (const [who, c, g] of [['White', 'w', G.GAME12], ['Black', 'b', game(SANS23, { user: 'b' })]]) {
      if (page) await page.context().close();
      page = await newPage(vp, club(), { game: g, tab: 'play' });
      await openGame(page, vp);
      await hint3(page);
      const S = await seen(page);
      const A = await page.evaluate(([sans, sq]) => { const x = new window.Chess(); sans.forEach((s) => x.move(s)); const pc = x.get(sq); return { p: pc.type, c: pc.color }; }, [g.sans, S.from]);
      assert.equal(A.c, c, who + ': the hint moves the player’s piece');
      checkChip(S, 'game as ' + who, A); checkRest(S, 'game as ' + who, S.mv.replace(/^Try /, ''));
      await tapChip(page, 'game as ' + who);
    }
    return page;
  }],
  ['AC2: a Beginner’s game: the chip names the move in words only, with the piece', async (vp) => {
    const page = await newPage(vp, prof({ course: done('rules') }), { game: G.GAME12, tab: 'play' });
    await openGame(page, vp);
    await hint3(page);
    const S = await page.evaluate(() => { const s = window.__coach.st, a = s.arrows[0], x = new window.Chess(); window.__coach.hist().forEach((m) => x.move(m)); const pc = x.get(a.from);
      return { p: pc.type, c: pc.color, to: a.to, undef: (document.body.innerHTML.match(/undefined/g) || []).length,
        chips: [...document.querySelectorAll('.mvc')].filter((e) => e.getClientRects().length).map((b) => ({ p: b.dataset.p, c: b.dataset.c, aria: b.getAttribute('aria-label'), title: b.title, icon: b.querySelector('.mvi').textContent })) }; });
    assert.ok(S.chips.length >= 1, 'a move chip is on screen');
    for (const c of S.chips) {
      assert.deepEqual([c.p, c.c], [S.p, 'w']);
      assert.match(c.aria, new RegExp('^White ' + NAME[S.p] + ' (to|takes on) ' + S.to + '$'), 'D32: words only');
      assert.equal(c.title, c.aria + '. Tap to see it on the board.');
      assert.ok(!/undefined/.test(c.icon));
    }
    assert.equal(S.undef, 0, '"undefined" is nowhere on the page');
    return page;
  }]
];

if (require.main === module) G.run(cases, VIEWPORTS, ONLY);
