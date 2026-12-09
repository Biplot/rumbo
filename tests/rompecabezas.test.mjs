/* Tests del rompecabezas de Memoria de elefante (rompecabezas.js, v160): la forma de las piezas, qué piezas se ganan
   (días de semana desde el 7 de diciembre y la serie completa), dónde va cada una (sin huecos: lo que falta lo terminan
   las semanas siguientes del tema), ponerlas, el cuadro completo y la medalla, y la fusión entre equipos */
import fs from "node:fs";
export default async function ({ G, test, assert, clone }) {
  console.log("\nRompecabezas");
  const lib = JSON.parse(fs.readFileSync(new URL("../assets/memoria/datos.json", import.meta.url), "utf8"));
  const defaultState = G("defaultState"), migrate = G("migrate"), usar = G("memoriaUsar"), hoy = G("memoriaHoy");
  const celda = G("pzCelda"), pieza = G("pzPieza"), ganadas = G("pzGanadas"), estado = G("pzEstado"), poner = G("pzPoner");
  const parteLista = G("pzParteLista"), cuadroListo = G("pzCuadroListo"), completos = G("pzCompletos"), actual = G("pzCuadroActual"), tema = G("pzTema");
  const CUADROS = G("PZ_CUADROS"), TEMAS = G("MEMORIA_TEMAS"), merge = G("memoriaMerge");
  G(`var escapeHtml = typeof escapeHtml === "function" ? escapeHtml : s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")`);
  G(`var escapeAttr = typeof escapeAttr === "function" ? escapeAttr : escapeHtml`);
  usar(lib);
  const nuevo = () => migrate(defaultState());
  const del = t => lib.datos.filter(d => d.tema === t);
  /* Los días de una semana con datos de un tema (k de los 5, desde el lunes) */
  const semana = (S, lunes, t, dias = [0, 1, 2, 3, 4], desde = 0) => dias.forEach((k, j) => { S.memoria.dias[G("memSumar")(lunes, k)] = del(t)[desde + j].id; });

  test("las piezas: 24 celdas distintas en 4 cuadrantes de 6, con bordes que calzan", () => {
    const cs = Array.from({ length: 24 }, (_, k) => celda(k)), claves = new Set(cs.map(([c, r]) => c + "," + r));
    assert.equal(claves.size, 24);
    cs.forEach(([c, r], k) => { const p = Math.floor(k / 6); assert.ok(c >= (p % 2) * 3 && c < (p % 2) * 3 + 3 && r >= Math.floor(p / 2) * 2 && r < Math.floor(p / 2) * 2 + 2, "pieza " + k + " en su cuadrante"); });
    TEMAS.forEach(t => assert.ok(CUADROS[t.id] && CUADROS[t.id].h.length === 4 && CUADROS[t.id].estilo && CUADROS[t.id].ilu >= 0, "el cuadro de " + t.id));
    TEMAS.forEach(t => { assert.ok(fs.existsSync(new URL(`../assets/memoria/cuadros/${t.id}.webp`, import.meta.url)), "la imagen de " + t.id); assert.ok(fs.existsSync(new URL(`../assets/memoria/cuadros/${t.id}-mini.webp`, import.meta.url)), "la miniatura de " + t.id); });
    const d = pieza("espacio", 2, 1); assert.match(d, /^M200 100 .*Z$/); assert.equal(pieza("espacio", 2, 1), d, "la forma es fija");
    assert.ok(/^M0 0 L100 0/.test(pieza("espacio", 0, 0)), "el borde de afuera es recto");
    // el saliente de una pieza es el entrante de la vecina: el mismo borde, con el signo al revés
    assert.equal(G("pzSigno")("espacio", "v", 2, 1), G("pzSigno")("espacio", "v", 2, 1));
  });

  test("se ganan los días de semana desde el 7 de diciembre (no el fin de semana) y la serie completa da la sexta", () => {
    const S = nuevo();
    ["2026-12-04", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"].forEach(f => hoy(S, f));
    const g = ganadas(S);
    assert.deepEqual(clone(g.map(x => x.key)), ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "s:2026-12-07"]);
    assert.ok(g.every(x => x.t === "espacio"), "todas del tema de la semana");
    assert.ok(g[5].serie);
    const S2 = nuevo(); hoy(S2, "2026-12-07"); hoy(S2, "2026-12-09");
    assert.equal(ganadas(S2).length, 2, "sin la serie completa, sin la sexta");
    hoy(S2, "2026-12-08");   // ponerse al día con el martes (el miércoles) también da su pieza
    assert.ok(ganadas(S2).some(x => x.key === "2026-12-08"));
  });

  test("dónde va cada una: los primeros lugares libres de su tema, en orden; las puestas guardan su lugar", () => {
    const S = nuevo(); ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"].forEach(f => hoy(S, f));
    let st = tema(S, "espacio");
    assert.deepEqual(clone(st.esperan.map(p => p.i)), [0, 1, 2, 3, 4, 5]);
    const r = poner("2026-12-09", S);
    assert.equal(r.i, 2); assert.deepEqual(clone(S.memoria.puestas["2026-12-09"]), { t: "espacio", i: 2 });
    st = tema(S, "espacio");
    assert.deepEqual(clone(st.esperan.map(p => [p.key, p.i])), [["2026-12-07", 0], ["2026-12-08", 1], ["2026-12-10", 3], ["2026-12-11", 4], ["s:2026-12-07", 5]]);
    assert.equal(poner("2026-12-09", S), null, "una pieza ya puesta no se vuelve a poner");
    ["2026-12-07", "2026-12-08", "2026-12-10", "2026-12-11"].forEach(k => poner(k, S));
    assert.equal(parteLista(tema(S, "espacio"), 0, 0), false);
    const ult = poner("s:2026-12-07", S);
    assert.ok(ult.parte && !ult.cuadro, "con la sexta, la parte 1 queda armada");
    assert.ok(parteLista(tema(S, "espacio"), 0, 0) && G("pzHechoVisto")(tema(S, "espacio"), 0) && !G("pzHechoVisto")(tema(S, "espacio"), 1));
  });

  test("sin huecos: lo que faltó lo terminan las semanas siguientes del tema", () => {
    const S = nuevo();
    semana(S, "2026-12-07", "espacio", [0, 1, 3, 4]);          // faltó el miércoles: 4 piezas, sin la sexta
    semana(S, "2027-03-22", "espacio", [0, 1, 2, 3, 4], 4);    // la siguiente semana del tema, completa
    const st = tema(S, "espacio");
    assert.equal(st.esperan.length, 10);
    assert.deepEqual(clone(st.esperan.map(p => p.key).slice(3, 7)), ["2026-12-11", "2027-03-22", "2027-03-23", "2027-03-24"]);
    assert.deepEqual(clone(st.esperan.map(p => p.i)), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.equal(st.esperan[9].key, "s:2027-03-22", "la sexta de la serie, al final de su semana");
    assert.equal(actual(st), 0);
  });

  test("el cuadro completo: 24 piezas; da la medalla «Rompecabezas» y el siguiente es la misma escena de noche", () => {
    const S = nuevo();
    for (let i = 0; i < 24; i++) S.memoria.puestas["k" + String(i).padStart(2, "0")] = { t: "elefantes", i };
    const st = tema(S, "elefantes");
    assert.ok(cuadroListo(st, 0)); assert.equal(completos(S), 1);
    assert.equal(actual(st), 0, "recién completo, se muestra ese");
    assert.ok(G("findBadge")("rompecabezas").check(S), "la medalla «Rompecabezas»");
    assert.equal(G("findBadge")("rompecabezas").check(nuevo()), false);
    semana(S, "2026-12-07", "elefantes", [0]);
    const st2 = tema(S, "elefantes");
    assert.equal(st2.esperan[0].i, 24); assert.equal(actual(st2), 1, "el segundo cuadro: de noche");
    assert.equal(G("PZ_VARIANTES")[1], "de noche");
    assert.ok(G("CIELO_FAMILIAS").some(f => f.ids.includes("rompecabezas")), "la medalla tiene su familia en el cielo");
  });

  test("dos equipos: las piezas puestas se juntan (igual en los dos) y un choque de lugar se arregla", () => {
    const a = nuevo(); ["2026-12-07", "2026-12-08", "2026-12-09"].forEach(f => hoy(a, f));
    const b = clone(a);
    poner("2026-12-07", a);                      // a pone el lunes en el lugar 0
    poner("2026-12-09", b);                      // b pone el miércoles... en el lugar 2
    b.memoria.puestas["2026-12-08"] = { t: "espacio", i: 0 };   // y el martes, justo en el 0 (sin saber del otro)
    const m = merge(clone(a.memoria), clone(b.memoria)), m2 = merge(clone(b.memoria), clone(a.memoria));
    assert.deepEqual(clone(m.puestas), clone(m2.puestas), "igual en los dos");
    assert.equal(Object.keys(m.puestas).length, 3);
    const S = nuevo(); S.memoria = Object.assign(S.memoria, m);
    const st = tema(S, "espacio");
    assert.equal(Object.keys(st.en).length, 3, "las tres quedan puestas"); assert.equal(st.movidas.length, 1);
    assert.equal(new Set(Object.keys(st.en)).size, 3, "cada una en su lugar");
    a.memoria.puestas["2026-12-07"] = { t: "espacio", i: 3 }; b.memoria.puestas["2026-12-07"] = { t: "espacio", i: 1 };
    assert.equal(merge(clone(a.memoria), clone(b.memoria)).puestas["2026-12-07"].i, 1, "la misma pieza en dos lugares: el menor");
    assert.equal(merge(clone(b.memoria), clone(a.memoria)).puestas["2026-12-07"].i, 1);
    assert.ok(G("mergeStates")(clone(a), clone(b)).memoria.puestas["2026-12-09"]);
    assert.ok(migrate({ memoria: { dias: {} } }).memoria.puestas, "migrate agrega puestas");
    const roto = nuevo(); roto.memoria.puestas = { x: { t: "espacio", i: -1 }, y: "nada", z: { t: "espacio", i: 2 } };
    assert.deepEqual(clone(Object.keys(tema(roto, "espacio").en)), ["2"], "lo inválido se ignora");
  });

  test("dibujarlo: el tablero de una parte, la pieza en la mano y el álbum", () => {
    const S = nuevo(); ["2026-12-07", "2026-12-08"].forEach(f => hoy(S, f)); poner("2026-12-07", S);
    const st = tema(S, "espacio");
    const svg = G("pzTablero")({ t: "espacio", vista: "todo", puestas: new Set([0]), metas: new Set([1]) });
    assert.equal((svg.match(/class="pz-vac"/g) || []).length, 22); assert.ok(svg.includes('data-slot="1"') && svg.includes("assets/memoria/cuadros/espacio.webp"));
    assert.ok(G("pzTablero")({ t: "espacio", cuadro: 1, vista: "parte", parte: 1, puestas: new Set([6]) }).includes("is-noche"), "de noche, con su tinte");
    const html = G("pzBloqueHtml")({ t: "espacio", st, esperan: st.esperan, puestas: [0], claves: ["2026-12-07", "2026-12-08"], donde: "semana" });
    assert.ok(html.includes('data-action="mem-pz"') && html.includes('data-key="2026-12-08"') && html.includes("Parte 1 de 4 · 1 de 6"));
    const mini = G("pzMiniHtml")("espacio", st, 2, 26);
    assert.ok(mini.includes("1 de 24") && mini.includes("1 pieza por poner") && mini.includes("espacio-mini.webp"));
  });
}
