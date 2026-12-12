export const eur = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export const fecha = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const pct = (v: number, total: number) => (total ? `${((100 * v) / total).toFixed(1).replace(".", ",")} %` : "—");

export const ROLES = ["participante", "equipo", "candidato", "publico", "visitante"] as const;
export const ETAPAS = ["interesado", "asistente", "repetidor", "baja"] as const;

export const ROL_LABEL: Record<string, string> = {
  participante: "Participante",
  equipo: "Equipo",
  candidato: "Candidato/a",
  publico: "Público",
  visitante: "Visitante",
};

export const METODO_LABEL: Record<string, string> = {
  nuevo: "Nueva persona",
  email: "Mismo email",
  telefono: "Mismo móvil",
  telefono_distinto_email: "Mismo móvil, otro email (fusionada)",
  duplicado_exacto: "Fila duplicada",
  nuevo_solo_nombre: "Solo nombre (sin contacto)",
};

export const TIPO_LABEL: Record<string, string> = {
  solicitud_casting: "Se apuntó al casting",
  alta_equipo: "Se unió al equipo",
  compra_entradas: "Compró entradas",
  asistencia_ensayo: "Vino a un ensayo",
  asistencia_evento_abierto: "Vino a un evento abierto",
};
