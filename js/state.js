/* ============================================================
   RUMBO · Estado global + persistencia (localStorage)
   ============================================================ */

const STORE_KEY = "rumbo_state_v1";

const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const MESES_CORTO = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const DIAS_CORTO = ["D","L","M","M","J","V","S"];


/* Textos del "Primer Bocado" (¿cómo te comes un elefante? Un bocado a la vez).
   Los nombres internos de datos siguen siendo sapo / esSapo / cierre.sapo. */
/* El emoji 🍪 es la marca del primer bocado en el código: en pantalla se dibuja el bocado del logo (iconos.js) */
const BOCADO = { emoji: "🍪", titulo: "TU PRIMER BOCADO", accion: "Empieza por aquí", corto: "Primer bocado" };

/* Ámbitos de las tareas del día. Tareas antiguas sin ámbito = "per". */
const AMBITOS = {
  pro: { icon: "💼", label: "Profesionales", corto: "Pro" },
  per: { icon: "🏡", label: "Personales", corto: "Personal" },
};
function ambitoDe(t) { return t && t.ambito === "pro" ? "pro" : "per"; }

/* Colores de lomo para los libros de la biblioteca (paleta BiPlot + armónicos) */
const LECT_COLORS = ["#17C3B2", "#FF6B4A", "#0E2A47", "#6C63FF", "#F4A63B", "#2E9E7B", "#E5527A", "#3E8BD6"];
const LECT_COLORES_NOMBRES = ["Turquesa", "Coral", "Azul noche", "Violeta", "Ámbar", "Verde", "Frambuesa", "Azul"];

/* -------- Datos por defecto (precargados desde tu bullet journal) -------- */
function defaultState() {
  const YEAR = new Date().getFullYear();   // año base: el año en que empiezas a usar Rumbo (ver anios.js)
  const s = {
    profile: {
      name: "",
      birthDate: "",
      motto: "Construyendo mi mejor versión",
    },
    settings: {
      appName: "Rumbo", year: YEAR, theme: "auto", onboarded: false, introVersion: 0, metaLibros: 12,
      notif: { enabled: false, manana: "08:00", noche: "21:00", subs: [] },
      ritualSemanal: { dia: 0 },   // día del ritual semanal: 0 = domingo, 1 = lunes
      menu: { ocultos: [] },       // módulos de "Más" que la persona ocultó del menú
      tutorial: { vistos: {}, mision: "activa", auto: true, ts: 0 },   // recorridos vistos, misión Primeros pasos y ayuda automática
      gcal: { conectado: false, calendarios: null, servidor: false, ts: 0 },   // Google Calendar: si está conectado, qué calendarios ver y si el servidor mantiene la conexión (los eventos quedan en el equipo)
    },

    finanzas: {
      metaAnual: 0,
      metaMensual: 0,
      porque: "",
      gastos: [],
      // seguimiento mensual: ingreso, gasto, ahorro por mes (índice 0-11)
      meses: MESES.map(() => ({ ingreso: 0, gasto: 0, ahorro: 0, metaAhorro: 0 })),
    },

    // metas trimestrales (4) y mensuales (12)
    metas: {
      trimestres: [[], [], [], []],
      mensuales: [[], [], [], [], [], [], [], [], [], [], [], []],
    },

    // biblioteca de lecturas: lista libre de libros (no atada a meses)
    lecturas: [],

    // salud por mes
    salud: {
      pesoObjetivo: null,
      meses: MESES.map((_, i) => ({
        objetivo: "", diasEntren: 0, diasEntrenTotal: daysInMonth(YEAR, i),
        diasCocina: 0, diasCocinaTotal: daysInMonth(YEAR, i),
        notas: "", recetaNombre: "", recetaHecha: false, peso: null,
      })),
    },

    // hábitos: definición (frecuencia, creado, pausado?) + registro { "YYYY-M": { habitId: {día: true} } }
    habitos: {
      defs: [
        { id: uid(), nombre: "Deporte", icon: "🏋️", frecuencia: { tipo: "diario" }, creado: todayISO() },
        { id: uid(), nombre: "Lectura", icon: "📖", frecuencia: { tipo: "diario" }, creado: todayISO() },
        { id: uid(), nombre: "Estudio", icon: "✏️", frecuencia: { tipo: "diario" }, creado: todayISO() },
        { id: uid(), nombre: "Música", icon: "🎵", frecuencia: { tipo: "diario" }, creado: todayISO() },
        { id: uid(), nombre: "Alimento", icon: "🥗", frecuencia: { tipo: "diario" }, creado: todayISO() },
        { id: uid(), nombre: "Agua", icon: "💧", frecuencia: { tipo: "diario" }, creado: todayISO() },
        { id: uid(), nombre: "Meditar", icon: "🧘", frecuencia: { tipo: "diario" }, creado: todayISO() },
        { id: uid(), nombre: "Vitaminas", icon: "💊", frecuencia: { tipo: "diario" }, creado: todayISO() },
      ],
      log: {}, // ej: { "2026-9": { habitId: {5:true, 6:true} } }
      descansos: [],   // v116 · descanso de un hábito: [{ id: "d:<hid>:<iso>", hid, fecha, ts, quitado? }]
      vacaciones: [],  // v116 · [{ id, desde, hasta, habitos: null (todos) | [ids], ts, quitado? }]
      caidas: [],      // v117 · hábitos para dejar: [{ id: "c:<hid>:<iso>", hid, fecha, ts, quitado? }]
      cuentas: [],     // v117 · hábitos para reducir: [{ id: "n:<hid>:<iso>", hid, fecha, n, ts }]
      antojos: [],     // v117 · antojos superados: [{ id, hid, fecha, hora, gatillo, ts }]
    },

    // rueda de la vida: por mes, 8 áreas 0-10
    rueda: {
      areas: ["Salud y deporte","Familia y amor","Trabajo y finanzas","Ocio y amistad","Tiempo para mí","Emocional","Educativa y cultural","Espiritual y ética"],
      meses: MESES.map(() => [0,0,0,0,0,0,0,0]),
    },

    // aprendizajes profesionales + temas de interés
    aprendizajes: [],

    // notas: categorías con notas (formato antiguo; se conserva) y notas estilo post-it (Notas v70)
    notas: [],
    postits: [],

    // módulos de vida
    vida: { diario: [], ideas: [], relaciones: [], listas: [] },

    // calendario: eventos { "YYYY-MM-DD": [textos] }
    eventos: {},

    // modo enfoque (Tienda): sesiones [{ id, fecha, ts, min, real, completa, tareaId?, titulo }]
    enfoque: { sesiones: [] },

    // gamificación
    gamif: {
      puntos: 0,   // DERIVADO del ledger: monedas gastables
      xp: 0,       // DERIVADO del ledger: experiencia total (rango), no baja por gastar
      badges: [],  // ids de insignias ganadas
      owned: [],   // DERIVADO del ledger (compra:*) + perks: caché por compatibilidad
      perks: [],   // desbloqueos sin cobro (cuenta dueña); no generan movimientos
      ledger: [],  // libro de movimientos: [{ id, ts, delta, xp, motivo, anulado? }]
      usos: [],    // consumibles usados: [{ id, tipo, fecha, hid?, ts, anulado? }] (ver consumibles.js)
      equipped: { titulo: null, insignia: null, acento: null, confeti: false, ele: { tipo: null, ropa: {}, ts: 0 }, avatar: { id: null, propio: null, ts: 0 } },
    },

    // ritual matutino: días + 6 pilares del alto rendimiento
    ritual: {
      dias: {}, // "2026-09-20": { mision, pilar, sapo, sapoAmbito, energia, servir, proyectos:[], hecho:true }
      meses: {}, // ritual de mes: "2026-10": { apertura: {…, ts}, cierre: {…, ts} }
      trimestres: {}, // revisión trimestral: "2026-Q4": { apertura: {…, ts}, cierre: {…, ts} }
      semanas: {}, // ritual de semana, clave = lunes ISO: { plan: {…, ts}, apertura: {…, ts}, cierre: {…, ts} }
      pilares: { "Psicología": 0, "Fisiología": 0, "Productividad": 0, "Magnetismo": 0, "Presencia": 0, "Propósito": 0 },
    },

    // registro diario (bullet journal): tareas por fecha, con su historia (ver agenda.js)
    agenda: { dias: {}, recurrentes: [] },

    // álbum del mes (album.js): "2026-10": { estilo, portada, ts, fotos: [{ id, ruta, comentario, fecha, w, h, ts }], borradas: [id] }.
    // Aquí van los comentarios y dónde está cada foto; las fotos, en Storage (supabase/album.sql) y en este equipo.
    album: { meses: {} },
    // agua para todos (agua.js): meta (0 = automática, según tu peso), vaso (ml del botón «+ Vaso»; botella, la de «+ Botella», 500 si no está), inicio (la tarjeta en Inicio),
    // fab (el botón de agua abajo a la derecha), clima ({ on, ciudad, lat, lon }: la meta sube los días de calor),
    // ts (de los ajustes) y dias: { "YYYY-MM-DD": { r: [{ id, ml, ts }], b: [id borrados], p (+10 ⭐ dado), h (marcó el hábito), c (°C máxima) } };
    // pasados 14 días, un día queda solo con su total: { ml }
    agua: { meta: 0, vaso: 250, inicio: true, fab: true, clima: null, ts: 0, dias: {} },
    // tus alcancías (alcancias.js): lista: [{ id, nombre, meta, fecha, estilo, destino, creada, cerrada (ts al cerrarla), ts (de lo editado),
    // aportes: [{ id, monto, ts, fecha, o ("cierre:YYYY-MM" si vino del cierre de mes) }], b: [ids de aportes deshechos] }],
    // borradas: [ids], ocultar (solo porcentajes) y ts (de ocultar)
    alcancias: { lista: [], borradas: [], ocultar: false, ts: 0 },
    // tus deseos (deseos.js): lista: [{ id, nombre, precio, link, creado (YYYY-MM-DD), listo (saltó la espera), alc (su alcancía), capricho, orden,
    // soltado (YYYY-MM-DD), tengo: { pagado, fecha, gasto } | null, ts }], borrados: [ids], espera (7 días; 30 sobre $300.000) y ts (de espera)
    deseos: { lista: [], borrados: [], espera: true, ts: 0 },
    // tus deudas (deudas.js, v156): lista: [{ id, nombre, monto, cuota, interes, dia, aviso, creada, saldada, ts, movs: [{ id, tipo, monto, fecha, ts }], b }],
    // borradas: [ids], metodo ("nieve" | "avalancha" | ""), abonoMes, ocultar y ts (de lo general)
    deudas: { lista: [], borradas: [], metodo: "", abonoMes: 0, ocultar: false, ts: 0 },
    // Memoria de elefante (memoria.js, v157): dias { fecha: id del dato }, guardadas/quitadas { id: ts }, vf { id: respuesta },
    // reac { fecha: "no" | "ya" }, reportes { id: ts }, saltos { lunes: n } (v159), puestas { pieza: { t, i } } (v160,
    // el rompecabezas), prox { lunes: { t, ts } } (v161, «¿Seguimos?»: t "" es otro tema), off (temas apagados),
    // inicio (la tarjeta en Inicio), oculto (fecha en que la cerraste) y ts
    memoria: { dias: {}, guardadas: {}, quitadas: {}, vf: {}, reac: {}, reportes: {}, saltos: {}, puestas: {}, prox: {}, off: [], inicio: true, oculto: "", ts: 0 },
    // 🍪 tus tareas partidas en bocados (bocados.js, v162): lista: [{ id, txt, ambito, desde, creada, bocados: [{ id, txt,
    // tipo ("paso" | "pregunta"), resp, hecho (ts | 0), hts, ts, borrado? }], hecha, ts }], borradas: [ids] y ts
    partidas: { lista: [], borradas: [], ts: 0 },
    // tu jardín (jardin.js): macetas (los hábitos que elegiste formar, hasta 3), inicio (se ve en Inicio),
    // raices: { idHábito: "YYYY-MM-DD" } (el día que se celebró que echó raíces) y ts (de lo que elegiste). El estilo, en gamif.equipped.jardin
    jardin: { macetas: [], inicio: true, raices: {}, ts: 0 },
    biblio: { orden: "fecha", ts: 0 },   // 📚 la biblioteca (biblioteca.js): cómo se ordena la repisa

    // metas, finanzas, salud y rueda de los años distintos al año base (ver anios.js)
    anios: {},

    // planificador semanal ANTIGUO (solo para clientes viejos; las tareas viven en agenda)
    semana: {
      premio: "",
      weekOf: "",           // lunes ISO de la semana actual (para limpiar al cambiar de semana)
      dias: [[], [], [], [], [], [], []],
    },

    // recetario (Salud → Recetas): { id, nombre, icon, minutos, porciones, etiquetas, ingredientes, pasos, favorita, ts, borrada? }
    recetas: [],

    // entrenamiento: rutinas con ejercicios (bloques) y el registro de cada entrenamiento hecho
    entrenamiento: {
      objetivo: "",
      registro: [],
      dias: [
        { id: uid(), nombre: "Día 1 · Empuje (pecho, hombros, tríceps)", premiado: false, bloques: [
          { id: uid(), nombre: "Bloque A", series: "4x8", done: false },
          { id: uid(), nombre: "Bloque B", series: "3x10", done: false },
          { id: uid(), nombre: "Bloque C", series: "3x12", done: false },
        ] },
        { id: uid(), nombre: "Día 2 · Tirón (espalda, bíceps)", premiado: false, bloques: [
          { id: uid(), nombre: "Bloque A", series: "4x8", done: false },
          { id: uid(), nombre: "Bloque B", series: "3x10", done: false },
        ] },
        { id: uid(), nombre: "Día 3 · Piernas y core", premiado: false, bloques: [
          { id: uid(), nombre: "Bloque A", series: "4x10", done: false },
          { id: uid(), nombre: "Bloque B", series: "3x15", done: false },
        ] },
      ],
    },
  };
  return s;
}

/* Datos de ejemplo: rellena el año para poder revisar tendencias */
function seedRand(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
function seedDemo(s) {
  const year = s.settings.year;
  const today = new Date();
  const curM = today.getMonth();
  const curD = today.getDate();

  // Finanzas: ingreso/gasto ene→sep
  for (let m = 0; m <= 8; m++) {
    s.finanzas.meses[m].ingreso = 1250000 + Math.round(seedRand("ing" + m) * 260000);
    s.finanzas.meses[m].gasto = 880000 + Math.round(seedRand("gas" + m) * 210000);
  }

  // Salud: peso y días ene→sep
  const pesos = [85, 83.5, 83.4, 81.5, 81.0, 80.2, 79.6, 79.0, 78.5];
  for (let m = 0; m <= 8; m++) {
    s.salud.meses[m].peso = pesos[m];
    s.salud.meses[m].diasEntren = 12 + Math.round(seedRand("de" + m) * 10);
    s.salud.meses[m].diasCocina = 5 + Math.round(seedRand("dc" + m) * 9);
  }

  // Rueda de la vida: meses 0→7 mejorando (sep ya viene seteado)
  const rbase = [2, 4, 6, 4, 3, 3, 5, 4];
  for (let m = 0; m < 8; m++) {
    s.rueda.meses[m] = rbase.map((b, k) =>
      Math.max(1, Math.min(10, b + Math.round((m / 8) * 3) + (seedRand("r" + m + "-" + k) < 0.5 ? 0 : 1))));
  }

  // Hábitos: marcar días ene→hoy
  s.habitos.defs.forEach(h => {
    const rate = 0.6 + seedRand("rate" + h.id) * 0.3;
    for (let m = 0; m <= 8; m++) {
      const key = monthKey(year, m);
      s.habitos.log[key] = s.habitos.log[key] || {};
      s.habitos.log[key][h.id] = s.habitos.log[key][h.id] || {};
      const dmax = (m === curM) ? curD : daysInMonth(year, m);
      for (let d = 1; d <= dmax; d++) {
        if (seedRand(h.id + "-" + m + "-" + d) < rate) s.habitos.log[key][h.id][d] = true;
      }
    }
  });

  // Ritual: días cerrados recientes (para la racha)
  for (let off = 1; off <= 26; off++) {
    const dt = new Date(today); dt.setDate(today.getDate() - off);
    const iso = isoLocal(dt);
    if (off <= 8 || seedRand("cl" + iso) < 0.7) s.ritual.dias[iso] = { hecho: true, cerrado: true };
  }

  // Monedas de prueba para explorar la tienda completa
  ledgerRegistrar(s, "demo-monedas", 6000, 0, "Estrellas de prueba");

  return s;
}

/* Migración: rellena claves nuevas en estados guardados de versiones previas */
function migrate(s) {
  const d = defaultState();
  ["gamif", "ritual", "semana", "entrenamiento", "vida"].forEach(k => { if (!s[k]) s[k] = d[k]; });
  // v70 · Salud: recetario y registro de entrenamientos. Las "recetas del mes" de antes pasan al
  // recetario una sola vez (id fijo por año y mes: idempotente y sin duplicados entre equipos).
  // v70 · Notas estilo post-it: las notas por categoría pasan con su categoría como etiqueta y la
  // captura rápida como notas sueltas (las procesadas, archivadas). Ids fijos: idempotente; lo de antes no se borra.
  if (!s.album || typeof s.album !== "object" || !s.album.meses || typeof s.album.meses !== "object") s.album = { meses: {} };   // v107 · álbum del mes
  if (!s.agua || typeof s.agua !== "object" || !s.agua.dias || typeof s.agua.dias !== "object") s.agua = { meta: 0, vaso: 250, inicio: true, fab: true, clima: null, ts: 0, dias: {} };   // v111 · agua para todos
  if (s.agua.fab === undefined) s.agua.fab = true;   // v112 · el botón de agua y los días de calor
  if (s.agua.clima === undefined) s.agua.clima = null;
  if (!s.alcancias || typeof s.alcancias !== "object" || !Array.isArray(s.alcancias.lista)) s.alcancias = { lista: [], borradas: [], ocultar: false, ts: 0 };   // v113 · tus alcancías
  if (!Array.isArray(s.alcancias.borradas)) s.alcancias.borradas = [];
  if (!s.deseos || typeof s.deseos !== "object" || !Array.isArray(s.deseos.lista)) s.deseos = { lista: [], borrados: [], espera: true, ts: 0 };   // v114 · tus deseos
  if (!Array.isArray(s.deseos.borrados)) s.deseos.borrados = [];
  if (!s.deudas || typeof s.deudas !== "object" || !Array.isArray(s.deudas.lista)) s.deudas = { lista: [], borradas: [], metodo: "", abonoMes: 0, ocultar: false, ts: 0 };   // v156 · tus deudas
  if (!Array.isArray(s.deudas.borradas)) s.deudas.borradas = [];
  if (!s.memoria || typeof s.memoria !== "object") s.memoria = { dias: {}, guardadas: {}, quitadas: {}, vf: {}, reac: {}, reportes: {}, saltos: {}, puestas: {}, prox: {}, off: [], inicio: true, oculto: "", ts: 0 };   // v157 · Memoria de elefante
  ["dias", "guardadas", "quitadas", "vf", "reac", "reportes", "saltos", "puestas", "prox"].forEach(k => { if (!s.memoria[k] || typeof s.memoria[k] !== "object" || Array.isArray(s.memoria[k])) s.memoria[k] = {}; });
  if (!Array.isArray(s.memoria.off)) s.memoria.off = [];
  if (!s.partidas || typeof s.partidas !== "object" || !Array.isArray(s.partidas.lista)) s.partidas = { lista: [], borradas: [], ts: 0 };   // v162 · partir en bocados
  if (!Array.isArray(s.partidas.borradas)) s.partidas.borradas = [];
  if (!s.jardin || typeof s.jardin !== "object") s.jardin = { macetas: [], inicio: true, raices: {}, ts: 0 };   // v115 · tu jardín
  if (!Array.isArray(s.jardin.macetas)) s.jardin.macetas = [];
  if (!s.jardin.raices || typeof s.jardin.raices !== "object") s.jardin.raices = {};
  if (s.habitos && typeof s.habitos === "object") {   // v116 · días de descanso y vacaciones
    if (!Array.isArray(s.habitos.descansos)) s.habitos.descansos = [];
    if (!Array.isArray(s.habitos.vacaciones)) s.habitos.vacaciones = [];
    ["caidas", "cuentas", "antojos"].forEach(k => { if (!Array.isArray(s.habitos[k])) s.habitos[k] = []; });   // v117 · dejar y reducir
  }
  // Las listas de deseos de antes (Listas) pasan a Tus deseos: cada ítem, un deseo sin espera (id fijo: idempotente, y lo que
  // un equipo viejo agregue después también pasa); los conseguidos quedan en «Lo tienes». La lista queda marcada (migrada) y no se borra.
  ((s.vida && s.vida.listas) || []).forEach(l => {
    if (!l || l.tipo !== "deseos") return;
    const ya = new Set([...s.deseos.lista.map(d => d && d.id), ...s.deseos.borrados]);
    (l.items || []).forEach(it => { if (!it || !it.id || ya.has("ld-" + it.id)) return;
      s.deseos.lista.push({ id: "ld-" + it.id, nombre: String(it.txt || "Deseo").slice(0, 40), precio: Math.max(0, Math.round(+it.costo || 0)), link: "", creado: "", listo: true, alc: "", capricho: false, orden: 0, soltado: "",
        tengo: it.done ? { pagado: Math.max(0, Math.round(+it.costo || 0)), fecha: "", gasto: false } : null, ts: 1 }); });
    if (!l.migrada) l.migrada = 1;
  });
  if (!Array.isArray(s.postits)) s.postits = [];
  const yaNota = new Set(s.postits.map(n => n.id));
  const slugCat = t => String(t || "").trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, "-").slice(0, 30);
  const sumarNota = n => { if (!yaNota.has(n.id)) { s.postits.push(Object.assign({ titulo: "", texto: "", etiquetas: [], fijada: false, color: "", archivada: false, ts: 1 }, n)); yaNota.add(n.id); } };
  (Array.isArray(s.notas) ? s.notas : []).forEach(c => (c.items || []).forEach(n => sumarNota({ id: "nota-" + n.id, titulo: n.titulo || "", texto: n.texto || "", etiquetas: [slugCat(c.nombre)].filter(Boolean) })));
  ((s.vida && s.vida.ideas) || []).forEach(i => sumarNota({ id: "idea-" + i.id, texto: i.texto || "", archivada: !!i.hecha }));
  if (!Array.isArray(s.recetas)) s.recetas = [];
  if (!Array.isArray(s.entrenamiento.registro)) s.entrenamiento.registro = [];
  if (!Array.isArray(s.entrenamiento.dias)) s.entrenamiento.dias = [];
  const recetaDeMes = (meses, y) => (meses || []).forEach((mes, i) => {
    const nombre = mes && String(mes.recetaNombre || "").trim(), id = `rec-mes-${y}-${i + 1}`;
    if (nombre && !s.recetas.some(r => r.id === id)) s.recetas.push({ id, nombre, icon: "🍽️", etiquetas: [], ingredientes: "", pasos: "", favorita: !!mes.recetaHecha, ts: 1 });
  });
  if (s.salud) recetaDeMes(s.salud.meses, (s.settings && s.settings.year) || new Date().getFullYear());
  Object.keys(s.anios || {}).forEach(y => { if (s.anios[y] && s.anios[y].salud) recetaDeMes(s.anios[y].salud.meses, y); });
  if (s.ritual && !s.ritual.pilares) s.ritual.pilares = d.ritual.pilares;
  if (s.ritual && (!s.ritual.meses || typeof s.ritual.meses !== "object")) s.ritual.meses = {};
  if (s.ritual && (!s.ritual.trimestres || typeof s.ritual.trimestres !== "object")) s.ritual.trimestres = {};
  if (s.ritual && (!s.ritual.semanas || typeof s.ritual.semanas !== "object")) s.ritual.semanas = {};
  migrarAgenda(s);   // tareas → registro diario por fecha (idempotente)
  compactarAgenda(s); // historia de más de 90 días en formato corto (idempotente, no pierde nada)
  recurrentes(s);     // agenda.recurrentes por defecto
  generarRecurrentes(s); // tareas recurrentes de las próximas 2 semanas (id fijo: no duplica)
  if (!s.anios || typeof s.anios !== "object" || Array.isArray(s.anios)) s.anios = {};   // años distintos al base
  if (s.finanzas && Array.isArray(s.finanzas.meses)) s.finanzas.meses.forEach(fm => { if (fm && fm.metaAhorro == null) fm.metaAhorro = 0; });
  // Temas: los existentes conservan el suyo. Retirados: bosque → bosque-claro; el resto → ruta.
  // v78 (diseño Ruta): Navy era el predeterminado, así que quien está en Navy pasa a Ruta, salvo que lo
  // haya elegido en la Tienda desde este cambio (settings.temaElegido). Se mira en cada carga y no con una
  // marca de una vez: si un equipo con la versión anterior devuelve el tema a Navy, aquí vuelve a Ruta.
  // Los demás temas, elegidos o comprados, se respetan.
  // v80: el predeterminado es "auto" (Ruta de día, Ruta noche de noche). Quien está en Ruta o en Navy
  // sin haberlo elegido en la Tienda pasa a automático, con la misma regla de cada carga.
  // v91 (Norte): Navy y Claro, los temas de BiPlot, se retiran. Automático ahora es Norte de día y Norte noche
  // de noche. Quien eligió Navy pasa a Norte noche y quien está en Claro a Norte: el mismo modo que tenía.
  // También en cada carga, por si un equipo con la versión anterior los vuelve a poner.
  // v92: Grafito y Medianoche se retiran de la Tienda (se parecían a Ruta noche y a Norte noche, que son
  // gratis). Quien los usa pasa a ese gemelo gratis y se le devuelven las ⭐ (retirarTemas).
  if (s.settings) {
    const TEMAS = ["auto", "norte", "norte-noche", "ruta-auto", "ruta", "ruta-noche", "bosque-auto", "bosque-claro", "bosque-oscuro", "atardecer", "oceano", "cuaderno", "terminal", "sakura", "alto-contraste"];
    if (s.settings.theme === "bosque") s.settings.theme = "bosque-claro";
    if (["navy", "ruta"].includes(s.settings.theme) && s.settings.temaElegido !== s.settings.theme) s.settings.theme = "auto";
    const RETIRADOS = { navy: "norte-noche", claro: "norte", medianoche: "norte-noche", grafito: "ruta-noche" };
    if (RETIRADOS[s.settings.theme]) s.settings.theme = s.settings.temaElegido = RETIRADOS[s.settings.theme];
    if (!TEMAS.includes(s.settings.theme)) s.settings.theme = "auto";
  }
  if (s.gamif && !Array.isArray(s.gamif.usos)) s.gamif.usos = [];   // consumibles de la Tienda
  migrarElefante(s);       // v62: accesorios de emoji → ropa del elefante vectorial
  if (s.gamif && s.gamif.equipped && (!s.gamif.equipped.avatar || typeof s.gamif.equipped.avatar !== "object")) s.gamif.equipped.avatar = { id: null, propio: null, ts: 0 };   // v66: avatares
  retirarConsumibles(s);   // v61: protector, día libre, rescate y pase ya no se venden (se devuelve lo no usado)
  retirarFunciones(s);     // v73: el aviso de mediodía es gratis (se devuelve lo pagado)
  retirarTemas(s);         // v92: Grafito y Medianoche ya no se venden (se devuelve lo pagado)
  bosqueFamilia(s);        // v95: Bosque es una sola compra (900 ⭐): quien compró los dos recupera la diferencia
  focoRegalo(s);           // v140: el modo enfoque es gratis (el Foco); quien lo compró recibe el reloj de arena y la lluvia
  if (!s.enfoque || typeof s.enfoque !== "object" || Array.isArray(s.enfoque)) s.enfoque = {};
  if (!Array.isArray(s.enfoque.sesiones)) s.enfoque.sesiones = [];   // ⏱️ el Foco (foco.js)
  if (!s.enfoque.sigue || typeof s.enfoque.sigue !== "object" || Array.isArray(s.enfoque.sigue)) s.enfoque.sigue = {};
  if (!s.enfoque.pref || typeof s.enfoque.pref !== "object" || Array.isArray(s.enfoque.pref)) s.enfoque.pref = {};
  if (s.settings && s.settings.onboarded == null) s.settings.onboarded = true; // usuarios existentes ya pasaron
  // Versión de la introducción vista: los existentes quedan en 1 (verán "Novedades" una vez)
  if (s.settings && s.settings.introVersion == null) s.settings.introVersion = s.settings.onboarded ? 1 : 0;
  if (s.settings && s.settings.metaLibros == null) s.settings.metaLibros = 12;
  if (s.settings && !s.settings.notif) s.settings.notif = { enabled: false, manana: "08:00", noche: "21:00", subs: [] };
  if (s.settings && s.settings.notif && !Array.isArray(s.settings.notif.subs)) s.settings.notif.subs = [];
  if (s.settings && (!s.settings.ritualSemanal || typeof s.settings.ritualSemanal !== "object")) s.settings.ritualSemanal = { dia: 0 };
  if (s.settings && (!s.settings.menu || !Array.isArray(s.settings.menu.ocultos))) s.settings.menu = { ocultos: [] };
  // Tutorial: quienes ya usaban la app no ven la misión Primeros pasos (la activan en 🎓 Tutoriales)
  if (s.settings && (!s.settings.tutorial || typeof s.settings.tutorial !== "object")) s.settings.tutorial = { vistos: {}, mision: s.settings.onboarded ? "oculta" : "activa", auto: true, ts: 0 };
  if (s.settings && (!s.settings.tutorial.vistos || typeof s.settings.tutorial.vistos !== "object")) s.settings.tutorial.vistos = {};
  if (s.settings && (!s.settings.gcal || typeof s.settings.gcal !== "object")) s.settings.gcal = { conectado: false, calendarios: null, servidor: false, ts: 0 };
  if (s.settings && s.settings.gcal && typeof s.settings.gcal.servidor !== "boolean") s.settings.gcal.servidor = false;   // v69: conexión permanente
  const g = s.gamif;
  if (g.xp == null) g.xp = g.puntos || 0;
  if (!g.badges) g.badges = [];
  if (!g.owned) g.owned = [];
  if (!Array.isArray(g.perks)) g.perks = [];
  if (!g.equipped) g.equipped = { titulo: null, insignia: null, acento: null, confeti: false };
  // Tema retirado "bosque" → "bosque-claro" (en owned viejo y en el ledger)
  g.owned = g.owned.map(o => o === "tema-bosque" ? "tema-bosque-claro" : o);
  if (Array.isArray(g.ledger)) g.ledger.forEach(m => { if (m && m.id === "compra:tema-bosque") m.id = "compra:tema-bosque-claro"; });
  ensureLedger(s);    // monedas: libro de movimientos (idempotente)
  recalcGamif(s);

  // Hábitos con frecuencia: los existentes quedan "diario", creados el día de su primera marca (o hoy)
  if (s.habitos && Array.isArray(s.habitos.defs)) {
    s.habitos.log = s.habitos.log || {};
    s.habitos.defs.forEach(h => {
      if (!h) return;
      if (!h.frecuencia) h.frecuencia = { tipo: "diario" };
      if (!h.creado) h.creado = primeraMarcaHabito(s.habitos.log, h.id) || todayISO();
    });
  }

  // Biblioteca de lecturas: migrar del modelo viejo (12 meses, 1 libro/mes) a lista libre
  if (!Array.isArray(s.lecturas)) s.lecturas = [];
  const esModeloViejo = s.lecturas.length &&
    s.lecturas.some(l => l && l.estado === undefined && (l.iniciado !== undefined || l.finalizado !== undefined));
  if (esModeloViejo) {
    s.lecturas = s.lecturas
      .filter(l => l && (l.titulo || "").trim())
      .map((l, i) => ({
        id: uid(),
        titulo: l.titulo.trim(),
        autor: "",
        estado: l.finalizado ? "terminado" : (l.iniciado ? "leyendo" : "por-leer"),
        paginas: 0,
        pagina: 0,
        valoracion: 0,
        nota: "",
        color: LECT_COLORS[i % LECT_COLORS.length],
        inicio: l.inicio || "",
        fin: l.fin || "",
      }));
  }
  // 🍪 v162 · las tareas enlazadas a un bocado que se hicieron por otro camino (otro equipo, «La hice») marcan su bocado
  if (typeof reconciliarPartidas === "function" && s.agenda) { try { reconciliarPartidas(s); } catch (e) {} }

  return s;
}

/* ============================================================
   Monedas y XP: libro de movimientos (ledger) idempotente.
   Cada evento tiene un id determinista (p. ej. "ritual-cierre:2026-09-23"),
   así el mismo evento en dos dispositivos colapsa en un solo movimiento.
   puntos, xp y owned se DERIVAN siempre del ledger.
   ============================================================ */
const SALDO_INICIAL = "saldo-inicial";

/* Migración: crea el ledger desde el saldo viejo. Idempotente. */
function ensureLedger(s) {
  const g = s.gamif = s.gamif || {};
  if (Array.isArray(g.ledger)) return s;
  const perks = new Set(g.perks || []);
  g.ledger = [{ id: SALDO_INICIAL, ts: 0, delta: g.puntos > 0 ? g.puntos : 0, xp: g.xp > 0 ? g.xp : 0, motivo: "Saldo al migrar" }];
  // Insignias y compras existentes: ya pagadas/cobradas (delta 0, ts 0 → cualquier movimiento real gana)
  (g.badges || []).forEach(b => g.ledger.push({ id: "insignia:" + b, ts: 0, delta: 0, xp: 0, motivo: "Migración" }));
  (g.owned || []).forEach(o => { if (!perks.has(o)) g.ledger.push({ id: "compra:" + o, ts: 0, delta: 0, xp: 0, motivo: "Migración" }); });
  return s;
}

/* Recalcula los derivados (puntos, xp, owned) desde el ledger */
function recalcGamif(s) {
  const g = s.gamif; if (!g || !Array.isArray(g.ledger)) return s;
  let puntos = 0, xp = 0; const owned = new Set(g.perks || []);
  g.ledger.forEach(m => {
    if (!m || m.anulado) return;
    puntos += m.delta || 0;
    xp += Math.max(0, m.xp || 0);
    if (typeof m.id === "string" && m.id.startsWith("compra:")) owned.add(m.id.slice(7));
  });
  g.puntos = puntos; g.xp = xp; g.owned = Array.from(owned);
  return s;
}

/* Fusión de dos ledgers por id: gana el ts más reciente.
   Excepción: dos "saldo-inicial" distintos → se conserva el menor (conservador). */
function ledgerMerge(a, b) {
  const map = new Map();
  [...(b || []), ...(a || [])].forEach(m => {
    if (!m || m.id == null) return;
    const o = map.get(m.id);
    if (!o) { map.set(m.id, m); return; }
    if (m.id === SALDO_INICIAL) { if ((m.delta || 0) < (o.delta || 0)) map.set(m.id, m); return; }
    if ((m.ts || 0) > (o.ts || 0)) map.set(m.id, m);
  });
  return Array.from(map.values());
}

/* Elefante vectorial (v62): gamif.equipped.ele = { tipo, ropa, ts }. Los accesorios de antes
   (equipped.acc = ["acc-gorro", …]) pasan a su espacio. Idempotente: solo si aún no existe ele. */
const ELE_ACC_A_ROPA = { "acc-gorro": ["cabeza", "gorro"], "acc-lentes": ["ojos", "sol"], "acc-bufanda": ["cuello", "bufanda"], "acc-mochila": ["espalda", "mochila"] };
function migrarElefante(s) {
  const g = s && s.gamif; if (!g) return s;
  g.equipped = g.equipped || {};
  const eq = g.equipped;
  if (eq.ele && typeof eq.ele === "object") { if (!eq.ele.ropa || typeof eq.ele.ropa !== "object") eq.ele.ropa = {}; return s; }
  const ropa = {};
  (Array.isArray(eq.acc) ? eq.acc : []).forEach(id => { const m = ELE_ACC_A_ROPA[id]; if (m) ropa[m[0]] = m[1]; });
  eq.ele = { tipo: null, ropa, ts: 0 };
  return s;
}

/* Consumibles retirados de la Tienda (v61): proteger rachas y hábitos quitaba el foco.
   · Días libres reservados a futuro: se cancelan.
   · Compras sin usar: se anulan (vuelven las ⭐). Se eligen ordenadas por id, así todos
     los dispositivos anulan las mismas y la fusión no duplica ni pierde nada.
   · Lo ya usado queda como está (no cambia rachas ni cumplimiento pasados).
   Idempotente: una segunda pasada no encuentra nada que anular. */
const CONSUMIBLES_RETIRADOS = ["protector", "libre", "rescate", "pase"];
function retirarConsumibles(s, hoy) {
  const g = s && s.gamif;
  if (!g || !Array.isArray(g.ledger) || !Array.isArray(g.usos)) return s;
  hoy = hoy || todayISO();
  let cambio = false;
  g.usos.forEach(u => { if (u && u.tipo === "libre" && !u.anulado && u.fecha > hoy) { u.anulado = true; u.ts = (u.ts || 0) + 1; cambio = true; } });
  const cerrado = iso => !!(s.ritual && s.ritual.dias && s.ritual.dias[iso] && s.ritual.dias[iso].cerrado);
  CONSUMIBLES_RETIRADOS.forEach(tipo => {
    const compras = g.ledger.filter(m => m && !m.anulado && typeof m.id === "string" && m.id.startsWith("consumo:" + tipo + ":")).sort((a, b) => (a.id < b.id ? -1 : 1));
    if (!compras.length) return;
    const usados = g.usos.filter(u => u && u.tipo === tipo && !u.anulado && !(tipo === "protector" && cerrado(u.fecha))).length;
    compras.slice(usados).forEach(m => { m.anulado = true; m.ts = (m.ts || 0) + 1; m.motivo = (m.motivo || "Compra") + " · devuelta"; cambio = true; });
  });
  if (cambio) recalcGamif(s);
  return s;
}

/* Funciones que dejaron de venderse (v73): el aviso de mediodía pasó a ser gratis para todos,
   como el resto de los avisos opcionales. La compra se anula (vuelven las ⭐) y el aviso sigue
   igual. Idempotente: una segunda pasada no encuentra nada que anular. */
const FUNCIONES_RETIRADAS = ["mediodia"];
function retirarFunciones(s) { return devolverCompras(s, FUNCIONES_RETIRADAS.map(id => "compra:fun-" + id), "devuelta (ahora es gratis)"); }
/* Temas que dejaron de venderse (v92): Grafito y Medianoche. Su compra se anula (vuelven las ⭐). */
const TEMAS_RETIRADOS = ["grafito", "medianoche"];
function retirarTemas(s) { return devolverCompras(s, TEMAS_RETIRADOS.map(id => "compra:tema-" + id), "devuelta (el tema se retiró)"); }
/* v95: Bosque Claro (550) y Bosque Oscuro (650) pasan a ser una sola familia de 900 ⭐. Quien tenía uno ya tiene
   la familia; quien compró los dos recibe los 300 ⭐ de diferencia, una sola vez (id fijo en el ledger). */
function bosqueFamilia(s) {
  const g = s && s.gamif;
  if (!g || !Array.isArray(g.ledger) || typeof ledgerRegistrar !== "function") return s;
  const vigente = id => g.ledger.some(m => m && !m.anulado && m.id === id);
  if (vigente("compra:tema-bosque-claro") && vigente("compra:tema-bosque-oscuro") && !g.ledger.some(m => m && m.id === "devolucion:bosque")) {
    ledgerRegistrar(s, "devolucion:bosque", 300, 0, "Bosque, ahora una sola compra: te devolvemos la diferencia");
    recalcGamif(s);
  }
  return s;
}
/* v140: el modo enfoque (600 ⭐) pasó a ser el Foco, gratis. Quien lo había comprado no pierde nada: recibe el
   reloj de arena y la lluvia del Foco (compras de 0 ⭐ con un motivo, una sola vez; ids fijos en el ledger). */
function focoRegalo(s) {
  const g = s && s.gamif;
  if (!g || !Array.isArray(g.ledger) || typeof ledgerRegistrar !== "function") return s;
  if (!g.ledger.some(m => m && !m.anulado && m.id === "compra:fun-enfoque")) return s;
  ["foco-arena", "foco-lluvia"].forEach(id => { if (!g.ledger.some(m => m && m.id === "compra:" + id)) ledgerRegistrar(s, "compra:" + id, 0, 0, "Regalo: ya tenías el modo enfoque"); });
  return s;
}
/* Anula las compras vigentes con esos ids. Idempotente: una segunda pasada no encuentra nada que anular. */
function devolverCompras(s, ids, nota) {
  const g = s && s.gamif;
  if (!g || !Array.isArray(g.ledger)) return s;
  let cambio = false;
  g.ledger.forEach(m => {
    if (!m || m.anulado || !ids.includes(m.id)) return;
    m.anulado = true; m.ts = (m.ts || 0) + 1; m.motivo = (m.motivo || "Compra") + " · " + nota; cambio = true;
  });
  if (cambio) recalcGamif(s);
  return s;
}

/* ============================================================
   Avisos al celular: qué recibe cada persona (🔔 Notificaciones)
   settings.notif.avisos guarda solo lo que la persona eligió ({ semana: false, habitos: true, … });
   lo que no eligió vale como en el nivel "Recomendado" (lo de siempre). El aviso de mediodía,
   antes de la Tienda, sigue encendido para quien ya tenía su hora.
   El servidor usa la misma regla (notifier/reglas.mjs): si cambias una, cambia la otra.
   ============================================================ */
const AVISOS_TIPOS = ["manana", "noche", "insistencia", "pendientes", "mediodia", "semana", "mes", "trimestre", "habitos", "cumpleanos", "contactos", "amigos", "elefante"];
const AVISOS_NIVELES = {
  esencial: ["manana", "noche"],
  recomendado: ["manana", "noche", "semana", "mes", "trimestre", "amigos", "elefante"],
  todo: AVISOS_TIPOS,
};
const AVISOS_HORAS = { manana: "08:00", noche: "21:00", mediodia: "13:00", habitos: "20:00", agua: "16:00" };
function avisosActivos(n) {
  n = n || {};
  const elegidos = n.avisos && typeof n.avisos === "object" ? n.avisos : {};
  const base = new Set(AVISOS_NIVELES.recomendado);
  if (n.mediodia) base.add("mediodia");
  const out = {};
  AVISOS_TIPOS.forEach(k => { out[k] = typeof elegidos[k] === "boolean" ? elegidos[k] : base.has(k); });
  return out;
}
/* El nivel que coincide exactamente con lo encendido, o "personalizado" */
function nivelAvisos(n) {
  const a = avisosActivos(n);
  return Object.keys(AVISOS_NIVELES).find(nv => AVISOS_TIPOS.every(k => a[k] === AVISOS_NIVELES[nv].includes(k))) || "personalizado";
}

/* Fusión de usos de consumibles: por id, gana el ts más reciente */
function usosMerge(a, b) {
  const map = new Map();
  [...(b || []), ...(a || [])].forEach(u => {
    if (!u || u.id == null) return;
    const o = map.get(u.id);
    if (!o || (u.ts || 0) > (o.ts || 0)) map.set(u.id, u);
  });
  return Array.from(map.values());
}

/* Registra un movimiento. Si ya existe vigente, no hace nada (devuelve false).
   Si existía anulado (acción reversible), lo reactiva con un ts nuevo y su delta original. */
function ledgerRegistrar(s, id, delta, xp, motivo, now) {
  ensureLedger(s);
  const L = s.gamif.ledger;
  const ex = L.find(m => m.id === id);
  if (ex && !ex.anulado) return false;
  const ts = now || Date.now();
  if (ex) { ex.anulado = false; ex.ts = Math.max(ts, (ex.ts || 0) + 1); }
  else { const m = { id, ts, delta: delta || 0, xp: Math.max(0, xp || 0) }; if (motivo) m.motivo = motivo; L.push(m); }
  recalcGamif(s);
  return true;
}

/* Anula un movimiento reversible (desmarcar). No se borra: queda anulado con ts nuevo.
   Si no existía (marca anterior al ledger), deja un registro anulado de 0 para que
   volver a marcar no pague de nuevo. */
function ledgerAnular(s, id, now) {
  ensureLedger(s);
  const L = s.gamif.ledger;
  const ts = now || Date.now();
  const ex = L.find(m => m.id === id);
  if (!ex) L.push({ id, ts, delta: 0, xp: 0, anulado: true });
  else if (!ex.anulado) { ex.anulado = true; ex.ts = Math.max(ts, (ex.ts || 0) + 1); }
  else return false;
  recalcGamif(s);
  return true;
}

/* Movimiento vigente? */
function ledgerVigente(s, id) {
  const m = ((s.gamif && s.gamif.ledger) || []).find(x => x.id === id);
  return !!(m && !m.anulado);
}

/* Compra: valida contra el saldo derivado y no cobra dos veces */
function ledgerComprar(s, itemId, costo, now) {
  recalcGamif(s);
  const id = "compra:" + itemId;
  if (ledgerVigente(s, id) || (s.gamif.owned || []).includes(itemId)) return { ok: false, yaTenia: true };
  if ((s.gamif.puntos || 0) < costo) return { ok: false, falta: costo - (s.gamif.puntos || 0) };
  ledgerRegistrar(s, id, -costo, 0, "Compra", now);
  return { ok: true };
}

/* Las marcas de hábitos hechas con ledger siguen el estado de su movimiento
   (así desmarcar en un dispositivo se propaga al otro). */
function syncHabitLogFromLedger(s) {
  if (!s.habitos || !s.gamif || !Array.isArray(s.gamif.ledger)) return s;
  s.habitos.log = s.habitos.log || {};
  s.gamif.ledger.forEach(m => {
    if (!m || typeof m.id !== "string" || !m.id.startsWith("habito:")) return;
    const p = m.id.split(":"); if (p.length !== 3) return;
    const [y, mo, d] = p[2].split("-").map(Number); if (!y || !mo || !d) return;
    const key = `${y}-${mo}`;
    if (m.anulado) { if (s.habitos.log[key] && s.habitos.log[key][p[1]]) delete s.habitos.log[key][p[1]][d]; }
    else {
      s.habitos.log[key] = s.habitos.log[key] || {};
      s.habitos.log[key][p[1]] = s.habitos.log[key][p[1]] || {};
      s.habitos.log[key][p[1]][d] = true;
    }
  });
  return s;
}

/* Primer día marcado de un hábito en el log { "YYYY-M": { hid: { d: true } } } → ISO o null */
function primeraMarcaHabito(log, hid) {
  let best = null;
  Object.keys(log || {}).forEach(k => {
    const [y, m] = k.split("-").map(Number); const days = (log[k] || {})[hid];
    if (!y || !m || !days) return;
    Object.keys(days).forEach(d => {
      if (!days[d]) return;
      const iso = `${y}-${String(m).padStart(2, "0")}-${String(+d).padStart(2, "0")}`;
      if (!best || iso < best) best = iso;
    });
  });
  return best;
}

/* -------- Helpers de persistencia -------- */
let STATE = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) { STATE = migrate(JSON.parse(raw)); saveState(); return; }
  } catch (e) { console.warn("No se pudo leer el estado", e); }
  STATE = defaultState();
  saveState();
}
function saveState() {
  if (typeof CURRENT_USER === "undefined" || !CURRENT_USER) return;
  try {
    localStorage.setItem("rumbo_state_" + CURRENT_USER.id, JSON.stringify(STATE));
    localStorage.setItem("rumbo_pending_" + CURRENT_USER.id, "1");   // hay cambios sin subir
  } catch (e) {}
  if (typeof scheduleCloudSave === "function") scheduleCloudSave();
  if (typeof amigosPublicar === "function") amigosPublicar();   // 🤝 lo que ven tus amigos, si cambió
  if (typeof invitaRevisar === "function") invitaRevisar();     // 🎁 llegaste invitado y cerraste tu primer día (invita.js)
}

/* Registra ids de tareas del planificador borradas, para que la fusión con otro
   dispositivo no las reviva. Se vacía al cambiar de semana. */
function semMarcarBorradas(ids) {
  if (!ids || !ids.length) return;
  const b = STATE.semana.borradas || (STATE.semana.borradas = []);
  ids.forEach(id => { if (id != null && !b.includes(id)) b.push(id); });
}

/* -------- Utilidades -------- */
function uid() { return Math.random().toString(36).slice(2, 10); }

function fmtCLP(n) {
  if (n == null || isNaN(n)) return "$0";
  return "$" + Math.round(n).toLocaleString("es-CL");
}
function parseNum(v) { const n = parseInt(String(v).replace(/[^\d-]/g, ""), 10); return isNaN(n) ? 0 : n; }
/* Número con decimales (peso): acepta "72,4" o "72.4"; vacío = null */
function parseDecimal(v) { const t = String(v ?? "").trim().replace(",", "."); if (!t) return null; const n = parseFloat(t); return isNaN(n) ? null : n; }

/* Fecha local YYYY-MM-DD (NO usar toISOString: eso da UTC y descuadra el día en Chile) */
function isoLocal(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function todayISO() { return isoLocal(new Date()); }

/* Lunes (ISO) de la semana actual */
function currentMondayISO() {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7;
  const monday = new Date(now); monday.setDate(now.getDate() - dow);
  return isoLocal(monday);
}
/* Si cambió la semana, limpia el planificador. Devuelve true si limpió. */
function ensureCurrentWeek() {
  if (typeof STATE === "undefined" || !STATE || !STATE.semana) return false;
  const wk = currentMondayISO();
  if (STATE.semana.weekOf !== wk) {
    STATE.semana.dias = [[], [], [], [], [], [], []];
    STATE.semana.borradas = [];
    STATE.semana.weekOf = wk;
    return true;
  }
  return false;
}

function fechaLarga(d = new Date()) {
  return d.toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" });
}

function edadTexto(birthISO) {
  if (!birthISO) return "";
  const b = new Date(birthISO + "T00:00:00");
  const now = new Date();
  let y = now.getFullYear() - b.getFullYear();
  let m = now.getMonth() - b.getMonth();
  let d = now.getDate() - b.getDate();
  if (d < 0) { m--; const prev = new Date(now.getFullYear(), now.getMonth(), 0).getDate(); d += prev; }
  if (m < 0) { y--; m += 12; }
  return `${y} años, ${m} meses y ${d} días`;
}

function monthKey(year, monthIdx) { return `${year}-${monthIdx + 1}`; }
function daysInMonth(year, monthIdx) { return new Date(year, monthIdx + 1, 0).getDate(); }
