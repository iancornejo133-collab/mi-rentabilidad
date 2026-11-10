"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney, parseArNumber } from "@/lib/format";
import { addExpense, deleteExpense } from "./actions";

const SUGGESTIONS = ["Alquiler", "Sueldos", "Servicios", "Internet", "Publicidad", "Contador", "Software"];

export function ExpensesClient({ expenses }: { expenses: { id: string; name: string; monthlyAmount: number }[] }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const value = parseArNumber(amount);
    if (Number.isNaN(value)) return setError("El monto no es un número válido.");
    startTransition(async () => {
      const res = await addExpense({ name, monthlyAmount: value });
      if (!res.ok) return setError(res.error);
      setName("");
      setAmount("");
    });
  }

  return (
    <div className="space-y-6">
      {expenses.length > 0 ? (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {expenses.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 p-4">
              <span className="font-medium">{e.name}</span>
              <span className="flex items-center gap-2">
                <span className="tabular font-semibold">{formatMoney(e.monthlyAmount)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Eliminar ${e.name}`}
                  disabled={pending}
                  onClick={() => startTransition(async () => void (await deleteExpense(e.id)))}
                >
                  <Trash2 aria-hidden className="h-4 w-4 text-red-600" />
                </Button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-brand-50 p-4 text-sm text-brand-900">Todavía no cargaste gastos. Agregá el primero acá abajo.</p>
      )}

      <form onSubmit={onAdd} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_12rem_auto]">
          <Input aria-label="Nombre del gasto" list="expense-suggestions" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Alquiler" maxLength={80} required />
          <datalist id="expense-suggestions">
            {SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <Input aria-label="Monto por mes" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="$ por mes" required />
          <Button type="submit" disabled={pending}>
            Agregar gasto
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
