/* ============================================================
   RUMBO · 🧩 El rompecabezas de Memoria de elefante (v160)
   Cada tema tiene un cuadro ilustrado en su propio estilo, con Tito adentro (assets/memoria/cuadros/<tema>.webp y su
   miniatura <tema>-mini.webp), cortado en 24 piezas: 4 partes de 6 (arriba a la izquierda, arriba a la derecha, abajo a
   la izquierda y abajo a la derecha).
   - Las piezas (pzGanadas): cada dato o pregunta de lunes a viernes que Tito te contó desde el 7 de diciembre de 2026
     (PZ_DESDE) es una pieza de su tema; con la serie completa, la sexta («s:» + el lunes). Una semana arma una parte.
     El fin de semana no da piezas; ponerse al día con un día de la semana, sí.
   - Dónde va cada una (pzEstado): las puestas guardan su lugar (memoria.puestas = { pieza: { t: tema, i: lugar } }); las
     que esperan toman los primeros lugares libres de su tema, en orden. Sin huecos: lo que falta lo terminan las
     semanas siguientes de ese tema. El lugar i es la pieza i % 24 del cuadro i / 24: el primero de día, el segundo de
     noche y el tercero al atardecer (y vuelta a empezar).
   - Cada parte revela uno de los 4 hechos del cuadro (PZ_CUADROS); el ★ es el que está ilustrado.
   - Ponerlas: se arrastran a su lugar o se tocan (y vuelan solas); en el hueco se asoma la imagen. En Inicio, la pieza
     de hoy después de reaccionar (una pieza sin poner espera en su tema: Inicio la muestra solo el día que la ganas); en
     la sección, la parte de la semana bajo los cinco días; en el álbum, el cuadro de cada tema.
   - El cuadro completo se celebra (la imagen, los 4 hechos y cuántos datos) y da la medalla «Rompecabezas».
   La forma de cada pieza es fija por tema (pzPieza): los bordes de adentro llevan saliente o entrante según un hash.
   Pruebas: tests/rompecabezas.test.mjs y tests/e2e/memoria.cjs.
   ============================================================ */
const PZ_DESDE = "2026-12-07";
const PZ_N = 24, PZ_S = 100;
const PZ_VARIANTES = ["de día", "de noche", "al atardecer"];
/* El cuadro de cada tema: su nombre, su estilo, los 4 hechos (uno por parte) y cuál está ilustrado (ilu) */
const PZ_CUADROS = {
  elefantes: { n: "La historia de los elefantes", estilo: "Animación 3D", ilu: 0, h: ["Edad de hielo: los mamuts, parientes de los elefantes", "218 a. C.: Aníbal cruza los Alpes con elefantes", "Las manadas las guía la hembra mayor: la matriarca", "1977: nace en Kenia un refugio para elefantes huérfanos"] },
  animales: { n: "Grandes descubrimientos animales", estilo: "Cuaderno de naturalista", ilu: 0, h: ["1835: Darwin estudia las tortugas y pinzones de Galápagos", "1861: aparece el fósil del Archaeopteryx, mitad ave mitad dinosaurio", "1960: se descubre que los chimpancés usan herramientas", "1938: pescan un celacanto, un pez que se creía extinto"] },
  espacio: { n: "La carrera al espacio", estilo: "Retrofuturismo espacial", ilu: 2, h: ["1610: Galileo descubre cuatro lunas de Júpiter", "1957: el Sputnik 1, el primer satélite artificial", "1969: el ser humano pisa la Luna", "2021: despega el telescopio James Webb"] },
  planeta: { n: "Cuidar el planeta", estilo: "Anime", ilu: 2, h: ["1872: Yellowstone, el primer parque nacional del mundo", "1963: nace del mar la isla volcánica Surtsey", "1977: en Kenia empieza el Cinturón Verde: más de 50 millones de árboles", "1986: se prohíbe la caza comercial de ballenas"] },
  historia: { n: "Viaje en el tiempo", estilo: "Pintura egipcia", ilu: 0, h: ["c. 2560 a. C.: se termina la Gran Pirámide de Guiza", "1368–1644: la Gran Muralla toma la forma que hoy vemos", "c. 1450: los incas construyen Machu Picchu", "1903: el primer vuelo con motor"] },
  ia: { n: "Las máquinas que piensan", estilo: "Cyberpunk", ilu: 2, h: ["1843: Ada Lovelace escribe el primer programa", "1950: Alan Turing pregunta si las máquinas pueden pensar", "1997: una computadora le gana al campeón mundial de ajedrez", "Hoy: la IA ayuda a cuidar elefantes escuchando sus sonidos"] },
  tecnologia: { n: "Inventos que cambiaron todo", estilo: "Steampunk", ilu: 2, h: ["c. 3500 a. C.: en Mesopotamia aparece la rueda", "c. 1440: Gutenberg inventa la imprenta", "1879: la ampolleta de Edison alumbra por horas", "1991: nace la World Wide Web"] },
  cuerpo: { n: "La historia de la salud", estilo: "Cerámica griega", ilu: 0, h: ["776 a. C.: los primeros Juegos Olímpicos, en Olimpia", "1796: Jenner crea la primera vacuna", "1895: Röntgen descubre los rayos X", "1928: Fleming descubre la penicilina"] },
  mente: { n: "Entender la mente", estilo: "Surrealismo", ilu: 3, h: ["Hace 2.500 años: la meditación bajo el árbol Bodhi", "c. 300 a. C.: Zenón enseña el estoicismo en Atenas", "1888: Ramón y Cajal muestra que el cerebro está hecho de neuronas", "1953: se descubre el sueño REM, cuando soñamos"] },
  plata: { n: "La historia del dinero", estilo: "Pintura china", ilu: 1, h: ["c. 600 a. C.: en Lidia se acuñan las primeras monedas", "Siglo XI: China imprime el primer papel moneda", "1472: abre en Siena el banco más antiguo que sigue funcionando", "Hoy: ahorrar un poco cada mes hace crecer tu plata"] },
  palabras: { n: "La historia de la escritura", estilo: "Manga", ilu: 3, h: ["c. 3200 a. C.: en Sumeria nace la escritura", "1799: aparece la piedra de Rosetta, la llave de los jeroglíficos", "c. 285 a. C.: la Biblioteca de Alejandría junta miles de rollos", "1605: se publica Don Quijote"] },
  chile: { n: "Chile en el tiempo", estilo: "Arpillera chilena", ilu: 1, h: ["Entre 1250 y 1500: el pueblo rapanui talla los moái", "1883: Valparaíso estrena su primer ascensor", "2000: las iglesias de Chiloé, Patrimonio de la Humanidad", "2013: se inaugura ALMA en el desierto de Atacama"] },
  arte: { n: "El arte a través del tiempo", estilo: "Impresionismo", ilu: 3, h: ["Hace unos 17.000 años: las pinturas de Lascaux", "Siglo IV a. C.: el teatro de Epidauro y su acústica", "1508–1512: Miguel Ángel pinta la bóveda de la Capilla Sixtina", "1887: el gramófono pone música en las casas"] },
  comida: { n: "La historia de la comida", estilo: "Plastilina", ilu: 3, h: ["Hace 9.000 años: en México se domestica el maíz", "1498: se abre la ruta de las especias por mar", "Hace más de 7.000 años: en los Andes se domestica la papa", "Mayas y mexicas: el cacao como bebida… y como moneda"] },
  videojuegos: { n: "La historia de los videojuegos", estilo: "Videojuego de mundo abierto", ilu: 3, h: ["1958: Tennis for Two, uno de los primeros videojuegos, se juega en un osciloscopio", "1972: Pong llena de máquinas los bares y salones de juego", "1985: Super Mario Bros. revive los videojuegos en casa", "2001: Grand Theft Auto III lleva las ciudades de mundo abierto al 3D"] },
};
function pzCuadro(t) { return PZ_CUADROS[t] || { n: memoriaTema(t).n, estilo: "", ilu: -1, h: ["", "", "", ""] }; }
function pzUrl(t, mini) { return `assets/memoria/cuadros/${t}${mini ? "-mini" : ""}.webp`; }

/* -------- La forma de las piezas: 6 × 4 celdas de 100 -------- */
const pzSigno = (t, tipo, a, b) => (memHash(t + tipo + a + "," + b) & 1) ? 1 : -1;
const pzF1 = v => Math.round(v * 10) / 10;
function pzBorde(ax, ay, bx, by, sg) {
  if (!sg) return ` L${bx} ${by}`;
  const ux = bx - ax, uy = by - ay, ox = uy, oy = -ux, P = (t, h) => `${pzF1(ax + ux * t + ox * h * sg)} ${pzF1(ay + uy * t + oy * h * sg)}`;
  return ` L${P(.34, 0)} C${P(.40, 0)} ${P(.42, .06)} ${P(.38, .12)} C${P(.33, .20)} ${P(.40, .26)} ${P(.50, .26)} C${P(.60, .26)} ${P(.67, .20)} ${P(.62, .12)} C${P(.58, .06)} ${P(.60, 0)} ${P(.66, 0)} L${bx} ${by}`;
}
function pzPieza(t, c, r) {
  const x = c * PZ_S, y = r * PZ_S;
  const top = r > 0 ? -pzSigno(t, "h", c, r - 1) : 0, der = c < 5 ? pzSigno(t, "v", c, r) : 0, abj = r < 3 ? pzSigno(t, "h", c, r) : 0, izq = c > 0 ? -pzSigno(t, "v", c - 1, r) : 0;
  return `M${x} ${y}` + pzBorde(x, y, x + PZ_S, y, top) + pzBorde(x + PZ_S, y, x + PZ_S, y + PZ_S, der) + pzBorde(x + PZ_S, y + PZ_S, x, y + PZ_S, abj) + pzBorde(x, y + PZ_S, x, y, izq) + "Z";
}
/* La pieza k del cuadro (0 a 23): la parte k / 6 es un cuadrante de 3 × 2; dentro, un orden salteado */
const PZ_ORDEN = [[0, 2, 4, 1, 5, 3], [1, 3, 5, 0, 4, 2], [3, 1, 5, 2, 0, 4], [4, 0, 2, 5, 1, 3]];
function pzCelda(k) { const p = Math.floor(k / 6) % 4, q = PZ_ORDEN[p][k % 6]; return [(p % 2) * 3 + q % 3, Math.floor(p / 2) * 2 + Math.floor(q / 3)]; }

/* -------- Las piezas de la persona -------- */
function pzValida(v) { return !!v && typeof v === "object" && typeof v.t === "string" && Number.isInteger(v.i) && v.i >= 0; }
/* Las ganadas: los días de semana vistos desde PZ_DESDE (del tema de su dato) y la serie completa de cada semana (del
   tema que más se repitió en ella) */
const PZ_INDICE = typeof WeakMap === "function" ? new WeakMap() : null;
function pzTemaDe(id, lib) {   // el tema de un dato, con un índice por id (se arma una vez por biblioteca)
  if (!PZ_INDICE) { const x = memoriaItem(id, lib); return x ? x.tema : ""; }
  let m = PZ_INDICE.get(lib);
  if (!m) { m = new Map(); (lib.datos || []).concat(lib.vf || []).forEach(x => m.set(x.id, x.tema)); PZ_INDICE.set(lib, m); }
  return m.get(id) || "";
}
function pzGanadas(S, lib) {
  lib = lib || MEMORIA_LIB; const M = memoriaDatos(S), out = [], semanas = {};
  if (!lib) return out;
  Object.keys(M.dias).sort().forEach(f => {
    if (f < PZ_DESDE || memDow(f) > 4) return;
    const x = { tema: pzTemaDe(M.dias[f], lib) }; if (!PZ_CUADROS[x.tema]) return;
    out.push({ key: f, t: x.tema, orden: f });
    const l = memLunes(f); (semanas[l] = semanas[l] || []).push(x.tema);
  });
  Object.keys(semanas).forEach(l => {
    const ts = semanas[l]; if (ts.length < 5) return;
    const n = {}; ts.forEach(t => { n[t] = (n[t] || 0) + 1; });
    const t = ts.reduce((a, b) => n[b] > n[a] ? b : a, ts[0]);
    out.push({ key: "s:" + l, t, orden: memSumar(l, 4) + "~", serie: true });
  });
  return out;
}
/* Dónde va cada pieza, por tema: en { lugar: pieza } (las puestas), esperan [{ key, t, i, serie }] (en orden de lugar)
   y movidas (puestas que chocaron al juntar dos equipos: toman el primer lugar libre) */
function pzEstado(S, lib) {
  const M = memoriaDatos(S), E = {}, choque = [];
  const T = t => E[t] || (E[t] = { t, en: {}, esperan: [], movidas: [], n: 0, ocupado: new Set(), cur: 0 });
  const tomar = st => { let i = st.cur; while (st.ocupado.has(i)) i++; st.ocupado.add(i); st.cur = i + 1; return i; };
  Object.keys(M.puestas).sort().forEach(key => {
    const v = M.puestas[key]; if (!pzValida(v)) return;
    const st = T(v.t); if (st.ocupado.has(v.i)) return choque.push({ key, t: v.t });
    st.en[v.i] = key; st.ocupado.add(v.i); st.n++;
  });
  choque.forEach(c => { const st = T(c.t), i = tomar(st); st.en[i] = c.key; st.n++; st.movidas.push({ key: c.key, i }); });
  pzGanadas(S, lib).filter(g => !pzValida(M.puestas[g.key])).sort((a, b) => a.orden < b.orden ? -1 : a.orden > b.orden ? 1 : 0)
    .forEach(g => { const st = T(g.t); st.esperan.push({ key: g.key, t: g.t, i: tomar(st), serie: !!g.serie }); });
  return E;
}
function pzVacio(t) { return { t, en: {}, esperan: [], movidas: [], n: 0, ocupado: new Set(), cur: 0 }; }
function pzTema(S, t, lib) { return pzEstado(S, lib)[t] || pzVacio(t); }
const pzPuesta = (st, i) => st.en[i] != null;
function pzParteLista(st, cuadro, parte) { for (let j = 0; j < 6; j++) if (!pzPuesta(st, cuadro * PZ_N + parte * 6 + j)) return false; return true; }
function pzCuadroListo(st, cuadro) { for (let p = 0; p < 4; p++) if (!pzParteLista(st, cuadro, p)) return false; return true; }
function pzEnCuadro(st, cuadro) { let n = 0; for (let k = 0; k < PZ_N; k++) if (pzPuesta(st, cuadro * PZ_N + k)) n++; return n; }
function pzSiguiente(st) { let i = 0; while (pzPuesta(st, i)) i++; return i; }
/* Los cuadros completos de un tema (sin la biblioteca: con lo puesto basta) */
function pzCompletosTema(st) { let n = 0; const max = Math.max(-1, ...Object.keys(st.en).map(Number)); for (let c = 0; c * PZ_N <= max; c++) if (pzCuadroListo(st, c)) n++; return n; }
const PZ_SIN_LIB = { datos: [], vf: [] };
function pzCompletos(S) { const E = pzEstado(S, PZ_SIN_LIB); return Object.values(E).reduce((a, st) => a + pzCompletosTema(st), 0); }
/* El cuadro que se muestra: el de la primera pieza que espera; si no hay, el que se está armando (recién completo: ese) */
function pzCuadroActual(st) {
  if (st.esperan.length) return Math.floor(st.esperan[0].i / PZ_N);
  const s = pzSiguiente(st); return s > 0 && s % PZ_N === 0 ? s / PZ_N - 1 : Math.floor(s / PZ_N);
}
/* Un hecho se revela al armar su parte en el primer cuadro (después ya los sabes todos) */
function pzHechoVisto(st, parte) { return pzParteLista(st, 0, parte); }

/* -------- Dibujarlo -------- */
let PZ_UID = 0, PZ_ANIM = null, PZ_LISTA = null;   // PZ_ANIM: la recién puesta (brilla un pintado); PZ_LISTA: la parte recién armada
function pzTinte(cuadro) { const v = cuadro % 3; return v ? `<rect class="pz-tinte ${v === 1 ? "is-noche" : "is-tarde"}" width="600" height="400"/>` : ""; }
function pzImg(t, cuadro, mini) { return `<image href="${pzUrl(t, mini)}" width="600" height="400" preserveAspectRatio="none"/>${pzTinte(cuadro)}`; }
/* El tablero: una parte (vista "parte") o el cuadro entero. o = { t, cuadro, vista, parte, puestas: Set(k), metas: Set(k)
   (los huecos de las piezas en la mano: ahí se asoma la imagen), nueva (k de la recién puesta), brilla, mini, label } */
function pzTablero(o) {
  const id = "pz" + (++PZ_UID), parte = o.parte || 0, cuadro = o.cuadro || 0, P = o.puestas || new Set(), Mt = o.metas || new Set();
  const ks = o.vista === "parte" ? [0, 1, 2, 3, 4, 5].map(j => parte * 6 + j) : Array.from({ length: PZ_N }, (_, k) => k);
  const bx = (parte % 2) * 300, by = Math.floor(parte / 2) * 200, vb = o.vista === "parte" ? `${bx - 30} ${by - 30} 360 260` : "-2 -2 604 404";
  const d = k => { const [c, r] = pzCelda(k); return pzPieza(o.t, c, r); };
  const nueva = o.nueva != null && P.has(o.nueva) && ks.includes(o.nueva) ? o.nueva : null;
  const puestas = ks.filter(k => P.has(k) && k !== nueva), metas = ks.filter(k => Mt.has(k) && !P.has(k)), vacias = ks.filter(k => !P.has(k) && !Mt.has(k));
  const img = pzImg(o.t, cuadro, o.mini), entera = P.size >= PZ_N;
  return `<svg viewBox="${vb}" role="img" aria-label="${escapeAttr(o.label || "Rompecabezas")}"><defs>
    <clipPath id="${id}p">${puestas.map(k => `<path d="${d(k)}"/>`).join("")}</clipPath><clipPath id="${id}m">${metas.map(k => `<path d="${d(k)}"/>`).join("")}</clipPath>${nueva != null ? `<clipPath id="${id}n"><path d="${d(nueva)}"/></clipPath>` : ""}</defs>
    ${vacias.map(k => `<path class="pz-vac" d="${d(k)}"/>`).join("")}
    ${metas.length ? `<g clip-path="url(#${id}m)" opacity=".24">${img}</g>` : ""}
    ${puestas.length ? `<g clip-path="url(#${id}p)"${o.brilla ? ` class="pz-brilla"` : ""}>${img}</g>` : ""}
    ${entera ? "" : puestas.map(k => `<path class="pz-costura" d="${d(k)}"/>`).join("")}
    ${metas.map(k => `<path class="pz-meta" data-slot="${k}" d="${d(k)}"/>`).join("")}
    ${nueva != null ? `<g class="pz-pop"><g clip-path="url(#${id}n)">${img}</g><path class="pz-costura" d="${d(nueva)}"/></g>` : ""}
  </svg>`;
}
/* Una pieza en la mano: se arrastra a su lugar o se toca */
function pzSuelta(p, n) {
  const k = p.i % PZ_N, cuadro = Math.floor(p.i / PZ_N), [c, r] = pzCelda(k), id = "pz" + (++PZ_UID), dd = pzPieza(p.t, c, r);
  const nombre = p.serie ? "La pieza de la serie completa" : `La pieza del ${memoriaFecha(p.key)}`;
  return `<button type="button" class="pz-suelta" data-action="mem-pz" data-key="${escapeAttr(p.key)}" data-k="${k}" style="--rot:${[-7, 5, -3, 8][n % 4]}deg" aria-label="${escapeAttr(nombre)}: ponerla en su lugar" title="Arrástrala a su lugar o tócala">
    <svg viewBox="${c * PZ_S - 30} ${r * PZ_S - 30} 160 160" aria-hidden="true"><defs><clipPath id="${id}"><path d="${dd}"/></clipPath></defs><path class="pz-sombra" d="${dd}" transform="translate(4 6)"/><g clip-path="url(#${id})">${pzImg(p.t, cuadro, false)}</g><path class="pz-borde" d="${dd}"/></svg>${p.serie ? `<span class="pz-suelta__s" aria-hidden="true">★</span>` : ""}</button>`;
}
const pzVariante = cuadro => cuadro > 0 ? ` · ${PZ_VARIANTES[cuadro % 3]}` : "";
/* El bloque: el encabezado, el tablero, las piezas en la mano y, si la parte quedó armada, su hecho.
   op = { t, st, esperan (las que se pueden poner aquí), puestas (las piezas de este momento ya puestas), donde
   ("inicio" | "semana"), vacio (el texto sin piezas) } */
function pzBloqueHtml(op) {
  const t = op.t, st = op.st, cfg = pzCuadro(t), tema = memoriaTema(t);
  const lista = PZ_LISTA && PZ_LISTA.t === t && pzPuesta(st, PZ_LISTA.i) && (op.donde !== "inicio" || op.claves.includes(PZ_LISTA.key)) ? PZ_LISTA : null;
  const ult = op.puestas.length ? Math.max(...op.puestas) : null;
  const foco = lista ? lista.i : op.esperan.length ? op.esperan[0].i : ult != null ? ult : pzSiguiente(st);
  const cuadro = Math.floor(foco / PZ_N), parte = Math.floor((foco % PZ_N) / 6);
  const enParte = p => Math.floor(p.i / PZ_N) === cuadro && Math.floor((p.i % PZ_N) / 6) === parte;
  const mano = lista ? [] : op.esperan.filter(enParte), quedan = lista ? op.esperan.length : 0;
  const P = new Set(); for (let k = 0; k < PZ_N; k++) if (pzPuesta(st, cuadro * PZ_N + k)) P.add(k);
  const nP = [0, 1, 2, 3, 4, 5].filter(j => P.has(parte * 6 + j)).length, armada = nP === 6 && !mano.length;
  const anim = PZ_ANIM && PZ_ANIM.t === t && Math.floor(PZ_ANIM.i / PZ_N) === cuadro ? PZ_ANIM : null;
  const titulo = mano.length ? (op.donde === "inicio" ? (mano.length > 1 ? "Tus piezas de hoy" : "Tu pieza de hoy") : (mano.length > 1 ? "Tus piezas por poner" : "Tu pieza por poner"))
    : armada ? "¡Parte armada!" : `Tu cuadro ${tema.d}`;
  const tablero = pzTablero({ t, cuadro, vista: "parte", parte, puestas: P, metas: new Set(mano.map(p => p.i % PZ_N)), nueva: anim ? anim.i % PZ_N : null, brilla: !!(anim && armada), label: `${cfg.n}, parte ${parte + 1} de 4: ${nP} de 6 piezas` });
  const listo = armada ? `<div class="pz-listo"><span>¡Armaste la parte ${parte + 1} de 4${cuadro ? ` (${PZ_VARIANTES[cuadro % 3]})` : ""}!</span><b class="pz-hecho">${escapeHtml(cfg.h[parte])}</b>
      ${parte === 3 ? "<span>¡Cuadro completo!</span>" : quedan ? "" : `<span>La próxima vez que vuelva ${escapeHtml(tema.n)}, sigues con la parte ${parte + 2}.</span>`}</div>
    ${quedan ? `<button type="button" class="btn btn--cian btn-block" data-action="mem-pz-seguir">${quedan === 1 ? "Poner la pieza que te queda" : `Poner las ${quedan} piezas que te quedan`}</button>` : ""}
    <div class="pz-tablero pz-tablero--todo">${pzTablero({ t, cuadro, vista: "todo", puestas: P, label: `${cfg.n}: ${P.size} de 24 piezas` })}</div>` : "";
  return `<div class="pz" data-pz="${escapeAttr(t)}">
    <div class="pz__cab"><b>${escapeHtml(titulo)}</b><span class="muted">Parte ${parte + 1} de 4 · ${nP} de 6${pzVariante(cuadro)}</span></div>
    <div class="pz-tablero">${tablero}</div>
    ${mano.length ? `<div class="pz-bandeja">${mano.map(pzSuelta).join("")}<span class="pz-pista">${mano.length > 1 ? "Arrástralas a su lugar o tócalas" : "Arrástrala a su lugar o tócala"}</span></div>` : ""}
    ${listo || (!mano.length && !nP && op.vacio ? `<p class="pz-pista">${op.vacio}</p>` : "")}
  </div>`;
}
/* En Inicio: la pieza de hoy (y el viernes, la de la serie completa), después de reaccionar */
function pzInicioHtml(hoy) {
  if (hoy < PZ_DESDE || memDow(hoy) > 4 || !MEMORIA_LIB) return "";
  const claves = [hoy].concat(memDow(hoy) === 4 ? ["s:" + memLunes(hoy)] : []), E = pzEstado(STATE);
  const st = Object.values(E).find(s => s.esperan.some(p => claves.includes(p.key)) || claves.some(k => Object.values(s.en).includes(k)));
  if (!st) return "";
  const esperan = st.esperan.filter(p => claves.includes(p.key)), puestas = Object.keys(st.en).filter(i => claves.includes(st.en[i])).map(Number);
  return `<div class="pz-inicio">${pzBloqueHtml({ t: st.t, st, esperan, puestas, claves, donde: "inicio" })}</div>`;
}
/* En la sección: la parte de la semana, bajo los cinco días (con las piezas del tema que esperan) */
function pzSemanaHtml(serie, hoy) {
  if (memLunes(hoy) < PZ_DESDE || !MEMORIA_LIB) return "";
  const vistos = serie.dias.filter(d => d.x).map(d => d.x.tema), n = {}; vistos.forEach(t => { n[t] = (n[t] || 0) + 1; });
  const t = vistos.length ? vistos.reduce((a, b) => n[b] > n[a] ? b : a, vistos[0]) : serie.tema;   // el tema de lo que viste esta semana
  const st = pzTema(STATE, t), claves = serie.dias.map(d => d.f).concat(["s:" + serie.lunes]);
  const puestas = Object.keys(st.en).filter(i => claves.includes(st.en[i])).map(Number);
  return `<div class="pz-semana">${pzBloqueHtml({ t, st, esperan: st.esperan, puestas, claves, donde: "semana", vacio: "Cada dato de lunes a viernes es una pieza; con la serie completa, la sexta. Una semana arma una parte del cuadro." })}</div>`;
}
/* En el álbum: el cuadro de un tema, chico (lo que tienes en color; lo demás, en gris) */
function pzMiniHtml(t, st, vistos, total) {
  const cfg = pzCuadro(t), tema = memoriaTema(t), cuadro = pzCuadroActual(st), n = pzEnCuadro(st, cuadro), listo = n === PZ_N;
  const P = new Set(); for (let k = 0; k < PZ_N; k++) if (pzPuesta(st, cuadro * PZ_N + k)) P.add(k);
  const esperan = st.esperan.length;
  return `<button type="button" class="pz-mini" data-action="mem-filtro" data-v="${escapeAttr(t)}" aria-label="${escapeAttr(`${tema.n}: ${listo ? "cuadro completo" : n + " de 24 piezas"}${esperan ? `, ${esperan} por poner` : ""}`)}">
    <span class="pz-mini__t"><span>${escapeHtml(tema.n)}</span><span class="${listo ? "is-ok" : ""}">${listo ? "✓ completo" : `${n} de 24`}</span></span>
    <span class="pz-tablero">${pzTablero({ t, cuadro, vista: "todo", puestas: P, mini: true, label: `${cfg.n}${pzVariante(cuadro)}` })}</span>
    <span class="pz-mini__p">${esperan ? `<b>🧩 ${esperan === 1 ? "1 pieza" : esperan + " piezas"} por poner</b>` : `${vistos} de ${total} datos`}</span>
  </button>`;
}
/* Al tocar un tema en el álbum: el cuadro grande, las piezas por poner y los hechos (se revelan al armar su parte) */
function pzTemaHtml(t, vistos, total) {
  const st = pzTema(STATE, t), cfg = pzCuadro(t), tema = memoriaTema(t), cuadro = pzCuadroActual(st), n = pzEnCuadro(st, cuadro), completos = pzCompletosTema(st);
  const P = new Set(); for (let k = 0; k < PZ_N; k++) if (pzPuesta(st, cuadro * PZ_N + k)) P.add(k);
  const mano = st.esperan.filter(p => Math.floor(p.i / PZ_N) === cuadro);
  const anim = PZ_ANIM && PZ_ANIM.t === t && Math.floor(PZ_ANIM.i / PZ_N) === cuadro ? PZ_ANIM.i % PZ_N : null;
  const hechos = cfg.h.map((h, p) => pzHechoVisto(st, p)
    ? `<li>${escapeHtml(h)}${p === cfg.ilu ? ` <span class="pz-ilu">★ en el cuadro</span>` : ""}</li>`
    : `<li class="is-oculto">Parte ${p + 1}: se revela al armarla</li>`).join("");
  return `<div class="pz pz--tema" data-pz="${escapeAttr(t)}">
    <div class="pz__cab"><b>«${escapeHtml(cfg.n)}»</b><span class="muted">${n === PZ_N ? "✓ completo" : `${n} de 24`}${pzVariante(cuadro)}</span></div>
    <p class="text-xs muted">Estilo: ${escapeHtml(cfg.estilo)} · ${vistos} de ${total} datos ${escapeHtml(tema.d)}${completos ? ` · ${completos === 1 ? "1 cuadro completo" : completos + " cuadros completos"}` : ""}</p>
    <div class="pz-tablero">${pzTablero({ t, cuadro, vista: "todo", puestas: P, metas: new Set(mano.map(p => p.i % PZ_N)), nueva: anim, label: `${cfg.n}${pzVariante(cuadro)}: ${n} de 24 piezas` })}</div>
    ${mano.length ? `<div class="pz-bandeja">${mano.map(pzSuelta).join("")}<span class="pz-pista">${mano.length > 1 ? "Arrástralas a su lugar o tócalas" : "Arrástrala a su lugar o tócala"}</span></div>`
      : !st.n ? `<p class="pz-pista">Cada dato ${escapeHtml(tema.d)} de lunes a viernes es una pieza de este cuadro; llegan en su semana.</p>` : ""}
    <ol class="pz-hechos">${hechos}</ol>
    ${completos ? `<button type="button" class="btn-link" data-action="mem-pz-ver" data-t="${escapeAttr(t)}" data-c="${Math.max(0, completos - 1)}">Ver tu cuadro completo</button>` : ""}
  </div>`;
}
/* ¡Cuadro completo!: la imagen entera, su nombre, los 4 hechos y con cuántos datos lo armaste */
function pzCelebrar(t, cuadro) {
  const cfg = pzCuadro(t), tema = memoriaTema(t), st = pzTema(STATE, t);
  const claves = []; for (let k = 0; k < PZ_N; k++) { const key = st.en[cuadro * PZ_N + k]; if (key) claves.push(key); }
  const series = claves.filter(k => k.startsWith("s:")).length, datos = claves.length - series, v = cuadro % 3;
  openModal("¡Cuadro completo!", `<div class="pz-fin">
    <div class="pz-fin__img${v === 1 ? " is-noche" : v === 2 ? " is-tarde" : ""}"><img src="${pzUrl(t)}" alt="${escapeAttr(`${cfg.n}, estilo ${cfg.estilo}`)}" width="1200" height="800"></div>
    <h3 class="pz-fin__t">${escapeHtml(cfg.n)}</h3>
    <p class="text-sm soft">${escapeHtml(tema.n)} · estilo ${escapeHtml(cfg.estilo)}${pzVariante(cuadro)}</p>
    <ol class="pz-hechos">${cfg.h.map((h, p) => `<li>${escapeHtml(h)}${p === cfg.ilu ? ` <span class="pz-ilu">★ en el cuadro</span>` : ""}</li>`).join("")}</ol>
    <p class="text-sm">Lo armaste con ${datos === 1 ? "1 dato" : datos + " datos"} ${escapeHtml(tema.d)}${series ? ` y ${series === 1 ? "1 serie completa" : series + " series completas"}` : ""}.</p>
    <p class="text-sm soft">El próximo cuadro de ${escapeHtml(tema.n)}: la misma escena ${PZ_VARIANTES[(cuadro + 1) % 3]}.</p>
    <button type="button" class="btn btn--primary btn-block mt-16" data-action="mem-pz-ok">¡Qué lindo!</button>
  </div>`);
}

/* -------- Ponerlas -------- */
function pzRepintar() { if (typeof CURRENT !== "undefined" && CURRENT === "memoria") rerender(); else memoriaRepintarInicio(); PZ_ANIM = null; }
/* Pone una pieza en su lugar (y deja arreglados los choques de dos equipos) */
function pzPoner(key, S) {
  S = S || STATE; const M = memoriaDatos(S), E = pzEstado(S); let p = null;
  Object.values(E).forEach(st => { st.movidas.forEach(m => { M.puestas[m.key] = { t: st.t, i: m.i }; }); const e = st.esperan.find(x => x.key === key); if (e) p = e; });
  if (!p) return null;
  M.puestas[key] = { t: p.t, i: p.i }; M.ts = Date.now();
  const st = pzTema(S, p.t), cuadro = Math.floor(p.i / PZ_N), parte = Math.floor((p.i % PZ_N) / 6);
  const r = { t: p.t, i: p.i, key, parte: pzParteLista(st, cuadro, parte), cuadro: pzCuadroListo(st, cuadro) };
  if (S !== (typeof STATE !== "undefined" ? STATE : null)) return r;
  saveState();
  PZ_ANIM = r; PZ_LISTA = r.parte ? r : null;
  pzRepintar();
  if (r.parte) setTimeout(() => pzChispas(r.t), 30);
  if (r.cuadro) {
    if (STATE.gamif && STATE.gamif.equipped && STATE.gamif.equipped.confeti && typeof launchConfetti === "function") launchConfetti();
    setTimeout(() => pzCelebrar(r.t, cuadro), 900);
  }
  if (typeof checkBadges === "function") setTimeout(checkBadges, r.cuadro ? 1600 : 600);
  return r;
}
function pzChispas(t) {
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = document.querySelector(`.pz[data-pz="${CSS.escape(t)}"]`); if (!el) return;
  const cs = ["#F4AE3D", "#3949C9", "#E8484F", "#43C08A"];
  for (let i = 0; i < 18; i++) { const s = document.createElement("i"); s.className = "pz-chispa"; s.style.cssText = `left:50%;top:40%;background:${cs[i % 4]};--dx:${Math.round(Math.cos(i) * (60 + i * 4))}px;--dy:${Math.round(Math.sin(i * 1.7) * 70 - 30)}px`; el.appendChild(s); setTimeout(() => s.remove(), 1000); }
}
/* Arrastrar o tocar: el lugar de la pieza en la pantalla, según el tablero */
let PZ_ARR = null, PZ_IGNORAR = -1e9;   // tras arrastrar, el clic que llega solo se ignora (con el reloj del navegador, no la hora)
const pzAhora = () => typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
function pzMeta(btn) {
  const pz = btn.closest(".pz"), svg = pz && pz.querySelector(".pz-tablero svg"); if (!svg || !svg.getScreenCTM) return null;
  const m = svg.getScreenCTM(); if (!m) return null;
  const [c, r] = pzCelda(+btn.dataset.k), p = new DOMPoint(c * PZ_S + 50, r * PZ_S + 50).matrixTransform(m);
  return { x: p.x, y: p.y, lado: PZ_S * m.a };
}
function pzCentro(btn) { const r = btn.querySelector("svg").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, lado: r.width * PZ_S / 160 }; }
const pzQuieto = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function pzTocar(b) {
  if (pzAhora() - PZ_IGNORAR < 400 || b.classList.contains("is-vuela")) return;
  const key = b.dataset.key, m = pzMeta(b);
  if (!m || pzQuieto() || !b.animate) return pzPoner(key);
  const c = pzCentro(b); b.classList.add("is-arrastre", "is-vuela");
  b.animate([{ transform: getComputedStyle(b).transform }, { transform: `translate(${m.x - c.x}px,${m.y - c.y}px) scale(${m.lado / c.lado})` }], { duration: 420, easing: "cubic-bezier(.3,.8,.3,1)", fill: "forwards" }).onfinish = () => pzPoner(key);
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest && e.target.closest(".pz-suelta"); if (!b || e.button > 0 || b.classList.contains("is-vuela")) return;
    PZ_ARR = { b, x0: e.clientX, y0: e.clientY, id: e.pointerId, mov: false };
  });
  document.addEventListener("pointermove", e => {
    const a = PZ_ARR; if (!a || e.pointerId !== a.id) return;
    const dx = e.clientX - a.x0, dy = e.clientY - a.y0;
    if (!a.mov) {
      if (Math.hypot(dx, dy) < 6) return;
      const m = pzMeta(a.b); if (!m) { PZ_ARR = null; return; }
      a.mov = true; a.b.classList.add("is-arrastre"); try { a.b.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
      a.esc = m.lado / pzCentro(a.b).lado;
    }
    a.b.style.transform = `translate(${dx}px,${dy}px) scale(${a.esc})`;
    e.preventDefault();
  }, { passive: false });
  const soltar = e => {
    const a = PZ_ARR; if (!a || e.pointerId !== a.id) return; PZ_ARR = null;
    if (!a.mov) return;
    PZ_IGNORAR = pzAhora();
    const m = pzMeta(a.b), c = pzCentro(a.b), dx = m ? m.x - c.x : 1e9, dy = m ? m.y - c.y : 1e9;
    if (e.type === "pointerup" && m && Math.hypot(dx, dy) < m.lado * .6) {
      const mm = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(a.b.style.transform) || [0, 0, 0];
      a.b.classList.add("is-vuela"); a.b.style.transition = "transform .18s ease-out";
      a.b.style.transform = `translate(${+mm[1] + dx}px,${+mm[2] + dy}px) scale(${a.esc})`;
      setTimeout(() => pzPoner(a.b.dataset.key), 180);
    } else {
      a.b.classList.remove("is-arrastre"); a.b.style.transform = "";
      const h = a.b.closest(".pz") && a.b.closest(".pz").querySelector(`[data-slot="${a.b.dataset.k}"]`);
      if (h) { h.classList.remove("pz-falla"); void h.getBBox(); h.classList.add("pz-falla"); }
    }
  };
  document.addEventListener("pointerup", soltar); document.addEventListener("pointercancel", soltar);
}
/* Las acciones (memoria.js las manda aquí) */
function pzAccion(a, d, el) {
  if (a === "mem-pz") return el && pzTocar(el);
  if (a === "mem-pz-seguir") { PZ_LISTA = null; return pzRepintar(); }
  if (a === "mem-pz-ver") return pzCelebrar(d.t, +d.c || 0);
  if (a === "mem-pz-ok") return closeModal();
}
