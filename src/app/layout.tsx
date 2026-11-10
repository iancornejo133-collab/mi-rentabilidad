import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Mi Rentabilidad — Tu negocio, tus números.", template: "%s · Mi Rentabilidad" },
  description:
    "Calculá tus precios, conocé tus costos y descubrí tu ganancia real. Pago único, sin suscripción mensual.",
};

export const viewport: Viewport = { themeColor: "#174D35", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
