// puzzles テーブルが空のときだけ、固定シードで生成した問題を投入する。
import { createPool } from '../src/db.js';
import { generatePuzzles } from '../src/generate.js';
import { isConsistentPuzzle } from '../src/validate.js';

const SEED = 20261216; // 固定。誰の環境でも同じ問題が入る
const COUNT = 10;

const pool = createPool();
try {
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM puzzles');
  if (rows[0].n > 0) {
    console.log(`seed: skip (${rows[0].n} puzzles already exist)`);
  } else {
    const puzzles = generatePuzzles(COUNT, SEED);

    // 投入前に整合チェック（solution がルール上正しく、initial の開示マスと一致するか）
    for (const p of puzzles) {
      if (!isConsistentPuzzle(p.initial, p.solution)) {
        throw new Error('generated puzzle is inconsistent');
      }
    }

    // 値は $1, $2, ... のプレースホルダで渡す（文字列連結で SQL を組み立てない）
    const values = [];
    const placeholders = puzzles
      .map((p, i) => {
        values.push(p.initial, p.solution);
        return `($${i * 2 + 1}, $${i * 2 + 2})`;
      })
      .join(', ');
    await pool.query(`INSERT INTO puzzles (initial, solution) VALUES ${placeholders}`, values);
    console.log(`seed: inserted ${puzzles.length} puzzles`);
  }
} finally {
  await pool.end();
}
