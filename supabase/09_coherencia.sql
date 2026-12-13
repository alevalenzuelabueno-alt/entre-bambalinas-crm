-- =====================================================================
-- Entre Bambalinas CRM · ajustes de coherencia entre pantallas
-- =====================================================================

-- Asistencia media por área: solo participantes activos (las bajas tienen su propia columna)
create or replace view an_participantes_area with (security_invoker = on) as
select area_participacion area, count(*) participantes,
       round(avg(pct_asistencia_ensayos) filter (where fecha_baja is null), 1) asistencia_media,
       count(*) filter (where fecha_baja is not null) bajas,
       count(*) filter (where en_riesgo) en_riesgo,
       count(*) filter (where es_menor) menores,
       sum(entradas_traidas_con_su_codigo) entradas_traidas
from persona_perfil where rol_principal = 'participante'
group by 1 order by participantes desc;

-- Próxima acción: mismas definiciones que los segmentos
--   embajador = 10 o más entradas traídas con su código
--   preventa  = ha comprado para 2 o más funciones o está en el top 10 % por gasto
--   a los visitantes sin email se les invita por móvil (y se les pide el email)
--   en participantes, la falta de autorización del tutor se añade al motivo
create or replace view persona_accion with (security_invoker = on) as
with u as (select percentile_cont(0.9) within group (order by gasto_eur) top10 from persona_perfil where gasto_eur > 0),
b as (
  select pp.*, (pp.gasto_eur > 0 and pp.gasto_eur >= u.top10) es_top10,
         (pp.es_menor and not coalesce(pp.autorizacion_tutor, false)) falta_tutor
  from persona_perfil pp, u)
select persona_id,
  case
    -- participantes: es seguimiento de la actividad (no marketing); si es menor sin autorización, a través de la familia
    when rol_principal = 'participante' and fecha_baja is not null and falta_tutor then 'Hablar con su familia: se ha dado de baja'
    when rol_principal = 'participante' and fecha_baja is not null then 'Llamar: se ha dado de baja'
    when rol_principal = 'participante' and en_riesgo and falta_tutor then 'Hablar con su familia: está dejando de venir'
    when rol_principal = 'participante' and en_riesgo then 'Llamar esta semana: está dejando de venir'
    when rol_principal = 'participante' and falta_tutor then 'Pedir autorización al tutor'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo >= 10 then 'Agradecer: es embajador/a'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 and consent_comunicaciones then 'Recordarle su código para familia y amigos'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 then 'Recordarle su código en el próximo ensayo'
    when rol_principal in ('participante', 'equipo') then 'Nada pendiente'
    -- resto: comunicaciones de marketing, siempre con permiso
    when falta_tutor then 'Pedir autorización al tutor'
    when not consent_comunicaciones and email_norm is null and telefono_norm is null then 'Sin datos de contacto: pedirlos en el próximo evento'
    when not consent_comunicaciones then 'No escribir: no ha dado permiso'
    when num_eventos_abiertos > 0 and num_compras = 0 then 'Invitar a la próxima función'
    when email_norm is null then 'Pedir el email en el próximo contacto'
    when rol_principal = 'candidato' and resultado_casting = 'No se presentó' then 'Preguntar por qué no vino al casting e invitarle a la próxima'
    when rol_principal = 'candidato' then 'Invitar a la próxima convocatoria o a un área técnica'
    when num_funciones >= 2 or es_top10 then 'Preventa de la próxima función'
    when num_compras > 0 then 'Avisar de la próxima función'
    else 'Sin acción'
  end accion,
  case
    when rol_principal = 'participante' and fecha_baja is not null then 'Último ensayo el ' || to_char(fecha_baja, 'DD/MM/YYYY') || '. Saber por qué y si volvería en otro rol.'
    when rol_principal = 'participante' and en_riesgo then 'Ha venido a ' || ensayos_ultimas_8 || ' de los últimos 8 ensayos.'
    when falta_tutor then 'Es menor y no tenemos la autorización de su madre/padre/tutor.'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo >= 10 then 'Ha traído ' || entradas_traidas_con_su_codigo || ' entradas con su código.'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 and consent_comunicaciones then 'Nadie ha comprado entrada con su código.'
    when rol_principal = 'participante' and entradas_traidas_con_su_codigo = 0 and num_compras = 0 then 'Nadie ha comprado entrada con su código. No nos ha dado permiso para mensajes, así que mejor en persona.'
    when rol_principal in ('participante', 'equipo') then ''
    when not consent_comunicaciones and email_norm is null and telefono_norm is null then 'No tenemos ni email ni móvil.'
    when not consent_comunicaciones then 'Tenemos sus datos pero no su permiso.'
    when num_eventos_abiertos > 0 and num_compras = 0 then 'Vino a un ensayo abierto o taller pero no compró entrada.' ||
         case when email_norm is null then ' Escribirle por móvil y pedirle el email.' else '' end
    when email_norm is null then 'Solo tenemos su móvil (firmó en papel).'
    when rol_principal = 'candidato' then 'Se apuntó al casting (' || coalesce(resultado_casting, '') || ').'
    when num_funciones >= 2 then 'Compró para ' || num_funciones || ' funciones distintas.'
    when es_top10 then 'Está en el 10 % que más gasta (' || gasto_eur || ' €).'
    when num_compras > 0 then 'Compró para una función.'
    else ''
  end ||
  case when rol_principal = 'participante' and (fecha_baja is not null or en_riesgo)
       then case when falta_tutor then ' Es menor sin autorización del tutor: el contacto, a través de su familia.'
                 else ' Es seguimiento de su participación, no una comunicación de marketing.' end
       else '' end motivo
from b;

-- Embajador = 10 o más entradas (igual que la próxima acción)
update segmento set criterios = jsonb_set(criterios, '{embajador_min}', '10'),
       descripcion = 'Han traído 10 o más entradas con su código. Acción: agradecimiento y que sean la cara de la difusión de la próxima edición.'
where nombre = 'Participantes embajadores';
