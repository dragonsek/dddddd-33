import { Pool } from 'pg';

/**
 * Shared PostgreSQL connection pool for Next.js Server Side logic.
 * Aligns with the backend connection configuration.
 */
export const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'terminated_lol',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('❌ SQL Error in Next.js Pool:', err.message);
});
