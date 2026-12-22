// Guardado, cuadros de texto con estilos de cada juego y botones.
(function () {
  // ---------- Guardado ----------
  const KEY = 'estrellas-perdidas-v1';
  const blank = () => ({ intro: false, hechas: [], actual: 0, t: Date.now() });
  const SAVE = {
    data: blank(),
    load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) this.data = Object.assign(blank(), d); } catch (e) { } return this.data; },
    save() { this.data.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(this.data)); },
    reset() { this.data = blank(); localStorage.removeItem(KEY); },
    completar(i) {
      if (!this.data.hechas.includes(i)) this.data.hechas.push(i);
      const sig = CONFIG.fases.findIndex((_, k) => !this.data.hechas.includes(k));
      this.data.actual = sig === -1 ? CONFIG.fases.length : sig;
      this.save();
    }
  };
  SAVE.load();

  // Sustituciones en textos
  // {saludo}: «Bon dia» hasta las 12, «Bona tarda» hasta las 19 y «Bona nit» después (y de madrugada).
  const saludo = () => { const h = new Date().getHours(); return h >= 6 && h < 12 ? 'Bon dia' : h >= 12 && h < 19 ? 'Bona tarda' : 'Bona nit'; };
  const T = s => String(s).replace(/\{nombre\}/g, CONFIG.nombre).replace(/\{saludo\}/g, saludo);
  // Parte un texto en páginas de `max` líneas como mucho, cortando por frases si se puede
  function paginar(txt, ancho, max) {
    const cabe = s => FONT.wrap(s, ancho).length <= max;
    if (cabe(txt)) return [txt];
    const out = []; let cur = '';
    for (const f of txt.split(/(?<=[.!?…»]) (?=\S)/)) {
      const j = cur ? cur + ' ' + f : f;
      if (cabe(j)) { cur = j; continue; }
      if (cur) out.push(cur);
      if (cabe(f)) { cur = f; continue; }
      const ls = FONT.wrap(f, ancho); while (ls.length > max) out.push(ls.splice(0, max).join(' ')); cur = ls.join(' ');
    }
    if (cur) out.push(cur);
    return out;
  }
  // Normaliza códigos: sin tildes, mayúsculas, sin espacios
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9ÑÇ]/g, '');

  // ---------- Temas de cuadro de texto ----------
  const THEMES = {
    // Animal Crossing: bocadillo crema, etiqueta de nombre inclinada, flecha naranja
    ac: {
      lines: 3, pad: 12, ink: '#725a3a', voice: 'canela', cps: 38,
      box(c, x, y, w, h, b) {
        DRAW.rrect(c, x + 2, y + 3, w, h, 14, 'rgba(70,50,20,0.25)');
        DRAW.rrect(c, x, y, w, h, 14, '#fff8de');
        DRAW.rrect(c, x + 4, y + h - 8, w - 8, 4, 2, '#f6ecc8');
        if (b.name) {
          const nw = FONT.measure(b.name) + 16, nx = x + 10, ny = y - 9;
          // etiqueta "inclinada": paralelogramo pixelado
          DRAW.poly(c, [[nx + 4, ny], [nx + nw + 4, ny - 2], [nx + nw, ny + 14], [nx, ny + 16]], b.tag || '#f2c84b');
          FONT.draw(c, b.name, nx + 8, ny + 1, b.tagInk || '#6a4a12');
        }
      },
      more(c, x, y, t) { FONT.draw(c, '▼', x, y + (Math.floor(t * 4) % 2), '#f08a2a'); }
    },
    // Super Mario Galaxy: azul noche translúcido con borde claro y trozo de estrella giratorio
    galaxy: {
      lines: 3, pad: 10, ink: '#ffffff', voice: 'estela', cps: 30,
      box(c, x, y, w, h, b) {
        c.globalAlpha = 0.82; DRAW.rrect(c, x, y, w, h, 8, '#0c1a5a'); c.globalAlpha = 1;
        // borde fino
        c.fillStyle = '#7fb8ff';
        c.fillRect(x + 8, y, w - 16, 1); c.fillRect(x + 8, y + h - 1, w - 16, 1);
        c.fillRect(x, y + 8, 1, h - 16); c.fillRect(x + w - 1, y + 8, 1, h - 16);
        if (b.name) FONT.draw(c, b.name, x + 10, y - 12, '#ffe36a', { outline: '#0c1a5a' });
      },
      more(c, x, y, t) {
        const f = Math.floor(t * 8) % 4, col = ['#ff7ac8', '#ffb0e0', '#ff7ac8', '#d04898'][f];
        const w = [5, 3, 1, 3][f];
        c.fillStyle = col; c.fillRect(x + 2 - Math.floor(w / 2), y + 2, w, 5); c.fillRect(x, y + 4, 5, 1);
      }
    },
    // Kirby: Nightmare in Dream Land (marco azul marino, crema y rosa)
    kirby: {
      lines: 3, pad: 10, ink: '#20186a', voice: 'kirby', cps: 40,
      box(c, x, y, w, h, b) {
        DRAW.rrect(c, x, y + 2, w, h, 8, '#10104a');
        DRAW.rrect(c, x, y, w, h, 8, '#20186a');
        DRAW.rrect(c, x + 3, y + 3, w - 6, h - 6, 6, '#f8a0d8');
        DRAW.rrect(c, x + 5, y + 5, w - 10, h - 10, 5, '#fff8f0');
        if (b.name) { const nw = FONT.measure(b.name) + 14; DRAW.rrect(c, x + 8, y - 12, nw, 16, 4, '#20186a'); FONT.draw(c, b.name, x + 15, y - 10, '#ffe040'); }
      },
      more(c, x, y, t) { DRAW.poly(c, DRAW.starPts(x + 2, y + 3 + (Math.floor(t * 4) % 2), 4, 1.8, t * 3), '#f070a0'); }
    },
    // Carcasa (observatorio): sobrio
    plain: {
      lines: 3, pad: 10, ink: '#fff4c2', voice: 'beep', cps: 45,
      box(c, x, y, w, h) { DRAW.rrect(c, x, y, w, h, 4, '#3a5fd9'); DRAW.rrect(c, x + 2, y + 2, w - 4, h - 4, 3, '#141a4e'); },
      more(c, x, y, t) { FONT.draw(c, '▼', x, y + (Math.floor(t * 4) % 2), '#ffd23f'); }
    }
  };

  class TextBox {
    // opts: {pages:[...], theme, name, onDone, onPage(i), y, h}
    constructor(opts) {
      this.o = opts; this.th = THEMES[opts.theme || 'plain'];
      this.pages = []; this.layout();
      this.i = 0; this.chars = 0; this.t = 0; this.done = false;
      this.o.onPage && this.o.onPage(0, this.meta[0]);
    }
    layout() {
      const W = ENGINE.VW, th = this.th;
      this.w = W - 16; this.x = 8;
      this.h = th.lines * FONT.LINE + th.pad * 2 - 2;
      this.y = this.o.y ?? ENGINE.VH - this.h - 14;
      const pages = [], meta = [];
      this.o.pages.forEach((p, src) => {
        // Etiqueta de pose opcional al principio: "[sorpresa] Texto..."
        let tag = null; p = T(p).replace(/^\[(\w+)\]\s*/, (_, t) => { tag = t; return ''; });
        const lines = FONT.wrap(p, this.w - th.pad * 2);
        for (let i = 0; i < lines.length; i += th.lines) { pages.push(lines.slice(i, i + th.lines)); meta.push({ src, tag }); }
      });
      this.pages = pages; this.meta = meta;
    }
    get typing() { return this.chars < this.pages[this.i].join('').length; }
    update(dt) {
      this.t += dt;
      if (this.done) return;
      const total = this.pages[this.i].join('').length;
      if (this.chars < total) {
        const before = Math.floor(this.chars);
        this.chars = Math.min(total, this.chars + dt * this.th.cps);
        const after = Math.floor(this.chars);
        if (after > before) {
          const txt = this.pages[this.i].join(''), ch = txt[after - 1];
          if (after % 2 === 0 || this.th.voice === 'canela') AUDIO.voice(ch, this.o.voice || this.th.voice, txt, after - 1);
        }
      }
    }
    tap() {
      if (this.done) return;
      if (this.typing) { this.chars = 1e9; return; }
      if (this.i < this.pages.length - 1) { this.i++; this.chars = 0; AUDIO.sfx('next'); this.o.onPage && this.o.onPage(this.i, this.meta[this.i]); }
      else { this.done = true; AUDIO.sfx('next'); this.o.onDone && this.o.onDone(); }
    }
    draw(c) {
      if (this.done) return;
      const th = this.th;
      th.box(c, this.x, this.y, this.w, this.h, { name: this.o.name, tag: this.o.tag, tagInk: this.o.tagInk });
      let left = Math.floor(this.chars);
      this.pages[this.i].forEach((ln, k) => {
        const s = ln.slice(0, Math.max(0, left)); left -= ln.length;
        FONT.draw(c, s, this.x + th.pad, this.y + th.pad - 2 + k * FONT.LINE, this.o.ink || th.ink);
      });
      if (!this.typing) th.more(c, this.x + this.w / 2 - 2, this.y + this.h - 9, this.t);
    }
  }

  // ---------- Botón ----------
  // style: 'star' (carcasa), 'ghost' (transparente)
  function button(x, y, w, h, label, onTap, style = 'star') { return { x, y, w, h, label, onTap, style, pressed: false }; }
  function drawButton(c, b) {
    if (b.hidden) return;
    const p = b.pressed ? 1 : 0;
    if (b.style === 'star') {
      DRAW.rrect(c, b.x, b.y + 2, b.w, b.h, 6, '#8a4400');
      DRAW.rrect(c, b.x, b.y + p, b.w, b.h, 6, '#ffd23f');
      DRAW.rrect(c, b.x + 2, b.y + 2 + p, b.w - 4, 3, 2, '#fff3a0');
      FONT.draw(c, b.label, b.x + b.w / 2, b.y + b.h / 2 - 7 + p, '#5a2c00', { align: 'center' });
    } else if (b.style === 'blue') {
      DRAW.rrect(c, b.x, b.y + 2, b.w, b.h, 5, '#0a0e30');
      DRAW.rrect(c, b.x, b.y + p, b.w, b.h, 5, b.pressed ? '#5a7ff0' : '#3a5fd9');
      FONT.draw(c, b.label, b.x + b.w / 2, b.y + b.h / 2 - 7 + p, '#fff4c2', { align: 'center' });
    } else if (b.style === 'debug') {
      c.fillStyle = b.pressed ? '#fff' : '#2038a8'; c.fillRect(b.x, b.y, b.w, b.h);
      c.fillStyle = '#fff'; c.fillRect(b.x, b.y, b.w, 1); c.fillRect(b.x, b.y + b.h - 1, b.w, 1); c.fillRect(b.x, b.y, 1, b.h); c.fillRect(b.x + b.w - 1, b.y, 1, b.h);
      FONT.draw(c, b.label, b.x + b.w / 2, b.y + b.h / 2 - 7, b.pressed ? '#2038a8' : '#fff', { align: 'center' });
    }
  }

  // Botón de pista (un Destello con interrogación) — esquina superior derecha
  function hintButton(onTap) {
    const b = button(ENGINE.VW - 30, 6, 24, 24, '', onTap, 'hint');
    b.draw = (c) => {
      const bob = Math.round(Math.sin(ENGINE.t * 3) * 1.5);
      SPR.draw(c, 'luma', b.x + 6, b.y + 3 + bob + (b.pressed ? 1 : 0));
      FONT.draw(c, '?', b.x + 17, b.y - 2 + bob, '#fff', { outline: '#3a5fd9' });
    };
    return b;
  }

  window.SAVE = SAVE; window.T = T; window.norm = norm;
  window.UI = { paginar, TextBox, THEMES, button, drawButton, hintButton };
})();
