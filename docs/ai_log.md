# AI log (draft: rewrite it in your own words)

## What I asked for and worked first time
- Generating invented data with deliberate errors and an exact list of those errors (the "ground truth").
- Creating the tables in Supabase and loading the data; I checked that the row counts matched the files.

## What it got confidently wrong, and how I caught it
- The first identity rule merged a father and his son who have the same name (Iker Santana) and share the family email. I spotted it by comparing the result with the ground truth. Fix: if email and name match but the mobile is different, they are not merged and go to review.
- The "next action" suggested calling a participant who is under 18 without guardian authorisation, and messaging a participant who had not given permission. I caught it while checking the participants list. Fix: contact through the family, or in person at the next rehearsal.
- Different pages used different definitions for the same thing (e.g. "ambassador" was 5 tickets in one place and 10 in another). I aligned them.
- (Add what you notice when testing the app.)

## What I decided / fixed myself
- Not storing disability in the CRM (health data).
- Under-18s without authorisation do not count as "with permission".
- (Add your decisions.)

## Something I now understand that I didn't before
- (For example: why the email cannot be the identifier.)
