import { CalcError, calculateProfit, sumCostLines } from "@/lib/calc";

export interface ProductRow {
  id: string;
  name: string;
  purchase_cost: number | string;
  overhead_per_unit: number | string;
  desired_margin_pct: number | string;
  current_price: number | string | null;
  notes: string | null;
  updated_at: string;
}

export interface CostRow {
  id: string;
  product_id: string;
  name: string;
  kind: "fixed" | "percent";
  amount: number | string;
}

export interface ProductMetrics {
  /** Costos fijos por unidad: compra + gastos generales + costos fijos extra */
  fixedCost: number;
  /** Suma de costos porcentuales sobre la venta */
  variablePct: number;
  price: number | null;
  /** Costo total por unidad al precio actual (fijos + porcentajes) */
  totalCost: number | null;
  netProfit: number | null;
  marginPct: number | null;
}

/** Calcula las métricas de un producto guardado. Devuelve nulls si todavía no tiene precio o los datos no cierran. */
export function productMetrics(product: ProductRow, costs: CostRow[]): ProductMetrics {
  const lines = costs.map((c) => ({ kind: c.kind, amount: Number(c.amount) }));
  const { fixedTotal, percentTotal } = sumCostLines(lines);
  const fixedCost = Math.round((Number(product.purchase_cost) + Number(product.overhead_per_unit) + fixedTotal) * 100) / 100;
  const price = product.current_price === null ? null : Number(product.current_price);

  if (price === null || price <= 0) {
    return { fixedCost, variablePct: percentTotal, price, totalCost: null, netProfit: null, marginPct: null };
  }
  try {
    const result = calculateProfit({ price, fixedCostPerUnit: fixedCost, variablePct: percentTotal });
    return {
      fixedCost,
      variablePct: percentTotal,
      price,
      totalCost: result.totalCosts,
      netProfit: result.netProfit,
      marginPct: result.marginPct,
    };
  } catch (e) {
    if (e instanceof CalcError) {
      return { fixedCost, variablePct: percentTotal, price, totalCost: null, netProfit: null, marginPct: null };
    }
    throw e;
  }
}
