import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { pct, ROL_LABEL, tr } from "@/lib/format";
import Barra from "@/components/Barra";

export const dynamic = "force-dynamic";

const FUENTE: Record<string, string> = {
  casting: "Casting form", entradas: "Newsletter box when buying", asistencia: "Sign-in sheet (wants to receive info)",
  equipo: "Team", "sin permiso": "No permission",
};

export default async function Privacidad() {
  const [{ data: r }, { data: lista }, { data: cf }] = await Promise.all([
    supabase.from("an_privacidad_resumen").select("*").maybeSingle(),
    supabase.from("an_privacidad_lista").select("*"),
    supabase.from("an_consent_fuente").select("*"),
  ]);
  const s = r ?? {};
  const tarjetas = [
    { t: "People we have permission to contact", v: s.con_permiso, d: s.personas },
    { t: "Under-18s without guardian authorisation", v: s.menores_sin_autorizacion, d: s.menores },
    { t: "Participants who must NOT appear in photos", v: s.participantes_sin_imagen, d: s.participantes },
    { t: "People with no way to contact them", v: s.sin_canal, d: s.personas },
  ];
  const maxCf = Math.max(...(cf ?? []).map((x) => Number(x.personas)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Privacy and permissions</h1>
        <p className="max-w-3xl text-sm text-zinc-600">
          For the communications team: who can be contacted, who cannot appear in photos, and which under-18s need
          their parents&apos; signature. Disability is not stored in the CRM: it is health data and none of this needs it.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {tarjetas.map((x) => (
          <div key={x.t} className="rounded-lg border border-zinc-200 bg-white p-4">
            <div className="text-sm text-zinc-500">{x.t}</div>
            <div className="mt-1 text-3xl font-semibold">{x.v ?? 0}</div>
            <div className="text-xs text-zinc-500">of {x.d ?? 0} ({pct(Number(x.v ?? 0), Number(x.d ?? 0))})</div>
          </div>
        ))}
      </div>

      <section className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="font-medium">Check before publishing or messaging ({(lista ?? []).length})</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500"><tr><th className="py-1">Persona</th><th>Rol</th><th>Aviso</th></tr></thead>
          <tbody>
            {(lista ?? []).map((p) => (
              <tr key={p.persona_id} className="border-t border-zinc-100">
                <td className="py-1"><Link className="underline" href={`/personas/${p.persona_id}`}>{p.nombre_mostrar}</Link>{p.es_menor && <span className="ml-1 text-xs text-zinc-500">(under 18)</span>}</td>
                <td>{ROL_LABEL[p.rol_principal] ?? p.rol_principal}{p.area ? ` · ${tr(p.area)}` : ""}</td>
                <td className="text-red-700">{p.aviso}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="font-medium">Where did people give us permission?</h2>
        {(cf ?? []).map((x) => (
          <div key={x.fuente} className="grid grid-cols-[16rem_1fr] items-center gap-2 text-sm">
            <span>{FUENTE[x.fuente] ?? x.fuente}</span>
            <Barra valor={Number(x.personas)} max={maxCf} color={x.fuente === "sin permiso" ? "bg-zinc-400" : "bg-emerald-500"} />
          </div>
        ))}
        <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
          💡 The casting form is the source that collects the most permissions. Sign-in sheets lose a lot: moving them
          to a form with a permission box would grow the list of people we can contact.
        </p>
      </section>
    </div>
  );
}
