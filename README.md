# Entre Bambalinas · CRM

**Live app:** https://entre-bambalinas-crm.vercel.app  ·  All data is invented.

## The business and the problem

Entre Bambalinas is a musical theatre company where young people aged 16–25, with and without intellectual disabilities, put on a full musical together over one season (2025-26: *Mamma Mia*). The same people keep coming back: they apply to the casting, rehearse, come to open rehearsals and buy tickets for their families. But each of those things is recorded somewhere different: the **casting form** (Google Forms), the **sign-in sheets** for rehearsals and workshops (paper, no email) and the **ticketing platform**. Without a single source, the company cannot tell that the mother who bought six tickets is the same person who signed in at the open rehearsal, cannot see who is dropping out of rehearsals, does not know which participant brings in the most audience, and does not know whom it may legally contact (some under-18s need their parents' authorisation). This CRM joins the three sources into **one record per person**, with its own ID, their permissions and everything they have done.

## The model in one picture

```mermaid
erDiagram
  persona ||--o{ interaccion : "does"
  persona ||--o{ persona_fuente_link : "was built from"
  persona ||--o{ participacion : "has a role in"
  persona |o--o| persona : "merged_into (merged ID)"
  persona_fuente_link }o--|| src_casting : "row"
  persona_fuente_link }o--|| src_asistencia : "row"
  persona_fuente_link }o--|| src_entradas : "row"
  persona_fuente_link }o--|| src_equipo : "row"
  espacio ||--o{ reserva_espacio : "is booked"
```

Table and column names are in Spanish because the company works in Spanish; the app shows everything in English.

## The identity rule (in 5 lines)

1. **Same clean email** and same first name → same person. If the mobile is different, not (a father and son with the same name and email).
2. **No email but same clean mobile** → same person.
3. **Same mobile with another email** → merged and flagged for review; the losing ID still exists and points to the winner.
4. **Only the name matches** → never merged automatically: it goes to the review queue.
5. **Nothing matches** → new person (or an unresolved row if it has no data at all).

From **1,504 source rows**: 465 created a person, 72 joined on email, 918 on mobile, 15 on mobile with another email (12 merged records), 17 were exact duplicates, 9 go to review on name, 3 are name-only people and 5 have no data → **468 unique people**.

## The 6 data-quality numbers

| Indicator | Value |
|---|---|
| People with a usable email | 408 of 468 (87.2%) |
| People who gave permission | 277 of 468 (59.2%) |
| Rows that were a person we already had | 1,022 of 1,504 (68.0%) |
| Unresolved rows | 14 of 1,504 (0.9%) |
| No interaction in 24 months | 0 of 468 (first season) |
| No channel at all | 3 of 468 (0.6%) |

The app calculates these live; these are the figures on submission day.

## What is in the app

- **Home**: season overview (people, participants, ticket sales, balance, casting funnel, how people found us, to-dos).
- **People** and each **person's record**, with their recommended next action (call, invite, thank, ask for email...).
- **Analysis**: how people find us, participants (attendance by area and rehearsal, risk, drop-outs, ambassadors), audience and tickets, casting, money (venues vs box office), families and reach, and tasks.
- **Segments**: first choose who you are talking to (participants, audience, candidates); only the filters that make sense for that group appear.
- **Privacy**: who cannot appear in photos, under-18s without authorisation, and where people gave permission.
- **Data quality**: the 6 numbers, which source brings in most errors, and the review queue with merge / dismiss buttons.
- **Identity rule**: the 5 steps and how many rows each one resolved.

## What I would build next

- Restrict the review queue to the team (it is public today because this is a demo with invented data).
- Offer something in exchange for an email on the sign-in sheets (today 53 visitors only have a mobile).
- Ask «How did you hear about us?» at ticket checkout (today we don't know for 125 buyers).
- Second season: compare whether participants and audience come back.

## Technical

Next.js 16 + Supabase (Postgres) + Vercel. SQL in `supabase/` (in order), data in `data/`, generator in `scripts/generar_datos.py`, loader in `scripts/cargar_datos.mjs`. More detail in `docs/`.
