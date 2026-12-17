/* ============================================================
   RUMBO · 🍪 Partir en bocados y las animaciones del primer bocado (v162)
   ¿Cómo te comes un elefante? Un bocado a la vez. Es opcional: sin partir nada, todo sigue igual que siempre.
   - Una tarea grande (p. ej. «Armar mi CRM») se parte en bocados chicos, de 2 a 8; el primero puede ser una pregunta
     («¿Para qué negocio es?»). Se parte desde una tarea (✎ al tocarla, el chip «¿La partimos?» de una tarea postergada
     3 veces o más, y al posponerla por tercera vez, donde lo ofrece tu elefante) o al abrir tu día («¿Muy grande?
     Pártela en bocados»). Partir una tarea la convierte en su primer bocado.
   - Una tarea partida no vive en un día ni se posterga: el bocado que sigue se sugiere al abrir tu día (un chip
     «🍪 Armar mi CRM, bocado 2 de 6: …») y nunca llena solo tu primer bocado. El que eliges pasa a ser una tarea de ese
     día, enlazada (partidaId, bocadoId); al marcarla, se marca su bocado.
   - En Inicio, «Partidas en bocados» con su avance y tu última respuesta; tu primer bocado dice «Bocado 2 de 6 · Armar
     mi CRM». Tocar una abre su detalle: los bocados, las respuestas de las preguntas, editar o soltarla.
   - Al completar tu primer bocado, una animación (Ajustes › Apariencia): «El mordisco» (por defecto), «Migas en la
     tarjeta» (gratis), «El check que despega» (300 ⭐) y «Tito y la galleta» (500 ⭐) de la Tienda, o ninguna.
     Se cierra sola o con un toque; con «reducir movimiento», el logo quieto. La Lluvia de estrellas, si la tienes, se suma.
   - Terminar una tarea partida da la medalla «Hasta el último bocado» (logros.js). Un bocado no da estrellas extra.
   Datos: STATE.partidas = { lista: [{ id, txt, ambito, desde, creada, bocados: [{ id, txt, tipo: "paso" | "pregunta",
   resp, hecho: ts | 0, hts, ts, borrado? }], hecha: ts | 0, ts }], borradas: [ids], ts }. La animación elegida va en
   STATE.gamif.equipped.bocado ("mordisco" | "migas" | "despega" | "tito" | "no"). Entre equipos, partidasMerge (store.js):
   cada bocado por id, su texto y respuesta del ts más nuevo y si está hecho del hts más nuevo (editarlo no borra que lo
   hiciste); los borrados no reviven. Pruebas: tests/bocados.test.mjs y tests/e2e/bocados.cjs.
   ============================================================ */
const BOCADOS_MIN = 2, BOCADOS_MAX = 8;
const BOCADOS_EJEMPLO = [
  ["pregunta", "¿Para qué es y cómo sé que terminé?"],
  ["pregunta", "¿Qué necesito tener antes de empezar?"],
  ["paso", "Juntar lo que necesito"],
  ["paso", "Hacer un primer borrador (25 min)"],
  ["paso", "Revisarlo y ajustar"],
  ["paso", "Darlo por terminado y avisar"],
];

/* ---------------- El modelo ---------------- */
function partidasDe(S) {
  S = S || STATE;
  if (!S.partidas || typeof S.partidas !== "object" || !Array.isArray(S.partidas.lista)) S.partidas = { lista: [], borradas: [], ts: 0 };
  if (!Array.isArray(S.partidas.borradas)) S.partidas.borradas = [];
  return S.partidas;
}
const bocNorm = s => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
function bocadosVivos(p) { return ((p && p.bocados) || []).filter(b => b && !b.borrado); }
function partidaBuscar(S, id) { const P = partidasDe(S); return !id || P.borradas.includes(id) ? null : P.lista.find(p => p && p.id === id) || null; }
function partidasAbiertas(S) { const P = partidasDe(S); return P.lista.filter(p => p && !p.hecha && !P.borradas.includes(p.id) && bocadosVivos(p).length); }
function partidasTerminadas(S) { const P = partidasDe(S); return P.lista.filter(p => p && p.hecha && !P.borradas.includes(p.id)).length; }
function partidaProgreso(p) { const v = bocadosVivos(p); return { n: v.filter(b => b.hecho).length, total: v.length }; }
function partidaSiguiente(p) { return bocadosVivos(p).find(b => !b.hecho) || null; }
function bocadoNumero(p, bid) { return bocadosVivos(p).findIndex(b => b.id === bid) + 1; }
/* Terminada: todos sus bocados hechos (con la hora del último) */
function partidaRecalcular(p) {
  const v = bocadosVivos(p);
  if (v.length && v.every(b => b.hecho)) { if (!p.hecha) p.hecha = Math.max(...v.map(b => +b.hecho || 0)) || Date.now(); }
  else p.hecha = 0;
  return p;
}
function nuevoBocado(txt, tipo, ts) {
  return { id: uid(), txt: String(txt || "").trim().slice(0, 140), tipo: tipo === "pregunta" ? "pregunta" : "paso", resp: "", hecho: 0, hts: 0, ts: ts || Date.now() };
}
/* p: { txt, ambito, bocados: [{ txt, tipo }] | [textos], desde } → la partida, o null si no hay al menos 2 bocados */
function crearPartida(S, p) {
  const now = Date.now();
  const bocados = (p.bocados || []).map(b => typeof b === "string" ? { txt: b } : b)
    .filter(b => b && String(b.txt || "").trim()).slice(0, BOCADOS_MAX).map(b => nuevoBocado(b.txt, b.tipo, now));
  if (bocados.length < BOCADOS_MIN) return null;
  const P = partidasDe(S);
  const r = { id: uid(), txt: String(p.txt || "").trim().slice(0, 120) || bocados[0].txt, ambito: p.ambito === "per" ? "per" : "pro",
    desde: p.desde || "", creada: todayISO(), bocados, hecha: 0, ts: now };
  P.lista.push(r); P.ts = now;
  return r;
}
/* Editar: los bocados que quedan conservan su id (y si están hechos); los nuevos se agregan; los quitados quedan borrados */
function editarPartida(S, pid, txt, filas) {
  const p = partidaBuscar(S, pid); if (!p) return null;
  const now = Date.now(), porId = new Map((p.bocados || []).map(b => [b.id, b])), quedan = new Set();
  const nuevos = (filas || []).filter(f => f && String(f.txt || "").trim()).slice(0, BOCADOS_MAX).map(f => {
    const b = f.bid && porId.get(f.bid), txtB = String(f.txt).trim().slice(0, 140), tipo = f.tipo === "pregunta" ? "pregunta" : "paso";
    if (b && !b.borrado && !quedan.has(b.id)) { quedan.add(b.id); if (b.txt !== txtB || b.tipo !== tipo) { b.txt = txtB; b.tipo = tipo; b.ts = now; } return b; }
    return nuevoBocado(txtB, tipo, now);
  });
  if (nuevos.length < BOCADOS_MIN) return null;
  const fuera = (p.bocados || []).filter(b => b && !quedan.has(b.id)).map(b => { if (!b.borrado) { b.borrado = true; b.ts = now; } return b; });
  p.bocados = [...nuevos, ...fuera];
  const t = String(txt || "").trim().slice(0, 120); if (t) p.txt = t;
  p.ts = now; partidaRecalcular(p); partidasDe(S).ts = now;
  // La tarea de hoy de un bocado que cambió de nombre, también
  const hoy = todayISO();
  tareasDelDia(hoy, S).forEach(x => { if (x.partidaId !== p.id || !tareaAbierta(x)) return;
    const b = nuevos.find(y => y.id === x.bocadoId); if (b && b.txt !== x.txt) { x.txt = b.txt; x.ts = now; } });
  return p;
}
function soltarPartida(S, pid) {
  const P = partidasDe(S), p = partidaBuscar(S, pid); if (!p) return null;
  P.borradas.push(pid); P.lista = P.lista.filter(x => x !== p); P.ts = Date.now();
  return p;
}
function responderBocado(S, pid, bid, resp) {
  const p = partidaBuscar(S, pid), b = p && bocadosVivos(p).find(x => x.id === bid); if (!b) return false;
  const r = String(resp || "").trim().slice(0, 200);
  if (r === (b.resp || "")) return false;
  b.resp = r; b.ts = Date.now(); return true;
}
/* Marcar un bocado a mano (en el detalle), sin tarea */
function marcarBocado(S, pid, bid, hecho) {
  const p = partidaBuscar(S, pid), b = p && bocadosVivos(p).find(x => x.id === bid); if (!b) return null;
  const antes = !!p.hecha, now = Date.now();
  b.hecho = hecho ? now : 0; b.hts = now; partidaRecalcular(p);
  return { p, b, terminada: !antes && !!p.hecha };
}

/* ---------------- Los bocados en tus días ---------------- */
/* El bocado pendiente que tiene ese texto (primero el que sigue de cada partida) */
function bocadoDeTexto(S, txt) {
  const k = bocNorm(txt); if (!k) return null;
  const abiertas = partidasAbiertas(S);
  for (const p of abiertas) { const b = partidaSiguiente(p); if (b && bocNorm(b.txt) === k) return { p, b }; }
  for (const p of abiertas) { const b = bocadosVivos(p).find(x => !x.hecho && bocNorm(x.txt) === k); if (b) return { p, b }; }
  return null;
}
function bocadoDeTarea(S, t) {
  if (!t || !t.partidaId) return null;
  const p = partidaBuscar(S, t.partidaId), b = p && bocadosVivos(p).find(x => x.id === t.bocadoId);
  return p && b ? { p, b } : null;
}
/* Una tarea con el texto de un bocado pendiente queda enlazada a él (al abrir tu día, en express o con Norte) */
function vincularBocadoTarea(S, t) {
  if (!t || t.borrada) return null;
  if (t.partidaId) return bocadoDeTarea(S, t);
  if (!tareaAbierta(t)) return null;
  const x = bocadoDeTexto(S, t.txt); if (!x) return null;
  t.partidaId = x.p.id; t.bocadoId = x.b.id; t.ts = Date.now();
  return x;
}
/* Partir una tarea: pasa a ser su primer bocado (y si era tu primer bocado de hoy, el ritual también lo dice) */
function partirTareaEnBocado(S, t, iso, p) {
  const b = bocadosVivos(p)[0]; if (!t || !b) return null;
  const antes = t.txt, now = Date.now();
  t.txt = b.txt; t.partidaId = p.id; t.bocadoId = b.id; t.ts = now;
  const r = S.ritual && S.ritual.dias && S.ritual.dias[iso];
  if (t.esSapo && r && r.sapo === antes) { r.sapo = b.txt; r.ts = now; }
  return b;
}
/* Al marcar (o desmarcar) una tarea enlazada, su bocado. → { p, b, num, n, total, terminada } o null */
function bocadoAlMarcar(S, t, hecha) {
  const x = bocadoDeTarea(S, t); if (!x) return null;
  const { p, b } = x, now = Date.now(), antes = !!p.hecha;
  b.hecho = hecha ? (+t.hechaTs || now) : 0; b.hts = now;
  partidaRecalcular(p);
  const pr = partidaProgreso(p);
  return { p, b, num: bocadoNumero(p, b.id), n: pr.n, total: pr.total, terminada: !antes && !!p.hecha };
}
/* Las tareas enlazadas hechas por otro camino (otro equipo, «La hice» al posponer, Norte) marcan su bocado,
   salvo que lo desmarcaras después en el detalle. Lo llama migrate (state.js) al cargar y al fusionar. */
function reconciliarPartidas(S) {
  const P = partidasDe(S); if (!P.lista.length) return 0;
  let n = 0;
  const dias = (S.agenda && S.agenda.dias) || {};
  Object.keys(dias).forEach(iso => (dias[iso] || []).forEach(t => {
    if (!t || t.borrada || !t.partidaId || estadoTarea(t) !== "hecha") return;
    const x = bocadoDeTarea(S, t); if (!x || x.b.hecho) return;
    const cuando = +t.hechaTs || +t.ts || 0;
    if (cuando <= (+x.b.hts || 0)) return;
    x.b.hecho = cuando; x.b.hts = cuando; partidaRecalcular(x.p); n++;
  }));
  return n;
}
/* El bocado que sigue, como tarea de hoy (desde el detalle): enlazada, nunca como primer bocado */
function bocadoAHoy(S, pid) {
  const p = partidaBuscar(S, pid), b = p && partidaSiguiente(p); if (!b) return null;
  const hoy = todayISO();
  const ya = tareasDelDia(hoy, S).find(t => t.partidaId === p.id && t.bocadoId === b.id && !tareaMovida(t));
  if (ya) return { t: ya, ya: true };
  const t = nuevaTarea(S, hoy, { txt: b.txt, ambito: p.ambito });
  t.partidaId = p.id; t.bocadoId = b.id;
  return { t, ya: false };
}

/* Entre equipos (store.js): cada partida por id; su nombre y orden, del ts más nuevo; cada bocado por id */
function partidasMerge(l, s) {
  l = l || {}; s = s || {};
  const borradas = Array.from(new Set([...(l.borradas || []), ...(s.borradas || [])])), fuera = new Set(borradas), map = new Map();
  const copia = x => JSON.parse(JSON.stringify(x));
  [...(s.lista || []), ...(l.lista || [])].forEach(p => {
    if (!p || !p.id || fuera.has(p.id)) return;
    const o = map.get(p.id);
    if (!o) { map.set(p.id, copia(p)); return; }
    const nuevo = (p.ts || 0) >= (o.ts || 0) ? p : o, bm = new Map();
    [...(o.bocados || []), ...(p.bocados || [])].forEach(b => {
      if (!b || !b.id) return;
      const x = bm.get(b.id); if (!x) { bm.set(b.id, copia(b)); return; }
      const nb = (b.ts || 0) >= (x.ts || 0) ? b : x, nh = (b.hts || 0) >= (x.hts || 0) ? b : x;
      const r = Object.assign(copia(nb), { hecho: nh.hecho || 0, hts: nh.hts || 0, ts: Math.max(b.ts || 0, x.ts || 0) });
      if (b.borrado || x.borrado) r.borrado = true;
      bm.set(b.id, r);
    });
    const orden = (nuevo.bocados || []).map(b => b && b.id).filter(id => id && bm.has(id));
    [...bm.keys()].forEach(id => { if (!orden.includes(id)) orden.push(id); });
    map.set(p.id, Object.assign(copia(nuevo), { bocados: orden.map(id => bm.get(id)), ts: Math.max(p.ts || 0, o.ts || 0) }));
  });
  const lista = [...map.values()].map(p => { p.hecha = 0; return partidaRecalcular(p); });
  return { lista, borradas, ts: Math.max(l.ts || 0, s.ts || 0) };
}

/* ---------------- En pantalla ---------------- */
const bocEsc = s => (typeof escapeHtml === "function" ? escapeHtml(s) : String(s));
const bocAttr = s => (typeof escapeAttr === "function" ? escapeAttr(s) : String(s));
function bocProgresoTxt(p, b) { return `Bocado ${bocadoNumero(p, b.id)} de ${bocadosVivos(p).length} · ${p.txt}`; }
/* El chip de una tarea enlazada: «🍪 2 de 6 · Armar mi CRM» */
function bocadoChipHtml(t) {
  const x = bocadoDeTarea(STATE, t); if (!x) return "";
  return `<span class="chip chip--boc" title="${bocAttr(bocProgresoTxt(x.p, x.b))}">🍪 ${bocadoNumero(x.p, x.b.id)} de ${bocadosVivos(x.p).length} · ${bocEsc(x.p.txt)}</span>`;
}
/* En una tarea postergada 3 veces o más: «¿La partimos?» */
function partirChipHtml(t, iso) {
  return `<button type="button" class="chip chip--partir" data-action="boc-partir" data-fecha="${iso}" data-id="${t.id}">🍪 ¿La partimos?</button>`;
}
/* Bajo tu primer bocado, en la ruta del día */
function bocadoRutaHtml(t) {
  const x = bocadoDeTarea(STATE, t); if (!x) return "";
  return `<span class="ruta__s ruta__boc">🍪 ${bocEsc(bocProgresoTxt(x.p, x.b))}</span>`;
}
/* En «Editar tarea»: partirla, o ver la tarea partida de la que es bocado */
function partirEnEditarHtml(t, iso) {
  const x = bocadoDeTarea(STATE, t);
  if (x) return `<button type="button" class="btn-link text-xs mt-8" data-action="boc-ver-partida" data-id="${x.p.id}">🍪 ${bocEsc(bocProgresoTxt(x.p, x.b))} · Ver la tarea partida</button>`;
  if (!tareaAbierta(t)) return "";
  return `<button type="button" class="btn btn--soft btn-block mt-8" data-action="boc-partir" data-fecha="${iso}" data-id="${t.id}">🍪 ¿Muy grande? Pártela en bocados</button>`;
}
/* Al posponerla por tercera vez (o más), tu elefante ofrece partirla */
function partirEnPosponerHtml(t, iso) {
  const hoy = todayISO();
  if (!t || t.partidaId || (t.migraciones || 0) + (iso <= hoy ? 1 : 0) < CRONICA) return "";
  const nom = (typeof nombreDelElefante === "function" && nombreDelElefante()) || "Tu elefante";
  return `<div class="boc-ofrece"><span class="boc-ofrece__ele" aria-hidden="true">🐘</span>
    <div><p class="text-sm"><b>${bocEsc(nom)}:</b> ¿la partimos en bocados? Un paso chico cuesta menos que la tarea entera.</p>
      <button type="button" class="btn btn--soft mt-8" data-action="boc-partir" data-fecha="${iso}" data-id="${t.id}">🍪 Partirla en bocados</button></div></div>`;
}
/* Inicio: tus tareas partidas, con su avance */
function partidasInicioHtml() {
  const ps = partidasAbiertas(STATE); if (!ps.length) return "";
  return `<div class="partidas" id="partidas-ini"><div class="tarea-grupo"><span>🍪 Partidas en bocados</span><span class="chip">${ps.length}</span></div>
    ${ps.map(p => {
      const v = bocadosVivos(p), pr = partidaProgreso(p), sig = partidaSiguiente(p), resp = v.filter(b => b.tipo === "pregunta" && b.resp).slice(-1)[0];
      return `<button type="button" class="partida-fila" data-action="boc-ver-partida" data-id="${p.id}" aria-label="${bocAttr(p.txt)}: ${pr.n} de ${pr.total} bocados. Ver">
        <span class="partida-fila__cab"><b>${bocEsc(p.txt)}</b><span class="partida-pts" aria-hidden="true">${v.map(b => `<i${b.hecho ? ' class="is-on"' : ""}></i>`).join("")}</span><span class="partida-fila__n">${pr.n} de ${pr.total}</span></span>
        ${resp ? `<small>💬 ${bocEsc(resp.resp)}</small>` : ""}${sig ? `<small>Sigue: ${bocEsc(sig.txt)}</small>` : ""}</button>`;
    }).join("")}</div>`;
}

/* ---------------- Partir: el editor de bocados ---------------- */
let PARTIR_CTX = null;
function partirFilaHtml(b) {
  b = b || {};
  const preg = b.tipo === "pregunta";
  return `<div class="pt-fila${b.hecho ? " is-hecho" : ""}" data-tipo="${preg ? "pregunta" : "paso"}"${b.id ? ` data-bid="${b.id}"` : ""}>
    <span class="pt-n" aria-hidden="true"></span>
    <input class="input pt-in" value="${bocAttr(b.txt || "")}" maxlength="140" autocomplete="off" enterkeyhint="next" aria-label="Bocado"
      oninput="partirContar()" onkeydown="if (event.key === 'Enter') { event.preventDefault(); partirAgregar(this); }">
    <button type="button" class="pt-tipo" onclick="partirTipo(this)" aria-pressed="${preg}" title="¿Es una pregunta o un paso?">${preg ? "Pregunta" : "Paso"}</button>
    <button type="button" class="icon-btn pt-quitar" onclick="partirQuitar(this)" aria-label="Quitar este bocado">✕</button></div>`;
}
function partirEditorHtml(bocados) {
  const filas = bocados && bocados.length ? bocados : [{ tipo: "pregunta" }, {}, {}];
  return `<div class="pt-lista" id="pt-lista">${filas.map(partirFilaHtml).join("")}</div>
    <div class="row-wrap mt-8" style="gap:8px"><button type="button" class="btn-ghost" id="pt-mas" onclick="partirAgregar()">+ Agregar bocado</button>
      <button type="button" class="btn-ghost" onclick="partirEjemplo()">Usar un ejemplo</button></div>`;
}
const partirFilas = () => [...document.querySelectorAll("#pt-lista .pt-fila")];
function partirLeer() {
  return partirFilas().map(f => ({ bid: f.dataset.bid || "", txt: f.querySelector(".pt-in").value.trim(), tipo: f.dataset.tipo === "pregunta" ? "pregunta" : "paso" })).filter(f => f.txt);
}
function partirContar() {
  const filas = partirFilas(), n = partirLeer().length;
  filas.forEach((f, i) => {
    const num = f.querySelector(".pt-n"); if (num) num.textContent = f.classList.contains("is-hecho") ? "✓" : String(i + 1);
    const inp = f.querySelector(".pt-in");
    inp.placeholder = i === 0 ? "Ej: ¿Para qué negocio es?" : i === 1 ? "Un paso chico, de menos de una hora" : "Otro bocado…";
  });
  const mas = document.getElementById("pt-mas"); if (mas) mas.disabled = filas.length >= BOCADOS_MAX;
  const ok = document.getElementById("pt-ok");
  if (ok) ok.textContent = n >= BOCADOS_MIN ? `Guardar ${n} bocados` : `Escribe al menos ${BOCADOS_MIN} bocados`;
  const cta = document.getElementById("pt-cuenta");
  if (cta) cta.textContent = n >= BOCADOS_MIN ? `${n} bocados · al abrir tu día, el primero queda como tu primer bocado` : n ? `Escribe al menos ${BOCADOS_MIN} bocados` : "";
}
function partirAgregar(desde) {
  const filas = partirFilas(), lista = document.getElementById("pt-lista"); if (!lista) return;
  if (filas.length >= BOCADOS_MAX) return toast(`Hasta ${BOCADOS_MAX} bocados: si son más, parte uno de ellos más adelante`, true);
  const fila = desde && desde.closest ? desde.closest(".pt-fila") : null;
  const html = typeof iconizar === "function" ? iconizar(partirFilaHtml({})) : partirFilaHtml({});
  if (fila) fila.insertAdjacentHTML("afterend", html); else lista.insertAdjacentHTML("beforeend", html);
  const nueva = fila ? fila.nextElementSibling : lista.lastElementChild;
  partirContar();
  const i = nueva && nueva.querySelector(".pt-in"); if (i) i.focus();
}
function partirQuitar(btn) {
  const f = btn.closest(".pt-fila"); if (f) f.remove();
  if (!partirFilas().length) partirAgregar();
  partirContar();
}
function partirTipo(btn) {
  const f = btn.closest(".pt-fila"), preg = f.dataset.tipo !== "pregunta";
  f.dataset.tipo = preg ? "pregunta" : "paso"; btn.setAttribute("aria-pressed", String(preg)); btn.textContent = preg ? "Pregunta" : "Paso";
}
/* «Usar un ejemplo»: llena los renglones vacíos con pasos de siempre (sin repetir los que ya escribiste) */
function partirEjemplo() {
  const lista = document.getElementById("pt-lista"); if (!lista) return;
  const usados = new Set(partirLeer().map(f => bocNorm(f.txt)));
  const ej = BOCADOS_EJEMPLO.filter(([, t]) => !usados.has(bocNorm(t)));
  partirFilas().forEach(f => { if (!f.querySelector(".pt-in").value.trim()) f.remove(); });
  ej.forEach(([tipo, txt]) => { if (partirFilas().length < BOCADOS_MAX) lista.insertAdjacentHTML("beforeend", partirFilaHtml({ tipo, txt })); });
  if (!partirFilas().length) partirAgregar();
  partirContar();
}
/* op: { iso, id } (partir una tarea) · { pid } (editar los bocados de una partida) */
function openPartir(op) {
  op = op || {};
  const t = op.id ? buscarTarea(STATE, op.iso, op.id) : null, p = op.pid ? partidaBuscar(STATE, op.pid) : null;
  if ((op.id && (!t || t.borrada)) || (op.pid && !p)) return;
  PARTIR_CTX = { iso: op.iso || "", id: op.id || "", pid: op.pid || "" };
  const n = t ? (t.migraciones || 0) : 0;
  openModal(p ? "Editar bocados" : "🍪 Partir en bocados", `
    ${n >= CRONICA ? `<div class="pt-aviso"><span class="chip chip--mig is-cronica">↪ Postergada ${n} veces</span></div>` : ""}
    ${p ? "" : `<p class="text-sm muted" style="margin-bottom:12px">¿Cómo te comes un elefante? Un bocado a la vez. Escribe pasos chicos, de menos de una hora; entre 3 y 8 es lo justo. El primero puede ser una pregunta.</p>`}
    <div class="field"><label for="pt-txt">La tarea grande</label>
      <input class="input" id="pt-txt" value="${bocAttr(p ? p.txt : t ? t.txt : "")}" maxlength="120" placeholder="Ej: Armar mi CRM" autocomplete="off"></div>
    <div class="field"><label>Sus bocados</label>${partirEditorHtml(p ? bocadosVivos(p) : null)}</div>
    ${p ? "" : `<p class="text-xs muted">${t && tareaAbierta(t) ? "Esta tarea pasa a ser su primer bocado. " : ""}Los que siguen te esperan como sugerencia al abrir tu día; una tarea partida no se posterga.</p>`}
    <div class="modal__cta"><button class="btn btn--primary btn-block" id="pt-ok" data-action="boc-partir-save">Guardar bocados</button></div>`);
  partirContar();
  setTimeout(() => { const v = partirFilas().map(f => f.querySelector(".pt-in")).find(i => !i.value.trim()); if (v && !p) v.focus(); }, 60);
}
function guardarPartir() {
  const ctx = PARTIR_CTX || {}, filas = partirLeer(), txt = (document.getElementById("pt-txt") || {}).value || "";
  if (filas.length < BOCADOS_MIN) return toast(`Escribe al menos ${BOCADOS_MIN} bocados`, true);
  if (ctx.pid) {
    if (!editarPartida(STATE, ctx.pid, txt, filas)) return toast(`Escribe al menos ${BOCADOS_MIN} bocados`, true);
    saveState(); closeModal(); rerender(); return toast("🍪 Bocados guardados");
  }
  const t = ctx.id ? buscarTarea(STATE, ctx.iso, ctx.id) : null;
  const p = crearPartida(STATE, { txt: txt.trim() || (t && t.txt) || "", ambito: t ? ambitoDe(t) : "pro", bocados: filas,
    desde: t ? ((t.migraciones || 0) >= CRONICA ? "cronica" : "tarea") : "" });
  if (!p) return toast(`Escribe al menos ${BOCADOS_MIN} bocados`, true);
  let msg = `🍪 Partida en ${p.bocados.length} bocados.`;
  if (t && tareaAbierta(t)) { const b = partirTareaEnBocado(STATE, t, ctx.iso, p); msg += ` Va el primero: «${b.txt}»`; }
  else msg += " El primero te espera al abrir tu día.";
  PARTIR_CTX = null;
  saveState(); closeModal(); rerender(); toast(msg);
}

/* ---------------- Al abrir tu día ---------------- */
/* Los chips con el bocado que sigue de cada partida, y «¿Muy grande? Pártela en bocados» (nunca llenan solos el campo) */
function aperturaBocadosHtml(actual) {
  const chips = partidasAbiertas(STATE).map(p => ({ p, b: partidaSiguiente(p) })).filter(x => x.b && bocNorm(x.b.txt) !== bocNorm(actual));
  return `<div class="apert-bocados">
    ${chips.length ? `<div class="apert-recientes" role="group" aria-label="Bocados de tus tareas partidas">${chips.map(x =>
      `<button type="button" class="apert-reciente apert-boc" data-txt="${bocAttr(x.b.txt)}" data-amb="${x.p.ambito}" title="${bocAttr(bocProgresoTxt(x.p, x.b))}" onclick="aperturaUsarBocado(this)">🍪 ${bocEsc(x.p.txt)}, bocado ${bocadoNumero(x.p, x.b.id)} de ${bocadosVivos(x.p).length}: ${bocEsc(x.b.txt)}</button>`).join("")}</div>` : ""}
    <button type="button" class="btn-link text-xs mt-8 apert-partir__abrir" aria-expanded="false" aria-controls="apert-partir" onclick="aperturaPartirAbrir(this)">🍪 ¿Muy grande? Pártela en bocados</button>
    <div class="apert-partir" id="apert-partir" hidden>
      <p class="text-xs muted">Lo que escribiste arriba es la tarea grande. Escribe sus pasos chicos: al abrir tu día, el primero queda como tu primer bocado y los demás te esperan como sugerencia.</p>
      ${partirEditorHtml()}<div class="text-xs muted mt-8" id="pt-cuenta"></div></div></div>`;
}
/* El campo del primer bocado: en la apertura de un solo campo es «lo más importante de hoy» */
function aperturaCampoBocado() {
  const s = document.getElementById("r-sapo");
  return s && s.type !== "hidden" ? s : document.getElementById("r-mision");
}
function aperturaUsarBocado(btn) {
  const i = aperturaCampoBocado(); if (!i) return;
  i.value = btn.dataset.txt; i.dispatchEvent(new Event("input"));
  const amb = btn.dataset.amb === "per" ? "per" : "pro";
  const tramo = document.querySelector(`[data-el="tramos"][data-el-id="r-sapo-amb"] button[data-v="${amb}"]`);
  if (tramo) tramo.click(); else { const h = document.getElementById("r-sapo-amb"); if (h) h.value = amb; }
  i.focus();
}
function aperturaPartirAbrir(btn) {
  const caja = document.getElementById("apert-partir"); if (!caja) return;
  caja.hidden = !caja.hidden; btn.setAttribute("aria-expanded", String(!caja.hidden));
  partirContar();
  if (!caja.hidden) { const i = caja.querySelector(".pt-in"); if (i) i.focus(); }
}
/* Lo que se escribió en «Pártela en bocados»: null si está cerrado o vacío; { error } si falta algo; { filas } */
function aperturaPartirLeer() {
  const caja = document.getElementById("apert-partir"); if (!caja || caja.hidden) return null;
  const filas = partirLeer(); if (!filas.length) return null;
  if (filas.length < BOCADOS_MIN) return { error: `Escribe al menos ${BOCADOS_MIN} bocados, o deja vacía «Pártela en bocados»` };
  const i = aperturaCampoBocado(); if (!i || !i.value.trim()) return { error: "Escribe arriba la tarea grande que vas a partir" };
  return { filas };
}

/* ---------------- El detalle de una tarea partida ---------------- */
function openPartida(pid, enfocar) {
  const p = partidaBuscar(STATE, pid); if (!p) return;
  const v = bocadosVivos(p), pr = partidaProgreso(p), sig = partidaSiguiente(p), hoy = todayISO();
  const deHoy = new Set(tareasDelDia(hoy).filter(t => t.partidaId === p.id && !tareaMovida(t)).map(t => t.bocadoId));
  openModal("🍪 " + p.txt, `
    <p class="text-sm muted" style="margin-bottom:12px">${p.hecha ? `¡La terminaste! ${pr.total} bocados.` : `${pr.n} de ${pr.total} bocados. El que sigue te espera como sugerencia al abrir tu día.`}</p>
    <div class="pd-lista">${v.map((b, i) => `<div class="pd-b${b.hecho ? " is-hecho" : ""}">
      <button type="button" class="check${b.hecho ? " is-on" : ""}" data-action="boc-check" data-pid="${p.id}" data-bid="${b.id}" role="checkbox" aria-checked="${!!b.hecho}" aria-label="${b.hecho ? "Desmarcar" : "Marcar como hecho"}: ${bocAttr(b.txt)}">${b.hecho ? "✓" : ""}</button>
      <div class="pd-b__m"><div class="pd-b__t"><span class="pd-b__tx">${i + 1}. ${bocEsc(b.txt)}</span>${b.tipo === "pregunta" ? ` <span class="chip chip--mig">pregunta</span>` : ""}${deHoy.has(b.id) ? ` <span class="chip chip--boc">hoy</span>` : ""}</div>
        ${b.tipo === "pregunta" ? `<input class="input pd-resp mt-8" data-pid="${p.id}" data-bid="${b.id}" value="${bocAttr(b.resp || "")}" maxlength="200" placeholder="Tu respuesta…" onchange="partidaRespGuardar(this)" aria-label="Tu respuesta a: ${bocAttr(b.txt)}">` : ""}</div></div>`).join("")}</div>
    <div class="row-wrap mt-16" style="gap:8px">
      ${sig && !deHoy.has(sig.id) ? `<button type="button" class="btn btn--cian" data-action="boc-hoy" data-pid="${p.id}">+ A mi día de hoy: ${bocEsc(sig.txt)}</button>` : ""}
      <button type="button" class="btn btn--soft" data-action="boc-editar" data-id="${p.id}">✎ Editar bocados</button>
      <button type="button" class="btn-ghost" data-action="boc-soltar" data-id="${p.id}">Soltar esta tarea partida</button></div>
    <div class="modal__cta"><button class="btn btn--primary btn-block" data-action="boc-listo">Listo</button></div>`);
  if (enfocar) setTimeout(() => { const i = document.querySelector(`.pd-resp[data-bid="${enfocar}"]`); if (i) i.focus(); }, 60);
}
function partidaRespGuardar(el) {
  if (responderBocado(STATE, el.dataset.pid, el.dataset.bid, el.value)) { saveState(); toast("💬 Respuesta guardada"); }
}
function partidaRespuestasGuardar() {
  let n = 0; document.querySelectorAll(".pd-resp").forEach(el => { if (responderBocado(STATE, el.dataset.pid, el.dataset.bid, el.value)) n++; });
  if (n) saveState();
}
/* Después de completar un bocado: una pregunta pide su respuesta; una tarea enlazada que no es tu primer bocado, su avance */
function bocadoAvisar(bo, t) {
  if (!bo) return;
  const demora = t && t.esSapo && bocadoAnim() !== "no" ? 1900 : 50;
  setTimeout(() => {
    if (bo.b.tipo === "pregunta" && !bo.b.resp && typeof toastAccion === "function")
      return toastAccion(`🍪 Bocado ${bo.num} de ${bo.total}: ¿qué respondiste?`, "Anotar", () => openPartida(bo.p.id, bo.b.id));
    if (t && t.esSapo && bocadoAnim() !== "no") return;   // la animación ya lo dijo
    toast(bo.terminada ? `🍪 ¡Terminaste ${bo.p.txt}! ${bo.total} bocados` : `🍪 Bocado ${bo.num} de ${bo.total} · ${bo.p.txt}`);
  }, demora);
}

/* ---------------- Las animaciones del primer bocado ---------------- */
const BOC_ANIMS = [
  { v: "mordisco", n: "El mordisco", d: "El logo de Rumbo recibe tres mordiscos y aparece su flecha: «Un bocado a la vez.»" },
  { v: "migas", n: "Migas en la tarjeta", d: "Sin tapar nada: una galletita en tu tarjeta recibe un mordisco y caen unas migas." },
  { v: "despega", n: "El check que despega", d: "Del check sale la flecha de Rumbo y vuela hacia arriba, dejando un rastro de migas.", cos: "boc-despega" },
  { v: "tito", n: "Tito y la galleta", d: "Tito asoma desde abajo con una galleta, le pega un mordisco y te guiña un ojo.", cos: "boc-tito" },
  { v: "no", n: "Sin animación", d: "Solo el check, como siempre." },
];
function bocadoAnim(S) {
  S = S || STATE;
  const g = (S && S.gamif) || {}, v = g.equipped && g.equipped.bocado, a = BOC_ANIMS.find(x => x.v === v);
  if (!a || (a.cos && !(g.owned || []).includes(a.cos))) return "mordisco";
  return a.v;
}
function bocadoElegirAnim(v) {
  const a = BOC_ANIMS.find(x => x.v === v); if (!a) return;
  if (a.cos && !isOwned(a.cos)) return toast("Esa está en la Tienda", true);
  STATE.gamif.equipped = STATE.gamif.equipped || {};
  STATE.gamif.equipped.bocado = v;
  saveState(); rerender();
  toast(v === "no" ? "🍪 Sin animación al completar tu primer bocado" : `🍪 ${a.n}: la verás al completar tu primer bocado`);
}
let BOC_N = 0, BOC_FX = null;
const BOC_MIGAS_LOGO = [[78, 14, -14, -22, .36], [90, 34, 20, -10, .42], [64, 10, -6, -26, .5], [92, 52, 22, 8, .58], [70, 24, 8, -20, .36]];
/* El logo de Rumbo: el disco ámbar con tres mordiscos (círculos del color del fondo del logo), la flecha y el punto índigo */
function bocLogoSvg(anim) {
  return `<svg class="boc-logo${anim ? " is-anim" : ""}" viewBox="0 0 100 100" aria-hidden="true">
    <rect width="100" height="100" rx="23" fill="#161A2E"/><circle class="boc-disco" cx="48" cy="54" r="32" fill="#F4AE3D"/>
    <circle class="boc-mord m1" cx="72" cy="31" r="13" fill="#161A2E"/><circle class="boc-mord m2" cx="59" cy="21" r="8.5" fill="#161A2E"/><circle class="boc-mord m3" cx="82" cy="45" r="8.5" fill="#161A2E"/>
    ${anim ? BOC_MIGAS_LOGO.map(([x, y, dx, dy, d]) => `<circle class="boc-miga" cx="${x}" cy="${y}" r="2.6" fill="#F4AE3D" style="--x:${dx}px;--y:${dy}px;--d:${d}s"/>`).join("") : ""}
    <path class="boc-fl" d="M32 72 L54 50" stroke="#161A2E" stroke-width="7.5" stroke-linecap="round" fill="none"/>
    <path class="boc-fl" d="M41 48 H55 V62" fill="none" stroke="#161A2E" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle class="boc-punto" cx="73" cy="30" r="5.5" fill="#8D9BFF"/></svg>`;
}
/* Un mordisco animado en una máscara (SMIL: anima el radio, también en Safari) */
const bocMord = (cx, cy, r, ini, dur) => `<circle cx="${cx}" cy="${cy}" r="0" fill="#000"><animate attributeName="r" from="0" to="${r}" begin="${ini}s" dur="${dur}s" fill="freeze"/></circle>`;
function bocGalletaSvg(u) {
  return `<svg class="boc-galleta" viewBox="0 0 40 40" aria-hidden="true"><defs><mask id="bocg${u}"><rect x="-5" y="-5" width="50" height="50" fill="#fff"/>
    ${bocMord(33, 9, 7, 0.15, 0.16)}${bocMord(25, 4, 4.5, 0.27, 0.16)}${bocMord(37, 17, 4.5, 0.39, 0.16)}</mask></defs>
    <g mask="url(#bocg${u})"><circle cx="20" cy="22" r="17" fill="#F4AE3D"/><circle cx="14" cy="18" r="2" fill="#C98320"/><circle cx="22" cy="29" r="2" fill="#C98320"/><circle cx="27" cy="19" r="1.6" fill="#C98320"/></g></svg>`;
}
function bocTitoSvg(u) {
  return `<svg class="boc-tito" viewBox="0 0 160 130" aria-hidden="true"><defs><mask id="boct${u}"><rect width="160" height="130" fill="#fff"/>
    ${bocMord(121, 83, 7, 0.75, 0.15)}${bocMord(113, 77, 4.5, 0.9, 0.15)}${bocMord(126, 93, 4.5, 1.05, 0.15)}</mask></defs>
    <ellipse cx="62" cy="128" rx="46" ry="26" fill="#8C9BC0"/><ellipse cx="30" cy="58" rx="24" ry="30" fill="#A9B6D6"/><ellipse cx="94" cy="58" rx="24" ry="30" fill="#A9B6D6"/><ellipse cx="62" cy="64" rx="32" ry="30" fill="#8C9BC0"/>
    <ellipse cx="51" cy="58" rx="3.6" ry="4.2" fill="#161A2E"/><ellipse class="boc-guino" cx="73" cy="58" rx="3.6" ry="4.2" fill="#161A2E"/>
    <circle cx="45" cy="70" r="4" fill="#F7A8B8" opacity=".55"/><circle cx="79" cy="70" r="4" fill="#F7A8B8" opacity=".55"/>
    <path d="M62 74 C62 94 72 104 94 99" stroke="#8C9BC0" stroke-width="11" fill="none" stroke-linecap="round"/>
    <g mask="url(#boct${u})"><circle cx="110" cy="92" r="16" fill="#F4AE3D"/><circle cx="104" cy="88" r="2" fill="#C98320"/><circle cx="111" cy="99" r="2" fill="#C98320"/><circle cx="116" cy="90" r="1.6" fill="#C98320"/></g>
    <circle class="boc-tmiga" cx="122" cy="86" r="1.8" fill="#F4AE3D" style="--x:6px;--d:.8s"/><circle class="boc-tmiga" cx="126" cy="93" r="1.8" fill="#F4AE3D" style="--x:10px;--d:1.1s"/><circle class="boc-tmiga" cx="116" cy="79" r="1.8" fill="#F4AE3D" style="--x:-4px;--d:.95s"/></svg>`;
}
function bocadoFxCerrar() { if (!BOC_FX) return; clearTimeout(BOC_FX.timer); BOC_FX.el.remove(); BOC_FX = null; }
/* Una capa sobre todo: se cierra sola (ms) o con un toque */
function bocadoCapa(html, ms, clase) {
  bocadoFxCerrar();
  const el = document.createElement("div");
  el.className = "boc-fx " + clase;
  el.setAttribute("role", "status");
  el.innerHTML = html;
  el.addEventListener("click", bocadoFxCerrar);
  document.body.appendChild(el);
  el.querySelectorAll("svg").forEach(s => { try { if (s.setCurrentTime) s.setCurrentTime(0); } catch (e) {} });
  BOC_FX = { el, timer: setTimeout(bocadoFxCerrar, ms) };
  return el;
}
/* Dónde está la tarjeta del primer bocado que se marcó (la parada de la ruta o el renglón de la tarea) */
function bocadoAncla(t, op) {
  op = op || {};
  if (op.ancla) return { card: op.ancla, check: op.ancla.querySelector(".boc-op__ico, .cos-card .card__title") || op.ancla };
  if (!t) return null;
  const ruta = document.querySelector(`.ruta [data-action="bocado-hecho"][data-id="${t.id}"]`);
  const fila = document.querySelector(`[data-action="tarea-toggle"][data-id="${t.id}"]`);
  const a = op.desde === "bocado-hecho" ? (ruta || fila) : (fila || ruta);
  if (!a) return null;
  const card = a.closest(".ruta__p, .tarea-row, .item-row") || a;
  const r = card.getBoundingClientRect();
  if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return null;
  return { card, check: a };
}
const bocLema = (lema, txt) => `<b class="boc-lema">${bocEsc(lema)}${txt ? `<small>${bocEsc(txt)}</small>` : ""}</b>`;
function bocadoMordisco(txt, quieto) {
  return bocadoCapa(`<div class="boc-capa">${bocLogoSvg(!quieto)}${bocLema("Un bocado a la vez.", txt)}</div>`, quieto ? 1500 : 2100,
    "boc-fx--mordisco" + (quieto ? " is-quieto" : ""));
}
function bocadoMigas(t, txt, op) {
  const an = bocadoAncla(t, op); if (!an) return null;
  const r = an.card.getBoundingClientRect(), u = ++BOC_N;
  const el = bocadoCapa(`<span class="boc-galleta-c">${bocGalletaSvg(u)}</span><div class="boc-caida">${"<i></i>".repeat(6)}</div>${bocLema("Un bocado a la vez.", txt)}`, 1600, "boc-fx--migas");
  Object.assign(el.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  el.querySelectorAll(".boc-caida i").forEach((d, k) => { d.style.setProperty("--x", ((k - 2.5) * 9) + "px"); d.style.setProperty("--d", (0.2 + k * 0.07).toFixed(2) + "s"); });
  an.card.classList.remove("boc-flash"); void an.card.offsetWidth; an.card.classList.add("boc-flash");
  setTimeout(() => an.card.classList.remove("boc-flash"), 900);
  return el;
}
function bocadoDespega(t, txt, op) {
  const an = bocadoAncla(t, op); if (!an) return null;
  const c = an.check.getBoundingClientRect(); if (!c.width) return null;
  const marca = document.querySelector(".sidebar__brand .brand-mark"), l = marca && marca.getBoundingClientRect();
  const visible = !!(l && l.width && l.right > 0 && l.left < window.innerWidth && l.bottom > 0 && l.top < window.innerHeight);
  const x0 = c.left + c.width / 2, y0 = c.top + c.height / 2;
  const x1 = visible ? l.left + l.width / 2 : window.innerWidth / 2, y1 = visible ? l.top + l.height / 2 : 40;
  const el = bocadoCapa(`<div class="boc-rastro">${"<i></i>".repeat(6)}</div>
    <div class="boc-vuelo"><svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#3949C9"/><path d="M7 13H18M13 8l5 5-5 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    ${visible ? "" : `<span class="boc-meta">${bocLogoSvg(false)}</span>`}${bocLema("Hecho, y para adelante.", txt)}`, 1600, "boc-fx--despega");
  const v = el.querySelector(".boc-vuelo");
  Object.assign(v.style, { left: x0 + "px", top: y0 + "px" });
  v.style.setProperty("--dx", (x1 - x0) + "px"); v.style.setProperty("--dy", (y1 - y0) + "px");
  v.style.setProperty("--ang", Math.atan2(y1 - y0, x1 - x0).toFixed(3) + "rad");
  el.querySelectorAll(".boc-rastro i").forEach((d, k, a) => { const f = (k + 1) / (a.length + 1);
    Object.assign(d.style, { left: (x0 + (x1 - x0) * f) + "px", top: (y0 + (y1 - y0) * f) + "px" }); d.style.setProperty("--d", (0.12 + f * 0.55).toFixed(2) + "s"); });
  const m = el.querySelector(".boc-meta"); if (m) Object.assign(m.style, { left: x1 + "px", top: y1 + "px" });
  const lema = el.querySelector(".boc-lema");
  Object.assign(lema.style, { left: Math.max(12, Math.min(c.left, window.innerWidth - 260)) + "px", top: Math.min(c.bottom + 8, window.innerHeight - 60) + "px" });
  if (visible) { marca.classList.remove("boc-latido"); void marca.offsetWidth; marca.classList.add("boc-latido"); setTimeout(() => marca.classList.remove("boc-latido"), 1400); }
  return el;
}
function bocadoTito(txt) {
  const u = ++BOC_N;
  return bocadoCapa(`<div class="boc-escena"><div class="boc-globo">¡Un bocado menos!${txt ? `<small>${bocEsc(txt)}</small>` : ""}</div>${bocTitoSvg(u)}</div>`, 2700, "boc-fx--tito");
}
/* Al completar tu primer bocado. bo: lo que devolvió bocadoAlMarcar (si es bocado de una tarea partida);
   op: { v (otra animación, para «Ver»), desde (la acción que lo marcó), ancla (dónde mostrarla, para «Ver») } */
function animarBocado(t, bo, op) {
  op = op || {};
  const v = op.v || bocadoAnim();
  if (v === "no") return null;
  if (!op.v) { try { if (localStorage.getItem("rumbo-sin-mordisco")) return null; } catch (e) {} }   // lo usan las pruebas automáticas (lib.cjs)
  const txt = bo ? (bo.terminada ? `¡Terminaste ${bo.p.txt}! ${bo.total} bocados` : `Bocado ${bo.num} de ${bo.total} · ${bo.p.txt}`) : "";
  const quieto = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (quieto) return bocadoMordisco(txt, true);
  const jugar = () => {
    if (v === "migas") return bocadoMigas(t, txt, op) || bocadoMordisco(txt);
    if (v === "despega") return bocadoDespega(t, txt, op) || bocadoMordisco(txt);
    if (v === "tito") return bocadoTito(txt);
    return bocadoMordisco(txt);
  };
  if (op.ancla) return jugar();
  setTimeout(jugar, 40);   // después de redibujar: la tarjeta ya está marcada
  return null;
}
/* «Ver»: en Apariencia o en la Tienda */
function bocadoVer(v, el) {
  const ancla = el && el.closest(".boc-op, .cos-card");
  animarBocado(null, { p: { txt: "Armar mi CRM" }, num: 3, total: 6 }, { v, ancla });
}
/* Ajustes › Apariencia: qué animación ves al completar tu primer bocado */
function bocadoAparienciaHtml() {
  const cur = bocadoAnim(), ops = BOC_ANIMS.filter(a => !a.cos || isOwned(a.cos)), faltan = BOC_ANIMS.filter(a => a.cos && !isOwned(a.cos));
  const ico = v => v === "mordisco" ? bocLogoSvg(false) : v === "migas" ? bocGalletaSvg("a" + v) : v === "despega" ? `<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#3949C9"/><path d="M7 13H18M13 8l5 5-5 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>` : v === "tito" ? "🐘" : "—";
  return `<section class="tienda-sec" id="boc-anims"><div class="section-title">🍪 Al completar tu primer bocado</div>
    <div class="boc-ops" role="radiogroup" aria-label="La animación al completar tu primer bocado">${ops.map(a => `<div class="boc-op${a.v === cur ? " is-on" : ""}">
      <button type="button" class="boc-op__el" role="radio" aria-checked="${a.v === cur}" data-action="boc-anim" data-v="${a.v}">
        <span class="boc-op__ico">${ico(a.v)}</span><span class="boc-op__tx"><b>${bocEsc(a.n)}${a.v === "mordisco" ? ` <span class="chip">por defecto</span>` : ""}</b><small>${bocEsc(a.d)}</small></span></button>
      ${a.v !== "no" ? `<button type="button" class="btn-ghost boc-op__ver" data-action="boc-ver" data-v="${a.v}" aria-label="Ver ${bocAttr(a.n)}">Ver</button>` : ""}</div>`).join("")}</div>
    ${faltan.length ? `<p class="text-xs muted mt-8">Más en <a href="#recompensas">la Tienda</a>: ${faltan.map(a => `«${bocEsc(a.n)}»`).join(" y ")}.</p>` : ""}</section>`;
}

/* ---------------- Las acciones (data-action="boc-…") ---------------- */
function bocAccion(a, d, el) {
  if (a === "boc-partir") return openPartir({ iso: d.fecha, id: d.id });
  if (a === "boc-partir-save") return guardarPartir();
  if (a === "boc-ver-partida") return openPartida(d.id);
  if (a === "boc-editar") { partidaRespuestasGuardar(); return openPartir({ pid: d.id }); }
  if (a === "boc-listo") { partidaRespuestasGuardar(); closeModal(); return rerender(); }
  if (a === "boc-check") {
    partidaRespuestasGuardar();
    const r = marcarBocado(STATE, d.pid, d.bid, !(el && el.classList.contains("is-on"))); if (!r) return;
    saveState(); openPartida(d.pid); rerender();
    if (r.terminada) toast(`🍪 ¡Terminaste ${r.p.txt}! ${bocadosVivos(r.p).length} bocados`);
    return;
  }
  if (a === "boc-hoy") {
    partidaRespuestasGuardar();
    const r = bocadoAHoy(STATE, d.pid); if (!r) return;
    saveState(); closeModal(); rerender();
    return toast(r.ya ? "Ese bocado ya está en tu día" : `🍪 «${r.t.txt}» quedó en tu día de hoy`);
  }
  if (a === "boc-soltar") {
    const copia = partidaBuscar(STATE, d.id); if (!copia) return;
    soltarPartida(STATE, d.id); saveState(); closeModal(); rerender();
    return toastAccion(`Soltaste «${copia.txt}»`, "Deshacer", () => {
      const P = partidasDe(STATE); P.borradas = P.borradas.filter(x => x !== copia.id); P.lista.push(copia); P.ts = Date.now(); saveState(); rerender();
    });
  }
  if (a === "boc-anim") return bocadoElegirAnim(d.v);
  if (a === "boc-ver") return bocadoVer(d.v, el);
}
