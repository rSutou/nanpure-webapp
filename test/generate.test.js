import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  mulberry32,
  generateSolution,
  makePuzzle,
  generatePuzzles,
  DEFAULT_BLANKS,
} from '../src/generate.js';
import { isValidSolvedGrid, isConsistentPuzzle } from '../src/validate.js';

const take = (rand, n) => Array.from({ length: n }, rand);

describe('mulberry32', () => {
  test('同じシードなら同じ数列', () => {
    assert.deepEqual(take(mulberry32(1), 5), take(mulberry32(1), 5));
  });

  test('異なるシードなら異なる数列', () => {
    assert.notDeepEqual(take(mulberry32(1), 5), take(mulberry32(2), 5));
  });

  test('値は 0 以上 1 未満', () => {
    for (const x of take(mulberry32(42), 1000)) {
      assert.ok(x >= 0 && x < 1);
    }
  });
});

describe('generateSolution', () => {
  test('複数のシードで、ルール上正しい完成盤面ができる', () => {
    for (let seed = 1; seed <= 50; seed++) {
      assert.equal(isValidSolvedGrid(generateSolution(mulberry32(seed))), true, `seed=${seed}`);
    }
  });

  test('同じシードなら同じ盤面、異なるシードなら異なる盤面', () => {
    assert.equal(generateSolution(mulberry32(7)), generateSolution(mulberry32(7)));
    assert.notEqual(generateSolution(mulberry32(7)), generateSolution(mulberry32(8)));
  });
});

describe('makePuzzle', () => {
  const solution = generateSolution(mulberry32(3));

  test('空きマスは指定個数で、残りは解と一致する', () => {
    const initial = makePuzzle(solution, mulberry32(4), 40);
    assert.equal(initial.length, 81);
    assert.equal([...initial].filter((c) => c === '0').length, 40);
    for (let i = 0; i < 81; i++) {
      assert.ok(initial[i] === '0' || initial[i] === solution[i]);
    }
  });

  test('既定の空きマス数', () => {
    const initial = makePuzzle(solution, mulberry32(4));
    assert.equal([...initial].filter((c) => c === '0').length, DEFAULT_BLANKS);
  });

  test('範囲外の blanks は RangeError', () => {
    assert.throws(() => makePuzzle(solution, mulberry32(4), -1), RangeError);
    assert.throws(() => makePuzzle(solution, mulberry32(4), 82), RangeError);
    assert.throws(() => makePuzzle(solution, mulberry32(4), 1.5), RangeError);
  });
});

describe('generatePuzzles', () => {
  test('すべて initial と solution が整合している', () => {
    for (const p of generatePuzzles(10, 20261216)) {
      assert.equal(isConsistentPuzzle(p.initial, p.solution), true);
    }
  });

  test('同じシードなら同じ結果（再現性）', () => {
    assert.deepEqual(generatePuzzles(5, 123), generatePuzzles(5, 123));
  });
});
