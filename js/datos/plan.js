/* plan.js — como se reparte la semana.

   Dato puro: ni DOM, ni three.js, ni logica.

   SEMANAS esta escrito a mano y no calculado a proposito: lo que importa es
   que los dias de pesas queden separados entre si, y eso no sale de una
   formula. Las fuentes de cuantos descansos corresponden estan anotadas donde
   se usa el tope.

   DKEY es la unica lista de los siete dias. Antes habia dos arreglos
   identicos con nombres distintos, DKEY y DKEY7, y cualquiera de los dos
   podia quedar desincronizado del otro sin que nada avisara. */

/* ---- los siete dias ---- */
var DKEY=["lun","mar","mie","jue","vie","sab","dom"],DNAME={lun:"Lun",mar:"Mar",mie:"Mié",jue:"Jue",vie:"Vie",sab:"Sáb",dom:"Dom"};

/* ---- nombre largo de los dias con sesion ---- */
var NM={lun:"Lunes",mar:"Martes",mie:"Miércoles",vie:"Viernes"};

/* ---- que toca cada dia ---- */
var SESS={
 lun:{t:"Empuje",s:"Pecho · Hombros · Tríceps",m:"35 min",x:[["pm",4,"6-8"],["pp",3,"8-10"],["el",4,"12-15"],["et",3,"10-12"],["pl",3,"40 seg"]]},
 mar:{t:"Tracción",s:"Espalda · Postura · Bíceps",m:"35 min",x:[["ja",4,"6-10"],["rb",4,"8-10"],["rp",3,"10-12"],["fp",3,"15"],["cu",3,"10-12"]]},
 mie:{t:"Piernas y core",s:"Corto, pero no opcional",m:"25 min",x:[["se",4,"8"],["rm",3,"10"],["za",3,"10 por pierna"],["er",3,"12"]]},
 jue:{t:"Descanso",rest:"El músculo no crece mientras entrenas, crece hoy. Si quieres moverte, camina 20 o 30 minutos. Nada de pesas."},
 vie:{t:"Hombros y brazos",s:"Corto y específico",m:"35 min",x:[["ph",3,"8-10"],["el",4,"12-15"],["pa",3,"15"],["en",3,"12"],["cu",3,"12"]]},
 sab:{t:"Movimiento libre",rest:"Una hora de lo que te guste: caminar, nadar, bicicleta, bailar, una cancha. El corazón no distingue de qué se trata, solo cuenta que te muevas."},
 dom:{t:"Descanso",rest:"Sin pesas. El cuerpo repara el trabajo de la semana hoy, no mientras entrenas. Si te mueves, que sea suave."}
};

/* ---- las posturas sueltas que no vienen con un ejercicio ---- */
var APOSE={
 pm:[{sh:72,el:-98},{sh:148,el:-8}],
 pp:[{sh:62,el:-92},{sh:72,el:-6}],
 el:[{sh:2},{sh:80}],
 et:[{sh:14,el:-112},{sh:12,el:-6}],
 pl:[{hp:8,dy:12},{hp:8,dy:12}],
 ja:[{sh:152,el:-14},{sh:74,el:-96}],
 rb:[{sh:12,el:-12,dy:10},{sh:22,el:-92,dy:10}],
 rp:[{sh:40,el:-8},{sh:16,el:-88}],
 fp:[{sh:88,el:-18},{sh:92,el:-96}],
 cu:[{el:-4},{el:-104}],
 se:[{},{dy:52,kn:-22,hp:10}],
 rm:[{},{dy:26,hp:6}],
 za:[{},{dy:40,kn:-18}],
 er:[{sh:150,el:-6},{sh:150,el:-6,hp:-58,kn:-62}],
 ph:[{sh:74,el:-96},{sh:146,el:-10}],
 pa:[{sh:14,el:-16,dy:10},{sh:76,el:-16,dy:10}],
 en:[{},{sy:9}]
};

/* ---- segundos de descanso entre series, por ejercicio ---- */
var RESTS={pm:120,pp:110,se:150,rm:130,rb:120,ja:110,za:120,en:90,ph:110,rp:100,cu:75,el:60,et:75,fp:60,pa:60,pl:60,er:70};

/* ---- de cuanto sube el peso cuando completas todo ---- */
var INC={el:1,fp:1,pa:1,er:0,pl:0};

/* ---- la semana segun cuantos descansos elegiste ---- */
var SEMANAS={
 1:["lun","mar","mie","sab","vie","sab","dom"],
 2:["lun","mar","mie","jue","vie","sab","dom"],
 3:["lun","mar","jue","mie","dom","vie","dom"],
 4:["lun","jue","mar","dom","mie","dom","dom"],
 5:["lun","jue","dom","mar","dom","dom","dom"]
};

export { DKEY, DNAME, NM, SESS, APOSE, RESTS, INC, SEMANAS };
