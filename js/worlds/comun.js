// Piezas comunes a todos los mundos: teclado para el código de la tarjeta y pantalla de "¡Fragmento conseguido!".
// Cada mundo le pasa su propio aspecto (colores y fondo) para que parezca de su juego.
(function () {
  const E = ENGINE;
  const W = () => E.VW, H = () => E.VH;
  window.WORLDS = window.WORLDS || {};

  // ---------------------------------------------------------------
  //  Teclado del código
  //  skin: { bg(c,w,h), panel, panelEdge, ink, key, keyEdge, keyInk, keyDown, ok, okInk, slot, slotInk }
  // ---------------------------------------------------------------
  class CodeEntry {
    constructor({ fase, skin, titulo, onOk, onBack, pista }) {
      this.f = fase; this.skin = skin; this.titulo = titulo || 'Escriu el codi de la targeta';
      this.onOk = onOk; this.onBack = onBack; this.pista = pista;
      this.txt = ''; this.msg = ''; this.fails = 0; this.shake = 0; this.okT = -1;
      this.build();
    }
    resize() { this.build(); }
    onBack() { this.onBack && this.onBack(); }
    build() {
      const w = W(), h = H(), S = this.skin, B = [];
      const cols = 7, gap = 4, kw = Math.floor((w - 16 - gap * (cols - 1)) / cols), kh = 30;
      const keys = 'ABCÇDEFGHIJKLMNOPQRSTUVWXYZ'.split('').concat(['<']);
      const y0 = h - 16 - 34 - 8 - (kh + gap) * 4;
      keys.forEach((k, i) => {
        const x = 8 + (i % cols) * (kw + gap), y = y0 + Math.floor(i / cols) * (kh + gap);
        const b = UI.button(x, y, kw, kh, k, () => this.press(k), 'key');
        b.draw = c => this.drawKey(c, b, k === '<');
        B.push(b);
      });
      const ok = UI.button(8, h - 16 - 34, w - 16, 34, 'Comprova!', () => this.check(), 'key');
      ok.draw = c => this.drawKey(c, ok, false, true);
      B.push(ok);
      if (this.onBack) { const bk = UI.button(6, 6, 60, 22, '< Torna', () => this.onBack(), 'key'); bk.draw = c => FONT.draw(c, bk.label, bk.x + 4, bk.y + 4, S.title || S.ink, { outline: S.titleOutline }); B.push(bk); }
      B.push(UI.hintButton(() => showHint(this.pista || this.f.pista)));
      this.buttons = B; this.keysTop = y0;
    }
    drawKey(c, b, del, big) {
      const S = this.skin, p = b.pressed ? 1 : 0;
      DRAW.rrect(c, b.x, b.y + 2, b.w, b.h, 4, S.keyEdge);
      DRAW.rrect(c, b.x, b.y + p, b.w, b.h, 4, big ? S.ok : (b.pressed ? S.keyDown : S.key));
      FONT.draw(c, b.label, b.x + b.w / 2, b.y + b.h / 2 - 7 + p, big ? S.okInk : S.keyInk, { align: 'center', scale: big ? 1 : 2 });
    }
    press(k) {
      if (this.okT >= 0) return;
      this.msg = '';
      if (k === '<') this.txt = this.txt.slice(0, -1);
      else if (this.txt.length < norm(this.f.codigo).length) this.txt += k;
    }
    check() {
      if (this.okT >= 0) return;
      if (!this.txt) { this.msg = 'Primer escriu les lletres de la targeta.'; return; }
      if (norm(this.txt) === norm(this.f.codigo)) { this.okT = 0; AUDIO.sfx('ok'); return; }
      this.fails++; this.shake = 0.4; AUDIO.sfx('error');
      const n = norm(this.f.codigo).length;
      this.msg = this.fails >= 3 ? `Pista: el codi té ${n} lletres i comença per ${norm(this.f.codigo)[0]}.` : 'No és aquest! Revisa la targeta i torna-ho a provar.';
      this.txt = '';
    }
    update(dt) {
      this.shake = Math.max(0, this.shake - dt);
      if (this.okT >= 0) { this.okT += dt; if (this.okT > 1.1) { const f = this.onOk; this.okT = -9; f && f(); } }
    }
    draw(c) {
      const w = W(), h = H(), S = this.skin;
      S.bg(c, w, h);
      FONT.draw(c, this.titulo, w / 2, 40, S.title || S.ink, { align: 'center', outline: S.titleOutline });
      // casillas
      const n = norm(this.f.codigo).length, sw = 26, gap = 4;
      const tw = n * sw + (n - 1) * gap, sx = Math.round((w - tw) / 2) + (this.shake ? Math.round(Math.sin(this.shake * 60) * 3) : 0), sy = 70;
      DRAW.rrect(c, sx - 10, sy - 10, tw + 20, 52, 6, S.panelEdge); DRAW.rrect(c, sx - 8, sy - 8, tw + 16, 48, 5, S.panel);
      for (let i = 0; i < n; i++) {
        const x = sx + i * (sw + gap), ch = this.txt[i] || '';
        DRAW.rrect(c, x, sy, sw, 32, 3, this.okT >= 0 ? S.ok : S.slot);
        if (ch) FONT.draw(c, ch, x + sw / 2, sy + 4, this.okT >= 0 ? S.okInk : S.slotInk, { align: 'center', scale: 2 });
        else if (i === this.txt.length && Math.floor(E.t * 2) % 2) { c.fillStyle = S.slotInk; c.fillRect(x + 6, sy + 25, sw - 12, 2); }
      }
      if (this.okT >= 0) FONT.draw(c, 'Correcte!', w / 2, sy + 52, S.title || S.ink, { align: 'center', scale: 2, outline: S.titleOutline });
      else if (!this.msg) FONT.wrap(`La targeta és ${this.f.lugar}.`, w - 40).forEach((l, k) => FONT.draw(c, l, w / 2, sy + 52 + k * 12, S.msg || S.ink, { align: 'center', outline: S.titleOutline }));
      else if (this.msg) FONT.wrap(this.msg, w - 40).forEach((l, k) => FONT.draw(c, l, w / 2, sy + 52 + k * 12, S.msg || S.ink, { align: 'center', outline: S.titleOutline }));
      S.deco && S.deco(c, w, h, this.keysTop);
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
    }
  }

  // ---------------------------------------------------------------
  //  ¡Fragmento conseguido! (vuelve al observatorio)
  // ---------------------------------------------------------------
  class FragmentGet {
    constructor(i) { this.i = i; this.t = 0; this.artScale = 3; this.done = false; }
    enter() { SAVE.completar(this.i); AUDIO.stopMusic(0.2); setTimeout(() => AUDIO.jingle('fragmento', 'star'), 300); }
    update(dt) { this.t += dt; }
    onUp() { if (this.t > 1.6 && !this.done) { this.done = true; E.go(new SCENES.Hub(), { type: 'star', color: '#000', dur: 0.8 }); } }
    drawArt(c) {
      const w = E.AW, h = E.AH; SCENES.drawSpace(c);
      const k = Math.min(1, this.t / 1.2), e = 1 - Math.pow(1 - k, 3);
      const cy = Math.round(h * 0.38), R = Math.round(4 + e * 18);
      DRAW.blob(c, w / 2, cy, R * 2.2, '#fff0a0', 0.25 * e);
      SPR.drawStar(c, w / 2 + Math.round(Math.sin(this.t * 2) * 1), cy + Math.round((1 - e) * -60), R, { part: this.i % 2 ? 'right' : 'left', eyes: false });
      if (k >= 1) for (let a = 0; a < 6; a++) { const ang = this.t * 1.5 + a * Math.PI / 3, rr = R + 8 + Math.sin(this.t * 4 + a) * 2; DRAW.sparkle(c, w / 2 + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, (Math.floor(this.t * 6) + a) % 3 ? 1 : 2, '#fff4a0'); }
    }
    draw(c) {
      const w = W(), h = H(), n = SAVE.data.hechas.length;
      if (this.t > 0.9) {
        FONT.draw(c, 'Fragment', w / 2, h * 0.6, '#ffe36a', { align: 'center', scale: 2, outline: '#4a2000' });
        FONT.draw(c, 'aconseguit!', w / 2, h * 0.6 + 24, '#ffe36a', { align: 'center', scale: 2, outline: '#4a2000' });
        FONT.draw(c, `En portes ${n} de 6`, w / 2, h * 0.6 + 56, '#9fd4ff', { align: 'center', outline: '#070a30' });
      }
      if (this.t > 1.6 && Math.floor(E.t * 1.6) % 2 === 0) FONT.draw(c, 'Toca per tornar a l\'observatori', w / 2, h - 30, '#fff4c2', { align: 'center', outline: '#070a30' });
    }
  }

  window.WORLD_KIT = { CodeEntry, FragmentGet };
})();
