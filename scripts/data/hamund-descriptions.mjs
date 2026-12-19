/**
 * Descripciones completas en español (ambientación, efecto mecánico y notas de Hamund)
 * para las 247 hierbas y hongos de Hamund's Herbalism Handbook, Plants & Fungi of the Realms, The Barovian Plant Companion y A Botanical Guide to Barovia.
 */
export const HAMUND_DESCRIPTIONS = {
  nofallLeaves: {
    lore: "Tras una tormenta de nieve solo se ve un manto blanco, salvo por los parches verde brillante que delatan al arbusto antihundimiento y sus hojas vellosas. Secreta un aceite hidrofóbico para desprender la nieve que le impediría hacer la fotosíntesis; al frotarlo en las suelas, altera la tensión superficial de la nieve y permite que soporte mucho más peso.",
    effect: "Como parte del uso de esta hierba, debes frotarla en las suelas de tu calzado (o en los pies si caminas descalzo). Durante 8 horas tras usarla, no te hundes en la nieve profunda."
  },
  iceVine: {
    lore: "Es raro hallar enredaderas en el ártico, pues el frío no favorece estructuras acuosas y flexibles. La enredadera helada supera esto creciendo junto a estalactitas de hielo y poseyendo la insólita propiedad de ser inmune a la temperatura exterior, por lo que se usa para refrigerar o como lecho fresco en verano.",
    effect: "Este tramo de enredadera de 10 pies permanece helado sin importar la temperatura ambiental."
  },
  coldBrush: {
    lore: "Un arbusto muy resistente cubierto de diminutas hojas azules parecidas a pelos. Cada hoja está rematada por una savia aislante que se enfría gradualmente durante el invierno para proteger la planta. Al frotarla sobre la piel, transmite una sensación gélida y la tiñe de azul.",
    effect: "Como parte del uso de esta hierba, debes frotarla sobre tu piel expuesta mientras la preparas. Durante las siguientes 4 horas, tu piel se vuelve azul pálido y helada al tacto. Esto no altera tu temperatura corporal real."
  },
  iceMint: {
    lore: "Siendo la menta una de las especies más invasoras del mundo, no sorprende que haya llegado incluso a las tierras más gélidas. Esta variedad posee un toque mágico que alberga un ligero poder glacial en su interior, transmitiéndolo a quien la mastica el tiempo suficiente.",
    effect: "Durante 8 horas tras usar esta hierba, tu aliento es siempre visible, huele a menta refrescante y es lo bastante frío como para formar escarcha sobre los objetos sobre los que exhalas."
  },
  thawBud: {
    lore: "En flor tienen grandes pétalos púrpura en forma de estrella y son de las primeras en abrirse al deshielo gracias a una solución salina que derrite la nieve a su alrededor. Algunos racimos nunca llegan a florecer y permanecen en brote, lo cual resulta muy útil para abrirse paso entre hielo o nieve espesa con rapidez.",
    effect: "Esta hierba contiene 1d6 cargas, correspondientes al número de brotes recogidos. Como acción, puedes gastar 1 carga para aplastar un brote y frotar su secreción sobre un tramo de hielo o nieve, derritiendo un área de hasta 5 pies cuadrados y 1 pulgada de grosor."
  },
  jingleBerries: {
    lore: "Pequeñas bayas amarillas parecidas a campanillas que crecen en arbustos árticos. Son comestibles y sabrosas, pero sus semillas estallan al contacto con los ácidos digestivos y liberan fragmentos inofensivos pero sorprendentemente sonoros que tintinean con cada movimiento.",
    effect: "Esta hierba contiene 1d4 cargas. Como acción, puedes gastar 1 carga para comer una baya. Durante los siguientes 10 minutos, produces un tintineo audible cada vez que das un paso.",
    note: "«Una vez viví la experiencia surrealista de comer un puñado de estas frutas con el té de la tarde, instantes antes de que me emboscara un remorhaz. Aunque logré rechazarlo, la heroicidad del momento quedó bastante mermada por el absurdo tintineo que hacía al rodar fuera de peligro.» — Hamund"
  },
  icestoneTrunk: {
    lore: "La madera petrificada surge cuando un árbol caído queda sepultado y sus tejidos son reemplazados por minerales. En casos excepcionales en entornos helados —sobre una línea ley o tocado por una dríada— la magia se filtra en la madera cristalizada, creando troncos de piedrahelada que al afilar un arma la imbuyen de hielo implacable.",
    effect: "Como parte del uso de esta hierba, debes usarla para afilar un arma cuerpo a cuerpo cortante o perforante, o hasta 10 piezas de munición cortante o perforante. Durante 4 horas, el arma o munición se considera mágica y, al impactar a una criatura, esta debe superar una salvación de Constitución CD 17 (las criaturas con resistencia o inmunidad al frío la superan automáticamente). Si falla, su velocidad se reduce a la mitad y tiene desventaja en salvaciones de Destreza durante 1 minuto; si falla por 5 o más, además queda apresada y no puede realizar reacciones. Puede repetir la salvación al final de cada uno de sus turnos para terminar el efecto. Puede usarse hasta 6 veces antes de perder su magia."
  },
  magicMistletoe: {
    lore: "Variedad de muérdago que crece en zonas de alta concentración mágica; se dice que fue creada por una dama feérica despechada para maldecir a su esposo adúltero, que se creía invulnerable a todo daño pero olvidó el humilde muérdago. Cultivó sus bayas hasta obtener un veneno que anuló sus protecciones mágicas.",
    effect: "Al preparar esta hierba, debes cubrir con su jugo un arma cuerpo a cuerpo o hasta 10 piezas de munición. Durante las siguientes 4 horas, cualquier criatura impactada por esa arma o munición debe superar una salvación de Constitución CD 18 o quedar Envenenada durante 1 minuto. Mientras esté envenenada así, pierde todas sus resistencias al daño."
  },
  icicleMoss: {
    lore: "En el permafrost, los carámbanos duran tanto que sostienen colonias de musgo gris acerado que se alimentan de microbios atrapados en el hielo. Por su adaptación, este musgo irradia un aura gélida constante que puede transferirse al filo de un arma.",
    effect: "Esta hierba puede aplicarse a un arma cuerpo a cuerpo o hasta 10 piezas de munición. El arma recubierta se considera mágica e inflige 1d8 de daño de frío adicional en su primer impacto con éxito de cada turno. El efecto dura 1 hora."
  },
  goldenPine: {
    lore: "Un hermoso pino de agujas doradas como el sol sobre la tundra. Se dice que fue creado por Bahamut como obsequio para quienes debían abatir dragones malvados: la resina de su tronco contiene una enzima que reacciona violentamente con la queratina de las escamas dracónicas y las ablanda.",
    effect: "Como acción, puedes cubrir un arma cuerpo a cuerpo o hasta 10 piezas de munición con la resina de esta planta. Durante 1 hora, cada vez que impactes con ella a una criatura de tipo dragón, esta debe superar una salvación de Constitución CD 15 o todos los ataques contra ella tendrán ventaja hasta el inicio de tu siguiente turno."
  },
  glacierBranch: {
    lore: "Aunque parece una rama ordinaria cubierta de escarcha, su madera se ha transmutado en hielo vivo tras absorber frío mágico extremo, como el aliento de un dragón blanco. Su savia granulosa se expande y solidifica al instante al tocar el aire, permitiendo levantar refugios o barricadas improvisadas.",
    effect: "Como acción, puedes partir la punta de esta rama para liberar su savia y crear hasta 20 pies cuadrados de hielo sólido de al menos 1 pie de grosor en una configuración contigua dentro de tu alcance durante tu turno. El hielo actúa como hielo normal y se derrite con el calor; tiene CA 12, 30 puntos de golpe, vulnerabilidad al fuego e inmunidad al daño psíquico y de veneno."
  },
  aurilsHair: {
    lore: "Llamada así por la diosa del frío, esta planta con aspecto de carámbanos emergiendo del suelo pierde todo su verdor en invierno y deja solo un tallo azul gélido y afilado capaz de absorber y dispersar el frío a su alrededor.",
    effect: "Como acción, puedes clavar este tallo en el suelo para cubrir de una fina capa de hielo todo el terreno a 20 pies de ti, convirtiéndolo en terreno difícil durante 10 minutos (o la mitad en un entorno caluroso). Puede usarse así hasta 3 veces antes de agotar su energía."
  },
  blubberBulb: {
    lore: "Flor baja de pétalos amarillo grisáceos que sobrevive en entornos gélidos gracias al espeso aceite similar a la grasa que acumula en su bulbo. Ese mismo aceite protege la piel contra daños por contacto en combate cuerpo a cuerpo.",
    effect: "Tras usar esta hierba, quedas cubierto por una gruesa capa de aceite graso durante 4 horas. Durante ese tiempo, eres inmune a cualquier daño de frío, fuego, veneno o ácido que sufrirías al tocar a un objetivo o al golpearlo con un ataque de arma cuerpo a cuerpo."
  },
  yetiBrush: {
    lore: "Hierba blanca en mechones casi invisible sobre la nieve. Sus tallos poseen una cresta especial que corta la nieve como una cuchilla, por lo que las comunidades árticas la envuelven alrededor de botas y guantes para desplazarse mejor.",
    effect: "Puedes emplear 1 minuto en envolver tus manos y pies con esta hierba. Si lo haces, no sufres penalización a tu velocidad al moverte por terreno nevado o helado y tienes ventaja al trepar superficies cubiertas de hielo o nieve."
  },
  rimemoss: {
    lore: "Variedad de musgo blanco puro que solo crece en temperaturas gélidas, formando mantos mullidos sobre troncos y ramas en simbiosis con los árboles para protegerlos del invierno. Las tribus árticas lo cosechan por su capacidad aislante.",
    effect: "Puedes emplear 10 minutos en forrar tus ropas con musgo de escarcha. Si lo haces, superas automáticamente cualquier salvación de Constitución para resistir los efectos negativos de entornos y climas fríos."
  },
  ashfreeBirch: {
    lore: "Al contrario que otros abedules famosos por arder largo tiempo, la corteza del abedul sin ceniza desaparece en una nube de vapor al exponerse al calor debido a los diminutos cristales de hielo en sus células, actuando como un eficaz aislante térmico.",
    effect: "Puedes emplear 10 minutos en colocar láminas de esta corteza bajo tu armadura y ropas. Mientras la lleves, absorbe hasta 30 puntos de daño de fuego en tu lugar antes de consumirse por completo (cualquier exceso se transfiere a ti). Puedes retirarla dedicando 1 minuto a despegarla."
  },
  frozenFuel: {
    lore: "Planta blanca y bulbosa de las praderas heladas que almacena una resina extremadamente inflamable y pegajosa para sobrevivir hasta el verano. Los pueblos árticos la usan desde como yesca hasta como bomba incendiaria improvisada.",
    effect: "Puedes arrojar esta hierba como ataque de arma a distancia a un punto visible a 20 pies, haciendo estallar el bulbo. Todas las criaturas a 5 pies del punto deben superar una salvación de Destreza CD 15 o quedar cubiertas de resina pegajosa e inflamable, volviéndose vulnerables al daño de fuego. Una criatura cubierta o una adyacente puede usar su acción para limpiar la resina y terminar el efecto."
  },
  crystalFruit: {
    lore: "Fruto azul hielo cuyo jugo congela a cualquier criatura que lo ingiera. Está pensado para inmovilizar insectos durante el invierno hasta el deshielo primaveral, aunque en criaturas más grandes solo forma una fina coraza de hielo.",
    effect: "Puedes usar tu acción para comer este fruto. Durante los siguientes 10 minutos, tu cuerpo queda recubierto por una fina capa de hielo que eleva tu CA a 15 si era inferior, pero tu velocidad de movimiento se reduce a la mitad."
  },
  winterlightBloom: {
    lore: "Dicen los aventureros que si los desiertos tienen oasis, los campos de nieve tienen la flor luz invernal. Esta planta azul polvo similar a un loto contiene una sal que, al mezclarse con la nieve, genera una fuente de calor agradable y duradera.",
    effect: "Obtienes resistencia al daño de frío durante 4 horas tras usar esta hierba."
  },
  pineconeOfCold: {
    lore: "Estas peculiares piñas albergan un gas que provoca una violenta reacción endotérmica al tocar la nieve, congelándose al instante. Si hallas una sin detonar, un golpe seco la convierte en una granada gélida.",
    effect: "Como acción, puedes arrojar esta piña hasta 20 pies para que estalle al impacto. Todas las criaturas a 5 pies deben hacer una salvación de Constitución CD 15, sufriendo 4d6 de daño de frío si fallan o la mitad si la superan."
  },
  everfrostRoot: {
    lore: "Antes de la deriva continental existían raíces de árboles milenarios que aún yacen congeladas bajo la tundra, habiendo absorbido durante eras la esencia misma del frío para quienes sepan canalizarla.",
    effect: "Puedes usar esta hierba como foco arcano al lanzar tus conjuros. Mientras sea tu foco arcano, siempre que saques un 1 o un 2 en un dado de daño de frío de un conjuro que lances, puedes volver a tirar ese dado y debes usar el nuevo resultado."
  },
  basilisksAppetiser: {
    lore: "Raíz nudosa que crece en cuevas profundas donde los basiliscos dejan sus excrementos. Sus bacterias simbióticas alteran temporalmente el sistema digestivo para procesar minerales y rocas como alimento, salvando la vida a muchos supervivientes de derrumbes.",
    effect: "Esta hierba tiene 1d4 cargas. Al usarla gastas 1 carga y durante las siguientes 24 horas puedes comer y digerir rocas (1 libra de piedra equivale a la nutrición de un día completo), aunque no mejora ni su sabor ni su textura.",
    note: "«Tras una avalancha catastrófica estuve casi un mes subsistiendo a base de rocas gracias a esta hierba. Comerlas era sin duda desagradable, pero lo peor llegaba a la hora de expulsarlas…» — Hamund"
  },
  soopaMushroom: {
    lore: "Seta roja y blanca con dos motas negras en el tallo que parecen ojos, bautizada por su descubridor Soopa Mah'reyo. Contiene un gas mágico que hincha el cuerpo al comerla, aunque escapa al primer golpe.",
    effect: "Como acción, puedes comer esta hierba para crecer una categoría de tamaño durante 4 horas o hasta que sufras daño (si no hay espacio suficiente para tu nuevo tamaño, vuelves a la normalidad y la hierba se desperdicia)."
  },
  glowmoss: {
    lore: "Musgo sencillo y ubicuo que emite un tenue resplandor azulado constante gracias a bacterias simbióticas. Apilado en grandes cantidades proporciona una iluminación inquietante pero práctica.",
    effect: "Esta hierba emite luz tenue en un radio de 5 pies a su alrededor."
  },
  compassRose: {
    lore: "Pese a su nombre, es un helecho mágicamente sintonizado con el viento para dispersar sus esporas. Es tan sensible a las corrientes de aire que los espeleólogos lo usan para localizar salidas hacia la superficie en cuevas laberínticas.",
    effect: "Esta hierba frondosa tiene 1d6 cargas. Como acción, puedes sostenerla extendida sobre la palma para gastar 1 carga y liberar una nube de esporas visibles que siguen la corriente de aire hacia el exterior, incluso en edificios o cuevas profundas si existe algún pasaje abierto."
  },
  mendersMold: {
    lore: "Moho con aspecto de esponja negra muy codiciado en sociedades subterráneas por su asombrosa capacidad para transformar su estructura celular e imitar casi cualquier material no mágico con el que entre en contacto.",
    effect: "Esta hierba contiene suficiente moho para cubrir 1d6 pies cuadrados. Si la colocas sobre un agujero o grieta de un objeto, se adhiere a los bordes y en 1 hora se transforma permanentemente en el mismo material que toca, conservando su color negro."
  },
  gargoylesLichen: {
    lore: "Liquen grisáceo difícil de distinguir que crece sobre los escombros de gárgolas destruidas. Contiene un compuesto que reacciona con la piel endureciéndola visualmente como piedra gris.",
    effect: "Durante 8 horas tras usar esta hierba, tu piel adquiere un aspecto duro y gris similar al de la piedra."
  },
  titansField: {
    lore: "Muchas culturas subterráneas hablan de un titán sepultado cuya sangre hace brotar una hierba azul luminiscente. En realidad, esa «hierba» es una red de micelio conectada a un hongo colosal de escala continental que permite compartir parte de su percepción y resistencia.",
    effect: "Durante 8 horas tras usar esta hierba quedas conectado a la red de micelio y obtienes: sentido sísmico de 60 pies; ventaja en pruebas de Sabiduría (Percepción) y Sabiduría (Perspicacia); como acción, puedes teletransportarte junto a hasta 6 criaturas voluntarias a 10 pies a una cueva que hayas visitado antes (1 vez por descanso corto o largo); y como reacción al recibir daño, puedes reducirlo en 1d12 desviándolo a la red (hasta 6 veces antes de que el vínculo se rompa y termine el efecto)."
  },
  hamundsHair: {
    lore: "Descubierto por el mismísimo Hamund Holderhek, este musgo gris y espeso se asemeja a su barba y resulta igual de recio y útil. Suele crecer cerca de vetas de hierro en lugares de gran poder mágico como portales planares o templos antiguos, y se comporta más como acero ligero y flexible que como una simple planta.",
    effect: "Puedes emplear 3 horas en aplicar esta hierba a una armadura, trenzando sus hebras resistentes y flexibles en las zonas más débiles. Al terminar, la armadura otorga permanentemente un bonificador de +1 a la CA mientras se lleva puesta. No puede aplicarse a escudos ni a armaduras que ya tengan un bonificador a la CA."
  },
  sungi: {
    lore: "Hongo subterráneo que irradia una luz mágica comparable a la del sol, formando auténticos oasis luminosos en la oscuridad de las cavernas profundas con pequeños ecosistemas propios a su alrededor.",
    effect: "Esta hierba puede aplicarse a un arma cuerpo a cuerpo o hasta 10 piezas de munición. El arma recubierta se considera mágica e inflige 1d8 de daño radiante adicional en su primer impacto con éxito de cada turno. El efecto dura 1 hora."
  },
  creepersFolly: {
    lore: "Variedad de hiedra de hojas bifurcadas que parecen diminutas manos afiladas. Sus hojas contienen un potente estimulante que, preparado en infusión, agudiza la percepción y mantiene la calma bajo tensión; los espeleólogos suelen beberla antes de explorar una cueva.",
    effect: "Durante 4 horas tras usar esta hierba, no puedes ser sorprendido y realizas todas tus tiradas de iniciativa con ventaja."
  },
  lolthsThorn: {
    lore: "Espinas negras y brillantes como patas de araña que crecen en enredaderas entre telarañas de arañas gigantes de caverna. Son huecas y están llenas de células esponjosas capaces de absorber grandes cantidades de toxinas, actuando como una jeringa natural.",
    effect: "Esta hierba puede empuñarse como una daga. Si impacta a una criatura que sufra la condición Envenenada, dicha condición termina de inmediato y la espina absorbe ese veneno. En el siguiente impacto con éxito, el objetivo sufre los efectos del veneno original (si exigía salvación, la CD pasa a ser 15). Solo puede almacenar un veneno a la vez y este caduca a las 24 horas."
  },
  silverRoot: {
    lore: "Raíz que crece en minas impregnadas de magia y mimetiza la plata del entorno. Aunque no sirve como metal para forja por su naturaleza orgánica, es muy apreciada como aceite para armas contra licántropos.",
    effect: "Como parte de la preparación debes aplicarla a un arma cuerpo a cuerpo o hasta 10 piezas de munición. Durante 1 hora, el arma o munición cuenta como mágica y plateada para superar resistencias e inmunidades."
  },
  brighteyeCarrots: {
    lore: "Zanahorias amarillo pálido que crecen bajo tierra en los pocos rincones de caverna alcanzados por la luz solar, guiada por sus tallos grises. Secas, molidas y frotadas alrededor de los ojos otorgan visión en la oscuridad.",
    effect: "Durante 8 horas tras aplicar esta hierba obtienes visión en la oscuridad en un alcance de 60 pies y tus ojos emiten luz tenue en un radio de 5 pies."
  },
  flumphFungi: {
    lore: "Hongo de sombrero ancho y plano con dos pequeños bulbos en lo alto que recuerdan a un flumph. Se dice que brota donde se disipa la esencia de un flumph, y al ingerirlo agudiza la empatía hacia los demás.",
    effect: "Durante las siguientes 4 horas tras usar esta hierba tienes ventaja en pruebas de Sabiduría (Perspicacia) para discernir el estado emocional de los humanoides con los que interactúas."
  },
  buriedMoonlight: {
    lore: "Fenómeno que ocurre cuando raíces colgantes de cavernas se impregnan de magia telúrica (o algas simbióticas) y emiten un resplandor pálido y sereno parecido a la luz lunar.",
    effect: "Durante 8 horas tras usar esta hierba brillas con una luz pálida incluso si estás invisible, emitiendo luz brillante en 5 pies y luz tenue 10 pies más allá. Además, cualquier criatura que toques o golpees cuerpo a cuerpo brilla con esa misma luz hasta el final de tu siguiente turno.",
    note: "«Discrepo de que sea magia: propongo que se debe a algas microscópicas simbióticas, aunque perdí mi muestra al usarla contra un behir bastante impertinente.» — Hamund"
  },
  sporecaster: {
    lore: "Hongo marrón cubierto de poros cónicos que expulsan nubes de esporas nocivas al agitarse, aprovechando a las criaturas que pasan para dispersarse en cavernas sin viento.",
    effect: "Al usar esta hierba colocas fragmentos entre tus ropas y armadura. Cada vez que recibas un impacto de arma cuerpo a cuerpo, liberas una nube de esporas de 5 pies de radio: las demás criaturas en el área deben superar una salvación de Constitución CD 15 o quedar Envenenadas durante 1 minuto. Tras liberar 4 nubes, los fragmentos se agotan y el efecto termina."
  },
  umbraTongue: {
    lore: "Hepática subterránea de hojas negras con bordes violáceos que, en lugar de usar luz solar, consume la oscuridad misma y transfiere esa energía en vitalidad al aplicarse sobre la piel.",
    effect: "Durante 8 horas tras usar esta hierba obtienes 6 puntos de golpe temporales cada vez que comiences tu turno en la oscuridad."
  },
  rustfern: {
    lore: "Helecho cobrizo de cueva que secreta junto a sus esporas un agente químico capaz de oxidar depósitos de hierro para nutrirse del polvo metálico.",
    effect: "Esta hierba tiene 1d4 cargas. Como acción, gastas 1 carga para soplar su polvo sobre un objeto de metal ferroso no mágico a 5 pies. Si no se lleva puesto, destruye un cubo de 1 pie. Si lo lleva una criatura, esta puede hacer una salvación de Destreza CD 14 para evitarlo: una armadura o escudo metálico sufre un penalizador permanente y acumulativo de -1 a la CA (destruyéndose si baja a CA 10 o +0), y un arma metálica sufre -1 acumulativo al daño (destruyéndose al llegar a -5)."
  },
  gloomsCloak: {
    lore: "Hiedra negro azabache cubierta de vellosidades que parecen oscuridad viva sobre las paredes de cueva, capaz de absorber y atrapar cualquier rastro de luz.",
    effect: "Obtienes resistencia al daño radiante durante las siguientes 4 horas tras usar esta hierba."
  },
  stonecapMushrooms: {
    lore: "Setas grises y resistentes que absorben minerales del suelo rocoso, formando un sombrero durísimo. Bien hervidas, transmiten parte de esa dureza a quien las consume.",
    effect: "Durante 8 horas tras usar esta hierba, cualquier golpe crítico contra ti se convierte en un impacto normal y se niegan los efectos adicionales que desencadenaría ese crítico."
  },
  purpleWormBulb: {
    lore: "Hongo bulboso que brota exclusivamente en los túneles y excrementos de gusanos púrpura, absorbiendo parte de la potencia de estas monstruosidades subterráneas.",
    effect: "Durante 4 horas tu cuerpo adopta rasgos de gusano púrpura: escamas moradas elevan tu CA a 18 si era menor; tus dedos desarrollan garras con velocidad de excavación de 20 pies y ataques sin armas cortantes de 1d4 + mod. FUE; obtienes sentido sísmico de 60 pies; y como acción puedes escupir ácido en un cono de 10 pies (salvación de Destreza CD 15, 4d6 de daño ácido o mitad si supera; 1 vez por descanso corto o largo)."
  },
  marinersFriend: {
    lore: "Arbusto costero discreto pero vital para las civilizaciones marítimas: secreta un aceite hidrofóbico capaz de impermeabilizar por completo cuerpo, ropas y equipo.",
    effect: "Durante 4 horas tras usar esta hierba, cualquier líquido que te toque resbala al instante de tu cuerpo, ropas y posesiones, manteniéndote completamente seco."
  },
  seaSeeds: {
    lore: "Planta común con aspecto de mazorca flotante, muy apreciada por los pescadores porque atrae a los peces cercanos.",
    effect: "Esta hierba tiene 1d6 cargas. Como acción, gastas 1 carga para esparcir semillas en una masa de agua: toda la fauna marina de esa masa de agua con Inteligencia menor de 4 y a 100 pies nada en línea recta hacia ellas durante 1 minuto antes de disolverse."
  },
  liftwood: {
    lore: "Fragmentos flotantes de un mítico árbol oceánico que levitaba sobre las olas; aún conservan una fracción de su magia de flotación.",
    effect: "Es un trozo de madera mágica de unos 6 pies de largo y el grosor de un antebrazo. Mientras lo sostienes, puedes concentrarte en él como acción para obtener velocidad de vuelo de 5 pies hasta el final de tu turno. No puede volver a usarse hasta el siguiente amanecer."
  },
  pearvoyance: {
    lore: "Variedad mágica de pera amarillo pálido cuyo jugo, cocido hasta formar una pasta espesa, ha sido usado en ritos costeros para vislumbrar el porvenir.",
    effect: "Tras usar esta hierba recibes una breve visión del futuro (su duración, alcance y veracidad quedan a discreción del DJ), aunque tú crees firmemente que es un presagio verdadero."
  },
  parrotPoppy: {
    lore: "Flor vistosa de colores variados cuyas vainas huecas imitan con precisión un sonido típico de la costa al agitarse o con el viento.",
    effect: "Como acción puedes agitar esta hierba para emitir un sonido audible a 100 pies, determinado al azar con 1d6 cada amanecer (1: ráfaga de viento; 2: aves marinas graznando; 3: olas rompiendo; 4: enjambre de insectos; 5: pasos sobre arena; 6: campana de barco). Quien lo oiga puede hacer una prueba de Sabiduría (Perspicacia) CD 12 para notar que es una imitación."
  },
  breezeNuts: {
    lore: "Nueces curiosas de arbustos playeros donde alguna vez pisaron elementales de aire; albergan una débil magia eólica.",
    effect: "Como acción puedes comer esta hierba. Durante la siguiente hora generas constantemente una suave brisa que circula en un radio de 5 pies a tu alrededor."
  },
  sigilsMark: {
    lore: "Tojo de flores cobrizas dispuestas en anillo como los símbolos de Sigil, que solo crece en la frontera exacta entre arena y tierra. Su aceite neutraliza los caprichos del azar.",
    effect: "Esta hierba contiene 1d6 semillas. Como acción puedes aplastar una sobre ti o lanzarla como ataque a distancia a 20 pies para cubrir de aceite a una criatura. Durante 1 hora, siempre que la criatura cubierta vaya a tirar un d20, omite la tirada y actúa como si hubiera sacado un 10."
  },
  abolethStalk: {
    lore: "Se teoriza que brota donde la marea deposita restos de aboleth, formando un tallo en forma de Y que secreta una mucosidad capaz de abrir la mente a la telepatía.",
    effect: "Dos criaturas pueden preparar esta hierba a la vez absorbiendo la mucosidad de sus dos puntas durante el tiempo de preparación. Una vez lista, ambas pueden comunicarse telepáticamente entre sí hasta 500 pies durante 6 horas; después se seca y queda inservible.",
    note: "«Un consejo por experiencia propia: no hagáis contacto visual con la otra persona mientras la usáis; lo vuelve todo mucho más incómodo.» — Hamund"
  },
  jellyfishVine: {
    lore: "Alga translúcida que flota en racimos como un banco de medusas y cuyas hojas están cubiertas de pelos urticantes cargados de una sustancia cáustica.",
    effect: "Esta hierba puede aplicarse a un arma cuerpo a cuerpo o hasta 10 piezas de munición. El arma recubierta se considera mágica e inflige 1d8 de daño de ácido adicional en su primer impacto con éxito de cada turno. El efecto dura 1 hora."
  },
  scholarsBrush: {
    lore: "Variedad frondosa de romero con penacho color lavanda cuyo aroma calma y enfoca la mente, muy buscada por estudiantes de magia antes de sus exámenes.",
    effect: "Al preparar tu lista de conjuros durante un descanso largo, puedes aplastar esta hierba y frotar su aceite en la frente para preparar 1 conjuro adicional de lo habitual hasta la próxima vez que cambies tu lista.",
    note: "«Resulta cómico ver las playas en época de exámenes llenas de aprendices con ojeras rebuscando bajo un sol que no ven desde hace meses.» — Hamund"
  },
  krakenKelp: {
    lore: "Largas algas negro tinta con bulbos parecidos a ventosas, nacidas donde la tinta de un kraken muta las algas comunes. Las culturas costeras las usan para ocultar incursiones.",
    effect: "Esta hierba tiene 1d8 cargas (los bulbos intactos). Al usarla gastas 1 carga reventando un bulbo sobre ti: durante 1 hora emites una nube de oscuridad de 10 pies de radio a través de la cual solo tú puedes ver (todo dentro queda muy oscuro para los demás)."
  },
  glideWeed: {
    lore: "Masa de diminutas algas piramidales que flotan como islas móviles gracias a un aceite hidrodinámico que permite nadar con la soltura de un pez.",
    effect: "Durante 4 horas tras usar esta hierba obtienes una velocidad de nado igual a tu velocidad de movimiento si era menor.",
    note: "«Como apunte adicional, su aceite también funciona como una estupenda pomada para el cabello en galas formales.» — Hamund"
  },
  merrowTrap: {
    lore: "Pasto marino muy común empleado por los merrow tanto para emboscadas como para emplumar sus proyectiles submarinos.",
    effect: "Esta hierba contiene 1d20 cargas (hojas). Puedes gastar 1 carga y emplear 1 minuto en fijar una hoja a una flecha o virote para que esa munición no sufra penalizaciones al usarse bajo el agua."
  },
  squirtwort: {
    lore: "Serie de brotes enterrados bajo la arena de la playa que expulsan chorros de agua aceitosa al subir la marea, dejando el suelo resbaladizo.",
    effect: "Esta hierba contiene 1d8 brotes. Como acción puedes arrojar un brote a un punto del suelo a 30 pies para que estalle y cubra un cuadro de 5 pies de fluido resbaladizo; cualquier criatura que entre en esa área debe superar una salvación de Destreza CD 12 o caer Derribada."
  },
  finMoss: {
    lore: "Musgo con forma de aleta que se confunde con un banco de peces en el fondo marino; es sumamente hidrodinámico y se adhiere con firmeza a cualquier superficie.",
    effect: "Puedes emplear 10 minutos en fijar este musgo a 1 arma cuerpo a cuerpo o hasta 10 piezas de munición para que no sufran penalizaciones al usarse bajo el agua. No puede retirarse sin dañarlo."
  },
  drownersReach: {
    lore: "Variedad tétrica de sargazo cuyas hojas parecen dedos pálidos y retorcidos de un ahogado; sus cilios atrapan fauna marina diminuta para nutrirse.",
    effect: "Mientras lleves esta hierba envuelta en una mano libre tienes ventaja en las pruebas de presa realizadas con esa mano (envolverla o soltarla cuesta una acción). Tras usarse en 5 pruebas de presa con éxito se deteriora y queda inservible."
  },
  bubblemelon: {
    lore: "Melón del tamaño de una ciruela enterrado bajo la arena en aguas someras que delata su posición con burbujas en marea baja; al masticarlo libera oxígeno respirable.",
    effect: "Como acción puedes empezar a masticar esta hierba; mientras la sigas masticando no necesitas respirar. Puede masticarse hasta 10 minutos en total, de golpe o en varios intervalos."
  },
  maridsTail: {
    lore: "Planta cónica confundida con un coral por su caparazón azul estriado; su sistema vascular presurizado estalla violentamente si la cáscara se rompe.",
    effect: "Puedes hacer ataques de arma con esta hierba tratándola como una daga. Al impactar se clava y estalla, obligando al objetivo a superar una salvación de Fuerza CD 15 o ser empujado 20 pies por el chorro de agua. Tras usarse una vez queda destruida."
  },
  seaSoap: {
    lore: "Matas de pequeñas flores blancas en las playas cuya cera protege de los vientos salinos y, frotada sobre la piel, amortigua incluso el ácido cáustico.",
    effect: "Obtienes resistencia al daño de ácido durante 4 horas tras usar esta hierba.",
    note: "«En cierta ocasión me tragó un kraken, pero gracias al jabón marino escapé solo PARCIALMENTE digerido.» — Hamund"
  },
  sailorsOmen: {
    lore: "Alga roja que flota en manchas similares a sangre en el océano —a menudo nacida tras festines de tiburones— y actúa como depurador circulatorio contra venenos.",
    effect: "Durante 8 horas tras usar esta hierba eres inmune al daño de veneno y a la condición Envenenada."
  },
  barrierCoral: {
    lore: "Coral de zonas saturadas de magia con un brillo irisado de salmuera encantada que deja líneas de sal protectora al arrastrarlo.",
    effect: "Puedes arrastrar esta hierba por el suelo al moverte para trazar una línea mágica de hasta 60 pies contra celestiales, feéricos, infernales y no muertos. Si intentan cruzarla deben superar una salvación de Sabiduría CD 18 o quedar impedidos de cruzar durante 1 hora (pueden repetir la salvación pasada esa hora). Tampoco pueden teletransportarse dentro ni fuera de un área cerrada por la línea.",
    note: "«Sí, ya sé que el coral no es una planta, pero se ha tratado como tal durante siglos.» — Hamund"
  },
  mirageMelon: {
    lore: "Fruta psicodélica del desierto que reacciona en el estómago haciendo brotar breves ilusiones luminosas de la boca, usada en narraciones tradicionales.",
    effect: "Puedes comerla como acción. Durante 10 minutos eructas al inicio de cada turno un gas luminiscente que forma una pequeña ilusión sin sustancia ni sonido a tu elección (mariposas, notas musicales, etc.) que desaparece al inicio de tu siguiente turno."
  },
  nomadsTreasure: {
    lore: "Semillas marrones del tamaño de una uña con forma de gota que contienen un chorro de jugo fresco equivalente a la hidratación de todo un día; algunas culturas del desierto las usan como moneda.",
    effect: "Al aplicar esta hierba se considera que has bebido el agua dulce equivalente a un día completo."
  },
  fumbleweed: {
    lore: "Hierba elástica del desierto con un sistema interno de equilibrio que los viajeros sujetan a sus ropas para no tropezar ni caer sobre la arena suelta.",
    effect: "La próxima vez que seas derribado involuntariamente tras usar esta hierba, puedes usar tu reacción para evitar quedar Derribado. Después se rompe y queda inservible."
  },
  yellPepper: {
    lore: "Pimiento extremadamente picante que, al contrario que otros chiles, dilata la capacidad pulmonar y multiplica el volumen de la voz.",
    effect: "Puedes comer esta hierba como acción. Durante la siguiente hora el volumen máximo de tu voz aumenta hasta poder gritar tan fuerte como un trueno.",
    note: "«Envié incontables cartas para rebautizarlo “Pimiento Decibelio”; la Sociedad Botánica las rechazó todas y me puso en lista negra.» — Hamund"
  },
  morticiansCactus: {
    lore: "Cactus cuyo jugo huele intensamente a líquido de embalsamar; los roedores se frotan con él para disuadir a los depredadores de tragárselos.",
    effect: "Durante 4 horas tras usar esta hierba sabes y hueles fatal: los ataques que impliquen morderte o usar la lengua contra ti tienen desventaja, y tienes ventaja en pruebas o salvaciones para evitar ser tragado o para ser escupido."
  },
  snakeskinRoot: {
    lore: "Raíz similar a la piel mudada de una víbora que acelera de forma inofensiva la regeneración cutánea, dejando la piel suave como tras un tratamiento de spa.",
    effect: "Como acción puedes comer esta raíz. Durante 1 hora tu piel se descama en granos finos como arena sin efectos adversos y al terminar queda sumamente tersa."
  },
  firemelon: {
    lore: "Melón anaranjado del tamaño de un puño, considerado por los pueblos del desierto una semilla del propio sol que suele rematar sus bastones.",
    effect: "Puedes usar esta hierba como foco arcano al lanzar conjuros. Mientras sea tu foco arcano, siempre que saques un 1 o un 2 en un dado de daño de fuego de un conjuro que lances, puedes volver a tirar ese dado y debes usar el nuevo resultado."
  },
  fireplumeFennel: {
    lore: "Planta naranja rojiza de tallos en forma de llama cuyo bulbo estalla bajo presión brusca para dispersar sus semillas (sabe a canela y clavo, aunque abrasa la lengua).",
    effect: "Como acción puedes arrojar esta hierba a un espacio visible a 20 pies. Al caer explota y todas las criaturas a 5 pies deben superar una salvación de Destreza CD 12 o sufrir 2d6 de daño de fuego (o la mitad si superan)."
  },
  fireFlower: {
    lore: "Flor roja y amarilla que solo brota bajo el sol abrasador y dispersa sus semillas aceitosas al combustionar; prensadas en aceite imbuyen las armas de fuego elemental.",
    effect: "Esta hierba puede aplicarse a un arma cuerpo a cuerpo o hasta 10 piezas de munición. El arma recubierta se considera mágica e inflige 1d8 de daño de fuego adicional en su primer impacto con éxito de cada turno. El efecto dura 1 hora."
  },
  stickyFig: {
    lore: "Higo brillante cubierto de una mucosidad pegajosa para retener humedad; al ingerirlo hace segregar la misma sustancia por manos y pies.",
    effect: "Como acción puedes comer esta hierba. Durante 1 hora segregas un moco adhesivo que te da ventaja en salvaciones y pruebas para evitar ser movido contra tu voluntad y una velocidad de trepar igual a tu velocidad al caminar."
  },
  tlincalliThorn: {
    lore: "Cactus ganchudo semejante al aguijón de un tlincalli; estas criaturas suelen custodiarlos y poner sus huevos entre ellos para endurecer los exoesqueletos de sus crías.",
    effect: "Durante 4 horas tras preparar esta hierba obtienes un bonificador de +1 a tu CA al endurecerse tu piel como escamas."
  },
  needlecloudCactus: {
    lore: "Pariente extremo de la ortiga cuyo sistema radicular dispara una nube de agujas cargadas de semillas contra cualquier criatura que la perturbe.",
    effect: "Al preparar esta hierba colocas fragmentos entre tus ropas y armadura. Cada vez que recibas un impacto de arma cuerpo a cuerpo, puedes usar tu reacción para liberar una lluvia de agujas: todas las criaturas a 5 pies deben hacer una salvación de Destreza CD 14 o sufrir 1d6 de daño perforante (mitad si superan). Tras 4 usos queda inservible."
  },
  hoppingBean: {
    lore: "Frijoles rojo vivo llenos de gases que se expanden al sol haciéndolos saltar; inhalar ese gas aligera el cuerpo de forma prodigiosa.",
    effect: "Como acción puedes abrir este frijol e inhalar sus gases para triplicar tu distancia de salto durante 1 hora."
  },
  sandtrapPalm: {
    lore: "Palmera cuyas frondas segregan una película que repele la sílice para resistir tormentas de arena, muy usada en equipamiento de viaje desértico.",
    effect: "Puedes emplear 1 minuto en envolver o desenvolver manos y pies con esta hierba. Mientras los lleves envueltos no sufres penalización a tu velocidad en terreno arenoso y tienes ventaja al trepar superficies cubiertas de arena."
  },
  voloTree: {
    lore: "Cactus arbóreo gigantesco formado por miles de agujas entrelazadas que disipan el calor del desierto; sus fibras se tejen en sombreros y ropajes frescos.",
    effect: "Puedes emplear 10 minutos en tejer sus fibras en ropa protectora. Mientras la lleves puesta tienes ventaja en salvaciones de Constitución para resistir los efectos adversos del clima caluroso.",
    note: "«Que conste que fui yo —y no Volo— quien descubrió esta planta meses antes, aunque él se llevó el crédito mientras yo rescataba a una princesa perdida.» — Hamund"
  },
  clericsCane: {
    lore: "Enredadera marrón verdosa de textura leñosa cuyas lianas rizadas potencian la recuperación física al masticarse (evita las calabazas amargas, que causan problemas respiratorios).",
    effect: "Al usar esta hierba puedes gastar y tirar cualquier número de Dados de Golpe disponibles como en un descanso corto para recuperar puntos de golpe; si sacas 1 o 2 en cualquiera de ellos, puedes volver a tirarlo y debes aceptar el nuevo resultado."
  },
  rageroot: {
    lore: "Tubérculo rojo brillante de tres puntas cuyo sabor acre y picante inunda la mente con una furia vigorizante similar a un torrente de adrenalina.",
    effect: "Como acción puedes comer esta raíz para volverte inmune a las condiciones Aturdido, Asustado y Hechizado durante los siguientes 10 minutos."
  },
  interrogatorsBaton: {
    lore: "Hongo cordyceps negro y viscoso que induce apatía y docilidad; su baba se unta en herramientas de interrogación para no romper encantamientos al infligir dolor.",
    effect: "Esta hierba tiene 1d4 cargas. Como acción gastas 1 carga para untarla en 1 arma cuerpo a cuerpo o hasta 10 piezas de munición: durante 10 minutos el daño infligido por ellas no cuenta como «dañino» a efectos de terminar la condición Hechizado en una criatura."
  },
  embergrass: {
    lore: "Hierba corta color azafrán parecida a brasas encendidas que solo crece en zonas de calor extremo o recién incendiadas, usada como retardante térmico.",
    effect: "Durante 1 hora tras aplicar esta hierba tienes resistencia al daño de fuego y superas automáticamente cualquier prueba o salvación para resistir los efectos del clima caluroso."
  },
  foolsCharm: {
    lore: "Suculenta rarísima de hojas carnosas doradas que aparece en leyendas como amuleto de buena fortuna capaz de torcer el destino hasta marchitarse.",
    effect: "Contiene 1d8+4 cargas (una por hoja). Siempre que saques un 1 en una prueba de característica, tirada de ataque o tirada de salvación mientras la sostienes, puedes gastar 1 carga para volver a tirar el dado y usar el nuevo resultado."
  },
  sandrainFlower: {
    lore: "Hermosa flor de pétalos naranja bruñido que absorbe toda la humedad a su alrededor —incluida la del cuerpo de quien la toca— hasta dejarlo seco.",
    effect: "Tiene 4 cargas. Como acción puedes envolver sus raíces en una mano libre. Mientras tengas a una criatura apresada con esa mano, puedes usar tu acción adicional y 1 carga para forzarla a hacer una salvación de Constitución CD 17 o quedar Aturdida por deshidratación rápida (constructos, no muertos y seres sin líquidos internos la superan automáticamente). Puede repetir la salvación al final de cada turno."
  },
  candleRose: {
    lore: "Flor encantadora creada en las cortes del Feywild cuya cutícula cérea se derrite en las puntas de los pétalos como una vela, desprendiendo luz, color y un agradable aroma.",
    effect: "Esta hierba de 1 pie de largo se usa igual que una vela normal: al encenderla ilumina con luz brillante en 5 pies y luz tenue 5 pies más durante 1 hora (su color y aroma quedan a criterio del DJ)."
  },
  crackerNut: {
    lore: "Nueces cargadas de un gas en expansión que estalla al golpear el suelo para dispersar sus semillas; con viento fuerte suenan como fuego de cañón.",
    effect: "Contiene 1d8 cargas (nueces). Como acción puedes gastar 1 carga para arrojar una nuez a un punto visible a 30 pies; al impactar estalla con un chasquido audible hasta a 100 pies."
  },
  tailorsGamble: {
    lore: "Baya prismática rarísima del roble cromático cuyo jugo tiñe por completo una prenda entera, aunque es imposible saber de qué color saldrá hasta que se fija.",
    effect: "Al preparar esta hierba debes sumergir una prenda, el pelo de una criatura o un trozo de tela de hasta 3 pies cuadrados en su solución. Queda teñido permanentemente según 1d8 (1: Rojo, 2: Naranja, 3: Amarillo, 4: Verde, 5: Azul, 6: Índigo, 7: Violeta, 8: Blanco)."
  },
  deadwood: {
    lore: "Madera grisácea hallada en el suelo del bosque tras lanzarse magia de encantamiento cerca de un árbol moribundo; en infusión tiene un marcado efecto calmante.",
    effect: "Durante 8 horas tras usar esta hierba tus emociones permanecen completamente serenas y solo cambian si sufres un efecto mágico que las altere."
  },
  fabricLeaf: {
    lore: "Hojas producidas por el fenómeno de la «fabricación arbórea», con la textura y suavidad del algodón para coser prendas ligeras que no se pudren al aire libre.",
    effect: "Contiene hojas por un área de 1d4 pies cuadrados. No se descomponen salvo que se entierren y funcionan prácticamente igual que el algodón al coserse como tela.",
    note: "«Mi teoría favorita es que las hojas no son tan suaves en realidad y a todos nos da vergüenza admitir que los feéricos nos engañaron.» — Hamund"
  },
  knockWood: {
    lore: "Trozo de madera encantada por un ser feérico que emite un zumbido tenue y permite desafiar brevemente al destino al golpearla.",
    effect: "Mientras sostienes esta hierba en la mano, si te ves obligado a hacer una tirada con desventaja puedes usar tu reacción para golpearla contra algo duro y hacer la tirada con normalidad. Tras un uso pierde todo su poder."
  },
  treantSeed: {
    lore: "Semilla resplandeciente que deja un ent al morir cuando siente su bosque amenazado y no hay otros árboles despiertos; encierra toda su voluntad y fuerza.",
    effect: "Al usar esta hierba te transformas en un ent (Manual de Monstruos) durante 4 horas o hasta caer a 0 PG (si no hay espacio, la transformación se revierte y la hierba se pierde). Todo tu equipo se funde en la nueva forma; conservas alineamiento, competencias, conocimientos, lanzamiento de conjuros y rasgos de clase, sustituyendo el resto (incluidos PG) por los del ent."
  },
  keepsakeDaisy: {
    lore: "Margarita formada por miles de diminutos cristales que solo brota cerca de portales planares o círculos de teletransporte.",
    effect: "Como acción puedes partir la margarita verticalmente en dos mitades. Quien sostenga una mitad puede usar su acción para concentrarse en ella y teletransportarse al instante con todo lo que lleva hasta el espacio desocupado más cercano a la otra mitad (ambas mitades se desintegran en polvo). Solo funciona si ambas están en el mismo plano."
  },
  goldenTruffle: {
    lore: "Manjar subterráneo muy codiciado por nobles por su aroma intenso y propiedades reconstituyentes; se rastrea mejor con osos lechuza adiestrados.",
    effect: "Contiene 1d6 cargas. Puedes gastar 1 carga para usarla: tu máximo de puntos de golpe aumenta en una cantidad igual al doble de tu nivel de personaje y recuperas esa misma cantidad de PG durante 4 horas."
  },
  sharpeyeTwig: {
    lore: "Ramita rojiza sin espinas de un arbusto enmarañado que libera vasodilatadores al masticarse, aclarando la vista y estabilizando el pulso.",
    effect: "Puedes usar tu acción adicional para empezar a masticar esta hierba. Mientras la masticas ignoras la desventaja por realizar ataques de arma a distancia más allá del alcance normal. Puede masticarse hasta 1 minuto en total (mínimo 1 asalto por tramo, sin acción)."
  },
  dryadsSecret: {
    lore: "Nuez pardo oscura enterrada bajo árboles sanos bajo tréboles con forma de corazón; su aceite perfumado vuelve más receptivos a quienes lo huelen.",
    effect: "Durante 4 horas tras usar esta hierba desprendes un aroma agradable que te otorga ventaja en pruebas de Carisma (Persuasión) para convencer a humanoides de que confíen en ti o se hagan tus amigos."
  },
  soldiersDuty: {
    lore: "Eucalipto cargado de un compuesto amoniacal cuyo olor punzante al aplastarse provoca una descarga inmediata de adrenalina; muy común en botiquines militares.",
    effect: "Como acción puedes aplastar esta hierba frente a la nariz de una criatura a 5 pies que esté a 0 puntos de golpe, haciendo que recupere 1 punto de golpe."
  },
  elvenLeaf: {
    lore: "Hierba muy común de hojas triangulares afiladas con la que se prepara una infusión relajante que aplaca los sobresaltos emocionales.",
    effect: "Durante 4 horas tras usar esta hierba sientes una calma que te da ventaja en cualquier prueba de característica o salvación para resistir la condición Asustado."
  },
  sylvanBandage: {
    lore: "Musgo rojo sangre que crece en la cara sombría de los árboles; sus propiedades anticoagulantes, antisépticas y esponjosas lo hacen un vendaje curativo natural.",
    effect: "Cuando usas esta hierba durante un descanso corto, recuperas cualquier número de Dados de Golpe que hayas gastado para sanar durante ese descanso."
  },
  nightflameSeed: {
    lore: "Semillas moradas inmaduras cuyo aceite tiñe el fuego de un azul espectral sin apenas humo ni resplandor lejano, ideal para campamentos discretos.",
    effect: "Esta semilla puede arrojarse a un fuego para volverlo azul tenue sin perder calor y sin producir humo: solo emite luz tenue en 5 pies de radio y cualquier criatura que intente una prueba de Sabiduría (Percepción) para localizar la llama tiene desventaja.",
    note: "«Tuve la sublime ocasión de presenciar la quema anual del Bosque Fantasma entre llamas azules casi invisibles.» — Hamund"
  },
  toadSkinShrub: {
    lore: "Adelfa amarilla moteada sumamente tóxica: quien la ingiere exuda las toxinas por la piel, recubriéndose de una baba venenosa.",
    effect: "Como acción puedes comer esta hierba, teniendo que superar una salvación de Constitución CD 15 o quedar Envenenado durante 1 hora. En cualquier caso, durante 1 hora segregas un moco tóxico por la piel que obliga a cualquier criatura que te toque o te golpee cuerpo a cuerpo a superar una salvación de Constitución CD 15 o quedar Envenenada."
  },
  speedApple: {
    lore: "Frutos azul eléctrico del tamaño de un puño que aceleran el metabolismo de quien los ingiere para que disperse sus semillas lo más lejos posible.",
    effect: "Durante 4 horas tras aplicar esta hierba tu velocidad al caminar aumenta en 10 pies e ignoras los efectos del terreno difícil."
  },
  mordenkainensMint: {
    lore: "Hojas de menta en forma de flecha que brillan con luz azul pálido hasta ser cortadas; su sabor intenso ayuda a los lanzadores de conjuros a mantener la concentración.",
    effect: "Como acción adicional puedes empezar a masticar esta hierba. Mientras la masticas tienes ventaja en salvaciones de Constitución para mantener la concentración en un conjuro. Puede masticarse hasta 10 minutos consecutivos."
  },
  peacekeepersLily: {
    lore: "Lirios blanco puro con un bulbo central liso cuyo aceite tiene un efecto pacificador capaz de frenar incluso a un berserker.",
    effect: "Puede aplicarse a un arma cuerpo a cuerpo perforante o cortante o hasta 10 piezas de munición. Durante 1 hora, quien sufra daño por ellas debe superar una salvación de Constitución CD 15 o quedar Envenenado hasta el inicio de tu siguiente turno; mientras esté envenenado así, debe superar una salvación de Sabiduría CD 15 para realizar cualquier acción que dañe directamente a otra criatura (si falla, debe elegir otra acción o perderla)."
  },
  feysFear: {
    lore: "Ramas del árbol incarcereta que las criaturas feéricas aborrecen porque fijan al objetivo en el espacio y bloquean el teletransporte.",
    effect: "Puedes usar esta hierba como arma tratándola como una daga. Al impactar puedes dejarla clavada en el objetivo (perdiendo la hierba): mientras siga clavada, esa criatura no puede teletransportarse ni viajar a otro plano. Ella o una criatura adyacente puede usar su acción para arrancarla y romperla.",
    note: "«He propuesto sin éxito en cada congreso anual rebautizarla “Estaca retenedora”.» — Hamund"
  },
  steelwoodSap: {
    lore: "Savia de las antiguas secuoyas de madera de acero que se endurece en una coraza flexible e impenetrable.",
    effect: "Durante 4 horas tras usar esta hierba quedas cubierto de savia mágica: tu CA base pasa a ser 18 si era menor; no puedes recibir más de un cuarto de tus PG máximos en una sola instancia de daño (el exceso se niega); y obtienes resistencia al daño contundente, perforante y cortante de armas no mágicas."
  },
  shunflower: {
    lore: "Girasol corrompido por el Shadowfell de pétalos morados que sigue a la luna y emana un aura que induce a los demás a evitar al portador.",
    effect: "Toda criatura que lleve esta hierba encima tiene desventaja en las pruebas de característica de Carisma."
  },
  musicalFruit: {
    lore: "Frijol ligeramente psicodélico que agudiza la sensibilidad a tonos y frecuencias musicales, aunque muchos puristas lo miran con recelo.",
    effect: "Puedes comer esta hierba como acción. Durante la siguiente hora tienes ventaja en pruebas de Carisma (Interpretación) para cantar o tocar instrumentos musicales."
  },
  soapGrass: {
    lore: "Hierba blanco lechosa de suelos alcalinos recubierta de una espuma natural que limpia igual que el jabón.",
    effect: "Puedes emplear 10 minutos en frotarte con esta hierba para limpiarte por completo de toda suciedad y mugre."
  },
  birdSeed: {
    lore: "Hierba llamada avis poales cuyas semillas se transforman literalmente en una bandada de aves para dispersarse.",
    effect: "Tiene 1d4 cargas. Como acción gastas 1 carga para esparcir semillas en el suelo, convirtiéndose en una pequeña bandada de aves mágicas que alzan el vuelo y desaparecen tras 1 minuto."
  },
  courtersPerfume: {
    lore: "Rosa color crema que adapta mágicamente su aroma al olor favorito de quien la percibe.",
    effect: "Durante 4 horas tras usar esta hierba, cualquier criatura que te huela percibe que hueles a su aroma favorito."
  },
  shepherdsSoap: {
    lore: "Hierba silvestre de flor morada cuyo aroma tranquiliza a las bestias; los pastores se frotan con ella para calmar al ganado.",
    effect: "Durante 4 horas tras usar esta hierba desprendes un olor agradable que hace que los animales confíen en ti por instinto, dándote ventaja en pruebas de Sabiduría (Trato con Animales) para comunicarte con animales a 30 pies que puedan oírte y olerte."
  },
  spectrumRose: {
    lore: "Rosa rarísima que brilla con todos los colores del arcoíris y fortalece cada facultad de quien la bebe en infusión; es imposible cultivarla.",
    effect: "Durante 4 horas tras usar esta hierba eres competente en todas las tiradas de salvación; si ya eras competente en alguna, duplicas tu bonificador por competencia en esa salvación.",
    note: "«Mi teoría favorita sobre su origen es que varias rosas normales se fusionan en una especie de superrosa.» — Hamund"
  },
  blightedPollen: {
    lore: "Amaranto enfermizo de color morado pálido cuyo polen provoca violentas reacciones alérgicas en casi cualquier criatura que lo inhala; los granjeros suelen quemarlo en cuanto lo ven.",
    effect: "Tiene 1d4 cargas. Como acción gastas 1 carga para arrojar una pizca de polen a una criatura visible a 5 pies: debe superar una salvación de Constitución CD 16 o quedar Envenenada durante 10 minutos y sufrir un efecto aleatorio según 1d6 (1: Cegada; 2: Ensordecida; 3: Aturdida por vértigo; 4: Paralizada por choque anafiláctico; 5: ataques contra ella tienen ventaja por tos y estornudos; 6: velocidad reducida a 0). Puede repetir la salvación al final de cada turno."
  },
  crackleBark: {
    lore: "Corteza que, al caer un rayo sobre un árbol en un entorno mágico, absorbe la energía eléctrica volviéndose negro azabache con un brillo azulado.",
    effect: "Esta hierba puede aplicarse a un arma cuerpo a cuerpo o hasta 10 piezas de munición. El arma recubierta se considera mágica e inflige 1d8 de daño de relámpago adicional en su primer impacto con éxito de cada turno. El efecto dura 1 hora."
  },
  wizardsFriend: {
    lore: "Llamativo tulipán violeta cuyos pétalos se machacan para elaborar una tinta púrpura profunda de altísima calidad; suele regalarse a magos recién graduados.",
    effect: "Durante 1 hora esta hierba puede machacarse y mezclarse para crear tinta púrpura suficiente para copiar conjuros en un libro de conjuros, sustituyendo hasta 100 po en componentes de inscripción."
  },
  heartstopperWeed: {
    lore: "Pariente gris pálido de la manzanilla cuya infusión estabiliza el sistema nervioso en una calma absoluta e inalterable ante cualquier estímulo.",
    effect: "Durante 1 hora tras preparar esta hierba entras en una calma intensa: no puedes obtener ventaja ni desventaja en ninguna tirada.",
    note: "«También la he bebido para hablar con mi editor o cenar con algún crítico.» — Hamund"
  },
  numbingBush: {
    lore: "Arbusto muy común buscado por sus propiedades anestésicas, aunque adormece también la coordinación motora.",
    effect: "Como acción puedes frotarla sobre tu cuerpo y heridas. Durante 1 hora ganas 8 puntos de golpe temporales al inicio de cada uno de tus turnos, pero tienes desventaja en salvaciones y pruebas de Destreza."
  },
  boomMaize: {
    lore: "Maíz gris pálido cultivado en suelos ricos en nitratos y azufre cuyos granos estallan con una ráfaga de gas al abrirse al aire.",
    effect: "Una bolsa llena contiene 6 cargas. Como acción gastas 1 o más cargas para arrojar un puñado a un objetivo visible a 20 pies: debe superar una salvación de Fuerza CD 10 (+2 por cada carga gastada) o ser empujado 5 pies."
  },
  brambleRice: {
    lore: "Arroz de cáscara espinosa diseñado para disuadir a animales pequeños y propagarse mediante monstruos grandes.",
    effect: "Tiene 1d4 cargas. Como acción gastas 1 carga para esparcirlo en un cuadro de 5 pies frente a ti: cualquier criatura que entre debe superar una salvación de Destreza CD 15 o detenerse y sufrir 1 de daño perforante, reduciendo su velocidad al caminar en 10 pies hasta recuperar al menos 1 PG (moverse a mitad de velocidad evita la salvación)."
  },
  trackersLeaf: {
    lore: "Hoja de pradera con un intenso aroma a mentol y formol al aplastarse que multiplica temporalmente el sentido del olfato.",
    effect: "Como acción puedes aplastar esta hoja y olerla para obtener ventaja durante 10 minutos en cualquier prueba de Sabiduría (Percepción) que dependa del olfato.",
    note: "«Sufrí una tortura terrible al ser encerrado con una bolsa de mi propia ropa sin lavar tras oler esta hoja.» — Hamund"
  },
  stencblossom: {
    lore: "Margarita fétida cuyo olor a carne podrida y estiércol atrae moscas; consumirla provoca que emanes ese mismo hedor durante unos minutos.",
    effect: "Como acción puedes consumirla para emitir un hedor debilitante durante 10 minutos. Toda criatura que termine su turno a 5 pies de ti y pueda oler debe superar una salvación de Constitución CD 12 o hacer todos sus ataques con desventaja y recibir ataques con ventaja mientras tenga arcadas (termina si se aleja más de 5 pies o pierde el olfato)."
  },
  whisperPuff: {
    lore: "Cabezas blancas algodonosas con un tenue halo mágico que canalizan la voz a corta distancia permitiendo lanzar conjuros con un susurro inaudible.",
    effect: "Tiene 1d8 cargas. Como acción adicional gastas 1 carga para meterte un copo en la boca: no haces ningún ruido audible la próxima vez que lances un conjuro con componente verbal."
  },
  touchGrass: {
    lore: "Hierba imbuida de magia ambiental capaz de absorber un conjuro de toque y liberarlo al golpear a un objetivo a distancia.",
    effect: "Cuando lances un conjuro con alcance de toque puedes elegir esta hierba como objetivo para almacenarlo hasta 10 minutos (solo 1 conjuro a la vez). Como acción puedes arrojarla como ataque de arma a distancia a 20 pies: al impactar no hace daño, pero descarga el conjuro almacenado sobre el objetivo y se deshace."
  },
  grounderSeed: {
    lore: "Semillas en vaina cuyo aceite se seca en un material gomoso aislante muy buscado contra criaturas eléctricas.",
    effect: "Obtienes resistencia al daño de relámpago durante 4 horas tras usar esta hierba."
  },
  twiceBlessedClover: {
    lore: "Trébol rarísimo de siete hojas con un tenue resplandor que solo nace cuando un noble feérico y un celestial legal bueno forjan un vínculo.",
    effect: "Como acción adicional puedes aplastar este trébol en tu mano: todas tus tiradas de ataque, pruebas de característica y tiradas de salvación hasta el inicio de tu siguiente turno se realizan con ventaja. Tras usarse una vez queda inservible."
  },
  peonyOfPower: {
    lore: "Peonía común que absorbió energía mágica latente del entorno, otorgando un breve pero potente impulso arcano.",
    effect: "Como acción puedes aplastar esta hierba en tu mano. Durante los siguientes 10 minutos, cada vez que lances un conjuro gastando un espacio de conjuro, se considera lanzado con un espacio 1 nivel superior al realmente usado."
  },
  fiendsChili: {
    lore: "Guindilla picantísima con dos protuberancias como cuernos que dispara la presión arterial, tiñe la piel de rojo vivo y hace visible el aliento.",
    effect: "Durante 8 horas tras usar esta hierba tu piel se vuelve rojo brillante y exhalas vapor constantemente."
  },
  killerTomato: {
    lore: "Tomate encantado por un dios bromista que detecta chistes, canciones o actuaciones mediocres y sale volando para estamparse en la cara del culpable.",
    effect: "Si una criatura falla una prueba de Carisma (Interpretación) a 30 pies de esta hierba, el tomate vuela automáticamente y se estrella contra ella, destruyéndose. También se activa si lo llevas encima y superas una salvación contra burla dañina, risa horrible de Tasha, danza irresistible de Otto, danza macabra o magia similar, saliendo disparado hacia el lanzador."
  },
  dwarfsBane: {
    lore: "Hongo amarillo esponjoso que crece en túneles olvidados y absorbe toxinas y contaminantes de cualquier líquido —incluido el alcohol, para desgracia de los cerveceros enanos.",
    effect: "Al sumergir esta hierba en cualquier líquido venenoso absorbe todas las toxinas y lo convierte en agua potable inofensiva (también elimina por completo el alcohol de bebidas alcohólicas). Puede purificar hasta 5 galones de líquido antes de quedar inservible."
  },
  repellentLemon: {
    lore: "Uno de los frutos más ácidos que existen: su simple olor ahuyenta a la mayoría de animales de olfato sensible.",
    effect: "Durante 4 horas tras usar esta hierba, las bestias con Inteligencia menor de 4 que puedan olerte te evitan por instinto y no pueden acercarse voluntariamente salvo que superen una salvación de Sabiduría CD 10 al inicio de su turno.",
    note: "«No lo comas ni por curiosidad: di un solo lametón y mi cara quedó tan fruncida que parecí víctima de una bruja.» — Hamund"
  },
  sentryBush: {
    lore: "Arbusto amargo de alta montaña cuyas ramitas en infusión producen un potente estimulante que sustituye la necesidad de dormir.",
    effect: "Tras preparar esta hierba obtienes todos los beneficios de 8 horas de sueño (o el equivalente de reposo de tu raza), aunque sigues necesitando descansar 8 horas para beneficiarte de un descanso largo."
  },
  aloyleaf: {
    lore: "Hojas verde brillante con lustre metálico de arbustos que crecen sobre vetas de metal y excretan minerales hasta volverse tan duras como el acero y ligeras como hojas.",
    effect: "Proporciona hojas suficientes para cubrir 1d6 pies cuadrados; son tan duras como el acero pero tan ligeras como hojas normales y nunca se descomponen salvo bajo tierra."
  },
  heavensChance: {
    lore: "Hierba rarísima de cumbres remotas con patrón ajedrezado dorado; inhalar su humo desata una euforia que rompe los límites del daño.",
    effect: "Siempre que saques el valor máximo en un dado de daño puedes volver a tirarlo y sumar el nuevo resultado al daño total, repitiendo el proceso sin límite mientras sigas sacando el máximo."
  },
  rushChili: {
    lore: "Chile con forma de rayo que crece en tallos amarillos; los especímenes silvestres agudizan los reflejos de forma sobrenatural.",
    effect: "Durante 1 hora tras usar esta hierba puedes realizar hasta 2 reacciones por asalto, recuperándolas al inicio de cada uno de tus turnos."
  },
  echoWood: {
    lore: "Abedul de cumbres frías cuya madera y savia resuenan con el viento montañoso, dotando a las armas de un estallido atronador.",
    effect: "Esta hierba puede aplicarse a un arma cuerpo a cuerpo o hasta 10 piezas de munición. El arma recubierta se considera mágica e inflige 1d8 de daño de trueno adicional en su primer impacto con éxito de cada turno. El efecto dura 1 hora."
  },
  platinumStar: {
    lore: "Flor en forma de estrella cubierta de pelillos reflectantes como platino pulido que solo crece en riscos peligrosos; su humo infunde confianza.",
    effect: "Una vez preparada puede ser usada hasta por 6 criaturas a la vez: todas obtienen Inspiración durante las siguientes 8 horas."
  },
  basiliskTongue: {
    lore: "Planta de flores morado grisáceas caídas como la lengua de un basilisco cuyos pétalos secretan un aceite petrificante.",
    effect: "Puede aplicarse a un arma cuerpo a cuerpo o hasta 10 piezas de munición durante 10 minutos. Quien sufra un impacto debe superar una salvación de Constitución CD 12 o avanzar un nivel de petrificación (1: velocidad a la mitad; 2: apresado; 3: petrificado). Puede repetir la salvación al final de cada turno para bajar un nivel; restablecimiento mayor o magia similar elimina todos los niveles al instante."
  },
  vampiresFang: {
    lore: "Hierba espinosa de acantilados que usa sus espinas huecas como agujas para drenar la sangre de quienes caen sobre ellas.",
    effect: "Tiene 1d8 cargas. Como acción puedes envolver sus raíces en tu brazo manteniendo la flor espinosa en una mano libre: cada vez que una criatura con sangre muera a 5 pies de ti, puedes gastar 1 carga y usar tu reacción para drenar su sangre y ganar puntos de golpe temporales iguales a su valor de desafío (mínimo 1)."
  },
  mountainHeartGinseng: {
    lore: "Ginseng dorado con vetas rojo brillante parecido a una pepita de oro del corazón de la montaña, famoso por reforzar la vitalidad.",
    effect: "Tienes ventaja en las tiradas de salvación de Constitución durante 8 horas tras usar esta hierba."
  },
  giantsSilk: {
    lore: "Raíces petrificadas de árboles prehistóricos que parecen cuerda de piedra pero son increíblemente ligeras y flexibles.",
    effect: "Puede usarse como 60 pies de cuerda; obtienes ventaja en cualquier prueba de Fuerza al usarla para empujar, tirar, levantar o trepar."
  },
  fiendsgateWisteria: {
    lore: "Glicinia con una veta amarilla que palpita con un resplandor sereno en lugares donde ocurrió un hecho sagrado; su sola presencia repele a los infernales.",
    effect: "Como parte de tu movimiento puedes esparcir sus pétalos a tus pies al caminar para trazar una línea de hasta 30 pies. Si un infernal intenta cruzarla debe superar una salvación de Sabiduría CD 15 o su velocidad se reduce a 0 durante el resto de su turno."
  },
  everwortRoot: {
    lore: "Raíz dorada retorcida en forma de infinito que crece en zonas áridas pero rebosa de un líquido ambarino capaz de prolongar el poder de las pociones.",
    effect: "Como acción puedes verter el líquido de esta raíz dentro de una poción para duplicar permanentemente cualquier duración asociada a su efecto."
  },
  ironleafThicket: {
    lore: "Arbusto resistente cuyas hojas brillan como metal gracias a un moho simbiótico extremadamente denso que puede transferirse temporalmente a la piel.",
    effect: "Durante 4 horas tras usar esta hierba obtienes un bonificador de +2 a la CA y tu piel adquiere un tono gris metálico brillante."
  },
  oraclesLeaf: {
    lore: "Hojas aromáticas de laderas montañosas cuyo humo dulce otorga una leve clarividencia para esquivar peligros.",
    effect: "Durante 4 horas tras usar esta hierba obtienes clarividencia menor: siempre que seas objetivo de un ataque, puedes usar tu reacción para imponer desventaja a ese ataque."
  },
  rumbleCotton: {
    lore: "Algodón de fibras rígidas pero flexibles que resiste vendavales y aludes; embutido en la ropa amortigua ondas de choque y vibraciones.",
    effect: "Obtienes resistencia al daño de trueno durante 4 horas tras usar esta hierba."
  },
  kiRinsBounty: {
    lore: "Ginkgo de hojas doradas que irradian luz sagrada y crecen en lugares casi inaccesibles; potencian al máximo cualquier curación recibida.",
    effect: "Durante 4 horas tras usar esta hierba, siempre que se tire un dado para restaurarte puntos de golpe, se usa el valor máximo de ese dado en lugar de tirarlo (si un efecto cura a varias criaturas a la vez, las demás tiran normalmente).",
    note: "«Eso de que los ki-rin esconden estos árboles es absurdo: sus hojas simplemente provocan euforia y amnesia a corto plazo, ¡y la gente olvida dónde los encontró!» — Hamund"
  },
  shiftersJasmine: {
    lore: "Flor de jazmín nacarada que cambia de color con la luz; al quemarse e inhalarse como incienso permite remodelar el propio cuerpo.",
    effect: "Al prepararla debes visualizar mentalmente una forma humanoide realista (puede diferir en raza, sexo, proporciones o edad). Al usarla, tu cuerpo cambia permanentemente para adoptar esa forma; tus estadísticas y rasgos raciales originales no cambian."
  },
  odourBegonia: {
    lore: "Begonia rojo vivo que acumula un compuesto de olor penetrante a acetona capaz de anular temporalmente el olfato en entornos fétidos.",
    effect: "Durante 4 horas tras usar esta hierba pierdes por completo el sentido del olfato."
  },
  huntersMud: {
    lore: "Barro enriquecido con hojas descompuestas de musgo olfactaria que neutraliza por completo el olor corporal; muy usado por cazadores.",
    effect: "Durante 8 horas tras usar esta hierba no produces olor alguno y cualquier aroma que intente adherirse a ti queda neutralizado al instante."
  },
  sillypad: {
    lore: "Nenúfar mágico del que emana una musiquilla alegre y que provoca transformaciones cómicas e inofensivas al frotarlo en la piel.",
    effect: "Como acción puedes frotarlo en tu piel para sufrir una transformación inofensiva según 1d6 durante 4 horas o hasta recibir restablecimiento menor (1: nariz grande, redonda y roja; 2: mata de pelo rizado verde brillante; 3: voz muy aguda; 4: tus pies chirrían al caminar si no vas en sigilo; 5: rostro blanco pálido; 6: euforia y risa inoportuna)."
  },
  fanana: {
    lore: "Racimo de frutos verdes aplastados como un abanico cuyas cáscaras inmaduras guardan gas a presión.",
    effect: "Tiene 1d6 cargas (frutos). Como acción gastas 1 o más cargas para reventar frutos y liberar una ráfaga de viento de 5 pies de ancho por 5 pies de largo por carga gastada, capaz de apagar llamas abiertas y derribar objetos pequeños (no derriba criaturas)."
  },
  chefsTrick: {
    lore: "Tallo parecido a una caña de azúcar capaz de imitar cualquier sabor en el que piense quien lo espolvorea sobre comida o bebida.",
    effect: "Como acción puedes desmenuzarlo sobre un alimento o bebida pensando en un sabor concreto: sabrá exactamente a eso (quien lo consuma puede hacer una prueba de Sabiduría (Percepción) CD 20 para notar que es artificial)."
  },
  trollsSnot: {
    lore: "Lianas verde pálido colgantes y pegajosas que atrapan insectos como telarañas; su aceite impregna las manos de una sustancia adherente.",
    effect: "Durante 8 horas tras usar esta hierba tus manos segregan una sustancia pegajosa que te otorga ventaja en pruebas de Fuerza (Atletismo) para trepar o apresar y evita que te desarmen involuntariamente de un objeto que sostengas."
  },
  mudBane: {
    lore: "Planta de pantano de hojas corrientes pero raíz parecida a un rábano mortalmente tóxica que provoca convulsiones violentas.",
    effect: "Contiene 1d3 cargas. Gastas 1 carga para cubrir 1 arma cuerpo a cuerpo o hasta 10 piezas de munición con su savia tóxica durante 10 minutos: quien sea impactado debe superar una salvación de Constitución CD 18 o quedar Envenenado durante 1 minuto (si falla por 5 o más, además queda Incapacitado por convulsiones). Puede repetir la salvación al inicio de cada turno y al recibir daño para dejar de estar incapacitado."
  },
  lotusOfTheRavenQueen: {
    lore: "Loto negro rarísimo que resuena con la energía del Shadowfell y cuyos pétalos recuerdan picos de cuervo; su infusión frena a la muerte misma.",
    effect: "Durante las siguientes 24 horas tras usar esta hierba, si sufres un fallo en una tirada de salvación contra muerte puedes gastar 1 Dado de Golpe para negar ese fallo (1 Dado de Golpe por cada fallo que quieras negar)."
  },
  corpseHands: {
    lore: "Raíces carnívoras parecidas a una mano putrefacta que emerge del pantano y secreta un aceite necrótico en su «palma».",
    effect: "Esta hierba puede aplicarse a un arma cuerpo a cuerpo o hasta 10 piezas de munición. El arma recubierta se considera mágica e inflige 1d8 de daño necrótico adicional en su primer impacto con éxito de cada turno. El efecto dura 1 hora."
  },
  maidenMoss: {
    lore: "Musgo largo, fino y amarillo que rodea la base de grandes árboles para mantener alejados a parásitos e insectos.",
    effect: "Al prepararla debes mezclar su polvo con 1 vial de sangre de una criatura a tu elección para formar una pasta aplicable a una criatura Mediana o menor o al perímetro de un área de hasta 60 pies. Durante 24 horas, cualquier criatura del mismo tipo que la sangre usada con Inteligencia 5 o menor debe superar una salvación de Sabiduría CD 15 al intentar acercarse a 5 pies, o gastar el resto de su movimiento alejándose todo lo posible (si supera, queda inmune 24 h)."
  },
  lucidityLavender: {
    lore: "Lavanda aromática en forma de punta de flecha cuyo humo al quemarse despeja la mente de ilusiones y engaños.",
    effect: "Durante 4 horas tras usar esta hierba disciernes automáticamente la verdadera naturaleza de cualquier ilusión que mires y tienes ventaja en pruebas o salvaciones para detectar si un sonido es una imitación o artificial.",
    note: "«Su lucidez me salvó de un espejismo en el desierto, de un diablo entre sus imágenes y hasta de casarme con una bruja de pantano disfrazada.» — Hamund"
  },
  bansheeVine: {
    lore: "Enredadera azul pálido de manglares salobres que se seca en cuerdas llenas de bolsas de aire; al partirla emite un alarido ensordecedor.",
    effect: "Como acción puedes partir esta hierba por la mitad para liberar un alarido agudo: todas las criaturas a 30 pies que puedan oír deben superar una salvación de Constitución CD 14 o quedar Aturdidas hasta el inicio de tu siguiente turno."
  },
  fairybedReed: {
    lore: "Junco rematado por una almohadilla algodonosa cuyas semillas y aceite amortiguan el entrechocar de las armaduras.",
    effect: "Puedes emplear 10 minutos en aplicarte esta hierba rellenando la armadura con sus semillas y lubricando sus juntas con su aceite para ignorar cualquier desventaja en pruebas de Destreza (Sigilo) impuesta por tu armadura."
  },
  sorkRoot: {
    lore: "Raíz blanda y empapada que produce enzimas capaces de hacer segregar un moco sumamente resbaladizo por los poros.",
    effect: "Como acción puedes empezar a masticar esta raíz (hasta 5 minutos en total, seguidos o por tramos): mientras la masticas, cualquier prueba de Fuerza para apresarte tiene desventaja y no sufres penalizaciones al escurrirte por espacios estrechos."
  },
  hagsHair: {
    lore: "Liana grisácea colgante que crece sobre árboles enfermos absorbiendo parásitos; hervida y bebida detiene infecciones y enfermedades.",
    effect: "Al usar esta hierba te vuelves inmune a las enfermedades durante las siguientes 24 horas y se detienen por completo el avance y los síntomas de cualquier enfermedad que padezcas actualmente."
  },
  lichLichen: {
    lore: "Liquen blanco pálido parecido a polvo de huesos que crece en campos de batalla desolados y huele a cadáver momificado, enmascarando a los vivos ante los no muertos.",
    effect: "Tras usar esta hierba, las criaturas de tipo no muerto tienen desventaja en las pruebas de Sabiduría (Percepción) que realicen para detectarte."
  },
  gluebell: {
    lore: "Planta carnívora de gran flor roja cuyo néctar dulce atrae presas hacia un adhesivo tan tenaz que forma parte de la receta del pegamento soberano.",
    effect: "Contiene 1d4 onzas de secreción adhesiva (1 onza cubre 1 pie cuadrado). Tarda 1 minuto en fraguar y crea una unión permanente entre dos objetos que solo puede romperse con disolvente universal, aceite de etereidad o disipar magia.",
    note: "«Al abrir el capullo prepárate para encontrar insectos, mephits e incluso algún pixie descompuesto dentro.» — Hamund"
  },
  prepyrus: {
    lore: "Junco de tallos papiráceos muy usado en pantanos como pergamino mágico que ayuda a los lanzadores de conjuros a reorganizar su repertorio.",
    effect: "Durante un descanso corto puedes escribir encantamientos sobre esta hierba para cambiar tu lista de conjuros preparados (sigues necesitando el tiempo habitual de preparación por conjuro). Solo puede usarse una vez."
  },
  graveRoot: {
    lore: "Raíz seca y gris que solo brota en lugares de muerte y actúa como amuleto protector contra energías necróticas.",
    effect: "Obtienes resistencia al daño necrótico durante 4 horas tras usar esta hierba.",
    note: "«Su almizcle te hará oler como la casa de tus abuelos durante una semana entera.» — Hamund"
  },
  ghostLeaf: {
    lore: "Hojas traslúcidas y finas como telaraña que solo crecen en sombra profunda absorbiendo energía espectral.",
    effect: "Durante 1 hora, siempre que te muevas te vuelves incorpóreo, pudiendo atravesar criaturas y objetos sólidos como si fueran terreno difícil (sufres 1d10 de daño de fuerza si terminas tu movimiento dentro de un objeto sólido). Además, las criaturas con el rasgo Movimiento incorpóreo no pueden atravesarte."
  },
  naturesCurse: {
    lore: "Árbol infame cuya savia provoca ampollas ardientes y espasmos musculares atroces; su mera posesión es delito en muchas tierras.",
    effect: "Contiene 1d3 cargas. Gastas 1 carga para cubrir 1 arma cuerpo a cuerpo o hasta 10 piezas de munición con su savia tóxica durante 10 minutos: quien sea impactado debe superar una salvación de Constitución CD 18 o quedar Envenenado durante 1 minuto, sufriendo desventaja en todas las tiradas de salvación, velocidad reducida a la mitad y pérdida automática de la concentración en cualquier conjuro al inicio de su turno."
  },
  silverleaf: {
    lore: "Planta rara de hojas plateadas que resplandece tenuemente bajo la luz de la luna llena. Es muy codiciada en Barovia y en cualquier frontera acosada por bestias cambiantes.",
    effect: "Reducida a polvo fino (300 po), repele a los licántropos en un radio de 30 pies. Todo licántropo que intente entrar o permanecer en el área debe superar una tirada de salvación de Constitución CD 15 o quedar Incapacitado durante 1d4 minutos.",
    note: "«Si un lobo demasiado grande aúlla tras la niebla, más te vale llevar una bolsa de esto en el cinto.»"
  },
  specterflower: {
    lore: "Flor pálida y traslúcida que solo brota en bosques oscuros donde el velo entre los planos es delgado. Su raíz cuesta 50 po en bruto y se destila en un aceite plateado.",
    effect: "Preparada como aceite fantasmagórico (500 po), se aplica a un arma o munición. Hasta que el portador falle su primer ataque, el arma inflige daño completo a criaturas incorpóreas y espectrales."
  },
  bloodrootRealms: {
    lore: "Raíz retorcida de savia carmesí intenso, tan codiciada por vampiros como por alquimistas temerarios. Su cultivo es escaso y su comercio alcanza precios astronómicos.",
    effect: "Para criaturas vivas (1.000 po): exige salvación de Constitución CD 15 o quedar Paralizado durante 1 asalto; luego otorga +2 a salvaciones de Constitución durante 1d4 horas. Para vampiros: concede ventaja en pruebas de Carisma durante 1d4 horas, pero desata una Furia descontrolada si huelen sangre fresca. (Cuenta como hierba preparada sujeta a toxicidad si se combina con otra.)"
  },
  grimFlowers: {
    lore: "Conocidas popularmente como «trompetas de la muerte», estas flores oscuras en forma de cáliz crecen en cementerios y viejos campos de batalla desprendiendo un penetrante olor a cadáver.",
    effect: "Se emplean principalmente como reactivo alquímico funerario, componente para rituales de necromancia o para camuflar olores de descomposición. Valor habitual: 2 po."
  },
  gravefist: {
    lore: "Hongo blanco y nudoso que emerge del suelo húmedo con la forma inquietante de una mano esquelética cerrada. Abunda en criptas, sótanos olvidados y cavernas profundas.",
    effect: "Señala con fiabilidad la presencia de aire viciado o humedad fúnebre y sirve como base económica para ungüentos contra podredumbre y tintas de laboratorio. Valor habitual: 5 po."
  },
  darkberry: {
    lore: "Bayas de piel negro azabache que crecen en matorrales sombríos. Su jugo espeso parece absorber la luz ambiental como si fuese tinta sólida.",
    effect: "Cada baya cuesta 5 po. Al aplastarla como acción, libera una nube de oscuridad mágica de 5 pies de radio que dura 1d6 asaltos."
  },
  twilightBirch: {
    lore: "Árbol esbelto de corteza gris violácea cuya madera parece beber la luz del anochecer. Los brujos de la noche y clérigos del crepúsculo pagan fortunas por sus ramas.",
    effect: "Usada como foco o componente adicional (100 po/lb), permite una vez por descanso largo durante la noche lanzar un conjuro de los dominios de Muerte o Engaño como si fuera de un nivel superior."
  },
  darmanzarStalk: {
    lore: "Tallo fibroso de aroma acre y propiedades sagradas latentes que crece en claros protegidos. Las familias supersticiosas lo cuelgan en los dinteles de sus puertas.",
    effect: "Cada planta (10 po) disuade a los no muertos en un radio de 30 pies. Un no muerto debe superar una tirada de salvación de Sabiduría CD 8 para acercarse voluntariamente al tallo."
  },
  corpsebomb: {
    lore: "Hongo hinchado de piel grisácea que se alimenta de carroña en cavernas y tumbas húmedas. Si se golpea o se acerca al fuego, libera una nube letal de esporas.",
    effect: "Al reventar cubre un área de 40 pies: toda criatura que inhale las esporas debe superar salvación de Constitución CD 10 o sufrir 1d6 de daño perforante acumulado cada hora. Expuesto al fuego explota en un radio de 20 pies causando 3d6 de daño de fuego (salvación de Destreza CD 15 para mitad)."
  },
  fleshwort: {
    lore: "Hierba carnosa de tono rosado que suele florecer en antiguos campos de batalla. Sus hojas se machacan en un emplasto espeso que acelera el cierre de cortes.",
    effect: "Aplicada durante un descanso corto (10 po/oz), permite recuperar 1d6 PG adicionales."
  },
  spiritMoss: {
    lore: "Musgo espectral y pegajoso que cuelga de árboles muertos en pantanos brumosos. Reacciona al calor corporal enroscándose como dedos helados.",
    effect: "Cubre un radio de 10 pies: quien entre debe superar salvación de Destreza CD 13 o quedar apresado (Fuerza CD 11 para escapar). Mientras esté atrapado sufre 1d6+1 de daño por esporas por asalto y desventaja en todas sus pruebas."
  },
  crimsonLadies: {
    lore: "Delicadas flores rojo sangre cuyos pétalos húmedos recuerdan lágrimas. Su infusión induce visiones proféticas tan vívidas como dolorosas para la vista.",
    effect: "La flor seca vale 1 po/oz; preparada como té (800 po), exige salvación de Constitución CD 15 o quedar cegado 1d4+2 horas mientras recibes visiones del futuro, otorgando ventaja en 1 tirada de habilidad al día siguiente."
  },
  rubyBlushrose: {
    lore: "Rosa rojo intenso desprovista de espinas, admirada por la nobleza gótica. Su perfume dulce adormece el juicio y la voluntad de quienes se inclinan demasiado cerca.",
    effect: "A menos de 10 pies exige salvación de Constitución CD 15 o sufrir desventaja en salvaciones de Constitución y Sabiduría durante 2d6 minutos. Destilada como perfume (50 po por 10 dosis), la salvación es Constitución CD 11."
  },
  weepingTrees: {
    lore: "Árboles retorcidos cuyas vainas de semillas secas producen un murmullo agudo con la brisa otoñal, idéntico al llanto suave de personas ocultas en la espesura.",
    effect: "Sus semillas se venden por 2 po y resultan muy útiles para montar distracciones, ambientar rituales o reforzar trucos e ilusiones auditivas."
  },
  mallowTea: {
    lore: "Hojas aterciopeladas de color malva suave, muy utilizadas por órdenes de monjes y exorcistas para mantener la mente firme frente a intrusiones psíquicas.",
    effect: "En bruto vale 2 po/oz. Preparada como té (50 po), otorga ventaja en tiradas de salvación contra control mental o posesión hasta el final del siguiente descanso corto."
  },
  fairyBells: {
    lore: "Pequeñas flores en forma de campanilla de plata que tintinean incluso sin viento. Su sonido resulta insoportable para entidades provenientes de los Planos Inferiores.",
    effect: "Cada flor (2 po) obliga a los infernales a superar una tirada de salvación de Sabiduría CD 10 para acercarse a menos de 10 pies."
  },
  bloodstaunch: {
    lore: "Arbusto bajo de savia coagulante que resiste suelos áridos y pedregosos. Todo explorador veterano guarda un manojo para detener hemorragias en el camino.",
    effect: "Aplicada sobre una herida sangrante (10 po/planta), otorga 1 PG inmediato y concede una nueva tirada de salvación para detener el efecto de sangrado."
  },
  dathlilPetals: {
    lore: "Pétalos blancos y aromáticos que crecen en praderas templadas. Son un remedio popular entre herbolarios rurales para sobrellevar picaduras e intoxicaciones leves.",
    effect: "Consumidos en infusión o crudos (5 po/oz), conceden un bonificador +1 a las tiradas de salvación contra veneno durante 1 hora."
  },
  devaTears: {
    lore: "Flores cristalinas que destilan gotas tibias en lo alto de los montes. Su efecto curativo es notable, pero abusar de ellas agota severamente al organismo.",
    effect: "Cada dosis (30 po) cura 1d4+1 PG. Consumir dosis adicionales en el mismo día exige una salvación de Constitución (CD 5 acumulada) o caer inconsciente durante 2d4+1 horas; además, su uso repetido activa la regla de toxicidad herbal."
  },
  goldenweb: {
    lore: "Planta trepadora cuyos filamentos dorados parecen tela de araña. Al prensarla libera un aceite suave que neutraliza parte de la coagulación provocada por ciertos venenos.",
    effect: "Usada como cataplasma (5 po/lb), actúa como anticoagulante y otorga +1 a las pruebas de Medicina contra toxinas inyectadas."
  },
  redrootPaste: {
    lore: "Pasta amarga de raíz escarlata muy común en botiquines de campaña. Acelera la recuperación durante una pausa, aunque su sabor resulta desagradable sin preparación.",
    effect: "Cada dosis preparada (30 po) añade +1d4 PG a la curación de un descanso corto. Ingerir la raíz cruda exige salvación de Constitución CD 15 o sufrir náuseas. Preparada correctamente aplica curación en descanso corto y cuenta para el límite de hierba activa."
  },
  allathorneTea: {
    lore: "Arbusto espinoso de bayas oscuras que sobrevive a heladas extremas en tundras y cumbres. Su infusión mantiene un calor persistente en las extremidades.",
    effect: "Preparado como té (50 po/dosis), concede +1 a las tiradas de salvación contra frío y daño de frío durante 1 hora."
  },
  calithilWine: {
    lore: "Vino especiado elaborado con bayas pálidas de alta montaña. Los guardias y veteranos suelen beber una copa antes de enfrentarse a terrores desconocidos.",
    effect: "Una botella (200 po) otorga ventaja en tiradas de salvación contra el miedo hasta completar un descanso corto o largo."
  },
  stonewortPaste: {
    lore: "Ungüento gris y denso obtenido al moler líquenes calcificados de praderas abiertas. Al secarse sobre la piel crea una película fina y elástica de dureza pétrea.",
    effect: "Aplicada sobre la piel (250 po/dosis), otorga +1 a la CA durante 2d6 minutos. Usar más de una dosis al día impone -1 a pruebas y salvaciones de Destreza (además de activar la salvación de toxicidad si ya tienes otra hierba activa)."
  },
  spellbane: {
    lore: "Hoja púrpura oscura que crece únicamente a la sombra de peñascos antiguos. Atenúa la resonancia de la Urdimbre en el cuerpo de quien la mastica.",
    effect: "Cada hoja (25 po) impide lanzar conjuros durante 3d4 horas, pero a cambio concede ventaja en todas las tiradas de salvación contra magia durante ese mismo periodo."
  },
  aadarna: {
    lore: "Loto ceniciento de ciénagas tranquilas cuya savia disocia temporalmente la percepción física de la espiritual.",
    effect: "Cada dosis (250 po) otorga visión del Plano Astral durante 1 hora, pero deja al consumidor completamente ciego respecto al Plano Material."
  },
  guklullaPaste: {
    lore: "Ungüento denso y terroso muy valorado entre chamanes de pantano y tribus orcas por su sorprendente capacidad regenerativa.",
    effect: "Aplicada una vez por descanso largo (30 po/dosis), cura 1d4 PG (o 2d4 PG si el usuario es orco o semiorco)."
  },
  blackrootPoison: {
    lore: "Veneno viscoso extraído de raíces oscuras de la Infraoscuridad. Paraliza rápidamente los nervios cuando penetra en el torrente sanguíneo.",
    effect: "Veneno de herida (900 po/dosis). Quien lo sufra debe superar salvación de Constitución CD 13 o recibir 4d6 de daño de veneno y quedar Envenenado durante 1 hora; fallar por 5 o más deja Paralizado durante 1d6 minutos."
  },
  dragonSand: {
    lore: "Polvo ocre y cáustico cosechado del arbusto darkanda en desiertos implacables. Reacciona violentamente al aire y arde con una intensa llama verde.",
    effect: "Cada onza (1.000 po) inflige 1d4 de daño de ácido por asalto durante 1 minuto al contacto, y si se enciende arde con fuego verde el doble de tiempo de lo habitual."
  },
  jalapPoultice: {
    lore: "Cataplasma fibrosa y picante preparada en aldeas pantanosas para extraer ponzoñas de reptiles.",
    effect: "Cada dosis (50 po) permite realizar una tirada de salvación adicional para sobreponerse al veneno de serpiente."
  },
  fangLeafedPine: {
    lore: "Variedad rara del monte Baratok que a simple vista se confunde con el pino Kavan. Sus agujas son mucho más rígidas y afiladas, capaces de desgarrar ropa y piel.",
    effect: "Toda criatura que trepe o interactúe descuidadamente con este árbol debe superar una salvación de Constitución CD 10 o sufrir 2d4 de daño perforante.",
    note: "«Por cada 19 pinos Kavan encontrarás uno de estos esperando un descuido.» — Vaya"
  },
  darkMirrorweed: {
    lore: "Alga filamentosa tan oscura como las aguas del norte del lago Zarovich. Suele enredarse en remos, barcas y tobillos cerca de la orilla.",
    effect: "Al vadear zonas poco profundas infestadas, exige una salvación de Destreza CD 12 o quedar apresado; una criatura puede usar su acción para liberarse."
  },
  coarseSplintervine: {
    lore: "Enredadera común de las ciénagas de Berez que cuelga de los abetos grises. Está cubierta de espinas naranjas que se quiebran dentro de la herida al tocarla.",
    effect: "Quien toque las espinas sufre 1d4 de daño perforante y debe superar una prueba de Destreza (Acrobacias) CD 8 para extraer las astillas correctamente."
  },
  clericsFreshgrass: {
    lore: "Hierba alta de las charcas estancadas de Berez. Su tonalidad se oscurece con el otoño y es uno de los ingredientes básicos más valorados por los boticarios locales.",
    effect: "Secada y molida en polvo (requiere competencia con útiles de alquimia), sirve como componente para elaborar una Poción de curación."
  },
  wareratWeed: {
    lore: "Mala hierba de los bosques del suroeste de Svalich reconocible por su única raíz superficial con forma de cola de rata.",
    effect: "Al exprimir la raíz se obtiene un veneno insípido e inodoro que no requiere refinamiento e inflige 2d4 de daño de veneno a quien lo ingiera. Incluso trazas en la piel resultan peligrosas."
  },
  widowSpruce: {
    lore: "Abeto imponente de casi 100 pies en la base del monte Ghakis. Sus piñas son anormalmente grandes y se desprenden con facilidad bajo el viento helado.",
    effect: "Una criatura en la trayectoria de una piña al caer debe superar una salvación de Destreza CD 10 o sufrir 2d6 de daño contundente."
  },
  dudikova: {
    lore: "Hierba de espinas grises con puntas rojizas que crece cerca del lago Eddon. No es letal, pero actúa como un somnífero fulminante.",
    effect: "Quien la coma debe superar una salvación de Constitución CD 17 o caer de inmediato en un descanso largo profundo. (Cuenta para la regla de toxicidad si se combina con otra hierba preparada.)"
  },
  zarovichGrass: {
    lore: "Hierba alta y grisácea icónica de las riberas de Barovia. Aparenta ser inofensiva hasta que sus finas púas rasgan la piel al caminar entre ella.",
    effect: "Al atravesar un parche denso, toda criatura debe superar una salvación de Constitución CD 10 o sufrir 1d6 de daño perforante."
  },
  wolftail: {
    lore: "Planta acuática de la orilla occidental del lago Zarovich cuyas flores grises y sedosas recuerdan el pelaje de un lobo.",
    effect: "Utilizada como aislamiento en ropa invernal, otorga ventaja en todas las pruebas relacionadas con el clima frío."
  },
  underbridgeCrista: {
    lore: "Musgo grisáceo similar a la esfagno de banquete pero de olor pestilente, habitual bajo los puentes húmedos de Tser.",
    effect: "Comerlo impregna el cuerpo de un hedor persistente que impone desventaja en pruebas de Sigilo hasta el siguiente descanso largo."
  },
  heatberryBush: {
    lore: "Arbusto de las laderas frías de Baratok reconocible por sus bayas naranja brillante que brotan durante todo el año.",
    effect: "Comer sus bayas dulces y jugosas otorga resistencia al daño de frío durante 1 hora. (Compatible con toxicidad herbal.)"
  },
  mageTea: {
    lore: "Pequeño arbusto de flores rosa pálido y tallo leñoso que florece cerca del solsticio de verano en los montes de Barovia.",
    effect: "Al hervir sus flores en agua caliente se prepara una infusión ligeramente dulce con el efecto del conjuro Purificar comida y bebida."
  },
  sunkenMaple: {
    lore: "Variedad enana de arce que sobresale de las aguas del estanque Cahyrst en Berez. Su savia se refina en un elixir seductor.",
    effect: "Procesada con útiles de alquimia, produce un elixir que concede +2 a las pruebas de Carisma durante 2 horas. (Compatible con toxicidad herbal.)"
  },
  roeyenWort: {
    lore: "Planta acuática del río Luna que emerge cada otoño con una fluorescencia azul profunda semejante a un lirio.",
    effect: "Su polen, mezclado con sal y agua usando útiles de alquimia, sirve para fabricar una Poción de visión en la oscuridad."
  },
  witchButton: {
    lore: "Hongo verrugoso relleno de líquido que prospera entre las ruinas anegadas de Berez.",
    effect: "El líquido de un solo ejemplar es lo bastante tóxico como para refinarse (con útiles de alquimia) en una Poción de veneno."
  },
  vayaGrass: {
    lore: "Hierba fina y negra con diminutas flores grises descubierta cerca del lago Luna por la erudita Vaya, quien la bautizó al no hallar registro alguno en Barovia.",
    effect: "Masticarla durante unos instantes otorga ventaja en pruebas de Inteligencia durante 1 minuto. (Compatible con toxicidad herbal.)",
    note: "«Juro que pienso con mayor claridad cada vez que la mastico.» — Vaya"
  },
  barovulas: {
    lore: "Conocido como «hongo esclavo», brota directamente de cadáveres cerca del río Raven. Su sombrero rojo brillante recuerda sangre fresca.",
    effect: "Al interactuar con él exige una salvación de Constitución CD 8 o inhalar sus esporas tóxicas, sufriendo 2d4 de daño de veneno."
  },
  daylightEmpathus: {
    lore: "Planta baja de hojas amarillo pálido que crece lejos de la bruma de los rápidos del río Raven durante todo el año.",
    effect: "Sus hojas secas y pulverizadas (con útiles de alquimia) permiten destilar una Poción de leer mentes."
  },
  dragonsBreathBarovia: {
    lore: "Flor azul diminuta que florece todo el año en el paso de Tsolenka, indiferente a la nieve y al viento helado.",
    effect: "Refinada durante un descanso largo con útiles de alquimia, produce una Poción de resistencia al frío."
  },
  gravelsCompanion: {
    lore: "Musgo negro y suave que se camufla directamente sobre el camino de grava del paso de Tsolenka.",
    effect: "Procesado con útiles de alquimia produce una poción que aumenta la velocidad en +10 pies durante 24 horas. (Compatible con toxicidad herbal.)"
  },
  vespertilioAmare: {
    lore: "Flor caída y delicada habitual junto a las Puertas de Barovia. Pese a su belleza, encierra toxinas violentas.",
    effect: "Quien la coma debe superar una salvación de Constitución CD 10 o sufrir 3d6 de daño de veneno (si la supera, vomita la planta sin sufrir daño)."
  },
  apparativeBlossom: {
    lore: "Flor extraña del cruce del río Ivlis codiciada por exploradores que temen a acechadores invisibles.",
    effect: "Al comerla exige salvación de Constitución CD 10: si falla, la vomita al instante; si supera, puede ver criaturas y objetos invisibles durante 1 minuto."
  },
  blisteringMistwhip: {
    lore: "Enredadera gris pálido cubierta de vello espinoso que repta por la tierra del sur del lago Zarovich.",
    effect: "Al tocarla exige una salvación de Constitución CD 13 o sufrir un sarpullido agudo que impide realizar acciones durante 1 minuto."
  },
  faeRingMushroom: {
    lore: "Círculo de setas conectado por una única raíz subterránea en el noroeste de Svalich; aparece tras lluvias intensas.",
    effect: "Pararse en el centro exige una prueba de Inteligencia (Naturaleza) CD 14. Si tiene éxito, tira 1d4: (1) cura una maldición o enfermedad, (2) aparece una poción de curación, (3) puede lanzar Remendar una vez, (4) obtiene +1 a pruebas y salvaciones de Sabiduría hasta el siguiente descanso largo."
  },
  bonebriarBush: {
    lore: "Zarzas densas de ramas pálidas color hueso que crecen en muros cerrados en la penumbra profunda de Barovia.",
    effect: "Obstáculo natural que bloquea el movimiento (CA 15, material resistente). Si se cosecha con cuidado, sus ramas sirven como material equivalente al hueso."
  },
  foolsMoss: {
    lore: "Musgo verde oscuro semejante al esfagno que palpita levemente al tocarlo y parece reptar con lentitud sobre la corteza húmeda.",
    effect: "Solo crece en el lado de los árboles que mira al castillo Ravenloft. Exige Supervivencia CD 12 para no desorientarse (ventaja con brújula)."
  },
  klob: {
    lore: "Árbol perenne bajo de frutos moteados verde y amarillo. Sus piñas suelen contener 6 nueces (4 traen buena suerte; 7, mal augurio).",
    effect: "Al sacudirlo caen frutos con puntas afiladas (1 de daño perforante). La pulpa cruda es levemente tóxica, pero cocida se destila en un licor muy fuerte."
  },
  maidensTears: {
    lore: "Delicadas flores violetas en forma de trompeta que brotan tras el deshielo; los barovianos las regalan como símbolo de buena fortuna en bodas y viajes.",
    effect: "Sus bayas negras brillantes son venenosas: quien las coma debe superar una salvación de Constitución CD 13 o quedar Envenenado hasta un descanso largo o recibir curación. (Compatible con toxicidad herbal.)"
  },
  screamvine: {
    lore: "Enredadera leñosa de corteza marrón que trepa por muros y acantilados buscando luz; al cortarla o quemarla emite un chillido agudo.",
    effect: "Hervida en té espeso otorga ventaja en salvaciones contra enfermedades durante 8 horas (masticada cruda: 4 horas). (Compatible con toxicidad herbal.)"
  },
  shadowgrass: {
    lore: "Hierba gris, plana y rígida que prospera en sombra cerca de nudos de Morcant y vides gritonas.",
    effect: "Cuando se lanza un conjuro a 10 pies, absorbe la magia residual y crece hasta 4 pies en segundos (media cobertura). Trenzada en cuerda tiene 4 PG y requiere FUE CD 18 para romperla."
  },
  sunblotterThicket: {
    lore: "Zarza parásita pálida que coloniza copas enteras y termina matando los árboles que la sostienen.",
    effect: "Crea un dosel que bloquea por completo la luz: trata la zona como muy oscura (los personajes sin visión en la oscuridad ni luz quedan cegados)."
  },
  woodcress: {
    lore: "Brote plano y resistente a la sequía que crece incluso sobre grava o corteza en las ruinas de Barovia.",
    effect: "Fuente habitual pero insípida de alimento. Quien la ingiera sufre desventaja en tiradas de salvación contra el estado Hechizado durante 2 horas. (Compatible con toxicidad herbal.)"
  },
  fangleafWeed: {
    lore: "Planta rastrera de olor acre que absorbe la energía de las nieblas que rodean Barovia; presenta ejemplares masculinos y femeninos.",
    effect: "Al secar y fumar sus flores produce volutas de humo con forma de colmillos blancos. Quienes toleran la niebla (como los vistani) obtienen un efecto relajante suave."
  },
  tinderpetals: {
    lore: "Flores bajas de pétalos exteriores rojinegros e interior azul brillante que se inflaman espontáneamente en tiempo seco para dispersar semillas.",
    effect: "Entrar en su espacio exige salvación de Destreza CD 12 o sufrir 1d4 de daño de fuego (mitad si supera). Secas y molidas forman polvo yesca azul (arrojadizo 20 pies, CON CD 10 o cegado 1 asalto)."
  },
  candlegrass: {
    lore: "Junco verde pálido de lagos y marismas cuyas semillas maduras se liberan en un penacho algodonoso.",
    effect: "Todas sus partes son comestibles (aunque sosas). El tallo seco bañado en cera o sebo sirve como antorcha o luz tenue."
  },
  ghostOrchid: {
    lore: "Orquídea blanca y marchita de aroma dulzón cuyas raíces leñosas se anclan en el fango más profundo.",
    effect: "El terreno a su alrededor es esponjoso y peligroso (terreno difícil, velocidad a la mitad). Requiere Supervivencia CD 14 para evitar hundirse."
  },
  grubbon: {
    lore: "Tubérculo gris amarronado que crece en suelos húmedos y sueltos; tiene textura arenosa y sabor amargo floral.",
    effect: "Comestible básico en las marismas de Barovia, habitualmente preparado en picadillo con cebollas."
  },
  wolfsbaneBg: {
    lore: "Planta de montaña con flores rosadas, púrpura o azul oscuro muy similar al acónito común. Cultivada en jardín pierde parte de su virulencia.",
    effect: "Altamente venenosa: quien la ingiera debe superar salvación de Constitución CD 16 o sufrir 4d12 de daño de veneno (mitad si supera). El folclore afirma que fresca cura la licantropía el primer día tras el mordisco. (Compatible con toxicidad herbal.)"
  },
  aivless: {
    lore: "Arbusto espinoso de hojas grandes y oscuras que brota junto a caminos y pueblos; muy popular como té amargo entre los lugareños.",
    effect: "Para barovianos con alma o forasteros resulta alérgico: salvación de Constitución CD 13 o 1d4 de daño necrótico (mitad si supera). Los no muertos recuperan 1d4 PG (máximo una vez al día). (Compatible con toxicidad herbal.)"
  },
  ammaronna: {
    lore: "Arbusto de pequeñas flores rojas fáciles de cultivar en campos y patios urbanos.",
    effect: "Sus flores secas y molidas producen un polvo carmesí usado por engendros vampíricos y nobles para ocultar la palidez; funciona como kit de disfraz."
  },
  barovianHeartwood: {
    lore: "Árbol diminuto creado por los Poderes Oscuros como contingencia secreta contra Strahd; sus raíces matan toda vegetación en 30 pies a la redonda.",
    effect: "En su centro crece una estaca perfecta rodeada por un halo verde: alberga el arma legendaria Corazón de Barovia."
  },
  blackthistleVines: {
    lore: "Enredaderas mágico-parásitas de 10 pies cubiertas de espinas púrpuras y negras en espiral.",
    effect: "Atesoradas por druidas locales para rituales y para forjar el látigo de cardonegro (+1d4 veneno; +2d4 extra contra criaturas planta)."
  },
  burnblister: {
    lore: "Planta de raíces nudosas cuyas vainas guardan gases inflamables que estallan al contacto con el fuego.",
    effect: "En Barovia algunas despiertan como criaturas planta capaces de caminar y apresar presas (vulnerabilidad triple al fuego)."
  },
  daydreamerPeony: {
    lore: "Peonías azul cielo con estambre negro que siempre crecen en pares, semejando ojos ocultos en la maleza. Los vistani las consideran amuletos contra el mal de ojo.",
    effect: "Preparadas en té alucinógeno: salvación de Sabiduría CD 14. Si falla, queda Envenenado 1 hora; si supera, entra en trance 1 minuto viendo imágenes de criaturas que pasaron recientemente por el lugar. (Compatible con toxicidad herbal.)"
  },
  janusTree: {
    lore: "Árbol alto y nudoso de madera pálida sin hojas ni flores, exclusivo de Barovia.",
    effect: "De su tronco sobresalen decenas de rostros congelados en terror pertenecientes a barovianos sin alma: vivos, muertos e incluso por nacer."
  },
  morcantBurl: {
    lore: "Madera noble de tono púrpura originaria de la Floresta Temblorosa, extraordinariamente adaptada a las tierras oscuras de Barovia.",
    effect: "Las armas y armaduras de madera elaboradas con nudo de Morcant otorgan una bonificación mágica +1."
  },
  bluemoon: {
    lore: "Flor de pétalos azulados que forman un bulbo puntiagudo; los barovianos dicen que solo florece «una vez en luna azul».",
    effect: "Florece cuando una criatura muere cerca o cuando las nieblas traen nueva sangre. Los vistani la aprecian como símbolo de buena suerte."
  },
  blushingDamsels: {
    lore: "Flores rosa pálido intensamente fragantes que se abren durante un solo día en primavera antes de marchitarse.",
    effect: "Sus pétalos recién abiertos se destilan en un veneno rojo viscoso con sabor a rosa: salvación de Constitución CD 13 o 6d6 de daño de veneno (mitad si supera). (Compatible con toxicidad herbal.)"
  },
  eabrenkya: {
    lore: "Bulbo blanco de perfume dulce que era la flor favorita de Sergei, hermano menor de Strahd.",
    effect: "Purgada tras el asesinato de Sergei, hoy sobrevive en secreto en rincones sombríos. Quienes desafían al conde la cultivan, aunque su presencia suele divertir o irritar peligrosamente a Strahd."
  },
};
