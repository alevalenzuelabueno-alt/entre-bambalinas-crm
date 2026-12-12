# Entre Bambalinas · datos inventados (Mamma Mia, curso 2025-26)

Todo es inventado. Los emails usan dominios reservados para ejemplos (example.com / .org / .net), así que no pertenecen a nadie. Los móviles son números aleatorios sin ninguna relación con los nombres.

## Archivos (carpeta `data/`)

| Archivo | Qué es | Filas | Identificador propio | Lo que trae / lo que no |
|---|---|---|---|---|
| casting_formulario.csv | Respuestas del Google Form del casting + columnas que añadió el equipo de casting (resultado, área y rol asignados) | 220 | solicitud_id | Nombre, email, móvil, nacimiento, ciudad, canal, consentimientos |
| asistencia_ensayos.csv | Hojas de firmas de ensayos, talleres y ensayos abiertos | 995 | registro_id | Nombre y móvil. **Sin email** |
| venta_entradas.csv | Exportación de la plataforma de entradas + taquilla | 280 | pedido_id | Email y nombre. Móvil solo si lo dieron (opcional) |
| equipo.csv | Lista interna del equipo de coordinación | 9 | equipo_id | Nombre, cargo, email, teléfono |
| espacios.csv | Empresas que alquilan o ceden espacios, con su persona de contacto | 5 | espacio_id | Capa de negocio (empresa por encima de la persona) |
| reservas_espacios.csv | Cada uso de un espacio y su coste | 36 | reserva_id | Se une con espacios.csv por espacio_id |

Formatos de fecha distintos a propósito: el casting usa `dd/mm/aaaa hh:mm:ss`, el nacimiento `dd/mm/aaaa`, y asistencia y entradas usan `aaaa-mm-dd`.

## La verdad (carpeta `verdad/`, para comprobar, no para cargar en el CRM)

- **personas_reales.csv**: las 452 personas reales que hay detrás de los datos.
- **verdad_fila_persona.csv**: para cada fila de cada fuente, a qué persona real corresponde.

Cuando tu CRM junte filas, compáralo con esto. Si tu regla junta dos filas que aquí son personas distintas, la regla falla.

## Cifras clave

- 1.504 filas en las 4 fuentes de personas → **452 personas reales**
  - 342 aparecen en 1 sola fuente
  - 86 aparecen en 2 fuentes
  - 24 aparecen en 3 fuentes
- 210 personas se presentaron al casting (220 formularios): 30 seleccionadas, 146 no seleccionadas, 44 no se presentaron
- 34 candidatos son menores (16-17). 5 de ellos están entre los seleccionados
- 4 participantes se dieron de baja (1 en enero y 3 en marzo). Otros 3 empiezan a faltar mucho en abril
- 275 pedidos reales, 764 entradas y 8.632 € recaudados (sin contar duplicados)
  - Estreno: 335 entradas · Función 2: 268 · Función 3: 161
- Coste total de espacios: 7.524 €

## Defectos metidos a propósito

| # | Defecto | Dónde | Cuántos |
|---|---|---|---|
| 1 | Emails en mayúsculas, con la primera letra en mayúscula o con un espacio al final | casting y entradas | muchos (~15-30 % de las filas) |
| 2 | Nombres sin tildes, en MAYÚSCULAS, en minúsculas, con un solo apellido o con doble espacio | todas | muchos |
| 3 | Móviles en formatos distintos: `612345678`, `612 345 678`, `612 34 56 78`, `+34 612…`, `0034612…`, `612-345-678` | todas | muchos |
| 4 | Ciudad en MAYÚSCULAS | casting | ~5 % |
| 5 | La misma persona mandó el casting **dos veces con distinto email** (mismo móvil) | casting | 10 personas |
| 6 | 3 de esas personas compraron entradas con el **segundo** email | entradas | 3 |
| 7 | **Padre/madre e hijo menor comparten email**: el hijo lo usó en el casting y el padre o la madre compró entradas con él. Son 2 personas distintas | casting + entradas | 4 familias |
| 8 | **Homónimos**: dos personas distintas con el mismo nombre completo, una en asistencia y otra que también firma en un ensayo abierto | asistencia | 3 parejas |
| 9 | Móvil vacío en la hoja de firmas | asistencia | 8 filas |
| 10 | Móvil escrito en el campo nombre (y nombre vacío) | asistencia | 5 filas |
| 11 | Móvil con un dígito mal copiado | asistencia | 6 filas |
| 12 | Filas duplicadas exactas (alguien firmó dos veces) | asistencia | 12 filas |
| 13 | Errata en el dominio del email (`exmaple.`, `examlpe.`, `example,`) | entradas | 6 pedidos |
| 14 | Ventas en taquilla sin email | entradas | 9 pedidos |
| 15 | Filas duplicadas exactas de la exportación (mismo pedido_id) | entradas | 5 filas |
| 16 | Código promocional escrito distinto: `REF-0123` vs `ref0123` | entradas | ~15 % de los códigos |

## Lo que tu regla NO debería juntar

- **Las 4 familias del defecto 7.** Mismo email, pero distinto nombre y distinta edad. Si juntas solo por email, mezclas a una madre de 50 años con su hijo de 16. Es buen ejemplo para el vídeo.
- **Los 3 homónimos del defecto 8.** Mismo nombre, pero distinto móvil. Juntar solo por nombre sería un error.
- **Las filas con dígito mal copiado (defecto 11).** Lo honesto es dejarlas sin resolver o mandarlas a revisión, no adivinar.

## Notas útiles para el CRM

- El **código promocional** `REF-XXXX` lleva los 4 últimos números del `solicitud_id` del participante que trajo al comprador. Sirve para saber qué participante mueve más entradas.
- **Consentimientos**: `acepta_comunicaciones` (casting), `acepta_newsletter` (entradas) y `quiere_recibir_info` (solo visitantes en asistencia). Los menores necesitan además `autorizacion_tutor = Sí`; hay 6 sin ella, y 1 de ellos está seleccionado.
- La columna `tipo` de asistencia (participante / equipo / visitante) la rellenó cada persona en la hoja.
- `generar_datos.py` es el script que genera todo (semilla fija, así que siempre sale igual). Puedes subirlo al repositorio para que se vea de dónde salen los datos.
