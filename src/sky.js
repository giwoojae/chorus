// 시간과 배경에 따른 하늘빛
import * as T from "three";
const K = (a, b, c, tint, light, power, amb, night, hi, lo, x = {}) => ({ a, b, c, tint, light, power, amb, night, hi, lo, sun: [.72, .8], g1: "#74bf3a", g2: "#aede58", ...x });
export const SKY = {
  dawn: K("#5d8fe8", "#ffc9b8", "#ffe9cf", "#ffe9e2", "#ffd2a8", 1.9, 1.45, .12, "#fff1ea", "#d9a7c4"),
  day: K("#2f97ff", "#a9e4ff", "#f0fbff", "#ffffff", "#fff3d6", 2.35, 1.5, 0, "#ffffff", "#a4d2f6"),
  dusk: K("#5a4fc4", "#ff9a76", "#ffd98f", "#ffe0c8", "#ffab66", 2.1, 1.25, .35, "#ffe3cb", "#c56f9a", { sun: [.25, .5] }),
  night: K("#0b1238", "#24397f", "#5067b8", "#9fb0ea", "#a9bcff", .95, 1.0, 1, "#8b9be0", "#2c397c")
};
const TH = {
  b_sunset: { ...SKY.dusk, a: "#ff6f61", b: "#ffa65c", c: "#ffe08a", tint: "#ffe6cf", night: .25, sun: [.3, .55] },
  b_cherry: { ...SKY.day, a: "#8cc4ff", b: "#ffd3e6", c: "#fff2f7", lo: "#f3b6d2", g1: "#86bf4c", g2: "#bfe070", fall: "petal" },
  b_snow: { ...SKY.day, a: "#7fa8dc", b: "#d6e8f7", c: "#ffffff", tint: "#eaf3ff", light: "#eaf2ff", power: 1.7, lo: "#b6c9e2", g1: "#9fc3b0", g2: "#cfe6da", snow: 1, fall: "snow" },
  b_night: { ...SKY.night },
  b_sea: { ...SKY.day, a: "#0b5fa8", b: "#1fa5c9", c: "#7fe6e0", tint: "#c4efff", light: "#bff4ff", power: 1.8, hi: "#8fe8ec", lo: "#2386b4", g1: "#3fae86", g2: "#86dba4", fall: "bubble" },
  b_aurora: { ...SKY.night, a: "#060b2c", b: "#123a5c", c: "#2f7f86", tint: "#a9c8ea", aur: 1 }
};
const COL = ["a", "b", "c", "tint", "light", "hi", "lo"], conv = s => { const o = { ...s }; for (const k of COL) o[k] = new T.Color(s[k]); o.tint = new T.Color().setStyle(s.tint, T.LinearSRGBColorSpace); return o; };
const mix = (x, y, t) => { const p = conv(x), q = conv(y); for (const k of COL) p[k].lerp(q[k], t); for (const k of ["power", "amb", "night"]) p[k] += (q[k] - p[k]) * t; p.sun = [p.sun[0] + (q.sun[0] - p.sun[0]) * t, p.sun[1] + (q.sun[1] - p.sun[1]) * t]; return p; };
const LINE = [[0, "night"], [5.2, "night"], [6.6, "dawn"], [8.5, "day"], [16, "day"], [17.6, "dusk"], [19.2, "night"], [24, "night"]];
export function skyAt(bg, h) {
  if (TH[bg]) return conv(TH[bg]); for (let i = 1; i < LINE.length; i++) if (h <= LINE[i][0]) { const a = LINE[i - 1], b = LINE[i]; return mix(SKY[a[1]], SKY[b[1]], (h - a[0]) / (b[0] - a[0])); } return conv(SKY.night);
}
