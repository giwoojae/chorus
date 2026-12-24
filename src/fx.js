// 이펙트 빛. 뽑기와 전투가 함께 쓴다. 규칙은 DESIGN-FX.md: 번쩍 - 퍼짐 - 타서 흩어짐
// img/x_fx.webp는 흑백 한 장이다(가로 여덟 칸이 시간). 무기 색은 처음 쓸 때 여기서 입힌다
export const INK = "#14123a", CORE = "#fffbe6", CALM = matchMedia("(prefers-reduced-motion:reduce)").matches;
const AT = { flash: [0, 208, 158], slash: [158, 208, 184], ring: [342, 208, 206], swirl: [548, 208, 176], bolt1: [724, 256, 46], bolt2: [770, 256, 46], comet: [816, 208, 28], puff0: [844, 112, 64], puff1: [908, 112, 80], puff2: [988, 112, 66] };
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, out = x => 1 - (1 - cl(x)) ** 4, HOT = 13 / 208;   // HOT: 섬광 그림에서 뜨거운 점의 자리
let src = null, dim = 1; const made = new Map(), dots = new Map(), bars = new Map(), SMOKE = "smoke";
const canvas = (w, h) => { const v = document.createElement("canvas"); v.width = w; v.height = h; return v; };
export function load() { if (!src) { src = new Image(); src.src = pic("x_fx"); } return src; }
// 겹친 빛이 많을수록 하나하나를 옅게 해서 적이 묻히지 않게 한다
export const crowd = n => dim = (CALM ? .6 : 1) * (n < 12 ? 1 : Math.max(.42, 12 / n)); if (CALM) dim = .6;

/* ---------- 색 입히기 ---------- */
function ramp(col) {
  if (col === SMOKE) return [[22, 18, 28], [62, 54, 66], [112, 102, 112], [168, 158, 162]]; const n = parseInt(col.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, M = Math.max(r, g, b), m = Math.min(r, g, b), D = M - m, l = (M + m) / 510;
  let h = D ? M === r ? (g - b) / D % 6 : M === g ? (b - r) / D + 2 : (r - g) / D + 4 : 0; const s = !D ? 0 : D / 255 / (1 - Math.abs(2 * l - 1)), S = s < .45 ? s : 1;
  const hsl = (H, L) => { const c = (1 - Math.abs(2 * L - 1)) * S, x = c * (1 - Math.abs((H + 12) % 2 - 1)), k = L - c / 2, q = Math.floor((H + 6) % 6); return [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][q].map(v => (v + k) * 255); };
  return [hsl(h - .25, .15), hsl(h - .12, .48), hsl(h + .12, .73), [255, 253, 244]];   // 식은 가장자리에서 흰 심지로
}
const tables = new Map(); function table(col) {
  let t = tables.get(col); if (t) return t; t = new Uint8Array(1024); const q = ramp(col), X = [0, .38, .72, 1]; for (let i = 0; i < 256; i++) { const v = i / 255, k = v < X[1] ? 0 : v < X[2] ? 1 : 2, f = (v - X[k]) / (X[k + 1] - X[k]); for (let j = 0; j < 3; j++) t[i * 4 + j] = q[k][j] + (q[k + 1][j] - q[k][j]) * f; t[i * 4 + 3] = v < .03 ? 0 : Math.min(255, v ** .85 * 286); } tables.set(col, t); return t;
}
function get(n, col) {
  const id = n + col, o = made.get(id); if (o) return o; if (!load().naturalWidth) return null; const [y, w, h] = AT[n], v = canvas(w * 8, h), g = v.getContext("2d", { willReadFrequently: true }); g.drawImage(src, 0, y, w * 8, h, 0, 0, w * 8, h); const d = g.getImageData(0, 0, w * 8, h), p = d.data, t = table(col); for (let i = 0; i < p.length; i += 4) { const k = p[i] * 4; p[i] = t[k]; p[i + 1] = t[k + 1]; p[i + 2] = t[k + 2]; p[i + 3] = t[k + 3]; }
  const z = canvas(w * 8, h); z.getContext("2d").putImageData(d, 0, 0); made.set(id, z); return z;
}
// 싸우기 전에 미리 색을 입혀 둔다. 한 번에 하나씩 해서 화면이 멈추지 않는다
export function warm(list) { load(); const L = list.filter(([n, c]) => !made.has(n + c)); const go = () => { if (!L.length) return; if (src.naturalWidth) get(...L.shift()); setTimeout(go, 30); }; go(); }
export const need = (t, c) => ({ note: ["flash", "comet"], fan: ["flash", "slash"], orbit: ["slash"], ring: ["ring", "flash"], bolt: ["bolt1", "bolt2", "flash"], bomb: ["swirl", "flash", "ring", "comet"], beam: ["comet", "bolt1", "flash"], rang: ["slash"] })[t].map(n => [n, c]);

/* ---------- 조각 ---------- */
// p는 0에서 1로 가는 시간. 몸통을 칠하고 그 위에 빛을 더한다
function put(c, n, col, p, x, y, wd, { hh, rot = 0, al = 1, glow = .5, fy = 1, ax = .5 } = {}) {
  const v = get(n, col); if (!v || wd < 2 || al <= 0) return; const [, w, h] = AT[n], f = Math.min(6, Math.floor(cl(p) * 7)), H = hh || wd * h / w; c.save(); c.translate(x, y); if (fy !== 1) c.scale(1, fy); c.rotate(rot); c.globalAlpha = cl(al) * (dim < 1 ? .4 + .6 * dim : 1); c.drawImage(v, f * w, 0, w, h, -wd * ax, -H / 2, wd, H); if (glow * dim > .12 && col !== SMOKE) { c.globalCompositeOperation = "lighter"; c.globalAlpha = cl(al * glow * dim); c.drawImage(v, f * w, 0, w, h, -wd * ax, -H / 2, wd, H); } c.restore();
}
function soft(col) { let v = dots.get(col); if (v) return v; v = canvas(64, 64); const g = v.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, col); q.addColorStop(.35, col + "88"); q.addColorStop(1, col + "00"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); dots.set(col, v); return v; }
export function flame(c, x, y, r, col, al) { c.globalAlpha = cl(al); c.drawImage(soft(col), x - r, y - r * 1.8, r * 2, r * 3.6); c.globalAlpha = 1; }   // 풀밭에서도 제 색이 나게 더하지 않고 덮는다
export function glow(c, x, y, r, col, al = 1, fy = 1) { al *= dim; if (al < .02 || r < 1) return; c.globalCompositeOperation = "lighter"; c.globalAlpha = cl(al); c.drawImage(soft(col), x - r, y - r * fy, r * 2, r * 2 * fy); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; }
function dark(c, x, y, r, al, fy = 1) { al *= dim; if (al < .02) return; c.globalAlpha = al; c.drawImage(soft("#1a1030"), x - r, y - r * fy, r * 2, r * 2 * fy); c.globalAlpha = 1; }
const ran = s => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// 불티: 처음에 빠르고 금방 느려지는 가는 빛줄기. 자리는 seed로 정해져 따로 기억할 것이 없다
export function sparks(c, x, y, r, col, a, n, seed, dir = 0, wide = 6.283) {
  n = Math.ceil(n * dim); c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; for (let i = 0; i < n; i++) { const u = a / (.55 + .45 * ran(seed + i * 3.1)); if (u >= 1) continue; const b = dir + (ran(seed + i) - .5) * wide, R = r * (.4 + .9 * ran(seed + i * 7.7)), d = R * (1 - (1 - u) ** 2.4), l = R * .3 * (1 - u) + 1, C = Math.cos(b), S = Math.sin(b), g = u * u * r * .25; c.globalAlpha = 1 - u * u; for (const [w, s] of [[2.6 * (1 - u * .7), col], [1.1 * (1 - u * .6), CORE]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x + C * (d - l), y + S * (d - l) + g); c.lineTo(x + C * d, y + S * d + g); c.stroke(); } } c.restore();
}

/* ---------- 모양 ---------- */
// 번쩍임. n이 6보다 작으면 rot 쪽으로, 크면 사방으로 튄다
export function star(c, x, y, r, col, n = 4, rot = 0, a = .3, rim) {
  const z = r * (rim ? 4 : 3.3) * (.5 + .5 * out(a * 3.5)); dark(c, x, y, r * 2, .3 * (1 - a)); glow(c, x, y, r * 1.9, col, .6 * (1 - a)); put(c, "flash", col, a * .95, x, y, z, { rot, ax: HOT, glow: .5 }); if (n >= 6) for (let i = 1; i < 6; i++) put(c, "flash", col, a, x, y, z * (.55 + .4 * ran(rot + i * 5.3)), { rot: rot + i * 1.05 + ran(rot + i) * .5, ax: HOT, al: .85, glow: .3 }); if (rim) sparks(c, x, y, r * 2.6, col, a, 9, rot * 31 + n, rot, n < 6 ? 2.4 : 6.283);
}
// 한쪽으로 튀는 빛줄기
export function wedge(c, x, y, dir, len, wd, col, a = .3) { const s = len * (.3 + 1.1 * out(a)); put(c, "comet", col, a * .9, x + Math.cos(dir) * s, y + Math.sin(dir) * s, len * (1.1 - .6 * a), { rot: dir, hh: wd * 3.4 * (1 - a * .6), glow: .8 }); }
// 휩쓰는 초승달
export function slash(c, x, y, dir, r, col, a = .3, rim) { const q = out(a * 2.4), rot = dir - .9 + q * .95, z = r * (rim ? 2.7 : 2.3) * (.75 + .25 * q); if (rim) glow(c, x, y, r * 1.5, col, .4 * (1 - a)); for (let i = rim ? 2 : 1; i >= 0; i--) put(c, "slash", col, a * .95, x + Math.cos(rot) * r * .25, y + Math.sin(rot) * r * .25, z, { rot: rot - i * .22, al: i ? .3 : 1, glow: i ? 0 : .6 }); }
// 폭발: 어두운 바닥 위에 섬광, 불덩이, 바닥 울림, 연기
export function burst(c, x, y, r, col, a = .3, seed = 0, rim) {
  const o = out(a * 2.2), smoke = cl((a - .12) / .88); dark(c, x, y, r * 1.9, .6 * (1 - a) * cl(a * 12 + .3), .85); put(c, "ring", col, a * 1.15, x, y + r * .12, r * 2.5 * out(a * 1.6), { fy: .72, glow: .7 }); if (rim) put(c, "ring", col, a, x, y + r * .12, r * 3.1 * out(a * 1.2), { fy: .72, glow: .8 });
  for (let i = 0; i < 5; i++) { const b = seed + i * 1.257, d = r * (.25 + .75 * out(smoke)); if (smoke > 0) put(c, "puff" + i % 3, SMOKE, smoke * .85, x + Math.cos(b) * d, y + Math.sin(b) * d * .62 - r * .4 * smoke, r * (.7 + .5 * out(smoke)), { rot: b * .5 + smoke * .5, al: .55 * (1 - smoke) }); }
  put(c, "swirl", col, cl((a - .1) * 1.05), x, y, r * 2.1 * (.35 + .65 * o), { rot: seed + o * .8, fy: .86, glow: .3 }); if (a < .55) for (let i = 0; i < 5; i++) put(c, "flash", col, a * 1.7, x, y, r * (1.2 + .8 * ran(seed + i * 3.7)) * out(a * 5 + .15), { rot: seed + i * 1.257 + ran(seed + i) * .6, ax: HOT, glow: .25 }); glow(c, x, y, r * 1.35, col, .5 * (1 - a)); sparks(c, x, y, r * 1.9, col, a, 16, seed * 17);
}
// 울림 고리
export function drum(c, x, y, r, col, a, rim) { if (r < 3) return; put(c, "ring", col, cl((a - .15) * 1.1), x, y, r * 2.55, { fy: .9, rot: a * .5, glow: 1 }); if (r > 30) put(c, "ring", col, cl(a * 1.1), x, y, r * 1.8, { fy: .9, rot: 2 - a, al: .6, glow: .4 }); if (rim) put(c, "ring", col, a, x, y, r * 2.75, { fy: .9, rot: 4 + a, al: .8, glow: .7 }); glow(c, x, y, r * 1.1, col, .32 * (1 - a), .9); }
// 번개. 0.05초마다 다른 줄기로 바뀐다
export function zap(c, x, y, u, v, col, a, seed, rim) { const L = Math.hypot(u - x, v - y) || 1, an = Math.atan2(v - y, u - x), f = Math.floor(a * 5 + seed), g = out(a * 6 + .3), H = (rim ? 62 : 46) * (1 - .35 * a); for (let i = 0; i < (rim ? 2 : 1); i++) put(c, (f + i) % 2 ? "bolt1" : "bolt2", col, cl((a - .45) * 1.7), x + (u - x) * g / 2, y + (v - y) * g / 2, L * g * 1.1, { rot: an, hh: H * ((f >> 1) + i & 1 ? -1 : 1), glow: 1, al: i ? .6 : 1 }); glow(c, u, v, 30, col, .5 * (1 - a)); }
function strip(col) { let v = bars.get(col); if (v) return v; v = canvas(128, 64); const g = v.getContext("2d"), d = g.createImageData(128, 64), t = table(col); for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const s = Math.abs(y - 31.5) / 32, e = Math.min(1, x / 5) * Math.min(1, (127 - x) / 34), k = Math.round(255 * cl((1 - s) ** 1.7 * 1.25) * e) * 4, i = (y * 128 + x) * 4; d.data[i] = t[k]; d.data[i + 1] = t[k + 1]; d.data[i + 2] = t[k + 2]; d.data[i + 3] = t[k + 3]; } g.putImageData(d, 0, 0); bars.set(col, v); return v; }
// 광선: 빛기둥 안으로 줄기가 달린다
export function beam(c, x, y, u, v, r, col, a, rim) {
  const L = Math.hypot(u - x, v - y), q = a < .12 ? .5 + a * 5 : (1 - (a - .12) / .88) ** .8, h = r * 1.5 * q; if (h < 1) return; const an = Math.atan2(v - y, u - x); c.save(); c.translate(x, y); c.rotate(an); c.globalAlpha = cl(q * 1.4); c.drawImage(strip(col), 0, -h, L, h * 2); c.globalCompositeOperation = "lighter"; c.globalAlpha = cl(q * .5 * dim); c.drawImage(strip(col), 0, -h * 1.7, L, h * 3.4); c.restore();
  for (let i = 0; i < 3; i++) { const p = (a * 2.2 + i / 3) % 1; put(c, "comet", col, a * .5, x + (u - x) * p, y + (v - y) * p, L * .34, { rot: an, hh: h * 1.1, glow: 1, al: q }); } put(c, a * 9 & 1 ? "bolt1" : "bolt2", col, a * .8, (x + u) / 2, (y + v) / 2, L, { rot: an, hh: h * (rim ? 3.6 : 2.6), glow: .8, al: q }); star(c, x, y, r * 1.1, col, 4, an, a, rim);
}
// 도는 칼날: 앞날 하나와 뒤따르는 잔상
export function spin(c, x, y, r, rot, col, rim) { glow(c, x, y, r * 1.1, col, .4); for (let i = 3; i >= 0; i--) { const b = rot - i * .5; put(c, "slash", col, i * .16, x + Math.cos(b) * r * .22, y + Math.sin(b) * r * .22, r * (rim ? 2.3 : 2) * (1 - i * .06), { rot: b, al: [1, .5, .3, .16][i], glow: i ? 0 : .7 }); } }
// 앞으로 밀려 나가는 소리
export function wave(c, x, y, dir, r, col, rim) { put(c, "slash", col, .08, x, y, r * (rim ? 4.2 : 3.6), { rot: dir, glow: 1 }); put(c, "slash", col, .1, x - Math.cos(dir) * r * .8, y - Math.sin(dir) * r * .8, r * 2.7, { rot: dir, al: .5, glow: .3 }); }
// 날아가는 빛
export function tail(c, x, y, dir, len, wd, col) { glow(c, x, y, wd * 3.2, col, .75); put(c, "comet", col, 0, x - Math.cos(dir) * len * .42, y - Math.sin(dir) * len * .42, len * 1.25, { rot: dir, hh: wd * 5, glow: 1 }); }
// 불씨
export function shard(c, x, y, r, rot, col) { if (r < .6) return; glow(c, x, y, r * 1.1, col, .8); c.globalCompositeOperation = "lighter"; c.fillStyle = CORE; c.beginPath(); c.ellipse(x, y, r * .3, r * .13, rot, 0, 7); c.fill(); c.globalCompositeOperation = "source-over"; }
export const puff = (c, x, y, r, a, seed) => put(c, "puff" + Math.floor(seed) % 3, SMOKE, a * .9, x, y - r * .5 * a, r * (1 + a * .6), { rot: seed, al: .6 * (1 - a) });
export function scorch(c, x, y, r, a) { dark(c, x, y, r * 1.25, .7 * Math.min(1, (1 - a) * 2) / dim, .62); glow(c, x, y, r * .8, "#ff6a14", .3 * (1 - a) ** 2, .55); }
// 맞은 자리: 무기마다 다르다
export function mark(c, e, x, y) {
  const r = (e.cr ? 25 : 14) * (e.big || 1), a = e.a, d = e.dir; if (e.t === "orbit" || e.t === "rang") { slash(c, x, y, d + (e.s % 1 - .5), r * 1.25, e.c, a, e.cr); if (e.cr) sparks(c, x, y, r * 2.4, e.c, a, 8, e.s * 9, d, 2.4); return; }
  if (e.t === "bolt") { star(c, x, y, r * .9, e.c, 6, e.s, a, e.cr); put(c, e.a * 6 & 1 ? "bolt1" : "bolt2", e.c, a * .7, x, y, r * 3.4, { rot: e.s + Math.floor(a * 5) * 1.7, hh: r * 1.3, glow: .9 }); return; }
  star(c, x, y, r, e.c, 4, d + (e.s % 1 - .5) * .7, a, e.cr); if (e.t === "ring" && e.cr) drum(c, x, y, r * 1.6 * out(a * 2), e.c, a);
}
// 무대 조명
export function lamp(c, x, w, h, sw, col, al) { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, col); q.addColorStop(1, col + "00"); c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = q; for (const k of [1, .55]) { c.globalAlpha = al; c.beginPath(); c.moveTo(x - 9 * k, -4); c.lineTo(x + 9 * k, -4); c.lineTo(x + sw + w * k, h); c.lineTo(x + sw - w * k, h); c.fill(); } c.restore(); }

/* ---------- 적의 공격 ---------- */
// 적의 것은 모두 이 색이다. 내 이펙트에는 쓰지 않는다
export const FOUL = "#ff2a5e";
const keep = new Map(), bake = (k, w, h, f) => { let v = keep.get(k); if (!v) { v = canvas(w, h); f(v.getContext("2d"), v); keep.set(k, v); } return v; };
const rad = (g, r0, r1, S) => { const q = g.createRadialGradient(64, 64, r0, 64, 64, r1); S.forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); };
// 타는 꼬리가 달린 불씨 네 장. 앞(오른쪽)은 하얗고 뒤로 갈수록 붉게 식으며 흩어진다
const ember = f => bake("ember" + f, 160, 72, g => {
  const d = g.createImageData(160, 72), t = table(FOUL); for (let y = 0; y < 72; y++) for (let x = 0; x < 160; x++) {
    const u = (118 - x) / 112, wob = Math.sin(x * .13 + f * 1.571) * 5 * cl(u) + Math.sin(x * .31 - f * 3.14) * 2.5 * cl(u), dy = y - 36 - wob, W = u < 0 ? 0 : 15 * (1 - cl(u)) ** .8 + 1, body = u < 0 || u > 1 ? 0 : Math.exp(-((dy / W) ** 2) * 1.6) * (1 - u) ** 1.1 * (.72 + .28 * Math.sin(x * .45 + dy * .5 + f * 1.571)), r = Math.hypot((x - 118) / 1.15, y - 36), head = Math.exp(-((r / 12.5) ** 2)) * 1.02, halo = .3 * Math.exp(-((r / 25) ** 2));
    const k = (y * 160 + x) * 4, v = cl(Math.max(body * .86, head) + halo * .6), q = Math.round(v * 255) * 4, a = cl(v * 1.5); d.data[k] = t[q] * a + 40 * (1 - a); d.data[k + 1] = t[q + 1] * a; d.data[k + 2] = t[q + 2] * a + 20 * (1 - a); d.data[k + 3] = 255 * cl(v * 1.9); } g.putImageData(d, 0, 0); });
// 적의 탄
export function orb(c, x, y, dir, r, t) { const v = ember(Math.floor(t * 14 & 3)), k = r / 11.5 * (1 + .05 * Math.sin(t * 21)); c.save(); c.translate(x, y); c.rotate(dir); c.drawImage(v, -118 * k, -36 * k, 160 * k, 72 * k); c.globalCompositeOperation = "lighter"; c.globalAlpha = .28; c.drawImage(v, -118 * k, -36 * k, 160 * k, 72 * k); c.restore(); }
// 떨어질 자리: 바닥이 달아오르고 안쪽 고리가 가장자리에 닿으면 떨어진다
export function omen(c, x, y, R, p, t) {
  const v = bake("pit", 128, 128, g => rad(g, 0, 64, [[0, "#26000fa0"], [.8, "#26000f88"], [.97, "#26000f66"], [1, "#26000f00"]])), l = bake("heat", 128, 128, g => rad(g, 0, 64, [[0, "#ff1f4d22"], [.6, "#ff1f4d40"], [.93, "#ff2a5ea0"], [1, "#ff2a5e00"]])); c.globalAlpha = .7 + .3 * p; c.drawImage(v, x - R, y - R, R * 2, R * 2); c.globalCompositeOperation = "lighter"; c.drawImage(l, x - R, y - R, R * 2, R * 2); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  glow(c, x, y, R * (.35 + .75 * p), FOUL, .2 + .55 * p * p); put(c, "ring", FOUL, .12 + .1 * Math.sin(t * 9), x, y, R * 2.6, { rot: t * .9, al: .9, glow: .7 }); if (p > .06) put(c, "ring", FOUL, .1, x, y, R * 2.6 * p, { rot: -t * 1.6, al: .75, glow: .5 });
}
export function rim(c, x, y, R, p) { c.save(); c.globalCompositeOperation = "lighter"; for (const [w, a, s] of [[7, .28, FOUL], [3, .6, FOUL], [1.3, .55 + .45 * p, "#ffd9e0"]]) { c.globalAlpha = a; c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); } c.restore(); }
// 위에서 꽂히는 빛
export function strike(c, x, y, R, a) { const q = (1 - a) ** 1.6, H = 300 * out(a * 5), W = R * (.5 + .5 * q) * q; if (W < 1) return; c.save(); c.translate(x, y); c.rotate(-Math.PI / 2); c.globalCompositeOperation = "lighter"; c.globalAlpha = q; c.drawImage(strip(FOUL), 0, -W, H, W * 2); c.drawImage(strip(FOUL), 0, -W * .4, H, W * .8); c.restore(); }
// 돌진할 길: 빛이 그쪽으로 달린다
export function lane(c, x, y, dir, L, wd, p, t) {
  const mk = (n, col, f) => bake(n, 128, 32, g => { const d = g.createImageData(128, 32); for (let j = 0; j < 32; j++) for (let i = 0; i < 128; i++) { const s = Math.abs(j - 15.5) / 16, e = Math.min(1, i / 8) * (1 - i / 128) ** .6, k = (j * 128 + i) * 4; for (let m = 0; m < 3; m++) d.data[k + m] = col[m]; d.data[k + 3] = 255 * cl(e * f(s)); } g.putImageData(d, 0, 0); });
  const v = mk("lane", [38, 0, 15], s => .62 * cl((1 - s) * 9)), l = mk("heatlane", [255, 34, 82], s => .24 + .9 * Math.exp(-(((s - .86) / .1) ** 2)));
  c.save(); c.translate(x, y); c.rotate(dir); c.globalAlpha = .6 + .4 * p; c.drawImage(v, 0, -wd / 2, L, wd); c.globalCompositeOperation = "lighter"; c.drawImage(l, 0, -wd / 2, L, wd); c.restore(); for (let i = 0; i < 3; i++) { const q = (t * 1.7 + i / 3) % 1; put(c, "slash", FOUL, .1, x + Math.cos(dir) * L * q, y + Math.sin(dir) * L * q, wd * .95, { rot: dir, al: Math.sin(q * Math.PI) * (.4 + .6 * p), glow: .8 }); }
}
// 돌진: 앞에 밀리는 빛과 뒤에 남는 꼬리
export function rush(c, x, y, dir, r) { put(c, "comet", FOUL, .05, x - Math.cos(dir) * r * 2, y - Math.sin(dir) * r * 2, r * 6.5, { rot: dir, hh: r * 5, glow: 1 }); put(c, "slash", FOUL, .08, x + Math.cos(dir) * r * .5, y + Math.sin(dir) * r * .5, r * 3.4, { rot: dir, glow: .9 }); }
// 도는 원반: 맞물린 두 날과 하얀 심지
export function disc(c, x, y, r, rot, col) { dark(c, x, y, r * 1.7, .5); glow(c, x, y, r * 2.3, col, .7); for (const b of [rot, rot + Math.PI]) put(c, "slash", col, .06, x + Math.cos(b) * r * .32, y + Math.sin(b) * r * .32, r * 2.5, { rot: b, glow: .8 }); glow(c, x, y, r * .9, CORE, 1); }
// 앙코르 띠: 단색 대신 가운데로 모이는 빛
export function band(c, w, y, H, sk, p) { const an = -Math.atan2(sk * 2, w), L = w * 1.2; c.save(); c.translate(w / 2, y); c.rotate(an); const q = c.createLinearGradient(-L / 2, 0, L / 2, 0); q.addColorStop(0, "#0d0830"); q.addColorStop(.5, "#5a2bd6"); q.addColorStop(1, "#0d0830"); c.fillStyle = q; c.fillRect(-L / 2, -H / 2, L, H); c.globalCompositeOperation = "lighter"; for (const s of [-1, 1]) for (const [h, a] of [[17, .9], [44, .3]]) { c.globalAlpha = a; c.drawImage(strip("#ffc12e"), -L / 2, s * H / 2 - h / 2, L * 1.1, h); } c.restore(); for (let i = 0; i < 9; i++) { const u = 1.3 - (p * 2.6 + ran(i + 3) * 1.6) % 1.6, v = (ran(i * 5 + 1) - .5) * H * .85; put(c, "comet", "#a98bff", .1, w * u, y + v - (w * u - w / 2) * sk * 2 / w, w * .5, { rot: an + Math.PI, hh: 16 + 20 * ran(i), al: .6, glow: .8 }); } }
// 상자 뒤의 후광. 등급이 오를수록 빛줄기가 많고 길며, 전설은 세 겹으로 엇갈려 돈다
export function halo(c, x, y, w, h, col, g, v, t) {
  if (v < .02) return; const N = [0, 7, 11, 17][g], L = [.5, .7, .95, 1.7][g] * w * Math.min(1.25, .6 + v * .5); c.save(); c.globalCompositeOperation = "lighter";
  const rays = (n, sp, k, hue) => { for (let i = 0; i < n; i++) { const b = i / n * 6.283 + sp * t + ran(i + k) * .5, a = (.45 + .55 * Math.sin(t * (1.1 + ran(i + k * 3)) * 2 + i * 2.4) ** 2) * v, l = L * (.6 + .5 * ran(i * 3.3 + k)), z = w * (.05 + .1 * ran(i * 1.9 + k)) * (g === 3 ? 1.5 : 1); c.save(); c.translate(x, y); c.rotate(b); c.globalAlpha = cl(a * (g === 3 ? .5 : .42)); c.drawImage(shaft(hue), 0, -z, l, z * 2); c.restore(); } };
  if (N) rays(N, .22, 1, col); if (g === 3) { rays(12, -.15, 40, "#ff9a1c"); rays(7, .4, 90, "#fff3c0"); } c.restore();
  const p = 1 + .07 * Math.sin(t * 7); glow(c, x, y, w * (.42 + g * .1) * p, col, .75 * v); glow(c, x, y, w * .3 * p, CORE, (.12 + g * .13) * v); if (g === 3) { glow(c, x, y, h * .75, "#ff9a1c", .5 * v); glow(c, x, y, w * .75 * p, "#ffe27a", .55 * v); const r = t * .75 % 1; put(c, "ring", col, .2 + r * .7, x, y, w * (.7 + r * 1.3), { al: (1 - r) * v, glow: .9 }); }
}
// 가운데에서 퍼져 나가며 넓어지고 옅어지는 빛줄기
const shaft = col => bake("shaft" + col, 128, 64, g => { const d = g.createImageData(128, 64), n = parseInt(col.slice(1), 16), C = [n >> 16, n >> 8 & 255, n & 255]; for (let j = 0; j < 64; j++) for (let i = 0; i < 128; i++) { const u = i / 127, s = Math.abs(j - 31.5) / 32 / (.1 + .9 * u), k = (j * 128 + i) * 4, m = cl(1 - s * 2.4) * (1 - u) * .8; for (let q = 0; q < 3; q++) d.data[k + q] = C[q] + (255 - C[q]) * m; d.data[k + 3] = 255 * cl(1 - s) ** 1.6 * (1 - u) ** 1.25 * Math.min(1, u * 9); } g.putImageData(d, 0, 0); });
