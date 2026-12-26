/* Prueba del viaje de ida y vuelta de los ajustes.
   Reproduce lo que le paso a Joel: elige un tema y otras cosas, borra el
   navegador entero como quien limpia la cache, y vuelve a entrar con la misma
   cuenta. Lo elegido tiene que volver.
   No toca el servidor de verdad: pone un doble de la nube que se queda con lo
   que se sube y lo devuelve al bajar, que es justo el camino que fallaba.
   Uso:  node pruebas/ajustes.mjs */
import { BASE, levantaServidor, abre, entraSinCuenta, vaA, informe, espera, esperaA } from './comun.mjs';

/* El doble guarda las filas en una variable de la pagina, no en el disco. */
const DOBLE = () => {
  window.__nube = { perfiles: [], otras: {} };
  window.NUBE = {
    hay: () => true,
    uid: () => '00000000-0000-4000-8000-000000000001',
    leer: (tabla) => Promise.resolve(tabla === 'perfiles' ? window.__nube.perfiles : (window.__nube.otras[tabla] || [])),
    subir: (tabla, filas) => {
      if (tabla === 'perfiles') window.__nube.perfiles = JSON.parse(JSON.stringify(filas));
      else window.__nube.otras[tabla] = (window.__nube.otras[tabla] || []).concat(JSON.parse(JSON.stringify(filas)));
      return Promise.resolve(true);
    },
    borrarDonde: () => Promise.resolve(true),
    vaciar: () => Promise.resolve(true),
    salir: () => Promise.resolve(true)
  };
};

const srv = levantaServidor();
await espera(1600);
const { nav, pg, errores } = await abre();
/* Ajustes ahora son cinco grupos cerrados. Esta prueba mide el comportamiento
   de los ajustes, no el del acordeon, asi que los abre todos antes de medir.
   Primero toca cada cabecera una por una, porque al abrir es cuando se vuelve
   a medir el recorte de las notas largas, y recien despues los deja todos
   abiertos a la vez para poder ver cualquiera. */
async function abreGrupos(pg) {
  const n = await pg.evaluate(() => document.querySelectorAll('#sheet .gr').length);
  for (let i = 0; i < n; i++) {
    await pg.evaluate((k) => {
      const h = document.querySelectorAll('#sheet .gr')[k].querySelector('.grH');
      if (h.getAttribute('aria-expanded') !== 'true') h.click();
    }, i);
    await espera(140);
  }
  await pg.evaluate(() => document.querySelectorAll('#sheet .gr').forEach((g) => {
    g.classList.add('on');
    g.querySelector('.grB').hidden = false;
    g.querySelector('.grH').setAttribute('aria-expanded', 'true');
  }));
  await espera(160);
}

const r = informe('Ajustes');
try {
  await entraSinCuenta(pg);

  /* 1. la persona elige sus cosas */
  await pg.evaluate(() => {
    const b = [...document.querySelectorAll('.cog, #cog, [aria-label*="juste"]')][0];
    if (b) b.click();
  });
  await espera(900);
  const elegido = await pg.evaluate(() => {
    const t = [...document.querySelectorAll('#sheet [data-t]')];
    const azul = t.find(x => /titanio|cielo|noche/i.test(x.dataset.t)) || t[1];
    if (azul) azul.click();
    return azul ? azul.dataset.t : null;
  });
  await espera(700);
  await pg.evaluate(() => { const x = document.getElementById('sheet'); if (x) x.classList.remove('on'); });
  r.revisa('se pudo elegir un tema', !!elegido, `(${elegido})`);

  /* unos cuantos ajustes mas, directo sobre el almacen */
  await pg.evaluate(() => {
    const kk = Object.keys(localStorage).find(x => /^p\..*\.g\./.test(x));
    const pre = kk.slice(0, kk.indexOf('.g.') + 1);
    localStorage.setItem('gp.g.name', 'Mi gimnasio');
    localStorage.setItem(pre + 'g.char', 'shannon');
    localStorage.setItem(pre + 'g.charManual', '1');
    localStorage.setItem(pre + 'g.jaula', '0');
    localStorage.setItem(pre + 'g.calvista', 'cuidado');
    localStorage.setItem(pre + 'g.lw.se', '60');
  });

  /* 2. se enchufa el doble y se sube */
  await pg.evaluate(DOBLE);
  await pg.evaluate(() => ESPEJO.sube(true));
  await esperaA(pg, () => (window.__nube.perfiles[0] || {}).ajustes != null, 9000);
  const subido = await pg.evaluate(() => window.__nube.perfiles[0] || {});
  r.revisa('el tema viaja a la cuenta', !!subido.tema, `(${subido.tema})`);
  const aj = subido.ajustes || {};
  for (const k of ['g.theme', 'g.name', 'g.char', 'g.jaula', 'g.calvista', 'g.lw.se']) {
    r.revisa(`sube el ajuste ${k}`, aj[k] != null, aj[k] != null ? `(${aj[k]})` : '(falta)');
  }

  /* 3. navegador limpio, misma cuenta */
  const guardado = await pg.evaluate(() => JSON.stringify(window.__nube.perfiles));
  await pg.evaluate(() => localStorage.clear());
  await pg.reload();
  await espera(3000);
  await pg.evaluate(g => {
    window.__nube = { perfiles: JSON.parse(g), otras: {} };
    window.NUBE = {
      hay: () => true,
      uid: () => '00000000-0000-4000-8000-000000000001',
      leer: (tabla) => Promise.resolve(tabla === 'perfiles' ? window.__nube.perfiles : []),
      subir: () => Promise.resolve(true),
      borrarDonde: () => Promise.resolve(true),
      vaciar: () => Promise.resolve(true),
      salir: () => Promise.resolve(true)
    };
  }, guardado);
  const nuevos = await pg.evaluate(() => ESPEJO.entrada());
  r.revisa('al entrar baja algo', Number(nuevos) > 0, `(${nuevos} cambios)`);

  const vuelta = await pg.evaluate(() => {
    const kk = Object.keys(localStorage).find(x => /^p\..*\.g\./.test(x));
    const pre = kk ? kk.slice(0, kk.indexOf('.g.') + 1) : 'p.Joel.';
    const g = k => localStorage.getItem('gp.' + k) ?? localStorage.getItem(pre + k);
    return { tema: g('g.theme'), nombre: g('g.name'), char: g('g.char'),
             jaula: g('g.jaula'), calvista: g('g.calvista'), lw: g('g.lw.se') };
  });
  r.revisa('vuelve el tema elegido', vuelta.tema === elegido, `(${vuelta.tema})`);
  r.revisa('vuelve el nombre de la app', vuelta.nombre === 'Mi gimnasio', `(${vuelta.nombre})`);
  r.revisa('vuelve el personaje', vuelta.char === 'shannon', `(${vuelta.char})`);
  r.revisa('vuelve el modo casa', vuelta.jaula === '0', `(${vuelta.jaula})`);
  r.revisa('vuelve la vista del calendario', vuelta.calvista === 'cuidado', `(${vuelta.calvista})`);
  r.revisa('vuelve el ultimo peso usado', vuelta.lw === '60', `(${vuelta.lw})`);
  /* Estos dos botones estuvieron rotos y de forma muda: le asignaban a una
     variable que venia de un import, lo que tira "Assignment to constant
     variable". El de la jaula reventaba a la vista y no cambiaba nada; el de
     la guia caia dentro de un try y no dejaba ni rastro. */
  await pg.evaluate(() => { const b = document.getElementById('cogB'); if (b) b.click(); });
  await espera(800);

  /* Ajustes era una lista plana de dieciseis bloques y habia que leerla
     entera para encontrar algo. Lo que se mide aqui no es que existan los
     grupos, es lo que los hace servir: que al abrir quepan todos juntos en
     una pantalla y que cada titulo diga el valor que tiene hoy, para no
     tener que abrirlos uno por uno a ver que hay dentro. */
  const gr = await pg.evaluate(() => ({
    cuantos: document.querySelectorAll('#sheet .gr').length,
    abiertos: document.querySelectorAll('#sheet .gr.on').length,
    alto: Math.round(document.querySelector('#sheet .in').scrollHeight),
    pantalla: window.innerHeight,
    resumenes: [...document.querySelectorAll('#sheet .grS')].map((e) => e.textContent.trim())
  }));
  r.revisa('ajustes esta repartido en grupos', gr.cuantos === 5, gr.cuantos + ' grupos');
  r.revisa('al abrir no hay ninguno desplegado', gr.abiertos === 0, gr.abiertos + ' abiertos');
  r.revisa('cerrados caben en una pantalla de telefono', gr.alto <= gr.pantalla,
    gr.alto + 'px en ' + gr.pantalla + 'px');
  r.revisa('cada titulo dice el valor que tiene hoy',
    gr.resumenes.filter((t) => t).length === 5, gr.resumenes.join(' / '));

  /* Un acordeon: con varios abiertos vuelve el muro de texto que se queria
     sacar. Y el ultimo abierto se recuerda, porque quien vuelve a Ajustes
     suele volver al mismo sitio. */
  const uno = await pg.evaluate(async () => {
    const hs = [...document.querySelectorAll('#sheet .grH')];
    hs[0].click(); await new Promise((res) => setTimeout(res, 160));
    hs[2].click(); await new Promise((res) => setTimeout(res, 160));
    return {
      abiertos: document.querySelectorAll('#sheet .gr.on').length,
      cual: document.querySelector('#sheet .gr.on').dataset.gr,
      guardado: Object.keys(localStorage).some((k) => k.endsWith('g.ajGrupo'))
    };
  });
  r.revisa('abrir uno cierra el anterior', uno.abiertos === 1, uno.abiertos + ' abiertos');
  r.revisa('recuerda cual quedo abierto', uno.guardado, uno.cual);

  await abreGrupos(pg);
  const jaula = await pg.evaluate(() => {
    const bs = [...document.querySelectorAll('[data-rk]')].filter(b => b.offsetParent !== null);
    if (!bs.length) return { ok: false, por: 'no encontre los botones' };
    const antes = bs.map(b => b.getAttribute('aria-pressed')).join(',');
    const otro = bs.find(b => b.getAttribute('aria-pressed') !== 'true') || bs[0];
    otro.click();
    const despues = bs.map(b => b.getAttribute('aria-pressed')).join(',');
    const clave = Object.keys(localStorage).find(k => k.endsWith('g.jaula'));
    return { ok: antes !== despues, antes, despues, guardado: clave ? localStorage.getItem(clave) : null };
  });
  r.revisa('con jaula / solo mancuernas cambia al tocarlo', jaula.ok,
    `${jaula.antes} -> ${jaula.despues}`);
  r.revisa('y queda guardado', jaula.guardado === '0' || jaula.guardado === '1',
    `(${jaula.guardado})`);

  const guia = await pg.evaluate(() => {
    const bs = [...document.querySelectorAll('[data-o]')].filter(b => b.offsetParent !== null);
    if (!bs.length) return { salto: true };
    const otro = bs.find(b => b.getAttribute('aria-pressed') !== 'true') || bs[0];
    const quiero = otro.dataset.o;
    otro.click();
    const clave = Object.keys(localStorage).find(k => k.endsWith('g.guia'));
    return { quiero, guardado: clave ? localStorage.getItem(clave) : null };
  });
  if (!guia.salto) {
    r.revisa('elegir guia de comida queda guardado', guia.guardado === guia.quiero,
      `pedi ${guia.quiero}, quedo ${guia.guardado}`);
  }

  /* Al terminar los primeros pasos, entrada.js llama a __onbListo y la app
     tiene que refrescarse sola. Estuvo roto: asignaba a ONB, que viene de un
     import, y reventaba callado. Se notaba en que tu meta de proteina seguia
     mostrando la vieja hasta recargar. */
  await pg.evaluate(() => { const b = document.querySelector('[data-t="comida"]'); if (b) b.click(); });
  await espera(900);
  const metaAntes = await pg.evaluate(() => (document.getElementById('tSub') || {}).textContent || '');
  const metaDespues = await pg.evaluate(() => {
    const k = Object.keys(localStorage).find(x => x.endsWith('g.onb')) || 'g.onb';
    localStorage.setItem(k, JSON.stringify({ peso: 95, sexo: 'h', edad: 30 }));
    try { window.__onbListo(); } catch (e) { return 'REVIENTA: ' + e.message; }
    return (document.getElementById('tSub') || {}).textContent || '';
  });
  r.revisa('al terminar los primeros pasos la meta se actualiza sola',
    metaAntes !== metaDespues && /180/.test(metaDespues),
    `${metaAntes} -> ${metaDespues}`);

  /* Chrome sacaba su propio cartel pidiendo instalar, encima de la app y
     apenas entrabas. Ese cartel esta apagado (entrada.js) y la oferta vive
     aqui, en Ajustes. Se prueba con un evento de mentira porque el de verdad
     solo lo manda el navegador cuando le parece. */
  await pg.evaluate(() => { const b = document.getElementById('cogB'); if (b) b.click(); });
  await espera(800);
  await abreGrupos(pg);
  const antesDelAviso = await pg.evaluate(() => {
    const l = document.getElementById('insLab'), b = document.getElementById('insB');
    return !!(l && l.hidden && b && b.hidden);
  });
  r.revisa('no ofrece instalar si el navegador no dijo que se puede', antesDelAviso);

  const ofrece = await pg.evaluate(() => {
    const ev = new Event('beforeinstallprompt');
    ev.prompt = () => {};
    ev.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(ev);
    const l = document.getElementById('insLab'), b = document.getElementById('insB');
    return { lab: !!(l && !l.hidden), bot: !!(b && !b.hidden) };
  });
  r.revisa('ofrece instalar cuando el navegador avisa', ofrece.lab && ofrece.bot,
    JSON.stringify(ofrece));

  const trasDecirNo = await pg.evaluate(async () => {
    document.getElementById('insB').click();
    await new Promise((x) => setTimeout(x, 400));
    const b = document.getElementById('insB'), n = document.getElementById('insN');
    return { oculto: !!(b && b.hidden), nota: (n && n.textContent) || '' };
  });
  /* el evento del navegador sirve una sola vez: si queda el boton, la segunda
     vez no hace nada y parece que la app se colgo */
  r.revisa('si dices que no, el boton no se queda sin servir',
    trasDecirNo.oculto && /men\u00fa|menu/i.test(trasDecirNo.nota),
    trasDecirNo.nota.slice(0, 50));

  /* El ciclo completo: ofrecer, quedar marcada en verde al instalar, y volver
     a ofrecer si la desinstalan. Lo ultimo se sabe porque el navegador NO
     manda beforeinstallprompt mientras la app esta instalada: que vuelva a
     llegar significa que ya no lo esta. */
  const trasInstalar = await pg.evaluate(async () => {
    const ev = new Event('beforeinstallprompt');
    ev.prompt = () => {};
    ev.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(ev);
    document.getElementById('insB').click();
    await new Promise((x) => setTimeout(x, 500));
    const b = document.getElementById('insB');
    return { verde: b.classList.contains('ok'), apagado: b.disabled, texto: b.textContent.trim() };
  });
  r.revisa('al instalarla el boton queda marcado en verde',
    trasInstalar.verde && trasInstalar.apagado && /nstalada/.test(trasInstalar.texto),
    trasInstalar.texto);

  const trasDesinstalar = await pg.evaluate(async () => {
    const ev = new Event('beforeinstallprompt');
    ev.prompt = () => {};
    ev.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(ev);
    await new Promise((x) => setTimeout(x, 300));
    const b = document.getElementById('insB');
    return { verde: b.classList.contains('ok'), texto: b.textContent.trim() };
  });
  r.revisa('si la desinstalan vuelve a ofrecerla',
    !trasDesinstalar.verde && /^Instalar/.test(trasDesinstalar.texto), trasDesinstalar.texto);


  /* Las explicaciones largas se guardan detras de un "ver mas". Dos lineas
     alcanzan para lo importante, que siempre va primero, y asi la pantalla de
     ajustes no es un muro de texto donde no encuentras los botones. Lo que
     cabe en dos lineas no se toca y no le sale ningun boton. */
  await espera(800);
  const notas = await pg.evaluate(() => {
    const l = [...document.querySelectorAll('#sheet p.n')].filter((n) => n.textContent.trim());
    return {
      total: l.length,
      cortas: l.filter((n) => n.classList.contains('corta')).length,
      /* ninguna recortada puede tener menos texto del que cabe */
      malRecortada: l.filter((n) => {
        if (!n.classList.contains('corta')) return false;
        const alto = parseFloat(getComputedStyle(n).lineHeight) || 18;
        return n.scrollHeight <= alto * 2 + 3;
      }).length,
      botones: [...document.querySelectorAll('#sheet button.mas')].filter((b) => !b.hidden).length
    };
  });
  r.revisa('las notas largas se recortan a dos lineas',
    notas.cortas > 0 && notas.cortas < notas.total && notas.botones === notas.cortas,
    `${notas.cortas} de ${notas.total} recortadas, ${notas.botones} botones`);
  r.revisa('no se recorta lo que si cabe', notas.malRecortada === 0, String(notas.malRecortada));

  const abre = await pg.evaluate(() => {
    const b = [...document.querySelectorAll('#sheet button.mas')].find((x) => !x.hidden);
    const n = b.previousElementSibling;
    const antes = n.getBoundingClientRect().height;
    b.click();
    return { creció: n.getBoundingClientRect().height > antes, texto: b.textContent.trim() };
  });
  r.revisa('el boton abre la nota entera', abre.creció && /menos/i.test(abre.texto), abre.texto);

  /* La burbuja es un ajuste de encender y apagar: un boton chico con un punto
     basta. Antes eran dos botones grandes que competian con los ajustes que
     si importan. Y estaba dentro de pintaCuenta, que se llama varias veces,
     asi que se enganchaba un oyente por llamada y los toques se anulaban. */
  const bur1 = await pg.evaluate(() => {
    const b = document.getElementById('burB');
    const r2 = b.getBoundingClientRect();
    return { on: b.classList.contains('on'), ancho: r2.width, alto: r2.height,
             fab: (document.getElementById('fabAmi') || {}).hidden };
  });
  const bur2 = await pg.evaluate(() => {
    document.getElementById('burB').click();
    const b = document.getElementById('burB');
    return { on: b.classList.contains('on'), texto: b.textContent.trim(),
             fab: (document.getElementById('fabAmi') || {}).hidden };
  });
  r.revisa('el control de la burbuja es chico', bur1.ancho < 200 && bur1.alto <= 44,
    `${Math.round(bur1.ancho)}x${Math.round(bur1.alto)}`);
  r.revisa('la burbuja se apaga y se enciende de verdad',
    bur2.on !== bur1.on && bur2.fab !== bur1.fab, `${bur1.on} -> ${bur2.on}`);
  r.revisa('el boton dice lo que va a hacer', /Mostrar|Ocultar/.test(bur2.texto), bur2.texto);

  /* ---- el interruptor de "mis amigos ven mi racha" ----
     La base tenia la columna 'publico' desde el principio y la app no la
     tocaba nunca: todo el mundo quedaba visible sin haberlo elegido. */
  const sinCuenta = await pg.evaluate(() => {
    const b = document.getElementById('racB');
    return { existe: !!b, oculto: b ? b.hidden : null,
             hay: window.NUBE ? window.NUBE.hay() : null,
             user: localStorage.getItem('p.' + (localStorage.getItem('gp.actual')||'Joel') + '.g.user') };
  });
  r.revisa('el ajuste de la racha aparece si y solo si hay cuenta',
    sinCuenta.existe && sinCuenta.oculto === !sinCuenta.hay, JSON.stringify(sinCuenta));

  const conCuenta = await pg.evaluate(async () => {
    const llamadas = [];
    window.NUBE.hay = () => true;
    window.NUBE.rpc = (n, a) => { llamadas.push([n, a]); return Promise.resolve(true); };
    const M = await import('./js/pantallas/ajustes.js');
    if (M.pintaCuenta) M.pintaCuenta();
    await new Promise(ok => setTimeout(ok, 200));
    const b = document.getElementById('racB');
    const antes = { oculto: b.hidden, on: b.classList.contains('on'), texto: b.textContent.trim() };
    b.click();
    await new Promise(ok => setTimeout(ok, 250));
    const perfil = localStorage.getItem('gp.actual') || 'Joel';
    return { antes, despues: { on: b.classList.contains('on'), texto: b.textContent.trim() },
             guardado: localStorage.getItem('p.' + perfil + '.g.racpub'), llamadas };
  });
  r.revisa('con cuenta aparece el ajuste de la racha', conCuenta.antes.oculto === false);
  r.revisa('por defecto la racha se ve', conCuenta.antes.on === true, conCuenta.antes.texto);
  r.revisa('tocarlo la oculta', conCuenta.despues.on === false, conCuenta.despues.texto);
  r.revisa('y lo guarda en este telefono', conCuenta.guardado === '0', String(conCuenta.guardado));
  r.revisa('y se lo dice a la base',
    conCuenta.llamadas.some(([n, a]) => n === 'ver_mi_racha' && a && a.permitir === false),
    JSON.stringify(conCuenta.llamadas));

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} finally {
  await nav.close();
  if (srv) srv.kill();
}
process.exit(r.cierra() ? 0 : 1);
