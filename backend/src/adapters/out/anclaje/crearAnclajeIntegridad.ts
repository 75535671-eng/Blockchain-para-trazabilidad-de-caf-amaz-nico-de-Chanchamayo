import { Pool } from 'pg';
import { AnclajeIntegridadPort } from '../../../application/ports/output/OutputPorts';
import { CadenaPruebaAnclaje } from './CadenaPruebaAnclaje';
import { leerConfigPolygonAnclaje, PolygonAnclajeAdapter } from './PolygonAnclajeAdapter';

export type ModoAnclajeRed = 'cadena-prueba' | 'polygon' | 'compuesto';

function leerModoAnclaje(env: NodeJS.ProcessEnv): ModoAnclajeRed {
  const valor = (env.ANCLAJE_RED ?? 'cadena-prueba').toLowerCase();
  if (valor === 'polygon' || valor === 'compuesto') {
    return valor;
  }
  return 'cadena-prueba';
}

class AnclajeCompuesto implements AnclajeIntegridadPort {
  constructor(
    private readonly cadena: CadenaPruebaAnclaje,
    private readonly polygon: PolygonAnclajeAdapter,
  ) {}

  async anclar(hash: string) {
    const local = await this.cadena.anclar(hash);
    const emitido = await this.polygon.anclarConEslabon(hash, local.identificador);
    return emitido;
  }

  async verificar(hash: string, identificador: string): Promise<boolean> {
    if (identificador.startsWith('0x')) {
      return this.polygon.verificar(hash, identificador);
    }
    return this.cadena.verificar(hash, identificador);
  }
}

export function crearAnclajeIntegridad(pool: Pool, env: NodeJS.ProcessEnv = process.env): AnclajeIntegridadPort {
  const modo = leerModoAnclaje(env);
  const cadena = CadenaPruebaAnclaje.conReferencias(pool);
  if (modo === 'cadena-prueba') {
    return cadena;
  }
  const configPolygon = leerConfigPolygonAnclaje(env);
  if (!configPolygon) {
    return cadena;
  }
  const polygon = PolygonAnclajeAdapter.desdeEntorno(env);
  if (modo === 'polygon') {
    return polygon;
  }
  return new AnclajeCompuesto(cadena, polygon);
}