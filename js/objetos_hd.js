'use strict';
// =====================================================================
//  OBJETOS EN ALTA RESOLUCIÓN: todo lo que lanzan los luchadores.
//  Cada objeto se dibuja a su tamaño real en pantalla (sin ampliar
//  píxeles gordos), con volumen: una luz arriba a la izquierda, rampas
//  de 4 o 5 colores, tramado entre tonos, brillos y contorno oscuro.
//  Se dibujan una sola vez y se guardan.
// =====================================================================

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function elip(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); }
function poli(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
function pxl(g, x, y, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); }

function mascaraDe(w, h, forma) {
  const t = lienzo(w, h), tg = t.getContext('2d');
  tg.fillStyle = '#fff'; tg.strokeStyle = '#fff';
  forma(tg);
  const a = tg.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = a[i * 4 + 3] > 110 ? 1 : 0;
  return m;
}

// Distancia de cada píxel de la máscara al borde (para dar volumen a cualquier forma)
function distanciaBorde(m, w, h) {
  const D = 1.4142, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = m[i] ? 1e6 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!d[i]) continue;
    d[i] = Math.min(d[i], x > 0 ? d[i - 1] + 1 : 1, y > 0 ? d[i - w] + 1 : 1,
      x > 0 && y > 0 ? d[i - w - 1] + D : D, x < w - 1 && y > 0 ? d[i - w + 1] + D : D);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!d[i]) continue;
    d[i] = Math.min(d[i], x < w - 1 ? d[i + 1] + 1 : 1, y < h - 1 ? d[i + w] + 1 : 1,
      x < w - 1 && y < h - 1 ? d[i + w + 1] + D : D, x > 0 && y < h - 1 ? d[i + w - 1] + D : D);
  }
  return d;
}

// Pinta una forma con volumen. ramp va de oscuro a claro.
// op: R (redondez en píxeles), cil / cilH (cilindro vertical u horizontal), brillo (color del reflejo),
//     borde (false = sin línea oscura interior), textura(x, y) suma luz, luz [x, y, z], amb (luz ambiente)
function volumen(g, w, h, forma, ramp, op = {}) {
  const m = mascaraDe(w, h, forma), d = distanciaBorde(m, w, h);
  let R = op.R;
  if (!R) { let mx = 0; for (let i = 0; i < w * h; i++) if (m[i] && d[i] > mx) mx = d[i]; R = Math.max(1, mx * (op.redondez || 1)); }
  const H = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) if (m[i]) { const u = Math.min(d[i], R) / R; H[i] = Math.sqrt(Math.max(0, 1 - (1 - u) * (1 - u))); }
  let [lx, ly, lz] = op.luz || [-0.55, -0.65, 0.52];
  const ln = Math.hypot(lx, ly, lz); lx /= ln; ly /= ln; lz /= ln;
  // tramos de cada fila (cilindro vertical) y columna (cilindro horizontal)
  const filaI = new Int16Array(h).fill(-1), filaD = new Int16Array(h), colA = new Int16Array(w).fill(-1), colB = new Int16Array(w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) {
    if (filaI[y] < 0) filaI[y] = x; filaD[y] = x;
    if (colA[x] < 0) colA[x] = y; colB[x] = y;
  }
  const img = g.getImageData(0, 0, w, h), px = img.data, cols = ramp.map(hexRGB), n = ramp.length;
  const amb = op.amb ?? 0.18, tram = op.tramado ?? 0.55, brillo = op.brillo ? hexRGB(op.brillo) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!m[i]) continue;
    let nx, ny, nz;
    if (op.cil) { const c = (filaI[y] + filaD[y]) / 2, s = Math.max(1, (filaD[y] - filaI[y]) / 2 + 0.5); nx = (x - c) / s; ny = -0.15; nz = Math.sqrt(Math.max(0, 1 - nx * nx)); }
    else if (op.cilH) { const c = (colA[x] + colB[x]) / 2, s = Math.max(1, (colB[x] - colA[x]) / 2 + 0.5); ny = (y - c) / s; nx = -0.15; nz = Math.sqrt(Math.max(0, 1 - ny * ny)); }
    else {
      const hl = x > 0 && m[i - 1] ? H[i - 1] : 0, hr = x < w - 1 && m[i + 1] ? H[i + 1] : 0;
      const hu = y > 0 && m[i - w] ? H[i - w] : 0, hd = y < h - 1 && m[i + w] ? H[i + w] : 0;
      nx = (hl - hr) * R * 0.5; ny = (hu - hd) * R * 0.5; nz = 1;
    }
    const nn = Math.hypot(nx, ny, nz) || 1;
    const dot = Math.max(0, (nx * lx + ny * ly + nz * lz) / nn);
    let v = amb + (1 - amb) * dot;
    if (op.textura) v += op.textura(x, y);
    const b = (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
    let k = Math.max(0, Math.min(n - 1, Math.floor(v * n + b * tram)));
    if (op.borde !== false && d[i] <= 1) k = 0;
    const c = brillo && dot > (op.umbral || 0.965) && d[i] > 1 ? brillo : cols[k];
    px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

// Biselado de una caja: luz arriba e izquierda, sombra abajo y derecha
function bisel(g, x, y, w, h, k = 2) {
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y, w, k); g.fillRect(x, y, k, h);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y + h - k, w, k); g.fillRect(x + w - k, y, k, h);
}

const HD = (() => {
  const cache = new Map();
  function hecho(clave, w, h, pinta) {
    let c = cache.get(clave);
    if (!c) { c = lienzo(w, h); pinta(c.getContext('2d'), w, h, c); cache.set(clave, c); }
    return c;
  }
  const PIEL = ['#a86040', '#d08860', '#eeb088', '#ffd4b0', '#fff0e0'];
  const ACERO = ['#24242c', '#44444e', '#6c6c7a', '#9c9cac', '#d4d4e2'];
  const CHOCO = ['#1a0a04', '#361808', '#562a10', '#7a401e', '#a86232'];

  // --- Fernando ---
  const aceituna = () => hecho('aceituna', 22, 18, (g, w, h, c) => {
    volumen(g, w, h, t => elip(t, 11, 10, 9, 6.4, -0.25), ['#18220a', '#2c4014', '#466022', '#668636', '#92b25a'], { brillo: '#e4f4b0', borde: false });
    rect(g, 10, 1, 2, 3, '#5a3a1a'); pxl(g, 11, 1, '#8a6030');
    pxl(g, 14, 12, '#2c4014'); pxl(g, 15, 11, '#2c4014');
    contorno(c);
  });

  // --- Valero: bloques de Minecraft con el doble de detalle ---
  const bloque = (v) => hecho('bloque' + v, 44, 44, (g, w, h, c) => {
    const P = {
      tierra: ['#5e3a18', '#74481f', '#8b5a2b', '#9c6a3a'], piedra: ['#5a5a5a', '#727272', '#8a8a8a', '#a2a2a2'],
      madera: ['#6e4a22', '#946a38', '#b0844c', '#c29558'], diamante: ['#5a5a5a', '#727272', '#8a8a8a', '#a2a2a2'],
    }[v];
    const rnd = azar(v.length * 977 + 13), hierba = [];
    for (let x = 0; x < 20; x++) hierba.push(3 + Math.floor(rnd() * 3));
    const gemas = [[4, 4], [5, 4], [4, 5], [12, 6], [13, 6], [13, 7], [7, 12], [8, 12], [8, 13], [15, 14], [14, 15], [15, 15], [3, 16], [10, 9]];
    for (let ty = 0; ty < 20; ty++) for (let tx = 0; tx < 20; tx++) {
      let col = P[Math.floor(rnd() * 4)];
      if (v === 'tierra' && ty < hierba[tx]) col = ['#3a7a1c', '#4a8f26', '#5aa832', '#6cc03e'][Math.floor(rnd() * 4)];
      if (v === 'tierra' && ty === hierba[tx] && rnd() < 0.5) col = '#4a8f26';
      if (v === 'madera') { col = P[(Math.floor(rnd() * 2) + (tx % 7 === 3 ? 0 : 2))]; if (ty % 5 === 4) col = '#5a3a18'; if (ty % 5 === 0) col = '#c8a060'; }
      if (v === 'diamante' && gemas.some(([a, b]) => a === tx && b === ty)) col = ['#1a8a9a', '#2ac8d8', '#5ff0e8', '#d8fffc'][Math.floor(rnd() * 4)];
      rect(g, 2 + tx * 2, 2 + ty * 2, 2, 2, col);
    }
    bisel(g, 2, 2, 40, 40, 2);
    contorno(c);
  });

  const tnt = (blanco) => hecho('tnt' + blanco, 50, 50, (g, w, h, c) => {
    const rnd = azar(77);
    for (let x = 2; x < 48; x++) for (let y = 4; y < 48; y++) {
      let col = Math.floor((x - 2) / 5) % 2 ? '#b01e1e' : '#d62828';
      if (rnd() < 0.08) col = '#8a1414';
      pxl(g, x, y, col);
    }
    rect(g, 2, 19, 46, 15, '#f0ece0'); rect(g, 2, 19, 46, 1, '#bdb6a0'); rect(g, 2, 33, 46, 1, '#bdb6a0');
    for (let i = 0; i < 30; i++) pxl(g, 3 + rnd() * 44, 20 + rnd() * 12, '#dcd6c4');
    const t = textoCanvas('TNT', 2, '#1a1a1a', '');
    g.drawImage(t, Math.round(25 - t.width / 2), 19 - 7);
    bisel(g, 2, 4, 46, 44, 2);
    rect(g, 23, 0, 4, 5, '#6a6a6a'); rect(g, 24, 0, 1, 5, '#9a9a9a');
    contorno(c);
    if (blanco) { const s = silueta(c, '#ffffff'); g.clearRect(0, 0, w, h); g.drawImage(s, 0, 0); }
  });

  // --- Mila ---
  const olla = () => hecho('olla', 82, 68, (g, w, h, c) => {
    volumen(g, w, h, t => { t.fillRect(11, 22, 60, 36); elip(t, 41, 58, 30, 6); }, ACERO, { cil: true, brillo: '#ffffff', borde: false });
    volumen(g, w, h, t => { elip(t, 6, 32, 5, 3.5); elip(t, 76, 32, 5, 3.5); }, ['#0a0a0e', '#1e1e26', '#3a3a46', '#5a5a6a'], { borde: false });
    volumen(g, w, h, t => elip(t, 41, 21, 32, 6.5), ['#1a1a22', '#3a3a46', '#5c5c6c', '#8c8c9c', '#c4c4d4'], { cil: true, borde: false });
    // garbanzos y chorizo asomando por debajo de la tapa
    for (const [x, y, r] of [[18, 13, -0.2], [30, 12, 0.3], [50, 12, -0.4]]) { g.save(); g.translate(x, y); g.rotate(r); g.drawImage(tocinoPeq(), -6, -4); g.restore(); }
    volumen(g, w, h, t => elip(t, 64, 17, 4, 2.6, 0.3), ['#5a0a08', '#9a1a12', '#d0382a', '#f06a50'], { borde: false });
    volumen(g, w, h, t => elip(t, 41, 17, 29, 5), ACERO, { cil: true, brillo: '#ffffff', borde: false });
    volumen(g, w, h, t => elip(t, 41, 10, 5, 3.6), ['#0a0a0e', '#22222a', '#42424e', '#6a6a7a'], { borde: false });
    rect(g, 40, 12, 2, 3, '#2a2a32');
    // reflejos alargados en el cuerpo
    for (let y = 26; y < 54; y++) { if (y % 7 < 5) pxl(g, 22, y, '#e8e8f4'); pxl(g, 23, y, '#c4c4d4'); }
    contorno(c);
  });

  // Tocino: loncha con vetas de grasa blanca y carne rosada, y su corteza
  function pintaTocino(g, w, h, k) {
    const ramp = ['#7a2a24', '#b8484a', '#e07070', '#f4a0a0', '#ffd0cc'];
    volumen(g, w, h, t => t.fillRect(1 * k, 1 * k, w - 2 * k, h - 2 * k), ramp, { redondez: 0.4, borde: false });
    for (const [y0, gr] of [[0.28, 0.16], [0.62, 0.14]]) {   // vetas de grasa
      for (let x = Math.round(1 * k); x < w - 1 * k; x++) {
        const yy = Math.round(h * y0 + Math.sin(x * 0.5) * 0.8 * k), hh = Math.max(1, Math.round(h * gr));
        for (let d = 0; d < hh; d++) pxl(g, x, yy + d, d === 0 ? '#ffffff' : d === hh - 1 ? '#e8d8c8' : '#fff4ea');
      }
    }
    rect(g, 1 * k, 1 * k, w - 2 * k, Math.max(1, Math.round(1.4 * k)), '#a85a2a');   // corteza tostada
    rect(g, 1 * k, 1 * k, w - 2 * k, 1, '#d08040');
  }
  const tocinoPeq = () => hecho('tocinoP', 12, 8, (g, w, h, c) => { pintaTocino(g, w, h, 1); contorno(c); });
  const tocino = () => hecho('tocino', 22, 15, (g, w, h, c) => { pintaTocino(g, w, h, 1.6); contorno(c); });

  // Piezas de ajedrez (blancas o negras): peón, torre, caballo, alfil, reina y rey
  const ajedrez = (tipo, negra) => hecho('ajedrez' + tipo + negra, 30, 42, (g, w, h, c) => {
    const ramp = negra ? ['#06060a', '#18181e', '#2e2e38', '#4a4a58', '#7a7a8c'] : ['#a89a80', '#d4c8ae', '#ece4d0', '#faf6ea', '#ffffff'];
    const base = t => { elip(t, 15, 37, 12, 3.5); t.fillRect(4, 33, 22, 4); t.fillRect(7, 30, 16, 3); };
    const formas = {
      peon: t => { base(t); poli(t, [[10, 30], [12, 20], [18, 20], [20, 30]]); elip(t, 15, 19, 6, 2); elip(t, 15, 13, 5.5, 5.5); },
      torre: t => { base(t); t.fillRect(9, 12, 12, 18); t.fillRect(7, 6, 16, 7); },
      caballo: t => { base(t); poli(t, [[8, 30], [9, 20], [7, 16], [8, 10], [13, 4], [16, 3], [20, 6], [24, 11], [25, 15], [21, 16], [17, 13], [19, 20], [22, 30]]); },
      alfil: t => { base(t); poli(t, [[10, 30], [12, 20], [18, 20], [20, 30]]); elip(t, 15, 19, 6, 2); elip(t, 15, 12, 5, 7); elip(t, 15, 3.5, 1.8, 1.8); },
      reina: t => { base(t); poli(t, [[9, 30], [11, 15], [19, 15], [21, 30]]); poli(t, [[7, 15], [8, 6], [11, 11], [15, 4], [19, 11], [22, 6], [23, 15]]); },
      rey: t => { base(t); poli(t, [[9, 30], [11, 15], [19, 15], [21, 30]]); t.fillRect(8, 11, 14, 5); t.fillRect(13.5, 1, 3, 10); t.fillRect(10.5, 3.5, 9, 3); },
    };
    volumen(g, w, h, formas[tipo], ramp, { brillo: '#ffffff', borde: false, redondez: 0.7 });
    if (tipo === 'torre') for (const x of [10, 14, 18]) rect(g, x, 6, 2, 3, negra ? '#06060a' : '#a89a80');
    if (tipo === 'caballo') { pxl(g, 17, 8, negra ? '#ffffff' : '#141418'); for (let y = 6; y < 20; y += 2) pxl(g, 10, y, negra ? '#4a4a58' : '#a89a80'); }
    if (tipo === 'alfil') for (let i = 0; i < 4; i++) pxl(g, 13 + i, 10 + i, negra ? '#06060a' : '#a89a80');
    contorno(c);
  });

  const garbanzo = () => hecho('garbanzo', 13, 13, (g, w, h, c) => {
    volumen(g, w, h, t => elip(t, 6.5, 7, 4.8, 4.4), ['#6a4a1e', '#a07a40', '#c8a466', '#e6c88e', '#fae6b8'], { borde: false, brillo: '#fff8e0' });
    pxl(g, 3, 4, '#8a6a3a'); pxl(g, 2, 4, '#8a6a3a');
    contorno(c);
  });

  // Trompetilla de sordo de latón
  const trompetilla = () => hecho('trompetilla', 42, 26, (g, w, h, c) => {
    volumen(g, w, h, t => poli(t, [[2, 11], [24, 8.5], [39, 1], [39, 25], [24, 17.5], [2, 15]]), ['#5a3a08', '#9a6a18', '#d8a030', '#f8d060', '#fff4b8'], { cilH: true, brillo: '#ffffff', borde: false });
    volumen(g, w, h, t => elip(t, 38.5, 13, 2.6, 11.5), ['#2a1804', '#4a3008', '#7a5214', '#a87420'], { borde: false });
    rect(g, 1, 11, 3, 4, '#3a2408');
    contorno(c);
  });

  // --- Tere ---
  const fanta = () => hecho('fanta', 28, 42, (g, w, h, c) => {
    volumen(g, w, h, t => t.fillRect(4, 7, 20, 29), ['#7a2e00', '#b85000', '#e87000', '#ff9420', '#ffc060'], { cil: true, brillo: '#fff0c0', borde: false });
    volumen(g, w, h, t => { const y = (x) => 18 + Math.sin(x * 0.35) * 2; t.beginPath(); t.moveTo(4, y(4)); for (let x = 4; x <= 24; x++) t.lineTo(x, y(x)); for (let x = 24; x >= 4; x--) t.lineTo(x, y(x) + 8); t.closePath(); t.fill(); },
      ['#0e1e5a', '#1a3490', '#2e52c4', '#5a80e8', '#a8c4ff'], { cil: true, borde: false });
    for (let x = 6; x < 22; x++) pxl(g, x, Math.round(21 + Math.sin(x * 0.5) * 1.5), '#ffffff');
    volumen(g, w, h, t => elip(t, 19, 14, 3.5, 1.8, -0.6), ['#1e5a10', '#2e8a1e', '#4ab830', '#86e060'], { borde: false });
    volumen(g, w, h, t => { elip(t, 14, 7, 10.5, 3.2); }, ['#4a4a54', '#7a7a88', '#a8a8b8', '#d0d0dc', '#f4f4fa'], { cil: true, borde: false });
    volumen(g, w, h, t => elip(t, 14, 6.5, 7.5, 2), ['#5a5a66', '#8a8a98', '#b4b4c4'], { borde: false });
    rect(g, 12, 5, 5, 2, '#d8d8e4'); rect(g, 13, 5, 3, 1, '#5a5a66');
    volumen(g, w, h, t => { t.fillRect(5, 35, 18, 3); elip(t, 14, 38, 9, 1.8); }, ['#4a4a54', '#7a7a88', '#a8a8b8', '#d0d0dc'], { cil: true, borde: false });
    contorno(c);
  });

  const marisco = (tipo, k = 1) => hecho('marisco' + tipo + 'x' + k, Math.round(42 * k), Math.round(30 * k), (g, w, h, c) => {
    if (tipo === 0) { // gamba curvada
      const cx = 21 * k, cy = 15 * k, R = 9 * k, pts = [];
      for (let i = 0; i <= 26; i++) { const t = i / 26, a = Math.PI * (1.08 - 1.22 * t); pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a) * 0.95, (6.4 - 4.2 * t) * k, a]); }
      const ramp = ['#7a1a10', '#b8341e', '#e85a36', '#ff8a5e', '#ffbc98'];
      // cola en abanico
      const [tx, ty] = pts[26];
      volumen(g, w, h, t => poli(t, [[tx, ty], [tx + 6 * k, ty - 5 * k], [tx + 8 * k, ty + 1 * k], [tx + 4 * k, ty + 5 * k]]), ['#8a2a16', '#d04a2a', '#ff7a50', '#ffb090'], { borde: false });
      volumen(g, w, h, t => pts.forEach(([x, y, r]) => elip(t, x, y, r, r)), ramp, { brillo: '#ffe4d0', borde: false });
      // segmentos del caparazón
      for (const i of [6, 10, 14, 18, 22]) {
        const [x, y, r, a] = pts[i], nx = Math.cos(a), ny = Math.sin(a);
        for (let s = -r * 0.85; s <= r * 0.85; s += 0.5) pxl(g, x + nx * s, y + ny * s, '#a02a18');
      }
      // patitas, ojo y antenas
      for (const i of [4, 7, 10, 13]) { const [x, y, r, a] = pts[i]; trazo(g, x - Math.cos(a) * r, y - Math.sin(a) * r, x - Math.cos(a) * (r + 3 * k), y - Math.sin(a) * (r + 3 * k) + 1, 0.4 * k, '#e86040'); }
      const [hx, hy] = pts[0];
      disco(g, hx + 1 * k, hy - 2.5 * k, 1.3 * k, '#140808'); pxl(g, hx + 0.6 * k, hy - 3 * k, '#ffffff');
      for (let j = 0; j < 2; j++) { let x = hx, y = hy - 3 * k; for (let s = 0; s < 14 * k; s++) { x -= 0.55 + j * 0.25; y -= 0.75 - s * 0.05 / k; if (x > 0 && y > 0) pxl(g, x, y, '#ff9a78'); } }
    } else if (tipo === 1) { // mejillón
      volumen(g, w, h, t => elip(t, 21 * k, 15 * k, 15 * k, 8.5 * k, -0.3), ['#06060e', '#141428', '#24244a', '#3c3c70', '#6a6aa8'], { brillo: '#c8d0ff', borde: false });
      g.strokeStyle = '#2a2a52'; g.lineWidth = 1;
      for (const s of [0.45, 0.7]) { g.beginPath(); g.ellipse(26 * k, 13 * k, 15 * k * s, 8.5 * k * s, -0.3, Math.PI * 0.6, Math.PI * 1.5); g.stroke(); }
      volumen(g, w, h, t => elip(t, 20 * k, 21 * k, 11 * k, 2.2 * k, -0.3), ['#a8481a', '#e0702a', '#ff9a4a', '#ffc88a'], { borde: false });
    } else { // almeja
      volumen(g, w, h, t => { t.beginPath(); t.moveTo(21 * k, 26 * k); t.arc(21 * k, 15 * k, 13 * k, Math.PI * 0.8, Math.PI * 2.2); t.closePath(); t.fill(); }, ['#6a5a40', '#9a8660', '#c8b488', '#e6d8b4', '#fff4dc'], { brillo: '#ffffff', borde: false });
      for (let a = 0.95; a <= 2.05; a += 0.12) trazo(g, 21 * k, 25 * k, 21 * k + Math.cos(Math.PI * a) * 12 * k, 15 * k + Math.sin(Math.PI * a) * 12 * k, 0.3, '#9a8660');
      volumen(g, w, h, t => elip(t, 21 * k, 25.5 * k, 3.5 * k, 2 * k), ['#5a4a30', '#8a7656', '#b8a47e'], { borde: false });
    }
    contorno(c);
  });

  // --- Capitán Cazalla ---
  const chupito = (f) => hecho('chupito' + f, 26, 34, (g, w, h, c) => {
    g.fillStyle = 'rgba(210,235,255,.35)'; poli(g, [[4, 4], [22, 4], [20, 28], [6, 28]]);
    volumen(g, w, h, t => poli(t, [[4.8, f ? 11 : 13], [21.2, f ? 14 : 13], [20, 25], [6, 25]]), ['#a89030', '#d0b858', '#e8d488', '#f6eab0', '#fffadc'], { cil: true, borde: false });
    for (let x = 6; x < 21; x++) pxl(g, x, (f ? 11 : 13) + (f ? (x - 5) * 0.18 : 0), '#fffef0');
    volumen(g, w, h, t => poli(t, [[6, 25], [20, 25], [19.6, 30], [6.4, 30]]), ['#6a8098', '#9ab4cc', '#c8dcee', '#eef6ff'], { cil: true, borde: false });
    g.fillStyle = 'rgba(240,250,255,.95)';
    for (let y = 4; y < 29; y++) { pxl(g, 4 + (y - 4) * 0.08, y, '#e4f2ff'); pxl(g, 22 - (y - 4) * 0.08, y, '#b8d0e8'); }
    rect(g, 4, 3, 19, 1, '#ffffff');
    for (let y = 6; y < 23; y++) if (y % 6 < 4) pxl(g, 8, y, '#ffffff');
    pxl(g, 14, 20, '#ffffff'); pxl(g, 17, 17, '#ffffff'); pxl(g, 11, 22, '#fffadc');
    if (f) { disco(g, 18, 6, 1.4, '#f6eab0'); disco(g, 9, 3, 1, '#f6eab0'); }
    contorno(c, '#2a3040');
  });

  // El culo del calvo (de lado: un moflete arriba y otro abajo, el calzón detrás)
  const culo = () => hecho('culo', 46, 70, (g, w, h, c) => {
    volumen(g, w, h, t => t.fillRect(2, 2, 10, 66), ['#5a0a0a', '#9a1818', '#d02a2a', '#f04a40'], { cil: true, borde: false });
    rect(g, 2, 6, 10, 2, '#f2c230'); rect(g, 2, 62, 10, 2, '#f2c230');
    volumen(g, w, h, t => { elip(t, 26, 20, 17, 16.5); elip(t, 26, 50, 17, 16.5); }, PIEL, { brillo: '#ffffff', borde: false });
    for (let x = 12; x < 40; x++) { pxl(g, x, 35, '#a86040'); if (x < 30) pxl(g, x, 36, '#d08860'); }
    disco(g, 34, 13, 2.5, '#ffe4e0'); disco(g, 34, 43, 2.5, '#ffe4e0');   // coloretes
    contorno(c);
  });

  // --- Dani ---
  const nota = (v) => hecho('nota' + v, 30, 36, (g, w, h, c) => {
    const ramp = v ? ['#7a4a00', '#c88a10', '#ffd166', '#ffe49a', '#fff6d8'] : ['#6a1a00', '#b83a10', '#ff6b2c', '#ff9a5c', '#ffd0a8'];
    volumen(g, w, h, t => { elip(t, 10, 28, 7.5, 5.4, -0.45); t.fillRect(15, 4, 3.4, 25); poli(t, [[17, 3], [25, 9], [28, 17], [24, 24], [25, 16], [18, 11]]); }, ramp, { brillo: '#ffffff', borde: false });
    contorno(c);
  });

  const ampli = (v) => hecho('ampli' + v, 72, 80, (g, w, h, c) => {
    const rnd = azar(5);
    for (let y = 2; y < 78; y++) for (let x = 2; x < 70; x++) pxl(g, x, y, rnd() < 0.15 ? '#24242a' : rnd() < 0.1 ? '#08080a' : '#151518');
    for (let y = 6; y < 20; y++) rect(g, 6, y, 60, 1, ['#f6e2a0', '#ecd488', '#e0c474', '#d4b462', '#c8a452', '#bc9644', '#ae8838'][Math.floor((y - 6) / 2)]);
    for (let i = 0; i < 6; i++) volumen(g, w, h, t => elip(t, 12 + i * 8, 13, 2.8, 2.8), ['#0a0a0c', '#2a2a30', '#5a5a64', '#a0a0ac'], { borde: false });
    disco(g, 61, 13, 2, '#ff2020'); pxl(g, 60, 12, '#ffb0b0');
    for (let y = 24; y < 74; y++) for (let x = 6; x < 66; x++) pxl(g, x, y, (x + y) % 2 ? '#2e281e' : (x % 4 === 0 || y % 4 === 0) ? '#463c2c' : '#221e16');
    for (const cx of [22, 50]) {
      volumen(g, w, h, t => elip(t, cx, 51, 13 + v, 13 + v), ['#06060a', '#18181e', '#2c2c34', '#44444e', '#686874'], { luz: [0.5, 0.6, 0.6], borde: false });
      volumen(g, w, h, t => elip(t, cx, 51, 4.5, 4.5), ['#141418', '#34343e', '#5a5a68', '#9a9aaa'], { brillo: '#ffffff', borde: false });
    }
    rect(g, 23, 26, 26, 9, '#f0e6c8'); rect(g, 23, 34, 26, 1, '#a8987a'); const tx = textoCanvas('ROCK', 1, '#1a1a1a', ''); g.drawImage(tx, 36 - Math.floor(tx.width / 2), 23);
    for (const [x, y] of [[2, 2], [64, 2], [2, 72], [64, 72]]) volumen(g, w, h, t => t.fillRect(x, y, 6, 6), ACERO, { borde: false });
    contorno(c);
  });

  // --- Pascu: cerbatana, dardos y paella ---
  const cerbatana = () => hecho('cerbatana', 48, 9, (g, w, h, c) => {
    volumen(g, w, h, t => t.fillRect(1, 2, 46, 5), ['#5a4418', '#8a6e2a', '#b89a48', '#dcc070', '#f8e8a8'], { cilH: true, borde: false });
    for (const x of [10, 22, 34]) { rect(g, x, 2, 1, 5, '#5a4418'); rect(g, x + 1, 2, 1, 5, '#e8d088'); }
    rect(g, 1, 3, 2, 3, '#3a2a10');
    contorno(c);
  });

  const dardo = () => hecho('dardo', 36, 11, (g, w, h, c) => {
    rect(g, 9, 4, 20, 1, '#f0d8a0'); rect(g, 9, 5, 20, 1, '#c8a060'); rect(g, 9, 6, 20, 1, '#8a6a38');
    volumen(g, w, h, t => poli(t, [[28, 3], [35, 5.5], [28, 8]]), ACERO, { brillo: '#ffffff', borde: false });
    volumen(g, w, h, t => { for (const [x, y, r] of [[5, 5.5, 3.6], [8, 3.5, 2.6], [8, 7.5, 2.6], [3, 3, 2], [3, 8, 2], [10.5, 5.5, 2]]) elip(t, x, y, r, r); }, ['#6a0a10', '#b81824', '#f03a44', '#ff8a8e', '#ffe0e0'], { borde: false });
    contorno(c);
  });

  // Paellera gigante vista desde arriba, girando (8 fotogramas)
  const paella = (f) => hecho('paella' + f, 96, 96, (g, w, h, c) => {
    const cx = 48, cy = 48, A = f * Math.PI / 4 / 2, P = (r, a) => [cx + Math.cos(a + A) * r, cy + Math.sin(a + A) * r];
    volumen(g, w, h, t => { for (const s of [0, Math.PI]) { const [x, y] = P(43, s); elip(t, x, y, 5.5, 4, A + s); } }, ['#3a0606', '#7a1010', '#c02020', '#f04848'], { borde: false });
    volumen(g, w, h, t => elip(t, cx, cy, 40, 40), ['#1a1a20', '#34343e', '#55556a', '#8a8a9c', '#c4c4d2'], { brillo: '#ffffff', borde: false });
    // el arroz, con socarrat en el borde y granos sueltos
    const rnd = azar(31);
    for (let y = -36; y <= 36; y++) for (let x = -36; x <= 36; x++) {
      const r = Math.hypot(x, y); if (r > 36) continue;
      let col = r > 32 ? (rnd() < 0.5 ? '#a8641a' : '#8a4e12') : rnd() < 0.5 ? '#e8a830' : '#f0b83a';
      if (rnd() < 0.06) col = '#fff0a0'; else if (rnd() < 0.05) col = '#c8861c';
      pxl(g, cx + x, cy + y, col);
    }
    volumen(g, w, h, t => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.9, [x, y] = P(16 + (i % 2) * 14, a); elip(t, x, y, 7, 2.6, a + A + Math.PI / 2); } }, ['#7a0a08', '#c01e14', '#ff4a30', '#ff8a6a'], { borde: false });   // tiras de pimiento
    volumen(g, w, h, t => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.4, rr = i % 2 ? 19 : 25; for (let s = 0; s < 6; s++) { const b = a + s * 0.09, [x, y] = P(rr + Math.sin(s * 0.6) * 2.5, b); elip(t, x, y, 3.3 - s * 0.32, 3.3 - s * 0.32); } } }, ['#8a2010', '#d04a28', '#ff7a4a', '#ffa880', '#ffd8c0'], { brillo: '#ffffff', borde: false });   // gambas
    volumen(g, w, h, t => { for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7 + 0.15, [x, y] = P(30, a); elip(t, x, y, 5.5, 3.2, a + A + Math.PI / 2); } }, ['#06060e', '#181830', '#2e2e58', '#5a5a98'], { brillo: '#c8d0ff', borde: false });   // mejillones
    for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7 + 0.15, [x, y] = P(30, a); disco(g, x, y, 1.4, '#ff9a4a'); }
    volumen(g, w, h, t => { for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, [x, y] = P(10, a); t.beginPath(); t.moveTo(x, y); t.arc(x, y, 7, a + A - 0.6, a + A + 0.6); t.closePath(); t.fill(); } }, ['#b89010', '#e8c020', '#fff060', '#fffab0'], { borde: false });   // limón
    for (let i = 0; i < 16; i++) { const [x, y] = P(8 + (i * 7) % 26, i * 2.4); disco(g, x, y, 1.5, '#2e8a1e'); pxl(g, x - 0.5, y - 0.5, '#8ae060'); }   // guisantes
    contorno(c);
  });

  // --- Paquita: verduras y coca de chocolate ---
  const verdura = (v) => hecho('verdura' + v, 38, 30, (g, w, h, c) => {
    if (v === 0) { // tomate
      volumen(g, w, h, t => elip(t, 19, 16, 12, 11), ['#6a0a0a', '#b81818', '#e83a2a', '#ff6a50', '#ffb0a0'], { brillo: '#ffffff', borde: false });
      volumen(g, w, h, t => { const p = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 2 : 6; p.push([19 + Math.cos(a) * r, 6 + Math.sin(a) * r * 0.6]); } poli(t, p); }, ['#1e4a10', '#2e7a1e', '#4aa030', '#7ccc4a'], { borde: false });
      rect(g, 18, 1, 2, 4, '#2e5a1a');
    } else if (v === 1) { // zanahoria
      volumen(g, w, h, t => poli(t, [[2, 15], [27, 9], [30, 15], [27, 21]]), ['#8a3000', '#c85200', '#f07a10', '#ffa040', '#ffd090'], { cilH: true, brillo: '#fff0d0', borde: false });
      for (const x of [9, 14, 19, 23]) { const hh = 1 + (x - 2) * 0.22; for (let k = -1; k <= 1; k++) pxl(g, x + k, 15 - hh + 1 + k, '#a84400'); }
      for (const [dx, dy] of [[7, -9], [8, -3], [7, 4], [5, 9]]) trazo(g, 29, 15, 29 + dx, 15 + dy, 0.9, '#3a8a22');
      for (const [dx, dy] of [[7, -9], [8, -3], [7, 4]]) pxl(g, 29 + dx, 15 + dy, '#8ae060');
    } else if (v === 2) { // berenjena
      volumen(g, w, h, t => elip(t, 16, 16, 13, 8.5, 0.2), ['#1a0a24', '#3a1650', '#5a2878', '#8a4aa8', '#c890e0'], { brillo: '#ffffff', borde: false });
      volumen(g, w, h, t => poli(t, [[26, 10], [33, 12], [34, 16], [31, 20], [26, 21], [28, 16]]), ['#1e4a10', '#2e7a1e', '#4aa030', '#7ccc4a'], { borde: false });
      rect(g, 33, 14, 3, 2, '#2e5a1a');
    } else { // lechuga
      volumen(g, w, h, t => { elip(t, 19, 15, 12, 12); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; elip(t, 19 + Math.cos(a) * 11, 15 + Math.sin(a) * 11, 3, 3); } }, ['#1e4a10', '#2e7a1e', '#4aa030', '#7ccc4a', '#b8f080'], { brillo: '#e8ffd0', borde: false });
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; for (let r = 2; r < 11; r++) pxl(g, 19 + Math.cos(a + r * 0.04) * r, 15 + Math.sin(a + r * 0.04) * r, '#d0f8a0'); }
    }
    contorno(c);
  });

  const coca = () => hecho('coca', 108, 52, (g, w, h, c) => {
    const rnd = azar(9);
    // bizcocho por delante y por el lado
    for (let y = 21; y < 46; y++) for (let x = 3; x < 96; x++) {
      let col = rnd() < 0.5 ? '#ecc070' : rnd() < 0.5 ? '#f4d088' : '#dcae5c';
      if (y > 42) col = '#b87a34';
      pxl(g, x, y, col);
    }
    for (let i = 0; i < 40; i++) { const x = 6 + rnd() * 86, y = 24 + rnd() * 16; elip(g, x, y, 1 + rnd() * 1.5, 0.8 + rnd()); }
    g.fillStyle = '#c08a40'; for (let i = 0; i < 40; i++) { const x = 6 + rnd() * 86, y = 24 + rnd() * 16; pxl(g, x, y, '#b8843c'); pxl(g, x + 1, y, '#a87230'); }
    for (let y = 7; y < 46; y++) for (let x = 96; x < 104; x++) { const lim = 21 - (x - 96) * 2; if (y >= lim && y < 46 - (x - 96) * 0.5 * 0) pxl(g, x, y, rnd() < 0.5 ? '#c89a50' : '#b88a44'); }
    // cobertura de chocolate brillante
    volumen(g, w, h, t => poli(t, [[9, 6], [104, 6], [97, 22], [2, 22]]), CHOCO, { redondez: 0.35, brillo: '#e8a878', borde: false });
    volumen(g, w, h, t => { for (const [x, l] of [[8, 6], [17, 11], [29, 4], [41, 9], [55, 13], [66, 5], [78, 10], [89, 7]]) { t.fillRect(x - 1.5, 21, 3.4, l); elip(t, x + 0.2, 21 + l, 2.2, 2.4); } }, CHOCO, { brillo: '#e8a878', borde: false });
    for (let i = 0; i < 70; i++) pxl(g, 10 + rnd() * 88, 8 + rnd() * 12, rnd() < 0.6 ? '#ffffff' : rnd() < 0.5 ? '#ff9ac8' : '#9ae0ff');
    contorno(c);
  });

  // Mancha de chocolate que se queda pegada al rival
  const manchaChoco = (v) => hecho('mancha' + v, 64, 70, (g, w, h, c) => {
    const rnd = azar(40 + v);
    volumen(g, w, h, t => {
      for (let i = 0; i < 14; i++) elip(t, 14 + rnd() * 36, 12 + rnd() * 28, 5 + rnd() * 7, 4 + rnd() * 6);
      for (let i = 0; i < 7; i++) { const x = 10 + rnd() * 44, l = 10 + rnd() * 18; t.fillRect(x - 2, 30, 4, l); elip(t, x, 30 + l, 3, 3.2); }
    }, CHOCO, { brillo: '#f0b080', borde: false });
    contorno(c);
  });

  // --- Ferran: peines y alfombra voladora ---
  const peine = (f) => hecho('peine' + f, 36, 13, (g, w, h, c) => {
    const col = f ? ['#c8287a', '#ff4aa8', '#ff8ad0'] : ['#b02070', '#e83a98', '#ff74c4'];
    rect(g, 2, 2, 32, 4, col[1]); rect(g, 2, 2, 32, 1, col[2]); rect(g, 2, 5, 32, 1, col[0]);
    for (let x = 3; x < 34; x += 2) rect(g, x, 6, 1, x < 14 ? 6 : 5, col[1]);
    contorno(c, '#3a1028');
  });

  const alfombra = (f) => hecho('alfombra' + f, 116, 34, (g, w, h, c) => {
    const base = lienzo(104, 16), b = base.getContext('2d');
    rect(b, 0, 0, 104, 16, '#a01828');
    for (let x = 0; x < 104; x++) for (let y = 0; y < 16; y++) {
      const dx = Math.abs(((x + 6) % 14) - 7), dy = Math.abs(y - 8);
      if (dx + dy === 5) pxl(b, x, y, '#f0c040'); else if (dx + dy < 3) pxl(b, x, y, '#1e3a8a'); else if ((x + y) % 7 === 0) pxl(b, x, y, '#781020');
    }
    rect(b, 0, 0, 104, 2, '#e8b830'); rect(b, 0, 14, 104, 2, '#e8b830'); rect(b, 0, 2, 104, 1, '#5a0a14'); rect(b, 0, 13, 104, 1, '#5a0a14');
    for (let x = 0; x < 104; x++) {
      const dy = Math.round(Math.sin(x * 0.08 + f * Math.PI / 2) * 3);
      g.drawImage(base, x, 0, 1, 16, x + 6, 8 + dy, 1, 16);
      rect(g, x + 6, 24 + dy, 1, 2, '#4a0812');
      if (x === 0 || x === 103) for (let k = 0; k < 16; k += 2) rect(g, x === 0 ? 1 : 111, 8 + dy + k, 5, 1, '#f0c860');
    }
    contorno(c);
  });

  // --- Grupo C ---
  // Patín de cuatro ruedas (bota blanca con ruedas de colores)
  const patin = () => hecho('patin', 40, 34, (g, w, h, c) => {
    volumen(g, w, h, t => { t.fillRect(8, 3, 14, 20); poli(t, [[8, 14], [34, 16], [37, 21], [36, 25], [6, 25], [6, 14]]); }, ['#8a8a96', '#c4c4d0', '#e6e6ee', '#f8f8fc', '#ffffff'], { brillo: '#ffffff', borde: false });
    rect(g, 8, 3, 14, 3, '#d02a4a'); rect(g, 8, 4, 14, 1, '#ff6a8a');
    for (let y = 8; y < 15; y += 3) { rect(g, 14, y, 8, 1, '#5a5a6a'); pxl(g, 13, y, '#8a8a96'); }
    rect(g, 4, 25, 34, 3, '#3a3a46'); rect(g, 4, 25, 34, 1, '#6a6a7a');
    for (const x of [8, 16, 25, 33]) volumen(g, w, h, t => elip(t, x, 29, 3.6, 3.6), ['#7a0a4a', '#c0186a', '#ff4a9a', '#ffa0d0'], { brillo: '#ffffff', borde: false });
    for (const x of [8, 16, 25, 33]) pxl(g, x, 29, '#3a0a24');
    contorno(c);
  });

  // Radiocasete grande para el rap
  const radio = (v) => hecho('radio' + v, 76, 46, (g, w, h, c) => {
    volumen(g, w, h, t => t.fillRect(2, 8, 72, 36), ['#14141a', '#24242c', '#3a3a46', '#56566a', '#7a7a90'], { redondez: 0.25, borde: false });
    rect(g, 14, 2, 48, 3, '#3a3a46'); rect(g, 14, 2, 3, 8, '#3a3a46'); rect(g, 59, 2, 3, 8, '#3a3a46'); rect(g, 14, 2, 48, 1, '#7a7a90');
    for (const cx of [17, 59]) {
      const r = 12 + v;
      volumen(g, w, h, t => elip(t, cx, 27, r, r), ['#06060a', '#18181e', '#2c2c36', '#46464e', '#6a6a76'], { luz: [0.5, 0.6, 0.6], borde: false });
      volumen(g, w, h, t => elip(t, cx, 27, 4, 4), ['#3a3a46', '#7a7a90', '#c4c4d4', '#ffffff'], { borde: false });
    }
    rect(g, 30, 13, 16, 9, '#0a0a10'); rect(g, 31, 14, 14, 7, '#2a6a8a'); rect(g, 33, 16, 3, 3, '#e8e8f0'); rect(g, 40, 16, 3, 3, '#e8e8f0');
    for (let i = 0; i < 5; i++) rect(g, 30 + i * 3, 25, 2, 3, i === 2 ? '#ff3a3a' : '#c4c4d4');
    for (let i = 0; i < 6; i++) rect(g, 31 + i * 2.5, 33, 1, 7 - (i % 3) * 2, ['#3ae05a', '#ffe03a', '#ff5a3a'][i % 3]);
    contorno(c);
  });

  // Más notas de colores (para la música de Joan)
  const notaColor = (v) => hecho('notaC' + v, 30, 36, (g, w, h, c) => {
    const ramp = [['#0a2a6a', '#1a4ac0', '#4a8aff', '#9ac4ff', '#e8f4ff'], ['#0a4a1a', '#1a8a3a', '#3ad060', '#8af0a0', '#e0ffe8'], ['#4a0a6a', '#8a1ac0', '#c04aff', '#e09aff', '#f8e8ff']][v % 3];
    if (v < 3) volumen(g, w, h, t => { elip(t, 8, 29, 6.5, 4.8, -0.45); elip(t, 23, 25, 6.5, 4.8, -0.45); t.fillRect(12, 6, 3, 23); t.fillRect(27, 3, 3, 22); poli(t, [[12, 6], [30, 2], [30, 8], [12, 12]]); }, ramp, { brillo: '#ffffff', borde: false });
    contorno(c);
  });

  // Estrella brillante (pasos de baile de Teresa)
  const estrella = (v) => hecho('estrella' + v, 30, 30, (g, w, h, c) => {
    const ramp = [['#7a4a00', '#c88a10', '#ffd23f', '#ffec8a', '#ffffff'], ['#6a0a3a', '#c01a6a', '#ff5aa8', '#ffa8d4', '#ffffff'], ['#0a4a6a', '#1a8ac0', '#4ad0ff', '#a8ecff', '#ffffff']][v % 3];
    volumen(g, w, h, t => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5.5 : 13.5; p.push([15 + Math.cos(a) * r, 15.5 + Math.sin(a) * r]); } poli(t, p); }, ramp, { brillo: '#ffffff', borde: false });
    contorno(c);
  });

  // Bola de discoteca colgando
  const bolaDisco = (f) => hecho('disco' + f, 60, 84, (g, w, h, c) => {
    rect(g, 29, 0, 2, 22, '#5a5a66');
    const cx = 30, cy = 52, R = 26;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d = Math.hypot(x, y); if (d > R) continue;
      const lat = Math.floor((Math.asin(y / R) + Math.PI / 2) / 0.24), lon = Math.floor((Math.atan2(x, Math.sqrt(Math.max(0, R * R - x * x - y * y))) + Math.PI + f * 0.2) / 0.3);
      const nz = Math.sqrt(Math.max(0, 1 - (d / R) ** 2)), luz = 0.25 + 0.75 * Math.max(0, (-x * 0.5 - y * 0.6) / R * 0.7 + nz * 0.6);
      const k = ((lat * 7 + lon * 13 + f) % 5) / 10;
      const v = Math.max(0, Math.min(1, luz + k - 0.2));
      const col = v > 0.92 ? '#ffffff' : v > 0.7 ? '#d8e4f4' : v > 0.5 ? '#9aa8c0' : v > 0.3 ? '#5a6a84' : '#2a3448';
      pxl(g, cx + x, cy + y, ((x + 40) % 4 === 0 || (y + 40) % 4 === 0) ? '#1a2030' : col);
    }
    for (const [x, y] of [[20, 40], [36, 46], [26, 60], [42, 36]]) { rect(g, x - 2, y, 5, 1, '#ffffff'); rect(g, x, y - 2, 1, 5, '#ffffff'); }
    contorno(c);
  });

  // Pico de construcción (para Nico): mango de madera y cabeza metálica azul
  const pico = () => hecho('pico', 44, 44, (g, w, h, c) => {
    volumen(g, w, h, t => { t.save(); t.translate(22, 22); t.rotate(-0.78); t.fillRect(-2.5, -4, 5, 24); t.restore(); }, ['#4a2a10', '#7a4a20', '#a86a34', '#d09050', '#f0c088'], { borde: false });
    volumen(g, w, h, t => { t.save(); t.translate(22, 22); t.rotate(-0.78); poli(t, [[-18, -8], [-6, -12], [0, -14], [6, -12], [18, -8], [6, -6], [0, -5], [-6, -6]]); t.restore(); }, ['#0a2a5a', '#1a4aa0', '#3a7ae0', '#8ab8ff', '#e8f4ff'], { brillo: '#ffffff', borde: false });
    volumen(g, w, h, t => { t.save(); t.translate(22, 22); t.rotate(-0.78); t.fillRect(-3, -11, 6, 7); t.restore(); }, ['#3a3a46', '#6a6a7a', '#9a9aac', '#d0d0e0'], { borde: false });
    contorno(c);
  });

  // Caja de cartón de la farmacia, con cinta y la etiqueta de FRÁGIL
  const caja = () => hecho('caja', 40, 34, (g, w, h, c) => {
    volumen(g, w, h, t => t.fillRect(1, 5, 38, 28), ['#6a4420', '#9a6a38', '#c08a50', '#d8a668', '#ecc48a'], { redondez: 0.25, borde: false });
    g.fillStyle = '#e0b478'; poli(g, [[1, 5], [8, 1], [39, 1], [39, 5]]);   // tapa vista desde arriba
    rect(g, 1, 5, 38, 1, '#7a5028');
    rect(g, 17, 1, 6, 32, '#c8a46a'); rect(g, 17, 1, 1, 32, '#e8cc98'); rect(g, 22, 1, 1, 32, '#9a7848');   // cinta
    rect(g, 4, 11, 11, 7, '#f4f0e4'); for (let x = 5; x < 14; x += 2) rect(g, x, 12, 1, 5, '#2a2a2a');   // código de barras
    rect(g, 25, 20, 12, 6, '#d02a2a'); const t = textoCanvas('FRÁGIL', 1, '#ffffff', ''); g.save(); g.translate(26, 20); g.scale(0.34, 0.6); g.drawImage(t, 0, -2); g.restore();
    contorno(c);
  });

  // --- Grupo D ---
  // Arcoíris en arco (con nubecitas en las puntas)
  const arcoiris = () => hecho('arcoiris', 60, 36, (g, w, h, c) => {
    const cols = ['#ff3a3a', '#ff9a2a', '#ffe03a', '#3ad060', '#3a9aff', '#8a4aff'];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - 30, (y - 34) * 1.15), k = Math.floor((26 - d) / 2.6);
      if (k >= 0 && k < 6 && y < 33) pxl(g, x, y, cols[k]);
    }
    for (const cx of [8, 52]) volumen(g, w, h, t => { elip(t, cx - 4, 31, 5, 4); elip(t, cx + 3, 30, 6, 5); elip(t, cx, 27, 5, 5); }, ['#a8b8d8', '#d0dcf0', '#f0f4ff', '#ffffff'], { borde: false });
    contorno(c);
  });
  // Rotulador de colores con su capuchón
  const rotulador = (v) => hecho('rotu' + v, 40, 12, (g, w, h, c) => {
    const col = [['#8a0a1a', '#d02a3a', '#ff6a7a', '#ffb0b8'], ['#0a3a8a', '#2a6ad0', '#6aa0ff', '#c0d8ff'], ['#0a6a2a', '#2aa04a', '#6ad080', '#c0f0c8'], ['#8a5a00', '#e0a020', '#ffd060', '#fff0b0']][v % 4];
    volumen(g, w, h, t => t.fillRect(8, 2, 22, 8), ['#a8a8b0', '#d0d0d8', '#ececf2', '#ffffff'], { cilH: true, borde: false });
    volumen(g, w, h, t => t.fillRect(1, 2, 8, 8), col, { cilH: true, borde: false });
    volumen(g, w, h, t => poli(t, [[30, 3], [35, 4.5], [38, 6], [35, 7.5], [30, 9]]), col, { borde: false });
    rect(g, 12, 4, 14, 3, col[1]); rect(g, 12, 4, 14, 1, col[3]);
    contorno(c);
  });
  // Bola de fuego con estela (dos fotogramas)
  const bolaFuegoHD = (f) => hecho('fuego' + f, 44, 30, (g, w, h, c) => {
    const rnd = azar(7 + f);
    for (let i = 0; i < 26; i++) { const x = 4 + i * 1.1 + rnd() * 2, y = 15 + Math.sin(i * 0.9 + f * 2) * (6 - i * 0.2); disco(g, x, y, 2 + i * 0.12, i < 10 ? '#c82a00' : '#ff6a00'); }
    volumen(g, w, h, t => elip(t, 32, 15, 10, 9), ['#a01a00', '#ff4a00', '#ff9a00', '#ffe050', '#ffffff'], { brillo: '#ffffff', borde: false });
    for (let i = 0; i < 6; i++) pxl(g, 22 + rnd() * 20, 6 + rnd() * 18, '#fff6a0');
    contorno(c, '#5a0a00');
  });
  // Fórmula 1 de lado, rojo con alerón y ruedas gordas
  const formula1 = (f) => hecho('f1' + f, 132, 46, (g, w, h, c) => {
    const roj = ['#5a0606', '#a01010', '#e02020', '#ff5a4a', '#ffb0a0'];
    volumen(g, w, h, t => poli(t, [[6, 30], [40, 24], [60, 18], [82, 18], [96, 24], [126, 28], [128, 34], [6, 36]]), roj, { cilH: true, brillo: '#ffffff', borde: false });
    volumen(g, w, h, t => { t.fillRect(2, 6, 8, 26); t.fillRect(0, 4, 18, 5); }, roj, { borde: false });          // alerón trasero
    volumen(g, w, h, t => t.fillRect(110, 32, 20, 4), roj, { borde: false });                                   // alerón delantero
    volumen(g, w, h, t => elip(t, 70, 18, 9, 7), ['#0a0a10', '#1a2a4a', '#3a5a9a', '#9ac0ff'], { brillo: '#ffffff', borde: false });  // casco
    rect(g, 60, 22, 22, 3, '#141418');
    const tx = textoCanvas('7', 2, '#ffffff', '#141418'); g.drawImage(tx, 40, 21);
    rect(g, 85, 27, 26, 2, '#ffffff');
    for (const x of [26, 104]) {
      volumen(g, w, h, t => elip(t, x, 35, 10.5, 10.5), ['#06060a', '#18181e', '#2e2e36', '#4a4a56'], { borde: false });
      volumen(g, w, h, t => elip(t, x, 35, 4.5, 4.5), ['#5a5a66', '#9a9aac', '#d0d0e0', '#ffffff'], { borde: false });
      for (let a = 0; a < 4; a++) { const an = a * Math.PI / 2 + f * 0.7; pxl(g, x + Math.cos(an) * 7, 35 + Math.sin(an) * 7, '#6a6a76'); }
    }
    contorno(c);
  });

  // Gondolero de Venecia: sombrero de paja con cinta roja, camiseta de rayas, pantalón negro y su remo
  const gondolero = () => hecho('gondolero', 64, 78, (g, w, h, c) => {
    const PIEL = ['#a86040', '#d08860', '#eeb088', '#ffd4b0'];
    // remo cruzado por detrás
    volumen(g, w, h, t => { t.save(); t.translate(32, 40); t.rotate(-0.55); t.fillRect(-2, -38, 4, 70); t.restore(); }, ['#4a2a10', '#7a4a20', '#a86a34', '#d09050'], { borde: false });
    volumen(g, w, h, t => { t.save(); t.translate(32, 40); t.rotate(-0.55); poli(t, [[-5, 30], [5, 30], [4, 44], [-4, 44]]); t.restore(); }, ['#4a2a10', '#7a4a20', '#a86a34', '#d09050'], { borde: false });
    // piernas
    volumen(g, w, h, t => { t.fillRect(23, 50, 8, 22); t.fillRect(33, 50, 8, 22); }, ['#06060a', '#141418', '#26262e', '#3a3a46'], { borde: false });
    volumen(g, w, h, t => { elip(t, 26, 73, 6, 3); elip(t, 39, 73, 6, 3); }, ['#1a0e0a', '#3a2418', '#5a3a28'], { borde: false });
    // camiseta de rayas
    volumen(g, w, h, t => { poli(t, [[20, 28], [44, 28], [46, 52], [18, 52]]); }, ['#8a8a96', '#c8c8d4', '#ececf4', '#ffffff'], { borde: false });
    for (let y = 30; y < 52; y += 4) rect(g, 19, y, 27, 2, y % 8 === 2 ? '#1a2a6a' : '#22337a');
    // brazos (uno saluda)
    volumen(g, w, h, t => { t.save(); t.translate(20, 31); t.rotate(0.5); t.fillRect(-3, 0, 6, 16); t.restore(); t.save(); t.translate(44, 31); t.rotate(-2.4); t.fillRect(-3, 0, 6, 16); t.restore(); }, PIEL, { borde: false });
    volumen(g, w, h, t => { elip(t, 13, 45, 3.5, 3.5); elip(t, 53, 18, 3.5, 3.5); }, PIEL, { borde: false });
    // cabeza con bigote
    volumen(g, w, h, t => elip(t, 32, 21, 8, 8.5), PIEL, { brillo: '#fff0e0', borde: false });
    rect(g, 26, 24, 12, 3, '#3a2010'); rect(g, 25, 25, 2, 2, '#3a2010'); rect(g, 37, 25, 2, 2, '#3a2010');
    pxl(g, 29, 19, '#141418'); pxl(g, 35, 19, '#141418'); rect(g, 30, 28, 4, 1, '#a83a2a');
    // sombrero de paja (canotier) con cinta roja
    volumen(g, w, h, t => elip(t, 32, 13, 14, 3), ['#a8803a', '#d8b060', '#f0d088', '#fff0c0'], { borde: false });
    volumen(g, w, h, t => t.fillRect(24, 5, 16, 8), ['#a8803a', '#d8b060', '#f0d088', '#fff0c0'], { borde: false });
    rect(g, 24, 9, 16, 3, '#c81e2a'); rect(g, 24, 9, 16, 1, '#ff5a5a');
    contorno(c);
  });

  return { gondolero, arcoiris, rotulador, bolaFuegoHD, formula1, caja, aceituna, bloque, tnt, olla, garbanzo, tocino, ajedrez, trompetilla, fanta, marisco, chupito, culo, nota, ampli, cerbatana, dardo, paella, verdura, coca, manchaChoco, peine, alfombra,
    patin, radio, notaColor, estrella, bolaDisco, pico };
})();
