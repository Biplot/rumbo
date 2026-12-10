/* Tests de Memoria de elefante (memoria.js + store.js, v157 y v159): la biblioteca, qué toca cada día (serie de la
   semana, «¿Verdadero o falso?» del mismo tema martes y jueves, mezcla el fin de semana), que no se repita en el año, los
   temas apagados, guardar, «por qué te importa» con tus números, «Cuéntame» y las reacciones, ponerse al día, otro
   tema el lunes y la fusión entre equipos */
import fs from "node:fs";
export default async function ({ G, test, assert, clone }) {
  console.log("\nMemoria de elefante");
  const lib = JSON.parse(fs.readFileSync(new URL("../assets/memoria/datos.json", import.meta.url), "utf8"));
  const defaultState = G("defaultState"), migrate = G("migrate"), usar = G("memoriaUsar"), elegir = G("memoriaElegir"), hoy = G("memoriaHoy");
  const temaSemana = G("memoriaSemanaTema"), esVF = G("memoriaEsVF"), guardar = G("memoriaGuardar"), guardadas = G("memoriaGuardadas"), dias = G("memoriaDias");
  const TEMAS = G("MEMORIA_TEMAS"), merge = G("memoriaMerge"), por = G("memoriaPor");
  usar(lib);
  const nuevo = () => migrate(defaultState());

  test("la biblioteca: 390 datos (26 por tema en 15 temas, cada uno con su emoji, distinto dentro del tema), 120 de verdadero o falso (8 por tema), con su fuente y sin ids repetidos", () => {
    assert.equal(lib.datos.length, 390); assert.equal(lib.vf.length, 120); assert.equal(lib.v, 3);
    const vfPor = {}; lib.vf.forEach(v => { vfPor[v.tema] = (vfPor[v.tema] || 0) + 1; });
    TEMAS.forEach(t => assert.equal(vfPor[t.id], 8, "V o F de " + t.id));
    TEMAS.forEach(t => { const e = lib.datos.filter(d => d.tema === t.id).map(d => d.e); assert.ok(e.every(Boolean), "emoji en " + t.id); assert.equal(new Set(e).size, 26, "emojis repetidos en " + t.id); });
    const por = {}; lib.datos.forEach(d => { por[d.tema] = (por[d.tema] || 0) + 1; });
    assert.equal(TEMAS.length, 15);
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

  test("«Cuéntame»: antes de abrirlo no queda anotado; al abrirlo, sí (cuenta para «Curioso»)", () => {
    const S = nuevo(), f = "2026-12-09", x = elegir(S, f);
    assert.ok(x && !S.memoria.dias[f], "elegir no anota");
    assert.equal(elegir(S, f).id, x.id, "el mismo día, el mismo dato aunque no lo abras");
    assert.equal(hoy(S, f).id, x.id); assert.equal(S.memoria.dias[f], x.id); assert.equal(dias(S), 1);
  });

  test("reacciones por día: se cuentan las cosas nuevas del año", () => {
    const S = nuevo(), cuenta = G("memoriaReacciones");
    S.memoria.reac = { "2026-12-01": "no", "2026-12-02": "no", "2026-12-03": "ya", "2025-12-30": "no" };
    assert.equal(cuenta(S, "2026-12-09", "no"), 2); assert.equal(cuenta(S, "2026-12-09", "ya"), 1);
    assert.equal(cuenta(S, "2027-01-02", "no"), 0, "el año nuevo parte de cero");
  });

  test("la semana en 5 pasos: lo visto, hoy, lo que falta y ponerse al día sin repetir", () => {
    const S = nuevo(), serie = G("memoriaSerie");
    hoy(S, "2026-12-07"); hoy(S, "2026-12-09");
    let s = serie(S, "2026-12-10");
    assert.equal(s.dias.map(d => d.estado).join(), "si,falta,si,hoy,luego"); assert.equal(s.n, 2);
    const martes = hoy(S, "2026-12-08");   // ponerse al día con el martes (ya se vio el miércoles)
    assert.ok(martes.a != null && martes.tema === s.tema, "el martes que faltó es un V o F del tema");
    assert.ok(![S.memoria.dias["2026-12-07"], S.memoria.dias["2026-12-09"]].includes(martes.id));
    hoy(S, "2026-12-10"); hoy(S, "2026-12-11");
    s = serie(S, "2026-12-12"); assert.equal(s.n, 5, "el sábado se ve la semana completa"); assert.ok(G("memoriaSerieCompleta")(S, "2026-12-11"));
    const ids = Object.values(S.memoria.dias); assert.equal(new Set(ids).size, ids.length);
  });

  test("el lunes, «Prefiero otro tema» cambia el de esta semana (y solo esta)", () => {
    const S = nuevo(), lunes = "2026-12-07", antes = temaSemana(S, lunes), sig = temaSemana(S, "2026-12-14");
    S.memoria.saltos[lunes] = 1;
    assert.notEqual(temaSemana(S, lunes), antes); assert.equal(temaSemana(S, "2026-12-09"), temaSemana(S, lunes));
    assert.equal(elegir(S, lunes).tema, temaSemana(S, lunes));
    assert.equal(temaSemana(S, "2026-12-14"), sig, "la semana siguiente sigue como estaba");
  });

  test("un año de martes y jueves: siempre un V o F del tema de la semana mientras queden", () => {
    const S = nuevo(); let vf = 0;
    for (let k = 0; k < 364; k++) { const f = new Date(2027, 0, 4 + k, 12).toISOString().slice(0, 10), x = hoy(S, f);
      if (esVF(f)) { assert.equal(x.tema, temaSemana(S, f), "tema " + f); if (x.a != null) vf++; } }
    assert.ok(vf >= 100, "V o F en el año: " + vf);
  });

  test("Videojuegos (v160): la semana del 7 de diciembre no cambia de tema y Videojuegos llega la semana siguiente", () => {
    const S = nuevo(), sinNuevo = nuevo(); sinNuevo.memoria.off = ["videojuegos"];
    const viejos = TEMAS.map(t => t.id).filter(id => id !== "videojuegos");
    const antes = l => viejos[(((Math.floor(Date.UTC(+l.slice(0, 4), +l.slice(5, 7) - 1, +l.slice(8, 10)) / 6048e5)) % 14) + 14) % 14];
    ["2026-11-30", "2026-12-07", "2026-12-09", "2026-12-11"].forEach(f => assert.equal(temaSemana(S, f), antes(G("memLunes")(f)), "como antes: " + f));
    assert.equal(temaSemana(S, "2026-12-07"), "espacio");
    assert.equal(temaSemana(S, "2026-12-14"), "videojuegos", "llega la semana siguiente");
    assert.equal(temaSemana(sinNuevo, "2026-12-14"), antes("2026-12-14"), "sin Videojuegos, igual que antes");
    const x = elegir(S, "2026-12-14"); assert.equal(x.tema, "videojuegos"); assert.equal(elegir(S, "2026-12-15").a != null, true);
    S.memoria.saltos["2026-12-14"] = 1; assert.notEqual(temaSemana(S, "2026-12-14"), "videojuegos", "«Prefiero otro tema» también funciona");
  });

  const sumar = G("memSumar"), verSemana = (S, l) => { for (let k = 0; k < 5; k++) hoy(S, sumar(l, k)); };
  test("tema al azar (v161): desde el 21 de diciembre, uno por semana entre tus temas, sin repetir el de la semana anterior", () => {
    const S = nuevo(), on = new Set(TEMAS.map(t => t.id));
    verSemana(S, "2026-12-14");
    const t21 = temaSemana(S, "2026-12-21");
    assert.ok(on.has(t21)); assert.notEqual(t21, "videojuegos", "no repite el de la semana anterior");
    assert.equal(temaSemana(clone(S), "2026-12-21"), t21, "el mismo estado da el mismo tema");
    const temas = []; let l = "2026-12-21";
    for (let k = 0; k < 30; k++) { const t = temaSemana(S, l); verSemana(S, l); ["2026-12-23", sumar(l, 2), sumar(l, 4)].forEach(f => { if (f >= l && f <= sumar(l, 4)) assert.equal(temaSemana(S, f), t); }); temas.push(t); l = sumar(l, 7); }
    for (let k = 1; k < temas.length; k++) assert.notEqual(temas[k], temas[k - 1], "dos semanas seguidas con " + temas[k]);
    assert.ok(new Set(temas).size >= 10, "variedad en 30 semanas: " + new Set(temas).size);
    const dosTemas = nuevo(); dosTemas.memoria.off = TEMAS.map(t => t.id).filter(id => id !== "espacio" && id !== "arte");
    let prev = ""; l = "2026-12-21";
    for (let k = 0; k < 6; k++) { const t = temaSemana(dosTemas, l); assert.ok(t === "espacio" || t === "arte"); if (prev) assert.notEqual(t, prev); prev = t; verSemana(dosTemas, l); l = sumar(l, 7); }
  });

  test("tema al azar (v161): «Sí, seguimos» repite el tema; «Otro tema» y «Prefiero otro tema» sacan otro", () => {
    const S = nuevo(); verSemana(S, "2026-12-14"); verSemana(S, "2026-12-21");
    const t21 = temaSemana(S, "2026-12-21");
    assert.notEqual(temaSemana(S, "2026-12-28"), t21, "sin elegir, no se repite");
    S.memoria.prox["2026-12-28"] = { t: t21, ts: 1 };
    assert.equal(temaSemana(S, "2026-12-28"), t21, "«Sí, seguimos»");
    assert.equal(elegir(S, "2026-12-28").tema, t21);
    S.memoria.prox["2026-12-28"] = { t: "", ts: 2 };
    const otro = temaSemana(S, "2026-12-28"); assert.notEqual(otro, t21, "«Otro tema»");
    S.memoria.saltos["2026-12-28"] = 1; const s1 = temaSemana(S, "2026-12-28");
    assert.ok(s1 !== otro && s1 !== t21, "«Prefiero otro tema» saca uno nuevo");
    S.memoria.saltos["2026-12-28"] = 2; const s2 = temaSemana(S, "2026-12-28");
    assert.ok(![otro, t21, s1].includes(s2), "y otro más, sin repetir los descartados");
    S.memoria.off = [t21]; S.memoria.saltos = {}; S.memoria.prox["2026-12-28"] = { t: t21, ts: 3 };
    assert.notEqual(temaSemana(S, "2026-12-28"), t21, "un tema apagado no vuelve aunque lo hayas pedido");
  });

  test("tema al azar (v161): apenas ves el primer dato, el tema de la semana queda fijo", () => {
    const S = nuevo(); verSemana(S, "2026-12-14");
    const t = temaSemana(S, "2026-12-21"); hoy(S, "2026-12-21");
    TEMAS.forEach(x => { if (x.id !== t) S.memoria.guardadas[lib.datos.find(d => d.tema === x.id).id] = 1; });
    S.memoria.off = TEMAS.map(x => x.id).filter(id => id !== t).slice(0, 6);
    assert.equal(temaSemana(S, "2026-12-23"), t, "cambiar tus intereses a mitad de semana no lo cambia");
    assert.equal(elegir(S, "2026-12-22").tema, t);
  });

  test("tema al azar (v161): pesan tus intereses y se saltan los temas que ya casi no tienen datos nuevos", () => {
    const S = nuevo(), interes = G("memoriaInteres"), lunes = "2027-01-04", antesL = new Date(2027, 0, 1).getTime(), despues = new Date(2027, 0, 6).getTime();
    const base = interes("arte", S, lunes);
    const ar = lib.datos.filter(d => d.tema === "arte");
    S.memoria.guardadas[ar[0].id] = antesL; S.memoria.guardadas[ar[1].id] = antesL;
    assert.equal(interes("arte", S, lunes), base + 2, "cada guardado antes del lunes suma");
    S.memoria.guardadas[ar[2].id] = despues;
    assert.equal(interes("arte", S, lunes), base + 2, "lo guardado después del lunes no cambia esa semana");
    ar.slice(3, 9).forEach(d => { S.memoria.guardadas[d.id] = antesL; });
    assert.equal(interes("arte", S, lunes), base + 3, "hasta 3");
    const T = nuevo(); T.memoria.off = TEMAS.map(t => t.id).filter(id => !["espacio", "arte", "comida"].includes(id));
    lib.datos.filter(d => d.tema === "espacio").slice(0, 22).forEach((d, k) => { T.memoria.dias[sumar("2026-06-01", k)] = d.id; });
    let l = "2026-12-21";
    for (let k = 0; k < 8; k++) { assert.notEqual(temaSemana(T, l), "espacio", "espacio ya casi no tiene datos nuevos: " + l); verSemana(T, l); l = sumar(l, 7); }
  });

  test("«¿Seguimos?» (v161): de viernes a domingo, con las piezas que le faltan a tu cuadro; la próxima semana del 14 no se pregunta", () => {
    const S = nuevo(), info = G("memoriaProxInfo");
    verSemana(S, "2026-12-07");
    assert.equal(info(S, "2026-12-11"), null, "Videojuegos ya está anunciado para el 14");
    verSemana(S, "2026-12-14");
    assert.equal(info(S, "2026-12-16"), null, "solo de viernes a domingo");
    const p = info(S, "2026-12-18");
    assert.equal(p.t, "videojuegos"); assert.equal(p.sig, "2026-12-21"); assert.equal(p.pedido, null);
    assert.equal(p.n, 6, "5 días y la serie"); assert.equal(p.faltan, 18);
    assert.equal(info(S, "2026-12-20").t, "videojuegos", "también el domingo");
    S.memoria.prox["2026-12-21"] = { t: "videojuegos", ts: 5 };
    assert.equal(info(S, "2026-12-19").pedido, "videojuegos");
    assert.equal(info(nuevo(), "2026-12-18"), null, "sin datos esa semana, no pregunta");
  });

  test("dos equipos (v161): lo elegido para cada semana gana lo más nuevo (igual en los dos)", () => {
    const a = nuevo(), b = clone(a);
    a.memoria.prox["2026-12-21"] = { t: "arte", ts: 5 }; b.memoria.prox["2026-12-21"] = { t: "", ts: 9 };
    a.memoria.prox["2026-12-28"] = { t: "comida", ts: 3 }; b.memoria.prox["2026-12-28"] = { t: "arte", ts: 3 };
    b.memoria.prox["2027-01-04"] = { t: "chile", ts: 1 }; a.memoria.prox.malo = "x";
    const m = merge(clone(a.memoria), clone(b.memoria)), m2 = merge(clone(b.memoria), clone(a.memoria));
    assert.deepEqual(clone(m.prox), clone(m2.prox));
    assert.equal(m.prox["2026-12-21"].t, ""); assert.equal(m.prox["2026-12-28"].t, "arte"); assert.equal(m.prox["2027-01-04"].t, "chile");
    assert.ok(!("malo" in m.prox));
    assert.ok(migrate({ memoria: { dias: {} } }).memoria.prox, "migrate agrega prox");
  });

  test("dos equipos (v159): reacciones (gana «no», igual en los dos), avisos de error y temas saltados", () => {
    const a = nuevo(), b = clone(a);
    a.memoria.reac["2026-12-01"] = "ya"; b.memoria.reac["2026-12-01"] = "no"; b.memoria.reac["2026-12-02"] = "ya";
    a.memoria.reportes.el01 = 5; b.memoria.reportes.es04 = 7; a.memoria.saltos["2026-12-07"] = 1; b.memoria.saltos["2026-12-07"] = 2;
    const m = merge(clone(a.memoria), clone(b.memoria)), m2 = merge(clone(b.memoria), clone(a.memoria));
    assert.equal(m.reac["2026-12-01"], "no"); assert.equal(m2.reac["2026-12-01"], "no"); assert.equal(m.reac["2026-12-02"], "ya");
    assert.equal(m.reportes.el01, 5); assert.equal(m.reportes.es04, 7); assert.equal(m.saltos["2026-12-07"], 2);
    assert.ok(migrate({ memoria: { dias: {} } }).memoria.reac, "migrate agrega reac, reportes y saltos");
  });
}
