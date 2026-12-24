// Mundo 4: Circuito Mario (estilo Mario Kart: Super Circuit, GBA).
// Judit corre una vuelta con Yoshi. El suelo se pinta en perspectiva píxel a píxel, como el «Modo 7» de la consola.
// Mandos: ◄ ► para girar (acelera solo) y el botón de objeto. Lakitu da la salida, la meta y la pista.
// Objetos de las cajas: champiñón, triple champiñón, champiñón dorado, estrella, caparazón verde y rojo, y rayo.
// Hay plátanos en la pista: si Yoshi pisa uno, derrapa un momento. Los caparazones y el rayo los quitan; la estrella los ignora.
// A prueba de fallos: el volante ayuda un poco si no se toca nada y Lakitu te rescata si te pierdes.
(function () {
  const E = ENGINE;
  const W = () => E.VW, H = () => E.VH;
  const { CodeEntry, FragmentGet } = WORLD_KIT;

  // Recorrido (coordenadas del mapa de 1952x1824), en orden desde la salida
  const CP = [[1695, 600], [1600, 470], [1400, 460], [1200, 540], [900, 420], [500, 240], [250, 160], [110, 270], [240, 430], [600, 580], [900, 720], [920, 880], [700, 1060], [520, 1200], [560, 1370], [850, 1440], [1100, 1640], [1300, 1690], [1550, 1620], [1780, 1640], [1840, 1450], [1720, 1300], [1695, 1100]];
  const START = { x: 1680, y: 960, a: -Math.PI / 2 }, META_Y = 820;
  const CAJAS_EN = [2, 6, 10, 14, 18, 21];
  // Plátanos: [punto de control, desplazamiento lateral]
  const PLATANOS = [[4, 20], [5, -22], [8, -18], [9, 22], [12, 18], [13, -20], [16, -20], [17, 22], [19, 18], [20, -16]];
  // Objetos: fotograma del icono en objetos.png y probabilidad
  const OBJ = {
    seta: { f: 5, p: 3 }, triple: { f: 6, p: 2 }, dorada: { f: 7, p: 1 }, estrella: { f: 8, p: 1.5 },
    verde: { f: 9, p: 1.5 }, rojo: { f: 10, p: 1.5 }, rayo: { f: 11, p: 1 }
  };
  // Cámara: altura y distancia focal (en píxeles del lienzo de arte)
  const CAM_H = 170, FOC = 120, VMAX = 190;

  const NAVY = '#101850';
  function mkBox(c, x, y, w, h) {
    DRAW.rrect(c, x, y, w, h, 5, '#f8f8f8');
    DRAW.rrect(c, x + 2, y + 2, w - 4, h - 4, 4, NAVY);
    c.fillStyle = '#2038a0'; for (let yy = y + 4; yy < y + h - 4; yy += 4) c.fillRect(x + 4, yy, w - 8, 1);
  }

  const SKIN = {
    bg(c, w, h) {
      // cuadros de bandera de meta, en azul como los menús de Super Circuit
      for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { c.fillStyle = ((x + y) / 16) % 2 ? '#1830a0' : '#2848c8'; c.fillRect(x, y, 16, 16); }
    },
    deco(c, w, h, top) {
      const Y = E.img.mkYoshi; if (!Y) return;
      const mid = Math.round((150 + top) / 2), f = 6 + Math.floor(E.t * 4) % 4;
      c.save(); c.imageSmoothingEnabled = false;
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(w / 2 - 34, mid + 38, 68, 8);
      c.drawImage(Y, f * 48, 0, 48, 48, Math.round(w / 2 - 48), mid + 44 - 96, 96, 96); c.restore();
    },
    panel: NAVY, panelEdge: '#f8f8f8', ink: '#ffffff', title: '#f8e000', titleOutline: '#101850', msg: '#ffffff',
    key: '#f8f8f8', keyDown: '#f8e000', keyEdge: '#101850', keyInk: '#101850', ok: '#e02820', okInk: '#ffffff', slot: '#e0e8f8', slotInk: '#101850'
  };

  class MarioKartWorld {
    constructor(i, opt = {}) {
      this.i = i; this.f = CONFIG.fases[i]; this.tx = this.f.textos || {};
      this.artScale = 2;
      this.t = 0; this.st = 'intro'; this.stT = 0; this.queue = []; this.chars = 0; this.textOn = false;
      this.K = { x: START.x, y: START.y, a: START.a, v: 0, steer: 0, turbo: 0, off: 0 };
      this.next = 0; this.lastCP = -1; this.sinAvance = 0; this.tiempo = 0; this.item = null; this.ruleta = 0; this.rescate = 0;
      this.held = {}; this.touch = {}; this.usos = 0; this.balas = []; this.rayoT = 0; this.ultimo = null;
      this.platanos = PLATANOS.map(([n, o]) => {
        const p = CP[n], q = CP[(n + 1) % CP.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
        return { x: mx - dy / d * o, y: my + dx / d * o, vivo: true };
      });
      this.cajas = [];
      CAJAS_EN.forEach(n => {
        const p = CP[n], q = CP[Math.min(CP.length - 1, n + 1)], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
        [-28, 0, 28].forEach(o => this.cajas.push({ x: p[0] - dy / d * o, y: p[1] + dx / d * o, off: 0 }));
      });
      const res = SAVE.data.res || {};
      if (['carrera', 'curva', 'objetos', 'estrella', 'caparazon'].includes(opt.estado)) {
        this.st = 'carrera'; this.K.v = VMAX;
        if (opt.estado === 'curva') { const n = opt.x || 5; this.colocar(n); }
        if (opt.estado === 'objetos') { this.colocar(4); this.darObjeto('triple'); this.ruleta = 0; }
        if (opt.estado === 'estrella') { this.colocar(8); this.darObjeto('estrella'); this.ruleta = 0; this.usar(); }
        if (opt.estado === 'caparazon') { this.colocar(4); this.darObjeto('rojo'); this.ruleta = 0; this.usar(); }
      } else if (opt.estado === 'meta') { this.st = 'meta'; this.stT = 0; this.K.v = VMAX; this.tiempo = 41.37; }
      else if (opt.estado === 'podio' || opt.estado === 'resuelto' || (!opt.estado && res[this.f.id])) {
        this.st = 'podio'; this.stT = 3; this.tiempo = SAVE.data.mkTiempo || 41.37;
        this.text(this.tx.resuelto || ['La targeta és al garatge!'], () => this.toCode());
      } else this.text(this.tx.intro || ['Hola!'], () => { this.st = 'cuenta'; this.stT = 0; });
      this.buttons = [UI.hintButton(() => showHint(this.pista()))];
    }
    pista() {
      if (this.st === 'carrera') return this.tx.pistaCarrera || 'Mantén ◄ o ► per girar. En Yoshi accelera sol. Les caixes ? donen objectes: toca el botó de la dreta per fer-los servir.';
      return this.f.pista;
    }
    enter() { if (this.started) return; this.started = true; AUDIO.playMusic('mariokart'); }
    resize() { this.buttons[0].x = W() - 30; }
    colocar(n) {
      const p = CP[(n - 1 + CP.length) % CP.length], q = CP[n];
      this.K.x = p[0]; this.K.y = p[1]; this.K.a = Math.atan2(q[1] - p[1], q[0] - p[0]); this.next = n; this.lastCP = n - 1;
    }

    // ---------- textos ----------
    text(pages, next) { this.queue = pages.map(T).flatMap(p => UI.paginar(p, (W() - 40) / 2, 6)); this.after = next; this.chars = 0; this.textOn = true; }
    textTap() {
      const cur = this.queue[0]; if (!cur) return;
      if (this.chars < cur.length) { this.chars = 1e9; return; }
      AUDIO.sfx('next'); this.queue.shift(); this.chars = 0;
      if (!this.queue.length) { this.textOn = false; const n = this.after; this.after = null; n && n(); }
    }
    onUp() { if (this.textOn) this.textTap(); }
    // La Kira y la Nala miran el podio desde el público
    gata() { return this.st === 'podio' ? { id: 'mariokart', qui: 'totes', x: (E.AW / 2 + 26) * 2, y: (Math.round(E.AH * 0.45) + 14) * 2, w: 74, h: 44 } : null; }

    // ---------- mandos ----------
    pads() {
      const w = W(), h = H(), r = 30;
      return { left: { x: 44, y: h - 58, r }, right: { x: 116, y: h - 58, r }, item: { x: w - 50, y: h - 58, r } };
    }
    padAt(x, y) { const P = this.pads(); for (const k in P) { const p = P[k]; if ((x - p.x) ** 2 + (y - p.y) ** 2 < (p.r + 10) ** 2) return k; } return null; }
    onTouch(type, id, x, y) {
      if (this.textOn || this.st !== 'carrera') { this.held = {}; this.touch = {}; return; }
      if (type === 'up') { const k = this.touch[id]; delete this.touch[id]; if (k) this.held[k] = false; return; }
      const k = this.padAt(x, y), prev = this.touch[id];
      if (k === prev) return;
      if (prev) this.held[prev] = false;
      if (k) { this.touch[id] = k; this.held[k] = true; if (k === 'item' && type === 'down') this.usar(); } else delete this.touch[id];
    }
    darObjeto(forzar) {
      const quedan = this.platanos.some(b => b.vivo), lista = Object.keys(OBJ).filter(k => k !== this.ultimo && (quedan || !['verde', 'rojo', 'rayo'].includes(k)));
      let k = forzar;
      if (!k) { let r = Math.random() * lista.reduce((s, k) => s + OBJ[k].p, 0); k = lista.find(k => (r -= OBJ[k].p) < 0) || 'seta'; }
      this.item = k; this.ultimo = k; this.usos = k === 'triple' ? 3 : 1; this.ruleta = 1.1; AUDIO.sfx('caja');
    }
    usar() {
      if (!this.item || this.ruleta > 0) return;
      const K = this.K, k = this.item;
      if (k === 'seta' || k === 'triple') { K.turbo = 1.4; AUDIO.sfx('turbo'); }
      else if (k === 'dorada') { K.turbo = 3.2; AUDIO.sfx('turbo'); }
      else if (k === 'estrella') { K.star = 6; K.spin = 0; if (AUDIO.hasMusic('mariokart-estrella')) AUDIO.playMusic('mariokart-estrella'); else AUDIO.sfx('estrella'); }
      else if (k === 'verde' || k === 'rojo') { this.balas.push({ x: K.x + Math.cos(K.a) * 20, y: K.y + Math.sin(K.a) * 20, a: K.a, t: 0, rojo: k === 'rojo' }); AUDIO.sfx('lanza'); }
      else if (k === 'rayo') { this.platanos.forEach(b => b.vivo = false); this.rayoT = 0.5; AUDIO.sfx('rayo'); }
      if (--this.usos <= 0) this.item = null;
    }
    actualizarObjetos(dt) {
      const K = this.K;
      const habiaEstrella = K.star > 0;
      K.star = Math.max(0, (K.star || 0) - dt);
      if (habiaEstrella && !K.star && this.st !== 'meta' && this.st !== 'podio') AUDIO.playMusic('mariokart');
      K.spin = Math.max(0, (K.spin || 0) - dt); this.rayoT = Math.max(0, this.rayoT - dt);
      // pisar un plátano
      for (const b of this.platanos) if (b.vivo && Math.hypot(b.x - K.x, b.y - K.y) < 13) {
        b.vivo = false;
        if (!K.star) { K.spin = 0.9; K.v *= 0.35; K.turbo = 0; AUDIO.sfx('resbala'); } else AUDIO.sfx('pop');
      }
      // caparazones: el verde va recto; el rojo busca el plátano más cercano que tenga delante
      for (const s of this.balas) {
        s.t += dt;
        if (s.rojo) {
          let mejor = null, md = 420;
          for (const b of this.platanos) { if (!b.vivo) continue; const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy); if (d < md && dx * Math.cos(s.a) + dy * Math.sin(s.a) > 0) { md = d; mejor = b; } }
          if (mejor) { let d = Math.atan2(mejor.y - s.y, mejor.x - s.x) - s.a; d = Math.atan2(Math.sin(d), Math.cos(d)); s.a += Math.max(-4 * dt, Math.min(4 * dt, d)); }
        }
        s.x += Math.cos(s.a) * 430 * dt; s.y += Math.sin(s.a) * 430 * dt;
        for (const b of this.platanos) if (b.vivo && Math.hypot(b.x - s.x, b.y - s.y) < 16) { b.vivo = false; s.t = 99; AUDIO.sfx('pop'); }
      }
      this.balas = this.balas.filter(s => s.t < 1.8);
    }

    // ---------- mapa: qué hay bajo cada punto ----------
    mapa() {
      if (this._px) return this._px;
      const im = E.img.mkCircuito; if (!im) return null;
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
      const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      this.MW = im.width; this.MH = im.height;
      this._px = new Uint32Array(g.getImageData(0, 0, im.width, im.height).data.buffer);
      return this._px;
    }
    suelo(x, y) {
      const px = this.mapa(); if (!px) return 1;
      x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.MW || y >= this.MH) return 0.4;
      const v = px[y * this.MW + x], r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255;
      if (g > 150 && r < 110 && b < 60) return 0.42; // hierba
      if (r > 220 && g > 200 && b > 140 && b < 190) return 0.62; // arena
      return 1;
    }

    update(dt) {
      this.t += dt; this.stT += dt;
      if (this.textOn) { const cur = this.queue[0] || ''; const b = Math.floor(this.chars); this.chars = Math.min(cur.length, this.chars + dt * 40); if (Math.floor(this.chars) > b && b % 2 === 0) AUDIO.voice(cur[b], 'beep'); }
      const K = this.K;
      // Motor del kart (grabación de Mario Kart Wii): suena más agudo cuanto más corre
      const conMotor = this.st === 'cuenta' || this.st === 'carrera' || this.st === 'meta';
      if (conMotor && !this.motor && AUDIO.hasSfx('motor')) this.motor = AUDIO.loop('motor', { vol: 0.12, rate: 0.6 });
      if (this.motor) {
        if (!conMotor) { this.motor.stop(0.6); this.motor = null; }
        else { const K = this.K, v = Math.min(1.3, (K.v || 0) / VMAX); this.motor.rate(0.6 + v * 0.75 + (K.turbo > 0 ? 0.15 : 0)); this.motor.vol(this.st === 'meta' ? 0.05 : 0.12); }
      }
      if (this.st === 'cuenta') {
        const n = Math.floor(this.stT);
        if (n !== this.lastBeep && n >= 1 && n <= 4) { this.lastBeep = n; AUDIO.sfx(n < 4 ? 'mkBeep' : 'mkGo'); }
        if (this.stT >= 4) { this.st = 'carrera'; this.stT = 0; }
      }
      if (this.st === 'carrera' && !this.textOn) {
        this.tiempo += dt;
        let s = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
        // ayuda al volante: si no se toca nada, Yoshi tiende hacia la siguiente curva
        if (K.spin) s = 0;
        if (!s && !K.spin) { const p = CP[this.next] || [START.x, META_Y - 80]; let d = Math.atan2(p[1] - K.y, p[0] - K.x) - K.a; d = Math.atan2(Math.sin(d), Math.cos(d)); K.a += Math.max(-0.55 * dt, Math.min(0.55 * dt, d)); }
        K.steer += (s - K.steer) * Math.min(1, dt * 10);
        K.a += K.steer * 1.9 * dt * Math.max(0.35, K.v / VMAX);
        if (K.spin) K.a += dt * 9 * (K.spin > 0.45 ? 1 : 0.4);
        const sf = K.star ? 1 : this.suelo(K.x, K.y), tgt = K.spin ? 30 : VMAX * (K.turbo > 0 ? 1.6 : K.star ? 1.25 : 1) * (K.turbo > 0 ? Math.max(sf, 0.9) : sf);
        K.v += (tgt - K.v) * Math.min(1, dt * (tgt > K.v ? 1.4 : 3));
        K.turbo = Math.max(0, K.turbo - dt);
        K.x += Math.cos(K.a) * K.v * dt; K.y += Math.sin(K.a) * K.v * dt;
        K.x = Math.max(10, Math.min(this.MW ? this.MW - 10 : 1940, K.x)); K.y = Math.max(10, Math.min(this.MH ? this.MH - 10 : 1810, K.y));
        K.off = sf < 0.5 ? K.off + dt : 0;
        // puntos de control y meta
        this.sinAvance += dt;
        if (this.next < CP.length) { const p = CP[this.next]; if (Math.hypot(p[0] - K.x, p[1] - K.y) < 150) { this.lastCP = this.next; this.next++; this.sinAvance = 0; } }
        else if (K.y < META_Y && Math.abs(K.x - 1695) < 80) this.meta();
        if (this.sinAvance > 14 || K.off > 5) this.rescatar();
        // cajas de objetos
        for (const b of this.cajas) {
          b.off = Math.max(0, b.off - dt);
          if (!b.off && Math.hypot(b.x - K.x, b.y - K.y) < 18) { b.off = 4; if (!this.item) this.darObjeto(); }
        }
        this.actualizarObjetos(dt);
        this.ruleta = Math.max(0, this.ruleta - dt);
      }
      if (this.st === 'meta') { K.v *= Math.pow(0.4, dt); K.x += Math.cos(K.a) * K.v * dt; K.y += Math.sin(K.a) * K.v * dt; if (this.stT > 2.6) { this.st = 'podio'; this.stT = 0; setTimeout(() => this.text(this.tx.bien || ['Has guanyat!'], () => this.toCode()), 1400); } }
      if (this.rescate > 0) { this.rescate -= dt; }
    }
    rescatar() {
      AUDIO.sfx('whoosh'); this.rescate = 1.2; this.sinAvance = 0; this.K.off = 0;
      const n = Math.max(0, this.lastCP + 1); if (n === 0) { this.K.x = START.x; this.K.y = START.y; this.K.a = START.a; } else this.colocar(Math.min(n, CP.length - 1));
      this.K.v = 40; this.K.spin = 0; this.held = {}; this.touch = {};
    }
    meta() {
      this.st = 'meta'; this.stT = 0; AUDIO.jingle('mariokart-victoria', 'mkMeta');
      SAVE.data.res = SAVE.data.res || {}; SAVE.data.res[this.f.id] = true; SAVE.data.mkTiempo = this.tiempo; SAVE.save();
    }
    pausa() { this.held = {}; this.touch = {}; this.motor && this.motor.vol(0); }
    exit() { this.motor && this.motor.stop(); this.motor = null; }
    toCode() {
      E.go(new CodeEntry({
        fase: this.f, skin: SKIN, titulo: this.tx.tituloCodigo || 'Escriu el codi de la targeta',
        onOk: () => E.go(new FragmentGet(this.i), { type: 'star', color: '#fff', dur: 0.8 }),
        onBack: () => E.go(new SCENES.Hub(), { type: 'iris', dur: 0.5 })
      }), { type: 'blinds', color: NAVY, dur: 0.6 });
    }

    // ---------- dibujo en perspectiva (lienzo de arte a 1/2) ----------
    horizon() { return Math.round(E.AH * 0.27); }
    camara() { const K = this.K, d = CAM_H * FOC / (E.AH * 0.84 - this.horizon()); return { x: K.x - Math.cos(K.a) * d, y: K.y - Math.sin(K.a) * d, dx: Math.cos(K.a), dy: Math.sin(K.a) }; }
    drawArt(c) {
      const AW = E.AW, AH = E.AH, hy = this.horizon();
      if (this.st === 'podio') return this.drawPodio(c);
      // (el cielo y el castillo se pintan en draw(), a resolución normal, para que tengan la escala de la consola)
      c.clearRect(0, 0, AW, hy);
      // suelo
      const px = this.mapa(); if (!px) return;
      const gh = AH - hy;
      if (!this._img || this._img.width !== AW || this._img.height !== gh) { this._img = c.createImageData(AW, gh); this._buf = new Uint32Array(this._img.data.buffer); }
      const buf = this._buf, cam = this.camara(), rx = -cam.dy, ry = cam.dx, MW = this.MW, MH = this.MH, GRASS = 0xff00c008;
      for (let r = 0; r < gh; r++) {
        const z = CAM_H * FOC / (r + 1), cx = cam.x + cam.dx * z, cy = cam.y + cam.dy * z, k = z / FOC;
        let mx = cx + rx * (-AW / 2) * k, my = cy + ry * (-AW / 2) * k; const sx = rx * k, sy = ry * k;
        const row = r * AW;
        for (let x = 0; x < AW; x++, mx += sx, my += sy) {
          const ix = mx | 0, iy = my | 0;
          buf[row + x] = (ix >= 0 && iy >= 0 && ix < MW && iy < MH) ? px[iy * MW + ix] : GRASS;
        }
      }
      c.putImageData(this._img, 0, hy);
      // bruma en el horizonte, como en la consola
      c.fillStyle = 'rgba(147,187,236,0.5)'; c.fillRect(0, hy, AW, 2); c.fillStyle = 'rgba(147,187,236,0.25)'; c.fillRect(0, hy + 2, AW, 3);
      // objetos en el circuito (cajas), de lejos a cerca
      const ob = E.img.mkObjetos;
      // tam: tamaño en el mapa de la celda entera de 28 px (las cajas ocupan casi toda la celda; plátanos y caparazones, algo más de la mitad)
      const vis = [], poner = (x, y, fr, tam) => {
        const dx = x - cam.x, dy = y - cam.y, f = dx * cam.dx + dy * cam.dy, l = -dx * cam.dy + dy * cam.dx;
        if (f >= 20) vis.push({ f, l, fr, tam });
      };
      for (const b of this.cajas) if (!b.off) poner(b.x, b.y, Math.floor(this.t * 8) % 5, 22);
      for (const b of this.platanos) if (b.vivo) poner(b.x, b.y, 13, 26);
      for (const s of this.balas) poner(s.x, s.y, (s.rojo ? 17 : 14) + Math.floor(this.t * 14) % 3, 26);
      vis.sort((a, b) => b.f - a.f).forEach(o => {
        const s = FOC / o.f, size = Math.max(2, Math.round(o.tam * s)), sxp = Math.round(AW / 2 + o.l * s), syp = Math.round(hy + CAM_H * s);
        if (ob) c.drawImage(ob, o.fr * 28, 0, 28, 28, sxp - size / 2, syp - size, size, size);
      });
      // Yoshi
      const Y = E.img.mkYoshi, K = this.K, ky = Math.round(AH * 0.84);
      if (Y) {
        let f = 0, flip = false;
        if (this.st === 'carrera' && !this.textOn) { const s = K.steer; if (Math.abs(s) > 0.6) f = 3; else if (Math.abs(s) > 0.2) f = 1; flip = s > 0; }
        if (K.spin) { const g = Math.floor(this.t * 14) % 4; f = [0, 3, 5, 3][g]; flip = g === 3; }
        const bob = K.v > 20 && Math.floor(this.t * 12) % 2 ? 1 : 0;
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(AW / 2 - 13, ky - 3, 26, 4);
        c.save();
        if (K.star && Math.floor(this.t * 12) % 3) c.filter = `hue-rotate(${Math.floor(this.t * 12) * 90 % 360}deg) saturate(2) brightness(1.2)`;
        if (flip) { c.translate(AW / 2, 0); c.scale(-1, 1); c.drawImage(Y, f * 48, 0, 48, 48, -24, ky - 48 + bob, 48, 48); }
        else c.drawImage(Y, f * 48, 0, 48, 48, Math.round(AW / 2 - 24), ky - 48 + bob, 48, 48);
        c.restore();
        // humo del turbo y polvo fuera de pista
        if (K.star) for (let n = 0; n < 4; n++) { const a = this.t * 6 + n * 1.6; DRAW.sparkle(c, Math.round(AW / 2 + Math.cos(a) * 20), Math.round(ky - 22 + Math.sin(a) * 16), 1, ['#f8e000', '#ffffff', '#f87800', '#80f8f8'][n]); }
        if (K.turbo > 0 || (K.off > 0 && K.v > 30)) for (let n = 0; n < 3; n++) { const a = (this.t * 9 + n * 2.1) % 1; c.fillStyle = K.turbo > 0 ? (n % 2 ? '#f8a800' : '#f8f8f8') : '#c8b890'; c.fillRect(Math.round(AW / 2 - 10 + n * 9 + Math.sin(a * 7) * 2), Math.round(ky - 4 + a * 6), 3, 3); }
      }
      if (this.rayoT > 0) { c.globalAlpha = this.rayoT * 1.4; c.fillStyle = Math.floor(this.t * 20) % 2 ? '#ffffff' : '#f8f080'; c.fillRect(0, 0, AW, AH); c.globalAlpha = 1; }
      if (this.rescate > 0.8) { c.globalAlpha = (this.rescate - 0.8) / 0.4; c.fillStyle = '#fff'; c.fillRect(0, 0, AW, AH); c.globalAlpha = 1; }
    }
    drawSky(c) {
      const w = W(), hy = this.horizon() * E.AS;
      c.fillStyle = '#93bbec'; c.fillRect(0, 0, w, hy);
      const bg = E.img.mkFondo;
      if (bg) { const ox = Math.round(-((this.K.a / (Math.PI * 2)) * 1020) % 510); for (let x = ox - 510; x < w; x += 510) c.drawImage(bg, x, hy - 145 + 4); }
    }
    drawLakitu(c) {
      const L = E.img.mkLakitu, AW = W() / 2;
      if (L) {
        let lf = -1, ly = 0;
        if (this.st === 'cuenta') { const t = this.stT; lf = t < 1 ? 0 : t < 2 ? 2 : t < 3 ? 4 : 6; ly = Math.round(Math.min(1, t * 2) * 34) + (t > 4.5 ? -(t - 4.5) * 80 : 0); }
        else if (this.st === 'carrera' && this.stT < 1.2 && !this.rescate) { lf = 6; ly = 34 - Math.round(this.stT * 60); }
        else if (this.rescate > 0) { lf = 7; ly = 30 + Math.round(Math.sin(this.rescate * 3) * 4); }
        else if (this.st === 'meta') { lf = 7 + Math.floor(this.t * 6) % 3; ly = Math.round(Math.min(1, this.stT * 2) * 36); }
        if (lf >= 0) c.drawImage(L, lf * 40, 0, 40, 46, Math.round(AW / 2 - 4) * 2, (ly - 6) * 2 + 40, 80, 92);
      }
    }
    drawPodio(c) {
      const AW = E.AW, AH = E.AH, hy = Math.round(AH * 0.45);
      c.fillStyle = '#93bbec'; c.fillRect(0, 0, AW, hy);
      const bg = E.img.mkFondo; if (bg) c.drawImage(bg, -120, hy - 145);
      c.fillStyle = '#08b800'; c.fillRect(0, hy, AW, AH - hy);
      c.fillStyle = '#08c000'; for (let y = hy; y < AH; y += 6) c.fillRect(0, y, AW, 3);
      // podio de primer puesto
      const px = AW / 2, py = hy + 40;
      DRAW.rrect(c, px - 24, py, 48, 40, 2, '#d8a800'); c.fillStyle = '#f8d000'; c.fillRect(px - 22, py + 2, 44, 6);
      FONT.draw(c, '1', px, py + 14, '#ffffff', { align: 'center', scale: 2, outline: '#805000' });
      const Y = E.img.mkYoshi; if (Y) c.drawImage(Y, (6 + Math.floor(this.t * 4) % 4) * 48, 0, 48, 48, px - 24, py - 46, 48, 48);
      const salt = GATAS.trobada('mariokart') ? Math.abs(Math.round(Math.sin(this.t * 7) * 4)) : 0;
      GATAS.icona(c, 'kira', px + 36, hy + 32 - salt); GATAS.icona(c, 'nala', px + 53, hy + 36 - salt);
      // confeti
      for (let n = 0; n < 24; n++) { const x = (n * 37 + this.t * 20 * (1 + n % 3)) % AW, y = (n * 53 + this.t * 30 * (1 + n % 2)) % hy; c.fillStyle = ['#f8e000', '#e02820', '#28a0f8', '#ffffff'][n % 4]; c.fillRect(Math.round(x), Math.round(y), 2, 2); }
    }

    // ---------- interfaz a resolución normal ----------
    draw(c) {
      const w = W(), h = H();
      const tstr = (s) => { const m = Math.floor(s / 60), sec = Math.floor(s % 60), cs = Math.floor((s * 100) % 100); return `${m}'${String(sec).padStart(2, '0')}"${String(cs).padStart(2, '0')}`; };
      if (this.st !== 'podio') {
        if (E.AS) this.drawSky(c);
        this.drawLakitu(c);
        // marcador: tiempo, vuelta y objeto
        FONT.draw(c, tstr(this.tiempo), w - 40, 10, '#f8e000', { align: 'right', scale: 2, outline: '#101850' });
        FONT.draw(c, 'VOLTA 1/1', w - 40, 30, '#ffffff', { align: 'right', outline: '#101850' });
        DRAW.rrect(c, 8, 8, 36, 34, 4, '#f8f8f8'); DRAW.rrect(c, 10, 10, 32, 30, 3, '#101850');
        const ob = E.img.mkObjetos;
        if (ob && (this.item || this.ruleta > 0)) { const f = this.ruleta > 0 ? 5 + Math.floor(this.t * 16) % 7 : OBJ[this.item].f; c.drawImage(ob, f * 28, 0, 28, 28, 12, 11, 28, 28); }
        if (this.item === 'triple' && !this.ruleta) FONT.draw(c, 'x' + this.usos, 30, 30, '#ffffff', { outline: '#101850' });
        this.drawMini(c, 50, 8);
        if (this.st === 'cuenta' && this.stT >= 1) { const n = Math.floor(this.stT); FONT.draw(c, n < 4 ? String(4 - n) : 'JA!', w / 2, h * 0.36, n < 4 ? '#ffffff' : '#f8e000', { align: 'center', scale: 5, outline: '#101850' }); }
        if (this.st === 'carrera' && this.stT < 0.8) FONT.draw(c, 'JA!', w / 2, h * 0.36, '#f8e000', { align: 'center', scale: 5, outline: '#101850' });
        if (this.st === 'meta') FONT.draw(c, 'META!', w / 2, h * 0.36, Math.floor(this.t * 6) % 2 ? '#f8e000' : '#ffffff', { align: 'center', scale: 4, outline: '#101850' });
        if (this.rescate > 0) FONT.draw(c, this.tx.rescate || 'En Lakitu al rescat!', w / 2, h * 0.36, '#ffffff', { align: 'center', scale: 2, outline: '#101850' });
        if (this.st === 'carrera' && !this.textOn) this.drawPads(c);
      } else {
        FONT.draw(c, 'PRIMER LLOC!', w / 2, 40, '#f8e000', { align: 'center', scale: 3, outline: '#101850' });
        FONT.draw(c, 'Temps ' + tstr(this.tiempo), w / 2, 76, '#ffffff', { align: 'center', scale: 2, outline: '#101850' });
      }
      if (this.textOn) this.drawText(c);
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
    }
    drawMini(c, x, y) {
      const im = E.img.mkCircuito; if (!im) return;
      const s = 1 / 26, mw = Math.round(im.width * s), mh = Math.round(im.height * s);
      c.save(); c.globalAlpha = 0.85; c.imageSmoothingEnabled = false; c.drawImage(im, x, y, mw, mh); c.restore();
      const K = this.K; c.fillStyle = '#f8f8f8'; c.fillRect(Math.round(x + K.x * s) - 2, Math.round(y + K.y * s) - 2, 5, 5); c.fillStyle = '#30b030'; c.fillRect(Math.round(x + K.x * s) - 1, Math.round(y + K.y * s) - 1, 3, 3);
    }
    drawPads(c) {
      const P = this.pads(), ob = E.img.mkObjetos;
      for (const k in P) {
        const p = P[k], on = this.held[k];
        c.globalAlpha = 0.85;
        c.fillStyle = '#101850'; c.beginPath(); c.arc(p.x, p.y + 2, p.r, 0, Math.PI * 2); c.fill();
        c.fillStyle = on ? '#f8e000' : '#f8f8f8'; c.beginPath(); c.arc(p.x, p.y, p.r - 2, 0, Math.PI * 2); c.fill();
        c.fillStyle = on ? '#f8f8a0' : '#2848c8'; c.beginPath(); c.arc(p.x, p.y, p.r - 6, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 1;
        if (k === 'item') {
          if (ob && this.item && !this.ruleta) c.drawImage(ob, OBJ[this.item].f * 28, 0, 28, 28, p.x - 14, p.y - 14, 28, 28);
          else FONT.draw(c, this.tx.botonObjeto || 'OBJECTE', p.x, p.y - 3, '#a0b0f0', { align: 'center' });
        } else {
          const d = k === 'left' ? -1 : 1; c.fillStyle = on ? '#101850' : '#ffffff';
          c.beginPath(); c.moveTo(p.x + d * 12, p.y); c.lineTo(p.x - d * 8, p.y - 12); c.lineTo(p.x - d * 8, p.y + 12); c.closePath(); c.fill();
        }
      }
    }
    drawText(c) {
      const w = W(), h = H(), lines = FONT.wrap(this.queue[0] || '', (w - 40) / 2), bh = 40 + Math.min(6, lines.length) * 22, by = h - bh - 10;
      mkBox(c, 6, by, w - 12, bh);
      const L = E.img.mkLakitu; if (L) { c.save(); c.imageSmoothingEnabled = false; c.drawImage(L, (this.st === 'podio' || this.st === 'meta' ? 8 : 0) * 40, 0, 40, 46, 4, by - 76, 80, 92); c.restore(); }
      DRAW.rrect(c, 84, by - 12, FONT.measure('Lakitu') + 14, 16, 4, '#e02820'); FONT.draw(c, 'Lakitu', 91, by - 10, '#ffffff');
      let left = Math.floor(this.chars);
      lines.slice(0, 6).forEach((l, k) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; FONT.draw(c, s, 18, by + 14 + k * 22, '#ffffff', { scale: 2, shadow: '#000020' }); });
      if (this.chars >= (this.queue[0] || '').length) FONT.draw(c, '▼', w - 30, by + bh - 20 + (Math.floor(E.t * 4) % 2), '#f8e000', { scale: 2 });
    }
  }

  WORLDS.mariokart = MarioKartWorld;
})();
