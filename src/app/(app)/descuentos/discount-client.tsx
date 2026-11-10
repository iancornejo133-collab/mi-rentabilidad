"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { CalcError, simulateDiscount, LOW_MARGIN_THRESHOLD_PCT } from "@/lib/calc";
import { formatMoney, formatPercent, parseArNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ProductOption {
  id: string;
  name: string;
  price: number | null;
  fixedCost: number;
  variablePct: number;
}

const toText = (n: number) => (n === 0 ? "" : String(n).replace(".", ","));

export function DiscountClient({ options }: { options: ProductOption[] }) {
  const [productId, setProductId] = useState("");
  const [price, setPrice] = useState("");
  const [fixedCost, setFixedCost] = useState("");
  const [variablePct, setVariablePct] = useState("");
  const [discount, setDiscount] = useState("10");

  function pick(id: string) {
    setProductId(id);
    const p = options.find((o) => o.id === id);
    if (!p) return;
    setPrice(p.price ? toText(p.price) : "");
    setFixedCost(toText(p.fixedCost));
    setVariablePct(toText(p.variablePct));
  }

  const state = useMemo(() => {
    const values = [price, fixedCost, variablePct, discount].map(parseArNumber);
    if (values.some(Number.isNaN)) return { error: "Revisá los números: hay un valor que no es válido." } as const;
    try {
      return {
        result: simulateDiscount({
          originalPrice: values[0],
          fixedCostPerUnit: values[1],
          variablePct: values[2],
          discountPct: values[3],
        }),
      } as const;
    } catch (e) {
      if (e instanceof CalcError) return { error: e.message } as const;
      throw e;
    }
  }, [price, fixedCost, variablePct, discount]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-900">Simulador de descuentos</h1>
        <p className="mt-1 text-muted">Mirá cuánto te queda después de hacer un descuento, y hasta dónde podés llegar sin perder plata.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>¿Qué querés simular?</CardTitle>
            <CardDescription>Elegí un producto guardado o cargá los números a mano.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {options.length > 0 && (
              <Field label="Producto guardado (opcional)" htmlFor="product">
                <select id="product" value={productId} onChange={(e) => pick(e.target.value)} className="h-12 w-full rounded-xl border border-line bg-white px-3 text-base">
                  <option value="">— Cargar a mano —</option>
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Precio original" htmlFor="price">
                <Input id="price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0,00" />
              </Field>
              <Field label="Descuento (%)" htmlFor="discount">
                <Input id="discount" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="10" />
              </Field>
              <Field label="Costos por unidad ($)" htmlFor="fixed" hint="Compra, flete, packaging, gastos del negocio.">
                <Input id="fixed" inputMode="decimal" value={fixedCost} onChange={(e) => setFixedCost(e.target.value)} placeholder="0,00" />
              </Field>
              <Field label="Comisiones e impuestos (%)" htmlFor="pct" hint="La suma de los porcentajes sobre la venta.">
                <Input id="pct" inputMode="decimal" value={variablePct} onChange={(e) => setVariablePct(e.target.value)} placeholder="0" />
              </Field>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          {"error" in state ? (
            <Card className="border-amber-300 bg-amber-50">
              <CardContent role="alert" className="p-5 text-sm text-amber-900">
                {state.error}
              </CardContent>
            </Card>
          ) : (
            <Card className="overflow-hidden lg:sticky lg:top-6">
              <div className={cn("p-6 text-center text-white", state.result.warning === "loss" ? "bg-red-700" : state.result.warning === "low" ? "bg-amber-600" : "bg-brand-900")}>
                <p className="text-sm opacity-80">Precio final</p>
                <p className="tabular mt-1 text-4xl font-extrabold">{formatMoney(state.result.finalPrice)}</p>
              </div>
              <CardContent className="space-y-3 p-5">
                {state.result.warning === "loss" && (
                  <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    Con este descuento perdés plata en cada venta.
                  </p>
                )}
                {state.result.warning === "low" && (
                  <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    Ojo: tu margen queda por debajo del {LOW_MARGIN_THRESHOLD_PCT} %. Casi no te queda ganancia.
                  </p>
                )}
                <dl className="divide-y divide-line">
                  <div className="flex justify-between py-2">
                    <dt className="text-sm text-muted">Tu ganancia por venta</dt>
                    <dd className="tabular font-semibold">{formatMoney(state.result.netProfit)}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-sm text-muted">Margen después del descuento</dt>
                    <dd className="tabular font-semibold">{formatPercent(state.result.marginPct)}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-sm text-muted">Precio mínimo para no perder</dt>
                    <dd className="tabular font-semibold">{formatMoney(state.result.breakEvenPrice)}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-sm font-medium">Descuento máximo sin perder plata</dt>
                    <dd className="tabular text-lg font-bold text-brand-900">{formatPercent(state.result.maxDiscountPct)}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
