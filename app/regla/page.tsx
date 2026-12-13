import { PASOS, resumen } from "@/lib/resolucion";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function Regla() {
  const { m, total } = await resumen();
  const { count: activas } = await supabase.from("persona").select("*", { count: "exact", head: true }).is("merged_into", null);
  const { count: fusionadas } = await supabase.from("persona").select("*", { count: "exact", head: true }).not("merged_into", "is", null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Regla de identidad</h1>
      <p className="max-w-3xl text-zinc-700">
        Cada persona tiene un <strong>ID propio del CRM</strong>. El email o el móvil sirven para <em>encontrar</em> a
        alguien, pero no son su identificador: la gente cambia de email, una familia comparte uno y las hojas de firmas
        no tienen email. Las filas se comparan en pasos, de la señal más fuerte a la más débil, y cada unión queda
        apuntada con el paso que la hizo.
      </p>
      <p className="rounded-lg bg-white p-4 text-lg">
        De <strong>{total.toLocaleString("es-ES")}</strong> filas de origen salen <strong>{activas}</strong> personas
        únicas.
      </p>
      <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
        <strong>Cómo cuadran las cuentas:</strong> {m.nuevo ?? 0} filas crearon persona + {m.nuevo_solo_nombre ?? 0} personas
        solo con nombre = {(m.nuevo ?? 0) + (m.nuevo_solo_nombre ?? 0)} personas únicas. Las {fusionadas} fichas fusionadas se
        crearon primero y después se unieron a otra por el móvil: sus filas cuentan en el paso 3 (que tiene {m.telefono_distinto_email ?? 0} filas
        porque alguna ficha tenía más de una). Las filas del paso 4 sin persona y las del paso 5b no cuentan como personas.
      </div>
      <ol className="space-y-3">
        {PASOS.map((p) => (
          <li key={p.titulo} className="rounded-lg border border-zinc-200 bg-white p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-medium">{p.titulo}</h2>
              <span className="text-lg font-semibold">{p.metodos.reduce((s, k) => s + (m[k] ?? 0), 0)} filas</span>
            </div>
            <p className="text-sm text-zinc-600">{p.texto}</p>
          </li>
        ))}
      </ol>
      <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>Lo que la regla se niega a juntar:</strong> mismo email pero distinto nombre de pila (familias que
        comparten email), mismo email y nombre pero distinto móvil (un padre y un hijo que se llaman igual) y filas en
        las que solo coincide el nombre. Unir por nombre a lo loco mezcla personas distintas y eso no tiene vuelta atrás.
      </section>
    </div>
  );
}
