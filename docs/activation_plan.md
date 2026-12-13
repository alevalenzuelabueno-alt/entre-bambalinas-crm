# Activation plan

Every segment always excludes people without permission (and under-18s without guardian authorisation) and people without the chosen channel. This is enforced in the database, not in the screen.

## Segment 1 · Came to an open rehearsal but did not buy a ticket (conversion)
- **Rule:** `{"tipo": "publico", "evento_abierto": true, "compro": false, "canal": "movil"}`
- **Why:** they already know us in person; this is where an invitation (or a discount) makes most sense.
- **Channel:** mobile, because sign-in sheets do not collect email.

## Segment 2 · Top 10% by spend (presale, no discount)
- **Rule:** `{"tipo": "publico", "top_gasto_pct": 10, "canal": "email"}`
- **Action:** early access to tickets for the next musical. It costs nothing and protects the margin.

## Other saved segments in the app
- **Participants at risk of dropping out** (`{"tipo":"participantes","en_riesgo":true,"canal":"movil"}`): fewer than 5 of the last 8 rehearsals → a call from the coordination team.
- **Ambassador participants** (`{"tipo":"participantes","embajador_min":10}`): brought 10 or more tickets with their code → thank them and feature them in promotion.
- **Audience who came to more than one show** (`{"tipo":"publico","funciones_min":2}`): the biggest fans → presale and a survey.
- **Participants who brought no audience**: did not buy and nobody used their code → remind them of the code.
- **Casting candidates not selected**: invitation to the next casting call and to technical areas with few applications.

## Journey trigger · Tickets go on sale for the new show
- **Event:** the day tickets go on sale for the next musical.
- **Who enters:** audience, visitors and candidates who came to something or bought this season (stage Attendee or Repeat), with permission and an email.
- **Excluded:** no permission, under-18s without guardian authorisation, participants and team (internal channel), and anyone who has already bought for the new show.
- **Control group:** 10% (persona_id ending in 0) do not get the email.
- **How we will know it worked:** purchase rate at 14 days, emailed vs control.

## Export
The CSV only contains `persona_id`, `name` and the chosen channel (email or mobile). No date of birth, town, history or minors' data: a campaign does not need them, and the less that leaves, the lower the risk.
