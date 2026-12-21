// Escenas de la carcasa: título, intro (Canela + Estela), observatorio, modo secreto y mundos pendientes.
// Los decorados y personajes se dibujan en drawArt() a píxel doble (coordenadas de arte = pantalla / 2).
// Los textos e interfaz se dibujan en draw() a tamaño normal.
(function () {
  const E = ENGINE;
  const W = () => E.VW, H = () => E.VH, AW = () => E.AW, AH = () => E.AH;

  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // =====================================================
  //  Espacio (estilo Galaxy) en la capa de arte
  // =====================================================
  let spaceCache = null;
  function spaceBg() {
    const w = AW(), h = AH();
    if (spaceCache && spaceCache.width === w && spaceCache.height === h) return spaceCache;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'), r = rng(7);
    DRAW.dither(c, 0, 0, w, h, ['#02031a', '#070a30', '#10164a', '#1e1658', '#2e1a62']);
    // galaxia espiral arriba a la derecha
    const gx = w * 0.74, gy = h * 0.14;
    for (let arm = 0; arm < 2; arm++) for (let t = 0; t < 4.2; t += 0.18) {
      const a = t + arm * Math.PI, rr = 3 + t * 6.5;
      DRAW.blob(c, gx + Math.cos(a) * rr, gy + Math.sin(a) * rr * 0.55, 7 - t * 0.9, t < 2 ? '#8a6ad0' : '#5a4aa8', 0.55);
    }
    DRAW.blob(c, gx, gy, 9, '#d8c8ff', 0.8); DRAW.blob(c, gx, gy, 4, '#ffffff', 1);
    for (let n = 0; n < 5; n++) DRAW.blob(c, r() * w, h * (0.3 + r() * 0.6), 14 + r() * 16, ['#1a2a70', '#2a1f6e', '#13306a'][n % 3], 0.4, 0.35, r() * 6);
    for (let i = 0; i < w * h / 70; i++) { c.fillStyle = ['#ffffff', '#9fd4ff', '#fff4c2', '#5a6ab8', '#5a6ab8'][Math.floor(r() * 5)]; c.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 1); }
    spaceCache = cv; return cv;
  }
  const twinkles = (() => { const r = rng(3); return Array.from({ length: 22 }, () => ({ x: r(), y: r(), p: r() * 6 })); })();
  function drawSpace(c) {
    c.drawImage(spaceBg(), 0, 0);
    for (const s of twinkles) { const v = Math.sin(E.t * 2 + s.p); if (v > 0.4) DRAW.sparkle(c, s.x * AW(), s.y * AH(), v > 0.85 ? 2 : 1, v > 0.7 ? '#ffffff' : '#9fd4ff'); }
  }
  function makeBits(n) { const r = rng(11); return Array.from({ length: n }, () => ({ x: r(), y: r(), v: 6 + r() * 10, c: ['#ff7ac8', '#7ad0ff', '#ffe14a', '#8aff9a'][Math.floor(r() * 4)] })); }
  function drawBits(c, bits, dt) {
    for (const b of bits) {
      b.y += b.v * dt / AH(); if (b.y > 1.05) { b.y = -0.05; b.x = Math.random(); }
      const x = Math.round(b.x * AW()), y = Math.round(b.y * AH());
      c.fillStyle = b.c; if (Math.floor(E.t * 5 + b.x * 10) % 2) { c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); } else c.fillRect(x, y, 1, 1);
    }
  }

  // =====================================================
  //  Observatorio del Cometa (plataforma, cúpula, telescopio)
  // =====================================================
  function drawObservatory(c, baseY, stars = null, dome = true) {
    const w = AW(), cx = Math.round(w / 2), rx = Math.round(w * 0.47), ry = 11;
    // cúpula (derecha, detrás)
    const dx = Math.round(w * 0.8), dy = baseY - 8;
    if (dome) {
    DRAW.circle(c, dx, dy, 15, '#4a2000'); DRAW.circle(c, dx, dy, 14, '#3a5fd9'); DRAW.circle(c, dx - 4, dy - 4, 7, '#5a86f0');
    c.fillStyle = '#4a2000'; c.fillRect(dx - 15, dy, 31, 9); c.fillStyle = '#e8dcc0'; c.fillRect(dx - 14, dy, 29, 8);
    c.fillStyle = '#7a5a30'; c.fillRect(dx - 3, dy + 2, 6, 6);
    DRAW.poly(c, DRAW.starPts(dx, dy - 17, 4, 1.8), '#ffd23f');
    }
    // telescopio (izquierda)
    const tx = Math.round(w * 0.16), ty = baseY - 6;
    DRAW.line(c, tx, ty, tx - 4, ty + 8, '#4a2000'); DRAW.line(c, tx, ty, tx + 4, ty + 8, '#4a2000');
    DRAW.poly(c, [[tx - 3, ty - 2], [tx + 10, ty - 10], [tx + 12, ty - 7], [tx - 1, ty + 1]], '#4a2000');
    DRAW.poly(c, [[tx - 2, ty - 2], [tx + 10, ty - 9], [tx + 11, ty - 7], [tx - 1, ty]], '#e0a838');
    // grosor de la plataforma
    for (let k = 8; k >= 0; k--) {
      c.fillStyle = k > 5 ? '#2a1f5e' : k > 2 ? '#3a2f7e' : '#4a2000';
      for (let y = 0; y <= ry; y++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); c.fillRect(cx - hw, baseY + y + k, hw * 2, 1); }
    }
    // superficie
    for (let y = -ry; y <= ry; y++) {
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      c.fillStyle = Math.abs(y) === ry ? '#4a2000' : y < -ry + 2 ? '#fff6dc' : '#efe2c0'; c.fillRect(cx - hw, baseY + y, hw * 2, 1);
      c.fillStyle = '#4a2000'; c.fillRect(cx - hw - 1, baseY + y, 1, 1); c.fillRect(cx + hw, baseY + y, 1, 1);
    }
    for (let k = -3; k <= 3; k++) DRAW.line(c, cx + k * 9, baseY - ry + 2, cx + k * 14, baseY + ry - 1, '#d8c69c');
    DRAW.circle(c, cx, baseY, 7, '#d8c69c'); DRAW.circle(c, cx, baseY, 5, '#f8eccc');
    DRAW.poly(c, DRAW.starPts(cx, baseY, 4, 1.8), '#e0a838');
    // barandilla dorada al fondo
    for (let a = Math.PI * 1.05; a <= Math.PI * 1.95; a += Math.PI / 9) {
      const x = Math.round(cx + Math.cos(a) * (rx - 2)), y = Math.round(baseY + Math.sin(a) * (ry - 1));
      c.fillStyle = '#4a2000'; c.fillRect(x - 1, y - 7, 3, 7); c.fillStyle = '#ffd23f'; c.fillRect(x, y - 6, 1, 6);
    }
    for (let a = Math.PI * 1.05; a < Math.PI * 1.95; a += 0.02) {
      const x = Math.round(cx + Math.cos(a) * (rx - 2)), y = Math.round(baseY + Math.sin(a) * (ry - 1)) - 7;
      c.fillStyle = '#ffd23f'; c.fillRect(x, y, 1, 1); c.fillStyle = '#c98e1e'; c.fillRect(x, y + 1, 1, 1);
    }
    // pedestales con las Grandes Estrellas
    if (stars) stars.forEach((s, k) => {
      const px = cx + (k - 1) * Math.round(rx * 0.44), py = baseY + (k === 1 ? -4 : 2);
      c.fillStyle = '#4a2000'; c.fillRect(px - 6, py - 5, 13, 6); c.fillStyle = '#b8a8e8'; c.fillRect(px - 5, py - 4, 11, 4); c.fillStyle = '#e0d8ff'; c.fillRect(px - 5, py - 4, 11, 1);
      const full = s.l && s.r, bob = full ? Math.round(Math.sin(E.t * 2 + k) * 1.5) : 0, sy = py - 17 + bob;
      if (full) DRAW.blob(c, px, sy, 16, '#fff0a0', 0.35);
      SPR.drawStar(c, px, sy, 10, { part: 'left', variant: s.l ? 'gold' : 'dim', eyes: false, spread: full ? 0 : 1 });
      SPR.drawStar(c, px, sy, 10, { part: 'right', variant: s.r ? 'gold' : 'dim', eyes: false, spread: full ? 0 : 1 });
    });
  }

  // Planeta diminuto con la casa
  const LANDING = [[-11, 12], [-5, 15], [6, -6], [13, 14], [-14, 4], [16, 4]];
  function drawPlanet(c, topY, lit = []) {
    const w = AW(), R = Math.round(w * 0.38), cx = Math.round(w / 2), cy = topY + R;
    DRAW.blob(c, cx, cy, R + 8, '#24307a', 0.35);
    DRAW.circle(c, cx, cy, R + 1, '#0f3a2a');
    DRAW.circle(c, cx, cy, R, '#2a7a44');
    DRAW.circle(c, cx - 2, cy - 2, R - 2, '#3fa85a');
    DRAW.blob(c, cx - R * 0.3, cy - R * 0.35, R * 0.7, '#5cc46c', 0.9, 0, 0, [cx - 2, cy - 2, R - 2]);
    DRAW.blob(c, cx - R * 0.4, cy - R * 0.45, R * 0.3, '#8fdc8a', 0.8, 0, 0, [cx - 2, cy - 2, R - 2]);
    const pr = rng(9); for (let i = 0; i < 22; i++) { const a = pr() * Math.PI * 2, d = Math.sqrt(pr()) * R * 0.85; c.fillStyle = ['#ffffff', '#ff8fb8', '#ffe14a', '#1f6a3a'][i % 4]; c.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 1, 1); }
    c.fillStyle = '#eaf6ff';
    for (let x = -R; x <= R; x++) { if (Math.abs(x) > R * 0.65) continue; const yy = cy - Math.sqrt(R * R - x * x); c.fillRect(cx + x, Math.round(yy), 1, 1 + ((x & 3) === 0 ? 1 : 0)); }
    drawHouse(c, cx, topY + 1);
    lit.forEach((p, i) => { const v = Math.sin(E.t * 4 + i); if (v > -0.2) DRAW.sparkle(c, cx + p[0], topY + p[1] - 6, v > 0.6 ? 2 : 1, '#fff4a0'); });
  }
  function drawHouse(c, cx, by) {
    const x = cx - 13, y = by - 15;
    c.fillStyle = '#4a2000'; c.fillRect(x - 1, y + 5, 28, 11);
    c.fillStyle = '#f4e2c0'; c.fillRect(x, y + 6, 26, 9);
    DRAW.poly(c, [[x - 3, y + 7], [cx, y - 5], [x + 29, y + 7]], '#4a2000');
    DRAW.poly(c, [[x - 1, y + 6], [cx, y - 3], [x + 27, y + 6]], '#d8443e');
    DRAW.poly(c, [[cx - 7, y + 1], [cx, y - 3], [cx + 7, y + 1]], '#ffffff');
    c.fillStyle = '#4a2000'; c.fillRect(x + 19, y - 3, 4, 6); c.fillStyle = '#9a5a3a'; c.fillRect(x + 20, y - 2, 2, 5);
    const glow = Math.floor(E.t * 2) % 2 ? '#ffe878' : '#ffd23f';
    for (const wx of [x + 3, x + 19]) { c.fillStyle = '#4a2000'; c.fillRect(wx - 1, y + 7, 6, 5); c.fillStyle = glow; c.fillRect(wx, y + 8, 4, 3); }
    c.fillStyle = '#4a2000'; c.fillRect(x + 10, y + 8, 6, 7); c.fillStyle = '#8a4a2a'; c.fillRect(x + 11, y + 9, 4, 6);
  }

  // Destellos girando alrededor de un punto
  const LUMAS = [['luma', 0], ['lumaBlue', 2.1], ['lumaPink', 4.2]];
  function lumaRing(cx, cy, rx, ry) {
    return LUMAS.map(([n, ph], i) => { const a = E.t * 0.9 + ph; return { n, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry + Math.sin(E.t * 4 + i) * 1.5, front: Math.sin(a) >= 0 }; });
  }
  function drawLumas(c, list, front) { for (const l of list) if (l.front === front) SPR.draw(c, l.n, l.x - 6, l.y - 5); }

  // Estela flotando (sprite real). pose: hablar | mano | sorpresa | quieta | flotar
  function drawEstela(c, x, footY, pose = 'flotar', talking = false) {
    const bob = Math.round(Math.sin(E.t * 1.6) * 2);
    DRAW.blob(c, x, footY + 4, 9, '#7ad0ff', 0.3);
    SPR.frame(c, 'estela', pose, talking ? E.t * 7 : 0, x, footY - 2 + bob);
    if (Math.floor(E.t * 3) % 3 === 0) DRAW.sparkle(c, x - 11, footY - 6 + bob, 1, '#ffffff');
  }

  // =====================================================
  //  Título
  // =====================================================
  class Title {
    constructor() { this.bits = makeBits(14); this.buttons = []; }
    enter() { AUDIO.playMusic('observatorio'); }
    update(dt) { this.dt = dt; }
    onUp() {
      try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait').catch(() => { }); } catch (e) { }
      AUDIO.unlock(); AUDIO.sfx('star');
      E.go(SAVE.data.intro ? new Hub() : new IntroAC(), { type: 'star', color: '#000', dur: 0.7 });
    }
    drawArt(c) {
      const w = AW(), h = AH();
      drawSpace(c); drawBits(c, this.bits, this.dt || 0);
      const sy = Math.round(h * 0.4 + Math.sin(E.t * 1.5) * 2);
      DRAW.blob(c, w / 2, sy, 34, '#4a3a8a', 0.5); DRAW.blob(c, w / 2, sy, 24, '#a08a70', 0.4);
      SPR.drawStar(c, w / 2, sy, 17);
      const lum = lumaRing(w / 2, sy + 2, 30, 9);
      drawLumas(c, lum, false); drawLumas(c, lum, true);
      drawObservatory(c, Math.round(h * 0.78));
      drawEstela(c, Math.round(w / 2), Math.round(h * 0.78) - 2, 'flotar');
    }
    draw(c) {
      const w = W(), h = H();
      FONT.draw(c, 'Les Estrelles', w / 2, h * 0.07, '#ffe36a', { scale: 2, align: 'center', outline: '#4a2000' });
      FONT.draw(c, 'Perdudes', w / 2, h * 0.07 + 26, '#ffe36a', { scale: 2, align: 'center', outline: '#4a2000' });
      FONT.draw(c, T('Una aventura per a la {nombre}'), w / 2, h * 0.07 + 54, '#9fd4ff', { align: 'center', outline: '#070a30' });
      if (Math.floor(E.t * 1.6) % 2 === 0) FONT.draw(c, SAVE.data.intro ? 'Toca per continuar' : 'Toca per començar', w / 2, h * 0.62, '#fff4c2', { align: 'center', outline: '#070a30' });
      FONT.draw(c, '♥ Nadal 2026 ♥', w / 2, h - 20, '#8a9ae0', { align: 'center' });
    }
  }

  // =====================================================
  //  Intro 1: megafonía de Canela (Animal Crossing)
  // =====================================================
  const DIAS = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
  const MESES = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
  class IntroAC {
    constructor(paso = -1) {
      this.t = 0; this.paso = paso; this.pose = 'quieta'; this.artScale = 3;
      this.buttons = [UI.hintButton(() => showHint(CONFIG.intro.pista))];
      const r = rng(5); this.flakes = Array.from({ length: 10 }, () => ({ x: r(), y: r(), v: 3 + r() * 4 }));
    }
    enter() {
      AUDIO.stopMusic(0.2);
      if (this.paso >= 0) { this.startBox(this.paso); return; }
      setTimeout(() => AUDIO.sfx('chime'), 500);
    }
    startBox(i = 0) {
      AUDIO.playMusic('plaza');
      this.box = new UI.TextBox({
        theme: 'ac', name: 'Canela', pages: CONFIG.intro.canela,
        onPage: (_, m) => { this.pose = (m && m.tag) || 'charla'; },
        onDone: () => { this.pose = 'saluda'; AUDIO.stopMusic(0.5); AUDIO.sfx('chimeEnd'); setTimeout(() => E.go(new IntroGalaxy(), { type: 'star', color: '#fff', dur: 0.9 }), 1300); }
      });
      if (i > 0) { this.box.i = Math.min(i, this.box.pages.length - 1); this.box.chars = 1e9; this.pose = this.box.meta[this.box.i].tag || 'charla'; }
    }
    resize() { this.box && this.box.layout(); this.buttons[0].x = W() - 30; }
    update(dt) {
      this.t += dt;
      if (!this.box && this.paso < 0 && this.t > 2.4) this.startBox();
      this.box && this.box.update(dt);
    }
    onUp() { this.box && this.box.tap(); }
    deskY() { return Math.round(AH() * 0.6); }
    drawArt(c) {
      const w = AW(), h = AH(), dy = this.deskY(), mx = Math.round(w / 2);
      // pared de tablones
      c.fillStyle = '#e2bd84'; c.fillRect(0, 0, w, dy);
      for (let x = 0; x < w; x += 9) { c.fillStyle = '#cfa46a'; c.fillRect(x, 0, 1, dy); }
      for (let x = 4; x < w; x += 18) for (let y = 14; y < dy; y += 23) { c.fillStyle = '#c09058'; c.fillRect(x, y, 1, 1); }
      c.fillStyle = '#8a5a30'; c.fillRect(0, 0, w, 5); c.fillStyle = '#a8703c'; c.fillRect(0, 4, w, 2);
      // guirnalda
      for (let x = -2; x < w + 4; x += 4) {
        const y = 7 + Math.round(Math.sin(x / 13) * 1.5 + 1.5);
        c.fillStyle = '#2f7a42'; c.fillRect(x, y, 5, 2);
        if ((x / 4) % 3 === 0) { const on = (Math.floor(E.t * 2) + x / 4) % 2; c.fillStyle = on ? '#ff5a5a' : '#ffd23f'; c.fillRect(x + 2, y + 2, 1, 1); }
      }
      // ventana con nieve
      const wx = Math.round(w * 0.58), wy = 34, ww = Math.round(w * 0.36), wh = 24;
      c.fillStyle = '#7a4a24'; c.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      DRAW.dither(c, wx, wy, ww, wh, ['#8fc8ff', '#c8e6ff', '#eaf6ff']);
      c.fillStyle = '#ffffff';
      for (const f of this.flakes) { f.y += f.v * (E.dt || 0) / 40; if (f.y > 1) f.y = 0; c.fillRect(wx + Math.floor(f.x * ww), wy + Math.floor(f.y * wh), 1, 1); }
      c.fillStyle = '#eaf6ff'; c.fillRect(wx, wy + wh - 3, ww, 3);
      c.fillStyle = '#7a4a24'; c.fillRect(wx + Math.floor(ww / 2), wy, 1, wh); c.fillRect(wx, wy + Math.floor(wh / 2), ww, 1);
      // tablón de anuncios
      const bx = 5, by = 34, bw = Math.round(w * 0.42), bh = 24;
      c.fillStyle = '#7a4a24'; c.fillRect(bx - 2, by - 2, bw + 4, bh + 4); c.fillStyle = '#c8925a'; c.fillRect(bx, by, bw, bh);
      [['#fff8de', 2, 2, 9, 7], ['#ffd0e0', 13, 3, 8, 9], ['#d0f0ff', 23, 2, 9, 6], ['#fff8de', 3, 12, 11, 7], ['#e0ffd0', 24, 10, 8, 7], ['#ffe8b0', 34, 3, 9, 8], ['#fff8de', 35, 14, 9, 11], ['#d0f0ff', 15, 15, 14, 7], ['#ffd0e0', 3, 21, 10, 7]].forEach(([col, x, y, a, b]) => {
        if (x + a > bw - 1 || y + b > bh - 1) return; c.fillStyle = col; c.fillRect(bx + x, by + y, a, b); c.fillStyle = '#e04848'; c.fillRect(bx + x + Math.floor(a / 2), by + y, 1, 1);
        c.fillStyle = '#b0a080'; for (let l = 3; l < b - 1; l += 2) c.fillRect(bx + x + 2, by + y + l, a - 4, 1);
      });
      // cartel EN ANTENA (el texto va en la capa de interfaz)
      const on = this.box && !this.box.done;
      const sx = 5, sy = 64;
      c.fillStyle = '#3a1a1a'; c.fillRect(sx, sy, 26, 7); c.fillStyle = on && Math.floor(E.t * 2) % 2 ? '#ff4a4a' : '#7a2a2a'; c.fillRect(sx + 1, sy + 1, 24, 5);
      this.sign = [sx, sy, on];
      // calendario de pared con el día de hoy (el número va en la capa de interfaz)
      const kx = Math.round(w * 0.66), ky = 66;
      c.fillStyle = '#7a4a24'; c.fillRect(kx - 1, ky - 1, 16, 17); c.fillStyle = '#fff8de'; c.fillRect(kx, ky, 14, 15);
      c.fillStyle = '#e04848'; c.fillRect(kx, ky, 14, 4); c.fillStyle = '#7a4a24'; c.fillRect(kx + 3, ky - 2, 1, 3); c.fillRect(kx + 10, ky - 2, 1, 3);
      this.cal = [kx, ky];
      // árbol de Navidad
      const tx = Math.round(w * 0.87), ty = dy - 30;
      for (let k = 0; k < 3; k++) DRAW.poly(c, [[tx, ty + k * 8], [tx + 6 + k * 2, ty + 11 + k * 8], [tx - 6 - k * 2, ty + 11 + k * 8]], k % 2 ? '#2f7a42' : '#3f9a52');
      c.fillStyle = '#7a4a24'; c.fillRect(tx - 1, ty + 27, 3, 3);
      DRAW.poly(c, DRAW.starPts(tx + 0.5, ty, 3, 1.3), '#ffd23f');
      [[-2, 7], [2, 10], [-4, 15], [3, 17], [-1, 20], [-6, 24], [5, 25], [1, 26]].forEach(([lx, ly], i) => { c.fillStyle = ((Math.floor(E.t * 2) + i) % 3) ? ['#ff5a5a', '#5ab0ff', '#fff4a0'][i % 3] : '#ffffff'; c.fillRect(tx + lx, ty + ly, 1, 1); });
      // Canela (sprite real) tras el mostrador
      let pose = this.pose;
      if (this.box && this.box.typing && (pose === 'charla' || pose === 'quieta' || pose === 'feliz') && Math.floor(E.t * 7) % 2) pose = 'habla';
      SPR.frame(c, 'canela', pose, 0, mx - 2, dy + 3 + (Math.floor(E.t * 2) % 2));
      // micrófono
      c.fillStyle = '#303040'; c.fillRect(mx + 11, dy - 8, 1, 8); c.fillRect(mx + 9, dy - 1, 5, 1); c.fillRect(mx + 9, dy - 12, 5, 5);
      c.fillStyle = '#9a9eb0'; c.fillRect(mx + 10, dy - 11, 3, 3); c.fillStyle = '#d8dce8'; c.fillRect(mx + 10, dy - 11, 1, 1);
      // mostrador
      c.fillStyle = '#5a3418'; c.fillRect(0, dy, w, 1);
      c.fillStyle = '#d08a4a'; c.fillRect(0, dy + 1, w, 4); c.fillStyle = '#e8a868'; c.fillRect(0, dy + 1, w, 1);
      c.fillStyle = '#a8642e'; c.fillRect(0, dy + 5, w, 24);
      for (let x = 3; x + 12 < w; x += 15) { c.fillStyle = '#8a4e22'; c.fillRect(x, dy + 8, 12, 17); c.fillStyle = '#b8743a'; c.fillRect(x, dy + 8, 12, 1); }
      DRAW.circle(c, mx, dy + 16, 7, '#5a3418'); DRAW.circle(c, mx, dy + 16, 6, '#fff8de');
      DRAW.poly(c, [[mx - 3, dy + 19], [mx - 2, dy + 14], [mx + 1, dy + 12], [mx + 3, dy + 13], [mx + 2, dy + 17], [mx - 1, dy + 19]], '#3fa85a');
      DRAW.line(c, mx - 2, dy + 19, mx + 2, dy + 14, '#2a7a40');
      c.fillStyle = '#fffaf0'; c.fillRect(mx - 22, dy - 1, 9, 2); c.fillStyle = '#d8d0b8'; c.fillRect(mx - 22, dy, 9, 1);
      c.fillStyle = '#ffffff'; c.fillRect(mx + 18, dy - 4, 4, 4); c.fillStyle = '#e04848'; c.fillRect(mx + 18, dy - 3, 4, 1); c.fillStyle = '#ffffff'; c.fillRect(mx + 22, dy - 3, 1, 2);
      // suelo
      const fb = dy + 29;
      c.fillStyle = '#5a3418'; c.fillRect(0, fb, w, 1);
      for (let y = fb + 1, r = 0; y < h; y += 6, r++) for (let x = -(r % 2) * 6; x < w; x += 12) { c.fillStyle = '#e8d8b0'; c.fillRect(x, y, 12, 6); c.fillStyle = '#d6c294'; c.fillRect(x, y + 5, 12, 1); c.fillRect(x + 11, y, 1, 6); }
    }
    draw(c) {
      const w = W();
      const d = new Date(), hh = d.getHours(), mm = String(d.getMinutes()).padStart(2, '0');
      const tw = FONT.draw(c, `${(hh % 12) || 12}:${mm}`, 10, 40, '#ffffff', { scale: 2, shadow: '#7a5a30' });
      FONT.draw(c, hh < 12 ? 'AM' : 'PM', 10 + tw + 3, 48, '#ffffff', { shadow: '#7a5a30' });
      FONT.draw(c, `${d.getDate()} ${/^[aeo]/.test(MESES[d.getMonth()]) ? "d'" : 'de '}${MESES[d.getMonth()]}, ${DIAS[d.getDay()]}`, 10, 66, '#ffffff', { shadow: '#7a5a30' });
      if (this.cal) { const k = E.AS; FONT.draw(c, String(d.getDate()), this.cal[0] * k + 7 * k, this.cal[1] * k + 4 * k + 4, '#5a3418', { align: 'center', scale: 2 }); }
      if (this.sign) { const [sx, sy, on] = this.sign, k = E.AS; FONT.draw(c, 'EN ANTENA', sx * k + 13 * k, sy * k + 4, on ? '#ffffff' : '#b06060', { align: 'center' }); }
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
      this.box && this.box.draw(c);
      if (!this.box && this.t > 0.4) { const p = Math.floor(E.t * 3) % 3; FONT.draw(c, '♪ ' + '·'.repeat(p + 1), w / 2, H() * 0.75, '#fff8de', { align: 'center', scale: 2, shadow: '#5a3418' }); }
    }
  }

  // =====================================================
  //  Intro 2: Estela en el Observatorio del Cometa (Galaxy)
  // =====================================================
  class IntroGalaxy {
    constructor(state = 'talk1', paso = 0, ct = 0) {
      this.artScale = 3; this.state = state; this.ct = ct; this.bits = makeBits(10); this.pose = state === 'cut' ? 'sorpresa' : 'flotar'; this.paso = paso;
      this.landed = state === 'talk2' ? 6 : 0;
      this.buttons = [UI.hintButton(() => showHint(CONFIG.intro.pista))];
    }
    enter() {
      AUDIO.playMusic('espacio');
      if (this.state === 'talk1') this.say(CONFIG.intro.estela, () => { this.state = 'cut'; this.ct = 0; this.box = null; this.pose = 'sorpresa'; });
      if (this.state === 'talk2') this.say(CONFIG.intro.estela2, () => this.finish());
      if (this.paso && this.box) { this.box.i = Math.min(this.paso, this.box.pages.length - 1); this.box.chars = 1e9; this.pose = this.box.meta[this.box.i].tag || 'hablar'; }
    }
    say(pages, done) { this.box = new UI.TextBox({ theme: 'galaxy', name: 'Estela', pages, onDone: done, onPage: (_, m) => { this.pose = (m && m.tag) || 'hablar'; } }); }
    finish() { SAVE.data.intro = true; SAVE.save(); AUDIO.sfx('star'); E.go(new Hub(true), { type: 'star', color: '#000', dur: 0.8 }); }
    resize() { this.box && this.box.layout(); this.buttons[0].x = W() - 30; }
    update(dt) {
      this.dt = dt;
      this.box && this.box.update(dt);
      if (this.state === 'cut') {
        const prev = this.ct; this.ct += dt;
        if (prev < 0.2 && this.ct >= 0.2) AUDIO.sfx('whoosh');
        for (const k of [1.1, 1.5, 1.9]) if (prev < k && this.ct >= k) AUDIO.sfx('crack');
        if (prev < 3.1 && this.ct >= 3.1) AUDIO.sfx('fall');
        for (let i = 0; i < 6; i++) { const land = 4.2 + i * 0.12; if (prev < land && this.ct >= land) { this.landed++; AUDIO.sfx('sparkle'); } }
        if (this.ct > 6.4) { this.state = 'talk2'; this.say(CONFIG.intro.estela2, () => this.finish()); }
      }
    }
    onUp() {
      if (this.state === 'cut') { if (this.ct < 4.2) { this.ct = 4.2; this.landed = 0; } return; }
      this.box && this.box.tap();
    }
    drawArt(c) {
      const w = AW(), h = AH();
      const planetView = this.state === 'talk2' || (this.state === 'cut' && this.ct >= 2.8);
      const shake = this.state === 'cut' && this.ct > 0.3 && this.ct < 2.4 ? Math.round(Math.sin(E.t * 60)) : 0;
      c.save(); c.translate(shake, 0);
      drawSpace(c); drawBits(c, this.bits, this.dt || 0);
      const talking = this.box && this.box.typing;
      if (!planetView) {
        const baseY = Math.round(h * 0.62);
        drawObservatory(c, baseY);
        const lum = lumaRing(w / 2, baseY - 22, 30, 7);
        drawLumas(c, lum, false); drawEstela(c, Math.round(w / 2), baseY - 6, this.pose, talking); drawLumas(c, lum, true);
        if (this.state === 'cut') this.drawMeteors(c, w, h);
      } else {
        const top = Math.round(h * 0.58);
        drawPlanet(c, top, LANDING.slice(0, this.landed));
        if (this.state === 'cut') this.drawFall(c, w, h, top);
        else {
          const ey = Math.round(h * 0.36), lum = lumaRing(w / 2, ey - 16, 24, 6);
          drawLumas(c, lum, false); drawEstela(c, Math.round(w / 2), ey, this.pose, talking); drawLumas(c, lum, true);
        }
      }
      c.restore();
    }
    drawMeteors(c, w, h) {
      const t = this.ct;
      for (let i = 0; i < 9; i++) {
        const st = 0.15 + i * 0.2, k = (t - st) / 0.7; if (k < 0 || k > 1) continue;
        const x = w * (0.3 + (i % 4) * 0.2) + 30 - k * 90, y = -10 + k * 110;
        for (let j = 0; j < 8; j++) { c.fillStyle = j < 2 ? '#ffffff' : j < 5 ? '#ffb050' : '#c04a20'; c.fillRect(Math.round(x + j * 2), Math.round(y - j * 2.4), 2, 2); }
      }
      const sy = Math.round(h * 0.2);
      [0.25, 0.5, 0.75].forEach((f, i) => {
        const x = Math.round(w * f), ck = 1.1 + i * 0.4;
        if (t < ck) { SPR.drawStar(c, x + (t > ck - 0.5 ? Math.round(Math.sin(E.t * 30)) : 0), sy, 10); return; }
        const k = t - ck;
        if (k < 0.12) DRAW.circle(c, x, sy, 12, '#ffffff');
        const spread = Math.min(5, k * 20), fall = Math.max(0, t - 2.2) * 120;
        SPR.drawStar(c, x, sy + fall, 10, { part: 'left', spread, eyes: false });
        SPR.drawStar(c, x, sy + fall, 10, { part: 'right', spread, eyes: false });
      });
    }
    drawFall(c, w, h, top) {
      const t = this.ct;
      for (let i = 0; i < 6; i++) {
        if (i < this.landed) continue;
        const k = Math.max(0, Math.min(1, (t - 3.0 - (i >> 1) * 0.12) / 1.2)); if (k <= 0) continue;
        const [lx, ly] = LANDING[i], tx = w / 2 + lx, ty = top + ly - 6, sx = w * (0.15 + i * 0.14), sy = -14;
        const x = sx + (tx - sx) * k, y = sy + (ty - sy) * k * k;
        for (let j = 1; j < 6; j++) { const q = Math.max(0, k - j * 0.05); DRAW.sparkle(c, sx + (tx - sx) * q, sy + (ty - sy) * q * q, 1, j < 3 ? '#fff4a0' : '#ffd23f'); }
        SPR.drawStar(c, x, y, Math.max(4, Math.round(9 - k * 4)), { part: i % 2 ? 'right' : 'left', eyes: false });
      }
    }
    draw(c) {
      const w = W(), h = H();
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
      this.box && this.box.draw(c);
      if (this.state === 'cut' && this.ct > 4.4 && this.ct < 6.4) FONT.draw(c, 'Sis fragments!', w / 2, h * 0.3, '#ffe36a', { align: 'center', scale: 2, outline: '#4a2000' });
      if (this.state === 'cut' && this.ct < 4.2 && Math.floor(E.t * 2) % 2) FONT.draw(c, 'Toca per saltar', w / 2, h - 18, '#8a9ae0', { align: 'center' });
    }
  }

  // =====================================================
  //  Observatorio (centro de mando entre fases)
  // =====================================================
  class Hub {
    constructor(primera = false) { this.primera = primera; this.bits = makeBits(6); this.build(); }
    build() {
      const w = W(), h = H(), fin = SAVE.data.actual >= CONFIG.fases.length;
      const go = UI.button(24, h - 50, w - 48, 30, fin ? 'Veure el final!' : 'A pel fragment!', () => this.play(), 'star');
      const mute = UI.button(w - 58, 6, 24, 24, '', () => AUDIO.setMuted(!AUDIO.muted), 'mute');
      mute.draw = (c) => {
        const x = mute.x + 6, y = mute.y + 7;
        c.fillStyle = '#9fd4ff'; c.fillRect(x, y + 3, 3, 5); DRAW.poly(c, [[x + 3, y + 3], [x + 7, y], [x + 7, y + 11], [x + 3, y + 8]], '#9fd4ff');
        if (AUDIO.muted) { DRAW.line(c, x + 9, y + 3, x + 13, y + 8, '#e8455a'); DRAW.line(c, x + 13, y + 3, x + 9, y + 8, '#e8455a'); }
        else { c.fillRect(x + 9, y + 4, 1, 3); c.fillRect(x + 11, y + 2, 1, 7); }
      };
      this.buttons = [go, mute, UI.hintButton(() => showHint(this.pista()))];
    }
    pista() { const f = CONFIG.fases[SAVE.data.actual]; return f ? f.pista : CONFIG.pistaEscondite; }
    enter() {
      AUDIO.playMusic('observatorio');
      if (this.primera) {
        const f = CONFIG.fases[SAVE.data.actual];
        setTimeout(() => { if (E.top() === this && f) showHint(`Ves ${f.lugar}: t'hi espera ${f.guia}. Toca el botó quan estiguis a punt!`, 'Estela'); }, 900);
      }
    }
    resize() { this.build(); }
    play() {
      const i = SAVE.data.actual;
      if (i >= CONFIG.fases.length) return E.go(SCENES.Final ? new SCENES.Final() : new WorldStub({ mundo: 'El final', guia: 'Estela', lugar: CONFIG.escondite }, -1), { type: 'star', color: '#fff', dur: 0.8 });
      const f = CONFIG.fases[i], Scene = (window.WORLDS || {})[f.id];
      E.go(Scene ? new Scene(i) : new WorldStub(f, i), { type: 'iris', color: '#000', dur: 0.6 });
    }
    update(dt) { this.dt = dt; }
    stars() {
      const d = SAVE.data;
      return [1, 2, 3].map(n => { const idx = CONFIG.fases.map((f, i) => f.estrella === n ? i : -1).filter(i => i >= 0); return { l: d.hechas.includes(idx[0]), r: d.hechas.includes(idx[1]) }; });
    }
    drawArt(c) {
      drawSpace(c); drawBits(c, this.bits, this.dt || 0);
      const baseY = 92;
      drawObservatory(c, baseY, this.stars(), false);
      drawEstela(c, Math.round(AW() * 0.11), baseY - 2, 'quieta');
    }
    draw(c) {
      const w = W(), h = H(), d = SAVE.data;
      FONT.draw(c, 'Observatorio', w / 2, 20, '#ffe36a', { scale: 2, align: 'center', outline: '#4a2000' });
      FONT.draw(c, `Fragments: ${d.hechas.length} de 6`, w / 2, 44, '#9fd4ff', { align: 'center', outline: '#070a30' });
      const top = 236, x = 14, rw = w - 28, rowH = Math.min(40, Math.floor((h - 76 - top) / CONFIG.fases.length));
      c.globalAlpha = 0.82; DRAW.rrect(c, x - 4, top - 6, rw + 8, rowH * CONFIG.fases.length + 10, 8, '#0c1a5a'); c.globalAlpha = 1;
      let y = top;
      CONFIG.fases.forEach((f, i) => {
        const done = d.hechas.includes(i), cur = i === d.actual;
        if (cur) DRAW.rrect(c, x, y - 1, rw, rowH - 3, 5, '#2a48b8');
        SPR.drawStar(c, x + 12, y + rowH / 2 - 2, 8, { part: i % 2 ? 'right' : 'left', variant: done ? 'gold' : 'dim', eyes: false });
        const known = done || cur;
        FONT.draw(c, `Fase ${i + 1}`, x + 26, y + 1, done ? '#ffe36a' : cur ? '#ffffff' : '#6a7ac8');
        FONT.draw(c, known ? f.mundo : '???', x + 26, y + 13, done ? '#c8b060' : cur ? '#9fd4ff' : '#4a548a');
        if (done) FONT.draw(c, '★', x + rw - 12, y + 7, '#ffe36a');
        else if (cur && Math.floor(E.t * 2) % 2) FONT.draw(c, '<', x + rw - 12, y + 7, '#ffffff');
        y += rowH;
      });
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
    }
  }

  // =====================================================
  //  Mundo aún no construido
  // =====================================================
  class WorldStub {
    constructor(f, i) { this.f = f; this.i = i; this.buttons = [UI.button(40, H() - 56, W() - 80, 30, 'Tornar a l\'observatori', () => E.go(new Hub(), { type: 'iris', dur: 0.5 }), 'blue')]; }
    resize() { this.buttons[0].y = H() - 56; this.buttons[0].w = W() - 80; }
    draw(c) {
      const w = W(), h = H();
      c.fillStyle = '#141a4e'; c.fillRect(0, 0, w, h);
      FONT.draw(c, this.f.mundo, w / 2, h * 0.3, this.f.color || '#ffe36a', { scale: 2, align: 'center', outline: '#000' });
      FONT.wrap(`Aquest món està en obres. Aquí ${this.f.guia} et guiarà ${this.f.lugar}.`, w - 48).forEach((l, k) => FONT.draw(c, l, w / 2, h * 0.3 + 40 + k * 12, '#fff4c2', { align: 'center' }));
      for (const b of this.buttons) UI.drawButton(c, b);
    }
  }

  // =====================================================
  //  Pista
  // =====================================================
  class Hint {
    constructor(text, name = 'Destell') { this.box = new UI.TextBox({ theme: 'galaxy', name, pages: [text], onDone: () => E.pop() }); }
    resize() { this.box.layout(); }
    update(dt) { this.box.update(dt); }
    onUp() { this.box.tap(); }
    onBack() { E.pop(); }
    draw(c) {
      c.globalAlpha = 0.5; c.fillStyle = '#000'; c.fillRect(0, 0, W(), H()); c.globalAlpha = 1;
      this.box.draw(c);
      const im = SPR.get('luma'); c.drawImage(im, this.box.x + this.box.w - 30, this.box.y - 22 + Math.round(Math.sin(E.t * 4) * 2), im.width * 2, im.height * 2);
    }
  }
  function showHint(text, name) { if (!(E.top() instanceof Hint)) { AUDIO.sfx('sparkle'); E.push(new Hint(T(text), name)); } }

  // =====================================================
  //  Modo secreto (PIN → menú de depuración)
  // =====================================================
  class Secret {
    constructor() { this.pin = ''; this.mode = 'pin'; this.msg = ''; this.build(); }
    resize() { this.build(); }
    onBack() { E.pop(); }
    build() {
      const w = W(), h = H(), B = [];
      const add = (x, y, bw, bh, label, fn) => B.push(UI.button(x, y, bw, bh, label, fn, 'debug'));
      if (this.mode === 'pin') {
        const kw = 52, kh = 34, gx = (w - kw * 3 - 16) / 2, gy = h * 0.32;
        '123456789<0>'.split('').forEach((k, i) => {
          const x = gx + (i % 3) * (kw + 8), y = gy + Math.floor(i / 3) * (kh + 8);
          add(x, y, kw, kh, k === '<' ? 'Esborra' : k === '>' ? 'OK' : k, () => {
            if (k === '<') this.pin = this.pin.slice(0, -1);
            else if (k === '>') { if (this.pin === CONFIG.pinSecreto) { this.mode = 'menu'; AUDIO.sfx('ok'); this.build(); } else { this.pin = ''; this.msg = 'PIN incorrecte'; AUDIO.sfx('error'); } }
            else if (this.pin.length < 8) this.pin += k;
          });
        });
        add(gx, gy + 4 * (kh + 8) + 8, kw * 3 + 16, 28, 'Surt', () => E.pop());
      } else if (this.mode === 'menu') {
        const bw = w - 40; let y = 56;
        CONFIG.fases.forEach((f, i) => { add(20, y, bw, 22, `Anar a la fase ${i + 1}: ${f.mundo}`, () => this.jump(i)); y += 26; });
        add(20, y, bw, 22, 'Anar al final', () => this.jump(CONFIG.fases.length)); y += 32;
        add(20, y, bw, 22, 'Veure els codis', () => { this.mode = 'codes'; this.build(); }); y += 26;
        add(20, y, bw, 22, 'Repetir la intro', () => { E.pop(); E.go(new IntroAC(), { type: 'fade' }); }); y += 26;
        add(20, y, bw, 22, 'Esborrar el progrés', () => { this.mode = 'reset'; this.build(); }); y += 32;
        add(20, y, bw, 22, 'Tanca', () => E.pop());
      } else if (this.mode === 'codes') {
        add(20, h - 44, w - 40, 26, 'Torna', () => { this.mode = 'menu'; this.build(); });
      } else if (this.mode === 'reset') {
        add(20, h * 0.5, w - 40, 26, 'Sí, esborra-ho tot', () => { SAVE.reset(); AUDIO.sfx('crack'); E.pop(); E.go(new Title(), { type: 'fade' }); });
        add(20, h * 0.5 + 34, w - 40, 26, 'No, torna', () => { this.mode = 'menu'; this.build(); });
      }
      this.buttons = B;
    }
    jump(i) {
      SAVE.data.intro = true; SAVE.data.hechas = Array.from({ length: i }, (_, k) => k); SAVE.data.actual = i;
      // Las fases desde la elegida se vuelven a jugar desde el principio (si no, abrirían ya resueltas)
      const res = SAVE.data.res || {}; CONFIG.fases.forEach((f, k) => { if (k >= i) delete res[f.id]; }); SAVE.data.res = res;
      SAVE.save();
      E.pop(); E.go(new Hub(), { type: 'fade' });
    }
    draw(c) {
      const w = W(), h = H();
      c.fillStyle = '#10208a'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2038a8'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1);
      FONT.draw(c, 'MODE SECRET', w / 2, 18, '#ffe36a', { scale: 2, align: 'center' });
      if (this.mode === 'pin') {
        FONT.draw(c, 'Escriu el PIN', w / 2, h * 0.18, '#ffffff', { align: 'center' });
        FONT.draw(c, this.pin.replace(/./g, '*').padEnd(4, '_'), w / 2, h * 0.23, '#ffffff', { align: 'center', scale: 2 });
        if (this.msg) FONT.draw(c, this.msg, w / 2, h * 0.28, '#ff8a8a', { align: 'center' });
      } else if (this.mode === 'menu') {
        const d = SAVE.data; FONT.draw(c, `Fase actual: ${d.actual + 1}  Fetes: ${d.hechas.length}`, w / 2, 40, '#9fd4ff', { align: 'center' });
      } else if (this.mode === 'codes') {
        let y = 56;
        CONFIG.fases.forEach((f, i) => {
          FONT.draw(c, `${i + 1}. ${f.mundo}`, 20, y, '#ffffff'); FONT.draw(c, f.codigo || '(sense codi)', w - 20, y, '#ffe36a', { align: 'right' });
          FONT.draw(c, f.lugar, 30, y + 12, '#9fd4ff'); y += 30;
        });
        FONT.draw(c, `Amagatall final: ${CONFIG.escondite}`, 20, y + 6, '#ffffff');
      } else if (this.mode === 'reset') {
        FONT.wrap('Segur? S\'esborrarà tot el progrés i l\'aventura tornarà a començar de zero.', w - 40).forEach((l, k) => FONT.draw(c, l, w / 2, h * 0.36 + k * 12, '#ffffff', { align: 'center' }));
      }
      for (const b of this.buttons) UI.drawButton(c, b);
    }
  }

  window.SCENES = { Title, IntroAC, IntroGalaxy, Hub, WorldStub, Hint, Secret, showHint, drawSpace, drawPlanet, drawObservatory, drawEstela, lumaRing, drawLumas, makeBits, drawBits };
  window.showHint = showHint;
})();
