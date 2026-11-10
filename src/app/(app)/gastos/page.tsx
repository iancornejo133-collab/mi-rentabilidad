import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/format";
import { ExpensesClient } from "./expenses-client";

export const metadata = { title: "Gastos del negocio" };

export default async function ExpensesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("business_expenses").select("id, name, monthly_amount").order("created_at");
  const expenses = (data ?? []).map((e) => ({ id: e.id as string, name: e.name as string, monthlyAmount: Number(e.monthly_amount) }));
  const total = expenses.reduce((acc, e) => acc + e.monthlyAmount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-900">Gastos del negocio</h1>
        <p className="mt-1 text-muted">Alquiler, sueldos, servicios, internet, publicidad, contador, software… Lo que pagás por mes aunque no vendas.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Total por mes: {formatMoney(total)}</CardTitle>
          <CardDescription>En la calculadora podés repartir este total entre las unidades que vendés por mes.</CardDescription>
        </CardHeader>
        <CardContent>
          <ExpensesClient expenses={expenses} />
        </CardContent>
      </Card>
    </div>
  );
}
