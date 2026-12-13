import Link from "next/link";
import type { ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import Barra from "@/components/Barra";
import { eur, fecha, ROL_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

const n = (v: unknown) => Number(v ?? 0);
const p1 = (v: unknown) => `${n(v).toFixed(1).replace(".", ",")} %`;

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
        <h1 className="text-2xl font-semibold">Análisis</h1>
        <p className="text-sm text-zinc-600">Todo se calcula en vivo a partir de las fichas unificadas. Las 💡 son lecturas automáticas de los datos.</p>
      </div>

      {/* ---------------- ORIGEN ---------------- */}
      <Seccion titulo="1. ¿Cómo nos conoce la gente?" sub="Según el PRIMER contacto de cada persona: lo que contestó en el casting, si compró con el código de un participante o si vino primero a un ensayo abierto. Por eso «Ensayo abierto o taller» es menor que el total de gente que vino a uno (sección 3).">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500"><tr><th className="py-1">Cómo nos conoció</th><th className="w-1/4">Personas</th><th>Participantes</th><th>Compraron</th><th>Entradas</th><th>Gasto</th><th>Con permiso</th></tr></thead>
            <tbody>
              {ori.map((o) => (
                <tr key={o.origen} className="border-t border-zinc-100">
                  <td className="py-1">{o.origen}</td>
                  <td><Barra valor={n(o.personas)} max={Math.max(...ori.map((x) => n(x.personas)))} color={/^(No lo sabemos|Posible duplicado)/.test(String(o.origen)) ? "bg-zinc-400" : "bg-violet-500"} /></td>
                  <td>{o.participantes}</td><td>{p1(o.pct_compra)}</td><td>{o.entradas}</td><td>{eur(n(o.gasto))}</td><td>{o.con_permiso}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(() => {
          const sinDato = ori.filter((o) => String(o.origen).startsWith("No lo sabemos")).reduce((a, o) => a + n(o.personas), 0);
          const totalO = ori.reduce((a, o) => a + n(o.personas), 0);
          const inv = ori.find((o) => o.origen === "Invitación de un participante");
          const redes = ori.filter((o) => ["Instagram", "TikTok"].includes(o.origen));
          const entOri = ori.reduce((a, o) => a + n(o.entradas), 0);
          const entTot = fun.reduce((a, f) => a + n(f.entradas), 0);
          return (<>
            {entTot > entOri && <p className="text-xs text-zinc-500">Suman {entOri} entradas y no {entTot}: las otras {entTot - entOri} se vendieron en taquilla sin ningún dato de quién las compró, así que no tienen persona.</p>}
            <Idea>De <strong>{sinDato}</strong> personas ({p1((100 * sinDato) / (totalO || 1))}) no sabemos cómo nos conocieron: compraron entrada y la plataforma no lo pregunta. Añadir «¿cómo nos has conocido?» al comprar es el cambio más barato para medir de verdad la difusión.</Idea>
            {inv && <Idea>El boca a boca de los participantes trajo a <strong>{inv.personas}</strong> personas nuevas y <strong>{inv.entradas}</strong> entradas ({eur(n(inv.gasto))}). Es el canal de público que mejor funciona y no cuesta nada.</Idea>}
            {redes.length > 0 && <Idea>Instagram y TikTok traen a {redes.reduce((a, o) => a + n(o.personas), 0)} candidatos al casting, pero no convierten igual: {redes.map((o) => `${o.origen} → ${o.participantes} participantes de ${o.personas}`).join(" · ")}.</Idea>}
          </>);
        })()}
      </Seccion>

      {/* ---------------- PARTICIPANTES ---------------- */}
      <Seccion titulo="2. Participantes: quién viene, quién se está yendo" sub="Solo los 30 jóvenes del musical (el equipo de coordinación va aparte).">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500"><tr><th className="py-1">Área</th><th>Personas</th><th className="w-1/3">Asistencia media (activos)</th><th>Bajas</th><th>En riesgo</th><th>Menores</th><th>Entradas que traen</th></tr></thead>
            <tbody>
              {area.map((a) => (
                <tr key={a.area} className="border-t border-zinc-100">
                  <td className="py-1">{a.area}</td><td>{a.participantes}</td>
                  <td><Barra valor={n(a.asistencia_media)} max={100} texto={p1(a.asistencia_media)} color={n(a.asistencia_media) < 70 ? "bg-red-400" : "bg-emerald-500"} /></td>
                  <td className={n(a.bajas) ? "font-medium text-red-700" : ""}>{a.bajas}</td>
                  <td className={n(a.en_riesgo) ? "font-medium text-amber-700" : ""}>{a.en_riesgo}</td>
                  <td>{a.menores}</td><td>{a.entradas_traidas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {peorArea && <Idea>El área con peor asistencia entre quienes siguen activos es <strong>{peorArea.area}</strong> ({p1(peorArea.asistencia_media)} de media). Ahí se concentra el riesgo de que falte gente el día del estreno.</Idea>}

        <h3 className="pt-2 font-medium">Asistencia en cada ensayo (sobre los participantes que seguían activos)</h3>
        <div className="flex h-40 items-end gap-1">
          {ses.map((s) => (
            <div key={s.fecha} className="group relative flex-1">
              <div className={`rounded-t ${/abierto|Taller/.test(s.sesion) ? "bg-amber-400" : /general|técnico/.test(s.sesion) ? "bg-indigo-600" : "bg-indigo-400"}`}
                style={{ height: `${(n(s.pct) / 100) * 150}px` }} title={`${fecha(s.fecha)} · ${s.sesion}: ${s.vinieron}/${s.activos} (${p1(s.pct)})`} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-zinc-500"><span>oct 2025</span><span>ene</span><span>mar (intensivos)</span><span>may 2026</span></div>
        <p className="text-xs text-zinc-500">Morado claro: ensayos normales · morado oscuro: técnicos y generales · amarillo: abiertos/talleres. Pasa el ratón por una barra para ver el detalle.</p>
        {peorSesion && <Idea>El peor día fue el <strong>{fecha(peorSesion.fecha)}</strong> ({peorSesion.sesion}): vinieron {peorSesion.vinieron} de {peorSesion.activos}. Los meses de ensayos intensivos (marzo) son cuando se producen las bajas.</Idea>}

        <h3 className="pt-2 font-medium">A quién hay que contactar ({alerta.length})</h3>
        <p className="text-xs text-zinc-500">Es seguimiento de su participación, no marketing. Con menores sin autorización del tutor, el contacto va a través de su familia.</p>
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500"><tr><th className="py-1">Participante</th><th>Área · rol</th><th>Asistencia</th><th>Últimos 8 ensayos</th><th>Situación</th></tr></thead>
          <tbody>
            {alerta.map((s) => (
              <tr key={s.persona_id} className="border-t border-zinc-100">
                <td className="py-1"><Link className="underline" href={`/personas/${s.persona_id}`}>{s.nombre_mostrar}</Link>{s.es_menor && <span className="ml-1 text-xs text-zinc-500">(menor)</span>}</td>
                <td>{s.area} · {s.rol}</td><td>{p1(s.pct_asistencia_ensayos)}</td><td>{s.ensayos_ultimas_8} de 8</td>
                <td>{s.fecha_baja ? <span className="text-red-700">Baja · último ensayo {fecha(s.fecha_baja)}</span> : <span className="text-amber-700">En riesgo</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="pt-2 font-medium">Embajadores: participantes que más público traen con su código</h3>
        <div className="space-y-1">
          {emb.slice(0, 10).map((e) => (
            <div key={e.persona_id} className="grid grid-cols-[12rem_1fr] items-center gap-2 text-sm">
              <Link className="truncate underline" href={`/personas/${e.persona_id}`}>{e.nombre_mostrar}</Link>
              <Barra valor={n(e.entradas)} max={n(emb[0]?.entradas)} texto={`${e.entradas} entradas`} />
            </div>
          ))}
        </div>
        <Idea>Entre todos los participantes han traído <strong>{totalTraidas}</strong> entradas con su código ({p1((100 * totalTraidas) / (totEntradas || 1))} de todas las vendidas). Solo los 5 primeros traen {top5}: merecen un agradecimiento y ser la cara de la difusión.</Idea>
      </Seccion>

      {/* ---------------- PÚBLICO ---------------- */}
      <Seccion titulo="3. Público y entradas" sub="Cada pedido cuenta una vez (también la taquilla sin datos).">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500"><tr><th className="py-1">Función</th><th className="w-1/3">Entradas</th><th>Pedidos</th><th>Entradas/pedido</th><th>Recaudación</th><th>Con código</th><th>Taquilla</th></tr></thead>
            <tbody>
              {fun.map((f) => (
                <tr key={f.funcion} className="border-t border-zinc-100">
                  <td className="py-1">{f.funcion}</td>
                  <td><Barra valor={n(f.entradas)} max={Math.max(...fun.map((x) => n(x.entradas)))} /></td>
                  <td>{f.pedidos}</td><td>{String(f.entradas_por_pedido).replace(".", ",")}</td><td>{eur(n(f.recaudacion))}</td>
                  <td>{p1(f.pct_con_codigo)}</td><td>{p1(f.pct_taquilla)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-1">
            <h3 className="font-medium">¿Con cuánta antelación se compra?</h3>
            {ant.map((a) => (
              <div key={a.tramo} className="grid grid-cols-[9rem_1fr] items-center gap-2 text-sm">
                <span>{String(a.tramo).slice(3)}</span>
                <Barra valor={n(a.pedidos)} max={Math.max(...ant.map((x) => n(x.pedidos)))} texto={`${a.pedidos} pedidos`} color="bg-sky-500" />
              </div>
            ))}
            {ultimaHora && <Idea>El <strong>{p1((100 * n(ultimaHora.pedidos)) / (totPedidos || 1))}</strong> de los pedidos se hacen en los 3 últimos días: el recordatorio de la semana del estreno es el email que más importa.</Idea>}
          </div>
          <div className="space-y-1">
            <h3 className="font-medium">¿Quién compra?</h3>
            <table className="w-full text-sm">
              <thead className="text-left text-zinc-500"><tr><th>Rol</th><th>Personas</th><th>Compran</th><th>Gasto medio</th></tr></thead>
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
              De las <strong>{c.fueron_a_evento}</strong> personas (sin contar participantes ni equipo) que vinieron a un ensayo abierto o taller,
              solo <strong>{c.y_compraron}</strong> compraron entrada ({p1((100 * n(c.y_compraron)) / (n(c.fueron_a_evento) || 1))}).
              Los otros {n(c.fueron_a_evento) - n(c.y_compraron)} son el segmento de conversión más claro.
            </Idea>
          </div>
        </div>
      </Seccion>

      {/* ---------------- CASTING ---------------- */}
      <Seccion titulo="4. Casting: de dónde viene el talento" sub="210 personas se apuntaron; 30 entraron.">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500"><tr><th className="py-1">Cómo nos conocieron</th><th className="w-1/3">Solicitudes</th><th>Se presentaron</th><th>Seleccionados</th><th>% selección</th><th>Acabaron comprando entrada</th></tr></thead>
            <tbody>
              {canal.map((k) => (
                <tr key={k.canal} className="border-t border-zinc-100">
                  <td className="py-1">{k.canal}</td>
                  <td><Barra valor={n(k.solicitudes)} max={Math.max(...canal.map((x) => n(x.solicitudes)))} color="bg-fuchsia-500" /></td>
                  <td>{k.se_presentaron}</td><td>{k.seleccionados}</td><td>{p1(k.pct_seleccion)}</td><td>{k.acabaron_comprando}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {mejorCanal && canal[0] && (mejorCanal.canal === canal[0].canal
          ? <Idea><strong>{mejorCanal.canal}</strong> trae a más candidatos y además tiene la mayor tasa de selección ({p1(mejorCanal.pct_seleccion)}): es donde conviene poner el esfuerzo de la próxima convocatoria.</Idea>
          : <Idea>El canal que trae a más gente ({canal[0].canal}) no es el que mejor convierte: <strong>{mejorCanal.canal}</strong> tiene la mayor tasa de selección ({p1(mejorCanal.pct_seleccion)}).</Idea>)}

        <h3 className="pt-2 font-medium">Demanda por área frente a plazas</h3>
        <div className="space-y-1">
          {carea.map((a) => (
            <div key={a.area} className="grid grid-cols-[13rem_1fr_7rem] items-center gap-2 text-sm">
              <span>{a.area}</span>
              <Barra valor={n(a.solicitudes)} max={Math.max(...carea.map((x) => n(x.solicitudes)))} texto={`${a.solicitudes} solicitudes`} color="bg-fuchsia-400" />
              <span className="text-xs text-zinc-600">{n(a.plazas) ? `${a.plazas} plazas · ${String(a.candidatos_por_plaza).replace(".", ",")}/plaza` : "sin plazas"}</span>
            </div>
          ))}
        </div>
        {masDemanda && <Idea>La plaza más disputada es <strong>{masDemanda.area}</strong> ({String(masDemanda.candidatos_por_plaza).replace(".", ",")} candidatos por plaza). Las áreas técnicas con pocas solicitudes son las que hay que promocionar entre los candidatos no seleccionados.</Idea>}
      </Seccion>
      {/* ---------------- DINERO ---------------- */}
      <Seccion titulo="5. Dinero: lo que cuestan las salas frente a lo que entra por taquilla" sub="Solo espacios y entradas (no incluye vestuario, subvenciones ni otros gastos).">
        <div className="grid gap-3 md:grid-cols-4">
          {[
            { t: "Recaudación", v: eur(n(e.recaudacion)) },
            { t: "Coste de espacios", v: eur(n(e.coste_total)) },
            { t: "Balance", v: eur(n(e.balance)) },
            { t: "Coste por asistencia a ensayo", v: eur(n(e.coste_ensayos) / (n(e.asistencias_participantes) || 1)) },
          ].map((k) => (
            <div key={k.t} className="rounded border border-zinc-200 p-3"><div className="text-xs text-zinc-500">{k.t}</div><div className="text-xl font-semibold">{k.v}</div></div>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-1">
            <h3 className="font-medium">Coste de espacios por mes</h3>
            {mes.map((m) => (
              <div key={m.mes} className="grid grid-cols-[5rem_1fr] items-center gap-2 text-sm">
                <span>{m.mes}</span><Barra valor={n(m.total)} max={maxMes} texto={eur(n(m.total))} color="bg-rose-400" />
              </div>
            ))}
          </div>
          <div className="space-y-1">
            <h3 className="font-medium">¿Cubre cada función el auditorio?</h3>
            <table className="w-full text-sm">
              <thead className="text-left text-zinc-500"><tr><th>Función</th><th>Recaudación</th><th>Auditorio</th><th>Margen</th></tr></thead>
              <tbody>{fb.map((f) => (
                <tr key={f.funcion} className="border-t border-zinc-100"><td className="py-1">{String(f.funcion).split(" · ")[0]}</td><td>{eur(n(f.recaudacion))}</td><td>{eur(n(f.coste_auditorio))}</td>
                  <td className={n(f.margen) < 0 ? "text-red-700" : "text-emerald-700"}>{eur(n(f.margen))}</td></tr>))}
              </tbody>
            </table>
            <h3 className="pt-2 font-medium">Por espacio</h3>
            <table className="w-full text-sm">
              <tbody>{esp.map((x) => (
                <tr key={x.espacio_id} className="border-t border-zinc-100"><td className="py-1">{x.empresa}</td><td className="text-zinc-500">{x.usos} usos</td><td>{eur(n(x.coste))}</td></tr>))}
              </tbody>
            </table>
          </div>
        </div>
        <Idea>La taquilla ({eur(n(e.recaudacion))}) cubre los espacios ({eur(n(e.coste_total))}) con {eur(n(e.balance))} de margen, pero casi todo el gasto se concentra en abril y mayo, cuando los ensayos técnicos se hacen en el auditorio ({eur(n(e.coste_ensayos))} en ensayos en total). Pedir la cesión de una sala municipal para los ensayos técnicos es el mayor ahorro posible. La tercera función es la que menos margen deja ({eur(n(fb[2]?.margen))}).</Idea>
      </Seccion>

      {/* ---------------- FAMILIAS Y ALCANCE ---------------- */}
      <Seccion titulo="6. Familias y alcance" sub="Quién no está moviendo público y de dónde viene la gente.">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-1">
            <h3 className="font-medium">Participantes que no han movido ninguna entrada ({sinpub.length})</h3>
            <p className="text-xs text-zinc-500">Ni compraron ellos ni nadie usó su código.</p>
            <ul className="text-sm">
              {sinpub.map((x) => (<li key={x.persona_id}><Link className="underline" href={`/personas/${x.persona_id}`}>{x.nombre_mostrar}</Link> · {x.area} · {x.rol}{x.es_menor ? " · menor" : ""}</li>))}
            </ul>
            <Idea>Puede que su familia comprara sin poner el código, o que no se enteraran. Un mensaje recordando el código antes de la próxima función lo aclara (segmento «Participantes sin público»).</Idea>
          </div>
          <div className="space-y-1">
            <h3 className="font-medium">¿De dónde vienen los candidatos?</h3>
            <table className="w-full text-sm">
              <thead className="text-left text-zinc-500"><tr><th>Ciudad</th><th>Candidatos</th><th>Participantes</th><th>No se presentaron</th></tr></thead>
              <tbody>{ciud.slice(0, 10).map((x) => (
                <tr key={x.ciudad} className="border-t border-zinc-100"><td className="py-1">{x.ciudad}</td><td>{x.candidatos}</td><td>{x.participantes}</td><td>{p1(x.pct_no_presentados)}</td></tr>))}
              </tbody>
            </table>
            {ciudadTop && <Idea>{ciudadTop.ciudad} aporta {ciudadTop.candidatos} candidatos, pero {fueraMadrid} vienen de otros municipios.{peorPresentacion ? ` En ${peorPresentacion.ciudad} no se presentó el ${p1(peorPresentacion.pct_no_presentados)}: la distancia pesa. Un casting itinerante en la zona sur/norte podría captar más.` : ""}</Idea>}
          </div>
        </div>
      </Seccion>

      {/* ---------------- TAREAS ---------------- */}
      <Seccion titulo="7. Qué hacer con cada persona" sub="Cada persona tiene UNA sola acción, la más urgente (por ejemplo, una embajadora que se ha dado de baja sale como «Llamar»). Por eso estas cifras no tienen por qué coincidir con los segmentos.">
        <div className="space-y-1">
          {acc.map((a) => (
            <div key={a.accion} className="grid grid-cols-[22rem_1fr] items-center gap-2 text-sm">
              <span>{a.accion}</span>
              <Barra valor={n(a.personas)} max={Math.max(...acc.map((x) => n(x.personas)))} texto={`${a.personas} personas`} color="bg-teal-500" />
            </div>
          ))}
        </div>
      </Seccion>
    </div>
  );
}
