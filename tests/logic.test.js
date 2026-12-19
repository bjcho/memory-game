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

test('levels are 2x2, 4x4, 6x6, 8x8', () => {
  assert.deepStrictEqual(M.LEVELS, [[2, 2], [4, 4], [6, 6], [8, 8]]);
  assert.deepStrictEqual(M.LEVELS.map((_, i) => M.levelName(i)), ['4장', '16장', '36장', '64장']);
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
