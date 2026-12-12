-- =====================================================================
-- Entre Bambalinas CRM · esquema de base de datos (Supabase / Postgres)
-- Pegar entero en Supabase → SQL Editor → New query → Run
-- =====================================================================

-- ---------- 1. FUENTES EN BRUTO (tal cual llegan, nunca se limpian) ----------

create table src_casting (
  solicitud_id           text primary key,
  marca_temporal         text,
  nombre_completo        text,
  email                  text,
  movil                  text,
  fecha_nacimiento       text,
  ciudad                 text,
  area_interes           text,
  como_nos_conociste     text,
  acepta_comunicaciones  text,
  acepta_derechos_imagen text,
  autorizacion_tutor     text,
  resultado_casting      text,
  area_asignada          text,
  rol_asignado           text
);

create table src_asistencia (
  registro_id          text primary key,
  fecha                text,
  sesion               text,
  nombre               text,
  movil                text,
  tipo                 text,
  quiere_recibir_info  text
);

-- pedido_id NO es clave: la exportación trae filas duplicadas con el mismo pedido
create table src_entradas (
  fila_id             bigserial primary key,
  pedido_id           text not null,
  fecha_compra        text,
  nombre_comprador    text,
  email_comprador     text,
  telefono_opcional   text,
  funcion             text,
  entradas_general    int,
  entradas_reducida   int,
  importe_total_eur   numeric,
  codigo_promocional  text,
  canal_venta         text,
  acepta_newsletter   text
);

create table src_equipo (
  equipo_id               text primary key,
  nombre                  text,
  cargo                   text,
  email                   text,
  telefono                text,
  fecha_incorporacion     text,
  acepta_comunicaciones   text
);

-- ---------- 2. LA PERSONA (ficha única, con ID propio del CRM) ----------

create table persona (
  persona_id              bigserial primary key,      -- ID propio: no es el email ni el móvil
  email_norm              text,                       -- sin UNIQUE: padre e hijo menor pueden compartir email
  telefono_norm           text,
  nombre_mostrar          text,
  nombre_norm             text,                       -- solo para comparar (sin tildes, minúsculas)
  fecha_nacimiento        date,
  ciudad                  text,
  es_menor                boolean,
  rol_principal           text,                       -- participante / equipo / candidato / publico / visitante
  etapa                   text not null default 'interesado',  -- interesado / asistente / repetidor / inactivo
  consent_comunicaciones  boolean not null default false,
  consent_fuente          text,
  consent_fecha           date,
  autorizacion_tutor      boolean,                    -- solo aplica a menores
  derechos_imagen         boolean not null default false,
  merged_into             bigint references persona(persona_id),  -- si se fusiona, apunta a la superviviente
  created_at              timestamptz default now()
);
create index on persona (email_norm);
create index on persona (telefono_norm);
create index on persona (nombre_norm);

-- ---------- 3. TABLA DE ENLACES (qué fila de qué fuente es qué persona y por qué) ----------

create table persona_fuente_link (
  link_id       bigserial primary key,
  persona_id    bigint not null references persona(persona_id),
  fuente        text not null,      -- casting / asistencia / entradas / equipo
  fila_id       text not null,      -- id de la fila en su fuente
  metodo_match  text not null,      -- email / telefono / telefono_distinto_email / nuevo
  score         numeric,
  created_at    timestamptz default now(),
  unique (fuente, fila_id)          -- una fila de fuente acaba en UNA persona como máximo
);

-- Coincidencias dudosas (solo por nombre): NO se fusionan, se revisan a mano
create table revision_pendiente (
  revision_id            bigserial primary key,
  fuente                 text not null,
  fila_id                text not null,
  persona_candidata_id   bigint references persona(persona_id),
  motivo                 text,
  estado                 text not null default 'pendiente',  -- pendiente / fusionar / descartar
  created_at             timestamptz default now()
);

-- ---------- 4. INTERACCIONES (todo lo que hace cada persona) ----------

create table interaccion (
  interaccion_id  bigserial primary key,
  persona_id      bigint not null references persona(persona_id),
  fecha           timestamptz not null,
  tipo            text not null,     -- solicitud_casting / asistencia_ensayo / asistencia_evento_abierto / compra_entradas
  detalle         text,              -- sesión, función, rol...
  importe_eur     numeric,
  num_entradas    int,
  canal           text,
  fuente          text not null,
  fila_id         text not null
);
create index on interaccion (persona_id);

-- ---------- 5. CAPA DE NEGOCIO ----------

create table participacion (
  participacion_id  bigserial primary key,
  persona_id        bigint not null references persona(persona_id),
  edicion           text not null default 'Mamma Mia 2025-26',
  area              text,
  rol               text,
  fecha_alta        date,
  fecha_baja        date
);

create table espacio (
  espacio_id         text primary key,
  empresa            text,
  tipo_espacio       text,
  contacto_nombre    text,
  contacto_email     text,
  contacto_telefono  text,
  tarifa_eur         numeric,
  unidad_tarifa      text
);

create table reserva_espacio (
  reserva_id  text primary key,
  espacio_id  text references espacio(espacio_id),
  fecha       date,
  uso         text,
  cantidad    numeric,
  unidad      text,
  coste_eur   numeric
);

-- ---------- 6. SEGMENTOS (se guarda la REGLA, no la lista) ----------

create table segmento (
  segmento_id  bigserial primary key,
  nombre       text not null,
  descripcion  text,
  criterios    jsonb not null,
  created_at   timestamptz default now()
);

-- RLS se activa en 05_rls.sql (solo lectura pública)












