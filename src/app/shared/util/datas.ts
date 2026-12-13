// Funções de data que NÃO usam new Date('AAAA-MM-DD') (que o JavaScript lê como UTC
// e, no Brasil, pode virar o dia anterior). A data local é montada com ano, mês e dia.

/** "2026-12-14" (ou "2026-12-14 10:30:00") -> Date local à meia-noite. */
export function dataLocal(iso: string): Date {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

/** Hoje à meia-noite, no fuso do navegador. */
export function hojeLocal(): Date {
  const agora = new Date();
  return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
}

/** Hoje como "AAAA-MM-DD" (para comparar com as datas da API e para o atributo max/min). */
export function hojeIso(): string {
  const hoje = hojeLocal();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${hoje.getFullYear()}-${mes}-${dia}`;
}

/** Quantos dias faltam até a data (negativo se já passou). */
export function diasAte(iso: string): number {
  const MS_POR_DIA = 24 * 60 * 60 * 1000;
  return Math.round((dataLocal(iso).getTime() - hojeLocal().getTime()) / MS_POR_DIA);
}
