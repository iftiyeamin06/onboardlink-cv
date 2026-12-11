import pg from 'pg';

let pool = null;

export const hasDb = () => Boolean(process.env.DATABASE_URL);

// Neon connection strings often end with ?sslmode=require&channel_binding=require.
// node-postgres doesn't implement channel_binding and sslmode can fight the explicit
// ssl option below, so DATABASE_SSL is the single source of truth for TLS.
export function cleanDatabaseUrl(raw) {
  try {
    const url = new URL(raw);
    url.searchParams.delete('sslmode');
    url.searchParams.delete('channel_binding');
    return url.toString();
  } catch {
    return raw; // not a URL (e.g. keyword/value string) — hand it to pg untouched
  }
}

// Pool is created lazily so the app boots (and tests run) without a DATABASE_URL.
export async function query(text, params) {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: cleanDatabaseUrl(process.env.DATABASE_URL),
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    });
    // Hosted Postgres (Neon/Render) drops idle connections; without a listener
    // the pool's 'error' event would crash the process.
    pool.on('error', (err) => console.error('[db] idle pool client error:', err.message));
  }
  return pool.query(text, params);
}
