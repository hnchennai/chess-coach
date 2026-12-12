// E2E for slice H3D: Hero League 3D character figures (docs/specs/character-sets-3d.product.md, slice H3D: scenarios 1 to 5
// with Hero League, acceptance criteria 1, 2, 4, 5 and 7). The geometry itself (sizes, triangles, colours) is checked in tests/h3d.test.js.
// Run: H3D_VP=360 node tests/e2e/h3d.spec.js   (serves www/ itself; needs Playwright with Chromium). One viewport per process.
// H3D_VP: 360 | 412 | 1280. H3D_SHOTS=<dir> saves screenshots. H3D_ONLY=<regex> runs matching cases.
// The 3D board is checked through Board3D.debug (what the scene holds), not by matching pixels.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const assert = require('assert/strict');
const path = require('path');

const WWW = path.resolve(process.env.H3D_WWW || path.join(__dirname, '../../www'));
const PORT = 8000 + Math.floor(Math.random() * 900);
const ORIGIN = 'http://127.0.0.1:' + PORT;
const URL = ORIGIN + '/index.html';
const SHOTS = process.env.H3D_SHOTS || '';
const PKEY = 'suresh-chess-coach.profile.v1', GKEY = 'suresh-chess-coach.v1', TKEY = 'suresh-chess-coach.tab', SKEY = 'suresh-chess-coach.pieces', K3D = 'suresh-chess-coach.view3d';
const VIEWPORTS = [{ width: 360, height: 800 }, { width: 412, height: 915 }, { width: 1280, height: 900 }].filter((v) => !process.env.H3D_VP || String(v.width) === process.env.H3D_VP);
const ONLY = process.env.H3D_ONLY ? new RegExp(process.env.H3D_ONLY) : null;
const NOW = Date.now(), DAY = 86400000;
const ROLES = ['k', 'q', 'r', 'b', 'n', 'p'];
const NOTE = 'An original team of superheroes. Full 3D characters in 3D view.';
const NOTE_D = 'An original medieval fantasy war. Full 3D characters in 3D view.';
const NOTE_W = 'An original academy of spellcasters. Full 3D characters in 3D view.';
const NOTE_C = 'Raja Raja Chola\u2019s Cholas against the Chalukyas. Full 3D characters in 3D view.';
const NOTE_E = 'The Pharaoh\u2019s court against the forces of chaos. Full 3D characters in 3D view.';
const NOTE_N = 'Asgard against the giants of Jotunheim. Full 3D characters in 3D view.';
const NOTE_G = 'Olympians against the underworld and its monsters. Full 3D characters in 3D view.';
const NOTE_P = 'Forest friends against river rascals. Full 3D characters in 3D view.';
const NOTE_M = 'Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view.';

let browser, results = [], failures = 0, notes = [];

const dkey = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const club = (o) => Object.assign({ v: 5, level: 'club', levelT: NOW - 4 * DAY, placed: 'check', start: 'kq', rating: 1300, rn: 0, games: [], puz: {}, course: {}, days: { [dkey(1)]: { puz: 0, games: 1, course: 0, solved: 0 }, [dkey(2)]: { puz: 0, games: 1, course: 0, solved: 0 } }, reviewed: [], t: NOW - DAY, theme: null, showAll: false, unlockAll: false, provisional: false, pgsDeclined: true, levelOfferT: 0 }, o);
const GAME0 = { sans: [], user: 'w', level: 1, ann: {}, notes: {}, tags: {}, fb: null, opp: null, evalW: 0, flipped: false, recorded: false, goal: null, t: NOW - 60000 };

function seedFn([pk, p, gk, g, tk, tab, sk, set, k3, v3d]) {
  if (sessionStorage.getItem('seeded')) return;
  if (p) localStorage.setItem(pk, JSON.stringify(p));
  if (g) localStorage.setItem(gk, JSON.stringify(g));
  if (tab) localStorage.setItem(tk, JSON.stringify(tab));
  if (set) localStorage.setItem(sk, JSON.stringify(set));
  if (v3d) localStorage.setItem(k3, 'true');
  sessionStorage.setItem('seeded', '1');
}
// o: { game, set (the piece set), v3d (start in the 3D view) }
async function newPage(vp, o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  await require('./novoice.js')(ctx); // RS1: a browser with no speech, whatever voices this machine has
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await ctx.addInitScript(seedFn, [PKEY, club(), GKEY, o.game || GAME0, TKEY, 'play', SKEY, o.set || null, K3D, !!o.v3d]);
  const page = await ctx.newPage();
  if (process.env.H3D_TIMEOUT) { page.setDefaultTimeout(+process.env.H3D_TIMEOUT); page.setDefaultNavigationTimeout(60000); }
  page.errors = []; page.outside = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message/.test(m.text())) page.errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN + '/') && !/^(data|blob|about):/.test(u) && !/fonts\.(googleapis|gstatic)\.com/.test(u)) page.outside.push(u); });
  page.t0 = Date.now();
  await page.goto(URL);
  await page.waitForFunction(() => window.__coach && window.Placement);
  if (vp.width <= 860) await page.evaluate(() => {
    document.getElementById('tab-play').click();
    const r = document.querySelector('#resumePlay .rs-go');
    if (r && r.getClientRects().length) r.click(); else document.getElementById('newBtn').click();
  });
  if (o.v3d) await wait3d(page);
  return page;
}
async function wait3d(page) {
  await page.waitForFunction(() => { const b = document.getElementById('v3dBtn'); return /2D view/.test(b.textContent) && !document.querySelector('.b3d.loading') && window.Board3D && window.Board3D.debug && window.Board3D.debug.ready(); }, null, { timeout: 30000 });
}
const idle3d = (page) => page.waitForFunction(() => window.Board3D.debug.ready() && window.Board3D.debug.idle(), null, { timeout: 15000 });
const shot = async (page, vp, name) => { if (!SHOTS) return; await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, vp.width + '_' + name + '.png') }); };
const tap = (page, sq) => page.evaluate((s) => {
  const el = document.querySelector('.sq[data-sq="' + s + '"]'), r = el.getBoundingClientRect(), o = { bubbles: true, pointerId: 1, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o));
}, sq);
const line = (page) => page.evaluate(() => { const e = document.getElementById('pieceLine'); return e && !e.hidden && e.offsetParent !== null ? e.textContent : ''; });
const pickSet = (page, id) => page.evaluate((s) => {
  if (!document.querySelector('#lookSet [data-set]')) { window.__coach.openSettings(); document.querySelector('#settingsSheet [data-act="settingsclose"]').click(); }
  document.querySelector('#lookSet [data-set="' + s + '"]').click();
}, id);
const tags3d = (page) => page.evaluate(() => window.Board3D.debug.tags());
const figs3d = (page) => page.evaluate(() => window.Board3D.debug.pieces());
const position = (page) => page.evaluate(() => { const g = new window.Chess(); window.__coach.hist().forEach((m) => g.move(m)); const out = []; g.SQUARES.forEach((s) => { const p = g.get(s); if (p) out.push({ sq: s, color: p.color, type: p.type }); }); return out; });
const near = (t, b) => Math.hypot(Math.max(b.l - t.sx, 0, t.sx - b.r), Math.max(b.t - t.sy, 0, t.sy - b.b));
const inside = (t) => t.sx - t.sr >= t.rect.left - 0.5 && t.sx + t.sr <= t.rect.right + 0.5 && t.sy - t.sr >= t.rect.top - 0.5 && t.sy + t.sr <= t.rect.bottom + 0.5;
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

// Every piece in the scene is a character figure (not a standard piece), one per square in the position.
async function allFigures(page, why, want) {
  const list = await figs3d(page), pos = await position(page);
  assert.equal(list.filter((p) => !p.gone).length, pos.length, why + ': one 3D piece per piece');
  for (const p of pos) {
    const o = list.find((q) => q.sq === p.sq && !q.gone);
    assert.ok(o, why + ': a 3D piece on ' + p.sq);
    assert.equal(o.figure, want, why + ' ' + p.sq + ': ' + (want ? 'a character figure' : 'a standard piece'));
    if (want) assert.ok(o.meshes >= 6 && o.plaque && o.base, why + ' ' + p.sq + ': figure, pedestal and plaque (' + JSON.stringify(o) + ')');
  }
  return list;
}
// The tags: one per piece, drawn, for its role, touching its own piece and inside the picture.
async function tagsOk(page, why) {
  const list = await tags3d(page), pos = await position(page);
  assert.equal(list.filter((t) => !t.gone).length, pos.length, why + ': one tag per piece');
  for (const t of list.filter((x) => !x.gone)) {
    const want = pos.find((q) => q.sq === t.sq);
    assert.ok(want && want.type === t.role && want.color === t.color, why + ' ' + t.sq + ': the tag is for the piece');
    assert.equal(t.visible, true, why + ' ' + t.sq + ': drawn');
    assert.ok(t.facing > 0.9999, why + ' ' + t.sq + ': faces the camera');
    assert.ok(near(t, t.box) <= t.sr * 1.2, why + ' ' + t.sq + ': touching its own piece');
    assert.ok(t.depth < t.pdepth, why + ' ' + t.sq + ': in front of its own piece');
    assert.ok(inside(t), why + ' ' + t.sq + ': inside the 3D picture');
  }
  return list;
}

// The slim figures (the Kings, the queens, the buildings, Volt and Static, the pawns): the tag must still touch its own piece at the steepest views.
// Margin: how much closer than the limit (1.2 tag radii) the tag sits to its piece's box on screen, in px; the smallest seen.
const SLIM = { wk: 'Captain Core', bk: 'Overlord', wq: 'Comet', bq: 'Eclipse', wr: 'Headquarters', br: 'Lair', wb: 'Volt', bb: 'Static', wp: 'Rookie', bp: 'Henchman' };
const margins = {};
function slimMargins(list, why) {
  for (const t of list.filter((x) => !x.gone)) {
    const k = t.color + t.role, m = t.sr * 1.2 - near(t, t.box);
    if (!margins[k] || m < margins[k].m) margins[k] = { m, lim: t.sr * 1.2, sq: t.sq, why };
  }
}
const VIEWS = [[-1.2, 0.28], [1.2, 0.28], [-1.2, 1.12], [1.2, 1.12], [0, 1.12], [0, 0.28], [0.6, 0.7], [-0.6, 0.85]];

const cases = [
  // ---------- scenario 1, criteria 1 and 4: the board loads with every piece a figure ----------
  ['S1 Hero League in 3D: the board loads, all 32 pieces are character figures with tags, at every angle and flipped', async (vp) => {
    const page = await newPage(vp, { set: 'heroes', v3d: true });
    notes.push(vp.width + ': fresh page to 3D board ready (Hero League): ' + (Date.now() - page.t0) + 'ms');
    await allFigures(page, 'start', true);
    slimMargins(await tagsOk(page, 'start'), 'start');
    await shot(page, vp, 'h3d-opening');
    for (const [az, pol] of VIEWS) { await page.evaluate(([a, p]) => window.Board3D.debug.view(a, p), [az, pol]); slimMargins(await tagsOk(page, 'turned ' + az + ', ' + pol), 'turned ' + az + ', ' + pol); }
    await page.evaluate(() => window.Board3D.debug.view(0, 0.6));
    await page.locator('#flipBtn').click(); await idle3d(page);
    await allFigures(page, 'flipped', true);
    slimMargins(await tagsOk(page, 'flipped'), 'flipped');
    for (const [az, pol] of VIEWS) { await page.evaluate(([a, p]) => window.Board3D.debug.view(a, p), [az, pol]); slimMargins(await tagsOk(page, 'flipped, turned ' + az + ', ' + pol), 'flipped, turned ' + az + ', ' + pol); }
    await shot(page, vp, 'h3d-flipped');
    notes.push(vp.width + ': tag margins, slim figures (px closer than the 1.2 radius limit, smallest at any view): ' + Object.keys(SLIM).map((k) => SLIM[k] + ' ' + margins[k].m.toFixed(1) + ' of ' + margins[k].lim.toFixed(1)).join(', '));
    const worst = Object.keys(margins).sort((a, b) => margins[a].m - margins[b].m)[0];
    notes.push(vp.width + ': tightest tag of all: ' + worst + ' on ' + margins[worst].sq + ' (' + margins[worst].why + ') ' + margins[worst].m.toFixed(1) + 'px of ' + margins[worst].lim.toFixed(1));
    notes.push(vp.width + ': per piece: ' + Object.keys(margins).sort().map((k) => k + ' ' + margins[k].m.toFixed(1) + ' (' + margins[k].why + ')').join(', '));
    return page;
  }],
  // ---------- criterion 4: name line, picking, a capture and the highlights ----------
  ['C4 Hero League in 3D: a tap names the piece and picks it, a capture removes the piece and its tag', async (vp) => {
    const page = await newPage(vp, { set: 'heroes', v3d: true, game: Object.assign({}, GAME0, { sans: ['e4', 'd5'] }) });
    await page.waitForFunction(() => !window.__coach.st.busy);
    await tap(page, 'd1');
    assert.equal(await line(page), 'Comet: queen. Moves any distance, straight or diagonally.');
    await tap(page, 'd8');
    assert.equal(await line(page), 'Eclipse: queen. Moves any distance, straight or diagonally.');
    await tap(page, 'e4');
    assert.equal(await page.evaluate(() => window.__coach.st.sel), 'e4', 'the Rookie is picked');
    assert.equal(await line(page), 'Rookie: pawn. Moves forward, captures diagonally.');
    await tap(page, 'd5');
    const now = await tags3d(page);
    assert.equal(now.filter((t) => t.visible).length, 31, 'the captured Henchman’s tag goes at once');
    await page.waitForFunction(() => !window.__coach.st.busy && window.__coach.hist().length >= 4, null, { timeout: 30000 });
    await idle3d(page);
    await allFigures(page, 'after the capture', true);
    await tagsOk(page, 'after the capture');
    return page;
  }],
  // ---------- scenario 2 and 4, criterion 5: 2D unchanged, other sets unchanged ----------
  ['S2 S4 switching sets and views: Hero League figures, Ramayana, Mahabharata, Panchatantra, Greek Myths, Norse Sagas, Ancient Egypt, Chola Empire, Wizard Academy, Dragon Kingdoms and Royal Ivory figures, Classic standard pieces, 2D tokens', async (vp) => {
    const page = await newPage(vp, { set: 'classic' }); // Classic as the standard-piece set: it will never get figures
    const flat = () => page.evaluate(() => [...document.querySelectorAll('#grid .sq .pc svg.tok')].length);
    await pickSet(page, 'heroes');
    assert.equal(await flat(), 32, '2D: the Hero League tokens, as before');
    assert.equal(await page.evaluate(() => window.Avatar.SETS.heroes.note), NOTE);
    assert.equal(await page.evaluate(() => window.Avatar.SETS.dragon.note), NOTE_D);
    assert.equal(await page.evaluate(() => window.Avatar.SETS.wizard.note), NOTE_W);
    assert.equal(await page.evaluate(() => window.Avatar.SETS.chola.note), NOTE_C);
    assert.equal(await page.evaluate(() => window.Avatar.SETS.egypt.note), NOTE_E);
    assert.equal(await page.evaluate(() => window.Avatar.SETS.norse.note), NOTE_N);
    assert.equal(await page.evaluate(() => window.Avatar.SETS.greek.note), NOTE_G);
    assert.equal(await page.evaluate(() => window.Avatar.SETS.panchatantra.note), NOTE_P);
    assert.equal(await page.evaluate(() => window.Avatar.SETS.mahabharata.note), NOTE_M);
    await page.locator('#v3dBtn').click(); await wait3d(page);
    await allFigures(page, 'heroes', true);
    for (const [set, want] of [['ramayana', true], ['mahabharata', true], ['panchatantra', true], ['greek', true], ['norse', true], ['egypt', true], ['chola', true], ['wizard', true], ['dragon', true], ['royal', true], ['classic', false], ['heroes', true]]) { // Classic as the standard-piece set: it will never get figures
      await pickSet(page, set);
      await page.waitForFunction(() => window.Board3D.debug.ready());
      await allFigures(page, set, want);
      if (set === 'classic') assert.equal((await tags3d(page)).length, 0, 'classic: no tags, as before'); else await tagsOk(page, set);
    }
    await page.locator('#v3dBtn').click();
    await page.waitForFunction(() => /3D view/.test(document.getElementById('v3dBtn').textContent));
    assert.equal(await flat(), 32, 'back to 2D: the tokens again');
    return page;
  }],
  // ---------- scenario 5: the note in Settings ----------
  ['S5 the Hero League row in Settings says the new note', async (vp) => {
    const page = await newPage(vp, { set: 'heroes' });
    await page.evaluate(() => window.__coach.openSettings());
    const txt = await page.evaluate(() => { const b = document.querySelector('#lookSet [data-set="heroes"]'); return b ? b.title : ''; }); // U4-D8: the note is the tile's tooltip (and its description), no longer on the tile
    assert.ok(txt.includes(NOTE), 'the row shows the note: ' + txt);
    assert.equal((txt.match(/Full 3D characters/g) || []).length, 1, 'the 3D line once');
    return page;
  }],
  // ---------- scenario 3: no extra wait on a phone ----------
  ['S3 timing: building the Hero League figures takes about as long as the Ramayana ones', async (vp) => {
    const page = await newPage(vp, { set: 'ramayana', v3d: true });
    assert.equal(await page.evaluate(() => window.Rama3D.has('heroes')), true, 'Hero League has figures to build');
    notes.push(vp.width + ': fresh page to 3D board ready (Ramayana): ' + (Date.now() - page.t0) + 'ms');
    const ms = await page.evaluate(() => {
      const T = window.THREE, out = { ramayana: [], heroes: [] };
      for (let i = 0; i < 5; i++) for (const set of ['ramayana', 'heroes']) {
        const t0 = performance.now();
        for (const c of ['w', 'b']) for (const t of ['k', 'q', 'r', 'b', 'n', 'p']) window.Rama3D.build(T, c, t, set).forEach((p) => p.geo.dispose());
        out[set].push(performance.now() - t0);
      }
      return out;
    });
    const r = median(ms.ramayana), m = median(ms.heroes);
    notes.push(vp.width + ': building all 12 figures (median of 5): Ramayana ' + r.toFixed(0) + 'ms, Hero League ' + m.toFixed(0) + 'ms');
    assert.ok(m <= Math.max(r * 1.5, r + 150), 'Hero League ' + m.toFixed(0) + 'ms vs Ramayana ' + r.toFixed(0) + 'ms');
    // and switching the live board from Ramayana to Hero League
    const t0 = Date.now();
    await pickSet(page, 'heroes');
    await page.waitForFunction(() => window.Board3D.debug.ready());
    notes.push(vp.width + ': switching the 3D board from Ramayana to Hero League: ' + (Date.now() - t0) + 'ms');
    return page;
  }]
];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.nnue': 'application/octet-stream' };
function serve() {
  const srv = http.createServer((req, res) => {
    const f = path.join(WWW, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    if (!f.startsWith(WWW + path.sep)) { res.writeHead(403); res.end(); return; }
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(data);
    });
  });
  return new Promise((r) => srv.listen(PORT, '127.0.0.1', () => r(srv)));
}

(async () => {
  const srv = await serve();
  browser = await chromium.launch();
  try {
    for (const vp of VIEWPORTS) for (const [name, fn] of cases) {
      if (ONLY && !ONLY.test(name)) continue;
      const label = vp.width + 'x' + vp.height + ' ' + name;
      let page;
      try {
        page = await fn(vp);
        assert.deepEqual(page.errors, [], 'console errors or warnings');
        assert.deepEqual(page.outside, [], 'no request leaves the page origin');
        results.push('ok   ' + label);
      } catch (e) {
        failures++; results.push('FAIL ' + label + '\n     ' + String(e && e.message || e).split('\n').slice(0, 6).join('\n     ') + (process.env.H3D_STACK ? '\n' + e.stack : ''));
        if (page && page.errors && page.errors.length) results.push('     page errors: ' + JSON.stringify(page.errors).slice(0, 400));
      } finally { if (page) await page.context().close(); }
    }
  } finally { await browser.close(); srv.close(); }
  console.log(results.join('\n'));
  if (notes.length) console.log('\nMeasured:\n  ' + notes.join('\n  '));
  console.log('\n' + (results.length - failures) + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})();
