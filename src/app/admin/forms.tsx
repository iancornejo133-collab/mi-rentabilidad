"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { grantManualAccess, setLicenseStatus, updatePrice, type AdminResult } from "./actions";

function Feedback({ result }: { result: AdminResult | null }) {
  if (!result) return null;
  return (
    <p role="status" className={result.ok ? "text-sm text-brand-600" : "text-sm text-red-600"}>
      {result.ok ? (result.message ?? "Listo.") : result.error}
    </p>
  );
}

export function GrantForm() {
  const [email, setEmail] = useState("");
  const [source, setSource] = useState<"MANUAL" | "PROMO">("MANUAL");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await grantManualAccess({ email, source, note: note || undefined });
          setResult(res);
          if (res.ok) {
            setEmail("");
            setNote("");
          }
        });
      }}
    >
      <Field label="Email de la persona" htmlFor="grant-email">
        <Input id="grant-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Tipo de acceso" htmlFor="grant-source">
        <select id="grant-source" value={source} onChange={(e) => setSource(e.target.value as "MANUAL" | "PROMO")} className="h-12 w-full rounded-xl border border-line bg-white px-3">
          <option value="MANUAL">Manual</option>
          <option value="PROMO">Promocional</option>
        </select>
      </Field>
      <Field label="Nota (opcional)" htmlFor="grant-note">
        <Input id="grant-note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Creando…" : "Crear acceso"}
      </Button>
      <Feedback result={result} />
    </form>
  );
}

export function PriceForm({ current, currentList }: { current: number; currentList: number | null }) {
  const [value, setValue] = useState(String(current));
  const [listValue, setListValue] = useState(currentList ? String(currentList) : "");
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () =>
          setResult(await updatePrice(Number(value.replace(/\D/g, "")), Number(listValue.replace(/\D/g, "")) || null)),
        );
      }}
    >
      <Field label="Precio en pesos argentinos (sin decimales)" htmlFor="price">
        <Input id="price" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <Field label="Precio anterior tachado (opcional, dejalo vacío si no hay oferta)" htmlFor="list-price">
        <Input id="list-price" inputMode="numeric" value={listValue} onChange={(e) => setListValue(e.target.value)} />
      </Field>
      <Button type="submit" disabled={pending}>
        Guardar precio
      </Button>
      <Feedback result={result} />
    </form>
  );
}

export function LicenseButtons({ userId, status, isSelf }: { userId: string; status: "ACTIVE" | "SUSPENDED" | "REVOKED" | null; isSelf: boolean }) {
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (next: "ACTIVE" | "SUSPENDED" | "REVOKED", confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    startTransition(async () => setResult(await setLicenseStatus(userId, next)));
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {status !== "ACTIVE" && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run("ACTIVE")}>
          {status === null ? "Activar" : "Reactivar"}
        </Button>
      )}
      {status === "ACTIVE" && !isSelf && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run("SUSPENDED", "¿Suspender el acceso de este usuario?")}>
          Suspender
        </Button>
      )}
      {status !== "REVOKED" && status !== null && !isSelf && (
        <Button size="sm" variant="danger" disabled={pending} onClick={() => run("REVOKED", "¿Revocar el acceso de este usuario?")}>
          Revocar
        </Button>
      )}
      {result && !result.ok && (
        <span role="alert" className="w-full text-right text-xs text-red-600">
          {result.error}
        </span>
      )}
    </div>
  );
}
