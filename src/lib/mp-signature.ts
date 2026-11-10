import crypto from "node:crypto";

/**
 * Valida la firma `x-signature` de un webhook de Mercado Pago.
 * Manifiesto: id:<data.id>;request-id:<x-request-id>;ts:<ts>;  firmado con HMAC-SHA256.
 */
export function verifyWebhookSignature(params: {
  signatureHeader: string | null;
  requestId: string | null;
  dataId: string | null;
  secret: string | undefined;
  now?: number;
}): boolean {
  const { signatureHeader, requestId, dataId, secret } = params;
  if (!signatureHeader || !secret || !dataId) return false;

  let ts: string | undefined;
  let v1: string | undefined;
  for (const part of signatureHeader.split(",")) {
    const [key, value] = part.split("=", 2).map((s) => s.trim());
    if (key === "ts") ts = value;
    if (key === "v1") v1 = value;
  }
  if (!ts || !v1) return false;

  // Tolerancia de 10 minutos contra reenvíos de firmas viejas (replay)
  const tsMs = Number(ts) > 1e12 ? Number(ts) : Number(ts) * 1000;
  const now = params.now ?? Date.now();
  if (!Number.isFinite(tsMs) || Math.abs(now - tsMs) > 10 * 60 * 1000) return false;

  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  const manifest = `id:${id};${requestId ? `request-id:${requestId};` : ""}ts:${ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(v1, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
