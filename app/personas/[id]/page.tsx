import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ConsentBadge from "@/components/ConsentBadge";
import { eur, fecha, METODO_LABEL, ROL_LABEL, TIPO_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

const FUENTE_LABEL: Record<string, string> = {
  casting: "Formulario del casting",
  asistencia: "Hoja de firmas",
  entradas: "Venta de entradas",
  equipo: "Lista del equipo",
};

export default async function FichaPersona({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pid = Number(id);
  if (!Number.isInteger(pid)) notFound();

  const { data: p } = await supabase.from("persona").select("*").eq("persona_id", pid).maybeSingle();
  if (!p) notFound();
  // un ID fusionado sigue funcionando: lleva a la persona superviviente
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
    ["ID del CRM", `#${p.persona_id}`],
    ["Cómo nos conoció", origen ? `${origen.origen} (${origen.primer_contacto ?? "—"}, ${fecha(origen.fecha_primer_contacto)})` : "—"],
    ["Email", p.email_norm ?? "—"],
    ["Móvil", p.telefono_norm ?? "—"],
    ["Ciudad", p.ciudad ?? "—"],
    ["Fecha de nacimiento", fecha(p.fecha_nacimiento)],
    ["Menor de edad", p.es_menor == null ? "—" : p.es_menor ? "Sí" : "No"],
    ["Autorización del tutor", p.autorizacion_tutor == null ? "—" : p.autorizacion_tutor ? "Sí" : "No"],
    ["Derechos de imagen", p.derechos_imagen ? "Sí" : "No"],
    ["Consentimiento desde", p.consent_fecha ? `${fecha(p.consent_fecha)} (${FUENTE_LABEL[p.consent_fuente] ?? p.consent_fuente})` : "—"],
  ];

  const metricas: [string, ReactNode][] = m
    ? [
        ["Ensayos a los que vino", `${m.num_ensayos} (${m.pct_asistencia_ensayos ?? 0} %)`],
        ["Eventos abiertos como público", m.num_eventos_abiertos],
        ["Compras", m.num_compras],
        ["Entradas compradas", m.num_entradas],
        ["Gasto total", eur(m.gasto_eur)],
        ["Entradas traídas con su código", m.entradas_traidas_con_su_codigo],
        ...(p.rol_principal === "participante" ? [["Últimos 8 ensayos", `${perfil?.ensayos_ultimas_8 ?? 0} de 8${perfil?.en_riesgo ? " · ⚠ en riesgo" : ""}`] as [string, ReactNode]] : []),
        ...(perfil?.resultado_casting ? [["Casting", `${perfil.resultado_casting} · nos conoció por ${perfil.como_nos_conociste}`] as [string, ReactNode]] : []),
        ...(m.num_compras > 0 ? [["Funciones distintas", `${perfil?.num_funciones ?? 0}${perfil?.vino_por_codigo ? " · compró con código de participante" : ""}`] as [string, ReactNode]] : []),
        ["Primera interacción", fecha(m.primera_interaccion)],
        ["Última interacción", fecha(m.ultima_interaccion)],
      ]
    : [];

  return (
    <div className="space-y-6">
      <Link href="/personas" className="text-sm text-zinc-500 hover:underline">← Personas</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{p.nombre_mostrar ?? "(sin nombre)"}</h1>
        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800">{ROL_LABEL[p.rol_principal] ?? p.rol_principal}</span>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">{p.etapa}</span>
        <ConsentBadge ok={p.consent_comunicaciones} menor={p.es_menor} />
      </div>

      {accion && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-4">
          <div className="text-xs uppercase tracking-wide text-teal-700">Próxima acción</div>
          <div className="text-lg font-medium text-teal-900">{accion.accion}</div>
          {accion.motivo && <div className="text-sm text-teal-800">{accion.motivo}</div>}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="mb-2 font-medium">Datos</h2>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            {campos.map(([k, v]) => (<Fragment key={k}><dt className="text-zinc-500">{k}</dt><dd>{v}</dd></Fragment>))}
          </dl>
          {(part ?? []).map((pa) => (
            <p key={pa.participacion_id} className="mt-3 text-sm">
              🎭 <strong>{pa.rol}</strong> · {pa.area} · {pa.edicion}
              {pa.fecha_baja && <span className="ml-1 text-red-700">· baja (último ensayo {fecha(pa.fecha_baja)})</span>}
            </p>
          ))}
        </section>
        <section className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="mb-2 font-medium">Atributos calculados</h2>
          <p className="mb-2 text-xs text-zinc-500">Se calculan a partir de los datos, nadie los escribe a mano.</p>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            {metricas.map(([k, v]) => (<Fragment key={k}><dt className="text-zinc-500">{k}</dt><dd>{v}</dd></Fragment>))}
          </dl>
        </section>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="mb-2 font-medium">Fuentes que se han unido en esta persona</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500"><tr><th className="py-1">Fuente</th><th>Fila original</th><th>Cómo se unió</th><th>Confianza</th></tr></thead>
          <tbody>
            {(links ?? []).map((l) => (
              <tr key={l.link_id} className="border-t border-zinc-100">
                <td className="py-1">{FUENTE_LABEL[l.fuente] ?? l.fuente}</td>
                <td className="font-mono text-xs">{l.fuente === "entradas" ? `fila ${l.fila_id}` : l.fila_id}</td>
                <td>{METODO_LABEL[l.metodo_match] ?? l.metodo_match}</td>
                <td>{l.score ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(muertos ?? []).length > 0 && (
          <p className="mt-2 text-sm text-zinc-600">
            IDs fusionados en esta persona (siguen funcionando y redirigen aquí): {muertos!.map((d) => `#${d.persona_id}`).join(", ")}
          </p>
        )}
        {(rev ?? []).filter((r) => r.estado === "pendiente").length > 0 && (
          <p className="mt-2 text-sm text-amber-700">⚠ Hay {(rev ?? []).filter((r) => r.estado === "pendiente").length} posible(s) coincidencia(s) con esta persona pendientes de revisar.</p>
        )}
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="mb-2 font-medium">Todo lo que ha hecho ({inter?.length ?? 0})</h2>
        <ol className="space-y-1 text-sm">
          {(inter ?? []).map((i) => (
            <li key={i.interaccion_id} className="flex flex-wrap gap-x-3 border-t border-zinc-100 py-1">
              <span className="w-28 text-zinc-500">{fecha(i.fecha)}</span>
              <span className="font-medium">{TIPO_LABEL[i.tipo] ?? i.tipo}</span>
              <span className="text-zinc-600">{i.detalle}</span>
              {i.num_entradas != null && <span>{i.num_entradas} entradas · {eur(i.importe_eur)}</span>}
              <span className="text-xs text-zinc-400">({FUENTE_LABEL[i.fuente] ?? i.fuente})</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
