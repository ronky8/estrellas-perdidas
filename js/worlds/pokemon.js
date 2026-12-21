// Mundo 2: Ruta 1 (estilo Pokémon Rubí/Zafiro, GBA). Combate contra un Pokémon salvaje misterioso:
// hay que adivinar quién es (LUCHAR → ¿QUIÉN ES?), lanzarle una Poké Ball desde la MOCHILA y leer el Pokédex.
// El campo de batalla va a 1 píxel GBA = 1 píxel virtual (como en la consola), estirado en vertical para el móvil.
(function () {
  const E = ENGINE;
  const W = () => E.VW, H = () => E.VH;
  const { CodeEntry, FragmentGet } = WORLD_KIT;

  // Colores de Rubí/Zafiro
  const C = { ink: '#404048', shadow: '#d0d0c8', boxFill: '#f8f8f8', boxEdge: '#506070', txtFill: '#285868', txtEdge: '#d86040', white: '#ffffff', hpG: '#58d080', hpY: '#f8c030', hpR: '#f05838' };

  function txtBox(c, x, y, w, h) {
    DRAW.rrect(c, x, y, w, h, 6, '#282830');
    DRAW.rrect(c, x + 1, y + 1, w - 2, h - 2, 5, C.txtEdge);
    DRAW.rrect(c, x + 4, y + 4, w - 8, h - 8, 3, '#f8f8f8');
    DRAW.rrect(c, x + 5, y + 5, w - 10, h - 10, 3, C.txtFill);
  }
  function menuBox(c, x, y, w, h) {
    DRAW.rrect(c, x, y, w, h, 6, '#282830');
    DRAW.rrect(c, x + 1, y + 1, w - 2, h - 2, 5, '#9890a8');
    DRAW.rrect(c, x + 3, y + 3, w - 6, h - 6, 4, C.boxFill);
  }
  const say = (c, t, x, y, col = C.white, sh = '#204048', sc = 1) => FONT.draw(c, t, x, y, col, { shadow: sh, scale: sc });

  // Cuadro de vida (estilo R/Z): nombre, nivel y barra
  function hpBox(c, x, y, name, lvl, frac, sub) {
    DRAW.rrect(c, x, y, 112, 34, 4, '#283030');
    DRAW.rrect(c, x + 1, y + 1, 110, 32, 3, '#f8f8e0');
    DRAW.rrect(c, x + 2, y + 2, 108, 3, 2, '#ffffff');
    FONT.draw(c, name, x + 8, y + 3, C.ink, { shadow: C.shadow });
    FONT.draw(c, lvl, x + 104, y + 3, C.ink, { shadow: C.shadow, align: 'right' });
    if (sub) { FONT.draw(c, sub, x + 8, y + 17, C.ink, { shadow: C.shadow }); return; }
    DRAW.rrect(c, x + 24, y + 19, 82, 8, 3, '#404850');
    FONT.draw(c, 'PS', x + 9, y + 17, '#f8b830', { shadow: '#904010' });
    c.fillStyle = '#506068'; c.fillRect(x + 32, y + 21, 72, 4);
    c.fillStyle = frac > 0.5 ? C.hpG : frac > 0.2 ? C.hpY : C.hpR; c.fillRect(x + 32, y + 21, Math.round(72 * frac), 4);
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.5; c.fillRect(x + 32, y + 21, Math.round(72 * frac), 1); c.globalAlpha = 1;
  }

  const SKIN = {
    bg(c, w, h) {
      DRAW.dither(c, 0, 0, w, h, ['#88b8f0', '#98c8f8', '#a8d0f8']);
      c.fillStyle = '#b8d8f8'; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 1);
    },
    deco(c, w, h, top) {
      const m = E.img.pkMeowth; if (!m) return;
      const mid = Math.round((150 + top) / 2), bob = Math.floor(E.t * 2) % 2;
      c.save(); c.imageSmoothingEnabled = false;
      DRAW.rrect(c, w / 2 - 44, mid + 36, 88, 12, 6, '#70a0d8');
      c.drawImage(m, Math.round(w / 2 - m.width), mid + 44 - m.height * 2 + bob, m.width * 2, m.height * 2); c.restore();
    },
    panel: '#f8f8f8', panelEdge: '#283048', ink: '#ffffff', title: '#ffffff', titleOutline: '#283048', msg: '#fff8a0',
    key: '#f8f8f8', keyDown: '#f8d0a0', keyEdge: '#506070', keyInk: '#404048', ok: '#e05840', okInk: '#ffffff', slot: '#e8e8f0', slotInk: '#404048'
  };

  class PokemonWorld {
    constructor(i, opt = {}) {
      this.i = i; this.f = CONFIG.fases[i]; this.tx = this.f.textos || {};
      this.t = 0; this.known = false; this.caught = false;
      this.st = 'intro'; this.stT = 0; this.queue = []; this.menu = null;
      this.reveal = 0; this.shakeN = 0; this.flash = 0; this.mayF = 0;
      this.ball = null; this.enemyVis = 1; this.slide = 0;
      const res = SAVE.data.res || {};
      if (opt.estado === 'menu') { this.slide = 1; this.st = 'menu'; this.t = 3; }
      if (opt.estado === 'conocido') { this.slide = 1; this.st = 'menu'; this.t = 3; this.known = true; this.reveal = 1; }
      if (opt.estado === 'lanzar') { this.slide = 1; this.t = 3; this.known = true; this.reveal = 1; this.st = 'lanzar'; this.stT = 0; }
      if (opt.estado === 'quien') { this.slide = 1; this.st = 'quien'; this.t = 3; }
      if (opt.estado === 'dex' || (!opt.estado && res[this.f.id])) { this.st = 'dex'; this.known = this.caught = true; this.reveal = 1; this.dexStart(); }
      this.buttons = [];
      this.build();
    }
    pista() {
      if (!this.known) return this.tx.pistaQuien || 'Toca LUCHAR y elige quién crees que es.';
      if (!this.caught) return this.tx.pistaBall || 'Abre la MOCHILA y lanza la POKé BALL.';
      return this.f.pista;
    }
    enter() { if (this.started) return; this.started = true; AUDIO.playMusic('pokemon'); if (this.st === 'intro') setTimeout(() => AUDIO.sfx('battle'), 50); }
    resize() { this.build(); }

    // ---------- interfaz: textos y menús ----------
    fieldBottom() { return H() - 250; }
    build() {
      const w = W(), h = H(), fb = this.fieldBottom(), B = [UI.hintButton(() => showHint(this.pista()))];
      const my = fb + 82, mh = h - my - 10;
      if (this.st === 'menu') {
        const opts = [['LUCHAR', () => this.luchar()], ['MOCHILA', () => this.mochila()], ['POKéMON', () => this.text(this.tx.pokemon || ['Tus POKéMON están en casa durmiendo la siesta con las gatitas.'], 'menu')], ['HUIR', () => this.text(this.tx.huir || ['¡No puedes huir! Hay un fragmento de estrella en juego.'], 'menu')]];
        opts.forEach(([l, fn], k) => B.push(this.opt(12 + (k % 2) * ((w - 24) / 2), my + 8 + Math.floor(k / 2) * (mh / 2 - 4), (w - 24) / 2, mh / 2 - 8, l, fn)));
      } else if (this.st === 'quien') {
        const names = this.f.opciones || ['PIKACHU', 'MEOWTH', 'EEVEE', 'JIGGLYPUFF'];
        names.forEach((n, k) => B.push(this.opt(12 + (k % 2) * ((w - 24) / 2), my + 8 + Math.floor(k / 2) * (mh / 2 - 22), (w - 24) / 2, mh / 2 - 26, n, () => this.guess(n))));
        B.push(this.opt(12, h - 46, w - 24, 32, 'VOLVER', () => { this.st = 'menu'; this.build(); }));
      } else if (this.st === 'bolsa') {
        B.push(this.opt(12, my + 8, w - 24, 50, 'POKé BALL   x1', () => this.throwBall()));
        B.push(this.opt(12, my + 66, w - 24, 50, 'CHUCHE DE ATÚN   x3', () => this.text(this.tx.chuche || ['¡Ñam! El POKéMON salvaje se ha comido la chuche... y ahora te mira con ojitos.'], 'menu')));
        B.push(this.opt(12, h - 46, w - 24, 32, 'VOLVER', () => { this.st = 'menu'; this.build(); }));
      }
      this.buttons = B;
    }
    opt(x, y, w, h, label, fn) {
      const b = UI.button(Math.round(x), Math.round(y), Math.round(w), Math.round(h), label, fn, 'pk');
      b.draw = c => {
        if (b.pressed) DRAW.rrect(c, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 4, '#f8e0b0');
        const sel = b.pressed || (Math.floor(E.t * 2) % 2 && b === this.buttons[1]);
        if (b.pressed) FONT.draw(c, '►', b.x + 2, b.y + b.h / 2 - 7, C.ink); const sc2 = FONT.measure(b.label) * 2 <= b.w - 14 ? 2 : 1; FONT.draw(c, b.label, b.x + 12, b.y + b.h / 2 - (sc2 === 2 ? 7 : 4), C.ink, { shadow: C.shadow, scale: sc2 });
      };
      return b;
    }
    // Cola de textos: muestra páginas y luego pasa al estado 'next' (o llama a una función)
    text(pages, next) {
      this.queue = pages.map(T).slice(); this.after = next; this.st = 'texto'; this.chars = 0; this.build();
    }
    textTap() {
      const cur = this.queue[0]; if (!cur) return;
      if (this.chars < cur.length) { this.chars = 1e9; return; }
      AUDIO.sfx('next'); this.queue.shift(); this.chars = 0;
      if (!this.queue.length) { const n = this.after; this.after = null; if (typeof n === 'function') n(); else { this.st = n || 'menu'; this.build(); } }
    }
    luchar() {
      if (!this.known) { this.st = 'quien'; this.build(); return; }
      this.text(this.tx.luchar || ['¡No, hombre, no! ¡A un gatito no se le pega! Mejor usa una POKé BALL de la MOCHILA.'], 'menu');
    }
    mochila() { this.st = 'bolsa'; this.build(); }
    guess(n) {
      const ok = norm(n) === norm(this.f.correcta || 'MEOWTH');
      if (!ok) { AUDIO.sfx('error'); this.text((this.tx.fallo || ['¡No es {x}! El POKéMON salvaje te mira con cara de «¿en serio?».']).map(s => s.replace('{x}', n)), 'menu'); return; }
      this.st = 'revelar'; this.stT = 0; this.build(); AUDIO.sfx('cry');
    }
    throwBall() {
      if (!this.known) { this.text(this.tx.antes || ['¡Espera! Primero averigua quién es. Toca LUCHAR y luego elige su nombre.'], 'menu'); return; }
      this.st = 'lanzar'; this.stT = 0; this.build(); AUDIO.sfx('whoosh');
    }
    dexStart() { this.st = 'dex'; this.dexT = 0; this.build(); }
    toCode() {
      E.go(new CodeEntry({
        fase: this.f, skin: SKIN, titulo: this.tx.tituloCodigo || 'Escribe el código de la tarjeta',
        onOk: () => E.go(new FragmentGet(this.i), { type: 'star', color: '#fff', dur: 0.8 }),
        onBack: () => E.go(new SCENES.Hub(), { type: 'iris', dur: 0.5 })
      }), { type: 'blinds', color: '#283048', dur: 0.6 });
    }

    onUp() {
      if (this.st === 'texto') return this.textTap();
      if (this.st === 'intro' && this.t > 2.2) { this.text([this.tx.aparece || '¡Un POKéMON salvaje apareció!'].concat(this.tx.pistas || []), 'menu'); }
      if (this.st === 'dex' && this.dexT > 0.8) { this.dexPage = (this.dexPage || 0) + 1; AUDIO.sfx('next'); if (this.dexPage >= (this.tx.pokedex || ['']).length) this.toCode(); }
    }

    update(dt) {
      this.t += dt; this.stT += dt;
      if (this.st === 'texto') { const cur = this.queue[0] || ''; const b = Math.floor(this.chars); this.chars = Math.min(cur.length, this.chars + dt * 40); if (Math.floor(this.chars) > b && b % 2 === 0) AUDIO.voice(cur[b], 'beep'); }
      if (this.st === 'intro') { this.slide = Math.max(0, Math.min(1, (this.t - 1.3) / 0.8)); }
      if (this.st === 'revelar') { this.reveal = Math.min(1, this.stT / 1.2); if (this.stT > 1.6) { this.known = true; this.text(this.tx.acierto || ['¡Es MEOWTH!'], 'menu'); } }
      if (this.st === 'lanzar') {
        const t = this.stT;
        this.mayF = t < 0.15 ? 1 : t < 0.3 ? 2 : t < 0.6 ? 3 : 0;
        if (t > 0.3 && t < 1.0) { const k = (t - 0.3) / 0.7; this.ball = { k, open: 0 }; }
        if (t > 1.0 && !this.absorbed) { this.absorbed = true; this.flash = 0.4; AUDIO.sfx('absorb'); }
        if (t > 1.0) this.enemyVis = Math.max(0, 1 - (t - 1.0) / 0.4);
        if (t > 1.0 && t < 1.4) this.ball = { k: 1, open: 1 };
        if (t > 1.4) this.ball = { k: 1, open: 0, drop: Math.min(1, (t - 1.4) / 0.35) };
        for (let s = 0; s < 3; s++) { const ts = 2.0 + s * 0.8; if (t > ts && this.shakeN === s) { this.shakeN++; AUDIO.sfx('shake'); } }
        if (t > 4.6 && !this.caught) {
          this.caught = true; AUDIO.sfx('caught');
          SAVE.data.res = SAVE.data.res || {}; SAVE.data.res[this.f.id] = true; SAVE.save();
          this.text(this.tx.atrapado || ['¡Ya está! ¡MEOWTH atrapado!'], () => this.dexStart());
        }
      }
      if (this.st === 'dex') this.dexT = (this.dexT || 0) + dt;
      this.flash = Math.max(0, this.flash - dt);
    }

    // ---------- dibujo ----------
    drawField(c) {
      const w = W(), bg = E.img.pkFondo, fb = this.fieldBottom(), x0 = Math.round((w - 240) / 2), top = 96;
      if (!bg) return;
      // franja de arriba (cielo y plataforma del rival), relleno estirado y franja de abajo (plataforma propia)
      const cut = 76, low = 111 - 84;
      const fill = (sy, sh, dy, dh) => { c.drawImage(bg, 0, sy, 1, sh, 0, dy, x0, dh); c.drawImage(bg, 0, sy, 240, sh, x0, dy, 240, dh); c.drawImage(bg, 239, sy, 1, sh, x0 + 240, dy, w - x0 - 240, dh); };
      fill(0, 1, 0, top); fill(0, cut, top, cut);
      const gap = fb - low - (top + cut); for (let y = 0; y < gap; y += 6) fill(86, Math.min(6, gap - y), top + cut + y, Math.min(6, gap - y));
      fill(84, low, fb - low, low);
      // cartel de lugar (como al entrar en una ruta de Hoenn)
      DRAW.rrect(c, 8, 34, 96, 26, 3, '#584028'); DRAW.rrect(c, 10, 36, 92, 22, 2, '#c89858'); c.fillStyle = '#a87838'; c.fillRect(12, 46, 88, 1);
      FONT.draw(c, (this.f.mundo || 'RUTA 1').toUpperCase(), 56, 41, '#ffffff', { align: 'center', shadow: '#584028' });
      this.enemyAt = [x0 + 178, top + 56]; this.mayAt = [x0 + 56, fb];
    }
    draw(c) {
      const w = W(), h = H(), fb = this.fieldBottom();
      if (this.st === 'dex') return this.drawDex(c);
      this.drawField(c);
      // transición de entrada: destellos y barras
      const it = this.t;
      const sl = this.slide, ease = 1 - Math.pow(1 - sl, 2);
      // rival
      const m = E.img.pkMeowth;
      if (m && this.enemyAt && this.enemyVis > 0) {
        const [ex, ey] = this.enemyAt, x = Math.round(ex - m.width / 2 - (1 - ease) * 220), y = ey - m.height + 4;
        if (this.enemyVis < 1) { const s = this.enemyVis; c.save(); c.globalAlpha = 0.4 + s * 0.6; c.drawImage(m, Math.round(ex - m.width * s / 2), Math.round(ey - m.height * s), Math.max(1, Math.round(m.width * s)), Math.max(1, Math.round(m.height * s))); c.restore(); }
        else if (this.reveal >= 1) c.drawImage(m, x, y);
        else this.silhouette(c, m, x, y, this.reveal);
      }
      // Judit (May de espaldas)
      const may = E.img.pkMay;
      if (may && this.mayAt) { const [mx, my] = this.mayAt; c.drawImage(may, this.mayF * 64, 0, 64, 48, Math.round(mx - 32 + (1 - ease) * 240), my - 48, 64, 48); }
      // Poké Ball en vuelo / temblando
      if (this.ball && this.enemyAt) this.drawBall(c);
      // cuadros de vida
      if (sl >= 1 && this.enemyVis > 0) hpBox(c, 8, 104, this.known ? 'MEOWTH' : '???', 'Nv5', 1);
      if (sl >= 1) hpBox(c, w - 120, fb - 50, CONFIG.nombre.toUpperCase(), '♥', 1, 'POKé BALL x' + (this.ball ? 0 : 1));
      if (this.flash > 0) { c.globalAlpha = this.flash / 0.4; c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, fb); c.globalAlpha = 1; }
      // zona de texto y menús
      c.fillStyle = '#383840'; c.fillRect(0, fb, w, h - fb);
      const big = !['menu', 'quien', 'bolsa'].includes(this.st), bh = big ? h - fb - 8 : 72, ts = big ? 2 : 1, lh = big ? 26 : 13;
      txtBox(c, 4, fb + 4, w - 8, bh);
      const name = CONFIG.nombre.toUpperCase();
      let line = '';
      if (this.st === 'texto') line = (this.queue[0] || '').slice(0, Math.floor(this.chars));
      else if (this.st === 'menu') line = (this.tx.pregunta || '¿Qué debería hacer {n}?').replace('{n}', name);
      else if (this.st === 'quien') line = this.tx.preguntaQuien || '¿Quién es ese POKéMON?';
      else if (this.st === 'bolsa') line = '¿Qué quieres usar?';
      else if (this.st === 'lanzar') line = (this.tx.lanza || '¡{n} lanzó una POKé BALL!').replace('{n}', name);
      else if (this.st === 'intro' && it > 2.2) line = '';
      // el texto se parte con el ancho final para que no salte de línea mientras se escribe
      const full = this.st === 'texto' ? (this.queue[0] || '') : line;
      let left = line.length;
      FONT.wrap(full, (w - 36) / ts).slice(0, 8).forEach((l, k) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; say(c, s, 16, fb + 16 + k * lh, C.white, '#204048', ts); });
      if (this.st === 'texto' && this.chars >= full.length) FONT.draw(c, '▼', w - 30, fb + bh - 26 + (Math.floor(E.t * 4) % 2), '#f86040', { scale: 2 });
      if (this.st === 'intro' && it > 2.2 && Math.floor(E.t * 2) % 2) say(c, 'Toca para continuar', 16, fb + 16, C.white, '#204048', 2);
      if (['menu', 'quien', 'bolsa'].includes(this.st)) menuBox(c, 6, fb + 82, w - 12, h - fb - 88);
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
      // entrada de combate (destellos + barras horizontales que se cierran y se abren)
      if (it < 1.3) {
        if (it < 0.5) { if (Math.floor(it * 10) % 2) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); } }
        else { const k = it < 0.9 ? (it - 0.5) / 0.4 : 1 - (it - 0.9) / 0.4; c.fillStyle = '#000'; for (let y = 0; y < h; y += 16) { const bw = Math.round(w * k); if ((y / 16) % 2) c.fillRect(0, y, bw, 16); else c.fillRect(w - bw, y, bw, 16); } }
      }
    }
    silhouette(c, m, x, y, k) {
      if (!this._sil) { const cv = document.createElement('canvas'); cv.width = m.width; cv.height = m.height; const g = cv.getContext('2d'); g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#202030'; g.fillRect(0, 0, m.width, m.height); this._sil = cv; }
      c.drawImage(this._sil, x, y);
      if (k > 0) { c.save(); c.globalAlpha = k; c.drawImage(m, x, y); c.restore(); if (k < 1) for (let a = 0; a < 5; a++) DRAW.sparkle(c, x + m.width / 2 + Math.cos(a + k * 6) * 30 * k, y + m.height / 2 + Math.sin(a + k * 6) * 24 * k, 2, '#fff8a0'); }
    }
    drawBall(c) {
      const im = E.img.pkBall; if (!im) return;
      const [ex, ey] = this.enemyAt, [mx, my] = this.mayAt, b = this.ball;
      let x, y, f = b.open ? 2 : 0;
      if (b.k < 1) { x = mx + (ex - mx) * b.k; y = my - 40 + (ey - 30 - (my - 40)) * b.k - Math.sin(b.k * Math.PI) * 60; }
      else { x = ex; y = ey - 30 + (b.drop || 0) * 22; }
      let rot = 0;
      if (b.k >= 1 && !b.open && this.st === 'lanzar') { const t = this.stT; for (let s = 0; s < 3; s++) { const ts = 2.0 + s * 0.8; if (t > ts && t < ts + 0.35) rot = Math.sin((t - ts) / 0.35 * Math.PI * 2) * 0.5; } }
      c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(rot); c.drawImage(im, f * 16, 0, 16, 16, -8, -8, 16, 16); c.restore();
      if (this.caught) for (let a = 0; a < 3; a++) DRAW.sparkle(c, x - 10 + a * 10, y - 14 - (Math.floor(E.t * 4) + a) % 3 * 2, 2, '#fff8a0');
    }
    drawDex(c) {
      const w = W(), h = H(), m = E.img.pkMeowth;
      // Pokédex de Rubí/Zafiro: marco rojo, pantalla clara
      c.fillStyle = '#c03028'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#a02020'; for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
      DRAW.rrect(c, 10, 34, w - 20, h - 50, 8, '#282828'); DRAW.rrect(c, 13, 37, w - 26, h - 56, 6, '#f8f0d8');
      FONT.draw(c, 'POKéDEX', w / 2, 10, '#ffffff', { align: 'center', scale: 2, shadow: '#602018' });
      DRAW.rrect(c, 24, 50, w - 48, 150, 6, '#d8e8d0'); DRAW.rrect(c, 26, 52, w - 52, 146, 5, '#f0f8e8');
      c.fillStyle = '#e0f0d8'; for (let y = 56; y < 196; y += 6) c.fillRect(28, y, w - 56, 1);
      if (m) { c.save(); c.imageSmoothingEnabled = false; const bob = Math.floor(E.t * 2) % 2; c.drawImage(m, Math.round(w / 2 - m.width * 1.5), 190 - m.height * 3 - bob, m.width * 3, m.height * 3); c.restore(); }
      const info = this.tx.dexInfo || ['Nº 052', 'MEOWTH', 'POKéMON Gato', 'ALT. 0,4 m', 'PESO 4,2 kg'];
      FONT.draw(c, info[0] + '  ' + info[1], w / 2, 210, '#404048', { shadow: '#d0c8b0', scale: 2, align: 'center' });
      FONT.draw(c, info[2], w / 2, 238, '#c03028', { align: 'center' });
      FONT.draw(c, info.slice(3).join('    '), w / 2, 254, '#404048', { shadow: '#d0c8b0', align: 'center' });
      const pages = this.tx.pokedex || [''];
      const p = Math.min(this.dexPage || 0, pages.length - 1);
      const lines = FONT.wrap(T(pages[p]), (w - 60) / 2);
      DRAW.rrect(c, 22, 276, w - 44, lines.length * 24 + 20, 4, '#e8e0c0');
      lines.forEach((l, k) => FONT.draw(c, l, 32, 286 + k * 24, '#404048', { shadow: '#d0c8b0', scale: 2 }));
      if (this.dexT > 0.8 && Math.floor(E.t * 2) % 2) FONT.draw(c, (p < pages.length - 1 ? 'Toca para seguir leyendo ▼' : 'Toca para escribir el código ▼'), w / 2, h - 34, '#c03028', { align: 'center' });
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
    }
  }

  WORLDS.pokemon = PokemonWorld;
})();
