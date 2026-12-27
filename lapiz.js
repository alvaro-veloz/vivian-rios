/* Un solo lapiz recorre la hoja. Canvas 2D, sin librerias: lo que ya se trazo se queda quieto y no gasta. */
(() => {
const $ = s => document.querySelector(s), raiz = document.documentElement;
const quieta = matchMedia('(prefers-reduced-motion: reduce)').matches, enAlto = matchMedia('(max-aspect-ratio: 9/10)');
const lim = (a, b, x) => Math.min(b, Math.max(a, x)), PI = Math.PI;
const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const C = { grafito: '#34343a', rojo: '#ee5340', azul: '#2f6fdc', sol: '#f7b81f', verde: '#2aa36b', rosa: '#ef6f9f', mar: '#1fa6b5' };

/* ---------- sonido: el roce sigue al lapiz; nace apagado y no descarga nada hasta que lo piden ---------- */
const VOCES = { linea: [.23, 5], colorear: [.17, 3.8704], escribir: [.23, 5.82] }, oido = { ctx: null, v: null, on: false, calla: () => false, z: 0 };
function voz(tipo, f, x = W / 2) { if (!oido.on || !oido.v || document.hidden || oido.calla()) return; const { ctx } = oido, t = ctx.currentTime, v = oido.v[tipo]; if (ctx.state !== 'running') ctx.resume(); else if (t - v.t < .032) return; v.t = t; f = lim(0, 1, f); // con 30 avisos por segundo sobra
  v.g.cancelScheduledValues(t); v.g.setTargetAtTime(f * VOCES[tipo][0], t, .05); v.g.setTargetAtTime(0, t + .085, .08); // si nadie lo mueve, calla
  v.r.setTargetAtTime(.84 + .18 * f, t, .06); v.f.setTargetAtTime(1800 + 2900 * f, t, .06); v.p.setTargetAtTime(lim(-.5, .5, (x / W - .5) * .9), t, .06);
  clearTimeout(oido.z); oido.z = setTimeout(() => ctx.suspend(), 2500); }
const oir = (e, tipo, f) => { const r = e.getBoundingClientRect(); if (r.right > 0 && r.left < W && r.bottom > 0 && r.top < innerHeight) voz(tipo, f, (r.left + r.right) / 2); }; // lo que no se ve no suena
let mudo; // el iPhone en silencio calla Web Audio pero no los videos: al encender se pide el mismo permiso que ellos
function sesion(va) { const n = navigator; if (n.audioSession) { try { n.audioSession.type = va ? 'playback' : 'auto'; } catch {} return; }
  if (!/iP(hone|ad|od)/.test(n.userAgent) && !(n.platform === 'MacIntel' && n.maxTouchPoints > 1)) return; if (!va) { mudo?.pause(); return; }
  if (!mudo) { const b = new Uint8Array(4044).fill(128), d = new DataView(b.buffer), t = (i, s) => [...s].forEach((c, j) => b[i + j] = c.charCodeAt()); t(0, 'RIFF'); d.setUint32(4, 4036, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); t(36, 'data'); d.setUint32(40, 4000, true); mudo = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); mudo.loop = true; }
  mudo.play().catch(() => {}); }
async function encender() { sesion(true); const ctx = oido.ctx ||= new AudioContext(); ctx.resume(); if (oido.v) return; const v = {};
  await Promise.all(Object.entries(VOCES).map(async ([n, [, dura]]) => { const r = await fetch(`assets/sonidos/${n}.mp3`); if (!r.ok) throw r.status; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = await ctx.decodeAudioData(await r.arrayBuffer());
    s.loop = true; s.loopStart = .13; s.loopEnd = .13 + dura; f.type = 'lowpass'; f.Q.value = .4; g.gain.value = 0; s.connect(f).connect(g).connect(p).connect(ctx.destination); s.start(0, Math.random() * dura); v[n] = { t: 0, g: g.gain, r: s.playbackRate, f: f.frequency, p: p.pan }; })); oido.v = v; }

/* ---------- papel y mina ---------- */
const N = 256, poro = (() => { // relieve del papel: la mina solo pinta en lo alto
  const r = azar(11), a = Float32Array.from({ length: N * N }, r), b = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0;
    for (const [i, j, p] of [[0, 0, .4], [1, 0, .2], [0, 1, .2], [1, 1, .1], [-1, 1, .1]]) s += a[((y + j + N) % N) * N + (x + i + N) % N] * p; b[y * N + x] = s; }
  return b; })();
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function mosaico(color, fuerza, contraste) {
  const k = document.createElement('canvas'); k.width = k.height = N; const x = k.getContext('2d'), d = x.createImageData(N, N), [r, g, b] = hex(color);
  for (let i = 0; i < N * N; i++) d.data.set([r, g, b, 255 * lim(0, 1, fuerza + (.5 - poro[i]) * contraste)], i * 4);
  x.putImageData(d, 0, 0); return k; }
const teselas = {}, mina = (ctx, color, fuerza = .7) => { const n = color + fuerza, ya = (ctx.minas ||= {})[n]; if (ya) return ya; const k = teselas[n] ||= mosaico(color, fuerza + .06, 1.75);
  const p = ctx.createPattern(k, 'repeat'), e = ctx.escala > 1.3 ? .7 : .85; p.setTransform(new DOMMatrix().scale(e)); return ctx.minas[n] = p; };
raiz.style.setProperty('--papel', `url(${mosaico('#8d8878', .035, .10).toDataURL()})`);
raiz.style.setProperty('--mina', `url(${mosaico(C.grafito, .93, .8).toDataURL()})`);

/* ---------- trazos ---------- */
const tabla = Float32Array.from({ length: 512 }, azar(5)), ruido = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return tabla[i & 511] * (1 - u) + tabla[i + 1 & 511] * u - .5; };
function curva(p, paso = 3) { // Catmull-Rom a puntos parejos con su normal
  const q = [], m = [0], P = i => p[lim(0, p.length - 1, i)];
  for (let i = 0; i < p.length - 1; i++) { let [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; const cerca = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 2.6; if (!cerca(b, c)) { if (cerca(a, b)) a = [2 * b[0] - c[0], 2 * b[1] - c[1]]; if (cerca(c, d)) d = [2 * c[0] - b[0], 2 * c[1] - b[1]]; } const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / paso));
    for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); q.push([f(0), f(1), 0, 0]); } m.push(q.length - 1); } q.m = m;
  q.forEach((o, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; o[2] = -(b[1] - a[1]) / l; o[3] = (b[0] - a[0]) / l; });
  return q; }
function trazar(ctx, q, a, b, { w = 3, tinta, fibras = Math.max(2, Math.round(w / 1.3)), semilla = 0, dx = 0, dy = 0, afila = 0 }) {
  if (b <= a) return; ctx.strokeStyle = tinta; ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, w / fibras * 1.7);
  for (let f = 0; f < fibras; f++) { const o = (f + .5) / fibras - .5; ctx.beginPath();
    for (let i = a; i <= b; i++) { const s = q[i], pr = .82 + ruido(i * .021 + semilla) * .7, fin = afila ? Math.min(1, (i + 3) / afila, (q.length - i + 3) / afila) : 1;
      const d = (o * pr * fin + ruido(i * .06 + f * 37 + semilla) * .28) * w; ctx.lineTo(s[0] + s[2] * d + dx, s[1] + s[3] * d + dy); }
    ctx.stroke(); } }
function lienzo(k, x, y, w, h, tope) { const d = Math.min(devicePixelRatio || 1, tope); k.width = Math.round(w * d); k.height = Math.round(h * d);
  Object.assign(k.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); const c = k.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.escala = d; return c; }

/* ---------- letras del titulo, escritas de un trazo (x a la derecha, y hacia arriba, 1 = alto de la "a") ---------- */
const LETRA = {
  S: [1.30, [[1.18, 1.72], [1.02, 2.02], [.66, 2.12], [.3, 1.88], [.3, 1.48], [.68, 1.14], [1.02, .78], [.98, .26], [.56, -.04], [.14, .1], [-.02, .42]]],
  A: [1.42, [[-.06, 0], [.22, .66], [.52, 1.5], [.74, 2.12], [.84, 2.02], [.98, 1.2], [1.12, .44], [1.26, -.02]], [[.14, .72], [.6, .8], [1.3, .74]]],
  a: [1.16, [[.84, .84], [.56, 1], [.2, .84], [.02, .44], [.14, .08], [.42, .04], [.7, .4], [.86, .92], [.82, .42], [.9, .06], [1.06, .06], [1.24, .32]]],
  l: [.70, [[.04, .3], [.36, 1.02], [.54, 1.78], [.42, 2.16], [.24, 1.86], [.18, 1], [.24, .26], [.42, .01], [.62, .1], [.78, .34]]],
  u: [1.16, [[.06, .96], [.03, .42], [.18, .05], [.46, .1], [.72, .5], [.82, .96], [.79, .42], [.88, .06], [1.04, .06], [1.24, .32]]],
  d: [1.20, [[.82, .84], [.54, 1], [.18, .82], [.02, .42], [.14, .07], [.42, .04], [.7, .42], [.88, 1.2], [.96, 2.14], [.88, 1.2], [.84, .4], [.92, .05], [1.08, .06], [1.22, .2]]],
  c: [.90, [[.78, .8], [.52, 1], [.18, .8], [.02, .4], [.18, .05], [.5, .03], [.88, .34]]],
  o: [1.08, [[.56, 1], [.2, .84], [.03, .42], [.2, .04], [.56, .05], [.82, .4], [.76, .84], [.5, 1.01], [.44, .84], [.72, .76], [1.1, .9]]],
  n: [1.14, [[.06, .94], [.1, .5], [.07, .02], [.14, .56], [.42, .94], [.66, .84], [.7, .4], [.76, .07], [.92, .05], [1.12, .3]]],
  m: [1.62, [[.06, .94], [.1, .5], [.07, .02], [.14, .56], [.38, .93], [.58, .82], [.6, .4], [.58, .02], [.66, .56], [.9, .94], [1.1, .82], [1.14, .4], [1.2, .07], [1.36, .05], [1.6, .3]]],
  '.': [.3, [[.1, .1], [.16, .14], [.18, .06], [.1, .03], [.08, .1], [.16, .1]]], ' ': [.62] };
function escribir(txt, x, y, e) { const r = []; for (const l of txt) { const [w, ...t] = LETRA[l]; for (const p of t) r.push(curva(p.map(([a, b]) => [x + a * e + b * e * .06, y - b * e]), Math.max(2, e * .05))); x += w * e; } r.fin = x; return r; }
const ancho = txt => [...txt].reduce((s, l) => s + LETRA[l][0], 0);

/* ---------- la punta ---------- */
const lapiz = $('#lapiz'); let giro = -38, px = -300, py = -300;
function punta(x, y, extra = 0) { const g = -38 + lim(-9, 9, (x - px) * .5) + extra; giro += (g - giro) * .22; px = x; py = y; lapiz.style.visibility = 'visible'; lapiz.style.transform = `translate3d(${x}px,${y - lapiz.clientHeight / 2}px,0) rotate(${giro}deg)`; }
const pinta = c => lapiz.style.setProperty('--pinta', c);
const animar = (ms, f) => new Promise(ok => { if (quieta || ms <= 0) { f(1); return ok(); } let t0; const c = t => { t0 ??= t; const p = Math.min(1, (t - t0) / ms); f(p); p < 1 ? requestAnimationFrame(c) : ok(); }; requestAnimationFrame(c); });

/* ---------- helice ---------- */
const kh = $('#helice'); let H = {}, xh, fase = .55, vel = 0, pLinea = 0, pColor = 0, verHelice = true;
function dibujarHelice(sem) {
  const { w, h, L, R, g, vueltas, inc } = H, cs = Math.cos(inc), sn = Math.sin(inc), J = s => ruido(s * 3.7 + sem * 51);
  xh.clearRect(0, 0, w, h);
  const ang = t => 2 * PI * vueltas * t + fase, lugar = (u, v) => [w / 2 + v * cs - u * sn, h / 2 + v * sn + u * cs]; // u a lo largo, v a lo ancho
  const cen = (t, k) => { const a = ang(t) + k * 2.55; return [(t - .5) * L, Math.sin(a) * R, Math.cos(a)]; };
  const borde = (t, k, s) => { t = lim(0, 1, t); const f = t > .99 ? -1 : 1; const [u, v, z] = cen(t, k), [u3, v3] = cen(t + .004 * f, k), u2 = u + (u3 - u) * f, v2 = v + (v3 - v) * f, l = Math.hypot(u2 - u, v2 - v), a = g * (.5 + .1 * z) * s; return lugar(u - (v2 - v) / l * a, v + (u2 - u) / l * a); };
  const recorte = p => { xh.beginPath(); const y = (p * 1.12 - .56) * L; const a = lugar(y, -w * 2), b = lugar(y, w * 2), c = lugar(-L * 2, w * 2), d = lugar(-L * 2, -w * 2); for (const q of [a, b, c, d]) xh.lineTo(...q); xh.clip(); };
  const pieza = (forma, color, linea) => { xh.save(); recorte(pLinea); xh.globalCompositeOperation = 'destination-out'; xh.fillStyle = '#000'; forma(); xh.fill(); xh.restore();
    if (pColor > 0) { xh.save(); recorte(pColor); color(); xh.restore(); } xh.save(); recorte(pLinea); xh.strokeStyle = mina(xh, C.grafito, .74); linea(); xh.restore(); };
  const rayar = (tinta, lw, n, f) => { xh.strokeStyle = tinta; xh.lineWidth = lw; xh.lineCap = 'round'; xh.beginPath(); for (let i = 0; i < n; i++) { const [a, b] = f(i); xh.moveTo(...a); xh.lineTo(...b); } xh.stroke(); };
  const cinta = (k, a, b, color, sombra) => { const n = Math.max(4, Math.ceil((b - a) * L / 7)), T = i => a + (b - a) * i / n, id = Math.round(a * 97) + k * 200;
    pieza(() => { xh.beginPath(); for (let i = 0; i <= n; i++) xh.lineTo(...borde(T(i), k, 1)); for (let i = n; i >= 0; i--) xh.lineTo(...borde(T(i), k, -1)); xh.closePath(); },
      () => { const largo = (b - a) * L * 1.35, m = Math.ceil(largo / 3.1), q = i => a + (b - a) * i / m;
        rayar(mina(xh, color, .72), 3.6, m + 4, (i, _ = i -= 2) => [borde(q(i) - .006, k, .93 + J(i + id) * .16), borde(q(i) + .012, k, -.93 + J(i * 2 + id) * .16)]);
        rayar(mina(xh, sombra, .42), 2.6, m, i => { const c = Math.abs(i / m - .5) * 2; return [borde(q(i) - .004, k, -.95), borde(q(i) + .006, k, -.3 + c * c * 1.1 + J(i * 5 + id) * .35)]; }); },
      () => { for (const s of [1, -1]) for (const v of [0, 1]) { xh.lineWidth = v ? 1.1 : 2.1; xh.beginPath(); for (let i = -v; i <= n + v; i++) { const [x, y] = borde(T(i), k, s); xh.lineTo(x + J(i * .31 + id + v * 40) * 2.6, y + J(i * .27 + id + 90 + v * 40) * 2.6); } xh.stroke(); }
        for (const t of [a, b]) if (t === 0 || t === 1) { xh.lineWidth = 2; xh.beginPath(); xh.moveTo(...borde(t, k, 1)); xh.lineTo(...borde(t, k, -1)); xh.stroke(); } }); };
  const trozos = k => { const r = [], c = []; for (let m = -3; m < vueltas * 2 + 4; m++) { const t = (PI / 2 + m * PI - fase - k * 2.55) / (2 * PI * vueltas); if (t > .004 && t < .996) c.push(t); }
    const e = [0, ...c.sort((a, b) => a - b), 1]; for (let i = 0; i < e.length - 1; i++) r.push([k, e[i], e[i + 1], cen((e[i] + e[i + 1]) / 2, k)[2]]); return r; };
  const todos = [...trozos(0), ...trozos(1)], TIRA = [[C.azul, '#1d3f9c'], [C.rojo, '#a92a35']];
  for (const [k, a, b, z] of todos) if (z < 0) cinta(k, a, b, ...TIRA[k]);
  const n = Math.round(vueltas * 9), par = [[C.sol, C.verde], [C.rosa, C.mar], [C.verde, C.sol], [C.mar, C.rosa]];
  const orden = Array.from({ length: n }, (_, i) => (i + .5) / n).map((t, i) => [t, i]);
  for (const [t, i] of orden) { const [u, v1] = cen(t, 0), v2 = cen(t, 1)[1], l = v2 - v1; if (Math.abs(l) < g * 1.1) continue; const gr = g * .3, col = par[i * 7 % 4];
    for (const m of [0, 1]) { const a = v1 + l * (m ? .515 : .02), b = v1 + l * (m ? .98 : .485), P = (v, s) => lugar(u + s * gr / 2, v), c = Math.max(3, Math.ceil(Math.abs(b - a) / 3.2));
      pieza(() => { xh.beginPath(); for (const q of [P(a, -1), P(b, -1), P(b, 1), P(a, 1)]) xh.lineTo(...q); xh.closePath(); },
        () => rayar(mina(xh, col[m], .78), 3.4, c, j => [P(a + (b - a) * j / c, -.9 + J(j + i * 9) * .3), P(a + (b - a) * Math.min(1, (j + 1.4) / c), .9 + J(j * 3 + i * 9) * .3)]),
        () => { xh.lineWidth = 1.7; xh.beginPath(); [[a, -1], [b, -1], [b, 1], [a, 1], [a, -1]].forEach(([v, s], j) => { const q = P(v, s); xh.lineTo(q[0] + J(j + i * 5) * 2.4, q[1] + J(j + i * 5 + 60) * 2.4); }); xh.stroke(); }); } }
  for (const [k, a, b, z] of todos) if (z >= 0) cinta(k, a, b, ...TIRA[k]);
  H.sitio = p => { const t = lim(0, 1, p), [u, v] = cen(t, 0), q = lugar(u, v); return [H.x + q[0], H.y + q[1]]; }; }
let nf = 0; setInterval(() => { if (quieta || !verHelice || document.hidden || pColor < 1) return; fase += .058 + vel; vel *= .86; dibujarHelice(nf++ >> 2 & 3); }, 100); // animada a mano: 10 dibujos por segundo
kh.addEventListener('pointerdown', () => { vel = .42; });

/* ---------- escribir texto ---------- */
document.querySelectorAll('.escrito').forEach(el => { const nodos = [...el.childNodes]; for (const n of nodos) if (n.nodeType === 3) { const f = document.createDocumentFragment();
  for (const p of n.textContent.split(/(\s+)/)) if (p.trim()) { const s = document.createElement('span'); s.className = 'pal' + (quieta ? '' : ' no'); s.textContent = p; f.append(s); } else f.append(p); n.replaceWith(f); } });
let turno = 0; // quien lleva el lapiz
async function redactar(els, ms, mio) { const pal = els.flatMap(e => [...e.querySelectorAll('.pal')]), total = pal.reduce((s, p) => s + p.textContent.length + 1, 0); let i = 0, hecho = 0;
  await animar(ms, p => { const meta = p * total;
    while (i < pal.length) { const s = pal[i], l = s.textContent.length + 1, f = lim(0, 1, (meta - hecho) / l);
      if (f >= 1 || p >= 1) { s.classList.remove('no'); s.style.clipPath = ''; hecho += l; i++; continue; }
      s.style.clipPath = `inset(0 ${100 - f * 100}% 0 0)`; if (oido.on) oir(s, 'escribir', turno === mio ? .95 : .6); if (turno === mio) { const r = s.getBoundingClientRect(); punta(r.left + r.width * f, r.top + r.height * (.55 + .2 * Math.sin(meta * 2.4)), Math.sin(meta * 2.4) * 3); } break; } }); }

/* ---------- hojas: solo viven en memoria los pliegos cercanos a la pantalla ---------- */
class Hoja {
  constructor(caja, ancho, largo, px, py, tope) { caja.querySelectorAll(':scope > .pliego').forEach(k => { k.width = 0; k.remove(); }); Object.assign(this, { caja, tope, trazos: [], pliegos: [] });
    for (let y = 0; y < largo; y += py) for (let x = 0; x < ancho; x += px) this.pliegos.push({ x, y, w: Math.min(px, ancho - x), h: Math.min(py, largo - y), k: null, c: null }); }
  suma(t) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of t.q) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } const m = t.w + 4; t.dx ||= 0; t.dy ||= 0; t.lim = [a - m + t.dx, b - m + t.dy, c + m + t.dx, d + m + t.dy]; t.tramos = []; for (let i = 0; i < t.q.length - 1; i += 48) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let j = i; j <= Math.min(i + 48, t.q.length - 1); j++) { const [x, y] = t.q[j]; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } t.tramos.push([a - m + t.dx, b - m + t.dy, c + m + t.dx, d + m + t.dy]); } t.hecho ||= 0; this.trazos.push(t); return t; }
  uno(p, t, a, b) { if (b <= a || t.lim[0] > p.x + p.w || t.lim[2] < p.x || t.lim[1] > p.y + p.h || t.lim[3] < p.y) return; p.c.globalCompositeOperation = t.bajo ? 'destination-over' : 'source-over';
    const o = { w: t.w, fibras: t.fibras, semilla: t.semilla || 0, afila: t.afila ?? 14, tinta: mina(p.c, t.color, t.fuerza || .8), dx: t.dx - p.x, dy: t.dy - p.y }; let de = -1; // solo los tramos que tocan este pliego
    for (let k = Math.floor(a / 48), n = Math.min(t.tramos.length - 1, Math.floor((b - 1) / 48)); k <= n; k++) { const l = t.tramos[k], toca = l[0] < p.x + p.w && l[2] > p.x && l[1] < p.y + p.h && l[3] > p.y; if (toca && de < 0) de = Math.max(a, k * 48); if (de >= 0 && (!toca || k === n)) { trazar(p.c, t.q, de, toca ? b : k * 48, o); de = -1; } } }
  avanza(t, n) { if (n <= t.hecho) return; for (const p of this.pliegos) if (p.c) this.uno(p, t, t.hecho, n); t.hecho = n; }
  repasa(p) { p.c.clearRect(0, 0, p.w, p.h); for (const t of this.trazos) this.uno(p, t, 0, t.hecho); }
  borra(l) { for (const p of this.pliegos) if (p.c && l[0] < p.x + p.w && l[2] > p.x && l[1] < p.y + p.h && l[3] > p.y) this.repasa(p); }
  cerca(x0, y0, x1, y1) { const mx = W * .35, my = A * .35; for (const p of this.pliegos) { const d = Math.max((x0 - p.x - p.w) / mx, (p.x - x1) / mx, (y0 - p.y - p.h) / my, (p.y - y1) / my);
    if (d < 1 && !p.k) { p.k = document.createElement('canvas'); p.k.className = 'pliego'; p.k.setAttribute('aria-hidden', 'true'); p.c = lienzo(p.k, p.x, p.y, p.w, p.h, this.tope); this.repasa(p); this.caja.prepend(p.k); }
    else if (d > 2 && p.k) { p.k.width = 0; p.k.remove(); p.k = p.c = null; } } }
}
const recorrer = (hoja, lista, ms, tipo, x) => { const T = lista.reduce((s, t) => s + t.q.length, 0); return animar(ms, p => { if (tipo && oido.on && lista.length && p < 1) voz(tipo, .7, x?.()); let n = T * p; for (const t of lista) { if (n <= 0) break; hoja.avanza(t, Math.round(lim(0, t.q.length - 1, n))); n -= t.q.length; } }); };
function garabato(P, paso, a, s = 3) { // zigzag de lapiz de color dentro de una forma
  const co = Math.cos(a), si = Math.sin(a), G = P.map(([x, y]) => [x * co + y * si, y * co - x * si]), v = G.map(p => p[1]), r = azar(s), o = []; let lado = 0;
  for (let y = Math.min(...v) + paso * .5; y < Math.max(...v); y += paso * .5) { const xs = []; G.forEach((p, i) => { const q = G[(i + 1) % G.length]; if ((p[1] > y) !== (q[1] > y)) xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }); if (xs.length < 2) continue;
    const x = (lado ^= 1) ? Math.min(...xs) : Math.max(...xs), e = (r() - .5) * paso * .9; o.push([(x + e) * co - y * si, y * co + (x + e) * si]); }
  const q = []; for (let i = 0; i < o.length - 1; i++) { const c = curva([o[i], o[i + 1]], 9); q.push(...(i ? c.slice(1) : c)); } return q.length > 1 ? q : curva([P[0], P[1]], 9); }
const elipse = (x, y, a, b = a, n = 26, i0 = 0, v = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = i0 + i / n * v * 2 * PI; return [x + Math.cos(t) * a, y + Math.sin(t) * b]; });
const pico = (x, y) => [[x, y], [x + .003, y + .002]];

/* ---------- los seis dibujos de Servicios: por donde pasa la linea, que se anade y que se colorea (caja de 1 x 1) ---------- */
const persona = (x, h, base = .95) => { const y = base - h; return { cabeza: elipse(x, y + h * .13, h * .115, h * .125, 18, -.25, 1.06), cuerpo: [...pico(x - h * .17, base - h * .27), ...pico(x - h * .085, y + h * .3), [x, y + h * .275], ...pico(x + h * .085, y + h * .3), ...pico(x + h * .17, base - h * .27), [x, base - h * .25], ...pico(x - h * .17, base - h * .27)], piernas: [[[x - h * .06, base - h * .26], [x - h * .065, base]], [[x + h * .06, base - h * .26], [x + h * .068, base]]] }; };
const gente = [[.25, .34], [.44, .40], [.61, .22], [.76, .37]].map(([x, h]) => persona(x, h));
const corazon = Array.from({ length: 49 }, (_, i) => { const t = -.05 + i / 48 * 2 * PI * 1.02, s = Math.sin(t); return [.5 + .47 * s * s * s, .43 - .030 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
const disco = Array.from({ length: 29 }, (_, i) => { const a = PI + i * .5049, q = .13 - .048 * lim(0, 1, (i - 9) / 7); return [.72 + Math.cos(a) * q, .8 + Math.sin(a) * q]; });
const escudo = [...pico(.15, .17), [.34, .13], [.5, .05], [.66, .13], ...pico(.85, .17), [.85, .42], [.75, .7], [.5, .96], [.25, .7], [.15, .42]];
const manzana = [[.1, .55], [.12, .34], [.28, .22], [.49, .29], [.70, .21], [.88, .33], [.90, .57], [.79, .82], [.63, .94], [.49, .895], [.35, .94], [.2, .82]], hojita = [[.55, .10], [.68, -.04], [.88, -.03], [.76, .1]];
const DIB = [
  { linea: [[.0, -.035], [.04, -.04], [.08, -.01], [.09, .05], [.05, .15], [.07, .3], [.19, .43], [.31, .3], [.33, .14], [.29, .03], [.32, -.02], [.38, .02], [.36, .12], [.355, .3], [.22, .46], [.19, .6], [.2, .82], [.3, .97], [.44, .93], [.52, .82], ...disco, [.82, .745], [.95, .84]],
    extra: [], color: [[elipse(.72, .8, .125), 'sol'], [elipse(.045, -.0, .03), 'rojo'], [elipse(.345, 0, .03), 'rojo']] },
  { linea: [[-.12, .64], [.04, .6], [.13, .42], ...escudo, [.145, .24], [.2, .34], [.3, .47], ...pico(.45, .65), [.62, .42], [.80, .27], [1.0, .24], [1.14, .36]], extra: [], color: [[escudo, 'mar']] },
  { linea: [[-.14, .56], [.08, .47], ...Array.from({ length: 58 }, (_, i) => { const u = i * .57; return [.45 + .22 * Math.sin(u + .3) * (.6 + .4 * Math.sin(u * .31)), .335 + .17 * Math.cos(u * 1.27) * (.62 + .38 * Math.cos(u * .23))]; }), [.62, .33], [.84, .25], [1.0, .27], [1.14, .22]],
    extra: [[[[.32, 1.0], [.33, .84], [.21, .67], [.13, .45], [.18, .21], [.38, .06], [.61, .06], [.77, .17], [.81, .33], [.79, .42], ...pico(.89, .58), [.81, .61], [.835, .67], [.795, .705], [.82, .76], [.765, .84], [.63, .85], [.59, .9], [.61, 1.0]], 'grafito']], color: [[elipse(.45, .335, .285, .225), 'rosa']] },
  { linea: [[-.14, .47], [.04, .47], ...[0, 1, 2].flatMap(b => { const x = .12 + b * .265; return [[x, .47], [x + .035, .43], [x + .06, .47], ...pico(x + .085, .5), ...pico(x + .12, .24), ...pico(x + .16, .66), ...pico(x + .185, .47)]; }), [.98, .47], [1.14, .44]], extra: [[corazon, 'rojo']], color: [[corazon, 'rosa']] },
  { linea: [[-.12, .8], [.0, .74], ...manzana, [.09, .57], [.10, .36], [.27, .205], [.48, .28], [.5, .16], [.55, .09], [.66, -.05], [.89, -.035], [.77, .1], [.58, .11], [.8, .16], [1.0, .14], [1.14, .26]], extra: [], color: [[manzana, 'rojo'], [hojita, 'verde']] },
  { linea: [[-.14, .97], [-.04, .955], ...pico(.12, .95), ...pico(.125, .47), ...pico(.0, .49), ...pico(.5, .06), ...pico(1.0, .49), ...pico(.875, .47), ...pico(.88, .95), [1.02, .96], [1.1, .92]],
    extra: [[[...pico(.70, .22), ...pico(.70, .08), ...pico(.79, .08), ...pico(.79, .30)], 'grafito'], ...gente.flatMap(g => [[g.cabeza, 'grafito'], [g.cuerpo, 'grafito'], ...g.piernas.map(p => [p, 'grafito'])]), [[[.31, .775], [.35, .8], [.375, .765]], 'grafito'], [[[.50, .765], [.545, .84], [.585, .85]], 'grafito'], [[[.635, .85], [.67, .84], [.705, .76]], 'grafito'], [[[.19, .77], [.155, .83], ...pico(.165, .85), [.16, .95]], 'grafito']],
    color: [[[[.05, .46], [.5, .09], [.95, .46]], 'rojo'], ...gente.map((g, i) => [g.cuerpo, ['rosa', 'azul', 'sol', 'verde'][i]])] }];
const RUEDA = ['rojo', 'sol', 'verde', 'mar', 'azul', 'rosa'];
const memoria = new Map(); // que dibujos ya se hicieron y cuantas veces se cambio su color
class Dibujo {
  constructor(id, hoja, x, y, e, d, indice) { this.x = () => this.lamina ? this.lamina.el.getBoundingClientRect().left + this.lamina.el.offsetWidth / 2 : hoja.caja.getBoundingClientRect().left + x + e / 2; this.id = id; this.hoja = hoja; this.indice = indice; const m = R => R.map(([a, b]) => [x + a * e, y + b * e]), g = memoria.get(id);
    this.extra = d.extra.map(([p, c], i) => hoja.suma({ q: curva(m(p)), w: Math.max(2.4, e * .0075), color: C[c], semilla: i * 7, afila: 6 }));
    this.color = d.color.map(([p, c], i) => { const P = m(p), l = P.map(q => q[1]), t = Math.max(...l) - Math.min(...l), paso = lim(6, 15, t * .075); return hoja.suma({ q: garabato(P, paso, -.75, i + 3), w: paso * .82, fibras: 4, base: c, color: C[c], fuerza: .6, bajo: true, afila: 0, semilla: i * 5 }); });
    if (g !== undefined) { for (const t of [...this.extra, ...this.color]) t.hecho = t.q.length - 1; this.tinta(g); } }
  tinta(g) { for (const t of this.color) t.color = C[RUEDA[(RUEDA.indexOf(t.base) + g) % 6]]; }
  // las fotos del consultorio se enmarcan y colorean en silencio
  async hacer() { if (memoria.has(this.id)) return; memoria.set(this.id, 0); const x = () => this.x?.(); if (this.extra.length) await recorrer(this.hoja, this.extra, 900, this.lamina ? '' : 'escribir', x); await recorrer(this.hoja, this.color, 800, 'colorear', x); }
  async otro() { if (!memoria.has(this.id) || this.ocupado) return; this.ocupado = true; const g = memoria.get(this.id) + 1; memoria.set(this.id, g); for (const t of this.color) t.hecho = 0; this.tinta(g); for (const t of this.color) this.hoja.borra(t.lim); await recorrer(this.hoja, this.color, 700, 'colorear', () => this.x?.()); this.ocupado = false; }
}

/* ---------- fotos: nacen como boceto y se colorean a trazos ---------- */
class Lamina {
  constructor(el) { this.el = el; this.img = el.querySelector('img'); }
  async preparar() { if (this.lista) return this.lista; return this.lista = (async () => { try { await this.img.decode(); } catch { this.el.classList.add('color'); this.fin = true; return; } if (quieta) { this.el.classList.add('color'); this.fin = true; return; }
    const w = Math.round(this.el.offsetWidth * Math.min(devicePixelRatio || 1, 1.5)), h = Math.round(w * this.el.offsetHeight / this.el.offsetWidth); const b = new Image(); b.src = this.img.getAttribute('src').replace('lapiz-foto', 'boceto-foto').replace('assets/video', 'assets/boceto-video'); try { await b.decode(); } catch { this.el.classList.add('color'); this.fin = true; return; }
    this.k = document.createElement('canvas'); this.k.width = w; this.k.height = h; const x = this.k.getContext('2d'); x.fillStyle = '#f6f5f0'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.drawImage(b, 0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.fillStyle = x.createPattern(teselas.grano ||= mosaico('#f6f5f0', .08, -1.05), 'repeat'); x.fillRect(0, 0, w, h); this.img.after(this.k); })(); }
  async colorear() { if (this.va) return this.va; return this.va = (async () => { await this.preparar(); if (this.fin) return; const { k } = this, w = k.width, h = k.height, x = k.getContext('2d'), paso = w / 6.5, q = garabato([[-paso, -paso], [w + paso, -paso], [w + paso, h + paso], [-paso, h + paso]], paso, -.8, 5), t = x.createPattern(this.img, 'no-repeat'); t.setTransform(new DOMMatrix().scale(w / this.img.naturalWidth, h / this.img.naturalHeight)); let a = 0;
    await animar(1000, p => { const b = Math.round((q.length - 1) * p); trazar(x, q, a, b, { w: paso * .74, fibras: 7, tinta: t }); a = b; if (oido.on && p < 1 && this.el.matches('.telefono')) oir(this.el, 'colorear', .72); });
    this.el.classList.add('color'); this.fin = true; setTimeout(() => { k.width = 0; k.remove(); this.k = null; }, 900); })(); }
}

/* ---------- la hoja y el camino del lapiz ---------- */
const sobre = $('#sobre'), foto = $('#foto'), pista = $('#pista'), sub = $('#sub'), final = $('#final'), cita = $('#cita');
const F1 = { sec: sobre, tira: $('#tira'), dir: 1, tx: 0 }, F2 = { sec: $('#consultorio'), tira: $('#tira2'), dir: -1, tx: 0 };
const F4 = {}, laminas = [...document.querySelectorAll('.lamina')].map(e => new Lamina(e)), fotos = laminas.slice(0, 7);
let W, A, alto, H1, H4, P0, circ, cf, cr, c1, titulo = [], relleno = [], uno, dos, tres, cuatro, dibujos = [], anillas = [];
const linea = (q, w, clave) => { let v = -1e9; return { q, w, ido: 0, hecho: 0, color: C.azul, clave: q.map(s => v = Math.max(v, clave(s))) }; };
function caja(x, y, w, h, r, vuelta = 1.5, desde = 0) { // rectangulo de esquinas redondas trazado a mano, al reves del reloj
  const o = [], L = [[x, y + h * .5], [x - 1, y + r], [x + r * .3, y + r * .3], [x + r, y], [x + w * .5, y - 2], [x + w - r, y + 1], [x + w - r * .3, y + r * .3], [x + w, y + r], [x + w + 2, y + h * .5], [x + w, y + h - r], [x + w - r * .3, y + h - r * .3], [x + w - r, y + h], [x + w * .5, y + h + 2], [x + r, y + h], [x + r * .3, y + h - r * .3], [x, y + h - r]];
  const n = Math.round(16 * vuelta); for (let i = 0; i <= n; i++) { const e = lim(0, 1, (i - 12) / 5) * 4 - lim(0, 1, (i - 28) / 5) * 7, p = L[((desde - i) % 16 + 16) % 16]; o.push([p[0] + (p[0] < x + w / 2 ? -e : e), p[1] + Math.cos(i * 1.7) * .8 + (p[1] < y + h / 2 ? -e : e)]); } return o; }
function medir() {
  W = raiz.clientWidth; A = $('.ventana').clientHeight; alto = enAlto.matches; const tope = alto ? 2 : 1.5, m = parseFloat(getComputedStyle($('.barra')).paddingLeft), gl = alto ? 3.4 : 4.2; dibujos = [];
  const letra = e => parseFloat(getComputedStyle(e).fontSize);
  P0 = alto ? 2 : 1; const pw = alto ? W : W * 1.02, arts = [...document.querySelectorAll('.servicio')], bots = [...document.querySelectorAll('.dibujo')], X = i => P0 * W + (i ? W + (i - 1) * pw : 0);
  F1.T = P0 * W + W + 5 * pw + 0;
  // fotos del consultorio, de derecha a izquierda
  const fh = A * (alto ? .60 : .62), fw = Math.min(fh * .5625, W * .72), hueco = alto ? W * .12 : W * .06; let sitios = [], x = alto ? -W * .13 : -W * .56;
  fotos.forEach((f, i) => { const w = i ? fw : (alto ? W * .74 : A * .50), h = i ? w / .5625 : w; if (alto && i === 0) x = -(W - w) / 2; x -= w; sitios.push([x, alto ? (i ? A * (i % 2 ? .19 : .24) : A * .43) : A * (i ? (i % 2 ? .14 : .25) : .30), w, h, [-2, 1.6, -1.4, 2.2, -1.8, 1.3, -2.2][i]]); x -= hueco; if (alto && i === 0) x = Math.min(x, -W - hueco * .3); });
  F2.T = -x + hueco * -1 + W * (alto ? .14 : .17);
  c1 = lienzo($('#trazos-hero'), 0, 0, W, A, tope);
  for (const f of [F1, F2]) { f.espera = f === F1 ? A * .45 : A * .12; f.viaje = (f.T - W) * (alto ? 1.15 : .95); f.alto = A + f.espera + f.viaje + A * .12; f.sec.style.height = f.alto + 'px'; f.tira.style.width = f.T + 'px'; f.hoja = new Hoja(f.tira, f.T, A, W, A, tope); }
  // titulo
  const e1 = alto ? Math.min((W - m * 2) / ancho('Salud con'), A * .05) : Math.min(W * .47 / ancho('Salud con'), A * .095), e2 = e1 * (alto ? 1.45 : 1.42);
  const y1 = alto ? A * .13 + e1 * 2.1 : A * .16 + e1 * 2.15, y2 = y1 + e2 * 2.5; const t1 = escribir('Salud con', m + e1 * .1, y1, e1), t2 = escribir('Alma.', m + e1 * .1, y2, e2);
  titulo = [...t1.map(q => ({ q, w: e1 * .125, c: C.grafito })), ...t2.map(q => ({ q, w: e2 * .135, c: C.rojo }))];
  sub.style.top = (alto ? A - letra(sub) * 1.12 * 3 - 26 : y2 + e2 * .86) + 'px';
  const h0 = y2 + e2 * .62, hv = parseFloat(sub.style.top) - 10 - h0, hR = Math.min(W * .15, hv * .16), hg = Math.min(W * .07, hv * .075);
  H = alto ? { x: W * .05, y: h0 - hv * .15, w: W * .95, h: hv * 1.3, L: Math.min((hv - hR * 1.16 - hg * 1.2) / .814, W * 1.05), R: hR, g: hg, vueltas: 1.35, inc: -.62 } : { x: W * .52, y: A * .045, w: W * .48, h: A * .955, L: A * .77, R: Math.min(A * .19, W * .125), g: A * .062, vueltas: 1.5, inc: -.27 };
  xh = lienzo(kh, H.x, H.y, H.w, H.h, tope); dibujarHelice(0);
  // foto y circulo
  const r = alto ? Math.min(W * .425, A * .25) : Math.min(A * .355, W * .215), cx = alto ? W * .5 : W * .265, cy = alto ? A * .47 : A * .56, w = r / .5185, h = w * 1.25; circ = { r, cx, cy };
  Object.assign(foto.style, { left: cx - w * .479 + 'px', top: cy - h * .548 + 'px', width: w + 'px', height: h + 'px' });
  const arco = []; for (let i = 0; i <= 40; i++) { const a = PI * i / 40; arco.push(`${(.479 + .511 * Math.cos(a)) * 100}% ${(.548 + .511 / 1.25 * Math.sin(a)) * 100}%`); } $('#dra').style.clipPath = `polygon(-5% -5%,105% -5%,${arco.join()})`;
  const z = r * 1.16; cr = lienzo($('#relleno'), w * .479 - z, h * .548 - z, z * 2, z * 2, tope); cf = lienzo($('#delante'), w * .479 - z, h * .548 - z, z * 2, z * 2, tope); cf.z = z;
  $('#toque').style.left = '26.4%'; $('#toque').style.top = '62.2%'; relleno = garabato(elipse(z, z, r * .97, r * .97, 60), r / 320 * 9 + 5, -.72, 3);
  // linea uno: subraya Alma, baja y da vueltas alrededor de ella
  const o = [], y3 = y2 + e2 * .42, fx = t2.fin; o.push([m + e2 * .1, y3 + 4], [m + (fx - m) * .5, y3 - 7], [fx + e2 * .1, y3 - 2]);
  if (alto) o.push([W * .94, y3 + A * .04], [W * .955, A * .62], [W * .95, A * .84], [W * .86, A * .93], [W * .76, A * .9], [W * .82, A * .85], [W * .87, A * .93], [W * .7, A * .985], [W * .5, A * 1.0], [W * .465, A * 1.06], [W * .36, A * 1.125], [W * .14, A * 1.18]);
  else o.push([W * .475, y3 + A * .03], [W * .5, A * .79], [W * .475, A * .885], [W * .425, A * .9], [W * .41, A * .845], [W * .455, A * .825], [W * .5, A * .9], [W * .5, A * 1.03], [(W * .5 + cx + r * 1.05) / 2, A * 1.03 + (cy - r * .62 - A * .03) * .5], [cx + r * 1.05, A + cy - r * .62]);
  const ini = alto ? PI + .3 : -.2, dir = alto ? -1 : 1, giros = alto ? 2.24 + 4 * PI : 1.2 + 4 * PI; for (let i = 0; i <= 62; i++) { const a = ini + dir * giros * i / 62, v = i / 26, rr = r * (1.035 + .035 * Math.sin(v * 5.1 + 1) + (i > 57 ? (i - 57) * .012 : 0)); o.push([cx + Math.cos(a) * rr * 1.01 + Math.sin(v * 2.2) * r * .02, A + cy + Math.sin(a) * rr]); }
  uno = linea(curva(o), gl, s => s[1]); uno.copia = F1.hoja.suma({ q: uno.q, w: gl, color: C.azul, dy: -A });
  uno.arranque = uno.q.findIndex((s, i) => i && s[0] < uno.q[i - 1][0] || s[1] > uno.q[0][1] + 6);
  const pi = pista.style, sv = $('.pista svg').style; if (alto) { pi.left = W * .42 + 'px'; pi.top = cy + r * 1.16 + 'px'; Object.assign(sv, { width: '19vw', right: '101%', top: '-70%', transform: 'rotate(56deg)' }); }
  else { pi.left = W * .565 + 'px'; pi.top = A * .43 + 'px'; Object.assign(sv, { width: '7.5vw', right: '104%', top: '20%', transform: '' }); }

  // linea dos: sale a la derecha, subraya cada servicio y se vuelve su dibujo
  arts.forEach((a, i) => Object.assign(a.style, alto ? { left: X(i) + m + 'px', width: W - m * 2 + 'px', top: A * (i ? .555 : .17) + 'px' } : { left: X(i) + W * (i ? .07 : .09) + 'px', width: W * (i ? .39 : .52) + 'px', top: A * [.25, .43, .36, .41, .46, .57][i] + 'px' }));
  const t = F1.tira.getBoundingClientRect(), caja1 = e => { const b = e.getBoundingClientRect(), l = e.querySelectorAll('.pal'), u = l[l.length - 1].getBoundingClientRect(); let der = 0; l.forEach(s => { if (Math.abs(s.offsetTop - l[l.length - 1].offsetTop) < 8) der = Math.max(der, s.getBoundingClientRect().right); }); return { x: b.left - t.left, y: u.bottom - t.top, w: der - b.left }; };
  const f = o[o.length - 1], h2 = caja1(arts[0].querySelector('h2')), sx = h2.x, sy = h2.y + 2, sw = h2.w, d = [[f[0], f[1] - A]];
  if (alto) d.push([f[0] + r * .4, f[1] - A - r * .1], [W * .97, A * .8], [W * 1.1, A * .925], [W * 1.5, A * .94], [W * 1.86, A * .92]); else d.push([f[0] - r * .16, f[1] - A + r * .12], [f[0] - r * .02, A * .94], [W * .5, A * .95], [W * .74, A * .945], [W * .9, A * .9]);
  d.push([X(0) - W * .02, A * .72], [X(0) + W * (alto ? .02 : .035), A * .55], [X(0) + W * (alto ? -.05 : -.005), A * .5], [X(0) - W * (alto ? .06 : .02), A * .6], [X(0) + W * .03, A * .57]);
  d.push(...(alto ? [[X(0) + W * .02, sy + 30], [sx + sw * .3, sy + 2], [sx + sw, sy - 5]] : [[sx - W * .02, sy + 30], [sx + sw * .3, sy], [sx + sw, sy - 6]]));
  const cajas = DIB.map((_, i) => alto ? (i ? [X(i) + (W - Math.min(A * .33, W * .72)) / 2, A * .165, Math.min(A * .33, W * .72)] : [X(0) + W * .22, A * .70, A * .225]) : (i ? [X(i) + W * .53, 0, Math.min(A * .56, W * .34)] : [X(0) + W * .67, A * .2, A * .56])), marcas = [];
  DIB.forEach((D, i) => { if (!alto && i) { const b = caja1(arts[i].querySelector('h3')); cajas[i][1] = lim(A * .13, A * .94 - cajas[i][2], b.y - 4 - D.linea[0][1] * cajas[i][2]); } const [ex, ey, e] = cajas[i];
    if (i === 0) d.push(...(alto ? [[X(0) + W * .945, sy + A * .05], [X(0) + W * .955, A * .52], [X(0) + W * .9, A * .645], [X(0) + W * .5, A * .665], [ex - e * .2, ey - e * .09]] : [[ex - e * .36, ey + e * .13]]));
    else if (alto) { if (i === 1) d.push([X(1) - W * .02, A * .86], [X(1) + W * .012, A * .72], [X(1) + W * .016, A * .5]); }
    else { const b = caja1(arts[i].querySelector('h3')), y = b.y + 3; d.push(...(i === 1 ? [] : [[b.x - W * .075, y - A * .035]]), [b.x - W * .03, y + (i === 1 ? A * .008 : -A * .001)], [b.x + b.w * .25, y + 2], [b.x + b.w, y - 5]); } 
    d.push(...D.linea.map(([a, b]) => [ex + a * e, ey + b * e])); marcas[i] = d.length - (i ? 4 : 3); Object.assign(bots[i].style, { left: ex + 'px', top: ey + 'px', width: e + 'px', height: e + 'px' }); });
  const xs = F1.T - W * (alto ? .022 : .07); d.push([alto ? xs - W * .01 : xs - W * .03, A * (alto ? .52 : .72)], [xs, A * .85], [xs + 2, A * 1.0], [xs, A * 1.06]);
  const q2 = curva(d); dos = F1.hoja.suma(linea(q2, gl, s => s[0])); DIB.forEach((D, i) => dibujos.push(new Dibujo('s' + i, F1.hoja, ...cajas[i], D, q2.m[marcas[i]]))); bots.forEach((b, i) => b.onclick = () => dibujos[i].otro());

  // linea tres: va hacia la izquierda, de foto en foto
  const T = F2.T, h22 = $('#consultorio-titulo'); Object.assign(h22.style, alto ? { left: T - W + m + 'px', width: W - m * 2 + 'px', top: A * .15 + 'px' } : { left: T - W * .46 + 'px', width: W * .38 + 'px', top: A * .30 + 'px' });
  sitios = sitios.map(s => [s[0] + T, ...s.slice(1)]); fotos.forEach((l, i) => { const [x, y, w, h, g] = sitios[i]; Object.assign(l.el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', transform: `rotate(${g}deg)` });
    const c = Math.cos(g * PI / 180), s = Math.sin(g * PI / 180), k = 9, R = ([a, b]) => [x + w / 2 + a * c - b * s, y + h / 2 + a * s + b * c], v = (dx, dy) => [[-w / 2 - k, -h / 2 - k], [w / 2 + k, -h / 2 - k - dx], [w / 2 + k + dy, h / 2 + k], [-w / 2 - k, h / 2 + k + dx], [-w / 2 - k - dy, -h / 2 - k * 2.4]].flatMap(([a, b]) => pico(a, b)).map(R);
    dibujos.push(new Dibujo('f' + i, F2.hoja, 0, 0, 1, { extra: [[v(0, 2), 'grafito'], [v(5, -3), 'grafito']], color: [] }, 0)); dibujos[dibujos.length - 1].lamina = l; });
  const u = h22.getBoundingClientRect(), tt = F2.tira.getBoundingClientRect(), ux = u.left - tt.left, uy = u.bottom - tt.top + 10, xe = T - W * (alto ? .022 : .07), n3 = [[xe, -A * .06], [xe + 1, A * .03]];
  if (alto) n3.push([xe, A * .2], [xe - W * .03, uy], [ux + u.width * .5, uy + 6], [ux + 6, uy + 2], [T - W * 1.02, uy + A * .08]); else n3.push([xe + W * .01, A * .3], [xe, uy - A * .02], [ux + u.width * .6, uy + 8], [ux + u.width * .1, uy + 2], [ux - W * .05, uy + A * .06]);
  sitios.forEach(([x, y, w, h], i) => { if (alto && i === 0) return; const g = hueco / 2, arriba = i % 2, yy = y + h * (arriba ? .3 : .72); n3.push([x + w * .5, yy]); const lx = x - g, s = Math.min(g * .8, A * .05); if (i < 6) n3.push([x - g * .2, yy], [lx - s * .7, yy + s], [lx, yy + s * 2], [lx + s * .7, yy + s], [lx - s * .2, yy - s * .2]); });
  const ul = W * (alto ? .035 : .07); n3.push([ul + W * .02, A * .62], [ul, A * .82], [ul, A * 1.0], [ul + 2, A * 1.06]); tres = F2.hoja.suma(linea(curva(n3), gl, s => -s[0]));

  // linea cuatro: videos, agenda y firma
  H4 = final.offsetHeight; F4.hoja = new Hoja(final, W, H4, W, A, tope); const b4 = final.getBoundingClientRect(), en = e => { const b = e.getBoundingClientRect(); return { x: b.left - b4.left, y: b.top - b4.top, w: b.width, h: b.height }; };
  const v2 = en($('#videos-titulo')), vw = Math.max(...[...$('#videos-titulo').querySelectorAll('.pal')].map(p => p.getBoundingClientRect().right)) - b4.left, n4 = [[ul, -A * .06], [ul + 1, A * .03]], vy = v2.y + v2.h + 6;
  if (alto) n4.push([ul - W * .01, vy - 30], [v2.x + W * .06, vy], [vw * .6, vy - 2], [W * .9, vy + 6], [W * .95, vy + A * .045]); else n4.push([ul, vy - A * .05], [v2.x + W * .02, vy], [vw, vy - 4], [vw + W * .06, vy + A * .03], [vw + W * .03, vy + A * .075], [v2.x + W * .1, vy + A * .06], [v2.x - W * .005, vy + A * .13]);
  const tel = [...document.querySelectorAll('.telefono')].map(en), hitos = []; tel.forEach((p, i) => { const k = 11, b = caja(p.x - k, p.y - k, p.w + k * 2, p.h + k * 2, 30, alto ? 1.625 : 1.5, alto ? 5 : 0); if (!alto && i) n4.push([p.x - k - W * .043, p.y + p.h * .26]); n4.push(...b); hitos.push([p.y, n4.length - 1]); if (alto) n4.push([p.x + p.w + k - 6, p.y + p.h + k + A * .012], [Math.min(W * .95, p.x + p.w + W * .1), p.y + p.h + A * .05], [Math.min(W * .9, p.x + p.w + W * .03), p.y + p.h + A * .1]); });
  const ag = en(cita), ul3 = tel[2]; if (!alto) n4.push([ul3.x + ul3.w + W * .045, ul3.y + ul3.h * .3], [ul3.x + ul3.w + W * .07, ul3.y + ul3.h * .7], [ul3.x + ul3.w + W * .045, ul3.y + ul3.h + A * .1], [ag.x + ag.w + W * .02, ag.y - A * .05]);
  n4.push(...caja(ag.x, ag.y, ag.w, ag.h, 26, 2.625, 5)); hitos.push([ag.y, n4.length - 1]); const es = en($('#estudio')), ey = es.y + es.h;
  const ab = ag.y + ag.h, di = es.y - A * .05 - ab; n4.push([ag.x + ag.w - 4, ab + A * .015], [Math.min(W * .965, ag.x + ag.w + W * .04), ab + di * .3], [W * .6, ab + di * .62], [W * .08, ab + di * .8], [W * .012, es.y - A * .01], [W * .014, es.y + es.h * .72], [es.x + W * .05, ey + 8], [es.x + es.w * .5, ey + 2], [es.x + es.w, ey - 4]);
  const cs = alto ? A * .05 : A * .06, cxx = alto ? W * .85 : Math.min(es.x + es.w + W * .1, W * .9), cyy = alto ? ey + A * .11 : ey - A * .07; n4.push(...corazon.map(([a, b]) => [cxx + (a - .5) * cs * 2, cyy + (b - .3) * cs * 2])); 
  { const q = curva(n4); cuatro = F4.hoja.suma(linea(q, gl, s => s[1])); cuatro.hitos = hitos.map(([y, i]) => [y, q.m[i]]); }
  anillas = Array.from({ length: 7 }, (_, i) => F4.hoja.suma({ q: curva(elipse(ag.x + ag.w * (.14 + i * .12), ag.y - 6, 6, 17, 14, .2, 1.15)), w: 3, color: C.grafito, afila: 4, semilla: i * 3 })); if (memoria.has('ag')) anillas.forEach(t => t.hecho = t.q.length - 1);
}
const largoTitulo = () => titulo.reduce((s, t) => s + t.q.length, 0);
function pintarTitulo(a, b) { let n = 0; for (const [i, t] of titulo.entries()) { const l = t.q.length, x = lim(0, l - 1, Math.round(a - n)), y = lim(0, l - 1, Math.round(b - n)); if (y > x) trazar(c1, t.q, x, y, { w: t.w, tinta: mina(c1, t.c, .74), semilla: i * 13, afila: 9 }); n += l; } }
function pintarUno(n) { const a = uno.hecho, b = n, t = { w: uno.w, afila: 14 }; if (b <= a) return; trazar(c1, uno.q, a, b, { ...t, tinta: mina(c1, C.azul, .8) }); F1.hoja.avanza(uno.copia, b); uno.hecho = b;
  const abajo = k => uno.q[k][1] - A > circ.cy + circ.r * .1; let i = a; while (i < b) { const fr = abajo(i); let j = i; while (j < b && abajo(j + 1) === fr) j++; if (j === i) j++; if (fr) trazar(cf, uno.q, i, Math.min(j, b), { ...t, tinta: mina(cf, C.azul, .8), dx: cf.z - circ.cx, dy: cf.z - circ.cy - A }); i = j; } }
function pintarRelleno(a, b) { trazar(cr, relleno, a, b, { w: 11, fibras: 5, tinta: mina(cr, C.sol, .62) }); }

/* ---------- desplazamiento ---------- */
let abierta = false, corre = false, intro = true, reloj = 0;
const roce = (l, i, v, nueva) => { const s = l.q[Math.round(l.ido)]; voz('linea', Math.min(1, v / 5) ** .6 * (nueva ? 1 : .35) * (.8 + ruido(l.ido * .11) * .5), s[0] - (i === 1 ? F1.tx : i === 2 ? F2.tx : 0)); }; // sobre lo ya trazado apenas roza
const hasta = (l, v) => { let a = 0, b = l.q.length - 1; while (a < b) { const m = a + b + 1 >> 1; l.clave[m] <= v ? a = m : b = m - 1; } return a; };
const colocar = () => { for (const f of [F1, F2]) { f.a = lim(0, 1, (scrollY - f.top - f.espera) / f.viaje); f.tx = (f.dir > 0 ? f.a : 1 - f.a) * (f.T - W); f.tira.style.transform = `translate3d(${-f.tx}px,0,0)`; f.dy = scrollY < f.top ? f.top - scrollY : Math.min(0, f.top + f.alto - A - scrollY); f.ve = Math.abs(f.dy) < A; if (Math.abs(f.dy) < A * 1.6) f.hoja.cerca(f.tx, 0, f.tx + W, A); else f.hoja.cerca(-1e7, 0, -1e7, 0); }
  const y = scrollY - F4.top; F4.ve = y > -A; F4.hoja.cerca(0, y, W, y + A); };
const pendientes = [...document.querySelectorAll('.servicio, .consultorio h2, .videos h2')].map(e => ({ e, t: e.matches('.escrito') ? [e] : [...e.querySelectorAll('.escrito')] }));
function cuadro() { corre = false; const y = scrollY, fin = y > raiz.scrollHeight - innerHeight - 6; colocar(); verHelice = y < A; raiz.classList.toggle('bajo', y > 24);
  const metas = [[uno, y < A * 2 + F1.alto, y < 8 ? (intro ? 0 : uno.arranque) : y > A * .72 ? 1e9 : Math.max(uno.arranque, hasta(uno, y + A * .7)), n => pintarUno(n)],
    [dos, F1.ve, y - F1.top < F1.espera * .75 ? 0 : F1.a > .985 ? 1e9 : hasta(dos, F1.tx + W * (alto ? .8 : .84)), n => F1.hoja.avanza(dos, n)],
    [tres, F2.ve, y < F2.top - A * .5 ? 0 : F2.a > .985 ? 1e9 : hasta(tres, -(F2.tx + W * ((alto ? .2 : .26) + (alto ? -.2 : .23) * (1 - Math.min(1, F2.a * 7))))), n => F2.hoja.avanza(tres, n)],
    [cuatro, F4.ve, y < F4.top - A * .6 ? 0 : fin ? 1e9 : cuatro.hitos.reduce((v, [h, i]) => y - F4.top + A * .4 > h ? Math.max(v, i) : v, hasta(cuatro, y - F4.top + A * .74)), n => F4.hoja.avanza(cuatro, n)]];
  let vivo = false, duena = 0; const ahora = performance.now(), dt = lim(8, 50, ahora - reloj); reloj = ahora; metas.forEach(([l, ve, meta, pinta], i) => { meta = Math.min(meta, l.q.length - 1); const antes = l.ido, tinta0 = l.hecho, d = meta - l.ido, v = Math.max(3, Math.abs(d) * .085); l.ido = quieta || !ve || Math.abs(d) <= v ? meta : l.ido + Math.sign(d) * Math.min(v, i ? 60 : 42); if (l.ido !== meta) vivo = true; pinta(Math.round(l.ido)); if (oido.on && ve && l.ido !== antes) roce(l, i, Math.abs(l.ido - antes) * 3 / dt, l.hecho > tinta0); if (l.ido > 0) duena = i; });
  raiz.classList.toggle('llego', uno.hecho >= uno.q.length - 1);
  if (dos.ido > 0 && !abierta && F1.tx > W * .06) abrir(true);
  for (const d of dibujos) if (!memoria.has(d.id)) { if (d.lamina) { if (F2.ve) { const b = d.lamina.el.getBoundingClientRect(); if (b.right > W * .12 && b.left < W * .86 && b.top < A * .7) d.hacer(); } } else if (F1.ve && dos.hecho >= d.indice) d.hacer(); }
  for (let i = pendientes.length; i--;) { const b = pendientes[i].e.getBoundingClientRect(); if (b.left < W * .8 && b.right > W * .1 && b.top < A * .82 && b.bottom > 0) { redactar(pendientes[i].t, Math.min(1500, 300 + pendientes[i].e.textContent.length * 9), -1); pendientes.splice(i, 1); } }
  for (const l of laminas) if (!l.fin) { const b = l.el.getBoundingClientRect(); if (b.left < W * 1.7 && b.right > -W * .7 && b.top < A * 1.7 && b.bottom > -A * .7) { l.preparar(); const mx = (b.left + b.right) / 2, my = (b.top + b.bottom) / 2; if (mx > W * .16 && mx < W * .72 + (l.el.matches('.telefono') ? W : 0) && my > A * .1 && my < A * .72) l.colorear(); } }
  if (!memoria.has('ag') && cita.getBoundingClientRect().top < A * .55) { memoria.set('ag', 1); cita.classList.add('vista'); redactar([...cita.querySelectorAll('.escrito')], 1300, -1); recorrer(F4.hoja, anillas, 700, 'escribir'); }
  aqui();
  if (!turno) { const l = metas[duena][0], s = l.q[Math.round(l.ido)]; duena === 0 ? punta(s[0] - (y >= A ? F1.tx : 0), s[1] - A + F1.dy) : duena === 3 ? punta(s[0], s[1] - y + F4.top) : punta(s[0] - (duena === 1 ? F1 : F2).tx, s[1] + (duena === 1 ? F1 : F2).dy); }
  if (vivo) mover(); }
function mover() { if (!corre) { corre = true; requestAnimationFrame(cuadro); } }
addEventListener('scroll', mover, { passive: true });
for (const l of laminas) l.el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') l.colorear(); });
for (const l of fotos) l.el.addEventListener('click', () => l.colorear());

/* arrastrar la hoja de lado, con el dedo, el raton o el trackpad */
for (const f of [F1, F2]) { const v = f.sec.querySelector('.ventana'), k = () => f.dir * f.viaje / (f.T - W); let x0 = null, vx = 0, movio = 0;
  v.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); scrollBy({ top: e.deltaX * k(), behavior: 'instant' }); } }, { passive: false });
  v.addEventListener('pointerdown', e => { if (e.button) return; x0 = e.clientX; vx = movio = 0; });
  addEventListener('pointermove', e => { if (x0 === null) return; const d = x0 - e.clientX; if (!movio && Math.abs(d) < 8) return; movio += Math.abs(d); x0 = e.clientX; vx = vx * .6 + d * .4; scrollBy({ top: d * k(), behavior: 'instant' }); });
  const suelta = () => { if (x0 === null) return; x0 = null; const g = () => { if (x0 !== null || Math.abs(vx) < .6) return; scrollBy({ top: vx * k(), behavior: 'instant' }); vx *= .93; requestAnimationFrame(g); }; if (!quieta && movio) g(); };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta); v.addEventListener('dragstart', e => e.preventDefault()); v.addEventListener('click', e => { if (movio > 12) { e.stopPropagation(); e.preventDefault(); } }, true); }

/* ---------- presionar ---------- */
async function abrir(solo) { if (abierta) return; abierta = true; raiz.classList.add('abierta'); foto.setAttribute('aria-expanded', 'true'); const mio = solo ? -1 : (turno = 2);
  if (mio === 2) pinta(C.sol); let hecho = 0; const n = relleno.length - 1;
  await animar(solo ? 500 : 950, p => { const b = Math.min(relleno.length - 1, Math.round(n * p)); pintarRelleno(hecho, b); hecho = b; if (oido.on && p < 1) oir(foto, 'colorear', solo ? .55 : .9); if (turno === 2 && mio === 2) { const s = relleno[b], r = $('#relleno').getBoundingClientRect(); punta(r.left + s[0], r.top + s[1]); } });
  if (mio === 2) pinta(C.grafito); if (alto && mio === 2) scrollTo({ top: F1.top + F1.espera + W * F1.viaje / (F1.T - W), behavior: quieta ? 'auto' : 'smooth' });
  if (alto && mio === 2 && !quieta) await new Promise(r => setTimeout(r, 450));
  await redactar([...document.querySelectorAll('#texto .escrito')], 4200, mio); if (turno === 2) turno = 0; pinta(C.azul); mover(); }
foto.addEventListener('click', () => { if (raiz.classList.contains('llego')) abrir(false); });

/* ---------- videos: uno a la vez, y al salir se sueltan ---------- */
const sonido = $('#sonido'), telefonos = [...document.querySelectorAll('.telefono')]; let suena = false, activo = null;
const rotulo = () => sonido.textContent = suena ? 'Silenciar' : 'Activar sonido';
function soltar(t) { const v = t.querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); t.classList.remove('andando'); if (activo === t) { activo = null; sonido.hidden = true; } }
telefonos.forEach((t, i) => { const v = t.querySelector('video'), b = t.querySelector('.ver'); v.addEventListener('playing', () => t.classList.add('andando'));
  v.addEventListener('pause', () => { t.classList.remove('andando'); }); 
  b.addEventListener('click', async () => { if (activo === t && !v.paused) { v.pause(); return; } if (activo && activo !== t) soltar(activo); activo = t; if (!v.getAttribute('src')) v.src = v.dataset.src; v.muted = !suena; t.append(sonido); sonido.hidden = false; rotulo(); laminas[7 + i].colorear(); try { await v.play(); } catch { v.muted = true; suena = false; rotulo(); v.play().catch(() => {}); } }); });
sonido.addEventListener('click', () => { suena = !suena; if (activo) activo.querySelector('video').muted = !suena; rotulo(); });
const mirar = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting && activo === e.target) soltar(e.target); })); telefonos.forEach(t => mirar.observe(t));

/* ---------- boton de sonido ---------- */
oido.calla = () => suena && activo && !activo.querySelector('video').paused; // el video con voz manda
{ const b = $('#oir'); b.addEventListener('click', async () => { const va = !oido.on; b.setAttribute('aria-pressed', va); oido.on = va; if (!va) { oido.ctx?.suspend(); sesion(false); return; }
    try { await encender(); } catch { oido.on = false; sesion(false); b.setAttribute('aria-pressed', 'false'); return; }
    if (oido.on) { const r = b.getBoundingClientRect(); animar(750, p => { if (p < 1) voz('escribir', .9, r.left); }); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { oido.ctx?.suspend(); mudo?.pause(); } else if (oido.on) sesion(true); }); }

/* ---------- menu ---------- */
const abre = $('.abre'), menu = $('#menu'), cerrar = () => { raiz.classList.remove('abierto'); abre.setAttribute('aria-expanded', 'false'); abre.setAttribute('aria-label', 'Abrir menú'); };
abre.addEventListener('click', () => { if (raiz.classList.contains('abierto')) return cerrar(); raiz.classList.add('abierto'); abre.setAttribute('aria-expanded', 'true'); abre.setAttribute('aria-label', 'Cerrar menú'); });
addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
const destino = id => ({ hero: 0, sobre: F1.top + 1, servicios: F1.top + F1.espera + P0 * W * F1.viaje / (F1.T - W), consultorio: F2.top + 1, videos: F4.top + 1, agenda: F4.top + $('#agenda').offsetTop + Math.max(0, ($('#agenda').offsetHeight - A) / 2) })[id];
function ir(id) { const y = destino(id); if (y === undefined) return false; cerrar(); if (quieta || Math.abs(y - scrollY) < A * 1.6) scrollTo({ top: y, behavior: quieta ? 'instant' : 'smooth' }); else { raiz.classList.add('salto'); setTimeout(() => { scrollTo({ top: y, behavior: 'instant' }); mover(); setTimeout(() => raiz.classList.remove('salto'), 60); }, 170); } return true; }
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && ir(a.hash.slice(1))) { e.preventDefault(); history.replaceState(null, '', a.hash); } });
let actual = ''; function aqui() { const y = scrollY + A * .4, s = y < F1.top ? '' : F1.tx < P0 * W - W * .4 && y < F1.top + F1.alto ? 'sobre' : y < F2.top ? 'servicios' : y < F4.top ? 'consultorio' : y < F4.top + $('#agenda').offsetTop ? 'videos' : ''; if (s === actual) return; actual = s; menu.querySelectorAll('a').forEach(a => a.classList.toggle('aqui', a.hash === '#' + s)); }

/* ---------- empezar ---------- */
function rehacer() { const fr = [uno, dos, tres, cuatro].map(l => l ? l.hecho / (l.q.length - 1) : 0); F1.tira.style.transform = F2.tira.style.transform = ''; medir(); F1.top = sobre.offsetTop; F2.top = F2.sec.offsetTop; F4.top = final.offsetTop;
  [uno, dos, tres, cuatro].forEach((l, i) => { const n = Math.round(fr[i] * (l.q.length - 1)); l.ido = n; l.hecho = 0; if (!i) pintarUno(n); else l.hecho = n; }); if (abierta) pintarRelleno(0, relleno.length - 1); colocar(); }
async function empezar() {
  await Promise.race([document.fonts.load('30px "Reenie Beanie"'), new Promise(r => setTimeout(r, 1800))]);
  history.scrollRestoration = 'manual'; rehacer(); let ancW = W, ancA = innerHeight;
  addEventListener('resize', () => { if (raiz.clientWidth === ancW && Math.abs(innerHeight - ancA) < 130) return; const p = scrollY / raiz.scrollHeight; ancW = raiz.clientWidth; ancA = innerHeight; rehacer(); pintarTitulo(0, largoTitulo()); scrollTo({ top: p * raiz.scrollHeight, behavior: 'instant' }); mover(); });
  raiz.classList.add('lista'); if (location.hash.length > 1) ir(location.hash.slice(1)); turno = 1; pinta(C.grafito); const T = largoTitulo(); let hecho = 0; const lleva = () => { if (turno === 1 && scrollY > 8) { turno = 0; pinta(C.azul); mover(); } return turno === 1; };
  await animar(1900, p => { const b = T * p; pintarTitulo(hecho, b); hecho = b; if (p < 1) voz('linea', .7, W * .25); let n = b; for (const t of titulo) { if (n < t.q.length) { if (lleva()) { pinta(t.c); punta(t.q[Math.floor(n)][0], t.q[Math.floor(n)][1]); } break; } n -= t.q.length; } });
  if (lleva()) pinta(C.grafito); await redactar([sub], 650, 1);
  let u = 0; const alternar = async (ms, f) => { u = 0; await animar(ms, p => { const t = performance.now(); if (p < 1 && t - u < 45) { if (lleva()) f(p, false); return; } u = t; f(p, true); }); };
  await alternar(1000, (p, d) => { pLinea = p; if (p < 1) voz('linea', .6, W * .7); if (d) dibujarHelice(0); if (lleva()) punta(...H.sitio(p * 1.12 - .06)); });
  const cajas = [C.azul, C.rojo, C.sol, C.verde, C.rosa, C.mar];
  await alternar(1500, (p, d) => { pColor = p; if (p < 1) voz('colorear', .75, W * .7); if (d) dibujarHelice(0); if (lleva()) { pinta(cajas[Math.floor(p * 11.9) % 6]); const s = H.sitio(p * 1.12 - .06), k = Math.sin(p * 70) * H.g * .7; punta(s[0] + k, s[1] - k * .6); } });
  intro = false; if (turno === 1) turno = 0; pinta(C.azul); mover(); }
empezar();
})();
