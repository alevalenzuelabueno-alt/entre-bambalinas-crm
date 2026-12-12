import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { eur } from "@/lib/format";

export const dynamic = "force-dynamic";

type Filtro = (q: ReturnType<ReturnType<typeof supabase.from>["select"]>) => ReturnType<ReturnType<typeof supabase.from>["select"]>;

async function contar(tabla: string, filtro?: Filtro) {
  let q = supabase.from(tabla).select("*", { count: "exact", head: true });
  if (filtro) q = filtro(q);
  const { count } = await q;
  return count ?? 0;
}

export default async function Inicio() {
  const [personas, participantes, publico, conConsent, fusionadas] = await Promise.all([
    contar("persona", (q) => q.is("merged_into", null)),
    contar("persona", (q) => q.is("merged_into", null).eq("rol_principal", "participante")),
    contar("persona", (q) => q.is("merged_into", null).eq("rol_principal", "publico")),
    contar("persona", (q) => q.is("merged_into", null).eq("consent_comunicaciones", true)),
    contar("persona", (q) => q.not("merged_into", "is", null)),
  ]);
  // entradas desde la fuente original (incluye taquilla sin datos), contando cada pedido una sola vez
  const { data: filasEntradas } = await supabase.from("src_entradas").select("pedido_id, entradas_general, entradas_reducida, importe_total_eur");
  const pedidos = new Map((filasEntradas ?? []).map((e) => [e.pedido_id, e]));
  const entradas = [...pedidos.values()].reduce((s, e) => s + (e.entradas_general ?? 0) + (e.entradas_reducida ?? 0), 0);
  const recaudacion = [...pedidos.values()].reduce((s, e) => s + Number(e.importe_total_eur ?? 0), 0);

  const kpis = [
    { label: "Personas únicas", value: personas.toLocaleString("es-ES"), sub: `${fusionadas} fichas fusionadas` },
    { label: "Participantes", value: participantes, sub: "en Mamma Mia 2025-26" },
    { label: "Público", value: publico, sub: "compradores sin otro rol" },
    { label: "Aceptan comunicaciones", value: conConsent, sub: `de ${personas}` },
    { label: "Entradas vendidas", value: entradas, sub: `${pedidos.size} pedidos · 3 funciones` },
    { label: "Recaudación", value: eur(recaudacion), sub: "taquilla + web" },
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Una sola ficha por persona</h1>
        <p className="max-w-3xl text-zinc-700">
          Entre Bambalinas es una compañía de teatro musical donde jóvenes con y sin discapacidad intelectual
          montan juntos un musical completo (este curso, <em>Mamma Mia</em>). La misma gente vuelve una y otra
          vez: se apunta al casting, ensaya, viene a los ensayos abiertos, compra entradas para su familia... pero
          cada cosa se apunta en un sitio distinto (el formulario del casting, las hojas de firmas en papel y la
          plataforma de entradas). Sin un CRM, la compañía no sabe que la madre que compró seis entradas es la
          misma que firmó en el ensayo abierto, no puede ver quién está dejando de venir a los ensayos ni a
          quién puede escribir legalmente. Este CRM une esas fuentes en una sola ficha por persona, con un
          identificador propio, sus permisos y todo lo que ha hecho.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-lg border border-zinc-200 bg-white p-4">
            <div className="text-sm text-zinc-500">{k.label}</div>
            <div className="mt-1 text-2xl font-semibold">{k.value}</div>
            <div className="text-xs text-zinc-500">{k.sub}</div>
          </div>
        ))}
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        {[
          { href: "/personas", t: "Personas", d: "Busca a cualquiera y mira su ficha con todo lo que ha hecho." },
          { href: "/segmentos", t: "Segmentos", d: "Crea audiencias con reglas y mira cuánta gente entra al momento." },
          { href: "/calidad", t: "Calidad de datos", d: "Los 6 números que dicen cómo de sana está la base." },
          { href: "/regla", t: "Regla de identidad", d: "Cómo decide el CRM que dos filas son la misma persona." },
        ].map((c) => (
          <Link key={c.href} href={c.href} className="rounded-lg border border-zinc-200 bg-white p-4 hover:border-zinc-400">
            <div className="font-medium">{c.t} →</div>
            <div className="text-sm text-zinc-600">{c.d}</div>
          </Link>
        ))}
      </section>
    </div>
  );
}
