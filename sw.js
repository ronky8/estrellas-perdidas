// Funciona sin conexión: guarda todos los archivos la primera vez.
// Sube VERSION cada vez que cambies algo para que el móvil descargue lo nuevo.
const VERSION = 'ep-13';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'js/config.js', 'js/font.js', 'js/audio.js', 'js/engine.js', 'js/sprites.js', 'js/ui.js', 'js/scenes.js', 'js/main.js', 'js/gatas.js',
  'js/worlds/comun.js', 'js/worlds/kirby.js', 'js/worlds/pokemon.js', 'js/worlds/zelda.js', 'js/worlds/mariokart.js', 'js/worlds/luigi.js', 'js/worlds/bowser.js', 'js/final.js',
  'assets/bowser/fondo.png', 'assets/bowser/mario.png', 'assets/bowser/luigi.png', 'assets/bowser/bowser.png', 'assets/bowser/fuego.png', 'assets/bowser/valoracion.png',
  'assets/luigi/casa.png', 'assets/luigi/luigi.png', 'assets/luigi/boo.png', 'assets/luigi/gadd.png',
  'assets/mariokart/circuito.png', 'assets/mariokart/fondo.png', 'assets/mariokart/yoshi.png', 'assets/mariokart/lakitu.png', 'assets/mariokart/objetos.png',
  'assets/zelda/link.png', 'assets/zelda/casa.png', 'assets/zelda/cofre.png',
  'assets/pokemon/fondo.png', 'assets/pokemon/meowth.png', 'assets/pokemon/umbreon-espalda.png', 'assets/pokemon/umbreon.png', 'assets/pokemon/icona-kira.png', 'assets/pokemon/icona-nala.png', 'assets/pokemon/may.png', 'assets/pokemon/ball.png',
  'assets/intro/estela.png', 'assets/intro/canela.png',
  'assets/kirby/kirby.png', 'assets/kirby/waddle.png', 'assets/kirby/suelo.png', 'assets/kirby/fondo.png',
  'assets/musica/plaza.mp3', 'assets/musica/espacio.mp3', 'assets/musica/observatorio.mp3', 'assets/musica/kirby.mp3', 'assets/musica/pokemon.mp3', 'assets/musica/zelda.mp3', 'assets/musica/zelda-nana.mp3', 'assets/musica/mariokart.mp3', 'assets/musica/luigi.mp3', 'assets/musica/bowser.mp3', 'assets/musica/final.mp3', 'assets/musica/fragmento.mp3', 'assets/musica/gran-estrella.mp3', 'assets/musica/pokemon-victoria.mp3', 'assets/musica/mariokart-victoria.mp3', 'assets/musica/mariokart-estrella.mp3', 'assets/musica/luigi-victoria.mp3', 'assets/musica/bowser-victoria.mp3',
  'assets/sonidos/kirby-salto.mp3', 'assets/sonidos/kirby-aspira.mp3', 'assets/sonidos/kirby-bufa.mp3', 'assets/sonidos/kirby-vola.mp3', 'assets/sonidos/kirby-escupe.mp3', 'assets/sonidos/mk-cuenta.mp3', 'assets/sonidos/mk-sortida.mp3', 'assets/sonidos/mk-ruleta.mp3', 'assets/sonidos/mk-turbo.mp3', 'assets/sonidos/mk-trompo.mp3', 'assets/sonidos/mk-raig.mp3', 'assets/sonidos/mk-motor.wav', 'assets/sonidos/animales.mp3', 'assets/sonidos/pk-llanca.mp3', 'assets/sonidos/pk-surt.mp3', 'assets/sonidos/pk-absorbeix.mp3', 'assets/sonidos/pk-sacseja.mp3', 'assets/sonidos/pk-cura.mp3', 'assets/sonidos/pk-atac-rapid.mp3', 'assets/sonidos/pk-mossegada.mp3', 'assets/sonidos/pk-cop-cua.mp3', 'assets/sonidos/pk-mirada.mp3', 'assets/sonidos/pk-esgarrapada.mp3', 'assets/sonidos/pk-bufec.mp3', 'assets/sonidos/pk-coixinets.mp3', 'assets/sonidos/pk-salt.mp3', 'assets/sonidos/mario-salt.mp3', 'assets/sonidos/luigi-salt.mp3', 'assets/sonidos/mario-ai.mp3', 'assets/sonidos/luigi-ai.mp3', 'assets/sonidos/bowser-mal.mp3', 'assets/sonidos/bowser-riu.mp3', 'assets/sonidos/bowser-no.mp3', 'assets/sonidos/boo-riu.mp3', 'assets/sonidos/llanterna.mp3', 'assets/sonidos/poltergust.mp3', 'assets/sonidos/bowser-rugit.mp3',
  'icons/icon-192.png', 'icons/icon-512.png'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
    return res;
  })));
});
