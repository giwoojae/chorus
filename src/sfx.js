// 효과음. 노래와 부딪치지 않게 노래의 조(나장조) 음만 쓴다
let ac, out, last = 0;
export const wake = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state === "suspended") ac.resume(); };
const hz = m => 440 * 2 ** ((m - 69) / 12), P = [59, 61, 63, 66, 68];
export const scale = n => P[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
export function pluck(m, v = .16, d = .35, type = "triangle", at = 0) {
  if (!ac || store.get("mute")) return; const t = ac.currentTime + at, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(); o.type = type; o2.type = "sine"; o.frequency.value = hz(m); o2.frequency.value = hz(m + 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); o2.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + d + .02); o2.stop(t + d + .02);
}
export function noise(v = .12, d = .09, f = 1400) { if (!ac || store.get("mute")) return; const t = ac.currentTime, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = "lowpass"; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(t); }
let run = 0;
export const FX = {
  coin() { const n = performance.now(); run = n - last < 900 ? Math.min(run + 1, 14) : 0; last = n; pluck(scale(5 + run), .13, .3); },
  put(big) { noise(.3, big ? .16 : .1, big ? 500 : 900); pluck(scale(big ? 0 : 3), .16, .25); }, bad() { pluck(47, .14, .18, "square"); }, tap() { pluck(scale(7), .07, .12); }, pet() { pluck(scale(8), .11, .2); pluck(scale(10), .11, .3, "triangle", .08); },
  win() { [5, 7, 9, 10, 12].forEach((n, i) => pluck(scale(n), .16, .6, "triangle", i * .09)); }, up() { [0, 2, 4, 5, 7, 9, 10].forEach((n, i) => pluck(scale(n + 3), .17, .9, "triangle", i * .07)); }, rise(n) { [0, 2, 4].forEach((x, i) => pluck(scale(n * 2 + x), .17, .35, "sawtooth", i * .06)); }, fall() { [7, 5, 3, 0].forEach((n, i) => pluck(scale(n - 3), .15, .3, "square", i * .1)); }
};
