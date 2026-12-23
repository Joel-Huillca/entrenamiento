/* musculos.js — los nombres de los musculos y como se llaman en castellano.

   Dato puro: ni DOM, ni three.js, ni logica. Es la capa de mas abajo de la
   estructura junto con nucleo/, y por eso no importa nada de la app.

   Los nombres en ingles son EXACTOS a las mallas del atlas Z-Anatomy
   (mus_opt.glb). Si uno no calza, el musculo no se enciende y no avisa nada,
   asi que no se tocan a mano: se copian del modelo. */

/* ---- grupos de mallas, por musculo ---- */
const DORSAL=["Latissimus dorsi muscle"], TMAY=["Teres major muscle"], TMEN=["Teres minor muscle"],
 INFRA=["Infraspinatus muscle"], SUPRA=["Supraspinatus muscle"], SUBESC=["Subscapularis muscle"],
 ROMB=["Rhomboid major muscle","Rhomboid minor muscle"],
 TRAPS=["Descending part of trapezius muscle"], TRAPM=["Transverse part of trapezius muscle"],
 TRAPI=["Ascending part of trapezius muscle"],
 BIC=["Long head of biceps brachii","Short head of biceps brachii"],
 BRAQ=["Brachialis muscle"], BRQR=["Brachioradialis muscle"],
 TRI=["Long head of triceps brachii","Lateral head of triceps brachii","Medial head of triceps brachii"],
 TRIL=["Long head of triceps brachii"], ANC=["Anconeus muscle"],
 DANT=["Clavicular part of deltoid muscle"], DLAT=["Acromial part of deltoid muscle"],
 DPOS=["Scapular spinal part of deltoid muscle"],
 PEC=["Clavicular head of pectoralis major muscle","Sternocostal head of pectoralis major muscle","(Abdominal part of pectoralis major muscle)"],
 PECS=["Sternocostal head of pectoralis major muscle","(Abdominal part of pectoralis major muscle)"],
 PECC=["Clavicular head of pectoralis major muscle"], PECM=["Pectoralis minor muscle"],
 SERR=["Serratus anterior muscle"], ELEV=["Levator scapulae"],
 ABS=["Rectus abdominis muscle"], OBL=["External abdominal oblique muscle","Internal abdominal oblique muscle"],
 TRANS=["Transversus abdominis muscle"], QL=["Quadratus lumborum muscle"],
 PSOAS=["Psoas major"],
 ERE=["Iliocostalis lumborum muscle","Iliocostalis thoracis muscle","Longissimus thoracis muscle","Spinalis thoracis muscle"],
 GMAX=["Gluteus maximus muscle"], GMED=["Gluteus medius muscle","Gluteus minimus muscle"],
 CUAD=["Rectus femoris muscle","Vastus lateralis muscle","Vastus medialis muscle","Vastus intermedius muscle"],
 ISQ=["Long head of biceps femoris","Short head of biceps femoris","Semitendinosus muscle","Semimembranosus muscle"],
 ADU=["Adductor magnus","Adductor longus","Adductor brevis","Gracilis muscle"],
 GEM=["Medial head of gastrocnemius","Lateral head of gastrocnemius"], SOL=["Soleus muscle"],
 TIB=["Tibialis anterior muscle"],
 ANTE=["Flexor carpi radialis","Humeral head of flexor carpi ulnaris","Extensor carpi radialis longus","Extensor carpi radialis brevis"];

/* Junta varios grupos en una lista sola. Lo usan los catalogos de ejercicios
   para decir que musculos trabaja cada uno. */
const J=(...a)=>[].concat(...a);

/* ---- del nombre de la malla al nombre que lee la persona ----
   La clave va sin espacios ni mayusculas, igual que la deja a3key(). */
var ES={
 "latissimusdorsimuscle":"Dorsal ancho","teresmajormuscle":"Redondo mayor","teresminormuscle":"Redondo menor",
 "infraspinatusmuscle":"Infraespinoso","supraspinatusmuscle":"Supraespinoso","subscapularismuscle":"Subescapular",
 "rhomboidmajormuscle":"Romboides mayor","rhomboidminormuscle":"Romboides menor","levatorscapulae":"Elevador de la escápula",
 "descendingpartoftrapeziusmuscle":"Trapecio superior","transversepartoftrapeziusmuscle":"Trapecio medio",
 "ascendingpartoftrapeziusmuscle":"Trapecio inferior",
 "clavicularpartofdeltoidmuscle":"Deltoides anterior","acromialpartofdeltoidmuscle":"Deltoides lateral",
 "scapularspinalpartofdeltoidmuscle":"Deltoides posterior",
 "clavicularheadofpectoralismajormuscle":"Pectoral superior","sternocostalheadofpectoralismajormuscle":"Pectoral mayor",
 "abdominalpartofpectoralismajormuscle":"Pectoral inferior","pectoralisminormuscle":"Pectoral menor",
 "longheadofbicepsbrachii":"Bíceps, porción larga","shortheadofbicepsbrachii":"Bíceps, porción corta",
 "brachialismuscle":"Braquial","brachioradialismuscle":"Braquiorradial",
 "longheadoftricepsbrachii":"Tríceps, porción larga","lateralheadoftricepsbrachii":"Tríceps, porción lateral",
 "medialheadoftricepsbrachii":"Tríceps, porción medial","anconeusmuscle":"Ancóneo",
 "serratusanteriormuscle":"Serrato anterior","rectusabdominismuscle":"Recto abdominal",
 "externalabdominalobliquemuscle":"Oblicuo externo","internalabdominalobliquemuscle":"Oblicuo interno",
 "transversusabdominismuscle":"Transverso del abdomen","quadratuslumborummuscle":"Cuadrado lumbar",
 "psoasmajor":"Psoas mayor","gluteusmaximusmuscle":"Glúteo mayor","gluteusmediusmuscle":"Glúteo medio",
 "gluteusminimusmuscle":"Glúteo menor","rectusfemorismuscle":"Recto femoral","vastuslateralismuscle":"Vasto lateral",
 "vastusmedialismuscle":"Vasto medial","vastusintermediusmuscle":"Vasto intermedio",
 "longheadofbicepsfemoris":"Femoral, porción larga","shortheadofbicepsfemoris":"Femoral, porción corta",
 "semitendinosusmuscle":"Semitendinoso","semimembranosusmuscle":"Semimembranoso",
 "adductormagnus":"Aductor mayor","adductorlongus":"Aductor largo","adductorbrevis":"Aductor corto",
 "gracilismuscle":"Recto interno","sartoriusmuscle":"Sartorio","pectineusmuscle":"Pectíneo",
 "medialheadofgastrocnemius":"Gemelo interno","lateralheadofgastrocnemius":"Gemelo externo",
 "soleusmuscle":"Sóleo","tibialisanteriormuscle":"Tibial anterior",
 "iliocostalislumborummuscle":"Iliocostal lumbar","iliocostalisthoracismuscle":"Iliocostal torácico",
 "longissimusthoracismuscle":"Dorsal largo","spinalisthoracismuscle":"Espinoso torácico",
 "flexorcarpiradialis":"Flexor radial del carpo","extensorcarpiradialislongus":"Extensor radial largo",
 "extensorcarpiradialisbrevis":"Extensor radial corto","sternocleidomastoidmuscle":"Esternocleidomastoideo"};

/* ---- los 11 grupos que ve la persona ----
   k es la clave corta, y es la que usan los catalogos y los chips. */
var MUS=[
{k:"hombro",v:-26,n:"Deltoides (hombro)",w:"El casquete redondo que corona el brazo.",
 d:"Levanta el brazo hacia los lados, al frente y hacia arriba.",e:"Elevaciones laterales · Press militar · Press de hombros",
 why:"Es el que levanta cualquier cosa por encima de la cabeza. Mantenerlo fuerte es lo que cuida el hombro con los años."},
{k:"pecho",v:0,n:"Pectoral",w:"La placa ancha del frente, bajo la clavícula.",
 d:"Empuja hacia adelante y junta los brazos.",e:"Press de piso · Flexiones",
 why:"Es el que empuja: una puerta pesada, el suelo al levantarte, un coche cuesta arriba."},
{k:"dorsal",v:180,n:"Dorsal ancho",w:"El abanico grande de la espalda, justo bajo la axila.",
 d:"Tira los brazos hacia abajo y hacia el cuerpo.",e:"Jalón al pecho · Remo con barra · Remo en polea",
 why:"Sostiene la espalda cuando cargas o tiras de algo. Es el que evita que los hombros se vayan adelante."},
{k:"trapecio",v:180,n:"Trapecio",w:"La zona entre el cuello y los hombros, y el centro de la espalda alta.",
 d:"Sube los hombros y junta los omóplatos.",e:"Encogimientos · Face pull · Remo",
 why:"Da volumen al cuello y es el que te sostiene los hombros atrás. Postura."},
{k:"biceps",v:0,n:"Bíceps",w:"El bulto del frente del brazo.",
 d:"Dobla el codo.",e:"Curl · Jalón al pecho · Remo",
 why:"Acerca las cosas al cuerpo: una bolsa, una caja, un niño en brazos."},
{k:"triceps",v:180,n:"Tríceps",w:"Toda la parte de atrás del brazo.",
 d:"Estira el codo.",e:"Extensión en polea · Press militar · Press de piso",
 why:"Son dos tercios del grosor del brazo, bastante más que el bíceps. Si quieres brazos, es acá."},
{k:"abdomen",v:0,n:"Abdomen",w:"La franja del frente, entre las costillas y la cadera.",
 d:"Flexiona el tronco y aguanta firme la cintura.",e:"Plancha · Elevación de rodillas",
 why:"Es el cinturón que protege la espalda baja en todo lo demás que hagas."},
{k:"gluteo",v:180,n:"Glúteo",w:"El músculo grande de la cadera, por detrás.",
 d:"Empuja la cadera hacia adelante y te endereza.",e:"Sentadilla · Peso muerto rumano · Zancadas",
 why:"Es el músculo más fuerte del cuerpo y el que te sostiene derecho de pie."},
{k:"cuadriceps",v:0,n:"Cuádriceps",w:"Todo el frente del muslo.",
 d:"Estira la rodilla.",e:"Sentadilla · Zancadas",
 why:"Es el que te levanta de la silla y te sube las escaleras. El primero que se pierde si dejas de usarlo."},
{k:"isquios",v:180,n:"Isquiotibiales",w:"La parte de atrás del muslo.",
 d:"Dobla la rodilla y lleva la cadera hacia atrás.",e:"Peso muerto rumano",
 why:"Es donde debes sentir el tirón en el rumano. Si lo sientes en la espalda, lo haces mal."},
{k:"gemelo",v:180,n:"Gemelos",w:"El bulto de atrás de la pierna, bajo la rodilla.",
 d:"Te pone en punta de pie.",e:"Sentadilla · Zancadas · Tu partido",
 why:"Te sostienen en cada paso y en cada subida. Trabajan solos cuando caminas."}
];

/* De la clave corta a su ficha. */
var MB={};MUS.forEach(function(m){MB[m.k]=m});

/* Donde cae cada grupo en el esqueleto, para encender el musculo
   sobre el modelo: hueso y desplazamiento. */
var MPOS={hombro:[["LeftArm",0,0,0],["RightArm",0,0,0]],pecho:[["Spine2",0,4,10]],
 dorsal:[["Spine1",-11,2,-9],["Spine1",11,2,-9]],trapecio:[["Neck",0,-4,-8]],
 biceps:[["LeftForeArm",0,6,6],["RightForeArm",0,6,6]],triceps:[["LeftForeArm",0,6,-7],["RightForeArm",0,6,-7]],
 abdomen:[["Spine",0,6,10]],gluteo:[["Hips",-8,-2,-10],["Hips",8,-2,-10]],
 cuadriceps:[["LeftLeg",0,18,7],["RightLeg",0,18,7]],isquios:[["LeftLeg",0,18,-8],["RightLeg",0,18,-8]],
 gemelo:[["LeftFoot",0,18,-7],["RightFoot",0,18,-7]]};

/* De un ejercicio del programa a los grupos que enciende. */
var XMUS={
 oblicuo:{n:"Oblicuos",w:"Los dos costados de la cintura.",d:"Giran el tronco y lo aguantan firme de lado.",
  e:"Plancha · Elevación de rodillas colgado",why:"No necesitan ejercicio propio: trabajan en todo lo que cargas de pie."},
 antebrazo:{n:"Antebrazo",w:"Del codo a la muñeca.",d:"Cierra la mano y dobla la muñeca.",
  e:"Encogimientos · Remo · Jalón al pecho",why:"Se entrena solo, con el agarre. Si se te suelta la barra antes de cansarse la espalda, ese es tu límite real."},
 lumbar:{n:"Erectores lumbares",w:"Las dos columnas a los lados de la espalda baja.",d:"Te mantienen derecho y evitan que la espalda se redondee al levantar.",
  e:"Peso muerto rumano · Sentadilla · Remo con barra",why:"Es lo que te sostiene la postura las nueve horas que pasas sentado."}};

/* Del chip de abajo a las mallas del atlas 3D. Este puente no existia:
   los chips encendian la figura plana y nunca el atlas. */
var A3DE={
 hombro:DANT.concat(DLAT,DPOS),
 pecho:PEC,
 dorsal:DORSAL.concat(TMAY,TMEN,ROMB),
 trapecio:TRAPS.concat(TRAPM,TRAPI),
 biceps:BIC.concat(BRAQ,BRQR),
 triceps:TRI.concat(ANC),
 abdomen:ABS.concat(OBL,TRANS),
 gluteo:GMAX.concat(GMED),
 cuadriceps:CUAD,
 isquios:ISQ,
 gemelo:GEM.concat(SOL)
};

export { MUS, MB, MPOS, XMUS, A3DE, ABS, ADU, ANC, ANTE, BIC, BRAQ, BRQR, CUAD, DANT, DLAT, DORSAL, DPOS, ELEV, ERE, GEM, GMAX, GMED, INFRA, ISQ, OBL, PEC, PECC, PECM, PECS, PSOAS, QL, ROMB, SERR, SOL, SUBESC, SUPRA, TIB, TMAY, TMEN, TRANS, TRAPI, TRAPM, TRAPS, TRI, TRIL, J, ES };
