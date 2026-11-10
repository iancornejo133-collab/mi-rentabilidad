import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";

export const metadata = { title: "Acceso no habilitado" };

export default async function NoLicensePage() {
  const session = await requireUser();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <Logo className="mb-8" />
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Tu acceso no está activo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted">
          <p>
            La cuenta <strong className="text-ink">{session.email}</strong> no tiene una licencia activa. Puede ser que el pago todavía se
            esté confirmando, o que el acceso haya sido suspendido.
          </p>
          <p>Si ya pagaste, esperá unos minutos y volvé a intentar. Si el problema sigue, escribinos.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="outline" className="flex-1">
              <Link href="/dashboard">Reintentar</Link>
            </Button>
            <LogoutButton />
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
