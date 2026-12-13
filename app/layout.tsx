import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Entre Bambalinas · CRM",
  description: "CRM de la compañía de teatro musical inclusivo Entre Bambalinas (datos inventados)",
};

const links = [
  { href: "/", label: "Inicio" },
  { href: "/personas", label: "Personas" },
  { href: "/analisis", label: "Análisis" },
  { href: "/segmentos", label: "Segmentos" },
  { href: "/privacidad", label: "Privacidad" },
  { href: "/calidad", label: "Calidad de datos" },
  { href: "/regla", label: "Regla de identidad" },
  { href: "/proyecto", label: "Sobre el proyecto" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-zinc-50 text-zinc-900 antialiased">
        <header className="border-b border-zinc-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="font-semibold">🎭 Entre Bambalinas · CRM</Link>
            <nav className="flex flex-wrap gap-4 text-sm text-zinc-600">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-zinc-900">{l.label}</Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-zinc-500">
          Todos los datos son inventados. Proyecto individual · Data Driven Marketing · ESIC.
        </footer>
      </body>
    </html>
  );
}
