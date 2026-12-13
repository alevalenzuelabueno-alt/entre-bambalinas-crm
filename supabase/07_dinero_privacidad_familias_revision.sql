-- =====================================================================
-- Entre Bambalinas CRM · ampliación: dinero, privacidad, familias y alcance,
-- calidad por fuente, próxima acción por persona y resolución de la cola de revisión
-- =====================================================================

-- ---------- 1. DINERO: salas frente a taquilla ----------
create or replace view an_espacios with (security_invoker = on) as
select e.espacio_id, e.empresa, e.tipo_espacio, e.contacto_nombre, e.tarifa_eur, e.unidad_tarifa,
       count(r.*) usos, coalesce(sum(r.coste_eur), 0) coste
from espacio e left join reserva_espacio r using (espacio_id)
group by e.espacio_id order by coste desc;

create or replace view an_economia with (security_invoker = on) as
with r as (select * from reserva_espacio),
ped as (select distinct on (pedido_id) * from src_entradas order by pedido_id, fila_id),
asis as (select count(*) n from interaccion i join persona p using (persona_id)
         where i.tipo = 'asistencia_ensayo' and p.rol_principal = 'participante')
select
  (select coalesce(sum(coste_eur), 0) from r where uso not in ('Función', 'Almacén escenografía')) coste_ensayos,
  (select coalesce(sum(coste_eur), 0) from r where uso = 'Función') coste_funciones,
  (select coalesce(sum(coste_eur), 0) from r where uso = 'Almacén escenografía') coste_almacen,
  (select coalesce(sum(coste_eur), 0) from r) coste_total,
  (select sum(importe_total_eur) from ped) recaudacion,
  (select sum(importe_total_eur) from ped) - (select coalesce(sum(coste_eur), 0) from r) balance,
  (select count(*) from r where uso not in ('Función', 'Almacén escenografía')) dias_ensayo,
  (select n from asis) asistencias_participantes,
  (select count(*) from participacion where area <> 'Equipo de coordinación') participantes,
  (select sum(entradas_general + entradas_reducida) from ped) entradas;

create or replace view an_funcion_balance with (security_invoker = on) as
select f.funcion, f.entradas, f.recaudacion, 650::numeric coste_auditorio, f.recaudacion - 650 margen,
       round(f.recaudacion / nullif(f.entradas, 0), 2) precio_medio
from an_funciones f order by f.funcion;

create or replace view an_coste_mes with (security_invoker = on) as
select to_char(date_trunc('month', fecha), 'YYYY-MM') mes,
       sum(coste_eur) filter (where uso not in ('Función', 'Almacén escenografía')) ensayos,
       sum(coste_eur) filter (where uso = 'Función') funciones,
       sum(coste_eur) filter (where uso = 'Almacén escenografía') almacen,
       sum(coste_eur) total
from reserva_espacio group by 1 order by 1;

-- ---------- 2. PRIVACIDAD ----------
create or replace view an_privacidad_resumen with (security_invoker = on) as
select
  count(*) personas,
  count(*) filter (where consent_comunicaciones) con_permiso,
  count(*) filter (where not consent_comunicaciones) sin_permiso,
  count(*) filter (where es_menor) menores,
  count(*) filter (where es_menor and not coalesce(autorizacion_tutor, false)) menores_sin_autorizacion,
  count(*) filter (where rol_principal = 'participante') participantes,
  count(*) filter (where rol_principal = 'participante' and not derechos_imagen) participantes_sin_imagen,
  count(*) filter (where email_norm is null and telefono_norm is null) sin_canal
from persona_perfil;

create or replace view an_privacidad_lista with (security_invoker = on) as
select persona_id, nombre_mostrar, rol_principal, area_participacion area, es_menor, autorizacion_tutor,
       derechos_imagen, consent_comunicaciones,
       case
         when rol_principal = 'participante' and not derechos_imagen then 'No puede salir en fotos, vídeos ni redes'
         when es_menor and not coalesce(autorizacion_tutor, false) then 'Menor sin autorización del tutor: no escribirle ni publicar nada'
       end aviso
from persona_perfil
where (rol_principal = 'participante' and not derechos_imagen)
   or (es_menor and not coalesce(autorizacion_tutor, false))
order by (rol_principal = 'participante') desc, nombre_mostrar;

create or replace view an_consent_fuente with (security_invoker = on) as
select case when consent_comunicaciones then consent_fuente else 'sin permiso' end fuente, count(*) personas
from persona where merged_into is null group by 1 order by personas desc;

-- ---------- 3. FAMILIAS Y ALCANCE ----------
-- Participantes que no han movido ninguna entrada (ni compra propia ni nadie con su código)
create or replace view an_participantes_sin_publico with (security_invoker = on) as
select persona_id, nombre_mostrar, area_participacion area, rol_participacion rol, es_menor, num_compras,
       entradas_traidas_con_su_codigo, consent_comunicaciones
from persona_perfil
where rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0
order by nombre_mostrar;

create or replace view an_ciudades with (security_invoker = on) as
select ciudad, count(*) candidatos,
       count(*) filter (where resultado_casting <> 'No se presentó') se_presentaron,
       count(*) filter (where rol_principal = 'participante') participantes,
       round(100.0 * count(*) filter (where resultado_casting = 'No se presentó') / count(*), 1) pct_no_presentados,
       count(*) filter (where num_compras > 0) compraron
from persona_perfil where ciudad is not null
group by ciudad order by candidatos desc;

-- ---------- 4. CALIDAD POR FUENTE ----------
create or replace view an_calidad_fuente with (security_invoker = on) as
with f as (
  select 'Formulario del casting' fuente, 'casting' k, solicitud_id fila_id, email, movil tel, nombre_completo nombre, true trae_email from src_casting
  union all select 'Hojas de firmas', 'asistencia', registro_id, null, movil, nombre, false from src_asistencia
  union all select 'Venta de entradas', 'entradas', fila_id::text, email_comprador, telefono_opcional, nombre_comprador, true from src_entradas
  union all select 'Lista del equipo', 'equipo', equipo_id, email, telefono, nombre, true from src_equipo)
select f.fuente, count(*) filas,
  case when bool_or(trae_email) then round(100.0 * count(*) filter (where norm_email(email) is not null) / count(*), 1) end pct_email_valido,
  case when bool_or(trae_email) then count(*) filter (where email is not null and email <> lower(btrim(email))) end emails_mal_escritos,
  round(100.0 * count(*) filter (where norm_phone(tel) is not null) / count(*), 1) pct_movil_valido,
  count(*) filter (where tel is not null and tel !~ '^[0-9]{9}$') moviles_con_formato_raro,
  count(*) filter (where tel is not null and norm_phone(tel) is null) moviles_ilegibles,
  count(*) filter (where norm_name(nombre) is null) nombres_inutilizables,
  count(*) filter (where l.metodo_match = 'duplicado_exacto') duplicados_exactos,
  count(*) filter (where l.link_id is null) sin_resolver
from f left join persona_fuente_link l on l.fuente = f.k and l.fila_id = f.fila_id
group by f.fuente order by filas desc;

-- ---------- 5. PRÓXIMA ACCIÓN POR PERSONA ----------
create or replace view persona_accion with (security_invoker = on) as
select persona_id,
  case
    when es_menor and not coalesce(autorizacion_tutor, false) then 'Pedir autorización al tutor'
    when rol_principal = 'participante' and fecha_baja is not null then 'Llamar: se ha dado de baja'
    when rol_principal = 'participante' and en_riesgo then 'Llamar esta semana: está dejando de venir'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo >= 10 then 'Agradecer: es embajador/a'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 then 'Recordarle su código para familia y amigos'
    when rol_principal in ('participante', 'equipo') then 'Nada pendiente'
    when not consent_comunicaciones and email_norm is null and telefono_norm is null then 'Sin datos de contacto: pedirlos en el próximo evento'
    when not consent_comunicaciones then 'No escribir: no ha dado permiso'
    when email_norm is null then 'Pedir el email en el próximo contacto'
    when num_eventos_abiertos > 0 and num_compras = 0 then 'Invitar a la próxima función'
    when rol_principal = 'candidato' and resultado_casting = 'No se presentó' then 'Preguntar por qué no vino al casting e invitarle a la próxima'
    when rol_principal = 'candidato' then 'Invitar a la próxima convocatoria o a un área técnica'
    when num_funciones >= 2 or gasto_eur >= 60 then 'Preventa de la próxima función'
    when num_compras > 0 then 'Avisar de la próxima función'
    else 'Sin acción'
  end accion,
  case
    when es_menor and not coalesce(autorizacion_tutor, false) then 'Es menor y no tenemos la autorización de su madre/padre/tutor.'
    when rol_principal = 'participante' and fecha_baja is not null then 'Último ensayo el ' || to_char(fecha_baja, 'DD/MM/YYYY') || '. Saber por qué y si volvería en otro rol.'
    when rol_principal = 'participante' and en_riesgo then 'Ha venido a ' || ensayos_ultimas_8 || ' de los últimos 8 ensayos.'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo >= 10 then 'Ha traído ' || entradas_traidas_con_su_codigo || ' entradas con su código.'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 then 'Nadie ha comprado entrada con su código.'
    when not consent_comunicaciones and email_norm is null and telefono_norm is null then 'No tenemos ni email ni móvil.'
    when not consent_comunicaciones then 'Tenemos sus datos pero no su permiso.'
    when email_norm is null then 'Solo tenemos su móvil (firmó en papel).'
    when num_eventos_abiertos > 0 and num_compras = 0 then 'Vino a un ensayo abierto o taller pero no compró entrada.'
    when rol_principal = 'candidato' then 'Se apuntó al casting (' || coalesce(resultado_casting, '') || ').'
    when num_funciones >= 2 or gasto_eur >= 60 then 'De lo mejor del público: ' || num_funciones || ' funciones, ' || gasto_eur || ' €.'
    when num_compras > 0 then 'Compró para una función.'
    else ''
  end motivo
from persona_perfil;

create or replace view an_acciones with (security_invoker = on) as
select accion, count(*) personas from persona_accion group by 1 order by personas desc;

-- ---------- 6. RESOLVER LA COLA DE REVISIÓN ----------
-- Las decisiones se guardan aparte para que sobrevivan si se vuelve a ejecutar resolver_identidades()
create table if not exists decision_revision (
  decision_id bigserial primary key,
  fuente text not null, fila_id text not null, persona_candidata_id bigint not null,
  decision text not null check (decision in ('fusionar', 'descartar')),
  decidido_at timestamptz default now(),
  unique (fuente, fila_id, persona_candidata_id));
alter table revision_pendiente add column if not exists resuelto_at timestamptz;
alter table decision_revision enable row level security;
drop policy if exists lectura_publica on decision_revision;
create policy lectura_publica on decision_revision for select to anon, authenticated using (true);

-- Funde la persona B en la A (B queda apuntando a A; todo lo de B pasa a A)
create or replace function fusionar_personas(a bigint, b bigint) returns void language plpgsql as $$
begin
  if a = b then return; end if;
  update persona_fuente_link set persona_id = a where persona_id = b;
  update interaccion set persona_id = a where persona_id = b;
  update participacion set persona_id = a where persona_id = b;
  update persona pa set
    email_norm = coalesce(pa.email_norm, pb.email_norm),
    telefono_norm = coalesce(pa.telefono_norm, pb.telefono_norm),
    nombre_mostrar = coalesce(pa.nombre_mostrar, pb.nombre_mostrar),
    consent_comunicaciones = pa.consent_comunicaciones or pb.consent_comunicaciones,
    consent_fuente = coalesce(pa.consent_fuente, pb.consent_fuente),
    consent_fecha = least(pa.consent_fecha, pb.consent_fecha)
  from persona pb where pa.persona_id = a and pb.persona_id = b;
  update persona set merged_into = a where persona_id = b;
  update persona set merged_into = a where merged_into = b;
  -- recalcular la etapa de la superviviente
  update persona p set etapa = case
      when exists (select 1 from participacion x where x.persona_id = a and x.fecha_baja is not null) then 'baja'
      when n.e >= 2 then 'repetidor' when n.e = 1 then 'asistente' else 'interesado' end
  from (select count(*) filter (where tipo in ('asistencia_ensayo','asistencia_evento_abierto','compra_entradas')) e
        from interaccion where persona_id = a) n
  where p.persona_id = a;
end $$;

-- Aplica una decisión (o todas las guardadas si se llama sin argumentos tras reconstruir)
create or replace function aplicar_decision(d decision_revision) returns void language plpgsql as $$
declare v_pid bigint;
begin
  if d.decision = 'descartar' then
    update revision_pendiente set estado = 'descartado', resuelto_at = d.decidido_at
      where fuente = d.fuente and fila_id = d.fila_id and persona_candidata_id = d.persona_candidata_id;
    return;
  end if;
  select persona_id into v_pid from persona_fuente_link where fuente = d.fuente and fila_id = d.fila_id;
  if v_pid is not null then
    perform fusionar_personas(d.persona_candidata_id, v_pid);
  else
    insert into persona_fuente_link (persona_id, fuente, fila_id, metodo_match, score)
      values (d.persona_candidata_id, d.fuente, d.fila_id, 'revision_manual', 0.7);
    insert into interaccion (persona_id, fecha, tipo, detalle, importe_eur, num_entradas, canal, fuente, fila_id)
    select d.persona_candidata_id, a.fecha::date,
           case when a.tipo = 'visitante' then 'asistencia_evento_abierto' else 'asistencia_ensayo' end, a.sesion,
           null, null, null, 'asistencia', a.registro_id
    from src_asistencia a where d.fuente = 'asistencia' and a.registro_id = d.fila_id
    union all
    select d.persona_candidata_id, to_timestamp(e.fecha_compra, 'YYYY-MM-DD HH24:MI'), 'compra_entradas', e.funcion,
           e.importe_total_eur, e.entradas_general + e.entradas_reducida, e.canal_venta, 'entradas', e.fila_id::text
    from src_entradas e where d.fuente = 'entradas' and e.fila_id::text = d.fila_id;
  end if;
  update revision_pendiente set estado = 'fusionado_manual', resuelto_at = d.decidido_at
    where fuente = d.fuente and fila_id = d.fila_id and persona_candidata_id = d.persona_candidata_id;
  -- cualquier otro candidato para la misma fila queda descartado
  update revision_pendiente set estado = 'descartado', resuelto_at = d.decidido_at
    where fuente = d.fuente and fila_id = d.fila_id and estado = 'pendiente';
end $$;

create or replace function resolver_revision(p_revision_id bigint, p_decision text) returns text
language plpgsql security definer set search_path = public as $$
declare r revision_pendiente; d decision_revision;
begin
  select * into r from revision_pendiente where revision_id = p_revision_id;
  if r is null or r.estado <> 'pendiente' then return 'Este caso ya no está pendiente.'; end if;
  if p_decision not in ('fusionar', 'descartar') then return 'Decisión no válida.'; end if;
  insert into decision_revision (fuente, fila_id, persona_candidata_id, decision)
    values (r.fuente, r.fila_id, r.persona_candidata_id, p_decision)
    on conflict (fuente, fila_id, persona_candidata_id) do update set decision = excluded.decision, decidido_at = now()
    returning * into d;
  perform aplicar_decision(d);
  return case p_decision when 'fusionar' then 'Fusionado.' else 'Descartado.' end;
end $$;

create or replace function aplicar_decisiones_guardadas() returns void language plpgsql as $$
declare d decision_revision;
begin
  for d in select * from decision_revision order by decidido_at loop
    perform aplicar_decision(d);
  end loop;
end $$;

revoke all on function resolver_revision(bigint, text) from public;
grant execute on function resolver_revision(bigint, text) to anon, authenticated;
revoke all on function fusionar_personas(bigint, bigint), aplicar_decision(decision_revision), aplicar_decisiones_guardadas() from public, anon, authenticated;

grant select on an_espacios, an_economia, an_funcion_balance, an_coste_mes, an_privacidad_resumen, an_privacidad_lista,
  an_consent_fuente, an_participantes_sin_publico, an_ciudades, an_calidad_fuente, persona_accion, an_acciones,
  decision_revision to anon, authenticated;

-- Segmento nuevo: participantes cuyas familias no han comprado
insert into segmento (nombre, descripcion, criterios)
select 'Participantes sin público', 'Ni han comprado ni nadie ha usado su código. Acción: recordarles el código para su familia y amigos.',
       '{"tipo": "participantes", "embajador_max": 0, "compro": false, "canal": "email"}'::jsonb
where not exists (select 1 from segmento where nombre = 'Participantes sin público');

-- Criterio nuevo en segmentos (embajador_max) y aplicar decisiones manuales al reconstruir
do $do$
declare d text;
begin
  d := pg_get_functiondef('audiencia_segmento(jsonb)'::regprocedure);
  if position('embajador_max' in d) = 0 then
    d := replace(d, $x$    and (c->>'compro' is null$x$,
      $x$    and (c->>'embajador_max' is null or m.entradas_traidas_con_su_codigo <= (c->>'embajador_max')::numeric)
    and (c->>'compro' is null$x$);
    execute d;
  end if;
  d := pg_get_functiondef('resolver_identidades()'::regprocedure);
  if position('aplicar_decisiones_guardadas' in d) = 0 then
    d := replace(d, $x$  return query$x$, $x$  perform aplicar_decisiones_guardadas();

  return query$x$);
    execute d;
  end if;
end $do$;

-- Detalle legible de la cola de revisión (para la pantalla de calidad)
create or replace view revision_detalle with (security_invoker = on) as
with filas as (
  select 'casting' fuente, solicitud_id fila_id, nombre_completo nombre, email, movil tel, 'Casting ' || marca_temporal detalle from src_casting
  union all select 'asistencia', registro_id, nombre, null, movil, sesion || ' ' || fecha from src_asistencia
  union all select 'entradas', fila_id::text, nombre_comprador, email_comprador, telefono_opcional, 'Compra ' || fecha_compra || ' · ' || funcion from src_entradas
  union all select 'equipo', equipo_id, nombre, email, telefono, cargo from src_equipo)
select r.revision_id, r.fuente, r.fila_id, r.motivo, r.estado, r.resuelto_at,
       coalesce(f.nombre, pm.nombre_mostrar) fila_nombre, coalesce(f.email, pm.email_norm) fila_email,
       coalesce(f.tel, pm.telefono_norm) fila_movil, f.detalle fila_detalle,
       l.persona_id fila_persona_id,
       r.persona_candidata_id, c.nombre_mostrar cand_nombre, c.email_norm cand_email, c.telefono_norm cand_movil, c.rol_principal cand_rol
from revision_pendiente r
left join filas f on f.fuente = r.fuente and f.fila_id = r.fila_id
left join persona pm on r.fuente = 'persona' and pm.persona_id::text = r.fila_id
left join persona_fuente_link l on l.fuente = r.fuente and l.fila_id = r.fila_id
left join persona c on c.persona_id = r.persona_candidata_id;
grant select on revision_detalle to anon, authenticated;
