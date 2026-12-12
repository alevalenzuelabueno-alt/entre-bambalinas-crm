import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { pct } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Calidad() {
  const [{ data: kpis }, { data: rev }, { data: sinRes }] = await Promise.all([
    supabase.from("calidad_datos").select("*").order("orden"),
    supabase.from("revision_pendiente").select("*").order("revision_id"),
    supabase.from("filas_sin_resolver").select("*"),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Calidad de datos</h1>
      <p className="text-sm text-zinc-600">Cada número se calcula en vivo desde la base de datos (vista <code>calidad_datos</code>).</p>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(kpis ?? []).map((k) => (
          <div key={k.orden} className="rounded-lg border border-zinc-200 bg-white p-4">
            <div className="text-sm text-zinc-500">{k.indicador}</div>
            <div className="mt-1 text-3xl font-semibold">{pct(k.valor, k.denominador)}</div>
            <div className="text-sm">{Number(k.valor).toLocaleString("es-ES")} de {Number(k.denominador).toLocaleString("es-ES")}</div>
            <div className="mt-2 text-xs text-zinc-500">{k.explicacion}</div>
          </div>
        ))}
      </div>

      <section className="space-y-2">
        <h2 className="font-medium">Cola de revisión ({(rev ?? []).filter((r) => r.estado === "pendiente").length} pendientes · {(rev ?? []).filter((r) => r.estado === "fusionado").length} fusionadas automáticamente, para comprobar)</h2>
        <p className="text-sm text-zinc-600">Los «pendientes» son casos que el CRM no se atreve a decidir solo. Las «fusionadas» las unió por móvil y conviene echarles un vistazo.</p>
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 text-left text-zinc-600"><tr><th className="px-3 py-2">Fila</th><th className="px-3 py-2">Posible persona</th><th className="px-3 py-2">Motivo</th><th className="px-3 py-2">Estado</th></tr></thead>
            <tbody>
              {(rev ?? []).map((r) => (
                <tr key={r.revision_id} className="border-t border-zinc-100">
                  <td className="px-3 py-2 font-mono text-xs">{r.fuente} · {r.fila_id}</td>
                  <td className="px-3 py-2">{r.persona_candidata_id ? <Link className="underline" href={`/personas/${r.persona_candidata_id}`}>#{r.persona_candidata_id}</Link> : "—"}</td>
                  <td className="px-3 py-2 text-zinc-700">{r.motivo}</td>
                  <td className="px-3 py-2">{r.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Filas sin resolver ({(sinRes ?? []).length})</h2>
        <ul className="text-sm text-zinc-700">
          {(sinRes ?? []).map((f) => (
            <li key={f.fuente + f.fila_id} className="font-mono text-xs">{f.fuente} · {f.fila_id} · {f.nombre ?? "(sin nombre)"}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
