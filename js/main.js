// Arranque. Parámetros de prueba (solo para capturas): ?escena=titulo|canela|estela|corte|estela2|observatorio|secreto&paso=N&t=S
(function () {
  const q = new URLSearchParams(location.search);
  const S = SCENES;
  let scene = new S.Title();
  const esc = q.get('escena'), paso = parseInt(q.get('paso') || '0'), t = parseFloat(q.get('t') || '0');
  if (q.has('hechas')) { const n = parseInt(q.get('hechas')); SAVE.data.intro = true; SAVE.data.hechas = Array.from({ length: n }, (_, k) => k); SAVE.data.actual = n; }
  if (esc === 'canela') scene = new S.IntroAC(paso);
  else if (esc === 'estela') scene = new S.IntroGalaxy('talk1', paso);
  else if (esc === 'corte') scene = new S.IntroGalaxy('cut', 0, t);
  else if (esc === 'estela2') scene = new S.IntroGalaxy('talk2', paso);
  else if (esc === 'mundo') { const fi = parseInt(q.get('fase') || '0'), Wd = WORLDS[CONFIG.fases[fi].id]; scene = new Wd(fi, { estado: q.get('estado') || undefined, x: q.has('x') ? parseFloat(q.get('x')) : undefined }); }
  else if (esc === 'codigo') { const fi = parseInt(q.get('fase') || '0'), Wd = WORLDS[CONFIG.fases[fi].id]; const wv = new Wd(fi, { estado: 'resuelto' }); scene = wv; setTimeout(() => wv.toCode(), 700); }
  else if (esc === 'fragmento') scene = new WORLD_KIT.FragmentGet(parseInt(q.get('fase') || '0'));
  else if (esc === 'final') scene = new S.Final(q.get('estado') || 'talk1', t, paso);
  else if (esc === 'creditos') scene = new S.Creditos(t ? t * 22 : 0);
  else if (esc === 'observatorio') scene = new S.Hub(q.has('primera'));
  ENGINE.preload(SPR.preloadList()).then(() => {
    ENGINE.start(scene);
    if (esc === 'secreto') ENGINE.push(new S.Secret());
    if (q.has('pista')) setTimeout(() => S.showHint(CONFIG.fases[SAVE.data.actual]?.pista || CONFIG.intro.pista), 50);
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !q.has('escena'))
    navigator.serviceWorker.register('sw.js').catch(() => { });
})();
