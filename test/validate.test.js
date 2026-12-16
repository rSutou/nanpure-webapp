import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validateAnswer, isValidSolvedGrid, isConsistentPuzzle } from '../src/validate.js';

// 出典: Wikipedia「数独」の例題 (File:Sudoku-by-L2G-20050714.svg)。
// 作者の Lawrence Leonard Gilbert / Tim Stellmach がパブリックドメインとして公開。
const INITIAL =
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const SOLUTION =
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

// 文字列の index 番目だけ置き換える
const setAt = (str, index, ch) => str.slice(0, index) + ch + str.slice(index + 1);

describe('validateAnswer', () => {
  test('正しい解答は ok', () => {
    assert.deepEqual(validateAnswer(INITIAL, SOLUTION), { ok: true });
  });

  describe('形式チェック', () => {
    const cases = {
      '文字列でない（数値）': 534678912,
      'null': null,
      'undefined': undefined,
      '配列': SOLUTION.split(''),
      '80文字': SOLUTION.slice(0, 80),
      '82文字': SOLUTION + '1',
      '空文字': '',
      '数字以外を含む': setAt(SOLUTION, 10, 'x'),
      '空きマス(0)を含む': setAt(SOLUTION, 2, '0'),
      '空白を含む': setAt(SOLUTION, 10, ' '),
    };
    for (const [name, answer] of Object.entries(cases)) {
      test(name, () => {
        assert.deepEqual(validateAnswer(INITIAL, answer), {
          ok: false,
          reason: 'invalid_format',
        });
      });
    }
  });

  test('初期開示マスの改変は initial_modified', () => {
    // index 0 は初期開示の 5。ほかの数字に変える
    const tampered = setAt(SOLUTION, 0, '1');
    assert.deepEqual(validateAnswer(INITIAL, tampered), {
      ok: false,
      reason: 'initial_modified',
    });
  });

  test('初期開示マスを改変した上で全体は有効なグリッドでも拒否する', () => {
    // ナンプレとして有効な別グリッド（SOLUTION の数字 1↔2 入れ替え）。開示マスと食い違う
    const swapped = [...SOLUTION]
      .map((c) => (c === '1' ? '2' : c === '2' ? '1' : c))
      .join('');
    assert.equal(isValidSolvedGrid(swapped), true);
    assert.equal(validateAnswer(INITIAL, swapped).reason, 'initial_modified');
  });

  describe('ルール違反は rule_violation', () => {
    test('行の重複', () => {
      // index 2 は空きマス（正解 4）。同じ行の 3 にすると行に重複
      const bad = setAt(SOLUTION, 2, '3');
      assert.equal(validateAnswer(INITIAL, bad).reason, 'rule_violation');
    });

    test('列の重複（行は全部有効のまま）', () => {
      // 1 行目の空きマス index 2 と 3 を入れ替える: 行は 1〜9 のままだが列が崩れる
      const bad = setAt(setAt(SOLUTION, 2, '6'), 3, '4');
      assert.equal(validateAnswer(INITIAL, bad).reason, 'rule_violation');
    });

    test('ブロックの重複（行・列は全部有効のまま）', () => {
      // 行・列は有効だがブロックが崩れるラテン方陣
      let latin = '';
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) latin += ((r + c) % 9) + 1;
      }
      const allBlank = '0'.repeat(81);
      assert.equal(validateAnswer(allBlank, latin).reason, 'rule_violation');
    });
  });

  test('initial が不正なら throw（サーバ側の不具合として扱う）', () => {
    assert.throws(() => validateAnswer('123', SOLUTION), TypeError);
    assert.throws(() => validateAnswer(null, SOLUTION), TypeError);
  });

  test('initial がすべて空きでも、有効な解答なら ok', () => {
    assert.deepEqual(validateAnswer('0'.repeat(81), SOLUTION), { ok: true });
  });
});

describe('isConsistentPuzzle（シード用の整合チェック）', () => {
  test('initial と solution が整合していれば true', () => {
    assert.equal(isConsistentPuzzle(INITIAL, SOLUTION), true);
  });

  test('solution が開示マスと食い違えば false', () => {
    assert.equal(isConsistentPuzzle(setAt(INITIAL, 0, '9'), SOLUTION), false);
  });
});
