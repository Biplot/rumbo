/* ============================================================
   RUMBO · Logros (Entrega 4): insignias con niveles y secretas, títulos que piden
   una insignia. (🐘 Tu elefante vive en elefante.js.)
   Las insignias se suman a BADGES (recompensas.js): cada nivel es una insignia con
   su propio movimiento "insignia:<id>" en el ledger, así nunca se paga dos veces.
   ============================================================ */

/* -------- Métricas -------- */
/* checkBadges corre en cada render: las métricas que recorren toda la agenda se recuerdan hasta 30 s por estado,
   y se recalculan apenas cambia el ledger (marcar una tarea, cerrar el día…) */
const LG_CACHE = new WeakMap();
function lg_huella(s) { const L = (s.gamif && s.gamif.ledger) || []; let t = 0; for (const m of L) t = (t + (m.ts || 0) + (m.anulado ? 7 : 0)) % 2147483647; return L.length + ":" + t; }
function lg_memo(s, clave, fn) {
  let m = LG_CACHE.get(s); if (!m) { m = new Map(); LG_CACHE.set(s, m); }
  const c = m.get(clave), ahora = Date.now(), h = lg_huella(s);
  if (c && c.h === h && ahora - c.t < 30000) return c.v;
  const v = fn(s); m.set(clave, { t: ahora, h, v }); return v;
}
function lg_dias(s) { return Object.entries(s.ritual.dias || {}).filter(([, r]) => r); }
function lg_hora(ts) { const d = new Date(ts); return d.getHours() + d.getMinutes() / 60; }
function lg_mismoDia(ts, iso) { return !!ts && isoLocal(new Date(ts)) === iso; }
function lg_alba(s) { return lg_dias(s).filter(([iso, r]) => r.hecho && r.abiertoTs && lg_mismoDia(r.abiertoTs, iso) && lg_hora(r.abiertoTs) < 7).length; }
function lg_noche(s) { return lg_dias(s).filter(([iso, r]) => r.cerrado && r.cerradoTs && lg_mismoDia(r.cerradoTs, iso) && lg_hora(r.cerradoTs) < 22).length; }
function lg_buho(s) { return lg_dias(s).some(([iso, r]) => r.cerrado && r.cerradoTs && lg_mismoDia(r.cerradoTs, iso) && lg_hora(r.cerradoTs) >= 23 + 55 / 60); }
function lg_express(s) { return lg_dias(s).filter(([, r]) => r.cerrado && r.express && r.express.cierre).length; }
function lg_tareas(s, filtro) { let n = 0; Object.keys(agendaDias(s)).forEach(iso => { n += tareasDelDia(iso, s).filter(filtro).length; }); return n; }
function lg_delegadas(s) { return lg_memo(s, "delegadas", x => lg_tareas(x, t => estadoTarea(t) === "delegada")); }
function lg_soltadas(s) { return lg_memo(s, "soltadas", x => lg_tareas(x, t => estadoTarea(t) === "soltada")); }
function lg_domadas(s) { return lg_memo(s, "domadas", x => lg_tareas(x, t => estadoTarea(t) === "hecha" && (t.migraciones || 0) >= CRONICA)); }
function lg_libros(s) { return (s.lecturas || []).filter(l => l.estado === "terminado" && !l.antes).length; }   // los de antes de Rumbo llenan la repisa, pero no dan medallas
/* 📚 La biblioteca (biblioteca.js): meses seguidos con al menos un libro y el libro más largo */
function lg_librosMes(s) { return typeof bibMesesSeguidos === "function" ? bibMesesSeguidos(s) : 0; }
function lg_ladrillo(s) { return typeof bibMasLargo === "function" && bibMasLargo(s) >= 600; }
function lg_compartidos(s) { return ((s.gamif && s.gamif.ledger) || []).filter(m => m && !m.anulado && String(m.id).startsWith("hito:compartir:")).length; }
/* Objetivos en conjunto logrados (objetivos.js deja un movimiento "objetivo-juntos:<id>" por cada uno) */
function lg_juntos(s) { return ((s.gamif && s.gamif.ledger) || []).filter(m => m && !m.anulado && String(m.id).startsWith("objetivo-juntos:")).length; }
/* Bandeja Cero: una semana pasada con 5+ tareas, todas resueltas y ninguna arrastrada de días anteriores */
function lg_bandejaCero(s) { return lg_memo(s, "bandeja", lg_bandejaCero_); }
function lg_bandejaCero_(s) {
  let l = agLunes(agSumar(todayISO(), -7));
  for (let i = 0; i < 12; i++, l = agSumar(l, -7)) {
    const ts = Array.from({ length: 7 }, (_, k) => tareasDelDia(agSumar(l, k), s)).flat();
    if (ts.length >= 5 && ts.every(t => estadoTarea(t) !== "pendiente" && !(t.migraciones > 0))) return true;
  }
  return false;
}
/* Capacidad Real: 5 días seguidos planificando dentro de tu capacidad y cumpliéndolo todo */
function lg_capacidadReal(s) { return lg_memo(s, "capacidad", lg_capacidadReal_); }
function lg_capacidadReal_(s) {
  let seguidos = 0;
  for (let b = 120; b >= 1; b--) {
    const iso = agSumar(todayISO(), -b), d = tmDia(s, iso), cap = tmCapacidad(s, iso);
    const ok = cap && d.planificadas > 0 && d.hechas >= d.planificadas && d.planificadas <= Math.ceil(cap.hechasProm) + 1;
    seguidos = ok ? seguidos + 1 : 0;
    if (seguidos >= 5) return true;
  }
  return false;
}
function lg_habitoHierro(s) {
  const n = {};
  Object.values(s.habitos.log || {}).forEach(mes => Object.entries(mes || {}).forEach(([hid, dias]) => { n[hid] = (n[hid] || 0) + Object.keys(dias || {}).length; }));
  // Dejar y reducir: 66 días sin caer (o dentro del límite)
  return Object.values(n).some(x => x >= 66) || (s.habitos.defs || []).some(h => typeof hmMeta === "function" && hmMeta(h) !== "hacer" && hmDiasCumplidos(h, s).dias >= 66);
}
/* Libre: 100 días seguidos sin un hábito que dejaste */
function lg_libre(s) { return typeof hmMeta === "function" && (s.habitos.defs || []).some(h => hmMeta(h) === "dejar" && !h.pausado && rachaPeriodos(h, s).n >= 100); }
/* Todo Verde: un mes ya terminado con todos tus hábitos en su objetivo */
function lg_todoVerde(s) { return lg_memo(s, "verde", lg_todoVerde_); }
function lg_todoVerde_(s) {
  const h = agDate(todayISO());
  for (let i = 1; i <= 14; i++) {
    const d = new Date(h.getFullYear(), h.getMonth() - i, 1), desde = isoLocal(d), hasta = isoLocal(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    const hs = (s.habitos.defs || []).filter(x => hmActivo(x) && hmCreado(x) <= desde);
    if (hs.length && hs.every(x => cumplimiento(x, desde, hasta, s).pct === 100)) return true;
  }
  return false;
}
function lg_mesPerfecto(s) { return aniosConDatos(s).some(y => datosAnio(s, y).metas.mensuales.some(m => (m || []).length > 0 && m.every(o => o.done))); }
function lg_mesesAhorro(s) {
  let n = 0;
  aniosConDatos(s).forEach(y => datosAnio(s, y).finanzas.meses.forEach(m => {
    const meta = (m && m.metaAhorro) || s.finanzas.metaMensual || 0;
    if (m && meta > 0 && (m.ingreso || m.gasto) && (m.ingreso || 0) - (m.gasto || 0) >= meta) n++;
  }));
  return n;
}
function lg_metaAnual(s) { return aniosConDatos(s).some(y => { const D = datosAnio(s, y), meta = D.finanzas.metaAnual; return meta > 0 && D.finanzas.meses.reduce((a, m) => a + ((m.ingreso || 0) - (m.gasto || 0)), 0) >= meta; }); }
function lg_buenAmigo(s) { const mes = todayISO().slice(0, 7); return ((s.vida && s.vida.relaciones) || []).filter(p => String(p.ultimoContacto || "").startsWith(mes)).length >= 10; }
function lg_anioConRumbo(s) {
  const T = s.ritual.trimestres || {};
  return [...new Set(Object.keys(T).map(k => k.slice(0, 4)))].some(y => [1, 2, 3, 4].every(q => T[`${y}-Q${q}`] && T[`${y}-Q${q}`].cierre));
}
function lg_primerDia(s) { const ks = lg_dias(s).filter(([, r]) => r.hecho).map(([k]) => k).sort(); return ks[0] || null; }
function lg_aniversario(s) { const p = lg_primerDia(s); return !!p && agDiff(p, todayISO()) >= 365; }
function lg_anioNuevo(s) { return lg_dias(s).some(([iso, r]) => r.hecho && iso.endsWith("-01-01")); }
/* Remontada: una racha de 7+ días cerrados después de haber perdido otra de 3+ */
function lg_remontada(s) {
  const cerr = new Set(lg_dias(s).filter(([, r]) => r.cerrado).map(([k]) => k));
  if (cerr.size < 10) return false;
  const ks = [...cerr].sort();
  let run = 0, previa = false, prev = null;
  for (const iso of ks) {
    let seguido = prev && agSumar(prev, 1) === iso;
    if (!seguido && prev) { let d = agSumar(prev, 1); while (d < iso && diaCubierto(s, d)) d = agSumar(d, 1); seguido = d === iso; }
    if (seguido) run++; else { if (run >= 3) previa = true; run = 1; }
    if (run >= 7 && previa) return true;
    prev = iso;
  }
  return false;
}

/* -------- Insignias nuevas -------- */
const MEDALLAS = { b: { n: "Bronce", ico: "🥉" }, p: { n: "Plata", ico: "🥈" }, o: { n: "Oro", ico: "🥇" } };
/* Series con niveles: [umbral, recompensa] para bronce, plata y oro */
const SERIES = [
  { id: "alba", icon: "🌅", nombre: "Alba", desc: n => `Abre tu día antes de las 7:00 (${n} veces)`, metrica: lg_alba, niveles: [[10, 50], [30, 120], [100, 300]] },
  { id: "noche-serena", icon: "🌙", nombre: "Noche Serena", desc: n => `Cierra tu día antes de las 22:00 (${n} veces)`, metrica: lg_noche, niveles: [[20, 50], [60, 120], [150, 300]] },
  { id: "delegador", icon: "@", nombre: "Buen Delegador", desc: n => `Delega ${n} tareas`, metrica: lg_delegadas, niveles: [[10, 40], [30, 100], [100, 250]] },
  { id: "elefante-domado", icon: "🎪", nombre: "Elefante Domado", desc: n => n === 1 ? "Completa una tarea que habías postergado 3 veces o más" : `Doma ${n} tareas postergadas 3 veces o más`, metrica: lg_domadas, niveles: [[1, 50], [5, 150], [20, 400]] },
  { id: "ahorrador", icon: "🐷", nombre: "Ahorrador Constante", desc: n => `${n} meses cumpliendo tu meta de ahorro`, metrica: lg_mesesAhorro, niveles: [[3, 100], [6, 250], [12, 600]] },
  { id: "biblioteca", icon: "📚", nombre: "Biblioteca", desc: n => `Termina ${n} libros`, metrica: lg_libros, niveles: [[6, 80], [12, 200], [24, 500]] },
  { id: "libro-mes", icon: "📖", nombre: "Un libro al mes", desc: n => `Termina al menos un libro al mes, ${n} meses seguidos`, metrica: lg_librosMes, niveles: [[3, 60], [6, 150], [12, 400]] },
  { id: "curioso", icon: "💡", nombre: "Curioso", desc: n => `Lee el dato del día de tu elefante ${n} días`, metrica: s => typeof memoriaDias === "function" ? memoriaDias(s) : 0, niveles: [[10, 40], [50, 120], [150, 300]] },   // v157 · Memoria de elefante
  { id: "enfocado", icon: "⏱️", nombre: "Enfocado", desc: n => `Completa ${n} sesiones del modo enfoque`, metrica: s => typeof sesionesCompletas === "function" ? sesionesCompletas(s) : 0, niveles: [[10, 60], [50, 150], [200, 400]] },
];
/* La insignia de bronce de Elefante Domado es la de siempre (id "elefante-domado") */
function idNivel(serie, k) { return k === 0 && serie.id === "elefante-domado" ? "elefante-domado" : `${serie.id}-${"bpo"[k]}`; }
const LOGROS = [
  { id: "centenario", icon: "💯", nombre: "Centenario", desc: "100 días cerrados seguidos", reward: 300, check: () => computeClosedStreak() >= 100 },
  { id: "anio-rumbo", icon: "🗓️", nombre: "Año con Rumbo", desc: "Cierra los 4 trimestres de un año", reward: 1000, check: lg_anioConRumbo },
  { id: "el-ladrillo", icon: "🧱", nombre: "El ladrillo", desc: "Termina un libro de 600 páginas o más", reward: 80, check: lg_ladrillo },
  { id: "salvavidas", icon: "⚡", nombre: "Salvavidas", desc: "Cierra en modo Express un día difícil y mantén la racha (5 veces)", reward: 60, check: s => lg_express(s) >= 5 },
  { id: "bandeja-cero", icon: "📥", nombre: "Bandeja Cero", desc: "Una semana completa sin pendientes de días anteriores", reward: 120, check: lg_bandejaCero },
  { id: "soltar", icon: "✕", nombre: "Soltar es Avanzar", desc: "Suelta 10 tareas a conciencia", reward: 60, check: s => lg_soltadas(s) >= 10 },
  { id: "capacidad-real", icon: "🎯", nombre: "Capacidad Real", desc: "Planifica dentro de tu capacidad y cúmplela 5 días seguidos", reward: 150, check: lg_capacidadReal },
  { id: "habito-hierro", icon: "🧱", nombre: "Hábito de Hierro", desc: "Cumple un mismo hábito 66 días", reward: 300, check: lg_habitoHierro },
  { id: "libre", icon: "🕊️", nombre: "Libre", desc: "100 días seguidos sin un hábito que dejaste", reward: 400, check: lg_libre },
  { id: "todo-verde", icon: "🟩", nombre: "Todo Verde", desc: "Un mes con todos tus hábitos en su objetivo", reward: 250, check: lg_todoVerde },
  { id: "mes-perfecto", icon: "🏁", nombre: "Mes Perfecto", desc: "Cumple el 100% de tus objetivos del mes", reward: 300, check: lg_mesPerfecto },
  { id: "meta-anual", icon: "🏆", nombre: "Meta Anual", desc: "Llega al 100% de tu meta de ahorro del año", reward: 500, check: lg_metaAnual },
  { id: "buen-amigo", icon: "🤝", nombre: "Buen Amigo", desc: "Ponte al día con 10 personas de Relaciones en un mes", reward: 100, check: lg_buenAmigo },
  { id: "embajador", icon: "📤", nombre: "Embajador", desc: "Comparte tu mes o tu álbum 3 veces", reward: 100, check: s => lg_compartidos(s) >= 3 },
  { id: "en-equipo", icon: "🤝", nombre: "En Equipo", desc: "Logra un objetivo en conjunto con tus amigos", reward: 150, check: s => lg_juntos(s) >= 1 },
  { id: "primera-alcancia", icon: "🐷", nombre: "Primera alcancía", desc: "Llena tu primera alcancía en Finanzas", reward: 60, check: s => typeof alcCumplidas === "function" && alcCumplidas(s) >= 1 },
  { id: "memoria-elefante", icon: "🐘", nombre: "Memoria de elefante", desc: "Guarda 30 datos en tu memoria", reward: 80, check: s => typeof memoriaGuardadas === "function" && memoriaGuardadas(s).length >= 30 },   // v157
  { id: "rompecabezas", icon: "🧩", nombre: "Rompecabezas", desc: "Arma tu primer cuadro completo en Memoria de elefante", reward: 100, check: s => typeof pzCompletos === "function" && pzCompletos(s) >= 1 },   // v160
  { id: "ultimo-bocado", icon: "🍪", nombre: "Hasta el último bocado", desc: "Termina una tarea que partiste en bocados", reward: 80, check: s => typeof partidasTerminadas === "function" && partidasTerminadas(s) >= 1 },   // v162 · bocados.js
  // v156 · tus deudas (deudas.js): saldar la primera y, después, quedar sin ninguna
  // privada: solo en tu vitrina (tus amigos no la ven al visitarte, ni cuenta en tu número público de medallas)
  { id: "deuda-saldada", icon: "💳", nombre: "Primera deuda saldada", desc: "Salda tu primera deuda en Finanzas", reward: 60, privada: true, check: s => typeof deudasSaldadas === "function" && deudasSaldadas(s) >= 1 },
  { id: "sin-deudas", icon: "🕊️", nombre: "Sin deudas", desc: "Salda todas las deudas que anotaste en Finanzas", reward: 150, privada: true, check: s => typeof deudasSaldadas === "function" && deudasSaldadas(s) >= 1 && deudasVivas(s).length === 0 },
  // Secretas: se ven como ??? hasta ganarlas
  { id: "buho", icon: "🦉", nombre: "Búho", desc: "Cerraste tu día entre las 23:55 y las 23:59", reward: 77, secreta: true, check: lg_buho },
  { id: "aniversario", icon: "🎂", nombre: "Aniversario", desc: "Cumpliste un año usando Rumbo", reward: 365, secreta: true, check: lg_aniversario },
  { id: "anio-nuevo", icon: "🎇", nombre: "Año Nuevo con Rumbo", desc: "Abriste tu día el 1 de enero", reward: 101, secreta: true, check: lg_anioNuevo },
  { id: "remontada", icon: "🔁", nombre: "Remontada", desc: "Volviste a una racha de 7 días después de haberla perdido", reward: 70, secreta: true, check: lg_remontada },
];
/* Registrar en BADGES (una vez): logros simples y cada nivel de las series */
(function registrarLogros() {
  if (typeof BADGES === "undefined" || BADGES.some(b => b.id === "centenario")) return;
  const i = BADGES.findIndex(b => b.id === "elefante-domado");
  if (i >= 0) BADGES.splice(i, 1);   // pasa a ser el bronce de su serie
  LOGROS.forEach(b => BADGES.push(b));
  SERIES.forEach(se => se.niveles.forEach(([n, reward], k) => BADGES.push({
    id: idNivel(se, k), icon: se.icon, nombre: se.nombre + (k ? " · " + MEDALLAS["bpo"[k]].n : ""), desc: se.desc(n), reward, serie: se.id, nivel: k,
    check: s => { try { return se.metrica(s) >= n; } catch (e) { return false; } },
  })));
})();

/* Compartir (informe del mes/año): hito para la insignia Embajador */
function registrarCompartido(motivo) {
  if (typeof ledgerRegistrar !== "function") return;
  ledgerRegistrar(STATE, "hito:compartir:" + uid(), 0, 0, motivo || "Compartiste tu mes");
  saveState();
}

function totalInsignias() { return BADGES.length; }

/* -------- Títulos que piden una insignia -------- */
const TITULOS_LOGRO = [
  { id: "tit-madrugador", nombre: "El Madrugador", icon: "🌅", costo: 300, requiere: "madrugador" },
  { id: "tit-estratega", nombre: "Estratega", icon: "♟️", costo: 400, requiere: "estratega" },
  { id: "tit-domador", nombre: "Domador de Elefantes", icon: "🎪", costo: 500, requiere: "elefante-domado-p" },
  { id: "tit-lector", nombre: "Lector Voraz", icon: "📚", costo: 400, requiere: "biblioteca-p" },
];
(function registrarTitulos() { if (typeof TITULOS !== "undefined" && !TITULOS.some(t => t.id === "tit-madrugador")) TITULOS.push(...TITULOS_LOGRO); })();
function requisitoTitulo(it) { return !it.requiere || (STATE.gamif.badges || []).includes(it.requiere); }
function nombreRequisito(it) { const b = findBadge(it.requiere); return b ? b.nombre : it.requiere; }
