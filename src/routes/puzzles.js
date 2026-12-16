import { Router } from 'express';
import { validateAnswer } from '../validate.js';

const MAX_ID = 2147483647; // serial（int4）の上限。超えると DB 側でエラーになる

/** 正の整数の文字列だけを受け付ける。不正なら null */
function parseId(raw) {
  if (!/^[1-9][0-9]{0,9}$/.test(raw)) return null;
  const n = Number(raw);
  return n <= MAX_ID ? n : null;
}

export function createPuzzlesRouter({ pool, reward }) {
  const router = Router();

  // 読むのは initial だけ。solution 列は、この API のどこからも読まない
  async function findInitial(id) {
    const { rows } = await pool.query('SELECT initial FROM puzzles WHERE id = $1', [id]);
    return rows[0]?.initial ?? null;
  }

  router.get('/:id', async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (id === null) return res.status(400).json({ error: 'invalid_id' });

      const initial = await findInitial(id);
      if (initial === null) return res.status(404).json({ error: 'not_found' });

      res.json({ id, initial });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/answer', async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (id === null) return res.status(400).json({ error: 'invalid_id' });

      const initial = await findInitial(id);
      if (initial === null) return res.status(404).json({ error: 'not_found' });

      const result = validateAnswer(initial, req.body?.answer);

      if (result.ok) {
        return res.json({ correct: true, reward });
      }
      // 形式が不正なら 400。それ以外の不正解は、理由を返さず 200 で correct: false
      if (result.reason === 'invalid_format') {
        return res.status(400).json({ error: 'invalid_format' });
      }
      res.json({ correct: false });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
