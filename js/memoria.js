/* ============================================================
   RUMBO · 🐘 Memoria de elefante (v157)
   Tu elefante te cuenta un dato curioso cada día. Al abrir tu día aparece en Inicio (con «por qué te importa»
   y tus números cuando se puede) y la sección guarda todo: el dato del día, los temas, tu memoria (lo que viste
   y lo que guardaste) y la serie de la semana.
   - Los datos (assets/memoria/datos.json, se carga cuando hace falta) están escritos de antemano y revisados,
     con su fuente: 364 (un año, 26 por tema en 14 temas) y 44 «¿Verdadero o falso?». No se generan en el momento.
   - Qué toca cada día (memoriaElegir): de lunes a viernes, la serie de la semana (un tema que rota); martes y
     jueves, un «¿Verdadero o falso?»; el fin de semana, una mezcla con más de lo que usas (Finanzas → plata,
     Lecturas → palabras, Salud → cuerpo, Hábitos → mente). Un dato no se repite en el año; los temas se apagan.
   - Sin estrellas por leer (la curiosidad no se paga): medallas «Curioso» (bronce, plata y oro por días con dato)
     y «Memoria de elefante» (30 guardados).
   Datos: STATE.memoria = { dias: { fecha: id }, guardadas: { id: ts }, quitadas: { id: ts }, vf: { id: respuesta },
     off: [temas], inicio (la tarjeta en Inicio), oculto (fecha en que la cerraste), ts }. Fusión: memoriaMerge (store.js).
   Pruebas: tests/memoria.test.mjs y tests/e2e/memoria.cjs.
   ============================================================ */
const MEMORIA_TEMAS = [
  { id: "elefantes", n: "Elefantes", c: "#7C91AB" },
  { id: "animales", n: "Animales", c: "#2F9E74" },
  { id: "espacio", n: "El espacio", c: "#3949C9" },
  { id: "planeta", n: "Planeta y naturaleza", c: "#2C8FC0" },
  { id: "historia", n: "Historia", c: "#B5651D" },
  { id: "ia", n: "Inteligencia artificial", c: "#8E5BD6" },
  { id: "tecnologia", n: "Tecnología e inventos", c: "#546E7A" },
  { id: "cuerpo", n: "Cuerpo y salud", c: "#E8606B", sec: "salud" },
  { id: "mente", n: "Mente y hábitos", c: "#D9922B", sec: "habitos" },
  { id: "plata", n: "Plata", c: "#B07A12", sec: "finanzas" },
  { id: "palabras", n: "Palabras y aprender", c: "#5B6BD6", sec: "lecturas" },
  { id: "chile", n: "Chile", c: "#B23A48" },
  { id: "arte", n: "Arte y cultura", c: "#D9603B" },
  { id: "comida", n: "Comida", c: "#6DA34D" },
];
const MEMORIA_MEDALLA = 30;   // guardados para la medalla «Memoria de elefante»
let MEMORIA_LIB = null, MEMORIA_CARGANDO = null;

/* -------- La biblioteca -------- */
function memoriaUsar(lib) { MEMORIA_LIB = lib && Array.isArray(lib.datos) ? lib : null; return MEMORIA_LIB; }
function memoriaCargar() {
  if (MEMORIA_LIB) return Promise.resolve(MEMORIA_LIB);
  if (MEMORIA_CARGANDO || typeof fetch !== "function") return MEMORIA_CARGANDO || Promise.resolve(null);
  MEMORIA_CARGANDO = fetch("assets/memoria/datos.json?v=1").then(r => r.ok ? r.json() : null).then(j => memoriaUsar(j)).catch(() => null)
    .then(lib => { MEMORIA_CARGANDO = null; if (lib && typeof CURRENT !== "undefined" && (CURRENT === "inicio" || CURRENT === "memoria") && typeof rerender === "function") rerender(); return lib; });
  return MEMORIA_CARGANDO;
}
function memoriaItem(id, lib) { lib = lib || MEMORIA_LIB; if (!lib) return null; return lib.datos.find(d => d.id === id) || (lib.vf || []).find(v => v.id === id) || null; }
function memoriaTema(id) { return MEMORIA_TEMAS.find(t => t.id === id) || MEMORIA_TEMAS[0]; }

/* -------- Los datos de la persona -------- */
function memoriaDatos(S) {
  S = S || (typeof STATE !== "undefined" ? STATE : null);
  if (!S) return { dias: {}, guardadas: {}, quitadas: {}, vf: {}, off: [], inicio: true, oculto: "", ts: 0 };
  const M = S.memoria;
  if (!M || typeof M !== "object") S.memoria = { dias: {}, guardadas: {}, quitadas: {}, vf: {}, off: [], inicio: true, oculto: "", ts: 0 };
  ["dias", "guardadas", "quitadas", "vf"].forEach(k => { if (!S.memoria[k] || typeof S.memoria[k] !== "object" || Array.isArray(S.memoria[k])) S.memoria[k] = {}; });
  if (!Array.isArray(S.memoria.off)) S.memoria.off = [];
  return S.memoria;
}
function memoriaGuardada(id, S) { const M = memoriaDatos(S); return (+M.guardadas[id] || 0) > (+M.quitadas[id] || 0); }
function memoriaGuardadas(S) { const M = memoriaDatos(S); return Object.keys(M.guardadas).filter(id => memoriaGuardada(id, S)).sort((a, b) => M.guardadas[b] - M.guardadas[a]); }
function memoriaDias(S) { return Object.keys(memoriaDatos(S).dias).length; }
function memoriaGuardar(id, si, S) { const M = memoriaDatos(S), t = Date.now(); if (si) M.guardadas[id] = Math.max(t, (+M.quitadas[id] || 0) + 1); else M.quitadas[id] = Math.max(t, (+M.guardadas[id] || 0) + 1); M.ts = t; }
/* Los temas que ves (si apagas todos, se ven todos) */
function memoriaTemasOn(S) { const off = new Set(memoriaDatos(S).off); const on = MEMORIA_TEMAS.filter(t => !off.has(t.id)).map(t => t.id); return on.length ? on : MEMORIA_TEMAS.map(t => t.id); }

/* -------- Qué toca hoy -------- */
const memDow = iso => (new Date(iso + "T12:00:00").getDay() + 6) % 7;   // 0 = lunes
function memoriaEsVF(iso) { const d = memDow(iso); return d === 1 || d === 3; }   // martes y jueves
/* El tema de la semana: rota por los temas que ves, una semana cada uno */
function memoriaSemanaTema(S, iso) {
  const on = memoriaTemasOn(S), lunes = typeof agLunes === "function" ? agLunes(iso) : iso;
  const n = Math.floor(Date.UTC(+lunes.slice(0, 4), +lunes.slice(5, 7) - 1, +lunes.slice(8, 10)) / 6048e5);
  return on[((n % on.length) + on.length) % on.length];
}
function memHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/* Lo visto en el último año (no se repite) */
function memoriaVistos(S, iso) {
  const M = memoriaDatos(S), desde = (() => { const d = new Date(iso + "T12:00:00"); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 10); })();
  return new Set(Object.entries(M.dias).filter(([f]) => f > desde && f < iso).map(([, id]) => id));
}
/* Más de lo que usas: el fin de semana pesan doble los temas de tus secciones */
function memoriaPeso(t, S) { const m = memoriaTema(t); return m.sec && typeof seccionTuya === "function" && seccionTuya(m.sec, S) ? 3 : 1; }
function memoriaElegir(S, iso, lib) {
  lib = lib || MEMORIA_LIB; if (!lib) return null;
  const M = memoriaDatos(S), ya = M.dias[iso] && memoriaItem(M.dias[iso], lib); if (ya) return ya;
  const on = new Set(memoriaTemasOn(S)), vistos = memoriaVistos(S, iso), dow = memDow(iso);
  // martes y jueves, un «¿Verdadero o falso?» mientras queden sin ver (son menos que los días del año: después, un dato)
  const vfQuedan = (lib.vf || []).some(x => on.has(x.tema) && !vistos.has(x.id));
  const base = memoriaEsVF(iso) && vfQuedan ? lib.vf : lib.datos;
  let pool = base.filter(x => on.has(x.tema) && !vistos.has(x.id));
  if (!pool.length) pool = base.filter(x => on.has(x.tema));   // ya viste todo de tus temas: se repite lo más antiguo
  if (!pool.length) pool = base;
  if (dow <= 4) {   // la serie de la semana
    const tema = memoriaSemanaTema(S, iso), deTema = pool.filter(x => x.tema === tema);
    if (deTema.length) return deTema[memHash(iso) % deTema.length];
  }
  const pesos = pool.map(x => memoriaPeso(x.tema, S)), total = pesos.reduce((a, b) => a + b, 0);
  let r = memHash(iso + "·" + dow) % total;
  for (let i = 0; i < pool.length; i++) { r -= pesos[i]; if (r < 0) return pool[i]; }
  return pool[0];
}
/* El de hoy queda anotado (cuenta para la medalla «Curioso» y no se repite en el año) */
function memoriaHoy(S, iso, lib) {
  const x = memoriaElegir(S, iso, lib); if (!x) return null;
  const M = memoriaDatos(S); if (M.dias[iso] !== x.id) { M.dias[iso] = x.id; M.ts = Date.now(); if (S === (typeof STATE !== "undefined" ? STATE : null) && typeof saveState === "function") saveState(); }
  return x;
}
/* La serie de la semana: cuántos de sus 5 días ya pasaron con dato */
function memoriaSerie(S, iso) {
  const tema = memoriaSemanaTema(S, iso), lunes = typeof agLunes === "function" ? agLunes(iso) : iso, M = memoriaDatos(S);
  let n = 0; for (let k = 0; k < 5; k++) { const f = typeof agSumar === "function" ? agSumar(lunes, k) : lunes; if (f <= iso && M.dias[f]) n++; }
  return { tema, n };
}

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

/* -------- La tarjeta en Inicio (al abrir tu día) -------- */
function memoriaNombreEle() { const n = (((STATE.gamif || {}).equipped || {}).ele || {}).nombre; return n ? escapeHtml(n) : "Tu elefante"; }
function memoriaCara() { return typeof elefanteCaraSVG === "function" ? `<span class="mem-cara" aria-hidden="true">${elefanteCaraSVG()}</span>` : ""; }   // la misma carita del encabezado
function memoriaFichaHtml(x, op) {
  op = op || {};
  const t = memoriaTema(x.tema), hoy = todayISO(), M = memoriaDatos();
  if (x.a != null) {   // «¿Verdadero o falso?»
    const r = M.vf[x.id], resp = r === true || r === false;
    return `<div class="mem-ficha${op.grande ? " is-grande" : ""}" data-mem="${escapeAttr(x.id)}">
      <div class="mem-tema"><span class="mem-punto" style="background:${t.c}"></span>${escapeHtml(t.n)} · ¿Verdadero o falso?</div>
      <p class="mem-dato">${escapeHtml(x.a)}</p>
      ${resp ? `<div class="mem-res ${r === x.v ? "is-ok" : "is-no"}"><b>${r === x.v ? "¡Bien!" : "Casi."} Es ${x.v ? "verdadero" : "falso"}.</b> ${escapeHtml(x.e)}</div>
        <div class="mem-pie"><span class="mem-fuente">Fuente: ${escapeHtml(x.f)}</span>${memoriaBotones(x, op)}</div>`
        : `<div class="mem-vf"><button type="button" class="btn btn--soft" data-action="mem-vf" data-id="${escapeAttr(x.id)}" data-v="1">Verdadero</button><button type="button" class="btn btn--soft" data-action="mem-vf" data-id="${escapeAttr(x.id)}" data-v="0">Falso</button></div>`}
    </div>`;
  }
  const por = memoriaPor(x), pr = x.prueba && MEMORIA_PRUEBAS[x.prueba];
  return `<div class="mem-ficha${op.grande ? " is-grande" : ""}" data-mem="${escapeAttr(x.id)}">
    <div class="mem-tema"><span class="mem-punto" style="background:${t.c}"></span>${escapeHtml(t.n)}${op.serie ? " · serie de la semana" : ""}</div>
    <p class="mem-dato">${escapeHtml(x.t)}</p>
    ${por ? `<p class="mem-por"><b>Por qué te importa:</b> ${escapeHtml(por)}</p>` : ""}
    ${pr ? `<button type="button" class="btn btn--cian mem-prueba" data-action="mem-prueba" data-v="${escapeAttr(x.prueba)}">Pruébalo hoy · ${pr}</button>` : x.prueba === "cierre" ? `<p class="mem-por">Pruébalo esta noche, en tu cierre del día.</p>` : ""}
    <div class="mem-pie"><span class="mem-fuente">Fuente: ${escapeHtml(x.f)}</span>${memoriaBotones(x, op)}</div>
  </div>`;
}
function memoriaBotones(x, op) {
  const g = memoriaGuardada(x.id);
  return `<span class="mem-bts">${op.grande ? `<button type="button" class="btn-ghost" data-action="mem-compartir" data-id="${escapeAttr(x.id)}">Compartir</button>` : `<button type="button" class="btn-ghost" data-route="memoria">Contar más</button>`}
    <button type="button" class="btn ${g ? "btn--soft" : "btn--primary"} mem-guardar" data-action="mem-guardar" data-id="${escapeAttr(x.id)}" aria-pressed="${g}">${g ? "✓ Guardado" : "Guardar en tu memoria"}</button></span>`;
}
function memoriaInicioHtml() {
  if (typeof STATE === "undefined" || !STATE || typeof dayState !== "function" || dayState() === "por-abrir") return "";
  const M = memoriaDatos(), hoy = todayISO();
  if (M.inicio === false || M.oculto === hoy) return "";
  if (!MEMORIA_LIB) { memoriaCargar(); return ""; }
  const x = memoriaHoy(STATE, hoy); if (!x) return "";
  return `<section class="card mem-card" id="mem-inicio" aria-label="Dato del día">
    <div class="mem-card__cab">${memoriaCara()}<b>${memoriaNombreEle()} te cuenta</b>
      <button type="button" class="icon-btn mem-x" data-action="mem-ocultar" aria-label="Ocultar el dato por hoy">✕</button></div>
    ${memoriaFichaHtml(x, { serie: memDow(hoy) <= 4 && x.tema === memoriaSemanaTema(STATE, hoy) })}
  </section>`;
}

/* -------- La sección -------- */
let MEM_FILTRO = "", MEM_VER = "guardadas";
function renderMemoria() {
  const hoy = todayISO();
  if (!MEMORIA_LIB) { memoriaCargar(); return `<div class="card"><div class="empty">Tu elefante está buscando el dato de hoy…</div></div>`; }
  const x = memoriaHoy(STATE, hoy), M = memoriaDatos(), serie = memoriaSerie(STATE, hoy), st = memoriaTema(serie.tema);
  const guardadas = memoriaGuardadas(), vistas = Object.entries(M.dias).sort((a, b) => b[0].localeCompare(a[0]));
  const lista = (MEM_VER === "guardadas" ? guardadas.map(id => [M.guardadas[id], id]) : vistas.map(([f, id]) => [f, id]))
    .map(([k, id]) => ({ k, x: memoriaItem(id) })).filter(o => o.x && (!MEM_FILTRO || o.x.tema === MEM_FILTRO));
  const fecha = k => typeof k === "string" ? new Date(k + "T12:00").toLocaleDateString("es-CL", { day: "numeric", month: "short" }) : new Date(+k).toLocaleDateString("es-CL", { day: "numeric", month: "short" });
  const fila = o => { const t = memoriaTema(o.x.tema), g = memoriaGuardada(o.x.id);
    return `<div class="mem-fila"><span class="mem-punto" style="background:${t.c}" title="${escapeAttr(t.n)}"></span>
      <span class="mem-fila__t">${escapeHtml(o.x.t || o.x.a)}<small>${escapeHtml(t.n)} · ${fecha(o.k)}</small></span>
      <button type="button" class="icon-btn mem-estrella${g ? " is-on" : ""}" data-action="mem-guardar" data-id="${escapeAttr(o.x.id)}" aria-pressed="${g}" aria-label="${g ? "Quitar de tu memoria" : "Guardar en tu memoria"}">${g ? "★" : "☆"}</button></div>`; };
  const off = new Set(M.off);
  return `<section class="mem-hoy">
    <div class="mem-hoy__ele">${typeof elefanteSVG === "function" ? elefanteSVG() : ""}<span class="mem-globo">${memoriaNombreEle()} te cuenta…</span></div>
    ${x ? memoriaFichaHtml(x, { grande: true, serie: memDow(hoy) <= 4 && x.tema === serie.tema }) : ""}
  </section>
  <div class="grid grid-2 mt-16">
    <div class="card"><div class="card__title" style="font-size:15px">Serie de la semana: <span style="color:${st.c}">${escapeHtml(st.n)}</span></div>
      <p class="text-sm soft mt-8">De lunes a viernes, un dato al día de este tema${memDow(hoy) > 4 ? ". El fin de semana, una mezcla con más de lo que usas." : `. Van ${serie.n} de 5.`}</p></div>
    <div class="card"><div class="card__title" style="font-size:15px">Tu memoria · ${guardadas.length === 1 ? "1 dato guardado" : guardadas.length + " datos guardados"}</div>
      <p class="text-sm soft mt-8">${guardadas.length >= MEMORIA_MEDALLA ? "Ya tienes la medalla «Memoria de elefante»." : `Guarda ${MEMORIA_MEDALLA} para la medalla «Memoria de elefante» (llevas ${guardadas.length}).`} Días con dato: ${memoriaDias()}.</p></div>
  </div>
  <div class="card mt-16">
    <div class="card__head"><div class="card__title">Tu memoria</div>
      <div class="filtros" role="tablist" aria-label="Qué ver"><button role="tab" class="${MEM_VER === "guardadas" ? "is-active" : ""}" aria-selected="${MEM_VER === "guardadas"}" data-action="mem-ver" data-v="guardadas">Guardados (${guardadas.length})</button>
        <button role="tab" class="${MEM_VER === "todo" ? "is-active" : ""}" aria-selected="${MEM_VER === "todo"}" data-action="mem-ver" data-v="todo">Todo lo visto (${vistas.length})</button></div></div>
    <div class="mem-chips"><button type="button" class="chip${MEM_FILTRO ? "" : " is-on"}" data-action="mem-filtro" data-v="">Todos</button>${MEMORIA_TEMAS.map(t =>
      `<button type="button" class="chip${MEM_FILTRO === t.id ? " is-on" : ""}" data-action="mem-filtro" data-v="${t.id}">${escapeHtml(t.n)}</button>`).join("")}</div>
    <div class="mem-lista">${lista.length ? lista.map(fila).join("") : `<div class="empty">${MEM_VER === "guardadas" ? "Todavía no guardas datos. Toca «Guardar en tu memoria» en los que te gusten." : "Aquí quedan los datos que tu elefante te va contando."}</div>`}</div>
  </div>
  <details class="card mt-16 mem-temas"><summary class="card__title" style="font-size:15px">Temas que te interesan</summary>
    <p class="text-sm soft mt-8">Apaga los que no quieras ver. Los de tus secciones aparecen más seguido.</p>
    <div class="mem-temas__l">${MEMORIA_TEMAS.map(t => `<label class="mem-tema-sw"><input type="checkbox" data-action="mem-tema" data-v="${t.id}" ${off.has(t.id) ? "" : "checked"}><span class="mem-punto" style="background:${t.c}"></span>${escapeHtml(t.n)}</label>`).join("")}</div>
    <label class="mem-tema-sw mt-16"><input type="checkbox" data-action="mem-inicio" ${M.inicio === false ? "" : "checked"}>Mostrar el dato del día en Inicio</label>
  </details>
  <p class="text-xs muted mt-16">Los datos los escriben y revisan personas, cada uno con su fuente; no se generan con inteligencia artificial en el momento. Un dato no se repite en el año. Si ves un error, cuéntanos.</p>`;
}

/* -------- Las acciones (app.js las manda aquí) -------- */
function memoriaPintarFicha(id) {
  const x = memoriaItem(id); if (!x) return;
  document.querySelectorAll(`[data-mem="${CSS.escape(id)}"]`).forEach(el => {
    const html = memoriaFichaHtml(x, { grande: el.classList.contains("is-grande"), serie: /serie de la semana/.test(el.textContent) }), v = document.createElement("div");
    v.innerHTML = typeof iconizar === "function" ? iconizar(html) : html; el.replaceWith(v.firstElementChild);
  });
}
function memAccion(a, d, el) {
  if (a === "mem-guardar") {
    const si = !memoriaGuardada(d.id); memoriaGuardar(d.id, si); saveState();
    if (typeof checkBadges === "function") setTimeout(checkBadges, 600);
    if (CURRENT === "memoria") rerender(); else memoriaPintarFicha(d.id);
    return toast(si ? `🐘 Guardado en tu memoria (${memoriaGuardadas().length})` : "Lo quitaste de tu memoria");
  }
  if (a === "mem-vf") { const M = memoriaDatos(); if (M.vf[d.id] == null) { M.vf[d.id] = d.v === "1"; M.ts = Date.now(); saveState(); } return memoriaPintarFicha(d.id); }
  if (a === "mem-ocultar") { const M = memoriaDatos(); M.oculto = todayISO(); M.ts = Date.now(); saveState(); rerender(); return toast("Listo. Mañana, otro dato (este queda en Memoria de elefante)."); }
  if (a === "mem-ver") { MEM_VER = d.v === "todo" ? "todo" : "guardadas"; return rerender(); }
  if (a === "mem-filtro") { MEM_FILTRO = d.v || ""; return rerender(); }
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
    const x = memoriaItem(d.id); if (!x) return;
    const txt = `${x.t || (x.a + " " + (x.v ? "Verdadero." : "Falso.") + " " + x.e)} (Fuente: ${x.f}) · Dato de Memoria de elefante, en Rumbo`;
    if (navigator.share) return navigator.share({ text: txt }).catch(() => {});
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(() => toast("Copiado: pégalo donde quieras"), () => toast("No pude copiarlo", true));
    return toast("No pude compartirlo en este navegador", true);
  }
}
