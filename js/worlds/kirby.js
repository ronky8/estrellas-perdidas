// Mundo 1: Dream Land (estilo Kirby: Nightmare in Dream Land, GBA).
// Mini plataformas: Kirby anda, salta, aspira Waddle Dees y escupe estrellas.
// Al final del camino flotan unos objetos: hay que aspirar el que responde al acertijo.
(function () {
  const E = ENGINE;
  const W = () => E.VW, H = () => E.VH, AW = () => E.AW, AH = () => E.AH;
  const { CodeEntry, FragmentGet } = WORLD_KIT;

  // Altura del suelo en la franja de Vegetable Valley (coordenadas de la imagen)
  const SEGS = [[0, 290, 84], [290, 340, 68], [340, 548, 84], [548, 636, 68], [636, 706, 84]];
  const LW = 706, NALA_X = 562;
  const hAt = x => { for (const [a, b, h] of SEGS) if (x >= a && x < b) return h; return 84; };
  // Vuelo: impulso de cada aleteo y altura máxima (en píxeles de la escena)
  const FLAP = -115, TECHO = 22;

  // Objetos que se pueden aspirar en el acertijo (dibujados a mano, estilo GBA)
  const OBJ = {
    sarten(c, x, y) {
      c.fillStyle = '#5a2c10'; c.fillRect(x + 5, y - 1, 9, 3); c.fillStyle = '#9a5a2a'; c.fillRect(x + 6, y, 7, 1);
      DRAW.circle(c, x, y, 7, '#101018'); DRAW.circle(c, x, y, 6, '#3a3a4e'); DRAW.circle(c, x - 1, y - 1, 4, '#56566e');
      c.fillStyle = '#9090b0'; c.fillRect(x - 3, y - 4, 2, 1);
    },
    almohada(c, x, y) {
      DRAW.rrect(c, x - 9, y - 6, 18, 12, 4, '#283060'); DRAW.rrect(c, x - 8, y - 5, 16, 10, 3, '#f8f8ff');
      c.fillStyle = '#a8c8f8'; c.fillRect(x - 6, y - 2, 12, 1); c.fillRect(x - 6, y + 1, 12, 1);
    },
    cepillo(c, x, y) {
      c.fillStyle = '#183a80'; c.fillRect(x - 9, y - 1, 13, 4); c.fillStyle = '#3a7ad9'; c.fillRect(x - 8, y, 11, 2);
      c.fillStyle = '#183a80'; c.fillRect(x + 3, y - 1, 7, 4); c.fillStyle = '#e0e8ff'; c.fillRect(x + 4, y - 5, 5, 4);
      c.fillStyle = '#ffffff'; c.fillRect(x + 4, y - 5, 1, 4); c.fillRect(x + 6, y - 5, 1, 4); c.fillRect(x + 8, y - 5, 1, 4);
    }
  };
  function drawObj(c, name, x, y) {
    if (OBJ[name]) return OBJ[name](c, Math.round(x), Math.round(y));
    DRAW.circle(c, x, y, 7, '#4a2000'); DRAW.circle(c, x, y, 6, '#ffd23f');
  }

  // Colores de la interfaz de Nightmare in Dream Land
  const PINK = '#f8a0d8', NAVY = '#20186a';
  const SKIN = {
    bg(c, w, h) {
      // fondo de rayas diagonales como la pantalla de pausa
      c.fillStyle = '#3858c8'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#4870e0'; for (let y = -w; y < h; y += 16) for (let k = 0; k < 6; k++) DRAW.line(c, 0, y + k, w, y + k + w, '#4870e0');
    },
    deco(c, w, h, top) {
      const k = E.img.kirby; if (!k) return;
      const n = Math.floor(E.t * 1.5) % 4 === 3 ? 1 : 0, mid = Math.round((150 + top) / 2);
      const bob = Math.round(Math.sin(E.t * 3) * 3);
      c.save(); c.imageSmoothingEnabled = false;
      DRAW.rrect(c, w / 2 - 40, mid + 46, 80, 10, 5, '#3048b0');
      c.drawImage(k, n * 28, 0, 28, 26, Math.round(w / 2 - 56), mid - 52 + bob, 112, 104); c.restore();
      FONT.draw(c, 'Poyo!', w / 2 + 50, mid - 62, '#ffffff', { scale: 2, outline: NAVY });
    },
    panel: '#fff8f0', panelEdge: NAVY, ink: '#ffffff', title: '#ffffff', titleOutline: NAVY, msg: '#fff0a0',
    key: '#fff8f0', keyDown: PINK, keyEdge: NAVY, keyInk: NAVY, ok: '#f8d030', okInk: NAVY, slot: '#fde0f0', slotInk: NAVY
  };

  class KirbyWorld {
    constructor(i, opt = {}) {
      this.i = i; this.f = CONFIG.fases[i]; this.tx = this.f.textos || {};
      this.artScale = 2;
      this.K = { x: opt.x || 24, y: 0, vx: 0, vy: 0, face: 1, on: true, st: 'normal', stT: 0, mouth: null, inv: 0, hp: 6, regen: 0 };
      this.waddles = [180, 330, 470].map(x => ({ x, home: x, dir: -1, alive: true, pull: false, back: 0 }));
      const ops = this.f.opciones || ['sarten', 'almohada', 'cepillo'];
      this.objs = ops.map((n, k) => ({ n, x: 592 + k * 36, home: 592 + k * 36, y0: 0, taken: false, pull: false }));
      this.stars = []; this.fx = []; this.pops = [];
      this.held = {}; this.touch = {};
      this.cam = 0;
      const res = SAVE.data.res || {};
      this.estado = opt.estado || (res[this.f.id] ? 'resuelto' : 'intro');
      this.riddleSeen = this.estado !== 'intro' && this.estado !== 'play';
      if (this.estado === 'final') { this.estado = 'play'; this.riddleSeen = true; }
      this.buttons = [UI.hintButton(() => showHint(this.pista()))];
      this.started = false;
    }
    pista() {
      if (this.estado === 'play' && !this.riddleSeen) return this.tx.pistaJuego || 'Avança amb les fletxes fins al final del camí. Si un Waddle Dee et molesta, aspira\'l amb B i escup-lo.';
      if (this.estado === 'play') return this.tx.pistaAcertijo || 'Pensa on es fa servir cada objecte...';
      return this.f.pista;
    }
    enter() {
      AUDIO.playMusic('kirby');
      if (this.started) return; this.started = true;
      this.K.y = this.gy(this.K.x);
      if (this.estado === 'intro') this.say(this.tx.intro || ['Poyo!'], () => { this.estado = 'play'; });
      else if (this.estado === 'acertijo') { this.K.x = 560; this.K.y = this.gy(560); this.showRiddle(); }
      else if (this.estado === 'resuelto') this.say(this.tx.resuelto || this.tx.bien || ['Poyo!'], () => this.toCode());
      else if (this.estado === 'play') { }
    }
    say(pages, done) {
      this.box = new UI.TextBox({ theme: 'kirby', name: this.tx.nombre || 'Kirby', pages, onDone: () => { this.box = null; done && done(); } });
      this.held = {}; this.touch = {};
    }
    showRiddle() { this.riddleSeen = true; this.estado = 'riddle'; this.say([this.tx.acertijo || 'Quin objecte és?'], () => { this.estado = 'play'; }); }
    toCode() {
      E.go(new CodeEntry({
        fase: this.f, skin: SKIN, titulo: this.tx.tituloCodigo || 'Escriu el codi de la targeta',
        pista: this.f.pista,
        onOk: () => E.go(new FragmentGet(this.i), { type: 'star', color: '#fff', dur: 0.8 }),
        onBack: () => E.go(new SCENES.Hub(), { type: 'iris', dur: 0.5 })
      }), { type: 'blinds', color: NAVY, dur: 0.6 });
    }
    resize() { this.box && this.box.layout(); this.buttons[0].x = W() - 30; }
    pausa() { for (const k in this.held) if (this.held[k]) this.release(k); this.touch = {}; this.exit(); }
    exit() { this.inh && this.inh.stop(); this.inh = null; }

    // ---------- mandos en pantalla ----------
    pads() {
      const w = W(), h = H(), r = 26;
      return {
        left: { x: 40, y: h - 64, r }, right: { x: 100, y: h - 64, r },
        B: { x: w - 96, y: h - 46, r }, A: { x: w - 40, y: h - 82, r }
      };
    }
    padAt(x, y) { const P = this.pads(); for (const k in P) { const p = P[k]; if ((x - p.x) ** 2 + (y - p.y) ** 2 < (p.r + 8) ** 2) return k; } return null; }
    onTouch(type, id, x, y) {
      if (this.box) return;
      if (type === 'up') { const k = this.touch[id]; delete this.touch[id]; if (k) this.release(k); return; }
      const k = this.padAt(x, y), prev = this.touch[id];
      if (k === prev) return;
      if (prev) this.release(prev);
      if (k) { this.touch[id] = k; this.press(k); } else delete this.touch[id];
    }
    press(k) {
      this.held[k] = true; const K = this.K;
      if (k === 'A' && K.on && K.st !== 'golpe') { K.vy = K.mouth ? -140 : -175; K.on = false; AUDIO.sfx('kirbySalto'); }
      // En el aire, A otra vez: Kirby se infla y vuela (cada pulsación es un aleteo)
      else if (k === 'A' && !K.on && !K.mouth && K.st !== 'golpe' && K.st !== 'aspira') { K.puff = true; K.vy = FLAP; AUDIO.sfx('flap'); }
      if (k === 'B') {
        if (K.puff) this.exhale();
        else if (K.mouth === 'waddle') this.spit();
        else if (!K.mouth && K.st === 'normal') { K.st = 'aspira'; K.stT = 0; }
      }
    }
    release(k) { this.held[k] = false; if (k === 'B' && this.K.st === 'aspira') this.K.st = 'normal'; }
    onUp() { this.box && this.box.tap(); }

    // La Nala asoma por detrás del montículo del final del camino
    gata() {
      if (this.box || this.estado !== 'play') return null;
      const x = (NALA_X - Math.round(this.cam)) * 2;
      return x < 0 || x > W() ? null : { id: 'kirby', qui: 'nala', x: x - 20, y: (this.sy() + 54) * 2, w: 40, h: 30 };
    }

    gy(x) { return this.sy() + hAt(x); }
    sy() { return Math.round(AH() * 0.38); }

    spit() {
      const K = this.K; K.mouth = null; K.st = 'escupe'; K.stT = 0;
      this.stars.push({ x: K.x + K.face * 10, y: K.y - 10, vx: K.face * 150, life: 1.2 });
      AUDIO.sfx('spit');
    }
    // Suelta el aire: Kirby se desinfla y lanza una bocanada que también tumba Waddle Dees
    exhale() {
      const K = this.K; if (!K.puff) return;
      K.puff = false; K.st = 'escupe'; K.stT = 0;
      this.stars.push({ x: K.x + K.face * 10, y: K.y - 10, vx: K.face * 110, life: 0.35, aire: true });
      AUDIO.sfx('exhale');
    }
    pop(text, x, y, col = '#ffffff') { this.pops.push({ text, x, y, t: 0, col }); }

    update(dt) {
      dt = Math.min(dt, 1 / 30);
      this.box && this.box.update(dt);
      const K = this.K;
      for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < 1.2);
      for (const f of this.fx) f.t += dt; this.fx = this.fx.filter(f => f.t < 0.5);
      if (this.box || this.estado === 'win') { K.vx = 0; return; }

      // --- Kirby ---
      K.stT += dt; K.inv = Math.max(0, K.inv - dt);
      K.regen += dt; if (K.regen > 5) { K.regen = 0; K.hp = Math.min(6, K.hp + 1); }
      if (K.st === 'golpe' && K.stT > 0.4) K.st = 'normal';
      if (K.st === 'escupe' && K.stT > 0.25) K.st = 'normal';
      let dir = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
      if (K.st === 'aspira') dir = 0;
      if (dir) K.face = dir;
      const sp = K.mouth ? 38 : K.puff ? 42 : 52;
      if (K.st !== 'golpe') K.vx = dir * sp;
      const nx = Math.max(8, Math.min(LW - 8, K.x + K.vx * dt));
      if (this.gy(nx) >= K.y - 3) K.x = nx; // un escalón alto hay que saltarlo
      // inflado cae despacio, como en el juego
      if (K.puff) { K.vy = Math.min(K.vy + 260 * dt, 48); } else K.vy += (K.mouth ? 380 : 430) * dt;
      K.y += K.vy * dt;
      if (K.y < TECHO) { K.y = TECHO; K.vy = Math.max(K.vy, 0); }
      const g = this.gy(K.x);
      if (K.y >= g) { if (!K.on && K.vy > 60) AUDIO.sfx('land'); K.y = g; K.vy = 0; K.on = true; if (K.puff) this.exhale(); } else K.on = false;

      // sonido de aspirar en bucle mientras se mantiene B (si hay archivo grabado)
      if (K.st === 'aspira' && !this.inh && AUDIO.hasSfx('inhale')) this.inh = AUDIO.loop('inhale', { vol: 0.5 });
      if (K.st !== 'aspira' && this.inh) { this.inh.stop(); this.inh = null; }
      // --- aspirar ---
      if (K.st === 'aspira') {
        if (Math.floor(K.stT * 8) !== Math.floor((K.stT - dt) * 8)) { if (!AUDIO.hasSfx('inhale')) AUDIO.sfx('inhale'); this.fx.push({ k: 'wind', x: K.x + K.face * (14 + Math.random() * 22), y: K.y - 6 - Math.random() * 12, t: 0, face: K.face }); }
        const grab = (t, ty) => { const dx = (t.x - K.x) * K.face, dy = Math.abs(ty - (K.y - 10)); return dx > 0 && dx < 44 && dy < 20; };
        for (const wd of this.waddles) if (wd.alive && (wd.pull || grab(wd, K.y - 8))) {
          wd.pull = true; wd.x += (K.x - wd.x) * Math.min(1, dt * 6);
          if (Math.abs(wd.x - K.x) < 9) { wd.alive = false; wd.pull = false; wd.back = 8; K.mouth = 'waddle'; K.st = 'normal'; AUDIO.sfx('swallow'); }
        }
        for (const o of this.objs) if (!o.taken && (o.pull || grab(o, o.y))) {
          o.pull = true; o.x += (K.x - o.x) * Math.min(1, dt * 5); o.y += (K.y - 10 - o.y) * Math.min(1, dt * 5);
          if (Math.abs(o.x - K.x) < 9) { o.taken = true; o.pull = false; K.st = 'normal'; this.eat(o); }
        }
      } else { for (const wd of this.waddles) wd.pull = false; for (const o of this.objs) if (o.pull) { o.pull = false; } }

      // --- objeto en la boca: ¿acierto? ---
      if (K.mouth && K.mouth.n) {
        K.mouthT += dt;
        if (K.mouth.ok && K.mouthT > 0.5) this.win();
        else if (!K.mouth.ok && K.mouthT > 0.7) {
          const o = K.mouth; K.mouth = null; K.st = 'escupe'; K.stT = 0; AUDIO.sfx('spit');
          o.taken = false; o.x = K.x + K.face * 12; o.y = K.y - 10;
          this.pop(this.tx.mal || 'Ecs!', K.x, K.y - 30, '#ffe060');
        }
      }
      for (const o of this.objs) if (!o.taken && !o.pull) { o.x += (o.home - o.x) * Math.min(1, dt * 2); const ty = this.gy(o.home) - 30 + Math.sin(E.t * 2 + o.home) * 3; o.y = o.y ? o.y + (ty - o.y) * Math.min(1, dt * 3) : ty; }

      // --- Waddle Dees ---
      for (const wd of this.waddles) {
        if (!wd.alive) { wd.back -= dt; if (wd.back <= 0 && Math.abs(K.x - wd.home) > 80) { wd.alive = true; wd.x = wd.home; this.fx.push({ k: 'poof', x: wd.x, y: this.gy(wd.x) - 8, t: 0 }); } continue; }
        if (wd.pull) continue;
        wd.x += wd.dir * 18 * dt;
        if (Math.abs(wd.x - wd.home) > 32 || this.gy(wd.x + wd.dir * 6) < this.gy(wd.x) - 3) wd.dir *= -1;
        if (K.inv <= 0 && Math.abs(wd.x - K.x) < 12 && Math.abs(this.gy(wd.x) - K.y) < 14) {
          K.hp = Math.max(1, K.hp - 1); K.inv = 1.2; K.puff = false; K.st = 'golpe'; K.stT = 0; K.vx = (K.x < wd.x ? -1 : 1) * 70; K.vy = -90; K.on = false; AUDIO.sfx('hit');
          if (K.mouth === 'waddle') K.mouth = null;
        }
      }
      // --- estrellas escupidas ---
      for (const s of this.stars) {
        s.x += s.vx * dt; s.life -= dt;
        for (const wd of this.waddles) if (wd.alive && Math.abs(wd.x - s.x) < 10 && Math.abs(this.gy(wd.x) - 8 - s.y) < 12) { wd.alive = false; wd.back = 8; s.life = 0; this.fx.push({ k: 'poof', x: wd.x, y: s.y, t: 0 }); AUDIO.sfx('poof'); this.pop('Té!', wd.x, s.y - 14); }
      }
      this.stars = this.stars.filter(s => s.life > 0);

      // --- acertijo al llegar al final ---
      if (!this.riddleSeen && K.x > 540) { this.held = {}; this.touch = {}; this.showRiddle(); }

      // cámara
      const target = Math.max(0, Math.min(LW - AW(), K.x - AW() * 0.42));
      this.cam += (target - this.cam) * Math.min(1, dt * 6);
    }
    eat(o) {
      const K = this.K, ok = o.n === (this.f.correcta || 'sarten');
      K.mouth = { n: o.n, ok, ref: o }; K.mouthT = 0; AUDIO.sfx('swallow');
    }
    win() {
      const K = this.K; K.mouth = null; this.estado = 'win'; AUDIO.sfx('ok');
      for (let k = 0; k < 8; k++) this.fx.push({ k: 'spark', x: K.x + Math.cos(k) * 14, y: K.y - 12 + Math.sin(k) * 14, t: -k * 0.04 });
      SAVE.data.res = SAVE.data.res || {}; SAVE.data.res[this.f.id] = true; SAVE.save();
      setTimeout(() => this.say(this.tx.bien || ['Poyo!'], () => this.toCode()), 700);
    }

    // ---------- dibujo ----------
    drawArt(c) {
      const w = AW(), h = AH(), cam = Math.round(this.cam), sy = this.sy();
      const bg = E.img.kirbyFondo, gr = E.img.kirbySuelo;
      // cielo + fondo con paralaje
      const fy = sy - 52;
      if (bg) {
        DRAW.dither(c, 0, 0, w, Math.max(0, fy) + 2, ['#48b8f0', '#68d0f8', '#88e0f8', '#a8eef8']);
        const px = -Math.round(cam * 0.3) % 360;
        for (let x = px; x < w; x += 360) c.drawImage(bg, x, fy);
      } else { c.fillStyle = '#a8e0f8'; c.fillRect(0, 0, w, h); }
      GATAS.icona(c, 'nala', NALA_X - cam, sy + 72 + (GATAS.trobada('kirby') ? -4 : 0), false, 2);
      // suelo
      if (gr) c.drawImage(gr, -cam, sy);
      c.fillStyle = '#183818'; c.fillRect(0, sy + 136, w, h - sy - 136);
      // objetos del acertijo
      for (const o of this.objs) if (!o.taken) drawObj(c, o.n, o.x - cam, o.y);
      // Waddle Dees
      for (const wd of this.waddles) if (wd.alive) {
        const n = Math.floor(E.t * 6) % 4;
        const im = E.img.waddle; if (im) { const dx = Math.round(wd.x - cam - 12), dy = Math.round(this.gy(wd.x) - 22); c.save(); if (wd.dir < 0) { c.translate(dx + 24, dy); c.scale(-1, 1); c.drawImage(im, n * 24, 0, 24, 24, 0, 0, 24, 24); } else c.drawImage(im, n * 24, 0, 24, 24, dx, dy, 24, 24); c.restore(); }
      }
      // Kirby
      const K = this.K;
      if (!(K.inv > 0 && Math.floor(E.t * 16) % 2)) {
        let a = 'quieto', n = Math.floor(E.t * 1.5) % 4 === 3 ? 1 : 0;
        if (K.st === 'golpe') { a = 'golpe'; n = 0; }
        else if (K.st === 'aspira') { a = 'aspirar'; n = Math.min(2, Math.floor(K.stT * 10)); }
        else if (K.st === 'escupe') { a = 'escupir'; n = Math.floor(K.stT * 8); }
        else if (K.puff) { a = 'flotar'; n = E.t * 10; }
        else if (K.mouth) { a = K.vx ? 'llenoAndar' : 'lleno'; n = K.vx ? E.t * 8 : Math.floor(E.t * 2); }
        else if (!K.on) { a = K.vy < 0 ? 'salto' : 'caer'; n = 0; }
        else if (K.vx) { a = 'andar'; n = E.t * 9; }
        SPR.frame(c, 'kirby', a, n, Math.round(K.x - cam), Math.round(K.y) + 1, K.face < 0);
      }
      // estrellas escupidas
      for (const s of this.stars) if (s.aire) { const r = 3 + (0.35 - s.life) * 10; c.globalAlpha = Math.max(0, s.life / 0.35); DRAW.circle(c, s.x - cam, s.y, r, '#ffffff'); DRAW.circle(c, s.x - cam - s.vx / 110 * 2, s.y, r - 1.5, '#c8f0ff'); c.globalAlpha = 1; } else { DRAW.poly(c, DRAW.starPts(s.x - cam, s.y, 6, 2.6, E.t * 12), '#4a2000'); DRAW.poly(c, DRAW.starPts(s.x - cam, s.y, 5, 2.2, E.t * 12), '#ffe040'); }
      // efectos
      for (const f of this.fx) {
        if (f.t < 0) continue;
        if (f.k === 'wind') { c.fillStyle = '#ffffff'; const x = Math.round(f.x - cam - f.face * f.t * 60); c.fillRect(x, Math.round(f.y), 4, 1); }
        if (f.k === 'poof') { const r = 3 + f.t * 20; for (let a = 0; a < 6; a++) DRAW.sparkle(c, f.x - cam + Math.cos(a) * r, f.y + Math.sin(a) * r, 1, '#ffffff'); }
        if (f.k === 'spark') DRAW.sparkle(c, f.x - cam, f.y - f.t * 20, 2, '#fff4a0');
      }
    }
    draw(c) {
      const w = W(), h = H(), K = this.K, cam = this.cam;
      // HUD estilo Nightmare in Dream Land
      DRAW.rrect(c, 4, 4, 128, 22, 4, NAVY); DRAW.rrect(c, 6, 6, 124, 18, 3, PINK);
      FONT.draw(c, 'KIRBY', 12, 8, '#ffffff', { outline: NAVY });
      for (let k = 0; k < 6; k++) { const x = 58 + k * 11; DRAW.rrect(c, x, 9, 9, 12, 2, NAVY); DRAW.rrect(c, x + 1, 10, 7, 10, 2, k < K.hp ? '#f8e830' : '#6a4a8a'); if (k < K.hp) { c.fillStyle = '#fff8b0'; c.fillRect(x + 2, 11, 2, 3); } }
      // nombres de los objetos del acertijo
      if (this.riddleSeen) for (const o of this.objs) if (!o.taken) { const x = (o.x - cam) * 2; if (x > -20 && x < w + 20) FONT.draw(c, this.nombreObj(o.n), x, o.y * 2 + 18, '#ffffff', { align: 'center', outline: NAVY }); }
      // acertijo en una banda arriba
      if (this.riddleSeen && this.estado === 'play') {
        const lines = FONT.wrap(this.tx.acertijoCorto || this.tx.acertijo || '', w - 24);
        DRAW.rrect(c, 6, 32, w - 12, lines.length * 12 + 8, 4, NAVY); lines.forEach((l, k) => FONT.draw(c, l, 12, 35 + k * 12, '#fff0a0'));
      }
      // textos flotantes
      for (const p of this.pops) FONT.draw(c, p.text, (p.x - cam) * 2, p.y * 2 - p.t * 30, p.col, { align: 'center', outline: NAVY, scale: 2 });
      // mandos
      if (!this.box && this.estado === 'play') this.drawPads(c);
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
      this.box && this.box.draw(c);
    }
    nombreObj(n) { return ((this.tx.nombres || {})[n]) || { sarten: 'Paella', almohada: 'Coixí', cepillo: 'Raspall' }[n] || n; }
    drawPads(c) {
      const P = this.pads();
      for (const k in P) {
        const p = P[k], on = this.held[k];
        DRAW.circle(c, p.x, p.y + 3, p.r, '#10104a');
        DRAW.circle(c, p.x, p.y + (on ? 2 : 0), p.r, on ? '#8a7ad0' : '#5a4ab0');
        DRAW.circle(c, p.x - 2, p.y - 2 + (on ? 2 : 0), p.r - 5, on ? '#a898e8' : '#7a6ad0');
        const y = p.y - 7 + (on ? 2 : 0);
        if (k === 'left') FONT.draw(c, '◄', p.x - 1, y, '#ffffff', { align: 'center', scale: 2 });
        if (k === 'right') FONT.draw(c, '►', p.x + 1, y, '#ffffff', { align: 'center', scale: 2 });
        if (k === 'A' || k === 'B') FONT.draw(c, k, p.x, y - 6, '#ffffff', { align: 'center', scale: 2 });
        if (k === 'A') FONT.draw(c, this.K.on ? 'saltar' : 'volar', p.x, p.y + p.r + 6, '#ffffff', { align: 'center', outline: NAVY });
        if (k === 'B') FONT.draw(c, this.K.puff ? 'bufar' : this.K.mouth === 'waddle' ? 'escupir' : 'aspirar', p.x, p.y + p.r + 4, '#ffffff', { align: 'center', outline: NAVY });
      }
    }
  }

  WORLDS.kirby = KirbyWorld;
})();
