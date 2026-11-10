import "server-only";
import { MercadoPagoConfig, Payment, Preference } from "mercadopago";

function getConfig(): MercadoPagoConfig {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("Falta MP_ACCESS_TOKEN");
  return new MercadoPagoConfig({ accessToken: token, options: { timeout: 10000 } });
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export async function createCheckoutPreference(params: { orderId: string; amount: number; buyerEmail: string }) {
  const preference = new Preference(getConfig());
  const base = siteUrl();
  const isHttps = base.startsWith("https://");
  const result = await preference.create({
    body: {
      items: [
        {
          id: "mi-rentabilidad-licencia",
          title: "Mi Rentabilidad - acceso de por vida",
          description: "Pago único. Calculadora de rentabilidad para emprendedores.",
          quantity: 1,
          currency_id: "ARS",
          unit_price: params.amount,
        },
      ],
      payer: { email: params.buyerEmail },
      external_reference: params.orderId,
      back_urls: {
        success: `${base}/comprar/gracias`,
        pending: `${base}/comprar/gracias`,
        failure: `${base}/?pago=fallido`,
      },
      // MP exige HTTPS público para notification_url y auto_return
      ...(isHttps ? { auto_return: "approved" as const, notification_url: `${base}/api/webhooks/mercadopago` } : {}),
    },
  });
  return { id: result.id as string, initPoint: result.init_point as string, sandboxInitPoint: result.sandbox_init_point as string };
}

/** Consulta el estado REAL del pago en la API de Mercado Pago (nunca se confía en el cuerpo del webhook). */
export async function fetchPayment(paymentId: string) {
  const payment = new Payment(getConfig());
  return payment.get({ id: paymentId });
}

export { verifyWebhookSignature } from "@/lib/mp-signature";
