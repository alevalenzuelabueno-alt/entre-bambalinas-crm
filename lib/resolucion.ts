import { supabase } from "@/lib/supabase";

export const PASOS = [
  { metodos: ["nuevo"], titulo: "Persona nueva", texto: "La primera vez que aparece alguien, el CRM le da un número propio (persona_id) que no cambia nunca." },
  { metodos: ["email"], titulo: "Paso 1 · Mismo email", texto: "Email limpio (sin mayúsculas ni espacios) igual y mismo nombre de pila → misma persona. Confianza alta, se une sola." },
  { metodos: ["telefono"], titulo: "Paso 2 · Mismo móvil (sin email)", texto: "Si la fila no tiene email pero el móvil limpio (sin espacios, guiones ni +34) coincide → misma persona. Confianza alta." },
  { metodos: ["telefono_distinto_email"], titulo: "Paso 3 · Mismo móvil, otro email", texto: "Dos fichas con distinto email pero el mismo móvil se fusionan y se marcan para revisar. La ficha perdedora no se borra: apunta a la ganadora." },
  { metodos: ["revision_nombre", "revision_manual"], titulo: "Paso 4 · Solo coincide el nombre", texto: "NO se une sola. Va a la cola de revisión (pantalla de Calidad): una persona del equipo decide si es la misma o no. Puede haber dos «Lucía García» distintas." },
  { metodos: ["nuevo_solo_nombre"], titulo: "Paso 5a · No coincide nada, pero hay nombre", texto: "Se crea una persona aparte (sin forma de contactarla)." },
  { metodos: ["sin_identificador"], titulo: "Paso 5b · No hay ningún dato", texto: "La fila se queda sin resolver y se cuenta (ventas de taquilla sin nombre, firmas ilegibles)." },
  { metodos: ["duplicado_exacto"], titulo: "Antes de empezar · Duplicados exactos", texto: "Filas idénticas en la misma fuente (alguien firmó dos veces) se cuentan una sola vez." },
];

export async function resumen() {
  const { data } = await supabase.from("resumen_resolucion").select("*");
  const m: Record<string, number> = {};
  for (const r of data ?? []) m[r.metodo] = Number(r.filas);
  const total = Object.values(m).reduce((a, b) => a + b, 0);
  return { m, total };
}
