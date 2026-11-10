import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata = { title: "Compras y auditoría" };
export const dynamic = "force-dynamic";

export default async function PurchasesPage() {
  const admin = createAdminClient();
  const [{ data: purchases }, { data: orders }, { data: logs }] = await Promise.all([
    admin.from("purchases").select("id, buyer_email, mp_payment_id, amount, status, created_at").order("created_at", { ascending: false }).limit(100),
    admin.from("payment_orders").select("id, buyer_email, amount, status, created_at").neq("status", "APPROVED").order("created_at", { ascending: false }).limit(50),
    admin.from("audit_logs").select("id, action, target_email, details, created_at").order("created_at", { ascending: false }).limit(100),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-extrabold text-brand-900">Compras y auditoría</h1>

      <Card className="overflow-x-auto">
        <CardHeader>
          <CardTitle>Historial de compras</CardTitle>
        </CardHeader>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-y border-line bg-brand-50">
            <tr>
              <th className="p-4 font-semibold">Fecha</th>
              <th className="p-4 font-semibold">Email</th>
              <th className="p-4 font-semibold">ID de pago MP</th>
              <th className="p-4 text-right font-semibold">Monto</th>
              <th className="p-4 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(purchases ?? []).length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-muted">Todavía no hay compras.</td>
              </tr>
            )}
            {(purchases ?? []).map((p) => (
              <tr key={p.id}>
                <td className="p-4">{formatDate(p.created_at)}</td>
                <td className="p-4">{p.buyer_email}</td>
                <td className="p-4 font-mono text-xs">{p.mp_payment_id}</td>
                <td className="tabular p-4 text-right">{formatMoney(Number(p.amount))}</td>
                <td className="p-4">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto">
        <CardHeader>
          <CardTitle>Órdenes sin pago aprobado</CardTitle>
        </CardHeader>
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-y border-line bg-brand-50">
            <tr>
              <th className="p-4 font-semibold">Fecha</th>
              <th className="p-4 font-semibold">Email</th>
              <th className="p-4 text-right font-semibold">Monto</th>
              <th className="p-4 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(orders ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-muted">No hay órdenes pendientes ni rechazadas.</td>
              </tr>
            )}
            {(orders ?? []).map((o) => (
              <tr key={o.id}>
                <td className="p-4">{formatDate(o.created_at)}</td>
                <td className="p-4">{o.buyer_email}</td>
                <td className="tabular p-4 text-right">{formatMoney(Number(o.amount))}</td>
                <td className="p-4">{o.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto">
        <CardHeader>
          <CardTitle>Historial de modificaciones (auditoría)</CardTitle>
        </CardHeader>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-y border-line bg-brand-50">
            <tr>
              <th className="p-4 font-semibold">Fecha</th>
              <th className="p-4 font-semibold">Acción</th>
              <th className="p-4 font-semibold">Usuario afectado</th>
              <th className="p-4 font-semibold">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(logs ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-muted">Todavía no hay registros.</td>
              </tr>
            )}
            {(logs ?? []).map((l) => (
              <tr key={l.id}>
                <td className="p-4">{formatDate(l.created_at)}</td>
                <td className="p-4 font-mono text-xs">{l.action}</td>
                <td className="p-4">{l.target_email ?? "—"}</td>
                <td className="p-4 font-mono text-xs text-muted">{JSON.stringify(l.details)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
