/* Pruebas en navegador · 🐘 Memoria de elefante (v157): el dato del día en Inicio al abrir tu día (con tu elefante y
   «por qué te importa»), guardar, ocultar por hoy, la sección (dato grande, serie de la semana, tu memoria, temas),
   el «¿Verdadero o falso?» del martes, «Pruébalo hoy» (un vaso de agua), las medallas y que aparezca sola en Más */
const { URL, nuevoContexto, registrar, shot } = require("./lib.cjs");
module.exports = async ({ b, ok, errs }) => {
  const ctx = await nuevoContexto(b, { fecha: "2026-12-07T09:00:00", w: 390, h: 844 });   // lunes
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
  await registrar(p, "memoria@test.cl");
  await p.evaluate(() => { STATE.gamif.equipped.ele.nombre = "Tito"; saveState(); });

  // 1) Antes de abrir el día, nada; al abrirlo, tu elefante te cuenta el dato de la serie de la semana
  await p.goto(URL + "#inicio"); await p.waitForTimeout(600);
  ok(await p.locator("#mem-inicio").count() === 0, "antes de abrir tu día no hay dato (no suma pasos a la mañana)");
  await p.evaluate(() => { STATE.ritual.dias[todayISO()] = { hecho: true, mision: "Algo", abiertoTs: Date.now(), ts: 1 }; saveState(); rerender(); });
  await p.waitForSelector("#mem-inicio", { timeout: 5000 }).catch(() => {});
  const card = await p.locator("#mem-inicio").innerText().catch(() => "");
  ok(/Tito te cuenta/.test(card) && /serie de la semana/i.test(card) && /Fuente:/.test(card), "al abrir tu día: «Tito te cuenta», el dato de la serie de la semana y su fuente");
  const id1 = await p.evaluate(() => STATE.memoria.dias[todayISO()]);
  ok(!!id1 && await p.evaluate(() => memoriaDias()) === 1, "el dato de hoy queda anotado (cuenta para «Curioso»)");
  await shot(p, "memoria-inicio");

  // 2) Guardar en tu memoria, y ocultar por hoy
  await p.click('#mem-inicio [data-action="mem-guardar"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(id => memoriaGuardada(id), id1) && /Guardado/.test(await p.locator('#mem-inicio [data-action="mem-guardar"]').innerText()), "«Guardar en tu memoria» lo guarda y el botón lo dice");
  ok(await p.evaluate(() => seccionTuya("memoria")), "con un dato guardado, Memoria de elefante aparece sola en tus secciones");
  await p.click('#mem-inicio [data-action="mem-ocultar"]'); await p.waitForTimeout(250);
  ok(await p.locator("#mem-inicio").count() === 0, "✕ lo oculta por hoy");

  // 3) La sección: el dato del día en grande, la serie y tu memoria
  await p.goto(URL + "#memoria"); await p.waitForTimeout(500);
  const sec = await p.locator("#view").innerText();
  ok(/Serie de la semana/.test(sec) && /Guardados \(1\)/.test(sec) && await p.locator("#view .mem-ficha.is-grande").count() === 1, "la sección: el dato de hoy en grande, la serie de la semana y «Guardados (1)»");
  ok(await p.locator("#view .mem-lista .mem-fila").count() === 1, "tu memoria lista el dato guardado");
  await p.click('[data-action="mem-ver"][data-v="todo"]'); await p.waitForTimeout(200);
  ok(/Todo lo visto \(1\)/.test(await p.locator("#view").innerText()), "«Todo lo visto» muestra lo que tu elefante te contó");
  await p.click('#view .mem-temas > summary'); await p.waitForTimeout(150);
  await p.locator('[data-action="mem-tema"][data-v="comida"]').uncheck(); await p.waitForTimeout(150);
  ok(await p.evaluate(() => STATE.memoria.off.includes("comida")), "apagar un tema lo saca de los próximos datos");
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, "la sección cabe en el celular");
  await shot(p, "memoria-seccion", { fullPage: true });

  // 4) «Pruébalo hoy»: un dato del agua trae su botón
  await p.evaluate(() => { const hoy = todayISO(); STATE.memoria.dias[hoy] = "cu01"; STATE.memoria.oculto = ""; saveState(); go("inicio"); });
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

  // 6) El martes, un «¿Verdadero o falso?»
  const c2 = await nuevoContexto(b, { fecha: "2026-12-08T09:00:00", w: 390, h: 844 });
  const q = await c2.newPage(); q.on("pageerror", e => errs.push(e.message));
  await registrar(q, "memoria-vf@test.cl");
  await q.evaluate(() => { STATE.ritual.dias[todayISO()] = { hecho: true, mision: "Algo", abiertoTs: Date.now(), ts: 1 }; saveState(); go("inicio"); });
  await q.waitForSelector("#mem-inicio", { timeout: 5000 }).catch(() => {});
  ok(/¿Verdadero o falso\?/.test(await q.locator("#mem-inicio").innerText()) && await q.locator('#mem-inicio [data-action="mem-vf"]').count() === 2, "el martes: «¿Verdadero o falso?» con dos botones");
  await q.click('#mem-inicio [data-action="mem-vf"][data-v="1"]'); await q.waitForTimeout(250);
  const res = await q.locator("#mem-inicio .mem-res").innerText().catch(() => "");
  ok(/Es (verdadero|falso)\./.test(res), "al responder, tu elefante te cuenta la verdad: " + res.slice(0, 60));
  await shot(q, "memoria-vf");
  await c2.close();
};
