/* Pruebas en navegador · 🐘 Memoria de elefante (v157, viva en v159): al abrir tu día, Tito avisa «tiene un dato … para ti»
   y lo cuenta con «Cuéntame»; reaccionas («¡No lo sabía!» / «Ya lo sabía»), lo guardas en tu álbum, lo ocultas por hoy;
   la sección (la semana en 5 pasos, ponerte al día, tu álbum con estantes, «Tus temas», «¿Algo no cuadra?»), el
   «¿Verdadero o falso?» del martes del tema de la semana, «Pruébalo hoy» (un vaso de agua), las medallas y Más */
const { URL, nuevoContexto, registrar, shot } = require("./lib.cjs");
module.exports = async ({ b, ok, errs }) => {
  const ctx = await nuevoContexto(b, { fecha: "2026-12-09T09:00:00", w: 390, h: 844 });   // miércoles
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
  await registrar(p, "memoria@test.cl");
  await p.evaluate(() => { STATE.gamif.equipped.ele.nombre = "Tito"; saveState(); });

  // 1) Antes de abrir el día, nada; al abrirlo, Tito avisa y lo cuenta con «Cuéntame»
  await p.goto(URL + "#inicio"); await p.waitForTimeout(600);
  ok(await p.locator("#mem-inicio").count() === 0, "antes de abrir tu día no hay dato (no suma pasos a la mañana)");
  await p.evaluate(() => { STATE.ritual.dias[todayISO()] = { hecho: true, mision: "Algo", abiertoTs: Date.now(), ts: 1 }; saveState(); rerender(); });
  await p.waitForSelector("#mem-inicio", { timeout: 5000 }).catch(() => {});
  const aviso = await p.locator("#mem-inicio").innerText().catch(() => "");
  ok(/Tito tiene un dato .+ para ti/.test(aviso) && await p.locator('#mem-inicio [data-action="mem-revelar"]').count() === 1 && !/Fuente:/.test(aviso), "al abrir tu día: «Tito tiene un dato … para ti» y «Cuéntame» (todavía sin contarlo)");
  ok(await p.locator("#mem-inicio .mem-pasos i").count() === 5 && await p.evaluate(() => memoriaDias()) === 0, "las cinco casillas de la semana, y el dato aún no cuenta");
  await shot(p, "memoria-aviso");
  await p.click('#mem-inicio [data-action="mem-revelar"]'); await p.waitForTimeout(300);
  const card = await p.locator("#mem-inicio").innerText().catch(() => "");
  ok(/Tito te cuenta/.test(card) && /serie de la semana/i.test(card) && /Fuente:/.test(card) && await p.locator("#mem-inicio .mem-emo").count() === 1, "«Cuéntame»: «Tito te cuenta», con su emoji, la serie de la semana y la fuente");
  const id1 = await p.evaluate(() => STATE.memoria.dias[todayISO()]);
  ok(!!id1 && await p.evaluate(() => memoriaDias()) === 1, "recién al contarlo queda anotado (cuenta para «Curioso»)");

  // 2) Reaccionar, guardar en tu álbum, y ocultar por hoy
  ok(await p.locator('#mem-inicio [data-action="mem-reac"]').count() === 2, "dos reacciones: «¡No lo sabía!» y «Ya lo sabía»");
  await p.click('#mem-inicio [data-action="mem-reac"][data-v="no"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => STATE.memoria.reac[todayISO()]) === "no" && /¡Una cosa nueva! Es la primera este año\./.test(await p.locator("#mem-inicio").innerText()), "«¡No lo sabía!»: Tito responde «¡Una cosa nueva! Es la primera este año.»");
  await shot(p, "memoria-inicio");
  await p.click('#mem-inicio [data-action="mem-guardar"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(id => memoriaGuardada(id), id1) && /Guardado/.test(await p.locator('#mem-inicio [data-action="mem-guardar"]').innerText()), "«Guardar en tu álbum» lo guarda y el botón lo dice");
  ok(await p.evaluate(() => seccionTuya("memoria")), "con un dato guardado, Memoria de elefante aparece sola en tus secciones");
  await p.click('#mem-inicio [data-action="mem-ocultar"]'); await p.waitForTimeout(250);
  ok(await p.locator("#mem-inicio").count() === 0, "✕ lo oculta por hoy");

  // 3) La sección: el dato de hoy en grande, la semana en 5 pasos y tu álbum
  await p.goto(URL + "#memoria"); await p.waitForTimeout(500);
  const sec = await p.locator("#view").innerText();
  ok(/Esta semana:/.test(sec) && /1 de 5/.test(sec) && /Tu álbum · 1 de 364/.test(sec) && await p.locator("#view .mem-ficha.is-grande").count() === 1, "la sección: el dato de hoy en grande, «Esta semana: … 1 de 5» y «Tu álbum · 1 de 364»");
  ok(await p.locator("#view .mem-dia").count() === 5 && await p.locator("#view .mem-dia.is-falta").count() === 2, "cinco días; el lunes y el martes, por ponerte al día");
  await p.click('#view .mem-dia.is-falta >> nth=0'); await p.waitForTimeout(300);
  const lun = await p.evaluate(() => { const l = agLunes(todayISO()); return STATE.memoria.dias[l]; });
  ok(!!lun && lun !== id1 && await p.locator("#view .mem-semana__dato .mem-ficha").count() === 1 && /2 de 5/.test(await p.locator("#view .mem-semana").innerText()), "tocar el lunes te pone al día: su dato (otro) y «2 de 5»");
  ok(await p.locator("#view .mem-estante").count() >= 1 && await p.locator("#view .mem-slots i.is-g").count() === 1, "tu álbum: el estante del tema, con el guardado marcado");
  await p.click('#view [data-action="mem-filtro"][data-v="guardadas"]'); await p.waitForTimeout(200);
  ok(/Guardados \(1\)/.test(await p.locator("#view .mem-chips").innerText()) && await p.locator("#view .mem-lista .mem-fila").count() === 1, "«★ Guardados (1)» lista el dato guardado");
  await p.click('#view .mem-fila__b'); await p.waitForTimeout(250);
  ok(await p.locator('#modalOverlay [data-action="mem-reportar"]').count() === 1, "el dato se abre en una hoja, con «¿Algo no cuadra?»");
  await p.click('#modalOverlay [data-action="mem-reportar"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(id => !!STATE.memoria.reportes[id], id1) && /Avisaste que algo no cuadra/.test(await p.locator("#modalOverlay").innerText()), "«¿Algo no cuadra?» queda anotado");
  await p.evaluate(() => closeModal()); await p.waitForTimeout(200);
  await p.click('#view [data-action="mem-filtro"][data-v=""]'); await p.waitForTimeout(200);
  await p.click('#view [data-action="mem-temas"]'); await p.waitForTimeout(250);
  await p.locator('#modalOverlay [data-action="mem-tema"][data-v="comida"]').uncheck(); await p.waitForTimeout(150);
  ok(await p.evaluate(() => STATE.memoria.off.includes("comida")), "«Tus temas»: apagar un tema lo saca de los próximos datos");
  await p.click('#modalOverlay [data-action="mem-temas-ok"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, "la sección cabe en el celular");
  await shot(p, "memoria-seccion", { fullPage: true });

  // 4) «Pruébalo hoy»: un dato del agua trae su botón
  await p.evaluate(() => { const hoy = todayISO(); STATE.memoria.dias[hoy] = "cu01"; delete STATE.memoria.reac[hoy]; STATE.memoria.oculto = ""; saveState(); go("inicio"); });
  await p.waitForTimeout(400);
  const antes = await p.evaluate(() => aguaTotal(aguaDia(todayISO())));
  ok(/Hoy llevas/.test(await p.locator("#mem-inicio").innerText()), "«por qué te importa» con tus números: «Hoy llevas … litros»");
  await p.click('#mem-inicio [data-action="mem-prueba"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => aguaTotal(aguaDia(todayISO()))) > antes, "«Pruébalo hoy · + Un vaso de agua» suma un vaso");

  // 5) Las medallas: Curioso (días con dato) y Memoria de elefante (30 guardados)
  await p.evaluate(() => { const lib = MEMORIA_LIB; for (let k = 1; k <= 12; k++) STATE.memoria.dias[agSumar("2026-11-01", k)] = lib.datos[k].id; lib.datos.slice(20, 50).forEach(d => memoriaGuardar(d.id, true)); saveState(); checkBadges(); });
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => STATE.gamif.badges.includes("curioso-b") && STATE.gamif.badges.includes("memoria-elefante")), "medallas «Curioso» (bronce) y «Memoria de elefante»");
  await ctx.close();

  // 6) El lunes, «Prefiero otro tema»; el martes, un «¿Verdadero o falso?» del tema de la semana
  const c2 = await nuevoContexto(b, { fecha: "2026-12-07T09:00:00", w: 390, h: 844 });   // lunes
  const q = await c2.newPage(); q.on("pageerror", e => errs.push(e.message));
  await registrar(q, "memoria-vf@test.cl");
  await q.evaluate(() => { STATE.ritual.dias[todayISO()] = { hecho: true, mision: "Algo", abiertoTs: Date.now(), ts: 1 }; saveState(); go("inicio"); });
  await q.waitForSelector("#mem-inicio", { timeout: 5000 }).catch(() => {});
  const tema1 = await q.evaluate(() => memoriaSemanaTema(STATE, todayISO()));
  ok(/Esta semana te cuento 5 cosas/.test(await q.locator("#mem-inicio").innerText()), "el lunes: «Esta semana te cuento 5 cosas …» con «Prefiero otro tema»");
  await q.click('#mem-inicio [data-action="mem-saltar"]'); await q.waitForTimeout(250);
  const tema2 = await q.evaluate(() => memoriaSemanaTema(STATE, todayISO()));
  ok(tema2 !== tema1, "«Prefiero otro tema» cambia el tema de la semana: " + tema1 + " → " + tema2);
  await q.click('#mem-inicio [data-action="mem-revelar"]'); await q.waitForTimeout(250);
  ok(await q.evaluate(t => memoriaItem(STATE.memoria.dias[todayISO()]).tema === t, tema2), "el dato del lunes es del tema nuevo");
  await q.evaluate(() => { const r = STATE.memoria.reac; r[todayISO()] = "ya"; saveState(); });
  await c2.close();

  const c3 = await nuevoContexto(b, { fecha: "2026-12-08T09:00:00", w: 390, h: 844 });   // martes
  const v = await c3.newPage(); v.on("pageerror", e => errs.push(e.message));
  await registrar(v, "memoria-vf2@test.cl");
  await v.evaluate(() => { STATE.ritual.dias[todayISO()] = { hecho: true, mision: "Algo", abiertoTs: Date.now(), ts: 1 }; saveState(); go("inicio"); });
  await v.waitForSelector("#mem-inicio", { timeout: 5000 }).catch(() => {});
  ok(/Tito tiene una pregunta|tiene una pregunta .+ para ti/.test(await v.locator("#mem-inicio").innerText()), "el martes: «… tiene una pregunta … para ti»");
  await v.click('#mem-inicio [data-action="mem-revelar"]'); await v.waitForTimeout(250);
  ok(/¿Verdadero o falso\?/.test(await v.locator("#mem-inicio").innerText()) && await v.locator('#mem-inicio [data-action="mem-vf"]').count() === 2, "«Cuéntame»: «¿Verdadero o falso?» con dos botones");
  ok(await v.evaluate(() => { const x = memoriaItem(STATE.memoria.dias[todayISO()]); return x.a != null && x.tema === memoriaSemanaTema(STATE, todayISO()); }), "la pregunta es del tema de la semana");
  await v.click('#mem-inicio [data-action="mem-vf"][data-v="1"]'); await v.waitForTimeout(250);
  const res = await v.locator("#mem-inicio .mem-res").innerText().catch(() => "");
  ok(/Es (verdadero|falso)\./.test(res), "al responder, tu elefante te cuenta la verdad: " + res.slice(0, 60));
  await shot(v, "memoria-vf");
  await c3.close();
};
