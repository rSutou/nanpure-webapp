// ナンプレの回答判定。DB にも HTTP にも依存しない純粋関数だけを置く。

const CELLS = 81;
const ALL_DIGITS = 0b1111111110; // ビット1〜9が立った状態

// 行・列・ブロックの 27 個のユニット（各ユニットはマス index 9個）を事前に作る
const UNITS = (() => {
  const units = [];
  for (let i = 0; i < 9; i++) {
    const row = [];
    const col = [];
    const box = [];
    const boxRow = Math.floor(i / 3) * 3;
    const boxCol = (i % 3) * 3;
    for (let j = 0; j < 9; j++) {
      row.push(i * 9 + j);
      col.push(j * 9 + i);
      box.push((boxRow + Math.floor(j / 3)) * 9 + boxCol + (j % 3));
    }
    units.push(row, col, box);
  }
  return units;
})();

const fail = (reason) => ({ ok: false, reason });

/** grid（81文字・各 1〜9）が行・列・ブロックすべてで 1〜9 を一度ずつ含むか */
export function isValidSolvedGrid(grid) {
  if (typeof grid !== 'string' || !/^[1-9]{81}$/.test(grid)) return false;
  return UNITS.every((unit) => {
    let seen = 0;
    for (const idx of unit) seen |= 1 << (grid.charCodeAt(idx) - 48);
    return seen === ALL_DIGITS;
  });
}

/**
 * 回答を判定する。
 * @param {string} initial DB の initial（81文字、0 が空きマス）。信頼できる入力
 * @param {unknown} answer クライアントから届いた値。信頼できない入力
 * @returns {{ ok: true } | { ok: false, reason: 'invalid_format' | 'initial_modified' | 'rule_violation' }}
 */
export function validateAnswer(initial, answer) {
  // initial は DB 由来。壊れていたら利用者の誤りではなくサーバ側の不具合なので throw する
  if (typeof initial !== 'string' || !/^[0-9]{81}$/.test(initial)) {
    throw new TypeError('initial must be an 81-char string of digits 0-9');
  }

  // 1. 形式チェック（文字列・81文字・1〜9のみ。0 = 未記入は不可）
  if (typeof answer !== 'string' || !/^[1-9]{81}$/.test(answer)) {
    return fail('invalid_format');
  }

  // 2. 初期開示マスが改変されていないか
  for (let i = 0; i < CELLS; i++) {
    if (initial[i] !== '0' && initial[i] !== answer[i]) {
      return fail('initial_modified');
    }
  }

  // 3. 行・列・ブロックのルール検証
  if (!isValidSolvedGrid(answer)) return fail('rule_violation');

  return { ok: true };
}

/**
 * シード投入時やテストで使う整合チェック:
 * solution がルール上正しく、かつ initial の開示マスと一致しているか
 */
export function isConsistentPuzzle(initial, solution) {
  return validateAnswer(initial, solution).ok;
}
