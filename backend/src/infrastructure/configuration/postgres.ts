import { Pool, types } from 'pg';

types.setTypeParser(1082, (value: string) => value);

export function crearPoolPostgres(databaseUrl: string): Pool {
  const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(databaseUrl);
  return new Pool({
    connectionString: databaseUrl,
    max: process.env.VERCEL ? 1 : 10,
    ssl: local ? undefined : { rejectUnauthorized: false },
  });
}
