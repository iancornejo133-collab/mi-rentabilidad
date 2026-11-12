import { createAdminClient } from "@/lib/supabase/admin";
import { getLicensePrice, getListPrice } from "@/lib/settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/format";
import { GrantForm, PriceForm } from "./forms";

export const metadata = { title: "Administración" };
export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const admin = createAdminClient();
  const [users, active, suspended, revoked, purchases, price, listPrice] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("licenses").select("id", { count: "exact", head: true }).eq("status", "ACTIVE"),
    admin.from("licenses").select("id", { count: "exact", head: true }).eq("status", "SUSPENDED"),
    admin.from("licenses").select("id", { count: "exact", head: true }).eq("status", "REVOKED"),
    admin.from("purchases").select("amount").eq("status", "APPROVED"),
    getLicensePrice(),
    getListPrice(),
  ]);

  const revenue = (purchases.data ?? []).reduce((acc, p) => acc + Number(p.amount), 0);
  const stats = [
    { label: "Usuarios", value: String(users.count ?? 0) },
    { label: "Licencias activas", value: String(active.count ?? 0) },
    { label: "Suspendidas", value: String(suspended.count ?? 0) },
    { label: "Revocadas", value: String(revoked.count ?? 0) },
    { label: "Compras aprobadas", value: String(purchases.data?.length ?? 0) },
    { label: "Facturación por compras", value: formatMoney(revenue) },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-extrabold text-brand-900">Panel de administración</h1>

      <section aria-label="Estadísticas" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <p className="text-sm text-muted">{s.label}</p>
              <p className="tabular mt-2 text-2xl font-bold text-brand-900">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Crear acceso manual o promocional</CardTitle>
            <CardDescription>Le enviamos una invitación por email para que cree su contraseña.</CardDescription>
          </CardHeader>
          <CardContent>
            <GrantForm />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Precio de la licencia</CardTitle>
            <CardDescription>Se aplica a las compras nuevas. Actual: {formatMoney(price)}</CardDescription>
          </CardHeader>
          <CardContent>
            <PriceForm current={price} currentList={listPrice} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
