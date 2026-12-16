// ナンプレの問題生成。乱数は引数で受け取り、DB にも Math.random() にも依存しない。
// 同じシードからは、どの環境でも同じ問題が生成される。

/** シード付き乱数（mulberry32）。0 以上 1 未満の数を返す関数を作る */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates。配列をその場で並べ替えて返す */
function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** 完成盤面（81文字、各 1〜9）をランダムに 1 つ作る。バックトラッキングで埋める */
export function generateSolution(rand) {
  const grid = new Array(81).fill(0);
  const rows = new Array(9).fill(0); // 各行で使用済みの数字（ビット d が立つ）
  const cols = new Array(9).fill(0);
  const boxes = new Array(9).fill(0);

  const fill = (i) => {
    if (i === 81) return true;
    const r = Math.floor(i / 9);
    const c = i % 9;
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
    const used = rows[r] | cols[c] | boxes[b];
    const candidates = [];
    for (let d = 1; d <= 9; d++) if (!(used & (1 << d))) candidates.push(d);
    shuffle(candidates, rand);
    for (const d of candidates) {
      const bit = 1 << d;
      grid[i] = d;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
      if (fill(i + 1)) return true;
      grid[i] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;
    }
    return false;
  };

  fill(0);
  return grid.join('');
}

export const DEFAULT_BLANKS = 45;

/**
 * 完成盤面から blanks 個のマスをランダムに空け（'0'）、initial を作る。
 * 解の一意性は確認しない。回答判定はルール検証なので、別の解でも正解になる。
 */
export function makePuzzle(solution, rand, blanks = DEFAULT_BLANKS) {
  if (!Number.isInteger(blanks) || blanks < 0 || blanks > 81) {
    throw new RangeError('blanks must be an integer between 0 and 81');
  }
  const indices = shuffle([...Array(81).keys()], rand);
  const cells = [...solution];
  for (const i of indices.slice(0, blanks)) cells[i] = '0';
  return cells.join('');
}

/** シードから count 個の { initial, solution } を作る */
export function generatePuzzles(count, seed, blanks = DEFAULT_BLANKS) {
  const rand = mulberry32(seed);
  return Array.from({ length: count }, () => {
    const solution = generateSolution(rand);
    return { initial: makePuzzle(solution, rand, blanks), solution };
  });
}
