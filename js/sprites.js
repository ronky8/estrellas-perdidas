// Sprites en pixel art definidos como texto + paleta. Se convierten a lienzos una sola vez.
// PROVISIONALES: Canela, Estela y el Destello se sustituirán por los sprites que descargues.
(function () {
  const cache = {};
  // rows: array de strings; pal: {char: color}; mirror: duplica la mitad izquierda en espejo
  function make(name, rows, pal, mirror = false) {
    if (mirror) rows = rows.map(r => r + r.split('').reverse().join(''));
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = pal[r[x]]; if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); } } });
    cache[name] = cv; return cv;
  }
  function draw(c, name, x, y, flip = false) {
    const s = cache[name]; if (!s) return;
    x = Math.round(x); y = Math.round(y);
    if (!flip) c.drawImage(s, x, y);
    else { c.save(); c.translate(x + s.width, y); c.scale(-1, 1); c.drawImage(s, 0, 0); c.restore(); }
  }

  // ---------- Canela (busto, provisional) ----------
  make('canela', [
    '............kk',
    '...........kyy',
    '...........kyY',
    '............kr',
    '........kkkkky',
    '......kkyyyyyy',
    '..kkkkyyyyyyyy',
    '.kYYYkyyyyyyyy',
    '.kYYYYkyyyyyyy',
    'kYYYYYkyyyyyyy',
    'kYYYYYkyyybyyy',
    'kYYYYYkyybbyyy',
    'kYYYYYkyybwyyy',
    'kYYYYkyppyywww',
    '.kYYYkyyywwwwn',
    '.kYYkyyyywwwwk',
    '..kkkyyyyywwkw',
    '....kyyyyyywww',
    '.....kkyyyyyyy',
    '.......kkkkkkk',
    '.......ksssssw',
    '.....kkgsssssS',
    '....kggggGsssS',
    '...kgggggGssss',
    '...kgggggGssbs',
    '..kggggggGssss',
    '..kggggggGssss',
    '.kgggggggGssbs',
    '.kgggggggGssss'
  ], { k: '#5a3a1e', y: '#f8d468', Y: '#e3a93e', w: '#fffaf0', b: '#2a1a12', n: '#2a1a12', p: '#f6a08c', r: '#e04848', g: '#5aa85e', G: '#3f8049', s: '#f6f9ff', S: '#cdd8ef' }, true);

  // Canela con la boca abierta (para hablar)
  make('canela2', [
    '............kk',
    '...........kyy',
    '...........kyY',
    '............kr',
    '........kkkkky',
    '......kkyyyyyy',
    '..kkkkyyyyyyyy',
    '.kYYYkyyyyyyyy',
    '.kYYYYkyyyyyyy',
    'kYYYYYkyyyyyyy',
    'kYYYYYkyyybyyy',
    'kYYYYYkyybbyyy',
    'kYYYYYkyybwyyy',
    'kYYYYkyppyywww',
    '.kYYYkyyywwwwn',
    '.kYYkyyyywwwwk',
    '..kkkyyyyywwkr',
    '....kyyyyyywkr',
    '.....kkyyyyyyk',
    '.......kkkkkkk',
    '.......ksssssw',
    '.....kkgsssssS',
    '....kggggGsssS',
    '...kgggggGssss',
    '...kgggggGssbs',
    '..kggggggGssss',
    '..kggggggGssss',
    '.kgggggggGssbs',
    '.kgggggggGssss'
  ], { k: '#5a3a1e', y: '#f8d468', Y: '#e3a93e', w: '#fffaf0', b: '#2a1a12', n: '#2a1a12', p: '#f6a08c', r: '#c8383e', g: '#5aa85e', G: '#3f8049', s: '#f6f9ff', S: '#cdd8ef' }, true);

  // ---------- Cabeza de Estela (provisional; el vestido se dibuja aparte) ----------
  const estelaPal = { k: '#1e2450', h: '#f6f2cf', H: '#cfc68c', c: '#ffd84a', C: '#c98e1e', e: '#5ad0e0', s: '#ffe3cc', S: '#f2b99c', b: '#3070c0', m: '#d8646a', o: '#ffe14a' };
  make('estelaHead', [
    '........k.k.k.........',
    '.......kckckck........',
    '.......kcceccck.......',
    '......kkkkkkkkkk......',
    '.....khhhhhhhhhhk.....',
    '....khhhhhhhhhhhhk....',
    '...khhhhhhhhhhhhhhk...',
    '...khhhsshhhhhhhhhk...',
    '..khhhssssshhhhhhhhk..',
    '..khhssbssssHhhhhhhk..',
    '..khhssbssssHhhhhhhk..',
    '..khhsssssssHhhhhhhk..',
    '..khhSsssmssHhhhhhhk..',
    '..khhhSssssHhhhhhhhk..',
    '..khhhhkssskhhhhhhhhk.',
    '..khhhho.kssk.hhhhhhk.'
  ], estelaPal);

  // ---------- Destello (Luma) ----------
  const lumaRows = ['.....k', '....ky', '..kkyy', '.kyyyy', 'kyyyby', 'kyyyby', 'kypyyy', 'kyyyyy', '.kyyyy', '..kkkk'];
  make('luma', lumaRows, { k: '#6a3a00', y: '#ffe55a', b: '#2a1a12', p: '#ffb08a' }, true);
  make('lumaBlue', lumaRows, { k: '#2050a0', y: '#8fd0ff', b: '#1a1a40', p: '#ffb0c8' }, true);
  make('lumaPink', lumaRows, { k: '#a03070', y: '#ffa8d8', b: '#2a1a2a', p: '#ff7aa8' }, true);

  // ---------- Micrófono ----------
  make('micro', [
    '.kkk.', 'kgGgk', 'kGgGk', 'kgGgk', '.kkk.', '..k..', '..k..', '..k..', '..k..', '..k..', '.kkk.', 'kkkkk'
  ], { k: '#303040', g: '#b8bcc8', G: '#808494' });

  // ---------- Gran Estrella (procedural) ----------
  const starCache = {};
  // variant: 'gold' | 'dim' | 'ghost'
  function starCanvas(R, variant = 'gold', eyes = true) {
    const key = R + variant + eyes;
    if (starCache[key]) return starCache[key];
    const S = Math.ceil(R * 2 + 6);
    const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
    const c = cv.getContext('2d'); const cx = S / 2, cy = S / 2 + R * 0.06;
    const pal = variant === 'gold' ? ['#8a4400', '#ffc52a', '#ffe878', '#fffbe0'] :
      variant === 'dim' ? ['#2a2f6a', '#3c4590', '#4a54a8', '#5c66bc'] : ['#4a5090', '#202660', '#202660', '#202660'];
    DRAW.poly(c, DRAW.starPts(cx, cy, R + 1.6, R * 0.5 + 1.4), pal[0]);
    DRAW.poly(c, DRAW.starPts(cx, cy, R, R * 0.5), pal[1]);
    DRAW.poly(c, DRAW.starPts(cx - R * 0.06, cy - R * 0.08, R * 0.72, R * 0.36), pal[2]);
    DRAW.poly(c, DRAW.starPts(cx - R * 0.16, cy - R * 0.2, R * 0.3, R * 0.15), pal[3]);
    if (eyes && variant === 'gold' && R >= 8) {
      const ew = Math.max(1, Math.round(R / 10)), eh = Math.max(2, Math.round(R / 4.5)), gap = Math.round(R / 5);
      c.fillStyle = '#3a1a00';
      c.fillRect(Math.round(cx - gap - ew), Math.round(cy - eh / 2), ew, eh);
      c.fillRect(Math.round(cx + gap), Math.round(cy - eh / 2), ew, eh);
    }
    starCache[key] = cv; return cv;
  }
  // part: 'full' | 'left' | 'right'  (cada Gran Estrella = 2 fragmentos)
  function drawStar(c, cx, cy, R, { variant = 'gold', part = 'full', eyes = true, spread = 0 } = {}) {
    const cv = starCanvas(R, variant, eyes), S = cv.width, h = S / 2;
    const x0 = Math.round(cx - h), y0 = Math.round(cy - h);
    if (part === 'full' || part === 'left') c.drawImage(cv, 0, 0, Math.floor(h), S, x0 - spread, y0, Math.floor(h), S);
    if (part === 'full' || part === 'right') c.drawImage(cv, Math.floor(h), 0, S - Math.floor(h), S, x0 + Math.floor(h) + spread, y0, S - Math.floor(h), S);
  }

  // Tiras de fotogramas recortadas de las hojas reales (assets/…)
  const STRIPS = {
    estela: { src: 'assets/intro/estela.png', cw: 28, ch: 40, anim: { flotar: [0, 1], hablar: [4, 3], mano: [7, 3], sorpresa: [10, 1], quieta: [11, 1] } },
    kirby: { src: 'assets/kirby/kirby.png', cw: 28, ch: 26, anim: { quieto: [0, 2], andar: [2, 4], salto: [6, 1], caer: [7, 1], aspirar: [8, 3], lleno: [11, 2], llenoAndar: [13, 6], escupir: [19, 2], golpe: [21, 1], flotar: [22, 6] } },
    waddle: { src: 'assets/kirby/waddle.png', cw: 24, ch: 24, anim: { andar: [0, 4] } },
    canela: { src: 'assets/intro/canela.png', cw: 22, ch: 27, anim: { quieta: [0, 1], habla: [1, 1], feliz: [2, 1], brazos: [3, 1], saluda: [4, 1], sorpresa: [5, 1], reverencia: [6, 1], risa: [7, 1], charla: [8, 1] } }
  };
  // Dibuja el fotograma 'n' de una animación, anclado abajo-centro en (x, y)
  function frame(c, name, anim, n, x, y, flip = false) {
    const S = STRIPS[name], im = ENGINE.img[name]; if (!S || !im) return;
    const [i0, len] = S.anim[anim] || [0, 1], i = i0 + (Math.floor(n) % len);
    const dx = Math.round(x - S.cw / 2), dy = Math.round(y - S.ch);
    if (!flip) c.drawImage(im, i * S.cw, 0, S.cw, S.ch, dx, dy, S.cw, S.ch);
    else { c.save(); c.translate(dx + S.cw, dy); c.scale(-1, 1); c.drawImage(im, i * S.cw, 0, S.cw, S.ch, 0, 0, S.cw, S.ch); c.restore(); }
  }
  // Imágenes sueltas (fondos, suelos)
  const IMAGES = { kirbySuelo: 'assets/kirby/suelo.png', kirbyFondo: 'assets/kirby/fondo.png', pkFondo: 'assets/pokemon/fondo.png', pkMeowth: 'assets/pokemon/meowth.png', pkUmbreon: 'assets/pokemon/umbreon-espalda.png', pkUmbreonFront: 'assets/pokemon/umbreon.png', icKira: 'assets/pokemon/icona-kira.png', icNala: 'assets/pokemon/icona-nala.png', pkMay: 'assets/pokemon/may.png', pkBall: 'assets/pokemon/ball.png', zLink: 'assets/zelda/link.png', zCasa: 'assets/zelda/casa.png', zCofre: 'assets/zelda/cofre.png', mkCircuito: 'assets/mariokart/circuito.png', mkFondo: 'assets/mariokart/fondo.png', mkYoshi: 'assets/mariokart/yoshi.png', mkLakitu: 'assets/mariokart/lakitu.png', mkObjetos: 'assets/mariokart/objetos.png', luCasa: 'assets/luigi/casa.png', luLuigi: 'assets/luigi/luigi.png', luBoo: 'assets/luigi/boo.png', luGadd: 'assets/luigi/gadd.png', bwFondo: 'assets/bowser/fondo.png', bwMario: 'assets/bowser/mario.png', bwLuigi: 'assets/bowser/luigi.png', bwBowser: 'assets/bowser/bowser.png', bwFuego: 'assets/bowser/fuego.png', bwValoracion: 'assets/bowser/valoracion.png' };
  const preloadList = () => Object.entries(STRIPS).map(([k, v]) => [k, v.src]).concat(Object.entries(IMAGES));

  window.SPR = { make, draw, get: n => cache[n], drawStar, starCanvas, frame, STRIPS, preloadList };
})();
