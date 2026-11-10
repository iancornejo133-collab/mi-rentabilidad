import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata = { title: "Condiciones de uso" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <Logo className="mb-8" />
      <article className="space-y-4 leading-relaxed text-ink">
        <h1 className="text-3xl font-extrabold text-brand-900">Condiciones de uso</h1>
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Texto base de ejemplo. Antes de vender, revisalo con un profesional y completá los datos del titular del servicio.
        </p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">1. Qué es Mi Rentabilidad</h2>
        <p>Mi Rentabilidad es una herramienta online de cálculo de precios, costos y ganancias para emprendedores. Los resultados son estimaciones basadas en los datos que cargás vos.</p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">2. Licencia y pago único</h2>
        <p>
          Con el pago único obtenés una licencia personal e intransferible de acceso a tu cuenta. No hay suscripción mensual obligatoria.
          El acceso se habilita cuando Mercado Pago confirma el pago.
        </p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">3. Cuenta y uso permitido</h2>
        <p>
          Cada cuenta es individual. No podés compartir tus credenciales ni revender el acceso. Podemos suspender o revocar una
          licencia ante uso fraudulento, contracargos o incumplimiento de estas condiciones.
        </p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">4. Responsabilidad</h2>
        <p>
          La herramienta no reemplaza el asesoramiento contable, impositivo o legal. Las decisiones de precios son tuyas; no nos
          responsabilizamos por resultados económicos derivados de ellas.
        </p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">5. Arrepentimiento y consultas</h2>
        <p>Podés ejercer el derecho de arrepentimiento dentro de los plazos que establece la normativa argentina de defensa del consumidor, escribiéndonos al email de contacto del sitio.</p>

        <h2 className="pt-2 text-xl font-bold text-brand-900">6. Cambios</h2>
        <p>Podemos actualizar estas condiciones. Los cambios relevantes se informarán en el sitio.</p>

        <p className="pt-4">
          <Link href="/" className="font-semibold text-brand-500 hover:underline">
            ← Volver al inicio
          </Link>
        </p>
      </article>
    </main>
  );
}
