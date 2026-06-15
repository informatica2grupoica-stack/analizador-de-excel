import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Analizador de Oportunidades | Dashboard de Seguimiento",
  description:
    "Analiza tus planillas de seguimiento de oportunidades: KPIs, rendimiento por responsable, pipeline de etiquetas y reportes imprimibles.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen text-slate-800 antialiased">
        {children}
      </body>
    </html>
  );
}
