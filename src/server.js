import { createApp } from './app.js';
import { createPool } from './db.js';
import { loadReward } from './reward.js';

const port = Number(process.env.PORT ?? 3000);

const pool = createPool();
const reward = await loadReward(); // 画像がなければここで落ちる（起動時に気づける）

const server = createApp({ pool, reward }).listen(port, () => {
  console.log(`listening on :${port}`);
});

// docker compose down / Ctrl+C で届く停止シグナルを受けて、順に後片付けする
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  });
}
