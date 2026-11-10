"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";

export default function RecoverPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    // Siempre se muestra el mismo mensaje: no se revela si el email existe o no.
    await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/auth/confirm?next=/actualizar-clave`,
    });
    setSent(true);
    setLoading(false);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <Logo className="mb-8" />
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Recuperar acceso</CardTitle>
          <CardDescription>Te enviamos un enlace para crear una contraseña nueva.</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <p className="rounded-lg bg-brand-50 p-4 text-sm text-brand-900">
              Si ese email tiene una cuenta, en unos minutos te llega un enlace para elegir una contraseña nueva. Revisá también spam.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              <Field label="Tu email" htmlFor="email">
                <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Button type="submit" size="lg" disabled={loading || !email}>
                {loading ? "Enviando…" : "Enviarme el enlace"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
      <Link href="/login" className="mt-6 text-sm font-medium text-brand-500 hover:underline">
        Volver a ingresar
      </Link>
    </main>
  );
}
