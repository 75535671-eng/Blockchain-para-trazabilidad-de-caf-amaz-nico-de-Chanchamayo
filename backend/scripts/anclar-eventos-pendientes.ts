import path from 'path';
import dotenv from 'dotenv';
import { crearAnclajeIntegridad } from '../src/adapters/out/anclaje/crearAnclajeIntegridad';
import { PostgresEventoTrazabilidadRepository } from '../src/adapters/out/persistence/PostgresEventoRepository';
import { PostgresReferenciaAnclajeRepository } from '../src/adapters/out/persistence/PostgresReferenciaAnclajeRepository';
import { AnclarIntegridadEvento } from '../src/application/usecases/IntegridadEvento';
import { crearPoolPostgres } from '../src/infrastructure/configuration/postgres';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL es obligatorio.');
  }
  const pool = crearPoolPostgres(databaseUrl);
  const eventos = new PostgresEventoTrazabilidadRepository(pool);
  const referencias = new PostgresReferenciaAnclajeRepository(pool);
  const cadena = crearAnclajeIntegridad(pool);
  const anclar = new AnclarIntegridadEvento(cadena, referencias);

  const pendientes = await pool.query<{ id: string }>(`
    SELECT e.id
    FROM eventos_trazabilidad e
    LEFT JOIN referencias_anclaje r ON r.evento_id = e.id
    WHERE r.id IS NULL
    ORDER BY e.created_at ASC, e.id ASC
  `);

  let ok = 0;
  for (const fila of pendientes.rows) {
    const evento = await eventos.buscarPorId(fila.id);
    if (!evento) {
      console.warn('Evento no encontrado:', fila.id);
      continue;
    }
    await anclar.ejecutar(evento);
    ok += 1;
    if (ok % 100 === 0) {
      console.log(`Anclados ${ok}/${pendientes.rows.length}…`);
    }
  }

  const totales = await pool.query(`
    SELECT
      (SELECT count(*)::int FROM eventos_trazabilidad) AS eventos,
      (SELECT count(*)::int FROM referencias_anclaje) AS anclajes
  `);
  console.log(`Listo: ${ok} eventos anclados.`, totales.rows[0]);
  await pool.end();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});