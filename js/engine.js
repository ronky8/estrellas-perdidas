// Motor: lienzo virtual pixel-perfect (escala entera), bucle, entrada táctil, escenas y transiciones.
(function () {
  const canvas = document.getElementById('pantalla');
  const ctx = canvas.getContext('2d');
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d');
  // Capa de arte a píxel doble: decorados y personajes se dibujan aquí (mitad de resolución) y se amplían x2
  const art = document.createElement('canvas');
  const actx = art.getContext('2d');

  const E = {
    VW: 256, VH: 480, s: 1, t: 0, dt: 0,
    stack: [], trans: null, ctx: bctx,
    ptr: { down: false, x: 0, y: 0, sx: 0, sy: 0, held: 0 },
    secretHold: 0
  };

  // ---------- Tamaño: ancho virtual ~256 px, escala entera en píxeles físicos ----------
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const dw = Math.round(window.innerWidth * dpr), dh = Math.round(window.innerHeight * dpr);
    const s = Math.max(1, Math.floor(dw / 256));
    let vw = Math.min(Math.floor(dw / s), 300);
    vw -= vw % 2;
    const vh = Math.floor(dh / s);
    E.VW = vw; E.VH = vh; E.s = s;
    canvas.width = vw * s; canvas.height = vh * s;
    canvas.style.width = (vw * s / dpr) + 'px';
    canvas.style.height = (vh * s / dpr) + 'px';
    buf.width = vw; buf.height = vh;
    bctx.imageSmoothingEnabled = false;
    E.AW = Math.ceil(vw / 2); E.AH = Math.ceil(vh / 2);
    art.width = E.AW; art.height = E.AH; actx.imageSmoothingEnabled = false;
    for (const sc of E.stack) sc.resize && sc.resize();
  }
  window.addEventListener('resize', resize);

  // ---------- Entrada ----------
  function toV(e) {
    const r = canvas.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / r.width * E.VW), Math.floor((e.clientY - r.top) / r.height * E.VH)];
  }
  const top = () => E.stack[E.stack.length - 1];
  function onDown(e) {
    e.preventDefault();
    AUDIO.unlock();
    const [x, y] = toV(e);
    Object.assign(E.ptr, { down: true, x, y, sx: x, sy: y, held: 0, gata: false });
    if (E.trans) return;
    const sc = top(); if (!sc) return;
    if (GATAS.toca(sc, x, y)) { E.ptr.gata = true; return; } // una gata escondida se queda el toque
    if (sc.buttons) for (const b of sc.buttons) if (!b.hidden && hit(b, x, y)) { b.pressed = true; }
    sc.onDown && sc.onDown(x, y);
  }
  function onMove(e) {
    if (!E.ptr.down) return;
    const [x, y] = toV(e);
    E.ptr.x = x; E.ptr.y = y;
    const sc = top(); if (!sc || E.trans || E.ptr.gata) return;
    if (sc.buttons) for (const b of sc.buttons) if (b.pressed && !hit(b, x, y)) b.pressed = false;
    sc.onMove && sc.onMove(x, y);
  }
  function onUp(e) {
    if (!E.ptr.down) return;
    const [x, y] = toV(e);
    E.ptr.down = false; E.secretHold = 0;
    const sc = top(); if (!sc || E.trans || E.ptr.gata) return;
    let used = false;
    if (sc.buttons) for (const b of sc.buttons) {
      if (b.pressed && hit(b, x, y) && !b.hidden) { used = true; AUDIO.sfx('tap'); b.onTap && b.onTap(); }
      b.pressed = false;
    }
    if (!used) sc.onUp && sc.onUp(x, y);
  }
  // Multitáctil para mandos en pantalla: la escena recibe onTouch(tipo, id, x, y) de cada dedo
  function raw(type) {
    return e => {
      const sc = top(); if (!sc || !sc.onTouch || E.trans) return;
      if (type !== 'down' && !touching.has(e.pointerId)) return;
      if (type === 'down') touching.add(e.pointerId); else if (type === 'up') touching.delete(e.pointerId);
      const [x, y] = toV(e); sc.onTouch(type, e.pointerId, x, y);
    };
  }
  const touching = new Set();
  canvas.addEventListener('pointerdown', raw('down'));
  window.addEventListener('pointermove', raw('move'));
  window.addEventListener('pointerup', raw('up'));
  window.addEventListener('pointercancel', raw('up'));
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  document.addEventListener('contextmenu', e => e.preventDefault());

  function hit(b, x, y) { return x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h; }

  // Botón atrás de Android: no sale de la app por accidente
  history.pushState({ j: 1 }, '');
  window.addEventListener('popstate', () => { history.pushState({ j: 1 }, ''); const sc = top(); sc && sc.onBack && sc.onBack(); });

  // ---------- Escenas ----------
  E.go = function (scene, trans) {
    if (!trans) { E.stack = [scene]; scene.enter && scene.enter(); return; }
    E.trans = Object.assign({ type: 'fade', color: '#000', dur: 0.45, t: 0, phase: 0, next: scene }, trans);
    AUDIO.sfx(trans.sfx || null);
  };
  // Al abrir una capa (pista o modo secreto) la escena de debajo suelta los mandos y queda en pausa
  E.push = function (scene) { const s = top(); s && s.pausa && s.pausa(); touching.clear(); E.stack.push(scene); scene.enter && scene.enter(); };
  E.pop = function () { const s = E.stack.pop(); s && s.exit && s.exit(); };
  E.top = top;

  // ---------- Bucle ----------
  let last = performance.now();
  function frame(now) {
    E.dt = Math.min(0.05, (now - last) / 1000); last = now; E.t += E.dt;
    // Modo secreto: mantener 2 s la esquina superior izquierda
    if (E.ptr.down && E.ptr.sx < 30 && E.ptr.sy < 30 && Math.abs(E.ptr.x - E.ptr.sx) < 8) {
      E.secretHold += E.dt;
      if (E.secretHold > 2 && !(top() instanceof SCENES.Secret)) { E.secretHold = -99; E.ptr.down = false; E.push(new SCENES.Secret()); AUDIO.sfx('secret'); }
    }
    const tr = E.trans;
    if (tr) {
      tr.t += E.dt;
      if (tr.phase === 0 && tr.t >= tr.dur) {
        tr.phase = 1; tr.t = 0;
        for (const s of E.stack) s.exit && s.exit();
        E.stack = [tr.next]; tr.next.enter && tr.next.enter();
      } else if (tr.phase === 1 && tr.t >= tr.dur) E.trans = null;
    }
    const act = top(); act && act.update && act.update(E.dt); // solo la de encima: con la pista abierta, el juego espera
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.globalAlpha = 1;
    for (const s of E.stack) {
      if (s.drawArt) {
        // cada escena elige el tamaño de píxel de su arte (2 por defecto; 3 = plano más cercano)
        const k = s.artScale || 2; E.AS = k; E.AW = Math.ceil(E.VW / k); E.AH = Math.ceil(E.VH / k);
        if (art.width !== E.AW || art.height !== E.AH) { art.width = E.AW; art.height = E.AH; actx.imageSmoothingEnabled = false; }
        actx.setTransform(1, 0, 0, 1, 0, 0); actx.clearRect(0, 0, E.AW, E.AH); s.drawArt(actx);
        bctx.imageSmoothingEnabled = false; bctx.drawImage(art, 0, 0, E.AW * k, E.AH * k);
      }
      s.draw && s.draw(bctx);
    }
    GATAS.draw(bctx, E.dt);
    if (E.trans) drawTrans(bctx, E.trans);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, 0, 0, E.VW * E.s, E.VH * E.s);
    requestAnimationFrame(frame);
  }

  // Transiciones: 'fade', 'iris' (círculo), 'star' (iris en estrella), 'blinds' (persianas), 'flash'
  function drawTrans(c, tr) {
    let p = Math.min(1, tr.t / tr.dur);
    const cover = tr.phase === 0 ? p : 1 - p; // 0 = nada tapado, 1 = todo tapado
    const W = E.VW, H = E.VH, cx = tr.cx ?? W / 2, cy = tr.cy ?? H / 2;
    if (tr.type === 'fade' || tr.type === 'flash') {
      const steps = 4; // fundido por pasos, como en las consolas
      c.globalAlpha = Math.round(cover * steps) / steps; c.fillStyle = tr.color; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    } else if (tr.type === 'iris' || tr.type === 'star') {
      const maxR = Math.hypot(W, H) * (tr.type === 'star' ? 1.25 : 0.62);
      const r = Math.max(0, (1 - cover) * maxR);
      if (r <= 0.5) { c.fillStyle = tr.color; c.fillRect(0, 0, W, H); return; }
      const pts = tr.type === 'star' ? DRAW.starPts(cx, cy, r, r * 0.45, E.t * 0.6) : null;
      DRAW.fillOutside(c, pts, cx, cy, r, tr.color, W, H);
    } else if (tr.type === 'blinds') {
      c.fillStyle = tr.color;
      const n = 16;
      for (let y = 0; y < H; y += n) c.fillRect(0, y, W, Math.ceil(n * cover));
    } else if (tr.type === 'swirl') {
      // Golpe de combate: franjas horizontales que se cierran alternas
      c.fillStyle = tr.color;
      const n = 8;
      for (let i = 0, y = 0; y < H; y += n, i++) {
        const w = Math.ceil(W * cover);
        c.fillRect(i % 2 ? 0 : W - w, y, w, n);
      }
    }
  }

  // Precarga de imágenes: E.img[nombre]
  E.img = {};
  E.preload = list => Promise.all(list.map(([k, url]) => new Promise(res => { const im = new Image(); im.onload = () => { E.img[k] = im; res(); }; im.onerror = () => res(); im.src = url; })));
  E.start = function (scene) { resize(); E.go(scene); scene.resize && scene.resize(); requestAnimationFrame(frame); };
  window.ENGINE = E;
})();

// ---------- Dibujo nítido (sin antialiasing) ----------
window.DRAW = {
  // Polígono por líneas de barrido en centros de píxel
  poly(c, pts, color) {
    let minY = Infinity, maxY = -Infinity;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    c.fillStyle = color;
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= yc && yc < y2) || (y2 <= yc && yc < y1)) xs.push(x1 + (yc - y1) * (x2 - x1) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.round(xs[i]), b = Math.round(xs[i + 1]);
        if (b > a) c.fillRect(a, y, b - a, 1);
      }
    }
  },
  circle(c, cx, cy, r, color) {
    c.fillStyle = color;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      const dy = y + 0.5 - cy;
      if (Math.abs(dy) > r) continue;
      const hw = Math.sqrt(r * r - dy * dy);
      const a = Math.round(cx - hw), b = Math.round(cx + hw);
      if (b > a) c.fillRect(a, y, b - a, 1);
    }
  },
  // Rectángulo con esquinas redondeadas pixeladas
  rrect(c, x, y, w, h, r, color) {
    c.fillStyle = color;
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < h; j++) {
      let inset = 0;
      const dy = j < r ? r - j - 0.5 : (j >= h - r ? j - (h - r) + 0.5 : -1);
      if (dy >= 0) inset = Math.round(r - Math.sqrt(Math.max(0, r * r - dy * dy)));
      c.fillRect(x + inset, y + j, w - inset * 2, 1);
    }
  },
  starPts(cx, cy, R, r, rot = 0) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + rot + i * Math.PI / 5, rr = i % 2 ? r : R;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return pts;
  },
  // Rellena todo excepto un círculo o un polígono (iris)
  fillOutside(c, pts, cx, cy, r, color, W, H) {
    c.fillStyle = color;
    for (let y = 0; y < H; y++) {
      const yc = y + 0.5;
      let xs = [];
      if (pts) {
        for (let i = 0; i < pts.length; i++) {
          const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
          if ((y1 <= yc && yc < y2) || (y2 <= yc && yc < y1)) xs.push(x1 + (yc - y1) * (x2 - x1) / (y2 - y1));
        }
        xs.sort((a, b) => a - b);
      } else {
        const dy = yc - cy;
        if (Math.abs(dy) < r) { const hw = Math.sqrt(r * r - dy * dy); xs = [cx - hw, cx + hw]; }
      }
      let px = 0;
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.max(0, Math.round(xs[i])), b = Math.min(W, Math.round(xs[i + 1]));
        if (a > px) c.fillRect(px, y, a - px, 1);
        px = Math.max(px, b);
      }
      if (px < W) c.fillRect(px, y, W - px, 1);
    }
  },
  // Degradado por bandas con tramado (dithering) 2x2 entre colores
  dither(c, x, y, w, h, colors) {
    const n = colors.length - 1;
    const bayer = [[0, 2], [3, 1]];
    for (let j = 0; j < h; j++) {
      const f = j / Math.max(1, h - 1) * n;
      const i = Math.min(n - 1, Math.floor(f)), frac = f - i;
      const a = colors[i], b = colors[Math.min(n, i + 1)];
      c.fillStyle = a; c.fillRect(x, y + j, w, 1);
      c.fillStyle = b;
      for (let k = 0; k < w; k++) if ((bayer[(y + j) & 1][(x + k) & 1] + 0.5) / 4 < frac) c.fillRect(x + k, y + j, 1, 1);
    }
  },
  // Nube/halo tramado con Bayer 4x4: denso en el centro, se deshace hacia fuera
  blob(c, cx, cy, rad, color, strength = 0.6, wob = 0, seed = 0, clip = null) {
    const B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    c.fillStyle = color;
    for (let y = Math.floor(cy - rad * 1.3); y < cy + rad * 1.3; y++) for (let x = Math.floor(cx - rad * 1.3); x < cx + rad * 1.3; x++) {
      const a = Math.atan2(y - cy, x - cx);
      const rr = rad * (1 + wob * (0.5 * Math.sin(a * 3 + seed) + 0.3 * Math.sin(a * 5 + seed * 2)));
      const d = Math.hypot(x - cx, y - cy) / rr;
      if (d >= 1) continue;
      if (clip && Math.hypot(x + 0.5 - clip[0], y + 0.5 - clip[1]) > clip[2]) continue;
      const v = (1 - d) * (1 - d) * strength * 1.6;
      if ((B[y & 3][x & 3] + 0.5) / 16 < v) c.fillRect(x, y, 1, 1);
    }
  },
  line(c, x0, y0, x1, y1, color) {
    c.fillStyle = color;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (; ;) {
      c.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  },
  // Destello de 4 puntas
  sparkle(c, x, y, size, color) {
    x = Math.round(x); y = Math.round(y);
    c.fillStyle = color;
    c.fillRect(x, y - size, 1, size * 2 + 1);
    c.fillRect(x - size, y, size * 2 + 1, 1);
    if (size > 2) { c.fillRect(x - 1, y - 1, 3, 3); }
  }
};
