import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { productMetrics, type CostRow, type ProductRow } from "@/lib/product-metrics";
import { ProductRowActions } from "./row-actions";

export const metadata = { title: "Mis productos" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const term = (q ?? "").trim().slice(0, 80);
  const supabase = await createClient();

  let query = supabase.from("products").select("*").order("updated_at", { ascending: false });
  if (term) query = query.ilike("name", `%${term.replace(/[%_]/g, "\\$&")}%`);
  const [{ data: products }, { data: costs }] = await Promise.all([query, supabase.from("product_costs").select("*")]);

  const rows = ((products ?? []) as ProductRow[]).map((p) => ({
    product: p,
    metrics: productMetrics(
      p,
      ((costs ?? []) as CostRow[]).filter((c) => c.product_id === p.id),
    ),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-900">Mis productos</h1>
          <p className="mt-1 text-muted">Tus productos guardados, con su precio y ganancia.</p>
        </div>
        <Button asChild size="lg">
          <Link href="/calculadora?modo=precio">
            <Plus aria-hidden className="h-5 w-5" /> Nuevo producto
          </Link>
        </Button>
      </div>

      <form role="search" className="flex max-w-md gap-2">
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <Input name="q" defaultValue={term} placeholder="Buscar por nombre" className="pl-10" aria-label="Buscar productos por nombre" />
        </div>
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </form>

      {rows.length === 0 ? (
        <Card className="border-dashed bg-brand-50">
          <CardContent className="space-y-4 p-8 text-center">
            <p className="text-brand-900">{term ? `No encontramos productos que coincidan con “${term}”.` : "Todavía no guardaste productos."}</p>
            {!term && (
              <Button asChild>
                <Link href="/calculadora?modo=precio">Calcular mi primer producto</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line bg-brand-50 text-brand-900">
              <tr>
                <th className="p-4 font-semibold">Producto</th>
                <th className="p-4 text-right font-semibold">Precio de venta</th>
                <th className="p-4 text-right font-semibold">Costo</th>
                <th className="p-4 text-right font-semibold">Ganancia</th>
                <th className="p-4 text-right font-semibold">Margen</th>
                <th className="p-4 font-semibold">Actualizado</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map(({ product, metrics }) => (
                <tr key={product.id}>
                  <td className="p-4 font-medium">{product.name}</td>
                  <td className="tabular p-4 text-right">{metrics.price ? formatMoney(metrics.price) : "—"}</td>
                  <td className="tabular p-4 text-right">{metrics.totalCost !== null ? formatMoney(metrics.totalCost) : formatMoney(metrics.fixedCost)}</td>
                  <td className={`tabular p-4 text-right font-semibold ${metrics.netProfit !== null && metrics.netProfit < 0 ? "text-red-600" : "text-brand-900"}`}>
                    {metrics.netProfit !== null ? formatMoney(metrics.netProfit) : "—"}
                  </td>
                  <td className="tabular p-4 text-right">{metrics.marginPct !== null ? formatPercent(metrics.marginPct) : "—"}</td>
                  <td className="p-4 text-muted">{formatDate(product.updated_at)}</td>
                  <td className="p-4">
                    <ProductRowActions id={product.id} name={product.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
