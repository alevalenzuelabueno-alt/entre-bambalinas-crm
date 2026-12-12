// Carga los CSV de /data en las tablas src_* de Supabase (sin tocar nada: tal cual llegan).
// Uso:  SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/cargar_datos.mjs
// La service role key NUNCA se sube a GitHub ni se usa en la web.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

function leerCSV(ruta) {
  const [cab, ...lineas] = readFileSync(ruta, "utf8").replace(/^﻿/, "").trim().split(/\r?\n/);
  const cols = cab.split(",");
  return lineas.map((l) => {
    const v = l.split(","); // los CSV generados no llevan comas dentro de los valores
    return Object.fromEntries(cols.map((c, i) => [c, v[i] === "" ? null : v[i]]));
  });
}

const cargas = [
  ["src_casting", "data/casting_formulario.csv"],
  ["src_equipo", "data/equipo.csv"],
  ["src_entradas", "data/venta_entradas.csv"],
  ["src_asistencia", "data/asistencia_ensayos.csv"],
  ["espacio", "data/espacios.csv"],
  ["reserva_espacio", "data/reservas_espacios.csv"],
];

for (const [tabla, ruta] of cargas) {
  const filas = leerCSV(ruta);
  for (let i = 0; i < filas.length; i += 500) {
    const { error } = await sb.from(tabla).insert(filas.slice(i, i + 500));
    if (error) throw new Error(`${tabla}: ${error.message}`);
  }
  console.log(`${tabla}: ${filas.length} filas`);
}
const { data, error } = await sb.rpc("resolver_identidades");
if (error) throw error;
console.table(data);
