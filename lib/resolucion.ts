import { supabase } from "@/lib/supabase";

export const PASOS = [
  { metodos: ["nuevo"], titulo: "New person", texto: "The first time someone appears, the CRM gives them their own number (persona_id) that never changes." },
  { metodos: ["email"], titulo: "Step 1 · Same email", texto: "Same clean email (no capitals or spaces) and same first name → same person. High confidence, joined automatically." },
  { metodos: ["telefono"], titulo: "Step 2 · Same mobile (no email)", texto: "If the row has no email but the clean mobile (no spaces, dashes or +34) matches → same person. High confidence." },
  { metodos: ["telefono_distinto_email"], titulo: "Step 3 · Same mobile, other email", texto: "Two records with different emails but the same mobile are merged and flagged for review. The losing record is not deleted: it points to the winner." },
  { metodos: ["revision_nombre", "revision_manual"], titulo: "Step 4 · Only the name matches", texto: "NOT joined automatically. It goes to the review queue (Data quality page): someone on the team decides whether it is the same person. There can be two different «Lucía García»." },
  { metodos: ["nuevo_solo_nombre"], titulo: "Step 5a · Nothing matches, but there is a name", texto: "A separate person is created (with no way of contacting them)." },
  { metodos: ["sin_identificador"], titulo: "Step 5b · No data at all", texto: "The row stays unresolved and is counted (box-office sales with no name, unreadable signatures)." },
  { metodos: ["duplicado_exacto"], titulo: "Before starting · Exact duplicates", texto: "Identical rows in the same source (someone signed twice) are counted once." },
];

export async function resumen() {
  const { data } = await supabase.from("resumen_resolucion").select("*");
  const m: Record<string, number> = {};
  for (const r of data ?? []) m[r.metodo] = Number(r.filas);
  const total = Object.values(m).reduce((a, b) => a + b, 0);
  return { m, total };
}
