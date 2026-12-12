import { supabase } from "@/lib/supabase";
import SegmentBuilder from "@/components/SegmentBuilder";
import { fecha } from "@/lib/format";

export const dynamic = "force-dynamic";

const TRIGGER = { roles: ["publico", "visitante", "candidato"], etapas: ["asistente", "repetidor"], canal: "email" };

function describir(c: Record<string, unknown>) {
  const partes: string[] = [];
  if (Array.isArray(c.roles) && c.roles.length) partes.push(`rol: ${c.roles.join(", ")}`);
  if (Array.isArray(c.etapas) && c.etapas.length) partes.push(`etapa: ${c.etapas.join(", ")}`);
  if (c.compro !== undefined) partes.push(c.compro ? "ha comprado" : "no ha comprado");
  if (c.evento_abierto !== undefined) partes.push(c.evento_abierto ? "vino a evento abierto" : "no vino a evento abierto");
  if (c.gasto_min !== undefined) partes.push(`gasto ≥ ${c.gasto_min} €`);
  if (c.top_gasto_pct !== undefined) partes.push(`top ${c.top_gasto_pct} % por gasto`);
  partes.push(`canal: ${c.canal ?? "email"}`);
  return partes.join(" · ");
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
      <h1 className="text-2xl font-semibold">Segmentos</h1>
      <p className="max-w-3xl text-sm text-zinc-600">
        Un segmento es una <strong>regla</strong>, no una lista. Al guardarlo se guarda la definición; cada vez que
        se abre se vuelve a calcular, así que el número cambia si cambian los datos.
      </p>

      <SegmentBuilder />

      <section className="space-y-2">
        <h2 className="font-medium">Segmentos guardados</h2>
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 text-left text-zinc-600">
              <tr><th className="px-3 py-2">Segmento</th><th className="px-3 py-2">Regla</th><th className="px-3 py-2">Personas ahora</th><th className="px-3 py-2"></th></tr>
            </thead>
            <tbody>
              {(segs ?? []).map((s, i) => (
                <tr key={s.segmento_id} className="border-t border-zinc-100 align-top">
                  <td className="px-3 py-2">
                    <div className="font-medium">{s.nombre}</div>
                    {s.descripcion && <div className="text-xs text-zinc-500">{s.descripcion}</div>}
                    <div className="text-xs text-zinc-400">creado {fecha(s.created_at)}</div>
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
        <h2 className="font-medium">Trigger de journey: «Se abre la venta de la nueva función»</h2>
        <ul className="list-disc space-y-1 pl-5 text-zinc-700">
          <li><strong>Evento que lo inicia:</strong> el día que se abre la venta de entradas del próximo musical.</li>
          <li><strong>Quién entra:</strong> público, visitantes y candidatos que esta temporada vinieron a algo o compraron (etapa asistente o repetidor), con permiso y email. Ahora mismo: <strong>{entran.length}</strong> personas.</li>
          <li><strong>Quién queda fuera:</strong> quien no ha dado permiso, menores sin autorización del tutor, participantes y equipo (reciben la info por el grupo interno) y quien ya haya comprado para la nueva función.</li>
          <li><strong>Grupo de control:</strong> el 10 % que no recibe el email (ID acabado en 0): <strong>{control}</strong> personas. Así sabemos si el email hace que se compre más o si habrían comprado igual.</li>
          <li><strong>Cómo sabremos si ha funcionado:</strong> % de compra a los 14 días en quienes recibieron el email frente al grupo de control.</li>
        </ul>
      </section>
    </div>
  );
}
