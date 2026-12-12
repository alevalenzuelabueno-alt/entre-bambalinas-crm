"""Genera datos inventados para el CRM de Entre Bambalinas (Mamma Mia, curso 2025-26).
Todo es ficticio. Emails en dominios reservados (example.com/.org/.net)."""
import csv, random, unicodedata, os
from datetime import date, datetime, timedelta
from collections import Counter, defaultdict

random.seed(2026)
OUT = "data"
os.makedirs(OUT, exist_ok=True)

F = ["Lucía","María","Paula","Martina","Sofía","Daniela","Carla","Alba","Julia","Noa","Valeria","Irene","Claudia","Elena",
     "Sara","Laura","Andrea","Marta","Inés","Adriana","Nerea","Aitana","Candela","Olivia","Carmen","Rocío","Blanca","Ainhoa",
     "Lola","Celia","Ángela","Raquel","Beatriz","Jimena","Lara","Mar","Teresa","Cristina","Pilar","Rosa"]
M = ["Hugo","Martín","Lucas","Mateo","Leo","Daniel","Alejandro","Pablo","Manuel","Álvaro","Adrián","David","Mario","Diego",
     "Javier","Marcos","Izan","Bruno","Gonzalo","Iker","Sergio","Rubén","Jorge","Íñigo","Rodrigo","Nicolás","Óscar","Andrés",
     "Carlos","Raúl","Víctor","Fernando","Miguel","Antonio","José","Luis","Héctor","Joel","Samuel","Tomás"]
S = ["García","Fernández","González","Rodríguez","López","Martínez","Sánchez","Pérez","Gómez","Martín","Jiménez","Ruiz",
     "Hernández","Díaz","Moreno","Muñoz","Álvarez","Romero","Alonso","Gutiérrez","Navarro","Torres","Domínguez","Vázquez",
     "Ramos","Gil","Ramírez","Serrano","Blanco","Molina","Morales","Suárez","Ortega","Delgado","Castro","Ortiz","Rubio",
     "Marín","Sanz","Núñez","Iglesias","Medina","Garrido","Cortés","Castillo","Santos","Lozano","Guerrero","Cano","Prieto",
     "Méndez","Cruz","Calvo","Gallego","Herrera","Márquez","León","Peña","Flores","Cabrera","Campos","Vega","Fuentes",
     "Carrasco","Diez","Caballero","Reyes","Nieto","Aguilar","Pascual","Santana","Herrero","Montero","Lorenzo","Hidalgo",
     "Giménez","Ibáñez","Ferrer","Durán","Vidal"]
CITIES = ["Madrid"]*14 + ["Alcobendas","Pozuelo de Alarcón","Getafe","Leganés","Alcalá de Henares","Móstoles","Las Rozas",
          "Majadahonda","Fuenlabrada","Torrejón de Ardoz","Boadilla del Monte","Tres Cantos","San Sebastián de los Reyes"]
DOMAINS = ["example.com","example.org","example.net"]

def strip_acc(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")

used_names, used_phones, used_emails = set(), set(), set()
people = []  # master truth

def new_phone():
    while True:
        p = random.choice("67") + "".join(random.choice("0123456789") for _ in range(8))
        if p not in used_phones:
            used_phones.add(p); return p

def new_email(first, l1):
    f, l = strip_acc(first).lower().replace(" ", ""), strip_acc(l1).lower().replace(" ", "")
    for _ in range(50):
        pat = random.choice([f"{f}.{l}", f"{f}{l}", f"{f}_{l}", f"{f}.{l}{random.randint(1,99)}",
                             f"{f[0]}{l}{random.randint(1,999)}", f"{f}{random.randint(80,9)}" if False else f"{f}{l[:3]}{random.randint(1,99)}"])
        e = f"{pat}@{random.choice(DOMAINS)}"
        if e not in used_emails:
            used_emails.add(e); return e
    raise RuntimeError

def new_person(kind, age_range=(18, 25), sex=None, last1=None, homonym_of=None):
    sex = sex or random.choice("FM")
    while True:
        first = random.choice(F if sex == "F" else M)
        l1 = last1 or random.choice(S); l2 = random.choice(S)
        key = strip_acc(f"{first} {l1} {l2}").lower()
        if homonym_of or key not in used_names:
            break
    if homonym_of:
        first, l1, l2 = homonym_of["first"], homonym_of["l1"], homonym_of["l2"]
    used_names.add(strip_acc(f"{first} {l1} {l2}").lower())
    age = random.randint(*age_range)
    birth = date(2025 - age, random.randint(1, 12), random.randint(1, 28))
    p = dict(pid=f"P{len(people)+1:04d}", kind=kind, first=first, l1=l1, l2=l2, birth=birth,
             city=random.choice(CITIES), phone=new_phone(), email=new_email(first, l1), notes=[])
    people.append(p)
    return p

def age_at(p, d=date(2025, 9, 15)):
    b = p["birth"]; return d.year - b.year - ((d.month, d.day) < (b.month, b.day))

# ---------- formatting variants (the "defects") ----------
def fmt_phone(ph, style=None):
    style = style or random.choices(["plain","spaced","spaced2","+34","0034","dash"], [40,25,10,12,5,8])[0]
    if style == "plain": return ph
    if style == "spaced": return f"{ph[:3]} {ph[3:6]} {ph[6:]}"
    if style == "spaced2": return f"{ph[:3]} {ph[3:5]} {ph[5:7]} {ph[7:]}"
    if style == "+34": return f"+34 {ph[:3]} {ph[3:6]} {ph[6:]}"
    if style == "0034": return f"0034{ph}"
    return f"{ph[:3]}-{ph[3:6]}-{ph[6:]}"

def fmt_name(p, style=None):
    full = f"{p['first']} {p['l1']} {p['l2']}"
    style = style or random.choices(["ok","one_surname","upper","lower","noacc","double_space"], [45,25,8,8,10,4])[0]
    if style == "ok": return full
    if style == "one_surname": return f"{p['first']} {p['l1']}"
    if style == "upper": return full.upper()
    if style == "lower": return strip_acc(full).lower()
    if style == "noacc": return strip_acc(full)
    return full.replace(" ", "  ", 1)

def fmt_email(e, style=None):
    style = style or random.choices(["ok","upper","cap","trail"], [70,8,12,10])[0]
    if style == "ok": return e
    if style == "upper": return e.upper()
    if style == "cap": return e[0].upper() + e[1:]
    return e + " "

stats = Counter()

# ================== PERSONAS ==================
# Candidatos al casting: 210 personas únicas
cands = []
for i in range(210):
    minor = i < 30
    p = new_person("candidato", (16, 17) if minor else (18, 25))
    cands.append(p)
random.shuffle(cands)
selected = cands[:30]
noshow = cands[30:70]
notsel = cands[70:]
# asegurar 5 menores seleccionados
minors = [c for c in cands if age_at(c) < 18]
sel_minors = [c for c in selected if age_at(c) < 18]
while len(sel_minors) < 5:
    m = next(c for c in minors if c not in selected)
    out = next(c for c in selected if age_at(c) >= 18)
    selected[selected.index(out)] = m
    for grp in (noshow, notsel):
        if m in grp: grp[grp.index(m)] = out
    sel_minors = [c for c in selected if age_at(c) < 18]
for c in selected: c["kind"] = "participante"

# Equipo (9)
CARGOS = ["Coordinación general","Dirección artística","Dirección musical","Coreografía","Ayudante de dirección",
          "Producción y relación con PRODIS","Comunicación y difusión","Captación de fondos","Accesibilidad e inclusión"]
team = [new_person("equipo", (22, 45)) for _ in range(9)]

# Padres/madres que comparten email con un hijo menor candidato (4 casos)
minor_cands = [c for c in cands if age_at(c) < 18]
shared_parents = []
for kid in random.sample(minor_cands, 4):
    parent = new_person("publico", (42, 55), last1=kid["l1"])
    used_emails.discard(parent["email"])
    parent["email_real"] = parent["email"]
    parent["email"] = kid["email"]  # la familia usa un único email
    parent["shares_email_with"] = kid["pid"]; kid["shares_email_with"] = parent["pid"]
    shared_parents.append(parent)

# Público general (compradores sin otra relación)
public = [new_person("publico", (18, 70)) for _ in range(190)]
# Visitantes de eventos abiertos que no compran
visitors_only = [new_person("visitante", (16, 40)) for _ in range(45)]
# Homónimos: 3 personas del público con el mismo nombre completo que un visitante (distintas personas)
homonyms = []
for v in random.sample(visitors_only, 3):
    h = new_person("publico", (30, 60), homonym_of=v)
    homonyms.append((v, h))
    public.append(h)

# ================== FUENTE 1: CASTING ==================
AREAS = ["Interpretación","Canto","Baile","Dirección y ayudantía","Producción","Vestuario y caracterización",
         "Escenografía","Iluminación y sonido","Comunicación","Guion y adaptación","Música (banda)"]
AREA_W = [34,14,14,4,6,6,5,4,5,4,4]
CANALES = ["Instagram","TikTok","Fundación / asociación","Universidad","FP","Amigo/a","Evento o charla"]
CANAL_W = [28,18,15,14,8,12,5]
ROLES = ([("Interpretación","Actor/actriz principal")]*7 + [("Interpretación","Ensemble")]*4 + [("Canto","Coro")]*3 +
         [("Baile","Cuerpo de baile")]*4 + [("Dirección y ayudantía","Ayudante de dirección")] +
         [("Dirección y ayudantía","Equipo de casting")] + [("Producción","Producción")]*2 + [("Producción","Regiduría")] +
         [("Vestuario y caracterización","Vestuario")]*2 + [("Vestuario y caracterización","Caracterización")] +
         [("Escenografía","Escenografía y atrezzo")]*1 + [("Iluminación y sonido","Técnico/a luces y sonido")]*1 +
         [("Comunicación","Redes y making-of")] + [("Guion y adaptación","Adaptación de letras")])
assert len(ROLES) == 30, len(ROLES)
random.shuffle(ROLES)

casting_rows = []
truth = []  # (source, row_id, pid)
def ts_casting():
    d = datetime(2025, 9, 15) + timedelta(days=random.randint(0, 27), minutes=random.randint(8*60, 23*60))
    return d
for c in cands:
    c["casting_ts"] = ts_casting()
    c["consent_com"] = random.random() < 0.72
    c["consent_img"] = random.random() < 0.86
    c["canal"] = random.choices(CANALES, CANAL_W)[0]
    c["area_interes"] = random.choices(AREAS, AREA_W)[0]
for i, c in enumerate(selected):
    c["area_asig"], c["rol"] = ROLES[i]
    c["consent_img"] = True if random.random() < 0.9 else False
# menores sin autorización del tutor: 6 en total, 1 de ellos seleccionado
minors_all = [c for c in cands if age_at(c) < 18]
no_auth = random.sample([m for m in minors_all if m not in selected], 5) + [random.choice(sel_minors)]
for m in minors_all:
    m["tutor_auth"] = not any(m is x for x in no_auth)

def casting_row(c, rid, email=None, name_style=None, ts=None):
    status = "Seleccionado/a" if c in selected else ("No se presentó" if c in noshow else "No seleccionado/a")
    minor = age_at(c) < 18
    return {
        "solicitud_id": rid,
        "marca_temporal": (ts or c["casting_ts"]).strftime("%d/%m/%Y %H:%M:%S"),
        "nombre_completo": fmt_name(c, name_style),
        "email": fmt_email(email or c["email"], "ok" if random.random() < 0.85 else None),
        "movil": fmt_phone(c["phone"]),
        "fecha_nacimiento": c["birth"].strftime("%d/%m/%Y"),
        "ciudad": c["city"] if random.random() > 0.05 else c["city"].upper(),
        "area_interes": c["area_interes"],
        "como_nos_conociste": c["canal"],
        "acepta_comunicaciones": "Sí" if c["consent_com"] else "No",
        "acepta_derechos_imagen": "Sí" if c["consent_img"] else "No",
        "autorizacion_tutor": ("Sí" if c["tutor_auth"] else "No") if minor else "",
        "resultado_casting": status,
        "area_asignada": c.get("area_asig", ""),
        "rol_asignado": c.get("rol", ""),
    }

order = sorted(cands, key=lambda c: c["casting_ts"])
# 10 personas mandan el formulario dos veces con otro email (mismo móvil)
double = random.sample([c for c in cands if c not in selected and "shares_email_with" not in c], 10)
extra = []
for c in double:
    alt = new_email(c["first"], c["l1"] if random.random() < .5 else c["l2"])
    c["alt_email"] = alt
    extra.append((c, c["casting_ts"] + timedelta(days=random.randint(1, 6), hours=random.randint(1, 9)), alt))
events = [(c["casting_ts"], c, None) for c in cands] + [(ts, c, alt) for c, ts, alt in extra]
events.sort(key=lambda x: x[0])
for n, (ts, c, alt) in enumerate(events, 1):
    rid = f"CAST-{n:04d}"
    row = casting_row(c, rid, email=alt, ts=ts)
    casting_rows.append(row); truth.append(("casting", rid, c["pid"]))
    if alt is None: c["sol_id"] = rid
stats["casting_reenvios_con_otro_email"] = len(extra)

# ================== FUENTE 2: EQUIPO ==================
equipo_rows = []
for i, t in enumerate(team):
    t["cargo"] = CARGOS[i]
    rid = f"EQ-{i+1:02d}"
    equipo_rows.append({"equipo_id": rid, "nombre": f"{t['first']} {t['l1']} {t['l2']}", "cargo": t["cargo"],
                        "email": t["email"], "telefono": fmt_phone(t["phone"], "spaced"),
                        "fecha_incorporacion": "01/09/2025", "acepta_comunicaciones": "Sí"})
    truth.append(("equipo", rid, t["pid"]))

# ================== SESIONES ==================
sessions = [("2025-10-25","Encuentro inicial"),("2025-10-26","Encuentro inicial"),
            ("2025-11-15","Ensayo mensual"),("2025-12-13","Ensayo mensual"),("2026-01-17","Ensayo mensual"),
            ("2026-01-31","Taller abierto"),("2026-02-14","Ensayo mensual"),("2026-02-28","Ensayo abierto"),
            ("2026-03-07","Ensayo intensivo"),("2026-03-08","Ensayo intensivo"),("2026-03-14","Ensayo intensivo"),
            ("2026-03-15","Ensayo intensivo"),("2026-03-21","Ensayo intensivo"),("2026-03-22","Ensayo intensivo"),
            ("2026-03-28","Ensayo intensivo"),("2026-03-29","Ensayo intensivo"),("2026-04-04","Ensayo técnico"),
            ("2026-04-05","Ensayo técnico"),("2026-04-11","Ensayo técnico"),("2026-04-12","Ensayo técnico"),
            ("2026-04-18","Ensayo intensivo"),("2026-04-19","Ensayo intensivo"),("2026-04-25","Ensayo abierto"),
            ("2026-05-02","Ensayo intensivo"),("2026-05-03","Ensayo intensivo"),("2026-05-09","Ensayo general"),
            ("2026-05-16","Ensayo general")]
OPEN = {"Taller abierto","Ensayo abierto"}

# Bajas: 4 participantes (1 en enero, 3 en marzo)
drop = random.sample([c for c in selected if c["rol"] not in ("Actor/actriz principal",)], 4)
drop_dates = ["2026-01-17","2026-03-14","2026-03-21","2026-03-21"]
for c, d in zip(drop, drop_dates): c["baja"] = d
# Fiabilidad por persona
for c in selected: c["rel"] = random.choice([0.97,0.93,0.9,0.85,0.75])
# 3 participantes "en riesgo": faltan mucho en abril
risk = random.sample([c for c in selected if "baja" not in c], 3)
for c in risk: c["risk"] = True

# Visitantes de eventos abiertos
cand_visitors = random.sample(notsel + noshow, 12)            # candidatos que vuelven como visitantes
pub_visitors = random.sample(public, 32)                       # público que también va a eventos abiertos
open_pool = visitors_only + cand_visitors + pub_visitors + [h for _, h in homonyms if h not in pub_visitors]
for v in open_pool:
    v["quiere_info"] = random.random() < 0.6

att_rows = []
def att(date_s, tipo_ses, p, tipo, name_style=None, phone=True):
    att_rows.append({"_pid": p["pid"], "fecha": date_s, "sesion": tipo_ses, "nombre": fmt_name(p, name_style),
                     "movil": fmt_phone(p["phone"]) if phone else "", "tipo": tipo,
                     "quiere_recibir_info": ("Sí" if p.get("quiere_info") else "No") if tipo == "visitante" else ""})

for d, ts in sessions:
    for c in selected:
        if "baja" in c and d >= c["baja"]: continue
        pr = c["rel"]
        if c.get("risk") and d >= "2026-04-01": pr = 0.35
        if random.random() < pr: att(d, ts, c, "participante")
    for t in team:
        if random.random() < 0.9: att(d, ts, t, "equipo")
    if ts in OPEN:
        n = {"Taller abierto": 28, "Ensayo abierto": 42}[ts]
        for v in random.sample(open_pool, n): att(d, ts, v, "visitante")
# los homónimos del público van seguro a algún evento abierto (su "gemelo" visitante también)
for v, h in homonyms:
    att("2026-04-25", "Ensayo abierto", h, "visitante", name_style="ok")
    att("2026-02-28", "Ensayo abierto", v, "visitante", name_style="ok")

# Defectos en asistencia
random.shuffle(att_rows); att_rows.sort(key=lambda r: r["fecha"])
vis_idx = [i for i, r in enumerate(att_rows) if r["tipo"] == "visitante"]
for i in random.sample(vis_idx, 8):            # móvil ilegible / vacío
    att_rows[i]["movil"] = ""; att_rows[i]["_defect"] = "movil_vacio"
stats["asistencia_movil_vacio"] = 8
cand = [i for i, r in enumerate(att_rows) if r["movil"] and "_defect" not in r]
for i in random.sample(cand, 5):                # móvil escrito en el campo nombre
    att_rows[i]["nombre"] = att_rows[i]["movil"]; att_rows[i]["movil"] = ""; att_rows[i]["_defect"] = "movil_en_nombre"
stats["asistencia_movil_en_campo_nombre"] = 5
cand = [i for i, r in enumerate(att_rows) if r["movil"] and "_defect" not in r]
for i in random.sample(cand, 6):                # un dígito mal copiado
    m = att_rows[i]["movil"]; digs = [k for k, ch in enumerate(m) if ch.isdigit()]
    k = digs[-2]; m = m[:k] + str((int(m[k]) + 1) % 10) + m[k+1:]
    att_rows[i]["movil"] = m; att_rows[i]["_defect"] = "movil_digito_mal"
stats["asistencia_movil_con_digito_mal_copiado"] = 6
dups = random.sample(range(len(att_rows)), 12)   # duplicados exactos (firmó dos veces)
for i in dups: att_rows.append(dict(att_rows[i], _defect="duplicado_exacto"))
stats["asistencia_duplicados_exactos"] = 12
att_rows.sort(key=lambda r: r["fecha"])
asis_out = []
for n, r in enumerate(att_rows, 1):
    rid = f"ASI-{n:05d}"
    truth.append(("asistencia", rid, r["_pid"]))
    asis_out.append({"registro_id": rid, **{k: v for k, v in r.items() if not k.startswith("_")}})
# los duplicados exactos deben compartir registro_id? No: en una hoja de firmas cada línea es una fila;
# el "duplicado exacto" es la misma persona, misma sesión, mismos datos.

# ================== FUENTE 3: ENTRADAS ==================
FUNCIONES = [("Estreno · sáb 23/05/2026 19:00", date(2026,5,23)), ("Función 2 · dom 24/05/2026 12:00", date(2026,5,24)),
             ("Función 3 · sáb 30/05/2026 19:00", date(2026,5,30))]
buyers = []
buyers += [(c, "participante") for c in random.sample(selected, 18)]
buyers += [(c, "candidato") for c in random.sample(notsel, 25)]
buyers += [(c, "candidato") for c in random.sample(noshow, 5)]
buyers += [(p, "familia") for p in shared_parents]
buyers += [(t, "equipo") for t in random.sample(team, 5)]
buyers += [(p, "publico") for p in public]

orders = []
def order_for(p, kind, func=None, email_override=None):
    func = func or random.choices(FUNCIONES, [45, 30, 25])[0]
    lead = random.choices([random.randint(0, 3), random.randint(4, 14), random.randint(15, 45)], [35, 40, 25])[0]
    d = func[1] - timedelta(days=lead)
    if d < date(2026, 4, 10): d = date(2026, 4, 10) + timedelta(days=random.randint(0, 5))
    n_gen = random.choices([1,2,3,4,5,6,8], [22,35,15,14,6,5,3])[0] if kind in ("familia","participante","publico") else random.choice([1,1,2,2,3])
    n_red = random.choice([0,0,0,1,2]) if n_gen >= 2 else 0
    n_gen = max(n_gen - n_red, 0)
    email = email_override or p["email"]
    ref = ""
    if kind in ("familia", "publico") and random.random() < 0.35:
        ref = "REF-" + random.choice(selected)["sol_id"][-4:]
    if kind == "participante" and random.random() < 0.8:
        ref = "REF-" + p["sol_id"][-4:]
    if ref and random.random() < 0.15: ref = ref.lower().replace("-", "")
    give_phone = random.random() < 0.35
    newsletter = random.random() < (0.55 if kind in ("familia","participante","candidato") else 0.38)
    orders.append(dict(_pid=p["pid"], fecha=datetime(d.year, d.month, d.day, random.randint(8, 23), random.randint(0, 59)),
                       nombre=fmt_name(p, random.choice(["ok","ok","one_surname","noacc","upper"])),
                       email=fmt_email(email), tel=fmt_phone(p["phone"]) if give_phone else "", func=func[0],
                       n_gen=n_gen, n_red=n_red, ref=ref, news="Sí" if newsletter else "No", kind=kind))

for p, kind in buyers:
    order_for(p, kind)
# 22 compran para una segunda función
for p, kind in random.sample(buyers, 22):
    order_for(p, kind)
# el público que fue a eventos abiertos da el móvil más a menudo (permite casar con asistencia)
for o in orders:
    pp = next(x for x in people if x["pid"] == o["_pid"])
    if pp in pub_visitors and not o["tel"] and random.random() < 0.3:
        o["tel"] = fmt_phone(pp["phone"])
# 3 de los candidatos que reenviaron el casting compran con el segundo email
for c in random.sample(double, 3):
    order_for(c, "candidato", email_override=c["alt_email"])
    orders[-1]["_defect"] = "email_segundo"
# typos de dominio en 6 pedidos
typo_idx = random.sample([i for i, o in enumerate(orders) if "_defect" not in o and o["kind"] in ("candidato","participante","publico")], 6)
for i in typo_idx:
    e = orders[i]["email"].strip()
    orders[i]["email"] = e.replace("example.", random.choice(["exmaple.","examlpe.","example,"]))
    orders[i]["_defect"] = "email_con_errata"
stats["entradas_email_con_errata_en_dominio"] = 6
# pedidos sin email (venta en taquilla): 9
taq = random.sample([i for i in range(len(orders)) if "_defect" not in orders[i]], 9)
for i in taq:
    orders[i]["email"] = ""; orders[i]["_defect"] = "taquilla_sin_email"
stats["entradas_vendidas_en_taquilla_sin_email"] = 9

orders.sort(key=lambda o: o["fecha"])
tick_out = []
PRICE_G, PRICE_R = 12, 8
for n, o in enumerate(orders, 1):
    rid = f"PED-{10000+n}"
    canal = "Taquilla" if o.get("_defect") == "taquilla_sin_email" else random.choices(["Web","Web","Web","Móvil"])[0]
    row = {"pedido_id": rid, "fecha_compra": o["fecha"].strftime("%Y-%m-%d %H:%M"),
           "nombre_comprador": o["nombre"] if canal != "Taquilla" or random.random() < .6 else "",
           "email_comprador": o["email"], "telefono_opcional": o["tel"], "funcion": o["func"],
           "entradas_general": o["n_gen"], "entradas_reducida": o["n_red"],
           "importe_total_eur": o["n_gen"] * PRICE_G + o["n_red"] * PRICE_R,
           "codigo_promocional": o["ref"], "canal_venta": canal, "acepta_newsletter": o["news"] if canal != "Taquilla" else "No"}
    tick_out.append(row); truth.append(("entradas", rid, o["_pid"]))
# duplicados exactos de exportación: 5
for r in random.sample(tick_out, 5):
    tick_out.append(dict(r)); truth.append(("entradas", r["pedido_id"], next(t[2] for t in truth if t[0]=="entradas" and t[1]==r["pedido_id"])))
tick_out.sort(key=lambda r: r["fecha_compra"])
stats["entradas_filas_duplicadas_exactas"] = 5

# ================== ESPACIOS ==================
espacios = [
 ("ESP-01","Sala Bambú Estudios","Sala de ensayo con piano","Ana Belén Ortiz Prado","reservas@bambu-estudios.example.com","611 204 377",14,"hora"),
 ("ESP-02","Centro Cultural Municipal La Alameda","Sala polivalente","Jorge Lafuente Ríos","cultura.alameda@example.org","699 418 520",0,"cesión"),
 ("ESP-03","Auditorio Rialto Norte","Auditorio (estreno)","Marisa Cuenca Vidal","programacion@rialtonorte.example.net","677 902 114",650,"día"),
 ("ESP-04","Escuela de Danza Compás","Sala de baile","Iván Robles Mena","hola@compasdanza.example.com","644 773 019",18,"hora"),
 ("ESP-05","Taller Escénico Tramoya Sur","Almacén y taller de escenografía","Pilar Gascón Ruiz","pilar@tramoyasur.example.org","622 590 846",95,"mes"),
]
esp_rows = [dict(zip(["espacio_id","empresa","tipo_espacio","contacto_nombre","contacto_email","contacto_telefono","tarifa_eur","unidad_tarifa"], e)) for e in espacios]
res_rows = []; rn = 0
for d, ts in sessions:
    rn += 1
    if ts in ("Taller abierto","Ensayo abierto"): esp, h = "ESP-02", 5
    elif ts in ("Ensayo técnico","Ensayo general"): esp, h = "ESP-03", 1
    elif ts == "Encuentro inicial": esp, h = "ESP-02", 8
    else: esp, h = random.choice(["ESP-01","ESP-01","ESP-04"]), 6 if ts == "Ensayo mensual" else 4
    tarifa = {e[0]: e[6] for e in espacios}[esp]
    unidad = "día" if esp == "ESP-03" else ("cesión" if esp == "ESP-02" else "hora")
    res_rows.append({"reserva_id": f"RES-{rn:03d}", "espacio_id": esp, "fecha": d, "uso": ts,
                     "cantidad": h, "unidad": unidad, "coste_eur": tarifa * h})
for f in FUNCIONES:
    rn += 1
    res_rows.append({"reserva_id": f"RES-{rn:03d}", "espacio_id": "ESP-03", "fecha": f[1].isoformat(), "uso": "Función",
                     "cantidad": 1, "unidad": "día", "coste_eur": 650})
for m in ["2025-12","2026-01","2026-02","2026-03","2026-04","2026-05"]:
    rn += 1
    res_rows.append({"reserva_id": f"RES-{rn:03d}", "espacio_id": "ESP-05", "fecha": f"{m}-01", "uso": "Almacén escenografía",
                     "cantidad": 1, "unidad": "mes", "coste_eur": 95})

# ================== ESCRIBIR ==================
def write(name, rows, fields=None):
    fields = fields or list(rows[0].keys())
    with open(f"{OUT}/{name}", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=fields); w.writeheader(); w.writerows(rows)

write("casting_formulario.csv", casting_rows)
write("asistencia_ensayos.csv", asis_out)
write("venta_entradas.csv", tick_out)
write("equipo.csv", equipo_rows)
write("espacios.csv", esp_rows)
write("reservas_espacios.csv", res_rows)

os.makedirs("data/verdad", exist_ok=True)
with open("data/verdad/verdad_fila_persona.csv", "w", newline="", encoding="utf-8") as fh:
    w = csv.writer(fh); w.writerow(["fuente","fila_id","persona_real"]); w.writerows(truth)
with open("data/verdad/personas_reales.csv", "w", newline="", encoding="utf-8") as fh:
    w = csv.writer(fh); w.writerow(["persona_real","tipo","nombre","email","movil","fecha_nacimiento","ciudad"])
    for p in people:
        w.writerow([p["pid"], p["kind"], f"{p['first']} {p['l1']} {p['l2']}", p.get("email_real", p["email"]), p["phone"], p["birth"].isoformat(), p["city"]])

# ================== ESTADÍSTICAS ==================
src_by_pid = defaultdict(set)
for s, r, pid in truth: src_by_pid[pid].add(s)
appearing = {pid for pid in src_by_pid}
stats["personas_reales_en_los_datos"] = len(appearing)
for k in (1, 2, 3):
    stats[f"personas_en_{k}_fuente(s)"] = sum(1 for v in src_by_pid.values() if len(v) == k)
stats["personas_en_4_fuentes"] = sum(1 for v in src_by_pid.values() if len(v) == 4)
stats["filas_casting"] = len(casting_rows); stats["filas_asistencia"] = len(asis_out)
stats["filas_entradas"] = len(tick_out); stats["filas_equipo"] = len(equipo_rows)
stats["total_filas_fuente"] = len(truth)
stats["familias_que_comparten_email_padre_e_hijo_menor"] = len(shared_parents)
stats["homonimos_mismo_nombre_distinta_persona"] = len(homonyms)
stats["participantes"] = 30; stats["participantes_menores"] = len(sel_minors)
stats["menores_candidatos"] = len(minors_all); stats["menores_sin_autorizacion_tutor"] = len(no_auth)
stats["menores_seleccionados_sin_autorizacion"] = len([m for m in no_auth if m in selected])
stats["bajas_participantes"] = len(drop)
seen=set(); uniq=[]
for r in tick_out:
    if r["pedido_id"] in seen: continue
    seen.add(r["pedido_id"]); uniq.append(r)
stats["pedidos_reales"] = len(uniq)
stats["entradas_vendidas_total_sin_duplicados"] = sum(r["entradas_general"] + r["entradas_reducida"] for r in uniq)
stats["recaudacion_total_eur_sin_duplicados"] = sum(r["importe_total_eur"] for r in uniq)
for f, _ in FUNCIONES:
    stats[f"entradas_{f.split(' ·')[0]}"] = sum(r["entradas_general"]+r["entradas_reducida"] for r in uniq if r["funcion"]==f)
for k, v in stats.items(): print(f"{k}: {v}")
print("bajas:", [(c["pid"], c["rol"], c["baja"]) for c in drop])
print("riesgo:", [c["pid"] for c in risk])
print("homonimos:", [(v["pid"], h["pid"]) for v, h in homonyms])
print("familias:", [(p["pid"], p["shares_email_with"]) for p in shared_parents])
