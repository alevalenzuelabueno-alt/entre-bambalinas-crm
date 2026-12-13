# Plan de activación

## Segmento 1 · Vinieron a un ensayo abierto y no compraron entrada (conversión)
- **Regla:** `{"evento_abierto": true, "compro": false, "canal": "movil"}` + siempre consentimiento.
- **Por qué:** ya nos conocen en persona; es la audiencia donde más sentido tiene una invitación (o un descuento).
- **Canal:** móvil, porque las hojas de firmas no recogen email.

## Segmento 2 · Top 10 % por gasto (preventa, sin descuento)
- **Regla:** `{"top_gasto_pct": 10, "canal": "email"}` + siempre consentimiento.
- **Acción:** acceso anticipado a las entradas del próximo musical. No cuesta nada y protege el margen.

## Más segmentos guardados en la web
- **Participantes en riesgo de abandono** (`{"tipo":"participantes","en_riesgo":true,"canal":"movil"}`): menos de 5 de los últimos 8 ensayos → llamada de la coordinación.
- **Participantes embajadores** (`{"tipo":"participantes","embajador_min":10}`): han traído 10 o más entradas con su código → agradecimiento y protagonismo en la difusión.
- **Público que repitió función** (`{"tipo":"publico","funciones_min":2}`): los más fans → preventa y encuesta.
- **Candidatos no seleccionados**: invitación a la próxima convocatoria y a las áreas técnicas con pocas solicitudes.

El constructor de segmentos cambia según a quién hables: a los participantes se les filtra por área, asistencia, riesgo, bajas o público que traen; al público por compras, funciones, gasto, código y canal de compra; a los candidatos por resultado, área de interés y cómo nos conocieron.

## Trigger de journey · Se abre la venta de la nueva función
- **Evento:** el día que se abre la venta del próximo musical.
- **Entran:** público, visitantes y candidatos que esta temporada vinieron a algo o compraron (etapa asistente o repetidor), con permiso y email.
- **Excluidos:** sin consentimiento, menores sin autorización del tutor, participantes y equipo (canal interno) y quien ya haya comprado para la nueva función.
- **Grupo de control:** 10 % (persona_id acabado en 0) no recibe el email.
- **Cómo sabremos si funciona:** % de compra a los 14 días, enviados vs. control.

## Exportación
El CSV solo lleva `persona_id`, `nombre` y el canal elegido (email o móvil). No exporto fecha de nacimiento, ciudad, historial ni datos de menores: una campaña no los necesita y cuanto menos sale, menos riesgo.
