import { supabase } from "@/lib/supabase";
import { pct } from "@/lib/format";
import RevisionCola, { type Rev } from "@/components/RevisionCola";

export const dynamic = "force-dynamic";

const ARREGLO: Record<string, string> = {
  "Hojas de firmas": "Pasar del papel a un formulario en tablet o un QR en la entrada: con email obligatorio y móvil con formato fijo. Es la fuente que más filas mete y la única sin email.",
  "Venta de entradas": "Pedir el móvil (hoy es opcional) y confirmar el email. La casilla de newsletter debe venir sin marcar: si viene marcada, ese permiso no es válido.",
  "Formulario del casting": "Validar el formato del móvil y avisar si la persona ya se apuntó (evita los reenvíos con otro email).",
  "Lista del equipo": "Sin problemas: es pequeña y la mantiene la coordinación.",
};

export default async function Calidad() {
  const [{ data: kpis }, { data: rev }, { data: sinRes }, { data: fuentes }] = await Promise.all([
    supabase.from("calidad_datos").select("*").order("orden"),
    supabase.from("revision_detalle").select("*").order("revision_id"),
    supabase.from("filas_sin_resolver").select("*"),
    supabase.from("an_calidad_fuente").select("*"),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Calidad de datos</h1>
        <p className="text-sm text-zinc-600">Cada número se calcula en vivo desde la base de datos.</p>
      </div>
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
        <h2 className="text-lg font-medium">¿Qué fuente mete más errores?</h2>
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 text-left text-zinc-600">
              <tr><th className="px-3 py-2">Fuente</th><th className="px-3 py-2">Filas</th><th className="px-3 py-2">Email válido</th><th className="px-3 py-2">Emails mal escritos</th>
                <th className="px-3 py-2">Móvil válido</th><th className="px-3 py-2">Móviles con formato raro</th><th className="px-3 py-2">Nombres inútiles</th>
                <th className="px-3 py-2">Duplicados</th><th className="px-3 py-2">Sin resolver</th></tr>
            </thead>
            <tbody>
              {(fuentes ?? []).map((f) => (
                <tr key={f.fuente} className="border-t border-zinc-100 align-top">
                  <td className="px-3 py-2 font-medium">{f.fuente}</td><td className="px-3 py-2">{f.filas}</td>
                  <td className="px-3 py-2">{f.pct_email_valido == null ? "no recoge email" : `${f.pct_email_valido} %`}</td>
                  <td className="px-3 py-2">{f.emails_mal_escritos ?? "—"}</td>
                  <td className="px-3 py-2">{f.pct_movil_valido} %</td><td className="px-3 py-2">{f.moviles_con_formato_raro}</td>
                  <td className="px-3 py-2">{f.nombres_inutilizables}</td><td className="px-3 py-2">{f.duplicados_exactos}</td>
                  <td className="px-3 py-2">{f.sin_resolver}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          {(fuentes ?? []).map((f) => (
            <p key={f.fuente} className="rounded bg-sky-50 px-3 py-2 text-sm text-sky-900"><strong>{f.fuente}:</strong> {ARREGLO[f.fuente]}</p>
          ))}
        </div>
        <p className="text-xs text-zinc-500">«Emails mal escritos» = con mayúsculas o espacios. «Móviles con formato raro» = no son 9 cifras seguidas (espacios, guiones, +34...). El CRM los limpia, pero cuanto mejor llegan, menos se pierde.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">Cola de revisión</h2>
        <p className="text-sm text-zinc-600">
          Casos que el CRM no se atreve a decidir solo. Al pulsar un botón la decisión se guarda aparte, así que se
          mantiene aunque se vuelva a ejecutar la regla de identidad.
        </p>
        <RevisionCola filas={(rev ?? []) as Rev[]} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">Filas sin resolver ({(sinRes ?? []).length})</h2>
        <ul className="text-sm text-zinc-700">
          {(sinRes ?? []).map((f) => (
            <li key={f.fuente + f.fila_id} className="font-mono text-xs">{f.fuente} · {f.fila_id} · {f.nombre ?? "(sin nombre)"}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
