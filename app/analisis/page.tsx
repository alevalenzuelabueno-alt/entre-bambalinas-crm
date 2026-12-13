import Link from "next/link";
import type { ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import Barra from "@/components/Barra";
import { eur, fecha, ROL_LABEL, tr, ciudad, plural } from "@/lib/format";

export const dynamic = "force-dynamic";

const n = (v: unknown) => Number(v ?? 0);
const p1 = (v: unknown) => `${n(v).toFixed(1)}%`;
const TRAMO: Record<string, string> = { "1": "0–3 days before", "2": "4–7 days", "3": "8–14 days", "4": "More than 14 days" };

function Seccion({ titulo, sub, children }: { titulo: string; sub?: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
      <div><h2 className="text-lg font-medium">{titulo}</h2>{sub && <p className="text-sm text-zinc-500">{sub}</p>}</div>
      {children}
    </section>
  );
}
function Idea({ children }: { children: ReactNode }) {
  return <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">💡 {children}</p>;
}

export default async function Analisis() {
  const q = (v: string, o?: string) => (o ? supabase.from(v).select("*").order(o) : supabase.from(v).select("*"));
  const [area, ses, seg, emb, fun, ant, rol, conv, canal, carea, eco, fb, esp, mes, sinpub, ciud, acc, ori] = (await Promise.all([
    q("an_participantes_area"), q("an_asistencia_sesion", "fecha"), q("an_seguimiento_participantes"), q("an_embajadores"),
    q("an_funciones", "funcion"), q("an_antelacion", "tramo"), q("an_compradores_rol"), q("an_conversion_eventos"),
    q("an_casting_canal"), q("an_casting_area"), q("an_economia"), q("an_funcion_balance", "funcion"), q("an_espacios"),
    q("an_coste_mes", "mes"), q("an_participantes_sin_publico"), q("an_ciudades"), q("an_acciones"), q("an_origen"),
  ])).map((r) => (r.data ?? []) as Record<string, any>[]); // eslint-disable-line @typescript-eslint/no-explicit-any

  const alerta = seg.filter((s) => s.fecha_baja || s.en_riesgo);
  const peorArea = [...area].filter((a) => n(a.participantes) > 1).sort((a, b) => n(a.asistencia_media) - n(b.asistencia_media))[0];
  const peorSesion = [...ses].sort((a, b) => n(a.pct) - n(b.pct))[0];
  const totalTraidas = emb.reduce((s, e) => s + n(e.entradas), 0);
  const top5 = emb.slice(0, 5).reduce((s, e) => s + n(e.entradas), 0);
  const totEntradas = fun.reduce((s, f) => s + n(f.entradas), 0);
  const c = conv[0] ?? {};
  const ultimaHora = ant.find((a) => String(a.tramo).startsWith("1."));
  const totPedidos = ant.reduce((s, a) => s + n(a.pedidos), 0);
  const mejorCanal = [...canal].sort((a, b) => n(b.pct_seleccion) - n(a.pct_seleccion))[0];
  const e = eco[0] ?? {};
  const maxMes = Math.max(...mes.map((m) => n(m.total)));
  const ciudadTop = ciud[0];
  const fueraMadrid = ciud.filter((x) => x.ciudad !== "Madrid").reduce((s2, x) => s2 + n(x.candidatos), 0);
  const peorPresentacion = [...ciud].filter((x) => n(x.candidatos) >= 8).sort((a, b) => n(b.pct_no_presentados) - n(a.pct_no_presentados))[0];
  const masDemanda = [...carea].filter((a) => n(a.plazas) > 0).sort((a, b) => n(b.candidatos_por_plaza) - n(a.candidatos_por_plaza))[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Analysis</h1>
        <p className="text-sm text-zinc-600">Everything is calculated live from the unified records. The 💡 notes are automatic readings of the data.</p>
      </div>

      {/* ---------------- ORIGIN ---------------- */}
      <Seccion titulo="1. How do people find us?" sub="Based on each person's FIRST contact: their answer on the casting form, whether they bought with a participant's code, or whether they first came to an open rehearsal. That is why «Open rehearsal or workshop» is lower than everyone who came to one (section 3).">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500"><tr><th className="py-1">How they found us</th><th className="w-1/4">People</th><th>Participants</th><th>Bought</th><th>Tickets</th><th>Spend</th><th>With permission</th></tr></thead>
            <tbody>
              {ori.map((o) => (
                <tr key={o.origen} className="border-t border-zinc-100">
                  <td className="py-1">{tr(o.origen)}</td>
                  <td><Barra valor={n(o.personas)} max={Math.max(...ori.map((x) => n(x.personas)))} color={/^(Unknown|Possible duplicate)/.test(String(o.origen)) ? "bg-zinc-400" : "bg-violet-500"} /></td>
                  <td>{o.participantes}</td><td>{p1(o.pct_compra)}</td><td>{o.entradas}</td><td>{eur(n(o.gasto))}</td><td>{o.con_permiso}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(() => {
          const sinDato = ori.filter((o) => String(o.origen).startsWith("Unknown")).reduce((a, o) => a + n(o.personas), 0);
          const totalO = ori.reduce((a, o) => a + n(o.personas), 0);
          const inv = ori.find((o) => o.origen === "Invited by a participant");
          const redes = ori.filter((o) => ["Instagram", "TikTok"].includes(o.origen));
          const entOri = ori.reduce((a, o) => a + n(o.entradas), 0);
          const entTot = fun.reduce((a, f) => a + n(f.entradas), 0);
          return (<>
            {entTot > entOri && <p className="text-xs text-zinc-500">These add up to {entOri} tickets, not {entTot}: the other {entTot - entOri} were sold at the box office with no data about the buyer, so they have no person.</p>}
            <Idea>For <strong>{sinDato}</strong> people ({p1((100 * sinDato) / (totalO || 1))}) we don&apos;t know how they found us: they bought a ticket and the platform doesn&apos;t ask. Adding «How did you hear about us?» at checkout is the cheapest way to really measure our reach.</Idea>
            {inv && <Idea>Participants&apos; word of mouth brought <strong>{inv.personas}</strong> new people and <strong>{inv.entradas}</strong> tickets ({eur(n(inv.gasto))}). It is the audience channel that works best, and it costs nothing.</Idea>}
            {redes.length > 0 && <Idea>Instagram and TikTok bring {redes.reduce((a, o) => a + n(o.personas), 0)} casting candidates, but they don&apos;t convert the same: {redes.map((o) => `${o.origen} → ${o.participantes} participants out of ${o.personas}`).join(" · ")}.</Idea>}
          </>);
        })()}
      </Seccion>

      {/* ---------------- PARTICIPANTS ---------------- */}
      <Seccion titulo="2. Participants: who comes, who is leaving" sub="Only the 30 young people in the musical (the coordination team is separate).">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500"><tr><th className="py-1">Area</th><th>People</th><th className="w-1/3">Average attendance (active)</th><th>Dropped out</th><th>At risk</th><th>Under 18</th><th>Tickets they bring</th></tr></thead>
            <tbody>
              {area.map((a) => (
                <tr key={a.area} className="border-t border-zinc-100">
                  <td className="py-1">{tr(a.area)}</td><td>{a.participantes}</td>
                  <td><Barra valor={n(a.asistencia_media)} max={100} texto={p1(a.asistencia_media)} color={n(a.asistencia_media) < 70 ? "bg-red-400" : "bg-emerald-500"} /></td>
                  <td className={n(a.bajas) ? "font-medium text-red-700" : ""}>{a.bajas}</td>
                  <td className={n(a.en_riesgo) ? "font-medium text-amber-700" : ""}>{a.en_riesgo}</td>
                  <td>{a.menores}</td><td>{a.entradas_traidas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {peorArea && <Idea>The area with the lowest attendance among active participants is <strong>{tr(peorArea.area)}</strong> ({p1(peorArea.asistencia_media)} on average). That is where the risk of people missing on opening night is concentrated.</Idea>}

        <h3 className="pt-2 font-medium">Attendance at each rehearsal (out of the participants still active)</h3>
        <div className="flex h-40 items-end gap-1">
          {ses.map((s) => (
            <div key={s.fecha} className="group relative flex-1">
              <div className={`rounded-t ${/abierto|Taller/.test(s.sesion) ? "bg-amber-400" : /general|técnico/.test(s.sesion) ? "bg-indigo-600" : "bg-indigo-400"}`}
                style={{ height: `${(n(s.pct) / 100) * 150}px` }} title={`${fecha(s.fecha)} · ${tr(s.sesion)}: ${s.vinieron}/${s.activos} (${p1(s.pct)})`} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-zinc-500"><span>Oct 2025</span><span>Jan</span><span>Mar (intensives)</span><span>May 2026</span></div>
        <p className="text-xs text-zinc-500">Light purple: regular rehearsals · dark purple: technical and dress rehearsals · yellow: open rehearsals/workshops. Hover over a bar to see the detail.</p>
        {peorSesion && <Idea>The worst day was <strong>{fecha(peorSesion.fecha)}</strong> ({tr(peorSesion.sesion)}): {peorSesion.vinieron} of {peorSesion.activos} came. The intensive-rehearsal months (March) are when people drop out.</Idea>}

        <h3 className="pt-2 font-medium">Who needs to be contacted ({alerta.length})</h3>
        <p className="text-xs text-zinc-500">This is follow-up of their participation, not marketing. For under-18s without guardian authorisation, contact goes through their family.</p>
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500"><tr><th className="py-1">Participant</th><th>Area · role</th><th>Attendance</th><th>Last 8 rehearsals</th><th>Status</th></tr></thead>
          <tbody>
            {alerta.map((s) => (
              <tr key={s.persona_id} className="border-t border-zinc-100">
                <td className="py-1"><Link className="underline" href={`/personas/${s.persona_id}`}>{s.nombre_mostrar}</Link>{s.es_menor && <span className="ml-1 text-xs text-zinc-500">(under 18)</span>}</td>
                <td>{tr(s.area)} · {tr(s.rol)}</td><td>{p1(s.pct_asistencia_ensayos)}</td><td>{s.ensayos_ultimas_8} of 8</td>
                <td>{s.fecha_baja ? <span className="text-red-700">Dropped out · last rehearsal {fecha(s.fecha_baja)}</span> : <span className="text-amber-700">At risk</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="pt-2 font-medium">Ambassadors: participants who bring the most audience with their code</h3>
        <div className="space-y-1">
          {emb.slice(0, 10).map((e) => (
            <div key={e.persona_id} className="grid grid-cols-[12rem_1fr] items-center gap-2 text-sm">
              <Link className="truncate underline" href={`/personas/${e.persona_id}`}>{e.nombre_mostrar}</Link>
              <Barra valor={n(e.entradas)} max={n(emb[0]?.entradas)} texto={`${e.entradas} tickets`} />
            </div>
          ))}
        </div>
        <Idea>Together, participants brought <strong>{totalTraidas}</strong> tickets with their code ({p1((100 * totalTraidas) / (totEntradas || 1))} of all tickets sold). The top 5 alone brought {top5}: they deserve a thank-you and to be the face of our promotion.</Idea>
      </Seccion>

      {/* ---------------- AUDIENCE ---------------- */}
      <Seccion titulo="3. Audience and tickets" sub="Each order counts once (including box-office sales with no data).">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500"><tr><th className="py-1">Show</th><th className="w-1/3">Tickets</th><th>Orders</th><th>Tickets/order</th><th>Revenue</th><th>With code</th><th>Box office</th></tr></thead>
            <tbody>
              {fun.map((f) => (
                <tr key={f.funcion} className="border-t border-zinc-100">
                  <td className="py-1">{tr(f.funcion)}</td>
                  <td><Barra valor={n(f.entradas)} max={Math.max(...fun.map((x) => n(x.entradas)))} /></td>
                  <td>{f.pedidos}</td><td>{f.entradas_por_pedido}</td><td>{eur(n(f.recaudacion))}</td>
                  <td>{p1(f.pct_con_codigo)}</td><td>{p1(f.pct_taquilla)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-1">
            <h3 className="font-medium">How far in advance do people buy?</h3>
            {ant.map((a) => (
              <div key={a.tramo} className="grid grid-cols-[9rem_1fr] items-center gap-2 text-sm">
                <span>{TRAMO[String(a.tramo).charAt(0)] ?? a.tramo}</span>
                <Barra valor={n(a.pedidos)} max={Math.max(...ant.map((x) => n(x.pedidos)))} texto={`${a.pedidos} orders`} color="bg-sky-500" />
              </div>
            ))}
            {ultimaHora && <Idea><strong>{p1((100 * n(ultimaHora.pedidos)) / (totPedidos || 1))}</strong> of orders are placed in the last 3 days: the reminder in show week is the email that matters most.</Idea>}
          </div>
          <div className="space-y-1">
            <h3 className="font-medium">Who buys?</h3>
            <table className="w-full text-sm">
              <thead className="text-left text-zinc-500"><tr><th>Role</th><th>People</th><th>Buy</th><th>Average spend</th></tr></thead>
              <tbody>
                {rol.map((r) => (
                  <tr key={r.rol} className="border-t border-zinc-100">
                    <td className="py-1">{ROL_LABEL[r.rol] ?? r.rol}</td><td>{r.personas}</td><td>{p1(r.pct_compra)}</td>
                    <td>{r.gasto_medio_comprador == null ? "—" : eur(n(r.gasto_medio_comprador))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Idea>
              Of the <strong>{c.fueron_a_evento}</strong> people (not counting participants or team) who came to an open rehearsal or workshop,
              only <strong>{c.y_compraron}</strong> bought a ticket ({p1((100 * n(c.y_compraron)) / (n(c.fueron_a_evento) || 1))}).
              The other {n(c.fueron_a_evento) - n(c.y_compraron)} are the clearest conversion segment.
            </Idea>
          </div>
        </div>
      </Seccion>

      {/* ---------------- CASTING ---------------- */}
      <Seccion titulo="4. Casting: where the talent comes from" sub="210 people applied; 30 got in.">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500"><tr><th className="py-1">How they found us</th><th className="w-1/3">Applications</th><th>Showed up</th><th>Selected</th><th>% selected</th><th>Ended up buying a ticket</th></tr></thead>
            <tbody>
              {canal.map((k) => (
                <tr key={k.canal} className="border-t border-zinc-100">
                  <td className="py-1">{tr(k.canal)}</td>
                  <td><Barra valor={n(k.solicitudes)} max={Math.max(...canal.map((x) => n(x.solicitudes)))} color="bg-fuchsia-500" /></td>
                  <td>{k.se_presentaron}</td><td>{k.seleccionados}</td><td>{p1(k.pct_seleccion)}</td><td>{k.acabaron_comprando}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {mejorCanal && canal[0] && (mejorCanal.canal === canal[0].canal
          ? <Idea><strong>{tr(mejorCanal.canal)}</strong> brings the most candidates and also has the highest selection rate ({p1(mejorCanal.pct_seleccion)}): that is where to put the effort for the next casting call.</Idea>
          : <Idea>The channel that brings the most people ({tr(canal[0].canal)}) is not the one that converts best: <strong>{tr(mejorCanal.canal)}</strong> has the highest selection rate ({p1(mejorCanal.pct_seleccion)}).</Idea>)}

        <h3 className="pt-2 font-medium">Demand per area vs places</h3>
        <div className="space-y-1">
          {carea.map((a) => (
            <div key={a.area} className="grid grid-cols-[13rem_1fr_8rem] items-center gap-2 text-sm">
              <span>{tr(a.area)}</span>
              <Barra valor={n(a.solicitudes)} max={Math.max(...carea.map((x) => n(x.solicitudes)))} texto={`${a.solicitudes} applications`} color="bg-fuchsia-400" />
              <span className="text-xs text-zinc-600">{n(a.plazas) ? `${plural(a.plazas, "place", "places")} · ${a.candidatos_por_plaza}/place` : "no places"}</span>
            </div>
          ))}
        </div>
        {masDemanda && <Idea>The most competitive place is <strong>{tr(masDemanda.area)}</strong> ({masDemanda.candidatos_por_plaza} candidates per place). Technical areas with few applications are the ones to promote among candidates who were not selected.</Idea>}
      </Seccion>

      {/* ---------------- MONEY ---------------- */}
      <Seccion titulo="5. Money: what the venues cost vs what the box office brings in" sub="Venues and tickets only (does not include costumes, grants or other costs).">
        <div className="grid gap-3 md:grid-cols-4">
          {[
            { t: "Revenue", v: eur(n(e.recaudacion)) },
            { t: "Venue costs", v: eur(n(e.coste_total)) },
            { t: "Balance", v: eur(n(e.balance)) },
            { t: "Cost per rehearsal attendance", v: eur(n(e.coste_ensayos) / (n(e.asistencias_participantes) || 1)) },
          ].map((k) => (
            <div key={k.t} className="rounded border border-zinc-200 p-3"><div className="text-xs text-zinc-500">{k.t}</div><div className="text-xl font-semibold">{k.v}</div></div>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-1">
            <h3 className="font-medium">Venue costs per month</h3>
            {mes.map((m) => (
              <div key={m.mes} className="grid grid-cols-[5rem_1fr] items-center gap-2 text-sm">
                <span>{m.mes}</span><Barra valor={n(m.total)} max={maxMes} texto={eur(n(m.total))} color="bg-rose-400" />
              </div>
            ))}
          </div>
          <div className="space-y-1">
            <h3 className="font-medium">Does each show cover the auditorium?</h3>
            <table className="w-full text-sm">
              <thead className="text-left text-zinc-500"><tr><th>Show</th><th>Revenue</th><th>Auditorium</th><th>Margin</th></tr></thead>
              <tbody>{fb.map((f) => (
                <tr key={f.funcion} className="border-t border-zinc-100"><td className="py-1">{tr(String(f.funcion)).split(" · ")[0]}</td><td>{eur(n(f.recaudacion))}</td><td>{eur(n(f.coste_auditorio))}</td>
                  <td className={n(f.margen) < 0 ? "text-red-700" : "text-emerald-700"}>{eur(n(f.margen))}</td></tr>))}
              </tbody>
            </table>
            <h3 className="pt-2 font-medium">By venue</h3>
            <table className="w-full text-sm">
              <tbody>{esp.map((x) => (
                <tr key={x.espacio_id} className="border-t border-zinc-100"><td className="py-1">{x.empresa}</td><td className="text-zinc-500">{x.usos} uses</td><td>{eur(n(x.coste))}</td></tr>))}
              </tbody>
            </table>
          </div>
        </div>
        <Idea>The box office ({eur(n(e.recaudacion))}) covers the venues ({eur(n(e.coste_total))}) with {eur(n(e.balance))} to spare, but almost all the cost falls in April and May, when the technical rehearsals take place in the auditorium ({eur(n(e.coste_ensayos))} on rehearsals in total). Getting a free council venue for the technical rehearsals is the biggest possible saving. The third show leaves the smallest margin ({eur(n(fb[2]?.margen))}).</Idea>
      </Seccion>

      {/* ---------------- FAMILIES AND REACH ---------------- */}
      <Seccion titulo="6. Families and reach" sub="Who is not bringing an audience, and where people come from.">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-1">
            <h3 className="font-medium">Participants who have not brought a single ticket ({sinpub.length})</h3>
            <p className="text-xs text-zinc-500">They did not buy, and nobody used their code.</p>
            <ul className="text-sm">
              {sinpub.map((x) => (<li key={x.persona_id}><Link className="underline" href={`/personas/${x.persona_id}`}>{x.nombre_mostrar}</Link> · {tr(x.area)} · {tr(x.rol)}{x.es_menor ? " · under 18" : ""}</li>))}
            </ul>
            <Idea>Their family may have bought without using the code, or may not have heard about it. A reminder of the code before the next show will clear it up (segment «Participants who brought no audience»).</Idea>
          </div>
          <div className="space-y-1">
            <h3 className="font-medium">Where do the candidates come from?</h3>
            <table className="w-full text-sm">
              <thead className="text-left text-zinc-500"><tr><th>Town</th><th>Candidates</th><th>Participants</th><th>No-shows</th></tr></thead>
              <tbody>{ciud.slice(0, 10).map((x) => (
                <tr key={x.ciudad} className="border-t border-zinc-100"><td className="py-1">{ciudad(x.ciudad)}</td><td>{x.candidatos}</td><td>{x.participantes}</td><td>{p1(x.pct_no_presentados)}</td></tr>))}
              </tbody>
            </table>
            {ciudadTop && <Idea>{ciudad(ciudadTop.ciudad)} brings {ciudadTop.candidatos} candidates, but {fueraMadrid} come from other towns.{peorPresentacion ? ` In ${ciudad(peorPresentacion.ciudad)}, ${p1(peorPresentacion.pct_no_presentados)} did not show up: distance matters. A travelling casting in the outer towns could reach more people.` : ""}</Idea>}
          </div>
        </div>
      </Seccion>

      {/* ---------------- TASKS ---------------- */}
      <Seccion titulo="7. What to do with each person" sub="Each person has ONE action, the most urgent one (for example, an ambassador who dropped out shows up as «Call»). That is why these numbers do not have to match the segments.">
        <div className="space-y-1">
          {acc.map((a) => (
            <div key={a.accion} className="grid grid-cols-[22rem_1fr] items-center gap-2 text-sm">
              <span>{a.accion}</span>
              <Barra valor={n(a.personas)} max={Math.max(...acc.map((x) => n(x.personas)))} texto={plural(a.personas, "person", "people")} color="bg-teal-500" />
            </div>
          ))}
        </div>
      </Seccion>
    </div>
  );
}
