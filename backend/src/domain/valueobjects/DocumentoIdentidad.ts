import { ValidationError } from '../errors/DomainError';

export class DocumentoIdentidad {
  private constructor(readonly valor: string) {}

  static crear(entrada: string): DocumentoIdentidad {
    const valor = entrada.trim();
    if (!/^(\d{8}|\d{11})$/.test(valor)) {
      throw new ValidationError('El documento debe ser un DNI de 8 dígitos o un RUC de 11 dígitos.');
    }
    return new DocumentoIdentidad(valor);
  }

  static reconstituir(entrada: string): DocumentoIdentidad {
    const valor = entrada.trim();
    if (valor.length < 1 || valor.length > 15) {
      throw new ValidationError('El documento guardado no es válido.');
    }
    return new DocumentoIdentidad(valor);
  }
}
