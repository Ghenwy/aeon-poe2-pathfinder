'use strict';
// Research references, patch caveats and disconfirming observations in docs/fuentes-cartografia.md.
const PatternCatalog=(()=>{
  const {orient,opening,compass,across}=typeof module==='undefined'?Navigation:require('./navigation');
  const yes={yes:'Sí'};
  const flag=(key,label)=>[key,label,yes];
  const zones=[
    {
      id:'cemetery',en:"Cemetery of the Eternals",act:1,name:'Cementerio de los eternos',goal:'Las dos entradas',
      source:'g1_7 · Definitiv Guide · Mobalytics · campo',
      questions:[flag('control','Veo un punto de control o un libro'),
        flag('tomb','Leo «Tumba de la consorte»'),flag('mausoleum','Leo «Mausoleo del pretor»')],
      hint:'Desde el transportador revisa los entrantes del borde. Busca también un recinto vallado en el interior. El orden de las tumbas cambia.',
      advice:s=>{
        if(s.tomb&&s.mausoleum)return 'Ambas entradas localizadas. Comprueba los dos fragmentos antes de volver a la puerta de Lachlann.';
        if(s.tomb)return 'Tumba localizada. Busca el rótulo del Mausoleo en los tramos sin explorar. No tiene por qué estar enfrente.';
        if(s.mausoleum)return 'Mausoleo localizado. Para la Tumba revisa también los recintos vallados interiores.';
        if(s.control)return 'Comprueba si hay un rótulo de entrada. Hay controles sin tumba y libros alejados de los accesos.';
      }
    },
    {
      id:'mausoleum',en:"Mausoleum of the Praetor",act:1,name:'Mausoleo del pretor',goal:'Draven',
      source:'g1_8 · Definitiv Guide · Mobalytics',
      origin:'desde la rueda',
      questions:[['entry','Desde la rueda de cuatro salidas, ¿dónde queda la entrada de la zona?',compass],opening],
      candidates:across,
      hint:'Localiza la sala circular y recuerda por dónde entraste. La posición de la tumba exterior no sirve aquí.',
      blocked:'Vuelve a la rueda. Explora las salidas laterales y comprueba el contorno de las salas.',
      advice:()=> 'Prueba el paso opuesto desde la rueda. Busca el contorno de la sala de Draven. Si no encaja, prueba un lateral.'
    },
    {
      id:'tomb',en:"Tomb of the Consort",act:1,name:'Tumba de la consorte',goal:'Asinia',
      source:'g1_9 · Definitiv Guide · Mobalytics · campo',
      questions:[flag('nook','Distingo un entrante inicial'),flag('break','Veo un hueco en la pared lisa'),
        flag('twice','Veo dos rótulos del Cementerio')],
      hint:'Compara el corredor central con los laterales. La sala puede quedar en el interior.',
      advice:s=>s.twice?'Usa el transportador para distinguir la entrada. Si la misión pide regresar, comprueba el otro acceso al Cementerio.':
        s.break?'Comprueba el hueco antes de seguir el muro. Si no lleva a la sala, vuelve al corredor central.':
        s.nook&&'Explora primero el lado del entrante. Si el muro sigue liso y sin accesos, revisa las salas interiores.'
    },
    {
      id:'hunt',en:"Hunting Grounds",act:1,name:'Terrenos de caza',goal:'Villafrey y el cuervo',
      source:'g1_11 · Mobalytics I',
      questions:[flag('first','Veo el rastro de sangre'),flag('second','Veo un poste con señales')],
      hint:'Recorre los bordes. Busca sangre, un poste o el acceso a Villafrey. El ritual central es otra referencia.',
      advice:s=>s.first&&s.second?'Las huellas apuntan al cuervo y la señal a las granjas. Para Villafrey revisa los demás extremos.':
        s.first?'Sigue las huellas hacia el paso estrecho del cuervo. Si se pierden, vuelve al borde.':
        s.second&&'La señal sugiere el camino a las granjas. Si buscas espíritu, comprueba los otros extremos para Villafrey.'
    },
    {
      id:'wood',en:"The Grelwood",act:1,name:'El bosque singular',goal:'Accesos del bosque',
      source:'g1_4 · Mobalytics I',
      questions:[flag('first','Veo el río'),flag('second','Veo setas naranjas')],
      hint:'Identifica primero un punto de interés. Comprueba los ramales diagonales cercanos antes de cruzar toda la zona.',
      advice:s=>s.first&&s.second?'Distingue ambos ramales. Para las púas sigue el río. Para el Enredo comprueba las setas.':
        s.first?'Sigue el río y comprueba el rótulo de El valle rojo.':
        s.second&&'Comprueba si hay un paso hacia El enredo sombrío entre las setas.'
    },
    {
      id:'red',en:'The Red Vale',act:1,name:'El valle rojo',goal:'Tres altares',
      source:'g1_5 · Mobalytics I',
      questions:[flag('loop','Ya recorrí el perímetro'),flag('river','He comprobado el río interior'),
        flag('three','Encontré los tres altares')],
      hint:'Toma el transportador como referencia. Recorre el borde hasta volver a un cruce conocido. Dos altares no fijan la posición del tercero.',
      advice:s=>s.three?'Comprueba el objetivo de las púas antes de volver al bosque.':
        s.loop&&s.river?'Revisa ramales sin explorar entre el río y el borde. Descarta el recorrido si no encaja.':
        s.loop?'Busca junto al río de sangre en el interior. Un altar puede quedar fuera de la vuelta exterior.':
        s.river&&'Prueba ahora el perímetro. Usa cada cruce conocido para evitar repetir un tramo.'
    },
    {
      id:'farms',en:'Ogham Farmlands',act:1,name:'Tierras de cultivo de Ogham',goal:'Laúd de Una y salida al pueblo',
      source:'g1_13_1 · Mobalytics I',
      questions:[['entry','¿Dónde queda la entrada?',{NE:'Arriba a la derecha',SE:'Abajo a la derecha'}],
        opening,flag('carts','Veo carros bloqueando el paso junto a una casa larga')],
      candidates:across.filter(c=>['NE','SE'].includes(c.entry)),
      hint:'Busca el camino que cruza los campos. Una intersección en T por sí sola no distingue el desvío de Una.',
      advice:()=> 'Prueba el paso hacia el borde opuesto. Antes de salir, busca los carros junto a una casa larga.',
      detour:s=>s.carts&&'Rodea la casa larga y comprueba la caja del laúd. Si no está, vuelve al cruce y busca otra combinación de casa y carros.'
    },
    {
      id:'vastiri',en:"Vastiri Outskirts",act:2,name:'Alrededores del Vastiri',goal:'Cañón de acceso al jefe',
      source:'g2_1 · Mobalytics II · Definitiv Guide',
      questions:[['entry','¿Cómo sales del poblado?',{NE:'Arriba a la derecha',NO:'Arriba a la izquierda'}],
        ['edge','¿Hacia dónde se abre el borde del transportador?',{NE:'Arriba a la derecha',NO:'Arriba a la izquierda'}],
        opening],
      // Two independent questions about the first stretch, not a census of layouts.
      candidates:['NE','NO'].flatMap(pass=>[{entry:pass,pass},{edge:pass,pass}]),
      hint:'Compara el camino del poblado con el borde del transportador. Si discrepan, busca el cañón sin asumir un lado.',
      advice:s=>'Mantén la pared a tu '+(s.entry==='NE'?'derecha':'izquierda')+' al salir. Busca un recodo en ángulo recto de anchura regular. Si no aparece, revisa el otro lado.'
    },
    {
      id:'quarry',en:"Mawdun Quarry",act:2,name:'Cantera Mawdun',goal:'Mina Mawdun',
      source:'g2_10_1 · Mobalytics II',
      questions:[flag('open','Ya crucé a la segunda explanada'),flag('bridge','Veo otro puente y un control')],
      hint:'Busca un puente que conecte dos espacios amplios. Si acaba en un callejón, retrocede.',
      advice:s=>s.open&&(s.bridge?'Comprueba el rótulo de la Mina al otro lado. Si falta, vuelve a la explanada.':
        'Busca el siguiente puente junto a un punto de control.')
    },
    {
      id:'titans',en:"Valley of the Titans",act:2,name:'Valle de los titanes',goal:'La gruta del titán',
      source:'g2_6 · Mobalytics II',
      questions:[flag('edge','Ya recorrí el borde exterior'),flag('seals','Activé los tres sellos')],
      hint:'Busca los tres sellos por el perímetro. El transportador y el medallón son referencias de otro objetivo.',
      advice:s=>s.seals?'Busca el acceso a la gruta. Si sigue cerrado, comprueba los sellos.':
        s.edge&&'Si falta un sello, recorre el borde interior del cañón inaccesible.'
    },
    {
      id:'keth',en:"Keth",act:2,name:'Keth',goal:'Kabala y La ciudad perdida',
      source:'g2_4_1 · Mobalytics II',
      questions:[flag('first','Veo un edificio curvo'),flag('second','Veo un control junto al edificio')],
      hint:'Comprueba las esquinas de la parte central. Busca una construcción redondeada semienterrada.',
      advice:s=>s.first&&s.second?'Inspecciona la entrada cercana a Kabala. Para seguir el acto busca el rótulo de La ciudad perdida.':
        s.first?'Recorre el contorno del edificio para buscar un control.':
        s.second&&'Comprueba el edificio y el acceso antes de asumir que has encontrado a Kabala.'
    },
    {
      id:'lost',en:"The Lost City",act:2,name:'La ciudad perdida',goal:'Santuarios enterrados',
      source:'g2_4_2 · Mobalytics II',
      questions:[flag('first','Ya crucé el puente en V'),flag('second','Veo un contorno con forma de alas')],
      hint:'Busca el puente en V en un extremo del primer recinto. Si no está, comprueba el otro extremo.',
      advice:s=>s.first&&s.second?'Comprueba el rótulo de Santuarios enterrados en el hueco entre las alas. Si falta, revisa la siguiente esquina.':
        s.first?'Recorre las esquinas del segundo recinto, empezando por las más alejadas de la entrada de la zona.':
        s.second&&'Comprueba primero si ya estás en el segundo recinto. La silueta sola no identifica la puerta.'
    },
    {
      id:'marsh',en:"Sandswept Marsh",act:3,name:'Ciénaga de arena',goal:'Campamento del zigurat',
      source:'g3_1 · Mobalytics III',...orient('la entrada','la entrada al campamento')
    },
    {
      id:'jungle',en:"Jungle Ruins",act:3,name:'Ruinas de la jungla',goal:'Yermo infestado',
      source:'g3_3 · Mobalytics III',...orient('el acceso desde el campamento','la salida al Yermo infestado')
    },
    {
      id:'barrens',en:"Infested Barrens",act:3,name:'Yermo infestado',goal:'Humedales de las quimerinas',
      source:'g3_2_1 · Mobalytics III · PoE2DB',
      questions:[flag('first','Veo un puente largo'),flag('second','Leo «Humedales de las quimerinas»')],
      hint:'Recorre el perímetro y comprueba los nombres de las salidas. Las guías anteriores difieren en los ramales.',
      advice:s=>s.first&&s.second?'Prioriza el rótulo de los Humedales sobre la forma del puente.':
        s.first?'No identifiques los Humedales por el puente. Comprueba el rótulo antes de cruzar.':
        s.second&&'Acceso identificado. Busca el paso al taller de Jiquani en los Humedales.'
    },
    {
      id:'wetlands',en:"Chimeral Wetlands",act:3,name:'Humedales de las quimerinas',goal:'Taller de máquinas de Jiquani',
      source:'g3_5 · Mobalytics III',
      questions:[flag('first','Veo el templo de Caos'),flag('second','Encontré la arena')],
      hint:'Sigue el perímetro hasta encontrar la arena o el templo. La orientación de la puerta no indica desde qué lado llegar.',
      advice:s=>s.first&&s.second?'Para el taller, vuelve a la arena y comprueba la salida. El templo es un desvío.':
        s.first?'El templo es otro acceso. Prueba el resto del borde para hallar la arena.':
        s.second&&'Comprueba el paso al taller después de la arena.'
    },
    {
      id:'kin',en:"Isle of Kin",act:4,name:'Isla del clan',goal:'Madrigueras volcánicas',
      source:'g4_1_1 · Mobalytics IV',...orient('el muelle','las Madrigueras volcánicas')
    },
    {
      id:'warrens',en:"Volcanic Warrens",act:4,name:'Madrigueras volcánicas',goal:'Sala del jefe',
      source:'g4_1_2 · Mobalytics IV',
      questions:[flag('dead','El túnel se corta')],
      hint:'Busca un túnel que avance hacia el extremo contrario a la entrada. Los recodos impiden fijar un rumbo recto.',
      advice:s=>s.dead&&'Regresa a la última bifurcación y prueba otra galería hacia el fondo.'
    },
    {
      id:'eye',en:"Eye of Hinekora",act:4,name:'El ojo de Hinekora',goal:'Salones de los muertos',
      source:'g4_4_1 · Mobalytics IV',
      questions:[flag('first','He superado las tres salas'),flag('second','Veo la bifurcación')],
      hint:'Sigue el corredor y comprueba las tres salas de desafío antes de elegir una rama.',
      advice:s=>s.first&&s.second?'Inspecciona la sala silenciosa antes de tomar la otra rama hacia los Salones. Comprueba los rótulos.':
        s.first?'Busca el cruce al terminar la tercera sala.':
        s.second&&'Verifica que se trata del cruce posterior al tercer desafío.'
    },
    {
      id:'halls',en:"Halls of the Dead",act:4,name:'Salones de los muertos',goal:'Tótems y Yama',
      source:'g4_4_2 · Mobalytics IV',
      questions:[flag('first','Encontré un tótem'),flag('second','Ya revisé los tres tótems')],
      hint:'Explora las esquinas siguiendo un mismo muro. Si se interrumpe, vuelve al borde exterior.',
      advice:s=>s.first&&s.second?'Busca a Yama. Comprueba el objetivo de misión antes de salir.':
        s.first?'Continúa por la misma pared hasta la siguiente esquina.':
        s.second&&'Comprueba el acceso a Yama y después a la prueba de los ancestros.'
    },
    {
      id:'plaza',en:"Plaza of Patrons",act:5,name:'Plaza de los patrones',goal:'Panteón eterno',
      source:'PoE2DB · RaidDEx V',
      questions:[['sign','¿Qué rótulo ves?',{arena:'La gran arena',pantheon:'Panteón eterno'}]],
      hint:'Desde Las cisternas busca la salida al Panteón. La arena es un desvío.',
      advice:s=>s.sign==='arena'?'Regresa a la plaza si quieres seguir la historia. Busca el otro acceso.':
        s.sign&&'Entra al Panteón. Busca el templo de Inocencia antes de continuar hacia las tumbas.'
    },
    {
      id:'pantheon',en:"Eternal Pantheon",act:5,name:'Panteón eterno',goal:'Templo de Inocencia',
      source:'PoE2DB · RaidDEx V',
      questions:[flag('ring','Veo ocho estatuas en círculo'),flag('temple','Ya hablé con Inocencia')],
      hint:'Busca el templo. Un círculo de estatuas identifica un desvío opcional.',
      advice:s=>s.temple?'Comprueba el objetivo de misión y busca Las Tumbas Santificadas.':
        s.ring&&'El cofre del centro es opcional. Vuelve al camino del templo para continuar.'
    },
    {
      id:'slums',en:"Slums of Theopolis",act:5,name:'Las barriadas de Teópolis',goal:'Las cisternas',
      source:'PoE2DB · RaidDEx V',
      questions:[flag('first','Veo El escondite'),flag('second','Leo «Las cisternas»')],
      hint:'Busca la salida a Las cisternas. El acceso a El escondite vuelve al núcleo.',
      advice:s=>s.first&&s.second?'Elige Las cisternas para avanzar hacia la plaza.':
        s.first?'Es la vuelta al núcleo. Comprueba otros accesos.':
        s.second&&'Entra en Las cisternas y busca la rueda de agua.'
    },
    {
      id:'cisterns',en:"The Cisterns",act:5,name:'Las cisternas',goal:'Plaza de los patrones',
      source:'PoE2DB · RaidDEx V',
      questions:[flag('first','Veo la rueda de agua'),flag('second','Encontré la salida a la plaza')],
      hint:'Busca la rueda de agua y revisa el objetivo de los nidos antes de salir hacia la plaza.',
      advice:s=>s.first&&s.second?'Comprueba el estado de los nidos y del jefe antes de tomar la salida a la plaza.':
        s.first?'Comprueba los nidos de la rueda y luego la misión del jefe.':
        s.second&&'Si te queda la misión de los nidos, revisa la rueda antes de salir.'
    },
    {
      id:'hallowed',en:"The Hallowed Tombs",act:5,name:'Las Tumbas Santificadas',goal:'Los jardines de Cecilia',
      source:'PoE2DB · RaidDEx V',
      questions:[flag('first','Veo la Cripta infestada'),flag('second','Encontré los jardines')],
      hint:'Distingue el acceso a los jardines del desvío a la cripta.',
      advice:s=>s.first&&s.second?'Para continuar elige los jardines. Para el objetivo opcional visita primero la cripta.':
        s.first?'La cripta es un desvío. Regresa a las tumbas al terminar.':
        s.second&&'Los jardines continúan la campaña. Comprueba si quieres hacer antes el desvío.'
    },
    {
      id:'expanse',en:"Corrupted Expanse",act:6,name:'Terreno corrupto',goal:'El sueño de Oriana',
      source:'PoE2DB · PoE2 Forge VI',
      questions:['Doryani','Tavakai','Asala'].map(name=>flag(name,'Ya liberé a '+name)),
      hint:'Busca al Encapuchado junto al transportador central y revisa los accesos a los sueños.',
      advice:s=>{
        if(!Object.keys(s).length)return;
        const missing=['Doryani','Tavakai','Asala'].filter(name=>!s[name]);
        return missing.length?'Comprueba los rescates pendientes de confirmar aquí ('+missing.join(', ')+'). Tras cada sueño vuelve al Terreno corrupto.':
          'Vuelve al Encapuchado y comprueba si se abre el sueño de Oriana. Si sigue cerrado, revisa los diálogos de los rescates.';
      }
    },
    {
      id:'oriana',en:"Oriana's Dream",act:6,name:'El sueño de Oriana',goal:'Dominio de la bestia',
      source:'PoE2DB · PoE2 Forge VI',
      questions:[flag('free','Ya liberé a Oriana')],
      hint:'Busca a Oriana y completa el encuentro. La entrada del sueño no determina el camino interior.',
      advice:s=>s.free&&'Revisa el objetivo de misión y localiza el paso al Dominio de la bestia.'
    },
    {
      id:'doryani',en:"Doryani's Dream",act:6,name:'El sueño de Doryani',goal:'Liberar a Doryani',
      source:'PoE2DB · PoE2 Forge VI',
      questions:[flag('first','Veo una plataforma circular'),flag('second','Veo pilares de cristal rojo')],
      hint:'Busca una plataforma circular en las ruinas vaal.',
      advice:s=>s.first&&s.second?'Posible sala del encuentro. Al terminar habla con Doryani y vuelve al Terreno corrupto.':
        s.first?'Mira si hay pilares rojos en el borde.':
        s.second&&'Comprueba si los pilares rodean una plataforma circular.'
    },
    {
      id:'tavakai',en:"Tavakai's Dream",act:6,name:'El sueño de Tavakai',goal:'Liberar a Tavakai',
      source:'PoE2DB · PoE2 Forge VI',
      questions:[flag('first','Pasé el santuario'),flag('second','Veo una arena de madera')],
      hint:'Desde el muelle nevado busca el santuario entre las construcciones de madera.',
      advice:s=>s.first&&s.second?'Comprueba el encuentro de Tavakai. Habla con él antes de regresar.':
        s.first?'Comprueba el acceso a la arena tras el santuario.':
        s.second&&'Busca el borde decorado con cráneos. Comprueba el objetivo.'
    },
    {
      id:'asala',en:"Asala's Dream",act:6,name:'El sueño de Asala',goal:'Liberar a Asala',
      source:'PoE2DB · PoE2 Forge VI',
      questions:[flag('first','Veo estatuas doradas'),flag('second','Llegué a un patio blanco')],
      hint:'Sigue las terrazas de mármol sobre el agua y busca un patio blanco.',
      advice:s=>s.first&&s.second?'Comprueba el encuentro de Asala. Tras hablar con ella revisa los rescates en el Terreno corrupto.':
        s.first?'Las estatuas señalan el jardín. Busca la transición desde las terrazas al patio.':
        s.second&&'Comprueba el objetivo de Asala antes de abandonar el patio.'
    }
  ];
  return zones.map(zone=>({revision:1,disabled:false,...zone,
    questions:[...zone.questions,flag('reject','No coincide con mi mapa')]}));
})();
if(typeof module!=='undefined')module.exports=PatternCatalog;
