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

const vm = require('node:vm');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function shell() {
  const ctx = { self: { addEventListener() {} } };
  vm.runInNewContext(read('sw.js') + ';this.SHELL=SHELL;this.VERSION=VERSION;', ctx);
  return ctx;
}

test('every file in the offline list exists', () => {
  for (const f of shell().SHELL) if (f !== './') assert.ok(fs.existsSync(path.join(ROOT, f)), f);
});

test('every script, icon, picture and sound the game uses is kept for offline play', () => {
  const html = read('index.html'), list = shell().SHELL;
  const used = [...html.matchAll(/(?:src|href)="([^"#:]+\.(?:js|png|webmanifest))"/g)].map(m => './' + m[1]);
  assert.ok(used.length >= 4);
  for (const u of used) assert.ok(list.includes(u), u + ' is cached');
  const fruits = JSON.parse(read('fruits/fruits.json'));
  assert.ok(list.includes('./fruits/fruits.json'));
  for (const f of fruits) assert.ok(list.includes('./fruits/' + f.id + '.webp'), f.id + ' is cached');
  for (const s of JSON.parse(read('audio/sounds.json'))) assert.ok(list.includes('./audio/' + s + '.mp3'), s + ' is cached');
  assert.ok(list.includes('./audio/sounds.json'));
});

test('manifest: landscape, icons exist', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(ROOT, i.src)), i.src);
  assert.strictEqual(m.orientation, 'landscape');
});

test('music byte ranges are answered from the cache with 206', async () => {
  const body = new Uint8Array(100).map((_, i) => i);
  const ctx = { self: { addEventListener() {} }, Response, URL,
    caches: { match: async () => new Response(body, { headers: { 'Content-Type': 'audio/mpeg' } }), open: async () => ({ put() {} }) } };
  vm.runInNewContext(read('sw.js') + ';this.rangeFromCache=rangeFromCache;', ctx);
  const ask = async range => ctx.rangeFromCache({ url: 'x/audio/bgm.mp3', headers: new Map([['range', range]]) });
  let r = await ask('bytes=10-19');
  assert.strictEqual(r.status, 206);
  assert.strictEqual(r.headers.get('Content-Range'), 'bytes 10-19/100');
  assert.deepStrictEqual([...new Uint8Array(await r.arrayBuffer())], [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  r = await ask('bytes=90-');
  assert.strictEqual(r.headers.get('Content-Range'), 'bytes 90-99/100');
  r = await ask('bytes=0-1000');
  assert.strictEqual(r.headers.get('Content-Range'), 'bytes 0-99/100');
});
