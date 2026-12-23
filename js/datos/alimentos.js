/* alimentos.js — la comida que la app conoce.

   Dato puro: ni DOM, ni logica. Dos tablas.

   FOOD   lo que puedes anotar, con sus gramos de proteina y una nota que
          explica por que, con la fuente al lado. Va por tipo de dieta, porque
          lo que come alguien vegetariano no es lo mismo.
   MEALS  un ejemplo de que comer cada dia de la semana. Es una sugerencia
          para quien no sabe por donde partir, no una obligacion. */

var FOOD={
 normal:[
  ["huevo","Huevo",6,"El huevo <b>entero</b> construye 40% m&aacute;s m&uacute;sculo despu&eacute;s de entrenar que la misma prote&iacute;na solo de clara. La yema no sobra.","Am J Clin Nutr, 2017"],
  ["whey","1 scoop",25,"Un scoop <b>al ras</b> son 30 g de polvo y 25 g de prote&iacute;na. Copeteado te sube la cuenta sin que te des cuenta.","Etiqueta del tarro"],
  ["pollo","Pollo, una palma",35,"100 g de pechuga cocida llevan <b>31 g</b> de prote&iacute;na. Es la m&aacute;s barata por gramo en Chile.","USDA FoodData Central"],
  ["carne","Carne, una palma",38,"El hierro de la carne se absorbe <b>mucho mejor</b> que el de las plantas: tu cuerpo lo reconoce distinto.","Int J Vitam Nutr Res"],
  ["atun","Lata de at&uacute;n",25,"El at&uacute;n <b>light</b> tiene bastante menos mercurio que el albacora. Para comer seguido, elige light.","FDA"],
  ["palta","Media palta",2,"Media palta en la ensalada multiplica por <b>15</b> el betacaroteno que alcanzas a absorber de las verduras.","J Nutr, 2005"],
  ["avena","Avena, un plato",8,"3 g de betaglucano al d&iacute;a <b>bajan el colesterol malo</b>. Un plato de avena trae cerca de la mitad.","EFSA"],
  ["lenteja","Lentejas, un plato",18,"Con tomate o lim&oacute;n al lado absorbes <b>varias veces m&aacute;s hierro</b> de ese plato. Sin eso, se pierde.","Am J Clin Nutr"],
  ["yogur","Yogur",8,"El <b>griego</b> tiene casi el doble de prote&iacute;na que el normal, por el mismo precio del pote.","USDA FoodData Central"],
  ["platano","Pl&aacute;tano",1,"Un pl&aacute;tano lleva cerca de <b>400 mg de potasio</b>, el mineral que te ayuda a bajar la presi&oacute;n.","USDA FoodData Central"],
  ["arroz","Arroz, un plato",4,"Es el combustible, no el enemigo. Si entrenas fuerte, <b>sin arroz no rindes</b>. El problema es el plato de m&aacute;s, no el arroz.","Br J Sports Med"],
  ["fideo","Fideos, un plato",8,"Los fideos al dente suben <b>menos la glucosa</b> que los recocidos. Mismo paquete, distinto efecto.","Am J Clin Nutr"],
  ["pan","Pan, dos marraquetas",8,"La marraqueta trae harina, agua, sal y levadura. Es <b>comida de verdad</b>, sin grasa agregada.","Tabla chilena de composici&oacute;n"],
  ["papa","Papas, dos medianas",5,"La papa cocida y <b>enfriada</b> hace almid&oacute;n resistente: alimenta tus bacterias y llena m&aacute;s.","Food Chem"],
  ["leche","Leche, un vaso grande",8,"Despu&eacute;s de entrenar, la leche funciona tan bien como muchos batidos, y <b>cuesta la cuarta parte</b>.","Am J Clin Nutr"],
  ["queso","Queso, dos rebanadas",10,"Diez gramos de prote&iacute;na y buen calcio. Vigila la sal: es <b>lo m&aacute;s salado</b> de la mesa.","USDA FoodData Central"]
 ],
 vegano:[
  ["tofu","Tofu firme, 100 g",17,"El tofu firme llega a <b>17 g</b> de prote&iacute;na por 100 g y trae calcio si est&aacute; cuajado con sales de calcio.","USDA FoodData Central"],
  ["lenteja","Lentejas, un plato",18,"Con tomate o lim&oacute;n al lado absorbes <b>varias veces m&aacute;s hierro</b>. Sin vitamina C, se pierde casi todo.","Am J Clin Nutr"],
  ["garbanzo","Garbanzos, un plato",15,"Garbanzo m&aacute;s arroz se <b>completan</b>: juntos traen todos los amino&aacute;cidos que te faltan por separado.","FAO"],
  ["quinoa","Quinoa, un plato",8,"La quinoa es de las pocas plantas con los <b>nueve amino&aacute;cidos esenciales</b> completos.","FAO"],
  ["avena","Avena, un plato",8,"3 g de betaglucano al d&iacute;a <b>bajan el colesterol malo</b>. Un plato trae cerca de la mitad.","EFSA"],
  ["nuez","Pu&ntilde;ado de nueces",6,"Un pu&ntilde;ado son <b>180 calor&iacute;as</b>. Rinden mucho para subir de peso, poco si quieres bajar.","USDA FoodData Central"],
  ["palta","Media palta",2,"Media palta multiplica por <b>15</b> el betacaroteno que absorbes de las verduras del plato.","J Nutr, 2005"],
  ["platano","Pl&aacute;tano",1,"Cerca de <b>400 mg de potasio</b>. Despu&eacute;s de entrenar repone lo que botaste sudando.","USDA FoodData Central"],
  ["arroz","Arroz, un plato",4,"Arroz con legumbres es la pareja de siempre: <b>juntos arman la prote&iacute;na completa</b>.","FAO"],
  ["fideo","Fideos, un plato",8,"El trigo trae m&aacute;s prote&iacute;na de la que crees: un plato llega a <b>8 g</b>.","USDA FoodData Central"],
  ["pan","Pan, dos marraquetas",8,"Pan con hummus o con palta y tomate: <b>barato, r&aacute;pido y completo</b>.","Tabla chilena de composici&oacute;n"],
  ["papa","Papas, dos medianas",5,"Cocida y <b>enfriada</b> hace almid&oacute;n resistente, que alimenta tus bacterias buenas.","Food Chem"],
  ["leche","Bebida de soya, un vaso",7,"De las vegetales es la &uacute;nica con <b>prote&iacute;na parecida a la leche</b>. La de almendra casi no trae.","USDA FoodData Central"],
  ["semilla","Semillas, dos cucharadas",5,"Las de z&aacute;pallo traen hierro y zinc, dos de los que m&aacute;s <b>faltan en dieta vegana</b>.","J Acad Nutr Diet"]
 ]};

var MEALS={
 normal:{
  lun:["Pollo a la plancha + arroz + ensalada","Tortilla de 3 huevos + pan + palta"],
  mar:["Carne molida + pur&eacute; + zanahoria","At&uacute;n + ensalada + pan"],
  mie:["Lentejas con arroz + un huevo duro","El pollo que sobr&oacute; + ensalada"],
  jue:["At&uacute;n + fideos + ensalada","Yogur grande + avena + pl&aacute;tano"],
  vie:["Pollo al horno + papas + br&oacute;coli","Huevos revueltos + queso + tomate"],
  sab:["Bistec + arroz + porotos verdes","Porotos con riendas, porci&oacute;n chica"],
  dom:["Cazuela, comi&eacute;ndote toda la carne","Carne molida + verduras salteadas"]},
 vegano:{
  lun:["Garbanzos con arroz + ensalada","Tofu salteado + pan + palta"],
  mar:["Lentejas + arroz + zanahoria","Hummus + pan pita + tomate"],
  mie:["Porotos con quinoa + ensalada","Tofu revuelto + palta"],
  jue:["Quinoa + verduras salteadas + nueces","Avena con leche vegetal + pl&aacute;tano"],
  vie:["Curry de garbanzos + arroz","Pan con hummus y tomate"],
  sab:["Porotos negros + arroz + palta","Tofu a la plancha + ensalada"],
  dom:["Charquic&aacute;n de verduras + legumbres","Lentejas que sobraron + pan"]}};

export { FOOD, MEALS };
