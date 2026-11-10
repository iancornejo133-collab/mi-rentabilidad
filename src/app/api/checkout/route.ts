import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createCheckoutPreference } from "@/lib/mercadopago";
import { getLicensePrice } from "@/lib/settings";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const limit = rateLimit(`checkout:${clientIp(request.headers)}`, 8, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Demasiados intentos. Probá de nuevo en unos minutos." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datos inválidos." }, { status: 400 });
  }

  try {
    // El precio SIEMPRE lo define el servidor; el navegador no puede cambiarlo.
    const amount = await getLicensePrice();
    const admin = createAdminClient();

    const { data: order, error } = await admin
      .from("payment_orders")
      .insert({ buyer_email: parsed.data.email, amount, currency: "ARS", status: "PENDING" })
      .select("id")
      .single();
    if (error || !order) throw new Error(error?.message ?? "No se pudo crear la orden");

    const preference = await createCheckoutPreference({ orderId: order.id, amount, buyerEmail: parsed.data.email });
    await admin.from("payment_orders").update({ mp_preference_id: preference.id }).eq("id", order.id);

    const useSandbox = process.env.MP_USE_SANDBOX === "true";
    return NextResponse.json({ url: useSandbox ? preference.sandboxInitPoint : preference.initPoint });
  } catch (err) {
    console.error("[checkout] error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "No pudimos iniciar el pago. Probá de nuevo en un momento." }, { status: 500 });
  }
}
