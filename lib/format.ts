const LOCALE = "en-GB";

export const eur = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat(LOCALE, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export const fecha = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString(LOCALE, { day: "2-digit", month: "short", year: "numeric" }).replace("Sept", "Sep") : "—";

export const pct = (v: number, total: number) => (total ? `${((100 * v) / total).toFixed(1)}%` : "—");

export const ROLES = ["participante", "equipo", "candidato", "publico", "visitante"] as const;
export const ETAPAS = ["interesado", "asistente", "repetidor", "baja"] as const;

export const ROL_LABEL: Record<string, string> = {
  participante: "Participant",
  equipo: "Team",
  candidato: "Candidate",
  publico: "Audience",
  visitante: "Visitor",
};

export const ETAPA_LABEL: Record<string, string> = {
  interesado: "Interested",
  asistente: "Attendee",
  repetidor: "Repeat",
  baja: "Dropped out",
};

export const METODO_LABEL: Record<string, string> = {
  nuevo: "New person",
  email: "Same email",
  telefono: "Same mobile",
  telefono_distinto_email: "Same mobile, other email (merged)",
  duplicado_exacto: "Duplicate row",
  nuevo_solo_nombre: "Name only (no contact)",
  revision_manual: "Joined by hand (review queue)",
};

export const TIPO_LABEL: Record<string, string> = {
  solicitud_casting: "Applied for the casting",
  alta_equipo: "Joined the team",
  compra_entradas: "Bought tickets",
  asistencia_ensayo: "Came to a rehearsal",
  asistencia_evento_abierto: "Came to an open event",
};

export const FUENTE_LABEL: Record<string, string> = {
  casting: "Casting form",
  asistencia: "Sign-in sheet",
  entradas: "Ticket sales",
  equipo: "Team list",
  persona: "Merged record",
};

// Source data arrives in Spanish (that is how the company records it). These are display translations.
const VALORES: Record<string, string> = {
  // areas
  "Interpretación": "Acting", "Canto": "Singing", "Baile": "Dance", "Dirección y ayudantía": "Directing & assistant directing",
  "Producción": "Production", "Vestuario y caracterización": "Costume & make-up", "Escenografía": "Set design",
  "Iluminación y sonido": "Lighting & sound", "Comunicación": "Communications", "Guion y adaptación": "Script & adaptation",
  "Música (banda)": "Music (band)", "Equipo de coordinación": "Coordination team",
  // roles in the show
  "Actor/actriz principal": "Lead actor/actress", "Ensemble": "Ensemble", "Coro": "Choir", "Cuerpo de baile": "Dance ensemble",
  "Ayudante de dirección": "Assistant director", "Equipo de casting": "Casting team", "Regiduría": "Stage management",
  "Vestuario": "Costume", "Caracterización": "Make-up", "Escenografía y atrezzo": "Set & props",
  "Técnico/a luces y sonido": "Lighting & sound technician", "Redes y making-of": "Social media & making-of",
  "Adaptación de letras": "Lyrics adaptation",
  // team positions
  "Coordinación general": "General coordination", "Dirección artística": "Artistic direction", "Dirección musical": "Musical direction",
  "Coreografía": "Choreography", "Producción y relación con PRODIS": "Production & PRODIS liaison",
  "Comunicación y difusión": "Communications & outreach", "Captación de fondos": "Fundraising", "Accesibilidad e inclusión": "Accessibility & inclusion",
  // sessions
  "Encuentro inicial": "Kick-off meeting", "Ensayo mensual": "Monthly rehearsal", "Taller abierto": "Open workshop",
  "Ensayo abierto": "Open rehearsal", "Ensayo intensivo": "Intensive rehearsal", "Ensayo técnico": "Technical rehearsal",
  "Ensayo general": "Dress rehearsal", "Función": "Show", "Almacén escenografía": "Set storage",
  // how they found us (casting form answers)
  "Universidad": "University", "Amigo/a": "Friend", "Fundación / asociación": "Foundation / association",
  "FP": "Vocational school", "Evento o charla": "Event or talk",
  // casting result
  "Seleccionado/a": "Selected", "No seleccionado/a": "Not selected", "No se presentó": "No-show",
  // sales channel
  "Móvil": "Mobile", "Taquilla": "Box office",
  // spaces
  "Sala de ensayo con piano": "Rehearsal room with piano", "Sala polivalente": "Multi-purpose room",
  "Auditorio (estreno)": "Auditorium (shows)", "Sala de baile": "Dance studio", "Almacén y taller de escenografía": "Set workshop & storage",
  "hora": "hour", "día": "day", "mes": "month", "cesión": "free loan",
  // consent sources
  "sin permiso": "No permission",
};

export const tr = (v: unknown): string => {
  if (v == null) return "";
  const s = String(v);
  if (VALORES[s]) return VALORES[s];
  // show names and session names inside longer texts: "Purchase … · Estreno · sáb 23/05/2026 19:00", "Ensayo abierto 2026-02-28"
  let out = s.replace(/Estreno/g, "Premiere").replace(/Función (\d)/g, "Show $1").replace(/· sáb/g, "· Sat").replace(/· dom/g, "· Sun");
  for (const k of Object.keys(VALORES).sort((a, b) => b.length - a.length)) {
    if (k.includes(" ") && out.includes(k)) out = out.split(k).join(VALORES[k]);
  }
  return out;
};

// Town names: "Torrejón De Ardoz" -> "Torrejón de Ardoz"
export const ciudad = (c: string | null | undefined) =>
  c ? c.replace(/ (De|Del|La|Las|Los|El) /g, (m) => m.toLowerCase()) : "—";

export const plural = (n: number | string, one: string, many: string) => `${n} ${Number(n) === 1 ? one : many}`;
