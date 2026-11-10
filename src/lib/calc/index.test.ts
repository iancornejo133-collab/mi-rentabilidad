import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CalcError,
  allocateOverheadPerUnit,
  calculatePrice,
  calculateProfit,
  simulateDiscount,
  simulateSales,
  sumCostLines,
} from "./index.ts";

test("precio recomendado: ejemplo del enunciado (10.000, 15 %, 30 %)", () => {
  const r = calculatePrice({ fixedCostPerUnit: 10000, variablePct: 15, desiredMarginPct: 30 });
  assert.equal(r.price, 18181.82);
  assert.equal(r.variableCosts, 2727.27);
  assert.equal(r.netProfit, 5454.55);
  assert.equal(r.marginPct, 30);
});

test("precio recomendado: sin porcentajes ni margen devuelve el costo", () => {
  const r = calculatePrice({ fixedCostPerUnit: 500, variablePct: 0, desiredMarginPct: 0 });
  assert.equal(r.price, 500);
  assert.equal(r.netProfit, 0);
});

test("precio recomendado: error cuando variables + margen >= 100 %", () => {
  assert.throws(
    () => calculatePrice({ fixedCostPerUnit: 100, variablePct: 60, desiredMarginPct: 40 }),
    CalcError,
  );
  assert.throws(
    () => calculatePrice({ fixedCostPerUnit: 100, variablePct: 80, desiredMarginPct: 40 }),
    /suman 120 %/,
  );
});

test("precio recomendado: rechaza costo cero, negativos y NaN", () => {
  assert.throws(() => calculatePrice({ fixedCostPerUnit: 0, variablePct: 10, desiredMarginPct: 10 }), CalcError);
  assert.throws(() => calculatePrice({ fixedCostPerUnit: -5, variablePct: 10, desiredMarginPct: 10 }), CalcError);
  assert.throws(() => calculatePrice({ fixedCostPerUnit: 100, variablePct: -1, desiredMarginPct: 10 }), CalcError);
  assert.throws(() => calculatePrice({ fixedCostPerUnit: Number.NaN, variablePct: 1, desiredMarginPct: 1 }), CalcError);
  assert.throws(
    () => calculatePrice({ fixedCostPerUnit: Number.POSITIVE_INFINITY, variablePct: 1, desiredMarginPct: 1 }),
    CalcError,
  );
});

test("precio recomendado: nunca devuelve precios negativos o infinitos en un barrido", () => {
  for (let v = 0; v < 100; v += 7) {
    for (let m = 0; m < 100; m += 7) {
      try {
        const r = calculatePrice({ fixedCostPerUnit: 1234.5, variablePct: v, desiredMarginPct: m });
        assert.ok(Number.isFinite(r.price) && r.price > 0);
      } catch (e) {
        assert.ok(e instanceof CalcError);
      }
    }
  }
});

test("cuánto gano: ganancia, margen, rentabilidad sobre costo y precio mínimo", () => {
  const r = calculateProfit({ price: 18181.82, fixedCostPerUnit: 10000, variablePct: 15 });
  assert.equal(r.variableCosts, 2727.27);
  assert.equal(r.totalCosts, 12727.27);
  assert.equal(r.netProfit, 5454.55);
  assert.equal(r.marginPct, 30);
  assert.equal(r.returnOnCostPct, 42.86);
  assert.equal(r.breakEvenPrice, 11764.71);
  assert.equal(r.grossProfit, 8181.82);
});

test("cuánto gano: pérdida cuando el precio no cubre los costos", () => {
  const r = calculateProfit({ price: 10000, fixedCostPerUnit: 10000, variablePct: 10 });
  assert.ok(r.netProfit < 0);
  assert.ok(r.marginPct < 0);
});

test("cuánto gano: rechaza precio cero y porcentajes >= 100", () => {
  assert.throws(() => calculateProfit({ price: 0, fixedCostPerUnit: 1, variablePct: 1 }), CalcError);
  assert.throws(() => calculateProfit({ price: 10, fixedCostPerUnit: 1, variablePct: 100 }), CalcError);
});

test("simulador de ventas: mensual, anual y meta", () => {
  const r = simulateSales({ price: 1000, profitPerUnit: 300, unitsPerDay: 5, daysPerMonth: 20, monthlyGoal: 90000 });
  assert.equal(r.unitsPerMonth, 100);
  assert.equal(r.revenueMonthly, 100000);
  assert.equal(r.profitMonthly, 30000);
  assert.equal(r.costsMonthly, 70000);
  assert.equal(r.profitAnnual, 360000);
  assert.equal(r.unitsForGoal, 300);
  assert.equal(r.unitsPerDayForGoal, 15);
});

test("simulador de ventas: validaciones", () => {
  assert.throws(() => simulateSales({ price: 100, profitPerUnit: 10, unitsPerDay: 1, daysPerMonth: 32 }), CalcError);
  assert.throws(() => simulateSales({ price: 100, profitPerUnit: 200, unitsPerDay: 1, daysPerMonth: 10 }), CalcError);
  const r = simulateSales({ price: 100, profitPerUnit: -5, unitsPerDay: 1, daysPerMonth: 10, monthlyGoal: 500 });
  assert.equal(r.unitsForGoal, null);
});

test("descuentos: precio final, ganancia, margen y descuento máximo", () => {
  const r = simulateDiscount({ originalPrice: 18181.82, discountPct: 10, fixedCostPerUnit: 10000, variablePct: 15 });
  assert.equal(r.finalPrice, 16363.64);
  assert.equal(r.netProfit, 3909.09);
  assert.equal(r.warning, "ok");
  assert.equal(r.maxDiscountPct, 35.29);
  // aplicar el descuento máximo no genera pérdida
  const edge = simulateDiscount({
    originalPrice: 18181.82,
    discountPct: r.maxDiscountPct,
    fixedCostPerUnit: 10000,
    variablePct: 15,
  });
  assert.ok(edge.netProfit >= -0.01);
});

test("descuentos: advertencias de margen bajo y pérdida", () => {
  const low = simulateDiscount({ originalPrice: 1000, discountPct: 28, fixedCostPerUnit: 600, variablePct: 10 });
  assert.equal(low.warning, "low");
  const loss = simulateDiscount({ originalPrice: 1000, discountPct: 50, fixedCostPerUnit: 600, variablePct: 10 });
  assert.equal(loss.warning, "loss");
  assert.throws(() => simulateDiscount({ originalPrice: 1000, discountPct: 100, fixedCostPerUnit: 1, variablePct: 1 }), CalcError);
});

test("descuentos: descuento máximo 0 si el precio ya no cubre costos", () => {
  const r = simulateDiscount({ originalPrice: 500, discountPct: 0, fixedCostPerUnit: 600, variablePct: 0 });
  assert.equal(r.maxDiscountPct, 0);
  assert.equal(r.warning, "loss");
});

test("gastos generales por unidad", () => {
  assert.equal(allocateOverheadPerUnit(300000, 150), 2000);
  assert.throws(() => allocateOverheadPerUnit(1000, 0), CalcError);
  assert.throws(() => allocateOverheadPerUnit(-1, 10), CalcError);
});

test("suma de líneas de costo", () => {
  const r = sumCostLines([
    { kind: "fixed", amount: 8000 },
    { kind: "fixed", amount: 500.5 },
    { kind: "percent", amount: 10 },
    { kind: "percent", amount: 5 },
  ]);
  assert.deepEqual(r, { fixedTotal: 8500.5, percentTotal: 15 });
});
