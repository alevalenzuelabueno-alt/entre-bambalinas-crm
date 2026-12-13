import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ConsentBadge from "@/components/ConsentBadge";
import { eur, fecha, FUENTE_LABEL, METODO_LABEL, ROL_LABEL, ETAPA_LABEL, TIPO_LABEL, tr, ciudad } from "@/lib/format";

export const dynamic = "force-dynamic";


export default async function FichaPersona({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pid = Number(id);
  if (!Number.isInteger(pid)) notFound();

  const { data: p } = await supabase.from("persona").select("*").eq("persona_id", pid).maybeSingle();
  if (!p) notFound();
  // a merged ID still works: it leads to the surviving person
  if (p.merged_into) redirect(`/personas/${p.merged_into}?desde=${pid}`);

  const [{ data: m }, { data: inter }, { data: links }, { data: part }, { data: muertos }, { data: rev }] = await Promise.all([
    supabase.from("persona_metricas").select("*").eq("persona_id", pid).maybeSingle(),
    supabase.from("interaccion").select("*").eq("persona_id", pid).order("fecha", { ascending: false }),
    supabase.from("persona_fuente_link").select("*").eq("persona_id", pid).order("fuente"),
    supabase.from("participacion").select("*").eq("persona_id", pid),
    supabase.from("persona").select("persona_id").eq("merged_into", pid),
    supabase.from("revision_pendiente").select("*").eq("persona_candidata_id", pid),
  ]);
  const { data: origen } = await supabase.from("persona_origen").select("origen, primer_contacto, fecha_primer_contacto").eq("persona_id", pid).maybeSingle();
  const { data: accion } = await supabase.from("persona_accion").select("accion, motivo").eq("persona_id", pid).maybeSingle();
  const { data: perfil } = await supabase.from("persona_perfil").select("en_riesgo, ensayos_ultimas_8, num_funciones, vino_por_codigo, resultado_casting, como_nos_conociste").eq("persona_id", pid).maybeSingle();

  const campos: [string, ReactNode][] = [
    ["CRM ID", `#${p.persona_id}`],
    ["How they found us", origen ? `${tr(origen.origen)} (${origen.primer_contacto ?? "—"}, ${fecha(origen.fecha_primer_contacto)})` : "—"],
    ["Email", p.email_norm ?? "—"],
    ["Mobile", p.telefono_norm ?? "—"],
    ["Town", ciudad(p.ciudad)],
    ["Date of birth", fecha(p.fecha_nacimiento)],
    ["Under 18", p.es_menor == null ? "—" : p.es_menor ? "Yes" : "No"],
    ["Guardian authorisation", p.autorizacion_tutor == null ? "—" : p.autorizacion_tutor ? "Yes" : "No"],
    ["Image rights", p.derechos_imagen ? "Yes" : "No"],
    ["Permission since", p.consent_fecha ? `${fecha(p.consent_fecha)} (${FUENTE_LABEL[p.consent_fuente] ?? p.consent_fuente})` : "—"],
  ];

  const metricas: [string, ReactNode][] = m
    ? [
        ["Rehearsals attended", `${m.num_ensayos} (${m.pct_asistencia_ensayos ?? 0}%)`],
        ["Open events as audience", m.num_eventos_abiertos],
        ["Purchases", m.num_compras],
        ["Tickets bought", m.num_entradas],
        ["Total spend", eur(m.gasto_eur)],
        ["Tickets brought with their code", m.entradas_traidas_con_su_codigo],
        ...(p.rol_principal === "participante" ? [["Last 8 rehearsals", `${perfil?.ensayos_ultimas_8 ?? 0} of 8${perfil?.en_riesgo ? " · ⚠ at risk" : ""}`] as [string, ReactNode]] : []),
        ...(perfil?.resultado_casting ? [["Casting", `${tr(perfil.resultado_casting)} · heard about us via ${tr(perfil.como_nos_conociste)}`] as [string, ReactNode]] : []),
        ...(m.num_compras > 0 ? [["Different shows", `${perfil?.num_funciones ?? 0}${perfil?.vino_por_codigo ? " · bought with a participant's code" : ""}`] as [string, ReactNode]] : []),
        ["First interaction", fecha(m.primera_interaccion)],
        ["Last interaction", fecha(m.ultima_interaccion)],
      ]
    : [];

  return (
    <div className="space-y-6">
      <Link href="/personas" className="text-sm text-zinc-500 hover:underline">← People</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{p.nombre_mostrar ?? "(no name)"}</h1>
        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800">{ROL_LABEL[p.rol_principal] ?? p.rol_principal}</span>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">{ETAPA_LABEL[p.etapa] ?? p.etapa}</span>
        <ConsentBadge ok={p.consent_comunicaciones} menor={p.es_menor} />
      </div>

      {accion && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-4">
          <div className="text-xs uppercase tracking-wide text-teal-700">Next action</div>
          <div className="text-lg font-medium text-teal-900">{accion.accion}</div>
          {accion.motivo && <div className="text-sm text-teal-800">{accion.motivo}</div>}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="mb-2 font-medium">Details</h2>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            {campos.map(([k, v]) => (<Fragment key={k}><dt className="text-zinc-500">{k}</dt><dd>{v}</dd></Fragment>))}
          </dl>
          {(part ?? []).map((pa) => (
            <p key={pa.participacion_id} className="mt-3 text-sm">
              🎭 <strong>{tr(pa.rol)}</strong> · {tr(pa.area)} · {pa.edicion}
              {pa.fecha_baja && <span className="ml-1 text-red-700">· dropped out (last rehearsal {fecha(pa.fecha_baja)})</span>}
            </p>
          ))}
        </section>
        <section className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="mb-2 font-medium">Calculated attributes</h2>
          <p className="mb-2 text-xs text-zinc-500">Calculated from the data; nobody types them in.</p>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            {metricas.map(([k, v]) => (<Fragment key={k}><dt className="text-zinc-500">{k}</dt><dd>{v}</dd></Fragment>))}
          </dl>
        </section>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="mb-2 font-medium">Sources joined into this person</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500"><tr><th className="py-1">Source</th><th>Original row</th><th>How it was joined</th><th>Confidence</th></tr></thead>
          <tbody>
            {(links ?? []).map((l) => (
              <tr key={l.link_id} className="border-t border-zinc-100">
                <td className="py-1">{FUENTE_LABEL[l.fuente] ?? l.fuente}</td>
                <td className="font-mono text-xs">{l.fuente === "entradas" ? `row ${l.fila_id}` : l.fila_id}</td>
                <td>{METODO_LABEL[l.metodo_match] ?? l.metodo_match}</td>
                <td>{l.score ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(muertos ?? []).length > 0 && (
          <p className="mt-2 text-sm text-zinc-600">
            IDs merged into this person (they still work and redirect here): {muertos!.map((d) => `#${d.persona_id}`).join(", ")}
          </p>
        )}
        {(rev ?? []).filter((r) => r.estado === "pendiente").length > 0 && (
          <p className="mt-2 text-sm text-amber-700">⚠ There are {(rev ?? []).filter((r) => r.estado === "pendiente").length} possible match(es) with this person waiting for review.</p>
        )}
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="mb-2 font-medium">Everything they have done ({inter?.length ?? 0})</h2>
        <ol className="space-y-1 text-sm">
          {(inter ?? []).map((i) => (
            <li key={i.interaccion_id} className="flex flex-wrap gap-x-3 border-t border-zinc-100 py-1">
              <span className="w-28 text-zinc-500">{fecha(i.fecha)}</span>
              <span className="font-medium">{TIPO_LABEL[i.tipo] ?? i.tipo}</span>
              <span className="text-zinc-600">{tr(i.detalle)}</span>
              {i.num_entradas != null && <span>{i.num_entradas} tickets · {eur(i.importe_eur)}</span>}
              <span className="text-xs text-zinc-400">({FUENTE_LABEL[i.fuente] ?? i.fuente})</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
