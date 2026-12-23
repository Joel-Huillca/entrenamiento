/* dibujos.js — las ilustraciones de los alimentos.

   Dato puro: cadenas de SVG dibujadas a mano, una por alimento. Ni DOM, ni
   logica, ni dependencias.

   Estan aparte porque son contenido visual: agregar un alimento nuevo o
   redibujar uno no deberia obligar a tocar la pantalla de Comida, y al reves,
   cambiar como se muestran las tarjetas no deberia arriesgar los dibujos.

   La paleta es independiente del tema a proposito: cada dibujo trae su propio
   disco de fondo, asi que se ve igual en Noche que en Cielo. INK es el trazo,
   un cafe calido que funciona sobre cualquiera de esos fondos. */

var INK="#4A3426";
var /* Ilustraciones de comida: SVG dibujado a mano, trazo cálido sobre fondo propio.
   Paleta independiente del tema: cada dibujo trae su disco de fondo. */

ILUS={

huevo:'<circle cx="60" cy="60" r="52" fill="#FFF6E2"/>'+
 '<path d="M32 70c-6-9-3-20 6-25 3-2 4-5 4-8 1-9 10-15 19-12 4 1 8 1 12-1 9-4 19 2 20 12 0 3 2 6 4 8 7 7 5 18-4 23-3 2-5 4-6 7-3 9-14 13-22 8-3-2-7-2-10 0-8 4-18 0-21-8-1-2-1-3-2-4z" fill="#FFFDF8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<circle cx="62" cy="58" r="17" fill="#F7B13C" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<path d="M54 52c2-3 6-5 9-5" stroke="#FFE09A" stroke-width="3.4" stroke-linecap="round" fill="none"/>',

palta:'<circle cx="60" cy="60" r="52" fill="#EEF6E4"/>'+
 '<path d="M60 16c14 0 25 13 25 29 0 6-2 11-3 16-2 8 1 13-2 22-3 8-11 13-20 13s-17-5-20-13c-3-9 0-14-2-22-1-5-3-10-3-16 0-16 11-29 25-29z" fill="#5E9637" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M60 25c10 0 18 10 18 21 0 5-2 9-3 14-2 8 1 12-1 19-2 6-8 10-14 10s-12-4-14-10c-2-7 1-11-1-19-1-5-3-9-3-14 0-11 8-21 18-21z" fill="#CFE08A" stroke="'+INK+'" stroke-width="2.2"/>'+
 '<ellipse cx="60" cy="68" rx="15" ry="17" fill="#8C5A2B" stroke="'+INK+'" stroke-width="2.4"/>'+
 '<path d="M52 60c2-4 6-6 9-6" stroke="#C08B4F" stroke-width="3" stroke-linecap="round" fill="none"/>',

avena:'<circle cx="60" cy="60" r="52" fill="#FBF1DF"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#E3C98E" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<ellipse cx="48" cy="51" rx="8" ry="4.4" fill="#F0E0B8" stroke="'+INK+'" stroke-width="1.9" transform="rotate(-16 48 51)"/>'+
 '<ellipse cx="70" cy="53" rx="8" ry="4.4" fill="#F0E0B8" stroke="'+INK+'" stroke-width="1.9" transform="rotate(12 70 53)"/>'+
 '<ellipse cx="59" cy="58" rx="7.5" ry="4.2" fill="#EDD9A8" stroke="'+INK+'" stroke-width="1.9" transform="rotate(-4 59 58)"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>',

lenteja:'<circle cx="60" cy="60" r="52" fill="#FBEDE2"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#C4652F" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<circle cx="47" cy="51" r="5.4" fill="#E08B4C" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<circle cx="61" cy="48" r="5.4" fill="#D9793C" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<circle cx="73" cy="53" r="5.4" fill="#E08B4C" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<circle cx="54" cy="58" r="5" fill="#D9793C" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<circle cx="67" cy="59" r="4.6" fill="#C4652F" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>',

pollo:'<circle cx="60" cy="60" r="52" fill="#FDF0E6"/>'+
 '<path d="M36 76c-5-2-10 0-12 5-1 4 1 7 4 8 0 4 3 7 7 7 5 0 8-4 7-9 3-2 4-5 3-8z" fill="#FBF7F0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/>'+
 '<path d="M72 22c13 0 23 11 23 25 0 10-5 18-13 23-6 4-9 7-13 12-6 7-17 7-23 0-4-5-5-11-3-17 2-5 2-9 0-14-4-12 4-24 16-25 4 0 7-2 9-4z" fill="#EFC396" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M66 36c6 1 11 6 12 12" stroke="#FFE2C4" stroke-width="3.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M50 64c5 4 12 5 18 3" stroke="#D29A69" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".8"/>',

atun:'<circle cx="60" cy="60" r="52" fill="#EAF2F7"/>'+
 '<ellipse cx="60" cy="74" rx="34" ry="12" fill="#9AA7B2" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<path d="M26 56v18M94 56v18" stroke="'+INK+'" stroke-width="2.6" stroke-linecap="round"/>'+
 '<ellipse cx="60" cy="56" rx="34" ry="12" fill="#C3CED7" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<ellipse cx="60" cy="56" rx="25" ry="8" fill="#E4A86A" stroke="'+INK+'" stroke-width="2.2"/>'+
 '<path d="M48 54h8M62 58h10M54 59h4" stroke="#B9763C" stroke-width="2.4" stroke-linecap="round"/>'+
 '<path d="M84 46c7-7 13-9 16-7 2 2 0 8-6 15" fill="#DCE4EA" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>',

platano:'<circle cx="60" cy="60" r="52" fill="#FDF6DC"/>'+
 '<path d="M30 40c0 26 16 46 40 46 10 0 17-3 20-7 2-3 1-6-3-6-18 0-35-14-39-33-1-5-4-7-9-7-6 0-9 3-9 7z" fill="#F4CE3E" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M34 37c3 22 18 38 38 40" stroke="#FFE785" stroke-width="3.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M30 40c-1-5-3-7-6-8" stroke="'+INK+'" stroke-width="2.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M90 79c4 1 6 3 7 6" stroke="'+INK+'" stroke-width="2.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M44 68c6 8 14 13 23 15" stroke="#D8A92C" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".8"/>',

yogur:'<circle cx="60" cy="60" r="52" fill="#F6EFFA"/>'+
 '<path d="M36 44h48l-5 42c-1 6-6 9-19 9s-18-3-19-9z" fill="#FBFBFD" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<ellipse cx="60" cy="44" rx="24" ry="7" fill="#FFFFFF" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<path d="M39 60c7 4 14 6 21 6s14-2 21-6l-3 26c-1 5-5 8-18 8s-17-3-18-8z" fill="#F0E4F6" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>'+
 '<circle cx="54" cy="42" r="4.6" fill="#D1537E" stroke="'+INK+'" stroke-width="2"/>'+
 '<circle cx="67" cy="43" r="4" fill="#B23A66" stroke="'+INK+'" stroke-width="2"/>'+
 '<path d="M80 36c6-9 11-13 14-11 3 2 2 8-3 16" fill="none" stroke="'+INK+'" stroke-width="2.4" stroke-linecap="round"/>',

whey:'<circle cx="60" cy="60" r="52" fill="#FBF0E4"/>'+
 '<path d="M34 46h52v38c0 8-9 13-26 13s-26-5-26-13z" fill="#E9EDF2" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<rect x="36" y="34" width="48" height="12" rx="4" fill="#D97A24" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<rect x="44" y="58" width="32" height="24" rx="3" fill="#F7F9FB" stroke="'+INK+'" stroke-width="2.2"/>'+
 '<path d="M50 66h20M50 74h13" stroke="#C3CED7" stroke-width="2.6" stroke-linecap="round"/>'+
 '<path d="M90 62c7 0 12 6 12 12s-5 12-12 12z" fill="#E0C79D" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>'+
 '<path d="M90 62v24" stroke="'+INK+'" stroke-width="2.4" stroke-linecap="round"/>',

carne:'<circle cx="60" cy="60" r="52" fill="#FBEBEA"/>'+
 '<path d="M44 28c16-5 34 0 43 13 8 12 6 29-5 39-9 8-23 11-35 8-13-4-22-15-23-28-1-14 7-28 20-32z" fill="#F3E8D8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M47 36c13-4 28 0 35 11 7 10 5 24-4 32-8 7-19 9-29 6-11-3-18-12-19-23-1-11 6-23 17-26z" fill="#C4524C" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>'+
 '<path d="M53 44c8-3 17-1 23 5" stroke="#E08A82" stroke-width="3.4" stroke-linecap="round" fill="none"/>'+
 '<path d="M50 62c6 2 12 2 17 0M56 72c6 1 11 0 15-2M66 54c4 1 7 3 9 6" stroke="#9B3A36" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".75"/>'
};

/* Los que se agregaron despues del primer grupo. Van sueltos y no dentro del
   objeto de arriba solo porque se fueron sumando con el tiempo. */
ILUS.garbanzo='<circle cx="60" cy="60" r="52" fill="#FBF4E4"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#D9B263" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<path d="M47 48c4 0 6 2 6 5s-2 6-6 6-6-3-6-6c0-2 1-3 2-4 0-2 1-3 4-1z" fill="#EBCB8A" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<path d="M61 44c4 0 6 2 6 5s-2 6-6 6-6-3-6-6c0-2 1-3 2-4 0-2 1-3 4-1z" fill="#F0D79E" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<path d="M74 50c4 0 6 2 6 5s-2 6-6 6-6-3-6-6c0-2 1-3 2-4 0-2 1-3 4-1z" fill="#EBCB8A" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

ILUS.tofu='<circle cx="60" cy="60" r="52" fill="#F7F4EA"/>'+
 '<path d="M30 52l24-13 36 10-24 14z" fill="#FFFDF4" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M30 52v22l36 11V63z" fill="#F3EFDE" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M66 63v22l24-14V49z" fill="#E7E1CA" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M38 60l8 2M38 68l8 2" stroke="#D5CEB4" stroke-width="2.4" stroke-linecap="round"/>'+
 '<path d="M74 60l8-5" stroke="#CFC7AC" stroke-width="2.4" stroke-linecap="round"/>';

ILUS.nuez='<circle cx="60" cy="60" r="52" fill="#F7EFE6"/>'+
 '<path d="M42 34c11-6 24-2 30 8 6 11 3 25-7 32-9 6-21 4-28-4-8-9-7-24 5-36z" fill="#C98B4B" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M50 38c8-3 16 0 20 7 4 8 2 18-5 23-7 5-15 3-20-3-6-7-5-18 5-27z" fill="#E6B377" stroke="'+INK+'" stroke-width="2.2"/>'+
 '<path d="M57 40c2 10 0 22-4 30M50 48c6 2 13 2 18-1M51 62c6 2 13 1 18-2" stroke="#A86B32" stroke-width="2.2" stroke-linecap="round" fill="none"/>'+
 '<ellipse cx="84" cy="78" rx="12" ry="9" fill="#8C5A2B" stroke="'+INK+'" stroke-width="2.4" transform="rotate(-20 84 78)"/>';

ILUS.quinoa='<circle cx="60" cy="60" r="52" fill="#F4F1E6"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#D8C9A0" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<circle cx="48" cy="50" r="3.4" fill="#EFE6C9" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<circle cx="58" cy="46" r="3.4" fill="#E3D5AE" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<circle cx="69" cy="50" r="3.4" fill="#EFE6C9" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<circle cx="53" cy="57" r="3.2" fill="#E3D5AE" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<circle cx="65" cy="58" r="3.2" fill="#EFE6C9" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

ILUS.arroz='<circle cx="60" cy="60" r="52" fill="#F6F4EE"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#F2EFE4" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<ellipse cx="49" cy="50" rx="5" ry="2.6" fill="#FFFFFF" stroke="'+INK+'" stroke-width="1.6" transform="rotate(-24 49 50)"/>'+
 '<ellipse cx="61" cy="47" rx="5" ry="2.6" fill="#FFFFFF" stroke="'+INK+'" stroke-width="1.6" transform="rotate(12 61 47)"/>'+
 '<ellipse cx="72" cy="52" rx="5" ry="2.6" fill="#FFFFFF" stroke="'+INK+'" stroke-width="1.6" transform="rotate(-8 72 52)"/>'+
 '<ellipse cx="56" cy="57" rx="4.6" ry="2.4" fill="#FBFAF6" stroke="'+INK+'" stroke-width="1.6" transform="rotate(20 56 57)"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#EDE3F0" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#DCCFE0" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

ILUS.fideo='<circle cx="60" cy="60" r="52" fill="#FDF6E4"/>'+
 '<ellipse cx="60" cy="56" rx="34" ry="12" fill="#F0D98E" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<path d="M36 52c7-7 16-9 24-5M44 46c7-5 16-5 23 0M52 42c6-3 13-3 19 1M62 50c7-4 15-3 21 2" stroke="#D9B85E" stroke-width="2.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M38 56c8-6 18-8 26-4M58 58c8-5 17-4 24 1" stroke="#E8CC79" stroke-width="2.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M26 56h68c0 20-15 33-34 33S26 76 26 56z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M35 70c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

ILUS.pan='<circle cx="60" cy="60" r="52" fill="#FBF0DF"/>'+
 '<path d="M26 58c0-16 15-26 34-26s34 10 34 26c0 15-13 24-34 24S26 73 26 58z" fill="#E3B472" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<path d="M34 54c6-5 15-8 26-8s20 3 26 8" stroke="#F0C98A" stroke-width="3.4" stroke-linecap="round" fill="none"/>'+
 '<path d="M44 40c2-4 5-6 8-6M60 36c3-3 7-4 10-3M74 42c3-2 6-2 9 0" stroke="'+INK+'" stroke-width="2.2" stroke-linecap="round" fill="none"/>';

ILUS.papa='<circle cx="60" cy="60" r="52" fill="#FAF3E4"/>'+
 '<path d="M38 36c12-7 28-6 38 3 9 9 10 24 2 34-8 11-24 15-36 9-13-6-18-21-13-33 2-6 5-10 9-13z" fill="#C99A5E" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M46 44c8-4 17-3 23 3" stroke="#E0BA87" stroke-width="3.4" stroke-linecap="round" fill="none"/>'+
 '<ellipse cx="50" cy="60" rx="3.4" ry="2.4" fill="#9B6E3C" transform="rotate(-20 50 60)"/>'+
 '<ellipse cx="68" cy="56" rx="3" ry="2.1" fill="#9B6E3C" transform="rotate(14 68 56)"/>'+
 '<ellipse cx="62" cy="72" rx="3.2" ry="2.2" fill="#9B6E3C" transform="rotate(-6 62 72)"/>';

ILUS.leche='<circle cx="60" cy="60" r="52" fill="#F2F6FA"/>'+
 '<path d="M44 34h32v14l6 9v39c0 4-3 6-8 6H46c-5 0-8-2-8-6V57l6-9z" fill="#FBFCFE" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M38 66h44" stroke="'+INK+'" stroke-width="2.3"/>'+
 '<path d="M38 66v30c0 4 3 6 8 6h28c5 0 8-2 8-6V66z" fill="#E6EFF7" stroke="'+INK+'" stroke-width="2.3" stroke-linejoin="round"/>'+
 '<path d="M44 34h32" stroke="'+INK+'" stroke-width="2.6" stroke-linecap="round"/>'+
 '<circle cx="60" cy="82" r="8" fill="#FFFFFF" stroke="'+INK+'" stroke-width="2.2"/>';

ILUS.queso='<circle cx="60" cy="60" r="52" fill="#FDF5DE"/>'+
 '<path d="M24 56l50-20 24 14v24l-24 12-50-6z" fill="#F2C94C" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M24 56l50 6 24-12M74 62v30" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round" fill="none"/>'+
 '<ellipse cx="42" cy="62" rx="6" ry="4.4" fill="#E0AE2C" stroke="'+INK+'" stroke-width="1.8"/>'+
 '<ellipse cx="60" cy="68" rx="5" ry="3.6" fill="#E0AE2C" stroke="'+INK+'" stroke-width="1.8"/>'+
 '<ellipse cx="86" cy="70" rx="4" ry="6" fill="#D9A92C" stroke="'+INK+'" stroke-width="1.8"/>';

ILUS.semilla='<circle cx="60" cy="60" r="52" fill="#F1F6E8"/>'+
 '<path d="M48 34c7 0 12 8 12 17s-5 16-12 16-12-7-12-16 5-17 12-17z" fill="#9BBF5C" stroke="'+INK+'" stroke-width="2.3" transform="rotate(-24 48 45)"/>'+
 '<path d="M74 40c7 0 12 8 12 17s-5 16-12 16-12-7-12-16 5-17 12-17z" fill="#B4D06F" stroke="'+INK+'" stroke-width="2.3" transform="rotate(20 74 51)"/>'+
 '<path d="M60 64c7 0 12 8 12 17s-5 16-12 16-12-7-12-16 5-17 12-17z" fill="#8FB150" stroke="'+INK+'" stroke-width="2.3" transform="rotate(-6 60 75)"/>'+
 '<path d="M44 40c2 5 2 11 0 16M70 46c2 5 2 11 0 16M56 70c2 5 2 11 0 16" stroke="#6F8F3C" stroke-width="1.9" stroke-linecap="round" fill="none"/>';

export { INK, ILUS };
