import { supabase } from "@/lib/supabase";
import { pct, FUENTE_LABEL } from "@/lib/format";
import RevisionCola, { type Rev } from "@/components/RevisionCola";

export const dynamic = "force-dynamic";

const ARREGLO: Record<string, string> = {
  "Sign-in sheets": "Move from paper to a tablet form or a QR code at the door, with a required email and a fixed mobile format. It is the source with the most rows and the only one with no email.",
  "Ticket sales": "Ask for the mobile (optional today) and confirm the email. The newsletter box must come unticked: if it is pre-ticked, that permission is not valid.",
  "Casting form": "Validate the mobile format and warn if the person has already applied (avoids resubmissions with another email).",
  "Team list": "No problems: it is small and kept by the coordination team.",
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
        <h1 className="text-2xl font-semibold">Data quality</h1>
        <p className="text-sm text-zinc-600">Every number is calculated live from the database.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(kpis ?? []).map((k) => (
          <div key={k.orden} className="rounded-lg border border-zinc-200 bg-white p-4">
            <div className="text-sm text-zinc-500">{k.indicador}</div>
            <div className="mt-1 text-3xl font-semibold">{pct(k.valor, k.denominador)}</div>
            <div className="text-sm">{Number(k.valor).toLocaleString("en-GB")} of {Number(k.denominador).toLocaleString("en-GB")}</div>
            <div className="mt-2 text-xs text-zinc-500">{k.explicacion}</div>
          </div>
        ))}
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">Which source brings in the most errors?</h2>
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 text-left text-zinc-600">
              <tr><th className="px-3 py-2">Source</th><th className="px-3 py-2">Rows</th><th className="px-3 py-2">Valid email</th><th className="px-3 py-2">Badly typed emails</th>
                <th className="px-3 py-2">Valid mobile</th><th className="px-3 py-2">Mobiles in odd formats</th><th className="px-3 py-2">Unusable names</th>
                <th className="px-3 py-2">Duplicates</th><th className="px-3 py-2">Unresolved</th></tr>
            </thead>
            <tbody>
              {(fuentes ?? []).map((f) => (
                <tr key={f.fuente} className="border-t border-zinc-100 align-top">
                  <td className="px-3 py-2 font-medium">{f.fuente}</td><td className="px-3 py-2">{f.filas}</td>
                  <td className="px-3 py-2">{f.pct_email_valido == null ? "does not collect email" : `${f.pct_email_valido}%`}</td>
                  <td className="px-3 py-2">{f.emails_mal_escritos ?? "—"}</td>
                  <td className="px-3 py-2">{f.pct_movil_valido}%</td><td className="px-3 py-2">{f.moviles_con_formato_raro}</td>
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
        <p className="text-xs text-zinc-500">«Badly typed emails» = with capitals or spaces. «Mobiles in odd formats» = not 9 digits in a row (spaces, dashes, +34...). The CRM cleans them, but the cleaner they arrive, the less is lost.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">Review queue</h2>
        <p className="text-sm text-zinc-600">
          Cases the CRM will not decide on its own. When you press a button, the decision is stored separately, so it
          survives if the identity rule is run again.
        </p>
        <RevisionCola filas={(rev ?? []) as Rev[]} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">Unresolved rows ({(sinRes ?? []).length})</h2>
        <ul className="text-sm text-zinc-700">
          {(sinRes ?? []).map((f) => (
            <li key={f.fuente + f.fila_id} className="font-mono text-xs">{FUENTE_LABEL[f.fuente] ?? f.fuente} · {f.fila_id} · {f.nombre ?? "(no name)"}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
