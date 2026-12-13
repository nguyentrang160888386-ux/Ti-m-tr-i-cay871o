/* Web Worker chạy ngầm cho Master AI (Admin auto-play bot) — dùng chung logic từ engine.js */
'use strict';
importScripts('engine.js');

self.onmessage = function (e) {
  const d = e.data;
  if (!d || !d.board || !self.Caro || typeof self.Caro.masterMove !== 'function') {
    self.postMessage({ id: d && d.id, move: null });
    return;
  }
  try {
    const b = {
      n: d.board.n || 15,
      cells: new Int8Array(d.board.cells),
      moves: Array.isArray(d.board.moves) ? d.board.moves : [],
    };
    const mv = self.Caro.masterMove(b, d.side, d.block2, d.budget);
    self.postMessage({ id: d.id, move: mv || null });
  } catch (err) {
    self.postMessage({ id: d.id, move: null });
  }
};
