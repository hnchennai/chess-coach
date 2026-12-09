// U6: the 3D board's move dots and capture rings show on dark squares (reported by Suresh on a phone, Greek Myths, 2026-12-09:
// the plain green dot could not be seen on the dark green marble). Each mark is green with a pale edge under it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('U6: a 3D move dot and a capture ring are green on a pale edge', () => {
  const b3 = read('src/js/board3d.js');
  const rim = (b3.match(/var HL_RIM = '(#[0-9a-f]{6})'/) || [])[1];
  assert.ok(rim, 'the pale edge colour');
  const line = b3.split('\n').find((l) => /s\.targets \|\| \{\}/.test(l));
  assert.match(line, /addHl\(q, HL_RIM, [\d.]+, cap \? 'ringrim' : 'dotrim'\); addHl\(q, '(#[0-9a-f]{6})', 1, cap \? 'ring' : 'dot'\)/, 'the edge is drawn first, the green mark on it');
  const green = line.match(/addHl\(q, '(#[0-9a-f]{6})'/)[1];
  assert.ok(ratio(rim, green) >= 4.5, 'green against its edge: ' + ratio(rim, green).toFixed(2));
  // the edge is wider than the mark it carries
  const r = (re) => b3.match(re).slice(1).map(Number);
  const [dot] = r(/dotGeo = new T\.CircleGeometry\(([\d.]+),/), [dotRim] = r(/dotRimGeo = new T\.CircleGeometry\(([\d.]+),/);
  const [ri, ro] = r(/ringGeo = new T\.RingGeometry\(([\d.]+), ([\d.]+),/), [rri, rro] = r(/ringRimGeo = new T\.RingGeometry\(([\d.]+), ([\d.]+),/);
  assert.ok(dotRim - dot >= 0.04, 'dot edge'); assert.ok(ri - rri >= 0.02 && rro - ro >= 0.02, 'ring edge'); assert.ok(rro < 0.5, 'the ring stays inside its square');
  assert.equal(read('www/js/board3d.js'), b3, 'www is built from src');
});
