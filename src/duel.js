// 반 친구 대전: 친구가 정해 둔 다섯 마리와 세 줄에서 겨룬다. 상대는 컴퓨터가 대신 움직이고, 노래가 나오는 동안에만 진행한다
import * as E from "./fx.js"; import * as M from "./move.js"; import * as L_ from "./elem.js"; import * as I from "./isle.js"; import * as R from "./rule.js"; import * as Stage from "./hunt.js";
import { FX, wake, elem, loadElem, sfx } from "./sfx.js"; import { skillOf } from "./skill.js"; import { bodyOf } from "./data.js";
const LANES = ["up", "main", "down"], TINT = ["#c9d2e6", "#5cc8ff", "#e08cff", "#ffd84a"], deep = (g, a) => ["#26324a", "#12305e", "#3a1a63", "#5c3606"][g] + a, COL = { note: "#ffd83d", fan: "#ffb36b", orbit: "#7bea63", ring: "#c98bff", bolt: "#7fe3ff", bomb: "#ff7f2a", beam: "#3fe0c5", rang: "#b9ff9e" };
const G_ = k => Math.max(0, ITEMS[k][2]), NM = k => ITEMS[k][1], pair = k => [k, G_(k)], num = n => Math.round(n).toLocaleString("ko-KR"), isMon = k => "mwz".includes(k[0]) && k[1] === "_" && ITEMS[k] && ITEMS[k][2] >= 0, kin = k => k.slice(2);
// 몬스터가 다섯 종류가 안 되면 일반 몬스터를 빌려 준다
const LOAN = ["m_mouse", "m_bear", "m_duck", "m_dino", "m_chick", "m_rabbit"];
const BOT = [["빠른 편성", "싼 몬스터를 여러 줄에 쏟아 냅니다", ["m_mouse", "m_hamster", "m_duck", "m_corgi", "m_sheep"], 0, .45], ["단단한 편성", "앞에서 버티고 뒤에서 맞힙니다", ["m_turtle", "m_dino", "m_elephant", "m_koala", "m_deer"], 1, .65], ["전설 편성", "기운을 모아 전설로 한 번에 밉니다", ["m_whale", "m_dragon", "m_penguin", "m_raccoon", "m_chick"], 2, .85]];
let cv = null, c, on = false, raf = 0, w = 0, h = 0, dp = 1, slow = 0, FPS = [], G = null, B = {}, sel = -1, last = 0, fx = [], tx = [], shake = 0, cut = null, seen = new Set(), drag = null, foe = null, count = 0, told = false, big = null;
const hitS = [0, 0], PARTS = ["위 화음", "주음", "아래 화음"];

/* ---------- 편성 ---------- */
export function fill(L, ok = isMon) { const v = []; for (const k of [...(Array.isArray(L) ? L : []), ...LOAN]) if (v.length < 5 && typeof k === "string" && ok(k) && !v.some(q => kin(q) === kin(k))) v.push(k); return v; }
const mine = () => Object.keys(I.own).filter(isMon), strong = L => [...L].sort((a, b) => G_(b) - G_(a));
export function deck() {   // 고른 것, 가진 것, 빌린 것 순서로 채운다. 처음에는 등급이 고르게 섞이도록 고른다
  const s = I.state(), own = mine(), keep = (Array.isArray(s.dk) ? s.dk : []).filter(k => I.own[k]), v = [...keep]; const add = k => { if (k && v.length < 5 && !v.some(q => kin(q) === kin(k))) v.push(k); };
  if (!keep.length) for (const g of [3, 2, 1, 0, 0]) add(own.find(k => G_(k) === g && !v.some(q => kin(q) === kin(k)))); for (const k of strong(own).reverse()) add(k); return fill(v);
}
const keep = () => { I.save(true); setTimeout(I.push, 8300); };   // 저장은 8초에 한 번이라, 막힌 것은 조금 뒤에 다시 보낸다
const rec = id => ((I.state().du || {})[id] || [0, 0]);

/* ---------- 그림 ---------- */
const img = new Map(), spr = new Map(); function im(k) { let i = img.get(k); if (!i) { i = new Image(); i.src = pic(k); img.set(k, i); } return i; }
function sprite(k, px) { const id = k + px, o = spr.get(id); if (o) return o; const i = im(k); if (!i.naturalWidth) return null; const q = px / Math.max(i.naturalWidth, i.naturalHeight), a = document.createElement("canvas"); a.width = Math.ceil(i.naturalWidth * q * dp); a.height = Math.ceil(i.naturalHeight * q * dp); const g = a.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, a.width, a.height); const r = { a, w: a.width / dp, h: a.height / dp }; spr.set(id, r); return r; }
const size = k => Math.round(Math.min(92, 34 + bodyOf(k) * 25) * Math.min(1.15, w / 360));
let top = 0, bot = 0; function fit() { dp = Math.min(slow ? 1 : 2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dp; cv.height = h * dp; spr.clear(); M.reset(); top = 128; bot = h - 62; }
const LX = l => w * (l * 2 + 1) / 6, Y = x => bot - (bot - top) * x / 100, UX = u => { const z = size(u.k) * .46; return Math.max(z, Math.min(w - z, LX(u.lane) + u.o * w * .13)); }, U = n => n * (bot - top) / 100;
function txt(s, x, y, z, col, a = "center") { c.font = `${z}px "Black Han Sans",sans-serif`; c.textAlign = a; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = z * .24; c.strokeStyle = "#14123a"; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
function put(k, x, y, px, face, al = 1, sq = 0, fr = null, lit = 0) { const s = sprite(k, px); if (!s) return; const f = face < 0 ? -1 : 1; c.save(); c.globalAlpha = al; c.translate(x, y); c.scale(f * (1 + sq), 1 - sq); const d = (v, b) => c.drawImage(v, -s.w / 2 - b / dp, -s.h * .92 - b / dp, v.width / dp, v.height / dp), v = fr ? fr.v : s.a, b = fr ? fr.B : 0; d(v, b); if (lit) { c.globalCompositeOperation = "lighter"; c.globalAlpha = al * .7; d(v, b); } c.restore(); }
let ground = null, era = 0, askN = 0; function floor() { const i = im("g_field"); c.fillStyle = "#5f9f78"; c.fillRect(0, 0, w, h); if (!i.naturalWidth) return; const s = 300; for (let x = 0; x < w; x += s) for (let y = 0; y < h; y += s) c.drawImage(i, x, y, s, s); }


/* ---------- 한 판 ---------- */
export function begin(f = foe) {
  if (G && !G.over) return; if (I.frozen()) return I.frozenSay(); if ((me.isle.ban || 0) > now()) return toast("출격 정지 중에는 대전도 할 수 없습니다.");   // 이미 겨루는 중이면 입장권을 또 쓰지 않는다
  if (!f || Stage.tickets() < 1) { toast(`입장권이 없습니다. ${Stage.toGo()}곡을 더 들으면 1장을 받습니다.`); return; } if (window.playState() !== "play") return;
  Stage.spend(); foe = f; const D = deck(); era = I.state().rs || 0; G = R.make(D.map(pair), f.deck.map(pair), { pa: Math.max(0, LANES.indexOf(cur.part)), pb: f.part }); B = { skill: f.skill }; fx = []; tx = []; cut = big = drag = null; seen = new Set(); sel = -1; shake = 0; count = 3.2; hitS[0] = hitS[1] = 0; M.reset();
  for (const k of [...D, ...f.deck]) { im(k); L_.load(L_.elemOf(k)); } E.load(); E.warm([...new Set([...D, ...f.deck].map(R.roleOf))].flatMap(t => E.need(t, COL[t]))); loadElem();
  document.body.classList.add("hunt"); $("dumenu").hidden = true; $("dufight").hidden = false; $("duend").hidden = $("duhold").hidden = true; html("ducards", D.map((k, i) => `<button data-i="${i}" style="--c:${TINT[G_(k)]}" aria-label="${NM(k)}, 기운 ${R.cost(k, G_(k))}"><img src="${pic(k)}" alt="" draggable="false"><b class="t">${R.cost(k, G_(k))}</b><i></i></button>`).join("")); fit(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
const say = (s, z = 1500) => { const e = $("dutip"); e.textContent = s; e.classList.add("on"); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove("on"), z); };
function send(i, l) { const S = G.s[0], k = S.deck[i]; if (G.over || count > 0 || !live()) return; if (S.en < k.c) { say("기운이 모자랍니다"); sfx("tick"); return; } if (k.wait > 0) { say("아직 쉬는 중입니다"); return; } if (!R.drop(G, 0, i, l)) { say("더 내보낼 수 없습니다"); return; } sel = -1; if (navigator.vibrate) navigator.vibrate(12); }
const laneAt = x => Math.max(0, Math.min(2, Math.floor(x / w * 3))), live = () => window.playState() === "play" && !document.hidden;
const add = o => fx.push({ a: 0, d: .4, ...o }), snd = (n, o = {}) => elem("b", n, { v: .8 * (o.v || 1), gap: o.gap || .05 }) || sfx({ note: "w_note", cutl: "w_rang", hit: "hit", crit: "crit", down: "down", hurt: "hurt", ult: "warn" }[n], o);
const showCut = (k, g) => { cut = { k, g, t: 0, hold: g > 2 ? 1.35 : 1, T: g > 2 ? 1.35 : 1 }; };   // 컷이 화면을 가리는 동안 싸움을 멈춘다
function events() {
  for (const e of G.ev) {
    const u = e.u;
    if (e.e === "in") { add({ k: "ring", x: UX(u), y: Y(u.x), r: 34 + u.c * 5, c: u.s ? "#ff5b7f" : TINT[u.g], d: .45 }); add({ k: "puff", x: UX(u), y: Y(u.x), r: 26, d: .5, s: u.id }); if (!u.s) snd(u.c > 4 ? "cutl" : "note", { v: .5 }); }
    if (e.e === "shot") { const x = UX(u), y = Y(u.x) - 16, X = e.f ? UX(e.f) : w / 2 + u.o * 40, Z = e.f ? Y(e.f.x) - 14 : Y(u.s ? -3 : 103), d = Math.atan2(Z - y, X - x), col = COL[u.t]; if (u.t === "beam") add({ k: "beam", x, y, u: X, v: Z, r: 7, c: col, d: .25 }); else if (u.t === "bolt") add({ k: "zap", x, y, u: X, v: Z, c: col, d: .26, s: u.id }); else if (u.r < 13) add({ k: "slash", x: x + (X - x) * .6, y: y + (Z - y) * .6, r: 17, dir: d, c: col, d: .26 }); else add({ k: "fly", x, y, u: X, v: Z, c: col, d: e.tm, up: u.t === "bomb" ? 34 : 0, r: u.t === "bomb" ? 7 : 5 }); }
    if (e.e === "guard") { const x = w / 2, y = Y(e.s ? 101 : -1); add({ k: "fly", x, y, u: UX(e.f), v: Y(e.f.x) - 14, c: "#fff2b0", d: .2, r: 6 }); }
    if (e.e === "hit") { const f = e.f, x = UX(f), y = Y(f.x) - size(f.k) * .4; f.kick = .1; if (e.how === "skill") tx.push({ t: Math.round(e.d), x, y: y - 12, a: 0, c: L_.EL[e.from.el].c, z: 19 }); else if (e.d > 14 && e.how !== "burn" && e.how !== "ven") tx.push({ t: Math.round(e.d), x, y, a: 0, c: f.s ? "#fff" : "#ffc2cd", z: 13 }); if (e.how === "bomb") add({ k: "burst", x, y: y + 10, r: 24, c: COL.bomb, d: .32, s: f.id }); else if (e.how !== "burn" && e.how !== "ven") add({ k: "flash", x, y, r: 11, c: COL[e.how] || "#fff2b0", d: .18 }); if (!f.s || e.from && !e.from.s) snd(e.d > 40 ? "crit" : "hit", { v: .4, gap: .07 }); }
    if (e.e === "arc") add({ k: "zap", x: UX(e.a), y: Y(e.a.x) - 16, u: UX(e.b), v: Y(e.b.x) - 16, c: "#8f9bff", d: .3, s: 3 });
    if (e.e === "pop") { add({ k: "el", el: "dark", x: UX(u), y: Y(u.x), r: 34, d: .55 }); }
    if (e.e === "skill") { if (!u.s && u.g > 1 && !seen.has(u.k)) { seen.add(u.k); showCut(u.k, u.g); snd("cutl", { v: .6 }); } else tx.push({ t: skillOf(u.k).n, x: UX(u), y: Y(u.x) - size(u.k) - 12, a: 0, c: TINT[u.g], z: 14 + u.g, d: 1 }); u.pop = 1; elem(u.el, u.g === 3 ? "l" : u.g ? "m" : "s", { v: u.s ? .55 : .85, lead: cut && cut.t === 0 ? cut.hold + .3 : .3, gap: .3 }); }
    if (e.e === "boom") { for (const l of e.all ? [0, 1, 2] : [u.lane]) add({ k: "el", el: u.el, x: LX(l), y: Y(e.x) + 6, r: Math.min(w / 5.2, U(e.r)) + 12, d: .75, wait: Math.abs(l - u.lane) * .06 }); shake = Math.max(shake, [.12, .18, .3, .5][u.g]); }
    if (e.e === "die") { add({ k: "burst", x: UX(u), y: Y(u.x) - 14, r: 30, c: u.s ? "#ff9db3" : "#a8c8ff", d: .4, s: u.id }); add({ k: "puff", x: UX(u), y: Y(u.x), r: 34, d: .6, s: u.id }); snd("down", { v: .45, gap: .1 }); }
    if (e.e === "stage") { hitS[e.s] = .18; add({ k: "flash", x: w / 2 + (Math.random() - .5) * 50, y: Y(e.s ? 103 : -3) - 10, r: 16, c: COL[u.t], d: .22 }); snd(e.s ? "hit" : "hurt", { v: .5, gap: .12 }); }
    if (e.e === "over") { finish(); if (!G) return; }
  }
  G.ev.length = 0;
}
function drawFx(f) {
  const a = f.a / f.d; if (f.wait > 0) return; const { x, y, r } = f;
  if (f.k === "ring") E.drum(c, x, y, r * (.4 + .6 * a), f.c, a); else if (f.k === "puff") E.puff(c, x, y, r, a, f.s); else if (f.k === "beam") E.beam(c, x, y, f.u, f.v, r, f.c, a); else if (f.k === "zap") E.zap(c, x, y, f.u, f.v, f.c, a, f.s); else if (f.k === "slash") E.slash(c, x, y, f.dir, r, f.c, a);
  else if (f.k === "fly") { const X = x + (f.u - x) * a, Z = y + (f.v - y) * a - Math.sin(a * Math.PI) * (f.up || 0); E.tail(c, X, Z, Math.atan2(f.v - y, f.u - x), 22, r, f.c); } else if (f.k === "burst") E.burst(c, x, y, r, f.c, a, f.s); else if (f.k === "flash") E.glow(c, x, y, r * 2 * (1 - a * .4), f.c, .9 * (1 - a)); else if (f.k === "el") L_.burst(c, f.el, x, y, r, a);
}
const bar = (x, y, W, H, v, col) => { c.fillStyle = "#14123a"; c.beginPath(); c.roundRect(x, y, W, H, H / 2); c.fill(); if (v > .01) { c.fillStyle = col; c.beginPath(); c.roundRect(x + 1.5, y + 1.5, Math.max(H - 3, (W - 3) * v), H - 3, H / 2); c.fill(); } };
let foeStage = null; function stageImg(s) { const i = im("h_stage"); if (!i.naturalWidth) return null; if (!s) return i; if (!foeStage) { foeStage = document.createElement("canvas"); foeStage.width = i.naturalWidth; foeStage.height = i.naturalHeight; const g = foeStage.getContext("2d"); g.drawImage(i, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "#c21f5a66"; g.fillRect(0, 0, i.naturalWidth, i.naturalHeight); } return foeStage; }
function paint(ts) {
  c.setTransform(dp, 0, 0, dp, 0, 0); const q = shake > 0 ? shake * 8 : 0; c.save(); c.translate((Math.random() - .5) * q, (Math.random() - .5) * q); floor();
  for (let l = 0; l < 3; l++) { const x = w * l / 3 + 5, W = w / 3 - 10, mine = l === G.s[0].part, his = l === G.s[1].part, on = drag && drag.far && drag.py < h && laneAt(drag.px) === l; c.fillStyle = on ? "#7af0ff55" : sel >= 0 ? "#7af0ff2e" : "#14123a24"; c.beginPath(); c.roundRect(x, top - 14, W, bot - top + 40, 14); c.fill();
    if (mine) { const g = c.createLinearGradient(0, bot + 20, 0, top + (bot - top) * .4); g.addColorStop(0, "#ffe14a8c"); g.addColorStop(1, "#ffe14a00"); c.fillStyle = g; c.fill(); } if (his) { const g = c.createLinearGradient(0, top - 14, 0, top + (bot - top) * .5); g.addColorStop(0, "#ff4d7d73"); g.addColorStop(1, "#ff4d7d00"); c.fillStyle = g; c.fill(); }  }
  for (const s of [1, 0]) { const i = stageImg(s), z = 92, y = Y(s ? 103 : -3) + (s ? 6 : 14), k = Math.max(0, hitS[s]); if (i) { c.save(); c.translate(w / 2 + (k ? (Math.random() - .5) * 6 : 0), y); if (k) c.globalAlpha = .8; c.drawImage(i, -z / 2, -z * .78, z, z * (i.naturalHeight || i.height) / (i.naturalWidth || i.width)); c.restore(); } }
  for (let l = 0; l < 3; l++) txt(PARTS[l], LX(l), bot + 46, 15, l === G.s[0].part ? "#ffe14a" : "#fff");
  const L = [...G.u].sort((a, b) => b.x - a.x); E.crowd(fx.length);
  for (const u of L) { const x = UX(u), y = Y(u.x), z = size(u.k); c.fillStyle = "#14123a55"; c.beginPath(); c.ellipse(x, y, z * .34, z * .12, 0, 0, 7); c.fill(); c.strokeStyle = u.s ? "#ff4d7d" : "#7af0ff"; c.lineWidth = 2; c.stroke(); }
  for (const u of L) { const x = UX(u), y = Y(u.x), z = size(u.k), s = sprite(u.k, z); if (!s) continue; const g = M.gait(u.k); u.ph += u.go ? .016 * g.f : .03; const fr = M.frame(s, u.k, u.ph, !!u.go), pop = u.pop > 0 ? (u.pop -= .07) * .16 : 0, d = u.s ? 1 : -1, hop = (u.go ? Math.abs(Math.sin(u.ph)) * g.up * .5 : 0) + (g.air || 0) * .5, born = Math.min(1, u.age / .25), y2 = y - hop - (1 - born) * 70 - (u.pop > 0 ? Math.sin(u.pop * 3.1) * -d * 5 : 0);
    put(u.k, x + (u.kick > 0 ? (u.kick -= .016, (Math.random() - .5) * 4) : 0), y2, z, (u.s ? -1 : 1) * (M.LEFT.has(u.k.slice(2)) ? -1 : 1), born, -pop, fr, u.fl > .05); if (u.elt) L_.aura(c, u.elt.k, x, y - z * .4, z * 1.15, ts / 1000 + u.id, Math.min(1, u.elt.t * 3)); }
  for (const u of L) { const z = size(u.k), W = 20 + u.c * 4; bar(UX(u) - W / 2, Y(u.x) - z * .96 - 6, W, 6, Math.max(0, u.hp / u.max), u.s ? "#ff5b7f" : "#6be08a"); }
  for (const f of fx) drawFx(f); c.globalAlpha = 1; for (const t of tx) { const a = t.a / (t.d || .65); c.globalAlpha = a > .6 ? (1 - a) / .4 : 1; txt(t.t, Math.max(40, Math.min(w - 40, t.x)), t.y - 26 * a, t.z, t.c); } c.globalAlpha = 1; c.restore();
  const g = c.createLinearGradient(0, 0, 0, 84); g.addColorStop(0, "#14123ae6"); g.addColorStop(1, "#14123a00"); c.fillStyle = g; c.fillRect(0, 0, w, 84); const H = G.s, left = Math.max(0, R.TIME - G.t), W = w * .34;
  txt(foe.n, 13, 20, 15, "#ffb3c4", "left"); bar(12, 32, W, 14, H[1].hp / R.STAGE, "#ff5b7f"); txt("내 무대", w - 13, 20, 15, "#b8ffc9", "right"); bar(w - 12 - W, 32, W, 14, H[0].hp / R.STAGE, "#6be08a"); txt(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`, w / 2, 32, 28, left < R.HOT ? "#ffe14a" : "#fff"); c.font = '900 11px "Noto Sans KR",sans-serif'; c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(Math.ceil(H[1].hp), 12 + W / 2, 39.5); c.fillText(Math.ceil(H[0].hp), w - 12 - W / 2, 39.5);
  if (drag && drag.far && drag.py < h + 40) { const k = G.s[0].deck[drag.i].k; put(k, drag.px, drag.py + 10, size(k), M.LEFT.has(k.slice(2)) ? -1 : 1, .75); }; if (cut) skillCut(cut);
  if (count > 0) { const n = Math.ceil(count - .2); txt(n > 0 ? n : "시작", w / 2, h * .46, 84 - (count % 1) * 14, "#fff"); } else if (big && big.a < 1.3) { c.globalAlpha = big.a > 1 ? (1.3 - big.a) / .3 : 1; txt(big.t, w / 2, h * .42, 34, "#ffe14a"); c.globalAlpha = 1; }
}
// 지금 게임의 스킬 컷과 같은 모양(영웅과 전설의 첫 스킬에만)
function skillCut(K) {
  const { k, g } = K, p = K.t / K.T, inn = 1 - (1 - Math.min(1, K.t / .16)) ** 3, out = Math.max(0, (p - .82) / .18) ** 2, v = inn * (1 - out), col = TINT[g], hh = [0, 0, 118, 200][g] * v, y = h * .36, sk = g === 3 ? 34 : 18, px = [0, 0, 158, 240][g]; c.globalAlpha = v * (g === 3 ? .6 : .25); c.fillStyle = "#0c0932"; c.fillRect(0, 0, w, h); c.globalAlpha = 1; if (hh < 4) return;
  c.save(); c.beginPath(); c.moveTo(-10, y - hh / 2 + sk); c.lineTo(w + 10, y - hh / 2 - sk); c.lineTo(w + 10, y + hh / 2 - sk); c.lineTo(-10, y + hh / 2 + sk); c.closePath(); c.fillStyle = deep(g, "f2"); c.fill(); c.save(); c.clip(); const X = w * .26 - (1 - inn) * w * .5 + K.t * 12; if (g === 3) E.halo(c, X, y, 210, 230, col, 2, .75 * v, K.t); c.restore(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); c.restore();
  put(k, X, y + px * .46, px, M.LEFT.has(k.slice(2)) ? -1 : 1, Math.min(1, v * 1.5)); const n = skillOf(k).n, z = Math.min(g === 3 ? 36 : 30, w * .5 / Math.max(4, n.length) * 1.12), tX = w * .73 + (1 - inn) * 60; c.globalAlpha = v; txt(GRADES[g], tX, y - z * .95, 16, col); txt(n, tX, y + 4, z, "#fff"); txt(NM(k), tX, y + z, 16, col); c.globalAlpha = 1;
}
function dock() { const S = G.s[0], f = S.en; $("duen").style.setProperty("--p", f / R.MAX * 100 + "%"); $("duent").textContent = Math.floor(f); $("duen").classList.toggle("hot", G.t > R.TIME - R.HOT); [...$("ducards").children].forEach((b, i) => { const k = S.deck[i], p = Math.max(k.wait / (1 + k.c * .75), 0); b.classList.toggle("off", f < k.c || k.wait > 0); b.classList.toggle("sel", sel === i); b.lastChild.style.height = p * 100 + "%"; }); }
function loop(ts) {
  if (!on || !G) return; raf = requestAnimationFrame(loop); const raw = (ts - last) / 1000 || 0, dt = Math.min(.05, Math.max(0, raw)); last = ts; const go = live(); $("duhold").hidden = go || !!G.over; if (!go && !G.over) { drag = null; return; }
  FPS.push(raw); if (FPS.length > 100) { const m = FPS.sort((a, b) => a - b)[50]; FPS.length = 0; if (m > .028 && !slow) { slow = 1; fit(); } } M.tick();
  if (count > 0) { const n = Math.ceil(count - .2); count -= dt; if (count <= 0 && !told) { told = true; say("카드를 누르고 줄을 누르거나, 카드를 줄로 끌어다 놓으십시오", 4500); } if (Math.ceil(count - .2) !== n) snd(n > 1 ? "note" : "cutl", { v: .6 }); }
  else { let move = true; if (cut) { cut.t += dt; if (cut.hold > 0) { cut.hold -= dt; move = false; } if (cut.t >= cut.T) cut = null; }
    if (move && !G.over) { const b = G.t; R.step(G, dt); R.brain(G, 1, B, dt); if (b < R.TIME - R.HOT && G.t >= R.TIME - R.HOT) { big = { t: "기운이 두 배로 찹니다", a: 0 }; snd("ult", { v: .5 }); } events(); if (!G) return; } }
  if (big) big.a += dt; shake = Math.max(0, shake - dt); hitS[0] -= dt; hitS[1] -= dt; for (const f of fx) if (f.wait > 0) f.wait -= dt; else f.a += dt; fx = fx.filter(f => f.a < f.d); for (const t of tx) t.a += dt; tx = tx.filter(t => t.a < (t.d || .65)); paint(ts); dock();
}
// 받는 음표: 출격과 같은 입장권을 쓰므로 비슷하게 맞춘다. 져도 받고, 친구를 처음 이기면 한 번 더 준다
export const reward = (win, t, top, first) => ({ base: Math.round((win === 0 ? 130 : 80) * Math.min(1, t / 60) * (1 + .08 * top) + (win === 0 && t < 60 ? 130 * (1 - t / 60) * (1 + .08 * top) : 0)), first: win === 0 && first ? 100 : 0 });
function finish(quit) {
  if ((I.state().rs || 0) !== era) return leave();   // 겨루는 동안 선생님이 섬을 초기화했으면 새 섬에 남기지 않는다
  const g = G, o = g.over || { win: 1, a: g.s[0].hp, b: g.s[1].hp, quit: 1 }, s = I.state(), was = foe.id ? rec(foe.id) : [1, 0], r = reward(o.win, g.t, Stage.top(), foe.id && !was[0]); g.over = o; drag = null;
  if (foe.id) (s.du ||= {})[foe.id] = [was[0] + (o.win === 0 ? 1 : 0), was[1] + (o.win === 1 ? 1 : 0)]; I.earn(r.base + r.first); for (const k of g.s[0].deck) if (I.own[k.k]) I.love(k.k, o.win === 0 ? 4 : 2); I.save(true); if (!quit) sfx(o.win === 0 ? "up" : "fall");
  const L = Object.entries(g.s[0].dmg).sort((a, b) => b[1] - a[1]), t = L.reduce((a, b) => a + b[1], 0) || 1, k = Stage.tickets();
  setTimeout(() => { if (G !== g) return; html("duend", `<div><h2 class="t ${o.win === 0 ? "win" : ""}">${o.win === 0 ? "이겼습니다" : o.win < 0 ? "비겼습니다" : quit ? "그만두었습니다" : "졌습니다"}</h2>${quit ? "" : `<p>${o.a <= 0 || o.b <= 0 ? `${Math.round(g.t)}초 만에 ${o.b <= 0 ? "상대" : "내"} 무대가 무너졌습니다.` : `남은 체력은 내 무대 ${Math.ceil(o.a)}, 상대 무대 ${Math.ceil(o.b)}입니다.`}</p>`}<p class="got">${r.base ? `음표 ${num(r.base)}개를 받았습니다.` : "일찍 그만두어 받은 음표가 없습니다."}${r.first ? `<br>${esc(foe.n)} 첫 승리로 ${num(r.first)}개를 더 받았습니다.` : ""}</p>${L[0] ? `<ul aria-label="몬스터마다 준 피해의 몫">${L.slice(0, 5).map(([k, d]) => `<li><img src="${pic(k)}" alt=""><span>${NM(k)}</span><i><u style="width:${d / L[0][1] * 100}%;background:${TINT[G_(k)]}"></u></i><b>${Math.round(d / t * 100)}%</b></li>`).join("")}</ul>` : ""}<p class="small">${k ? `남은 입장권 ${num(k)}장` : `입장권을 다 썼습니다. ${Stage.toGo()}곡을 더 들으면 1장을 받습니다.`}</p>${k ? `<button class="btn t" data-a="again">다시 하기</button>` : ""}<button class="btn t blue" data-a="menu">닫기</button></div>`); $("duend").hidden = false; }, quit ? 0 : 900);
}
function leave() { G = null; cancelAnimationFrame(raf); document.body.classList.remove("hunt"); $("dufight").hidden = true; $("dumenu").hidden = false; menu(); }

/* ---------- 고르는 화면 ---------- */
const friends = () => all.filter(x => x.id !== me.id && x.on);
function menu() {
  if (!on || G || !I.state()) return; const D = deck(); if (!I.state().dk) { I.state().dk = D.filter(k => I.own[k]); keep(); }   // 친구에게도 내 화면과 같은 편성이 보이게 한다
  const k = Stage.tickets(), avg = D.reduce((a, k) => a + R.cost(k, G_(k)), 0) / 5, F = friends(), won = F.filter(x => rec(x.id)[0]).length;
  html("dudeck", D.map((k, i) => `<button data-d="${i}" style="--c:${TINT[G_(k)]}" aria-label="${NM(k)} 바꾸기"><img src="${pic(k)}" alt=""><b class="t">${R.cost(k, G_(k))}</b><span>${NM(k)}</span>${I.own[k] ? "" : "<em>빌림</em>"}</button>`).join(""));
  html("duinfo", `평균 기운 ${avg.toFixed(1)}. 누르면 바꿉니다. 친구도 이 편성과 겨룹니다.`);
  html("dutk", Stage.free() ? "" : k ? `입장권 ${num(k)}장` : `${Stage.toGo()}곡 더 들으면 입장권 1장`);
  html("dulist", (F.length ? `<h3 class="t">우리 반 친구<small>${F.length}명 가운데 ${won}명 이김</small></h3>${F.map(x => { const r = rec(x.id); return `<button data-who="${esc(x.id)}"><img src="${pic(ITEMS[x.skin] ? x.skin : "s_a")}" alt="" loading="lazy"><b>${esc(x.name)}</b><span>몬스터와 꾸미기 ${x.kinds}종</span><em class="${r[0] ? "won" : ""}">${r[0] ? `${r[0]}번 이김` : "첫 승리 음표 100개"}</em></button>`; }).join("")}` : "") + `<h3 class="t">연습 상대</h3>${BOT.map((b, i) => `<button data-bot="${i}"><img src="${pic(b[2][0])}" alt=""><b>${b[0]}</b><span>${b[1]}</span></button>`).join("")}`);
}
function choose(i) {
  const D = deck(), L = mine().filter(k => k !== D[i] && !D.some((q, j) => j !== i && kin(q) === kin(k))).sort((a, b) => R.cost(a, G_(a)) - R.cost(b, G_(b)) || G_(a) - G_(b));
  sheet(`<h2 class="t">${NM(D[i])} 대신</h2>${L.length ? `<div class="mons dum">${L.map(k => `<button data-m="${k}" style="--c:${GC(G_(k))}"><i class="t">${R.cost(k, G_(k))}</i><img src="${pic(k)}" alt="" loading="lazy"><b>${NM(k)}</b><span>${R.ROLE[R.roleOf(k)].n}</span><span style="color:${L_.EL[L_.elemOf(k)].c}">${L_.EL[L_.elemOf(k)].n}</span></button>`).join("")}</div>` : "<p>바꿀 몬스터가 없습니다. 뽑기에서 더 모을 수 있습니다.</p>"}<button class="quiet" data-x>닫기</button>`);
  window.onSheet = b => { if (!b || !b.dataset.m) return; const v = [...D]; v[i] = b.dataset.m; I.state().dk = v.filter(k => I.own[k]); keep(); window.onSheet = null; $("sheet").hidden = true; FX.pet(); menu(); return true; };
}
function meet(f) {   // 상대의 편성을 보고 시작한다
  foe = f; const line = () => { const k = Stage.tickets(), p = window.playState() === "play"; return `<button class="btn t" data-go ${k ? "" : "disabled"}>${!k ? "입장권이 없습니다" : p ? `대전 시작${Stage.free() ? "" : " (입장권 1장)"}` : "노래 켜기"}</button>`; };
  const draw = () => { sheet(`<h2 class="t">${esc(f.n)}</h2><div class="dufive">${f.deck.map(k => `<div style="--c:${TINT[G_(k)]}"><img src="${pic(k)}" alt=""><b class="t">${R.cost(k, G_(k))}</b><span>${NM(k)}</span></div>`).join("")}</div><p>상대는 <b>${PARTS[f.part]}</b> 줄이 강하고, 나는 지금 듣는 <b>${PARTS[Math.max(0, LANES.indexOf(cur.part))]}</b> 줄이 강합니다.</p>${f.id ? `<p class="small">친구가 정해 둔 편성을 컴퓨터가 움직입니다. 내가 이길수록 상대가 더 잘 싸웁니다. 진 기록은 친구에게 보이지 않습니다.</p>` : ""}${line()}<button class="quiet" data-x>닫기</button>`); window.onSheet = b => { if (!b || !("go" in b.dataset)) return; wake(); if (window.playState() !== "play") { $("play").click(); let n = 0; const t = setInterval(() => { if ($("sheet").hidden || foe !== f || ++n > 40) return clearInterval(t); if (window.playState() === "play") { clearInterval(t); draw(); } }, 250); return true; } window.onSheet = null; $("sheet").hidden = true; begin(f); return true; }; }; draw();
}
async function call_(b) {
  const x = all.find(q => q.id === b.dataset.who); if (!x) return; const n = ++askN; b.disabled = true; const r = await call({ a: "visit", who: x.id }); b.disabled = false; if (!on || G || n !== askN) return; if (!r.ok) return toast(r.say); const g = r.isle.g || {}, p = [x.up, x.main, x.down];
  const L = Array.isArray(g.dk) && g.dk.length ? g.dk : strong((g.live || []).filter(isMon)); meet({ id: x.id, n: x.name, deck: fill(L), part: Math.max(...p) ? p.indexOf(Math.max(...p)) : 1, skill: Math.min(1, .5 + .12 * rec(x.id)[0]) });
}
function wire() {
  cv = $("ducv"); c = cv.getContext("2d"); addEventListener("resize", () => on && G && fit());
  $("dudeck").onclick = e => { const b = e.target.closest("button"); if (b) { wake(); FX.tap(); choose(+b.dataset.d); } };
  $("dulist").onclick = e => { const b = e.target.closest("button"); if (!b) return; wake(); FX.tap(); if (b.dataset.who) call_(b); else { askN++; const f = BOT[+b.dataset.bot]; meet({ n: f[0], deck: f[2], part: f[3], skill: f[4] }); } };
  $("ducards").addEventListener("pointerdown", e => { const b = e.target.closest("button"); if (!b || !G) return; e.preventDefault(); wake(); loadElem(); const i = +b.dataset.i; drag = { i, x: e.clientX, y: e.clientY, far: 0, was: sel === i, id: e.pointerId }; sel = i; });
  addEventListener("pointermove", e => { if (!drag || drag.id !== e.pointerId) return; const r = cv.getBoundingClientRect(); drag.px = e.clientX - r.left; drag.py = e.clientY - r.top; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 14) drag.far = 1; });
  addEventListener("pointerup", e => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (!G) return; if (d.far) { if (d.py < h && d.py > 60) send(d.i, laneAt(d.px)); else sel = -1; } else if (d.was) sel = -1; }); addEventListener("pointercancel", () => { drag = null; });
  cv.addEventListener("pointerdown", e => { wake(); if (!G || G.over) return; if (sel < 0) { if (count <= 0) say("먼저 아래 카드를 고르십시오"); return; } const r = cv.getBoundingClientRect(); send(sel, laneAt(e.clientX - r.left)); });
  $("dupause").onclick = () => { if (G && !G.over && live()) $("play").click(); }; $("duback").onclick = () => $("play").click(); $("duquit").onclick = () => { if (G && !G.over) { $("duhold").hidden = true; finish(true); } };
  $("duend").onclick = e => { const b = e.target.closest("button"); if (!b) return; wake(); if (b.dataset.a === "again" && Stage.tickets() && live()) return begin(foe.id ? Object.assign(foe, { skill: Math.min(1, .5 + .12 * rec(foe.id)[0]) }) : foe); const again = b.dataset.a === "again", f = foe; leave(); if (again) meet(f); };
}
export function show() { on = true; if (!cv) wire(); if (G) { document.body.classList.add("hunt"); fit(); last = performance.now(); raf = requestAnimationFrame(loop); } else menu(); }
export function hide() { on = false; cancelAnimationFrame(raf); drag = null; document.body.classList.remove("hunt"); }
export const ui = menu;
export const debug = { get G() { return G; }, get cut() { return cut; }, show: g => showCut(G.s[0].deck[0].k, g), R, begin, meet, BOT };
