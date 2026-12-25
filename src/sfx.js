// 효과음. 소리는 img/x_sfx.mp3 한 장에 이어 붙어 있고, 녹음 소리를 겹쳐 만든다(C:/dev/chorus-art/fx/ui.py)
// 노래와 부딪치지 않게 노래의 조(나장조) 음만 쓴다. 노래보다 앞에 나오지 않는다
const AT = {tick: [0.1006, 0.051], kal: [0.212, 0.826], harp: [1.098, 0.972], put: [2.1301, 0.319], big: [2.5093, 0.545], no: [3.1146, 0.276], pet: [3.4506, 0.345], flip: [3.8552, 0.158], knock: [4.0736, 0.495], open: [4.6285, 1.377], swell: [6.0655, 0.792], win: [6.9172, 1.386], up: [8.3634, 1.709], rise: [10.1324, 1.05], fall: [11.2425, 1.089], legend: [12.3912, 2.968], w_note: [15.4191, 0.312], w_fan: [15.7906, 0.323], w_ring: [16.1736, 0.411], w_bolt: [16.6442, 0.282], w_bomb: [16.9863, 0.76], w_beam: [17.8059, 0.567], w_rang: [18.4333, 0.239], hit: [18.7326, 0.078], crit: [18.8706, 0.285], hurt: [19.2156, 0.255], down: [19.531, 0.79], boss: [20.381, 2.153], foe: [22.5945, 0.132], warn: [22.7866, 0.314], ult: [23.1605, 1.106], blast: [24.3269, 2.114]};   // [시작, 길이] 첫 신호음부터 센다
// 속성 스킬 소리는 출격할 때만 받는 다른 파일(img/x_elem.mp3, 만드는 법은 C:/dev/chorus-art/fx/snd.py). [시작, 길이, 맞는 순간까지]
const EA = {fire_s: [0.104, 0.68, 0], fire_s2: [0.844, 0.68, 0], fire_s3: [1.584, 0.68, 0], fire_m: [2.324, 1.906, 0.34], fire_l: [4.2895, 3.271, 0.9], ice_s: [7.6208, 0.68, 0], ice_s2: [8.3608, 0.68, 0], ice_s3: [9.1008, 0.68, 0], ice_m: [9.8408, 1.77, 0.34], ice_l: [11.6711, 2.637, 0.9], bolt_s: [14.3679, 0.68, 0], bolt_s2: [15.1079, 0.68, 0], bolt_s3: [15.8479, 0.68, 0], bolt_m: [16.5879, 1.861, 0.34], bolt_l: [18.5085, 2.906, 0.9], dark_s: [21.4745, 0.68, 0], dark_s2: [22.2145, 0.68, 0], dark_s3: [22.9545, 0.68, 0], dark_m: [23.6945, 2.022, 0.34], dark_l: [25.7766, 3.354, 0.9], light_s: [29.191, 0.68, 0], light_s2: [29.931, 0.68, 0], light_s3: [30.671, 0.68, 0], light_m: [31.411, 2.2, 0.34], light_l: [33.671, 3.117, 0.9], wind_s: [36.8481, 0.68, 0], wind_s2: [37.5881, 0.68, 0], wind_s3: [38.3281, 0.68, 0], wind_m: [39.0681, 1.852, 0.34], wind_l: [40.9806, 3.346, 0.9], venom_s: [44.3865, 0.68, 0], venom_s2: [45.1265, 0.68, 0], venom_s3: [45.8665, 0.68, 0], venom_m: [46.6065, 2.114, 0.34], venom_l: [48.7801, 3.439, 0.9], b_hit: [52.2788, 0.185, 0], b_hit2: [52.5238, 0.185, 0], b_hit3: [52.7688, 0.185, 0], b_crit: [53.0138, 0.435, 0], b_crit2: [53.5088, 0.435, 0], b_note: [54.0038, 0.305, 0], b_note2: [54.3688, 0.305, 0], b_note3: [54.7338, 0.305, 0], b_fan: [55.0988, 0.297, 0], b_fan2: [55.4556, 0.326, 0], b_ring: [55.8412, 0.585, 0], b_ring2: [56.4862, 0.585, 0], b_bolt: [57.1312, 0.385, 0], b_bolt2: [57.5762, 0.385, 0], b_bomb: [58.0212, 0.785, 0], b_bomb2: [58.8662, 0.785, 0], b_beam: [59.7112, 0.585, 0], b_beam2: [60.3562, 0.585, 0], b_cut: [61.0012, 0.685, 0], b_cut2: [61.7462, 0.685, 0], b_cutl: [62.4912, 1.085, 0], b_cutl2: [63.6362, 1.085, 0], b_down: [64.7812, 0.405, 0], b_down2: [65.2462, 0.405, 0], b_foe: [65.7112, 0.234, 0], b_foe2: [66.005, 0.242, 0], b_hurt: [66.3071, 0.435, 0], b_hurt2: [66.8021, 0.435, 0], b_warn: [67.2971, 0.677, 0], b_warn2: [68.0338, 0.679, 0], b_kal: [68.773, 0.285, 0], b_ult: [69.118, 1.021, 0], b_ult2: [70.1991, 1.085, 0], b_blast: [71.3441, 2.185, 0], b_blast2: [73.5891, 2.185, 0], b_boss: [75.8341, 1.985, 0], b_boss2: [77.8791, 1.985, 0], b_rang: [79.9241, 0.249, 0], b_rang2: [80.2334, 0.277, 0]};
let eb = null, ez = 0, er = null;
let ac, out, buf = null, zero = 0, raw = null, live = 0; const heard = new Map();
// 노래를 듣는 것이 먼저다. 노래(약 -15 LUFS, 조용한 소절 -22)보다 효과음이 늘 아래에 있도록 마지막에 줄인다. 노래가 멈춰 있을 때만 조금 키운다
const UNDER = .2, ALONE = .4; let post; const under = () => { const a = document.getElementById("a"), g = a && !a.paused ? UNDER : ALONE; if (post && post.v !== g) { post.v = g; post.gain.setTargetAtTime(g, ac.currentTime, .05); } };
const LV = [1, .4, 0], level = () => LV[store.get("sfx") || 0] ?? 1;
const fetch_ = () => raw ||= fetch("img/x_sfx.mp3?v=2").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => raw = null);
setTimeout(fetch_, 3000);
export const wake = () => {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const k = ac.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .002; k.release.value = .16; out = ac.createGain(); out.gain.value = .8 * level(); post = ac.createGain(); post.gain.value = UNDER; out.connect(k).connect(post).connect(ac.destination); }
  if (ac.state === "suspended") ac.resume(); if (!buf && !wake.on) { wake.on = 1; const p = fetch_(); (p || Promise.resolve()).then(b => b && ac.decodeAudioData(b.slice(0), a => { const d = a.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .4) i++; zero = i / a.sampleRate; buf = a; }, () => {})).finally(() => { wake.on = 0; }); }   // 파일 앞의 신호음을 찾아 기기마다 다른 앞쪽 빈 자리를 맞춘다
};
export const loadElem = () => { if (eb || er || !ac) return; er = fetch("img/x_elem.mp3?v=2").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b)).then(a => { const d = a.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .4) i++; ez = i / a.sampleRate; eb = a; }).catch(() => { er = null; }); };
// 속성 소리: lead초 뒤에 맞는 순간이 오도록 앞의 부풀어 오르는 소리를 맞춰 튼다. 못 틀면 false
export function elem(k, z, { v = 1, r = 1, lead = 0, gap = .1 } = {}) {
  if (!ac || !eb || !level() || document.hidden) return false; const n = k + "_" + z, t = ac.currentTime; if (t - (heard.get(n) ?? -9) < gap || live > 18) return true; heard.set(n, t); under();
  if (!EA[n]) return false; const c = [n, n + "2", n + "3"].filter(q => EA[q]), [s, d, p] = EA[c[Math.floor(Math.random() * c.length)]], w = lead * r, cutIn = Math.max(0, p - w), o = ac.createBufferSource(), g = ac.createGain(); o.buffer = eb; o.playbackRate.value = r; const t0 = t + Math.max(0, w - p) / r; g.gain.setValueAtTime(cutIn > 0 ? 0 : v, t0); if (cutIn > 0) g.gain.linearRampToValueAtTime(v, t0 + .02); o.connect(g).connect(out); live++; o.onended = () => live--; o.start(t0, Math.max(0, ez + s + cutIn - .002), d - cutIn); return true;
}
// 한 소리 내기. m: 음(나장조), gap: 같은 소리 사이의 가장 짧은 틈(초)
export function sfx(n, { v = 1, m = 0, r = 1, at = 0, gap = .04 } = {}) {
  if (!ac || !buf || !AT[n] || !level() || document.hidden) return; const t = ac.currentTime + at;   // 새 소리를 아직 못 받았으면 옛 소리 표에 없는 이름은 조용히 넘어간다
  if (t - (heard.get(n) ?? -9) < gap || live > 18) return; heard.set(n, t); under();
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
