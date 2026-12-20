// 짝꿍 찾기: pure game rules (no DOM). Loaded by index.html as window.MG and by tests via require().
(function (root) {
  'use strict';
  const STAGE_W = 1600, STAGE_H = 1000;                // every screen is laid out in this box
  const BOARD = { x: 160, y: 18, w: 1280, h: 964 };     // where the cards lie: all but the back button's strip

  // Board sizes, smallest first: [cols, rows]. Add a size here and the home screen grows a button.
  // [columns, rows]: small steps for the little ones, then bigger ones. Boards lie on their side (columns >= rows).
  const LEVELS = [[2, 2], [3, 2], [4, 2], [5, 2], [4, 3], [4, 4], [5, 4], [6, 4], [6, 5], [6, 6], [8, 6], [8, 8]];
  const OLD_LEVELS = [[2, 2], [4, 4], [6, 6], [8, 8]];   // the first version had only these four
  const GAP = 0.08;                                     // space between cards, as a share of a card
  const STRETCH = 1.33;                                 // cards may be this much wider than tall, to use a wide screen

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
  const levelKey = i => LEVELS[i][0] + 'x' + LEVELS[i][1];

  // Stars and records used to be saved by index into OLD_LEVELS; now they are saved by size ('4x4').
  function migrate(oldStars, oldRecords) {
    const key = i => OLD_LEVELS[i] ? OLD_LEVELS[i][0] + 'x' + OLD_LEVELS[i][1] : null;
    const done = (oldStars || []).map(key).filter(Boolean), best = {};
    for (const [i, list] of Object.entries(oldRecords || {})) if (key(i)) best[key(i)] = list;
    return { done, best };
  }

  // Cards as big as the board allows, row by row, centred; never stretched more than STRETCH either way.
  function cardRects(cols, rows) {
    let w = BOARD.w / (cols + (cols - 1) * GAP), h = BOARD.h / (rows + (rows - 1) * GAP);
    w = Math.min(w, h * STRETCH); h = Math.min(h, w * STRETCH);
    const gx = w * GAP, gy = h * GAP, W = cols * w + (cols - 1) * gx, H = rows * h + (rows - 1) * gy;
    const x0 = BOARD.x + (BOARD.w - W) / 2, y0 = BOARD.y + (BOARD.h - H) / 2, out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: x0 + c * (w + gx), y: y0 + r * (h + gy), w, h });
    return out;
  }

  // Pick cols*rows/2 different pictures out of poolSize, each laid down twice, shuffled.
  function deal(cols, rows, poolSize, rng) {
    const pics = shuffleWith([...Array(poolSize).keys()], rng).slice(0, cols * rows / 2);
    return shuffleWith(pics.concat(pics), rng);
  }

  function createGame(faces) { return { faces, open: [], matched: new Set(), busy: false, tries: 0 }; }

  // Turn card i over. 'miss' leaves both cards open and the game busy until settle().
  function flip(g, i) {
    if (g.busy || g.matched.has(i) || g.open.includes(i) || i < 0 || i >= g.faces.length) return 'ignored';
    g.open.push(i);
    if (g.open.length === 1) return 'first';
    g.tries++;
    const [a, b] = g.open;
    if (g.faces[a] === g.faces[b]) { g.matched.add(a); g.matched.add(b); g.open = []; return 'match'; }
    g.busy = true;
    return 'miss';
  }

  function settle(g) { g.open = []; g.busy = false; }
  const isWon = g => g.matched.size === g.faces.length;

  // How long all cards are shown face up before a game: only the big boards (36, 64 cards), a second per column.
  const previewMs = (cols, rows) => (cols * rows >= 36 ? Math.max(cols, rows) * 1000 : 0);

  // A pair not found yet, to peek at: the open card's partner if one card is open, else the first one left.
  function hintPair(g) {
    const left = [...g.faces.keys()].filter(i => !g.matched.has(i));
    if (!left.length) return [];
    const a = g.open.length === 1 ? g.open[0] : left[0];
    return [a, left.find(i => i !== a && g.faces[i] === g.faces[a])];
  }

  // Best games per board size: fewer tries first, then less time. Returns the kept top 5 and the new game's
  // place in it (1 = best, 0 = not in the top 5).
  const TOP = 5;
  function addRecord(list, rec) {
    const all = list.concat([rec]).sort((a, b) => a.tries - b.tries || a.ms - b.ms);
    const kept = all.slice(0, TOP);
    return { list: kept, rank: kept.indexOf(rec) + 1 };
  }

  const MG = { STAGE_W, STAGE_H, BOARD, LEVELS, levelKey, migrate, fitStage, mulberry32, shuffleWith, levelName, cardRects, deal, createGame, flip, settle, isWon, previewMs, hintPair, addRecord };
  if (typeof module === 'object' && module.exports) module.exports = MG; else root.MG = MG;
})(this);
