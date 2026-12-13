# AI log

I used Claude (Anthropic) for almost all the code, the SQL and the invented data. I decided what the CRM is for, checked the results on screen and asked for changes. The data model and the identity rule were drafted by the AI; I reviewed them and can explain them.

## What I asked for and worked straight away
- Invented data from 3 sources (casting form, sign-in sheets, ticket sales) with deliberate errors, plus an answer file saying which rows are really the same person.
- Creating the tables in Supabase, loading the data and publishing the app on Vercel.

## What it got confidently wrong, and how I noticed
- **Segments that made no sense for the people in them.** The first segment builder offered the same filters to everyone, so I could build "participants who spent more than €X on tickets". Our participants are the young actors: they don't buy tickets, their families do. I saw it on the Segments page and asked for segments by audience: participants are filtered by attendance and risk of dropping out, the audience by tickets and spend, candidates by casting result.
- **A father and son merged into one person.** Iker Santana (father) and Iker Santana (son) share the family email. The first rule joined on email + first name and mixed them. It showed up when I asked for the result to be checked against the answer file. Fix: if the email and name match but the mobile is different, they are not merged and go to the review queue.
- **Different numbers for the same thing.** When I asked for a coherence check, "ambassador" was 5 tickets on one page and 10 on another, and the home page showed 760 tickets instead of 764. Now there is one definition everywhere.

## What I decided or fixed myself
- The focus: a CRM to organise the musical (participants by area, rehearsals, venues and audience), not a fundraising CRM.
- The home page shows the season overview first; the explanation of the project went to its own tab.
- Adding "How did you find us?", because I want to know which channel brings people in.
- Disability is not stored: it is health data and roles are given by talent.

## Something I now understand that I didn't before
The email is not a good identifier on its own: one family can share an email, and one person can use two. That is why the CRM gives each person its own ID and only merges when it is safe; when it is not sure, it asks a human.
