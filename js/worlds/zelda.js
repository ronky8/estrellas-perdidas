// Mundo 3: Hyrule (estilo The Minish Cap, GBA, con la ocarina de Ocarina of Time).
// Judit lleva a Link por su casa (toca el suelo para andar). En la alfombra hay un cofre sellado con magia:
// solo se abre tocando la Nana de Zelda con la ocarina (◄ ▲ ► ◄ ▲ ►). Dentro, Navi le da la pista del felpudo.
(function () {
  const E = ENGINE;
  const W = () => E.VW, H = () => E.VH;
  const { CodeEntry, FragmentGet } = WORLD_KIT;

  // Botones de la ocarina (como en N64: A azul y los cuatro C amarillos) y su nota
  const NOTAS = {
    A: { sym: 'A', col: '#3c78f0', edge: '#1c3c98', y: 4, sfx: 'oc0' },
    D: { sym: '▼', col: '#f8c818', edge: '#a07000', y: 3, sfx: 'oc1' },
    R: { sym: '►', col: '#f8c818', edge: '#a07000', y: 2, sfx: 'oc2' },
    L: { sym: '◄', col: '#f8c818', edge: '#a07000', y: 1, sfx: 'oc3' },
    U: { sym: '▲', col: '#f8c818', edge: '#a07000', y: 0, sfx: 'oc4' }
  };

  // Símbolo del botón: flecha (C) o letra A
  function sym(c, k, x, y, s, col) {
    c.fillStyle = col;
    if (k === 'A') { FONT.draw(c, 'A', x + 1, y - Math.round(s * 0.8), col, { align: 'center', scale: s > 5 ? 2 : 1 }); return; }
    const p = { U: [[0, -1], [1, 0.7], [-1, 0.7]], D: [[0, 1], [1, -0.7], [-1, -0.7]], L: [[-1, 0], [0.7, -1], [0.7, 1]], R: [[1, 0], [-0.7, -1], [-0.7, 1]] }[k];
    c.beginPath(); p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](Math.round(x + a * s), Math.round(y + b * s))); c.closePath(); c.fill();
  }
  // Cuadro de texto de Minish Cap: negro con borde blanco redondeado
  function mcBox(c, x, y, w, h) {
    DRAW.rrect(c, x, y, w, h, 6, '#f8f8f8');
    DRAW.rrect(c, x + 2, y + 2, w - 4, h - 4, 5, '#101010');
  }
  function heart(c, x, y, full = true) {
    const m = ['.XX.XX.', 'XooXooX', 'XoooooX', 'XoooooX', '.XoooX.', '..XoX..', '...X...'];
    m.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; c.fillStyle = ch === 'X' ? '#401010' : full ? (j < 2 && i % 3 === 1 ? '#f89090' : '#e82828') : '#603030'; c.fillRect(x + i, y + j, 1, 1); }));
  }
  // Navi: bolita de luz con alas que aletean
  function navi(c, x, y, t) {
    x = Math.round(x); y = Math.round(y);
    c.globalAlpha = 0.35; c.fillStyle = '#a0d8ff'; c.fillRect(x - 4, y - 3, 9, 7); c.fillRect(x - 3, y - 4, 7, 9); c.globalAlpha = 1;
    const f = Math.floor(t * 12) % 2;
    c.fillStyle = '#e8f8ff'; if (f) { c.fillRect(x - 6, y - 4, 3, 2); c.fillRect(x + 4, y - 4, 3, 2); } else { c.fillRect(x - 6, y - 1, 3, 2); c.fillRect(x + 4, y - 1, 3, 2); }
    c.fillStyle = '#ffffff'; c.fillRect(x - 1, y - 2, 3, 5); c.fillRect(x - 2, y - 1, 5, 3);
  }

  const SKIN = {
    bg(c, w, h) {
      c.fillStyle = '#183018'; c.fillRect(0, 0, w, h);
      // hierba de Hyrule en baldosas de 16 px
      for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {
        c.fillStyle = ((x + y) / 16) % 2 ? '#78c838' : '#70c030'; c.fillRect(x, y, 16, 16);
        c.fillStyle = '#58a020'; c.fillRect(x + 3, y + 5, 1, 2); c.fillRect(x + 4, y + 4, 1, 2); c.fillRect(x + 11, y + 11, 1, 2); c.fillRect(x + 12, y + 10, 1, 2);
      }
    },
    deco(c, w, h, top) {
      const L = E.img.zLink; if (!L) return;
      const mid = Math.round((150 + top) / 2);
      c.save(); c.imageSmoothingEnabled = false;
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(w / 2 - 20, mid + 44, 40, 6);
      c.drawImage(L, 32 * 24, 0, 24, 26, Math.round(w / 2 - 36), mid + 44 - 78, 72, 78);
      SPR.drawStar(c, w / 2, mid - 50 + Math.round(Math.sin(E.t * 3) * 2), 10, { part: 'left', eyes: false });
      c.restore();
      navi(c, w / 2 + 50 + Math.sin(E.t * 2) * 6, mid - 30 + Math.cos(E.t * 3) * 4, E.t);
    },
    panel: '#101010', panelEdge: '#f8f8f8', ink: '#ffffff', title: '#ffffff', titleOutline: '#183018', msg: '#f8f8a0',
    key: '#f8f0d0', keyDown: '#d8c890', keyEdge: '#604020', keyInk: '#302010', ok: '#3c9030', okInk: '#ffffff', slot: '#e8e0c0', slotInk: '#302010'
  };

  class ZeldaWorld {
    constructor(i, opt = {}) {
      this.i = i; this.f = CONFIG.fases[i]; this.tx = this.f.textos || {};
      this.cancion = (this.f.cancion || ['L', 'U', 'R', 'L', 'U', 'R']);
      this.t = 0; this.st = 'intro'; this.queue = []; this.chars = 0; this.after = null;
      this.notas = []; this.fallos = 0; this.cofreF = 0; this.stT = 0; this.flash = 0;
      this.layout();
      this.L = { x: 120, y: this.RH - 40, dir: 'arriba', flip: false, anim: 0, moving: false, tx: null, ty: null, goChest: false };
      const res = SAVE.data.res || {};
      if (opt.estado === 'jugar') this.st = 'play';
      if (opt.estado === 'ocarina2') { opt.estado = 'ocarina'; this.fallos = 2; this.notas = ['L', 'U']; }
      if (opt.estado === 'ocarina') { this.L.x = this.chest.x; this.L.y = this.chest.y + 22; this.st = 'ocarina'; }
      if (opt.estado === 'abierto' || opt.estado === 'resuelto' || (!opt.estado && res[this.f.id])) {
        this.L.x = this.chest.x; this.L.y = this.chest.y + 34; this.cofreF = 2; this.st = 'objeto'; this.stT = 9;
        if (opt.estado !== 'abierto') this.text(this.tx.resuelto || ['Hey, listen! La targeta és sota l\'estora.'], () => this.toCode());
      } else if (this.st === 'intro') this.text(this.tx.intro || ['Hey, listen!'], 'play');
      this.build();
    }
    pista() {
      if (this.st === 'ocarina') return this.tx.pistaOcarina || 'És la Cançó de bressol de Zelda: ◄ ▲ ► ◄ ▲ ►';
      if (this.cofreF === 2) return this.f.pista;
      return this.tx.pistaJuego || 'Toca el terra perquè en Link camini. Toca el cofre de la catifa.';
    }
    enter() { if (this.started) return; this.started = true; AUDIO.playMusic('zelda'); }
    resize() { this.layout(); this.build(); }

    // La habitación mide 240 px de ancho; se alarga por el medio para llenar la pantalla en vertical
    layout() {
      const h = H();
      this.top = 34; this.x0 = Math.round((W() - 240) / 2);
      this.bands = Math.max(0, Math.floor((Math.min(h - this.top - 262, 300) - 160) / 16));
      this.RH = 160 + this.bands * 16;
      this.chest = { x: 140, y: 74 };
      this.panelY = this.top + this.RH + 6;
    }
    build() {
      const B = [UI.hintButton(() => showHint(this.pista()))];
      // con un texto delante no hay botones: si no, taparían los toques para pasar página
      if (this.st === 'ocarina' && !this.textOn) {
        const w = W(), h = H(), ks = ['A', 'D', 'R', 'L', 'U'], bw = 46, gap = Math.floor((w - 16 - bw * 5) / 4);
        ks.forEach((k, n) => {
          const b = UI.button(8 + n * (bw + gap), h - 64, bw, 52, k, () => this.nota(k), 'oc');
          b.draw = c => {
            const N = NOTAS[k], cx = b.x + bw / 2, cy = b.y + 26 + (b.pressed ? 2 : 0);
            c.fillStyle = '#000'; c.globalAlpha = 0.35; DRAW.rrect(c, b.x + 3, b.y + 6, bw - 6, 46, 20, '#000'); c.globalAlpha = 1;
            DRAW.rrect(c, b.x + 2, cy - 22, bw - 4, 44, 20, N.edge);
            DRAW.rrect(c, b.x + 4, cy - 21, bw - 8, 40, 18, N.col);
            c.fillStyle = '#ffffff'; c.globalAlpha = 0.4; c.fillRect(b.x + 12, cy - 17, bw - 24, 3); c.globalAlpha = 1;
            sym(c, k, cx + 1, cy + 1, 9, N.edge); sym(c, k, cx, cy, 9, '#ffffff');
          };
          B.push(b);
        });
        const back = UI.button(8, this.panelY + 6, 70, 18, '< Desa', () => { this.st = 'play'; this.notas = []; this.build(); }, 'oc');
        back.draw = c => FONT.draw(c, back.label, back.x + 2, back.y + 4, back.pressed ? '#f8f8a0' : '#ffffff', { shadow: '#000' });
        B.push(back);
      }
      this.buttons = B;
    }

    // ---------- textos ----------
    text(pages, next) { this.queue = pages.map(T).flatMap(p => UI.paginar(p, (W() - 36) / 2, 6)); this.after = next; this.chars = 0; this.textOn = true; this.build(); }
    textTap() {
      const cur = this.queue[0]; if (!cur) return;
      if (this.chars < cur.length) { this.chars = 1e9; return; }
      AUDIO.sfx('next'); this.queue.shift(); this.chars = 0;
      if (!this.queue.length) { this.textOn = false; const n = this.after; this.after = null; if (typeof n === 'function') n(); else if (n) { this.st = n; this.build(); } }
    }

    // ---------- ocarina ----------
    nota(k) {
      if (this.textOn || this.st !== 'ocarina' || this.bloq) return;
      AUDIO.sfx(NOTAS[k].sfx); this.notas.push(k); this.lastNote = { k, t: this.t };
      const n = this.notas.length;
      if (this.cancion[n - 1] !== k) {
        this.bloq = true;
        setTimeout(() => {
          AUDIO.sfx('error'); this.fallos++; this.notas = []; this.bloq = false;
          const m = this.tx.falloOcarina || ['Mmm... aquesta melodia no li fa ni pessigolles al cofre. Torna-ho a provar!'];
          this.text(this.fallos >= 2 ? m.concat(this.tx.ayudaOcarina || ['Hey, listen! Et deixo la partitura al pentagrama. Només l\'has de seguir.']) : m, 'ocarina');
        }, 450);
        return;
      }
      if (n === this.cancion.length) {
        this.bloq = true;
        // Suena la Cançó de bressol de Zelda de verdad (si no hay archivo, el jingle sintetizado) y luego vuelve la música
        setTimeout(() => { this.flash = 0.6; AUDIO.jingle('zelda-nana', 'secreto', () => { if (ENGINE.stack.includes(this)) AUDIO.playMusic('zelda'); }); }, 600);
        setTimeout(() => {
          this.bloq = false; this.notas = [];
          this.text(this.tx.cancionOk || ['Has tocat la Cançó de bressol de Zelda!'], () => { this.st = 'abrir'; this.stT = 0; this.build(); AUDIO.sfx('cofre'); });
        }, 1900);
      }
    }

    // Los ojos de la Kira brillan en el pasillo oscuro de la derecha
    gata() { return this.st === 'play' && !this.textOn ? { id: 'zelda', qui: 'kira', x: this.x0 + 206, y: this.top + 76, w: 22, h: 24 } : null; }

    onUp(x, y) {
      if (this.textOn) return this.textTap();
      if (this.st !== 'play') return;
      const rx = x - this.x0, ry = y - this.top, ch = this.chest;
      if (ry < 0 || ry > this.RH) return;
      const L = this.L;
      if (Math.abs(rx - ch.x) < 20 && ry > ch.y - 30 && ry < ch.y + 6) { L.tx = ch.x; L.ty = ch.y + 22; L.goChest = true; }
      else { L.tx = Math.max(40, Math.min(200, rx)); L.ty = Math.max(44, Math.min(this.RH - 36, ry)); L.goChest = false; }
      this.marca = { x: L.tx, y: L.ty, t: this.t };
    }
    atChest() {
      const L = this.L; L.dir = 'arriba'; L.flip = false;
      this.text(this.tx.cofre || ['El cofre està segellat amb màgia.'], () => { this.st = 'ocarina'; this.notas = []; this.build(); });
    }

    update(dt) {
      this.t += dt; this.stT += dt; this.flash = Math.max(0, this.flash - dt);
      if (this.textOn) { const cur = this.queue[0] || ''; const b = Math.floor(this.chars); this.chars = Math.min(cur.length, this.chars + dt * 40); if (Math.floor(this.chars) > b && b % 2 === 0) AUDIO.voice(cur[b], 'beep'); }
      const L = this.L;
      L.moving = false;
      if (this.st === 'play' && !this.textOn && L.tx !== null) {
        const dx = L.tx - L.x, dy = L.ty - L.y, d = Math.hypot(dx, dy), sp = 60 * dt;
        if (d <= sp) { L.x = L.tx; L.y = L.ty; L.tx = null; if (L.goChest) { L.goChest = false; this.atChest(); } }
        else {
          let nx = L.x + dx / d * sp, ny = L.y + dy / d * sp;
          // el cofre es sólido: Link lo rodea por abajo
          const ch = this.chest; if (!L.goChest && Math.abs(nx - ch.x) < 22 && ny > ch.y - 14 && ny < ch.y + 12) { if (Math.abs(ny - L.y) > 0) ny = L.y; else nx = L.x; }
          L.x = nx; L.y = ny; L.moving = true;
          if (Math.abs(dx) > Math.abs(dy)) { L.dir = 'lado'; L.flip = dx > 0; } else L.dir = dy > 0 ? 'abajo' : 'arriba';
        }
      }
      if (L.moving) L.anim += dt * 14;
      if (this.st === 'abrir') {
        this.cofreF = this.stT < 0.25 ? 1 : 2;
        if (this.stT > 0.7 && !this.got) {
          this.got = true; AUDIO.sfx('objeto');
          SAVE.data.res = SAVE.data.res || {}; SAVE.data.res[this.f.id] = true; SAVE.save();
          this.st = 'objeto'; this.stT = 0; this.L.y = this.chest.y + 34;
          setTimeout(() => this.text(this.tx.bien || ['Has aconseguit una pista!'], () => this.toCode()), 1300);
        }
      }
    }
    toCode() {
      E.go(new CodeEntry({
        fase: this.f, skin: SKIN, titulo: this.tx.tituloCodigo || 'Escriu el codi de la targeta',
        onOk: () => E.go(new FragmentGet(this.i), { type: 'star', color: '#fff', dur: 0.8 }),
        onBack: () => E.go(new SCENES.Hub(), { type: 'iris', dur: 0.5 })
      }), { type: 'iris', dur: 0.6 });
    }

    // ---------- dibujo ----------
    drawRoom(c) {
      const im = E.img.zCasa; if (!im) return;
      const x0 = this.x0, y0 = this.top;
      c.drawImage(im, 0, 0, 240, 112, x0, y0, 240, 112);
      for (let n = 0; n < this.bands; n++) {
        const y = y0 + 112 + n * 16;
        c.drawImage(im, 0, 96, 192, 16, x0, y, 192, 16);
        c.save(); c.scale(-1, 1); c.drawImage(im, 0, 96, 48, 16, -(x0 + 240), y, 48, 16); c.restore();
      }
      c.drawImage(im, 0, 112, 240, 48, x0, y0 + 112 + this.bands * 16, 240, 48);
    }
    drawKira(c, x, y) {
      if (GATAS.trobada('zelda')) return GATAS.icona(c, 'kira', x - 8, y + 2, false, 2);
      if (this.t % 4.5 < 0.25) return; // parpadea
      c.fillStyle = '#f83828'; c.fillRect(x - 3, y - 10, 2, 2); c.fillRect(x + 2, y - 10, 2, 2);
      c.fillStyle = '#f8d030'; c.fillRect(x - 1, y - 14, 2, 1);
    }
    linkFrame() {
      const L = this.L;
      if (this.st === 'objeto') return [31, false];
      const base = L.dir === 'abajo' ? 0 : L.dir === 'lado' ? 10 : 20;
      return [base + (L.moving ? Math.floor(L.anim) % 10 : 0), L.flip];
    }
    draw(c) {
      const w = W(), h = H(), x0 = this.x0, y0 = this.top, L = this.L;
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      this.drawRoom(c);
      this.drawKira(c, x0 + 218, y0 + 96);
      // marca de destino
      if (this.marca && this.t - this.marca.t < 0.4 && this.st === 'play') { const k = (this.t - this.marca.t) / 0.4; c.globalAlpha = 1 - k; c.strokeStyle = '#ffffff'; c.strokeRect(Math.round(x0 + this.marca.x - 4 - k * 4), Math.round(y0 + this.marca.y - 2 - k * 2), Math.round(8 + k * 8), Math.round(4 + k * 4)); c.globalAlpha = 1; }
      // cofre y Link ordenados por profundidad
      const ch = this.chest, cim = E.img.zCofre, lim = E.img.zLink;
      const drawChest = () => { if (cim) c.drawImage(cim, this.cofreF * 32, 0, 32, 48, x0 + ch.x - 16, y0 + ch.y - 48 + 6, 32, 48); };
      const drawLink = () => {
        if (!lim) return; const [f, flip] = this.linkFrame();
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(Math.round(x0 + L.x - 6), Math.round(y0 + L.y - 2), 12, 3);
        c.save(); const lx = Math.round(x0 + L.x), ly = Math.round(y0 + L.y);
        if (flip) { c.translate(lx, 0); c.scale(-1, 1); c.drawImage(lim, f * 24, 0, 24, 26, -12, ly - 26, 24, 26); } else c.drawImage(lim, f * 24, 0, 24, 26, lx - 12, ly - 26, 24, 26);
        c.restore();
      };
      if (L.y < ch.y + 6) { drawLink(); drawChest(); } else { drawChest(); drawLink(); }
      // objeto en alto: fragmento de estrella sobre la cabeza
      if (this.st === 'objeto') {
        const sx = x0 + L.x, sy = y0 + L.y - 34 - Math.min(1, this.stT * 3) * 6;
        SPR.drawStar(c, sx, sy, 8, { part: this.i % 2 ? 'right' : 'left', eyes: false });
        for (let a = 0; a < 6; a++) { const r = 12 + (this.t * 20 + a * 7) % 10; c.fillStyle = '#fff8c0'; c.fillRect(Math.round(sx + Math.cos(a + this.t) * r), Math.round(sy + Math.sin(a + this.t) * r), 1, 1); }
      }
      // Navi revolotea junto a Link
      const nx = this.st === 'objeto' ? L.x + 16 : L.x + 14 + Math.sin(this.t * 2) * 5, ny = L.y - 30 + Math.cos(this.t * 3) * 4;
      navi(c, x0 + nx, y0 + ny, this.t);
      if (this.flash > 0) { c.globalAlpha = Math.min(1, this.flash * 2); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
      // marcador superior: corazones y nombre del sitio
      c.fillStyle = '#000'; c.fillRect(0, 0, w, y0);
      for (let k = 0; k < 3; k++) heart(c, 10 + k * 9, 12);
      FONT.draw(c, this.tx.lugarJuego || 'Casa d\'en Link', w / 2, 11, '#ffffff', { align: 'center', shadow: '#306030' });
      // panel inferior
      const py = this.panelY;
      c.fillStyle = '#000'; c.fillRect(0, py - 6, w, h - py + 6);
      if (this.st === 'ocarina') this.drawOcarina(c, py);
      else if (!this.textOn && this.st === 'play') {
        mcBox(c, 6, py + 4, w - 12, 46);
        FONT.wrap(this.tx.ayuda || 'Toca el terra per moure en Link. Toca el cofre per examinar-lo.', w - 32).forEach((l, k) => FONT.draw(c, l, 16, py + 13 + k * 13, '#ffffff'));
      }
      if (this.textOn) {
        const nl = Math.min(6, FONT.wrap(this.queue[0] || '', (w - 36) / 2).length), bh = 44 + nl * 22, by = this.st === 'ocarina' ? h - bh - 8 : py + 4;
        mcBox(c, 6, by, w - 12, bh);
        FONT.draw(c, 'Navi', 18, by + 8, '#48f818', { shadow: '#004000' });
        const full = this.queue[0] || ''; let left = Math.floor(this.chars);
        FONT.wrap(full, (w - 36) / 2).slice(0, 6).forEach((l, k) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; FONT.draw(c, s, 18, by + 26 + k * 22, '#ffffff', { scale: 2 }); });
        if (this.chars >= full.length) FONT.draw(c, '▼', w - 30, by + bh - 20 + (Math.floor(E.t * 4) % 2), '#f85030', { scale: 2 });
      }
      for (const b of this.buttons) { if (this.textOn && b.label && NOTAS[b.label]) continue; b.draw ? b.draw(c) : UI.drawButton(c, b); }
    }
    // Pentagrama de Ocarina of Time: cinco líneas rojas y las notas con forma de botón
    drawOcarina(c, py) {
      const w = W(), h = H(), sx = 16, sw = w - 32, gap = 15, sy = py + Math.max(40, Math.round((h - 64 - py - gap * 4 - 20) / 2));
      FONT.draw(c, this.tx.tituloOcarina || 'Toca l\'ocarina', w / 2, py + 10, '#f8f8a0', { align: 'center', shadow: '#504000' });
      c.globalAlpha = 0.85; DRAW.rrect(c, sx - 6, sy - 10, sw + 12, gap * 4 + 22, 4, '#000820'); c.globalAlpha = 1;
      c.fillStyle = '#c02828'; for (let k = 0; k < 5; k++) c.fillRect(sx, sy + k * gap, sw, 1);
      const step = sw / (this.cancion.length + 0.5);
      const drawNote = (k, i, alpha) => {
        const N = NOTAS[k], x = Math.round(sx + 14 + i * step), y = sy + N.y * gap;
        c.globalAlpha = alpha;
        c.fillStyle = N.edge; c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill();
        c.fillStyle = N.col; c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fill();
        sym(c, k, x, y, 4, '#ffffff');
        c.globalAlpha = 1;
      };
      if (this.fallos >= 2) this.cancion.forEach((k, i) => { if (i >= this.notas.length) drawNote(k, i, 0.3); });
      this.notas.forEach((k, i) => drawNote(k, i, 1));
      // texto de ayuda bajo el pentagrama
      const msg = this.notas.length === this.cancion.length ? '♪ ♪ ♪' : (this.tx.ocarinaAyuda || 'La cançó de bressol de la princesa...');
      FONT.draw(c, msg, w / 2, sy + gap * 4 + 20, '#c8c8e8', { align: 'center' });
      // nota que suena: destello sobre el botón
      if (this.lastNote && this.t - this.lastNote.t < 0.3) {
        const b = this.buttons.find(b => b.label === this.lastNote.k);
        if (b) { c.globalAlpha = 1 - (this.t - this.lastNote.t) / 0.3; FONT.draw(c, '♪', b.x + b.w / 2, b.y - 16 - (this.t - this.lastNote.t) * 30, '#ffffff', { align: 'center', scale: 2 }); c.globalAlpha = 1; }
      }
    }
  }

  WORLDS.zelda = ZeldaWorld;
})();
