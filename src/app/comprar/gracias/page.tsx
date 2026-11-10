import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Gracias por tu compra" };

export default function ThanksPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <Logo className="mb-8" />
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">¡Gracias! Estamos confirmando tu pago.</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted">
          <p>
            Cuando Mercado Pago confirme el pago, te enviamos un email con el enlace para crear tu contraseña. Suele tardar
            pocos minutos. Revisá también la carpeta de spam.
          </p>
          <p>El acceso se habilita solo después de esa confirmación, nunca por volver a esta página.</p>
          <p>
            Si ya tenías cuenta, ingresá con tu email de siempre. Si no te llega nada, podés usar “Olvidé mi contraseña” con el
            email de compra.
          </p>
          <Button asChild size="lg" className="w-full">
            <Link href="/login">Ir a ingresar</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
