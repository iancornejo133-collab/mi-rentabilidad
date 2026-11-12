import Link from "next/link";
import { Calculator, Coins, ListChecks, Percent, TrendingUp, Tags } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BuyForm } from "@/components/landing/buy-form";
import { calculatePrice } from "@/lib/calc";
import { formatMoney, formatPercent } from "@/lib/format";
import { getLicensePrice, getListPrice } from "@/lib/settings";

export const dynamic = "force-dynamic";

const benefits = [
  { icon: Tags, title: "Calculá cuánto cobrar", text: "Ponés tus costos y cuánto querés ganar. Te decimos el precio." },
  { icon: Coins, title: "Descubrí tu ganancia real", text: "Lo que realmente te queda en el bolsillo por cada venta." },
  { icon: ListChecks, title: "Incluí todos tus costos", text: "Flete, packaging, comisiones, impuestos y gastos del negocio." },
  { icon: Percent, title: "Simulá descuentos", text: "Mirá hasta cuánto podés bajar un precio sin perder plata." },
  { icon: TrendingUp, title: "Proyectá tus ventas", text: "Cuánto ganarías por mes y por año, y cuánto tenés que vender para tu meta." },
  { icon: Calculator, title: "Guardá tus productos", text: "Tus productos y costos quedan guardados para consultarlos cuando quieras." },
];

const steps = [
  { n: "1", title: "Cargá tus costos", text: "Lo que te cuesta el producto y lo que se va en comisiones e impuestos." },
  { n: "2", title: "Elegí cuánto querés ganar", text: "Un margen que te sirva. Si no sabés cuál, probá distintos." },
  { n: "3", title: "Mirá tu precio y tu ganancia", text: "Resultados claros, sin términos contables." },
];

const faqs = [
  { q: "¿Es un pago único o una suscripción?", a: "Es un pago único. No hay cuotas mensuales obligatorias." },
  { q: "¿Cómo recibo el acceso?", a: "Cuando Mercado Pago confirma tu pago, te enviamos un email con un enlace para crear tu contraseña. Usá el mismo email con el que comprás." },
  { q: "¿Necesito saber de contabilidad?", a: "No. Está pensada para que cualquier emprendedora o emprendedor la use con palabras simples." },
  { q: "¿Sirve para cualquier rubro?", a: "Sí. Vos cargás tus propios costos y comisiones. Podés activar plataformas como Mercado Libre o Tiendanube, o crear las tuyas." },
  { q: "¿Mis datos son privados?", a: "Sí. Cada cuenta ve solamente sus propios productos y números." },
  { q: "¿Qué pasa si no me llega el email?", a: "Revisá spam. Si no aparece, podés recuperar tu acceso desde la pantalla de ingreso con tu email de compra." },
];

export default async function HomePage() {
  const [price, listPrice] = await Promise.all([getLicensePrice(), getListPrice()]);
  const showListPrice = listPrice !== null && listPrice > price;
  const example = calculatePrice({ fixedCostPerUnit: 10000, variablePct: 15, desiredMarginPct: 30 });

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">Ingresar</Link>
          </Button>
          <Button asChild size="sm">
            <a href="#comprar">Comprar</a>
          </Button>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-4xl px-5 pb-16 pt-10 text-center sm:pt-16">
          <p className="mb-4 inline-block rounded-full bg-brand-50 px-4 py-1 text-sm font-semibold text-brand-900">
            Tu negocio, tus números.
          </p>
          <h1 className="text-4xl font-extrabold leading-tight text-brand-900 sm:text-6xl">
            Dejá de vender sin saber cuánto ganás.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted sm:text-xl">
            Calculá tus precios, conocé tus costos y descubrí tu ganancia real.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <a href="#comprar">Comprar Mi Rentabilidad</a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#como-funciona">Ver cómo funciona</a>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted">Pago único · Sin suscripción mensual</p>
        </section>

        <section id="como-funciona" className="mx-auto max-w-6xl px-5 py-12">
          <h2 className="mb-8 text-center text-3xl font-bold text-brand-900">Cómo funciona</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <Card key={s.n}>
                <CardHeader>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 font-bold text-white">{s.n}</span>
                  <CardTitle className="pt-2">{s.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted">{s.text}</CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-12">
          <h2 className="mb-8 text-center text-3xl font-bold text-brand-900">Todo lo que necesitás para fijar precios con confianza</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map(({ icon: Icon, title, text }) => (
              <Card key={title}>
                <CardHeader>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                    <Icon aria-hidden className="h-6 w-6" />
                  </span>
                  <CardTitle className="pt-2">{title}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted">{text}</CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-12">
          <h2 className="mb-2 text-center text-3xl font-bold text-brand-900">Vista previa de la calculadora</h2>
          <p className="mb-8 text-center text-muted">Ejemplo: un producto que te cuesta {formatMoney(10000)}, con 15 % de comisiones e impuestos, y querés ganar 30 %.</p>
          <Card className="overflow-hidden">
            <div className="bg-brand-900 p-6 text-center text-white">
              <p className="text-sm opacity-80">¿Cuánto deberías cobrar?</p>
              <p className="tabular mt-1 text-4xl font-extrabold sm:text-5xl">{formatMoney(example.price)}</p>
            </div>
            <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {[
                ["Te cuesta", formatMoney(example.totalCosts)],
                ["Tu ganancia por cada venta", formatMoney(example.netProfit)],
                ["Margen real", formatPercent(example.marginPct)],
              ].map(([label, value]) => (
                <div key={label} className="p-5 text-center">
                  <p className="text-sm text-muted">{label}</p>
                  <p className="tabular mt-1 text-xl font-bold text-brand-900">{value}</p>
                </div>
              ))}
            </div>
          </Card>
        </section>

        <section id="comprar" className="mx-auto max-w-xl px-5 py-12">
          <Card className="border-brand-500/40">
            <CardHeader className="items-center text-center">
              <CardTitle className="text-2xl">Mi Rentabilidad</CardTitle>
              {showListPrice && listPrice !== null && (
                <p className="tabular text-2xl font-semibold text-muted">
                  <span className="sr-only">Precio anterior: </span>
                  <s>{formatMoney(listPrice).replace(",00", "")}</s>
                </p>
              )}
              <p className="tabular text-5xl font-extrabold text-brand-900">{formatMoney(price).replace(",00", "")}</p>
              <p className="text-sm font-semibold text-brand-500">Pago único · acceso de por vida</p>
            </CardHeader>
            <CardContent>
              <ul className="mb-6 space-y-2 text-sm text-muted">
                <li>✔ Calculadora de precios, ganancia y ventas</li>
                <li>✔ Simulador de descuentos</li>
                <li>✔ Tus productos guardados y privados</li>
                <li>✔ Sin cuotas mensuales</li>
              </ul>
              <BuyForm priceLabel={formatMoney(price).replace(",00", "")} />
            </CardContent>
          </Card>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-12">
          <h2 className="mb-6 text-center text-3xl font-bold text-brand-900">Preguntas frecuentes</h2>
          <div className="space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="group rounded-xl border border-line bg-white p-5 shadow-card">
                <summary className="cursor-pointer list-none font-semibold text-brand-900">{f.q}</summary>
                <p className="mt-3 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted sm:flex-row">
          <Logo />
          <p>Tu negocio, tus números.</p>
          <div className="flex gap-4">
            <Link href="/terminos" className="hover:underline">Condiciones de uso</Link>
            <Link href="/privacidad" className="hover:underline">Privacidad</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
