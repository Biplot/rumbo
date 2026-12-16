/* Pruebas en navegador · 🍪 Partir en bocados y las animaciones del primer bocado (v162, bocados.js)
   - Al abrir tu día, «¿Muy grande? Pártela en bocados»: lo escrito es la tarea grande y su primer paso, tu primer bocado.
   - En Inicio: «Bocado 1 de N · …» bajo tu primer bocado y «Partidas en bocados» con su avance; el detalle (respuestas,
     «a mi día», soltar y deshacer). Al día siguiente, el que sigue es un chip en la apertura (no llena el campo solo).
   - «¿La partimos?» en una tarea postergada 3 veces, la oferta de tu elefante al posponer y «Pártela» al editar.
   - «El mordisco» al completar tu primer bocado (con «Bocado n de N · …»), «Migas en la tarjeta», el logo quieto con
     «reducir movimiento», «Sin animación», las dos de la Tienda (se equipan al comprarlas) y la medalla del final. */
const { URL, nuevoContexto, registrar, shot } = require("./lib.cjs");
module.exports = async ({ b, ok, errs }) => {
  const ctx = await nuevoContexto(b, { fecha: "2026-12-16T09:00:00", w: 390, h: 844 });
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
  p.on("dialog", d => d.accept());
  await registrar(p, "bocados@test.cl");
  await p.evaluate(() => { localStorage.removeItem("rumbo-sin-mordisco"); STATE.gamif.equipped.ele.nombre = "Tito"; saveState(); });
  const hoy = "2026-12-16";

  // 1) Abrir el día partiendo la tarea grande
  await p.goto(URL + "#inicio"); await p.waitForTimeout(500);
  await p.evaluate(() => openRitualModal({ cadena: { n: 1, total: 1 } })); await p.waitForTimeout(300);
  const campo = await p.evaluate(() => { const s = document.getElementById("r-sapo"); return s && s.type !== "hidden" ? "#r-sapo" : "#r-mision"; });
  await p.fill(campo, "Armar mi CRM");
  ok(await p.locator("#apert-partir").isHidden() && await p.locator(".apert-partir__abrir").count() === 1, "en la apertura, «¿Muy grande? Pártela en bocados» (cerrado: partir es opcional)");
  await p.click(".apert-partir__abrir"); await p.waitForTimeout(150);
  ok(await p.locator("#apert-partir .pt-fila").count() === 3 && await p.locator('#apert-partir .pt-fila >> nth=0 >> .pt-tipo[aria-pressed="true"]').count() === 1, "abre el editor: tres renglones y el primero, una pregunta");
  await p.locator("#apert-partir .pt-in").nth(0).fill("¿Para qué negocio es?");
  await p.locator("#apert-partir .pt-in").nth(0).press("Enter");
  ok(await p.locator("#apert-partir .pt-fila").count() === 4, "Enter agrega otro bocado debajo");
  await p.locator("#apert-partir .pt-in").nth(1).fill("Hacer la lista de clientes");
  await p.locator("#apert-partir .pt-in").nth(2).fill("Elegir la herramienta");
  await p.locator("#apert-partir .pt-in").nth(3).fill("Cargar los contactos");
  ok(/4 bocados/.test(await p.locator("#pt-cuenta").innerText()), "cuenta los bocados: «4 bocados · al abrir tu día, el primero…»");
  await shot(p, "bocados-apertura");
  await p.click('[data-action="ritual-save"]'); await p.waitForTimeout(500);
  const st1 = await p.evaluate(iso => {
    const P = STATE.partidas.lista, t = tareasDelDia(iso).find(x => x.esSapo);
    return { n: P.length, txt: P[0] && P[0].txt, bocs: P[0] && P[0].bocados.length, tipo: P[0] && P[0].bocados[0].tipo, sapo: t && t.txt, enlazada: !!(t && t.partidaId === P[0].id), r: STATE.ritual.dias[iso].sapo };
  }, hoy);
  ok(st1.n === 1 && st1.txt === "Armar mi CRM" && st1.bocs === 4 && st1.tipo === "pregunta", "se crea la tarea partida: «Armar mi CRM», 4 bocados, el primero pregunta");
  ok(st1.sapo === "¿Para qué negocio es?" && st1.enlazada && st1.r === "¿Para qué negocio es?", "tu primer bocado de hoy es su primer paso, enlazado");
  const ruta = await p.locator(".ruta").innerText();
  ok(/Bocado 1 de 4 · Armar mi CRM/.test(ruta), "en la ruta del día: «Bocado 1 de 4 · Armar mi CRM»");
  ok(/Partidas en bocados/i.test(await p.locator("#partidas-ini").innerText()) && /0 de 4/.test(await p.locator("#partidas-ini").innerText()), "en Inicio, «Partidas en bocados» con su avance (0 de 4)");
  await shot(p, "bocados-inicio");

  // 2) Completar el primer bocado: «El mordisco», con el avance de la tarea partida
  await p.click('.ruta [data-action="bocado-hecho"]'); await p.waitForTimeout(400);
  ok(await p.locator(".boc-fx--mordisco .boc-logo.is-anim").count() === 1, "al completar tu primer bocado: «El mordisco» (el logo de Rumbo, animado)");
  ok(/Un bocado a la vez\./.test(await p.locator(".boc-fx--mordisco").innerText()) && /Bocado 1 de 4 · Armar mi CRM/.test(await p.locator(".boc-fx--mordisco").innerText()), "dice «Un bocado a la vez.» y «Bocado 1 de 4 · Armar mi CRM»");
  await shot(p, "bocados-mordisco");
  await p.click(".boc-fx--mordisco"); await p.waitForTimeout(150);
  ok(await p.locator(".boc-fx").count() === 0, "se cierra con un toque");
  ok(await p.evaluate(() => { const b = STATE.partidas.lista[0].bocados[0]; return !!b.hecho; }) && /1 de 4/.test(await p.locator("#partidas-ini").innerText()), "su bocado queda hecho: 1 de 4");
  // se cierra sola
  await p.evaluate(() => animarBocado(null, null, { v: "mordisco", ancla: null })); await p.waitForTimeout(100);
  ok(await p.locator(".boc-fx--mordisco").count() === 1, "(otra vez)");
  await p.waitForTimeout(2300);
  ok(await p.locator(".boc-fx").count() === 0, "y se cierra sola en un par de segundos");

  // 3) El detalle: la respuesta a la pregunta, «a mi día», soltar y deshacer
  await p.click('#partidas-ini [data-action="boc-ver-partida"]'); await p.waitForTimeout(250);
  ok(await p.locator("#modal .pd-b").count() === 4 && await p.locator("#modal .pd-resp").count() === 1, "el detalle: los 4 bocados y una respuesta para la pregunta");
  await p.fill("#modal .pd-resp", "Pastelería a domicilio"); await p.locator("#modal .pd-resp").dispatchEvent("change"); await p.waitForTimeout(150);
  ok(await p.evaluate(() => STATE.partidas.lista[0].bocados[0].resp) === "Pastelería a domicilio", "la respuesta se guarda");
  await shot(p, "bocados-detalle");
  await p.click('#modal [data-action="boc-listo"]'); await p.waitForTimeout(250);
  ok(/Pastelería a domicilio/.test(await p.locator("#partidas-ini").innerText()) && /Sigue: Hacer la lista de clientes/.test(await p.locator("#partidas-ini").innerText()), "en Inicio, tu respuesta y el que sigue");

  // 4) Al otro día, el que sigue es un chip en la apertura; el campo no se llena solo
  await p.evaluate(() => { delete STATE.ritual.dias[todayISO()]; saveState(); openRitualModal({ cadena: { n: 1, total: 1 } }); }); await p.waitForTimeout(300);
  const chip = p.locator(".apert-boc");
  ok(await chip.count() === 1 && /Armar mi CRM, bocado 2 de 4: Hacer la lista de clientes/.test(await chip.innerText()), "el chip «🍪 Armar mi CRM, bocado 2 de 4: Hacer la lista de clientes»");
  ok(await p.evaluate(c => document.querySelector(c).value, campo) !== "Hacer la lista de clientes", "el bocado no llena solo tu primer bocado");
  await chip.click(); await p.waitForTimeout(100);
  ok(await p.evaluate(c => document.querySelector(c).value, campo) === "Hacer la lista de clientes", "tocarlo lo pone como tu primer bocado");
  await p.click('[data-action="ritual-save"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(iso => { const t = tareasDelDia(iso).find(x => x.esSapo && x.txt === "Hacer la lista de clientes"); return !!(t && t.partidaId && t.bocadoId === STATE.partidas.lista[0].bocados[1].id); }, hoy), "al abrir el día queda enlazado al bocado 2");
  ok(/Bocado 2 de 4 · Armar mi CRM/.test(await p.locator(".ruta").innerText()), "y la ruta dice «Bocado 2 de 4 · Armar mi CRM»");

  // 5) Migas en la tarjeta (Apariencia)
  await p.goto(URL + "#apariencia"); await p.waitForTimeout(400);
  const ops = await p.locator("#boc-anims .boc-op").allInnerTexts();
  ok(ops.length === 3 && /El mordisco/.test(ops[0]) && /por defecto/.test(ops[0]) && /Migas en la tarjeta/.test(ops[1]) && /Sin animación/.test(ops[2]), "Apariencia: «Al completar tu primer bocado»: El mordisco (por defecto), Migas en la tarjeta y Sin animación");
  ok(/El check que despega/.test(await p.locator("#boc-anims").innerText()) && /Tito y la galleta/.test(await p.locator("#boc-anims").innerText()), "y dice que en la Tienda hay dos más");
  await p.click('#boc-anims [data-action="boc-ver"][data-v="migas"]'); await p.waitForTimeout(250);
  ok(await p.locator(".boc-fx--migas .boc-galleta").count() === 1, "«Ver» muestra «Migas en la tarjeta» sobre su opción");
  await p.waitForTimeout(1700);
  await p.click('#boc-anims [data-action="boc-anim"][data-v="migas"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => STATE.gamif.equipped.bocado) === "migas" && await p.locator('#boc-anims .boc-op.is-on [data-action="boc-anim"][data-v="migas"]').count() === 1, "elegir «Migas en la tarjeta»");
  await shot(p, "bocados-apariencia", { fullPage: true });
  await p.goto(URL + "#inicio"); await p.waitForTimeout(400);
  await p.click('.ruta [data-action="bocado-hecho"]'); await p.waitForTimeout(300);
  ok(await p.locator(".boc-fx--migas .boc-galleta").count() === 1 && await p.locator(".boc-fx--mordisco").count() === 0, "al completar tu primer bocado: migas en su tarjeta (sin tapar la pantalla)");
  await shot(p, "bocados-migas");
  await p.waitForTimeout(1700);

  // 6) «Reducir movimiento»: el logo quieto · «Sin animación»: nada
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.evaluate(() => animarBocado(null, null, { v: "tito", ancla: null })); await p.waitForTimeout(150);
  ok(await p.locator(".boc-fx--mordisco.is-quieto").count() === 1 && await p.locator(".boc-logo.is-anim").count() === 0, "con «reducir movimiento», cualquiera es el logo quieto");
  await p.evaluate(() => bocadoFxCerrar()); await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.evaluate(() => { STATE.gamif.equipped.bocado = "no"; const t = nuevaTarea(STATE, todayISO(), { txt: "Otra", ambito: "per" }); t.esSapo = true; saveState(); rerender(); });
  const otra = await p.evaluate(() => tareasDelDia(todayISO()).find(t => t.txt === "Otra").id);
  await p.click(`[data-action="tarea-toggle"][data-id="${otra}"]`); await p.waitForTimeout(300);
  ok(await p.locator(".boc-fx").count() === 0, "«Sin animación»: solo el check");

  // 7) La Tienda: «El check que despega» y «Tito y la galleta» se equipan al comprarlos
  await p.evaluate(() => { ledgerRegistrar(STATE, "saldo-boc", 2000, 0, "test"); saveState(); });
  await p.goto(URL + "#recompensas"); await p.waitForTimeout(400);
  await p.click('[data-action="tienda-sec"][data-v="estilo"]'); await p.waitForTimeout(200);
  while (await p.locator('[data-action="tienda-mas"]').count()) { await p.locator('[data-action="tienda-mas"]').first().click(); await p.waitForTimeout(120); }
  ok(await p.locator('.ficha[data-cos="boc-despega"]').count() === 1 && await p.locator('.ficha[data-cos="boc-tito"]').count() === 1, "en la Tienda (Al terminar algo): «El check que despega» y «Tito y la galleta»");
  await p.click('.ficha[data-cos="boc-tito"]'); await p.waitForTimeout(200);
  ok(/500/.test(await p.locator("#modal").innerText()) && await p.locator('#modal [data-action="boc-ver"][data-v="tito"]').count() === 1, "su detalle: 500 ⭐ y «Ver la animación»");
  await p.click('#modal [data-action="boc-ver"]'); await p.waitForTimeout(1300);
  ok(await p.locator(".boc-fx--tito .boc-tito").count() === 1 && /¡Un bocado menos!/.test(await p.locator(".boc-fx--tito").innerText()), "«Tito y la galleta»: asoma con su galleta y dice «¡Un bocado menos!»");
  await shot(p, "bocados-tito");
  await p.evaluate(() => bocadoFxCerrar());
  await p.click('#modal [data-action="cos-buy"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => isOwned("boc-tito") && STATE.gamif.equipped.bocado === "tito" && bocadoAnim() === "tito"), "comprarla la deja puesta");
  await p.evaluate(() => closeModal());
  await p.click('.ficha[data-cos="boc-despega"]'); await p.waitForTimeout(200);
  await p.click('#modal [data-action="cos-buy"]'); await p.waitForTimeout(300);
  await p.evaluate(() => closeModal());
  ok(await p.evaluate(() => bocadoAnim()) === "despega", "y «El check que despega» también");
  await p.goto(URL + "#inicio"); await p.waitForTimeout(400);
  await p.evaluate(() => { const t = tareasDelDia(todayISO()).find(x => x.txt === "Otra"); marcarTarea(t, "pendiente"); saveState(); rerender(); });
  await p.click(`.tarea-row [data-action="tarea-toggle"][data-id="${otra}"]`); await p.waitForTimeout(250);
  ok(await p.locator(".boc-fx--despega .boc-vuelo").count() === 1 && /Hecho, y para adelante\./.test(await p.locator(".boc-fx--despega").innerText()), "«El check que despega»: la flecha sale del check, «Hecho, y para adelante.»");
  await shot(p, "bocados-despega");
  await p.waitForTimeout(1700);

  // 8) Partir una tarea postergada 3 veces: «¿La partimos?» (con «Usar un ejemplo»)
  await p.evaluate(() => { const t = nuevaTarea(STATE, todayISO(), { txt: "Hacer la declaración de impuestos", ambito: "per" }); t.migraciones = 3; saveState(); rerender(); });
  const imp = await p.evaluate(() => tareasDelDia(todayISO()).find(t => t.migraciones === 3).id);
  const fila = p.locator(`.tarea-row:has([data-id="${imp}"])`);
  ok(await fila.locator('[data-action="boc-partir"]').count() === 1, "una tarea postergada 3 veces ofrece «🍪 ¿La partimos?»");
  await fila.locator('[data-action="boc-partir"]').click(); await p.waitForTimeout(250);
  ok(/Postergada 3 veces/.test(await p.locator("#modal").innerText()) && await p.inputValue("#pt-txt") === "Hacer la declaración de impuestos", "abre «Partir en bocados» con la tarea y «↪ Postergada 3 veces»");
  await p.click('#modal button:has-text("Usar un ejemplo")'); await p.waitForTimeout(150);
  ok(await p.locator("#modal .pt-fila").count() === 6 && /Guardar 6 bocados/.test(await p.locator("#pt-ok").innerText()), "«Usar un ejemplo» llena 6 bocados de siempre; «Guardar 6 bocados»");
  await shot(p, "bocados-partir");
  await p.click("#pt-ok"); await p.waitForTimeout(300);
  ok(await p.evaluate(id => { const t = tareasDelDia(todayISO()).find(x => x.id === id), P = STATE.partidas.lista.find(x => x.txt === "Hacer la declaración de impuestos");
    return !!P && t.txt === P.bocados[0].txt && t.partidaId === P.id; }, imp), "la tarea pasa a ser su primer bocado, enlazada");
  ok(await p.locator(`.tarea-row:has([data-id="${imp}"]) .chip--boc`).count() === 1, "y lleva su chip «🍪 1 de 6 · …»");

  // 9) Al posponer por tercera vez, tu elefante ofrece partirla; al editar, «Pártela en bocados»
  await p.evaluate(() => { const t = nuevaTarea(STATE, todayISO(), { txt: "Ordenar la bodega", ambito: "per" }); t.migraciones = 2; saveState(); rerender(); });
  const bod = await p.evaluate(() => tareasDelDia(todayISO()).find(t => t.txt === "Ordenar la bodega").id);
  await p.evaluate(id => openPosponerTarea(todayISO(), id), bod); await p.waitForTimeout(200);
  ok(/Tito: ¿la partimos en bocados\?/.test(await p.locator("#modal .boc-ofrece").innerText()), "al posponerla por tercera vez: «Tito: ¿la partimos en bocados?»");
  await p.evaluate(id => openEditarTarea(todayISO(), id), bod); await p.waitForTimeout(200);
  ok(await p.locator('#modal [data-action="boc-partir"]').count() === 1, "y al tocarla para editarla, «¿Muy grande? Pártela en bocados»");
  await p.evaluate(() => closeModal());

  // 10) Terminar una tarea partida: la medalla «Hasta el último bocado»; soltar y deshacer
  await p.evaluate(() => { const P = STATE.partidas.lista.find(x => x.txt === "Armar mi CRM"); P.bocados.forEach(b => { b.hecho = Date.now(); b.hts = Date.now(); }); partidaRecalcular(P); saveState(); rerender(); });
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => (STATE.gamif.badges || []).includes("ultimo-bocado")), "al terminarla, la medalla «Hasta el último bocado»");
  ok(!/Armar mi CRM/.test(await p.locator("#partidas-ini").innerText()), "y deja de estar entre las partidas abiertas");
  const decl = await p.evaluate(() => STATE.partidas.lista.find(x => x.txt === "Hacer la declaración de impuestos").id);
  await p.evaluate(id => openPartida(id), decl); await p.waitForTimeout(200);
  await p.click('#modal [data-action="boc-soltar"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(id => STATE.partidas.borradas.includes(id), decl) && await p.locator("#partidas-ini").count() === 0, "«Soltar esta tarea partida» la quita");
  await p.evaluate(() => { const b = document.querySelector("#toast .toast__acc"); if (b) b.click(); }); await p.waitForTimeout(250);
  ok(await p.evaluate(id => !STATE.partidas.borradas.includes(id) && !!partidaBuscar(STATE, id), decl), "y «Deshacer» la trae de vuelta");
  await ctx.close();
};
