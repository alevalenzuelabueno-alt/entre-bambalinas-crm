-- =====================================================================
-- Entre Bambalinas CRM · normalización + resolución de identidades
-- Se ejecuta con:  select * from resolver_identidades();
-- Es idempotente: borra lo derivado y lo reconstruye desde las fuentes en bruto.
-- Las tablas src_* NUNCA se modifican.
-- =====================================================================

-- ---------- 1. NORMALIZACIÓN (funciones puras: si no se puede leer, devuelven NULL, nunca adivinan) ----------

create or replace function norm_email(t text) returns text language sql immutable as $$
  select case when x ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then x end
  from (select lower(btrim(t)) as x) s
$$;
-- No se quitan puntos ni +etiquetas: no es Gmail y no queremos juntar emails distintos.
-- Una errata tipo "exmaple.org" pasa como email válido (no se puede saber que es errata): genera persona aparte.
-- "example,org" (coma) no es un email válido -> NULL.

create or replace function norm_phone(t text) returns text language sql immutable as $$
  select case when d ~ '^[6789][0-9]{8}$' then d end
  from (select case when d0 ~ '^0034[0-9]{9}$' then substr(d0, 5)
                    when d0 ~ '^34[0-9]{9}$'   then substr(d0, 3)
                    else d0 end as d
        from (select regexp_replace(coalesce(t, ''), '[^0-9]', '', 'g') as d0) a) b
$$;

create or replace function norm_name(t text) returns text language sql immutable as $$
  select case when t is null or t ~ '[0-9]' then null
              else nullif(regexp_replace(btrim(translate(lower(t),
                     'áéíóúüñàèìòùÁÉÍÓÚÜÑ', 'aeiouunaeiouaeiouun')), '\s+', ' ', 'g'), '') end
$$;
-- Un "nombre" con dígitos (alguien escribió el móvil en el campo nombre) -> NULL. No se rescata el número: no se corrige nada en silencio.

-- clave de nombre para comparar: nombre + primer apellido
create or replace function name_key(t text) returns text language sql immutable as $$
  select nullif(btrim(split_part(norm_name(t), ' ', 1) || ' ' || split_part(norm_name(t), ' ', 2)), '')
$$;

-- ---------- 2. RESOLUCIÓN ----------

create or replace function resolver_identidades()
returns table(paso text, filas bigint) language plpgsql as $fn$
declare v_next bigint;
begin
  truncate interaccion, participacion, persona_fuente_link, revision_pendiente, persona restart identity cascade;

  -- Todas las filas de todas las fuentes, con valores normalizados (sin tocar el original)
  drop table if exists stg;
  create temp table stg as
  with u as (
    select 'equipo'::text fuente, equipo_id fila_id, 0 prio, timestamp '2025-09-01' ts,
           email, telefono tel, nombre, equipo_id dup_key from src_equipo
    union all
    select 'casting', solicitud_id, 1, to_timestamp(marca_temporal, 'DD/MM/YYYY HH24:MI:SS')::timestamp,
           email, movil, nombre_completo, solicitud_id from src_casting
    union all
    select 'entradas', fila_id::text, 2, to_timestamp(fecha_compra, 'YYYY-MM-DD HH24:MI')::timestamp,
           email_comprador, telefono_opcional, nombre_comprador,
           concat_ws('|', pedido_id, fecha_compra, nombre_comprador, email_comprador, telefono_opcional, funcion,
                     entradas_general, entradas_reducida, codigo_promocional, canal_venta, acepta_newsletter)
    from src_entradas
    union all
    select 'asistencia', registro_id, 3, fecha::date::timestamp,
           null, movil, nombre, concat_ws('|', fecha, sesion, nombre, movil, tipo) from src_asistencia
  )
  select u.*, norm_email(email) email_n, norm_phone(tel) tel_n, name_key(nombre) nkey,
         split_part(norm_name(nombre), ' ', 1) ftok,
         row_number() over (order by prio, ts, fila_id) ord,
         row_number() over (partition by fuente, dup_key order by fila_id) > 1 es_dup,
         null::bigint persona_id, null::text metodo
  from u;

  -- PASO 0: duplicados exactos (misma fila repetida en la misma fuente)
  update stg set metodo = 'duplicado_exacto' where es_dup;

  -- PASO 1: email normalizado. Salvaguarda: mismo email pero distinto nombre de pila = no se funde (familias)
  drop table if exists k1;
  create temp table k1 as
    select email_n, coalesce(ftok, '') ftok, min(ord) o
    from stg where not es_dup and email_n is not null group by 1, 2;
  alter table k1 add column pid bigint;
  update k1 set pid = r.n from (select email_n e, ftok f, row_number() over (order by o) n from k1) r
    where k1.email_n = r.e and k1.ftok = r.f;
  insert into persona (persona_id, email_norm) select pid, email_n from k1 order by pid;
  update stg s set persona_id = k1.pid, metodo = case when s.ord = k1.o then 'nuevo' else 'email' end
    from k1 where s.email_n = k1.email_n and coalesce(s.ftok, '') = k1.ftok and not s.es_dup;
  -- los emails compartidos con distinto nombre van a revisión (no se funden)
  insert into revision_pendiente (fuente, fila_id, persona_candidata_id, motivo)
    select s.fuente, s.fila_id, first_k.pid, 'Mismo email con distinto nombre de pila: posible familia que comparte email. No se fusiona.'
    from k1 join stg s on s.ord = k1.o
    join lateral (select pid from k1 k where k.email_n = k1.email_n order by o limit 1) first_k on true
    where k1.pid <> first_k.pid;

  -- PASO 1b: mismo email y nombre pero distinto móvil -> no se funde (p. ej. padre e hijo con el mismo nombre)
  select coalesce(max(persona_id), 0) into v_next from persona;
  drop table if exists k1b;
  create temp table k1b as
    with anchor as (select distinct on (persona_id) persona_id pid, tel_n from stg
                    where persona_id is not null and tel_n is not null order by persona_id, ord)
    select s.persona_id old_pid, s.tel_n, min(s.ord) o from stg s join anchor a on a.pid = s.persona_id
    where s.tel_n is not null and s.tel_n <> a.tel_n and not s.es_dup group by 1, 2;
  alter table k1b add column pid bigint;
  update k1b set pid = v_next + r.n from (select old_pid op, tel_n t, row_number() over (order by o) n from k1b) r
    where k1b.old_pid = r.op and k1b.tel_n = r.t;
  insert into persona (persona_id, email_norm) select k1b.pid, p.email_norm from k1b join persona p on p.persona_id = k1b.old_pid;
  update stg s set persona_id = k1b.pid, metodo = case when s.ord = k1b.o then 'nuevo' else 'email' end
    from k1b where s.persona_id = k1b.old_pid and s.tel_n = k1b.tel_n;
  insert into revision_pendiente (fuente, fila_id, persona_candidata_id, motivo)
    select s.fuente, s.fila_id, k1b.old_pid, 'Mismo email y mismo nombre pero distinto móvil: puede ser un familiar con el mismo nombre. No se fusiona.'
    from k1b join stg s on s.ord = k1b.o;

  -- PASO 3 (antes que el 2 para que cada móvil apunte a una sola persona):
  -- mismo móvil, emails distintos -> se fusiona en la persona más antigua y se marca
  drop table if exists m3;
  create temp table m3 as
    with pp as (select distinct persona_id pid, tel_n from stg where persona_id is not null and tel_n is not null)
    select a.pid loser, min(b.pid) winner from pp a join pp b on a.tel_n = b.tel_n and b.pid < a.pid group by a.pid;
  update persona p set merged_into = m3.winner from m3 where p.persona_id = m3.loser;
  update stg s set persona_id = m3.winner, metodo = 'telefono_distinto_email' from m3 where s.persona_id = m3.loser;
  insert into revision_pendiente (fuente, fila_id, persona_candidata_id, motivo, estado)
    select 'persona', m3.loser::text, m3.winner, 'Fusionada automáticamente: mismo móvil con otro email. Revisar.', 'fusionado'
    from m3;

  -- PASO 2: sin email, con móvil -> se busca el móvil en personas ya existentes
  with tels as (
    select tel_n, min(persona_id) pid from stg
    where persona_id is not null and tel_n is not null group by tel_n having count(distinct persona_id) = 1)
  update stg s set persona_id = tels.pid, metodo = 'telefono'
    from tels where s.persona_id is null and not s.es_dup and s.email_n is null and s.tel_n = tels.tel_n;

  -- móviles que no estaban: persona nueva por móvil (el resto de filas con ese móvil se unen por teléfono)
  select coalesce(max(persona_id), 0) into v_next from persona;
  drop table if exists k2;
  create temp table k2 as
    select tel_n, min(ord) o from stg where persona_id is null and not es_dup and email_n is null and tel_n is not null group by 1;
  alter table k2 add column pid bigint;
  update k2 set pid = v_next + r.n from (select tel_n t, row_number() over (order by o) n from k2) r where k2.tel_n = r.t;
  insert into persona (persona_id, telefono_norm) select pid, tel_n from k2 order by pid;
  update stg s set persona_id = k2.pid, metodo = case when s.ord = k2.o then 'nuevo' else 'telefono' end
    from k2 where s.persona_id is null and not s.es_dup and s.email_n is null and s.tel_n = k2.tel_n;

  -- PASO 4: solo coincide el nombre -> NO se fusiona, va a revisión
  -- 4a. personas nuevas creadas por móvil cuyo nombre coincide con otra persona
  insert into revision_pendiente (fuente, fila_id, persona_candidata_id, motivo)
    select distinct on (s.fila_id) s.fuente, s.fila_id, o.persona_id,
           'Persona nueva (por móvil) con el mismo nombre que otra existente. ¿Misma persona? Revisar.'
    from stg s join k2 on s.ord = k2.o
    join stg o on o.nkey = s.nkey and o.persona_id is not null and o.persona_id <> s.persona_id
    where s.nkey is not null
    order by s.fila_id, o.persona_id;
  -- 4b. filas sin email ni móvil pero con nombre que coincide -> a revisión, sin persona
  update stg s set metodo = 'revision_nombre'
    where s.persona_id is null and not s.es_dup and s.email_n is null and s.tel_n is null and s.nkey is not null
      and exists (select 1 from stg o where o.nkey = s.nkey and o.persona_id is not null);
  insert into revision_pendiente (fuente, fila_id, persona_candidata_id, motivo)
    select distinct on (s.fila_id) s.fuente, s.fila_id, o.persona_id,
           'Sin email ni móvil; solo coincide el nombre. No se fusiona.'
    from stg s join stg o on o.nkey = s.nkey and o.persona_id is not null
    where s.metodo = 'revision_nombre' order by s.fila_id, o.persona_id;

  -- PASO 5: nada coincide -> persona propia (si al menos hay nombre). Sin ningún dato -> sin resolver
  select coalesce(max(persona_id), 0) into v_next from persona;
  drop table if exists k5;
  create temp table k5 as
    select ord, v_next + row_number() over (order by ord) pid from stg
    where persona_id is null and not es_dup and metodo is null and nkey is not null;
  insert into persona (persona_id) select pid from k5;
  update stg s set persona_id = k5.pid, metodo = 'nuevo_solo_nombre' from k5 where s.ord = k5.ord;
  update stg set metodo = 'sin_identificador' where persona_id is null and not es_dup and metodo is null;

  -- duplicados exactos: apuntan a la misma persona que su original
  update stg d set persona_id = o.persona_id
    from stg o where d.es_dup and o.fuente = d.fuente and o.dup_key = d.dup_key and not o.es_dup;

  perform setval(pg_get_serial_sequence('persona', 'persona_id'), (select max(persona_id) from persona));

  -- ---------- 3. ENLACES ----------
  insert into persona_fuente_link (persona_id, fuente, fila_id, metodo_match, score)
    select persona_id, fuente, fila_id, metodo,
           case metodo when 'nuevo' then 1 when 'email' then 1 when 'telefono' then 0.95
                       when 'telefono_distinto_email' then 0.8 when 'duplicado_exacto' then 1
                       when 'nuevo_solo_nombre' then 0.5 end
    from stg where persona_id is not null;

  -- ---------- 4. ATRIBUTOS DE LA PERSONA (golden record) ----------
  update persona p set
    email_norm   = x.email_n,
    telefono_norm = x.tel_n,
    nombre_mostrar = x.nombre,
    nombre_norm  = norm_name(x.nombre)
  from (
    select persona_id,
      (array_agg(email_n order by prio, ord) filter (where email_n is not null))[1] email_n,
      mode() within group (order by tel_n) tel_n,
      initcap(lower(regexp_replace(btrim((array_agg(nombre order by prio, length(nombre) desc)
               filter (where norm_name(nombre) is not null))[1]), '\s+', ' ', 'g'))) nombre
    from stg where persona_id is not null and not es_dup group by persona_id
  ) x where p.persona_id = x.persona_id;

  update persona p set
    fecha_nacimiento = to_date(c.fecha_nacimiento, 'DD/MM/YYYY'),
    ciudad = initcap(lower(c.ciudad)),
    es_menor = age(date '2025-09-15', to_date(c.fecha_nacimiento, 'DD/MM/YYYY')) < interval '18 years',
    autorizacion_tutor = case when c.autorizacion_tutor = 'Sí' then true when c.autorizacion_tutor = 'No' then false end,
    derechos_imagen = (c.acepta_derechos_imagen = 'Sí')
  from (select distinct on (l.persona_id) l.persona_id, sc.*
        from persona_fuente_link l join src_casting sc on l.fuente = 'casting' and sc.solicitud_id = l.fila_id
        order by l.persona_id, sc.marca_temporal desc) c
  where p.persona_id = c.persona_id;

  update persona p set rol_principal = r.rol from (
    select l.persona_id,
      case when bool_or(l.fuente = 'equipo') then 'equipo'
           when bool_or(sc.resultado_casting = 'Seleccionado/a') then 'participante'
           when bool_or(l.fuente = 'casting') then 'candidato'
           when bool_or(l.fuente = 'entradas') then 'publico'
           else 'visitante' end rol
    from persona_fuente_link l left join src_casting sc on l.fuente = 'casting' and sc.solicitud_id = l.fila_id
    group by l.persona_id) r where p.persona_id = r.persona_id;

  -- consentimiento: opt-in explícito en alguna fuente. Menores: además autorización del tutor.
  update persona p set
    consent_comunicaciones = (not coalesce(p.es_menor, false) or coalesce(p.autorizacion_tutor, false)),
    consent_fuente = o.fuente, consent_fecha = o.fecha
  from (
    select distinct on (l.persona_id) l.persona_id, l.fuente, s.ts::date fecha
    from persona_fuente_link l join stg s on s.fuente = l.fuente and s.fila_id = l.fila_id
    left join src_casting c on l.fuente = 'casting' and c.solicitud_id = l.fila_id
    left join src_entradas e on l.fuente = 'entradas' and e.fila_id::text = l.fila_id
    left join src_asistencia a on l.fuente = 'asistencia' and a.registro_id = l.fila_id
    left join src_equipo q on l.fuente = 'equipo' and q.equipo_id = l.fila_id
    where c.acepta_comunicaciones = 'Sí' or e.acepta_newsletter = 'Sí' or a.quiere_recibir_info = 'Sí' or q.acepta_comunicaciones = 'Sí'
    order by l.persona_id, s.ts) o
  where p.persona_id = o.persona_id;

  -- ---------- 5. INTERACCIONES ----------
  insert into interaccion (persona_id, fecha, tipo, detalle, importe_eur, num_entradas, canal, fuente, fila_id)
  select s.persona_id, s.ts,
    case s.fuente when 'casting' then 'solicitud_casting' when 'equipo' then 'alta_equipo'
                  when 'entradas' then 'compra_entradas'
                  else case when a.tipo = 'visitante' then 'asistencia_evento_abierto' else 'asistencia_ensayo' end end,
    coalesce(c.area_interes, q.cargo, e.funcion, a.sesion),
    e.importe_total_eur, e.entradas_general + e.entradas_reducida,
    coalesce(c.como_nos_conociste, e.canal_venta), s.fuente, s.fila_id
  from stg s
  left join src_casting c on s.fuente = 'casting' and c.solicitud_id = s.fila_id
  left join src_equipo q on s.fuente = 'equipo' and q.equipo_id = s.fila_id
  left join src_entradas e on s.fuente = 'entradas' and e.fila_id::text = s.fila_id
  left join src_asistencia a on s.fuente = 'asistencia' and a.registro_id = s.fila_id
  where s.persona_id is not null and not s.es_dup;
  -- las interacciones de personas fusionadas ya apuntan a la superviviente (se reasignaron en el paso 3)

  -- ---------- 6. PARTICIPACIÓN (capa de negocio) ----------
  insert into participacion (persona_id, area, rol, fecha_alta)
    select distinct on (l.persona_id) l.persona_id, c.area_asignada, c.rol_asignado, date '2025-10-25'
    from persona_fuente_link l join src_casting c on l.fuente = 'casting' and c.solicitud_id = l.fila_id
    where c.resultado_casting = 'Seleccionado/a' order by l.persona_id;
  insert into participacion (persona_id, area, rol, fecha_alta)
    select l.persona_id, 'Equipo de coordinación', q.cargo, date '2025-09-01'
    from persona_fuente_link l join src_equipo q on l.fuente = 'equipo' and q.equipo_id = l.fila_id;
  -- baja: participante cuyo último ensayo fue antes de mayo (no llegó a los ensayos generales)
  update participacion pa set fecha_baja = u.ult from (
    select persona_id, max(fecha)::date ult from interaccion where tipo = 'asistencia_ensayo' group by persona_id) u
  where pa.persona_id = u.persona_id and pa.area <> 'Equipo de coordinación' and u.ult < date '2026-05-01';

  -- ---------- 7. CICLO DE VIDA ----------
  update persona p set etapa = case
      when exists (select 1 from participacion pa where pa.persona_id = p.persona_id and pa.fecha_baja is not null) then 'baja'
      when n.eventos >= 2 then 'repetidor'
      when n.eventos = 1 then 'asistente'
      else 'interesado' end
  from (select pp.persona_id, count(i.*) filter (where i.tipo in ('asistencia_ensayo','asistencia_evento_abierto','compra_entradas')) eventos
        from persona pp left join interaccion i on i.persona_id = pp.persona_id group by pp.persona_id) n
  where p.persona_id = n.persona_id;

  -- ---------- RESUMEN ----------
  return query
    select coalesce(metodo, '?'), count(*) from stg group by metodo
    union all select '== filas de fuente', count(*) from stg
    union all select '== personas activas (merged_into is null)', count(*) from persona where merged_into is null
    union all select '== personas fusionadas (ID muerto)', count(*) from persona where merged_into is not null
    union all select '== en revisión pendiente', count(*) from revision_pendiente where estado = 'pendiente';
end $fn$;

-- ---------- 8. ATRIBUTOS DERIVADOS (se calculan, nunca se teclean) ----------
create or replace view persona_metricas as
select p.persona_id, p.nombre_mostrar, p.rol_principal, p.etapa,
  min(i.fecha)::date primera_interaccion,
  max(i.fecha)::date ultima_interaccion,
  (date '2026-06-30' - max(i.fecha)::date) recencia_dias_cierre_temporada,
  count(*) filter (where i.tipo = 'asistencia_ensayo') num_ensayos,
  count(*) filter (where i.tipo = 'asistencia_evento_abierto') num_eventos_abiertos,
  count(*) filter (where i.tipo = 'compra_entradas') num_compras,
  coalesce(sum(i.num_entradas), 0) num_entradas,
  coalesce(sum(i.importe_eur), 0) gasto_eur,
  round(100.0 * count(*) filter (where i.tipo = 'asistencia_ensayo')
        / nullif((select count(distinct fecha) from src_asistencia), 0), 1) pct_asistencia_ensayos,
  (select coalesce(sum(e.entradas_general + e.entradas_reducida), 0)
     from src_entradas e
     join persona_fuente_link lc on lc.persona_id = p.persona_id and lc.fuente = 'casting'
     where regexp_replace(e.codigo_promocional, '[^0-9]', '', 'g') = right(lc.fila_id, 4)
       and e.fila_id in (select min(fila_id) from src_entradas group by pedido_id)) entradas_traidas_con_su_codigo
from persona p left join interaccion i on i.persona_id = p.persona_id
where p.merged_into is null
group by p.persona_id;
