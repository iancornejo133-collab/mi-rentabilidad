import Link from "next/link";
import { Logo } from "@/components/logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata = { title: "Ingresar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <Logo className="mb-8" />
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Bienvenida/o a Mi Rentabilidad.</CardTitle>
          <CardDescription>Ingresá con tu email y contraseña.</CardDescription>
        </CardHeader>
        <CardContent>
          {error === "enlace" && (
            <p role="status" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Ese enlace ya se usó o venció. Si ya creaste tu contraseña, ingresá con ella. Si no, pedí un enlace nuevo desde
              “Olvidé mi contraseña”.
            </p>
          )}
          <LoginForm />
        </CardContent>
      </Card>
      <p className="mt-6 text-sm text-muted">
        ¿Todavía no tenés acceso?{" "}
        <Link href="/#comprar" className="font-semibold text-brand-500 hover:underline">
          Conocé Mi Rentabilidad
        </Link>
      </p>
    </main>
  );
}
