/* textos.js — el contenido escrito que no cambia.

   Dato puro. Esta aparte del codigo para que cambiar una frase o corregir una
   guia no obligue a tocar la pantalla que las muestra.

   GUIAS   las guias de comer segun tu objetivo, con sus cifras y su fuente.
   FRASES  las frases que salen en Hoy. Son de autores de hace mas de un siglo
           a proposito: estan en dominio publico. */

var GUIAS=[
 ["masa","Subir masa","Comer un poco m&aacute;s de lo que gastas, sin pasarte.",[
   "<b>1,6 a 2,2 g</b> de prote&iacute;na por kilo al d&iacute;a. En tu caso ya lo calcula la app arriba.",
   "<b>300 a 500 calor&iacute;as</b> por sobre tu gasto. M&aacute;s que eso es grasa, no m&uacute;sculo.",
   "Reparte la prote&iacute;na en <b>3 o 4 comidas</b>, no toda junta en la noche.",
   "Pesas <b>3 o 4 veces por semana</b>. Sin eso el extra se va a grasa."],
  "Morton 2018 (Br J Sports Med) · ISSN position stand"],
 ["peso","Bajar grasa","Comer menos sin perder el músculo que te costó.",[
   "<b>Sube</b> la prote&iacute;na, no la bajes: es lo que protege el m&uacute;sculo mientras adelgazas.",
   "<b>300 a 500 calor&iacute;as</b> por debajo de tu gasto. M&aacute;s r&aacute;pido no es mejor.",
   "Entre <b>0,5% y 1%</b> de tu peso por semana. Con 75 kg son 400 a 750 g.",
   "Sigue levantando pesas. Solo cardio te hace bajar tambi&eacute;n de m&uacute;sculo."],
  "Helms 2014 (Int J Sport Nutr Exerc Metab)"],
 ["cardio","Días de cardio largo","El carbohidrato es el combustible de una sesión larga.",[
   "<b>El d&iacute;a antes</b>: arroz, fideos, papas o pan en cada comida.",
   "<b>3 horas antes</b>, una comida con carbohidrato y poca grasa.",
   "<b>Durante</b>: agua. Si hace calor y sudas mucho, agua con algo de sal.",
   "<b>Dentro de 1 a 2 horas</b> de terminar: prote&iacute;na m&aacute;s carbohidrato."],
  "UEFA Expert Group Statement 2021 (Br J Sports Med)"],
 ["minerales","Hierro y calcio","Dos minerales que se quedan cortos con facilidad.",[
   "La prote&iacute;na por kilo es <b>la misma para todos</b>. No menos.",
   "<b>Hierro</b>: lentejas, carne o esp&iacute;naca siempre con tomate o lim&oacute;n al lado.",
   "<b>Calcio y vitamina D</b> todos los d&iacute;as, para el hueso.",
   "Comer <b>suficiente</b>. Entrenar comiendo de menos frena el avance y, si tienes ciclo menstrual, lo altera o lo corta."],
  "Mountjoy 2023 (Br J Sports Med), consenso REDs"],
 ["ninos","Crecer sano","Comida de verdad, a su hora, sin dietas.",[
   "<b>Sin dietas</b> ni contar calor&iacute;as. Comida de verdad en horarios fijos.",
   "Algo de prote&iacute;na en <b>cada comida</b>: huevo, leche, legumbres, carne.",
   "<b>Calcio todos los d&iacute;as</b>: est&aacute;n construyendo el hueso de toda su vida.",
   "<b>Sin suplementos</b>, salvo que lo indique el pediatra. Tampoco creatina."],
  "Consulta siempre al pediatra antes de cambiar su alimentaci&oacute;n"]
];

var FRASES=[
 ["Lo que se interpone en el camino se convierte en el camino.","Marco Aurelio · Meditaciones"],
 ["No nos atrevemos porque sea difícil; es difícil porque no nos atrevemos.","Séneca · Cartas a Lucilio"],
 ["No puedes aprender lo que crees que ya sabes.","Epicteto · Discursos"],
 ["Entre el estímulo y la respuesta hay un espacio: ahí está tu libertad.","Viktor Frankl · El hombre en busca de sentido"],
 ["No te elevas al nivel de tus metas; caes al de tus sistemas.","James Clear · Hábitos atómicos"],
 ["Quien tiene un porqué soporta casi cualquier cómo.","Nietzsche · Crepúsculo de los ídolos"],
 ["El dolor es inevitable. El sufrimiento es opcional.","Murakami · De qué hablo cuando hablo de correr"],
 ["Somos lo que hacemos repetidamente.","Will Durant · La historia de la filosofía"],
 ["Primero hacemos los hábitos; después los hábitos nos hacen.","John Dryden"],
 ["Un viaje de mil millas empieza con un solo paso.","Lao Tsé · Tao Te Ching"],
 ["El que mueve montañas empieza apartando piedras pequeñas.","Confucio"],
 ["Nadie se baña dos veces en el mismo río.","Heráclito"],
 ["Lo que no se mide, no se mejora.","Peter Drucker"],
 ["Nunca es demasiado tarde para ser quien podrías haber sido.","George Eliot"],
 ["Lo esencial es invisible a los ojos.","Saint-Exupéry · El principito"],
 ["Caer siete veces, levantarse ocho.","Proverbio japonés"],
 ["El cuerpo logra lo que la mente cree.","Napoleon Hill · Piense y hágase rico"],
 ["La disciplina pesa gramos; el arrepentimiento pesa toneladas.","Jim Rohn"],
 ["Empiezo a contar cuando empieza a doler.","Muhammad Ali"],
 ["El éxito es la suma de pequeños esfuerzos repetidos cada día.","Robert Collier"],
 ["Haz hoy lo que otros no quieren y vivirás como otros no pueden.","Jerry Rice"],
 ["Si quieres llegar lejos, ve acompañado.","Proverbio africano"],
 ["Vivir es lo más raro del mundo; casi todos solo existen.","Oscar Wilde"],
 ["La suerte favorece a la mente preparada.","Louis Pasteur"],
 ["La mente lo es todo: en lo que piensas, te conviertes.","Atribuido a Buda"],
 ["Conócete a ti mismo.","Inscripción del templo de Delfos"],
 ["El que tiene paciencia obtiene lo que desea.","Benjamin Franklin"],
 ["Nuestra mayor gloria no es no caer, sino levantarnos siempre.","Confucio · Analectas"]
];

export { GUIAS, FRASES };
