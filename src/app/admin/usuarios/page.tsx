import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format";
import { LicenseButtons } from "../forms";

export const metadata = { title: "Administración de usuarios" };
export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = { ACTIVE: "Activa", SUSPENDED: "Suspendida", REVOKED: "Revocada" };
const STATUS_CLASS: Record<string, string> = {
  ACTIVE: "bg-brand-50 text-brand-900",
  SUSPENDED: "bg-amber-100 text-amber-900",
  REVOKED: "bg-red-100 text-red-800",
};

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await requireAdmin();
  const { q } = await searchParams;
  const term = (q ?? "").trim().slice(0, 100);

  const admin = createAdminClient();
  let query = admin.from("profiles").select("id, email, role, created_at").order("created_at", { ascending: false }).limit(200);
  if (term) query = query.ilike("email", `%${term.replace(/[%_]/g, "\\$&")}%`);
  const { data: profiles } = await query;

  const ids = (profiles ?? []).map((p) => p.id);
  const [{ data: licenses }, { data: purchases }] = ids.length
    ? await Promise.all([
        admin.from("licenses").select("user_id, status, source").in("user_id", ids),
        admin.from("purchases").select("user_id, created_at, status").in("user_id", ids).order("created_at", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }];

  const licenseBy = new Map((licenses ?? []).map((l) => [l.user_id, l]));
  const lastPurchase = new Map<string, { created_at: string; status: string }>();
  for (const p of purchases ?? []) if (p.user_id && !lastPurchase.has(p.user_id)) lastPurchase.set(p.user_id, p);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-brand-900">Administración de usuarios</h1>

      <form role="search" className="flex max-w-md gap-2">
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <Input name="q" defaultValue={term} placeholder="Buscar por email" className="pl-10" aria-label="Buscar usuarios por email" />
        </div>
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </form>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-line bg-brand-50 text-brand-900">
            <tr>
              <th className="p-4 font-semibold">Email</th>
              <th className="p-4 font-semibold">Rol</th>
              <th className="p-4 font-semibold">Licencia</th>
              <th className="p-4 font-semibold">Origen</th>
              <th className="p-4 font-semibold">Fecha de compra</th>
              <th className="p-4 font-semibold">Alta</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(profiles ?? []).length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted">
                  {term ? "No hay usuarios que coincidan con la búsqueda." : "Todavía no hay usuarios."}
                </td>
              </tr>
            )}
            {(profiles ?? []).map((p) => {
              const license = licenseBy.get(p.id);
              const purchase = lastPurchase.get(p.id);
              return (
                <tr key={p.id}>
                  <td className="p-4 font-medium">{p.email}</td>
                  <td className="p-4">{p.role}</td>
                  <td className="p-4">
                    {license ? (
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASS[license.status]}`}>{STATUS_LABEL[license.status]}</span>
                    ) : (
                      <span className="text-muted">Sin licencia</span>
                    )}
                  </td>
                  <td className="p-4">{license?.source ?? "—"}</td>
                  <td className="p-4">{purchase ? formatDate(purchase.created_at) : "—"}</td>
                  <td className="p-4 text-muted">{formatDate(p.created_at)}</td>
                  <td className="p-4">
                    <LicenseButtons userId={p.id} status={license?.status ?? null} isSelf={p.id === session.userId} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
