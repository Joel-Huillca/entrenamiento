/* ejercicios.js — todo lo que la app sabe sobre ejercicios.

   Dato puro: ni DOM, ni three.js, ni logica. Vive en la capa de mas abajo
   junto con nucleo/, asi que no importa nada de la app; solo los nombres de
   los musculos, que son dato tambien.

   Cuatro tablas, y conviene saber en que se diferencian:
   - EST  los implementos del gimnasio, con su icono.
   - EJ   el catalogo de gimnasio: que musculos trabaja cada ejercicio.
   - EX   el programa de la semana. Cada uno trae ademas las dos posturas
          (a y b) con los angulos de cada articulacion, que es lo que mueve
          al modelo 3D.
   - CASA los de casa, por nivel y por lugar, con sus posturas tambien.

   Los angulos de a y b no son decorativos: salen de los rangos clinicos de
   cada articulacion y por eso no se tocan a ojo. */

import { ABS, ADU, ANC, ANTE, BIC, BRAQ, BRQR, CUAD, DANT, DLAT, DORSAL, DPOS, ELEV, ERE, GEM, GMAX, GMED, INFRA, ISQ, OBL, PECC, PECM, PECS, PSOAS, QL, ROMB, SERR, SOL, SUPRA, TMAY, TMEN, TRANS, TRAPI, TRAPM, TRAPS, TRI, TRIL, J } from './musculos.js';

/* ---- implementos ---- */
var EST={
 pa  :{n:"Polea alta",    ic:"↓"},
 pb  :{n:"Polea baja",    ic:"↑"},
 dom :{n:"Barra dominadas",ic:"⧉"},
 bar :{n:"Barra y ganchos",ic:"—"},
 mn  :{n:"Mancuernas",    ic:"⚫"},
 pal :{n:"Brazos palanca",ic:"↗"},
 piso:{n:"Piso",          ic:"▬"},
 liga:{n:"Ligas",         ic:"〜"}
};

/* ---- catalogo de gimnasio: ejercicio -> musculos ----
   Los nombres de musculo vienen de musculos.js y son exactos a las mallas
   del atlas; p son los principales y s los que ayudan. */
var EJ=[
// ---- POLEA ALTA ----
{id:"ja",n:"Jalón al pecho, agarre amplio",e:"pa",niv:1,p:J(DORSAL,TMAY),s:J(ROMB,TRAPM,BIC,BRAQ,DPOS),t:"Codos hacia abajo y atrás, pecho al frente."},
{id:"jal_neu",n:"Jalón agarre neutro",e:"pa",niv:1,p:J(DORSAL,TMAY),s:J(BRAQ,BIC,ROMB,TRAPM),t:"Agarre estrecho, tira hasta el pecho alto."},
{id:"jal_tras",n:"Jalón tras nuca",e:"pa",niv:3,p:J(DORSAL,TRAPM),s:J(ROMB,DPOS,TMAY),t:"Solo si tienes hombro sano y movilidad."},
{id:"pull_rec",n:"Pullover en polea, brazo recto",e:"pa",niv:2,p:J(DORSAL),s:J(TRIL,TMAY,PECS,SERR),t:"Brazos casi rectos, solo gira el hombro."},
{id:"et",n:"Extensión de tríceps en polea",e:"pa",niv:1,p:J(TRI),s:J(ANC,ANTE),t:"Codos pegados al cuerpo, solo abre el antebrazo."},
{id:"fp",n:"Face pull",e:"pa",niv:1,p:J(DPOS,ROMB),s:J(TRAPM,INFRA,TMEN),t:"Tira a la cara, codos altos. Salva el hombro."},
// ---- POLEA BAJA ----
{id:"rp",n:"Remo sentado en polea",e:"pb",niv:1,p:J(DORSAL,ROMB),s:J(TRAPM,TRAPI,BIC,BRAQ,DPOS),t:"Espalda recta, junta los omóplatos."},
{id:"curl_pb",n:"Curl de bíceps en polea",e:"pb",niv:1,p:J(BIC),s:J(BRAQ,BRQR,ANTE),t:"Tensión constante, codos quietos."},
{id:"ment_pb",n:"Remo al mentón en polea",e:"pb",niv:2,p:J(DLAT,TRAPS),s:J(DANT,BIC,ELEV),t:"Codos por sobre las muñecas, sube hasta el pecho."},
{id:"front_pb",n:"Elevación frontal en polea",e:"pb",niv:1,p:J(DANT),s:J(DLAT,PECC,SERR),t:"Brazo recto, sube hasta la altura del hombro."},
{id:"enc_pb",n:"Encogimientos en polea",e:"pb",niv:1,p:J(TRAPS),s:J(ELEV,TRAPM),t:"Sube los hombros a las orejas, sin girar."},
{id:"glut_pb",n:"Patada de glúteo en polea",e:"pb",niv:2,p:J(GMAX),s:J(ISQ,ERE),t:"Tobillo en la polea, lleva el talón atrás."},
{id:"apert_pb",n:"Aperturas bajas a altas",e:"pb",niv:2,p:J(PECC,DANT),s:J(SERR,PECM),t:"De la cadera al pecho, brazos semirrectos."},
// ---- BARRA DE DOMINADAS ----
{id:"dom_amp",n:"Dominadas agarre amplio",e:"dom",niv:3,p:J(DORSAL,TMAY),s:J(ROMB,TRAPM,BIC,INFRA),t:"Lleva el pecho a la barra, codos abajo."},
{id:"dom_neu",n:"Dominadas agarre neutro",e:"dom",niv:2,p:J(DORSAL,BRAQ),s:J(BIC,TMAY,ROMB),t:"El agarre más amable para el codo."},
{id:"dom_sup",n:"Dominadas supinas (chin-up)",e:"dom",niv:2,p:J(BIC,DORSAL),s:J(BRAQ,TMAY,ABS),t:"Palmas hacia ti. La variante con más bíceps."},
{id:"er",n:"Elevación de rodillas colgado",e:"dom",niv:2,p:J(ABS,PSOAS),s:J(OBL,TRANS,ANTE),t:"Sube las rodillas al pecho, sin balanceo."},
{id:"colg_act",n:"Colgado activo de escápulas",e:"dom",niv:1,p:J(TRAPI,DORSAL),s:J(ROMB,TRAPM,ANTE),t:"Cuelga y baja los hombros sin doblar el codo."},
// ---- BARRA Y GANCHOS ----
{id:"se",n:"Sentadilla con barra",e:"bar",niv:2,p:J(CUAD,GMAX),s:J(ADU,ERE,ISQ,SOL),t:"Barra en el trapecio, baja hasta el paralelo."},
{id:"sent_fron",n:"Sentadilla frontal",e:"bar",niv:3,p:J(CUAD),s:J(GMAX,ABS,ERE,TRAPS),t:"Barra al frente. Más cuádriceps, más core."},
{id:"pm",n:"Press militar de pie",e:"bar",niv:2,p:J(DANT,DLAT),s:J(TRI,SERR,TRAPS,ABS),t:"Glúteo y abdomen apretados, no arquees."},
{id:"rb",n:"Remo con barra",e:"bar",niv:2,p:J(DORSAL,ROMB),s:J(TRAPM,DPOS,BIC,ERE),t:"Tronco inclinado, tira al ombligo."},
{id:"rm",n:"Peso muerto rumano",e:"bar",niv:2,p:J(ISQ,GMAX),s:J(ERE,QL,DORSAL,ANTE),t:"Cadera atrás, barra pegada a la pierna."},
{id:"en",n:"Encogimientos con barra",e:"bar",niv:1,p:J(TRAPS),s:J(ELEV,TRAPM,ANTE),t:"Solo suben los hombros. Nada de girar."},
{id:"cu",n:"Curl con barra",e:"bar",niv:1,p:J(BIC),s:J(BRAQ,BRQR,ANTE),t:"Codos fijos al costado."},
{id:"rack_pull",n:"Rack pull desde pines",e:"bar",niv:3,p:J(ERE,TRAPS),s:J(DORSAL,GMAX,ISQ,ANTE),t:"Barra a la altura de la rodilla. Espalda neutra."},
{id:"za",n:"Zancadas con mancuernas",e:"mn",niv:2,p:J(CUAD,GMAX),s:J(ISQ,ADU,GMED,SOL),t:"Paso largo, rodilla de atrás al suelo."},
// ---- MANCUERNAS ----
{id:"pp",n:"Press de piso con mancuernas",e:"mn",niv:1,p:J(PECS,TRI),s:J(DANT,SERR),t:"Codos a 45°, frena cuando el brazo toca el piso."},
{id:"el",n:"Elevaciones laterales",e:"mn",niv:1,p:J(DLAT),s:J(DANT,TRAPS,SUPRA),t:"Sube hasta el hombro, codo apenas doblado."},
{id:"pa",n:"Pájaros (elevación posterior)",e:"mn",niv:2,p:J(DPOS),s:J(ROMB,TRAPM,INFRA,TMEN),t:"Tronco inclinado, abre hacia afuera, no hacia arriba."},
{id:"curl_mart",n:"Curl martillo",e:"mn",niv:1,p:J(BRQR,BRAQ),s:J(BIC,ANTE),t:"Palmas enfrentadas todo el recorrido."},
{id:"tri_sent",n:"Extensión de tríceps sentado",e:"mn",niv:1,p:J(TRI),s:J(ANC,SERR),t:"Codos pegados a la cabeza, solo abre el antebrazo."},
{id:"remo_1m",n:"Remo a una mano",e:"mn",niv:1,p:J(DORSAL,ROMB),s:J(TRAPM,DPOS,BIC,OBL),t:"Tira al bolsillo, no al pecho."},
{id:"ph",n:"Press de hombros con mancuernas",e:"mn",niv:1,p:J(DANT,DLAT),s:J(TRI,SERR,TRAPS),t:"Sube recto sobre la cabeza, sin arquear la espalda."},
{id:"arnold",n:"Press Arnold",e:"mn",niv:2,p:J(DANT,DLAT),s:J(DPOS,TRI,SERR),t:"Gira las palmas mientras subes."},
{id:"sent_cop",n:"Sentadilla goblet",e:"mn",niv:1,p:J(CUAD,GMAX),s:J(ADU,ABS,ERE),t:"Mancuerna al pecho. La mejor para aprender a sentarte."},
// ---- BRAZOS DE PALANCA ----
{id:"press_pal",n:"Press en brazo de palanca",e:"pal",niv:2,p:J(DANT,PECC),s:J(TRI,SERR,ABS),t:"Empuja arriba y al frente, en diagonal."},
{id:"remo_pal",n:"Remo en brazo de palanca",e:"pal",niv:2,p:J(DORSAL,ROMB),s:J(TRAPM,BIC,DPOS,ERE),t:"Tira el codo hacia atrás y abajo."},
// ---- PISO ----
{id:"pl",n:"Plancha",e:"piso",niv:1,p:J(TRANS,ABS),s:J(OBL,SERR,GMAX,QL),t:"Costillas abajo, glúteo apretado. Línea recta."},
{id:"plan_lat",n:"Plancha lateral",e:"piso",niv:2,p:J(OBL,QL),s:J(TRANS,GMED,SERR),t:"Cadera arriba, no la dejes caer."},
{id:"puente",n:"Puente de glúteo",e:"piso",niv:1,p:J(GMAX),s:J(ISQ,ERE,TRANS),t:"Empuja con el talón, aprieta arriba."},
// ---- LIGAS ----
{id:"rot_liga",n:"Rotación externa con liga",e:"liga",niv:1,p:J(INFRA,TMEN),s:J(DPOS,ROMB),t:"Codo pegado al costado. Protege el hombro."},
{id:"abd_liga",n:"Abducción de cadera con liga",e:"liga",niv:1,p:J(GMED),s:J(GMAX,QL),t:"Liga sobre la rodilla, abre sin mover el tronco."}
];

/* De cada musculo, en que ejercicios sale. Se arma una vez al cargar. */
var PORMUS=(()=>{const m={};EJ.forEach(e=>{e.p.forEach(x=>{(m[x]=m[x]||[]).push(e.id)})});return m})();

/* ---- el programa de la semana ----
   d dice que dias toca, m los musculos, a y b las dos posturas. */
var EX=[
{id:"pm",d:["lun"],n:"Press militar de pie",pl:"s",im:"bar",m:["hombro","triceps","trapecio"],
 cue:"La barra sube <b>pegada a la cara</b> y termina sobre la cabeza, no adelante. Aprieta los glúteos para no arquear la espalda.",
 err:"Empujar la barra hacia adelante y terminar con los brazos delante de la cara.",
 a:{t:90,ua:250,fa:75,th:267,sh:269},b:{t:90,ua:95,fa:90,th:267,sh:269}},
{id:"pp",d:["lun"],n:"Press de piso con mancuernas",pl:"s",im:"db",root:"lie",m:["pecho","triceps","hombro"],
 cue:"Acostado, codos a <b>45 grados</b> del cuerpo. Baja hasta que el codo roce el piso y empuja al techo.",
 err:"Abrir los codos a 90 grados: le carga todo al hombro en vez del pecho.",
 a:{t:90,ua:203,fa:18,th:271,sh:270},b:{t:90,ua:2,fa:0,th:271,sh:270}},
{id:"el",d:["lun","vie"],n:"Elevaciones laterales",pl:"f",im:"db",m:["hombro"],
 cue:"Sube los brazos <b>hacia los lados</b> hasta la altura del hombro, no más. Baja contando 2 segundos.",
 err:"Usar impulso de cadera. Si te balanceas, pesa demasiado: es el error más común del gimnasio.",
 a:{ua:267,fa:268,th:272,sh:270},b:{ua:365,fa:363,th:272,sh:270}},
{id:"et",d:["lun"],n:"Extensión de tríceps en polea",pl:"s",im:"ct",m:["triceps"],
 cue:"<b>Los codos no se mueven</b>, quedan pegados al costado. Solo baja el antebrazo hasta estirar del todo.",
 err:"Despegar los codos del cuerpo y convertirlo en un empujón de hombro.",
 a:{t:90,ua:263,fa:55,th:267,sh:269},b:{t:90,ua:263,fa:-88,th:267,sh:269}},
{id:"pl",d:["lun"],n:"Plancha",pl:"s",root:"prone",m:["abdomen"],
 cue:"Codos bajo los hombros, cuerpo <b>recto como tabla</b>. Aprieta el abdomen y los glúteos. Aguanta 40 segundos.",
 err:"Subir la cadera para descansar, o dejarla caer y arquear la espalda baja.",
 a:{t:90,ua:2,fa:86,th:272,sh:270},b:{t:90,ua:2,fa:86,th:272,sh:270}},
{id:"ja",d:["mar"],n:"Jalón al pecho",pl:"f",im:"ct",m:["dorsal","biceps"],
 cue:"Piensa en llevar <b>los codos abajo y atrás</b>, no en tirar con las manos. Pecho afuera, barra al pecho alto.",
 err:"Tirar solo con los brazos y echarse muy atrás. La espalda casi no trabaja.",
 a:{ua:62,fa:70,th:272,sh:270},b:{ua:-110,fa:35,th:272,sh:270}},
{id:"rb",d:["mar"],n:"Remo con barra",pl:"s",im:"bar",m:["dorsal","trapecio","biceps"],
 cue:"Tronco inclinado 45 grados, <b>espalda recta</b>. Lleva la barra al ombligo y junta los omóplatos.",
 err:"Curvar la espalda baja. Si no puedes mantenerla recta, el peso es demasiado.",
 a:{t:45,ua:270,fa:270,th:255,sh:280},b:{t:45,ua:235,fa:305,th:255,sh:280}},
{id:"rp",d:["mar"],n:"Remo en polea baja",pl:"s",im:"cl",m:["dorsal","trapecio","biceps"],
 cue:"Sentado, pecho afuera. Tira hasta el abdomen y <b>aguanta un segundo</b> apretando la espalda.",
 err:"Mecer el tronco adelante y atrás para ayudarse con el impulso.",
 a:{t:80,ua:345,fa:350,th:355,sh:265},b:{t:92,ua:250,fa:330,th:355,sh:265}},
{id:"fp",d:["mar"],n:"Face pull",pl:"f",im:"ct",m:["trapecio","hombro"],
 cue:"Tira hacia la <b>cara</b>, con los codos altos y abiertos. Las manos terminan a los lados de la cabeza.",
 err:"Bajar los codos y convertirlo en un remo. Pierde todo el efecto sobre la postura.",
 a:{ua:28,fa:22,th:272,sh:270},b:{ua:12,fa:140,th:272,sh:270}},
{id:"cu",d:["mar","vie"],n:"Curl de bíceps",pl:"s",im:"bar",m:["biceps"],
 cue:"<b>Codos quietos</b> al costado del cuerpo. Solo sube el antebrazo. Baja lento.",
 err:"Impulsar con la cadera y mover los codos hacia adelante.",
 a:{t:90,ua:268,fa:270,th:267,sh:269},b:{t:90,ua:275,fa:420,th:267,sh:269}},
{id:"se",d:["mie"],n:"Sentadilla con barra",pl:"s",im:"barback",m:["cuadriceps","gluteo"],
 cue:"Pines de seguridad puestos. Baja hasta que el <b>muslo quede paralelo</b> al piso, pecho arriba.",
 err:"Levantar los talones o dejar caer el pecho adelante.",
 a:{t:90,ua:245,fa:70,th:266,sh:269},b:{t:68,ua:245,fa:70,th:352,sh:248}},
{id:"rm",d:["mie"],n:"Peso muerto rumano",pl:"s",im:"bar",m:["isquios","gluteo"],
 cue:"Piernas casi rectas. <b>Manda la cadera hacia atrás</b> y deja que la barra baje rozando el muslo.",
 err:"Doblar la espalda en vez de la cadera. Si lo sientes en la espalda baja, lo estás haciendo mal.",
 a:{t:90,ua:270,fa:270,th:267,sh:269},b:{t:38,ua:272,fa:272,th:258,sh:275}},
{id:"za",d:["mie"],n:"Zancadas con mancuernas",pl:"s",im:"db",m:["cuadriceps","gluteo"],
 cue:"Paso largo hacia adelante. La <b>rodilla de atrás baja casi al suelo</b> y el tronco se mantiene vertical.",
 err:"Dar un paso corto: la rodilla de adelante se pasa del pie.",
 a:{t:88,ua:270,fa:270,th:266,sh:269,th2:266,sh2:269},b:{t:85,ua:270,fa:270,th:340,sh:250,th2:215,sh2:280}},
{id:"er",d:["mie"],n:"Elevación de rodillas colgado",pl:"s",root:"hang",root:"hang",m:["abdomen"],
 cue:"Colgado de la barra, sube las rodillas <b>sin columpiarte</b>. Lento al bajar.",
 err:"Tomar envión con todo el cuerpo. Si te meces, hazlo con menos recorrido.",
 a:{t:90,ua:90,fa:90,th:268,sh:269},b:{t:90,ua:90,fa:90,th:350,sh:298}},
{id:"ph",d:["vie"],n:"Press de hombros con mancuernas",pl:"f",im:"db",m:["hombro","triceps"],
 cue:"Desde la altura de la oreja hacia arriba. Las mancuernas <b>se juntan arriba</b> sin chocar.",
 err:"Arquear la espalda baja para ayudarse. Aprieta el abdomen.",
 a:{ua:-110,fa:35,th:272,sh:270},b:{ua:95,fa:88,th:272,sh:270}},
{id:"pa",d:["vie"],n:"Pájaros",pl:"f",im:"db",m:["hombro","trapecio"],
 cue:"Inclinado hacia adelante, <b>abre los brazos como alas</b>. Peso muy liviano, se siente atrás del hombro.",
 err:"Encoger los hombros hacia las orejas en vez de abrir los brazos.",
 a:{ua:272,fa:274,bend:52,th:272,sh:270},b:{ua:368,fa:366,bend:52,th:272,sh:270}},
{id:"en",d:["vie"],n:"Encogimientos",pl:"f",im:"barf",m:["trapecio"],
 cue:"Sube los <b>hombros hacia las orejas</b> y aguanta un segundo arriba. Los brazos solo cuelgan.",
 err:"Rotar los hombros en círculos. Es solo arriba y abajo.",
 a:{ua:284,fa:279,shDy:7,th:272,sh:270},b:{ua:284,fa:279,shDy:-7,th:272,sh:270}}
];

/* De cada id de ejercicio, su ficha. */
var EXBY={};EX.forEach(function(e){EXBY[e.id]=e});

/* ---- los de casa ----
   Estan por nivel (1 nunca entreno, 2 ya entrena, 3 avanzado) y por lugar. */
var CASA=[
 // ---- nivel 1: nunca ha entrenado ----
 {id:"h_sentsilla",n:"Sentadilla a la silla",niv:1,e:"piso",m:["cuadriceps","gluteo"],
  p:CUAD.concat(GMAX),s:ADU.concat(ERE),t:"Siéntate y levántate sin impulso. La silla te marca hasta dónde bajar.",
  a:{hx:16,hy:120,hz:34,dy:0,silla:-17,ep:[.3,-1,-.3]},b:{hx:16,hy:104,hz:40,dy:44,silla:-17,ep:[.3,-1,-.3]}},
 {id:"h_flexpared",n:"Flexiones en la pared",niv:1,e:"piso",m:["pecho","triceps"],
  p:PECS.concat(TRI),s:DANT.concat(SERR),t:"De pie frente a la pared, manos a la altura del pecho.",
  a:{hx:26,hy:140,hz:44,ep:[.6,-.4,.3]},b:{hx:24,hy:140,hz:26,ep:[.8,-.3,.1]}},
 {id:"h_talones",n:"Elevación de talones",niv:1,e:"piso",m:["gemelo"],
  p:GEM.concat(SOL),s:[],t:"Sube a la punta de los pies y baja lento. Apóyate en una pared.",
  a:{hx:18,hy:74,hz:6,fx:11,fy:2,fz:0,pf:0,ep:[.2,-1,-.2]},b:{hx:18,hy:83,hz:6,fx:11,fy:2,fz:0,pf:32,ep:[.2,-1,-.2]}},
 {id:"h_plancharod",n:"Plancha en rodillas",niv:1,e:"piso",m:["abdomen"],
  p:TRANS.concat(ABS),s:OBL.concat(SERR),t:"Apoya las rodillas. Costillas abajo, glúteo apretado.",root:"prone",hold:1,
  a:{hx:18,hy:8,hz:-80,tilt:9,ln:10,ep:[.4,0,.8]},b:{hx:18,hy:8,hz:-80,tilt:8,ln:-2,ep:[.4,0,.8]}},
 {id:"h_superman",n:"Superman",niv:1,e:"piso",m:["abdomen","gluteo"],
  p:ERE.concat(GMAX),s:ISQ.concat(TRAPM),t:"Boca abajo, levanta pecho y piernas a la vez, sin tirón.",root:"prone",
  a:{hx:30,hy:12,hz:-70,ln:0,ep:[.5,0,.6]},b:{hx:34,hy:28,hz:-66,ln:-26,ep:[.5,0,.6]}},
 /* Dorsal, trapecio y biceps no tenian NI UN ejercicio en casa: en el modo
    casa no habia con que tirar, solo con que empujar. Un cuerpo entrenado
    solo con empujes termina con los hombros adelante. Estos dos lo tapan sin
    comprar nada: el remo boca abajo no necesita ni silla, y el curl se hace
    con una mano haciendo de resistencia a la otra. */
 {id:"h_remopiso",n:"Remo boca abajo",niv:1,e:"piso",m:["dorsal","trapecio"],
  p:DORSAL.concat(ROMB,TRAPM),s:DPOS.concat(TRAPI,ERE,TMAY),
  t:"Boca abajo, brazos al frente. Tira los codos a las costillas y junta los omóplatos.",root:"prone",
  a:{hx:34,hy:10,hz:-96,ln:4,ep:[.6,0,.5]},b:{hx:42,hy:30,hz:8,ln:-18,ep:[.9,0,.12]}},
 {id:"h_curlmano",n:"Curl mano contra mano",niv:1,e:"piso",m:["biceps"],
  p:BIC.concat(BRAQ),s:BRQR.concat(DANT),
  t:"Una mano empuja hacia abajo y la otra sube. Tú pones la resistencia: sube lento y baja más lento.",
  a:{hx:11,hy:74,hz:24,fx:11,fy:2,fz:0,ep:[.3,-1,-.2]},
  b:{hx:11,hy:116,hz:28,fx:11,fy:2,fz:0,ep:[.3,-1,-.5]}},
 {id:"h_marcha",n:"Marcha en el lugar",niv:1,e:"piso",m:["cuadriceps","abdomen"],
  p:CUAD.concat(PSOAS),s:GMAX.concat(GEM),t:"Rodillas a la altura de la cadera. Empieza con 2 minutos.",
  a:{hx:20,hy:84,hz:14,fx:12,fy:4,fz:0,fyL:4,fzL:0,ep:[.2,-1,-.3]},b:{hx:22,hy:92,hz:20,fx:12,fy:4,fz:0,fyL:42,fzL:26,ep:[.2,-1,-.3]}},
 // ---- nivel 2: ya se mueve ----
 {id:"h_sentlibre",n:"Sentadilla libre",niv:2,e:"piso",m:["cuadriceps","gluteo"],
  p:CUAD.concat(GMAX),s:ADU.concat(ERE,SOL),t:"Pies al ancho de los hombros, baja hasta el paralelo.",
  a:{hx:18,hy:128,hz:40,dy:0,ep:[.3,-1,-.2]},b:{hx:18,hy:112,hz:46,dy:44,ep:[.3,-1,-.2]}},
 {id:"h_flexsilla",n:"Flexiones inclinadas en silla",niv:2,e:"piso",m:["pecho","triceps"],
  p:PECS.concat(TRI),s:DANT.concat(SERR,TRANS),t:"Manos en el borde de la silla. Más fácil que en el suelo.",root:"prone",
  a:{hx:24,hy:45,hz:-84,tilt:26,silla:88,ep:[.7,0,.5]},b:{hx:24,hy:45,hz:-84,tilt:17,silla:88,ep:[.9,0,.3]}},
 {id:"h_fondossilla",n:"Fondos en silla",niv:2,e:"piso",m:["triceps","hombro"],
  p:TRI,s:DANT.concat(PECS),t:"Espalda a la silla, manos en el borde. Baja doblando el codo.",
  /* Las manos SUBIAN de 56 a 76 mientras el cuerpo bajaba. En un fondo las
     manos no se mueven: estan apoyadas en el borde del asiento todo el rato
     y lo unico que baja es el cuerpo. Quedan a 47, la altura del asiento. */
  a:{hx:22,hy:47,hz:-27,fx:12,fy:11,fz:54,dy:30,silla:-31,ep:[.2,-1,-.5]},
  b:{hx:22,hy:47,hz:-27,fx:12,fy:11,fz:54,dy:52,silla:-31,ep:[.2,-1,-.6]}},
 {id:"h_zanclibre",n:"Zancadas sin peso",niv:2,e:"piso",m:["cuadriceps","gluteo"],
  p:CUAD.concat(GMAX),s:ISQ.concat(ADU,GMED),t:"Paso largo, rodilla de atrás casi al suelo.",
  a:{hx:16,hy:74,hz:6,dy:0,flz:0,frz:0,ep:[.2,-1,-.2]},b:{hx:16,hy:60,hz:6,dy:28,flz:36,frz:-32,ep:[.2,-1,-.2]}},
 {id:"h_puente1",n:"Puente a una pierna",niv:2,e:"piso",m:["gluteo","isquios"],
  p:GMAX,s:ISQ.concat(ERE,TRANS),t:"Una pierna estirada, empuja con el talón de la otra.",root:"lie",
  /* Estaba al reves: arriba levantaba los DOS pies y estiraba las dos
     rodillas, o sea se iba de espaldas con las piernas al aire. Un puente a
     una pierna es lo contrario: el pie que trabaja NO se mueve del suelo, la
     otra pierna se estira en el aire, y lo que sube es la cadera hasta dejar
     hombro, cadera y rodilla en linea recta. */
  a:{hx:23,hy:6,hz:-54,fx:12,fy:11,fz:-44,fyL:11,fzL:-44,fyR:11,fzR:-44,polek:[0,1,0],plano:"amb",ln:0,ep:[.9,0,.2]},
  b:{hx:23,hy:6,hz:-54,fx:12,fy:11,fz:-44,fyL:11,fzL:-44,fyR:60,fzR:-14,tilt:-26,ln:-11,polek:[0,1,0],plano:"L",ep:[.9,0,.2]}},
 {id:"h_tijera",n:"Saltos de tijera",niv:2,e:"piso",m:["hombro","gemelo","cuadriceps"],
  p:DLAT.concat(GEM),s:CUAD.concat(GMED,SOL),t:"Clásico calentamiento. Sube el pulso rápido.",
  a:{hx:18,hy:74,hz:4,fx:11,fy:2,fz:0,ep:[.2,-1,-.2]},b:{hx:40,hy:196,hz:6,fx:30,fy:3,fz:0,ep:[.5,-.6,0]}},
 {id:"h_escalador",n:"Escaladores",niv:2,e:"piso",m:["abdomen","hombro"],
  p:ABS.concat(PSOAS),s:OBL.concat(DANT,SERR,TRANS),t:"En plancha, lleva una rodilla al pecho y cambia rápido.",root:"prone",
  a:{hx:18,hy:8,hz:-92,fx:12,fy:4,fz:60,ep:[.4,0,.8]},b:{hx:18,hy:8,hz:-92,fx:14,fy:24,fz:-18,ep:[.4,0,.8]}},
 {id:"h_cuerda",n:"Saltar la cuerda",niv:2,e:"liga",m:["gemelo","hombro"],
  p:GEM.concat(SOL),s:CUAD.concat(DLAT,ANTE),t:"Saltos bajos, muñecas sueltas. Si no tienes cuerda, salta igual.",
  /* Levantaba los dos pies 10 y no se movia nada, porque al apoyar el modelo
     vuelve al suelo y el salto se deshace solo. Un salto no se puede mostrar
     despegando: lo que se ve de un saltito de cuerda es que los talones
     suben y la rodilla se estira. Eso si se nota. */
  a:{hx:22,hy:86,hz:18,fx:10,fy:2,fz:0,dy:7,pf:0,ep:[.3,-1,-.4]},
  b:{hx:23,hy:88,hz:21,fx:10,fy:2,fz:0,dy:0,pf:26,ep:[.3,-1,-.4]}},
 // ---- nivel 3: hardcore sin fierros ----
 {id:"h_flexion",n:"Flexiones completas",niv:3,e:"piso",m:["pecho","triceps"],
  p:PECS.concat(TRI),s:DANT.concat(SERR,TRANS),t:"Cuerpo en línea recta, codos a 45 grados.",root:"prone",
  a:{hx:24,hy:7,hz:-90,tilt:13,ep:[.7,0,.5]},b:{hx:24,hy:7,hz:-90,tilt:4,ep:[.95,0,.2]}},
 {id:"h_diamante",n:"Flexiones diamante",niv:3,e:"piso",m:["triceps","pecho"],
  p:TRI,s:PECS.concat(DANT,ANC),t:"Manos juntas bajo el pecho. Todo el peso al tríceps.",root:"prone",
  a:{hx:7,hy:7,hz:-88,tilt:13,ep:[.35,0,.6]},b:{hx:7,hy:7,hz:-88,tilt:4,ep:[.5,0,.35]}},
 {id:"h_bulgara",n:"Sentadilla búlgara en silla",niv:3,e:"piso",m:["cuadriceps","gluteo"],
  p:CUAD.concat(GMAX),s:ISQ.concat(ADU,GMED),t:"Pie de atrás sobre la silla. Brutal con una sola pierna.",
  /* El pie de atras tiene que ir SOBRE la silla, que es lo que hace dura a
     la bulgara. Antes los dos pies estaban en el suelo y era una zancada. */
  a:{hx:16,hy:76,hz:8,dy:0,fx:12,fy:12,fyL:12,fzL:26,fyR:48,fzR:-36,silla:-42,ep:[.2,-1,-.2]},
  b:{hx:16,hy:60,hz:8,dy:34,fx:12,fy:12,fyL:12,fzL:26,fyR:48,fzR:-36,silla:-42,ep:[.2,-1,-.2]}},
 {id:"h_burpee",n:"Burpee",niv:3,e:"piso",m:["cuadriceps","pecho","abdomen"],
  p:CUAD.concat(PECS),s:TRI.concat(GMAX,ABS,DANT),t:"Bajas, plancha, flexión, saltas. El más completo que hay.",
  a:{hx:22,hy:70,hz:30,dy:34,ep:[.3,-1,-.2]},b:{hx:34,hy:198,hz:8,dy:0,ep:[.5,-.7,0]}},
 {id:"h_pica",n:"Flexión pica",niv:3,e:"piso",m:["hombro","triceps"],
  p:DANT.concat(DLAT),s:TRI.concat(SERR,TRAPS),t:"Cadera arriba en V. Es el press militar sin fierros.",root:"prone",
  a:{hx:22,hy:7,hz:-78,tilt:34,ln:40,ep:[.6,0,.5]},b:{hx:22,hy:7,hz:-74,tilt:22,ln:40,ep:[.8,0,.25]}},
 {id:"h_sentsalto",n:"Sentadilla con salto",niv:3,e:"piso",m:["cuadriceps","gluteo","gemelo"],
  p:CUAD.concat(GMAX),s:GEM.concat(SOL,ADU,ERE),t:"Baja y explota hacia arriba. Cae suave, rodilla blanda.",
  a:{hx:18,hy:96,hz:40,dy:42,ep:[.3,-1,-.2]},b:{hx:26,hy:150,hz:14,dy:0,ep:[.3,-1,-.2]}},
 {id:"h_piernas",n:"Elevación de piernas en el suelo",niv:3,e:"piso",m:["abdomen"],
  p:ABS.concat(PSOAS),s:OBL.concat(TRANS,ADU),t:"Boca arriba, piernas rectas, baja lento sin arquear.",root:"lie",
  a:{hx:22,hy:5,hz:-48,fx:11,fy:5,fz:-86,ep:[.9,0,.2]},b:{hx:22,hy:5,hz:-48,fx:11,fy:62,fz:-30,ep:[.9,0,.2]}}
];

/* ---- como se llama cada implemento para la persona ---- */
var EQ_NOM={bar:"Barra y discos",mn:"Mancuernas",dom:"Barra de dominadas",
            pa:"Polea alta",pb:"Polea baja",liga:"Ligas",pal:"Palanca"};

export { EST, EJ, PORMUS, EX, EXBY, CASA, EQ_NOM };
