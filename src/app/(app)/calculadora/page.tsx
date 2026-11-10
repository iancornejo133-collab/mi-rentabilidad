import { createClient } from "@/lib/supabase/server";
import { requireLicensedUser } from "@/lib/auth";
import type { CostRow, ProductRow } from "@/lib/product-metrics";
import { CalculatorClient, type CalculatorInitial, type Mode } from "./calculator-client";

export const metadata = { title: "Calculadora" };

const MODES: Record<string, Mode> = { precio: "price", ganancia: "profit", ventas: "sales" };

export default async function CalculatorPage({ searchParams }: { searchParams: Promise<{ modo?: string; producto?: string }> }) {
  const session = await requireLicensedUser();
  const params = await searchParams;
  const supabase = await createClient();

  const { data: expenses } = await supabase.from("business_expenses").select("monthly_amount");
  const monthlyExpensesTotal = (expenses ?? []).reduce((acc, e) => acc + Number(e.monthly_amount), 0);

  let initial: CalculatorInitial | null = null;
  if (params.producto) {
    const { data: product } = await supabase
      .from("products")
      .select("*")
      .eq("id", params.producto)
      .eq("user_id", session.userId)
      .maybeSingle();
    if (product) {
      const { data: costs } = await supabase.from("product_costs").select("*").eq("product_id", product.id).order("created_at");
      const p = product as ProductRow;
      initial = {
        id: p.id,
        name: p.name,
        purchaseCost: Number(p.purchase_cost),
        overheadPerUnit: Number(p.overhead_per_unit),
        desiredMarginPct: Number(p.desired_margin_pct),
        currentPrice: p.current_price === null ? null : Number(p.current_price),
        costs: ((costs ?? []) as CostRow[]).map((c) => ({ name: c.name, kind: c.kind, amount: Number(c.amount) })),
      };
    }
  }

  const mode: Mode = (params.modo && MODES[params.modo]) || (initial?.currentPrice ? "profit" : "price");

  return <CalculatorClient initial={initial} initialMode={mode} monthlyExpensesTotal={monthlyExpensesTotal} />;
}
