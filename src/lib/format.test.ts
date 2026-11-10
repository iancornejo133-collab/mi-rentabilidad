import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDate, parseArNumber } from "./format.ts";

test("parseArNumber entiende formatos argentinos", () => {
  assert.equal(parseArNumber("1.234,56"), 1234.56);
  assert.equal(parseArNumber("10000"), 10000);
  assert.equal(parseArNumber("1.500"), 1500);
  assert.equal(parseArNumber("12,5"), 12.5);
  assert.equal(parseArNumber("$ 2.000,00"), 2000);
  assert.equal(parseArNumber(""), 0);
  assert.equal(parseArNumber("10.5"), 10.5);
});

test("parseArNumber devuelve NaN con texto inválido", () => {
  assert.ok(Number.isNaN(parseArNumber("abc")));
  assert.ok(Number.isNaN(parseArNumber("1,2,3")));
});

test("formatDate usa DD/MM/AAAA en hora argentina", () => {
  // 02:00 UTC del 11/11 todavía es 10/11 en Buenos Aires (UTC-3)
  assert.equal(formatDate("2026-11-11T02:00:00Z"), "10/11/2026");
  assert.equal(formatDate(null), "—");
});
