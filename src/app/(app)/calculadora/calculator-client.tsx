"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import {
  CalcError,
  allocateOverheadPerUnit,
  calculatePrice,
  calculateProfit,
  simulateSales,
  sumCostLines,
} from "@/lib/calc";
import { formatMoney, formatNumber, formatPercent, parseArNumber } from "@/lib/format";
import { saveProduct } from "../productos/actions";

export type Mode = "price" | "profit" | "sales";

export interface CalculatorInitial {
  id: string;
  name: string;
  purchaseCost: number;
  overheadPerUnit: number;
  desiredMarginPct: number;
  currentPrice: number | null;
  costs: { name: string; kind: "fixed" | "percent"; amount: number }[];
}

interface Line {
  key: string;
  name: string;
  kind: "fixed" | "percent";
  amount: string;
}

let counter = 0;
const newKey = () => `l${++counter}`;
const toText = (n: number) => (n === 0 ? "" : String(n).replace(".", ","));

const MODES: { id: Mode; title: string; subtitle: string }[] = [
  { id: "price", title: "Quiero calcular el precio", subtitle: "¿Cuánto deberías cobrar?" },
  { id: "profit", title: "Quiero saber cuánto gano", subtitle: "Esto es lo que te queda." },
  { id: "sales", title: "Quiero simular mis ventas", subtitle: "Tu ganancia por mes y por año." },
];

// Plataformas opcionales: el usuario las activa si las necesita y ajusta el porcentaje según su plan.
const PRESETS = ["Tiendanube", "Mercado Libre", "Mercado Pago", "Publicidad"];

export function CalculatorClient({
  initial,
  initialMode,
  monthlyExpensesTotal,
}: {
  initial: CalculatorInitial | null;
  initialMode: Mode;
  monthlyExpensesTotal: number;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState(initial?.name ?? "");
  const [purchaseCost, setPurchaseCost] = useState(initial ? toText(initial.purchaseCost) : "");
  const [overhead, setOverhead] = useState(initial ? toText(initial.overheadPerUnit) : "");
  const [unitsForOverhead, setUnitsForOverhead] = useState("");
  const [margin, setMargin] = useState(initial ? toText(initial.desiredMarginPct) : "30");
  const [price, setPrice] = useState(initial?.currentPrice ? toText(initial.currentPrice) : "");
  const [lines, setLines] = useState<Line[]>(
    initial && initial.costs.length > 0
      ? initial.costs.map((c) => ({ key: newKey(), name: c.name, kind: c.kind, amount: toText(c.amount) }))
      : [
          { key: newKey(), name: "Flete", kind: "fixed", amount: "" },
          { key: newKey(), name: "Packaging", kind: "fixed", amount: "" },
        ],
  );
  // Simulador de ventas
  const [unitsPerDay, setUnitsPerDay] = useState("");
  const [daysPerMonth, setDaysPerMonth] = useState("26");
  const [goal, setGoal] = useState("");
  const [saveMessage, setSaveMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const nums = useMemo(() => {
    const purchase = parseArNumber(purchaseCost);
    const over = parseArNumber(overhead);
    const lineValues = lines.map((l) => ({ kind: l.kind, amount: parseArNumber(l.amount) }));
    const invalid = [purchase, over, ...lineValues.map((l) => l.amount)].some((n) => Number.isNaN(n));
    return { purchase, over, lineValues, invalid };
  }, [purchaseCost, overhead, lines]);

  const computed = useMemo(() => {
    if (nums.invalid) return { error: "Revisá los números: hay un valor que no es válido." } as const;
    try {
      const { fixedTotal, percentTotal } = sumCostLines(nums.lineValues);
      const fixedCost = nums.purchase + nums.over + fixedTotal;
      if (mode === "price") {
        return { kind: "price", fixedCost, percentTotal, result: calculatePrice({ fixedCostPerUnit: fixedCost, variablePct: percentTotal, desiredMarginPct: parseArNumber(margin) }) } as const;
      }
      if (mode === "profit") {
        return { kind: "profit", fixedCost, percentTotal, result: calculateProfit({ price: parseArNumber(price), fixedCostPerUnit: fixedCost, variablePct: percentTotal }) } as const;
      }
      const salePrice = parseArNumber(price);
      const base = calculateProfit({ price: salePrice, fixedCostPerUnit: fixedCost, variablePct: percentTotal });
      const goalNum = parseArNumber(goal);
      return {
        kind: "sales",
        fixedCost,
        percentTotal,
        unit: base,
        result: simulateSales({
          price: salePrice,
          profitPerUnit: base.netProfit,
          unitsPerDay: parseArNumber(unitsPerDay),
          daysPerMonth: parseArNumber(daysPerMonth),
          monthlyGoal: Number.isNaN(goalNum) ? undefined : goalNum,
        }),
      } as const;
    } catch (e) {
      if (e instanceof CalcError) return { error: e.message } as const;
      throw e;
    }
  }, [nums, mode, margin, price, unitsPerDay, daysPerMonth, goal]);

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function spreadOverhead() {
    try {
      const value = allocateOverheadPerUnit(monthlyExpensesTotal, parseArNumber(unitsForOverhead));
      setOverhead(toText(value));
    } catch (e) {
      setSaveMessage({ ok: false, text: e instanceof CalcError ? e.message : "No se pudo repartir." });
    }
  }

  async function onSave() {
    setSaveMessage(null);
    if (!name.trim()) return setSaveMessage({ ok: false, text: "Poné un nombre al producto para guardarlo." });
    if (nums.invalid || "error" in computed) return setSaveMessage({ ok: false, text: "Corregí los números antes de guardar." });
    const currentPrice = computed.kind === "price" ? computed.result.price : parseArNumber(price) || null;
    setSaving(true);
    const res = await saveProduct(initial?.id ?? null, {
      name,
      purchaseCost: nums.purchase,
      overheadPerUnit: nums.over,
      desiredMarginPct: parseArNumber(margin) || 0,
      currentPrice,
      notes: null,
      costs: lines
        .map((l) => ({ name: l.name.trim() || (l.kind === "fixed" ? "Costo" : "Porcentaje"), kind: l.kind, amount: parseArNumber(l.amount) || 0 }))
        .filter((l) => l.amount > 0),
    });
    setSaving(false);
    if (!res.ok) return setSaveMessage({ ok: false, text: res.error });
    setSaveMessage({ ok: true, text: "¡Producto guardado!" });
    router.push("/productos");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-900">{initial ? `Editar: ${initial.name}` : "Calculadora"}</h1>
        <p className="mt-1 text-muted">Elegí qué querés saber. Todo se calcula mientras escribís.</p>
      </div>

      <div role="tablist" aria-label="Qué querés hacer" className="grid gap-3 sm:grid-cols-3">
        {MODES.map((m) => (
          <button
            key={m.id}
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={cn(
              "rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
              mode === m.id ? "border-brand-500 bg-brand-50" : "border-line bg-white hover:bg-brand-50/60",
            )}
          >
            <span className="block font-semibold text-brand-900">{m.title}</span>
            <span className="block text-sm text-muted">{m.subtitle}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>¿Cuánto te cuesta realmente?</CardTitle>
              <CardDescription>Ejemplo: si el producto te sale $10.000 y el flete es $500, cargá cada uno por separado.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Nombre del producto" htmlFor="name">
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Cama chica para perro" maxLength={120} />
              </Field>
              <Field label="Costo de compra (por unidad)" htmlFor="purchase" hint="Lo que pagás por cada unidad del producto.">
                <Input id="purchase" inputMode="decimal" value={purchaseCost} onChange={(e) => setPurchaseCost(e.target.value)} placeholder="0,00" />
              </Field>

              <fieldset className="space-y-3">
                <legend className="text-sm font-medium">Otros costos</legend>
                {lines.map((l) => (
                  <div key={l.key} className="grid grid-cols-[1fr_7rem_2.5rem] items-center gap-2 sm:grid-cols-[1fr_9rem_8rem_2.5rem]">
                    <Input
                      aria-label="Nombre del costo"
                      value={l.name}
                      onChange={(e) => updateLine(l.key, { name: e.target.value })}
                      placeholder="Nombre"
                      className="col-span-3 sm:col-span-1"
                    />
                    <select
                      aria-label="Tipo de costo"
                      value={l.kind}
                      onChange={(e) => updateLine(l.key, { kind: e.target.value as Line["kind"] })}
                      className="h-12 rounded-xl border border-line bg-white px-3 text-base"
                    >
                      <option value="fixed">$ por unidad</option>
                      <option value="percent">% de la venta</option>
                    </select>
                    <Input
                      aria-label="Monto"
                      inputMode="decimal"
                      value={l.amount}
                      onChange={(e) => updateLine(l.key, { amount: e.target.value })}
                      placeholder={l.kind === "fixed" ? "$ 0,00" : "0 %"}
                    />
                    <Button type="button" variant="ghost" size="sm" aria-label="Quitar costo" onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))}>
                      <Trash2 aria-hidden className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setLines((p) => [...p, { key: newKey(), name: "", kind: "fixed", amount: "" }])}>
                    <Plus aria-hidden className="h-4 w-4" /> Costo en pesos
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setLines((p) => [...p, { key: newKey(), name: "Comisión", kind: "percent", amount: "" }])}>
                    <Plus aria-hidden className="h-4 w-4" /> Porcentaje (comisión, impuesto)
                  </Button>
                </div>
                <div>
                  <p className="mb-1 text-xs text-muted">Plataformas (opcional): activá las que uses y poné el porcentaje que te cobran.</p>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <Button key={p} type="button" variant="ghost" size="sm" className="border border-line" onClick={() => setLines((prev) => [...prev, { key: newKey(), name: p, kind: "percent", amount: "" }])}>
                        + {p}
                      </Button>
                    ))}
                  </div>
                </div>
              </fieldset>

              <div className="space-y-2 rounded-xl bg-brand-50 p-4">
                <Field label="Gastos del negocio por unidad (opcional)" htmlFor="overhead" hint="Alquiler, sueldos, servicios, etc. repartidos entre lo que vendés.">
                  <Input id="overhead" inputMode="decimal" value={overhead} onChange={(e) => setOverhead(e.target.value)} placeholder="0,00" />
                </Field>
                {monthlyExpensesTotal > 0 ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="min-w-40 flex-1">
                      <label htmlFor="units-overhead" className="text-xs text-muted">
                        Repartir mis {formatMoney(monthlyExpensesTotal)} de gastos mensuales entre cuántas unidades por mes
                      </label>
                      <Input id="units-overhead" inputMode="numeric" value={unitsForOverhead} onChange={(e) => setUnitsForOverhead(e.target.value)} placeholder="Ej: 150" />
                    </div>
                    <Button type="button" variant="outline" onClick={spreadOverhead}>
                      Repartir
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted">Cargá tus gastos mensuales en “Gastos del negocio” para repartirlos automáticamente.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{mode === "price" ? "¿Cuánto querés ganar?" : mode === "profit" ? "¿A cuánto lo vendés hoy?" : "¿Cuánto pensás vender?"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {mode === "price" && (
                <Field label="Margen deseado (%)" htmlFor="margin" hint="Del precio final, ¿qué porcentaje querés que sea ganancia limpia? Ej: 30.">
                  <Input id="margin" inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} placeholder="30" />
                </Field>
              )}
              {mode !== "price" && (
                <Field label="Precio de venta" htmlFor="price" hint="El precio al que se lo vendés a tu cliente.">
                  <Input id="price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0,00" />
                </Field>
              )}
              {mode === "sales" && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Unidades por día" htmlFor="upd">
                    <Input id="upd" inputMode="decimal" value={unitsPerDay} onChange={(e) => setUnitsPerDay(e.target.value)} placeholder="Ej: 5" />
                  </Field>
                  <Field label="Días de venta por mes" htmlFor="dpm">
                    <Input id="dpm" inputMode="numeric" value={daysPerMonth} onChange={(e) => setDaysPerMonth(e.target.value)} />
                  </Field>
                  <Field label="Meta de ganancia mensual (opcional)" htmlFor="goal">
                    <Input id="goal" inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="$ 0,00" />
                  </Field>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <div className="space-y-4 lg:sticky lg:top-6">
            <ResultPanel computed={computed} />
            {mode !== "sales" && (
              <Card>
                <CardContent className="space-y-3 p-5">
                  <Button type="button" size="lg" className="w-full" onClick={onSave} disabled={saving}>
                    {saving ? "Guardando…" : initial ? "Guardar cambios" : "Guardar producto"}
                  </Button>
                  {saveMessage && (
                    <p role="status" className={cn("text-sm", saveMessage.ok ? "text-brand-600" : "text-red-600")}>
                      {saveMessage.text}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type Computed =
  | { error: string }
  | { kind: "price"; fixedCost: number; percentTotal: number; result: ReturnType<typeof calculatePrice> }
  | { kind: "profit"; fixedCost: number; percentTotal: number; result: ReturnType<typeof calculateProfit> }
  | { kind: "sales"; fixedCost: number; percentTotal: number; unit: ReturnType<typeof calculateProfit>; result: ReturnType<typeof simulateSales> };

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={cn("tabular text-right font-semibold", strong ? "text-lg text-brand-900" : "text-ink")}>{value}</dd>
    </div>
  );
}

function ResultPanel({ computed }: { computed: Computed }) {
  if ("error" in computed) {
    return (
      <Card className="border-amber-300 bg-amber-50">
        <CardContent role="alert" className="p-5 text-sm text-amber-900">
          {computed.error}
        </CardContent>
      </Card>
    );
  }

  if (computed.kind === "price") {
    const r = computed.result;
    return (
      <Card className="overflow-hidden">
        <div className="bg-brand-900 p-6 text-center text-white">
          <p className="text-sm opacity-80">¿Cuánto deberías cobrar?</p>
          <p className="tabular mt-1 text-4xl font-extrabold">{formatMoney(r.price)}</p>
        </div>
        <CardContent className="p-5">
          <dl className="divide-y divide-line">
            <Row label="Tu ganancia por cada venta" value={formatMoney(r.netProfit)} strong />
            <Row label="Margen sobre la venta" value={formatPercent(r.marginPct)} />
            <Row label="Recargo sobre tu costo" value={formatPercent(r.markupPct)} />
            <Row label="Costos fijos por unidad" value={formatMoney(r.fixedCostPerUnit)} />
            <Row label="Comisiones e impuestos" value={formatMoney(r.variableCosts)} />
            <Row label="Costo total" value={formatMoney(r.totalCosts)} />
          </dl>
        </CardContent>
      </Card>
    );
  }

  if (computed.kind === "profit") {
    const r = computed.result;
    const loses = r.netProfit < 0;
    return (
      <Card className="overflow-hidden">
        <div className={cn("p-6 text-center text-white", loses ? "bg-red-700" : "bg-brand-900")}>
          <p className="text-sm opacity-80">{loses ? "Con este precio perdés" : "Esto es lo que te queda"}</p>
          <p className="tabular mt-1 text-4xl font-extrabold">{formatMoney(Math.abs(r.netProfit))}</p>
          <p className="text-sm opacity-80">por cada venta</p>
        </div>
        <CardContent className="p-5">
          <dl className="divide-y divide-line">
            <Row label="Margen real" value={formatPercent(r.marginPct)} strong />
            <Row label="Costos totales" value={formatMoney(r.totalCosts)} />
            <Row label="Ganancia bruta (sin comisiones)" value={formatMoney(r.grossProfit)} />
            <Row label="Rentabilidad sobre el costo" value={formatPercent(r.returnOnCostPct)} />
            <Row label="Precio mínimo para no perder" value={formatMoney(r.breakEvenPrice)} strong />
          </dl>
        </CardContent>
      </Card>
    );
  }

  const r = computed.result;
  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-900 p-6 text-center text-white">
        <p className="text-sm opacity-80">Tu ganancia por mes</p>
        <p className="tabular mt-1 text-4xl font-extrabold">{formatMoney(r.profitMonthly)}</p>
        <p className="text-sm opacity-80">{formatMoney(r.profitAnnual)} por año</p>
      </div>
      <CardContent className="p-5">
        <dl className="divide-y divide-line">
          <Row label="Ganancia por unidad" value={formatMoney(computed.unit.netProfit)} />
          <Row label="Unidades por mes" value={formatNumber(r.unitsPerMonth)} />
          <Row label="Facturación mensual" value={formatMoney(r.revenueMonthly)} />
          <Row label="Costos mensuales" value={formatMoney(r.costsMonthly)} />
          <Row label="Facturación anual" value={formatMoney(r.revenueAnnual)} />
          {r.unitsForGoal !== null && <Row label="Para llegar a tu meta vendé" value={`${formatNumber(r.unitsForGoal, 0)} u. por mes`} strong />}
          {r.unitsPerDayForGoal !== null && <Row label="Eso es por día" value={`${formatNumber(r.unitsPerDayForGoal, 1)} u.`} />}
        </dl>
      </CardContent>
    </Card>
  );
}
