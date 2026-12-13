import { supabase } from "@/lib/supabase";
import SegmentBuilder from "@/components/SegmentBuilder";
import { fecha, tr, ROL_LABEL, ETAPA_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

const TRIGGER = { roles: ["publico", "visitante", "candidato"], etapas: ["asistente", "repetidor"], canal: "email" };

const TIPO_LABEL: Record<string, string> = { participantes: "Participants", publico: "Audience & visitors", candidatos: "Candidates" };

function describir(c: Record<string, unknown>) {
  const p: string[] = [];
  const lista = (k: string, t: string, f: (x: string) => string = tr) => { if (Array.isArray(c[k]) && (c[k] as unknown[]).length) p.push(`${t}: ${(c[k] as string[]).map(f).join(", ")}`); };
  const tri = (k: string, si: string, no: string) => { if (c[k] !== undefined) p.push(c[k] ? si : no); };
  if (c.tipo) p.push(TIPO_LABEL[c.tipo as string] ?? String(c.tipo));
  lista("roles", "role", (r) => ROL_LABEL[r] ?? r); lista("etapas", "stage", (e) => ETAPA_LABEL[e] ?? e); lista("areas", "area"); lista("resultados", "result");
  lista("areas_interes", "interest"); lista("canales_casting", "heard via"); lista("canales_compra", "buys at"); lista("origenes", "found us via");
  if (c.asistencia_min !== undefined) p.push(`attendance ≥ ${c.asistencia_min}%`);
  if (c.asistencia_max !== undefined) p.push(`attendance ≤ ${c.asistencia_max}%`);
  tri("en_riesgo", "at risk", "not at risk"); tri("baja", "dropped out", "active");
  if (c.embajador_min !== undefined) p.push(`brought ≥ ${c.embajador_min} tickets`);
  if (c.embajador_max !== undefined) p.push(Number(c.embajador_max) === 0 ? "nobody used their code" : `brought ≤ ${c.embajador_max} tickets`);
  tri("compro", "has bought", "has not bought"); tri("evento_abierto", "came to an open event", "did not come to an open event");
  if (c.funciones_min !== undefined) p.push(`≥ ${c.funciones_min} shows`);
  if (c.gasto_min !== undefined) p.push(`spend ≥ €${c.gasto_min}`);
  if (c.top_gasto_pct !== undefined) p.push(`top ${c.top_gasto_pct}% by spend`);
  tri("por_codigo", "with a participant's code", "without a code"); tri("menor", "under 18", "18 or over");
  tri("derechos_imagen", "with image rights", "without image rights");
  p.push(`channel: ${c.canal === "movil" ? "mobile" : "email"}`);
  return p.join(" · ");
}

export default async function Segmentos() {
  const { data: segs } = await supabase.from("segmento").select("*").order("segmento_id");
  const conteos = await Promise.all(
    (segs ?? []).map(async (s) => (await supabase.rpc("contar_segmento", { c: s.criterios })).data as number),
  );
  const { data: trig } = await supabase.rpc("audiencia_segmento", { c: TRIGGER });
  const entran = (trig ?? []) as { persona_id: number }[];
  const control = entran.filter((p) => p.persona_id % 10 === 0).length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Segments</h1>
      <p className="max-w-3xl text-sm text-zinc-600">
        A segment is a <strong>rule</strong>, not a list. Saving it saves the definition; every time it is opened it
        is recalculated, so the number changes when the data changes.
      </p>

      <SegmentBuilder />

      <section className="space-y-2">
        <h2 className="font-medium">Saved segments</h2>
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 text-left text-zinc-600">
              <tr><th className="px-3 py-2">Segment</th><th className="px-3 py-2">Rule</th><th className="px-3 py-2">People now</th><th className="px-3 py-2"></th></tr>
            </thead>
            <tbody>
              {(segs ?? []).map((s, i) => (
                <tr key={s.segmento_id} className="border-t border-zinc-100 align-top">
                  <td className="px-3 py-2">
                    <div className="font-medium">{s.nombre}</div>
                    {s.descripcion && <div className="text-xs text-zinc-500">{s.descripcion}</div>}
                    <div className="text-xs text-zinc-400">created {fecha(s.created_at)}</div>
                  </td>
                  <td className="px-3 py-2 text-xs text-zinc-600">{describir(s.criterios)}</td>
                  <td className="px-3 py-2 text-lg font-semibold">{conteos[i] ?? "—"}</td>
                  <td className="px-3 py-2">
                    <a className="underline" href={`/segmentos/export?id=${s.segmento_id}`}>CSV</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4 text-sm">
        <h2 className="font-medium">Journey trigger: «Tickets go on sale for the new show»</h2>
        <ul className="list-disc space-y-1 pl-5 text-zinc-700">
          <li><strong>Event that starts it:</strong> the day tickets go on sale for the next musical.</li>
          <li><strong>Who enters:</strong> audience, visitors and candidates who came to something or bought this season (stage Attendee or Repeat), with permission and an email. Right now: <strong>{entran.length}</strong> people.</li>
          <li><strong>Who is excluded:</strong> anyone without permission, under-18s without guardian authorisation, participants and team (they get the news through the internal group), and anyone who has already bought for the new show.</li>
          <li><strong>Control group:</strong> the 10% who do not get the email (ID ending in 0): <strong>{control}</strong> people. That tells us whether the email makes people buy more or whether they would have bought anyway.</li>
          <li><strong>How we will know it worked:</strong> purchase rate at 14 days among those who got the email vs the control group.</li>
        </ul>
      </section>
    </div>
  );
}
