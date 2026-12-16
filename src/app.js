import { fileURLToPath } from 'node:url';
import express from 'express';
import { createPuzzlesRouter } from './routes/puzzles.js';

/**
 * Express アプリを組み立てる。pool と reward を外から受け取るので、
 * テストでは DB なしのスタブを渡せる。
 */
export function createApp({ pool, reward }) {
  const app = express();
  app.disable('x-powered-by');

  app.get('/healthz', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // 回答は 81 文字程度なので、リクエスト本文は 1KB に制限する
  app.use('/api/puzzles', express.json({ limit: '1kb' }), createPuzzlesRouter({ pool, reward }));

  // 静的配信するのは public/ だけ。報酬画像のある assets/ は配信しない
  app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'not_found' });
  });

  // エラーハンドラは引数 4 つで宣言する必要がある
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'invalid_json' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'payload_too_large' });
    }
    // 内部の詳細はログにだけ出し、クライアントには返さない
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
  });

  return app;
}
