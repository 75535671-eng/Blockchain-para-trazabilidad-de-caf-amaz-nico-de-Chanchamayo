import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();
const url = process.env.DATABASE_URL;
if (!url) {
  console.log('MISSING_DATABASE_URL');
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
const pool = new pg.Pool({
  connectionString: url,
  ssl: local ? undefined : { rejectUnauthorized: false },
});
try {
  const host = url.match(/@([^/:]+)/)?.[1] ?? '?';
  const tablas = await pool.query(
    `select count(*)::int as n from information_schema.tables where table_schema='public' and table_type='BASE TABLE'`,
  );
  const refs = await pool.query(
    `select to_regclass('public.usuarios') as usuarios, to_regclass('public.referencias_anclaje') as anclaje`,
  );
  const users = await pool.query(`select count(*)::int as n from usuarios`).catch(() => ({ rows: [{ n: null }] }));
  console.log(JSON.stringify({ host, tablas: tablas.rows[0].n, usuariosTabla: refs.rows[0].usuarios, anclajeTabla: refs.rows[0].anclaje, usuariosCount: users.rows[0].n }, null, 2));
} catch (error) {
  console.log('FAIL', error.code ?? '', error.message);
  const ref = url.match(/postgres\.([^:]+):/)?.[1];
  if (ref) {
    try {
      const direct = url.replace(/@[^/]+\//, `@db.${ref}.supabase.co:5432/`);
      const alt = new pg.Pool({ connectionString: direct, ssl: { rejectUnauthorized: false } });
      await alt.query('select 1 as ok');
      console.log('DIRECT_OK', `db.${ref}.supabase.co`);
      await alt.end();
    } catch (directError) {
      console.log('DIRECT_FAIL', directError.code ?? '', directError.message);
    }
  }
  process.exit(1);
} finally {
  await pool.end();
}