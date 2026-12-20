const test = require('node:test');
const assert = require('node:assert');
const M = require('../logic.js');

test('fitStage keeps the whole stage on tablet screens', () => {
  for (const [W, H] of [[1133, 744], [1180, 820], [1024, 768], [1366, 1024], [1340, 800], [1280, 752]]) {
    const f = M.fitStage(W, H);
    assert.ok(M.STAGE_W * f.S <= W + 1e-6 && M.STAGE_H * f.S <= H + 1e-6);
    assert.ok(f.x >= -1e-6 && f.y >= -1e-6);
  }
});

test('twelve levels, from 4 to 64 cards', () => {
  assert.deepStrictEqual(M.LEVELS.map((_, i) => M.levelName(i)),
    ['4장', '6장', '8장', '10장', '12장', '16장', '20장', '24장', '30장', '36장', '48장', '64장']);
  for (const [c, r] of M.LEVELS) assert.ok(c >= r, 'wide boards lie on their side: ' + c + 'x' + r);
  assert.deepStrictEqual(M.LEVELS.map((_, i) => M.levelKey(i)).slice(0, 3), ['2x2', '3x2', '4x2']);
});

test('deal puts every picture down exactly twice', () => {
  for (const [c, r] of M.LEVELS) {
    const d = M.deal(c, r, 32, M.mulberry32(7));
    assert.strictEqual(d.length, c * r);
    const count = new Map();
    for (const f of d) count.set(f, (count.get(f) || 0) + 1);
    assert.strictEqual(count.size, c * r / 2);
    for (const [f, n] of count) { assert.strictEqual(n, 2); assert.ok(f >= 0 && f < 32); }
  }
  assert.deepStrictEqual(M.deal(4, 4, 32, M.mulberry32(3)), M.deal(4, 4, 32, M.mulberry32(3)));
});

test('cards fit on the board without overlapping, even at 8x8', () => {
  for (const [c, r] of M.LEVELS) {
    const rects = M.cardRects(c, r);
    assert.strictEqual(rects.length, c * r);
    for (const a of rects) {
      assert.ok(a.x >= M.BOARD.x && a.y >= M.BOARD.y && a.x + a.w <= M.BOARD.x + M.BOARD.w + 1e-6 && a.y + a.h <= M.BOARD.y + M.BOARD.h + 1e-6);
      assert.ok(a.w >= 95 && a.h >= 95, 'card big enough for a finger: ' + a.w + 'x' + a.h);
      assert.ok(a.w / a.h <= 1.35 && a.h / a.w <= 1.35, 'card not too stretched');
    }
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      assert.ok(a.x + a.w <= b.x + 1e-6 || b.x + b.w <= a.x + 1e-6 || a.y + a.h <= b.y + 1e-6 || b.y + b.h <= a.y + 1e-6);
    }
  }
});

test('64 cards use the whole screen: much bigger than the old 100px square cards', () => {
  const a = M.cardRects(8, 8)[0];
  assert.ok(a.h >= 110 && a.w >= 140, a.w + 'x' + a.h);
  assert.ok(M.BOARD.y <= 30 && M.BOARD.y + M.BOARD.h >= 970, 'board reaches top and bottom');
  assert.ok(M.BOARD.x >= 150, 'room left for the back button');
});

test('flip: first, miss, busy, settle, match, win', () => {
  const g = M.createGame([0, 1, 0, 1]);
  assert.strictEqual(M.flip(g, 0), 'first');
  assert.strictEqual(M.flip(g, 0), 'ignored', 'same card again');
  assert.strictEqual(M.flip(g, 1), 'miss');
  assert.strictEqual(M.flip(g, 2), 'ignored', 'third card while two are open');
  assert.deepStrictEqual(g.open, [0, 1]);
  M.settle(g);
  assert.deepStrictEqual(g.open, []);
  assert.strictEqual(g.busy, false);
  assert.strictEqual(M.flip(g, 0), 'first');
  assert.strictEqual(M.flip(g, 2), 'match');
  assert.deepStrictEqual(g.open, []);
  assert.strictEqual(M.flip(g, 0), 'ignored', 'matched card');
  assert.strictEqual(M.isWon(g), false);
  M.flip(g, 1);
  assert.strictEqual(M.flip(g, 3), 'match');
  assert.strictEqual(M.isWon(g), true);
});

test('only the big games (36 cards and up) show the cards first', () => {
  assert.deepStrictEqual(M.LEVELS.map(([c, r]) => M.previewMs(c, r)), [0, 0, 0, 0, 0, 0, 0, 0, 0, 6000, 8000, 8000]);
});

test('tries count every second card turned, match or miss', () => {
  const g = M.createGame([0, 1, 0, 1]);
  assert.strictEqual(g.tries, 0);
  M.flip(g, 0); assert.strictEqual(g.tries, 0);
  M.flip(g, 1); assert.strictEqual(g.tries, 1);
  M.flip(g, 2); assert.strictEqual(g.tries, 1, 'ignored while busy');
  M.settle(g);
  M.flip(g, 0); M.flip(g, 2); assert.strictEqual(g.tries, 2);
});

test('hint shows a pair not found yet, keeping the open card if there is one', () => {
  const g = M.createGame([0, 1, 2, 0, 1, 2]);
  M.flip(g, 0); M.flip(g, 3);                       // pair 0 found
  const h = M.hintPair(g);
  assert.strictEqual(h.length, 2);
  assert.strictEqual(g.faces[h[0]], g.faces[h[1]]);
  assert.ok(!g.matched.has(h[0]) && !g.matched.has(h[1]));
  M.flip(g, 2);                                     // one card open: the hint is its partner
  assert.deepStrictEqual(M.hintPair(g).sort(), [2, 5]);
  M.flip(g, 5);
  M.flip(g, 1); M.flip(g, 4);
  assert.deepStrictEqual(M.hintPair(g), [], 'nothing left');
});

test('records: fewer tries first, then less time; top 5 kept; rank of the new one', () => {
  let list = [];
  const add = (tries, ms) => { const r = M.addRecord(list, { tries, ms, hints: 0, at: 0 }); list = r.list; return r.rank; };
  assert.strictEqual(add(10, 50000), 1);
  assert.strictEqual(add(8, 90000), 1);
  assert.strictEqual(add(10, 40000), 2, 'same tries, faster');
  add(12, 1000); add(15, 1000);
  assert.strictEqual(list.length, 5);
  assert.strictEqual(add(20, 1000), 0, 'not in the top 5');
  assert.strictEqual(list.length, 5);
  assert.deepStrictEqual(list.map(r => r.tries), [8, 10, 10, 12, 15]);
});

test('stars and records saved under the old 4 sizes move to the new size keys', () => {
  const m = M.migrate([0, 3], { 1: [{ tries: 9, ms: 1, hints: 0, at: 0 }] });
  assert.deepStrictEqual(m.done, ['2x2', '8x8']);
  assert.deepStrictEqual(Object.keys(m.best), ['4x4']);
  assert.strictEqual(m.best['4x4'][0].tries, 9);
});
