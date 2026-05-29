/* eslint-disable @typescript-eslint/no-explicit-any */
import mysql from 'mysql2/promise';

let pool: mysql.Pool | null = null;

function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host:               process.env.DB_HOST     ?? 'localhost',
      port:               Number(process.env.DB_PORT ?? 3306),
      user:               process.env.DB_USER     ?? 'letloyal_user',
      password:           process.env.DB_PASSWORD ?? '',
      database:           process.env.DB_NAME     ?? 'letloyal',
      waitForConnections: true,
      connectionLimit:    10,
      charset:            'utf8mb4',
      timezone:           'Z',
      connectTimeout:     20000,
    });
  }
  return pool;
}

/** Run a SELECT — returns all rows as T[] */
export async function query<T = mysql.RowDataPacket>(
  sql: string,
  params?: any[],
): Promise<T[]> {
  const [rows] = await getPool().execute<mysql.RowDataPacket[]>(sql, params);
  return rows as T[];
}

/** Run a SELECT — returns first row or null */
export async function queryOne<T = mysql.RowDataPacket>(
  sql: string,
  params?: any[],
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

/** Run INSERT / UPDATE / DELETE — returns ResultSetHeader */
export async function execute(
  sql: string,
  params?: any[],
): Promise<mysql.ResultSetHeader> {
  const [result] = await getPool().execute<mysql.ResultSetHeader>(sql, params);
  return result;
}

/** Run multiple statements inside a single transaction */
export async function withTransaction<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>,
): Promise<T> {
  const conn = await getPool().getConnection();
  await conn.beginTransaction();
  try {
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
