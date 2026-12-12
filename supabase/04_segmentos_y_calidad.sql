-- =====================================================================
-- Entre Bambalinas CRM · segmentos (reglas, no listas) + panel de calidad
-- =====================================================================

-- ---------- SEGMENTOS ----------
-- Un segmento es una REGLA guardada como JSON. Esta función la ejecuta y devuelve la audiencia en vivo.
-- El consentimiento y el canal NO son criterios opcionales: se filtran SIEMPRE al final, aquí en la base de datos.
create or replace function audiencia_segmento(c jsonb)
returns table(persona_id bigint, nombre text, email text, movil text, rol text, etapa text,
              gasto_eur numeric, ultima_interaccion date)
language sql stable as $$
  with m as (
    select p.*, pm.gasto_eur, pm.num_compras, pm.num_eventos_abiertos, pm.ultima_interaccion
    from persona p join persona_metricas pm using (persona_id)
    where p.merged_into is null),
  umbral as (
    select percentile_cont(1 - coalesce((c->>'top_gasto_pct')::numeric, 100) / 100.0)
           within group (order by gasto_eur) u
    from m where gasto_eur > 0)
  select m.persona_id, m.nombre_mostrar, m.email_norm, m.telefono_norm, m.rol_principal, m.etapa,
         m.gasto_eur, m.ultima_interaccion
  from m, umbral
  where (coalesce(jsonb_array_length(c->'roles'), 0) = 0
         or m.rol_principal in (select jsonb_array_elements_text(c->'roles')))
    and (coalesce(jsonb_array_length(c->'etapas'), 0) = 0
         or m.etapa in (select jsonb_array_elements_text(c->'etapas')))
    and (c->>'compro' is null or (m.num_compras > 0) = (c->>'compro')::boolean)
    and (c->>'evento_abierto' is null or (m.num_eventos_abiertos > 0) = (c->>'evento_abierto')::boolean)
    and (c->>'gasto_min' is null or m.gasto_eur >= (c->>'gasto_min')::numeric)
    and (c->>'top_gasto_pct' is null or (m.gasto_eur > 0 and m.gasto_eur >= umbral.u))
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

-- ---------- CALIDAD DE DATOS ----------
create or replace view filas_sin_resolver with (security_invoker = on) as
  select f.fuente, f.fila_id, f.nombre from (
    select 'casting' fuente, solicitud_id fila_id, nombre_completo nombre from src_casting
    union all select 'equipo', equipo_id, nombre from src_equipo
    union all select 'entradas', fila_id::text, nombre_comprador from src_entradas
    union all select 'asistencia', registro_id, nombre from src_asistencia) f
  left join persona_fuente_link l on l.fuente = f.fuente and l.fila_id = f.fila_id
  where l.link_id is null;

create or replace view calidad_datos with (security_invoker = on) as
with a as (select p.*, pm.ultima_interaccion from persona p join persona_metricas pm using (persona_id)
           where p.merged_into is null),
     n as (select count(*) total from a),
     filas as (select (select count(*) from src_casting) + (select count(*) from src_equipo)
                    + (select count(*) from src_entradas) + (select count(*) from src_asistencia) total)
select 1 orden, 'Personas con email usable' indicador,
       (select count(*) from a where email_norm is not null) valor, (select total from n) denominador,
       'Es el techo de cualquier campaña por email.' explicacion
union all select 2, 'Personas con consentimiento para comunicaciones',
       (select count(*) from a where consent_comunicaciones), (select total from n),
       'El techo legal real. Menores: solo cuentan con autorización del tutor.'
union all select 3, 'Filas de origen que eran una persona que ya existía (duplicados unidos)',
       (select count(*) from persona_fuente_link where metodo_match in ('email','telefono','telefono_distinto_email','duplicado_exacto')),
       (select total from filas),
       'Lo que el CRM ha ganado el primer día: registros que antes contaban como personas distintas.'
union all select 4, 'Filas de origen sin resolver',
       (select count(*) from filas_sin_resolver), (select total from filas),
       'Filas que no se pueden asignar con seguridad: sin datos o solo coincide el nombre (en revisión).'
union all select 5, 'Personas sin ninguna interacción en 24 meses',
       (select count(*) from a where ultima_interaccion is null or ultima_interaccion < current_date - interval '24 months'),
       (select total from n),
       'Base caducada. Es la primera temporada, así que de momento es 0.'
union all select 6, 'Personas sin ningún canal (ni email ni móvil)',
       (select count(*) from a where email_norm is null and telefono_norm is null), (select total from n),
       'Personas que guardamos pero a las que no podemos escribir de ninguna forma.';

-- ---------- SEGMENTOS DE EJEMPLO (definiciones, no listas) ----------
insert into segmento (nombre, descripcion, criterios)
select * from (values
  ('Vinieron a un ensayo abierto y no compraron entrada',
   'Conversión: gente que ya nos conoce en persona pero no vino a la función. Por móvil, porque en la hoja de firmas no hay email.',
   '{"evento_abierto": true, "compro": false, "canal": "movil"}'::jsonb),
  ('Top 10% por gasto en entradas',
   'Preventa anticipada para la próxima función, sin descuento: protege el margen.',
   '{"top_gasto_pct": 10, "canal": "email"}'::jsonb),
  ('Candidatos no seleccionados',
   'Invitación a la próxima convocatoria o a roles técnicos (vestuario, escenografía...).',
   '{"roles": ["candidato"], "canal": "email"}'::jsonb)
) v(nombre, descripcion, criterios)
where not exists (select 1 from segmento);

-- ---------- PERMISOS (RLS activado: la web solo puede LEER, y guardar segmentos) ----------
grant select on persona_metricas, calidad_datos, filas_sin_resolver to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert on segmento to anon, authenticated;
grant usage on sequence segmento_segmento_id_seq to anon, authenticated;
grant execute on function audiencia_segmento(jsonb), contar_segmento(jsonb) to anon, authenticated;

create or replace view resumen_resolucion with (security_invoker = on) as
  select metodo_match metodo, count(*) filas from persona_fuente_link group by 1
  union all
  select case when exists (select 1 from revision_pendiente r where r.fuente = f.fuente and r.fila_id = f.fila_id)
              then 'revision_nombre' else 'sin_identificador' end, count(*)
  from filas_sin_resolver f group by 1;
grant select on resumen_resolucion to anon, authenticated;
