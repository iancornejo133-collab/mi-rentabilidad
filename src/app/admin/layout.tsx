import Link from "next/link";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { requireAdmin } from "@/lib/auth";

const links = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/usuarios", label: "Administración de usuarios" },
  { href: "/admin/compras", label: "Compras y auditoría" },
  { href: "/dashboard", label: "Ir a la calculadora" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // verificación de rol en servidor: un USER nunca llega a renderizar nada de acá

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Logo href="/admin" />
          <LogoutButton compact />
        </div>
        <nav aria-label="Administración" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 pb-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium hover:bg-brand-50">
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </div>
  );
}
