/* Tests de Memoria de elefante (memoria.js + store.js, v157): la biblioteca, qué toca cada día (serie de la semana,
   «¿Verdadero o falso?» martes y jueves, mezcla el fin de semana), que no se repita en el año, los temas apagados,
   guardar, «por qué te importa» con tus números y la fusión entre equipos */
import fs from "node:fs";
export default async function ({ G, test, assert, clone }) {
  console.log("\nMemoria de elefante");
  const lib = JSON.parse(fs.readFileSync(new URL("../assets/memoria/datos.json", import.meta.url), "utf8"));
  const defaultState = G("defaultState"), migrate = G("migrate"), usar = G("memoriaUsar"), elegir = G("memoriaElegir"), hoy = G("memoriaHoy");
  const temaSemana = G("memoriaSemanaTema"), esVF = G("memoriaEsVF"), guardar = G("memoriaGuardar"), guardadas = G("memoriaGuardadas"), dias = G("memoriaDias");
  const TEMAS = G("MEMORIA_TEMAS"), merge = G("memoriaMerge"), por = G("memoriaPor");
  usar(lib);
  const nuevo = () => migrate(defaultState());

  test("la biblioteca: 364 datos (26 por tema en 14 temas), 44 de verdadero o falso, cada uno con su fuente y sin ids repetidos", () => {
    assert.equal(lib.datos.length, 364); assert.equal(lib.vf.length, 44);
    const por = {}; lib.datos.forEach(d => { por[d.tema] = (por[d.tema] || 0) + 1; });
    assert.equal(TEMAS.length, 14);
    TEMAS.forEach(t => assert.equal(por[t.id], 26, t.id));
    const ids = lib.datos.concat(lib.vf).map(x => x.id);
    assert.equal(new Set(ids).size, ids.length);
    lib.datos.forEach(d => { assert.ok(d.t && d.f && d.t.length <= 220, d.id); });
    lib.vf.forEach(v => { assert.ok(v.a && v.e && v.f && typeof v.v === "boolean" && TEMAS.some(t => t.id === v.tema), v.id); });
  });

  test("de lunes a viernes, la serie de la semana; martes y jueves, un verdadero o falso", () => {
    const S = nuevo(), lunes = "2026-12-07", tema = temaSemana(S, lunes);
    ["2026-12-07", "2026-12-09", "2026-12-11"].forEach(f => assert.equal(elegir(S, f).tema, tema, f));
    assert.equal(esVF("2026-12-08"), true); assert.equal(esVF("2026-12-10"), true); assert.equal(esVF("2026-12-09"), false);
    const m = elegir(S, "2026-12-08"); assert.ok(m.a != null && m.tema === tema, "el V o F del martes también es del tema de la semana");
    assert.notEqual(temaSemana(S, "2026-12-14"), tema, "la semana siguiente, otro tema");
  });

  test("lo elegido queda anotado: el mismo día da el mismo dato y no se repite en el año", () => {
    const S = nuevo(), vistos = new Set();
    for (let k = 0; k < 120; k++) { const d = new Date(2026, 0, 5 + k, 12); const f = d.toISOString().slice(0, 10); const x = hoy(S, f); assert.ok(!vistos.has(x.id), "repetido " + x.id + " " + f); vistos.add(x.id); }
    assert.equal(dias(S), 120);
    const S2 = nuevo();   // un año entero: ni datos ni «¿Verdadero o falso?» se repiten
    const año = new Set(); for (let k = 0; k < 364; k++) { const f = new Date(2027, 0, 4 + k, 12).toISOString().slice(0, 10); const x = hoy(S2, f); assert.ok(!año.has(x.id), "se repitió " + x.id); año.add(x.id); }
    const f = Object.keys(S.memoria.dias)[0]; assert.equal(hoy(S, f).id, S.memoria.dias[f]);
  });

  test("los temas apagados no salen (y si apagas todos, salen todos)", () => {
    const S = nuevo(); S.memoria.off = TEMAS.map(t => t.id).filter(id => id !== "espacio");
    for (let k = 0; k < 14; k++) { const d = new Date(2026, 5, 1 + k, 12).toISOString().slice(0, 10); assert.equal(elegir(S, d).tema, "espacio"); }
    S.memoria.off = TEMAS.map(t => t.id);
    assert.ok(elegir(S, "2026-06-20"));
  });

  test("guardar y quitar; la medalla «Memoria de elefante» pide 30", () => {
    const S = nuevo();
    guardar("el01", true, S); guardar("es04", true, S); guardar("el01", false, S);
    assert.equal(guardadas(S).join(), "es04");
    lib.datos.slice(0, 30).forEach(d => guardar(d.id, true, S));
    assert.ok(guardadas(S).length >= 30);
    assert.ok(G("findBadge")("memoria-elefante") && G("findBadge")("curioso-b"));
  });

  test("por qué te importa, con tus números cuando se puede", () => {
    const S = nuevo();
    assert.match(por(lib.datos.find(d => d.id === "di01"), S), /36%/);
    S.deudas.lista.push({ id: "d1", nombre: "Tarjeta", monto: 100000, interes: "alto", movs: [], b: [], creada: 1, saldada: 0 });
    assert.match(por(lib.datos.find(d => d.id === "di01"), S), /Tu «Tarjeta» es de interés alto/);
    S.lecturas.push({ id: "l1", titulo: "Rayuela", estado: "leyendo", pagina: 120, paginas: 600 });
    assert.equal(por(lib.datos.find(d => d.id === "pa01"), S), "Vas en la página 120 de 600 de «Rayuela».");
    assert.ok(por(lib.datos.find(d => d.id === "hi01"), S) === "", "un dato de historia no necesita «por qué te importa»");
  });

  test("dos equipos: los días se juntan (igual en los dos), guardar y quitar del más nuevo, el primer V o F", () => {
    const a = nuevo(), b = clone(a);
    a.memoria.dias["2026-12-01"] = "es04"; b.memoria.dias["2026-12-01"] = "el01"; b.memoria.dias["2026-12-02"] = "an01";
    a.memoria.guardadas.es04 = 10; b.memoria.quitadas.es04 = 20; a.memoria.vf.vf01 = false;
    const m = merge(clone(a.memoria), clone(b.memoria)), m2 = merge(clone(b.memoria), clone(a.memoria));
    assert.equal(m.dias["2026-12-01"], "el01"); assert.equal(m2.dias["2026-12-01"], "el01");
    assert.equal(m.dias["2026-12-02"], "an01");
    assert.equal(m.guardadas.es04, 10); assert.equal(m.quitadas.es04, 20);
    assert.equal(m.vf.vf01, false);
    assert.ok(G("mergeStates")(clone(a), clone(b)).memoria.dias["2026-12-02"]);
  });
}
