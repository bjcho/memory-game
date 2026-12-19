// 짝꿍 찾기: pure game rules (no DOM). Loaded by index.html as window.MG and by tests via require().
(function (root) {
  'use strict';
  const STAGE_W = 1600, STAGE_H = 1000;                // every screen is laid out in this box
  const BOARD = { x: 370, y: 115, w: 860, h: 860 };     // where the cards lie

  // Board sizes, smallest first: [cols, rows]. Add a size here and the home screen grows a button.
  const LEVELS = [[2, 2], [4, 4], [6, 6], [8, 8]];
  const GAP = 0.08;                                     // space between cards, as a share of a card

  function fitStage(W, H) {
    const S = Math.min(W / STAGE_W, H / STAGE_H);
    return { S, x: (W - STAGE_W * S) / 2, y: (H - STAGE_H * S) / 2 };
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleWith(a, rng) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  const levelName = i => LEVELS[i][0] * LEVELS[i][1] + '장';

  // Square cards, row by row, centred on the board.
  function cardRects(cols, rows) {
    const s = Math.min(BOARD.w / (cols + (cols - 1) * GAP), BOARD.h / (rows + (rows - 1) * GAP));
    const g = s * GAP, W = cols * s + (cols - 1) * g, H = rows * s + (rows - 1) * g;
    const x0 = BOARD.x + (BOARD.w - W) / 2, y0 = BOARD.y + (BOARD.h - H) / 2, out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: x0 + c * (s + g), y: y0 + r * (s + g), w: s, h: s });
    return out;
  }

  // Pick cols*rows/2 different pictures out of poolSize, each laid down twice, shuffled.
  function deal(cols, rows, poolSize, rng) {
    const pics = shuffleWith([...Array(poolSize).keys()], rng).slice(0, cols * rows / 2);
    return shuffleWith(pics.concat(pics), rng);
  }

  function createGame(faces) { return { faces, open: [], matched: new Set(), busy: false }; }

  // Turn card i over. 'miss' leaves both cards open and the game busy until settle().
  function flip(g, i) {
    if (g.busy || g.matched.has(i) || g.open.includes(i) || i < 0 || i >= g.faces.length) return 'ignored';
    g.open.push(i);
    if (g.open.length === 1) return 'first';
    const [a, b] = g.open;
    if (g.faces[a] === g.faces[b]) { g.matched.add(a); g.matched.add(b); g.open = []; return 'match'; }
    g.busy = true;
    return 'miss';
  }

  function settle(g) { g.open = []; g.busy = false; }
  const isWon = g => g.matched.size === g.faces.length;

  const MG = { STAGE_W, STAGE_H, BOARD, LEVELS, fitStage, mulberry32, shuffleWith, levelName, cardRects, deal, createGame, flip, settle, isWon };
  if (typeof module === 'object' && module.exports) module.exports = MG; else root.MG = MG;
})(this);
