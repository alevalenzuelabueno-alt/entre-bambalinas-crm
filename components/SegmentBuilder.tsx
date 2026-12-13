"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { ETAPAS, ROLES, ROL_LABEL, ETAPA_LABEL, eur, tr } from "@/lib/format";

type Tipo = "participantes" | "publico" | "candidatos" | "todos";
type C = Record<string, unknown> & { canal: "email" | "movil"; tipo?: string };

const TIPOS: { id: Tipo; label: string; ayuda: string }[] = [
  { id: "participantes", label: "Participants", ayuda: "The 30 young people in the musical: attendance, area, drop-out, audience they bring." },
  { id: "publico", label: "Audience & visitors", ayuda: "People who buy tickets or come to open events (excluding participants and team)." },
  { id: "candidatos", label: "Casting candidates", ayuda: "Applied to the casting but are not part of the musical." },
  { id: "todos", label: "Everyone", ayuda: "The whole CRM, by role and stage." },
];

export const AREAS = ["Interpretación", "Canto", "Baile", "Dirección y ayudantía", "Producción", "Vestuario y caracterización",
  "Escenografía", "Iluminación y sonido", "Comunicación", "Guion y adaptación", "Música (banda)"];
const CANALES_CASTING = ["Instagram", "TikTok", "Universidad", "Amigo/a", "Fundación / asociación", "FP", "Evento o charla"];
const CANALES_COMPRA = ["Web", "Móvil", "Taquilla"];
const ORIGENES = ["Invited by a participant", "Open rehearsal or workshop", "Instagram", "TikTok", "Universidad", "Amigo/a",
  "Fundación / asociación", "FP", "Evento o charla", "Unknown (bought a ticket without a code)"];
const RESULTADOS = ["No seleccionado/a", "No se presentó"];

type Fila = { persona_id: number; nombre: string; rol: string; gasto_eur: number };

export default function SegmentBuilder() {
  const router = useRouter();
  const [tipo, setTipo] = useState<Tipo>("participantes");
  const [c, setC] = useState<C>({ canal: "email" });
  const [count, setCount] = useState<number | null>(null);
  const [muestra, setMuestra] = useState<Fila[]>([]);
  const [nombre, setNombre] = useState("");
  const [msg, setMsg] = useState("");

  const criterios: C = JSON.parse(JSON.stringify({ ...c, tipo: tipo === "todos" ? undefined : tipo }));

  useEffect(() => {
    let vivo = true;
    const t = setTimeout(async () => {
      const [{ data, error }, { data: filas }] = await Promise.all([
        supabase.rpc("contar_segmento", { c: criterios }),
        supabase.rpc("audiencia_segmento", { c: criterios }).limit(8),
      ]);
      if (!vivo) return;
      setCount(error ? -1 : Number(data));
      setMuestra((filas ?? []) as Fila[]);
    }, 250);
    return () => { vivo = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(criterios)]);

  const set = (k: string, v: unknown) => setC((prev) => ({ ...prev, [k]: v === "" ? undefined : v }));
  const toggle = (k: string, v: string) =>
    setC((prev) => {
      const s = new Set((prev[k] as string[] | undefined) ?? []);
      if (s.has(v)) s.delete(v); else s.add(v);
      return { ...prev, [k]: s.size ? [...s] : undefined };
    });
  const cambiarTipo = (t: Tipo) => { setTipo(t); setC({ canal: c.canal }); };

  const checks = (k: string, opciones: readonly string[], etiqueta: (o: string) => string = (o) => o) => (
    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
      {opciones.map((o) => (
        <label key={o} className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={((c[k] as string[] | undefined) ?? []).includes(o)} onChange={() => toggle(k, o)} />
          {etiqueta(o)}
        </label>
      ))}
    </div>
  );
  const tri = (k: string, label: string) => (
    <label className="text-sm">
      <span className="text-zinc-500">{label}</span>
      <select className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1"
        value={c[k] === undefined ? "" : c[k] ? "si" : "no"}
        onChange={(e) => set(k, e.target.value === "" ? "" : e.target.value === "si")}>
        <option value="">Any</option><option value="si">Yes</option><option value="no">No</option>
      </select>
    </label>
  );
  const num = (k: string, label: string, min = 0, max?: number) => (
    <label className="text-sm">
      <span className="text-zinc-500">{label}</span>
      <input type="number" min={min} max={max} className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1"
        value={(c[k] as number | undefined) ?? ""} onChange={(e) => set(k, e.target.value === "" ? "" : Number(e.target.value))} />
    </label>
  );
  const grupo = (titulo: string, children: ReactNode) => (
    <fieldset className="md:col-span-2"><legend className="text-sm text-zinc-500">{titulo}</legend>{children}</fieldset>
  );

  async function guardar() {
    if (!nombre.trim()) { setMsg("Give the segment a name."); return; }
    const { error } = await supabase.from("segmento").insert({ nombre: nombre.trim(), criterios });
    setMsg(error ? `Error: ${error.message}` : "Saved. The rule is saved, not the list.");
    if (!error) { setNombre(""); router.refresh(); }
  }

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
      <h2 className="font-medium">Create a segment</h2>

      <div>
        <div className="text-sm text-zinc-500">1. Who do you want to talk to?</div>
        <div className="mt-1 flex flex-wrap gap-2">
          {TIPOS.map((t) => (
            <button key={t.id} onClick={() => cambiarTipo(t.id)}
              className={`rounded-full border px-3 py-1 text-sm ${tipo === t.id ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300"}`}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-zinc-500">{TIPOS.find((t) => t.id === tipo)?.ayuda}</p>
      </div>

      <div className="text-sm text-zinc-500">2. Narrow it down with what makes sense for that group</div>
      <div className="grid gap-4 md:grid-cols-2">
        {tipo === "participantes" && (<>
          {grupo("Area (empty = all)", checks("areas", AREAS.filter((a) => a !== "Música (banda)"), tr))}
          {num("asistencia_min", "Minimum rehearsal attendance (%)", 0, 100)}
          {num("asistencia_max", "Maximum rehearsal attendance (%)", 0, 100)}
          {tri("en_riesgo", "At risk (fewer than 5 of the last 8 rehearsals)")}
          {tri("baja", "Has dropped out")}
          {num("embajador_min", "Tickets brought with their code (minimum)")}
          {tri("menor", "Is under 18")}
          {tri("derechos_imagen", "Has given image rights")}
        </>)}

        {tipo === "publico" && (<>
          {grupo("Role (empty = all except participants and team)", checks("roles", ["publico", "visitante", "candidato"], (r) => ROL_LABEL[r]))}
          {tri("compro", "Has bought tickets")}
          {tri("evento_abierto", "Has come to an open rehearsal or workshop")}
          {num("funciones_min", "Number of different shows (minimum)")}
          {num("gasto_min", "Minimum total spend (€)")}
          {num("top_gasto_pct", "Only the top X% by spend", 1, 100)}
          {tri("por_codigo", "Bought with a participant's code")}
          {grupo("Where they buy (empty = any)", checks("canales_compra", CANALES_COMPRA, tr))}
          {grupo("How they found us (empty = any)", checks("origenes", ORIGENES, tr))}
        </>)}

        {tipo === "candidatos" && (<>
          {grupo("Casting result (empty = both)", checks("resultados", RESULTADOS, tr))}
          {grupo("Area they were interested in", checks("areas_interes", AREAS, tr))}
          {grupo("How they heard about us", checks("canales_casting", CANALES_CASTING, tr))}
          {tri("compro", "Bought tickets anyway")}
          {tri("menor", "Is under 18")}
        </>)}

        {tipo === "todos" && (<>
          {grupo("Role (empty = all)", checks("roles", ROLES, (r) => ROL_LABEL[r]))}
          {grupo("Stage (empty = all)", checks("etapas", ETAPAS, (e) => ETAPA_LABEL[e]))}
          {grupo("How they found us (empty = any)", checks("origenes", ORIGENES, tr))}
        </>)}

        <label className="text-sm">
          <span className="text-zinc-500">Channel</span>
          <select className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1" value={c.canal}
            onChange={(e) => set("canal", e.target.value)}>
            <option value="email">Email</option><option value="movil">Mobile (SMS / WhatsApp)</option>
          </select>
        </label>
      </div>

      <div className="grid gap-3 rounded bg-zinc-100 p-3 md:grid-cols-[auto_1fr]">
        <div>
          <div className="text-3xl font-semibold">{count === null ? "…" : count === -1 ? "error" : count}</div>
          <div className="max-w-xs text-xs text-zinc-600">
            people right now. Anyone without permission (and under-18s without guardian authorisation) and anyone
            without the chosen channel is always excluded. That filter cannot be removed.
          </div>
        </div>
        <ul className="text-sm">
          {muestra.map((p) => (
            <li key={p.persona_id}>
              <Link className="underline-offset-2 hover:underline" href={`/personas/${p.persona_id}`}>{p.nombre ?? `#${p.persona_id}`}</Link>
              <span className="text-zinc-500"> · {ROL_LABEL[p.rol] ?? p.rol}{Number(p.gasto_eur) > 0 ? ` · ${eur(Number(p.gasto_eur))}` : ""}</span>
            </li>
          ))}
          {count !== null && count > muestra.length && <li className="text-zinc-500">… and {count - muestra.length} more</li>}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Segment name"
          className="w-64 rounded border border-zinc-300 px-3 py-2 text-sm" />
        <button onClick={guardar} className="rounded bg-zinc-900 px-4 py-2 text-sm text-white">Save rule</button>
        <a href={`/segmentos/export?c=${encodeURIComponent(JSON.stringify(criterios))}`}
          className="rounded border border-zinc-300 px-4 py-2 text-sm">Download CSV</a>
        {msg && <span className="text-sm text-zinc-600">{msg}</span>}
      </div>
    </div>
  );
}
