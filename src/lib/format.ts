/** Configuración regional: español de Argentina, ARS, DD/MM/AAAA, America/Argentina/Buenos_Aires. */

export const LOCALE = "es-AR";
export const DEFAULT_CURRENCY = "ARS";
export const TIME_ZONE = "America/Argentina/Buenos_Aires";

export function formatMoney(value: number, currency: string = DEFAULT_CURRENCY): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value)} %`;
}

export function formatNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: maxDecimals }).format(value);
}

/** DD/MM/AAAA en zona horaria argentina. */
export function formatDate(input: string | Date | null | undefined): string {
  if (!input) return "—";
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
}

/**
 * Interpreta un número escrito a la argentina: "1.234,56" -> 1234.56.
 * Devuelve NaN si el texto no es un número. Vacío -> 0.
 */
export function parseArNumber(text: string | number | null | undefined): number {
  if (typeof text === "number") return text;
  if (text === null || text === undefined) return 0;
  const raw = text.trim().replace(/\s/g, "").replace(/^\$/, "");
  if (raw === "") return 0;
  let normalized: string;
  if (raw.includes(",")) {
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    normalized = raw.replace(/\./g, "");
  } else {
    normalized = raw;
  }
  if (!/^-?\d*\.?\d+$/.test(normalized)) return Number.NaN;
  return Number(normalized);
}
