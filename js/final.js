// Final: las tres Grandes Estrellas se juntan en el observatorio, Estela revela el escondite del regalo y salen los créditos.
// Textos editables en CONFIG.final (config.js).
(function () {
  const E = ENGINE, S = SCENES;
  const W = () => E.VW, H = () => E.VH, AW = () => E.AW, AH = () => E.AH;
  const F = () => CONFIG.final || {};
  const sub = s => String(s).replace(/\{escondite\}/g, CONFIG.escondite);

  // Regalo en pixel art (caja con lazo)
  function drawRegalo(c, cx, by, t) {
    const x = cx - 9, y = by - 16 + Math.round(Math.sin(t * 3) * 1);
    c.fillStyle = '#4a2000'; c.fillRect(x - 1, y + 4, 20, 13); c.fillRect(x - 2, y + 1, 22, 5);
    c.fillStyle = '#e84a5a'; c.fillRect(x, y + 5, 18, 11); c.fillStyle = '#ff7a8a'; c.fillRect(x - 1, y + 2, 20, 3);
    c.fillStyle = '#ffe36a'; c.fillRect(x + 8, y + 2, 2, 14); c.fillRect(x - 1, y + 9, 20, 2);
    c.fillStyle = '#4a2000'; c.fillRect(x + 3, y - 3, 5, 4); c.fillRect(x + 10, y - 3, 5, 4);
    c.fillStyle = '#ffe36a'; c.fillRect(x + 4, y - 2, 3, 2); c.fillRect(x + 11, y - 2, 3, 2);
    if (Math.floor(t * 3) % 2) DRAW.sparkle(c, x + 21, y - 2, 1, '#ffffff');
  }
  // Gran Estrella con rayos girando
  function drawGran(c, cx, cy, R, t, k = 1) {
    DRAW.blob(c, cx, cy, R * 1.5, '#fff0a0', 0.45 * k);
    for (let n = 0; n < 8; n++) {
      const a = t * 0.6 + n * Math.PI / 4, r0 = R * 1.15, r1 = R * (1.45 + (n % 2) * 0.3) * k;
      if (r1 > r0) DRAW.line(c, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, n % 2 ? '#ffd23f' : '#fff4a0');
    }
    SPR.drawStar(c, cx, cy, R, { eyes: true });
  }

  class Final {
    constructor(state = 'talk1', ct = 0, paso = 0) {
      this.paso = paso;
      this.artScale = 2; this.state = state; this.ct = ct; this.bits = S.makeBits(12); this.pose = 'mano';
      this.buttons = [UI.hintButton(() => S.showHint(CONFIG.pistaEscondite, 'Estela'))];
    }
    enter() {
      AUDIO.playMusic('final');
      if (this.state === 'talk1') this.say(F().antes || ['Ho has aconseguit!'], () => { this.state = 'fusion'; this.ct = 0; this.box = null; this.pose = 'sorpresa'; if (AUDIO.hasMusic('gran-estrella')) AUDIO.stopMusic(0.6); });
      if (this.state === 'talk2') this.say((F().despues || ['Bon Nadal!']).map(sub), () => this.creditos());
      if (this.paso && this.box) { const b = this.box, i = b.meta.findIndex(m => m.src >= this.paso); if (i >= 0) { b.i = i; b.chars = 1e9; this.pag = b.meta[i].src; this.pose = b.meta[i].tag || 'hablar'; } }
    }
    say(pages, done) { this.box = new UI.TextBox({ theme: 'galaxy', name: 'Estela', pages, onDone: done, onPage: (i, m) => { this.pose = (m && m.tag) || 'hablar'; this.pag = m ? m.src : 0; } }); }
    creditos() { SAVE.data.final = true; SAVE.save(); E.go(new Creditos(), { type: 'star', color: '#000', dur: 0.8 }); }
    resize() { this.box && this.box.layout(); this.buttons[0].x = W() - 30; }
    update(dt) {
      this.dt = dt; this.box && this.box.update(dt);
      if (this.state === 'fusion') {
        const p = this.ct; this.ct += dt;
        if (p < 0.1 && this.ct >= 0.1) AUDIO.sfx('whoosh');
        if (p < 1.0 && this.ct >= 1.0) AUDIO.sfx('sparkle');
        // Con música grabada, «Final Grand Star Appears» suena entera y después vuelve la música del final.
        if (p < 1.0 && this.ct >= 1.0) AUDIO.jingle('gran-estrella', () => {}, () => { if (E.stack.includes(this)) AUDIO.playMusic('final'); });
        if (!AUDIO.hasMusic('gran-estrella')) {
          if (p < 3.0 && this.ct >= 3.0) AUDIO.sfx('star');
          if (p < 3.4 && this.ct >= 3.4) AUDIO.sfx('chimeEnd');
        }
        if (this.ct > 6.2) { this.state = 'talk2'; this.say((F().despues || ['Bon Nadal!']).map(sub), () => this.creditos()); }
      }
    }
    onUp() {
      if (this.state === 'fusion') { if (this.ct < 3.0) this.ct = 3.0; else if (this.ct > 4) this.ct = 6.2; return; }
      this.box && this.box.tap();
    }
    drawArt(c) {
      const w = AW(), h = AH(), baseY = Math.round(h * 0.62), cx = Math.round(w / 2);
      const flash = this.state === 'fusion' && this.ct > 3 && this.ct < 3.25;
      S.drawSpace(c); S.drawBits(c, this.bits, this.dt || 0);
      const juntas = this.state === 'talk2' || (this.state === 'fusion' && this.ct >= 3);
      const full = [{ l: true, r: true }, { l: true, r: true }, { l: true, r: true }];
      S.drawObservatory(c, baseY, this.state === 'talk1' ? full : null);
      const talking = this.box && this.box.typing;
      const ex = Math.round(w * 0.13), lum = S.lumaRing(ex, baseY - 22, 18, 5);
      S.drawLumas(c, lum, false); S.drawEstela(c, ex, baseY - 6, this.pose, talking); S.drawLumas(c, lum, true);
      const gy = Math.round(h * 0.3);
      if (this.state === 'fusion' && this.ct < 3) {
        // las tres estrellas suben y giran hasta juntarse
        const rx = Math.round(w * 0.47);
        for (let k = 0; k < 3; k++) {
          const px = cx + (k - 1) * Math.round(rx * 0.44), py = baseY + (k === 1 ? -4 : 2) - 17;
          let x, y;
          if (this.ct < 1) { const q = this.ct; x = px; y = py - q * 20; }
          else {
            const q = Math.min(1, (this.ct - 1) / 2), a = (k - 1) * 2.1 + q * q * 14, r = 34 * (1 - q);
            const sx = px, sy = py - 20, ox = cx + Math.cos(a) * r, oy = gy + Math.sin(a) * r * 0.6;
            const m = Math.min(1, q * 3); x = sx + (ox - sx) * m; y = sy + (oy - sy) * m;
            for (let j = 1; j < 5; j++) DRAW.sparkle(c, x - Math.cos(a) * j * 3, y - Math.sin(a) * j * 2, 1, '#fff4a0');
          }
          DRAW.blob(c, x, y, 14, '#fff0a0', 0.3);
          SPR.drawStar(c, Math.round(x), Math.round(y), 9, { eyes: false });
        }
      }
      if (juntas) {
        const q = this.state === 'talk2' ? 1 : Math.min(1, (this.ct - 3) / 1.2), e = 1 - Math.pow(1 - q, 3);
        drawGran(c, cx + Math.round(Math.sin(E.t * 1.3) * 1), gy + Math.round(Math.sin(E.t * 2) * 1.5), Math.round(6 + e * 16), E.t, e);
      }
      if (this.state === 'talk2' && this.pag >= (F().paginaRegalo ?? 2)) drawRegalo(c, Math.round(w * 0.68), baseY + 2, E.t);
      if (flash) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); }
    }
    draw(c) {
      const w = W(), h = H();
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
      this.box && this.box.draw(c);
      if (this.state === 'fusion' && this.ct > 3.6) {
        FONT.draw(c, 'GRAN', w / 2, h * 0.76, '#ffe36a', { align: 'center', scale: 3, outline: '#4a2000' });
        FONT.draw(c, 'ESTRELLA!', w / 2, h * 0.76 + 34, '#ffe36a', { align: 'center', scale: 3, outline: '#4a2000' });
      }
      if (this.state === 'fusion' && this.ct < 3 && Math.floor(E.t * 2) % 2) FONT.draw(c, 'Toca per saltar', w / 2, h - 18, '#8a9ae0', { align: 'center' });
    }
  }

  // ---------------- Créditos ----------------
  class Creditos {
    constructor(y0) {
      this.artScale = 3; this.bits = S.makeBits(14); this.y = y0 ?? 0; this.rapido = false;
      const L = [];
      const add = (t, kind = 'txt') => L.push({ t: T(t), kind });
      const cr = F().creditos || {};
      add('Estrelles Perdudes', 'titulo'); add(`Un regal de Nadal per a la {nombre}`, 'sub'); add('', 'gap');
      (cr.bloques || []).forEach(b => { add(b.titulo, 'cab'); b.lineas.forEach(l => add(l)); add('', 'gap'); });
      if (GATAS.totes()) L.push({ t: '', kind: 'gates' }); // el dibujo es el premio por encontrar las seis; el mensaje sale siempre
      (F().gates || []).forEach(l => add(l)); add('', 'gap');
      add(cr.cierre || 'Bon Nadal, {nombre}!', 'fin');
      this.lineas = L;
      this.buttons = [];
    }
    enter() { AUDIO.playMusic('final'); }
    alto(l) { return l.kind === 'titulo' ? 40 : l.kind === 'cab' ? 26 : l.kind === 'sub' ? 22 : l.kind === 'gap' ? 18 : l.kind === 'fin' ? 40 : l.kind === 'gates' ? 112 : 15; }
    get total() { return this.lineas.reduce((s, l) => s + this.alto(l), 0); }
    // se para cuando «¡Feliz Navidad!» queda a media pantalla
    get fin() { return this.total - 40 + H() * 0.55; }
    update(dt) {
      this.dt = dt; const fin = this.fin;
      if (this.y < fin) this.y = Math.min(fin, this.y + dt * (E.ptr.down ? 90 : 22));
      if (this.y >= fin) { this.y = fin; this.terminar(); }
    }
    // Premio por encontrar las seis: Kira y Nala juntas, a doble píxel
    drawGates(c, cx, by) {
      const K = E.img.pkUmbreonFront, N = E.img.pkMeowth;
      if (K) c.drawImage(K, Math.round(cx - 6 - K.width * 2), Math.round(by - K.height * 2), K.width * 2, K.height * 2);
      if (N) c.drawImage(N, Math.round(cx + 10), Math.round(by - N.height * 2), N.width * 2, N.height * 2);
      GATAS.cor(c, Math.round(cx + 2), Math.round(by - 96 + Math.sin(E.t * 3) * 3), 2);
    }
    terminar() {
      if (this.buttons.length) return;
      const w = W(), h = H();
      this.buttons = [
        UI.button(24, h - 84, w - 48, 30, 'Tornar a veure el final', () => E.go(new Final(), { type: 'star', color: '#000', dur: 0.8 }), 'blue'),
        UI.button(24, h - 46, w - 48, 30, 'Tornar a l\'observatori', () => E.go(new S.Hub(), { type: 'iris', color: '#000', dur: 0.6 }), 'star')
      ];
    }
    drawArt(c) {
      S.drawSpace(c); S.drawBits(c, this.bits, this.dt || 0);
      const w = AW(), h = AH(), k = Math.min(1, this.y / this.fin);
      // la Gran Estrella baja poco a poco hasta el centro mientras pasan los créditos
      drawGran(c, Math.round(w / 2), Math.round(h * 0.13), 10 + Math.round(k * 6), E.t, 1);
    }
    draw(c) {
      const w = W(), h = H();
      let y = h - this.y;
      for (const l of this.lineas) {
        const a = this.alto(l);
        if (y > -112 && y < h + 10) {
          const fade = Math.min(1, Math.max(0, (y - 150) / 50)); c.globalAlpha = fade;
          if (l.kind === 'titulo') FONT.draw(c, l.t, w / 2, y, '#ffe36a', { align: 'center', scale: 2, outline: '#4a2000' });
          else if (l.kind === 'sub') FONT.draw(c, l.t, w / 2, y, '#9fd4ff', { align: 'center', outline: '#070a30' });
          else if (l.kind === 'cab') FONT.draw(c, l.t, w / 2, y + 6, '#ff9ad0', { align: 'center', outline: '#070a30' });
          else if (l.kind === 'fin') FONT.draw(c, l.t, w / 2, y, '#ffe36a', { align: 'center', scale: 2, outline: '#4a2000' });
          else if (l.kind === 'txt') FONT.draw(c, l.t, w / 2, y, '#fff4c2', { align: 'center', outline: '#070a30' });
          else if (l.kind === 'gates') this.drawGates(c, w / 2, y + 102);
          c.globalAlpha = 1;
        }
        y += a;
      }
      if (!this.buttons.length && Math.floor(E.t * 1.5) % 2) FONT.draw(c, 'Mantén premut per anar més de pressa', w / 2, h - 14, '#5a6ab8', { align: 'center' });
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
    }
  }

  Object.assign(SCENES, { Final, Creditos });
})();
