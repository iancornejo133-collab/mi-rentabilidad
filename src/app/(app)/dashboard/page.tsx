import Link from "next/link";
import { Calculator, Coins, LineChart, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, formatPercent } from "@/lib/format";
import { productMetrics, type CostRow, type ProductRow } from "@/lib/product-metrics";

export const metadata = { title: "Inicio" };

const actions = [
  { href: "/calculadora?modo=precio", icon: Calculator, title: "Calcular precio de un producto", text: "¿Cuánto deberías cobrar?" },
  { href: "/calculadora?modo=ganancia", icon: Coins, title: "Saber cuánto estoy ganando", text: "Esto es lo que te queda." },
  { href: "/calculadora?modo=ventas", icon: LineChart, title: "Simular mis ventas", text: "Tu ganancia por mes y por año." },
  { href: "/productos", icon: Package, title: "Mis productos", text: "Tus productos guardados." },
];

export default async function DashboardPage() {
  const supabase = await createClient();
  const [{ data: products }, { data: costs }] = await Promise.all([
    supabase.from("products").select("*"),
    supabase.from("product_costs").select("*"),
  ]);

  const rows = (products ?? []) as ProductRow[];
  const costRows = (costs ?? []) as CostRow[];
  const metrics = rows.map((p) =>
    productMetrics(
      p,
      costRows.filter((c) => c.product_id === p.id),
    ),
  );
  const priced = metrics.filter((m) => m.price !== null && m.price > 0);
  const withProfit = metrics.filter((m) => m.netProfit !== null && m.marginPct !== null);
  const avg = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

  const avgPrice = avg(priced.map((m) => m.price as number));
  const avgMargin = avg(withProfit.map((m) => m.marginPct as number));
  const avgProfit = avg(withProfit.map((m) => m.netProfit as number));

  const stats = [
    { label: "Tu ganancia por cada venta (promedio)", value: avgProfit === null ? "—" : formatMoney(avgProfit) },
    { label: "Productos guardados", value: String(rows.length) },
    { label: "Precio de venta promedio", value: avgPrice === null ? "—" : formatMoney(avgPrice) },
    { label: "Margen promedio", value: avgMargin === null ? "—" : formatPercent(avgMargin) },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-900 sm:text-4xl">Tu negocio, tus números.</h1>
        <p className="mt-2 text-muted">Elegí qué querés hacer hoy.</p>
      </div>

      <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <p className="text-sm text-muted">{s.label}</p>
              <p className="tabular mt-2 text-2xl font-bold text-brand-900">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {rows.length === 0 && (
        <Card className="border-dashed bg-brand-50">
          <CardContent className="p-6 text-brand-900">
            Todavía no guardaste ningún producto. Empezá calculando el precio de uno: tarda un minuto y queda guardado para después.
          </CardContent>
        </Card>
      )}

      <section aria-label="Accesos rápidos" className="grid gap-4 sm:grid-cols-2">
        {actions.map(({ href, icon: Icon, title, text }) => (
          <Link key={href} href={href} className="group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
            <Card className="h-full transition-colors group-hover:border-brand-500">
              <CardHeader className="flex-row items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                  <Icon aria-hidden className="h-7 w-7" />
                </span>
                <div>
                  <CardTitle className="text-lg">{title}</CardTitle>
                  <CardDescription>{text}</CardDescription>
                </div>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </section>
    </div>
  );
}
