import pg from 'pg';

/** DATABASE_URL（compose が app に渡す）から接続プールを作る */
export function createPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }
  return new pg.Pool({ connectionString });
}
