/* ============================================================
   RUMBO · 🐘 Compartir un dato de Memoria de elefante como imagen (v161)
   - Un dato: «la Postal», 1080 × 1350 (la publicación de Instagram). Arriba, tu cuadro de ese tema tal como lo tienes:
     las piezas que pusiste, los huecos que faltan y, en amarillo, la pieza de ese dato (memCompPieza). Si el dato no
     tiene pieza y el cuadro del tema está vacío (un dato de antes del rompecabezas, por ejemplo), sale el cuadro entero.
     Abajo, el dato en una hoja, con su cifra subrayada, la fuente y tu elefante.
   - Un «¿Verdadero o falso?»: «el Reto», dos imágenes para el carrusel: la pregunta («Yo le achunté. ¿Y tú?» si
     acertaste) y la respuesta con su sello.
   Se dibujan en el teléfono (canvas), sin servidor, y se comparten con el menú del sistema; si no se puede, se
   descargan; y si no se puede dibujar, se comparte el texto como antes.
   Pruebas: tests/memoria-compartir.test.mjs y tests/e2e/memoria.cjs.
   ============================================================ */
const MC_W = 1080, MC_H = 1350;
const MC_TINTA = "#161A2E", MC_SUAVE = "#5A6183", MC_PAPEL = "#FFF8EA", MC_AMBAR = "#FFD66B", MC_AZUL = "#3949C9";
const MC_CONECTORES = /^(por|de|del|y|o|a|en|que|con|al|la|el|los|las|un|una|se|es|mide)$/i;

/* -------- Lo que no necesita canvas (y se prueba solo) -------- */
/* La pieza de un dato: el cuadro donde está, las piezas puestas en él y cuál es la de ese dato (k, o null si no tiene
   pieza o todavía no la pones). null si no hay nada que mostrar del cuadro (sale entero) */
function memCompPieza(x, S, lib) {
  S = S || STATE; lib = lib || MEMORIA_LIB;
  if (!x || x.a != null || typeof pzEstado !== "function" || !PZ_CUADROS[x.tema]) return null;
  const M = memoriaDatos(S), st = pzEstado(S, lib)[x.tema] || pzVacio(x.tema);
  const key = Object.keys(M.dias).find(f => M.dias[f] === x.id && f >= PZ_DESDE && memDow(f) <= 4);
  const i = key ? Object.keys(st.en).map(Number).find(n => st.en[n] === key) : undefined;
  let cuadro, k = null;
  if (i !== undefined) { cuadro = Math.floor(i / PZ_N); k = i % PZ_N; } else { if (!st.n) return null; cuadro = pzCuadroActual(st); }
  const puestas = new Set(); for (let j = 0; j < PZ_N; j++) if (pzPuesta(st, cuadro * PZ_N + j)) puestas.add(j);
  if (!puestas.size) return null;
  return { t: x.tema, cuadro, puestas, k, n: puestas.size, completo: puestas.size >= PZ_N };
}
/* La cifra del dato que va subrayada: «8 minutos», «1.300 Tierras», «46 horas» (sin la palabra si es un conector) */
function memCompCifra(texto) {
  const m = /(\d[\d.,]*\d|\d)(\s+([a-záéíóúüñ%]+))?/i.exec(String(texto || "")); if (!m) return null;
  const pal = m[3] && !MC_CONECTORES.test(m[3]) ? m[2] : "";
  return { ini: m.index, fin: m.index + m[1].length + pal.length };
}
/* Partir un texto en líneas que caben en «ancho», recordando dónde empieza cada palabra */
function memCompLineas(medir, texto, ancho) {
  const out = []; let linea = [], w = 0, i = 0;
  String(texto || "").split(" ").forEach(p => {
    const pal = { p, i }; i += p.length + 1; if (!p) return;
    const pw = medir(p), sp = linea.length ? medir(" ") : 0;
    if (linea.length && w + sp + pw > ancho) { out.push(linea); linea = [pal]; w = pw; } else { linea.push(pal); w += sp + pw; }
  });
  if (linea.length) out.push(linea);
  return out;
}
/* La letra más grande (de max a min) con que el texto entra en el alto */
function memCompAjustar(g, texto, ancho, alto, max, min, fuente, lh) {
  let px = max, lineas;
  for (; px >= min; px -= 2) { g.font = fuente(px); lineas = memCompLineas(s => g.measureText(s).width, texto, ancho); if (lineas.length * px * lh <= alto) break; }
  px = Math.max(px, min); g.font = fuente(px);
  return { px, lineas: memCompLineas(s => g.measureText(s).width, texto, ancho), lh: px * lh };
}

/* -------- Dibujar -------- */
const mcF = (peso, px, t) => `${peso} ${px}px ${t ? "'Bricolage Grotesque'" : "'Figtree'"}, system-ui, -apple-system, 'Segoe UI', sans-serif`;
function mcImagen(src) {
  return new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
}
async function mcFuentes() {
  if (!document.fonts || !document.fonts.load) return;
  try { await Promise.all(["800 60px 'Bricolage Grotesque'", "700 54px 'Bricolage Grotesque'", "500 46px 'Figtree'", "600 30px 'Figtree'", "700 30px 'Figtree'", "800 30px 'Figtree'"].map(f => document.fonts.load(f))); } catch (e) {}
}
function mcElefante(op) {
  if (typeof elefanteSVG !== "function") return Promise.resolve(null);
  const svg = elefanteSVG(Object.assign({ anim: false }, op || {}));
  if (typeof notaEleSvgImagen === "function") return notaEleSvgImagen(svg);
  return mcImagen("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
}
function mcRect(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function mcEspaciado(g, v) { if ("letterSpacing" in g) g.letterSpacing = v; }
/* Un párrafo palabra por palabra, con la cifra subrayada en amarillo */
function mcParrafo(g, aj, x, y, color, marca) {
  const sp = g.measureText(" ").width;
  aj.lineas.forEach((linea, n) => {
    const base = y + n * aj.lh; let cx = x, antes = false;
    linea.forEach((w, j) => {
      const ww = g.measureText(w.p).width, en = marca && w.i < marca.fin && w.i + w.p.length > marca.ini;
      if (en) {   // solo la parte de la palabra que es cifra (sin la coma que la sigue)
        const a = Math.max(0, marca.ini - w.i), z = Math.min(w.p.length, marca.fin - w.i);
        const x1 = cx + g.measureText(w.p.slice(0, a)).width, x2 = cx + g.measureText(w.p.slice(0, z)).width, desde = j && antes && !a ? x1 - sp : x1;
        g.fillStyle = MC_AMBAR; g.fillRect(desde, base - aj.px * 0.3, x2 - desde, aj.px * 0.42);
      }
      antes = en; cx += ww + sp;
    });
    cx = x; g.fillStyle = color;
    linea.forEach(w => { g.fillText(w.p, cx, base); cx += g.measureText(w.p).width + sp; });
  });
}
/* El cuadro con lo que tienes: huecos punteados, las piezas puestas (con el tinte de noche o atardecer) y la de este dato */
function mcTablero(g, img, info, x0, y0, w) {
  const s = w / 600, ruta = k => { const [c, r] = pzCelda(k); return new Path2D(pzPieza(info.t, c, r)); }, v = info.cuadro % 3;
  g.save(); g.translate(x0, y0); g.scale(s, s);
  g.setLineDash([5, 4]); g.lineWidth = 1.6; g.strokeStyle = "rgba(255,255,255,.36)"; g.fillStyle = "rgba(255,255,255,.06)";
  for (let k = 0; k < PZ_N; k++) if (!info.puestas.has(k)) { const p = ruta(k); g.fill(p); g.stroke(p); }
  g.setLineDash([]);
  info.puestas.forEach(k => {
    g.save(); g.clip(ruta(k)); g.drawImage(img, 0, 0, 600, 400);
    if (v) { g.globalCompositeOperation = "multiply"; g.globalAlpha = v === 1 ? .58 : .42; g.fillStyle = v === 1 ? "#1E2A6E" : "#F07A3C"; g.fillRect(0, 0, 600, 400); }
    g.restore();
  });
  if (!info.completo) { g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.1; info.puestas.forEach(k => g.stroke(ruta(k))); }
  if (info.k != null && !info.completo) { g.save(); g.shadowColor = "rgba(255,214,107,.95)"; g.shadowBlur = 18; g.strokeStyle = MC_AMBAR; g.lineWidth = 3.6; g.stroke(ruta(info.k)); g.restore(); }
  g.restore();
}
function mcCubrir(g, img, x, y, w, h) {
  const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore();
}
function mcPildora(g, txt, x, y, fondo, color, px) {
  g.font = mcF(800, px); mcEspaciado(g, "3px");
  const w = g.measureText(txt).width + 48, h = px + 30;
  g.fillStyle = fondo; mcRect(g, x, y, w, h, h / 2); g.fill();
  g.fillStyle = color; g.textBaseline = "middle"; g.fillText(txt, x + 24, y + h / 2 + 1); g.textBaseline = "alphabetic"; mcEspaciado(g, "0px");
  return w;
}
function mcMarca(g, x, y, color, sub, subColor) {
  g.font = mcF(800, 46, true); g.fillStyle = color; g.fillText("rumbo", x, y);
  g.fillStyle = "#F4AE3D"; g.beginPath(); g.arc(x + g.measureText("rumbo").width + 18, y - 9, 8, 0, Math.PI * 2); g.fill();
  if (sub) { g.font = mcF(700, 26); g.fillStyle = subColor; g.fillText(sub, x, y + 42); }
}
function mcEstrellas(g, id, w, h) {
  for (let i = 0; i < 46; i++) {
    const a = n => (memHash(id + n + i) % 1000) / 1000;
    g.fillStyle = `rgba(255,255,255,${(.15 + a("a") * .45).toFixed(2)})`; g.beginPath(); g.arc(a("x") * w, a("y") * h, 1.2 + a("r") * 2, 0, Math.PI * 2); g.fill();
  }
}
const mcLienzo = () => { const cv = document.createElement("canvas"); cv.width = MC_W; cv.height = MC_H; return cv; };
const mcBlob = cv => new Promise(res => cv.toBlob(res, "image/jpeg", .92));

/* La Postal de un dato */
async function memCompPostal(x, S) {
  S = S || STATE;
  const info = memCompPieza(x, S), tema = memoriaTema(x.tema);
  const [img, ele] = await Promise.all([mcImagen(typeof pzUrl === "function" ? pzUrl(x.tema) : ""), mcElefante({ animo: "feliz" }), mcFuentes()]);
  const cv = mcLienzo(), g = cv.getContext("2d");
  g.fillStyle = MC_PAPEL; g.fillRect(0, 0, MC_W, MC_H);
  const HOJA = 750;
  if (info && img) {   // tu cuadro, en el cielo de Rumbo
    const cielo = g.createLinearGradient(0, 0, 0, 800); cielo.addColorStop(0, "#10163D"); cielo.addColorStop(1, "#1E2766");
    g.fillStyle = cielo; g.fillRect(0, 0, MC_W, 800); mcEstrellas(g, x.id, MC_W, 780);
    let chip = `MI CUADRO · ${tema.n.toUpperCase()}`;
    const cuenta = info.completo ? "¡Completo!" : `${info.n} de 24`;
    g.font = mcF(800, 38, true); const wc = g.measureText(cuenta).width + (info.completo ? 0 : 110);
    g.font = mcF(800, 26); if (g.measureText(chip).width + 48 + 60 + wc + 80 > MC_W) chip = tema.n.toUpperCase();
    mcPildora(g, chip, 60, 40, "rgba(255,255,255,.13)", "#FFFFFF", 26);
    g.textAlign = "right"; g.fillStyle = info.completo ? MC_AMBAR : "#FFFFFF"; g.font = mcF(800, 38, true);
    if (info.completo) g.fillText(cuenta, MC_W - 60, 86);
    else { g.font = mcF(700, 26); g.globalAlpha = .7; g.fillText("piezas", MC_W - 60, 86); const wp = g.measureText("piezas").width; g.globalAlpha = 1; g.font = mcF(800, 38, true); g.fillText(cuenta, MC_W - 60 - wp - 10, 86); }
    g.textAlign = "left";
    mcTablero(g, img, info, 96, 124, 888);
  } else {   // el cuadro entero
    if (img) mcCubrir(g, img, 0, 0, MC_W, HOJA + 60); else { g.fillStyle = tema.c; g.fillRect(0, 0, MC_W, HOJA + 60); }
    mcPildora(g, tema.n.toUpperCase(), 60, 48, "rgba(12,17,48,.72)", "#FFFFFF", 26);
  }
  // la hoja
  g.fillStyle = MC_PAPEL; mcRect(g, 0, HOJA, MC_W, MC_H - HOJA + 60, 56); g.fill();
  const X = 72, ANCHO = MC_W - 2 * X;
  g.font = mcF(800, 28); mcEspaciado(g, "4px"); g.fillStyle = MC_AZUL; g.fillText("¿SABÍAS QUE…?", X, HOJA + 82);
  const wk = g.measureText("¿SABÍAS QUE…?").width; mcEspaciado(g, "0px");
  if (info && info.k != null && !info.completo) {
    g.font = mcF(700, 24); const t = "La pieza amarilla es este dato", tw = g.measureText(t).width;
    g.fillStyle = "#FFEFC2"; mcRect(g, X + wk + 18, HOJA + 52, tw + 32, 42, 21); g.fill();
    g.fillStyle = "#7A5C0E"; g.fillText(t, X + wk + 34, HOJA + 81);
  }
  const aj = memCompAjustar(g, x.t, ANCHO, 280, 54, 34, px => mcF(700, px, true), 1.14);
  const y0 = HOJA + 120 + aj.px * 0.82;
  mcParrafo(g, aj, X, y0, MC_TINTA, memCompCifra(x.t));
  const yF = y0 + (aj.lineas.length - 1) * aj.lh + 52;
  g.font = mcF(600, 28); g.fillStyle = MC_SUAVE; g.fillText("Fuente: " + x.f, X, yF);
  const sub = !info ? "Memoria de elefante · rumbo.biplot.cl" : info.completo ? "Lo armé en Memoria de elefante · rumbo.biplot.cl" : "Lo estoy armando en Memoria de elefante · rumbo.biplot.cl";
  mcMarca(g, X, MC_H - 92, MC_TINTA, sub, MC_SUAVE);
  if (ele) { const ew = 220, eh = ew * (ele.height / ele.width || .92); g.drawImage(ele, MC_W - ew - 30, MC_H - eh - 26, ew, eh); }
  return mcBlob(cv);
}

/* El Reto: la pregunta y la respuesta */
async function memCompReto(x, S) {
  S = S || STATE;
  const r = memoriaDatos(S).vf[x.id], respondio = r === true || r === false, acerto = respondio && r === x.v;
  const [img, ele] = await Promise.all([mcImagen(typeof pzUrl === "function" ? pzUrl(x.tema) : ""), mcElefante({ animo: acerto ? "feliz" : "normal" }), mcFuentes()]);
  // 1 · la pregunta
  const a = mcLienzo(), g = a.getContext("2d");
  g.fillStyle = "#0C1130"; g.fillRect(0, 0, MC_W, MC_H);
  if (img) { mcCubrir(g, img, 0, 0, MC_W, MC_H); g.fillStyle = "rgba(10,14,40,.76)"; g.fillRect(0, 0, MC_W, MC_H); }
  mcPildora(g, "RETO · ¿VERDADERO O FALSO?", 80, 84, MC_AMBAR, MC_TINTA, 28);
  g.font = mcF(700, 24); g.fillStyle = "rgba(255,255,255,.6)"; g.textAlign = "right"; g.fillText("1/2", MC_W - 70, 112); g.textAlign = "left";
  g.font = mcF(700, 36); g.fillStyle = "#C8D1FF";
  g.fillText(acerto ? "Yo le achunté. ¿Y tú?" : respondio ? "Esta me pilló. ¿Y a ti?" : "¿Tú qué crees?", 80, 238);
  const aj = memCompAjustar(g, x.a, MC_W - 160, 470, 100, 56, px => mcF(800, px, true), 1.04);
  const y0 = 290 + aj.px * 0.8;
  mcParrafo(g, aj, 80, y0, "#FFFFFF", null);
  const yb = Math.min(1000, y0 + (aj.lineas.length - 1) * aj.lh + aj.px * 0.3 + 80), bw = (MC_W - 160 - 28) / 2;
  [["Verdadero", "#5BD6A0", "rgba(91,214,160,.12)"], ["Falso", "#FF7D86", "rgba(255,125,134,.12)"]].forEach(([t, c, f], i) => {
    const bx = 80 + i * (bw + 28);
    g.fillStyle = f; mcRect(g, bx, yb, bw, 150, 40); g.fill(); g.lineWidth = 5; g.strokeStyle = c; g.stroke();
    g.font = mcF(800, 52, true); g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, bx + bw / 2, yb + 77); g.textAlign = "left"; g.textBaseline = "alphabetic";
  });
  g.font = mcF(700, 36); g.fillStyle = "#FFFFFF"; g.fillText("Piénsalo y desliza", 80, MC_H - 150);
  g.font = mcF(700, 28); g.fillStyle = "rgba(255,255,255,.6)"; g.fillText("Memoria de elefante · rumbo.biplot.cl", 80, MC_H - 104);
  g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(MC_W - 135, MC_H - 140, 55, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#0C1130"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(MC_W - 158, MC_H - 140); g.lineTo(MC_W - 112, MC_H - 140); g.moveTo(MC_W - 130, MC_H - 160); g.lineTo(MC_W - 110, MC_H - 140); g.lineTo(MC_W - 130, MC_H - 120); g.stroke();
  // 2 · la respuesta
  const b = mcLienzo(), h = b.getContext("2d"), verde = "#1F9D6B", rojo = "#D2455A", cs = x.v ? verde : rojo;
  h.fillStyle = MC_PAPEL; h.fillRect(0, 0, MC_W, MC_H);
  h.font = mcF(700, 24); h.fillStyle = MC_SUAVE; h.textAlign = "right"; h.fillText("2/2", MC_W - 70, 112); h.textAlign = "left";
  h.save(); h.translate(96, 250); h.rotate(-7 * Math.PI / 180);
  const sello = x.v ? "¡Verdadero!" : "¡Falso!"; h.font = mcF(800, 116, true); const sw = h.measureText(sello).width + 88;
  h.lineWidth = 9; h.strokeStyle = cs; mcRect(h, 0, -128, sw, 168, 28); h.stroke();
  h.lineWidth = 3; h.globalAlpha = .4; mcRect(h, 12, -116, sw - 24, 144, 20); h.stroke(); h.globalAlpha = 1;
  h.fillStyle = cs; h.fillText(sello, 44, 0); h.restore();
  const ac = memCompAjustar(h, x.a, MC_W - 160, 180, 54, 38, px => mcF(700, px, true), 1.14);
  const yc = 420 + ac.px * 0.8; mcParrafo(h, ac, 80, yc, MC_AZUL, null);
  const ye0 = yc + (ac.lineas.length - 1) * ac.lh + 40;
  const ae = memCompAjustar(h, x.e, MC_W - 160, 830 - ye0 - 60, 50, 32, px => mcF(500, px), 1.34);
  const ye = ye0 + ae.px * 0.9; mcParrafo(h, ae, 80, ye, MC_TINTA, null);
  h.font = mcF(600, 28); h.fillStyle = MC_SUAVE; h.fillText("Fuente: " + x.f, 80, ye + (ae.lineas.length - 1) * ae.lh + 56);
  if (ele) { const ew = 470, eh = ew * (ele.height / ele.width || .92); h.drawImage(ele, MC_W - ew - 10, MC_H - eh - 140, ew, eh); }
  if (acerto) {
    h.font = mcF(800, 38, true); const t = "¡Le achunté!", tw = h.measureText(t).width + 52, bx = MC_W - 470 - tw + 70, by = 860;
    h.fillStyle = "#FFFFFF"; mcRect(h, bx, by, tw, 76, [38, 38, 6, 38]); h.fill(); h.lineWidth = 5; h.strokeStyle = verde; h.stroke();
    h.fillStyle = verde; h.fillText(t, bx + 26, by + 51);
  }
  mcMarca(h, 80, MC_H - 92, MC_TINTA, "Un dato al día en Memoria de elefante · rumbo.biplot.cl", MC_SUAVE);
  return Promise.all([mcBlob(a), mcBlob(b)]);
}

/* -------- Compartir -------- */
function mcTexto(x) {
  const txt = `${x.t || (x.a + " " + (x.v ? "Verdadero." : "Falso.") + " " + x.e)} (Fuente: ${x.f}) · Dato de Memoria de elefante, en Rumbo`;
  if (navigator.share) return navigator.share({ text: txt }).catch(() => {});
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(() => toast("Copiado: pégalo donde quieras"), () => toast("No pude copiarlo", true));
  return toast("No pude compartirlo en este navegador", true);
}
let MC_OCUPADO = false;
async function memoriaCompartir(id, el) {
  const x = memoriaItem(id); if (!x || MC_OCUPADO) return;
  MC_OCUPADO = true; const txt0 = el ? el.textContent : ""; if (el) { el.disabled = true; el.textContent = "Preparando…"; }
  try {
    let blobs = null;
    try { blobs = x.a != null ? await memCompReto(x) : [await memCompPostal(x)]; } catch (e) { blobs = null; }
    if (!blobs || !blobs.length || !blobs.every(Boolean)) return mcTexto(x);
    const varias = blobs.length > 1, files = blobs.map((b, i) => new File([b], `rumbo-dato-${x.id}${varias ? "-" + (i + 1) : ""}.jpg`, { type: "image/jpeg" }));
    const texto = x.a != null ? "¿Verdadero o falso? Un reto de Memoria de elefante, en Rumbo · rumbo.biplot.cl" : "Un dato de Memoria de elefante, en Rumbo · rumbo.biplot.cl";
    try {
      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({ files, text: texto });
        if (typeof registrarCompartido === "function") registrarCompartido("Compartiste un dato");
        return;
      }
    } catch (e) { if (e && e.name === "AbortError") return; }
    files.forEach((f, i) => setTimeout(() => {
      const url = URL.createObjectURL(f), a = document.createElement("a");
      a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, i * 500));
    if (typeof registrarCompartido === "function") registrarCompartido("Compartiste un dato");
    toast(varias ? "Imágenes descargadas: compártelas donde quieras" : "Imagen descargada: compártela donde quieras");
  } finally {
    MC_OCUPADO = false;
    if (el && el.isConnected) { el.disabled = false; el.textContent = txt0; }
  }
}
