import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import { fileURLToPath } from 'url';

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlPath = path.resolve(__dirname, '../../database/seed_prueba_800_eventos.sql');
const sql = fs.readFileSync(sqlPath, 'utf8');
const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(process.env.DATABASE_URL ?? '');
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: local ? undefined : { rejectUnauthorized: false },
});

try {
  console.log('Cargando', path.basename(sqlPath), '...');
  await pool.query(sql);
  const counts = await pool.query(`
    select
      (select count(*)::int from productores) as productores,
      (select count(*)::int from parcelas) as parcelas,
      (select count(*)::int from lotes) as lotes,
      (select count(*)::int from eventos_trazabilidad) as eventos
  `);
  console.log('Listo:', counts.rows[0]);
  console.log('Anclando eventos de demostración…');
  const { spawnSync } = await import('child_process');
  const anclar = spawnSync('npx', ['tsx', 'scripts/anclar-eventos-pendientes.ts'], {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    shell: true,
  });
  if (anclar.status !== 0) {
    throw new Error('No se pudieron anclar los eventos pendientes.');
  }
} catch (error) {
  console.error('FAIL', error instanceof Error ? error.message : error);
  process.exit(1);
} finally {
  await pool.end();
}