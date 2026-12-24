// Mundo 5: Mansión Encantada (Luigi's Mansion contado con sprites de Mario & Luigi: Superstar Saga, GBA).
// La habitación de Mario y Luigi se queda a oscuras. Judit mueve la linterna con el dedo: cuando la luz pilla a un Boo,
// se marea y Luigi lo aspira con la Poltergust. Tres Boos y el Profesor E. Gadd da la pista del dormitorio.
// A prueba de fallos: los Boos se ríen de vez en cuando («¡jijiji!») para que se sepa dónde andan.
(function () {
  const E = ENGINE;
  const W = () => E.VW, H = () => E.VH;
  const { CodeEntry, FragmentGet } = WORLD_KIT;

  // Escondites (en coordenadas de la imagen de la casa, 376x302)
  const SITIOS = [[105, 70], [150, 82], [255, 85], [300, 120], [215, 160], [60, 150], [95, 205], [250, 230], [320, 205], [180, 215]];
  const RADIO = 36;
  // Tres rondas: tres Boos; cuatro Boos más listos que se apartan de la luz; y el Gran Boo, que se escapa dos veces.
  const RONDAS = [
    { n: 3, vel: 16, aspirar: 1.1 },
    { n: 4, vel: 22, aspirar: 1.3, esquivan: true },
    { n: 1, vel: 26, aspirar: 3.2, gran: true, escapes: [0.35, 0.7] }
  ];
  // Escondite al azar lejos de un punto
  const lejos = (x, y) => { const ops = SITIOS.filter(s => Math.hypot(s[0] - x, s[1] - y) > 120); return ops[Math.floor(Math.random() * ops.length)] || SITIOS[0]; };

  // Bocadillo de Superstar Saga: blanco, borde oscuro y sombra
  function mlBox(c, x, y, w, h) {
    DRAW.rrect(c, x + 3, y + 3, w, h, 8, 'rgba(0,0,0,0.45)');
    DRAW.rrect(c, x, y, w, h, 8, '#282018');
    DRAW.rrect(c, x + 2, y + 2, w - 4, h - 4, 7, '#f8f8f8');
    c.fillStyle = '#e0e0e8'; c.fillRect(x + 6, y + h - 6, w - 12, 2);
  }

  const SKIN = {
    bg(c, w, h) {
      c.fillStyle = '#201030'; c.fillRect(0, 0, w, h);
      // papel pintado de mansión: rombos morados
      for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { c.fillStyle = '#301848'; c.fillRect(x + 6, y + 4, 4, 8); c.fillRect(x + 4, y + 6, 8, 4); }
    },
    deco(c, w, h, top) {
      const B = E.img.luBoo; if (!B) return;
      const mid = Math.round((150 + top) / 2), f = Math.floor(E.t * 4) % 4, bob = Math.round(Math.sin(E.t * 2) * 4);
      c.save(); c.imageSmoothingEnabled = false;
      c.globalAlpha = 0.25; c.fillStyle = '#000'; c.fillRect(w / 2 - 24, mid + 40, 48, 6); c.globalAlpha = 1;
      c.drawImage(B, f * 26, 0, 26, 24, Math.round(w / 2 - 39), mid - 30 + bob, 78, 72); c.restore();
      FONT.draw(c, 'Buuu!', w / 2 + 44, mid - 30 + bob, '#c8a0f8', { outline: '#201030' });
    },
    panel: '#f8f8f8', panelEdge: '#282018', ink: '#ffffff', title: '#ffffff', titleOutline: '#201030', msg: '#c8f8d0',
    key: '#f8f8f8', keyDown: '#c8f8d0', keyEdge: '#282018', keyInk: '#282018', ok: '#30a040', okInk: '#ffffff', slot: '#e8e8f0', slotInk: '#282018'
  };

  class LuigiWorld {
    constructor(i, opt = {}) {
      this.i = i; this.f = CONFIG.fases[i]; this.tx = this.f.textos || {};
      this.t = 0; this.st = 'intro'; this.stT = 0; this.queue = []; this.chars = 0; this.textOn = false;
      this.luz = { x: 188, y: 140 }; this.oscuro = 0; this.cogidos = 0; this.ultimoHallazgo = 0;
      this.ronda = 0; this.crearBoos();
      this.buttons = [UI.hintButton(() => showHint(this.pista()))];
      const res = SAVE.data.res || {};
      if (opt.estado === 'juego') { this.st = 'juego'; this.oscuro = 1; }
      else if (opt.estado === 'pillado') { this.st = 'juego'; this.oscuro = 1; const b = this.boos[0]; b.x = 150; b.y = 120; b.st = 'aturdido'; b.lit = 0.6; this.luz = { x: 154, y: 122 }; this.cogidos = 1; this.boos[2].st = 'cogido'; }
      else if (opt.estado === 'ronda2' || opt.estado === 'gran') { this.st = 'juego'; this.oscuro = 1; this.ronda = opt.estado === 'gran' ? 2 : 1; this.crearBoos(); }
      else if (opt.estado === 'fin' || opt.estado === 'resuelto' || (!opt.estado && res[this.f.id])) {
        this.st = 'fin'; this.cogidos = 3; this.boos.forEach(b => b.st = 'cogido');
        this.text(this.tx.resuelto || ['La targeta és a l\'habitació de matrimoni.'], () => this.toCode());
      } else this.text(this.tx.intro || ['Luigi!'], () => { this.st = 'apagon'; this.stT = 0; AUDIO.sfx('clic'); });
    }
    get R() { return RONDAS[this.ronda]; }
    get aspirar() { return this.R.aspirar; }
    crearBoos() {
      const R = this.R, usados = new Set();
      const sitio = () => { let k; do k = Math.floor(Math.random() * SITIOS.length); while (usados.has(k) && usados.size < SITIOS.length); usados.add(k); return SITIOS[k]; };
      this.cogidos = 0;
      this.boos = Array.from({ length: R.n }, (_, n) => { const a = sitio(), b = sitio(); return { x: a[0], y: a[1], tx: b[0], ty: b[1], st: 'libre', lit: 0, base: 0, escapes: 0, wait: n, t: n * 2.3, risa: 3 + n * 2, esq: 0 }; });
    }
    siguienteRonda() {
      this.ronda++;
      const t = this.ronda === 1 ? (this.tx.ronda2 || ['Encara se senten rialles... N\'hi ha quatre més, i aquests s\'aparten de la llum!'])
        : (this.tx.granBoo || ['Ui, ui, ui! És el GRAN BOO! Aguanta-hi la llum molta estona: s\'escaparà un parell de cops, però no et rendeixis!']);
      this.crearBoos(); this.text(t, () => { });
    }
    pista() {
      if (this.st === 'juego' && this.R.gran) return this.tx.pistaGran || 'El Gran Boo és molt fort: mantén-hi la llum fins que la barra s\'ompli del tot. Quan s\'escapi, busca\'l amb la llanterna (escolta les rialles!). La barra no es buida.';
      if (this.st === 'juego') return this.tx.pistaJuego || 'Arrossega el dit per l\'habitació: la llanterna el segueix. Mantén la llum sobre un Boo fins que en Luigi l\'aspiri.';
      return this.f.pista;
    }
    enter() { if (this.started) return; this.started = true; AUDIO.playMusic('luigi'); }
    resize() { this.buttons[0].x = W() - 30; }

    // geometría: la casa se centra en horizontal bajo el marcador
    get ox() { return Math.round((W() - 376) / 2); }
    get oy() { return 34; }
    get kiraPos() { return { x: 126, y: 250 }; } // la Kira duerme en la alfombra: sale al enfocarla un momento
    get luigiPos() { return { x: 188, y: 296 }; }

    // ---------- textos ----------
    text(pages, next) { this.queue = pages.map(T).flatMap(p => UI.paginar(p, (W() - 40) / 2, 6)); this.after = next; this.chars = 0; this.textOn = true; }
    textTap() {
      const cur = this.queue[0]; if (!cur) return;
      if (this.chars < cur.length) { this.chars = 1e9; return; }
      AUDIO.sfx('next'); this.queue.shift(); this.chars = 0;
      if (!this.queue.length) { this.textOn = false; const n = this.after; this.after = null; n && n(); }
    }

    // ---------- linterna ----------
    apuntar(x, y) {
      if (this.textOn || this.st !== 'juego') return;
      const rx = x - this.ox, ry = y - this.oy - 30; // la luz queda un poco por encima del dedo, para verla
      this.luz.x = Math.max(0, Math.min(376, rx)); this.luz.y = Math.max(0, Math.min(290, ry));
    }
    onDown(x, y) { this.apuntar(x, y); }
    onMove(x, y) { this.apuntar(x, y); }
    onUp(x, y) { if (this.textOn) return this.textTap(); this.apuntar(x, y); }

    update(dt) {
      this.t += dt; this.stT += dt;
      if (this.textOn) { const cur = this.queue[0] || ''; const b = Math.floor(this.chars); this.chars = Math.min(cur.length, this.chars + dt * 40); if (Math.floor(this.chars) > b && b % 2 === 0) AUDIO.voice(cur[b], 'beep'); }
      if (this.st === 'apagon') { this.oscuro = Math.min(1, this.stT / 0.5); if (this.stT > 1) { this.st = 'juego'; this.stT = 0; this.text(this.tx.apagon || ['Ai, mamma mia! Se n\'ha anat el llum!'], () => { }); } }
      if (this.st === 'luz') { this.oscuro = Math.max(0, 1 - this.stT / 0.8); }
      if (this.st !== 'juego' || this.textOn) return;
      this.ultimoHallazgo += dt;
      const L = this.luz, P = this.luigiPos;
      const Q = this.kiraPos; this.kiraT = Math.hypot(Q.x - L.x, Q.y - 9 - L.y) < RADIO - 14 ? (this.kiraT || 0) + dt : 0;
      if (this.kiraT > 0.5 && !this.kiraVista) { this.kiraVista = true; GATAS.troba({ id: 'luigi', qui: 'kira', x: this.ox + Q.x - 12, y: this.oy + Q.y - 22, w: 24, h: 22 }); }
      for (const b of this.boos) {
        b.t += dt;
        if (b.st === 'cogido') continue;
        if (b.st === 'aspirado') {
          b.k = Math.min(1, (b.k || 0) + dt / 0.8);
          b.x += (P.x - b.x) * Math.min(1, dt * 5); b.y += (P.y - 36 - b.y) * Math.min(1, dt * 5);
          if (b.k >= 1) {
            b.st = 'cogido'; this.cogidos++; AUDIO.sfx('pop'); this.ultimoHallazgo = 0;
            if (this.cogidos >= this.R.n) { if (this.ronda < RONDAS.length - 1) setTimeout(() => this.siguienteRonda(), 600); else this.ganar(); }
          }
          continue;
        }
        const R = this.R, dL = Math.hypot(b.x - L.x, b.y - L.y), lit = dL < RADIO - 4 + (R.gran ? 10 : 0);
        if (b.st === 'libre') {
          if (lit) { b.st = 'aturdido'; b.lit = b.base; AUDIO.sfx('buh'); this.susto = 0.5; }
          else {
            b.esq = Math.max(-1.6, b.esq - dt);
            // Los Boos listos se apartan cuando la luz se les acerca (a ratos, para que se puedan pillar)
            if (R.esquivan && dL < RADIO + 22 && b.esq <= -1.6) b.esq = 0.7;
            if (b.esq > 0) { const d = Math.max(1, dL); b.x = Math.max(10, Math.min(366, b.x + (b.x - L.x) / d * R.vel * 2.6 * dt)); b.y = Math.max(20, Math.min(270, b.y + (b.y - L.y) / d * R.vel * 2.6 * dt)); }
            else if (b.wait > 0) b.wait -= dt;
            else { const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy); if (d < 2) { const s = SITIOS[Math.floor(Math.random() * SITIOS.length)]; b.tx = s[0]; b.ty = s[1]; b.wait = 1.5 + Math.random() * 2; } else { b.x += dx / d * R.vel * dt; b.y += dy / d * R.vel * dt; } }
            b.risa -= dt; if (b.risa <= 0) { b.risa = 7 + Math.random() * 4 - (this.ultimoHallazgo > 20 ? 4 : 0); b.riendo = 1.4; AUDIO.sfx('jiji'); }
          }
        } else if (b.st === 'aturdido') {
          if (lit) {
            b.lit += dt;
            // El Gran Boo se escapa al llegar a ciertos puntos de la barra (lo ganado no se pierde)
            const esc = (R.escapes || [])[b.escapes];
            if (esc !== undefined && b.lit >= esc * this.aspirar) {
              b.escapes++; b.base = b.lit; b.st = 'libre'; b.riendo = 1.8; b.esq = 0; AUDIO.sfx('jiji');
              const s = lejos(b.x, b.y); b.x = s[0]; b.y = s[1]; b.tx = s[0]; b.ty = s[1]; b.wait = 1;
              this.huida = 1.6;
            } else if (b.lit >= this.aspirar) { b.st = 'aspirado'; b.k = 0; AUDIO.sfx('aspira'); }
          }
          else { b.lit -= dt * 1.5; if (b.lit <= b.base) { b.lit = b.base; b.st = 'libre'; b.riendo = 1.4; AUDIO.sfx('jiji'); const s = SITIOS[Math.floor(Math.random() * SITIOS.length)]; b.tx = s[0]; b.ty = s[1]; b.wait = 0; } }
        }
        b.riendo = Math.max(0, (b.riendo || 0) - dt);
      }
      this.susto = Math.max(0, (this.susto || 0) - dt); this.huida = Math.max(0, (this.huida || 0) - dt);
    }
    ganar() {
      SAVE.data.res = SAVE.data.res || {}; SAVE.data.res[this.f.id] = true; SAVE.save();
      AUDIO.jingle('luigi-victoria', null);
      setTimeout(() => { this.st = 'luz'; this.stT = 0; AUDIO.sfx('clic'); }, 700);
      setTimeout(() => { this.st = 'fin'; this.oscuro = 0; this.text(this.tx.bien || ['Molt bé!'], () => this.toCode()); }, 1700);
    }
    toCode() {
      E.go(new CodeEntry({
        fase: this.f, skin: SKIN, titulo: this.tx.tituloCodigo || 'Escriu el codi de la targeta',
        onOk: () => E.go(new FragmentGet(this.i), { type: 'star', color: '#fff', dur: 0.8 }),
        onBack: () => E.go(new SCENES.Hub(), { type: 'iris', dur: 0.5 })
      }), { type: 'iris', dur: 0.6 });
    }

    // ---------- dibujo ----------
    draw(c) {
      const w = W(), h = H(), ox = this.ox, oy = this.oy;
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      const casa = E.img.luCasa; if (casa) c.drawImage(casa, ox, oy);
      if (this.st === 'juego') GATAS.icona(c, 'kira', ox + this.kiraPos.x, oy + this.kiraPos.y, false, 2);
      // Boos
      const B = E.img.luBoo;
      if (B) for (const b of this.boos) {
        if (b.st === 'cogido') continue;
        const mareo = b.st !== 'libre', f = mareo ? 4 + Math.floor(this.t * 8) % 4 : Math.floor(this.t * 4) % 4;
        const bob = Math.round(Math.sin(b.t * 2.4) * 3), s = (b.st === 'aspirado' ? 1 - b.k * 0.85 : 1) * (this.R.gran ? 2 : 1);
        const bx = Math.round(ox + b.x), by = Math.round(oy + b.y + bob);
        c.save(); c.translate(bx, by); if (b.st === 'aspirado') c.rotate(b.k * 9);
        c.drawImage(B, f * 26, 0, 26, 24, Math.round(-13 * s), Math.round(-12 * s), Math.round(26 * s), Math.round(24 * s)); c.restore();
      }
      // Luigi de espaldas con la Poltergust a la espalda y la linterna
      const P = this.luigiPos, LI = E.img.luLuigi, lx = Math.round(ox + P.x + (this.susto > 0 ? (Math.floor(this.t * 30) % 2) * 2 - 1 : 0)), ly = oy + P.y;
      const aspirando = this.boos.some(b => b.st === 'aturdido' || b.st === 'aspirado');
      if (LI) {
        const andar = this.st === 'juego' && !this.textOn ? Math.floor(this.t * 6) % 8 : 0;
        c.drawImage(LI, (this.st === 'fin' ? 8 : andar) * 20, 0, 20, 38, lx - 10, ly - 38, 20, 38);
        if (this.st !== 'fin') {
          // Poltergust: depósito verde y tubo hacia la luz
          DRAW.rrect(c, lx - 5, ly - 24, 10, 12, 3, '#283828'); DRAW.rrect(c, lx - 4, ly - 23, 8, 10, 2, '#48a050'); c.fillStyle = '#90d890'; c.fillRect(lx - 3, ly - 22, 2, 6);
          c.fillStyle = '#a0a0a8'; c.fillRect(lx + 4, ly - 30, 3, 8); c.fillStyle = '#f8f0a0'; c.fillRect(lx + 4, ly - 32, 3, 2);
        }
      }
      // líneas de succión
      if (aspirando && this.st === 'juego') {
        const tgt = this.boos.find(b => b.st === 'aturdido' || b.st === 'aspirado');
        c.fillStyle = '#e8f8ff';
        for (let n = 0; n < 8; n++) { const k = ((this.t * 3 + n / 8) % 1); const x = lx + (ox + tgt.x - lx) * (1 - k), y = ly - 30 + (oy + tgt.y - ly + 30) * (1 - k); c.globalAlpha = 0.4 + 0.6 * k; c.fillRect(Math.round(x), Math.round(y), 2, 2); }
        c.globalAlpha = 1;
      }
      // oscuridad con el círculo de la linterna
      if (this.oscuro > 0) this.drawOscuro(c, ox, oy, lx, ly);
      // a oscuras, los ojos de la Kira brillan de vez en cuando
      if (this.st === 'juego' && !this.textOn && !this.kiraVista && this.t % 6 < 0.9 && Math.hypot(this.kiraPos.x - this.luz.x, this.kiraPos.y - this.luz.y) > RADIO) {
        const x = Math.round(ox + this.kiraPos.x) - 4, y = Math.round(oy + this.kiraPos.y) - 12; c.fillStyle = '#f83828'; c.fillRect(x, y, 2, 2); c.fillRect(x + 5, y, 2, 2);
      }
      // risas de los Boos (se ven aunque esté oscuro)
      for (const b of this.boos) if (b.riendo > 0 && b.st === 'libre') {
        c.globalAlpha = Math.min(1, b.riendo); FONT.draw(c, 'jijiji!', Math.round(ox + b.x), Math.round(oy + b.y - 22 - (1.4 - b.riendo) * 8), '#c8a0f8', { align: 'center', outline: '#201030' }); c.globalAlpha = 1;
      }
      // barra de medida del aspirado
      const at = this.boos.find(b => b.st === 'aturdido');
      if (at) { const g = this.R.gran, bw = g ? 48 : 28, bx = Math.round(ox + at.x - bw / 2), by = Math.round(oy + at.y + (g ? 28 : 16)); c.fillStyle = '#201030'; c.fillRect(bx, by, bw, 5); c.fillStyle = '#58e070'; c.fillRect(bx + 1, by + 1, Math.round((bw - 2) * Math.min(1, at.lit / this.aspirar)), 3); }
      if (this.huida > 0) FONT.draw(c, this.tx.huida || 'S\'ha escapat!', w / 2, oy + 140 - (1.6 - this.huida) * 10, '#c8a0f8', { align: 'center', scale: 2, outline: '#201030' });
      // marcador
      c.fillStyle = '#000'; c.fillRect(0, 0, w, oy);
      FONT.draw(c, this.tx.lugarJuego || 'Mansió dels germans', 10, 11, '#c8f8d0', { shadow: '#203020' });
      if (B) for (let k = 0, n = this.R.n; k < n; k++) { c.globalAlpha = k < this.cogidos ? 1 : 0.25; c.drawImage(B, 4 * 26, 0, 26, 24, w - 24 - n * 24 + k * 24, 4, 21, 19); c.globalAlpha = 1; }
      // panel inferior
      const py = oy + 302 + 6;
      c.fillStyle = '#000'; c.fillRect(0, py - 6, w, h - py + 6);
      if (this.textOn) this.drawText(c, py);
      else if (this.st === 'juego') {
        const ls = FONT.wrap(this.tx.ayuda || 'Arrossega el dit per moure la llanterna. Atrapa els 3 Boos!', (w - 32) / 2).slice(0, 4);
        mlBox(c, 6, py + 4, w - 12, 20 + ls.length * 22);
        ls.forEach((l, k) => FONT.draw(c, l, 16, py + 14 + k * 22, '#282018', { scale: 2 }));
        FONT.draw(c, this.R.gran ? `Ronda 3 de 3: el Gran Boo` : `Ronda ${this.ronda + 1} de 3 · Boos: ${this.cogidos} de ${this.R.n}`, w / 2, py + 40 + ls.length * 22, '#c8f8d0', { align: 'center', scale: 2, shadow: '#203020' });
      }
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
    }
    drawOscuro(c, ox, oy, lx, ly) {
      if (!this._cv) { this._cv = document.createElement('canvas'); this._g = this._cv.getContext('2d'); }
      const cv = this._cv, g = this._g; cv.width = 376; cv.height = 302;
      g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(4,0,16,${0.985 * this.oscuro})`; g.fillRect(0, 0, 376, 302);
      if (this.st === 'juego' && !this.textOn) {
        g.globalCompositeOperation = 'destination-out';
        const L = this.luz;
        // cono de luz desde Luigi (suave)
        const sx = lx - ox, sy = ly - oy - 30, ang = Math.atan2(L.y - sy, L.x - sx), px = -Math.sin(ang), py = Math.cos(ang);
        g.globalAlpha = 0.35; g.beginPath(); g.moveTo(sx + px * 3, sy + py * 3); g.lineTo(L.x + px * RADIO, L.y + py * RADIO); g.lineTo(L.x - px * RADIO, L.y - py * RADIO); g.lineTo(sx - px * 3, sy - py * 3); g.closePath(); g.fill();
        // círculo de la linterna con borde escalonado (pixel art, sin difuminar)
        [[RADIO, 0.45], [RADIO - 4, 0.8], [RADIO - 8, 1]].forEach(([r, a]) => {
          g.globalAlpha = a;
          for (let y = -r; y <= r; y += 2) { const hw = Math.floor(Math.sqrt(r * r - y * y) / 2) * 2; g.fillRect(Math.round(L.x - hw), Math.round(L.y + y), hw * 2, 2); }
        });
        g.globalAlpha = 1;
      }
      c.drawImage(cv, ox, oy);
    }
    drawText(c, py) {
      const w = W(), h = H(), lines = FONT.wrap(this.queue[0] || '', (w - 40) / 2), bh = 34 + Math.min(6, lines.length) * 22, by = Math.max(py + 40, h - bh - 10);
      const G = E.img.luGadd, gx = 8, gy = by - 62;
      if (G) { c.save(); c.imageSmoothingEnabled = false; const f = this.chars < (this.queue[0] || '').length ? Math.floor(this.t * 8) % 8 : 0; c.drawImage(G, f * 24, 0, 24, 40, gx, gy - 18, 48, 80); c.restore(); }
      mlBox(c, 6, by, w - 12, bh);
      // pico del bocadillo hacia el profesor
      c.fillStyle = '#282018'; c.beginPath(); c.moveTo(34, by + 1); c.lineTo(42, by - 9); c.lineTo(50, by + 1); c.fill();
      c.fillStyle = '#f8f8f8'; c.beginPath(); c.moveTo(37, by + 3); c.lineTo(42, by - 5); c.lineTo(47, by + 3); c.fill();
      FONT.draw(c, 'Professor E. Gadd', 60, by - 14, '#c8f8d0', { shadow: '#203020' });
      let left = Math.floor(this.chars);
      lines.slice(0, 6).forEach((l, k) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; FONT.draw(c, s, 18, by + 12 + k * 22, '#282018', { scale: 2 }); });
      if (this.chars >= (this.queue[0] || '').length) FONT.draw(c, '▼', w - 30, by + bh - 20 + (Math.floor(E.t * 4) % 2), '#30a040', { scale: 2 });
    }
  }

  WORLDS.luigi = LuigiWorld;
})();
