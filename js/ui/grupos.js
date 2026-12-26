/* grupos.js — los cinco grupos de Ajustes.

   Por que existe: Ajustes era una lista plana de dieciseis bloques, todos con
   el mismo peso visual y en un orden que mezclaba lo de todos los dias
   (donde entrenas, tu peso) con lo que se toca una vez en la vida (creditos,
   color). Para encontrar algo habia que leerlo entero de arriba a abajo.

   Que hace: deja cinco grupos cerrados, ordenados por cuanto se usan, y
   escribe al lado de cada titulo el valor que tiene hoy. Asi la pantalla
   entera cabe de una vez y se ve el estado de todo sin abrir nada: quien
   venia a cambiar el nivel lo lee ahi mismo y toca una sola vez.

   Se abre uno a la vez, como un acordeon. Eso no es por capricho: con varios
   abiertos vuelve a aparecer el muro de texto que se queria sacar. El ultimo
   abierto se recuerda, porque quien vuelve a Ajustes suele volver al mismo
   sitio. */
import { LSget, LSset } from '../nucleo/almacen.js';
import { ONB, LUGAR, NIVEL } from '../nucleo/persona.js';
import { THEMES, THID } from './tema.js';
import { VERSION } from '../version.js';
import { recorta } from './notas.js';

var NIVNOM = { 1: 'Fácil', 2: 'Medio', 3: 'Hardcore' };
var OBJNOM = { masa: 'Ganar músculo', peso: 'Bajar de peso', tono: 'Tonificar', fuerza: 'Ser más fuerte' };
var SEXNOM = { h: 'Hombre', m: 'Mujer', x: 'No binario' };

/* Junta lo que haya y descarta lo vacio, para no dejar separadores sueltos
   cuando todavia falta completar algo. */
function junta(partes) {
  return partes.filter(function (x) { return x; }).join(' · ');
}

function resumenes() {
  var r = {};

  r.entreno = junta([
    LUGAR === 'casa' ? 'En casa' : 'Con equipo',
    NIVNOM[NIVEL] || '',
    ONB.obj ? OBJNOM[ONB.obj] : ''
  ]);

  r.datos = junta([
    SEXNOM[ONB.sexo] || '',
    ONB.edad ? ONB.edad + ' años' : '',
    ONB.peso ? ONB.peso + ' kg' : ''
  ]) || 'Sin completar';

  var correo = '';
  try { correo = (window.NUBE && window.NUBE.hay() && window.NUBE.correo()) || ''; } catch (e) {}
  r.cuenta = correo || 'Sin cuenta';

  var t = THEMES[LSget('g.theme') || THID];
  r.aspecto = junta([t ? t[0] : '', LSget('g.name') || '']);

  r.app = VERSION || '';
  return r;
}

export function pintaResumenes() {
  var r = resumenes(), k;
  for (k in r) {
    if (!Object.prototype.hasOwnProperty.call(r, k)) continue;
    var el = document.getElementById('grS-' + k);
    if (el) el.textContent = r[k];
  }
}

function abre(sec, si) {
  var h = sec.querySelector('.grH'), b = sec.querySelector('.grB');
  if (!h || !b) return;
  h.setAttribute('aria-expanded', si ? 'true' : 'false');
  b.hidden = !si;
  sec.classList.toggle('on', !!si);
  /* El recorte de las notas largas se mide en pantalla, y dentro de un grupo
     cerrado todo mide cero. Hay que volver a medir al abrirlo, si no las
     notas salen enteras y el grupo vuelve a ser el muro de texto de antes. */
  if (si) try { recorta(b); } catch (e) {}
}

export function enganchaGrupos() {
  var hoja = document.getElementById('sheet');
  if (!hoja || enganchaGrupos.hecho) return;
  enganchaGrupos.hecho = true;
  var secs = [].slice.call(hoja.querySelectorAll('.gr'));
  if (!secs.length) return;

  hoja.addEventListener('click', function (ev) {
    var h = ev.target.closest && ev.target.closest('.grH');
    if (!h || !hoja.contains(h)) return;
    var sec = h.parentNode, abierto = h.getAttribute('aria-expanded') === 'true';
    secs.forEach(function (s) { abre(s, false); });
    abre(sec, !abierto);
    try { LSset('g.ajGrupo', abierto ? '' : (sec.dataset.gr || '')); } catch (e) {}
    /* al abrir uno largo conviene verlo entero, no su primera linea */
    if (!abierto) setTimeout(function () {
      try { h.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {}
    }, 90);
  });

  /* el que quedo abierto la vez pasada */
  var ult = '';
  try { ult = LSget('g.ajGrupo') || ''; } catch (e) {}
  if (ult) secs.forEach(function (s) { if (s.dataset.gr === ult) abre(s, true); });

  pintaResumenes();
}
