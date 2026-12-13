import { PASOS, resumen } from "@/lib/resolucion";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function Regla() {
  const { m, total } = await resumen();
  const { count: activas } = await supabase.from("persona").select("*", { count: "exact", head: true }).is("merged_into", null);
  const { count: fusionadas } = await supabase.from("persona").select("*", { count: "exact", head: true }).not("merged_into", "is", null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Identity rule</h1>
      <p className="max-w-3xl text-zinc-700">
        Every person has their <strong>own CRM ID</strong>. Email and mobile help us <em>find</em> someone, but they
        are not their identifier: people change email, a family shares one, and sign-in sheets have no email. Rows are
        compared in steps, from the strongest signal to the weakest, and every join records the step that made it.
      </p>
      <p className="rounded-lg bg-white p-4 text-lg">
        <strong>{total.toLocaleString("en-GB")}</strong> source rows become <strong>{activas}</strong> unique people.
      </p>
      <div className="space-y-1 rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
        <p><strong>How the numbers add up</strong></p>
        <p>· Rows: all the steps below add up to the {total.toLocaleString("en-GB")} source rows. Each row is in exactly one step (exact duplicates are rows too, they just don&apos;t create anything).</p>
        <p>· People: {m.nuevo ?? 0} rows created a person + {m.nuevo_solo_nombre ?? 0} name-only people = <strong>{(m.nuevo ?? 0) + (m.nuevo_solo_nombre ?? 0)} unique people</strong>.</p>
        <p>· The {fusionadas} merged records are <strong>not</strong> part of those {activas}: they were created at first, but once we saw they had the same mobile as another record, their rows moved to that other record (that is why they count in step 3 and not in «New person»). They are kept only so their old ID still leads to the right person.</p>
        <p>· Rows in step 4 and step 5b are not people: they are waiting for review or have no data.</p>
      </div>
      <ol className="space-y-3">
        {PASOS.map((p) => (
          <li key={p.titulo} className="rounded-lg border border-zinc-200 bg-white p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-medium">{p.titulo}</h2>
              <span className="text-lg font-semibold">{p.metodos.reduce((s, k) => s + (m[k] ?? 0), 0)} rows</span>
            </div>
            <p className="text-sm text-zinc-600">{p.texto}</p>
          </li>
        ))}
      </ol>
      <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>What the rule refuses to join:</strong> same email but a different first name (families sharing an
        email), same email and name but a different mobile (a father and son with the same name), and rows where only
        the name matches. Joining on name alone mixes up different people, and that cannot be undone.
      </section>
    </div>
  );
}
