"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteProduct, duplicateProduct } from "./actions";

export function ProductRowActions({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: (id: string) => ReturnType<typeof deleteProduct>) {
    setError(null);
    startTransition(async () => {
      const res = await action(id);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button asChild variant="ghost" size="sm" aria-label={`Editar ${name}`}>
        <Link href={`/calculadora?producto=${id}`}>
          <Pencil aria-hidden className="h-4 w-4" />
        </Link>
      </Button>
      <Button variant="ghost" size="sm" aria-label={`Duplicar ${name}`} disabled={pending} onClick={() => run(duplicateProduct)}>
        <Copy aria-hidden className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Eliminar ${name}`}
        disabled={pending}
        onClick={() => {
          if (window.confirm(`¿Eliminar “${name}”? Esta acción no se puede deshacer.`)) run(deleteProduct);
        }}
      >
        <Trash2 aria-hidden className="h-4 w-4 text-red-600" />
      </Button>
      {error && (
        <span role="alert" className="text-xs text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}
