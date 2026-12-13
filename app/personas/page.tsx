import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ConsentBadge from "@/components/ConsentBadge";
import { ROLES, ROL_LABEL, ETAPA_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";
const POR_PAGINA = 50;

export default async function Personas({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; rol?: string; p?: string }>;
}) {
  const { q = "", rol = "", p = "1" } = await searchParams;
  const pagina = Math.max(1, parseInt(p) || 1);

  let query = supabase
    .from("persona")
    .select("persona_id, nombre_mostrar, email_norm, telefono_norm, rol_principal, etapa, consent_comunicaciones, es_menor", { count: "exact" })
    .is("merged_into", null)
    .order("persona_id")
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (rol) query = query.eq("rol_principal", rol);
  if (q) {
    const t = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[%*,()]/g, " ").replace(/\s+/g, " ").trim();
    query = query.or(`nombre_norm.ilike.*${t.toLowerCase()}*,email_norm.ilike.*${t.toLowerCase()}*,telefono_norm.ilike.*${t.replace(/\D/g, "") || t}*`);
  }
  const { data, count, error } = await query;
  const ids = (data ?? []).map((p) => p.persona_id);
  const { data: acciones } = ids.length ? await supabase.from("persona_accion").select("persona_id, accion").in("persona_id", ids) : { data: [] };
  const accionDe = new Map((acciones ?? []).map((a) => [a.persona_id, a.accion]));
  const total = count ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (np: number) => `/personas?${new URLSearchParams({ q, rol, p: String(np) })}`;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">People</h1>
      <form className="flex flex-wrap gap-2" action="/personas">
        <input name="q" defaultValue={q} placeholder="Search by name, email or mobile"
          className="w-72 rounded border border-zinc-300 bg-white px-3 py-2 text-sm" />
        <select name="rol" defaultValue={rol} className="rounded border border-zinc-300 bg-white px-3 py-2 text-sm">
          <option value="">All roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROL_LABEL[r]}</option>)}
        </select>
        <button className="rounded bg-zinc-900 px-4 py-2 text-sm text-white">Search</button>
      </form>
      {error && <p className="text-red-600">Error: {error.message}</p>}
      <p className="text-sm text-zinc-600">{total} people · page {pagina} of {paginas}</p>
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-100 text-left text-zinc-600">
            <tr>
              <th className="px-3 py-2">ID</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Mobile</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Stage</th>
              <th className="px-3 py-2">Permission</th><th className="px-3 py-2">Next action</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((p) => (
              <tr key={p.persona_id} className="border-t border-zinc-100 hover:bg-zinc-50">
                <td className="px-3 py-2 text-zinc-500">#{p.persona_id}</td>
                <td className="px-3 py-2"><Link className="font-medium underline-offset-2 hover:underline" href={`/personas/${p.persona_id}`}>{p.nombre_mostrar ?? "(no name)"}</Link></td>
                <td className="px-3 py-2">{p.email_norm ?? <span className="text-zinc-400">—</span>}</td>
                <td className="px-3 py-2">{p.telefono_norm ?? <span className="text-zinc-400">—</span>}</td>
                <td className="px-3 py-2">{ROL_LABEL[p.rol_principal] ?? p.rol_principal}</td>
                <td className="px-3 py-2">{ETAPA_LABEL[p.etapa] ?? p.etapa}</td>
                <td className="px-3 py-2"><ConsentBadge ok={p.consent_comunicaciones} menor={p.es_menor} /></td>
                <td className="px-3 py-2 text-xs text-zinc-600">{accionDe.get(p.persona_id) ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3 text-sm">
        {pagina > 1 && <Link href={link(pagina - 1)} className="underline">← Previous</Link>}
        {pagina < paginas && <Link href={link(pagina + 1)} className="underline">Next →</Link>}
      </div>
    </div>
  );
}
