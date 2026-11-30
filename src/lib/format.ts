// ============================================================================
// SIGFAF v1.0 — Módulo Único de Formatos Locales Argentinos
// Moneda: $ 12.345,50 (centavos enteros) · Fechas: dd/mm/aaaa · TZ: Buenos Aires
// ============================================================================

export const TZ_ARGENTINA = "America/Argentina/Buenos_Aires";

export const MESES_AR = [
  "",
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre"
] as const;

/**
 * Formatea un entero en centavos a pesos argentinos: 1250050 -> "$ 12.500,50"
 */
export function formatARS(centavos: number, showSign = false): string {
  const n = Math.trunc(Number(centavos) || 0);
  const abs = Math.abs(n) / 100;
  const formatted = abs.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  if (n < 0) return `- $ ${formatted}`;
  if (showSign && n > 0) return `+ $ ${formatted}`;
  return `$ ${formatted}`;
}

export function formatARSCompact(centavos: number): string {
  const n = Math.trunc(Number(centavos) || 0);
  const abs = Math.round(Math.abs(n) / 100);
  const formatted = abs.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
  return n < 0 ? `- $ ${formatted}` : `$ ${formatted}`;
}

/**
 * Convierte un monto en pesos decimales/texto de formulario a centavos enteros exactos.
 */
export function pesosToCentavos(valor: number | string): number {
  if (typeof valor === "number") {
    if (!Number.isFinite(valor)) return 0;
    return Math.round(valor * 100);
  }
  const str = valor.trim();
  if (!str) return 0;
  // Soporta "12.345,50" y "12345.50"
  const normalized = str.includes(",")
    ? str.replace(/\./g, "").replace(",", ".")
    : str;
  const num = Number(normalized.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

export function centavosToPesosString(centavos: number): string {
  return (Math.trunc(centavos) / 100).toFixed(2);
}

/**
 * Extrae año, mes y día calendario en zona horaria America/Argentina/Buenos_Aires.
 */
export function getArgentinaDateParts(isoOrDate?: string | Date): {
  year: number;
  month: number;
  day: number;
  isoDate: string;
  periodo: string;
} {
  const d =
    isoOrDate instanceof Date
      ? isoOrDate
      : isoOrDate
        ? new Date(isoOrDate)
        : new Date();

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ_ARGENTINA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  const parts = formatter.formatToParts(d);
  const year = Number(parts.find((p) => p.type === "year")?.value ?? "2026");
  const month = Number(parts.find((p) => p.type === "month")?.value ?? "1");
  const day = Number(parts.find((p) => p.type === "day")?.value ?? "1");

  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return {
    year,
    month,
    day,
    isoDate: `${year}-${mm}-${dd}`,
    periodo: `${year}-${mm}`
  };
}

export function getTodayISOAR(): string {
  return getArgentinaDateParts(new Date()).isoDate;
}

export function getPeriodoActualAR(): string {
  return getArgentinaDateParts(new Date()).periodo;
}

export function formatDateAR(isoOrDate: string | Date): string {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: TZ_ARGENTINA,
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(d);
}

export function formatDateTimeAR(isoOrDate: string | Date): string {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: TZ_ARGENTINA,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(d);
}

export function formatPeriodoLabel(periodo: string, includeCode = true): string {
  const [anio, mesStr] = periodo.split("-");
  const mes = Number(mesStr);
  const nombre = MESES_AR[mes] || mesStr;
  return includeCode ? `${nombre} ${anio} (${periodo})` : `${nombre} ${anio}`;
}

export function formatPeriodoCorto(periodo: string): string {
  const [anio, mesStr] = periodo.split("-");
  const mes = Number(mesStr);
  const nombre = (MESES_AR[mes] || mesStr).slice(0, 3);
  return `${nombre} ${anio.slice(-2)}`;
}

export function addMonthsToPeriodo(periodo: string, deltaMonths: number): string {
  const [y, m] = periodo.split("-").map(Number);
  const total = y * 12 + (m - 1) + deltaMonths;
  const newY = Math.floor(total / 12);
  const newM = ((total % 12) + 12) % 12 + 1;
  return `${newY}-${String(newM).padStart(2, "0")}`;
}

export function buildLastNPeriodos(endPeriodo: string, count: number): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    result.push(addMonthsToPeriodo(endPeriodo, -i));
  }
  return result;
}

export type StockSemaforo = "rojo" | "amarillo" | "verde";

export function getStockSemaforo(
  existencia: number,
  stockMinimo: number
): { estado: StockSemaforo; label: string } {
  if (existencia <= stockMinimo) {
    return { estado: "rojo", label: "Falta comprar" };
  }
  if (existencia <= stockMinimo + 1) {
    return { estado: "amarillo", label: "Queda poco" };
  }
  return { estado: "verde", label: "Hay stock" };
}
