// U7: the set's picture in Home's "Coach and pieces" row, three picker columns where the sheet is at its full width, and
// sharper set pictures (docs/specs/home-sets.product.md, U7-D1 to U7-D3). The places and sizes on screen are checked in a
// browser: tests/e2e/u4.spec.js (the U7 cases).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// A WebP file's picture size (VP8X, the form with a see-through background), or null
function size(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP' || buf.toString('ascii', 12, 16) !== 'VP8X') return null;
  return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
}

test('U7-D3: every set picture is 480x360 (three times a phone tile), and all of them still add less than 300 KB', () => {
  const dir = path.join(ROOT, 'src/img/sets'), files = fs.readdirSync(dir).filter((f) => /\.webp$/.test(f));
  assert.ok(files.length >= 12, 'the pictures: ' + files.length);
  let total = 0;
  for (const f of files) {
    const buf = fs.readFileSync(path.join(dir, f));
    assert.deepEqual(size(buf), { w: 480, h: 360 }, f);
    assert.ok(buf.equals(fs.readFileSync(path.join(ROOT, 'www/img/sets', f))), f + ': www has the same file');
    total += buf.length;
  }
  assert.ok(total < 300 * 1000, 'all pictures together: ' + total + ' bytes');
  assert.match(read('scripts/set-pictures.js'), /const W = \+arg\('w', 480\)/, 'the script makes them at this size');
});

test('U7-D1: Home’s row carries the picked set’s picture, with no words of its own, and drops it when the file cannot load', () => {
  const app = read('src/js/app.js'), fn = app.slice(app.indexOf('function lookRow()'), app.indexOf('var SET_GROUPS'));
  assert.match(fn, /class="rowpic"/, 'the picture');
  assert.match(fn, /alt=""/, 'the row’s text already names the set: the picture says nothing to a screen reader');
  assert.match(fn, /picSrc\(/, 'the same file as the picker’s tile, so nothing new is fetched');
  assert.match(fn, /picBad\[/, 'a picture that cannot load is left out');
  assert.match(fn, /data-pic=/, 'and a failed load is caught by the picker’s own handler');
  assert.equal(read('www/js/app.js'), app, 'www is built from src');
});

test('U7-D2: the picker has three columns from 600px wide, two below', () => {
  const css = read('src/head.html');
  assert.match(css, /\.setgrid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/, 'two columns on a phone');
  assert.match(css, /@media \(min-width: 600px\) \{ \.setgrid \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \} \}/, 'three where the sheet is 480 wide');
});
