import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadReward } from '../src/reward.js';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('同梱の画像を MIME タイプ + base64 で読み込む', async () => {
  const reward = await loadReward();
  assert.equal(reward.mime, 'image/png');
  assert.ok(Buffer.from(reward.data, 'base64').subarray(0, 8).equals(PNG_SIGNATURE));
});

test('画像がなければ例外（起動時に気づけるようにする）', async () => {
  await assert.rejects(() => loadReward(new URL('../assets/rewards/none.png', import.meta.url)));
});