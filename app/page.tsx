import Link from "next/link";
import type { ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import Barra from "@/components/Barra";
import { eur, ROL_LABEL, ETAPA_LABEL, tr } from "@/lib/format";

export const dynamic = "force-dynamic";

type P = {
  rol_principal: string; etapa: string; consent_comunicaciones: boolean; email_norm: string | null; es_menor: boolean | null;
  resultado_casting: string | null; fecha_baja: string | null; en_riesgo: boolean; pct_asistencia_ensayos: number | null;
  num_compras: number; num_eventos_abiertos: number;
};

const n = (v: unknown) => Number(v ?? 0);
const pc = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(0)}%` : "—");

function Tarjeta({ t, v, sub, href }: { t: string; v: ReactNode; sub?: ReactNode; href?: string }) {
  const c = (
    <div className="h-full rounded-lg border border-zinc-200 bg-white p-4 hover:border-zinc-400">
      <div className="text-sm text-zinc-500">{t}</div>
      <div className="mt-1 text-2xl font-semibold">{v}</div>
      {sub && <div className="text-xs text-zinc-500">{sub}</div>}
    </div>
  );
  return href ? <Link href={href}>{c}</Link> : c;
}

export default async function Inicio() {
  const [{ data: perf }, { data: eco }, { data: area }, { count: pendientes }, { data: priv }, { data: ori }, { data: invitables }] = await Promise.all([
    supabase.from("persona_perfil").select("rol_principal, etapa, consent_comunicaciones, email_norm, es_menor, resultado_casting, fecha_baja, en_riesgo, pct_asistencia_ensayos, num_compras, num_eventos_abiertos"),
    supabase.from("an_economia").select("*").maybeSingle(),
    supabase.from("an_participantes_area").select("*"),
    supabase.from("revision_pendiente").select("*", { count: "exact", head: true }).eq("estado", "pendiente"),
    supabase.from("an_privacidad_resumen").select("*").maybeSingle(),
    supabase.from("an_origen").select("origen, personas, participantes, compradores"),
    supabase.rpc("contar_segmento", { c: { tipo: "publico", evento_abierto: true, compro: false, canal: "movil" } }),
  ]);
  const ps = (perf ?? []) as P[];
  const total = ps.length;
  const porRol = (r: string) => ps.filter((p) => p.rol_principal === r);
  const part = porRol("participante");
  const activos = part.filter((p) => !p.fecha_baja);
  const enRiesgo = part.filter((p) => p.en_riesgo).length;
  const asistMedia = activos.reduce((s, p) => s + n(p.pct_asistencia_ensayos), 0) / (activos.length || 1);
  const solicitudes = ps.filter((p) => p.resultado_casting).length;
  const presentados = ps.filter((p) => p.resultado_casting && p.resultado_casting !== "No se presentó").length;
  const compradores = ps.filter((p) => p.num_compras > 0).length;
  const conPermiso = ps.filter((p) => p.consent_comunicaciones).length;
  const conEmail = ps.filter((p) => p.email_norm).length;
  const e = eco ?? {};
  const roles = ["participante", "equipo", "candidato", "publico", "visitante"].map((r) => ({ r, c: porRol(r).length }));
  const etapas = ["interesado", "asistente", "repetidor", "baja"].map((x) => ({ x, c: ps.filter((p) => p.etapa === x).length }));
  const embudo = [
    { t: "Applied for the casting", v: solicitudes },
    { t: "Showed up", v: presentados },
    { t: "Selected", v: part.length },
    { t: "Made it to opening night", v: activos.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Mamma Mia · 2025-26 season</h1>
          <p className="text-sm text-zinc-600">Live overview of everyone at Entre Bambalinas.</p>
        </div>
        <Link href="/proyecto" className="text-sm text-zinc-600 underline">What is this CRM?</Link>
      </div>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tarjeta t="People in the CRM" v={total} sub="distinct people: the 1,504 source rows are joined when they are the same person" href="/personas" />
        <Tarjeta t="Participants" v={`${activos.length} of ${part.length}`} sub={`still active · ${part.length - activos.length} dropped out`} href="/personas?rol=participante" />
        <Tarjeta t="People who bought tickets" v={`${compradores} people`} sub={`${n(e.entradas)} tickets · ${eur(n(e.recaudacion))} (includes participants, candidates and team who bought)`} href="/analisis" />
        <Tarjeta t="Season balance" v={eur(n(e.balance))} sub={`box office (${eur(n(e.recaudacion))}) minus room and auditorium hire (${eur(n(e.coste_total))})`} href="/analisis" />
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="font-medium">Who is in the CRM?</h2>
          {roles.map(({ r, c }) => (
            <div key={r} className="grid grid-cols-[7rem_1fr] items-center gap-2 text-sm">
              <Link className="hover:underline" href={`/personas?rol=${r}`}>{ROL_LABEL[r]}</Link>
              <Barra valor={c} max={Math.max(...roles.map((x) => x.c))} texto={String(c)} />
            </div>
          ))}
          <h3 className="pt-2 text-sm font-medium">Stage</h3>
          {etapas.map(({ x, c }) => (
            <div key={x} className="grid grid-cols-[7rem_1fr] items-center gap-2 text-sm">
              <span>{ETAPA_LABEL[x]}</span><Barra valor={c} max={Math.max(...etapas.map((y) => y.c))} texto={String(c)} color="bg-amber-400" />
            </div>
          ))}
        </div>

        <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="font-medium">From casting to stage</h2>
          <p className="text-xs text-zinc-500">% of those who applied</p>
          {embudo.map((x) => (
            <div key={x.t} className="space-y-0.5 text-sm">
              <div className="flex justify-between"><span>{x.t}</span><span className="text-zinc-500">{pc(x.v, solicitudes)}</span></div>
              <Barra valor={x.v} max={solicitudes} texto={String(x.v)} color="bg-fuchsia-500" />
            </div>
          ))}
          <p className="pt-1 text-xs text-zinc-500">The {solicitudes - part.length} who did not get in appear in the CRM as «candidates». Only 1 in {Math.round(solicitudes / (part.length || 1))} applicants gets in.</p>
        </div>

        <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="font-medium">Participants by area</h2>
          {(area ?? []).map((a) => (
            <div key={a.area} className="grid grid-cols-[9rem_1fr] items-center gap-2 text-sm">
              <span className="truncate">{tr(a.area)}</span>
              <Barra valor={n(a.participantes)} max={Math.max(...(area ?? []).map((x) => n(x.participantes)))} texto={`${a.participantes}${n(a.bajas) ? ` (${a.bajas} out)` : ""}`} color="bg-emerald-500" />
            </div>
          ))}
          <p className="pt-1 text-xs text-zinc-500">Average rehearsal attendance of active participants: {asistMedia.toFixed(0)}%</p>
        </div>
      </section>

      <section className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-medium">How did they find us?</h2>
          <Link href="/analisis" className="text-xs text-zinc-500 underline">see full analysis</Link>
        </div>
        <div className="grid gap-x-8 gap-y-1 md:grid-cols-2">
          {(ori ?? []).map((o) => (
            <div key={o.origen} className="grid grid-cols-[13rem_1fr] items-center gap-2 text-sm">
              <span className="truncate">{tr(o.origen)}</span>
              <Barra valor={n(o.personas)} max={Math.max(...(ori ?? []).map((x) => n(x.personas)))}
                texto={`${o.personas}${n(o.participantes) ? ` · ${o.participantes} part.` : ""}`}
                color={/^(Unknown|Possible duplicate)/.test(String(o.origen)) ? "bg-zinc-400" : "bg-violet-500"} />
            </div>
          ))}
        </div>
        <p className="text-xs text-zinc-500">Based on each person&apos;s first contact (so «Open rehearsal» does not match everyone who came to one: people who applied to the casting first count under their social network). «part.» = how many became participants.</p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="font-medium">How many people can we contact?</h2>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span>Have an email</span><span>{conEmail} · {pc(conEmail, total)}</span></div>
            <Barra valor={conEmail} max={total} texto="" color="bg-sky-500" />
            <div className="flex justify-between"><span>Gave us permission</span><span>{conPermiso} · {pc(conPermiso, total)}</span></div>
            <Barra valor={conPermiso} max={total} texto="" color="bg-emerald-500" />
          </div>
          <p className="text-xs text-zinc-500">Permission is the real ceiling for any campaign. <Link className="underline" href="/privacidad">See privacy</Link></p>
        </div>

        <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="font-medium text-amber-900">To do this week</h2>
          <ul className="space-y-1 text-sm text-amber-900">
            <li>📞 <Link className="underline" href="/analisis">{enRiesgo} participants at risk</Link> and {part.length - activos.length} drop-outs to contact</li>
            <li>🎟️ <Link className="underline" href="/segmentos">{ps.filter((p) => p.num_eventos_abiertos > 0 && p.num_compras === 0 && !["participante", "equipo"].includes(p.rol_principal)).length} people</Link> came to an open rehearsal and did not buy a ticket ({n(invitables)} with permission and a mobile to invite them)</li>
            <li>🔍 <Link className="underline" href="/calidad">{pendientes ?? 0} cases</Link> in the identity review queue</li>
            <li>🔒 <Link className="underline" href="/privacidad">{n(priv?.menores_sin_autorizacion)} under-18s without guardian authorisation</Link> and {n(priv?.participantes_sin_imagen)} participants who cannot appear in photos</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
