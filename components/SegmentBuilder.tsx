"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { ETAPAS, ROLES, ROL_LABEL, eur } from "@/lib/format";

type Tipo = "participantes" | "publico" | "candidatos" | "todos";
type C = Record<string, unknown> & { canal: "email" | "movil"; tipo?: string };

const TIPOS: { id: Tipo; label: string; ayuda: string }[] = [
  { id: "participantes", label: "Participantes", ayuda: "Los 30 jóvenes del musical: asistencia, área, abandono, público que traen." },
  { id: "publico", label: "Público y visitantes", ayuda: "Quien compra entradas o viene a eventos abiertos (sin participantes ni equipo)." },
  { id: "candidatos", label: "Candidatos al casting", ayuda: "Se apuntaron al casting pero no forman parte del musical." },
  { id: "todos", label: "Todos", ayuda: "Toda la base, por rol y etapa." },
];

export const AREAS = ["Interpretación", "Canto", "Baile", "Dirección y ayudantía", "Producción", "Vestuario y caracterización",
  "Escenografía", "Iluminación y sonido", "Comunicación", "Guion y adaptación", "Música (banda)"];
const CANALES_CASTING = ["Instagram", "TikTok", "Universidad", "Amigo/a", "Fundación / asociación", "FP", "Evento o charla"];
const CANALES_COMPRA = ["Web", "Móvil", "Taquilla"];
const ORIGENES = ["Invitación de un participante", "Ensayo abierto o taller", "Instagram", "TikTok", "Universidad", "Amigo/a",
  "Fundación / asociación", "FP", "Evento o charla", "No lo sabemos (compró entrada sin código)"];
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
        <option value="">Da igual</option><option value="si">Sí</option><option value="no">No</option>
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
    if (!nombre.trim()) { setMsg("Ponle un nombre al segmento."); return; }
    const { error } = await supabase.from("segmento").insert({ nombre: nombre.trim(), criterios });
    setMsg(error ? `Error: ${error.message}` : "Guardado. Se guarda la regla, no la lista.");
    if (!error) { setNombre(""); router.refresh(); }
  }

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
      <h2 className="font-medium">Crear un segmento</h2>

      <div>
        <div className="text-sm text-zinc-500">1. ¿A quién quieres hablar?</div>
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

      <div className="text-sm text-zinc-500">2. Afina con lo que tiene sentido para ese grupo</div>
      <div className="grid gap-4 md:grid-cols-2">
        {tipo === "participantes" && (<>
          {grupo("Área (vacío = todas)", checks("areas", AREAS.filter((a) => a !== "Música (banda)"), (a) => a))}
          {num("asistencia_min", "Asistencia a ensayos mínima (%)", 0, 100)}
          {num("asistencia_max", "Asistencia a ensayos máxima (%)", 0, 100)}
          {tri("en_riesgo", "En riesgo (menos de 5 de los últimos 8 ensayos)")}
          {tri("baja", "Se ha dado de baja")}
          {num("embajador_min", "Entradas que ha traído con su código (mínimo)")}
          {tri("menor", "Es menor de edad")}
          {tri("derechos_imagen", "Ha dado derechos de imagen")}
        </>)}

        {tipo === "publico" && (<>
          {grupo("Rol (vacío = todos menos participantes y equipo)", checks("roles", ["publico", "visitante", "candidato"], (r) => ROL_LABEL[r]))}
          {tri("compro", "Ha comprado entradas")}
          {tri("evento_abierto", "Ha venido a un ensayo abierto o taller")}
          {num("funciones_min", "Nº de funciones distintas (mínimo)")}
          {num("gasto_min", "Gasto total mínimo (€)")}
          {num("top_gasto_pct", "Solo el top X % por gasto", 1, 100)}
          {tri("por_codigo", "Compró con el código de un participante")}
          {grupo("Dónde compra (vacío = da igual)", checks("canales_compra", CANALES_COMPRA, (x) => x))}
          {grupo("Cómo nos conoció (vacío = da igual)", checks("origenes", ORIGENES, (x) => x))}
        </>)}

        {tipo === "candidatos" && (<>
          {grupo("Resultado del casting (vacío = los dos)", checks("resultados", RESULTADOS, (x) => x))}
          {grupo("Área que le interesaba", checks("areas_interes", AREAS, (x) => x))}
          {grupo("Cómo nos conoció", checks("canales_casting", CANALES_CASTING, (x) => x))}
          {tri("compro", "Aun así compró entradas")}
          {tri("menor", "Es menor de edad")}
        </>)}

        {tipo === "todos" && (<>
          {grupo("Rol (vacío = todos)", checks("roles", ROLES, (r) => ROL_LABEL[r]))}
          {grupo("Etapa (vacío = todas)", checks("etapas", ETAPAS, (e) => e))}
          {grupo("Cómo nos conoció (vacío = da igual)", checks("origenes", ORIGENES, (x) => x))}
        </>)}

        <label className="text-sm">
          <span className="text-zinc-500">Canal</span>
          <select className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1" value={c.canal}
            onChange={(e) => set("canal", e.target.value)}>
            <option value="email">Email</option><option value="movil">Móvil (SMS / WhatsApp)</option>
          </select>
        </label>
      </div>

      <div className="grid gap-3 rounded bg-zinc-100 p-3 md:grid-cols-[auto_1fr]">
        <div>
          <div className="text-3xl font-semibold">{count === null ? "…" : count === -1 ? "error" : count}</div>
          <div className="max-w-xs text-xs text-zinc-600">
            personas ahora mismo. Siempre se excluye a quien no ha dado permiso (y a menores sin autorización del tutor) y
            a quien no tiene el canal elegido. Ese filtro no se puede quitar.
          </div>
        </div>
        <ul className="text-sm">
          {muestra.map((p) => (
            <li key={p.persona_id}>
              <Link className="underline-offset-2 hover:underline" href={`/personas/${p.persona_id}`}>{p.nombre ?? `#${p.persona_id}`}</Link>
              <span className="text-zinc-500"> · {ROL_LABEL[p.rol] ?? p.rol}{Number(p.gasto_eur) > 0 ? ` · ${eur(Number(p.gasto_eur))}` : ""}</span>
            </li>
          ))}
          {count !== null && count > muestra.length && <li className="text-zinc-500">… y {count - muestra.length} más</li>}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre del segmento"
          className="w-64 rounded border border-zinc-300 px-3 py-2 text-sm" />
        <button onClick={guardar} className="rounded bg-zinc-900 px-4 py-2 text-sm text-white">Guardar regla</button>
        <a href={`/segmentos/export?c=${encodeURIComponent(JSON.stringify(criterios))}`}
          className="rounded border border-zinc-300 px-4 py-2 text-sm">Descargar CSV</a>
        {msg && <span className="text-sm text-zinc-600">{msg}</span>}
      </div>
    </div>
  );
}
