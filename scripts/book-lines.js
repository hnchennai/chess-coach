#!/usr/bin/env node
// Writes COURSE.BOOK in src/js/course.js: the opening lines and Rani's one-line reason for each of the player's moves
// (docs/specs/opening-trainer.product.md, part 2, OT-D20). The lines, the moves and the reasons are the text Suresh approved
// ("Approved as written", 2026-12-27), kept word for word in tests/fixtures/ot2-lines.json:
//   [{ id, side, name, isNew, moves, why }]   why[k]: the reason for the player's k-th own move.
// Nothing is typed by hand into course.js: change the approved file (with a new approval), then run
//   node scripts/book-lines.js && sh scripts/build.sh
//   node scripts/book-lines.js --print     prints the new course.js and writes nothing (tests/ot2.test.js compares it)
//   node scripts/book-lines.js <file.json> another list
// A line with isNew gets off: true: it starts unticked in "Pick your openings" (OT-D21). The same input gives the same file.
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2), PRINT = args.includes('--print');
const SRC = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '../tests/fixtures/ot2-lines.json'));
const OUT = path.join(__dirname, '../src/js/course.js');
const BEGIN = '  var BOOK = [\n', END = '\n  ];\n';

const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
const list = (a) => '[' + a.map(q).join(', ') + ']';
function row(l) {
  for (const k of ['id', 'side', 'name']) if (typeof l[k] !== 'string' || !l[k]) throw new Error('line without ' + k + ': ' + JSON.stringify(l).slice(0, 80));
  if (!Array.isArray(l.moves) || !Array.isArray(l.why) || typeof l.isNew !== 'boolean') throw new Error(l.id + ': moves, why and isNew are needed');
  return '    { id: ' + q(l.id) + ', side: ' + q(l.side) + ', name: ' + q(l.name) + (l.isNew ? ', off: true' : '') + ',\n      moves: ' + list(l.moves) + ',\n      why: ' + list(l.why) + ' }';
}

const lines = JSON.parse(fs.readFileSync(SRC, 'utf8'));
if (!Array.isArray(lines) || !lines.length) throw new Error('no lines in ' + SRC);
const was = fs.readFileSync(OUT, 'utf8'), a = was.indexOf(BEGIN), b = was.indexOf(END, a);
if (a < 0 || b < 0 || was.indexOf(BEGIN, a + 1) > -1) throw new Error('course.js: "var BOOK = [" was not found once');
const now = was.slice(0, a) + BEGIN + lines.map(row).join(',\n') + was.slice(b);
if (PRINT) process.stdout.write(now);
else { fs.writeFileSync(OUT, now); console.log('Wrote ' + lines.length + ' lines, ' + lines.reduce((n, l) => n + l.why.length, 0) + ' reasons to ' + path.relative(process.cwd(), OUT)); }
