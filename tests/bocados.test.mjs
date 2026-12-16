/* Tests de partir en bocados (bocados.js, v162): crear una tarea partida, enlazar sus bocados con las tareas de tus días,
   marcarlos, la fusión entre equipos, la medalla «Hasta el último bocado» y qué animación ves. La pantalla y las
   animaciones se prueban en el navegador: tests/e2e/bocados.cjs */
import fs from "node:fs";
export default async function ({ G, test, assert, clone, cargar }) {
  console.log("\nPartir en bocados");
  const defaultState = G("defaultState"), migrate = G("migrate"), todayISO = G("todayISO");
  const crear = G("crearPartida"), editar = G("editarPartida"), soltar = G("soltarPartida"), vivos = G("bocadosVivos");
  const progreso = G("partidaProgreso"), siguiente = G("partidaSiguiente"), abiertas = G("partidasAbiertas"), terminadas = G("partidasTerminadas");
  const vincular = G("vincularBocadoTarea"), alMarcar = G("bocadoAlMarcar"), partirTarea = G("partirTareaEnBocado"), reconciliar = G("reconciliarPartidas");
  const nuevaTarea = G("nuevaTarea"), marcarTarea = G("marcarTarea"), moverTarea = G("moverTarea"), merge = G("partidasMerge"), responder = G("responderBocado");
  const marcarBocado = G("marcarBocado"), aHoy = G("bocadoAHoy"), anim = G("bocadoAnim"), findBadge = G("findBadge"), agSumar = G("agSumar");
  const nuevo = () => migrate(defaultState());
  const CRM = ["¿Para qué negocio es?", "Hacer la lista de clientes", "Elegir la herramienta", "Cargar los contactos"];
  const conCRM = S => crear(S, { txt: "Armar mi CRM", ambito: "pro", bocados: [{ txt: CRM[0], tipo: "pregunta" }, ...CRM.slice(1)] });

  test("una cuenta nueva (y una de antes) parte sin tareas partidas", () => {
    assert.deepEqual(clone(nuevo().partidas), { lista: [], borradas: [], ts: 0 });
    const viejo = defaultState(); delete viejo.partidas;
    assert.deepEqual(clone(migrate(viejo).partidas), { lista: [], borradas: [], ts: 0 });
  });

  test("partir: de 2 a 8 bocados con texto; el primero puede ser pregunta", () => {
    const S = nuevo();
    assert.equal(crear(S, { txt: "Algo", bocados: ["Solo uno", "  "] }), null, "con un bocado no se parte");
    const p = conCRM(S);
    assert.equal(p.txt, "Armar mi CRM");
    assert.equal(vivos(p).length, 4);
    assert.equal(p.bocados[0].tipo, "pregunta");
    assert.equal(p.bocados[1].tipo, "paso");
    assert.deepEqual(clone(progreso(p)), { n: 0, total: 4 });
    assert.equal(siguiente(p).txt, CRM[0]);
    const largo = crear(S, { txt: "Mudanza", bocados: Array.from({ length: 12 }, (_, i) => "Paso " + (i + 1)) });
    assert.equal(largo.bocados.length, 8, "hasta 8");
    assert.equal(abiertas(S).length, 2);
  });

  test("una tarea con el texto del bocado que sigue queda enlazada; marcarla marca su bocado", () => {
    const S = nuevo(), hoy = todayISO(), p = conCRM(S);
    const t = nuevaTarea(S, hoy, { txt: "  ¿para qué negocio es? ", ambito: "pro", esSapo: true });
    const x = vincular(S, t);
    assert.ok(x && t.partidaId === p.id && t.bocadoId === p.bocados[0].id);
    const otra = nuevaTarea(S, hoy, { txt: "Llamar al banco", ambito: "per" });
    assert.equal(vincular(S, otra), null, "una tarea cualquiera no se enlaza");
    marcarTarea(t, "hecha", { hechaTs: 1000 });
    const r = alMarcar(S, t, true);
    assert.equal(r.num, 1); assert.equal(r.n, 1); assert.equal(r.total, 4); assert.equal(r.terminada, false);
    assert.equal(p.bocados[0].hecho, 1000);
    assert.equal(siguiente(p).txt, CRM[1], "ahora sigue el 2");
    marcarTarea(t, "pendiente");
    alMarcar(S, t, false);
    assert.equal(p.bocados[0].hecho, 0, "desmarcarla lo desmarca");
  });

  test("partir una tarea la convierte en su primer bocado (y si era tu primer bocado, el ritual también)", () => {
    const S = nuevo(), hoy = todayISO();
    S.ritual.dias[hoy] = { hecho: true, sapo: "Armar mi CRM", mision: "Armar mi CRM", ts: 1 };
    const t = nuevaTarea(S, hoy, { txt: "Armar mi CRM", ambito: "pro", esSapo: true });
    const p = conCRM(S), b = partirTarea(S, t, hoy, p);
    assert.equal(b.txt, CRM[0]);
    assert.equal(t.txt, CRM[0]); assert.equal(t.partidaId, p.id); assert.equal(t.bocadoId, p.bocados[0].id);
    assert.equal(S.ritual.dias[hoy].sapo, CRM[0]);
    assert.equal(S.ritual.dias[hoy].mision, "Armar mi CRM", "la misión sigue siendo la tarea grande");
  });

  test("al posponer, el bocado sigue enlazado (salvo que lo cambies por un paso más chico)", () => {
    const S = nuevo(), hoy = todayISO(), p = conCRM(S);
    const t = nuevaTarea(S, hoy, { txt: CRM[0], ambito: "pro" }); vincular(S, t);
    const copia = moverTarea(S, t, hoy, agSumar(hoy, 1), "migrada", { hoy });
    assert.equal(copia.partidaId, p.id); assert.equal(copia.bocadoId, p.bocados[0].id);
    const t2 = nuevaTarea(S, hoy, { txt: CRM[1], ambito: "pro" }); vincular(S, t2);
    const chica = moverTarea(S, t2, hoy, agSumar(hoy, 1), "migrada", { hoy, txt: "Abrir una planilla" });
    assert.equal(chica.partidaId, undefined);
  });

  test("con el último bocado, la tarea partida queda terminada y da la medalla «Hasta el último bocado»", () => {
    const S = nuevo(), hoy = todayISO(), p = crear(S, { txt: "Ordenar la bodega", bocados: ["Sacar todo", "Botar lo roto"] });
    const med = findBadge("ultimo-bocado");
    assert.ok(med && med.nombre === "Hasta el último bocado");
    assert.equal(med.check(S), false);
    const t1 = nuevaTarea(S, hoy, { txt: "Sacar todo", ambito: "per" }); vincular(S, t1);
    marcarTarea(t1, "hecha", { hechaTs: 10 }); assert.equal(alMarcar(S, t1, true).terminada, false);
    const t2 = nuevaTarea(S, hoy, { txt: "Botar lo roto", ambito: "per" }); vincular(S, t2);
    marcarTarea(t2, "hecha", { hechaTs: 20 });
    const r = alMarcar(S, t2, true);
    assert.equal(r.terminada, true); assert.equal(p.hecha, 20);
    assert.equal(terminadas(S), 1); assert.equal(abiertas(S).length, 0);
    assert.equal(med.check(S), true);
  });

  test("editar: los que quedan conservan si están hechos; los quitados no vuelven; los nuevos se suman", () => {
    const S = nuevo(), p = conCRM(S);
    marcarBocado(S, p.id, p.bocados[0].id, true);
    const [b0, b1] = p.bocados;
    const r = editar(S, p.id, "Armar el CRM de la pastelería", [{ bid: b0.id, txt: b0.txt, tipo: "pregunta" }, { bid: b1.id, txt: "Lista de 20 clientes", tipo: "paso" }, { txt: "Probar dos herramientas" }]);
    assert.equal(r.txt, "Armar el CRM de la pastelería");
    assert.equal(vivos(r).length, 3);
    assert.ok(vivos(r)[0].hecho, "el hecho sigue hecho");
    assert.equal(vivos(r)[1].txt, "Lista de 20 clientes");
    assert.equal(r.bocados.filter(b => b.borrado).length, 2);
    assert.equal(editar(S, p.id, "", [{ txt: "Uno" }]), null, "con menos de 2, no se guarda");
  });

  test("las respuestas de las preguntas se guardan; «a mi día» agrega el que sigue, una sola vez", () => {
    const S = nuevo(), hoy = todayISO(), p = conCRM(S);
    assert.equal(responder(S, p.id, p.bocados[0].id, "Pastelería a domicilio"), true);
    assert.equal(p.bocados[0].resp, "Pastelería a domicilio");
    const a = aHoy(S, p.id);
    assert.equal(a.ya, false); assert.equal(a.t.txt, CRM[0]); assert.equal(a.t.partidaId, p.id); assert.ok(!a.t.esSapo, "nunca como primer bocado");
    assert.equal(aHoy(S, p.id).ya, true);
  });

  test("soltar una tarea partida: no vuelve al fusionar", () => {
    const S = nuevo(), p = conCRM(S), otro = clone(S);
    soltar(S, p.id);
    assert.equal(abiertas(S).length, 0);
    assert.equal(merge(S.partidas, otro.partidas).lista.length, 0);
    assert.equal(merge(otro.partidas, S.partidas).lista.length, 0);
  });

  test("fusión entre equipos: editar un bocado en uno no borra que lo hiciste en el otro", () => {
    const S = nuevo(), p = conCRM(S);
    const A = clone(S.partidas), B = clone(S.partidas), T = p.ts;
    const bA = A.lista[0].bocados[1], bB = B.lista[0].bocados[1];
    bA.hecho = T + 500; bA.hts = T + 500;                                  // en el teléfono: hecho
    bB.txt = "Hacer la lista de 20 clientes"; bB.ts = T + 900;             // en el computador, después: le cambió el nombre
    B.lista[0].bocados.push({ id: "nuevo", txt: "Mandar un correo de prueba", tipo: "paso", resp: "", hecho: 0, hts: 0, ts: T + 900 }); B.lista[0].ts = T + 900;
    for (const r of [merge(A, B), merge(B, A)]) {
      const q = r.lista[0], b = q.bocados.find(x => x.id === bA.id);
      assert.equal(b.txt, "Hacer la lista de 20 clientes");
      assert.equal(b.hecho, T + 500);
      assert.equal(q.bocados.length, 5); assert.equal(q.bocados[4].id, "nuevo");
    }
    // desmarcado después en el otro equipo: gana el desmarcado (hts más nuevo)
    const C = clone(A); C.lista[0].bocados[1].hecho = 0; C.lista[0].bocados[1].hts = T + 800;
    assert.equal(merge(A, C).lista[0].bocados[1].hecho, 0);
  });

  test("al cargar (fusión + migrate): una tarea enlazada hecha en otro equipo marca su bocado y termina la partida", () => {
    const S = nuevo(), hoy = todayISO(), p = crear(S, { txt: "Postular", bocados: ["Actualizar el CV", "Enviar la postulación"] });
    const t1 = nuevaTarea(S, hoy, { txt: "Actualizar el CV", ambito: "pro" }); vincular(S, t1);
    const t2 = nuevaTarea(S, hoy, { txt: "Enviar la postulación", ambito: "pro" }); vincular(S, t2);
    const local = clone(S);
    [t1, t2].forEach(t => { marcarTarea(t, "hecha", { hechaTs: Date.now() + 1000 }); t.ts += 1000; });   // en la nube, después: solo las tareas
    const r = cargar(S, local);
    const q = r.partidas.lista.find(x => x.id === p.id);
    assert.ok(q.hecha > 0, "terminada");
    assert.ok(vivos(q).every(b => b.hecho));
    assert.equal(reconciliar(r), 0, "una segunda vez no cambia nada");
  });

  test("lo desmarcado a mano en el detalle no se vuelve a marcar solo", () => {
    const S = nuevo(), hoy = todayISO(), p = conCRM(S);
    const t = nuevaTarea(S, hoy, { txt: CRM[0], ambito: "pro" }); vincular(S, t);
    marcarTarea(t, "hecha", { hechaTs: Date.now() - 5000 }); alMarcar(S, t, true);
    marcarBocado(S, p.id, p.bocados[0].id, false);
    assert.equal(reconciliar(S), 0);
    assert.equal(p.bocados[0].hecho, 0);
  });

  test("la animación del primer bocado: «El mordisco» por defecto; las de la Tienda, solo si son tuyas", () => {
    const S = nuevo();
    assert.equal(anim(S), "mordisco");
    S.gamif.equipped.bocado = "migas"; assert.equal(anim(S), "migas");
    S.gamif.equipped.bocado = "no"; assert.equal(anim(S), "no");
    S.gamif.equipped.bocado = "tito"; assert.equal(anim(S), "mordisco", "sin comprarla, el mordisco");
    S.gamif.owned.push("boc-tito"); assert.equal(anim(S), "tito");
    const cos = fs.readFileSync(new URL("../js/cosmeticos.js", import.meta.url), "utf8");
    assert.match(cos, /id: "boc-despega", grupo: "bocado", icon: "🍪", nombre: "El check que despega", costo: 300, key: "bocado", value: "despega"/);
    assert.match(cos, /id: "boc-tito", grupo: "bocado", icon: "🐘", nombre: "Tito y la galleta", costo: 500, key: "bocado", value: "tito"/);
  });

  test("la medalla está en El Elefante (Tareas y foco)", () => {
    const fam = G("CIELO_FAMILIAS").find(f => f.ids.includes("ultimo-bocado"));
    assert.equal(fam && fam.id, "foco");
  });
}
