export function contenidoCanonico(evento: {
  loteId: string;
  etapa: string;
  fecha: string;
  descripcion: string;
  variables: { metodoBeneficio: string; humedadPorcentaje: number } | null;
}): string {
  const lineas = [
    `lote=${evento.loteId}`,
    `etapa=${evento.etapa}`,
    `fecha=${evento.fecha}`,
    `descripcion=${JSON.stringify(evento.descripcion)}`,
  ];
  if (evento.variables) {
    lineas.push(`metodo=${evento.variables.metodoBeneficio}`);
    lineas.push(`humedad=${evento.variables.humedadPorcentaje.toFixed(2)}`);
  }
  return lineas.join('\n');
}
