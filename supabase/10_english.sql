-- =====================================================================
-- Entre Bambalinas CRM · English texts for everything the database writes
-- (source data stays as it arrived; the web app translates source values for display)
-- =====================================================================

-- ---------- How each person found us (first contact) ----------
create or replace view persona_origen with (security_invoker = on) as
with primera as (
  select distinct on (persona_id) persona_id, tipo, fuente, fila_id, fecha
  from interaccion order by persona_id, fecha, interaccion_id)
select p.persona_id,
  case
    when pr.tipo = 'alta_equipo' then 'Company team'
    when pr.tipo = 'solicitud_casting' then coalesce(c.como_nos_conociste, 'Casting (no answer)')
    when pr.tipo = 'compra_entradas' and e.codigo_promocional is not null then 'Invited by a participant'
    when pr.tipo = 'compra_entradas' then 'Unknown (bought a ticket without a code)'
    when pr.tipo = 'asistencia_evento_abierto' then 'Open rehearsal or workshop'
    when pr.tipo = 'asistencia_ensayo' then 'Possible duplicate under review (signed in at a rehearsal)'
    else 'Unknown'
  end origen,
  case
    when pr.tipo = 'solicitud_casting' then 'Casting form'
    when pr.tipo = 'compra_entradas' then 'Ticket sales'
    when pr.tipo in ('asistencia_evento_abierto', 'asistencia_ensayo') then 'Sign-in sheet'
    when pr.tipo = 'alta_equipo' then 'Team list'
  end primer_contacto,
  pr.fecha::date fecha_primer_contacto
from persona p
left join primera pr on pr.persona_id = p.persona_id
left join src_casting c on pr.fuente = 'casting' and c.solicitud_id = pr.fila_id
left join src_entradas e on pr.fuente = 'entradas' and e.fila_id::text = pr.fila_id
where p.merged_into is null;

-- ---------- Next best action ----------
create or replace view persona_accion with (security_invoker = on) as
with u as (select percentile_cont(0.9) within group (order by gasto_eur) top10 from persona_perfil where gasto_eur > 0),
b as (
  select pp.*, (pp.gasto_eur > 0 and pp.gasto_eur >= u.top10) es_top10,
         (pp.es_menor and not coalesce(pp.autorizacion_tutor, false)) falta_tutor
  from persona_perfil pp, u)
select persona_id,
  case
    when rol_principal = 'participante' and fecha_baja is not null and falta_tutor then 'Talk to their family: dropped out'
    when rol_principal = 'participante' and fecha_baja is not null then 'Call: dropped out'
    when rol_principal = 'participante' and en_riesgo and falta_tutor then 'Talk to their family: stopping coming'
    when rol_principal = 'participante' and en_riesgo then 'Call this week: stopping coming'
    when rol_principal = 'participante' and falta_tutor then 'Ask the guardian for authorisation'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo >= 10 then 'Thank them: ambassador'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 and consent_comunicaciones then 'Remind them of their code for family and friends'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 then 'Remind them of their code at the next rehearsal'
    when rol_principal in ('participante', 'equipo') then 'Nothing pending'
    when falta_tutor then 'Ask the guardian for authorisation'
    when not consent_comunicaciones and email_norm is null and telefono_norm is null then 'No contact details: ask at the next event'
    when not consent_comunicaciones then 'Do not contact: no permission'
    when num_eventos_abiertos > 0 and num_compras = 0 then 'Invite to the next show'
    when email_norm is null then 'Ask for their email next time'
    when rol_principal = 'candidato' and resultado_casting = 'No se presentó' then 'Ask why they missed the casting and invite them to the next one'
    when rol_principal = 'candidato' then 'Invite to the next casting call or a technical area'
    when num_funciones >= 2 or es_top10 then 'Presale for the next show'
    when num_compras > 0 then 'Let them know about the next show'
    else 'No action'
  end accion,
  case
    when rol_principal = 'participante' and fecha_baja is not null then 'Last rehearsal on ' || to_char(fecha_baja, 'DD/MM/YYYY') || '. Find out why and whether they would come back in another role.'
    when rol_principal = 'participante' and en_riesgo then 'Came to ' || ensayos_ultimas_8 || ' of the last 8 rehearsals.'
    when falta_tutor then 'Under 18 and we do not have their parent or guardian''s authorisation.'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo >= 10 then 'Brought ' || entradas_traidas_con_su_codigo || ' tickets with their code.'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 and consent_comunicaciones then 'Nobody has bought a ticket with their code.'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 then 'Nobody has bought a ticket with their code. No permission for messages, so better in person.'
    when rol_principal in ('participante', 'equipo') then ''
    when not consent_comunicaciones and email_norm is null and telefono_norm is null then 'We have neither email nor mobile.'
    when not consent_comunicaciones then 'We have their details but not their permission.'
    when num_eventos_abiertos > 0 and num_compras = 0 then 'Came to an open rehearsal or workshop but did not buy a ticket.' ||
         case when email_norm is null then ' Message them by mobile and ask for their email.' else '' end
    when email_norm is null then 'We only have their mobile (signed a paper sheet).'
    when rol_principal = 'candidato' then 'Applied to the casting (' ||
         case resultado_casting when 'No se presentó' then 'no-show' when 'No seleccionado/a' then 'not selected' else coalesce(resultado_casting, '') end || ').'
    when num_funciones >= 2 then 'Bought tickets for ' || num_funciones || ' different shows.'
    when es_top10 then 'In the top 10% by spend (€' || gasto_eur || ').'
    when num_compras > 0 then 'Bought tickets for one show.'
    else ''
  end ||
  case when rol_principal = 'participante' and (fecha_baja is not null or en_riesgo)
       then case when falta_tutor then ' Under 18 without guardian authorisation: contact goes through their family.'
                 else ' This is follow-up of their participation, not marketing.' end
       else '' end motivo
from b;

-- ---------- Data quality ----------
create or replace view calidad_datos with (security_invoker = on) as
with a as (select p.*, pm.ultima_interaccion from persona p join persona_metricas pm using (persona_id)
           where p.merged_into is null),
     n as (select count(*) total from a),
     filas as (select (select count(*) from src_casting) + (select count(*) from src_equipo)
                    + (select count(*) from src_entradas) + (select count(*) from src_asistencia) total)
select 1 orden, 'People with a usable email' indicador,
       (select count(*) from a where email_norm is not null) valor, (select total from n) denominador,
       'The ceiling for any email campaign.' explicacion
union all select 2, 'People who gave permission to be contacted',
       (select count(*) from a where consent_comunicaciones), (select total from n),
       'The real legal ceiling. Under-18s only count with guardian authorisation.'
union all select 3, 'Source rows that were a person we already had (duplicates joined)',
       (select count(*) from persona_fuente_link where metodo_match in ('email','telefono','telefono_distinto_email','duplicado_exacto')),
       (select total from filas),
       'What the CRM bought on day one: records that used to count as different people.'
union all select 4, 'Unresolved source rows',
       (select count(*) from filas_sin_resolver), (select total from filas),
       'Rows that cannot be assigned safely: no data at all, or only the name matches (under review).'
union all select 5, 'People with no interaction in 24 months',
       (select count(*) from a where ultima_interaccion is null or ultima_interaccion < current_date - interval '24 months'),
       (select total from n),
       'Stale base. This is the first season, so it is 0 for now.'
union all select 6, 'People with no channel at all (no email, no mobile)',
       (select count(*) from a where email_norm is null and telefono_norm is null), (select total from n),
       'People we keep but cannot reach in any way.';

-- ---------- Privacy warnings ----------
create or replace view an_privacidad_lista with (security_invoker = on) as
select persona_id, nombre_mostrar, rol_principal, area_participacion area, es_menor, autorizacion_tutor,
       derechos_imagen, consent_comunicaciones,
       case
         when rol_principal = 'participante' and not derechos_imagen then 'Cannot appear in photos, videos or social media'
         when es_menor and not coalesce(autorizacion_tutor, false) then 'Under 18 without guardian authorisation: do not message them or publish anything'
       end aviso
from persona_perfil
where (rol_principal = 'participante' and not derechos_imagen)
   or (es_menor and not coalesce(autorizacion_tutor, false))
order by (rol_principal = 'participante') desc, nombre_mostrar;

-- ---------- Review queue reasons (function text + rows already created) ----------
do $do$
declare d text;
begin
  d := pg_get_functiondef('resolver_identidades()'::regprocedure);
  d := replace(d, 'Mismo email con distinto nombre de pila: posible familia que comparte email. No se fusiona.', 'Same email but a different first name: probably a family sharing one email. Not merged.');
  d := replace(d, 'Mismo email y mismo nombre pero distinto móvil: puede ser un familiar con el mismo nombre. No se fusiona.', 'Same email and name but a different mobile: could be a relative with the same name. Not merged.');
  d := replace(d, 'Fusionada automáticamente: mismo móvil con otro email. Revisar.', 'Merged automatically: same mobile with another email. Check it.');
  d := replace(d, 'Persona nueva (por móvil) con el mismo nombre que otra existente. ¿Misma persona? Revisar.', 'New person (by mobile) with the same name as an existing one. Same person? Check it.');
  d := replace(d, 'Sin email ni móvil; solo coincide el nombre. No se fusiona.', 'No email or mobile; only the name matches. Not merged.');
  execute d;
end $do$;

update revision_pendiente set motivo = case motivo
  when 'Mismo email con distinto nombre de pila: posible familia que comparte email. No se fusiona.' then 'Same email but a different first name: probably a family sharing one email. Not merged.'
  when 'Mismo email y mismo nombre pero distinto móvil: puede ser un familiar con el mismo nombre. No se fusiona.' then 'Same email and name but a different mobile: could be a relative with the same name. Not merged.'
  when 'Fusionada automáticamente: mismo móvil con otro email. Revisar.' then 'Merged automatically: same mobile with another email. Check it.'
  when 'Persona nueva (por móvil) con el mismo nombre que otra existente. ¿Misma persona? Revisar.' then 'New person (by mobile) with the same name as an existing one. Same person? Check it.'
  when 'Sin email ni móvil; solo coincide el nombre. No se fusiona.' then 'No email or mobile; only the name matches. Not merged.'
  else motivo end;

-- ---------- Saved segments ----------
update segmento set nombre = 'Came to an open rehearsal but did not buy a ticket',
  descripcion = 'Conversion: people who already know us in person but did not come to the show. By mobile, because sign-in sheets have no email.'
  where nombre = 'Vinieron a un ensayo abierto y no compraron entrada';
update segmento set nombre = 'Top 10% by ticket spend',
  descripcion = 'Early presale for the next show, no discount: protects the margin.'
  where nombre = 'Top 10% por gasto en entradas';
update segmento set nombre = 'Casting candidates not selected',
  descripcion = 'Invitation to the next casting call or to technical roles (costume, set design...).'
  where nombre = 'Candidatos no seleccionados';
update segmento set nombre = 'Participants at risk of dropping out',
  descripcion = 'Came to fewer than 5 of the last 8 rehearsals. Action: a call from the coordination team before they drop out.'
  where nombre = 'Participantes en riesgo de abandono';
update segmento set nombre = 'Ambassador participants',
  descripcion = 'Brought 10 or more tickets with their code. Action: thank them and make them the face of next season''s promotion.'
  where nombre = 'Participantes embajadores';
update segmento set nombre = 'Audience who came to more than one show',
  descripcion = 'Bought tickets for 2 or more different shows: the biggest fans. Action: presale and a survey.'
  where nombre = 'Público que repitió función';
update segmento set nombre = 'Participants who brought no audience',
  descripcion = 'Did not buy and nobody used their code. Action: remind them of the code for family and friends.'
  where nombre = 'Participantes sin público';

-- Clearer explanation of unresolved rows
do $$ declare d text; begin
select pg_get_viewdef('calidad_datos'::regclass) into d;
d := replace(d, 'Rows that cannot be assigned safely: no data at all, or only the name matches (under review).', 'Rows that cannot be assigned safely: no usable name or mobile (e.g. the mobile was written in the name box), or only the name matches (under review).');
execute 'create or replace view calidad_datos with (security_invoker=on) as ' || d;
end $$;
