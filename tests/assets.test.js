// Checks that every picture the game needs exists.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

test('32 fruit and vegetable pictures, all present, no repeats', () => {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'fruits', 'fruits.json'), 'utf8'));
  assert.strictEqual(list.length, 32);
  assert.strictEqual(new Set(list.map(f => f.id)).size, 32);
  for (const f of list) {
    assert.ok(f.name, f.id + ' has a name');
    assert.ok(fs.existsSync(path.join(ROOT, 'fruits', f.id + '.webp')), f.id + '.webp');
  }
});

test('32 animal pictures, each a complete svg, no repeats', () => {
  global.window = {};
  require('../art.js');
  const A = global.window.MGART.ANIMALS;
  assert.strictEqual(A.length, 32);
  assert.strictEqual(new Set(A.map(a => a.id)).size, 32);
  for (const a of A) {
    assert.ok(a.name, a.id + ' has a name');
    assert.match(a.svg, /^<svg[^>]*viewBox="0 0 400 400"/);
    assert.ok(a.svg.trim().endsWith('</svg>'), a.id);
  }
});
