// Mundo 6: Castillo de Bowser (combate de Mario & Luigi: Superstar Saga, GBA).
// Por turnos: Mario salta con A, Luigi con B. Si pulsas justo al caer sobre Bowser, rebota otra vez («¡Genial!»).
// Cuando Bowser escupe fuego, pulsa el botón del hermano al que apunta para que lo esquive.
// A prueba de fallos: el botón brilla cuando toca pulsar, y los hermanos nunca bajan de 1 PV.
(function () {
  const E = ENGINE;
  const W = () => E.VW, H = () => E.VH;
  const { FragmentGet } = WORLD_KIT;

  const BOWSER_PV = 30, GOLPE = 5, QUEMADURA = 3;
  // Línea de tiempo del salto (segundos)
  const J = { corre: 0.5, cae: 1.1, rebote: 1.6, vuelta: 0.6, ventana: [0.9, 1.3] };
  // Línea de tiempo del fuego
  const F = { sale: 1.1, llega: 2.1, fin: 3.0, ventana: [1.55, 2.08] };

  function mlBox(c, x, y, w, h) {
    DRAW.rrect(c, x + 3, y + 3, w, h, 8, 'rgba(0,0,0,0.45)');
    DRAW.rrect(c, x, y, w, h, 8, '#282018');
    DRAW.rrect(c, x + 2, y + 2, w - 4, h - 4, 7, '#f8f8f8');
    c.fillStyle = '#e0e0e8'; c.fillRect(x + 6, y + h - 6, w - 12, 2);
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp01 = k => Math.max(0, Math.min(1, k));

  class BowserWorld {
    constructor(i, opt = {}) {
      this.i = i; this.f = CONFIG.fases[i]; this.tx = this.f.textos || {};
      this.t = 0; this.queue = []; this.chars = 0; this.textOn = false; this.st = 'intro';
      this.pv = { bowser: BOWSER_PV, mario: 20, luigi: 20 };
      this.turno = 'mario'; this.at = null; this.fx = []; this.shake = 0; this.flash = 0; this.objetivo = 'luigi';
      this.buttons = [UI.hintButton(() => showHint(this.pista()))];
      this.btnEstudio = UI.button(24, 0, 0, 34, this.tx.botonEstudio || '¡Ya estoy en el estudio!', () => this.empezar(), 'star');
      this.btnEstudio.hidden = true; this.buttons.push(this.btnEstudio);
      this.resize();
      const res = SAVE.data.res || {};
      if (opt.estado === 'combate') this.empezar(true);
      else if (opt.estado === 'salto') { this.empezar(true); this.pulsar('mario'); this.at.t = 1.0; this.at.genial = true; }
      else if (opt.estado === 'fuego') { this.empezar(true); this.turno = 'bowser'; this.at = { quien: 'bowser', obj: 'mario', t: 1.75 }; }
      else if (opt.estado === 'auto' || opt.estado === 'ganando') { this.empezar(true); this.auto = true; if (opt.estado === 'ganando') { this.pv.bowser = GOLPE; } }
      else if (opt.estado === 'puerta') { this.st = 'puerta'; this.btnEstudio.hidden = false; }
      else if (opt.estado === 'victoria' || opt.estado === 'resuelto' || (!opt.estado && res[this.f.id])) {
        this.st = 'fin'; this.pv.bowser = 0;
        this.text(this.tx.resuelto || [{ q: 'Mario', t: '¡Wahoo!' }], () => this.toFragment());
      } else this.text(this.tx.intro || [{ q: 'Bowser', t: '¡GRUAJAJA!' }], () => { this.st = 'puerta'; this.btnEstudio.hidden = false; });
    }
    pista() {
      if (this.st === 'combate') return this.tx.pistaCombate || 'Cuando le toque a Mario, pulsa A; a Luigi, B. Vuelve a pulsar justo cuando caiga sobre Bowser (el botón brilla) para darle dos veces. Si Bowser escupe fuego, pulsa el botón del hermano al que apunta para que salte.';
      return this.f.pista;
    }
    enter() { if (this.started) return; this.started = true; AUDIO.playMusic('bowser'); }
    resize() {
      const w = W(), h = H();
      this.buttons[0].x = w - 30;
      this.bh = Math.max(160, Math.min(250, Math.round(h * 0.42)));
      this.by = 26; this.suelo = this.by + this.bh - 30;
      const padH = Math.min(120, Math.round(h * 0.2));
      this.pads = { mario: { x: 10, y: h - padH - 12, w: w / 2 - 15, h: padH }, luigi: { x: w / 2 + 5, y: h - padH - 12, w: w / 2 - 15, h: padH } };
      Object.assign(this.btnEstudio, { x: 24, y: h - 60, w: w - 48 });
      this.casa = { mario: { x: 64, y: this.suelo }, luigi: { x: 34, y: this.suelo - 22 } };
      this.bx = 206;
    }
    empezar(directo) {
      this.btnEstudio.hidden = true; this.st = 'combate'; this.turno = 'mario'; this.at = null;
      if (!directo) { this.flash = 1; AUDIO.sfx('rugido'); this.text(this.tx.combate || [{ q: 'Bowser', t: '¡A pelear!' }], () => { }); }
    }

    // ---------- textos ----------
    text(pages, next) { this.queue = pages.map(p => typeof p === 'string' ? { t: T(p) } : { q: p.q, t: T(p.t) }); this.after = next; this.chars = 0; this.textOn = true; }
    textTap() {
      const cur = this.queue[0]; if (!cur) return;
      if (this.chars < cur.t.length) { this.chars = 1e9; return; }
      AUDIO.sfx('next'); this.queue.shift(); this.chars = 0;
      if (!this.queue.length) { this.textOn = false; const n = this.after; this.after = null; n && n(); }
    }

    // ---------- entrada ----------
    onTouch(type, id, x, y) {
      if (type !== 'down' || this.textOn || this.st !== 'combate') return;
      for (const k of ['mario', 'luigi']) { const p = this.pads[k]; if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) { this.pulsar(k); this.padT = this.padT || {}; this.padT[k] = 0.15; } }
    }
    onUp() { if (this.textOn) this.textTap(); }
    pulsar(k) {
      const a = this.at;
      if (!a) { if (this.turno === k) { this.at = { quien: k, t: 0, genial: false }; AUDIO.sfx('jump'); } return; }
      if (a.quien === k && !a.pulsado && a.t >= J.ventana[0] && a.t <= J.ventana[1]) { a.pulsado = true; a.genial = true; }
      if (a.quien === 'bowser' && a.obj === k && !a.esquiva && a.t >= F.ventana[0] && a.t <= F.ventana[1]) { a.esquiva = a.t; AUDIO.sfx('jump'); }
    }
    ventanaAbierta(k) {
      const a = this.at; if (this.st !== 'combate' || this.textOn) return false;
      if (!a) return this.turno === k;
      if (a.quien === k) return !a.pulsado && a.t >= J.ventana[0] && a.t <= J.ventana[1];
      if (a.quien === 'bowser') return a.obj === k && !a.esquiva && a.t >= F.ventana[0] && a.t <= F.ventana[1];
      return false;
    }

    // ---------- lógica ----------
    rating(n, x, y) { this.fx.push({ n, x, y, t: 0 }); }
    golpe() {
      this.pv.bowser = Math.max(0, this.pv.bowser - GOLPE); this.bHurt = 0.35; this.shake = 0.2; AUDIO.sfx('hit');
      this.fx.push({ num: GOLPE, x: this.bx + (this.at && this.at.t > J.cae + 0.1 ? 18 : -4), y: this.suelo - 70, t: 0 });
    }
    update(dt) {
      this.t += dt; this.flash = Math.max(0, this.flash - dt * 2); this.shake = Math.max(0, this.shake - dt);
      this.bHurt = Math.max(0, (this.bHurt || 0) - dt);
      for (const k in this.padT || {}) this.padT[k] = Math.max(0, this.padT[k] - dt);
      for (const k of ['mario', 'luigi']) this['h' + k] = Math.max(0, (this['h' + k] || 0) - dt);
      this.fx = this.fx.filter(f => (f.t += dt) < 1.1);
      if (this.textOn) { const cur = (this.queue[0] || {}).t || ''; const b = Math.floor(this.chars); this.chars = Math.min(cur.length, this.chars + dt * 40); if (Math.floor(this.chars) > b && b % 2 === 0) AUDIO.voice(cur[b], 'beep'); return; }
      if (this.auto && !this.textOn) for (const k of ['mario', 'luigi']) if (this.ventanaAbierta(k)) this.pulsar(k);
      if (this.st === 'victoria') { this.vt = (this.vt || 0) + dt; return; }
      if (this.st !== 'combate' || !this.at) return;
      const a = this.at, t0 = a.t; a.t += dt;
      const cruza = x => t0 < x && a.t >= x;
      if (a.quien !== 'bowser') {
        const fin = (a.genial ? J.rebote : J.cae) + J.vuelta;
        if (cruza(J.cae)) { this.golpe(); if (!a.genial) this.rating(0, a.quien); }
        if (a.genial && cruza(J.rebote)) { this.golpe(); this.rating(1, a.quien); AUDIO.sfx('genial'); }
        if (this.pv.bowser <= 0 && a.t >= (a.genial ? J.rebote : J.cae) + 0.3) return this.ganar();
        if (a.t >= fin) { this.at = null; this.turno = a.quien === 'mario' ? 'luigi' : 'bowser'; if (this.turno === 'bowser') this.ataqueBowser(); }
      } else {
        if (cruza(0.05)) AUDIO.sfx('rugido');
        if (cruza(F.sale)) AUDIO.sfx('fuego');
        if (cruza(F.llega)) {
          if (a.esquiva) { this.rating(1, a.obj); AUDIO.sfx('genial'); }
          else { this.pv[a.obj] = Math.max(1, this.pv[a.obj] - QUEMADURA); this['h' + a.obj] = 0.8; AUDIO.sfx('ay'); this.fx.push({ num: QUEMADURA, x: this.casa[a.obj].x, y: this.casa[a.obj].y - 46, t: 0, malo: true }); this.fallosFuego = (this.fallosFuego || 0) + 1; }
        }
        if (a.t >= F.fin) { this.at = null; this.turno = 'mario'; }
      }
    }
    ataqueBowser() { this.objetivo = this.objetivo === 'mario' ? 'luigi' : 'mario'; this.at = { quien: 'bowser', obj: this.objetivo, t: 0 }; }
    ganar() {
      this.at = null; this.st = 'victoria'; this.vt = 0; AUDIO.stopMusic(0.3); AUDIO.sfx('rugido');
      SAVE.data.res = SAVE.data.res || {}; SAVE.data.res[this.f.id] = true; SAVE.save();
      setTimeout(() => { AUDIO.sfx('star'); this.text(this.tx.victoria || [{ q: 'Bowser', t: '¡Me rindo!' }], () => this.toFragment()); }, 1600);
    }
    toFragment() { E.go(new FragmentGet(this.i), { type: 'star', color: '#fff', dur: 0.8 }); }

    // ---------- posiciones ----------
    posHermano(k) {
      const c = this.casa[k], a = this.at, hurt = this['h' + k] > 0;
      let x = c.x, y = c.y, fr = Math.floor(this.t * 2) % 2, flip = false;
      if (this.st === 'victoria' || this.st === 'fin') fr = 9;
      if (hurt) fr = 8;
      if (a && a.quien === k) {
        const objX = this.bx - 30, cabeza = this.suelo - 64;
        const tc = a.t;
        if (tc < J.corre) { x = lerp(c.x, objX, tc / J.corre); fr = 4 + Math.floor(tc * 12) % 4; }
        else if (tc < J.cae) { const k2 = (tc - J.corre) / (J.cae - J.corre); x = lerp(objX, this.bx - 6, k2); y = lerp(c.y, cabeza, k2) - Math.sin(k2 * Math.PI) * 60; fr = 3; }
        else if (a.genial && tc < J.rebote) { const k2 = (tc - J.cae) / (J.rebote - J.cae); x = this.bx - 6; y = cabeza - Math.sin(k2 * Math.PI) * 50; fr = 3; }
        else { const t2 = tc - (a.genial ? J.rebote : J.cae), k2 = clamp01(t2 / J.vuelta); x = lerp(this.bx - 6, c.x, k2); y = lerp(cabeza, c.y, k2) - Math.sin(k2 * Math.PI) * 40; fr = k2 >= 1 ? 0 : 3; }
      }
      if (a && a.quien === 'bowser' && a.obj === k && a.esquiva) { const k2 = clamp01((a.t - a.esquiva) / 0.55); y -= Math.sin(k2 * Math.PI) * 44; if (k2 < 1) fr = 3; }
      return { x, y, fr, flip };
    }

    // ---------- dibujo ----------
    draw(c) {
      const w = W(), h = H(), by = this.by, bh = this.bh;
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      const sx = this.shake > 0 ? (Math.floor(this.t * 40) % 2) * 2 - 1 : 0;
      c.save(); c.beginPath(); c.rect(0, by, w, bh); c.clip(); c.translate(sx, 0);
      this.drawFondo(c, by, bh);
      // sombras
      c.fillStyle = 'rgba(40,0,20,0.35)';
      for (const k of ['luigi', 'mario']) { const p = this.casa[k]; c.fillRect(p.x - 8, p.y - 2, 16, 4); }
      if (this.st !== 'fin') c.fillRect(this.bx - 24, this.suelo - 3, 48, 6);
      // Bowser
      const B = E.img.bwBowser, a = this.at;
      if (B) {
        let fr = Math.floor(this.t * 6) % 7, dy = 0;
        if (a && a.quien === 'bowser') fr = a.t < 1.0 ? 8 + Math.floor(a.t * 8) % 8 : a.t < 1.8 ? 16 + Math.floor((a.t - 1) * 10) % 8 : Math.floor(this.t * 6) % 7;
        if (this.bHurt > 0) fr = 7;
        if (this.st === 'victoria') { fr = 7; dy = Math.min(10, this.vt * 8); }
        if (this.st !== 'fin') c.drawImage(B, fr * 64, 0, 64, 72, this.bx - 32 + (this.bHurt > 0 ? sx * 2 : 0), this.suelo - 70 + dy, 64, 72);
      }
      // Hermanos (Luigi detrás)
      for (const k of ['luigi', 'mario']) {
        const S = E.img[k === 'mario' ? 'bwMario' : 'bwLuigi']; if (!S) continue;
        const p = this.posHermano(k), cw = 30, ch = k === 'mario' ? 40 : 42;
        c.drawImage(S, p.fr * cw, 0, cw, ch, Math.round(p.x - cw / 2), Math.round(p.y - ch), cw, ch);
        if (this.ventanaAbierta(k) && a && Math.floor(this.t * 8) % 2) FONT.draw(c, '!', Math.round(p.x), Math.round(p.y - ch - 12), '#ffe36a', { align: 'center', scale: 2, outline: '#282018' });
      }
      // bola de fuego
      if (a && a.quien === 'bowser' && a.t >= F.sale) {
        const FU = E.img.bwFuego, o = this.casa[a.obj], k = (a.t - F.sale) / (F.llega - F.sale);
        const x0 = this.bx - 30, y0 = this.suelo - 44, x = lerp(x0, o.x, k), y = lerp(y0, o.y - 18, Math.min(1, k));
        if (FU && (k <= 1 || a.esquiva)) { const ff = Math.floor(this.t * 12) % 3; c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(-1, 1); c.drawImage(FU, ff * 24, 0, 24, 30, -12, -15, 24, 30); c.restore(); }
      }
      // valoraciones y números
      const V = E.img.bwValoracion;
      for (const f of this.fx) {
        if (f.num) { FONT.draw(c, String(f.num), Math.round(f.x), Math.round(f.y - f.t * 20), f.malo ? '#ff6a4a' : '#ffffff', { align: 'center', scale: 2, outline: '#282018' }); continue; }
        if (!V) continue;
        const p = this.posHermano(f.x), s = f.t < 0.12 ? f.t / 0.12 * 1.3 : f.t < 0.2 ? 1.3 - (f.t - 0.12) / 0.08 * 0.3 : 1;
        c.drawImage(V, f.n * 64, 0, 64, 32, Math.round(p.x - 32 * s + 10), Math.round(this.casa[f.x].y - 92 - 16 * s), Math.round(64 * s), Math.round(32 * s));
      }
      // fragmento de estrella que cae al ganar
      if (this.st === 'victoria' && this.vt > 0.6) {
        const k = clamp01((this.vt - 0.6) / 0.8), y = lerp(this.suelo - 80, this.suelo - 110, Math.sin(k * Math.PI / 2));
        const sx3 = this.bx - 80;
        c.globalAlpha = 0.35; c.fillStyle = '#fff0a0'; for (let r = 24, yy = -r; yy <= r; yy += 2) { const hw = Math.floor(Math.sqrt(r * r - yy * yy)); c.fillRect(sx3 - hw, Math.round(y) + yy, hw * 2, 2); } c.globalAlpha = 1;
        SPR.drawStar(c, sx3, Math.round(y), 16, { part: this.i % 2 ? 'right' : 'left', eyes: false });
        for (let n = 0; n < 4; n++) { const ang = this.t * 2 + n * Math.PI / 2; DRAW.sparkle(c, Math.round(sx3 + Math.cos(ang) * 26), Math.round(y + Math.sin(ang) * 26), (Math.floor(this.t * 6) + n) % 3 ? 1 : 2, '#fff4a0'); }
      }
      if (this.flash > 0) { c.globalAlpha = this.flash; c.fillStyle = '#fff'; c.fillRect(0, by, w, bh); c.globalAlpha = 1; }
      c.restore();
      // barra de vida de Bowser
      if (this.st !== 'intro' && this.st !== 'puerta') this.drawPVBowser(c, w - 112, by + 6);
      // marco y cabecera
      c.fillStyle = '#000'; c.fillRect(0, 0, w, by);
      FONT.draw(c, this.tx.lugarJuego || 'Castillo de Bowser', 10, 9, '#ffb060', { shadow: '#401000' });
      // panel de los hermanos
      const py = by + bh + 6;
      this.drawPVHermano(c, 8, py, 'MARIO', this.pv.mario, '#e83030');
      this.drawPVHermano(c, w / 2 + 2, py, 'LUIGI', this.pv.luigi, '#30b040');
      // texto o instrucciones
      const ty = py + 34;
      if (this.textOn) this.drawText(c, ty);
      else if (this.st === 'combate') this.drawAyuda(c, ty);
      else if (this.st === 'puerta') {
        const ls = FONT.wrap(T(this.tx.puerta || 'Bowser te espera en el ESTUDIO. Ve allí y, cuando estés dentro, pulsa el botón.'), (w - 32) / 2);
        mlBox(c, 6, ty, w - 12, 20 + ls.length * 22); ls.forEach((l, k) => FONT.draw(c, l, 16, ty + 10 + k * 22, '#282018', { scale: 2 }));
      }
      if (this.st === 'combate' && !this.textOn) this.drawPads(c);
      for (const b of this.buttons) if (!b.hidden) b.draw ? b.draw(c) : UI.drawButton(c, b);
    }
    drawFondo(c, by, bh) {
      const F = E.img.bwFondo, w = W(); if (!F) return;
      const x0 = Math.round((w - 240) / 2), y0 = by + bh - 160;
      // pared de llamas repetida por arriba (de la parte sin trono)
      for (let y = y0 - 32; y > by - 32; y -= 32) for (let x = 0; x < w; x += 64) c.drawImage(F, 16, 0, 64, 32, x, y, 64, 32);
      c.drawImage(F, x0, y0);
      // laterales en espejo
      const side = x0;
      if (side > 0) {
        for (const [sx2, dx, flip] of [[0, 0, true], [240 - side, w - side, true]]) {
          c.save(); c.translate(dx + side, 0); c.scale(-1, 1);
          c.drawImage(F, sx2, 0, side, 160, 0, y0, side, 160);
          c.restore();
        }
      }
    }
    drawPVBowser(c, x, y) {
      DRAW.rrect(c, x, y, 104, 22, 4, '#282018'); DRAW.rrect(c, x + 1, y + 1, 102, 20, 3, '#f8f0d0');
      FONT.draw(c, 'BOWSER', x + 6, y + 3, '#a04000');
      c.fillStyle = '#282018'; c.fillRect(x + 6, y + 13, 92, 5);
      const k = this.pv.bowser / BOWSER_PV; c.fillStyle = k > 0.5 ? '#40c040' : k > 0.2 ? '#f0c020' : '#e04020'; c.fillRect(x + 7, y + 14, Math.round(90 * k), 3);
    }
    drawPVHermano(c, x, y, nom, pv, col) {
      const w = W() / 2 - 10;
      DRAW.rrect(c, x, y, w, 26, 5, '#282018'); DRAW.rrect(c, x + 1, y + 1, w - 2, 24, 4, col);
      FONT.draw(c, nom, x + 8, y + 5, '#ffffff', { outline: '#282018' });
      FONT.draw(c, `PV ${pv}`, x + w - 8, y + 5, '#ffffff', { align: 'right', scale: 2, outline: '#282018' });
    }
    drawAyuda(c, ty) {
      const w = W(), a = this.at;
      let msg;
      if (!a) msg = this.turno === 'mario' ? (this.tx.turnoMario || '¡Turno de Mario! Pulsa A para saltar sobre Bowser.') : (this.tx.turnoLuigi || '¡Turno de Luigi! Pulsa B para saltar sobre Bowser.');
      else if (a.quien === 'bowser') msg = a.obj === 'mario' ? (this.tx.fuegoMario || '¡Bowser escupe fuego a Mario! Pulsa A cuando llegue para saltarlo.') : (this.tx.fuegoLuigi || '¡Bowser escupe fuego a Luigi! Pulsa B cuando llegue para saltarlo.');
      else msg = this.tx.otraVez || '¡Vuelve a pulsar justo al caer sobre Bowser!';
      const ls = FONT.wrap(msg, (w - 32) / 2).slice(0, 3);
      mlBox(c, 6, ty, w - 12, 20 + ls.length * 22);
      ls.forEach((l, k) => FONT.draw(c, l, 16, ty + 10 + k * 22, '#282018', { scale: 2 }));
    }
    drawPads(c) {
      for (const [k, n, L] of [['mario', 0, 'A'], ['luigi', 1, 'B']]) {
        const p = this.pads[k], on = this.ventanaAbierta(k), down = (this.padT || {})[k] > 0;
        const s = Math.floor(Math.min(p.w, p.h) / 28) || 1, sz = 28 * s, cx = Math.round(p.x + p.w / 2), cy = Math.round(p.y + p.h / 2) + (down ? 2 : 0);
        if (on) { const r = sz / 2 + 4 + (Math.floor(this.t * 6) % 2) * 3; c.fillStyle = '#ffe36a'; for (let y = -r; y <= r; y += 2) { const hw = Math.floor(Math.sqrt(r * r - y * y)); c.fillRect(cx - hw, cy + y, hw * 2, 2); } }
        c.globalAlpha = on || this.st !== 'combate' ? 1 : 0.55;
        // botón redondo de GBA: borde oscuro, cara de color y brillo
        const R = Math.min(52, Math.floor(Math.min(p.w, p.h) / 2) - 4), col = k === 'mario' ? ['#801010', '#e83030', '#ff9090'] : ['#105010', '#30b040', '#a0f0a0'];
        const disc = (r, ox, oy, colr) => { c.fillStyle = colr; for (let y = -r; y <= r; y += 2) { const hw = Math.floor(Math.sqrt(r * r - y * y) / 2) * 2; c.fillRect(cx + ox - hw, cy + oy + y, hw * 2, 2); } };
        disc(R + 2, 0, 4, '#282018'); disc(R, 0, 3, col[0]); disc(R + 2, 0, 0, '#282018'); disc(R, 0, -1, col[1]);
        c.fillStyle = col[2]; c.fillRect(cx - Math.round(R * 0.55), cy - Math.round(R * 0.6), Math.round(R * 0.3), 4); c.fillRect(cx - Math.round(R * 0.65), cy - Math.round(R * 0.45), 4, Math.round(R * 0.3));
        FONT.draw(c, L, cx + 1, cy - 17, '#ffffff', { align: 'center', scale: 4, outline: '#282018' });
        c.globalAlpha = 1;
        if (on && this.at) FONT.draw(c, '¡YA!', cx, p.y - 4, '#ffe36a', { align: 'center', scale: 2, outline: '#282018' });
      }
    }
    drawText(c, ty) {
      const w = W(), cur = this.queue[0] || { t: '' }, lines = FONT.wrap(cur.t, (w - 40) / 2).slice(0, 6), bh = 34 + lines.length * 22;
      const y = ty + 10;
      mlBox(c, 6, y, w - 12, bh);
      if (cur.q) {
        const col = { Bowser: '#ffb060', Mario: '#ff8080', Luigi: '#90f090' }[cur.q] || '#ffffff', nw = FONT.measure(cur.q) + 16;
        DRAW.rrect(c, 14, y - 10, nw, 16, 4, '#282018'); FONT.draw(c, cur.q, 22, y - 7, col);
      }
      let left = Math.floor(this.chars);
      lines.forEach((l, k) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; FONT.draw(c, s, 18, y + 12 + k * 22, '#282018', { scale: 2 }); });
      if (this.chars >= cur.t.length) FONT.draw(c, '▼', w - 30, y + bh - 20 + (Math.floor(E.t * 4) % 2), '#e04020', { scale: 2 });
    }
  }

  WORLDS.bowser = BowserWorld;
})();
