import Link from "next/link";

export default function Proyecto() {
  return (
    <div className="max-w-3xl space-y-6">
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Sobre el proyecto</h1>
        <p className="text-zinc-700">
          Entre Bambalinas es una compañía de teatro musical donde jóvenes con y sin discapacidad intelectual
          montan juntos un musical completo (este curso, <em>Mamma Mia</em>). La misma gente vuelve una y otra
          vez: se apunta al casting, ensaya, viene a los ensayos abiertos, compra entradas para su familia... pero
          cada cosa se apunta en un sitio distinto (el formulario del casting, las hojas de firmas en papel y la
          plataforma de entradas). Sin un CRM, la compañía no sabe que la madre que compró seis entradas es la
          misma que firmó en el ensayo abierto, no puede ver quién está dejando de venir a los ensayos ni a
          quién puede escribir legalmente. Este CRM une esas fuentes en una sola ficha por persona, con un
          identificador propio, sus permisos y todo lo que ha hecho.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-medium">De dónde salen los datos</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">
          <li><strong>Formulario del casting</strong> (Google Forms): nombre, email, móvil, edad, área que le interesa, cómo nos conoció y permisos.</li>
          <li><strong>Hojas de firmas</strong> de ensayos, talleres y ensayos abiertos: nombre y móvil, sin email.</li>
          <li><strong>Plataforma de entradas</strong>: email del comprador, función, entradas y código del participante que le invitó.</li>
          <li><strong>Lista del equipo</strong> y <strong>espacios</strong> (salas y auditorio con su contacto y coste).</li>
        </ul>
        <p className="text-sm text-zinc-600">Cómo se juntan: <Link className="underline" href="/regla">regla de identidad</Link>. Todos los datos son inventados.</p>
      </section>
    </div>
  );
}
