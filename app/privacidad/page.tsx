import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { pct, ROL_LABEL } from "@/lib/format";
import Barra from "@/components/Barra";

export const dynamic = "force-dynamic";

const FUENTE: Record<string, string> = {
  casting: "Formulario del casting", entradas: "Casilla de newsletter al comprar", asistencia: "Hoja de firmas (quiere recibir info)",
  equipo: "Equipo", "sin permiso": "Sin permiso",
};

export default async function Privacidad() {
  const [{ data: r }, { data: lista }, { data: cf }] = await Promise.all([
    supabase.from("an_privacidad_resumen").select("*").maybeSingle(),
    supabase.from("an_privacidad_lista").select("*"),
    supabase.from("an_consent_fuente").select("*"),
  ]);
  const s = r ?? {};
  const tarjetas = [
    { t: "Personas con permiso para escribirles", v: s.con_permiso, d: s.personas },
    { t: "Menores sin autorización del tutor", v: s.menores_sin_autorizacion, d: s.menores },
    { t: "Participantes que NO pueden salir en fotos", v: s.participantes_sin_imagen, d: s.participantes },
    { t: "Personas sin ninguna forma de contacto", v: s.sin_canal, d: s.personas },
  ];
  const maxCf = Math.max(...(cf ?? []).map((x) => Number(x.personas)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Privacidad y permisos</h1>
        <p className="max-w-3xl text-sm text-zinc-600">
          Para el equipo de comunicación: a quién se puede escribir, quién no puede salir en fotos y qué menores
          necesitan la firma de sus padres. La discapacidad no se guarda en el CRM: es un dato de salud y no hace falta
          para nada de esto.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {tarjetas.map((x) => (
          <div key={x.t} className="rounded-lg border border-zinc-200 bg-white p-4">
            <div className="text-sm text-zinc-500">{x.t}</div>
            <div className="mt-1 text-3xl font-semibold">{x.v ?? 0}</div>
            <div className="text-xs text-zinc-500">de {x.d ?? 0} ({pct(Number(x.v ?? 0), Number(x.d ?? 0))})</div>
          </div>
        ))}
      </div>

      <section className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="font-medium">Ojo antes de publicar o escribir ({(lista ?? []).length})</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500"><tr><th className="py-1">Persona</th><th>Rol</th><th>Aviso</th></tr></thead>
          <tbody>
            {(lista ?? []).map((p) => (
              <tr key={p.persona_id} className="border-t border-zinc-100">
                <td className="py-1"><Link className="underline" href={`/personas/${p.persona_id}`}>{p.nombre_mostrar}</Link>{p.es_menor && <span className="ml-1 text-xs text-zinc-500">(menor)</span>}</td>
                <td>{ROL_LABEL[p.rol_principal] ?? p.rol_principal}{p.area ? ` · ${p.area}` : ""}</td>
                <td className="text-red-700">{p.aviso}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="font-medium">¿Dónde nos dio permiso la gente?</h2>
        {(cf ?? []).map((x) => (
          <div key={x.fuente} className="grid grid-cols-[16rem_1fr] items-center gap-2 text-sm">
            <span>{FUENTE[x.fuente] ?? x.fuente}</span>
            <Barra valor={Number(x.personas)} max={maxCf} color={x.fuente === "sin permiso" ? "bg-zinc-400" : "bg-emerald-500"} />
          </div>
        ))}
        <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
          💡 El formulario del casting es la fuente que más permisos consigue. En las hojas de firmas se pierde mucho:
          si se pasan a formulario con la casilla de permiso, crece la base a la que se puede escribir.
        </p>
      </section>
    </div>
  );
}
