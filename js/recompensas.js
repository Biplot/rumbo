/* ============================================================
   RUMBO · Recompensas: rangos (XP), insignias y tienda de cosméticos
   ============================================================ */

/* -------- Rangos (Set A · Alto Valor) -------- */
const RANGOS = [
  { min: 0, nombre: "Aprendiz", icon: "🌱", color: "#7a8ca0" },
  { min: 300, nombre: "Constante", icon: "🔥", color: "#FF6B4A" },
  { min: 900, nombre: "Enfocado", icon: "⚡", color: "#17C3B2" },
  { min: 2000, nombre: "Imparable", icon: "🚀", color: "#3ee0cf" },
  { min: 4000, nombre: "Maestro", icon: "🏔️", color: "#17C3B2" },
  { min: 7000, nombre: "Élite", icon: "💎", color: "#8FF3E8" },
  { min: 12000, nombre: "Alto Valor", icon: "👑", color: "#FFC24A" },
];
function rankFor(xp) {
  let cur = RANGOS[0], next = null;
  for (let i = 0; i < RANGOS.length; i++) {
    if (xp >= RANGOS[i].min) { cur = RANGOS[i]; next = RANGOS[i + 1] || null; }
  }
  return { cur, next, idx: RANGOS.indexOf(cur) };
}

/* -------- Helpers para condiciones de insignias -------- */
function g_ahorroAcum(s) { return datosAnio(s, anioActual()).finanzas.meses.reduce((a, m) => a + ((m.ingreso || 0) - (m.gasto || 0)), 0); }
function g_pesoActual(s) { return pesoActualGlobal(s); }
function g_habitMarks(s) { let c = 0; for (const k in s.habitos.log) { const mm = s.habitos.log[k]; for (const h in mm) c += Object.keys(mm[h]).length; } return c; }
function g_ritualesHechos(s) { return Object.values(s.ritual.dias).filter(d => d.hecho).length; }
function g_sapos(s) { return Object.values(s.ritual.dias).filter(d => d.cierre && d.cierre.sapo).length; }
function g_diasEntren(s) { return aniosConDatos(s).reduce((t, y) => t + datosAnio(s, y).salud.meses.reduce((a, m) => a + (m.diasEntren || 0), 0), 0); }
/* Semana Perfecta: en alguna semana ISO reciente, todos los hábitos (no mensuales,
   no pausados) cumplieron su objetivo. Ver semanaPerfecta() en habitos-motor.js */
function g_semanaPerfecta(s) {
  let l = hmLunes(hmHoy());
  for (let i = 0; i < 9; i++, l = hmAdd(l, -7)) if (semanaPerfecta(s, l)) return true;
  return false;
}

/* -------- Insignias (solo se ganan) -------- */
const BADGES = [
  { id: "primer-paso", icon: "🔥", nombre: "Primer Paso", desc: "Cierra tu primer día", reward: 20, check: s => Object.values(s.ritual.dias).some(d => d.cerrado) },
  { id: "semana-fuego", icon: "🔥", nombre: "Semana de Fuego", desc: "7 días cerrados seguidos", reward: 50, check: () => computeClosedStreak() >= 7 },
  { id: "inquebrantable", icon: "💠", nombre: "Inquebrantable", desc: "30 días cerrados seguidos", reward: 150, check: () => computeClosedStreak() >= 30 },
  { id: "madrugador", icon: "🌅", nombre: "Madrugador", desc: "Completa 10 rituales de apertura", reward: 40, check: s => g_ritualesHechos(s) >= 10 },
  { id: "cazador-sapos", icon: "🍪", nombre: "Bocado a Bocado", desc: "Completa 10 primeros bocados", reward: 50, check: s => g_sapos(s) >= 10 },
  { id: "semana-perfecta", icon: "📊", nombre: "Semana Perfecta", desc: "Todos tus hábitos cumplen su objetivo en una semana", reward: 60, check: s => g_semanaPerfecta(s) },
  { id: "centurion", icon: "🎖️", nombre: "Centurión", desc: "Marca 100 hábitos", reward: 40, check: s => g_habitMarks(s) >= 100 },
  { id: "primer-peso", icon: "💰", nombre: "Primer Peso", desc: "Registra tu primer ahorro mensual", reward: 20, check: s => aniosConDatos(s).some(y => datosAnio(s, y).finanzas.meses.some(m => (m.ingreso || 0) - (m.gasto || 0) > 0)) },
  { id: "medio-camino", icon: "💵", nombre: "A Medio Camino", desc: "Llega al 50% de tu meta anual", reward: 80, check: s => { const meta = datosAnio(s, anioActual()).finanzas.metaAnual; return meta > 0 && g_ahorroAcum(s) >= meta * 0.5; } },
  { id: "pagina-uno", icon: "📖", nombre: "Página Uno", desc: "Termina tu primer libro", reward: 20, check: s => s.lecturas.some(l => l.estado === "terminado") },
  { id: "devorador", icon: "📚", nombre: "Devorador de Libros", desc: "Termina 3 libros", reward: 60, check: s => s.lecturas.filter(l => l.estado === "terminado" && !l.antes).length >= 3 },
  { id: "peso-pluma", icon: "⚖️", nombre: "Peso Pluma", desc: "Alcanza tu peso objetivo", reward: 100, check: s => { const p = g_pesoActual(s); return p != null && p <= s.salud.pesoObjetivo; } },
  { id: "mes-redondo", icon: "🗓️", nombre: "Mes Redondo", desc: "Abre y cierra el mismo mes", reward: 100, check: s => g_mesesRedondos(s).length >= 1 },
  { id: "semana-redonda", icon: "📅", nombre: "Semana Redonda", desc: "Planifica y cierra la misma semana", reward: 75, check: s => g_semanasRedondas(s).length >= 1 },
  { id: "cuatro-semanas", icon: "📆", nombre: "4 Semanas Seguidas", desc: "Planifica y cierra 4 semanas seguidas", reward: 200, check: s => g_semanasSeguidas(s, 4) },
  { id: "explorador", icon: "🧭", nombre: "Explorador", desc: "Completa tus primeros pasos en Rumbo", reward: 100, check: s => typeof usaPrimeraSemana === "function" && usaPrimeraSemana(s) ? primeraSemanaCompleta(s) : typeof misionCompleta === "function" && misionCompleta(s) },
  { id: "estratega", icon: "♟️", nombre: "Estratega", desc: "Haz tu primera revisión trimestral", reward: 100, check: s => g_trimestresCerrados(s) >= 1 },
  { id: "trimestre-rumbo", icon: "🧭", nombre: "Trimestre con Rumbo", desc: "3 meses seguidos abiertos y cerrados", reward: 250, check: s => g_trimestreConRumbo(s) },
  { id: "guerrero", icon: "💪", nombre: "Guerrero", desc: "Acumula 50 días entrenados", reward: 60, check: s => g_diasEntren(s) >= 50 },
  { id: "elefante-domado", icon: "🎪", nombre: "Elefante Domado", desc: "Completa una tarea que habías postergado 3 veces o más", reward: 50, check: s => tmElefanteDomado(s) },
];
function findBadge(id) { return BADGES.find(b => b.id === id); }

/* Revisa y otorga insignias nuevas (se llama en cada render) */
function checkBadges() {
  const g = STATE.gamif; g.badges = g.badges || [];
  let gained = 0, count = 0, last = "";
  const nuevas = [];
  BADGES.forEach(b => {
    if (g.badges.includes(b.id)) return;
    let ok = false; try { ok = b.check(STATE); } catch (e) { ok = false; }
    if (ok) {
      g.badges.push(b.id);
      // La recompensa sale de su movimiento "insignia:<id>": nunca se paga dos veces
      if (registrarMovimiento("insignia:" + b.id, b.reward || 0, b.reward || 0, "Insignia " + b.nombre, true)) gained += b.reward || 0;
      count++; last = b.nombre; nuevas.push(b.id);
    }
  });
  if (typeof avisarElefantes === "function") avisarElefantes();   // 🐘 tipos de elefante que se ganan
  if (typeof avisarAvatares === "function") avisarAvatares();     // 🎭 avatares de la manada que se ganan
  if (count > 0) {
    saveState(); refreshPts();
    // El momento de ganar (cielo.js): al cerrar el día, o un aviso que se toca para ver la medalla
    const anunciadas = typeof anunciarInsignias === "function" && anunciarInsignias(nuevas);
    if (gained > 0 && !anunciadas) toast(count === 1 ? `🏅 ${last} · +${gained} ⭐` : `🏅 ${count} insignias · +${gained} ⭐`);
  }
}

/* -------- Tienda de cosméticos -------- */
const TITULOS = [
  { id: "tit-constructor", nombre: "Constructor", icon: "🛠️", costo: 300 },
  { id: "tit-enfocado", nombre: "El Enfocado", icon: "🎯", costo: 250 },
  { id: "tit-imparable", nombre: "Imparable", icon: "🚀", costo: 450 },
  { id: "tit-altovalor", nombre: "Alto Valor", icon: "👑", costo: 700 },
];
const DETALLES = [
  { id: "det-confeti", nombre: "Confeti al cerrar el día", icon: "🎉", costo: 350, key: "confeti" },
  { id: "det-acento-oro", nombre: "Acento Oro", icon: "🟡", costo: 200, key: "acento", value: "#FFC24A" },
  { id: "det-acento-neon", nombre: "Acento Neón", icon: "💗", costo: 200, key: "acento", value: "#FF4FD8" },
  { id: "det-acento-verde", nombre: "Acento Verde", icon: "🟢", costo: 200, key: "acento", value: "#3BE38B" },
];
function findCosmetic(id) { return TITULOS.concat(DETALLES, typeof COSMETICOS !== "undefined" ? COSMETICOS : [], typeof CUARTO_TIENDA !== "undefined" ? CUARTO_TIENDA : []).find(c => c.id === id); }
function esDelCuarto(it) { return typeof CUARTO_TIENDA !== "undefined" && CUARTO_TIENDA.includes(it); }
function isOwned(id) {
  if (id === "mar-diamante" && (STATE.gamif.xp || 0) >= 7000) return true;   // 💎 llega con el rango Élite, no se compra
  return (STATE.gamif.owned || []).includes(id);
}

function buyItem(id) {
  const it = findCosmetic(id); if (!it || isOwned(id) || it.rango) return;
  if (typeof requisitoTitulo === "function" && !requisitoTitulo(it)) return toast("Primero gana la insignia que pide este título", true);
  recalcGamif(STATE);   // valida contra el saldo derivado del ledger
  if (STATE.gamif.puntos < it.costo) return toast("Te faltan " + (it.costo - STATE.gamif.puntos) + " ⭐", true);
  if (!confirm(`¿Comprar "${it.nombre}" por ${it.costo} estrellas?\nTe quedarán ${STATE.gamif.puntos - it.costo}.`)) return;
  const res = ledgerComprar(STATE, id, it.costo);
  if (!res.ok) return res.yaTenia ? rerender() : toast("Te faltan " + res.falta + " ⭐", true);
  if (esDelCuarto(it)) cuartoComprado(it);
  if (it.key === "acuario") { saveState(); updateTopbar(); rerender(); return toast("🐠 El acuario del mes: ya está en Salud. Cada día que cumples tu meta llega un pez"); }
  if (it.key === "bidon") { saveState(); updateTopbar(); rerender(); if (typeof openBidonForm === "function" && AMIGOS.lista && (AMIGOS.lista.amigos || []).length) { closeModal(); setTimeout(() => openBidonForm([]), 200); } return toast("💧 El bidón es tuyo: ármalo con tus amigos (en «Tu agua» o en Amigos)"); }
  if (it.key === "alcancia") { saveState(); updateTopbar(); rerender(); return toast(`🐷 ${it.nombre.replace("Alcancía: ", "")}: elígelo al crear o editar una alcancía en Finanzas`); }
  if (it.key === "moneda" && typeof eqCos === "function") { eqCos().moneda = it.value; saveState(); updateTopbar(); rerender(); return toast(`🪙 ${it.nombre}: ya caen en tus alcancías`); }
  if ((it.key === "foco" || it.key === "foco-sonido") && typeof focoGuardarPref === "function") { focoGuardarPref(STATE, it.key === "foco" ? { estilo: it.value } : { sonido: it.value }); saveState(); updateTopbar(); rerender(); return toast(`⏱️ ${it.nombre.replace(/^(Foco|Sonido): /, "")}: lo tienes la próxima vez que te enfoques`); }   // foco.js
  if (it.key === "bocado" && typeof eqCos === "function") { eqCos().bocado = it.value; saveState(); updateTopbar(); rerender(); return toast(`🍪 ${it.nombre}: la verás al completar tu primer bocado (cámbiala en Cuenta › Apariencia)`); }   // bocados.js: se usa al tiro
  if (it.key === "rueda" && typeof eqCos === "function") { eqCos().rueda = it.value; saveState(); updateTopbar(); rerender(); return toast(`🧭 ${it.nombre.replace("Rueda: ", "")}: ya la ves en la Rueda de la vida`); }   // rueda.js
  if (it.key === "biblioteca" && typeof eqCos === "function") { eqCos().biblioteca = it.value; saveState(); updateTopbar(); rerender(); return toast(`📚 ${it.nombre.replace("Biblioteca: ", "")}: ya la ves en Lecturas`); }   // biblioteca.js: se usa al tiro
  if (it.key === "jardin" && typeof eqCos === "function") { eqCos().jardin = it.value; saveState(); updateTopbar(); rerender(); return toast(`${it.grupo === "jardin-especial" ? "🚀" : "🌱"} ${it.nombre.replace("Jardín: ", "")}: ya lo ves en Hábitos`); }   // jardin.js: se usa al tiro
  if ((it.key === "agua" || it.key === "sabor") && typeof eqCos === "function") { eqCos()[it.key] = it.value; saveState(); updateTopbar(); rerender(); return toast(`💧 ${it.nombre}: ya la ves en «Agua de hoy»`); }   // agua.js: se usa al tiro
  saveState(); updateTopbar(); rerender();
  toast(esDelCuarto(it) ? `${it.pared ? "🎨" : it.icon} ${it.nombre}: ${it.pared ? "el cuarto de tu elefante quedó pintado" : "ya está en el cuarto de tu elefante"}` : "🛍️ " + it.nombre + " desbloqueado");
}

/* Tarjeta de cosmético (usada en la Tienda) */
function cosmeticCard(it) {
  const owned = isOwned(it.id), eq = isEquipped(it);
  return `<div class="card">
    <div class="row" style="gap:10px"><span style="font-size:24px">${it.icon}</span>
      <div style="flex:1"><div class="card__title" style="font-size:14px">${it.nombre}</div>
        <div class="text-xs muted">${owned ? "Desbloqueado" : it.costo + " ⭐"}</div></div></div>
    ${it.requiere && !owned ? `<div class="text-xs muted mt-8">${requisitoTitulo(it) ? "✓" : "🔒"} Requiere la insignia ${escapeHtml(nombreRequisito(it))}</div>` : ""}
    <div class="mt-8">${owned
      ? `<button class="btn ${eq ? "btn--soft" : "btn--cian"} btn-block" data-action="cos-equip" data-id="${it.id}">${eq ? "✓ Equipado — quitar" : "Equipar"}</button>`
      : it.requiere && !requisitoTitulo(it) ? `<button class="btn btn--soft btn-block" disabled>Comprar · ${it.costo} ⭐</button>`
      : botonCompra(it.costo, `data-action="cos-buy" data-id="${it.id}"`)}</div>
  </div>`;
}
function equipItem(id) {
  const it = findCosmetic(id); if (!it || !isOwned(id)) return;
  const eq = STATE.gamif.equipped;
  if (typeof COSMETICOS !== "undefined" && COSMETICOS.includes(it)) equipCosmetico(it);
  else if (esDelCuarto(it)) equipCuarto(it);
  else if (TITULOS.includes(it)) { eq.titulo = (eq.titulo === id ? null : id); }
  else if (it.key === "confeti") { eq.confeti = !eq.confeti; }
  else if (it.key === "acento") { eq.acento = (eq.acento === it.value ? null : it.value); }
  applyCosmetics(); saveState(); rerender();
}
function isEquipped(it) {
  const eq = STATE.gamif.equipped;
  if (typeof COSMETICOS !== "undefined" && COSMETICOS.includes(it)) return cosActivo(it.id);
  if (esDelCuarto(it)) return cuartoActivo(it.id);
  if (TITULOS.includes(it)) return eq.titulo === it.id;
  if (it.key === "confeti") return !!eq.confeti;
  if (it.key === "acento") return eq.acento === it.value;
  return false;
}

/* Aplica cosméticos globales (acento) */
function applyCosmetics() {
  const eq = (STATE.gamif && STATE.gamif.equipped) || {};
  const root = document.documentElement;
  if (eq.acento) root.style.setProperty("--coral", eq.acento);
  else root.style.removeProperty("--coral");
  if (typeof applyCosmeticos2 === "function") applyCosmeticos2();
}

/* Confeti (detalle equipable) */
function launchConfetti() {
  const colors = ["#17C3B2", "#FF6B4A", "#FFC24A", "#8FF3E8", "#FF4FD8"];
  for (let i = 0; i < 48; i++) {
    const c = document.createElement("div");
    c.className = "confetti-bit";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = (Math.random() * 0.35).toFixed(2) + "s";
    c.style.transform = `rotate(${Math.floor(Math.random() * 360)}deg)`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 2800);
  }
}

/* ============================================================
   Página Recompensas
   ============================================================ */
/* Recompensas (v95): tu rango y tus monedas arriba, y la Tienda abajo. Tu elefante y su cuarto viven en Tu casa,
   y tus medallas en Tu vitrina (las dos puertas de la barra de arriba). */
function renderRecompensas() {
  const g = STATE.gamif;
  const { cur, next, idx } = rankFor(g.xp || 0);
  const prog = next ? Math.min(100, Math.round(((g.xp - cur.min) / (next.min - cur.min)) * 100)) : 100;
  const falta = next ? (next.min - g.xp) : 0;
  // La escalera de rangos, en puntos bajo la barra (cada uno dice su rango al pasar el dedo o el mouse)
  const escalera = RANGOS.map((r, i) => {
    const estado = i < idx ? "logrado" : (i === idx ? "actual" : "bloqueado");
    return `<i class="rank-punto ${estado}" title="${r.nombre} · ${r.min.toLocaleString("es-CL")} XP" aria-label="${r.nombre}${i === idx ? " (tu rango)" : ""}"></i>`;
  }).join("");
  return `
  <div class="card rango-card" data-tour="rango">
    <div class="rango-card__cab">
      <span class="rango-card__ico" aria-hidden="true">${cur.icon}</span>
      <div class="rango-card__tx"><div class="rango-card__eti">Rango ${idx + 1} de ${RANGOS.length}</div>
        <div class="rango-card__n">${cur.nombre}</div><div class="text-sm muted">${(g.xp || 0).toLocaleString("es-CL")} XP · nunca baja</div></div>
      <div class="rango-card__saldo"><b>${(g.puntos || 0).toLocaleString("es-CL")} ⭐</b><small>para gastar</small></div>
    </div>
    <div class="bar mt-16"><div class="bar__fill" style="width:${prog}%"></div></div>
    <div class="rango-card__pie"><span class="rank-ladder" role="list" aria-label="Escalera de rangos">${escalera}</span>
      <span class="text-xs muted">${next ? `${next.icon} ${next.nombre} · faltan ${falta.toLocaleString("es-CL")} XP` : "¡Rango máximo! 👑"}</span></div>
  </div>
  ${recompTabsHtml()}`;
}
/* v154 · Recompensas en tres pestañas: la Tienda, tu elefante (su casa y tu vitrina) y lo que ya tienes */
let RECOMP_TAB = "tienda";
const RECOMP_TABS = [["tienda", "Tienda"], ["elefante", "Tu elefante"], ["tuyo", "Lo tuyo"]];
function recompTabsHtml() {
  const tab = RECOMP_TABS.some(([id]) => id === RECOMP_TAB) ? RECOMP_TAB : "tienda";
  const tabs = `<div class="filtros recomp-tabs mt-16" role="tablist" aria-label="Recompensas">${RECOMP_TABS.map(([id, l]) =>
    `<button role="tab" aria-selected="${id === tab}" class="${id === tab ? "is-active" : ""}" data-action="recomp-tab" data-v="${id}">${l}</button>`).join("")}</div>`;
  if (tab === "tuyo") return tabs + `<div class="mt-16">${typeof renderApariencia === "function" ? renderApariencia() : ""}</div>`;
  if (tab === "elefante") {
    const propio = ((STATE.gamif.equipped || {}).ele || {}).nombre, nom = propio ? escapeHtml(propio) : "Tu elefante";
    return tabs + `<div class="card mt-16 recomp-ele">
        <div class="recomp-ele__fig">${typeof elefanteSVG === "function" ? elefanteSVG() : ""}</div>
        <div><div class="card__title">${nom} y su casa</div>
          <p class="text-sm soft mt-8">Su ropa y sus muebles se compran en su casa, viendo cómo quedan. Con tus ⭐ también le cambias el tipo de elefante.</p>
          <button class="btn btn--primary mt-16" data-action="lugar-entrar" data-ruta="cuarto">Entrar a su casa</button></div></div>
      <div class="card mt-16 recomp-ele">
        <div><div class="card__title">🏅 Tu vitrina</div>
          <p class="text-sm soft mt-8">Tus medallas, en el cielo. Cada una cuenta algo que lograste.</p>
          <button class="btn btn--soft mt-16" data-action="lugar-entrar" data-ruta="cielo">Ver tu vitrina</button></div></div>`;
  }
  return tabs + tiendaHtml();
}

/* Helpers para mostrar lo equipado en Inicio */
function tituloEquipado() { const id = STATE.gamif.equipped.titulo; return id ? TITULOS.find(t => t.id === id) : null; }
/* La medalla que luces en tu perfil: la primera de tu repisa (antes se elegía con «Destacar») */
function insigniaDestacada() {
  const id = typeof repisaElegida === "function" && repisaElegida(STATE) ? repisaIds(STATE)[0] : STATE.gamif.equipped.insignia;
  return id ? findBadge(id) : null;
}
