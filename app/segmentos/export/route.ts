import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// Exporta SOLO lo que necesita una campaña: el ID, el nombre y el canal elegido. Nada más.
export async function GET(req: Request) {
  const url = new URL(req.url);
  let criterios: Record<string, unknown> = { canal: "email" };
  let nombre = "segmento";
  const id = url.searchParams.get("id");
  if (id) {
    const { data } = await supabase.from("segmento").select("nombre, criterios").eq("segmento_id", Number(id)).maybeSingle();
    if (!data) return new Response("Segmento no encontrado", { status: 404 });
    criterios = data.criterios; nombre = data.nombre;
  } else if (url.searchParams.get("c")) {
    try { criterios = JSON.parse(url.searchParams.get("c")!); } catch { return new Response("Criterios no válidos", { status: 400 }); }
  }
  const { data, error } = await supabase.rpc("audiencia_segmento", { c: criterios });
  if (error) return new Response(error.message, { status: 500 });

  const canal = criterios.canal === "movil" ? "movil" : "email";
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const filas = (data ?? []) as Record<string, unknown>[];
  const csv = ["persona_id,nombre," + canal, ...filas.map((r) => [r.persona_id, esc(r.nombre), esc(r[canal])].join(","))].join("\n");
  const archivo = nombre.normalize("NFD").replace(/[^\w]+/g, "_").toLowerCase();
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${archivo}.csv"`,
    },
  });
}
