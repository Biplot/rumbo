/* Tests de compartir un dato como imagen (memoria-compartir.js, v161): qué parte del cuadro va en la Postal (las piezas
   puestas, la de ese dato o el cuadro entero), la cifra subrayada y cómo se parte el texto. El dibujo (canvas) se
   prueba en el navegador: tests/e2e/memoria.cjs */
import fs from "node:fs";
export default async function ({ G, test, assert, clone }) {
  console.log("\nCompartir un dato");
  const lib = JSON.parse(fs.readFileSync(new URL("../assets/memoria/datos.json", import.meta.url), "utf8"));
  const defaultState = G("defaultState"), migrate = G("migrate"), usar = G("memoriaUsar"), hoy = G("memoriaHoy");
  const pieza = G("memCompPieza"), cifra = G("memCompCifra"), lineas = G("memCompLineas"), estado = G("pzEstado");
  usar(lib);
  const nuevo = () => migrate(defaultState());
  const poner = S => { const st = estado(S, lib).espacio; st.esperan.forEach(e => { S.memoria.puestas[e.key] = { t: e.t, i: e.i }; }); };

  test("la Postal: tu cuadro con las piezas puestas y, marcada, la de ese dato", () => {
    const S = nuevo();
    ["2026-12-07", "2026-12-08", "2026-12-09"].forEach(f => hoy(S, f));
    const lun = G("memoriaItem")(S.memoria.dias["2026-12-07"], lib), mie = G("memoriaItem")(S.memoria.dias["2026-12-09"], lib);
    assert.equal(pieza(mie, S, lib), null, "sin piezas puestas, sale el cuadro entero");
    poner(S);
    const p = pieza(mie, S, lib);
    assert.equal(p.t, "espacio"); assert.equal(p.cuadro, 0); assert.equal(p.n, 3); assert.equal(p.completo, false);
    assert.deepEqual([...p.puestas].sort((a, b) => a - b), [0, 1, 2]);
    assert.equal(p.k, 2, "la del miércoles es la tercera"); assert.equal(pieza(lun, S, lib).k, 0);
    const finde = lib.datos.find(d => d.tema === "espacio" && !Object.values(S.memoria.dias).includes(d.id));
    const pf = pieza(finde, S, lib); assert.equal(pf.k, null, "un dato sin pieza muestra tu cuadro, sin marcar ninguna"); assert.equal(pf.n, 3);
    assert.equal(pieza(lib.datos.find(d => d.tema === "arte"), S, lib), null, "un tema sin piezas: el cuadro entero");
    assert.equal(pieza(lib.vf.find(v => v.tema === "espacio"), S, lib), null, "las preguntas van como Reto");
  });

  test("la Postal: el cuadro completo y el de noche", () => {
    const S = nuevo(); hoy(S, "2026-12-07"); poner(S);
    for (let i = 1; i < 24; i++) S.memoria.puestas["z" + i] = { t: "espacio", i };
    const x = G("memoriaItem")(S.memoria.dias["2026-12-07"], lib);
    const p = pieza(x, S, lib); assert.equal(p.completo, true); assert.equal(p.n, 24);
    S.memoria.puestas["z24"] = { t: "espacio", i: 24 }; S.memoria.puestas["z25"] = { t: "espacio", i: 25 };
    assert.equal(pieza(x, S, lib).cuadro, 0, "el dato sigue en su cuadro");
    const otro = lib.datos.find(d => d.tema === "espacio" && d.id !== x.id);
    const q = pieza(otro, S, lib); assert.equal(q.cuadro, 1, "un dato sin pieza muestra el cuadro que se está armando"); assert.equal(q.n, 2);
  });

  test("la cifra subrayada: el número y su palabra (sin conectores ni la coma)", () => {
    const t = s => { const m = cifra(s); return m ? s.slice(m.ini, m.fin) : null; };
    assert.equal(t("La luz del Sol tarda unos 8 minutos en llegar a la Tierra."), "8 minutos");
    assert.equal(t("Dentro de Júpiter cabrían más de 1.300 Tierras."), "1.300 Tierras");
    assert.equal(t("La Luna se aleja unos 3,8 centímetros cada año."), "3,8 centímetros");
    assert.equal(t("En 1958, el físico William Higinbotham creó…"), "1958");
    assert.equal(t("mide 77 por 53 centímetros"), "77");
    assert.equal(t("Los pulpos tienen tres corazones y sangre azul."), null);
  });

  test("el texto se parte en líneas que caben, recordando dónde empieza cada palabra", () => {
    const medir = s => s.length * 10, txt = "La luz del Sol tarda unos 8 minutos";
    const ls = lineas(medir, txt, 120);
    ls.forEach(l => assert.ok(l.map(w => w.p).join(" ").length * 10 <= 120 || l.length === 1));
    assert.equal(ls.map(l => l.map(w => w.p).join(" ")).join(" "), txt, "no se pierde nada");
    ls.flat().forEach(w => assert.equal(txt.slice(w.i, w.i + w.p.length), w.p));
    assert.equal(lineas(medir, "palabralarguísima", 50).length, 1, "una palabra larga va sola");
  });
}
