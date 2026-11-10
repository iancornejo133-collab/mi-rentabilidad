import Link from "next/link";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { requireLicensedUser } from "@/lib/auth";

const links = [
  { href: "/dashboard", label: "Inicio" },
  { href: "/calculadora", label: "Calculadora" },
  { href: "/productos", label: "Mis productos" },
  { href: "/descuentos", label: "Descuentos" },
  { href: "/gastos", label: "Gastos del negocio" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Verificación en el servidor: sesión válida + licencia activa
  const session = await requireLicensedUser();

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-1">
            {session.role === "ADMIN" && (
              <Link href="/admin" className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-500 hover:bg-brand-50">
                Administración
              </Link>
            )}
            <LogoutButton compact />
          </div>
        </div>
        <nav aria-label="Principal" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 pb-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-brand-50"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </div>
  );
}
