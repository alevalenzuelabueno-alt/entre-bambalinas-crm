-- =====================================================================
-- Entre Bambalinas CRM · perfil completo por persona + segmentos por tipo de audiencia + vistas de análisis
-- =====================================================================

-- ---------- PERFIL: todo lo calculable de una persona en una fila ----------
create or replace view persona_perfil with (security_invoker = on) as
with cast_ as (
  select distinct on (l.persona_id) l.persona_id, c.resultado_casting, c.area_interes, c.como_nos_conociste
  from persona_fuente_link l join src_casting c on l.fuente = 'casting' and c.solicitud_id = l.fila_id
  order by l.persona_id, c.solicitud_id desc),
compras as (
  select l.persona_id,
         count(distinct e.funcion) num_funciones,
         bool_or(e.codigo_promocional is not null) vino_por_codigo,
         mode() within group (order by e.canal_venta) canal_compra,
         min(to_date(left(e.fecha_compra, 10), 'YYYY-MM-DD')) primera_compra
  from persona_fuente_link l join src_entradas e on l.fuente = 'entradas' and e.fila_id::text = l.fila_id
  where l.metodo_match <> 'duplicado_exacto'
  group by l.persona_id),
ult as (
  select persona_id, count(*) ensayos_ultimas_8
  from interaccion where tipo = 'asistencia_ensayo' and fecha >= date '2026-04-11' group by persona_id)
select p.persona_id, p.nombre_mostrar, p.email_norm, p.telefono_norm, p.ciudad, p.rol_principal, p.etapa,
       p.es_menor, p.autorizacion_tutor, p.derechos_imagen, p.consent_comunicaciones,
       m.gasto_eur, m.num_compras, m.num_entradas, m.num_eventos_abiertos, m.num_ensayos,
       m.pct_asistencia_ensayos, m.entradas_traidas_con_su_codigo, m.primera_interaccion, m.ultima_interaccion,
       pa.area area_participacion, pa.rol rol_participacion, pa.fecha_baja,
       coalesce(u.ensayos_ultimas_8, 0) ensayos_ultimas_8,
       (p.rol_principal = 'participante' and pa.fecha_baja is null and coalesce(u.ensayos_ultimas_8, 0) < 5) en_riesgo,
       c.resultado_casting, c.area_interes, c.como_nos_conociste,
       coalesce(co.num_funciones, 0) num_funciones, coalesce(co.vino_por_codigo, false) vino_por_codigo, co.canal_compra
from persona p
join persona_metricas m using (persona_id)
left join participacion pa on pa.persona_id = p.persona_id and pa.area <> 'Equipo de coordinación'
left join cast_ c on c.persona_id = p.persona_id
left join compras co on co.persona_id = p.persona_id
left join ult u on u.persona_id = p.persona_id
where p.merged_into is null;
-- en_riesgo: participante sin baja que ha venido a menos de 5 de los últimos 8 ensayos (desde el 11/04/2026)

-- ---------- SEGMENTOS: los criterios dependen del tipo de audiencia ----------
create or replace function audiencia_segmento(c jsonb)
returns table(persona_id bigint, nombre text, email text, movil text, rol text, etapa text,
              gasto_eur numeric, ultima_interaccion date)
language sql stable as $$
  with m as (select * from persona_perfil),
  umbral as (
    select percentile_cont(1 - coalesce((c->>'top_gasto_pct')::numeric, 100) / 100.0)
           within group (order by gasto_eur) u
    from m where gasto_eur > 0),
  arr as (select
    array(select jsonb_array_elements_text(coalesce(c->'roles', '[]'))) roles,
    array(select jsonb_array_elements_text(coalesce(c->'etapas', '[]'))) etapas,
    array(select jsonb_array_elements_text(coalesce(c->'areas', '[]'))) areas,
    array(select jsonb_array_elements_text(coalesce(c->'canales_compra', '[]'))) canales_compra,
    array(select jsonb_array_elements_text(coalesce(c->'resultados', '[]'))) resultados,
    array(select jsonb_array_elements_text(coalesce(c->'areas_interes', '[]'))) areas_interes,
    array(select jsonb_array_elements_text(coalesce(c->'canales_casting', '[]'))) canales_casting)
  select m.persona_id, m.nombre_mostrar, m.email_norm, m.telefono_norm, m.rol_principal, m.etapa,
         m.gasto_eur, m.ultima_interaccion
  from m, umbral, arr
  where
    -- tipo de audiencia
    (case c->>'tipo'
       when 'participantes' then m.rol_principal = 'participante'
       when 'publico'       then m.rol_principal not in ('participante', 'equipo')
       when 'candidatos'    then m.rol_principal = 'candidato'
       else true end)
    -- comunes
    and (cardinality(arr.roles) = 0 or m.rol_principal = any(arr.roles))
    and (cardinality(arr.etapas) = 0 or m.etapa = any(arr.etapas))
    and (c->>'menor' is null or coalesce(m.es_menor, false) = (c->>'menor')::boolean)
    and (c->>'derechos_imagen' is null or m.derechos_imagen = (c->>'derechos_imagen')::boolean)
    -- participantes
    and (cardinality(arr.areas) = 0 or m.area_participacion = any(arr.areas))
    and (c->>'asistencia_min' is null or m.pct_asistencia_ensayos >= (c->>'asistencia_min')::numeric)
    and (c->>'asistencia_max' is null or m.pct_asistencia_ensayos <= (c->>'asistencia_max')::numeric)
    and (c->>'en_riesgo' is null or m.en_riesgo = (c->>'en_riesgo')::boolean)
    and (c->>'baja' is null or (m.fecha_baja is not null) = (c->>'baja')::boolean)
    and (c->>'embajador_min' is null or m.entradas_traidas_con_su_codigo >= (c->>'embajador_min')::numeric)
    -- público
    and (c->>'compro' is null or (m.num_compras > 0) = (c->>'compro')::boolean)
    and (c->>'evento_abierto' is null or (m.num_eventos_abiertos > 0) = (c->>'evento_abierto')::boolean)
    and (c->>'gasto_min' is null or m.gasto_eur >= (c->>'gasto_min')::numeric)
    and (c->>'top_gasto_pct' is null or (m.gasto_eur > 0 and m.gasto_eur >= umbral.u))
    and (c->>'funciones_min' is null or m.num_funciones >= (c->>'funciones_min')::int)
    and (c->>'por_codigo' is null or m.vino_por_codigo = (c->>'por_codigo')::boolean)
    and (cardinality(arr.canales_compra) = 0 or m.canal_compra = any(arr.canales_compra))
    -- candidatos
    and (cardinality(arr.resultados) = 0 or m.resultado_casting = any(arr.resultados))
    and (cardinality(arr.areas_interes) = 0 or m.area_interes = any(arr.areas_interes))
    and (cardinality(arr.canales_casting) = 0 or m.como_nos_conociste = any(arr.canales_casting))
    and (c->>'inactivo_desde' is null or m.ultima_interaccion < (c->>'inactivo_desde')::date)
    -- SIEMPRE: consentimiento (menores: con autorización del tutor) y alcanzable por el canal elegido
    and m.consent_comunicaciones
    and case coalesce(c->>'canal', 'email')
          when 'movil' then m.telefono_norm is not null
          else m.email_norm is not null end
  order by m.gasto_eur desc, m.persona_id
$$;

create or replace function contar_segmento(c jsonb) returns bigint language sql stable as $$
  select count(*) from audiencia_segmento(c)
$$;

-- ---------- VISTAS DE ANÁLISIS ----------

-- Participantes por área
create or replace view an_participantes_area with (security_invoker = on) as
select area_participacion area, count(*) participantes,
       round(avg(pct_asistencia_ensayos), 1) asistencia_media,
       count(*) filter (where fecha_baja is not null) bajas,
       count(*) filter (where en_riesgo) en_riesgo,
       count(*) filter (where es_menor) menores,
       sum(entradas_traidas_con_su_codigo) entradas_traidas
from persona_perfil where rol_principal = 'participante'
group by 1 order by participantes desc;

-- Asistencia de participantes por sesión (sobre los que seguían activos ese día)
create or replace view an_asistencia_sesion with (security_invoker = on) as
with ses as (select distinct fecha::date fecha, sesion from src_asistencia),
act as (select s.fecha, count(*) activos from ses s
        join participacion pa on pa.area <> 'Equipo de coordinación' and (pa.fecha_baja is null or pa.fecha_baja >= s.fecha)
        group by s.fecha),
vin as (select i.fecha::date fecha, count(distinct i.persona_id) vinieron from interaccion i
        join persona p on p.persona_id = i.persona_id and p.rol_principal = 'participante'
        where i.tipo = 'asistencia_ensayo' group by 1)
select s.fecha, s.sesion, coalesce(v.vinieron, 0) vinieron, a.activos,
       round(100.0 * coalesce(v.vinieron, 0) / nullif(a.activos, 0), 1) pct
from ses s join act a using (fecha) left join vin v using (fecha)
order by s.fecha;

-- Participantes en riesgo y bajas (para actuar)
create or replace view an_seguimiento_participantes with (security_invoker = on) as
select persona_id, nombre_mostrar, area_participacion area, rol_participacion rol, pct_asistencia_ensayos,
       ensayos_ultimas_8, fecha_baja, en_riesgo, es_menor, entradas_traidas_con_su_codigo
from persona_perfil where rol_principal = 'participante'
order by (fecha_baja is not null) desc, en_riesgo desc, pct_asistencia_ensayos;

-- Ventas por función (cada pedido una vez; incluye taquilla sin datos)
create or replace view an_funciones with (security_invoker = on) as
with e as (select distinct on (pedido_id) * from src_entradas order by pedido_id, fila_id)
select funcion, count(*) pedidos, sum(entradas_general + entradas_reducida) entradas, sum(importe_total_eur) recaudacion,
       round(avg(entradas_general + entradas_reducida), 2) entradas_por_pedido,
       round(100.0 * count(*) filter (where codigo_promocional is not null) / count(*), 1) pct_con_codigo,
       round(100.0 * count(*) filter (where canal_venta = 'Taquilla') / count(*), 1) pct_taquilla
from e group by funcion order by funcion;

-- Con cuánta antelación se compra
create or replace view an_antelacion with (security_invoker = on) as
with e as (select distinct on (pedido_id) * from src_entradas order by pedido_id, fila_id),
d as (select e.*, to_date(substring(funcion from '\d{2}/\d{2}/\d{4}'), 'DD/MM/YYYY') - to_date(left(fecha_compra, 10), 'YYYY-MM-DD') dias from e)
select case when dias <= 3 then '1. 0-3 días antes' when dias <= 7 then '2. 4-7 días' when dias <= 14 then '3. 8-14 días'
            else '4. Más de 14 días' end tramo,
       count(*) pedidos, sum(entradas_general + entradas_reducida) entradas
from d group by 1 order by 1;

-- Quién compra: por rol
create or replace view an_compradores_rol with (security_invoker = on) as
select rol_principal rol, count(*) personas,
       count(*) filter (where num_compras > 0) compradores,
       round(100.0 * count(*) filter (where num_compras > 0) / count(*), 1) pct_compra,
       sum(num_entradas) entradas, sum(gasto_eur) gasto,
       round(avg(gasto_eur) filter (where num_compras > 0), 1) gasto_medio_comprador
from persona_perfil group by 1 order by gasto desc;

-- Embajadores: participantes que más público traen con su código
create or replace view an_embajadores with (security_invoker = on) as
select persona_id, nombre_mostrar, area_participacion area, rol_participacion rol, entradas_traidas_con_su_codigo entradas
from persona_perfil where rol_principal = 'participante' and entradas_traidas_con_su_codigo > 0
order by entradas desc;

-- Conversión: de evento abierto a compra
create or replace view an_conversion_eventos with (security_invoker = on) as
select count(*) filter (where num_eventos_abiertos > 0 and rol_principal not in ('participante', 'equipo')) fueron_a_evento,
       count(*) filter (where num_eventos_abiertos > 0 and rol_principal not in ('participante', 'equipo') and num_compras > 0) y_compraron,
       count(*) filter (where num_eventos_abiertos = 0 and rol_principal = 'candidato') candidatos_sin_evento,
       count(*) filter (where num_eventos_abiertos = 0 and rol_principal = 'candidato' and num_compras > 0) candidatos_sin_evento_compraron
from persona_perfil;

-- Embudo del casting por canal
create or replace view an_casting_canal with (security_invoker = on) as
select como_nos_conociste canal, count(*) solicitudes,
       count(*) filter (where resultado_casting <> 'No se presentó') se_presentaron,
       count(*) filter (where resultado_casting = 'Seleccionado/a') seleccionados,
       round(100.0 * count(*) filter (where resultado_casting = 'Seleccionado/a') / count(*), 1) pct_seleccion,
       count(*) filter (where num_compras > 0) acabaron_comprando
from persona_perfil where resultado_casting is not null
group by 1 order by solicitudes desc;

-- Demanda por área (interés en el casting) frente a plazas
create or replace view an_casting_area with (security_invoker = on) as
with interes as (select area_interes area, count(*) solicitudes from persona_perfil where area_interes is not null group by 1),
plazas as (select area, count(*) plazas from participacion where area <> 'Equipo de coordinación' group by 1)
select coalesce(i.area, p.area) area, coalesce(i.solicitudes, 0) solicitudes, coalesce(p.plazas, 0) plazas,
       round(coalesce(i.solicitudes, 0)::numeric / nullif(p.plazas, 0), 1) candidatos_por_plaza
from interes i full join plazas p on p.area = i.area order by solicitudes desc;

grant select on persona_perfil, an_participantes_area, an_asistencia_sesion, an_seguimiento_participantes, an_funciones,
  an_antelacion, an_compradores_rol, an_embajadores, an_conversion_eventos, an_casting_canal, an_casting_area to anon, authenticated;
grant execute on function audiencia_segmento(jsonb), contar_segmento(jsonb) to anon, authenticated;

-- Segmentos de ejemplo nuevos (participantes)
insert into segmento (nombre, descripcion, criterios)
select v.* from (values
  ('Participantes en riesgo de abandono',
   'Han venido a menos de 5 de los últimos 8 ensayos. Acción: llamada de la coordinación antes de que se den de baja.',
   '{"tipo": "participantes", "en_riesgo": true, "canal": "movil"}'::jsonb),
  ('Participantes embajadores',
   'Han traído 5 o más entradas con su código. Acción: agradecimiento y que sean la cara de la difusión de la próxima edición.',
   '{"tipo": "participantes", "embajador_min": 5, "canal": "email"}'::jsonb),
  ('Público que repitió función',
   'Compraron para 2 o más funciones distintas: los más fans. Acción: preventa y encuesta.',
   '{"tipo": "publico", "funciones_min": 2, "canal": "email"}'::jsonb)
) v(nombre, descripcion, criterios)
where not exists (select 1 from segmento s where s.nombre = v.nombre);

-- Los segmentos antiguos ahora indican su tipo de audiencia
update segmento set criterios = criterios || '{"tipo": "publico"}' where nombre in ('Vinieron a un ensayo abierto y no compraron entrada', 'Top 10% por gasto en entradas') and not criterios ? 'tipo';
update segmento set criterios = criterios || '{"tipo": "candidatos"}' where nombre = 'Candidatos no seleccionados' and not criterios ? 'tipo';
update segmento set criterios = (criterios - 'roles') || '{"resultados": ["No seleccionado/a", "No se presentó"]}' where nombre = 'Candidatos no seleccionados';
