// 뽑기: 닫힌 상자를 두드려 열고, 여러 개면 카드로 뒤집는다. 규칙은 DESIGN-FX.md 6번. 결과는 서버가 정하고 여기서는 보여 주기만 한다
import { FX, wake, pluck, noise, scale } from "./sfx.js";
import * as E from "./fx.js";
const COL = ["#c9d2e6", "#5cc8ff", "#e08cff", "#ffd84a"], buzz = v => navigator.vibrate && navigator.vibrate(v), R = Math.random;
const img = (k, c = "") => `<img src="${pic(k)}" alt="" class="${c}">`;

/* ---------- 조각 뿌리기 ---------- */
let cv, c, bc = null, W, H, P = [], run = 0, last = 0;   // bc: 인물 뒤에 그리는 판
const fit = v => { const d = Math.min(2, devicePixelRatio || 1); v.width = W * d; v.height = H * d; const x = v.getContext("2d"); x.scale(d, d); return x; };
function canvas() { cv = $("reveal").querySelector("canvas:not(.back)"); W = innerWidth; H = innerHeight; P = []; bc = null; c = fit(cv); if (!run) { run = 1; last = performance.now(); requestAnimationFrame(frame); } }
function frame(t) {
  if ($("reveal").hidden) { run = 0; P = []; return; } const dt = Math.min(.12, (t - last) / 1000), f = c; last = t; c.clearRect(0, 0, W, H); if (bc) bc.clearRect(0, 0, W, H);
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.a += dt / p.d; if (p.a >= 1) { P.splice(i, 1); continue; } if (p.a < 0) continue; c = p.back && bc || f; if (p.k === "bit") { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.vx *= .985; p.o += p.w * dt; E.shard(c, p.x, p.y, p.r * (p.a > .6 ? (1 - p.a) / .4 : 1), p.o, p.c); } else if (p.k === "star") E.star(c, p.x, p.y, p.r, p.c, p.n || 4, p.o, p.a); else if (p.k === "wedge") E.wedge(c, p.x, p.y, p.o, p.r, p.r * .11, p.c, p.a); else if (p.k === "burst") E.burst(c, p.x, p.y, p.r, p.c, p.a, p.o, p.rim); else if (p.k === "spark") E.sparks(c, p.x, p.y, p.r, p.c, p.a, p.n, p.o); else E.drum(c, p.x, p.y, p.r * (1 - (1 - p.a) ** 3), p.c, p.a); }
  c = f; requestAnimationFrame(frame);
}
const add = o => { if (!E.CALM && P.length < 130) P.push({ a: 0, d: .5, o: 0, ...o }); };
function spray(x, y, n, col, v = 1, back) { for (let i = 0; i < n; i++) { const b = -Math.PI / 2 + (R() - .5) * 2.4, s = (180 + R() * 380) * v; add({ k: "bit", x, y, vx: Math.cos(b) * s, vy: Math.sin(b) * s, r: 5 + R() * 8, w: (R() - .5) * 14, o: R() * 6, d: .8 + R() * .7, c: i % 4 ? col : "#ffe9b0", back }); } }
function crash(x, y, col, z = 1, back) { add({ k: "burst", x, y, r: 88 * z, c: col, d: .75, o: R() * 6, rim: z > 1.5, back }); add({ k: "ring", x, y, r: 165 * z, c: col, d: .6, back }); for (const [r, n, d] of [[250, 34, 1.2], [130, 22, .8]]) add({ k: "spark", x, y, r: r * z, n: Math.round(n * z), c: col, d, o: R() * 99, back }); }

/* ---------- 뽑기 ---------- */
export async function open(use, n) {
  const B = $("reveal"); if (!B.hidden) return; wake();
  // 응답을 못 받은 뽑기가 있으면 같은 번호로 다시 물어 결과를 잃지 않게 한다
  const old = store.get("draw"), q = old && old.id === me.id ? old : { id: me.id, u: newId(), use, n }; store.set("draw", q);
  let fast = false, cut = null, tap = null, r = null; const hold = ms => fast ? 0 : new Promise(ok => { cut = ok; setTimeout(ok, ms); }), press = ms => fast ? 0 : new Promise(ok => { cut = ok; tap = ok; setTimeout(ok, ms); });
  const close = () => { B.hidden = true; B.innerHTML = ""; B.onclick = null; paint(); news(); };
  const sum = () => { B.onclick = null; B.className = ""; B.innerHTML = `<canvas></canvas><div class="sum">${r.got.map(([k, d]) => itemCard(k, d ? "+" + d : "새것")).join("")}<button class="btn t">확인</button></div>`; canvas(); B.querySelector(".btn").onclick = close; };
  B.className = ""; B.style.setProperty("--c", "#8a78ff"); B.innerHTML = `<canvas></canvas><div class="bx"><i class="gl"></i>${img("x_shut", "c1")}${img("x_open", "c2")}</div><p class="t tip">상자를 두드리십시오</p><button class="quiet skip">건너뛰기</button>`; B.hidden = false; canvas();
  B.onclick = () => { if (tap) { const f = tap; tap = null; f(); } }; B.querySelector(".skip").onclick = e => { e.stopPropagation(); fast = true; e.currentTarget.disabled = true; if (cut) cut(); };
  const bx = B.querySelector(".bx"), tip = B.querySelector(".tip"), p = call({ a: "draw", use: q.use, n: q.n, u: q.u }).then(v => r = v), mid = () => { const b = bx.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * .52]; };
  const knock = (i, g) => { bx.classList.remove("hit"); void bx.offsetWidth; bx.classList.add("hit"); if (g >= 0) { B.style.setProperty("--c", COL[g]); bx.style.setProperty("--l", .3 + i * .3); } const [x, y] = mid(); add({ k: "star", x: x + (R() - .5) * 120, y: y + (R() - .5) * 70, r: 34 + i * 9, c: g >= 0 ? COL[g] : E.CORE, d: .3, n: 6, o: R() }); noise(.3, .11, 420 + i * 160); FX.rise(Math.max(0, g)); buzz(16 + i * 14); };
  await hold(420); await press(2600); if (!fast) { knock(0, 0); } if (!r) { tip.textContent = "여는 중"; bx.classList.add("wait"); await p; bx.classList.remove("wait"); }
  if (!r.ok) { if (!r.net && !r.busy) store.set("draw", null); B.hidden = true; return toast(r.say); }
  store.set("draw", null); const got = r.got, best = Math.max(...got.map(x => ITEMS[x[0]][2])); tip.textContent = "한 번 더";
  for (let i = 1; i < 3 && !fast; i++) { await press(1300); if (fast) break; knock(i, Math.min(best, i)); if (i === 2) tip.textContent = ""; await hold(130); }
  if (best === 3 && !fast) { await hold(260); B.classList.add("dark"); await hold(760); B.classList.remove("dark"); B.style.setProperty("--c", COL[3]); }
  if (!fast) { bx.classList.add("open"); const [x, y] = mid(); crash(x, y - 40, COL[best], 1 + best * .2); spray(x, y - 60, 14 + best * 12, COL[best], 1 + best * .1); noise(.4, .3, 700); best > 1 ? FX.up() : FX.win(); buzz(best === 3 ? [60, 40, 160] : 40); await hold(best > 1 ? 900 : 620); }
  if (fast && got.length > 1) return sum(); fast = false;
  if (got.length === 1) { await big(got[0]); return close(); }
  cards();

  // 한 개를 크게: 영웅과 전설은 그림자가 먼저 보인다
  function big([k, d], over) {
    const [kd, nm, g] = ITEMS[k], el = document.createElement("div"); el.className = `bigr g${g}`; el.style.setProperty("--c", COL[g]); if (!over) { B.innerHTML = "<canvas></canvas>"; canvas(); } if (!over) B.className = "one";
    el.innerHTML = `<div class="ray"></div><canvas class="back"></canvas><div class="got"><span class="tag">${GRADES[g]}</span>${img(k)}<b class="t">${nm}</b><p>${d ? `이미 있어 조각 ${d}개를 받았습니다${kd === "deco" || kd === "house" ? ". 섬에 하나 더 놓을 수 있습니다" : ""}` : `${KINDS[kd]} 도감에 새로 들어왔습니다${"mwz".includes(k[0]) ? ". 출격 공격력 +1%" : ""}`}</p><p class="small">화면을 누르면 넘어갑니다</p></div>`; B.insertBefore(el, cv); P = []; bc = fit(el.querySelector(".back"));
    return new Promise(ok => { let lit = false; const on = () => { if (lit) return; lit = true; el.classList.add("lit"); const b = el.querySelector("img").getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; crash(x || W / 2, y || H * .4, COL[g], 1.15 + g * .3, true); if (g > 1) spray(x, y, g === 3 ? 46 : 22, COL[g], 1.1, true); g > 1 ? FX.up() : FX.win(); buzz(g === 3 ? [60, 40, 160] : 30); }; setTimeout(on, [60, 120, 520, 1000][g]); el.onclick = e => { e.stopPropagation(); if (!lit) return on(); el.remove(); ok(); }; });
  }
  function cards() {
    let left = got.length, busy = false; const many = got.length > 6; B.onclick = null; B.className = "deal"; B.innerHTML = `<canvas></canvas><div class="cards ${many ? "many" : ""}">${got.map(([k, d], i) => { const [, nm, g] = ITEMS[k]; return `<button class="cd g${g}" data-i="${i}" style="--c:${COL[g]};--i:${i}" aria-label="카드 뒤집기"><span class="bk"></span><span class="fr">${img(k)}<b>${nm}</b><em>${d ? "+" + d : "새것"}</em></span></button>`; }).join("")}</div><button class="btn t all">모두 뒤집기</button><button class="quiet skip">건너뛰기</button>`; canvas(); got.forEach((_, i) => setTimeout(() => pluck(scale(3 + i), .07, .12), 90 * i));
    const L = [...B.querySelectorAll(".cd")], all = B.querySelector(".all"), sk = B.querySelector(".skip"); let quit = false;
    const flip = async i => { const b = L[i], g = ITEMS[got[i][0]][2]; if (b.classList.contains("on")) return; b.classList.add("on"); b.setAttribute("aria-label", ITEMS[got[i][0]][1]); left--; const o = b.getBoundingClientRect(), x = o.left + o.width / 2, y = o.top + o.height / 2; noise(.12, .06, 2200); pluck(scale(4 + g * 3), .12, .25); if (g) for (let i = 0; i < 4 + g * 2; i++) add({ k: "wedge", x, y, o: i * 6.283 / (4 + g * 2) + R() * .6, r: o.width * (.6 + g * .1 + R() * .3), c: COL[g], d: .4 }); if (g > 1) { spray(x, y, 10, COL[g], .7); FX.rise(g + 1); buzz(30); } if (g === 3) { await new Promise(ok => setTimeout(ok, 260)); await big(got[i], true); } if (!left && !quit) { sk.hidden = true; all.textContent = "확인"; } };
    const one = async b => { if (busy || quit) return; busy = true; await flip(+b.dataset.i); busy = false; }; for (const b of L) b.onclick = () => one(b);
    all.onclick = async () => { if (!left) return close(); if (busy) return; busy = true; for (let i = 0; i < L.length && !quit; i++) if (!L[i].classList.contains("on")) { await flip(i); await new Promise(ok => setTimeout(ok, 130)); } busy = false; };
    sk.onclick = () => { quit = true; sum(); };
  }
}

/* ---------- 뽑기 첫 화면 ---------- */
let pick = 0, timer = 0;
export function lobby() {
  E.warm(COL.flatMap(c => ["flash", "comet", "ring", "swirl"].map(n => [n, c])).concat([0, 1, 2].map(i => ["puff" + i, "smoke"])));
  const own = me.g.own, ks = Object.keys(ITEMS).filter(k => !SOON.includes(k)), of = g => ks.filter(k => ITEMS[k][2] === g && !own[k] && ITEMS[k][0] !== "bg"), L = of(3).length ? of(3) : of(2), left = GACHA.pity - me.g.pity;
  html("pity", `<span>전설 확정까지 <b>${left}번</b></span><i>${Array.from({ length: GACHA.pity }, (_, i) => `<u class="${i < me.g.pity ? "on" : ""}"></u>`).join("")}</i>`);
  const show = () => { if (!L.length) return html("dshow", ""); const k = L[pick % L.length]; html("dshow", `<div class="sh" style="--c:${COL[ITEMS[k][2]]}">${img(k)}<span><em>아직 없는 ${GRADES[ITEMS[k][2]]}</em><b class="t">${ITEMS[k][1]}</b></span></div>`); };
  show(); clearInterval(timer); timer = setInterval(() => { if (document.body.dataset.v !== "draw") return clearInterval(timer); if (document.hidden || !$("reveal").hidden) return; pick++; show(); }, 2800);
  $("dbox").onclick = () => { wake(); const b = $("dbox"); b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); noise(.2, .09, 500); FX.tap(); };
}
