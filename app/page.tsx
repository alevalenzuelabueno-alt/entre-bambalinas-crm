import Link from "next/link";
import type { ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import Barra from "@/components/Barra";
import { eur, ROL_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

type P = {
  rol_principal: string; etapa: string; consent_comunicaciones: boolean; email_norm: string | null; es_menor: boolean | null;
  resultado_casting: string | null; fecha_baja: string | null; en_riesgo: boolean; pct_asistencia_ensayos: number | null;
  num_compras: number; num_eventos_abiertos: number;
};

const n = (v: unknown) => Number(v ?? 0);
const pc = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(0)} %` : "—");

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
    { t: "Se apuntaron al casting", v: solicitudes },
    { t: "Se presentaron", v: presentados },
    { t: "Seleccionados", v: part.length },
    { t: "Llegaron al estreno", v: activos.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Mamma Mia · temporada 2025-26</h1>
          <p className="text-sm text-zinc-600">Visión general de toda la gente de Entre Bambalinas, en vivo.</p>
        </div>
        <Link href="/proyecto" className="text-sm text-zinc-600 underline">¿Qué es este CRM?</Link>
      </div>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tarjeta t="Personas registradas" v={total} sub="personas distintas: las 1.504 filas de las fuentes se juntan cuando son la misma persona" href="/personas" />
        <Tarjeta t="Participantes" v={`${activos.length} de ${part.length}`} sub={`siguen activos · ${part.length - activos.length} bajas`} href="/personas?rol=participante" />
        <Tarjeta t="Personas que compraron entradas" v={`${compradores} personas`} sub={`${n(e.entradas)} entradas · ${eur(n(e.recaudacion))} (incluye participantes, candidatos y equipo que compraron)`} href="/analisis" />
        <Tarjeta t="Balance de la temporada" v={eur(n(e.balance))} sub={`taquilla (${eur(n(e.recaudacion))}) menos alquiler de salas y auditorio (${eur(n(e.coste_total))})`} href="/analisis" />
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="font-medium">¿Quién hay en la base?</h2>
          {roles.map(({ r, c }) => (
            <div key={r} className="grid grid-cols-[7rem_1fr] items-center gap-2 text-sm">
              <Link className="hover:underline" href={`/personas?rol=${r}`}>{ROL_LABEL[r]}</Link>
              <Barra valor={c} max={Math.max(...roles.map((x) => x.c))} texto={String(c)} />
            </div>
          ))}
          <h3 className="pt-2 text-sm font-medium">Etapa</h3>
          {etapas.map(({ x, c }) => (
            <div key={x} className="grid grid-cols-[7rem_1fr] items-center gap-2 text-sm">
              <span>{x}</span><Barra valor={c} max={Math.max(...etapas.map((y) => y.c))} texto={String(c)} color="bg-amber-400" />
            </div>
          ))}
        </div>

        <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="font-medium">Del casting al escenario</h2>
          <p className="text-xs text-zinc-500">% sobre los que se apuntaron</p>
          {embudo.map((x) => (
            <div key={x.t} className="space-y-0.5 text-sm">
              <div className="flex justify-between"><span>{x.t}</span><span className="text-zinc-500">{pc(x.v, solicitudes)}</span></div>
              <Barra valor={x.v} max={solicitudes} texto={String(x.v)} color="bg-fuchsia-500" />
            </div>
          ))}
          <p className="pt-1 text-xs text-zinc-500">Los {solicitudes - part.length} que no entraron aparecen en la base como «candidatos». Solo entra 1 de cada {Math.round(solicitudes / (part.length || 1))} candidatos.</p>
        </div>

        <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="font-medium">Participantes por área</h2>
          {(area ?? []).map((a) => (
            <div key={a.area} className="grid grid-cols-[9rem_1fr] items-center gap-2 text-sm">
              <span className="truncate">{a.area}</span>
              <Barra valor={n(a.participantes)} max={Math.max(...(area ?? []).map((x) => n(x.participantes)))} texto={`${a.participantes}${n(a.bajas) ? ` (${a.bajas} baja)` : ""}`} color="bg-emerald-500" />
            </div>
          ))}
          <p className="pt-1 text-xs text-zinc-500">Asistencia media a ensayos de los activos: {asistMedia.toFixed(0)} %</p>
        </div>
      </section>

      <section className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-medium">¿Cómo nos conocieron?</h2>
          <Link href="/analisis" className="text-xs text-zinc-500 underline">ver análisis completo</Link>
        </div>
        <div className="grid gap-x-8 gap-y-1 md:grid-cols-2">
          {(ori ?? []).map((o) => (
            <div key={o.origen} className="grid grid-cols-[13rem_1fr] items-center gap-2 text-sm">
              <span className="truncate">{o.origen}</span>
              <Barra valor={n(o.personas)} max={Math.max(...(ori ?? []).map((x) => n(x.personas)))}
                texto={`${o.personas}${n(o.participantes) ? ` · ${o.participantes} part.` : ""}`}
                color={/^(No lo sabemos|Posible duplicado)/.test(String(o.origen)) ? "bg-zinc-400" : "bg-violet-500"} />
            </div>
          ))}
        </div>
        <p className="text-xs text-zinc-500">Según el primer contacto de cada persona (por eso «Ensayo abierto» no coincide con todos los que vinieron a uno: quien se apuntó antes al casting cuenta por su red social). «part.» = cuántos acabaron siendo participantes.</p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="font-medium">¿A cuánta gente podemos escribir?</h2>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span>Tienen email</span><span>{conEmail} · {pc(conEmail, total)}</span></div>
            <Barra valor={conEmail} max={total} texto="" color="bg-sky-500" />
            <div className="flex justify-between"><span>Nos han dado permiso</span><span>{conPermiso} · {pc(conPermiso, total)}</span></div>
            <Barra valor={conPermiso} max={total} texto="" color="bg-emerald-500" />
          </div>
          <p className="text-xs text-zinc-500">El permiso es el techo real de cualquier campaña. <Link className="underline" href="/privacidad">Ver privacidad</Link></p>
        </div>

        <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="font-medium text-amber-900">Para hacer esta semana</h2>
          <ul className="space-y-1 text-sm text-amber-900">
            <li>📞 <Link className="underline" href="/analisis">{enRiesgo} participantes en riesgo</Link> y {part.length - activos.length} bajas por contactar</li>
            <li>🎟️ <Link className="underline" href="/segmentos">{ps.filter((p) => p.num_eventos_abiertos > 0 && p.num_compras === 0 && !["participante", "equipo"].includes(p.rol_principal)).length} personas</Link> vinieron a un ensayo abierto y no compraron entrada ({n(invitables)} con permiso y móvil para invitarles)</li>
            <li>🔍 <Link className="underline" href="/calidad">{pendientes ?? 0} casos</Link> en la cola de revisión de identidades</li>
            <li>🔒 <Link className="underline" href="/privacidad">{n(priv?.menores_sin_autorizacion)} menores sin autorización del tutor</Link> y {n(priv?.participantes_sin_imagen)} participantes que no pueden salir en fotos</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
