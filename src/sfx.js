// 효과음. 소리는 img/x_sfx.mp3 한 장에 이어 붙어 있고, 만드는 법은 C:/dev/chorus-art/sound/make.py
// 노래와 부딪치지 않게 노래의 조(나장조) 음만 쓴다. 노래보다 앞에 나오지 않는다
const AT = {tick: [0.1007, 0.082], kal: [0.2427, 0.888], harp: [1.1911, 1.081], put: [2.332, 0.267], big: [2.6593, 0.43], no: [3.1496, 0.265], pet: [3.4741, 0.389], flip: [3.9234, 0.136], knock: [4.1198, 0.362], open: [4.5422, 1.364], swell: [5.9664, 0.75], win: [6.7763, 1.508], up: [8.344, 1.889], rise: [10.2932, 1.229], fall: [11.5826, 0.877], legend: [12.5199, 2.965], w_note: [15.5448, 0.316], w_fan: [15.921, 0.339], w_ring: [16.3201, 0.421], w_bolt: [16.8008, 0.294], w_bomb: [17.155, 0.8], w_beam: [18.0151, 0.581], w_rang: [18.6559, 0.25], hit: [18.9654, 0.084], crit: [19.1098, 0.299], hurt: [19.4685, 0.261], down: [19.7899, 0.802], boss: [20.6522, 2.177], foe: [22.8887, 0.137], warn: [23.0854, 0.317], ult: [23.4624, 1.119], blast: [24.641, 2.125]};   // [시작, 길이] 첫 신호음부터 센다
let ac, out, buf = null, zero = 0, raw = null, live = 0; const heard = new Map();
const LV = [1, .4, 0], level = () => LV[store.get("sfx") || 0] ?? 1;
const fetch_ = () => raw ||= fetch("img/x_sfx.mp3?v=1").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => raw = null);
setTimeout(fetch_, 3000);
export const wake = () => {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const k = ac.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .002; k.release.value = .16; out = ac.createGain(); out.gain.value = .8 * level(); out.connect(k).connect(ac.destination); }
  if (ac.state === "suspended") ac.resume(); if (!buf && !wake.on) { wake.on = 1; const p = fetch_(); (p || Promise.resolve()).then(b => b && ac.decodeAudioData(b.slice(0), a => { const d = a.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .4) i++; zero = i / a.sampleRate; buf = a; }, () => {})).finally(() => { wake.on = 0; }); }   // 파일 앞의 신호음을 찾아 기기마다 다른 앞쪽 빈 자리를 맞춘다
};
// 한 소리 내기. m: 음(나장조), gap: 같은 소리 사이의 가장 짧은 틈(초)
export function sfx(n, { v = 1, m = 0, r = 1, at = 0, gap = .04 } = {}) {
  if (!ac || !buf || !level() || document.hidden) return; const t = ac.currentTime + at; if (t - (heard.get(n) ?? -9) < gap || live > 18) return; heard.set(n, t);
  const [s, d] = AT[n], q = (m ? 2 ** ((m - 71) / 12) : 1) * r, o = ac.createBufferSource(), g = ac.createGain(); o.buffer = buf; o.playbackRate.value = q; g.gain.value = v; o.connect(g).connect(out); live++; o.onended = () => live--; o.start(t, Math.max(0, zero + s - .002), d + .01);
}
export const setLevel = i => { store.set("sfx", i); if (out) out.gain.value = .8 * level(); if (i < 2) { wake(); FX.coin(); } };
const P = [59, 61, 63, 66, 68], wob = (a = .05) => 1 + (Math.random() - .5) * a;
export const scale = n => P[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
export const pluck = (m, v = .16, d = .35, type = "", at = 0) => sfx("kal", { m, v: v * 5, at, gap: .015 });
let run = 0, last = 0;
export const FX = {
  coin() { const n = performance.now(); run = n - last < 900 ? Math.min(run + 1, 14) : 0; last = n; sfx("kal", { m: scale(5 + run), v: .75 }); },
  put(big) { sfx(big ? "big" : "put", { r: wob() }); }, bad() { sfx("no"); }, tap() { sfx("tick", { r: wob(.08) }); }, pet() { sfx("pet", { r: wob(.12) }); },
  win() { sfx("win"); }, up() { sfx("up"); }, rise(n) { sfx("rise", { m: scale(5 + n) }); }, fall() { sfx("fall"); },
  // 뽑기: 두드릴수록 소리가 밝아지고, 전설은 합창과 함께 터진다
  knock(i, g) { sfx("knock", { r: 1 + i * .05 }); if (g > 0) sfx("rise", { m: scale(4 + g * 2), v: .55 + g * .15, at: .03 }); }, gold() { sfx("up", { v: 1, at: .02 }); sfx("blast", { v: .35 }); }, swell() { sfx("swell"); },
  open(g) { sfx("open"); if (g < 3) sfx(g > 1 ? "up" : "win", { at: .08, v: .8 }); }, deal(i) { sfx("flip", { v: .6, at: i * .07, gap: 0, r: wob(.14) }); }, flip(g) { sfx("flip", { r: wob(.1) }); sfx("kal", { m: scale(4 + g * 3), v: .6 + g * .12, at: .05 }); }, legend() { sfx("legend"); }, hero() { sfx("up"); },
  land() { sfx("put", { v: .5, r: 1.15 * wob(.1), gap: .06 }); }
};
