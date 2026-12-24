// Mundo 2: Ruta 1 (estilo Pokémon Rubí/Zafiro, GBA). Combate de juego entre la KIRA (Umbreon, el Pokémon de Judit)
// y la NALA (un Meowth salvaje), como cuando se pelean en casa: los ataques casi no hacen daño y nadie se debilita.
// Cuando la Nala se cansa de jugar (tras unos ataques o unas chuches), Judit le lanza la Poké Ball y lee el Pokédex.
// El campo de batalla va a 1 píxel GBA = 1 píxel virtual (como en la consola), estirado en vertical para el móvil.
(function () {
  const E = ENGINE;
  // Sons de Pokémon gravats (pkWhoosh, pkPoof...) si n'hi ha; si no, els sintetitzats
  const sfxPk = k => { const g = 'pk' + k[0].toUpperCase() + k.slice(1); AUDIO.sfx(AUDIO.hasSfx(g) ? g : k); };
  const W = () => E.VW, H = () => E.VH;
  const { CodeEntry, FragmentGet } = WORLD_KIT;

  // Colores de Rubí/Zafiro
  const C = { ink: '#404048', shadow: '#d0d0c8', boxFill: '#f8f8f8', boxEdge: '#506070', txtFill: '#285868', txtEdge: '#d86040', white: '#ffffff', hpG: '#58d080', hpY: '#f8c030', hpR: '#f05838' };

  // Reglas del combate de juego
  const CANSADA = 0.3;      // la Nala se deja atrapar con la vida por debajo de esto
  const KIRA_MIN = 0.55;    // la Kira nunca baja de aquí
  const BALLS = 5, CHUCHES = 3;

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
    DRAW.rrect(c, x + 24, y + 19, 82, 8, 3, '#404850');
    FONT.draw(c, 'PS', x + 9, y + 17, '#f8b830', { shadow: '#904010' });
    c.fillStyle = '#506068'; c.fillRect(x + 32, y + 21, 72, 4);
    c.fillStyle = frac > 0.5 ? C.hpG : frac > 0.2 ? C.hpY : C.hpR; c.fillRect(x + 32, y + 21, Math.round(72 * frac), 4);
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.5; c.fillRect(x + 32, y + 21, Math.round(72 * frac), 1); c.globalAlpha = 1;
    if (sub) FONT.draw(c, sub, x + 104, y + 36, '#ffffff', { shadow: '#283030', align: 'right' });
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

  const pick = a => a[Math.floor(Math.random() * a.length)];

  class PokemonWorld {
    constructor(i, opt = {}) {
      this.i = i; this.f = CONFIG.fases[i]; this.tx = this.f.textos || {};
      this.t = 0; this.caught = false;
      this.st = 'intro'; this.stT = 0; this.queue = []; this.after = null;
      this.flash = 0; this.mayF = 0; this.ball = null; this.enemyVis = 1; this.slide = 0;
      this.kiraOut = 0;            // 0: la Kira aún no ha salido · 1: en el campo
      this.hp = { kira: 1, nala: 1 }; this.hpVis = { kira: 1, nala: 1 };
      this.balls = BALLS; this.chuches = CHUCHES; this.fallosBall = 0;
      this.anim = null;            // { who: 'kira'|'nala', t }
      const res = SAVE.data.res || {};
      if (opt.estado === 'menu' || opt.estado === 'conocido' || opt.estado === 'quien') { this.slide = 1; this.t = 3; this.kiraOut = 1; this.st = 'menu'; }
      if (opt.estado === 'cansada') { this.slide = 1; this.t = 3; this.kiraOut = 1; this.hp.nala = this.hpVis.nala = 0.2; this.st = 'menu'; }
      if (opt.estado === 'lanzar') { this.slide = 1; this.t = 3; this.kiraOut = 1; this.hp.nala = this.hpVis.nala = 0.2; this.throwBall(); }
      if (opt.estado === 'dex' || (!opt.estado && res[this.f.id])) { this.caught = true; this.dexStart(); }
      this.buttons = [];
      this.build();
    }
    get cansada() { return this.hp.nala <= CANSADA + 0.001; }
    pista() {
      if (this.caught) return this.f.pista;
      if (!this.cansada) return this.tx.pistaLluita || 'Toca LLUITAR i tria un atac de la KIRA, o dona-li LLAMINADURES a la NALA perquè es cansi de jugar.';
      return this.tx.pistaBall || 'La NALA ja està cansada! Toca MOTXILLA i després POKé BALL.';
    }
    enter() { if (this.started) return; this.started = true; AUDIO.playMusic('pokemon'); if (this.st === 'intro') setTimeout(() => AUDIO.sfx('battle'), 50); }
    resize() { this.build(); }

    // ---------- interfaz: textos y menús ----------
    fieldBottom() { return H() - 250; }
    build() {
      const w = W(), h = H(), fb = this.fieldBottom(), B = [UI.hintButton(() => showHint(this.pista()))];
      const my = fb + 82, mh = h - my - 10;
      const grid = (opts, extraBack) => {
        const rowH = extraBack ? mh / 2 - 22 : mh / 2 - 4;
        opts.forEach(([l, fn], k) => B.push(this.opt(12 + (k % 2) * ((w - 24) / 2), my + 8 + Math.floor(k / 2) * rowH, (w - 24) / 2, rowH - (extraBack ? 4 : 4), l, fn)));
        if (extraBack) B.push(this.opt(12, h - 46, w - 24, 32, 'TORNA', () => { this.st = 'menu'; this.build(); }));
      };
      if (this.st === 'menu') {
        grid([['LLUITAR', () => { this.st = 'atacs'; this.build(); }], ['MOTXILLA', () => { this.st = 'bolsa'; this.build(); }],
          ['POKéMON', () => this.text(this.tx.pokemon || ['La KIRA no vol deixar la baralla per res del món!'], 'menu')],
          ['FUGIR', () => this.text(this.tx.huir || ['No pots fugir! Hi ha un fragment d\'estrella en joc.'], 'menu')]]);
      } else if (this.st === 'atacs') {
        grid(this.atacsKira().map(a => [a.nom, () => this.atacar(a)]), true);
      } else if (this.st === 'bolsa') {
        B.push(this.opt(12, my + 8, w - 24, 50, 'POKé BALL   x' + this.balls, () => this.throwBall()));
        B.push(this.opt(12, my + 66, w - 24, 50, 'LLAMINADURA   x' + this.chuches, () => this.chuche()));
        B.push(this.opt(12, h - 46, w - 24, 32, 'TORNA', () => { this.st = 'menu'; this.build(); }));
      }
      this.buttons = B;
    }
    opt(x, y, w, h, label, fn) {
      const b = UI.button(Math.round(x), Math.round(y), Math.round(w), Math.round(h), label, fn, 'pk');
      b.draw = c => {
        if (b.pressed) DRAW.rrect(c, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 4, '#f8e0b0');
        if (b.pressed) FONT.draw(c, '►', b.x + 2, b.y + b.h / 2 - 7, C.ink);
        const sc2 = FONT.measure(b.label) * 2 <= b.w - 14 ? 2 : 1;
        FONT.draw(c, b.label, b.x + 12, b.y + b.h / 2 - (sc2 === 2 ? 7 : 4), C.ink, { shadow: C.shadow, scale: sc2 });
      };
      return b;
    }
    // Cola de textos: muestra páginas y luego pasa al estado 'next' (o llama a una función)
    text(pages, next) {
      this.queue = pages.map(T).flatMap(p => UI.paginar(p, (W() - 36) / 2, 8)); this.after = next; this.st = 'texto'; this.chars = 0; this.build();
    }
    textTap() {
      const cur = this.queue[0]; if (!cur) return;
      if (this.chars < cur.length) { this.chars = 1e9; return; }
      AUDIO.sfx('next'); this.queue.shift(); this.chars = 0;
      if (!this.queue.length) { const n = this.after; this.after = null; if (typeof n === 'function') n(); else { this.st = n || 'menu'; this.build(); } }
    }
    // Animación de un ataque (sin textos): al terminar llama a done
    // so: el so del moviment (pkKira0..3 / pkNala0..3, segons la posició de l'atac a la llista)
    animar(who, done, so) { this.st = 'anim'; this.stT = 0; this.anim = { who, done, hit: false, so }; this.build(); }

    // ---------- combate ----------
    atacsKira() {
      return this.tx.atacsKira || [
        { nom: 'ATAC RÀPID', efecte: ['La NALA ha rebut un copet... i ha fet veure que no li ha fet res.'] },
        { nom: 'MOSSEGADETA', efecte: ['Ha estat una mossegadeta de mentida. La NALA respon amb un «miau» ofès.'] },
        { nom: 'COP DE CUA', efecte: ['La cua de la KIRA li ha fet pessigolles al nas de la NALA!'] },
        { nom: 'MIRADA FIXA', efecte: ['La KIRA mira fixament la NALA... La NALA s\'ha posat nerviosa!'] }
      ];
    }
    atacsNala() {
      return this.tx.atacsNala || [
        { nom: 'ESGARRAPADA', efecte: ['La KIRA ni s\'ha immutat. Té el pèl massa gruixut!'] },
        { nom: 'BUFEC', efecte: ['«FFFFF!» La KIRA ha abaixat les orelles un moment.'] },
        { nom: 'COIXINETS', efecte: ['La NALA li ha donat copets amb les potes. Quin mal... que no fa!'] },
        { nom: 'SALT SORPRESA', efecte: ['La NALA ha saltat des de darrere el sofà. La KIRA s\'ho esperava!'] }
      ];
    }
    atacar(a) {
      const so = 'pkKira' + this.atacsKira().findIndex(x => x.nom === a.nom);
      this.text([`La KIRA fa servir ${a.nom}!`], () => this.animar('kira', () => {
        const pages = (a.efecte || []).slice();
        if (this.cansada) pages.push(...(this.tx.cansada || ['La NALA està esgotada de tant jugar! Ara és el moment: llança-li una POKé BALL!']));
        this.text(pages, () => this.tornNala());
      }, so));
    }
    tornNala() {
      if (this.cansada) { this.st = 'menu'; this.build(); return; }
      const llista = this.atacsNala(), a = pick(llista), so = 'pkNala' + llista.indexOf(a);
      this.text([`La NALA salvatge fa servir ${a.nom}!`], () => this.animar('nala', () => this.text(a.efecte || [], 'menu'), so));
    }
    danyNala() { this.hp.nala = Math.max(CANSADA - 0.08, this.hp.nala - (0.24 + Math.random() * 0.06)); }
    danyKira() { this.hp.kira = Math.max(KIRA_MIN, this.hp.kira - (0.06 + Math.random() * 0.06)); }
    chuche() {
      if (this.chuches <= 0) { this.text(this.tx.sinChuches || ['No et queden llaminadures! La NALA les ha fet desaparèixer totes.'], 'bolsa'); return; }
      this.chuches--; sfxPk('swallow');
      this.hp.nala = Math.max(CANSADA - 0.08, this.hp.nala - 0.26);
      const pages = (this.tx.chuche || ['Nyam! La NALA s\'ha cruspit la llaminadura de tonyina... i ara et mira amb ulls de xai.']).slice();
      if (this.cansada) pages.push(...(this.tx.cansada || ['La NALA està esgotada de tant jugar! Ara és el moment: llança-li una POKé BALL!']));
      this.text(pages, 'menu');
    }
    throwBall() {
      if (this.balls <= 0) { this.text(['No et queden POKé BALLS... però la NALA s\'ha quedat adormida. Aquí en tens una altra!'], () => { this.balls = 1; this.hp.nala = Math.min(this.hp.nala, CANSADA); this.st = 'bolsa'; this.build(); }); return; }
      this.balls--;
      // Funciona si la Nala está cansada; tras dos intentos fallidos, también (que nadie se quede atascada)
      this.exito = this.cansada || this.fallosBall >= 2;
      this.st = 'lanzar'; this.stT = 0; this.absorbed = false; this.shakeN = 0; this.enemyVis = 1; this.ball = null; this.build(); sfxPk('whoosh');
    }
    dexStart() { this.st = 'dex'; this.dexT = 0; this.dexPage = 0; this.build(); }
    toCode() {
      E.go(new CodeEntry({
        fase: this.f, skin: SKIN, titulo: this.tx.tituloCodigo || 'Escriu el codi de la targeta',
        onOk: () => E.go(new FragmentGet(this.i), { type: 'star', color: '#fff', dur: 0.8 }),
        onBack: () => E.go(new SCENES.Hub(), { type: 'iris', dur: 0.5 })
      }), { type: 'blinds', color: '#283048', dur: 0.6 });
    }

    // Si se toca a la Nala tres veces mientras se elige qué hacer, se ofende
    gata() {
      if (!['menu', 'atacs', 'bolsa'].includes(this.st) || this.enemyVis < 1 || !this.enemyAt || !E.img.pkMeowth) return null;
      const m = E.img.pkMeowth, [ex, ey] = this.enemyAt, g = { id: 'pokemon', qui: 'nala', x: Math.round(ex - m.width / 2), y: ey - m.height + 4, w: m.width, h: m.height };
      g.toc = () => {
        this.tocs = (this.tocs || 0) + 1; this.nalaSalt = this.t;
        if (this.tocs % 3) { AUDIO.sfx('cry'); return; }
        GATAS.troba(g); this.text(this.tx.tocada || ['La NALA s\'ha ofès! Diu que les pessigolles es demanen abans.', 'Però ha fet un ronroneig petitet... i es pensa que no l\'has sentida.'], 'menu');
      };
      return g;
    }
    onUp() {
      if (this.st === 'texto') return this.textTap();
      if (this.st === 'intro' && this.t > 2.2) {
        this.text([this.tx.aparece || 'La NALA salvatge vol jugar!'].concat(this.tx.envia || ['Endavant, KIRA!']), () => { this.st = 'envio'; this.stT = 0; this.build(); sfxPk('whoosh'); });
      }
      if (this.st === 'dex' && this.dexT > 0.8) { this.dexPage = (this.dexPage || 0) + 1; AUDIO.sfx('next'); if (this.dexPage >= (this.tx.pokedex || ['']).length) this.toCode(); }
    }

    update(dt) {
      this.t += dt; this.stT += dt;
      for (const k of ['kira', 'nala']) { const d = this.hp[k] - this.hpVis[k]; this.hpVis[k] += Math.sign(d) * Math.min(Math.abs(d), dt * 0.6); }
      if (this.st === 'texto') { const cur = this.queue[0] || ''; const b = Math.floor(this.chars); this.chars = Math.min(cur.length, this.chars + dt * 40); if (Math.floor(this.chars) > b && b % 2 === 0) AUDIO.voice(cur[b], 'beep'); }
      if (this.st === 'intro') { this.slide = Math.max(0, Math.min(1, (this.t - 1.3) / 0.8)); if (this.t > 2.1 && !this.criT) { this.criT = 1; AUDIO.sfx('cry'); } }
      // Judit lanza la Poké Ball y sale la Kira
      if (this.st === 'envio') {
        const t = this.stT;
        this.mayF = t < 0.15 ? 1 : t < 0.3 ? 2 : t < 0.6 ? 3 : 0;
        if (t > 0.75 && !this.kiraFlash) { this.kiraFlash = true; this.flash = 0.4; sfxPk('poof'); }
        this.kiraOut = Math.max(0, Math.min(1, (t - 0.75) / 0.3));
        if (t > 1.15 && !this.kiraCry) { this.kiraCry = true; AUDIO.sfx('cryKira'); }
        if (t > 1.7) { this.st = 'menu'; this.build(); }
      }
      if (this.st === 'anim') {
        const A = this.anim, t = this.stT;
        if (t > 0.3 && !A.hit) { A.hit = true; AUDIO.sfx(A.so && AUDIO.hasSfx(A.so) ? A.so : A.who === 'kira' ? 'hit' : 'scratch'); if (A.who === 'kira') this.danyNala(); else this.danyKira(); }
        if (t > 1.1) { this.anim = null; A.done(); }
      }
      if (this.st === 'lanzar') {
        const t = this.stT;
        if (t > 0.1 && t < 0.8) { const k = (t - 0.1) / 0.7; this.ball = { k, open: 0 }; }
        if (t > 0.8 && !this.absorbed) { this.absorbed = true; this.flash = 0.4; sfxPk('absorb'); }
        if (t > 0.8 && t < 2.6) this.enemyVis = Math.max(0, 1 - (t - 0.8) / 0.4);
        if (t > 0.8 && t < 1.2) this.ball = { k: 1, open: 1 };
        if (t > 1.2) this.ball = { k: 1, open: 0, drop: Math.min(1, (t - 1.2) / 0.35) };
        const sacudidas = this.exito ? 3 : 1;
        for (let s = 0; s < sacudidas; s++) { const ts = 1.8 + s * 0.8; if (t > ts && this.shakeN === s) { this.shakeN++; sfxPk('shake'); } }
        if (!this.exito && t > 2.6 && !this.escapada) {
          this.escapada = true; this.flash = 0.4; this.enemyVis = 1; this.ball = null; this.fallosBall++; sfxPk('poof');
          setTimeout(() => AUDIO.sfx('cry'), 250);
          this.text(this.tx.escapa || ['Oh, no! La NALA ha sortit de la POKé BALL d\'un salt!', 'Encara té ganes de jugar. Cansa-la una mica més!'], () => { this.escapada = false; this.st = 'menu'; this.build(); });
        }
        if (this.exito && t > 4.2 && !this.caught) {
          this.caught = true; AUDIO.jingle('pokemon-victoria', 'caught');
          SAVE.data.res = SAVE.data.res || {}; SAVE.data.res[this.f.id] = true; SAVE.save();
          this.text(this.tx.atrapado || ['Fet! NALA capturada!'], () => this.dexStart());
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
    // Desplazamiento y parpadeo de cada Pokémon durante un ataque
    pose(who) {
      const A = this.anim; if (!A || this.st !== 'anim') return { dx: 0, dy: 0, show: true };
      const t = this.stT, dir = who === 'kira' ? 1 : -1;
      if (A.who === who) { const k = t < 0.15 ? t / 0.15 : t < 0.35 ? 1 - (t - 0.15) / 0.2 : 0; return { dx: Math.round(dir * 14 * k), dy: Math.round(-dir * 8 * k), show: true }; }
      return { dx: t > 0.3 && t < 0.5 ? (Math.floor(t * 40) % 2 ? 2 : -2) : 0, dy: 0, show: !(t > 0.3 && t < 0.8 && Math.floor(t * 16) % 2) };
    }
    draw(c) {
      const w = W(), h = H(), fb = this.fieldBottom();
      if (this.st === 'dex') return this.drawDex(c);
      this.drawField(c);
      const it = this.t;
      const sl = this.slide, ease = 1 - Math.pow(1 - sl, 2);
      // Nala (Meowth salvaje)
      const m = E.img.pkMeowth;
      if (m && this.enemyAt && this.enemyVis > 0) {
        const [ex, ey] = this.enemyAt, p = this.pose('nala');
        const x = Math.round(ex - m.width / 2 - (1 - ease) * 220) + p.dx, y = ey - m.height + 4 + p.dy - (this.t - this.nalaSalt < 0.25 ? 4 : 0);
        if (this.enemyVis < 1) { const s = this.enemyVis; c.save(); c.globalAlpha = 0.4 + s * 0.6; c.drawImage(m, Math.round(ex - m.width * s / 2), Math.round(ey - m.height * s), Math.max(1, Math.round(m.width * s)), Math.max(1, Math.round(m.height * s))); c.restore(); }
        else if (p.show) c.drawImage(m, x, y);
      }
      // Judit (May de espaldas) hasta que sale la Kira; luego se va por la izquierda
      const may = E.img.pkMay;
      if (may && this.mayAt && this.kiraOut < 1) {
        const [mx, my] = this.mayAt, sale = this.st === 'envio' ? Math.max(0, (this.stT - 0.5) / 0.5) : 0;
        c.drawImage(may, this.mayF * 64, 0, 64, 48, Math.round(mx - 32 + (1 - ease) * 240 - sale * 120), my - 48, 64, 48);
      }
      // Kira (Umbreon de espaldas)
      const k = E.img.pkUmbreon;
      if (k && this.mayAt && this.kiraOut > 0) {
        const [kx, ky] = this.mayAt, p = this.pose('kira'), s = this.kiraOut;
        if (p.show) c.drawImage(k, Math.round(kx - k.width * s / 2) + p.dx, Math.round(ky - k.height * s) + p.dy, Math.max(1, Math.round(k.width * s)), Math.max(1, Math.round(k.height * s)));
      }
      // Poké Ball en vuelo / temblando
      if (this.ball && this.enemyAt) this.drawBall(c);
      // cuadros de vida
      if (sl >= 1 && this.enemyVis > 0) hpBox(c, 8, 104, 'NALA♀', 'Nv5', this.hpVis.nala);
      if (sl >= 1 && this.kiraOut >= 1) hpBox(c, w - 120, fb - 50, 'KIRA♀', 'Nv5', this.hpVis.kira);
      if (this.flash > 0) { c.globalAlpha = this.flash / 0.4; c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, fb); c.globalAlpha = 1; }
      // zona de texto y menús
      c.fillStyle = '#383840'; c.fillRect(0, fb, w, h - fb);
      const menus = ['menu', 'atacs', 'bolsa'], big = !menus.includes(this.st), bh = big ? h - fb - 8 : 72, ts = big ? 2 : 1, lh = big ? 26 : 13;
      txtBox(c, 4, fb + 4, w - 8, bh);
      let line = '';
      if (this.st === 'texto') line = (this.queue[0] || '').slice(0, Math.floor(this.chars));
      else if (this.st === 'menu') line = this.tx.pregunta || 'Què hauria de fer la KIRA?';
      else if (this.st === 'atacs') line = 'Quin atac farà servir la KIRA?';
      else if (this.st === 'bolsa') line = 'Què vols fer servir?';
      else if (this.st === 'lanzar') line = (this.tx.lanza || '{n} ha llançat una POKé BALL!').replace('{n}', CONFIG.nombre.toUpperCase());
      // el texto se parte con el ancho final para que no salte de línea mientras se escribe
      const full = this.st === 'texto' ? (this.queue[0] || '') : line;
      let left = line.length;
      FONT.wrap(full, (w - 36) / ts).slice(0, 8).forEach((l, k2) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; say(c, s, 16, fb + 16 + k2 * lh, C.white, '#204048', ts); });
      if (this.st === 'texto' && this.chars >= full.length) FONT.draw(c, '▼', w - 30, fb + bh - 26 + (Math.floor(E.t * 4) % 2), '#f86040', { scale: 2 });
      if (this.st === 'intro' && it > 2.2 && Math.floor(E.t * 2) % 2) say(c, 'Toca per continuar', 16, fb + 16, C.white, '#204048', 2);
      if (menus.includes(this.st)) menuBox(c, 6, fb + 82, w - 12, h - fb - 88);
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
      // entrada de combate (destellos + barras horizontales que se cierran y se abren)
      if (it < 1.3) {
        if (it < 0.5) { if (Math.floor(it * 10) % 2) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); } }
        else { const kk = it < 0.9 ? (it - 0.5) / 0.4 : 1 - (it - 0.9) / 0.4; c.fillStyle = '#000'; for (let y = 0; y < h; y += 16) { const bw = Math.round(w * kk); if ((y / 16) % 2) c.fillRect(0, y, bw, 16); else c.fillRect(w - bw, y, bw, 16); } }
      }
    }
    drawBall(c) {
      const im = E.img.pkBall; if (!im) return;
      const [ex, ey] = this.enemyAt, mx = 0, my = this.fieldBottom() - 20, b = this.ball;
      let x, y, f = b.open ? 2 : 0;
      if (b.k < 1) { x = mx + (ex - mx) * b.k; y = my - 40 + (ey - 30 - (my - 40)) * b.k - Math.sin(b.k * Math.PI) * 60; }
      else { x = ex; y = ey - 30 + (b.drop || 0) * 22; }
      let rot = 0;
      if (b.k >= 1 && !b.open && this.st === 'lanzar') { const t = this.stT; for (let s = 0; s < 3; s++) { const ts = 1.8 + s * 0.8; if (t > ts && t < ts + 0.35) rot = Math.sin((t - ts) / 0.35 * Math.PI * 2) * 0.5; } }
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
      const info = this.tx.dexInfo || ['Núm. 052', 'NALA', 'POKéMON Gat', 'ALÇ. 0,4 m', 'PES 4,2 kg'];
      FONT.draw(c, info[0] + '  ' + info[1], w / 2, 210, '#404048', { shadow: '#d0c8b0', scale: 2, align: 'center' });
      FONT.draw(c, info[2], w / 2, 238, '#c03028', { align: 'center' });
      FONT.draw(c, info.slice(3).join('    '), w / 2, 254, '#404048', { shadow: '#d0c8b0', align: 'center' });
      const pages = this.tx.pokedex || [''];
      const p = Math.min(this.dexPage || 0, pages.length - 1);
      const lines = FONT.wrap(T(pages[p]), (w - 60) / 2);
      DRAW.rrect(c, 22, 276, w - 44, lines.length * 24 + 20, 4, '#e8e0c0');
      lines.forEach((l, k) => FONT.draw(c, l, 32, 286 + k * 24, '#404048', { shadow: '#d0c8b0', scale: 2 }));
      if (this.dexT > 0.8 && Math.floor(E.t * 2) % 2) FONT.draw(c, (p < pages.length - 1 ? 'Toca per seguir llegint ▼' : 'Toca per escriure el codi ▼'), w / 2, h - 34, '#c03028', { align: 'center' });
      for (const b of this.buttons) b.draw ? b.draw(c) : UI.drawButton(c, b);
    }
  }

  WORLDS.pokemon = PokemonWorld;
})();
