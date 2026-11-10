"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function BuyForm({ priceLabel }: { priceLabel: string }) {
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, acceptTerms: accepted }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "No pudimos iniciar el pago.");
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos iniciar el pago.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="buy-email" className="text-sm font-medium">
          Tu email (acá te llega el acceso)
        </label>
        <Input
          id="buy-email"
          type="email"
          autoComplete="email"
          required
          placeholder="vos@ejemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <label className="flex items-start gap-3 text-sm text-muted">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 accent-brand-500"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
        />
        <span>
          Acepto las{" "}
          <Link href="/terminos" className="underline" target="_blank">
            condiciones de uso
          </Link>{" "}
          y la{" "}
          <Link href="/privacidad" className="underline" target="_blank">
            política de privacidad
          </Link>
          .
        </span>
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={loading || !accepted || !email}>
        {loading ? "Redirigiendo a Mercado Pago…" : `Comprar Mi Rentabilidad · ${priceLabel}`}
      </Button>
      <p className="text-center text-xs text-muted">Pago único. Sin suscripción mensual. Pagás con Mercado Pago.</p>
    </form>
  );
}
