import { createClient } from "@/lib/supabase/server";
import { productMetrics, type CostRow, type ProductRow } from "@/lib/product-metrics";
import { DiscountClient, type ProductOption } from "./discount-client";

export const metadata = { title: "Simulador de descuentos" };

export default async function DiscountsPage() {
  const supabase = await createClient();
  const [{ data: products }, { data: costs }] = await Promise.all([
    supabase.from("products").select("*").order("name"),
    supabase.from("product_costs").select("*"),
  ]);

  const options: ProductOption[] = ((products ?? []) as ProductRow[]).map((p) => {
    const m = productMetrics(
      p,
      ((costs ?? []) as CostRow[]).filter((c) => c.product_id === p.id),
    );
    return { id: p.id, name: p.name, price: m.price, fixedCost: m.fixedCost, variablePct: m.variablePct };
  });

  return <DiscountClient options={options} />;
}
