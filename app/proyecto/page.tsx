import Link from "next/link";

export default function Proyecto() {
  return (
    <div className="max-w-3xl space-y-6">
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">About the project</h1>
        <p className="text-zinc-700">
          Entre Bambalinas is a musical theatre company where young people with and without intellectual
          disabilities put on a full musical together (this season, <em>Mamma Mia</em>). The same people keep
          coming back: they apply to the casting, rehearse, come to open rehearsals, buy tickets for their
          families... but each of those things is recorded somewhere different (the casting form, paper sign-in
          sheets and the ticketing platform). Without a CRM, the company cannot tell that the mother who bought six
          tickets is the same person who signed in at the open rehearsal, cannot see who is dropping out of
          rehearsals, and does not know whom it is legally allowed to contact. This CRM joins those sources into a
          single record per person, with its own ID, their permissions and everything they have done.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-medium">Where the data comes from</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">
          <li><strong>Casting form</strong> (Google Forms): name, email, mobile, age, area of interest, how they heard about us, and permissions.</li>
          <li><strong>Sign-in sheets</strong> for rehearsals, workshops and open rehearsals: name and mobile, no email.</li>
          <li><strong>Ticketing platform</strong>: buyer&apos;s email, show, tickets, and the code of the participant who invited them.</li>
          <li><strong>Team list</strong> and <strong>venues</strong> (rooms and auditorium with their contact and cost).</li>
        </ul>
        <p className="text-sm text-zinc-600">How they are joined: <Link className="underline" href="/regla">identity rule</Link>. Source data is kept in Spanish, as the company records it; the app translates it for display. All data is invented.</p>
      </section>
    </div>
  );
}
