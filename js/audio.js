// Audio: sintetizador chiptune (WebAudio) para jingles, música y voces, + carga de efectos (OGG/WAV) si existen.
(function () {
  let ac = null, master = null, musicGain = null, sfxGain = null;
  let muted = localStorage.getItem('ep-mute') === '1';
  const buffers = {};
  let music = null;

  function unlock() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
    sfxGain = ac.createGain(); sfxGain.gain.value = 0.6; sfxGain.connect(master);
    for (const [k, url] of Object.entries(CONFIG.sonidos || {})) load(k, url);
  }
  // Al bloquear el móvil o cambiar de app, silencio; al volver, sigue donde estaba
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });

  // Iguala el volumen de las grabaciones (cada una viene de un juego distinto): mide las partes que suenan
  // y calcula la ganancia para llegar al mismo nivel sin que el pico sature.
  function nivelar(b, objetivo) {
    const d = b.getChannelData(0), n = Math.max(1, Math.floor(b.sampleRate * 0.05)), v = []; let pico = 0;
    for (let i = 0; i < d.length; i += n) { let s = 0, m = 0; for (let j = i; j < Math.min(d.length, i + n); j += 2) { const x = Math.abs(d[j]); s += x * x; m++; if (x > pico) pico = x; } v.push(s / m); }
    const max = Math.max(...v), act = v.filter(x => x > max * 0.03), rms = Math.sqrt(act.reduce((a, x) => a + x, 0) / (act.length || 1));
    b.gan = rms ? Math.min(objetivo / rms, 1 / pico, 30) : 1;
    return b;
  }
  const NIVEL_SFX = 0.2, NIVEL_MUSICA = 0.16;
  async function load(key, url) {
    try {
      const r = await fetch(url); if (!r.ok) return;
      buffers[key] = nivelar(await ac.decodeAudioData(await r.arrayBuffer()), NIVEL_SFX);
    } catch (e) { /* si no existe, se usa el sintetizador */ }
  }

  const NOTES = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  function freq(n) {
    if (typeof n === 'number') return n;
    const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) return 0;
    let s = NOTES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3]) - 4) * 12;
    return 440 * Math.pow(2, s / 12);
  }

  // Una nota con envolvente sencilla
  function tone(f, when, dur, { wave = 'square', vol = 0.25, out = sfxGain, attack = 0.005, release = 0.06, slide = 0, decay = false } = {}) {
    if (!ac || !f) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = wave; o.frequency.setValueAtTime(f, when);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), when + dur);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + attack);
    if (decay) g.gain.exponentialRampToValueAtTime(0.001, when + dur + release);
    else { g.gain.setValueAtTime(vol, when + dur); g.gain.linearRampToValueAtTime(0, when + dur + release); }
    o.connect(g); g.connect(out);
    o.start(when); o.stop(when + dur + release + 0.02);
  }
  function noise(when, dur, vol = 0.2, hp = 800) {
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(); s.buffer = b;
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = ac.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start(when);
  }

  // Secuencia: "C5:1 E5:1 G5:2 -:1" (duración en corcheas)
  function ocNote(f) {
    if (!ac) return; const t = ac.currentTime;
    tone(f, t, 0.55, { wave: 'triangle', vol: 0.22, attack: 0.02, release: 0.25 });
    tone(f * 2, t, 0.4, { wave: 'sine', vol: 0.05, attack: 0.03, release: 0.2 });
  }
  function seq(str, { bpm = 140, wave = 'square', vol = 0.2, out, decay = false, when, ratio = 0.85 } = {}) {
    if (!ac) return 0;
    const step = 60 / bpm / 2;
    let t = when ?? ac.currentTime + 0.03;
    const t0 = t;
    for (const tok of str.trim().split(/\s+/)) {
      const [n, l = '1'] = tok.split(':');
      const len = parseFloat(l) * step;
      if (n !== '-') for (const nn of n.split('+')) tone(freq(nn), t, len * ratio, { wave, vol, out: out || sfxGain, decay });
      t += len;
    }
    return t - t0;
  }

  // ---------- Efectos ----------
  const SFX = {
    tap: () => { const t = ac.currentTime; tone(1320, t, 0.025, { vol: 0.12 }); },
    text: () => tone(900, ac.currentTime, 0.012, { vol: 0.05 }),
    next: () => { const t = ac.currentTime; tone(1046, t, 0.03, { vol: 0.12 }); tone(1568, t + 0.04, 0.04, { vol: 0.12 }); },
    secret: () => seq('C6:1 G5:1 E6:1 C7:2', { bpm: 400, vol: 0.15 }),
    error: () => seq('E3:1 C3:3', { bpm: 300, wave: 'square', vol: 0.18 }),
    ok: () => seq('C5:1 E5:1 G5:1 C6:3', { bpm: 360, vol: 0.18 }),
    sparkle: () => { const t = ac.currentTime; [2093, 2637, 3136, 4186].forEach((f, i) => tone(f, t + i * 0.05, 0.08, { wave: 'triangle', vol: 0.12, decay: true })); },
    whoosh: () => noise(ac.currentTime, 0.35, 0.15, 1500),
    crack: () => { const t = ac.currentTime; noise(t, 0.25, 0.35, 300); tone(220, t, 0.25, { wave: 'square', vol: 0.15, slide: 0.3 }); },
    chime: () => seq('G5:3 E5:3 C5:3 G4:6', { bpm: 150, wave: 'triangle', vol: 0.3, decay: true, ratio: 1.6 }),
    chimeEnd: () => seq('G4:3 C5:3 E5:3 G5:6', { bpm: 150, wave: 'triangle', vol: 0.3, decay: true, ratio: 1.6 }),
    star: () => seq('G5:1 C6:1 E6:1 G6:1 C7:4', { bpm: 420, wave: 'triangle', vol: 0.22, decay: true, ratio: 1.5 }),
    // Kirby
    jump: () => { const t = ac.currentTime; tone(520, t, 0.12, { wave: 'square', vol: 0.1, slide: 2.2 }); },
    kirbySalto: () => SFX.jump(),
    flap: () => { const t = ac.currentTime; tone(260, t, 0.09, { wave: 'triangle', vol: 0.14, slide: 1.8 }); noise(t, 0.06, 0.05, 1800); },
    exhale: () => { const t = ac.currentTime; noise(t, 0.22, 0.14, 1400); tone(500, t, 0.15, { wave: 'triangle', vol: 0.1, slide: 0.4 }); },
    land: () => noise(ac.currentTime, 0.06, 0.12, 400),
    inhale: () => noise(ac.currentTime, 0.14, 0.09, 2500),
    swallow: () => { const t = ac.currentTime; tone(700, t, 0.12, { wave: 'triangle', vol: 0.2, slide: 0.4 }); },
    spit: () => { const t = ac.currentTime; noise(t, 0.08, 0.15, 900); tone(300, t, 0.1, { wave: 'square', vol: 0.12, slide: 2.5 }); },
    hit: () => { const t = ac.currentTime; tone(400, t, 0.18, { wave: 'square', vol: 0.15, slide: 0.3 }); noise(t, 0.12, 0.15, 600); },
    poof: () => { const t = ac.currentTime; noise(t, 0.2, 0.2, 1200); tone(1200, t, 0.1, { wave: 'triangle', vol: 0.12, slide: 0.5 }); },
    // Pokémon
    battle: () => seq('C6:1 B5:1 A#5:1 A5:1 G#5:1 G5:1 F#5:1 F5:1 E5:1 D#5:1 D5:1 C#5:1 C5:2', { bpm: 900, vol: 0.12 }),
    cryKira: () => { const t = ac.currentTime; tone(420, t, 0.14, { wave: 'sawtooth', vol: 0.12, slide: 1.3 }); tone(520, t + 0.14, 0.3, { wave: 'sawtooth', vol: 0.12, slide: 0.55 }); },
    scratch: () => { const t = ac.currentTime; noise(t, 0.07, 0.18, 2500); noise(t + 0.09, 0.07, 0.18, 2500); tone(1400, t, 0.12, { wave: 'square', vol: 0.06, slide: 0.5 }); },
    cry: () => { const t = ac.currentTime; tone(900, t, 0.12, { wave: 'sawtooth', vol: 0.12, slide: 1.4 }); tone(1200, t + 0.12, 0.25, { wave: 'sawtooth', vol: 0.12, slide: 0.6 }); },
    absorb: () => { const t = ac.currentTime; tone(300, t, 0.35, { wave: 'square', vol: 0.12, slide: 3 }); },
    shake: () => { const t = ac.currentTime; tone(180, t, 0.06, { wave: 'square', vol: 0.15 }); tone(140, t + 0.1, 0.06, { wave: 'square', vol: 0.15 }); },
    caught: () => seq('C5:1 C5:1 C5:1 E5:2 G5:1 G5:1 G5:1 C6:4', { bpm: 360, vol: 0.16 }),
    // Zelda: notas de la ocarina (A, C▼, C►, C◄, C▲) con un vibrato suave
    oc0: () => ocNote(587.33), oc1: () => ocNote(698.46), oc2: () => ocNote(880), oc3: () => ocNote(987.77), oc4: () => ocNote(1174.66),
    secreto: () => seq('G5:1 F#5:1 D#5:1 A4:1 G#4:1 E5:1 G#5:1 C6:3', { bpm: 400, vol: 0.16, wave: 'square' }),
    cofre: () => { const t = ac.currentTime; tone(220, t, 0.25, { wave: 'square', vol: 0.12, slide: 2 }); },
    objeto: () => seq('A4:1 A#4:1 B4:1 C5:4', { bpm: 300, vol: 0.18, wave: 'square' }),
    // Mario Kart
    mkBeep: () => { const t = ac.currentTime; tone(523.25, t, 0.25, { wave: 'square', vol: 0.15 }); },
    mkGo: () => { const t = ac.currentTime; tone(1046.5, t, 0.6, { wave: 'square', vol: 0.15 }); },
    caja: () => seq('C6:1 E6:1 G6:1 C7:2', { bpm: 600, vol: 0.12 }),
    turbo: () => { const t = ac.currentTime; tone(180, t, 0.6, { wave: 'sawtooth', vol: 0.12, slide: 3 }); noise(t, 0.4, 0.08, 1500); },
    resbala: () => { const t = ac.currentTime; tone(900, t, 0.5, { wave: 'square', vol: 0.1, slide: 0.3 }); noise(t, 0.3, 0.1, 2000); },
    lanza: () => { const t = ac.currentTime; tone(300, t, 0.15, { wave: 'square', vol: 0.12, slide: 2.5 }); },
    rayo: () => { const t = ac.currentTime; noise(t, 0.5, 0.25, 3000); tone(1600, t, 0.4, { wave: 'sawtooth', vol: 0.1, slide: 0.2 }); },
    estrella: () => seq('C6:1 C6:1 C6:1 D6:1 C6:1 C6:1 C6:1 D6:1', { bpm: 600, vol: 0.12, wave: 'square' }),
    mkMeta: () => seq('G5:1 C6:1 E6:1 G6:2 E6:1 G6:4', { bpm: 360, vol: 0.16 }),
    // Luigi
    clic: () => { const t = ac.currentTime; tone(1200, t, 0.03, { wave: 'square', vol: 0.15 }); tone(600, t + 0.05, 0.03, { wave: 'square', vol: 0.12 }); },
    buh: () => { const t = ac.currentTime; tone(520, t, 0.5, { wave: 'triangle', vol: 0.2, slide: 0.5 }); },
    jiji: () => seq('A6:1 F6:1 A6:1 F6:1 A6:1', { bpm: 900, vol: 0.06, wave: 'triangle' }),
    aspira: () => { const t = ac.currentTime; noise(t, 0.8, 0.12, 2500); tone(200, t, 0.8, { wave: 'sawtooth', vol: 0.06, slide: 3 }); },
    pop: () => { const t = ac.currentTime; tone(880, t, 0.08, { wave: 'square', vol: 0.15, slide: 2 }); },
    // Bowser
    genial: () => seq('C6:1 E6:1 G6:1 C7:2', { bpm: 900, vol: 0.12, wave: 'square' }),
    rugido: () => { const t = ac.currentTime; noise(t, 0.6, 0.18, 200); tone(110, t, 0.6, { wave: 'sawtooth', vol: 0.12, slide: 0.6 }); },
    fuego: () => { const t = ac.currentTime; noise(t, 0.7, 0.14, 900); },
    ay: () => { const t = ac.currentTime; tone(700, t, 0.25, { wave: 'square', vol: 0.12, slide: 0.4 }); },
    fall: () => { const t = ac.currentTime; tone(1800, t, 0.6, { wave: 'triangle', vol: 0.12, slide: 0.25 }); }
  };
  function sfx(name) {
    if (!name || !ac || muted) return;
    if (buffers[name]) return playBuf(name);
    SFX[name] && SFX[name]();
  }
  function hasSfx(name) { return !!(CONFIG.sonidos || {})[name]; }
  // Sonido en bucle (motor, aspirar...). Devuelve un mando con rate(), vol() y stop(); si no hay archivo, no suena nada.
  function loop(name, { vol = 1, rate = 1 } = {}) {
    const nada = { rate() { }, vol() { }, stop() { } };
    if (!ac || !buffers[name]) return nada;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buffers[name]; s.loop = true; s.playbackRate.value = rate; const gan = buffers[name].gan; g.gain.value = vol * gan;
    s.connect(g); g.connect(sfxGain); s.start();
    let parado = false;
    return {
      rate(r) { if (!parado) s.playbackRate.setTargetAtTime(r, ac.currentTime, 0.08); },
      vol(v) { if (!parado) g.gain.setTargetAtTime(v * gan, ac.currentTime, 0.08); },
      stop(fade = 0.15) { if (parado) return; parado = true; g.gain.setTargetAtTime(0, ac.currentTime, fade / 3); try { s.stop(ac.currentTime + fade + 0.05); } catch (e) { } }
    };
  }
  function playBuf(name, vol = 1) {
    const s = ac.createBufferSource(); s.buffer = buffers[name];
    const g = ac.createGain(); g.gain.value = vol * buffers[name].gan; s.connect(g); g.connect(sfxGain); s.start();
  }

  // ---------- Voces "animalés" y de diálogo ----------
  // Cada carácter suena como una sílaba corta; el tono depende de la vocal.
  const VOW = { a: 0, e: 3, i: 7, o: -2, u: -4, á: 1, é: 4, í: 8, ó: -1, ú: -3 };
  // ---------- Animalés de verdad (Animal Crossing) ----------
  // assets/sonidos/animales.mp3: las 71 sílabas grabadas del juego (voz de chica), en el orden del silabario japonés,
  // cada una en una casilla de 0,25 s. El texto catalán se convierte en sílabas "a la japonesa" y suena una por sílaba.
  const VOC = { a: 0, i: 1, u: 2, e: 3, o: 4 };
  const FILA = { '': 0, k: 5, s: 10, t: 15, n: 20, h: 25, m: 30, r: 38, g: 46, z: 51, d: 56, b: 61, p: 66 };
  const ES_VOCAL = c => 'aeiou'.includes(c);
  function plana(c) { if (c === 'ç') return 's'; if (c === 'ñ') return 'n'; return (c || '').normalize('NFD')[0] || ''; }
  // Casilla de la sílaba que acaba en la letra txt[i], o -1 si en esta letra no suena nada
  function silaba(txt, i) {
    const L = k => plana((txt[k] || '').toLowerCase()), c = L(i), sig = L(i + 1);
    if (!/[a-z]/.test(c)) return -1;
    if (!ES_VOCAL(c)) {
      if (ES_VOCAL(sig) || (c === sig)) return -1;              // suena con la vocal que viene
      if (c === 'n' && !/[a-z]/.test(sig)) return 45;           // "n" final: ん
      if (c === 's' && !/[a-z]/.test(sig)) return 12;           // "s" final: す
      return -1;
    }
    if (c === 'u' && /[qg]/.test(L(i - 1)) && /[ei]/.test(sig)) return -1;   // que, qui, gue, gui
    if (ES_VOCAL(L(i - 1)) && !(L(i - 1) === 'u' && /[qg]/.test(L(i - 2)))) return VOC[c];
    let j = i - 1; if (L(j) === 'u' && /[qg]/.test(L(j - 1))) j--;
    let o = L(j), o2 = L(j - 1);
    if (o === 'h') { if (o2 === 'c') o = 'ch'; else return VOC[c]; }
    if (o === 'y' && o2 === 'n') o = 'ny';
    if (o === 'l' && o2 === 'l') o = 'll';
    if (o === 'x' && o2 === 't') o = 'tx';
    if (!/[a-z]/.test(o) || o === 'ch' && false) return VOC[c];
    const v = VOC[c];
    switch (o) {
      case 'c': return /[ei]/.test(c) ? FILA.s + v : FILA.k + v;
      case 'g': return /[ei]/.test(c) ? FILA.z + v : FILA.g + v;
      case 'j': case 'z': case 'tx': return FILA.z + v;
      case 'k': case 'q': return FILA.k + v;
      case 's': case 'x': return FILA.s + v;
      case 't': case 'ch': return FILA.t + v;
      case 'd': return FILA.d + v;
      case 'n': case 'ny': return FILA.n + v;
      case 'm': return FILA.m + v;
      case 'f': return FILA.h + v;
      case 'l': case 'r': return FILA.r + v;
      case 'b': case 'v': return FILA.b + v;
      case 'p': return FILA.p + v;
      case 'y': case 'll': return c === 'a' ? 35 : c === 'u' ? 36 : c === 'o' ? 37 : v;
      case 'w': return c === 'o' ? 44 : c === 'a' ? 43 : v;
      default: return v;
    }
  }
  function voice(ch, kind = 'canela', txt, i) {
    if (!ac || muted) return;
    const c = ch.toLowerCase();
    if (!/[a-zà-öø-ÿ0-9]/.test(c)) return;
    const t = ac.currentTime;
    if (kind === 'canela' && buffers.animales) {
      const n = txt ? silaba(txt, i) : VOC[plana(c)] ?? -1;
      if (n < 0) return;
      const s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = buffers.animales; s.playbackRate.value = 1.12 + Math.random() * 0.12;
      g.gain.setValueAtTime(1, t); g.gain.setValueAtTime(1, t + 0.1); g.gain.linearRampToValueAtTime(0, t + 0.13);
      s.connect(g); g.connect(sfxGain); s.start(t, n * 0.25 + 0.035, 0.17);
    } else if (kind === 'canela') {
      const base = 620 * Math.pow(2, ((VOW[c] ?? ((c.charCodeAt(0) * 7) % 9 - 3)) + (Math.random() * 2 - 1)) / 12);
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(base * 1.15, t); o.frequency.exponentialRampToValueAtTime(base, t + 0.05);
      f.type = 'bandpass'; f.frequency.value = 1400 + (VOW[c] ?? 0) * 90; f.Q.value = 2.5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.006); g.gain.exponentialRampToValueAtTime(0.01, t + 0.07);
      o.connect(f); f.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.08);
    } else if (kind === 'estela') {
      tone(880 * Math.pow(2, ((VOW[c] ?? 2) / 24)), t, 0.03, { wave: 'sine', vol: 0.08, decay: true, release: 0.08 });
    } else {
      tone(700, t, 0.015, { wave: 'square', vol: 0.05 });
    }
  }

  // ---------- Música grabada (CONFIG.musica) ----------
  // Se descarga y decodifica al sonar por primera vez. Solo se guardan unas pocas
  // decodificadas a la vez, porque cada canción ocupa bastante memoria en el móvil.
  const fileBufs = new Map(), fileLoads = {};
  const MAX_BUFS = 4;
  function fileUrl(id) { return (CONFIG.musica || {})[id]; }
  function getFile(id) {
    if (fileBufs.has(id)) { const b = fileBufs.get(id); fileBufs.delete(id); fileBufs.set(id, b); return Promise.resolve(b); }
    if (fileLoads[id]) return fileLoads[id];
    fileLoads[id] = fetch(fileUrl(id))
      .then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
      .then(ab => new Promise((ok, ko) => ac.decodeAudioData(ab, ok, ko)))
      .then(b => {
        fileBufs.set(id, nivelar(b, NIVEL_MUSICA));
        while (fileBufs.size > MAX_BUFS) fileBufs.delete(fileBufs.keys().next().value);
        return b;
      })
      .catch(() => null)
      .finally(() => { delete fileLoads[id]; });
    return fileLoads[id];
  }
  function startFile(m, file, loop, onEnd) {
    getFile(file).then(buf => {
      if (music !== m) return;
      if (!buf) { if (loop) startSynth(m); else onEnd && onEnd(); return; }
      const s = ac.createBufferSource(); s.buffer = buf; s.loop = loop;
      const n = ac.createGain(); n.gain.value = buf.gan; s.connect(n); n.connect(m.g); s.start();
      if (!loop) s.onended = () => { if (music === m) { music = null; onEnd && onEnd(); } };
      m.src = s;
    });
  }

  // ---------- Música en bucle ----------
  // Si hay archivo en CONFIG.musica suena la grabación; si no, el sintetizador.
  function playMusic(id) {
    if (!ac) return;
    if (music && music.id === id) return;
    stopMusic();
    const g = ac.createGain(); g.gain.value = 1; g.connect(musicGain);
    const m = { id, g, timer: null, src: null };
    music = m;
    if (fileUrl(id)) startFile(m, id, true); else startSynth(m);
  }
  // Música corta que suena una vez (victorias). Corta la música que hubiera.
  // Si no hay archivo, toca el efecto sintetizado `fallback` y deja la música como estaba.
  function jingle(id, fallback, onEnd) {
    if (!ac) return;
    if (!fileUrl(id)) { if (typeof fallback === 'function') fallback(); else sfx(fallback); return; }
    stopMusic(0.2);
    const g = ac.createGain(); g.gain.value = 1; g.connect(musicGain);
    const m = { id: 'jingle:' + id, g, timer: null, src: null };
    music = m;
    startFile(m, id, false, onEnd);
  }
  function hasMusic(id) { return !!fileUrl(id); }

  // Secuenciador con anticipación. tracks: [{notes:"...", wave, vol, decay}], bpm
  function startSynth(m) {
    const def = MUSIC[m.id]; if (!def) return;
    const step = 60 / def.bpm / 2;
    const tracks = def.tracks.map(tr => {
      const ev = []; let t = 0;
      for (const tok of tr.notes.trim().split(/\s+/)) {
        const [n, l = '1'] = tok.split(':'); const len = parseFloat(l) * step;
        if (n !== '-') ev.push([t, n, len]); t += len;
      }
      return { ...tr, ev, len: t };
    });
    const loopLen = Math.max(...tracks.map(t => t.len));
    const g = m.g; m.start = ac.currentTime + 0.1;
    let k = 0;
    m.timer = setInterval(() => {
      const ahead = ac.currentTime + 0.6;
      while (m.start + k * loopLen < ahead) {
        const base = m.start + k * loopLen;
        for (const tr of tracks) for (const [t, n, len] of tr.ev)
          for (const nn of n.split('+')) tone(freq(nn), base + t, len * (tr.ratio || 0.85), { wave: tr.wave || 'square', vol: tr.vol || 0.15, out: g, decay: tr.decay, release: tr.release || 0.05 });
        k++;
      }
    }, 150);
  }
  function stopMusic(fade = 0.3) {
    if (!music || !ac) { music = null; return; }
    const m = music; music = null;
    clearInterval(m.timer);
    m.g.gain.setValueAtTime(m.g.gain.value, ac.currentTime);
    m.g.gain.linearRampToValueAtTime(0, ac.currentTime + fade);
    if (m.src) { m.src.onended = null; try { m.src.stop(ac.currentTime + fade + 0.05); } catch (e) { } }
    setTimeout(() => m.g.disconnect(), fade * 1000 + 1500);
  }

  // Melodías originales "al estilo de" cada mundo (no son las canciones de los juegos)
  const MUSIC = {
    // Plaza tranquila, tarde de diciembre
    plaza: {
      bpm: 104, tracks: [
        { wave: 'triangle', vol: 0.22, notes: 'E5:2 G5:1 A5:1 G5:2 E5:2 D5:2 E5:1 G5:1 C5:4 E5:2 G5:1 A5:1 C6:2 A5:2 G5:4 -:4 A5:2 C6:1 A5:1 G5:2 E5:2 F5:2 E5:1 D5:1 C5:4 D5:2 E5:1 D5:1 C5:2 A4:2 C5:4 -:4' },
        { wave: 'square', vol: 0.06, ratio: 0.5, notes: 'C3:2 G3:2 C4:2 G3:2 A2:2 E3:2 A3:2 E3:2 F2:2 C3:2 F3:2 C3:2 G2:2 D3:2 G3:2 D3:2 C3:2 G3:2 C4:2 G3:2 A2:2 E3:2 A3:2 E3:2 F2:2 C3:2 G2:2 D3:2 C3:2 G3:2 C3:4' }
      ]
    },
    // Observatorio en el espacio: vals de arpas
    espacio: {
      bpm: 120, tracks: [
        { wave: 'sine', vol: 0.18, decay: true, ratio: 2.5, release: 0.6, notes: 'G5:6 -:6 B5:3 A5:3 -:6 G5:3 D5:3 -:6 E5:6 -:6 G5:6 -:6 B5:3 D6:3 -:6 C6:6 B5:6 A5:6 -:6' },
        { wave: 'triangle', vol: 0.09, decay: true, ratio: 1.5, release: 0.3, notes: 'G3:2 D4:2 B4:2 D4:2 B4:2 D4:2 E3:2 B3:2 G4:2 B3:2 G4:2 B3:2 C3:2 G3:2 E4:2 G3:2 E4:2 G3:2 D3:2 A3:2 F#4:2 A3:2 F#4:2 A3:2 G3:2 D4:2 B4:2 D4:2 B4:2 D4:2 E3:2 B3:2 G4:2 B3:2 G4:2 B3:2 A2:2 E3:2 C4:2 E3:2 C4:2 E3:2 D3:2 A3:2 F#4:2 A3:2 D4:2 F#3:2' }
      ]
    },
    // Pradera alegre y saltarina (original, al estilo de Dream Land)
    kirby: {
      bpm: 150, tracks: [
        { wave: 'square', vol: 0.12, ratio: 0.7, notes: 'C5:1 E5:1 G5:2 E5:1 G5:1 A5:2 G5:1 E5:1 C5:2 D5:2 E5:1 D5:1 C5:1 D5:1 E5:2 C5:2 -:2 F5:1 A5:1 C6:2 A5:1 C6:1 D6:2 C6:1 A5:1 F5:2 G5:2 A5:1 G5:1 E5:1 D5:1 C5:4 -:2' },
        { wave: 'triangle', vol: 0.18, ratio: 0.6, notes: 'C3:2 G3:2 C3:2 G3:2 A2:2 E3:2 A2:2 E3:2 F2:2 C3:2 G2:2 D3:2 C3:2 G3:2 C3:2 -:2 F2:2 C3:2 F2:2 C3:2 D3:2 A3:2 D3:2 A3:2 G2:2 D3:2 G2:2 B2:2 C3:2 G2:2 C3:4' }
      ]
    },
    // Combate salvaje (original, al estilo de los combates de Hoenn)
    pokemon: {
      bpm: 168, tracks: [
        { wave: 'square', vol: 0.1, ratio: 0.8, notes: 'E5:1 E5:1 -:1 E5:1 G5:2 E5:1 D5:1 C5:2 D5:2 E5:4 -:2 A4:1 C5:1 E5:2 D5:1 C5:1 B4:2 C5:2 D5:4 -:2 E5:1 G5:1 A5:2 G5:1 E5:1 D5:2 E5:2 C5:4 B4:2 A4:2 B4:2 C5:2 D5:2 E5:4 -:2' },
        { wave: 'triangle', vol: 0.18, ratio: 0.5, notes: 'A2:1 A3:1 A2:1 A3:1 A2:1 A3:1 A2:1 A3:1 F2:1 F3:1 F2:1 F3:1 G2:1 G3:1 G2:1 G3:1 A2:1 A3:1 A2:1 A3:1 A2:1 A3:1 A2:1 A3:1 F2:1 F3:1 F2:1 F3:1 G2:1 G3:1 G2:1 G3:1 A2:1 A3:1 A2:1 A3:1 F2:1 F3:1 F2:1 F3:1 G2:1 G3:1 G2:1 G3:1 E2:1 E3:1 E2:1 E3:1 A2:1 A3:1 A2:1 A3:1 G2:1 G3:1 G2:1 G3:1 -:2' }
      ]
    },
    // Casa de Link (original, tranquila, en compás de vals)
    zelda: {
      bpm: 132, tracks: [
        { wave: 'triangle', vol: 0.16, ratio: 0.9, notes: 'D5:2 F#5:1 A5:3 G5:2 F#5:1 E5:3 D5:2 E5:1 F#5:2 A5:1 B5:3 A5:3 G5:2 B5:1 D6:3 C#6:2 B5:1 A5:3 G5:2 F#5:1 E5:2 C#5:1 D5:6' },
        { wave: 'square', vol: 0.05, ratio: 0.5, notes: 'D3:1 A3:1 F#3:1 D3:1 A3:1 F#3:1 A2:1 E3:1 C#3:1 A2:1 E3:1 C#3:1 D3:1 A3:1 F#3:1 G2:1 D3:1 B2:1 D3:1 A3:1 F#3:1 G2:1 D3:1 B2:1 G2:1 D3:1 B2:1 A2:1 E3:1 C#3:1 A2:1 E3:1 C#3:1 D3:1 A3:1 F#3:1 D3:1 A3:1 F#3:1' }
      ]
    },
    // Circuito (original, rápida y alegre)
    mariokart: {
      bpm: 176, tracks: [
        { wave: 'square', vol: 0.09, ratio: 0.7, notes: 'C5:1 E5:1 G5:1 C6:1 B5:2 G5:2 A5:1 G5:1 E5:1 C5:1 D5:4 F5:1 A5:1 C6:1 F6:1 E6:2 C6:2 D6:1 C6:1 A5:1 F5:1 G5:4 E5:1 G5:1 C6:2 B5:1 A5:1 G5:2 F5:1 E5:1 D5:2 G5:2 C5:4 -:4' },
        { wave: 'triangle', vol: 0.18, ratio: 0.5, notes: 'C3:1 C4:1 G3:1 C4:1 C3:1 C4:1 G3:1 C4:1 A2:1 A3:1 E3:1 A3:1 G2:1 G3:1 D3:1 G3:1 F2:1 F3:1 C3:1 F3:1 F2:1 F3:1 C3:1 F3:1 D3:1 D4:1 A3:1 D4:1 G2:1 G3:1 D3:1 G3:1 C3:1 C4:1 G3:1 C4:1 A2:1 A3:1 E3:1 A3:1 F2:1 F3:1 G2:1 G3:1 C3:1 G3:1 C4:1 -:1' }
      ]
    },
    // Mansión (original, de puntillas y en menor)
    // Final (original, nana de caja de música)
    final: {
      bpm: 84, tracks: [
        { wave: 'triangle', vol: 0.2, ratio: 0.8, notes: 'E5:2 G5:1 C6:3 B5:1 A5:1 G5:2 E5:1 F5:3 -:1 D5:2 F5:1 B5:3 A5:1 G5:1 F5:2 D5:1 E5:3 -:1 C5:2 E5:1 A5:3 G5:1 F5:1 E5:2 C5:1 D5:2 G5:1 C6:4 -:2' },
        { wave: 'sine', vol: 0.12, ratio: 0.9, notes: 'C3:3 G3:3 C3:3 G3:3 F2:3 C3:3 G2:3 D3:3 A2:3 E3:3 F2:3 C3:3 G2:3 G2:3 C3:6' }
      ]
    },
    // Combate (original, en menor y con prisa)
    bowser: {
      bpm: 150, tracks: [
        { wave: 'square', vol: 0.07, ratio: 0.5, notes: 'A4:1 C5:1 E5:1 A5:1 G#5:2 E5:2 F5:1 E5:1 D5:1 C5:1 B4:2 E4:2 A4:1 C5:1 E5:1 A5:1 B5:2 G#5:2 A5:1 G5:1 F5:1 E5:1 D#5:2 E5:2' },
        { wave: 'triangle', vol: 0.18, ratio: 0.7, notes: 'A2:1 A3:1 A2:1 A3:1 A2:1 A3:1 A2:1 A3:1 F2:1 F3:1 F2:1 F3:1 E2:1 E3:1 E2:1 E3:1 A2:1 A3:1 A2:1 A3:1 G#2:1 G#3:1 G#2:1 G#3:1 D2:1 D3:1 D2:1 D3:1 E2:1 E3:1 E2:1 E3:1' }
      ]
    },
    luigi: {
      bpm: 96, tracks: [
        { wave: 'triangle', vol: 0.16, ratio: 0.6, notes: 'E5:1 -:1 G5:1 -:1 F#5:1 D#5:1 E5:2 -:2 B4:1 C5:1 D#5:1 E5:1 F#5:2 -:2 E5:1 -:1 G5:1 -:1 A5:1 G5:1 F#5:1 E5:1 D#5:1 B4:1 E5:4 -:2' },
        { wave: 'square', vol: 0.04, ratio: 0.3, notes: 'E3:1 B3:1 E3:1 B3:1 E3:1 B3:1 E3:1 B3:1 C3:1 G3:1 C3:1 G3:1 B2:1 F#3:1 B2:1 F#3:1 E3:1 B3:1 E3:1 B3:1 A2:1 E3:1 A2:1 E3:1 B2:1 F#3:1 B2:1 F#3:1 E3:1 B3:1 E3:2' }
      ]
    },
    observatorio: {
      bpm: 96, tracks: [
        { wave: 'sine', vol: 0.15, decay: true, ratio: 2, release: 0.5, notes: 'D5:3 G5:3 B5:3 A5:6 G5:3 E5:3 G5:3 D5:6 -:3 C5:3 E5:3 G5:3 F#5:6 A5:3 G5:12' },
        { wave: 'triangle', vol: 0.08, decay: true, ratio: 1.6, release: 0.3, notes: 'G3:3 D4:3 B3:3 G3:3 D4:3 B3:3 E3:3 B3:3 G3:3 E3:3 B3:3 G3:3 C3:3 G3:3 E3:3 D3:3 A3:3 F#3:3 G3:3 D4:3 B3:3 G3:6 -:3' }
      ]
    }
  };

  function setMuted(v) { muted = v; localStorage.setItem('ep-mute', v ? '1' : '0'); if (master) master.gain.value = v ? 0 : 0.8; }

  window.AUDIO = { unlock, sfx, seq, tone, noise, voice, playMusic, stopMusic, jingle, hasMusic, hasSfx, loop, setMuted, get muted() { return muted; }, MUSIC };
})();
