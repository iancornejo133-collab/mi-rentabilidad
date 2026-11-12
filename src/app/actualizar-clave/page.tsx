"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [noSession, setNoSession] = useState(false);

  const EXPIRED_MESSAGE = "El enlace venció o ya fue usado. Pedí uno nuevo desde “Olvidé mi contraseña”.";

  // Los enlaces de mail pasan por /auth/confirm, que deja la sesión lista. Los enlaces viejos traen la sesión en el
  // fragmento (#access_token=...&refresh_token=...), que el cliente con PKCE no procesa solo: los tomamos acá.
  // Si no hay sesión por ningún lado, el enlace ya se usó o venció y se lo decimos en vez de dejar un formulario que falla.
  useEffect(() => {
    const supabase = createClient();
    const hash = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");

    if (access_token && refresh_token) {
      supabase.auth.setSession({ access_token, refresh_token }).then(({ error: sessionError }) => {
        if (sessionError) setNoSession(true);
        window.history.replaceState(null, "", window.location.pathname);
      });
      return;
    }

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) setNoSession(true);
    });
  }, []);

  useEffect(() => { const p = new URLSearchParams(window.location.hash.replace(/^#/, "")); const a = p.get("access_token"); const r = p.get("refresh_token"); if (!a || !r) { if (p.get("error_code")) setError("El enlace venció o ya fue usado. Pedí uno nuevo desde “Olvidé mi contraseña”."); return; } createClient().auth.setSession({ access_token: a, refresh_token: r }).then(({ error: e }) => { if (e) setError("El enlace venció o ya fue usado. Pedí uno nuevo desde “Olvidé mi contraseña”."); window.history.replaceState(null, "", window.location.pathname); }); }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) return setError("Usá al menos 10 caracteres.");
    if (password !== confirm) return setError("Las contraseñas no coinciden.");
    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setLoading(false);
      return setError("No pudimos guardar la contraseña. El enlace pudo haber vencido: pedí uno nuevo desde “Olvidé mi contraseña”.");
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <Logo className="mb-8" />
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Elegí tu contraseña</CardTitle>
          <CardDescription>Con esta contraseña vas a ingresar a Mi Rentabilidad.</CardDescription>
        </CardHeader>
        <CardContent>
          {noSession ? (
            <div className="flex flex-col gap-4">
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {EXPIRED_MESSAGE}
              </p>
              <Button asChild size="lg">
                <Link href="/recuperar">Pedir un enlace nuevo</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              <Field label="Contraseña nueva" htmlFor="password" hint="Mínimo 10 caracteres.">
                <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <Field label="Repetí la contraseña" htmlFor="confirm">
                <Input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </Field>
              {error && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" disabled={loading}>
                {loading ? "Guardando…" : "Guardar y entrar"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
