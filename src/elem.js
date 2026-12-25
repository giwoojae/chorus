// 속성: 스킬이 맞은 적에게 남기는 효과와 그 그림. 일반 공격에는 붙지 않는다
// 그림은 img/x_<속성>.webp 한 장에 터짐 16장(176px)과 붙은 효과 8장(112px)이 들어 있다. 만드는 법은 C:/dev/chorus-art/fx
export const EL = {
  fire: { n: "불", s: "화상", h: "맞은 적이 3초 동안 타면서 계속 다칩니다", c: "#ff7a2a" },
  ice: { n: "얼음", s: "빙결", h: "맞은 적이 느려지고, 두 번 겹치면 1초 동안 얼어붙습니다", c: "#6fd8ff" },
  bolt: { n: "번개", s: "감전", h: "맞은 적의 전기가 2초 동안 옆의 적에게 옮겨 붙습니다", c: "#8f9bff" },
  dark: { n: "어둠", s: "표식", h: "맞은 적에게 표식이 남고, 잠시 뒤 터지며 둘레까지 다칩니다", c: "#c76bff" },
  light: { n: "빛", s: "눈부심", h: "맞은 적이 3초 동안 15% 더 다치고 공격이 30% 약해집니다", c: "#ffd24a" },
  wind: { n: "바람", s: "띄움", h: "맞은 적이 공중에 떴다가 떨어지며 한 번 더 다칩니다", c: "#7ff0cf" },
  venom: { n: "독", s: "중독", h: "맞은 적이 4초 동안 다치고, 쓰러지면 독이 옆으로 퍼집니다", c: "#a8e02a" }
};
const OF = { fire: "phoenix dragon bear croc cookie", ice: "duck whale penguin seal mammoth clam", bolt: "sheep cheetah robot lizard", dark: "cat dino wolf octo fox", light: "unicorn deer chick mouse hamster", wind: "elephant parrot rabbit panda bird corgi", venom: "frog hedge turtle raccoon chameleon puffer koala" };
const MAP = {}; for (const k in OF) for (const m of OF[k].split(" ")) MAP[m] = k;
export const elemOf = k => MAP[k.slice(2)] || "light";

const B = 176, S = 112, sheets = new Map();
export function load(k) { let i = sheets.get(k); if (!i) { i = new Image(); i.src = `img/x_${k}.webp?v=1`; sheets.set(k, i); } return i; }
// 터짐: a는 0~1, r은 닿는 범위. 바닥 가운데가 (x, y)
export function burst(c, k, x, y, r, a) { const i = load(k); if (!i.naturalWidth) return; const f = Math.min(15, Math.floor(a * 16)), z = r * 2.3; c.globalAlpha = r > 70 ? .7 : 1; c.drawImage(i, f % 4 * B, (f >> 2) * B, B, B, x - z / 2, y - z * .71, z, z); c.globalAlpha = 1; }
export function aura(c, k, x, y, z, t, al = 1) { const i = load(k); if (!i.naturalWidth) return; const f = Math.floor(t * 12) % 8; c.globalAlpha = al; c.drawImage(i, f % 4 * S, 4 * B + (f >> 2) * S, S, S, x - z / 2, y - z * .5, z, z); c.globalAlpha = 1; }

// 적 하나에 효과를 건다. p는 스킬의 기본 피해, T는 hunt.js가 주는 도구
export function touch(f, k, p, T) {
  const s = f.el ||= {};
  if (k === "fire") s.fire = { t: 3, n: .5, p: p * .13 };
  if (k === "ice") { T.slow(f, 2.2); const z = s.ice ||= { t: 0, n: 0 }; z.t = 2.2; if (!(f.stun > .2) && ++z.n >= 2) { z.n = 0; T.stun(f, 1); T.name(f, "ice"); } }
  if (k === "bolt") s.bolt ||= { t: 2, n: .55, p: p * .22 };
  if (k === "dark") s.dark ||= { t: 1.5, p: p * .75 };
  if (k === "light") s.light = { t: 3 };
  if (k === "wind") { if (!f.boss && !s.wind) { s.wind = { t: .62, p: p * .3 }; f.stun = Math.max(f.stun, .62 * (f.elite ? .5 : 1)); } else if (f.boss && !s.gust) { s.gust = { t: .8 }; T.hit(f, p * .3); } }
  if (k === "venom") s.venom = { t: 4, n: .5, p: p * .06 * (s.venom ? 1.35 : 1) };
  if (s.venom && s.venom.p > p * .16) s.venom.p = p * .16;
}
export function tick(f, dt, T) {
  const s = f.el; if (!s) return;
  for (const k in s) { const z = s[k]; z.t -= dt;
    if ((k === "fire" || k === "venom") && (z.n -= dt) <= 0) { z.n = .5; T.sore(f, z.p, k); if (f.hp <= 0) return; }
    if (k === "bolt" && (z.n -= dt) <= 0) { z.n = .6; T.arc(f, z.p); if (f.hp <= 0) return; }
    if (z.t <= 0) { delete s[k]; if (k === "dark") T.pop(f, z.p); if (k === "wind") T.land(f, z.p); if (f.hp <= 0) return; } }
}
export const lift = f => { const z = f.el && f.el.wind; return z ? Math.sin(Math.min(1, z.t / .62) * Math.PI) * 46 : 0; };
// 맞은 적 둘레의 그림. 앞쪽 것만 그린다
export function wear(c, f, x, y, t, few) {
  const s = f.el; if (!s) return; const z = f.s * 1.35, m = y - f.s * .42, q = t + f.x * .013; let n = 0;
  for (const k of ["ice", "fire", "venom", "bolt", "light", "dark", "wind"]) { const o = s[k]; if (!o || few && n) continue; const al = Math.min(1, o.t * 3);
    if (k === "ice") { if (f.stun > 0 && !s.wind) aura(c, k, x, m, z, q, al); continue; } n++;
    aura(c, k, x, k === "dark" ? m - f.s * .1 : k === "light" ? m - f.s * .12 : k === "wind" ? y - f.s * .1 : m, z * (k === "wind" ? 1.05 : k === "bolt" ? 1.1 : 1), q, al * (k === "wind" ? .9 : 1)); }
}
