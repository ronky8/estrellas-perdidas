// =====================================================================
//  CONFIGURACIÓN: aquí se editan textos, fases, códigos y el escondite.
//  Los textos del juego están en catalán. {nombre} se sustituye por el nombre de la jugadora.
//  {saludo} se sustituye por «Bon dia» (6-12 h), «Bona tarda» (12-19 h) o «Bona nit» (a partir de las 19 h).
// =====================================================================
window.CONFIG = {
  nombre: 'Judit',

  // Dirección de la web en GitHub Pages. Sale en el QR de tarjetas.html.
  // Cámbiala por la tuya: https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/
  url: 'https://ronky8.github.io/estrellas-perdidas/',

  // Modo secreto: mantén pulsada 2 segundos la esquina superior izquierda
  // de la pantalla y escribe este PIN.
  pinSecreto: '1225',

  // Escondite final del regalo (lo revela Estela al final). Empieza por la preposición: «a l'estudi», «sota el llit»...
  escondite: 'a l\'estudi',
  pistaEscondite: 'Busca a l\'estudi: t\'hi espera una cosa amb tres estrelles a dins.',

  // ---------------- Final ----------------
  // {escondite} se sustituye por el escondite de arriba. [pose] cambia el gesto de Estela.
  // paginaRegalo: a partir de qué frase de «despues» (contando desde 0) aparece el regalo en pantalla.
  final: {
    antes: [
      '[mano] {nombre}! Ho has aconseguit! Els sis fragments han tornat al meu observatori.',
      '[hablar] Els Destells no s\'ho creien. Han passat tota la tarda enganxats al telescopi, mirant-te.',
      '[sorpresa] Un moment... les estrelles s\'estan movent! Mira, mira!'
    ],
    despues: [
      '[sorpresa] Les tres Grans Estrelles s\'han ajuntat en una de sola! Feia segles que no brillava així.',
      '[hablar] Has corregut amb en Kirby, has caçat un Meowth, has tocat l\'ocarina, has guanyat una cursa, has aspirat Boos... i has fet rendir en Bowser!',
      '[mano] Les estrelles et volen donar les gràcies. Mentre les buscaves, han deixat un regal a casa teva.',
      '[hablar] És {escondite}. Busca una cosa amb tres estrelles a dins... i que no te la prengui en Bowser, que encara ronda per aquí.',
      '[mano] Bon Nadal, {nombre}. Des de l\'observatori, l\'Estela i els Destells t\'enviem una abraçada enorme.'
    ],
    paginaRegalo: 2,
    creditos: {
      bloques: [
        { titulo: 'Amb moltíssim amor', lineas: ['Idea, guió i amagatalls: Alex', 'Provadores oficials: Kira i Nala'] },
        { titulo: 'Personatges i mons', lineas: ['Animal Crossing, Super Mario Galaxy,', 'Kirby, Pokémon Rubí i Safir,', 'Zelda: The Minish Cap, Mario Kart:', 'Super Circuit, Luigi\'s Mansion i', 'Mario & Luigi: Superstar Saga', 'són de Nintendo, HAL Laboratory,', 'Game Freak, Capcom i AlphaDream.', 'Aquest joc és un regal casolà', 'i no es ven.'] },
        { titulo: 'Sprites (The Spriters Resource)', lineas: ['Lolee, GamingGirl73, A.J. Nitro,', 'Polar Koala, voliol, RetroniGamer,', 'Smartypanda, Aquatics64,', 'maxuwl & boo, Jackster, Barubary,', 'Sonikku, EternalLight, Marnic,', 'Chaotic Death, spriterlicous,', 'Waluigi_09, Mr.C, BlueYoshi,', 'Colton, Mario Maker 69420', 'i Johnnie Electronic.', 'Gràcies per compartir-los!'] },
        { titulo: 'I sobretot', lineas: ['Gràcies per jugar, {nombre}.', 'Ara ves a obrir el teu regal.'] }
      ],
      cierre: 'Bon Nadal, {nombre}!'
    },
    // Mensaje para ella al final de los créditos: una línea por frase corta. Si ha encontrado las seis gatas (js/gatas.js), encima sale su dibujo
    gates: ['La Kira i la Nala t\'han acompanyat', 'durant aquesta experiència,', 't\'estimem molt els 3 ♥']
  },

  // ---------------- Intro ----------------
  // [pose] al principio de una frase cambia el gesto del personaje.
  // Canela: quieta, habla, charla, feliz, brazos, saluda, sorpresa, risa, reverencia
  // Estela: hablar, mano, sorpresa, quieta
  intro: {
    canela: [
      '[saluda] Atenció, atenció! {saludo} a tothom! Bé, a tothom no... {saludo}, {nombre}!',
      '[charla] Us parla la Canela, des de l\'oficina d\'aquesta casa, amb un avís importantíssim.',
      '[sorpresa] Ahir a la nit, mentre tothom dormia, van caure del cel tres estrelles enormes. PUM! PUM! I PUM!',
      '[risa] La Kira i la Nala ni es van immutar, però a mi gairebé em cau el cafè per sobre. Ai, quin ensurt!',
      '[feliz] Les estrelles són d\'una senyora molt elegant que viu a l\'espai. Vol parlar amb tu.',
      '[reverencia] Et passo la trucada... Que tinguis un dia fantàstic! I abriga\'t, que som al desembre!'
    ],
    estela: [
      '[mano] Hola, {nombre}. Soc l\'Estela. Des del meu observatori tinc cura dels Destells i de les estrelles.',
      '[sorpresa] Ahir a la nit, una pluja de meteorits va sacsejar l\'observatori... i tres Grans Estrelles van caure cap a casa teva.'
    ],
    // (aquí se ve cómo se rompen)
    estela2: [
      '[hablar] Amb el cop es van partir per la meitat. Ara hi ha sis fragments amagats per casa teva.',
      '[mano] Per sort, uns vells amics han vingut a ajudar-te. Cadascun et guiarà fins a un fragment.',
      '[hablar] A cada amagatall hi trobaràs una targeta amb una paraula màgica. Escriu-la i el fragment tornarà a brillar.',
      '[mano] Si t\'encalles, toca aquest Destell i et donarà una pista. No hi ha pressa: les estrelles saben esperar.',
      '[hablar] Quan reuneixis les tres Grans Estrelles, t\'explicaré un secret. Un de molt especial.',
      '[mano] El primer fragment va caure a prop de la cuina. Fa olor de pastís... i d\'algú amb molta gana.'
    ],
    pista: 'Toca la pantalla per passar el text. Quan s\'acabi la història, s\'obrirà l\'observatori.'
  },

  // ---------------- Fases ----------------
  // codigo: lo que pone la tarjeta (se ignoran mayúsculas, tildes y espacios)
  // lugar: dónde está la tarjeta, empezando por la preposición («a la cuina», «sota l'estora»...).
  // guia: quién te espera allí, con artículo («en Kirby»). mundo: nombre del mundo. estrella: 1-3 (cada una tiene 2 fragmentos)
  fases: [
    {
      id: 'kirby', mundo: 'Dream Land', guia: 'en Kirby', lugar: 'a la cuina', codigo: 'POYO', estrella: 1,
      color: '#ff8fb8',
      pista: 'En Kirby té gana... on es guarda el menjar? Mira bé per la cuina.',
      // Objetos del acertijo (sarten, almohada, cepillo) y cuál es el bueno; «nombres» es lo que sale en pantalla
      opciones: ['almohada', 'sarten', 'cepillo'], correcta: 'sarten',
      textos: {
        nombres: { sarten: 'Paella', almohada: 'Coixí', cepillo: 'Raspall' },
        intro: [
          'Poyo, poyo! «Traducció de l\'idioma Kirby: Hola, {nombre}! Quina il·lusió veure\'t a Dream Land!»',
          'Poyo! «Un fragment d\'estrella ha caigut a casa teva, just on es fa el menjar. I jo de menjar en sé MOLTÍSSIM.»',
          '«Mou-te amb les fletxes, salta amb A i aspira amb B. Si a l\'aire tornes a prémer A, m\'inflo i volo! Prem B per desinflar-me.»',
          '«Al final del camí t\'espera una endevinalla... i alguna cosa per picar!»'
        ],
        acertijo: 'Poyo! «Tinc mànec però no soc fruita, em poso al foc sense queixar-me i en mi es fan les truites. Aspira la resposta!»',
        acertijoCorto: 'Tinc mànec però no soc fruita, em poso al foc i en mi es fan les truites.',
        mal: 'Ecs!',
        bien: [
          'POYO! «Una paella! Això només pot voler dir una cosa: el fragment és a la cuina.»',
          '«Busca per la cuina una targeta amb un codi i escriu-lo a la pantalla següent. Jo t\'espero aquí berenant.»'
        ],
        resuelto: ['Poyo! «Ja has resolt l\'endevinalla! El fragment és a la cuina: busca la targeta i escriu-ne el codi.»'],
        pistaJuego: 'Avança amb ► fins al final del camí. Si un Waddle Dee et molesta, mantén B per aspirar-lo i torna a prémer B per escopir-lo. Si a l\'aire prems A diverses vegades, en Kirby vola.',
        pistaAcertijo: 'Les truites es fan en una... paella! Posa\'t davant seu i mantén premut B.'
      }
    },
    {
      id: 'pokemon', mundo: 'Ruta 1', guia: 'la Nala', lugar: 'al menjador, entre les joguines de la Kira i la Nala', codigo: 'MIAU', estrella: 1,
      color: '#ffd23f',
      pista: 'A la Nala li encanten les coses que brillen... i les joguines de gat. Busca al menjador.',
      // Combate de joc: la KIRA (Umbreon de la Judit) contra la NALA (un Meowth salvatge).
      // Els atacs gairebé no fan mal; quan la NALA es cansa (o menja llaminadures), es deixa atrapar.
      textos: {
        aparece: 'Ha aparegut la NALA salvatge! Té ganes de jugar...',
        envia: ['Endavant, KIRA!'],
        pregunta: 'Què hauria de fer la KIRA?',
        atacsKira: [
          { nom: 'ATAC RÀPID', efecte: ['La NALA ha rebut un copet... i ha fet veure que no li ha fet res.'] },
          { nom: 'MOSSEGADETA', efecte: ['Ha estat una mossegadeta de mentida. La NALA respon amb un «miau» ofès.'] },
          { nom: 'COP DE CUA', efecte: ['La cua de la KIRA li ha fet pessigolles al nas de la NALA!'] },
          { nom: 'MIRADA FIXA', efecte: ['La KIRA mira fixament la NALA... La NALA s\'ha posat nerviosa!'] }
        ],
        atacsNala: [
          { nom: 'ESGARRAPADA', efecte: ['La KIRA ni s\'ha immutat. Té el pèl massa gruixut!'] },
          { nom: 'BUFEC', efecte: ['«FFFFF!» La KIRA ha abaixat les orelles un moment.'] },
          { nom: 'COIXINETS', efecte: ['La NALA li ha donat copets amb les potes. Quin mal... que no fa!'] },
          { nom: 'SALT SORPRESA', efecte: ['La NALA ha saltat des de darrere el sofà. Però la KIRA ja s\'ho esperava!'] }
        ],
        cansada: ['La NALA està esgotada de tant jugar! Ara és el moment: llança-li una POKé BALL!'],
        escapa: ['Oh, no! La NALA ha sortit de la POKé BALL d\'un salt!', 'Encara té massa ganes de jugar. Cansa-la una mica més!'],
        pokemon: ['La KIRA no vol deixar la baralla per res del món!'],
        huir: ['No pots fugir! Hi ha un fragment d\'estrella en joc.'],
        chuche: ['Nyam! La NALA s\'ha cruspit la llaminadura de tonyina... i ara et mira amb ulls de xai.'],
        sinChuches: ['No et queden llaminadures! La NALA les ha fet desaparèixer totes.'],
        atrapado: ['Fet! NALA capturada!', 'Les dades de la NALA es registraran a la POKéDEX.'],
        dexInfo: ['Núm. 052', 'NALA', 'POKéMON Gat', 'ALÇ. 0,4 m', 'PES 4,2 kg'],
        pokedex: [
          'Li encanten les coses rodones i brillants. De nit surt a buscar-les i se les emporta al seu amagatall.',
          'Sempre està jugant a barallar-se amb la KIRA, però al final dormen juntes.',
          'Aquest exemplar va trobar un fragment d\'estrella i el va amagar on més li agrada jugar: entre les joguines de la Kira i la Nala, al menjador.'
        ],
        pistaLluita: 'Toca LLUITAR i tria un atac de la KIRA, o dona-li LLAMINADURES a la NALA perquè es cansi de jugar.',
        pistaBall: 'La NALA ja està cansada! Toca MOTXILLA i després POKé BALL.'
      }
    },
    {
      id: 'zelda', mundo: 'Hyrule', guia: 'en Link i la Navi', lugar: 'sota l\'estora de l\'entrada', codigo: 'HYRULE', estrella: 2,
      color: '#5fd068',
      pista: 'Hey, listen! Els millors secrets de Hyrule són sota els peus... just en entrar a casa.',
      // Canción que abre el cofre (A, D=▼, R=►, L=◄, U=▲). Por defecto, la Nana de Zelda.
      cancion: ['L', 'U', 'R', 'L', 'U', 'R'],
      textos: {
        lugarJuego: 'Casa d\'en Link',
        intro: [
          'Hey, listen! Hola, {nombre}! Soc la Navi, la fada d\'en Link.',
          'Un fragment d\'estrella ha caigut del cel i s\'ha colat a casa d\'en Link. I en Link l\'ha guardat en un cofre!',
          'Però el molt despistat l\'ha segellat amb màgia i ara no hi ha qui l\'obri... Toca el terra per moure en Link i acosta\'t al cofre de la catifa.'
        ],
        ayuda: 'Toca el terra per moure en Link. Toca el cofre per examinar-lo.',
        cofre: [
          'El cofre està segellat amb màgia antiga. Té una cosa gravada a la tapa:',
          '«Només m\'obriré amb la cançó de bressol que es canta a la princesa de Hyrule.»',
          'Hey, listen! Això és cosa de l\'ocarina! Toca els botons en l\'ordre correcte.'
        ],
        tituloOcarina: 'Toca l\'ocarina',
        ocarinaAyuda: 'La cançó de bressol de la princesa...',
        falloOcarina: ['Mmm... aquesta melodia no li fa ni pessigolles al cofre. Torna-ho a provar!'],
        ayudaOcarina: ['Hey, listen! Et deixo la partitura al pentagrama. Només l\'has de seguir.'],
        cancionOk: ['Has tocat la Cançó de bressol de Zelda!', 'El segell màgic es desfà...'],
        bien: [
          'Has aconseguit un fragment d\'estrella! Bé... la meitat d\'un. L\'altra meitat és a casa teva de veritat.',
          'Hey, listen! A Hyrule els secrets s\'amaguen sempre al mateix lloc: just on et neteges les botes en entrar.',
          'Busca SOTA L\'ESTORA de l\'entrada! Hi ha una targeta amb el codi.'
        ],
        resuelto: ['Hey, listen! La targeta és sota l\'estora de l\'entrada. Escriu-ne el codi!'],
        pistaJuego: 'Toca el terra perquè en Link camini i després toca el cofre que hi ha sobre la catifa.',
        pistaOcarina: 'És la Cançó de bressol de Zelda: ◄ ▲ ► ◄ ▲ ►  (esquerra, amunt, dreta; i un altre cop).'
      }
    },
    {
      id: 'mariokart', mundo: 'Circuit Mario', guia: 'en Lakitu', lugar: 'al garatge', codigo: 'TURBO', estrella: 2,
      color: '#e8455a',
      pista: 'Tot bon pilot guarda el kart al mateix lloc. Cap al garatge, a tota pastilla!',
      textos: {
        intro: [
          'Hola, {nombre}! Soc en Lakitu, el jutge de pista. M\'han dit que ets la millor pilot de la casa...',
          'Un fragment d\'estrella ha caigut al Circuit Mario i només el donaré a qui guanyi la cursa. Pilotaràs en Yoshi!',
          'Mantén ◄ o ► per girar; en Yoshi accelera sol. Agafa les caixes ? i toca el botó de la dreta per fer servir l\'objecte que et toqui.',
          'Compte amb els plàtans de la pista, que fan relliscar! Les closques i el llamp els treuen del mig, i amb l\'estrella ni els notaràs.',
          'Una sola volta. A punt? Atenta al semàfor!'
        ],
        rescate: 'En Lakitu al rescat!',
        botonObjeto: 'OBJECTE',
        bien: [
          'Increïble! Primer lloc! En Yoshi està tan content que s\'ha menjat tres plàtans de l\'emoció.',
          'Té, el fragment d\'estrella... Bé, la meitat. L\'altra meitat la guarda un altre gran pilot.',
          'Tot bon pilot deixa el kart al mateix lloc en acabar la cursa: al GARATGE! Allà t\'espera una targeta amb el codi.'
        ],
        resuelto: ['La targeta t\'espera al garatge! Escriu-ne el codi, campiona.'],
        pistaCarrera: 'Mantén ◄ o ► per girar. En Yoshi accelera sol i, si no toques res, s\'endreça cap a la carretera. Les caixes ? donen objectes: toca el botó de la dreta per fer-los servir. Si et perds, en Lakitu et recull.'
      }
    },
    {
      id: 'luigi', mundo: 'Mansió Encantada', guia: 'en Luigi i el professor E. Gadd', lugar: 'a l\'habitació de matrimoni', codigo: 'BOO', estrella: 3,
      color: '#7be0a0',
      pista: 'Els fantasmes s\'amaguen on es dorm. Apaga el llum i entra-hi sense por... bé, amb una mica.',
      textos: {
        lugarJuego: 'Casa dels germans',
        intro: [
          'Ah, hola, {nombre}! Soc el professor E. Gadd, el més gran expert en fantasmes del Regne Xampinyó.',
          'Uns quants Boos s\'han colat a casa d\'en Mario i en Luigi... i el seu cap, el GRAN BOO, s\'ha endut un fragment d\'estrella!',
          'En Luigi ha vingut amb la meva Poltergust... tot i que tremola com un flam.',
          'Els Boos odien la llum. Mou la llanterna amb el dit i, quan n\'il·luminis un, mantén-hi la llum a sobre fins que en Luigi l\'aspiri.',
          'Ah, i una cosa... els Boos sempre apaguen el llum!'
        ],
        apagon: ['Mamma mia! Se n\'ha anat el llum! {nombre}, mou la llanterna amb el dit... i escolta les rialletes!'],
        ayuda: 'Arrossega el dit per moure la llanterna i atrapa tots els Boos!',
        ronda2: ['Bona feina! Però... encara se senten rialles. N\'hi ha quatre més, i aquests són més espavilats: quan la llum se\'ls acosta, s\'aparten!', 'Acosta-t\'hi a poc a poc i, quan s\'aturin, il·lumina\'ls.'],
        granBoo: ['Ui, ui, ui... aquesta rialla tan greu... És el GRAN BOO! És ell qui té el fragment!', 'És molt fort: hauràs d\'aguantar-hi la llum molta estona. S\'escaparà un parell de cops, però la barra no es buida. No et rendeixis!'],
        huida: 'S\'ha escapat!',
        pistaGran: 'Mantén la llum sobre el Gran Boo fins que la barra s\'ompli del tot. Quan s\'escapi, busca\'l seguint les rialles: la barra no es buida.',
        bien: [
          'Fantàstic! El Gran Boo i tota la seva colla dins la Poltergust! En Luigi gairebé es desmaia, però ha estat molt valent.',
          'En aspirar-los ha caigut això: mig fragment d\'estrella. L\'altra meitat és a casa teva de veritat.',
          'I ja saps on s\'amaguen els fantasmes: on es dorm. Ves a l\'HABITACIÓ DE MATRIMONI, apaga el llum... i busca la targeta amb el codi. Sense por!'
        ],
        resuelto: ['La targeta és a l\'habitació de matrimoni, a les fosques. Escriu-ne el codi!'],
        pistaJuego: 'Arrossega el dit per l\'habitació: la llanterna el segueix. Quan un Boo es mareja, mantén-hi la llum a sobre fins que la barra verda s\'ompli. Si sents «jijiji!», mira cap allà.'
      }
    },
    {
      id: 'bowser', mundo: 'Castell de Bowser', guia: 'en Mario i en Luigi', lugar: 'a l\'estudi', codigo: '', estrella: 3,
      color: '#ff9a3c',
      pista: 'En Bowser s\'ha fet fort a l\'estudi. Ves-hi i planta-li cara!',
      textos: {
        lugarJuego: 'Castell de Bowser',
        intro: [
          { q: 'Bowser', t: 'GRUAJAJAJA! Així que tu ets aquella tal {nombre}, la que va recollint fragments d\'estrella per aquí?' },
          { q: 'Bowser', t: 'Doncs l\'últim me\'l quedo JO! El posaré a dalt de tot del meu arbre de Nadal. Quedarà preciós. I terrorífic.' },
          { q: 'Mario', t: 'Mamma mia! {nombre}, en Bowser s\'ha tancat amb el fragment a l\'ESTUDI de casa teva.' },
          { q: 'Luigi', t: 'Ves-hi i, quan hi siguis, avisa\'ns. Nosaltres saltem... i tu prems els botons!' }
        ],
        puerta: 'En Bowser t\'espera a l\'ESTUDI. Ves-hi i, quan hi siguis, prem el botó.',
        botonEstudio: 'Ja soc a l\'estudi!',
        combate: [
          { q: 'Bowser', t: 'Has vingut de veritat! Doncs... a lluitar! Prepara\'t per al meu alè de foc nadalenc!' },
          { q: 'Mario', t: 'Prem A perquè salti jo i B perquè salti en Luigi. Si tornes a prémer just quan caiem sobre en Bowser, rebotem i li fem un altre cop!' },
          { q: 'Luigi', t: 'I quan escupi foc, prem el botó del que estigui en perill just abans que li arribi. Si t\'hi costa, el botó brillarà per avisar-te.' }
        ],
        turnoMario: 'Torn d\'en Mario! Prem A per saltar sobre en Bowser.',
        turnoLuigi: 'Torn d\'en Luigi! Prem B per saltar sobre en Bowser.',
        otraVez: 'Torna a prémer just en caure sobre en Bowser!',
        fuegoMario: 'Foc cap a en Mario! Prem A just abans que arribi.',
        fuegoLuigi: 'Foc cap a en Luigi! Prem B just abans que arribi.',
        fuegoDoble: 'Dues boles! Prem A o B just abans de cada una.',
        derrota: [
          { q: 'Bowser', t: 'GRUAJAJAJA! Fora de combat! Aquest fragment ja és meu!' },
          { q: 'Mario', t: 'Mamma mia... Tranquil·la, {nombre}, tornem-hi! Aquest cop el botó brillarà just quan toqui prémer.' },
          { q: 'Luigi', t: 'Som-hi! Aquesta vegada no se\'ns escapa!' }
        ],
        victoria: [
          { q: 'Bowser', t: 'GRRR! D\'acord, d\'acord, em rendeixo! Té el teu fragment! Total, el meu arbre ja tenia massa llums...' },
          { q: 'Bowser', t: '... I escolta, {nombre}, en aquest estudi hi ha una cosa estranya. Una cosa amb forma de regal. No he estat jo, eh? Jo només passava per aquí.' },
          { q: 'Mario', t: 'Wahoo! Ho has aconseguit, {nombre}! Porta l\'últim fragment a l\'Estela. Les estrelles tornen a estar completes!' }
        ],
        resuelto: [{ q: 'Mario', t: 'En Bowser ja s\'ha rendit! Porta l\'últim fragment a l\'Estela.' }],
        pistaCombate: 'Quan sigui el torn d\'en Mario, prem A; el d\'en Luigi, B. Torna a prémer just quan caigui sobre en Bowser per fer-li dos cops. Quan en Bowser escupi foc, prem el botó del germà a qui apunta just abans que li arribi. Si tardes massa a prémer, en Bowser s\'impacienta i ataca: vigila la barra de sobre el botó! Si cauen tots dos, es torna a començar i el botó brillarà per ajudar-te.'
      }
    }
  ],

  // Música grabada. Si quitas una línea, en ese sitio vuelve a sonar la melodía sintetizada.
  // Si añades o cambias un archivo, añádelo también a la lista de sw.js y sube su VERSION.
  musica: {
    plaza: 'assets/musica/plaza.mp3',               // anuncio de Canela
    espacio: 'assets/musica/espacio.mp3',           // Estela cuenta la historia
    observatorio: 'assets/musica/observatorio.mp3', // título y observatorio
    kirby: 'assets/musica/kirby.mp3',
    pokemon: 'assets/musica/pokemon.mp3',
    zelda: 'assets/musica/zelda.mp3',
    'zelda-nana': 'assets/musica/zelda-nana.mp3',      // Cançó de bressol de Zelda (sona en tocar-la amb l'ocarina)
    mariokart: 'assets/musica/mariokart.mp3',
    luigi: 'assets/musica/luigi.mp3',
    bowser: 'assets/musica/bowser.mp3',
    final: 'assets/musica/final.mp3',               // la Gran Estrella y los créditos
    // Músicas cortas de victoria (suenan una vez)
    'fragmento': 'assets/musica/fragmento.mp3',
    'gran-estrella': 'assets/musica/gran-estrella.mp3',
    'pokemon-victoria': 'assets/musica/pokemon-victoria.mp3',
    'mariokart-victoria': 'assets/musica/mariokart-victoria.mp3',
    'mariokart-estrella': 'assets/musica/mariokart-estrella.mp3',
    'luigi-victoria': 'assets/musica/luigi-victoria.mp3',
    'bowser-victoria': 'assets/musica/bowser-victoria.mp3'
  },

  // Efectos de sonido opcionales (si el archivo no existe se usa el sintetizador)
  // Cada nombre es un efecto del juego; el archivo lo sustituye por la grabación del juego original.
  sonidos: {
    // Kirby (Kirby Star Allies)
    kirbySalto: 'assets/sonidos/kirby-salto.mp3', inhale: 'assets/sonidos/kirby-aspira.mp3', exhale: 'assets/sonidos/kirby-bufa.mp3',
    flap: 'assets/sonidos/kirby-vola.mp3', spit: 'assets/sonidos/kirby-escupe.mp3',
    // Mario Kart Wii
    mkBeep: 'assets/sonidos/mk-cuenta.mp3', mkGo: 'assets/sonidos/mk-sortida.mp3', caja: 'assets/sonidos/mk-ruleta.mp3',
    turbo: 'assets/sonidos/mk-turbo.mp3', resbala: 'assets/sonidos/mk-trompo.mp3', rayo: 'assets/sonidos/mk-raig.mp3',
    motor: 'assets/sonidos/mk-motor.wav',
    // Luigi's Mansion
    jiji: 'assets/sonidos/boo-riu.mp3', clic: 'assets/sonidos/llanterna.mp3', aspira: 'assets/sonidos/poltergust.mp3',
    // Mario & Luigi: Bowser's Inside Story (veu d'en Bowser)
    rugido: 'assets/sonidos/bowser-rugit.mp3', bowserMal: 'assets/sonidos/bowser-mal.mp3', bowserRiu: 'assets/sonidos/bowser-riu.mp3', bowserNo: 'assets/sonidos/bowser-no.mp3',
    marioSalto: 'assets/sonidos/mario-salt.mp3', luigiSalto: 'assets/sonidos/luigi-salt.mp3', marioAy: 'assets/sonidos/mario-ai.mp3', luigiAy: 'assets/sonidos/luigi-ai.mp3',
    // Pokémon (Poké Ball i sons de les 4a gen.; atacs de Rubí/Safir). pkKira0..3 i pkNala0..3 = atacs en l'ordre de la llista
    pkWhoosh: 'assets/sonidos/pk-llanca.mp3', pkPoof: 'assets/sonidos/pk-surt.mp3', pkAbsorb: 'assets/sonidos/pk-absorbeix.mp3', pkShake: 'assets/sonidos/pk-sacseja.mp3', pkSwallow: 'assets/sonidos/pk-cura.mp3',
    pkKira0: 'assets/sonidos/pk-atac-rapid.mp3', pkKira1: 'assets/sonidos/pk-mossegada.mp3', pkKira2: 'assets/sonidos/pk-cop-cua.mp3', pkKira3: 'assets/sonidos/pk-mirada.mp3',
    pkNala0: 'assets/sonidos/pk-esgarrapada.mp3', pkNala1: 'assets/sonidos/pk-bufec.mp3', pkNala2: 'assets/sonidos/pk-coixinets.mp3', pkNala3: 'assets/sonidos/pk-salt.mp3',
    // Veu "animalès" de la Canela: les síl·labes originals d'Animal Crossing
    animales: 'assets/sonidos/animales.mp3'
  }
};
