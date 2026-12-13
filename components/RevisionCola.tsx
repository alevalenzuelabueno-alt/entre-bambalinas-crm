"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { ROL_LABEL, tr, FUENTE_LABEL } from "@/lib/format";

export type Rev = {
  revision_id: number; fuente: string; fila_id: string; motivo: string; estado: string;
  fila_nombre: string | null; fila_email: string | null; fila_movil: string | null; fila_detalle: string | null; fila_persona_id: number | null;
  persona_candidata_id: number; cand_nombre: string | null; cand_email: string | null; cand_movil: string | null; cand_rol: string | null;
};

const ESTADO: Record<string, string> = {
  pendiente: "Pending", fusionado: "Merged automatically", fusionado_manual: "Merged by hand", descartado: "Dismissed (different people)",
};

export default function RevisionCola({ filas }: { filas: Rev[] }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [msg, setMsg] = useState<Record<number, string>>({});
  const [ver, setVer] = useState<"pendiente" | "todas">("pendiente");

  async function decidir(id: number, decision: "fusionar" | "descartar") {
    setOcupado(id);
    const { data, error } = await supabase.rpc("resolver_revision", { p_revision_id: id, p_decision: decision });
    setMsg((m) => ({ ...m, [id]: error ? `Error: ${error.message}` : String(data) }));
    setOcupado(null);
    router.refresh();
  }

  const lista = ver === "pendiente" ? filas.filter((f) => f.estado === "pendiente") : filas;
  const dato = (n: string | null, e: string | null, m: string | null) =>
    [n ?? "(no name)", e, m].filter(Boolean).join(" · ");

  return (
    <div className="space-y-2">
      <div className="flex gap-2 text-sm">
        {(["pendiente", "todas"] as const).map((v) => (
          <button key={v} onClick={() => setVer(v)}
            className={`rounded-full border px-3 py-1 ${ver === v ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300"}`}>
            {v === "pendiente" ? `Pending (${filas.filter((f) => f.estado === "pendiente").length})` : `All (${filas.length})`}
          </button>
        ))}
      </div>
      {lista.map((r) => (
        <div key={r.revision_id} className="grid gap-2 rounded-lg border border-zinc-200 bg-white p-3 text-sm md:grid-cols-[1fr_1fr_auto]">
          <div>
            <div className="text-xs text-zinc-500">{r.fuente === "persona" ? "Merged record" : `Row · ${FUENTE_LABEL[r.fuente] ?? r.fuente} ${r.fila_id}`}</div>
            <div className="font-medium">{dato(r.fila_nombre, r.fila_email, r.fila_movil)}</div>
            {r.fila_detalle && <div className="text-xs text-zinc-500">{tr(r.fila_detalle)}</div>}
            {r.fila_persona_id && <Link className="text-xs underline" href={`/personas/${r.fila_persona_id}`}>see their record #{r.fila_persona_id}</Link>}
          </div>
          <div>
            <div className="text-xs text-zinc-500">Same person as…?</div>
            <div className="font-medium">
              <Link className="underline" href={`/personas/${r.persona_candidata_id}`}>#{r.persona_candidata_id}</Link>{" "}
              {dato(r.cand_nombre, r.cand_email, r.cand_movil)}
            </div>
            <div className="text-xs text-zinc-500">{r.cand_rol ? ROL_LABEL[r.cand_rol] ?? r.cand_rol : ""} · {r.motivo}</div>
          </div>
          <div className="flex flex-col items-end gap-1">
            {r.estado === "pendiente" ? (
              <div className="flex gap-1">
                <button disabled={ocupado === r.revision_id} onClick={() => decidir(r.revision_id, "fusionar")}
                  className="rounded bg-emerald-700 px-3 py-1 text-white disabled:opacity-50">Same person: merge</button>
                <button disabled={ocupado === r.revision_id} onClick={() => decidir(r.revision_id, "descartar")}
                  className="rounded border border-zinc-300 px-3 py-1 disabled:opacity-50">Different people</button>
              </div>
            ) : (
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs">{ESTADO[r.estado] ?? r.estado}</span>
            )}
            {msg[r.revision_id] && <span className="text-xs text-zinc-600">{msg[r.revision_id]}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
