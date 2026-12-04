import { Contract, JsonRpcProvider, Wallet, type ContractRunner } from 'ethers';
import { AnclajeEmitido, AnclajeIntegridadPort } from '../../../application/ports/output/OutputPorts';
import { ValidationError } from '../../../domain/errors/DomainError';

export const RED_POLYGON_AMOY = 'polygon-amoy';

const ABI = [
  'function anclarHash(bytes32 hashContenido, string identificadorEslabon)',
  'event IntegridadAnclada(bytes32 indexed hashContenido, string identificadorEslabon, uint256 fecha)',
] as const;

export interface ConfigPolygonAnclaje {
  rpcUrl: string;
  privateKey: string;
  contractAddress: string;
}

export function leerConfigPolygonAnclaje(env: NodeJS.ProcessEnv = process.env): ConfigPolygonAnclaje | null {
  const rpcUrl = env.POLYGON_RPC_URL?.trim();
  const privateKey = env.POLYGON_PRIVATE_KEY?.trim();
  const contractAddress = env.POLYGON_CONTRACT_ADDRESS?.trim();
  if (!rpcUrl || !privateKey || !contractAddress) {
    return null;
  }
  return { rpcUrl, privateKey, contractAddress };
}

export class PolygonAnclajeAdapter implements AnclajeIntegridadPort {
  private readonly contrato: Contract;

  constructor(runner: ContractRunner, contractAddress: string) {
    this.contrato = new Contract(contractAddress, ABI, runner);
  }

  static desdeEntorno(env: NodeJS.ProcessEnv = process.env): PolygonAnclajeAdapter {
    const config = leerConfigPolygonAnclaje(env);
    if (!config) {
      throw new ValidationError(
        'Polygon requiere POLYGON_RPC_URL, POLYGON_PRIVATE_KEY y POLYGON_CONTRACT_ADDRESS en el entorno.',
      );
    }
    const provider = new JsonRpcProvider(config.rpcUrl);
    const wallet = new Wallet(config.privateKey, provider);
    return new PolygonAnclajeAdapter(wallet, config.contractAddress);
  }

  async anclar(hash: string): Promise<AnclajeEmitido> {
    return this.anclarConEslabon(hash, hash);
  }

  async anclarConEslabon(hash: string, identificadorEslabon: string): Promise<AnclajeEmitido> {
    if (!/^[0-9a-f]{64}$/.test(hash)) {
      throw new ValidationError('El hash que se ancla debe ser SHA-256 en hexadecimal.');
    }
    const tx = await this.contrato.anclarHash(`0x${hash}`, identificadorEslabon);
    const recibo = await tx.wait();
    if (!recibo?.hash) {
      throw new ValidationError('Polygon no devolvió identificador de transacción.');
    }
    return { red: RED_POLYGON_AMOY, identificador: recibo.hash, fecha: new Date() };
  }

  async verificar(hash: string, identificadorTransaccion: string): Promise<boolean> {
    if (!/^[0-9a-f]{64}$/.test(hash)) {
      return false;
    }
    const provider = this.contrato.runner?.provider;
    if (!provider) {
      return false;
    }
    const recibo = await provider.getTransactionReceipt(identificadorTransaccion);
    if (!recibo) {
      return false;
    }
    const iface = this.contrato.interface;
    const objetivo = `0x${hash}`.toLowerCase();
    for (const log of recibo.logs) {
      try {
        const parsed = iface.parseLog({ topics: [...log.topics], data: log.data });
        if (parsed?.name === 'IntegridadAnclada') {
          const hashLog = String(parsed.args[0]).toLowerCase();
          if (hashLog === objetivo) {
            return true;
          }
        }
      } catch {
        continue;
      }
    }
    return false;
  }
}