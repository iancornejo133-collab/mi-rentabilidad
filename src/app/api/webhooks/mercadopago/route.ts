import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchPayment, siteUrl, verifyWebhookSignature } from "@/lib/mercadopago";
import { grantLicenseToEmail, revokePurchase } from "@/lib/licensing";
import { writeAuditLog } from "@/lib/audit";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * Webhook de Mercado Pago. Orden de seguridad:
 * 1) validar firma  2) consultar el pago real en la API de MP  3) validar orden/monto/moneda
 * 4) registrar compra de forma idempotente  5) habilitar licencia.
 */
export async function POST(request: Request) {
  const limit = rateLimit(`mp-webhook:${clientIp(request.headers)}`, 120, 60 * 1000);
  if (!limit.ok) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const url = new URL(request.url);
  let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await request.json();
  } catch {
    // MP también puede notificar solo por query string
  }

  const dataId = url.searchParams.get("data.id") ?? (body.data?.id !== undefined ? String(body.data.id) : null);

  const validSignature = verifyWebhookSignature({
    signatureHeader: request.headers.get("x-signature"),
    requestId: request.headers.get("x-request-id"),
    dataId: url.searchParams.get("data.id") ?? dataId,
    secret: process.env.MP_WEBHOOK_SECRET,
  });
  if (!validSignature) {
    console.warn("[mp-webhook] firma inválida");
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }

  const topic = url.searchParams.get("type") ?? body.type;
  if (topic !== "payment" || !dataId) {
    // Otros eventos (merchant_order, etc.) se confirman sin procesar
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const payment = await fetchPayment(dataId);
    const orderId = payment.external_reference;
    if (!orderId) return NextResponse.json({ ok: true, ignored: "sin external_reference" });

    const admin = createAdminClient();
    const { data: order } = await admin.from("payment_orders").select("*").eq("id", orderId).maybeSingle();
    if (!order) {
      console.warn("[mp-webhook] orden inexistente", orderId);
      return NextResponse.json({ ok: true, ignored: "orden desconocida" });
    }

    // Reembolso total o contracargo: se anula la compra y, si no queda otra paga, el acceso
    if (payment.status === "refunded" || payment.status === "charged_back") {
      await revokePurchase(String(payment.id), payment.status);
      return NextResponse.json({ ok: true, status: payment.status });
    }

    if (payment.status !== "approved") {
      const mapped = payment.status === "rejected" ? "REJECTED" : payment.status === "cancelled" ? "CANCELLED" : null;
      if (mapped && order.status !== "APPROVED") {
        await admin.from("payment_orders").update({ status: mapped, mp_payment_id: String(payment.id) }).eq("id", order.id);
      }
      // No se habilita nada si el pago no está aprobado
      return NextResponse.json({ ok: true, status: payment.status });
    }

    // El monto y la moneda reales tienen que coincidir con la orden creada por el servidor
    const paidAmount = Number(payment.transaction_amount);
    if (payment.currency_id !== order.currency || Math.abs(paidAmount - Number(order.amount)) > 0.01) {
      console.error("[mp-webhook] monto/moneda no coinciden", { orderId, paidAmount, expected: order.amount });
      await writeAuditLog({
        actorId: null,
        action: "payment.mismatch",
        targetEmail: order.buyer_email,
        details: { orderId, paymentId: String(payment.id), paidAmount, expected: order.amount },
      });
      return NextResponse.json({ ok: true, ignored: "monto no coincide" });
    }

    // Idempotencia: mp_payment_id es UNIQUE. Si ya existe, no se duplica nada.
    const { data: existing } = await admin.from("purchases").select("id").eq("mp_payment_id", String(payment.id)).maybeSingle();
    if (existing) return NextResponse.json({ ok: true, duplicate: true });

    const { userId } = await grantLicenseToEmail({
      email: order.buyer_email,
      source: "PURCHASE",
      note: `Pago MP ${payment.id}`,
      redirectTo: `${siteUrl()}/actualizar-clave`,
    });

    const { error: purchaseError } = await admin.from("purchases").insert({
      user_id: userId,
      order_id: order.id,
      buyer_email: order.buyer_email,
      mp_payment_id: String(payment.id),
      amount: paidAmount,
      currency: order.currency,
      status: "APPROVED",
    });
    // 23505 = unique_violation: otra entrega simultánea del mismo webhook ya lo registró
    if (purchaseError && purchaseError.code !== "23505") throw new Error(purchaseError.message);

    await admin.from("payment_orders").update({ status: "APPROVED", mp_payment_id: String(payment.id) }).eq("id", order.id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[mp-webhook] error:", err instanceof Error ? err.message : err);
    // 500 => Mercado Pago reintenta la notificación
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
