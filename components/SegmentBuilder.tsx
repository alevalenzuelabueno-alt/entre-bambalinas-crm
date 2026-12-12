"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ETAPAS, ROLES, ROL_LABEL } from "@/lib/format";

type Criterios = {
  roles?: string[];
  etapas?: string[];
  compro?: boolean;
  evento_abierto?: boolean;
  gasto_min?: number;
  top_gasto_pct?: number;
  canal: "email" | "movil";
};

const triEstado = (v: boolean | undefined) => (v === undefined ? "" : v ? "si" : "no");
const desdeTri = (v: string) => (v === "" ? undefined : v === "si");

export default function SegmentBuilder() {
  const router = useRouter();
  const [c, setC] = useState<Criterios>({ canal: "email" });
  const [count, setCount] = useState<number | null>(null);
  const [nombre, setNombre] = useState("");
  const [msg, setMsg] = useState("");

  const limpio = JSON.parse(JSON.stringify(c)); // quita los undefined

  useEffect(() => {
    let vivo = true;
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("contar_segmento", { c: limpio });
      if (vivo) setCount(error ? -1 : Number(data));
    }, 250);
    return () => { vivo = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(c)]);

  const toggle = (k: "roles" | "etapas", v: string) =>
    setC((prev) => {
      const set = new Set(prev[k] ?? []);
      if (set.has(v)) set.delete(v); else set.add(v);
      return { ...prev, [k]: [...set] };
    });

  async function guardar() {
    if (!nombre.trim()) { setMsg("Ponle un nombre al segmento."); return; }
    const { error } = await supabase.from("segmento").insert({ nombre: nombre.trim(), criterios: limpio });
    setMsg(error ? `Error: ${error.message}` : "Guardado. Se guarda la regla, no la lista.");
    if (!error) { setNombre(""); router.refresh(); }
  }

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
      <h2 className="font-medium">Crear un segmento</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <fieldset>
          <legend className="text-sm text-zinc-500">Rol (vacío = todos)</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <label key={r} className="flex items-center gap-1 text-sm">
                <input type="checkbox" checked={c.roles?.includes(r) ?? false} onChange={() => toggle("roles", r)} />
                {ROL_LABEL[r]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm text-zinc-500">Etapa (vacío = todas)</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {ETAPAS.map((e) => (
              <label key={e} className="flex items-center gap-1 text-sm">
                <input type="checkbox" checked={c.etapas?.includes(e) ?? false} onChange={() => toggle("etapas", e)} />
                {e}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="text-sm">
          <span className="text-zinc-500">¿Ha comprado entradas?</span>
          <select className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1"
            value={triEstado(c.compro)} onChange={(e) => setC({ ...c, compro: desdeTri(e.target.value) })}>
            <option value="">Da igual</option><option value="si">Sí</option><option value="no">No</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="text-zinc-500">¿Ha venido a un ensayo abierto o taller?</span>
          <select className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1"
            value={triEstado(c.evento_abierto)} onChange={(e) => setC({ ...c, evento_abierto: desdeTri(e.target.value) })}>
            <option value="">Da igual</option><option value="si">Sí</option><option value="no">No</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="text-zinc-500">Gasto mínimo (€)</span>
          <input type="number" min={0} className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1"
            value={c.gasto_min ?? ""} onChange={(e) => setC({ ...c, gasto_min: e.target.value === "" ? undefined : Number(e.target.value) })} />
        </label>
        <label className="text-sm">
          <span className="text-zinc-500">Solo el top X % por gasto</span>
          <input type="number" min={1} max={100} className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1"
            value={c.top_gasto_pct ?? ""} onChange={(e) => setC({ ...c, top_gasto_pct: e.target.value === "" ? undefined : Number(e.target.value) })} />
        </label>
        <label className="text-sm">
          <span className="text-zinc-500">Canal</span>
          <select className="mt-1 block w-full rounded border border-zinc-300 px-2 py-1"
            value={c.canal} onChange={(e) => setC({ ...c, canal: e.target.value as "email" | "movil" })}>
            <option value="email">Email</option><option value="movil">Móvil (SMS / WhatsApp)</option>
          </select>
        </label>
      </div>

      <div className="rounded bg-zinc-100 p-3">
        <div className="text-3xl font-semibold">{count === null ? "…" : count === -1 ? "error" : count}</div>
        <div className="text-sm text-zinc-600">
          personas en este segmento ahora mismo. Siempre se excluye a quien no ha dado permiso (y a los menores
          sin autorización del tutor) y a quien no tiene el canal elegido. Ese filtro no se puede quitar desde aquí.
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre del segmento"
          className="w-64 rounded border border-zinc-300 px-3 py-2 text-sm" />
        <button onClick={guardar} className="rounded bg-zinc-900 px-4 py-2 text-sm text-white">Guardar regla</button>
        <a href={`/segmentos/export?c=${encodeURIComponent(JSON.stringify(limpio))}`}
          className="rounded border border-zinc-300 px-4 py-2 text-sm">Descargar CSV</a>
        {msg && <span className="text-sm text-zinc-600">{msg}</span>}
      </div>
    </div>
  );
}
