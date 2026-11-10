import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata = { title: "Política de privacidad" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <Logo className="mb-8" />
      <article className="space-y-4 leading-relaxed text-ink">
        <h1 className="text-3xl font-extrabold text-brand-900">Política de privacidad</h1>
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Texto base de ejemplo. Antes de vender, revisalo con un profesional y completá los datos del responsable de la base de datos.
        </p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">Qué datos guardamos</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>Tu email, para crear tu cuenta y enviarte el acceso.</li>
          <li>Los productos, costos y gastos que cargás en la calculadora.</li>
          <li>Datos de la compra (monto, fecha, identificador de pago). Los datos de tu tarjeta los procesa Mercado Pago; nosotros no los vemos ni los guardamos.</li>
        </ul>

        <h2 className="pt-2 text-xl font-bold text-brand-900">Para qué los usamos</h2>
        <p>Para darte acceso a la herramienta, guardar tu información, gestionar tu licencia y brindarte soporte. No vendemos tus datos.</p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">Quién los ve</h2>
        <p>
          Cada cuenta ve solamente sus propios datos. Usamos Supabase (base de datos y autenticación), Vercel (hosting) y Mercado
          Pago (pagos) como proveedores.
        </p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">Tus derechos</h2>
        <p>
          Podés pedir acceso, rectificación o eliminación de tus datos escribiéndonos. En Argentina, la Agencia de Acceso a la
          Información Pública es el órgano de control de la Ley 25.326 de Protección de los Datos Personales.
        </p>

        <p className="pt-4">
          <Link href="/" className="font-semibold text-brand-500 hover:underline">
            ← Volver al inicio
          </Link>
        </p>
      </article>
    </main>
  );
}
