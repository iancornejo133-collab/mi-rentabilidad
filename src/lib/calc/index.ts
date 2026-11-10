/**
 * Lógica financiera de Mi Rentabilidad. Funciones puras, sin dependencias.
 * Los porcentajes se expresan como números "humanos": 15 = 15 %.
 */

export class CalcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CalcError";
  }
}

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

function assertFinite(value: number, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new CalcError(`${label} no es un número válido.`);
  }
}

function assertNonNegative(value: number, label: string): void {
  assertFinite(value, label);
  if (value < 0) throw new CalcError(`${label} no puede ser negativo.`);
}

function assertPercent(value: number, label: string): void {
  assertNonNegative(value, label);
  if (value >= 100) throw new CalcError(`${label} tiene que ser menor a 100 %.`);
}

/* ------------------------------------------------------------------ */
/* Modo A: precio recomendado                                          */
/* ------------------------------------------------------------------ */

export interface PriceInput {
  /** Suma de costos fijos por unidad (producto, flete, packaging, gastos generales prorrateados…) */
  fixedCostPerUnit: number;
  /** Suma de costos porcentuales sobre la venta (comisiones, impuestos, publicidad…) */
  variablePct: number;
  /** Margen deseado sobre la venta */
  desiredMarginPct: number;
}

export interface PriceResult {
  price: number;
  fixedCostPerUnit: number;
  variableCosts: number;
  totalCosts: number;
  netProfit: number;
  marginPct: number;
  /** Recargo sobre el costo fijo (markup) */
  markupPct: number;
}

/** Precio = costos fijos / (1 - % variables - margen deseado) */
export function calculatePrice(input: PriceInput): PriceResult {
  const { fixedCostPerUnit, variablePct, desiredMarginPct } = input;
  assertFinite(fixedCostPerUnit, "El costo");
  if (fixedCostPerUnit <= 0) throw new CalcError("El costo tiene que ser mayor a cero.");
  assertNonNegative(variablePct, "Los porcentajes de comisiones e impuestos");
  assertNonNegative(desiredMarginPct, "El margen deseado");

  const denominator = 1 - variablePct / 100 - desiredMarginPct / 100;
  if (denominator <= 0.000001) {
    const sum = round2(variablePct + desiredMarginPct);
    throw new CalcError(
      `Los porcentajes de comisiones e impuestos (${round2(variablePct)} %) más el margen que querés (${round2(
        desiredMarginPct,
      )} %) suman ${sum} %. Tiene que dar menos de 100 %, si no ningún precio alcanza. Bajá el margen o los porcentajes.`,
    );
  }

  const price = fixedCostPerUnit / denominator;
  if (!Number.isFinite(price)) throw new CalcError("No se pudo calcular el precio con esos datos.");
  const variableCosts = price * (variablePct / 100);
  const totalCosts = fixedCostPerUnit + variableCosts;
  const netProfit = price - totalCosts;

  return {
    price: round2(price),
    fixedCostPerUnit: round2(fixedCostPerUnit),
    variableCosts: round2(variableCosts),
    totalCosts: round2(totalCosts),
    netProfit: round2(netProfit),
    marginPct: round2((netProfit / price) * 100),
    markupPct: round2((price / fixedCostPerUnit - 1) * 100),
  };
}

/* ------------------------------------------------------------------ */
/* Modo B: cuánto gano                                                 */
/* ------------------------------------------------------------------ */

export interface ProfitInput {
  price: number;
  fixedCostPerUnit: number;
  variablePct: number;
}

export interface ProfitResult {
  price: number;
  variableCosts: number;
  totalCosts: number;
  /** Venta menos costos fijos (antes de comisiones/impuestos) */
  grossProfit: number;
  netProfit: number;
  marginPct: number;
  /** Ganancia neta sobre el costo total */
  returnOnCostPct: number;
  markupPct: number;
  /** Precio mínimo para no perder: cubre costos fijos + porcentajes */
  breakEvenPrice: number;
}

export function calculateProfit(input: ProfitInput): ProfitResult {
  const { price, fixedCostPerUnit, variablePct } = input;
  assertFinite(price, "El precio de venta");
  if (price <= 0) throw new CalcError("El precio de venta tiene que ser mayor a cero.");
  assertNonNegative(fixedCostPerUnit, "El costo");
  assertPercent(variablePct, "La suma de comisiones e impuestos");

  const variableCosts = price * (variablePct / 100);
  const totalCosts = fixedCostPerUnit + variableCosts;
  const netProfit = price - totalCosts;
  const breakEvenPrice = fixedCostPerUnit / (1 - variablePct / 100);

  return {
    price: round2(price),
    variableCosts: round2(variableCosts),
    totalCosts: round2(totalCosts),
    grossProfit: round2(price - fixedCostPerUnit),
    netProfit: round2(netProfit),
    marginPct: round2((netProfit / price) * 100),
    returnOnCostPct: totalCosts > 0 ? round2((netProfit / totalCosts) * 100) : 0,
    markupPct: fixedCostPerUnit > 0 ? round2((price / fixedCostPerUnit - 1) * 100) : 0,
    breakEvenPrice: round2(breakEvenPrice),
  };
}

/* ------------------------------------------------------------------ */
/* Modo C: simulador de ventas                                         */
/* ------------------------------------------------------------------ */

export interface SalesInput {
  price: number;
  profitPerUnit: number;
  unitsPerDay: number;
  daysPerMonth: number;
  /** Meta opcional de ganancia mensual */
  monthlyGoal?: number;
}

export interface SalesResult {
  unitsPerMonth: number;
  revenueMonthly: number;
  costsMonthly: number;
  profitMonthly: number;
  profitAnnual: number;
  revenueAnnual: number;
  /** Unidades por mes necesarias para llegar a la meta (null si no hay meta o no se gana por unidad) */
  unitsForGoal: number | null;
  unitsPerDayForGoal: number | null;
}

export function simulateSales(input: SalesInput): SalesResult {
  const { price, profitPerUnit, unitsPerDay, daysPerMonth, monthlyGoal } = input;
  assertNonNegative(price, "El precio de venta");
  assertFinite(profitPerUnit, "La ganancia por unidad");
  assertNonNegative(unitsPerDay, "Las unidades por día");
  assertNonNegative(daysPerMonth, "Los días de venta");
  if (daysPerMonth > 31) throw new CalcError("Un mes no tiene más de 31 días de venta.");
  if (profitPerUnit > price) throw new CalcError("La ganancia por unidad no puede ser mayor al precio de venta.");

  const unitsPerMonth = unitsPerDay * daysPerMonth;
  const revenueMonthly = price * unitsPerMonth;
  const profitMonthly = profitPerUnit * unitsPerMonth;

  let unitsForGoal: number | null = null;
  let unitsPerDayForGoal: number | null = null;
  if (monthlyGoal !== undefined && monthlyGoal > 0 && profitPerUnit > 0) {
    unitsForGoal = Math.ceil(monthlyGoal / profitPerUnit);
    unitsPerDayForGoal = daysPerMonth > 0 ? Math.ceil((unitsForGoal / daysPerMonth) * 10) / 10 : null;
  }

  return {
    unitsPerMonth: round2(unitsPerMonth),
    revenueMonthly: round2(revenueMonthly),
    costsMonthly: round2(revenueMonthly - profitMonthly),
    profitMonthly: round2(profitMonthly),
    profitAnnual: round2(profitMonthly * 12),
    revenueAnnual: round2(revenueMonthly * 12),
    unitsForGoal,
    unitsPerDayForGoal,
  };
}

/* ------------------------------------------------------------------ */
/* Simulador de descuentos                                             */
/* ------------------------------------------------------------------ */

export type DiscountWarning = "ok" | "low" | "loss";

export interface DiscountInput {
  originalPrice: number;
  discountPct: number;
  fixedCostPerUnit: number;
  variablePct: number;
}

export interface DiscountResult {
  finalPrice: number;
  netProfit: number;
  marginPct: number;
  /** Descuento máximo (en %) sin perder dinero */
  maxDiscountPct: number;
  breakEvenPrice: number;
  /** ok: margen >= 10 %, low: margen positivo pero < 10 %, loss: perdés plata */
  warning: DiscountWarning;
}

export const LOW_MARGIN_THRESHOLD_PCT = 10;

export function simulateDiscount(input: DiscountInput): DiscountResult {
  const { originalPrice, discountPct, fixedCostPerUnit, variablePct } = input;
  assertFinite(originalPrice, "El precio original");
  if (originalPrice <= 0) throw new CalcError("El precio original tiene que ser mayor a cero.");
  assertNonNegative(discountPct, "El descuento");
  if (discountPct >= 100) throw new CalcError("El descuento tiene que ser menor a 100 %.");
  assertNonNegative(fixedCostPerUnit, "El costo");
  assertPercent(variablePct, "La suma de comisiones e impuestos");

  const finalPrice = originalPrice * (1 - discountPct / 100);
  const variableCosts = finalPrice * (variablePct / 100);
  const netProfit = finalPrice - fixedCostPerUnit - variableCosts;
  const marginPct = (netProfit / finalPrice) * 100;
  const breakEvenPrice = fixedCostPerUnit / (1 - variablePct / 100);
  const maxDiscountPct = Math.max(0, (1 - breakEvenPrice / originalPrice) * 100);

  let warning: DiscountWarning = "ok";
  if (netProfit < 0) warning = "loss";
  else if (marginPct < LOW_MARGIN_THRESHOLD_PCT) warning = "low";

  return {
    finalPrice: round2(finalPrice),
    netProfit: round2(netProfit),
    marginPct: round2(marginPct),
    // se trunca hacia abajo para que ofrecer ese descuento nunca dé pérdida por redondeo
    maxDiscountPct: Math.floor(maxDiscountPct * 100) / 100,
    breakEvenPrice: round2(breakEvenPrice),
    warning,
  };
}

/* ------------------------------------------------------------------ */
/* Costos generales del negocio                                        */
/* ------------------------------------------------------------------ */

/** Reparte los gastos mensuales entre las unidades que se venden por mes. */
export function allocateOverheadPerUnit(monthlyExpenses: number, unitsPerMonth: number): number {
  assertNonNegative(monthlyExpenses, "Los gastos mensuales");
  assertNonNegative(unitsPerMonth, "Las unidades por mes");
  if (unitsPerMonth === 0) throw new CalcError("Indicá cuántas unidades vendés por mes para repartir los gastos.");
  return round2(monthlyExpenses / unitsPerMonth);
}

export interface CostLine {
  kind: "fixed" | "percent";
  amount: number;
}

/** Suma las líneas de costo de un producto en fijos por unidad y porcentaje total. */
export function sumCostLines(lines: CostLine[]): { fixedTotal: number; percentTotal: number } {
  let fixedTotal = 0;
  let percentTotal = 0;
  for (const line of lines) {
    assertNonNegative(line.amount, "Un costo");
    if (line.kind === "fixed") fixedTotal += line.amount;
    else percentTotal += line.amount;
  }
  return { fixedTotal: round2(fixedTotal), percentTotal: round2(percentTotal) };
}
