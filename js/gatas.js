// Huevos de Pascua: la Kira y la Nala, escondidas una vez en cada mundo. Es opcional: nada del juego depende de ellas.
// Cada mundo puede tener gata() → { id, qui, x, y, w, h } (zona que se puede tocar, en píxeles de pantalla virtual) o null.
// Las encontradas se guardan en SAVE.data.gates. Con las seis, salen dibujadas en los créditos, encima del mensaje (CONFIG.final.gates).
(function () {
  const E = ENGINE, TOTAL = 6, MARGE = 7;
  const fx = [];
  let avis = null;
  const COR = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];

  function cor(c, x, y, k) {
    for (const [dx, dy, col] of [[-1, 0, '#501028'], [1, 0, '#501028'], [0, -1, '#501028'], [0, 1, '#501028'], [0, 0, '#ff6a9a']]) {
      c.fillStyle = col;
      COR.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') c.fillRect(Math.round(x) + (i - 3 + dx) * k, Math.round(y) + (j + dy) * k, k, k); });
    }
  }
  // Icono pequeño anclado abajo-centro en (x, y); ritme = cambios de dibujo por segundo
  function icona(c, qui, x, y, flip = false, ritme = 3) {
    const im = E.img[qui === 'kira' ? 'icKira' : 'icNala']; if (!im) return;
    const f = Math.floor(E.t * ritme) % 2, dx = Math.round(x) - 16, dy = Math.round(y) - 25;
    if (!flip) c.drawImage(im, f * 32, 0, 32, 32, dx, dy, 32, 32);
    else { c.save(); c.translate(dx + 32, dy); c.scale(-1, 1); c.drawImage(im, f * 32, 0, 32, 32, 0, 0, 32, 32); c.restore(); }
  }
  const trobades = () => SAVE.data.gates || [];
  const trobada = id => trobades().includes(id);

  function miola(qui) {
    if (qui !== 'nala') AUDIO.sfx('cryKira');
    if (qui !== 'kira') setTimeout(() => AUDIO.sfx('cry'), qui === 'nala' ? 0 : 350);
  }
  // Encontrada: maullido, corazón y, la primera vez, un aviso con la cuenta
  function troba(g) {
    miola(g.qui); fx.push({ x: g.x + g.w / 2, y: g.y - 4, t: 0 });
    if (trobada(g.id)) return;
    SAVE.data.gates = trobades().concat(g.id); SAVE.save();
    const n = SAVE.data.gates.length, qui = { kira: 'la KIRA', nala: 'la NALA', totes: 'la KIRA i la NALA' }[g.qui];
    avis = { t: 0, l: [`Has trobat ${qui}!`, n < TOTAL ? `Amagatall ${n} de ${TOTAL}` : 'Les has trobat totes!'] };
  }
  // Devuelve true si el dedo ha caído encima de una gata (y entonces la escena no recibe ese toque)
  function toca(sc, x, y) {
    const g = sc.gata && sc.gata(); if (!g) return false;
    if (x < g.x - MARGE || y < g.y - MARGE || x >= g.x + g.w + MARGE || y >= g.y + g.h + MARGE) return false;
    if (g.toc) g.toc(); else troba(g);
    return true;
  }
  function draw(c, dt) {
    for (const f of fx) { f.t += dt; if (f.t < 1.1) cor(c, f.x + Math.sin(f.t * 7) * 3, f.y - f.t * 26, 2); }
    while (fx.length && fx[0].t >= 1.1) fx.shift();
    if (!avis) return;
    avis.t += dt; if (avis.t > 2.8) { avis = null; return; }
    const w = Math.max(...avis.l.map(l => FONT.measure(l))) + 24, x = Math.round((E.VW - w) / 2), y = 96;
    DRAW.rrect(c, x, y, w, 36, 4, '#501028'); DRAW.rrect(c, x + 2, y + 2, w - 4, 32, 3, '#fff0f4');
    FONT.draw(c, avis.l[0], E.VW / 2, y + 6, '#a02050', { align: 'center' });
    FONT.draw(c, avis.l[1], E.VW / 2, y + 20, '#603048', { align: 'center' });
  }
  window.GATAS = { TOTAL, icona, cor, troba, trobada, trobades, toca, draw, totes: () => trobades().length >= TOTAL };
})();
