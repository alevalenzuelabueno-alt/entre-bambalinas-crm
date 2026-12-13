import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Entre Bambalinas · CRM",
  description: "CRM for Entre Bambalinas, an inclusive musical theatre company (invented data)",
};

const links = [
  { href: "/", label: "Home" },
  { href: "/personas", label: "People" },
  { href: "/analisis", label: "Analysis" },
  { href: "/segmentos", label: "Segments" },
  { href: "/privacidad", label: "Privacy" },
  { href: "/calidad", label: "Data quality" },
  { href: "/regla", label: "Identity rule" },
  { href: "/proyecto", label: "About" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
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
          All data is invented. Individual project · Data Driven Marketing · ESIC.
        </footer>
      </body>
    </html>
  );
}
