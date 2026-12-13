-- =====================================================================
-- Entre Bambalinas CRM · ¿cómo nos conoció cada persona? (primer contacto)
-- =====================================================================
-- Regla: se mira la PRIMERA interacción de cada persona.
--   · si fue apuntarse al casting → lo que contestó en «¿cómo nos conociste?»
--   · si fue comprar con el código de un participante → boca a boca de un participante
--   · si fue venir a un ensayo abierto o taller → el propio evento
--   · si fue comprar sin código → no lo sabemos (la plataforma de entradas no lo pregunta)
--   · si fue firmar en un ensayo normal sin casar con nadie → es un posible duplicado (móvil mal copiado) en revisión
create or replace view persona_origen with (security_invoker = on) as
with primera as (
  select distinct on (persona_id) persona_id, tipo, fuente, fila_id, fecha
  from interaccion order by persona_id, fecha, interaccion_id)
select p.persona_id,
  case
    when pr.tipo = 'alta_equipo' then 'Equipo de la compañía'
    when pr.tipo = 'solicitud_casting' then coalesce(c.como_nos_conociste, 'Casting (sin respuesta)')
    when pr.tipo = 'compra_entradas' and e.codigo_promocional is not null then 'Invitación de un participante'
    when pr.tipo = 'compra_entradas' then 'No lo sabemos (compró entrada sin código)'
    when pr.tipo = 'asistencia_evento_abierto' then 'Ensayo abierto o taller'
    when pr.tipo = 'asistencia_ensayo' then 'Posible duplicado en revisión (firmó en un ensayo)'
    else 'No lo sabemos'
  end origen,
  case
    when pr.tipo = 'solicitud_casting' then 'Formulario del casting'
    when pr.tipo = 'compra_entradas' then 'Venta de entradas'
    when pr.tipo = 'asistencia_evento_abierto' then 'Hoja de firmas'
    when pr.tipo = 'alta_equipo' then 'Equipo'
  end primer_contacto,
  pr.fecha::date fecha_primer_contacto
from persona p
left join primera pr on pr.persona_id = p.persona_id
left join src_casting c on pr.fuente = 'casting' and c.solicitud_id = pr.fila_id
left join src_entradas e on pr.fuente = 'entradas' and e.fila_id::text = pr.fila_id
where p.merged_into is null;

create or replace view an_origen with (security_invoker = on) as
select o.origen, count(*) personas,
       count(*) filter (where pp.resultado_casting is not null) se_apuntaron_casting,
       count(*) filter (where pp.rol_principal = 'participante') participantes,
       count(*) filter (where pp.num_compras > 0) compradores,
       round(100.0 * count(*) filter (where pp.num_compras > 0) / count(*), 1) pct_compra,
       coalesce(sum(pp.num_entradas), 0) entradas,
       coalesce(sum(pp.gasto_eur), 0) gasto,
       count(*) filter (where pp.consent_comunicaciones) con_permiso
from persona_origen o join persona_perfil pp using (persona_id)
group by o.origen order by personas desc;

grant select on persona_origen, an_origen to anon, authenticated;

-- Criterio nuevo en segmentos: "origenes" (cómo nos conoció)
do $do$
declare d text;
begin
  d := pg_get_functiondef('audiencia_segmento(jsonb)'::regprocedure);
  if position('origenes' in d) = 0 then
    d := replace(d, $x$    and m.consent_comunicaciones$x$,
      $x$    and (coalesce(jsonb_array_length(c->'origenes'), 0) = 0
         or exists (select 1 from persona_origen o where o.persona_id = m.persona_id
                    and o.origen in (select jsonb_array_elements_text(c->'origenes'))))
    and m.consent_comunicaciones$x$);
    execute d;
  end if;
end $do$;
