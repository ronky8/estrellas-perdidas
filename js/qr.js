// Generador de códigos QR (modo byte, corrección de errores nivel M, versiones 1 a 10).
// Sin dependencias: funciona en el navegador (window.QR) y en Node (require).
// QR.make(texto) -> { size, get(x, y) } con true = módulo oscuro.
(function (root) {
  // Nivel M: codewords de corrección por bloque y número de bloques, versiones 1..10
  const ECC_M = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  const BLOCKS_M = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const FORMAT_M = 0; // bits de nivel: L=1, M=0, Q=3, H=2

  // ---- Campo de Galois GF(256) con polinomio 0x11D ----
  function gmul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; }
  function rsDivisor(deg) {
    const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++) {
      for (let j = 0; j < r.length; j++) { r[j] = gmul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      root = gmul(root, 0x02);
    }
    return r;
  }
  function rsRemainder(data, div) {
    const r = div.map(() => 0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); }
    return r;
  }

  const rawModules = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const dataCodewords = v => Math.floor(rawModules(v) / 8) - ECC_M[v - 1] * BLOCKS_M[v - 1];
  function alignPos(v) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2, size = v * 4 + 17, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6];
    for (let p = size - 7; r.length < n; p -= step) r.splice(1, 0, p);
    return r;
  }
  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  // Dibuja los patrones fijos; devuelve { m, fn } (módulos y mapa de módulos reservados)
  function base(v) {
    const size = v * 4 + 17, m = [], fn = [];
    for (let y = 0; y < size; y++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    const set = (x, y, d) => { m[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const ap = alignPos(v), n = ap.length;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ap[i] + dx, ap[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    drawFormat(m, fn, size, 0);
    if (v >= 7) {
      let rem = v; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const bits = (v << 12) | rem;
      for (let i = 0; i < 18; i++) { const d = bit(bits, i), a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, d); set(b, a, d); }
    }
    return { m, fn, size };
  }
  function formatBits(mask) {
    const data = (FORMAT_M << 3) | mask; let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }
  function drawFormat(m, fn, size, mask) {
    const bits = formatBits(mask), set = (x, y, d) => { m[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i <= 5; i++) set(8, i, bit(bits, i));
    set(8, 7, bit(bits, 6)); set(8, 8, bit(bits, 7)); set(7, 8, bit(bits, 8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(bits, i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(bits, i));
    set(8, size - 8, true);
  }
  const MASKS = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0
  ];
  // Orden de lectura en zigzag de los módulos de datos
  function* zigzag(size, fn) {
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fn[y][x]) yield [x, y];
      }
    }
  }
  function penalty(m, size) {
    let p = 0, dark = 0;
    for (let y = 0; y < size; y++) for (const horiz of [true, false]) {
      let run = 1;
      for (let i = 1; i <= size; i++) {
        const same = i < size && (horiz ? m[y][i] === m[y][i - 1] : m[i][y] === m[i - 1][y]);
        if (same) run++; else { if (run >= 5) p += 3 + run - 5; run = 1; }
      }
    }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (m[y][x]) dark++;
    const k = Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1;
    return p + Math.max(0, k) * 10;
  }

  function make(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 1;
    for (; v <= 10; v++) { const cap = dataCodewords(v) * 8, need = 4 + (v < 10 ? 8 : 16) + bytes.length * 8; if (need <= cap) break; }
    if (v > 10) throw new Error('Texto demasiado largo para el QR');
    // Flujo de bits
    const bb = [], push = (val, n) => { for (let i = n - 1; i >= 0; i--) bb.push((val >>> i) & 1); };
    push(4, 4); push(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => push(b, 8));
    const cap = dataCodewords(v) * 8;
    push(0, Math.min(4, cap - bb.length)); push(0, (8 - bb.length % 8) % 8);
    for (let pad = 0xEC; bb.length < cap; pad ^= 0xEC ^ 0x11) push(pad, 8);
    const data = []; for (let i = 0; i < bb.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bb[i + j]; data.push(b); }
    // Bloques con corrección y entrelazado
    const nb = BLOCKS_M[v - 1], ecl = ECC_M[v - 1], raw = Math.floor(rawModules(v) / 8);
    const nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(ecl), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const dat = data.slice(k, k + shortLen - ecl + (i < nShort ? 0 : 1)); k += dat.length;
      const ecc = rsRemainder(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(ecc));
    }
    const cw = [];
    for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ecl || j >= nShort) cw.push(b[i]); });
    // Colocación y máscara con menor penalización
    let best = null;
    for (let mask = 0; mask < 8; mask++) {
      const { m, fn, size } = base(v); let i = 0;
      for (const [x, y] of zigzag(size, fn)) { if (i < cw.length * 8) m[y][x] = bit(cw[i >>> 3], 7 - (i & 7)); i++; }
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[mask](x, y)) m[y][x] = !m[y][x];
      drawFormat(m, fn, size, mask);
      const p = penalty(m, size);
      if (!best || p < best.p) best = { p, m, size, v, mask };
    }
    return { size: best.size, version: best.v, mask: best.mask, modules: best.m, get: (x, y) => best.m[y][x] };
  }

  // Comprobación independiente: lee el QR generado como lo haría un lector y verifica formato, corrección y contenido.
  function check(q, text) {
    const { size, modules: m, version: v } = q, fnMap = base(v).fn;
    let f = 0; for (let i = 0; i <= 5; i++) f |= (m[i][8] ? 1 : 0) << i;
    f |= (m[7][8] ? 1 : 0) << 6; f |= (m[8][8] ? 1 : 0) << 7; f |= (m[8][7] ? 1 : 0) << 8;
    for (let i = 9; i < 15; i++) f |= (m[8][14 - i] ? 1 : 0) << i;
    let f2 = 0; for (let i = 0; i < 8; i++) f2 |= (m[8][size - 1 - i] ? 1 : 0) << i; for (let i = 8; i < 15; i++) f2 |= (m[size - 15 + i][8] ? 1 : 0) << i;
    if (f !== f2) return 'las dos copias del formato no coinciden';
    const raw = f ^ 0x5412, data = raw >>> 10; let rem = raw;
    for (let i = 14; i >= 10; i--) if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
    if (rem !== 0) return 'formato con BCH incorrecto';
    if ((data >>> 3) !== FORMAT_M) return 'nivel de corrección incorrecto';
    const mask = data & 7, bitsIn = [];
    for (const [x, y] of zigzag(size, fnMap)) bitsIn.push(m[y][x] !== MASKS[mask](x, y));
    const nb = BLOCKS_M[v - 1], ecl = ECC_M[v - 1], rawCw = Math.floor(rawModules(v) / 8), nShort = nb - rawCw % nb, shortLen = Math.floor(rawCw / nb);
    const cw = []; for (let i = 0; i + 8 <= bitsIn.length && cw.length < rawCw; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bitsIn[i + j]; cw.push(b); }
    const blocks = Array.from({ length: nb }, (_, j) => []);
    let k = 0;
    for (let i = 0; i < shortLen + 1; i++) for (let j = 0; j < nb; j++) { if (i === shortLen - ecl && j < nShort) continue; if (k < cw.length) blocks[j].push(cw[k++]); }
    let dataOut = [];
    for (let j = 0; j < nb; j++) {
      const b = blocks[j], dl = b.length - ecl;
      // síndromes: el bloque debe anularse en α^0..α^(ecl-1)
      let x = 1;
      for (let s = 0; s < ecl; s++) { let acc = 0; for (const c of b) acc = gmul(acc, x) ^ c; if (acc !== 0) return 'síndrome no nulo en el bloque ' + j; x = gmul(x, 2); }
      dataOut = dataOut.concat(b.slice(0, dl));
    }
    const bits = []; dataOut.forEach(b => { for (let i = 7; i >= 0; i--) bits.push((b >>> i) & 1); });
    const read = (p, n) => { let r = 0; for (let i = 0; i < n; i++) r = (r << 1) | bits[p + i]; return r; };
    if (read(0, 4) !== 4) return 'modo no es byte';
    const cl = v < 10 ? 8 : 16, len = read(4, cl), out = [];
    for (let i = 0; i < len; i++) out.push(read(4 + cl + i * 8, 8));
    const got = new TextDecoder().decode(new Uint8Array(out));
    return got === text ? 'ok' : 'contenido distinto: ' + got;
  }

  const QR = { make, check };
  if (typeof module !== 'undefined') module.exports = QR; else root.QR = QR;
})(typeof self !== 'undefined' ? self : this);
