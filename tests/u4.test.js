// Unit checks for slice U4, a shorter Home and a faster set picker (docs/specs/home-sets.product.md): the set pictures (U4-D7,
// criterion 7) are real WebP files, one per set, under 300 KB together, copied into www/ by the build and not made by it;
// the spec is in the repo and D41 and G-D7 point to U4-D1. The behaviour is in tests/e2e/u4.spec.js.
// Run: node --test tests/u4.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PICS = 'src/img/sets';

// The sets as the app has them: avatar.js, then themes.js adds the rest
function sets() {
  const ctx = { window: {}, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('src/js/avatar.js') + '\nwindow.Avatar = Avatar;', ctx);
  vm.runInContext(read('src/js/themes.js'), ctx);
  return ctx.Avatar.SETS;
}
// A WebP file's picture size (VP8, VP8L or VP8X), or null when it is not a WebP file
function webp(buf) {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { kind, w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3), alpha: !!(buf[20] & 0x10) };
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { kind, w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff), alpha: !!((b >> 28) & 1) }; }
  if (kind === 'VP8 ') return { kind, w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff, alpha: false };
  return null;
}
function build() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ccu4-'));
  cp.execFileSync('sh', [path.join(ROOT, 'scripts/build.sh')], { env: Object.assign({}, process.env, { CC_WWW_OUT: out }), stdio: 'pipe' });
  return out;
}

test('U4-D7, criterion 7: every set has its own picture, a WebP file the size of a tile, and all of them add less than 300 KB', () => {
  const S = sets(), ids = Object.keys(S);
  assert.ok(ids.length >= 12, 'the sets: ' + ids.join(', '));
  let total = 0;
  const seen = new Set();
  for (const id of ids) {
    const f = path.join(ROOT, PICS, id + '.webp');
    assert.ok(fs.existsSync(f), id + ' has a picture (' + PICS + '/' + id + '.webp)');
    const buf = fs.readFileSync(f), w = webp(buf);
    assert.ok(w, id + ': a WebP file');
    assert.ok(w.w >= 240 && w.w <= 480 && w.h >= 180 && w.h <= 360, id + ': a small picture, about twice a tile: ' + w.w + 'x' + w.h);
    assert.ok(w.alpha, id + ': a see-through background, so it sits on the tile in light and dark');
    const key = buf.toString('base64');
    assert.ok(!seen.has(key), id + ': its own picture, not a copy of another set’s');
    seen.add(key); total += buf.length;
  }
  const extra = fs.readdirSync(path.join(ROOT, PICS)).filter((f) => !ids.includes(f.replace(/\.webp$/, '')));
  assert.deepEqual(extra, [], 'no picture for a set the app does not have');
  assert.ok(total < 300 * 1000, 'all pictures together: ' + total + ' bytes');
});

test('U4-D7: build.sh copies the pictures into www/, and the committed www/ has the same files', () => {
  const out = build(), src = fs.readdirSync(path.join(ROOT, PICS)).sort();
  try {
    assert.deepEqual(fs.readdirSync(path.join(out, 'img/sets')).sort(), src, 'a fresh build has every picture');
    assert.deepEqual(fs.readdirSync(path.join(ROOT, 'www/img/sets')).sort(), src, 'the committed www/ too');
    for (const f of src) {
      const a = fs.readFileSync(path.join(ROOT, PICS, f));
      assert.ok(a.equals(fs.readFileSync(path.join(out, 'img/sets', f))) && a.equals(fs.readFileSync(path.join(ROOT, 'www/img/sets', f))), f + ' is copied as it is');
    }
  } finally { fs.rmSync(out, { recursive: true, force: true }); } // the build's temporary folder is not left behind
  assert.ok(!fs.existsSync(out), 'the temporary build is cleaned up');
});

test('U4-D7: the pictures are made by hand with a script from the app’s own 3D pieces, never by the build', () => {
  const sc = read('scripts/set-pictures.js'), b = read('scripts/build.sh').split('\n').filter((l) => !/^\s*#/.test(l)).join('\n'); // its commands, not its comments
  assert.ok(/board3d\.js/.test(sc) && /Board3D/.test(sc), 'the script draws with the app’s own Board3D');
  assert.ok(!/set-pictures/.test(b), 'build.sh does not run it');
  assert.ok(!/playwright|chromium/i.test(b), 'and needs no browser');
});

test('the app asks for the pictures by a path inside the app (offline, no new network call)', () => {
  const app = read('src/js/app.js');
  assert.match(app, /'img\/sets\/' \+ id \+ '\.webp'/, 'img/sets/<id>.webp, relative to the page');
  assert.ok(!/https?:\/\/[^'"]*\.webp/.test(app), 'no picture from the network');
});

test('the spec is in the repo, approved, and D41 and G-D7 point to U4-D1', () => {
  const spec = read('docs/specs/home-sets.product.md');
  assert.match(spec, /^Status: approved by Suresh, 2026-12-06\.?$/m);
  for (const d of ['U4-D1', 'U4-D2', 'U4-D3', 'U4-D4', 'U4-D5', 'U4-D6', 'U4-D7', 'U4-D8', 'U4-D9', 'U4-D10', 'U4-D11', 'U4-D12']) assert.ok(spec.includes('| ' + d + ' |'), d);
  // fix round 1 (Suresh, 2026-12-06): all twelve sets; the note under the grid; Classic once; the title bar; the stage card
  const dec = (id) => spec.split('\n').find((l) => l.startsWith('| ' + id + ' |')) || '';
  assert.ok(dec('U4-D8').includes('The picked set\'s note shows in one line under the grid') && dec('U4-D8').includes('Suresh, 2026-12-06'), 'U4-D8 as changed');
  assert.ok(dec('U4-D10').includes('shows the name only') && dec('U4-D11').includes('stay in view while Settings scrolls') && dec('U4-D12').includes('the player\'s own stage'), 'U4-D10 to U4-D12');
  assert.ok(!/\b11 (sets|tiles)\b|\ball 11\b/i.test(spec) && /all 12 sets/.test(spec) && /12 tiles/.test(spec), 'twelve sets, not eleven');
  assert.ok(/The gear opens Settings at the top\. Told to Suresh\./.test(spec), 'the assumption about the gear');
  assert.ok(!/\u2014/.test(spec), 'no em dash');
  const NOTE = 'Changed by U4-D1 (home-sets.product.md)';
  const row = (f, id) => read('docs/specs/' + f).split('\n').find((l) => l.startsWith('| ' + id + ' |')) || '';
  assert.ok(row('beginner-flow.product.md', 'D41').includes(NOTE), 'D41');
  assert.ok(row('board-screens.product.md', 'G-D7').includes(NOTE), 'G-D7');
});
