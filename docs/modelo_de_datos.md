# Modelo de datos

## Qué es un cliente aquí

Una **persona** de carne y hueso relacionada con la compañía: participante, miembro del equipo, candidato al casting, comprador de entradas o visitante de un ensayo abierto. Todos viven en la **misma tabla** (`persona`) y se distinguen por `rol_principal` y por su etapa (`etapa`), no por estar en tablas distintas.

## Tablas

| Tabla | Una fila es | Clave | Campos importantes |
|---|---|---|---|
| `persona` | una persona (golden record) | `persona_id` (lo genera el CRM) | email_norm, telefono_norm, nombre_mostrar, fecha_nacimiento, es_menor, rol_principal, etapa, consent_comunicaciones, consent_fuente, consent_fecha, autorizacion_tutor, derechos_imagen, merged_into |
| `src_casting` | una respuesta del formulario, tal cual | `solicitud_id` | nombre_completo, email, movil, fecha_nacimiento, area_interes, como_nos_conociste, consentimientos, resultado_casting, rol_asignado |
| `src_asistencia` | una firma en una hoja, tal cual | `registro_id` | fecha, sesion, nombre, movil (**sin email**), tipo |
| `src_entradas` | una fila de la exportación de entradas | `fila_id` (el `pedido_id` puede repetirse) | email_comprador, telefono_opcional, funcion, entradas, importe, codigo_promocional |
| `src_equipo` | un miembro del equipo | `equipo_id` | nombre, cargo, email, telefono |
| `persona_fuente_link` | qué fila de qué fuente es qué persona | `link_id` · único (fuente, fila_id) | persona_id, fuente, fila_id, metodo_match, score |
| `revision_pendiente` | un caso dudoso para revisar a mano | `revision_id` | fuente, fila_id, persona_candidata_id, motivo, estado |
| `interaccion` | algo que hizo una persona | `interaccion_id` | persona_id, fecha, tipo, detalle, importe_eur, num_entradas, canal, fuente |
| `participacion` | el rol de alguien en una edición | `participacion_id` | persona_id, edicion, area, rol, fecha_alta, fecha_baja |
| `espacio` / `reserva_espacio` | una empresa que alquila/cede sala · cada uso | `espacio_id` / `reserva_id` | contacto, tarifa, coste |
| `segmento` | una regla guardada | `segmento_id` | nombre, criterios (JSON) |

## Relaciones

- Una persona tiene muchas interacciones; cada interacción es de una sola persona.
- Una persona tiene muchos enlaces a filas de origen; cada fila de origen acaba en **como mucho una** persona.
- Las tablas `src_*` nunca apuntan a una persona directamente: solo a través de `persona_fuente_link`, porque esa unión es una decisión y queda apuntada (con su método).
- Si dos personas resultan ser la misma, la perdedora **no se borra**: `merged_into` apunta a la ganadora y su ID sigue funcionando (redirige).

## Capa de negocio (por qué la añadí)

- `participacion`: el CRM de una compañía tiene que saber quién hace qué (actor, coro, vestuario...) y quién se dio de baja.
- `espacio` / `reserva_espacio`: las salas y el auditorio son la otra relación que se repite cada temporada (B2B: empresa → persona de contacto).
- Datos sensibles: **la discapacidad no se guarda** en el CRM. Es un dato de salud (categoría especial del RGPD) y el proyecto no lo necesita para funcionar: los roles se asignan por talento, no por discapacidad.

## Regla de identidad y recuento

| Paso | Regla | Confianza | Filas |
|---|---|---|---|
| 0 | Fila idéntica repetida en la misma fuente | — | 17 |
| 1 | Mismo email normalizado + mismo nombre de pila (y no distinto móvil) | Alta, automática | 72 (+ las que crearon persona) |
| 2 | Sin email, mismo móvil normalizado | Alta, automática | 918 |
| 3 | Mismo móvil, emails distintos | Media, se fusiona y se marca | 15 (12 fichas fusionadas) |
| 4 | Solo coincide nombre + primer apellido | Baja, **no se fusiona**: revisión | 9 filas sin persona · 33 casos en la cola de revisión |
| 5 | Nada coincide | Persona nueva / sin resolver | 465 nuevas · 3 solo nombre · 5 sin datos |

Comprobado contra la verdad (`data/verdad/`): 452 personas reales → 468 fichas. Ninguna ficha mezcla a dos personas distintas; sobran 16 fichas porque esas personas no comparten ningún dato fiable entre fuentes (compraron sin dar el móvil y firmaron sin email, o hay un dígito del móvil mal copiado). Preferimos fichas de más que mezclar personas.
