import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { verifyWebhookSignature } from "./mp-signature.ts";

const secret = "secreto-de-prueba";
const now = Date.UTC(2026, 10, 10, 15, 0, 0);

function sign(dataId: string, requestId: string, ts: number) {
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  return crypto.createHmac("sha256", secret).update(manifest).digest("hex");
}

test("acepta una firma válida", () => {
  const ts = now;
  const header = `ts=${ts},v1=${sign("123456", "req-1", ts)}`;
  assert.equal(verifyWebhookSignature({ signatureHeader: header, requestId: "req-1", dataId: "123456", secret, now }), true);
});

test("rechaza firma alterada, secreto distinto, id distinto o faltantes", () => {
  const ts = now;
  const good = sign("123456", "req-1", ts);
  assert.equal(
    verifyWebhookSignature({ signatureHeader: `ts=${ts},v1=${good.replace(/.$/, "0")}`, requestId: "req-1", dataId: "123456", secret, now }),
    false,
  );
  assert.equal(
    verifyWebhookSignature({ signatureHeader: `ts=${ts},v1=${good}`, requestId: "req-1", dataId: "999", secret, now }),
    false,
  );
  assert.equal(
    verifyWebhookSignature({ signatureHeader: `ts=${ts},v1=${good}`, requestId: "req-1", dataId: "123456", secret: "otro", now }),
    false,
  );
  assert.equal(verifyWebhookSignature({ signatureHeader: null, requestId: "req-1", dataId: "123456", secret, now }), false);
  assert.equal(verifyWebhookSignature({ signatureHeader: `ts=${ts},v1=${good}`, requestId: "req-1", dataId: "123456", secret: undefined, now }), false);
});

test("rechaza firmas viejas (replay)", () => {
  const ts = now - 11 * 60 * 1000;
  const header = `ts=${ts},v1=${sign("123456", "req-1", ts)}`;
  assert.equal(verifyWebhookSignature({ signatureHeader: header, requestId: "req-1", dataId: "123456", secret, now }), false);
});
