import { readFile } from 'node:fs/promises';

const DEFAULT_PATH = new URL('../assets/rewards/clear.png', import.meta.url);

/**
 * 正解時に返す画像を読み込み、JSON に埋め込める形（MIME タイプ + base64）にする。
 * 画像は public/ の外に置き、静的配信しない。ファイルがなければここで例外になり、起動に失敗する。
 */
export async function loadReward(path = DEFAULT_PATH) {
  const buf = await readFile(path);
  return { mime: 'image/png', data: buf.toString('base64') };
}