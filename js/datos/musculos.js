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

export { ABS, ADU, ANC, ANTE, BIC, BRAQ, BRQR, CUAD, DANT, DLAT, DORSAL, DPOS, ELEV, ERE, GEM, GMAX, GMED, INFRA, ISQ, OBL, PEC, PECC, PECM, PECS, PSOAS, QL, ROMB, SERR, SOL, SUBESC, SUPRA, TIB, TMAY, TMEN, TRANS, TRAPI, TRAPM, TRAPS, TRI, TRIL, J, ES };
