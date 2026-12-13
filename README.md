# Entre Bambalinas · CRM

**Web:** https://entre-bambalinas-crm.vercel.app  ·  Todos los datos son inventados.

## El negocio y el problema

Entre Bambalinas es una compañía de teatro musical donde jóvenes de 16 a 25 años, con y sin discapacidad intelectual, montan juntos un musical completo durante un curso (2025-26: *Mamma Mia*). La misma gente vuelve muchas veces: se apunta al casting, ensaya, viene a los ensayos abiertos, compra entradas para su familia. Pero cada cosa se apunta en un sitio distinto: el **formulario del casting** (Google Forms), las **hojas de firmas** de ensayos y talleres (en papel, sin email) y la **plataforma de entradas**. Sin una fuente única la compañía no sabe que la madre que compró seis entradas es la misma que firmó en el ensayo abierto, no ve quién está dejando de venir a los ensayos, no sabe qué participante trae más público y no sabe a quién puede escribir legalmente (hay menores que necesitan autorización de sus padres). Este CRM une las tres fuentes en **una ficha por persona**, con un identificador propio, sus permisos y todo lo que ha hecho.

## El modelo en un dibujo

```mermaid
erDiagram
  persona ||--o{ interaccion : "hace"
  persona ||--o{ persona_fuente_link : "se formó a partir de"
  persona ||--o{ participacion : "tiene rol en"
  persona |o--o| persona : "merged_into (ID fusionado)"
  persona_fuente_link }o--|| src_casting : "fila"
  persona_fuente_link }o--|| src_asistencia : "fila"
  persona_fuente_link }o--|| src_entradas : "fila"
  persona_fuente_link }o--|| src_equipo : "fila"
  espacio ||--o{ reserva_espacio : "se reserva"
```

## La regla de identidad (en 5 líneas)

1. **Mismo email** (limpio) y mismo nombre de pila → misma persona. Si el móvil es distinto, no (padre e hijo con el mismo nombre y email).
2. **Sin email pero mismo móvil** (limpio) → misma persona.
3. **Mismo móvil con otro email** → se fusiona y se marca para revisar; el ID perdedor sigue existiendo y apunta al ganador.
4. **Solo coincide el nombre** → no se fusiona nunca: va a la cola de revisión.
5. **Nada coincide** → persona nueva (o fila sin resolver si no tiene ningún dato).

De **1.504 filas** de origen: 465 crearon persona, 72 se unieron por email, 918 por móvil, 15 por móvil con otro email (12 fichas fusionadas), 17 eran duplicados exactos, 9 van a revisión por nombre, 3 son personas solo con nombre y 5 no tienen ningún dato → **468 personas únicas**.

## Los 6 números de calidad

| Indicador | Valor |
|---|---|
| Personas con email usable | 408 de 468 (87,2 %) |
| Personas con consentimiento | 277 de 468 (59,2 %) |
| Filas que eran una persona ya existente | 1.022 de 1.504 (67,9 %) |
| Filas sin resolver | 14 de 1.504 (0,9 %) |
| Sin interacción en 24 meses | 0 de 468 (primera temporada) |
| Sin ningún canal | 3 de 468 (0,6 %) |

Los números de la web se calculan en vivo; estos son los del día de la entrega.

## Qué hay en la web

- **Personas** y **ficha** de cada una, con su próxima acción recomendada (llamar, invitar, agradecer, pedir el email...).
- **Análisis**: participantes (asistencia por área y por ensayo, riesgo, bajas, embajadores), público y entradas, casting, dinero (salas frente a taquilla), familias y alcance, y reparto de tareas.
- **Segmentos**: primero eliges a quién hablas (participantes, público, candidatos) y salen solo los filtros que tienen sentido para ese grupo.
- **Privacidad**: quién no puede salir en fotos, menores sin autorización y dónde dio permiso la gente.
- **Calidad de datos**: los 6 números, qué fuente mete más errores y la cola de revisión con botones para fusionar o descartar.
- **Regla de identidad**: los 5 pasos y cuántas filas resolvió cada uno.

## Qué construiría después

- Que la cola de revisión solo la pueda tocar el equipo (hoy es pública porque es una demo con datos inventados).
- Ofrecer algo a cambio del email en las hojas de firmas (hoy 53 visitantes solo tienen móvil).
- Segunda edición: comparar si los participantes y el público repiten.

## Técnico

Next.js 16 + Supabase (Postgres) + Vercel. SQL en `supabase/` (por orden), datos en `data/`, generador en `scripts/generar_datos.py`, carga en `scripts/cargar_datos.mjs`. Más detalle en `docs/`.
