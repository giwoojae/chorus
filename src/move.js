// 그림 한 장을 살아 있는 것처럼 움직인다. 다리, 몸통, 날개와 꼬리 자리를 따로 휘어 한 걸음을 여덟 장으로 미리 만들어 둔다
// 한 번에 한 장씩만 만들고, 다 되기 전에는 원래 그림을 쓴다
const N = 8, TAU = Math.PI * 2, sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

// leg 발 드는 높이, str 보폭, sway 몸통 흔들림, flap 날개와 꼬리, sq 물컹거림, f 한 걸음의 빠르기, up 뛰는 높이, lean 앞으로 기우는 정도
const KIND = {
  step: { leg: .13, str: .075, sway: .045, flap: .05, sq: 0, f: 11, up: 4, lean: .1 },
  heavy: { leg: .1, str: .055, sway: .06, flap: .05, sq: .012, f: 6.5, up: 2, lean: .05, dust: 1 },
  scurry: { leg: .13, str: .085, sway: .03, flap: .075, sq: 0, f: 17, up: 2.5, lean: .16 },
  hop: { leg: .03, str: .02, sway: .015, flap: .06, sq: .05, f: 8, up: 17, lean: .12, dust: 1 },
  fly: { leg: 0, str: .012, sway: .025, flap: .17, sq: 0, f: 12, up: 5, lean: .2, air: 15 },
  float: { leg: 0, str: .03, sway: .05, flap: .08, sq: .015, f: 5, up: 5, lean: .13, air: 12 },
  jelly: { leg: 0, str: 0, sway: .025, flap: .02, sq: .09, f: 8, up: 5, lean: .06 }
};
const WHO = { bear: "heavy", mammoth: "heavy", elephant: "heavy", dino: "heavy", turtle: "heavy", panda: "heavy", dragon: "heavy", lizard: "heavy", hamster: "scurry", mouse: "scurry", hedge: "scurry", chick: "scurry", cheetah: "scurry", raccoon: "scurry", rabbit: "hop", frog: "hop", duck: "hop", seal: "hop", clam: "hop", phoenix: "fly", bird: "fly", parrot: "fly", whale: "float", puffer: "float", octo: "float", robot: "float",
  blob: "jelly", bat: "fly", rock: "heavy", spit: "jelly", dash: "step", nest: "float", king: "heavy", wyrm: "float", moth: "fly" };
export const LEFT = new Set(["chameleon", "cheetah", "dino", "elephant", "fox", "unicorn", "whale", "lizard", "dash"]);   // 그림이 왼쪽을 보는 것. 새 몬스터를 넣을 때 확인한다
export const gait = k => KIND[WHO[k.slice(2)] || "step"];

// 화면의 점마다 원래 그림의 어디를 가져올지 셈한다
function warp(src, g, p, walk) {
  const W = src.width, H = src.height, B = Math.ceil(Math.max(W, H) * .1), w = W + B * 2, h = H + B * 2, S = src.data, o = new ImageData(w, h), D = o.data, s = Math.sin(p), c = Math.cos(p), lag = Math.sin(p - .9), s2 = Math.sin(p * 2), L1 = Math.max(0, s), L2 = Math.max(0, -s), k = walk ? 1 : .45;
  for (let y = 0; y < h; y++) {
    const v = 1 - (y - B) / H, leg = 1 - sm(.03, .34, v), top = sm(.5, 1, v), mid = sm(.05, .45, v) * (1 - sm(.55, .95, v)), sw = g.sway * k * (s * v * .7 + lag * top * .6), br = walk ? 0 : .02 * s, sq = g.sq * k * s2;
    for (let x = 0; x < w; x++) {
      const u = ((x - B) / W - .5) * 2, side = u / (Math.abs(u) + .16), m = (side + 1) / 2, e = sm(.42, 1, Math.abs(u)) * (1 - leg);
      let dx = sw + u * (br * mid + sq * .5 * (1 - v * .5)), up = v * (br * .5 - sq) + e * g.flap * k * Math.sin(p + (u < 0 ? .7 : 0));
      if (walk) { up += leg * g.leg * (L1 * (1 - m) + L2 * m); dx += leg * g.str * -c * side; }
      const X = x - B - dx * W, Y = y - B + up * H; if (X < 0 || Y < 0 || X >= W - 1 || Y >= H - 1) continue; const xi = X | 0, yi = Y | 0, fx = X - xi, fy = Y - yi, i = (yi * W + xi) * 4, j = i + W * 4, a = (1 - fx) * (1 - fy) * S[i + 3], b = fx * (1 - fy) * S[i + 7], q = (1 - fx) * fy * S[j + 3], r = fx * fy * S[j + 7], A = a + b + q + r; if (A < 1) continue; const t = (y * w + x) * 4;
      D[t] = (S[i] * a + S[i + 4] * b + S[j] * q + S[j + 4] * r) / A; D[t + 1] = (S[i + 1] * a + S[i + 5] * b + S[j + 1] * q + S[j + 5] * r) / A; D[t + 2] = (S[i + 2] * a + S[i + 6] * b + S[j + 2] * q + S[j + 6] * r) / A; D[t + 3] = A;
    }
  }
  const v = document.createElement("canvas"); v.width = w; v.height = h; v.getContext("2d").putImageData(o, 0, 0); return { v, B };
}
let todo = [];
export function tick() { const t = todo.shift(); if (t) t(); }   // 화면을 한 번 그릴 때마다 한 장
export const reset = () => { todo = []; };
export function frame(s, k, ph, walk) {   // s: 크기에 맞춰 줄여 둔 그림
  const id = walk ? "fw" : "fi"; if (!s[id]) { const g = gait(k); s[id] = Array(N); for (let i = 0; i < N; i++) todo.push(() => { const src = s.px ||= s.a.getContext("2d").getImageData(0, 0, s.a.width, s.a.height); s[id][i] = warp(src, g, i / N * TAU, walk); }); }
  const i = (Math.floor(ph / TAU * N) % N + N) % N; return s[id][i];
}
