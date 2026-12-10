/* ============================================================
   RUMBO · 🐘 Memoria de elefante (v157, más viva en la v159, con rompecabezas y Videojuegos en la v160; en la v161,
   el tema al azar con «¿Seguimos?» y compartir como imagen)
   Tu elefante te cuenta un dato curioso cada día. Al abrir tu día aparece en Inicio y la sección guarda todo.
   - Los datos (assets/memoria/datos.json, se carga cuando hace falta) están escritos de antemano y revisados,
     con su fuente y un emoji: 390 (26 por tema en 15 temas) y 120 «¿Verdadero o falso?» (8 por tema).
     No se generan en el momento.
   - Qué toca cada día (memoriaElegir): de lunes a viernes, la serie de la semana (memoriaSemanaTema; el lunes, antes
     de partir, se puede pedir otro: memoria.saltos); martes y jueves, un «¿Verdadero o falso?» del mismo tema mientras
     queden; el fin de semana, una mezcla con más de lo que usas (Finanzas → plata, Lecturas → palabras,
     Salud → cuerpo, Hábitos → mente). Un dato no se repite en el año; los temas se apagan.
   - Tito te lo cuenta (v159): primero avisa «tiene un dato del espacio para ti» y lo abres con «Cuéntame» (recién ahí
     queda anotado y cuenta para «Curioso»). Reaccionas «¡No lo sabía!» o «Ya lo sabía» (memoria.reac, por día) y se
     cuentan las cosas nuevas del año. Tito salta.
   - La semana en 5 pasos (memoriaSerie): cinco casillas de lunes a viernes con el emoji de cada dato; un día que no
     abriste se puede ver después (hasta el domingo). Con las cinco, «¡Serie completa!».
   - Tu álbum (v160): el cuadro de cada tema, que se arma con las piezas del rompecabezas (rompecabezas.js); al tocar un
     tema, el cuadro grande, las piezas por poner y sus datos. Cada dato se abre en una hoja con «¿Algo no cuadra?»
     (memoria.reportes). Tus temas y el dato en Inicio, en una hoja aparte.
   - Videojuegos (v160), el tema 15: entra a la rotación después de la semana del 7 de diciembre de 2026 (MEMORIA_ANCLA),
     sin cambiar el tema de esa semana; llega la semana siguiente.
   - El tema de la semana al azar (v161, desde el lunes 21 de diciembre de 2026, MEMORIA_AZAR; antes, la rotación de
     siempre: memoriaSemanaVieja): un tema prendido, distinto al de la semana anterior, al azar pero con más peso para
     lo que te gusta (memoriaInteres: tus secciones y lo que guardas) y para los temas con más por contar; los que
     quedan con menos de 5 datos sin ver salen del sorteo. Es el mismo en todos tus equipos (memHash del lunes) y no
     cambia una vez que viste el primer dato de la semana.
   - «¿Seguimos?» (v161): el viernes, con la serie completa, y hasta el domingo, Tito pregunta si la próxima semana
     sigue el mismo tema («Te faltan N piezas para tu cuadro»). «Sí, seguimos» o «Otro tema» queda en memoria.prox;
     si no eliges, sale uno al azar.
   - Compartir (v161, memoria-compartir.js): un dato se comparte como imagen (la postal con tu cuadro a medio armar y
     la pieza del dato en amarillo) y un «¿Verdadero o falso?», como Reto en dos imágenes; si el teléfono no comparte
     archivos, se descarga, y si falla, el texto de siempre.
   - Sin estrellas por leer (la curiosidad no se paga): medallas «Curioso» (bronce, plata y oro por días con dato)
     y «Memoria de elefante» (30 guardados).
   Datos: STATE.memoria = { dias: { fecha: id }, guardadas: { id: ts }, quitadas: { id: ts }, vf: { id: respuesta },
     reac: { fecha: "no" | "ya" }, reportes: { id: ts }, saltos: { lunes: n }, puestas: { pieza: { t, i } } (el
     rompecabezas), prox: { lunes: { t, ts } } («¿Seguimos?»), off: [temas], inicio (la tarjeta en Inicio), oculto (fecha en que la cerraste), ts }.
     Fusión: memoriaMerge (store.js).
   Pruebas: tests/memoria.test.mjs, tests/rompecabezas.test.mjs, tests/memoria-compartir.test.mjs y tests/e2e/memoria.cjs.
   ============================================================ */
const MEMORIA_TEMAS = [
  { id: "elefantes", n: "Elefantes", d: "de elefantes", c: "#7C91AB" },
  { id: "animales", n: "Animales", d: "de animales", c: "#2F9E74" },
  { id: "espacio", n: "El espacio", d: "del espacio", c: "#3949C9" },
  { id: "planeta", n: "Planeta y naturaleza", d: "del planeta", c: "#2C8FC0" },
  { id: "historia", n: "Historia", d: "de historia", c: "#B5651D" },
  { id: "ia", n: "Inteligencia artificial", d: "de inteligencia artificial", c: "#8E5BD6" },
  { id: "tecnologia", n: "Tecnología e inventos", d: "de tecnología", c: "#546E7A" },
  { id: "cuerpo", n: "Cuerpo y salud", d: "de tu cuerpo", c: "#E8606B", sec: "salud" },
  { id: "mente", n: "Mente y hábitos", d: "de tu mente", c: "#D9922B", sec: "habitos" },
  { id: "plata", n: "Plata", d: "de plata", c: "#B07A12", sec: "finanzas" },
  { id: "palabras", n: "Palabras y aprender", d: "de palabras", c: "#5B6BD6", sec: "lecturas" },
  { id: "chile", n: "Chile", d: "de Chile", c: "#B23A48" },
  { id: "arte", n: "Arte y cultura", d: "de arte", c: "#D9603B" },
  { id: "comida", n: "Comida", d: "de comida", c: "#6DA34D" },
  { id: "videojuegos", n: "Videojuegos", d: "de videojuegos", c: "#C2408E" },
];
/* Los temas nuevos entran a la rotación después de la semana ancla, sin cambiar el tema de esa semana */
const MEMORIA_ANCLA = "2026-12-07", MEMORIA_NUEVOS = ["videojuegos"];
const MEMORIA_MEDALLA = 30;   // guardados para la medalla «Memoria de elefante»
const MEMORIA_DIAS = ["lun", "mar", "mié", "jue", "vie"];
let MEMORIA_LIB = null, MEMORIA_CARGANDO = null;

/* -------- La biblioteca -------- */
function memoriaUsar(lib) { MEMORIA_LIB = lib && Array.isArray(lib.datos) ? lib : null; return MEMORIA_LIB; }
function memoriaCargar() {
  if (MEMORIA_LIB) return Promise.resolve(MEMORIA_LIB);
  if (MEMORIA_CARGANDO || typeof fetch !== "function") return MEMORIA_CARGANDO || Promise.resolve(null);
  MEMORIA_CARGANDO = fetch("assets/memoria/datos.json?v=3").then(r => r.ok ? r.json() : null).then(j => memoriaUsar(j)).catch(() => null)
    .then(lib => { MEMORIA_CARGANDO = null; if (lib && typeof CURRENT !== "undefined" && (CURRENT === "inicio" || CURRENT === "memoria") && typeof rerender === "function") rerender(); return lib; });
  return MEMORIA_CARGANDO;
}
function memoriaItem(id, lib) { lib = lib || MEMORIA_LIB; if (!lib) return null; return lib.datos.find(d => d.id === id) || (lib.vf || []).find(v => v.id === id) || null; }
function memoriaTema(id) { return MEMORIA_TEMAS.find(t => t.id === id) || MEMORIA_TEMAS[0]; }
function memoriaTextoCorto(x) { if (!x) return ""; if (x.a == null) return x.t; const r = memoriaDatos().vf[x.id]; return r === true || r === false ? `«${x.a}» ${x.v ? "Verdadero" : "Falso"}.` : `¿Verdadero o falso? ${x.a}`; }
function memoriaEmoji(x) { return !x ? "" : x.a != null ? "❓" : (x.e || "💡"); }   // al pintarlo va con escapeHtml (así no pasa a ícono)

/* -------- Los datos de la persona -------- */
const MEMORIA_MAPAS = ["dias", "guardadas", "quitadas", "vf", "reac", "reportes", "saltos", "puestas", "prox"];
function memoriaVacia() { return { dias: {}, guardadas: {}, quitadas: {}, vf: {}, reac: {}, reportes: {}, saltos: {}, puestas: {}, prox: {}, off: [], inicio: true, oculto: "", ts: 0 }; }
function memoriaDatos(S) {
  S = S || (typeof STATE !== "undefined" ? STATE : null);
  if (!S) return memoriaVacia();
  if (!S.memoria || typeof S.memoria !== "object") S.memoria = memoriaVacia();
  MEMORIA_MAPAS.forEach(k => { if (!S.memoria[k] || typeof S.memoria[k] !== "object" || Array.isArray(S.memoria[k])) S.memoria[k] = {}; });
  if (!Array.isArray(S.memoria.off)) S.memoria.off = [];
  return S.memoria;
}
function memoriaGuardada(id, S) { const M = memoriaDatos(S); return (+M.guardadas[id] || 0) > (+M.quitadas[id] || 0); }
function memoriaGuardadas(S) { const M = memoriaDatos(S); return Object.keys(M.guardadas).filter(id => memoriaGuardada(id, S)).sort((a, b) => M.guardadas[b] - M.guardadas[a]); }
function memoriaDias(S) { return Object.keys(memoriaDatos(S).dias).length; }
function memoriaGuardar(id, si, S) { const M = memoriaDatos(S), t = Date.now(); if (si) M.guardadas[id] = Math.max(t, (+M.quitadas[id] || 0) + 1); else M.quitadas[id] = Math.max(t, (+M.guardadas[id] || 0) + 1); M.ts = t; }
/* Los temas que ves (si apagas todos, se ven todos) */
function memoriaTemasOn(S) { const off = new Set(memoriaDatos(S).off); const on = MEMORIA_TEMAS.filter(t => !off.has(t.id)).map(t => t.id); return on.length ? on : MEMORIA_TEMAS.map(t => t.id); }
/* Las reacciones del año: «¡No lo sabía!» (cosas nuevas) y «Ya lo sabía» */
function memoriaReacciones(S, iso, r) { const y = String(iso || todayISO()).slice(0, 4); return Object.entries(memoriaDatos(S).reac).filter(([f, v]) => v === r && f.slice(0, 4) === y).length; }

/* -------- Qué toca hoy -------- */
const memDow = iso => (new Date(iso + "T12:00:00").getDay() + 6) % 7;   // 0 = lunes
const memLunes = iso => typeof agLunes === "function" ? agLunes(iso) : iso;
const memSumar = (iso, n) => typeof agSumar === "function" ? agSumar(iso, n) : iso;
function memoriaEsVF(iso) { const d = memDow(iso); return d === 1 || d === 3; }   // martes y jueves
/* El tema de la semana hasta el 14 de diciembre de 2026: rotaba por los temas que ves, una semana cada uno (con «Otro
   tema», el siguiente). Hasta la semana ancla, entre los temas de siempre; después, los nuevos entraban justo tras el
   tema de la semana ancla (si los apagas, la rotación queda igual que antes) */
const memSemanaN = lunes => Math.floor(Date.UTC(+lunes.slice(0, 4), +lunes.slice(5, 7) - 1, +lunes.slice(8, 10)) / 6048e5);
const memMod = (n, m) => ((n % m) + m) % m;
function memoriaSemanaVieja(S, lunes) {
  const on = memoriaTemasOn(S), salto = +memoriaDatos(S).saltos[lunes] || 0, w = memSemanaN(lunes);
  const viejos = on.filter(t => !MEMORIA_NUEVOS.includes(t)), L0 = viejos.length;
  if (!L0) return on[memMod(w + salto, on.length)];
  if (lunes <= MEMORIA_ANCLA) return viejos[memMod(w + salto, L0)];
  const w0 = memSemanaN(MEMORIA_ANCLA), base = memMod(w0, L0);
  const ciclo = viejos.slice(0, base + 1).concat(on.filter(t => MEMORIA_NUEVOS.includes(t)), viejos.slice(base + 1));
  return ciclo[memMod(base + (w - w0) + salto, ciclo.length)];
}
/* v161 · Desde el lunes 21 de diciembre de 2026 (MEMORIA_AZAR), el tema de la semana sale al azar según tus intereses:
   - si el viernes le dijiste a Tito «Sí, seguimos», el mismo tema (memoria.prox = { lunes: { t, ts } }; t "" es «Otro tema»);
   - si no, uno al azar entre los temas que ves, sin repetir el de la semana anterior y sin los que ya casi no tienen
     datos nuevos. Pesan más los de tus secciones, los de los datos que guardaste y los que tienen más por descubrir;
   - «Prefiero otro tema» (memoria.saltos) saca otro al azar, sin repetir los ya descartados;
   - apenas ves el primer dato de la semana, el tema queda fijo (aunque cambien tus intereses a mitad de semana).
   Todo se calcula con lo que había antes de ese lunes, así el tema no cambia durante la semana. */
const MEMORIA_AZAR = "2026-12-21";
const memTs = iso => new Date(iso + "T00:00:00").getTime();
function memoriaTemaDe(id, lib) { lib = lib || MEMORIA_LIB; return id && lib ? (typeof pzTemaDe === "function" ? pzTemaDe(id, lib) : ((memoriaItem(id, lib) || {}).tema || "")) : ""; }
/* El tema que de verdad tuvo una semana: el del primer día de lunes a viernes que viste */
function memoriaTemaVisto(S, lunes, on, lib) {
  const M = memoriaDatos(S);
  for (let k = 0; k < 5; k++) { const t = memoriaTemaDe(M.dias[memSumar(lunes, k)], lib); if (t && (!on || on.includes(t))) return t; }
  return "";
}
/* Lo que eligió la persona para una semana: el tema, "" («Otro tema») o null (no contestó) */
function memoriaProx(S, lunes) { const v = memoriaDatos(S).prox[lunes]; return v && typeof v === "object" && typeof v.t === "string" ? v.t : null; }
/* Lo que queda por descubrir de cada tema antes de un lunes (lo visto en el año anterior no cuenta) */
function memoriaQuedan(S, lunes, lib) {
  lib = lib || MEMORIA_LIB; if (!lib) return null;
  const M = memoriaDatos(S), desde = memSumar(lunes, -364), visto = new Set(Object.entries(M.dias).filter(([f]) => f < lunes && f >= desde).map(([, id]) => id)), q = {};
  MEMORIA_TEMAS.forEach(t => { q[t.id] = { datos: 0, vf: 0 }; });
  lib.datos.forEach(x => { if (q[x.tema] && !visto.has(x.id)) q[x.tema].datos++; });
  (lib.vf || []).forEach(x => { if (q[x.tema] && !visto.has(x.id)) q[x.tema].vf++; });
  return q;
}
/* Cuánto te interesa un tema: triple si es de tus secciones, y uno más por cada dato suyo que guardaste antes de ese lunes (hasta 3) */
function memoriaInteres(t, S, lunes, lib) {
  const M = memoriaDatos(S), hasta = memTs(lunes);
  const g = Object.keys(M.guardadas).filter(id => memoriaGuardada(id, S) && +M.guardadas[id] < hasta && memoriaTemaDe(id, lib) === t).length;
  return memoriaPeso(t, S) + Math.min(3, g);
}
const MEMORIA_MIN = 5;   // datos nuevos que necesita un tema para tener semana
function memoriaAzarTema(S, lunes, fuera, n, lib) {
  const on = memoriaTemasOn(S), q = memoriaQuedan(S, lunes, lib);
  let pool = on.filter(t => !fuera.includes(t) && (!q || q[t].datos >= MEMORIA_MIN));
  if (!pool.length) pool = on.filter(t => !fuera.includes(t));
  if (!pool.length) pool = on;
  const pesos = pool.map(t => memoriaInteres(t, S, lunes, lib) * (q ? Math.max(1, q[t].datos + q[t].vf) : 1)), total = pesos.reduce((a, b) => a + b, 0);
  let r = memHash("tema·" + lunes + "·" + n) % total;
  for (let i = 0; i < pool.length; i++) { r -= pesos[i]; if (r < 0) return pool[i]; }
  return pool[0];
}
function memoriaSemanaTema(S, iso, lib) {
  const lunes = memLunes(iso);
  if (lunes < MEMORIA_AZAR) return memoriaSemanaVieja(S, lunes);
  lib = lib || MEMORIA_LIB;
  const on = memoriaTemasOn(S), visto = memoriaTemaVisto(S, lunes, on, lib); if (visto) return visto;
  const ant = memSumar(lunes, -7), previo = memoriaTemaVisto(S, ant, null, lib) || (ant < MEMORIA_AZAR ? memoriaSemanaVieja(S, ant) : memoriaProx(S, ant) || "");
  const salto = +memoriaDatos(S).saltos[lunes] || 0, pedido = memoriaProx(S, lunes), fuera = previo ? [previo] : [];
  let t = pedido && on.includes(pedido) ? pedido : memoriaAzarTema(S, lunes, fuera, 0, lib);
  for (let j = 1; j <= salto; j++) { fuera.push(t); t = memoriaAzarTema(S, lunes, fuera, j, lib); }
  return t;
}
/* El viernes (y el fin de semana): «¿Seguimos con este tema la próxima semana?», con cuántas piezas le faltan a tu cuadro */
function memoriaProxInfo(S, hoy, lib) {
  if (memDow(hoy) < 4) return null;
  lib = lib || MEMORIA_LIB; if (!lib) return null;
  const sig = memSumar(memLunes(hoy), 7); if (sig < MEMORIA_AZAR) return null;
  const serie = memoriaSerie(S, hoy, lib), t = serie.tema; if (!serie.n || !memoriaTemasOn(S).includes(t)) return null;
  const q = memoriaQuedan(S, sig, lib); if (q && q[t].datos < MEMORIA_MIN) return null;   // no alcanza para otra semana
  const st = typeof pzTema === "function" ? pzTema(S, t, lib) : null, n = st ? st.ocupado.size : 0;
  return { t, sig, pedido: memoriaProx(S, sig), n, faltan: n && n % 24 === 0 ? 0 : 24 - n % 24 };
}
function memHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/* Lo visto en el último año, sin contar ese día (no se repite; incluye los días que viste después, al ponerte al día) */
function memoriaVistos(S, iso) {
  const M = memoriaDatos(S), desde = (() => { const d = new Date(iso + "T12:00:00"); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 10); })();
  return new Set(Object.entries(M.dias).filter(([f]) => f > desde && f !== iso).map(([, id]) => id));
}
/* Más de lo que usas: el fin de semana pesan triple los temas de tus secciones */
function memoriaPeso(t, S) { const m = memoriaTema(t); return m.sec && typeof seccionTuya === "function" && seccionTuya(m.sec, S) ? 3 : 1; }
function memoriaElegir(S, iso, lib) {
  lib = lib || MEMORIA_LIB; if (!lib) return null;
  const M = memoriaDatos(S), ya = M.dias[iso] && memoriaItem(M.dias[iso], lib); if (ya) return ya;
  const on = new Set(memoriaTemasOn(S)), vistos = memoriaVistos(S, iso), dow = memDow(iso), tema = dow <= 4 ? memoriaSemanaTema(S, iso) : "";
  // martes y jueves, un «¿Verdadero o falso?» del tema de la semana, mientras queden (8 por tema: alcanza para el año)
  if (tema && memoriaEsVF(iso)) {
    const vf = (lib.vf || []).filter(x => x.tema === tema && !vistos.has(x.id));
    if (vf.length) return vf[memHash(iso) % vf.length];
  }
  let pool = lib.datos.filter(x => on.has(x.tema) && !vistos.has(x.id));
  if (!pool.length) pool = lib.datos.filter(x => on.has(x.tema));   // ya viste todo de tus temas: se repite
  if (!pool.length) pool = lib.datos;
  if (tema) {   // la serie de la semana
    const deTema = pool.filter(x => x.tema === tema);
    if (deTema.length) return deTema[memHash(iso) % deTema.length];
  }
  const pesos = pool.map(x => memoriaPeso(x.tema, S)), total = pesos.reduce((a, b) => a + b, 0);
  let r = memHash(iso + "·" + dow) % total;
  for (let i = 0; i < pool.length; i++) { r -= pesos[i]; if (r < 0) return pool[i]; }
  return pool[0];
}
/* Al abrirlo («Cuéntame», o un día de la semana que no viste) queda anotado: cuenta para «Curioso» y no se repite en el año */
function memoriaHoy(S, iso, lib) {
  const x = memoriaElegir(S, iso, lib); if (!x) return null;
  const M = memoriaDatos(S); if (M.dias[iso] !== x.id) { M.dias[iso] = x.id; M.ts = Date.now(); if (S === (typeof STATE !== "undefined" ? STATE : null) && typeof saveState === "function") saveState(); }
  return x;
}
/* La semana en 5 pasos: de lunes a viernes, qué viste, qué es hoy y qué te falta (el fin de semana, la que terminó) */
function memoriaSerie(S, iso, lib) {
  const tema = memoriaSemanaTema(S, iso, lib), lunes = memLunes(iso), M = memoriaDatos(S);
  const dias = MEMORIA_DIAS.map((n, k) => {
    const f = memSumar(lunes, k), x = M.dias[f] ? memoriaItem(M.dias[f], lib) : null;
    return { f, n, x, estado: M.dias[f] ? "si" : f === iso ? "hoy" : f < iso ? "falta" : "luego" };
  });
  return { tema, lunes, dias, n: dias.filter(d => d.estado === "si").length };
}
/* Con las cinco vistas: «¡Serie completa!» */
function memoriaSerieCompleta(S, iso) { return memoriaSerie(S, iso).n === 5; }

/* -------- Por qué te importa: con tus números, cuando se puede -------- */
function memoriaPor(x, S) {
  S = S || STATE; if (!x) return "";
  try {
    if (x.dyn === "habito" && typeof rachaPeriodos === "function") {
      const l = (S.habitos.defs || []).filter(h => !h.pausado && (typeof hmMeta !== "function" || hmMeta(h) === "hacer")).map(h => ({ h, r: rachaPeriodos(h, S) })).filter(o => o.r.n > 0).sort((a, b) => b.r.n - a.r.n);
      if (l.length) return `Tu «${l[0].h.nombre}» va en ${l[0].r.n} ${l[0].r.unidad === "días" ? (l[0].r.n === 1 ? "día" : "días") : l[0].r.unidad} seguidos. Vas bien.`;
    }
    if (x.dyn === "agua" && typeof aguaTotal === "function") {
      const hoy = todayISO(), ml = aguaTotal(aguaDia(hoy, false, S)), meta = aguaMeta(S, hoy);
      if (meta > 0) return `Hoy llevas ${litrosTxt(ml)} de ${litrosTxt(meta)} litros.`;
    }
    if (x.dyn === "sueno" && typeof horaCierrePlan === "function") return `${x.por ? x.por + " " : ""}Tu cierre es a las ${horaCierrePlan()}.`;
    if (x.dyn === "deuda" && typeof deudasVivas === "function") {
      const alta = deudasVivas(S).find(d => d.interes === "alto");
      if (alta) return `Tu «${alta.nombre}» es de interés alto: a ese ritmo, una deuda se duplica en menos de dos años.`;
      return "Al 36% al año, una deuda se duplica en unos 2 años (72 ÷ 36).";
    }
    if (x.dyn === "lectura") {
      const l = (S.lecturas || []).find(b => b && b.estado === "leyendo" && b.titulo);
      if (l) return `Vas en la página ${+l.pagina || 0}${+l.paginas ? ` de ${+l.paginas}` : ""} de «${l.titulo}».`;
    }
  } catch (e) { /* sin tus números, el texto de siempre */ }
  return x.por || "";
}
const MEMORIA_PRUEBAS = { agua: "+ Un vaso de agua", foco: "Enfocarme ahora", habitos: "Ver mis hábitos", lecturas: "Ir a mis lecturas", cierre: "" };

/* -------- Las piezas -------- */
let MEM_ANIM = "";   // "abre" al contarlo, "salta" al reaccionar: dura un solo pintado
function memoriaNombreEle() { const n = (((STATE.gamif || {}).equipped || {}).ele || {}).nombre; return n ? escapeHtml(n) : "Tu elefante"; }
function memoriaCara(clase) { return typeof elefanteCaraSVG === "function" ? `<span class="mem-cara${clase ? " " + clase : ""}" aria-hidden="true">${elefanteCaraSVG()}</span>` : ""; }   // la misma carita del encabezado
function memoriaFecha(f) { return new Date(f + "T12:00").toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" }); }
/* La respuesta de Tito a tu reacción */
function memoriaRespuesta(r, iso) {
  if (r === "no") { const n = memoriaReacciones(null, iso, "no"); return `¡Una cosa nueva! ${n === 1 ? "Es la primera" : `Llevas ${n}`} este año.`; }
  const n = memoriaReacciones(null, iso, "ya"); return `¡Qué memoria! ${n === 1 ? "Esta ya la sabías." : `Ya sabías ${n} de las que te conté.`}`;
}
/* Una ficha. op: { grande, serie, dia (la fecha del dato: trae reacciones), hoja (en la hoja del álbum) } */
function memoriaFichaHtml(x, op) {
  op = op || {};
  const t = memoriaTema(x.tema), M = memoriaDatos(), dia = op.dia || "";
  const attrs = `data-mem="${escapeAttr(x.id)}" data-dia="${escapeAttr(dia)}" data-op="${op.grande ? "g" : ""}${op.serie ? "s" : ""}${op.hoja ? "h" : ""}"`;
  const cls = `mem-ficha${op.grande ? " is-grande" : ""}${MEM_ANIM === "abre" ? " is-abre" : ""}`;
  const cab = `<div class="mem-ficha__cab"><span class="mem-emo" aria-hidden="true">${escapeHtml(memoriaEmoji(x))}</span>
    <div class="mem-tema"><span class="mem-punto" style="background:${t.c}"></span>${escapeHtml(t.n)}${x.a != null ? " · ¿Verdadero o falso?" : op.serie ? " · serie de la semana" : ""}</div></div>`;
  const reporte = op.grande || op.hoja ? `<button type="button" class="mem-reporte" data-action="mem-reportar" data-id="${escapeAttr(x.id)}"${M.reportes[x.id] ? " disabled" : ""}>${M.reportes[x.id] ? "✓ Avisaste que algo no cuadra" : "¿Algo no cuadra?"}</button>` : "";
  if (x.a != null) {   // «¿Verdadero o falso?»: responder es la reacción
    const r = M.vf[x.id], resp = r === true || r === false;
    return `<div class="${cls}" ${attrs}>${cab}
      <p class="mem-dato">${escapeHtml(x.a)}</p>
      ${resp ? `<div class="mem-res ${r === x.v ? "is-ok" : "is-no"}"><b>${r === x.v ? "¡Bien!" : "Casi."} Es ${x.v ? "verdadero" : "falso"}.</b> ${escapeHtml(x.e)}</div>
        <div class="mem-pie"><span class="mem-fuente">Fuente: ${escapeHtml(x.f)}</span>${memoriaBotones(x, op)}</div>${reporte}`
        : `<div class="mem-vf"><button type="button" class="btn btn--soft" data-action="mem-vf" data-id="${escapeAttr(x.id)}" data-v="1">Verdadero</button><button type="button" class="btn btn--soft" data-action="mem-vf" data-id="${escapeAttr(x.id)}" data-v="0">Falso</button></div>`}
    </div>`;
  }
  const por = memoriaPor(x), pr = x.prueba && MEMORIA_PRUEBAS[x.prueba], reac = dia ? M.reac[dia] : "";
  const pie = dia && !reac
    ? `<div class="mem-reac" role="group" aria-label="¿Lo sabías?"><button type="button" class="btn btn--soft" data-action="mem-reac" data-f="${escapeAttr(dia)}" data-v="no">🤯 ¡No lo sabía!</button><button type="button" class="btn btn--soft" data-action="mem-reac" data-f="${escapeAttr(dia)}" data-v="ya">😌 Ya lo sabía</button></div>
       <span class="mem-fuente">Fuente: ${escapeHtml(x.f)}</span>`
    : `${reac ? `<p class="mem-resp${MEM_ANIM === "salta" ? " is-abre" : ""}">${escapeHtml(memoriaRespuesta(reac, dia))}</p>` : ""}
       <div class="mem-pie"><span class="mem-fuente">Fuente: ${escapeHtml(x.f)}</span>${memoriaBotones(x, op)}</div>${reporte}`;
  return `<div class="${cls}" ${attrs}>${cab}
    <p class="mem-dato">${escapeHtml(x.t)}</p>
    ${por ? `<p class="mem-por"><b>Por qué te importa:</b> ${escapeHtml(por)}</p>` : ""}
    ${pr ? `<button type="button" class="btn btn--cian mem-prueba" data-action="mem-prueba" data-v="${escapeAttr(x.prueba)}">Pruébalo hoy · ${pr}</button>` : x.prueba === "cierre" ? `<p class="mem-por">Pruébalo esta noche, en tu cierre del día.</p>` : ""}
    ${pie}
  </div>`;
}
function memoriaBotones(x, op) {
  const g = memoriaGuardada(x.id);
  return `<span class="mem-bts">${op.grande || op.hoja ? `<button type="button" class="btn-ghost" data-action="mem-compartir" data-id="${escapeAttr(x.id)}">Compartir</button>` : `<button type="button" class="btn-ghost" data-route="memoria">Tu álbum</button>`}
    <button type="button" class="btn ${g ? "btn--soft" : "btn--primary"} mem-guardar" data-action="mem-guardar" data-id="${escapeAttr(x.id)}" aria-pressed="${g}">${g ? "✓ Guardado" : "Guardar en tu álbum"}</button></span>`;
}
/* Las cinco casillas, chicas (en Inicio, antes de contarlo) */
function memoriaPasosHtml(serie) {
  return `<span class="mem-pasos" aria-label="Serie de la semana: ${serie.n} de 5">${serie.dias.map(d => `<i class="is-${d.estado}"></i>`).join("")}</span>`;
}
/* Antes de contarlo: «Tito tiene un dato del espacio para ti» y «Cuéntame» */
function memoriaAvisoHtml(x, hoy, enSecc) {
  const t = memoriaTema(x.tema), dow = memDow(hoy), serie = dow <= 4 ? memoriaSerie(STATE, hoy) : null;
  const lunes = serie && dow === 0 && serie.n === 0 && x.tema === serie.tema;
  return `${serie ? `<div class="mem-aviso__serie"><span class="mem-tema"><span class="mem-punto" style="background:${memoriaTema(serie.tema).c}"></span>${escapeHtml(memoriaTema(serie.tema).n)} · serie de la semana</span>${memoriaPasosHtml(serie)}</div>` : ""}
    ${lunes ? `<p class="mem-intro">${memoriaProx(STATE, serie.lunes) === x.tema ? `Seguimos con tu cuadro: 5 cosas más ${escapeHtml(t.d)}.` : `Esta semana te cuento 5 cosas ${escapeHtml(t.d)}.`} <button type="button" class="btn-link" data-action="mem-saltar">Prefiero otro tema</button></p>` : ""}
    <button type="button" class="btn btn--cian mem-cuentame${enSecc ? " btn-block" : ""}" data-action="mem-revelar">Cuéntame</button>`;
}
function memoriaTituloAviso(x) { const t = memoriaTema(x.tema); return `${memoriaNombreEle()} tiene ${x.a != null ? "una pregunta" : "un dato"} ${escapeHtml(t.d)} para ti`; }
/* «¡Serie completa!»: los cinco, en fila */
function memoriaCompletaHtml(serie) {
  const t = memoriaTema(serie.tema);
  return `<div class="mem-completa"><div class="mem-completa__t">${memoriaCara("is-salta")}<b>¡Serie completa! Esta semana aprendiste 5 cosas ${escapeHtml(t.d)}.</b></div>
    <div class="mem-recap">${serie.dias.map(d => d.x ? `<div><span aria-hidden="true">${escapeHtml(memoriaEmoji(d.x))}</span>${escapeHtml(memoriaTextoCorto(d.x))}</div>` : "").join("")}</div></div>`;
}

/* «¿Seguimos con El espacio la próxima semana?» (el viernes al completar la serie, y en la semana de viernes a domingo) */
function memoriaProxHtml(hoy) {
  const p = memoriaProxInfo(STATE, hoy); if (!p) return "";
  const t = memoriaTema(p.t), nombre = escapeHtml(t.n);
  if (p.pedido === p.t) return `<p class="mem-prox is-lista">La próxima semana seguimos con <b>${nombre}</b>. <button type="button" class="btn-link" data-action="mem-prox" data-v="">Mejor otro tema</button></p>`;
  if (p.pedido === "") return `<p class="mem-prox is-lista">La próxima semana, otro tema al azar según lo que te gusta. <button type="button" class="btn-link" data-action="mem-prox" data-v="${escapeAttr(p.t)}">Mejor seguir con ${nombre}</button></p>`;
  const motivo = p.faltan ? `Te ${p.faltan === 1 ? "falta 1 pieza" : `faltan ${p.faltan} piezas`} para tu cuadro.` : `Ya armaste tu cuadro: si seguimos, empiezas tu cuadro ${PZ_VARIANTES[(p.n / PZ_N) % 3]}.`;
  return `<div class="mem-prox"><p class="mem-prox__p">${memoriaCara("")}<span><b>¿Seguimos con ${nombre} la próxima semana?</b> ${motivo}</span></p>
    <div class="mem-prox__bts"><button type="button" class="btn btn--primary" data-action="mem-prox" data-v="${escapeAttr(p.t)}">Sí, seguimos</button><button type="button" class="btn btn--soft" data-action="mem-prox" data-v="">Otro tema</button></div>
    <p class="text-xs muted">Si no eliges, el lunes sale un tema al azar según lo que te gusta.</p></div>`;
}

/* -------- La tarjeta en Inicio (al abrir tu día) -------- */
function memoriaInicioHtml() {
  if (typeof STATE === "undefined" || !STATE || typeof dayState !== "function" || dayState() === "por-abrir") return "";
  const M = memoriaDatos(), hoy = todayISO();
  if (M.inicio === false || M.oculto === hoy) return "";
  if (!MEMORIA_LIB) { memoriaCargar(); return ""; }
  const x = memoriaElegir(STATE, hoy); if (!x) return "";
  const visto = !!M.dias[hoy], dow = memDow(hoy), serie = dow <= 4 ? memoriaSerie(STATE, hoy) : null;
  const reacciono = visto && (x.a != null ? M.vf[x.id] != null : !!M.reac[hoy]), completa = reacciono && serie && serie.n === 5 && dow === 4;
  return `<section class="card mem-card${visto ? "" : " is-aviso"}" id="mem-inicio" aria-label="Dato del día">
    <div class="mem-card__cab">${memoriaCara(MEM_ANIM ? "is-salta" : visto ? "" : "is-late")}<b>${visto ? `${memoriaNombreEle()} te ${x.a != null ? "pregunta" : "cuenta"}` : memoriaTituloAviso(x)}</b>
      <button type="button" class="icon-btn mem-x" data-action="mem-ocultar" aria-label="Ocultar el dato por hoy">✕</button></div>
    ${visto ? memoriaFichaHtml(x, { serie: serie && x.tema === serie.tema, dia: hoy }) : memoriaAvisoHtml(x, hoy, false)}
    ${completa ? memoriaCompletaHtml(serie) : ""}
    ${reacciono && typeof pzInicioHtml === "function" ? pzInicioHtml(hoy) : ""}
    ${completa ? memoriaProxHtml(hoy) : ""}
  </section>`;
}
function memoriaRepintarInicio() {
  const el = document.getElementById("mem-inicio"); if (!el) return rerender();
  const html = memoriaInicioHtml(), v = document.createElement("div");
  v.innerHTML = typeof iconizar === "function" ? iconizar(html) : html;
  if (v.firstElementChild) el.replaceWith(v.firstElementChild); else el.remove();
  if (typeof unSoloCoral === "function") unSoloCoral(document.getElementById("view"));
}

/* -------- La sección -------- */
let MEM_FILTRO = "", MEM_DIA = "";
/* La semana en 5 pasos: toca un día para verlo (o para ponerte al día con uno que no abriste) */
function memoriaSemanaHtml(hoy) {
  const serie = memoriaSerie(STATE, hoy), st = memoriaTema(serie.tema), finde = memDow(hoy) > 4;
  const sel = serie.dias.some(d => d.f === MEM_DIA && d.f !== hoy && d.estado === "si") ? MEM_DIA : "", xsel = sel ? memoriaItem(memoriaDatos().dias[sel]) : null;
  const celda = d => {
    const on = d.estado !== "luego", txt = d.estado === "si" ? escapeHtml(memoriaEmoji(d.x)) : d.estado === "hoy" ? "?" : d.estado === "falta" ? "+" : "";
    const tit = d.estado === "si" ? `Ver el dato del ${d.n}` : d.estado === "hoy" ? "Ver el dato de hoy" : d.estado === "falta" ? `Ponerte al día: el dato del ${d.n}` : `${d.n}: todavía no`;
    return `<button type="button" class="mem-dia is-${d.estado}${d.f === sel ? " is-sel" : ""}" ${on ? `data-action="mem-dia" data-f="${d.f}"` : "disabled"} aria-label="${tit}" title="${tit}"><span>${txt}</span>${d.n}</button>`;
  };
  return `<div class="card mem-semana">
    <div class="card__head"><div class="card__title" style="font-size:15px">${serie.n === 5 ? "¡Serie completa!" : `${finde ? "La semana" : "Esta semana"}: <span style="color:${st.c}">${escapeHtml(st.n)}</span>`}</div><span class="text-sm soft">${serie.n} de 5</span></div>
    <div class="mem-dias">${serie.dias.map(celda).join("")}</div>
    ${xsel ? `<div class="mem-semana__dato"><p class="text-xs muted">${escapeHtml(memoriaFecha(sel))}</p>${memoriaFichaHtml(xsel, { dia: sel, serie: xsel.tema === serie.tema, hoja: true })}</div>`
      : serie.n === 5 ? memoriaCompletaHtml(serie)
      : `<p class="text-sm soft mt-8">${finde ? "El fin de semana, una mezcla con más de lo que usas. Si te faltó un día, tócalo y ponte al día." : serie.dias.some(d => d.estado === "falta") ? "¿Te faltó un día? Tócalo y ponte al día." : `De lunes a viernes, un dato al día ${escapeHtml(st.d)}. Toca un día para volver a verlo.`}</p>`}
    ${typeof pzSemanaHtml === "function" ? pzSemanaHtml(serie, hoy) : ""}
    ${memoriaProxHtml(hoy)}
  </div>`;
}
/* Tu álbum: el cuadro de cada tema (rompecabezas.js); al tocarlo, el cuadro grande, las piezas por poner y sus datos */
function memoriaAlbumHtml() {
  const M = memoriaDatos(), lib = MEMORIA_LIB, hoy = todayISO(), on = memoriaTemasOn();
  const visto = new Set(Object.values(M.dias)), guardadas = memoriaGuardadas(), nVistos = lib.datos.filter(d => visto.has(d.id)).length;
  const nuevas = memoriaReacciones(null, hoy, "no");
  const diaDe = {}; Object.entries(M.dias).sort((a, b) => a[0].localeCompare(b[0])).forEach(([f, id]) => { diaDe[id] = f; });
  const E = pzEstado(STATE), cuenta = t => { const del = lib.datos.filter(d => d.tema === t.id); return [del.filter(d => visto.has(d.id)).length, del.length]; };
  const cuadro = t => pzMiniHtml(t.id, E[t.id] || pzVacio(t.id), ...cuenta(t)), completos = pzCompletos(STATE);
  const fila = x => { const t = memoriaTema(x.tema), g = memoriaGuardada(x.id), f = diaDe[x.id];
    return `<div class="mem-fila"><button type="button" class="mem-fila__b" data-action="mem-abrir" data-id="${escapeAttr(x.id)}"><span class="mem-emo is-chico" aria-hidden="true">${escapeHtml(memoriaEmoji(x))}</span>
      <span class="mem-fila__t">${escapeHtml(memoriaTextoCorto(x))}<small>${escapeHtml(t.n)}${f ? " · " + new Date(f + "T12:00").toLocaleDateString("es-CL", { day: "numeric", month: "short" }) : ""}</small></span></button>
      <button type="button" class="icon-btn mem-estrella${g ? " is-on" : ""}" data-action="mem-guardar" data-id="${escapeAttr(x.id)}" aria-pressed="${g}" aria-label="${g ? "Quitar de tu álbum" : "Guardar en tu álbum"}">${g ? "★" : "☆"}</button></div>`; };
  const chip = (v, txt) => `<button type="button" class="chip${MEM_FILTRO === v ? " is-on" : ""}" data-action="mem-filtro" data-v="${v}">${txt}</button>`;
  let cuerpo;
  if (MEM_FILTRO === "guardadas") {
    const l = guardadas.map(id => memoriaItem(id)).filter(Boolean);
    cuerpo = l.length ? `<div class="mem-lista">${l.map(fila).join("")}</div>` : `<div class="empty">Todavía no guardas datos. Toca «Guardar en tu álbum» en los que te gusten.</div>`;
  } else if (MEM_FILTRO) {
    const t = memoriaTema(MEM_FILTRO), l = Object.entries(M.dias).sort((a, b) => b[0].localeCompare(a[0])).map(([, id]) => memoriaItem(id)).filter(x => x && x.tema === t.id)
      .filter((x, i, arr) => arr.findIndex(y => y.id === x.id) === i);
    cuerpo = `${pzTemaHtml(t.id, ...cuenta(t))}${l.length ? `<div class="mem-lista mt-16">${l.map(fila).join("")}</div>` : `<div class="empty">Todavía no te cuento nada ${escapeHtml(t.d)}. Llega en su semana.</div>`}`;
  } else {
    const temas = MEMORIA_TEMAS.filter(t => on.includes(t.id)), empezados = temas.filter(t => (E[t.id] && (E[t.id].n || E[t.id].esperan.length)) || lib.datos.some(d => d.tema === t.id && visto.has(d.id))), faltan = temas.filter(t => !empezados.includes(t));
    cuerpo = `${empezados.length ? `<div class="pz-cuadros">${empezados.map(cuadro).join("")}</div>` : `<div class="empty">Cada dato que ${memoriaNombreEle()} te cuenta queda aquí, en el cuadro de su tema: de lunes a viernes, cada uno es una pieza.</div>`}
      ${faltan.length ? `<p class="text-sm soft mem-faltan"><b>Por descubrir:</b> ${faltan.map(t => `<button type="button" class="btn-link" data-action="mem-filtro" data-v="${t.id}">${escapeHtml(t.n)}</button>`).join(" · ")}</p>` : ""}`;
  }
  return `<div class="card mem-album">
    <div class="card__head"><div class="card__title">Tu álbum · ${nVistos} de ${lib.datos.length}</div>
      <button type="button" class="btn-ghost" data-action="mem-temas">Tus temas</button></div>
    <p class="text-sm soft">${nuevas ? `${nuevas === 1 ? "1 cosa nueva" : nuevas + " cosas nuevas"} este año · ` : ""}${completos ? `🧩 ${completos === 1 ? "1 cuadro completo" : completos + " cuadros completos"} · ` : ""}${guardadas.length === 1 ? "1 guardado" : guardadas.length + " guardados"} · ${guardadas.length >= MEMORIA_MEDALLA ? "ya tienes la medalla «Memoria de elefante»" : `guarda ${MEMORIA_MEDALLA} para la medalla «Memoria de elefante»`}</p>
    <div class="mem-chips">${chip("", "Todos")}${chip("guardadas", `★ Guardados (${guardadas.length})`)}${MEMORIA_TEMAS.filter(t => on.includes(t.id)).map(t => chip(t.id, escapeHtml(t.n))).join("")}</div>
    ${cuerpo}
  </div>`;
}
function renderMemoria() {
  const hoy = todayISO();
  if (!MEMORIA_LIB) { memoriaCargar(); return `<div class="card"><div class="empty">Tu elefante está buscando el dato de hoy…</div></div>`; }
  const M = memoriaDatos(), x = memoriaElegir(STATE, hoy), visto = !!(x && M.dias[hoy]);
  const enSerie = x && memDow(hoy) <= 4 && x.tema === memoriaSemanaTema(STATE, hoy);
  return `<section class="mem-hoy">
    <div class="mem-hoy__ele${MEM_ANIM ? " is-salta" : ""}">${typeof elefanteSVG === "function" ? elefanteSVG() : ""}<span class="mem-globo">${visto ? `${memoriaNombreEle()} te ${x.a != null ? "pregunta" : "cuenta"}…` : `${memoriaNombreEle()} tiene algo para ti…`}</span></div>
    ${x ? (visto ? memoriaFichaHtml(x, { grande: true, serie: enSerie, dia: hoy }) : `<div class="mem-ficha is-grande mem-aviso"><p class="mem-dato">${x.a != null ? `Hoy toca una pregunta ${escapeHtml(memoriaTema(x.tema).d)}: ¿verdadero o falso?` : `Hoy toca un dato ${escapeHtml(memoriaTema(x.tema).d)}.`}</p>${memoriaAvisoHtml(x, hoy, true)}</div>`) : ""}
  </section>
  <div class="mt-16">${memoriaSemanaHtml(hoy)}</div>
  <div class="mt-16">${memoriaAlbumHtml()}</div>
  <p class="text-xs muted mt-16">Cada dato trae su fuente y está escrito de antemano: no se genera en el momento. Un dato no se repite en el año. Si ves un error, toca «¿Algo no cuadra?» en el dato.</p>`;
}
/* Tus temas y el dato en Inicio, en una hoja */
function openMemoriaTemas() {
  const M = memoriaDatos(), off = new Set(M.off);
  openModal("Tus temas", `<p class="text-sm soft">Apaga los que no quieras ver. Los de tus secciones aparecen más seguido el fin de semana.</p>
    <div class="mem-temas__l">${MEMORIA_TEMAS.map(t => `<label class="mem-tema-sw"><input type="checkbox" data-action="mem-tema" data-v="${t.id}" ${off.has(t.id) ? "" : "checked"}><span class="mem-punto" style="background:${t.c}"></span>${escapeHtml(t.n)}</label>`).join("")}</div>
    <label class="mem-tema-sw mt-16"><input type="checkbox" data-action="mem-inicio" ${M.inicio === false ? "" : "checked"}>Mostrar el dato del día en Inicio</label>
    <button type="button" class="btn btn--primary btn-block mt-16" data-action="mem-temas-ok">Listo</button>`);
}
/* Un dato del álbum, en una hoja */
function openMemoriaDato(id) {
  const x = memoriaItem(id); if (!x) return;
  openModal(memoriaTema(x.tema).n, memoriaFichaHtml(x, { hoja: true }));
}

/* -------- Las acciones (app.js las manda aquí) -------- */
function memoriaPintarFicha(id) {
  const x = memoriaItem(id); if (!x) return;
  document.querySelectorAll(`[data-mem="${CSS.escape(id)}"]`).forEach(el => {
    const o = el.dataset.op || "", html = memoriaFichaHtml(x, { grande: o.includes("g"), serie: o.includes("s"), hoja: o.includes("h"), dia: el.dataset.dia || "" }), v = document.createElement("div");
    v.innerHTML = typeof iconizar === "function" ? iconizar(html) : html; el.replaceWith(v.firstElementChild);
  });
}
/* Después de contar, reaccionar o responder: repinta donde estés, con Tito saltando */
function memoriaRepintar(anim) {
  MEM_ANIM = anim || "";
  if (CURRENT === "memoria") rerender(); else memoriaRepintarInicio();
  MEM_ANIM = "";
}
/* Si con este día se completa la serie, se celebra */
function memoriaQuizasCompleta(f) {
  if (memDow(f) > 4 || !memoriaSerieCompleta(STATE, f)) return;
  if (STATE.gamif && STATE.gamif.equipped && STATE.gamif.equipped.confeti && typeof launchConfetti === "function") launchConfetti();
  toast(`🐘 ¡Serie completa! 5 cosas ${memoriaTema(memoriaSemanaTema(STATE, f)).d} esta semana`);
}
function memAccion(a, d, el) {
  if (a.startsWith("mem-pz") && typeof pzAccion === "function") return pzAccion(a, d, el);   // 🧩 el rompecabezas (rompecabezas.js)
  if (a === "mem-revelar") {
    const hoy = todayISO(); memoriaHoy(STATE, hoy);
    if (typeof checkBadges === "function") setTimeout(checkBadges, 600);
    return memoriaRepintar("abre");
  }
  if (a === "mem-prox") {
    const p = memoriaProxInfo(STATE, todayISO()); if (!p) return;
    const M = memoriaDatos(), t = d.v === p.t ? p.t : "";
    M.prox[p.sig] = { t, ts: Math.max(Date.now(), ((M.prox[p.sig] || {}).ts || 0) + 1) }; M.ts = Date.now(); saveState();
    memoriaRepintar("");
    return toast(t ? `Listo: la próxima semana seguimos con ${memoriaTema(t).n}` : "Listo: la próxima semana, otro tema");
  }
  if (a === "mem-reac") {
    const M = memoriaDatos(); if (!d.f || M.reac[d.f]) return;
    M.reac[d.f] = d.v === "ya" ? "ya" : "no"; M.ts = Date.now(); saveState();
    memoriaRepintar("salta");
    return memoriaQuizasCompleta(d.f);
  }
  if (a === "mem-vf") {
    const M = memoriaDatos(); if (M.vf[d.id] != null) return;
    M.vf[d.id] = d.v === "1"; M.ts = Date.now(); saveState();
    const f = Object.keys(M.dias).filter(k => M.dias[k] === d.id).sort().pop() || "";
    if (document.querySelector("#modalOverlay:not([hidden])")) memoriaPintarFicha(d.id); else memoriaRepintar("salta");
    return f && memoriaQuizasCompleta(f);
  }
  if (a === "mem-saltar") {
    const M = memoriaDatos(), hoy = todayISO(), lunes = memLunes(hoy);
    if (memoriaSerie(STATE, hoy).n > 0) return toast("Ya empezaste la serie de esta semana");
    M.saltos[lunes] = (+M.saltos[lunes] || 0) + 1; M.ts = Date.now(); saveState();
    memoriaRepintar("");
    return toast(`Esta semana: ${memoriaTema(memoriaSemanaTema(STATE, hoy)).n}`);
  }
  if (a === "mem-dia") {
    const hoy = todayISO(), f = d.f || ""; if (!f || f > hoy || memLunes(f) !== memLunes(hoy)) return;
    const M = memoriaDatos(), nuevo = !M.dias[f];
    if (nuevo) { memoriaHoy(STATE, f); if (typeof checkBadges === "function") setTimeout(checkBadges, 600); }
    MEM_DIA = f === hoy ? "" : f; MEM_ANIM = nuevo ? "abre" : ""; rerender(); MEM_ANIM = "";
    return;
  }
  if (a === "mem-guardar") {
    const si = !memoriaGuardada(d.id); memoriaGuardar(d.id, si); saveState();
    if (typeof checkBadges === "function") setTimeout(checkBadges, 600);
    memoriaPintarFicha(d.id); if (CURRENT === "memoria") rerender();
    return toast(si ? `🐘 Guardado en tu álbum (${memoriaGuardadas().length})` : "Lo quitaste de tu álbum");
  }
  if (a === "mem-reportar") {
    const M = memoriaDatos(); if (!M.reportes[d.id]) { M.reportes[d.id] = Date.now(); M.ts = Date.now(); saveState(); }
    memoriaPintarFicha(d.id);
    return toast("Gracias: quedó anotado para revisarlo");
  }
  if (a === "mem-abrir") return openMemoriaDato(d.id);
  if (a === "mem-temas") return openMemoriaTemas();
  if (a === "mem-temas-ok") { closeModal(); return rerender(); }
  if (a === "mem-ocultar") { const M = memoriaDatos(); M.oculto = todayISO(); M.ts = Date.now(); saveState(); rerender(); return toast("Listo. Mañana, otro dato (este queda en Memoria de elefante)."); }
  if (a === "mem-filtro") { MEM_FILTRO = d.v || ""; MEM_DIA = ""; return rerender(); }
  if (a === "mem-tema") { const M = memoriaDatos(), on = el && el.checked; M.off = on ? M.off.filter(x => x !== d.v) : Array.from(new Set(M.off.concat([d.v]))); M.ts = Date.now(); saveState(); return; }
  if (a === "mem-inicio") { const M = memoriaDatos(); M.inicio = !!(el && el.checked); M.ts = Date.now(); saveState(); return toast(M.inicio ? "El dato vuelve a Inicio" : "El dato ya no sale en Inicio; sigue aquí"); }
  if (a === "mem-prueba") {
    if (d.v === "agua" && typeof aguaSumar === "function") { aguaSumar(typeof aguaVaso === "function" ? aguaVaso() : 250); return; }
    if (d.v === "foco" && typeof openFoco === "function") return openFoco();
    if (d.v === "habitos") return go("habitos");
    if (d.v === "lecturas") return go("lecturas");
    return;
  }
  if (a === "mem-compartir") {
    if (typeof memoriaCompartir === "function") return memoriaCompartir(d.id, el);   // la imagen (memoria-compartir.js)
    const x = memoriaItem(d.id); if (!x) return;
    const txt = `${x.t || (x.a + " " + (x.v ? "Verdadero." : "Falso.") + " " + x.e)} (Fuente: ${x.f}) · Dato de Memoria de elefante, en Rumbo`;
    if (navigator.share) return navigator.share({ text: txt }).catch(() => {});
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(() => toast("Copiado: pégalo donde quieras"), () => toast("No pude copiarlo", true));
    return toast("No pude compartirlo en este navegador", true);
  }
}
