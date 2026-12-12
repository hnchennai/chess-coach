#!/usr/bin/env node
// Builds src/js/puzzles.js: the app's own 353 puzzles, unchanged, plus about 3,000 from the Lichess puzzle database
// (docs/specs/puzzle-bank.product.md, P1-D1 to P1-D10). The same input gives the same bank every time.
//
//   curl -O https://database.lichess.org/lichess_db_puzzle.csv.zst && zstd -d lichess_db_puzzle.csv.zst
//   node scripts/puzzle-bank.js lichess_db_puzzle.csv [--out src/js/puzzles.js] [--dry]
//   sh scripts/build.sh
//
// The bank in the repo was made from the file dated 2026-12-01 (6,217,718 puzzles), sha256 of the .zst:
//   5ca83388981ff2f480ebc2e18f532bef820ec89312ec0583cd5c19a9d52ef12a
// A newer file gives a different pick (popularity and play counts move), and a puzzle a player has solved would leave
// the bank. So do not re-run with a newer file to "refresh" the bank; add to it in a new slice instead.
//
// The Lichess database is released under CC0 (database.lichess.org). Columns:
//   PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
// FEN is the position before the other side's move; the first move is that move, the second starts the solution.
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { Chess } = require('../www/vendor/chess.js');

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf('--' + n); return i > -1 ? (args[i + 1] || true) : null; };
const CSV = args.find((a) => !a.startsWith('--') && a !== flag('out'));
const OUT = path.resolve(flag('out') && flag('out') !== true ? flag('out') : path.join(__dirname, '../src/js/puzzles.js'));
const DRY = args.indexOf('--dry') > -1;
if (!CSV) { console.error('usage: node scripts/puzzle-bank.js <lichess_db_puzzle.csv> [--out file] [--dry]'); process.exit(2); }

// P1-D4: well-tested puzzles only
const MIN_PLAYS = 1000, MIN_POP = 85, MAX_RD = 90, MIN_R = 400, MAX_R = 2200, STEP = 200, MAX_PLIES = 6; // ratings MIN_R up to, not including, MAX_R
const EASY = 1050; // P1-D13: up to this rating a "Free pieces" puzzle is one move long (the Beginners' practice)
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
// P1-D5: Lichess tag -> the app's theme
const MAP = { hangingPiece: 'hanging', mateIn1: 'mateIn1', mateIn2: 'mateIn2', mateIn3: 'mateIn3', backRankMate: 'backRank', fork: 'fork', pin: 'pin',
  skewer: 'skewer', discoveredAttack: 'discovered', discoveredCheck: 'discoveredCheck', sacrifice: 'sacrifice', promotion: 'promotion',
  advantage: 'advantage', crushing: 'advantage' };
const ORDER = ['hanging', 'mateIn1', 'mateIn2', 'mateIn3', 'backRank', 'fork', 'pin', 'skewer', 'discovered', 'discoveredCheck', 'sacrifice', 'promotion', 'advantage'];
// P1-D6: how many puzzles each theme gets and over which ratings, spread evenly over the 200-point steps. A puzzle is
// filed under the first of its themes in this list (rarest first), and keeps all its themes. Ratings: from, up to (not including).
const PLAN = [
  ['backRank', 190, 600, 2000], ['promotion', 200, 600, 2200], ['discoveredCheck', 80, 800, 2200], ['skewer', 220, 600, 2200],
  ['mateIn3', 220, 1000, 2200], ['discovered', 240, 600, 2200], ['pin', 280, 600, 2200], ['mateIn2', 320, 600, 2200],
  ['mateIn1', 300, 400, 1600], ['fork', 350, 400, 2200], ['hanging', 260, 400, 1800], ['sacrifice', 220, 800, 2200], ['advantage', 250, 600, 2200]
];
const PINNED_ROWS = 6217719; // lines in the pinned file, header included
const KEEP = 400; // candidates kept per theme and rating step while reading

const posKey = (fen) => fen.split(' ').slice(0, 4).join(' ');
const band = (r) => Math.floor(r / STEP) * STEP;
const better = (a, b) => b.pop - a.pop || b.plays - a.plays || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const balance = (g, me) => { let s = 0; g.board().forEach((row) => row.forEach((q) => { if (q) s += (q.color === me ? 1 : -1) * VAL[q.type]; })); return s; };
const play = (g, u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });

function oldBank() {
  const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../src/js/puzzles.js'), 'utf8'))(w);
  return w.PUZZLE_BANK.filter((p) => !/^L/.test(String(p.i)));
}

// Checks one candidate by replaying it. Returns the bank entry, or null if anything is off (P1-D10).
function make(c) {
  let g; try { g = new Chess(c.fen); } catch (e) { return null; }
  if (!play(g, c.moves[0])) return null;
  const f = g.fen(), sol = c.moves.slice(1);
  // P1-D12: the app always promotes to a queen, so a puzzle that needs another piece cannot be solved in it
  if (sol.some((m, k) => k % 2 === 0 && m[4] && m[4] !== 'q')) return null;
  const me = g.turn(), before = balance(new Chess(c.fen), me);
  for (const m of sol) if (!play(g, m)) return null;
  const n = (sol.length + 1) / 2; let ts = c.themes;
  // P1-D14: "Win material" only where the line shows it: the player ends ahead of where they stood before the other side's last move
  if (ts.indexOf('advantage') > -1 && !g.in_checkmate() && balance(g, me) <= before) ts = ts.filter((t) => t !== 'advantage');
  if (!ts.length || ts.indexOf(c.filed) === -1) return null;
  if (['mateIn1', 'mateIn2', 'mateIn3'].some((t, k) => ts.indexOf(t) > -1 && (n !== k + 1 || !g.in_checkmate()))) return null;
  if (ts.indexOf('backRank') > -1 && !g.in_checkmate()) return null;
  return { i: 'L' + c.id, f: f, s: sol.join(' '), t: ts.join(','), r: c.r, p: c.fen, l: c.moves[0] };
}

async function main() {
  const old = oldBank(), cells = {}; // cells[theme][band] = candidates, best first
  PLAN.forEach((p) => { cells[p[0]] = {}; });
  const rl = readline.createInterface({ input: fs.createReadStream(CSV), crlfDelay: Infinity });
  let rows = 0, passed = 0;
  for await (const line of rl) {
    rows++;
    const c = line.split(','); if (c.length < 8 || c[0] === 'PuzzleId' || !/^[0-9A-Za-z]{5}$/.test(c[0])) continue;
    const r = +c[3], rd = +c[4], pop = +c[5], plays = +c[6];
    if (!(plays >= MIN_PLAYS && pop >= MIN_POP && rd <= MAX_RD && r >= MIN_R && r < MAX_R)) continue;
    const moves = c[2].split(' '); if (moves.length < 2 || moves.length > MAX_PLIES || moves.length % 2) continue;
    const ts = []; c[7].split(' ').forEach((t) => { const m = MAP[t]; if (m && ts.indexOf(m) === -1) ts.push(m); });
    if (r <= EASY && moves.length > 2 && ts.indexOf('hanging') > -1) ts.splice(ts.indexOf('hanging'), 1); // P1-D13
    if (!ts.length) continue;
    ts.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
    const plan = PLAN.find((p) => ts.indexOf(p[0]) > -1 && r >= p[2] && r < p[3]); if (!plan) continue;
    passed++;
    const b = band(r), list = cells[plan[0]][b] || (cells[plan[0]][b] = []);
    list.push({ id: c[0], fen: c[1], moves: moves, r: r, pop: pop, plays: plays, themes: ts, filed: plan[0] });
    if (list.length > KEEP * 4) { list.sort(better); list.length = KEEP; }
  }
  // P1-D16: only the pinned file makes this bank; another file would swap out puzzles players have solved
  if (rows !== PINNED_ROWS && !DRY && args.indexOf('--other-file') === -1) { console.error('This is not the pinned Lichess file (' + rows + ' lines, expected ' + PINNED_ROWS + '). Nothing written. See the top of this script.'); process.exit(3); }
  const seen = new Set(old.map((p) => posKey(p.f))), picked = [], report = {};
  for (const [theme, total] of PLAN) {
    const bands = Object.keys(cells[theme]).map(Number).sort((a, b) => a - b);
    bands.forEach((b) => cells[theme][b].sort(better));
    let got = 0, moved = true; const at = {};
    while (got < total && moved) { // one from each rating step in turn, so the theme is spread evenly
      moved = false;
      for (const b of bands) {
        if (got >= total) break;
        const list = cells[theme][b]; at[b] = at[b] || 0;
        while (at[b] < list.length) {
          const e = make(list[at[b]++]); if (!e || seen.has(posKey(e.f))) continue;
          seen.add(posKey(e.f)); picked.push(e); got++; moved = true; break;
        }
      }
    }
    report[theme] = got + '/' + total;
  }
  picked.sort((a, b) => (a.i < b.i ? -1 : 1));
  const bank = old.concat(picked), text = 'window.PUZZLE_BANK=' + JSON.stringify(bank) + ';\n';
  console.log('rows ' + rows + ', passed the filters ' + passed + ', picked ' + picked.length + ', bank ' + bank.length + ', ' + Math.round(text.length / 1024) + ' KB');
  console.log(JSON.stringify(report));
  if (!DRY) { fs.writeFileSync(OUT, text); console.log('wrote ' + OUT); }
}
main().catch((e) => { console.error(e); process.exit(1); });
