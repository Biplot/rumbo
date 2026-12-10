/* Pruebas en navegador · 🐘 Memoria de elefante (v157, viva en v159): al abrir tu día, Tito avisa «tiene un dato … para ti»
   y lo cuenta con «Cuéntame»; reaccionas («¡No lo sabía!» / «Ya lo sabía»), lo guardas en tu álbum, lo ocultas por hoy;
   la sección (la semana en 5 pasos, ponerte al día, tu álbum con estantes, «Tus temas», «¿Algo no cuadra?»), el
   «¿Verdadero o falso?» del martes del tema de la semana, «Pruébalo hoy» (un vaso de agua), las medallas y Más.
   v160 · 🧩 el rompecabezas: la pieza de hoy en Inicio después de reaccionar (se toca y vuela a su lugar), la de un día
   que te pusiste al día bajo los cinco días (se arrastra; si cae lejos, vuelve), los cuadros del álbum, los hechos del
   tema y el cuadro completo (se celebra y da la medalla «Rompecabezas»).
   v161 · 🖼️ «Compartir» un dato es una imagen (la postal con tu cuadro a medio armar; el «¿Verdadero o falso?», un Reto
   en dos imágenes) y 🎲 el viernes, con la serie completa, «¿Seguimos con … la próxima semana?» */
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
  // 🧩 la pieza de hoy, después de reaccionar: se toca y vuela a su lugar
  ok(await p.locator("#mem-inicio .pz-suelta").count() === 1 && /Tu pieza de hoy/.test(await p.locator("#mem-inicio .pz").innerText()), "después de reaccionar: «Tu pieza de hoy», para arrastrar o tocar");
  ok(await p.locator('#mem-inicio .pz-meta[data-slot]').count() === 1, "su hueco está marcado (con la imagen asomada)");
  await p.click("#mem-inicio .pz-suelta"); await p.waitForTimeout(900);
  ok(await p.evaluate(() => { const v = STATE.memoria.puestas[todayISO()]; return !!v && v.i === 0; }) && await p.locator("#mem-inicio .pz-suelta").count() === 0 && /Parte 1 de 4 · 1 de 6/.test(await p.locator("#mem-inicio .pz").innerText()), "tocarla la pone en su lugar: «Parte 1 de 4 · 1 de 6»");
  await shot(p, "memoria-pieza");
  await p.click('#mem-inicio [data-action="mem-guardar"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(id => memoriaGuardada(id), id1) && /Guardado/.test(await p.locator('#mem-inicio [data-action="mem-guardar"]').innerText()), "«Guardar en tu álbum» lo guarda y el botón lo dice");
  ok(await p.evaluate(() => seccionTuya("memoria")), "con un dato guardado, Memoria de elefante aparece sola en tus secciones");
  await p.click('#mem-inicio [data-action="mem-ocultar"]'); await p.waitForTimeout(250);
  ok(await p.locator("#mem-inicio").count() === 0, "✕ lo oculta por hoy");

  // 3) La sección: el dato de hoy en grande, la semana en 5 pasos y tu álbum
  await p.goto(URL + "#memoria"); await p.waitForTimeout(500);
  const sec = await p.locator("#view").innerText();
  ok(/Esta semana:/.test(sec) && /1 de 5/.test(sec) && /Tu álbum · 1 de 390/.test(sec) && await p.locator("#view .mem-ficha.is-grande").count() === 1, "la sección: el dato de hoy en grande, «Esta semana: … 1 de 5» y «Tu álbum · 1 de 390»");
  // 🖼️ v161 · «Compartir» un dato: la postal con tu cuadro a medio armar (la pieza del dato, en amarillo)
  await p.evaluate(() => {
    window.__comp = [];
    Object.defineProperty(navigator, "canShare", { configurable: true, value: d => !!(d && d.files && d.files.length) });
    Object.defineProperty(navigator, "share", { configurable: true, value: async d => { window.__comp.push((d.files || []).map(f => ({ n: f.name, t: f.type, s: f.size }))); } });
  });
  await p.click('#view .mem-ficha.is-grande [data-action="mem-compartir"]');
  await p.waitForFunction(() => window.__comp.length > 0, null, { timeout: 15000 }).catch(() => {});
  const comp1 = await p.evaluate(() => window.__comp[0] || []);
  ok(comp1.length === 1 && comp1[0].t === "image/jpeg" && comp1[0].s > 30000 && /^rumbo-dato-/.test(comp1[0].n), "«Compartir» un dato: una imagen, la postal con tu cuadro a medio armar " + JSON.stringify(comp1));
  ok(await p.evaluate(id => { const c = memCompPieza(memoriaItem(id), STATE); return !!c && c.n === 1 && c.k != null && !c.completo; }, id1), "la postal lleva tu cuadro con 1 de 24 piezas y la de este dato marcada");
  ok(await p.locator("#view .pz-semana .pz-tablero svg").count() === 1 && /Parte 1 de 4 · 1 de 6/.test(await p.locator("#view .pz-semana").innerText()), "bajo los cinco días, la parte de la semana del cuadro");
  ok(await p.locator("#view .mem-dia").count() === 5 && await p.locator("#view .mem-dia.is-falta").count() === 2, "cinco días; el lunes y el martes, por ponerte al día");
  await p.click('#view .mem-dia.is-falta >> nth=0'); await p.waitForTimeout(300);
  const lun = await p.evaluate(() => { const l = agLunes(todayISO()); return STATE.memoria.dias[l]; });
  ok(!!lun && lun !== id1 && await p.locator("#view .mem-semana__dato .mem-ficha").count() === 1 && /2 de 5/.test(await p.locator("#view .mem-semana").innerText()), "tocar el lunes te pone al día: su dato (otro) y «2 de 5»");
  // 🧩 la pieza del lunes (ponerse al día también da pieza): si cae lejos vuelve; arrastrada a su hueco, queda
  ok(await p.locator("#view .pz-semana .pz-suelta").count() === 1, "ponerte al día con el lunes te da su pieza, bajo los cinco días");
  await p.locator("#view .pz-semana").scrollIntoViewIfNeeded();
  const arrastrar = async (hasta) => {
    const bx = await p.locator("#view .pz-semana .pz-suelta").boundingBox(), x0 = bx.x + bx.width / 2, y0 = bx.y + bx.height / 2;
    const m = hasta || await p.evaluate(() => pzMeta(document.querySelector("#view .pz-semana .pz-suelta")));
    await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move(x0 + 8, y0 - 8, { steps: 2 }); await p.mouse.move(m.x, m.y, { steps: 12 }); await p.mouse.up();
  };
  await arrastrar({ x: 30, y: 20 }); await p.waitForTimeout(250);
  ok(await p.locator("#view .pz-semana .pz-suelta").count() === 1 && await p.locator("#view .pz-semana .pz-meta.pz-falla").count() === 1 && !(await p.evaluate(() => STATE.memoria.puestas[agLunes(todayISO())])), "soltada lejos de su hueco, la pieza vuelve a la mano (y el hueco parpadea)");
  await arrastrar(); await p.waitForTimeout(700);
  ok(await p.evaluate(() => !!STATE.memoria.puestas[agLunes(todayISO())]) && /Parte 1 de 4 · 2 de 6/.test(await p.locator("#view .pz-semana").innerText()), "arrastrada a su hueco, queda puesta: «2 de 6»");
  await shot(p, "memoria-semana-pieza");
  ok(await p.locator("#view .pz-mini").count() >= 1 && /2 de 24/.test(await p.locator('#view .pz-mini[data-v="espacio"]').innerText()), "tu álbum: el cuadro del tema, con 2 de 24 piezas");
  await p.click('#view .pz-mini[data-v="espacio"]'); await p.waitForTimeout(250);
  ok(await p.locator("#view .pz--tema .pz-hechos li").count() === 4 && await p.locator("#view .pz--tema .pz-hechos li.is-oculto").count() === 4 && /La carrera al espacio/.test(await p.locator("#view .pz--tema").innerText()), "al tocarlo: el cuadro grande «La carrera al espacio» y sus 4 hechos, por revelar");
  await p.click('#view [data-action="mem-filtro"][data-v=""]'); await p.waitForTimeout(200);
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

  // 🧩 el cuadro completo: con 23 puestas, la última se celebra con la imagen, los 4 hechos y la medalla «Rompecabezas»
  await p.evaluate(() => { const M = STATE.memoria; for (let i = 0; i < 23; i++) M.puestas["x" + String(i).padStart(2, "0")] = { t: "elefantes", i }; M.dias["2026-12-08"] = "el05"; saveState(); MEM_FILTRO = "elefantes"; go("memoria"); });
  await p.waitForTimeout(500);
  ok(await p.locator("#view .pz--tema .pz-suelta").count() === 1 && /23 de 24/.test(await p.locator("#view .pz--tema").innerText()), "el cuadro de Elefantes: 23 de 24 y la última pieza en la mano");
  await p.click("#view .pz--tema .pz-suelta"); await p.waitForTimeout(2200);
  const fin = await p.locator("#modalOverlay:not([hidden])").innerText().catch(() => "");
  ok(/¡Cuadro completo!/.test(fin) && /La historia de los elefantes/.test(fin) && await p.locator("#modalOverlay .pz-fin .pz-hechos li").count() === 4 && /la misma escena de noche/.test(fin), "¡Cuadro completo!: la imagen, su nombre, los 4 hechos y que el próximo es de noche");
  ok(await p.evaluate(() => STATE.gamif.badges.includes("rompecabezas")), "la medalla «Rompecabezas»");
  await shot(p, "memoria-cuadro-completo");
  await p.click('#modalOverlay [data-action="mem-pz-ok"]'); await p.waitForTimeout(200);
  ok(await p.locator("#view .pz--tema .pz-hechos li.is-oculto").count() === 0 && await p.evaluate(() => document.documentElement.scrollWidth) <= 390, "con el cuadro completo, los 4 hechos a la vista (y todo cabe en el celular)");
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
  // 🖼️ v161 · un «¿Verdadero o falso?» se comparte como Reto: dos imágenes (la pregunta y la respuesta)
  await v.evaluate(() => {
    window.__comp = [];
    Object.defineProperty(navigator, "canShare", { configurable: true, value: d => !!(d && d.files && d.files.length) });
    Object.defineProperty(navigator, "share", { configurable: true, value: async d => { window.__comp.push((d.files || []).map(f => ({ n: f.name, t: f.type, s: f.size }))); } });
    go("memoria");
  });
  await v.waitForTimeout(500);
  await v.click('#view .mem-ficha.is-grande [data-action="mem-compartir"]');
  await v.waitForFunction(() => window.__comp.length > 0, null, { timeout: 15000 }).catch(() => {});
  const comp2 = await v.evaluate(() => window.__comp[0] || []);
  ok(comp2.length === 2 && comp2.every(f => f.t === "image/jpeg" && f.s > 30000), "«Compartir» un «¿Verdadero o falso?»: el Reto en dos imágenes " + JSON.stringify(comp2));
  await c3.close();

  // 7) 🎲 v161 · el viernes, con la serie completa: «¿Seguimos con Videojuegos la próxima semana?» (te faltan piezas)
  const c4 = await nuevoContexto(b, { fecha: "2026-12-18T09:00:00", w: 390, h: 844 });   // viernes
  const s = await c4.newPage(); s.on("pageerror", e => errs.push(e.message));
  await registrar(s, "memoria-prox@test.cl");
  await s.evaluate(() => memoriaCargar());
  await s.evaluate(() => {
    STATE.gamif.equipped.ele.nombre = "Tito";
    const M = STATE.memoria, hoy = todayISO(), lunes = agLunes(hoy), lib = MEMORIA_LIB;
    const datos = lib.datos.filter(d => d.tema === "videojuegos");
    for (let k = 0; k < 5; k++) { const f = agSumar(lunes, k); M.dias[f] = datos[k].id; M.reac[f] = "no"; M.puestas[f] = { t: "videojuegos", i: k }; }
    STATE.ritual.dias[hoy] = { hecho: true, mision: "Algo", abiertoTs: Date.now(), ts: 1 };
    saveState(); go("inicio");
  });
  await s.waitForSelector("#mem-inicio .mem-prox", { timeout: 5000 }).catch(() => {});
  const px = await s.locator("#mem-inicio .mem-prox").innerText().catch(() => "");
  ok(/¿Seguimos con Videojuegos la próxima semana\?/.test(px) && /Te faltan 18 piezas para tu cuadro\./.test(px), "el viernes, con la serie completa: «¿Seguimos con Videojuegos la próxima semana? Te faltan 18 piezas…» " + JSON.stringify(px.slice(0, 120)));
  await shot(s, "memoria-seguimos");
  await s.click('#mem-inicio .mem-prox [data-action="mem-prox"][data-v="videojuegos"]'); await s.waitForTimeout(300);
  ok(await s.evaluate(() => (STATE.memoria.prox["2026-12-21"] || {}).t) === "videojuegos" && /La próxima semana seguimos con Videojuegos/.test(await s.locator("#mem-inicio").innerText()), "«Sí, seguimos»: queda anotado y Tito lo confirma");
  ok(await s.evaluate(() => memoriaSemanaTema(STATE, "2026-12-21")) === "videojuegos", "el lunes siguiente, la semana es de Videojuegos");
  await s.click('#mem-inicio .mem-prox [data-action="mem-prox"][data-v=""]'); await s.waitForTimeout(300);
  ok(await s.evaluate(() => STATE.memoria.prox["2026-12-21"].t) === "" && await s.evaluate(() => memoriaSemanaTema(STATE, "2026-12-21")) !== "videojuegos", "«Mejor otro tema»: el lunes sale otro tema, al azar");
  ok(await s.evaluate(() => document.documentElement.scrollWidth) <= 390, "«¿Seguimos?» cabe en el celular");
  await c4.close();
};
