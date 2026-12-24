// 뽑기: 닫힌 상자를 두드려 열고, 여러 개면 카드로 뒤집는다. 규칙은 DESIGN-FX.md 6번. 결과는 서버가 정하고 여기서는 보여 주기만 한다
import { FX, wake } from "./sfx.js";
import * as E from "./fx.js";
const COL = ["#c9d2e6", "#5cc8ff", "#e08cff", "#ffd84a"], buzz = v => navigator.vibrate && navigator.vibrate(v), R = Math.random;
const img = (k, c = "") => `<img src="${pic(k)}" alt="" class="${c}">`;

/* ---------- 조각 뿌리기 ---------- */
let cv, c, bc = null, W, H, P = [], run = 0, last = 0, aura = null;   // bc: 인물 뒤에 그리는 판
const fit = v => { const d = Math.min(2, devicePixelRatio || 1); v.width = W * d; v.height = H * d; const x = v.getContext("2d"); x.scale(d, d); return x; };
function canvas() { cv = $("reveal").querySelector("canvas:not(.back)"); W = innerWidth; H = innerHeight; P = []; bc = aura = null; c = fit(cv); if (!run) { run = 1; last = performance.now(); requestAnimationFrame(frame); } }
function frame(t) {
  if ($("reveal").hidden) { run = 0; P = []; return; } const dt = Math.min(.12, (t - last) / 1000), f = c; last = t; c.clearRect(0, 0, W, H); if (bc) bc.clearRect(0, 0, W, H); halo(dt);
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.a += dt / p.d; if (p.a >= 1) { P.splice(i, 1); continue; } if (p.a < 0) continue; c = p.back && bc || f; if (p.k === "bit") { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.vx *= .985; p.o += p.w * dt; E.shard(c, p.x, p.y, p.r * (p.a > .6 ? (1 - p.a) / .4 : 1), p.o, p.c); } else if (p.k === "star") E.star(c, p.x, p.y, p.r, p.c, p.n || 4, p.o, p.a); else if (p.k === "wedge") E.wedge(c, p.x, p.y, p.o, p.r, p.r * .11, p.c, p.a); else if (p.k === "burst") E.burst(c, p.x, p.y, p.r, p.c, p.a, p.o, p.rim); else if (p.k === "spark") E.sparks(c, p.x, p.y, p.r, p.c, p.a, p.n, p.o); else E.drum(c, p.x, p.y, p.r * (1 - (1 - p.a) ** 3), p.c, p.a); }
  c = f; requestAnimationFrame(frame);
}
function halo(dt) {   // 상자 뒤의 후광
  if (!aura || !bc) return; aura.t += E.CALM ? 0 : dt; aura.v += (aura.to - aura.v) * Math.min(1, dt * 7); const [x, y] = aura.mid(); E.halo(bc, x, y, Math.min(W, 460), H, COL[aura.g], aura.g, aura.v, aura.t);
  if (aura.g === 3 && aura.v > .5) for (let i = 0; i < 2; i++) if (R() < dt * 32) { const b = R() * 6.283, s = 40 + R() * 150; add({ k: "bit", x: x + Math.cos(b) * 80, y: y + Math.sin(b) * 60, vx: Math.cos(b) * s, vy: Math.sin(b) * s - 330, r: 5 + R() * 9, w: 9, o: b, d: .9 + R() * .7, c: i ? "#ffd84a" : "#fff0b0" }); }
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
  B.className = ""; delete B.dataset.g; B.style.setProperty("--c", "#8a78ff"); B.innerHTML = `<canvas></canvas><canvas class="back"></canvas><div class="bx">${img("x_shut", "c1")}${img("x_open", "c2")}</div><p class="t tip">상자를 두드리십시오</p><button class="quiet skip">건너뛰기</button>`; B.hidden = false; canvas(); bc = fit(B.querySelector("canvas.back"));
  B.onclick = () => { if (tap) { const f = tap; tap = null; f(); } }; B.querySelector(".skip").onclick = e => { e.stopPropagation(); fast = true; e.currentTarget.disabled = true; if (cut) cut(); };
  const bx = B.querySelector(".bx"), tip = B.querySelector(".tip"), p = call({ a: "draw", use: q.use, n: q.n, u: q.u }).then(v => r = v), mid = () => { const b = bx.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * .52]; };
  const knock = (i, g) => { bx.classList.remove("hit"); void bx.offsetWidth; bx.classList.add("hit"); B.style.setProperty("--c", COL[g]); bx.dataset.g = B.dataset.g = g; aura = { g, t: aura ? aura.t : 0, v: 1.9, to: g === 3 ? 1.25 : .85 + i * .12, mid }; if (g) add({ k: "ring", x: mid()[0], y: mid()[1], r: 120 + g * 45, c: COL[g], d: .5 }); const [x, y] = mid(); add({ k: "star", x: x + (R() - .5) * 120, y: y + (R() - .5) * 70, r: 34 + i * 9, c: COL[g], d: .3, n: 6, o: R() }); FX.knock(i, g); buzz(16 + i * 14); };
  await hold(420); await press(2600); if (!fast) { knock(0, 0); } if (!r) { tip.textContent = "여는 중"; bx.classList.add("wait"); await p; bx.classList.remove("wait"); }
  if (!r.ok) { if (!r.net && !r.busy) store.set("draw", null); B.hidden = true; return toast(r.say); }
  store.set("draw", null);
  // 옛 화면이 모르는 새 종이 나오면 멈추지 않고 새 판으로 다시 연다. 받은 것은 서버에 이미 남아 있다
  if (r.got.some(x => !ITEMS[x[0]])) { toast("새로 나온 것을 받았습니다. 화면을 새로 고칩니다."); return setTimeout(() => location.reload(), 1200); }
  const got = r.got, best = Math.max(...got.map(x => ITEMS[x[0]][2])); tip.textContent = "한 번 더";
  for (let i = 1; i < 3 && !fast; i++) { await press(1300); if (fast) break; knock(i, Math.min(best, i)); if (i === 2) tip.textContent = ""; await hold(130); }
  if (best === 3 && !fast) {   // 보라에서 끝나지 않으면 전설이다: 어두워졌다가 한 번 더 두드리면 금빛이 쏟아진다
    await hold(420); if (!fast) { B.classList.add("dark"); aura.to = 0; FX.swell(); await hold(780); B.classList.remove("dark"); } if (!fast) { tip.textContent = "마지막으로 한 번 더"; await press(1500); }
    if (!fast) { tip.textContent = ""; knock(3, 3); B.classList.add("gold"); FX.gold(); const [x, y] = mid(); crash(x, y, COL[3], 1.35, true); spray(x, y - 30, 34, COL[3], 1.15); buzz([50, 30, 90, 30, 160]); await hold(1500); }
  }
  if (!fast) { bx.classList.add("open"); const [x, y] = mid(); crash(x, y - 40, COL[best], 1 + best * .2); spray(x, y - 60, 14 + best * 12, COL[best], 1 + best * .1); FX.open(best); buzz(best === 3 ? [60, 40, 160] : 40); await hold(best > 1 ? 900 : 620); }
  if (fast && got.length > 1) return sum(); fast = false;
  if (got.length === 1) { await big(got[0]); return close(); }
  cards();

  // 한 개를 크게: 영웅과 전설은 그림자가 먼저 보인다
  function big([k, d], over) {
    const [kd, nm, g] = ITEMS[k], el = document.createElement("div"); el.className = `bigr g${g}`; el.style.setProperty("--c", COL[g]); if (!over) { B.innerHTML = "<canvas></canvas>"; canvas(); } if (!over) B.className = "one";
    el.innerHTML = `<canvas class="back"></canvas><div class="got"><span class="tag">${GRADES[g]}</span>${img(k)}<b class="t">${nm}</b><p>${d ? `이미 있어 조각 ${d}개를 받았습니다${kd === "deco" || kd === "house" ? ". 섬에 하나 더 놓을 수 있습니다" : ""}` : `${KINDS[kd]} 도감에 새로 들어왔습니다${"mwz".includes(k[0]) ? ". 출격 공격력 +1%" : ""}`}</p><p class="small">화면을 누르면 넘어갑니다</p></div>`; B.insertBefore(el, cv); P = []; bc = fit(el.querySelector(".back"));
    return new Promise(ok => { let lit = false; const on = () => { if (lit) return; lit = true; el.classList.add("lit"); const b = el.querySelector("img").getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; aura = { g, t: 0, v: 1.9, to: [.8, .8, .95, 1.1][g], mid: () => [x || W / 2, y || H * .4] }; crash(x || W / 2, y || H * .4, COL[g], 1.15 + g * .3, true); if (g > 1) spray(x, y, g === 3 ? 46 : 22, COL[g], 1.1, true); g === 3 ? FX.legend() : g > 1 ? FX.hero() : FX.win(); buzz(g === 3 ? [60, 40, 160] : 30); }; setTimeout(on, [60, 120, 520, 1000][g]); el.onclick = e => { e.stopPropagation(); if (!lit) return on(); el.remove(); aura = null; ok(); }; });
  }
  function cards() {
    let left = got.length, busy = false; const many = got.length > 6; B.onclick = null; B.className = "deal"; B.innerHTML = `<canvas></canvas><div class="cards ${many ? "many" : ""}">${got.map(([k, d], i) => { const [, nm, g] = ITEMS[k]; return `<button class="cd g${g}" data-i="${i}" style="--c:${COL[g]};--i:${i}" aria-label="카드 뒤집기"><span class="bk"></span><span class="fr">${img(k)}<b>${nm}</b><em>${d ? "+" + d : "새것"}</em></span></button>`; }).join("")}</div><button class="btn t all">모두 뒤집기</button><button class="quiet skip">건너뛰기</button>`; canvas(); got.forEach((_, i) => FX.deal(i));
    const L = [...B.querySelectorAll(".cd")], all = B.querySelector(".all"), sk = B.querySelector(".skip"); let quit = false;
    const flip = async i => { const b = L[i], g = ITEMS[got[i][0]][2]; if (b.classList.contains("on")) return; b.classList.add("on"); b.setAttribute("aria-label", ITEMS[got[i][0]][1]); left--; const o = b.getBoundingClientRect(), x = o.left + o.width / 2, y = o.top + o.height / 2; FX.flip(g); if (g) for (let i = 0; i < 4 + g * 2; i++) add({ k: "wedge", x, y, o: i * 6.283 / (4 + g * 2) + R() * .6, r: o.width * (.6 + g * .1 + R() * .3), c: COL[g], d: .4 }); if (g > 1) { spray(x, y, 10, COL[g], .7); if (g < 3) FX.hero(); buzz(30); } if (g === 3) { await new Promise(ok => setTimeout(ok, 260)); await big(got[i], true); } if (!left && !quit) { sk.hidden = true; all.textContent = "확인"; } };
    const one = async b => { if (busy || quit) return; busy = true; await flip(+b.dataset.i); busy = false; }; for (const b of L) b.onclick = () => one(b);
    all.onclick = async () => { if (!left) return close(); if (busy) return; busy = true; for (let i = 0; i < L.length && !quit; i++) if (!L[i].classList.contains("on")) { await flip(i); await new Promise(ok => setTimeout(ok, 130)); } busy = false; };
    sk.onclick = () => { quit = true; sum(); };
  }
}

/* ---------- 뽑기 첫 화면 ---------- */
let pick = 0, timer = 0;
export function lobby() {
  E.warm(COL.flatMap(c => ["flash", "comet", "ring", "swirl"].map(n => [n, c])).concat([0, 1, 2].map(i => ["puff" + i, "smoke"])));
  const own = me.g.own, ks = Object.keys(ITEMS).filter(k => !SOON.includes(k)), of = g => ks.filter(k => ITEMS[k][2] === g && !own[k] && ITEMS[k][0] !== "bg"), news = ks.filter(k => isNew(k) && ITEMS[k][2] > 1 && !own[k]).sort((a, b) => ITEMS[b][2] - ITEMS[a][2]), L = news.length ? news : of(3).length ? of(3) : of(2), left = GACHA.pity - me.g.pity;
  html("pity", `<span>전설 확정까지 <b>${left}번</b></span><i>${Array.from({ length: GACHA.pity }, (_, i) => `<u class="${i < me.g.pity ? "on" : ""}"></u>`).join("")}</i>`);
  const show = () => { if (!L.length) return html("dshow", ""); const k = L[pick % L.length]; html("dshow", `<div class="sh" style="--c:${COL[ITEMS[k][2]]}">${img(k)}<span><em>${isNew(k) ? "오늘의 신규" : "아직 없는"} ${GRADES[ITEMS[k][2]]}</em><b class="t">${ITEMS[k][1]}</b></span></div>`); };
  show(); clearInterval(timer); timer = setInterval(() => { if (document.body.dataset.v !== "draw") return clearInterval(timer); if (document.hidden || !$("reveal").hidden) return; pick++; show(); }, 2800);
  $("dbox").onclick = () => { wake(); const b = $("dbox"); b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); FX.knock(0, 0); };
}
