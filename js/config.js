// =====================================================================
//  CONFIGURACIÓN: aquí se editan textos, fases, códigos y el escondite.
//  {nombre} se sustituye por el nombre de la jugadora.
// =====================================================================
window.CONFIG = {
  nombre: 'Judit',

  // Dirección de la web en GitHub Pages. Sale en el QR de tarjetas.html.
  // Cámbiala por la tuya: https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/
  url: 'https://ronky8.github.io/estrellas-perdidas/',

  // Modo secreto: mantén pulsada 2 segundos la esquina superior izquierda
  // de la pantalla y escribe este PIN.
  pinSecreto: '1225',

  // Escondite final del regalo (lo revela Estela al final)
  escondite: 'en el estudio',
  pistaEscondite: 'Busca en el estudio: allí te espera algo con tres estrellas dentro.',

  // ---------------- Final ----------------
  // {escondite} se sustituye por el escondite de arriba. [pose] cambia el gesto de Estela.
  // paginaRegalo: a partir de qué frase de «despues» (contando desde 0) aparece el regalo en pantalla.
  final: {
    antes: [
      '[mano] ¡{nombre}! ¡Lo has conseguido! Los seis fragmentos han vuelto a mi observatorio.',
      '[hablar] Los Destellos no se lo creían. Han estado toda la tarde pegados al telescopio, mirándote.',
      '[sorpresa] Un momento... ¡las estrellas se están moviendo! ¡Mira, mira!'
    ],
    despues: [
      '[sorpresa] ¡Las tres Grandes Estrellas se han juntado en una sola! Hacía siglos que no brillaba así.',
      '[hablar] Has corrido con Kirby, has cazado a un Meowth, has tocado la ocarina, has ganado una carrera, has aspirado Boos... ¡y has hecho que Bowser se rinda!',
      '[mano] Las estrellas quieren darte las gracias. Mientras las buscabas, han dejado un regalo en tu casa.',
      '[hablar] Está {escondite}. Busca algo con tres estrellas dentro... y que no te lo quite Bowser, que sigue rondando.',
      '[mano] Feliz Navidad, {nombre}. Desde el observatorio te mandamos un abrazo enorme Estela y los Destellos.'
    ],
    paginaRegalo: 2,
    creditos: {
      bloques: [
        { titulo: 'Con muchísimo cariño', lineas: ['Idea, guion y escondites: Alex', 'Probadoras oficiales: Kira y Nala'] },
        { titulo: 'Personajes y mundos', lineas: ['Animal Crossing, Super Mario Galaxy,', 'Kirby, Pokémon Rubí y Zafiro,', 'Zelda: The Minish Cap, Mario Kart:', 'Super Circuit, Luigi\'s Mansion y', 'Mario & Luigi: Superstar Saga', 'son de Nintendo, HAL Laboratory,', 'Game Freak, Capcom y AlphaDream.', 'Este juego es un regalo casero', 'y no se vende.'] },
        { titulo: 'Sprites (The Spriters Resource)', lineas: ['Lolee, GamingGirl73, A.J. Nitro,', 'Polar Koala, voliol, RetroniGamer,', 'Smartypanda, Aquatics64,', 'maxuwl & boo, Jackster, Barubary,', 'Sonikku, EternalLight, Marnic,', 'Chaotic Death, spriterlicous,', 'Waluigi_09, Mr.C, BlueYoshi,', 'Colton, Mario Maker 69420', 'y Johnnie Electronic.', '¡Gracias por compartirlos!'] },
        { titulo: 'Y sobre todo', lineas: ['Gracias por jugar, {nombre}.', 'Ahora ve a abrir tu regalo.'] }
      ],
      cierre: '¡Feliz Navidad, {nombre}!'
    }
  },

  // ---------------- Intro ----------------
  // [pose] al principio de una frase cambia el gesto del personaje.
  // Canela: quieta, habla, charla, feliz, brazos, saluda, sorpresa, risa, reverencia
  // Estela: hablar, mano, sorpresa, quieta
  intro: {
    canela: [
      '[saluda] ¡Atención, atención! ¡Buenos días a todo el mundo! Bueno, a todo el mundo no... ¡Buenos días, {nombre}!',
      '[charla] Os habla Canela, desde la oficina de esta casa, con un aviso muy importante.',
      '[sorpresa] Anoche, mientras todos dormían, cayeron del cielo tres estrellas enormes. ¡PUM! ¡PUM! ¡Y PUM!',
      '[risa] Las gatitas ni se inmutaron, pero yo casi me echo el café por encima. ¡Ay, qué susto!',
      '[feliz] Las estrellas son de una señora muy elegante que vive en el espacio. Quiere hablar contigo.',
      '[reverencia] Te paso la llamada... ¡Que tengas un día estupendo! ¡Y abrígate, que es diciembre!'
    ],
    estela: [
      '[mano] Hola, {nombre}. Soy Estela. Desde mi observatorio cuido de los Destellos y de las estrellas.',
      '[sorpresa] Anoche, una lluvia de meteoritos sacudió el observatorio... y tres Grandes Estrellas cayeron hacia tu casa.'
    ],
    // (aquí se ve cómo se rompen)
    estela2: [
      '[hablar] Con el golpe se partieron por la mitad. Ahora hay seis fragmentos escondidos por tu hogar.',
      '[mano] Por suerte, unos viejos amigos han venido a ayudarte. Cada uno te guiará hasta un fragmento.',
      '[hablar] En cada escondite encontrarás una tarjeta con una palabra mágica. Escríbela y el fragmento volverá a brillar.',
      '[mano] Si te atascas, toca a este Destello y te dará una pista. No hay prisa: las estrellas saben esperar.',
      '[hablar] Cuando reúnas las tres Grandes Estrellas, te contaré un secreto. Uno muy especial.',
      '[mano] El primer fragmento cayó cerca de la cocina. Huele a tarta... y a alguien con mucha hambre.'
    ],
    pista: 'Toca la pantalla para pasar el texto. Cuando termine la historia, se abrirá el observatorio.'
  },

  // ---------------- Fases ----------------
  // codigo: lo que pone la tarjeta (se ignoran mayúsculas, tildes y espacios)
  // lugar: dónde está la tarjeta. mundo: nombre del mundo. estrella: 1-3 (cada una tiene 2 fragmentos)
  fases: [
    {
      id: 'kirby', mundo: 'Dream Land', guia: 'Kirby', lugar: 'la cocina', codigo: 'POYO', estrella: 1,
      color: '#ff8fb8',
      pista: 'Kirby tiene hambre... ¿dónde se guarda la comida? Mira bien por la cocina.',
      // Objetos del acertijo (sarten, almohada, cepillo) y cuál es el bueno
      opciones: ['almohada', 'sarten', 'cepillo'], correcta: 'sarten',
      textos: {
        intro: [
          '¡Poyo, poyo! «Traducción del idioma Kirby: ¡Hola, {nombre}! ¡Qué ilusión verte por Dream Land!»',
          '¡Poyo! «Un fragmento de estrella cayó en tu casa, justo donde se hace la comida. Y yo de comida sé MUCHÍSIMO.»',
          '«Muévete con las flechas, salta con A y aspira con B. Al final del camino te espera un acertijo... ¡y algo para picar!»'
        ],
        acertijo: '¡Poyo! «Tengo mango pero no soy fruta, me pongo al fuego sin quejarme y en mí se hacen las tortillas. ¡Aspira la respuesta!»',
        acertijoCorto: 'Tengo mango pero no soy fruta, me pongo al fuego y en mí se hacen las tortillas.',
        mal: '¡Puaj!',
        bien: [
          '¡POYO! «¡Una sartén! Eso solo puede significar una cosa: el fragmento está en la cocina.»',
          '«Busca por la cocina una tarjeta con un código y escríbelo en la siguiente pantalla. Yo te espero aquí merendando.»'
        ],
        resuelto: ['¡Poyo! «¡Ya resolviste el acertijo! El fragmento está en la cocina: busca la tarjeta y escribe su código.»'],
        pistaJuego: 'Avanza con ► hasta el final del camino. Si un Waddle Dee te molesta, mantén B para aspirarlo y vuelve a pulsar B para escupirlo.',
        pistaAcertijo: 'Las tortillas se hacen en una... ¡sartén! Ponte delante de ella y mantén pulsado B.'
      }
    },
    {
      id: 'pokemon', mundo: 'Ruta 1', guia: 'Meowth', lugar: 'los juguetes de las gatitas', codigo: 'MIAU', estrella: 1,
      color: '#ffd23f',
      pista: 'A Meowth le encantan las cosas que brillan... y los juguetes de gato. Busca en el comedor.',
      // Nombres que salen en LUCHAR → ¿QUIÉN ES? y cuál es el bueno
      opciones: ['PIKACHU', 'MEOWTH', 'EEVEE', 'TOGEPI'], correcta: 'MEOWTH',
      textos: {
        aparece: '¡Un POKéMON salvaje apareció!',
        pistas: [
          '¿Pero qué POKéMON es? Solo se ve su silueta...',
          'Pistas: dice «miau», le chiflan las monedas brillantes y lleva un amuleto dorado en la frente.',
          'Toca LUCHAR para adivinar quién es.'
        ],
        acierto: ['¡Es MEOWTH! Y parece que no quiere pelea: solo quiere mimos.', '¡Es tu oportunidad! Abre la MOCHILA y lánzale la POKé BALL.'],
        fallo: ['¡No es {x}! El POKéMON salvaje te mira con cara de «¿en serio?».'],
        luchar: ['¡No, hombre, no! ¡A un gatito no se le pega! Mejor usa la POKé BALL de la MOCHILA.'],
        antes: ['¡Espera! Primero averigua quién es: toca LUCHAR y elige su nombre.'],
        pokemon: ['Tus POKéMON están en casa durmiendo la siesta con las gatitas.'],
        huir: ['¡No puedes huir! Hay un fragmento de estrella en juego.'],
        chuche: ['¡Ñam! El POKéMON se ha zampado la chuche de atún... y ahora te mira con ojitos.'],
        atrapado: ['¡Ya está! ¡MEOWTH atrapado!', 'Se registrarán los datos de MEOWTH en la POKéDEX.'],
        dexInfo: ['Nº 052', 'MEOWTH', 'POKéMON Gato', 'ALT. 0,4 m', 'PESO 4,2 kg'],
        pokedex: [
          'Le encantan las cosas redondas y brillantes. Por la noche sale a buscarlas y se las lleva a su escondite.',
          'Este ejemplar encontró un fragmento de estrella y lo escondió donde más le gusta jugar: entre los juguetes de las gatitas, en el comedor.'
        ],
        pistaQuien: 'Dice «miau» y lleva un amuleto en la frente... ¡es un gato! Toca LUCHAR y elige MEOWTH.',
        pistaBall: 'Toca MOCHILA y luego POKé BALL.'
      }
    },
    {
      id: 'zelda', mundo: 'Hyrule', guia: 'Link y Navi', lugar: 'debajo del felpudo', codigo: 'HYRULE', estrella: 2,
      color: '#5fd068',
      pista: '¡Hey, listen! Los mejores secretos de Hyrule están bajo los pies... justo al entrar en casa.',
      // Canción que abre el cofre (A, D=▼, R=►, L=◄, U=▲). Por defecto, la Nana de Zelda.
      cancion: ['L', 'U', 'R', 'L', 'U', 'R'],
      textos: {
        lugarJuego: 'Casa de Link',
        intro: [
          '¡Hey, listen! ¡Hola, {nombre}! Soy Navi, el hada de Link.',
          'Un fragmento de estrella cayó del cielo y se coló en casa de Link. ¡Y Link lo ha guardado en un cofre!',
          'Pero el muy despistado lo selló con magia y ahora no hay quien lo abra... Toca el suelo para mover a Link y acércate al cofre de la alfombra.'
        ],
        ayuda: 'Toca el suelo para mover a Link. Toca el cofre para examinarlo.',
        cofre: [
          'El cofre está sellado con magia antigua. Tiene algo grabado en la tapa:',
          '«Solo me abriré con la nana que se canta a la princesa de Hyrule.»',
          '¡Hey, listen! ¡Eso es cosa de la ocarina! Toca los botones en el orden correcto.'
        ],
        tituloOcarina: 'Toca la ocarina',
        ocarinaAyuda: 'La nana de la princesa...',
        falloOcarina: ['Mmm... esa melodía no le hace ni cosquillas al cofre. ¡Prueba otra vez!'],
        ayudaOcarina: ['¡Hey, listen! Te dejo la partitura en el pentagrama. Solo tienes que seguirla.'],
        cancionOk: ['¡Has tocado la Nana de Zelda!', 'El sello mágico se deshace...'],
        bien: [
          '¡Has conseguido un fragmento de estrella! Bueno... la mitad de uno. La otra mitad está en tu casa de verdad.',
          '¡Hey, listen! En Hyrule los secretos se esconden siempre en el mismo sitio: justo donde se limpian las botas al entrar.',
          '¡Busca DEBAJO DEL FELPUDO de la entrada! Allí hay una tarjeta con el código.'
        ],
        resuelto: ['¡Hey, listen! La tarjeta está debajo del felpudo de la entrada. ¡Escribe su código!'],
        pistaJuego: 'Toca el suelo para que Link ande y luego toca el cofre que hay sobre la alfombra.',
        pistaOcarina: 'Es la Nana de Zelda: ◄ ▲ ► ◄ ▲ ►  (izquierda, arriba, derecha; y otra vez).'
      }
    },
    {
      id: 'mariokart', mundo: 'Circuito Mario', guia: 'Lakitu', lugar: 'el garaje', codigo: 'TURBO', estrella: 2,
      color: '#e8455a',
      pista: 'Todo buen piloto guarda su kart en el mismo sitio. ¡Al garaje, a toda pastilla!',
      textos: {
        intro: [
          '¡Hola, {nombre}! Soy Lakitu, el juez de pista. Me han dicho que eres la mejor piloto de la casa...',
          'Un fragmento de estrella cayó en el Circuito Mario y solo se lo daré a quien gane la carrera. ¡Pilotarás a Yoshi!',
          'Mantén ◄ o ► para girar; Yoshi acelera solo. Si coges una caja ?, toca el champiñón y... ¡TURBO!',
          'Una sola vuelta. ¿Lista? ¡Atenta al semáforo!'
        ],
        rescate: '¡Lakitu al rescate!',
        bien: [
          '¡Increíble! ¡Primer puesto! Yoshi está tan contento que se ha comido tres plátanos de la emoción.',
          'Toma el fragmento de estrella... Bueno, la mitad. La otra mitad la tiene guardada otro gran piloto.',
          'Todo buen piloto deja su kart en el mismo sitio al acabar la carrera: ¡en el GARAJE! Allí te espera una tarjeta con el código.'
        ],
        resuelto: ['¡La tarjeta te espera en el garaje! Escribe su código, campeona.'],
        pistaCarrera: 'Mantén ◄ o ► para girar. Yoshi acelera solo y, si no tocas nada, se endereza hacia la carretera. Si te pierdes, Lakitu te recoge.'
      }
    },
    {
      id: 'luigi', mundo: 'Mansión Encantada', guia: 'Luigi y el Profesor E. Gadd', lugar: 'la habitación de matrimonio', codigo: 'BOO', estrella: 3,
      color: '#7be0a0',
      pista: 'Los fantasmas se esconden donde se duerme. Apaga la luz y entra sin miedo... bueno, con un poco.',
      textos: {
        lugarJuego: 'Casa de los hermanos',
        intro: [
          '¡Ah, hola, {nombre}! Soy el Profesor E. Gadd, el mayor experto en fantasmas del Reino Champiñón.',
          'Tres Boos se han colado en casa de Mario y Luigi, ¡y uno se ha llevado un fragmento de estrella!',
          'Luigi ha venido con mi Poltergust... aunque está temblando como un flan.',
          'Los Boos odian la luz. Mueve la linterna con el dedo y, cuando ilumines a uno, mantén la luz encima hasta que Luigi lo aspire.',
          'Ah, y una cosa... ¡los Boos siempre apagan la luz!'
        ],
        apagon: ['¡Mamma mia! ¡Se ha ido la luz! {nombre}, mueve la linterna con el dedo... ¡y escucha las risitas!'],
        ayuda: 'Arrastra el dedo para mover la linterna. ¡Pilla a los 3 Boos!',
        bien: [
          '¡Fantástico! ¡Los tres Boos dentro de la Poltergust! Luigi casi se desmaya, pero ha sido muy valiente.',
          'Al aspirarlos ha caído esto: medio fragmento de estrella. La otra mitad está en tu casa de verdad.',
          'Y ya sabes dónde se esconden los fantasmas: donde se duerme. Ve a la HABITACIÓN DE MATRIMONIO, apaga la luz... y busca la tarjeta con el código. ¡Sin miedo!'
        ],
        resuelto: ['La tarjeta está en la habitación de matrimonio, a oscuras. ¡Escribe su código!'],
        pistaJuego: 'Arrastra el dedo por la habitación: la linterna lo sigue. Cuando un Boo se maree, mantén la luz encima hasta que la barra verde se llene. Si oyes «¡jijiji!», mira ahí.'
      }
    },
    {
      id: 'bowser', mundo: 'Castillo de Bowser', guia: 'Mario y Luigi', lugar: 'el estudio', codigo: '', estrella: 3,
      color: '#ff9a3c',
      pista: 'Bowser se ha hecho fuerte en el estudio. ¡Ve allí y plántale cara!',
      textos: {
        lugarJuego: 'Castillo de Bowser',
        intro: [
          { q: 'Bowser', t: '¡GRUAJAJAJA! ¿Así que tú eres la tal {nombre}, la que va recogiendo fragmentos de estrella por ahí?' },
          { q: 'Bowser', t: '¡Pues el último me lo quedo YO! Lo voy a poner en lo alto de mi árbol de Navidad. Quedará precioso. Y terrorífico.' },
          { q: 'Mario', t: '¡Mamma mia! {nombre}, Bowser se ha encerrado con el fragmento en el ESTUDIO de tu casa.' },
          { q: 'Luigi', t: 'Ve allí y, cuando estés dentro, avísanos. Nosotros saltamos... ¡tú pulsas los botones!' }
        ],
        puerta: 'Bowser te espera en el ESTUDIO. Ve allí y, cuando estés dentro, pulsa el botón.',
        botonEstudio: '¡Ya estoy en el estudio!',
        combate: [
          { q: 'Bowser', t: '¡Has venido de verdad! Bueno... ¡pues a pelear! ¡Prepárate para mi aliento de fuego navideño!' },
          { q: 'Mario', t: 'Pulsa A para que salte yo y B para Luigi. Si vuelves a pulsar justo cuando caemos encima de Bowser, ¡rebotamos y le damos otra vez!' },
          { q: 'Luigi', t: 'Y cuando escupa fuego, pulsa el botón del que esté en peligro para que salte. ¡El botón brilla cuando toca!' }
        ],
        victoria: [
          { q: 'Bowser', t: '¡GRRR! ¡Vale, vale, me rindo! ¡Toma tu fragmento! Total, mi árbol ya tenía demasiadas luces...' },
          { q: 'Bowser', t: '... Y oye, {nombre}, que en este estudio hay algo raro. Algo con forma de regalo. No he sido yo, ¿eh? Yo solo pasaba por aquí.' },
          { q: 'Mario', t: '¡Wahoo! ¡Lo has conseguido, {nombre}! Lleva el último fragmento a Estela. ¡Las estrellas vuelven a estar completas!' }
        ],
        resuelto: [{ q: 'Mario', t: '¡Bowser ya se ha rendido! Lleva el último fragmento a Estela.' }],
        pistaCombate: 'Cuando le toque a Mario, pulsa A; a Luigi, B. Vuelve a pulsar justo cuando caiga sobre Bowser (el botón brilla) para darle dos veces. Si Bowser escupe fuego, pulsa el botón del hermano al que apunta para que salte. Aunque falles, los hermanos nunca caen.'
      }
    }
  ],

  // Efectos de sonido opcionales (si el archivo no existe se usa el sintetizador)
  sonidos: {}
};
