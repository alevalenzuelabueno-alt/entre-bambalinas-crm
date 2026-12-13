# Entre Bambalinas · invented data (Mamma Mia, 2025-26 season)

Everything is invented. Emails use domains reserved for examples (example.com / .org / .net), so they belong to nobody. Mobile numbers are random and unrelated to the names. Values are in Spanish because that is how the company records them.

## Files (`data/` folder)

| File | What it is | Rows | Own ID | What it has / does not have |
|---|---|---|---|---|
| casting_formulario.csv | Google Form casting answers + columns added by the casting team (result, assigned area and role) | 220 | solicitud_id | Name, email, mobile, date of birth, town, channel, permissions |
| asistencia_ensayos.csv | Sign-in sheets for rehearsals, workshops and open rehearsals | 995 | registro_id | Name and mobile. **No email** |
| venta_entradas.csv | Ticketing platform export + box office | 280 | pedido_id | Email and name. Mobile only if given (optional) |
| equipo.csv | Internal list of the coordination team | 9 | equipo_id | Name, position, email, phone |
| espacios.csv | Companies that rent or lend rooms, with their contact person | 5 | espacio_id | Business layer (company above the person) |
| reservas_espacios.csv | Each use of a room and its cost | 36 | reserva_id | Joins to espacios.csv on espacio_id |

Date formats differ on purpose: casting uses `dd/mm/yyyy hh:mm:ss`, date of birth `dd/mm/yyyy`, attendance and tickets `yyyy-mm-dd`.

## Ground truth (`verdad/` folder: for checking, not for loading into the CRM)

- **personas_reales.csv**: the 452 real people behind the data.
- **verdad_fila_persona.csv**: for each row of each source, which real person it belongs to.

## Key figures

- 1,504 rows across the 4 people sources → **452 real people**
  - 342 appear in only 1 source
  - 86 appear in 2 sources
  - 24 appear in 3 sources
- 210 people applied to the casting (220 forms): 30 selected, 146 not selected, 44 no-shows
- 34 candidates are under 18 (16-17); 5 of them were selected
- 4 participants dropped out (1 in January, 3 in March); 3 more start missing a lot in April
- 275 real orders, 764 tickets and €8,632 (excluding duplicates)
  - Premiere: 335 tickets · Show 2: 268 · Show 3: 161
- Total venue cost: €7,540

## Errors planted on purpose

| # | Error | Where | How many |
|---|---|---|---|
| 1 | Emails in capitals, with a capital first letter or a trailing space | casting and tickets | many (~15–30% of rows) |
| 2 | Names without accents, in CAPITALS, lower case, with one surname only or a double space | all | many |
| 3 | Mobiles in different formats: `612345678`, `612 345 678`, `612 34 56 78`, `+34 612…`, `0034612…`, `612-345-678` | all | many |
| 4 | Town in CAPITALS | casting | ~5% |
| 5 | The same person sent the casting form **twice with a different email** (same mobile) | casting | 10 people |
| 6 | 3 of them bought tickets with the **second** email | tickets | 3 |
| 7 | **Parent and under-18 child share an email**: the child used it in the casting and the parent bought tickets with it. Two different people | casting + tickets | 4 families |
| 8 | **Namesakes**: two different people with the same full name | sign-in sheets | 3 pairs |
| 9 | Empty mobile on the sign-in sheet | sign-in sheets | 8 rows |
| 10 | Mobile written in the name field (and no name) | sign-in sheets | 5 rows |
| 11 | Mobile with one digit copied wrong | sign-in sheets | 6 rows |
| 12 | Exact duplicate rows (someone signed twice) | sign-in sheets | 12 rows |
| 13 | Typo in the email domain (`exmaple.`, `examlpe.`, `example,`) | tickets | 6 orders |
| 14 | Box-office sales with no email | tickets | 9 orders |
| 15 | Exact duplicate rows in the export (same pedido_id) | tickets | 5 rows |
| 16 | Promo code written differently: `REF-0123` vs `ref0123` | tickets | ~15% of codes |

## What your rule should NOT join

- **The 4 families in error 7.** Same email, but different name and age. Joining on email alone would mix a 50-year-old mother with her 16-year-old son.
- **The 3 namesakes in error 8.** Same name, different mobile: one appears in rehearsals and the other also signs in at an open rehearsal.
- **Rows with a mistyped digit (error 11).** The honest thing is to leave them unresolved or send them to review, not to guess.

## Useful notes

- The promo code `REF-XXXX` carries the last 4 digits of the `solicitud_id` of the participant who brought the buyer.
- **Permissions**: `acepta_comunicaciones` (casting), `acepta_newsletter` (tickets) and `quiere_recibir_info` (visitors only, sign-in sheets). Under-18s also need `autorizacion_tutor = Sí`; 6 do not have it, 1 of them selected.
- `generar_datos.py` generates everything (fixed seed, so it always comes out the same).
