// 섬 놀이: 줍기, 꾸미기, 친구, 부탁, 명당, 땅 넓히기
import { World } from "./world.js";
import * as D from "./data.js";
import { FX, wake, pluck, scale } from "./sfx.js";

const q = s => document.querySelector(s), box = () => $("v-isle"), G = k => ITEMS[k] ? ITEMS[k][2] : 0, nm = k => ITEMS[k][1], num = n => Math.round(n).toLocaleString("ko-KR");
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c % 28 ? a : b); };
export const BEAT = 60 / 68.05, OFF = .033, HOT = [[80.5, 107], [172.2, 199], [203.6, 231]];
export let W, st, own = {};
let guest = null, edit = false, tab = "deco", brush = null, sel = -1, undo = [], dirty = 0, sent = 0, value = 0, notes = [], bw = 0, on = false, raf = 0, lastT = 0, slow = 0, dusty = 0, banner = 0;

/* ---------- 저장 ---------- */
const lk = () => "isle" + me.id, known = o => Object.fromEntries(Object.entries(o).filter(([k]) => ITEMS[k]));   // 이 화면이 모르는 새 종은 빼고 본다
export function boot() {
  own = known(me.g.own); const b = me.isle.g, rs = me.isle.rs || 0; let a = store.get(lk()); if (a && (a.rs || 0) !== rs) a = null;   // 선생님이 초기화하면 이 휴대전화에 남은 섬도 버린다
  st = D.clean(a && b ? (a.t >= b.t ? a : b) : a || b, own); if (!st.live.length) st.live = Object.keys(own).filter(k => "mwz".includes(k[0])).slice(0, 3); if (rs) st.rs = rs; fill(); value = D.vibe(st, G);
}
export function save(now) { st.t = Date.now(); store.set(lk(), st); dirty = 1; if (now) push(); }
export async function push() { if (!dirty || !me || Date.now() - sent < 8000) return; dirty = 0; sent = Date.now(); const r = await call({ a: "save", g: st }); if (!r.ok) dirty = 1; }
export const refresh = () => { if (!me) return; const raw = songs() - pend; if (pend && raw > base) pend = Math.max(0, pend - (raw - base)), base = raw; own = known(me.g.own); if (st && (st.rs || 0) !== (me.isle.rs || 0)) { boot(); store.set(lk(), st); if (on && !guest) show(); } if (st && on && !guest) { trayDraw(); hud(); } };

/* ---------- 음표 ---------- */
// 선생님이 음표 획득을 정지한 동안: 줍기, 상자, 부탁 보상, 출격을 막는다. 상자와 부탁은 없어지지 않고 풀린 뒤에 받는다
export const frozen = () => (me.isle.hold || 0) > now();
export const frozenSay = () => toast(`선생님이 음표 획득을 정지했습니다. ${Math.ceil((me.isle.hold - now()) / 6e4)}분 뒤에 풀립니다. 노래는 그대로 들을 수 있습니다.`);
export function earn(n, x, y) { n = Math.round(n); if (!n) return; st.notes += n; if (n > 0) { st.all += n; } const e = $("inote"); if (e) { e.textContent = num(st.notes); e.parentNode.classList.remove("bump"); void e.offsetWidth; e.parentNode.classList.add("bump"); } if (x !== undefined) pop(`+${n}`, x, y, "gain"); save(); }
function pop(t, x, y, c = "") { const e = document.createElement("i"); e.className = "pop " + c; e.textContent = t; e.style.left = x + "px"; e.style.top = y + "px"; $("ifx").append(e); setTimeout(() => e.remove(), 1000); }
function emit(o, v, fast) {
  if (notes.length >= 26) return earn(v); const tx = o.x + (Math.random() - .5) * 1.8, tz = o.z + .3 + Math.random() * .9, sx = o.x, sz = o.z + .3, t = v >= 3 ? "note3" : v === 2 ? "note2" : "note";
  const e = W.bit(t, sx, o.h, sz, v >= 3 ? .62 : .5, { top: 1 }); Object.assign(e, { v, age: 0, tx, tz, keep(e, dt) { e.age += dt; const p = Math.min(1, e.age / .75); if (e.got) { e.got += dt; const s = e.s * Math.max(0, 1 - e.got * 4); e.b.position.y += dt * 5; e.b.scale.setScalar(s); if (e.got > .25) end(e); return; } e.b.position.set(sx + (tx - sx) * p, .32 + o.h * (1 - p) + Math.sin(p * 3.14) * 1.1 + (p === 1 ? Math.sin(e.age * 3 + tx) * .06 : 0), sz + (tz - sz) * p); e.b.scale.setScalar(e.s * Math.min(1, p * 2 + .2) * (p === 1 ? 1 + .06 * Math.sin(e.age * 6) : 1)); e.b.material.opacity = e.age > 13 ? .5 + .5 * Math.sin(e.age * 12) : 1; if (e.age > 16) { earn(Math.max(1, Math.floor(e.v / 2))); end(e); } } }); notes.push(e);
}
function end(e) { e.dead = 1; notes = notes.filter(n => n !== e); }
function sweep(x, y, r = 46) { let hit = 0; for (const e of [...notes]) { if (e.got || e.age < .25) continue; const p = W.screen(e.b.position.x, e.b.position.y + W.root.position.y, e.b.position.z); if (Math.hypot(p[0] - x, p[1] - y) < r) { e.got = .001; hit = 1; earn(e.v, p[0], p[1]); ask("note", e.v); FX.coin(); } } if (!frozen()) for (const s of spots) if (!s.got) { const p = W.screen(s.x, .3, s.z); if (Math.hypot(p[0] - x, p[1] - y) < r) { hit = 1; dig(s, p); } } return hit; }

/* ---------- 반짝이는 자리: 6시간마다 셋 ---------- */
let spots = [];
function layspots() { spots = []; if (guest) return; const w = winKey(now()); if (st.spot.w !== w) st.spot = { w, got: [] }; const L = W.freeCells(false); if (!L.length) return; let h = 0; for (const c of w + me.id) h = h * 31 + c.charCodeAt(0) >>> 0; for (let i = 0; i < 3; i++) if (!st.spot.got.includes(i)) { const c = L[(h + i * 977) % L.length]; spots.push({ i, x: D.pos(c[0]), z: D.pos(c[1]) }); } }
function dig(s, p) { s.got = 1; st.spot.got.push(s.i); const r = Math.random(), v = r < .04 ? 300 : r < .2 ? 80 : 20 + Math.floor(Math.random() * 20); W.sparkle(s.x, .4, s.z, v > 60 ? 30 : 14); W.puff(s.x, s.z, 8); earn(v, p[0], p[1]); v > 60 ? FX.win() : FX.pet(); toast(v >= 300 ? `땅속에서 음표 ${v}개가 나왔습니다.` : `반짝이는 자리에서 음표 ${v}개를 찾았습니다.`); }

/* ---------- 부탁 ---------- */
function fill() { while (st.req.length < 3) { const r = D.makeReq(st, { own, gradeOf: G, name: nm, vibe: D.vibe(st, G), day: winKey(now()) }); if (!r) break; st.req.push(r); } }
export function ask(k, n, most) { if (!st) return; for (const r of st.req) if (r.k === k) { const was = r.c || 0; r.c = most ? Math.max(was, n) : was + n; if (was < r.n && r.c >= r.n) ready(r); } reqDraw(); }
const ready = r => { if (r.told) return; r.told = 1; FX.pet(); toast(`부탁 완료: ${r.t}`); };
function checkReq() { for (const r of st.req) if (!["pet", "note", "kill", "song"].includes(r.k) && D.reqDone(st, r, value)) ready(r); reqDraw(); }
// 섬에 있는 몬스터가 줄면 쓰다듬을 수도 줄인다
function petFit() { for (const r of st.req) if (r.k === "pet") { const m = Math.max(1, Math.min(r.n, st.live.length)); if (m < r.n) { r.n = m; r.t = `몬스터 ${m}마리 쓰다듬기`; if (r.c >= m) ready(r); } } }
function reqDraw() { const e = $("ireq"); if (!e || guest || !st) return; petFit(); html("ireq", st.req.map((r, i) => { const ok = D.reqDone(st, r, value), c = { land: () => st.land.filter(x => x[0] === r.a).length, vibe: () => value }[r.k]?.() ?? r.c; return `<button data-req="${i}" class="${ok ? "ok" : ""}"><img src="${pic(ITEMS[r.who] ? r.who : "m_hamster")}" alt=""><span>${ok ? "보상 받기" : r.t}${r.n && !ok ? ` <b>${num(Math.min(c || 0, r.n))}/${num(r.n)}</b>` : ""}</span><em>${r.r}</em></button>`; }).join("")); }
function claim(i, b) { const r = st.req[i]; if (!r || !D.reqDone(st, r, value)) { if (r && r.k === "kill") { go("play"); } return; } if (frozen()) return frozenSay(); const p = b.getBoundingClientRect(), c = $("cv").getBoundingClientRect(); st.req.splice(i, 1); st.done++; { const w = st.rw ||= {}, k = r.k === "vibe" ? "vibe" : r.k + (r.a || ""); if (["put", "land", "vibe"].includes(r.k)) w[k] = Math.max(w[k] || 0, r.n || 1); } love(r.who, 15); fill(); earn(r.r, p.left - c.left + 60, p.top - c.top); FX.win(); for (let n = 0; n < 5; n++) setTimeout(() => { const o = W.mons.find(m => m.k === r.who); if (o) { W.emote(o, "heart"); o.sq = 1; } }, n * 130); checkReq(); }

/* ---------- 친해지기 ---------- */
export function love(k, n) { if (!k || !"mwz".includes(k[0])) return; const f = st.fr[k] ||= { x: 0 }, a = D.hearts(f.x); f.x += n; const b = D.hearts(f.x); if (b > a) { const bonus = b * 20; earn(bonus); FX.up(); say(`${nm(k)} 친밀도 ${b}`, b % 3 === 0 ? `앞으로 음표를 더 많이 떨어뜨립니다. 지금 음표 ${bonus}개를 받았습니다.` : `음표 ${bonus}개를 받았습니다.`, k); } save(); }
function pet(o) {
  FX.pet(); o.sq = 1; o.st = "idle"; o.wait = 2.5; W.emote(o, "heart"); if (o.id === "me") return; const f = st.fr[o.k] ||= { x: 0 }, d = winKey(now()); if (f.d !== d) { f.d = d; f.p = 0; } for (const r of st.req) if (r.k === "pet" && !(r.got ||= []).includes(o.k)) { r.got.push(o.k); r.c = Math.max(r.c || 0, r.got.length); if (r.c >= r.n) ready(r); }   // 부탁을 받은 뒤 서로 다른 몬스터를 센다
  reqDraw(); if (f.p < 3) { f.p++; love(o.k, 3); } else save(); card(o);
}
function card(o) { const f = st.fr[o.k] || { x: 0 }, l = D.hearts(f.x), a = l > 1 ? D.heartNeed(l - 1) : 0, b = D.heartNeed(l), m = D.mood(st, o.k), L = D.likes(o.k).map(t => D.TAG[t]); html("icard", `<img src="${pic(o.k)}" alt=""><div><b class="t">${nm(o.k)}</b><span>친밀도 ${l}${l < 10 ? "" : " 최고"}</span><div class="bar"><i style="width:${l < 10 ? (f.x - a) / (b - a) * 100 : 100}%"></i></div><small>${L.join(", ")}을 좋아합니다. 기분 ${m}${m < 80 ? ". 좋아하는 것을 더 놓으십시오." : ", 최고입니다."}</small></div>`); $("icard").hidden = false; clearTimeout(card.t); card.t = setTimeout(() => $("icard").hidden = true, 4200); }
function goals(o) { const s = guest ? guest.st : st; if (o.id === "me") return null; const L = D.likes(o.k), c = []; for (const p of s.put) if (D.tagsOf(p[0]).some(t => L.includes(t))) c.push(p); for (const e of sc) c.push(e); if (!c.length) return null; const p = c[Math.floor(Math.random() * c.length)]; if (p.id) return [p.x + (Math.random() - .5) * 2, p.z + 1.2]; const [x, z] = D.center(p[0], p[1], p[2]); return [x + (Math.random() - .5) * 1.6, z + D.size(p[0]) * .5 + .6]; }

/* ---------- 섬이 바뀔 때마다 ---------- */
let sc = [];
function changed(fx = -1, x, y) {
  const old = value; value = D.vibe(st, G); sc = D.sceneAt(st); const fresh = sc.filter(s => !st.scenes.includes(s.id));
  for (const s of fresh) { st.scenes.push(s.id); const d = D.SCENES.find(e => e.id === s.id); value = D.vibe(st, G); W.sparkle(s.x, 1, s.z, 36); W.burst(); FX.up(); say(d.n, `새 명당을 찾았습니다. 음표 100개와 꾸미기 점수 12점을 받았습니다. (${st.scenes.length}/${D.SCENES.length})`); earn(100); }
  const l = D.levelOf(value); if (l > st.lv) { while (st.lv < l) { st.lv++; levelUp(st.lv); } }
  if (x !== undefined && value !== old) pop((value > old ? "+" : "") + (value - old), x, y, value > old ? "vibe" : "minus"); checkReq(); hud(); save();
}
function levelUp(l) { const n = l * 60, land = Object.entries(D.LAND).filter(([, v]) => v.lv === l).map(([, v]) => v.n); setTimeout(() => { FX.up(); W.burst(); earn(n); sheet(`<h2 class="t big">섬 레벨 ${l}</h2><p>음표 ${n}개를 받았습니다.</p>${land.length ? `<p class="new">새 땅: ${land.join(", ")}</p>` : ""}<button class="btn t" data-x>확인</button>`); }, 900); }
let sayT; function say(a, b, k) { const e = $("isay"); if (!e || !on) return toast(`${a}. ${b}`); e.innerHTML = `${k ? `<img src="${pic(k)}" alt="">` : ""}<b class="t">${a}</b><span>${b}</span>`; e.classList.remove("on"); void e.offsetWidth; e.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove("on"), 3600); }

/* ---------- 위쪽 표시 ---------- */
const songs = () => all.reduce((n, x) => n + x.up + x.main + x.down, 0) + pend; let pend = 0, base = -1;   // pend: 방금 끝낸 곡이 서버 집계에 들어오기 전까지 더해 둔다
export const altF = n => { let i = 0; while (i < ALT.length - 2 && n >= ALT[i + 1][0]) i++; return Math.min(ALT.length - 1, i + (n - ALT[i][0]) / (ALT[i + 1][0] - ALT[i][0])); };
function climb(from, to) { W.setAlt(altF(from)); W.climb(altF(to) + Math.min(.12, (to - from) * .03), 4.5); FX.up(); setTimeout(() => FX.rise(3), 900); setTimeout(() => W && (W.climb(altF(to), .8)), 4700); }
const live = () => st_() === "play" ? Math.min(.99, lastSong() / SONG) : 0;
export const ALT = [[0, "땅"], [20, "구름바다"], [80, "제트기류"], [200, "성층권"], [400, "오로라층"], [700, "별이 보이는 하늘"], [1000, "우주"], [1500, "달 궤도"], [2200, "화성 가는 길"]];
export const altOf = n => ({ km: n / 10, i: ALT.reduce((a, x, i) => n >= x[0] ? i : a, 0) });
export function hud() {
  if (!me || !st) return; const l = guest ? guest.st.lv : st.lv, a = D.LEVEL[l - 1], b = D.LEVEL[l] ?? value; html("ilv", `<b class="t">${l}</b><div><span>${guest ? guest.name + "의 섬" : "꾸미기 " + num(value)}</span><div class="bar"><i style="width:${b > a ? Math.min(100, (value - a) / (b - a) * 100) : 100}%"></i></div></div>`);
  $("inote").textContent = num(st.notes); alti(); box().classList.toggle("edit", edit); box().classList.toggle("guest", !!guest);
  const g = D.GROW[st.s]; $("bgrow").classList.toggle("dot", !!g && st.notes >= g); $("bgrow").querySelector("em").textContent = !g ? "" : st.notes >= g ? "가능" : `${Math.floor(st.notes / g * 100)}%`; $("bbook").querySelector("em").textContent = `${st.scenes.length}/${D.SCENES.length}`; reqDraw(); mini();
}
export function alti() { const n = songs(), h = altOf(n); if (W && !(W.rise > 0)) W.setAlt(altF(n + live())); html("ialt", `<b class="num">${fmt(Math.round((n + live()) * 100))}m</b><span>${ALT[h.i][1]}</span>`); }
export function mini() { if (on) alti(); const e = $("imini"); if (!e || !on) return; const p = st_() === "play"; e.classList.toggle("on", p); $("iplay").textContent = window.isWaking() ? "켜는 중" : p ? "멈추기" : lastSong() > 3 ? "이어 듣기" : "노래 켜기"; let i = -1; const t = lastSong(); while (i + 1 < words.length && words[i + 1][0] <= t + .15) i++; $("ilyr").textContent = p ? (i < 0 ? "전주" : words[i][1] || "간주") : `파트: ${PARTS[cur.part]}`; $("ibarp").style.width = t / (a.duration || SONG) * 100 + "%"; }
const st_ = () => window.playState(), lastSong = () => window.songPos();

/* ---------- 꾸미기 ---------- */
const TABS = { deco: "정원", house: "집", mon: "몬스터", land: "땅", bg: "하늘" };
const placed = k => st.put.filter(p => p[0] === k).length, have = k => Math.max(1, +own[k] || 1) + (st.extra[k] || 0), price = k => D.copyCost(G(k), 1 + (st.extra[k] || 0));
function trayDraw() {
  if (!edit) return; html("itabs", Object.entries(TABS).map(([k, v]) => `<button data-t="${k}" class="${tab === k ? "on" : ""}">${v}</button>`).join(""));
  if (tab === "land") return html("itray", Object.entries(D.LAND).map(([k, v]) => `<button data-land="${k}" class="land l-${k} ${brush && brush.l === k ? "on" : ""} ${v.lv > st.lv ? "lock" : ""}"><i></i><span>${v.n}</span><em>${v.lv > st.lv ? `레벨 ${v.lv}` : v.cost ? v.cost + "음표" : "되돌리기"}</em></button>`).join(""));
  if (tab === "mon") { const r = D.room(st, G), L = Object.keys(own).filter(k => "mwz".includes(k[0]) && ITEMS[k]).sort((x, y) => st.live.includes(y) - st.live.includes(x) || G(y) - G(x)); return html("itray", `<p class="hint">섬에 사는 몬스터 ${st.live.length}/${r}. 집을 놓으면 더 데려올 수 있습니다.</p>` + L.map(k => `<button data-live="${k}" class="${st.live.includes(k) ? "on" : ""}" style="--c:${GC(G(k))}"><img src="${pic(k)}" alt=""><span>${nm(k)}</span></button>`).join("")); }
  if (tab === "bg") return html("itray", Object.keys(ITEMS).filter(k => k[0] === "b" && !SOON.includes(k) && (G(k) < 0 || own[k])).map(k => `<button data-bg="${k}" class="${me.isle.bg === k ? "on" : ""}"><img src="${pic(k)}" alt=""><span>${k === "b_base" ? "시간 따라" : nm(k)}</span></button>`).join("") + `<p class="hint">다른 하늘은 뽑기에서 나옵니다.</p>`);
  const L = Object.keys(own).filter(k => ITEMS[k] && ITEMS[k][0] === tab).sort((x, y) => (placed(x) >= have(x)) - (placed(y) >= have(y)) || G(y) - G(x));
  html("itray", L.map(k => { const left = have(k) - placed(k); return `<button data-item="${k}" class="${brush && brush.k === k ? "on" : ""}" style="--c:${GC(G(k))}"><img src="${pic(k)}" alt="" draggable="false"><span>${nm(k)}</span><em>${left > 0 ? `${left}개` : `+${price(k)}음표`}</em></button>`; }).join("") + `<p class="hint">새 장식은 뽑기나 도감에서 얻습니다.</p>`);
}
const snap = () => { undo.push(JSON.stringify([st.put, st.land, st.notes, st.extra])); if (undo.length > 40) undo.shift(); $("iundo").disabled = false; };
function back() { const u = undo.pop(); if (!u) return; [st.put, st.land, st.notes, st.extra] = JSON.parse(u); choose(-1); W.setLand(st); W.setItems(st.put); $("iundo").disabled = !undo.length; FX.tap(); changed(); trayDraw(); }
function afford(k) { if (have(k) > placed(k)) return 0; return price(k); }
let g = null;   // 끌고 있는 것 { k, n, i, j, flip, ok }
function aim(x, y) {
  const b = $("cv").getBoundingClientRect(), [wx, wz] = W.ground2(x, y - 34), o = D.size(g.k) === 2 ? 1 : .5; g.i = D.cellOf(wx - o + .5); g.j = D.cellOf(wz - o + .5); g.over = y < $("ied").getBoundingClientRect().top; const land = D.landMap(st), occ = D.occupied(st, g.n); g.ok = g.over && D.canPut(st, g.k, g.i, g.j, g.n, land, occ);
  const id = g.i + "," + g.j + g.ok; if (id === g.id) return; g.id = id; W.ghost(g.over ? g.k : null, g.i, g.j, g.flip, g.ok); labels(land); if (g.ok) pluck(scale(3), .03, .05); }
function labels(land) {   // 놓기 전에 이웃과 어울리는 점수를 보여 준다
  const e = $("ilab"); if (!g || !g.ok) { e.innerHTML = ""; return; } const w = D.worth(st, [g.k, g.i, g.j], g.n, G, land), [x, z] = D.center(g.k, g.i, g.j), p = W.screen(x, 1.9 * D.size(g.k), z), tag = (t, x, y, c) => `<i class="${c}" style="left:${x}px;top:${y}px">${t}</i>`;
  e.innerHTML = `<svg>${w.pairs.map(([n, v]) => { const s = st.put[n], c = D.center(s[0], s[1], s[2]), u = W.screen(c[0], .2, c[1]), o = W.screen(x, .2, z); return `<line x1="${o[0]}" y1="${o[1]}" x2="${u[0]}" y2="${u[1]}" class="${v > 0 ? "" : "bad"}"/>`; }).join("")}</svg>` + w.pairs.map(([n, v]) => { const s = st.put[n], c = D.center(s[0], s[1], s[2]), u = W.screen(c[0], 1, c[1]); return tag((v > 0 ? "+" : "") + v, u[0], u[1], v > 0 ? "s" : "s bad"); }).join("") + tag(`${w.sum > 0 ? "+" : ""}${w.sum}`, p[0], p[1], "sum" + (w.sum >= 18 ? " hot" : "")) + (w.soil.length ? tag(w.soil.map(([t, v]) => `${D.LAND[t].n} +${v}`).join(" "), p[0], p[1] + 30, "soil") : "");
}
function dropIt() {
  const h = g; g = null; W.ghost(null); $("ilab").innerHTML = ""; W.hideItem(-1); if (!h) return; if (!h.ok) { if (h.over && h.n < 0) FX.bad(); if (h.n >= 0 && !h.over) return remove(h.n); return; }
  if (h.n >= 0) { snap(); st.put[h.n] = [h.k, h.i, h.j, h.flip]; W.setItems(st.put, h.n); FX.put(D.size(h.k) === 2); choose(h.n); }
  else { const c = afford(h.k); if (c > st.notes) { FX.bad(); return toast(`음표가 ${c - st.notes}개 모자랍니다. 노래를 켜거나 출격해서 모으십시오.`); } snap(); if (c) { st.extra[h.k] = (st.extra[h.k] || 0) + 1; st.notes -= c; } st.put.push([h.k, h.i, h.j, h.flip]); W.setItems(st.put, st.put.length - 1); FX.put(D.size(h.k) === 2); if (navigator.vibrate) navigator.vibrate(18); choose(st.put.length - 1); if (st.tut === 2) tut(3); }
  const [x, z] = D.center(h.k, h.i, h.j), p = W.screen(x, 1.6, z); changed(0, p[0], p[1]); trayDraw();
}
function remove(n) { snap(); const p = st.put[n]; st.put.splice(n, 1); W.setItems(st.put); choose(-1); FX.tap(); changed(); trayDraw(); toast(`${josa(nm(p[0]), "을", "를")} 가방에 넣었습니다.`); }
function choose(n) { sel = n; const e = $("isel"); if (!e) return; if (n < 0 || !st.put[n]) { e.hidden = true; return; } e.hidden = false; tailSel(); }
function tailSel() { const e = $("isel"); if (e.hidden || sel < 0) return; const p = st.put[sel]; if (!p) return; const [x, z] = D.center(p[0], p[1], p[2]), s = W.screen(x, 0, z + D.size(p[0]) * .5 + .3); e.style.left = Math.max(70, Math.min($("cv").clientWidth - 70, s[0])) + "px"; e.style.top = s[1] + "px"; }
function paintLand(x, y) { const [wx, wz] = W.ground2(x, y), i = D.cellOf(wx), j = D.cellOf(wz), k = brush.l; if (!D.inLand(i, j, st.s)) return; const L = D.landMap(st); if (L.get(i, j) === k) return; if (k === "w") { const n = D.occupied(st).get(i + "," + j); if (n !== undefined && !D.canWet(st.put[n][0])) return; } const c = D.LAND[k].cost; if (c > st.notes) { if (!paintLand.t || Date.now() - paintLand.t > 2500) { paintLand.t = Date.now(); FX.bad(); toast("음표가 모자랍니다."); } return; } if (!brush.live) { snap(); brush.live = 1; } st.notes -= c; st.land = st.land.filter(e => e[1] !== i || e[2] !== j); if (k !== "g") st.land.push([k, i, j]); W.setLand(st); W.puff(D.pos(i), D.pos(j), 4); pluck(scale(2 + (i + j) % 6), .08, .12); $("inote").textContent = num(st.notes); }

/* ---------- 손가락 ---------- */
const P = new Map(); let mode = "", s0, held = null, pin = 0;
function down(e) {
  wake(); const c = $("cv"); c.setPointerCapture?.(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; s0 = { x: e.clientX, y: e.clientY, px: W.pan.x, py: W.pan.y, t: Date.now(), mv: 0 };
  if (P.size === 2) { mode = "pinch"; const [a, d] = [...P.values()]; pin = Math.hypot(a[0] - d[0], a[1] - d[1]) / W.zoom; if (held) let_(); if (g) { g = null; W.ghost(null); W.hideItem(-1); $("ilab").innerHTML = ""; } return; }
  if (guest) { mode = "pan"; return; } if (!edit) { if (sweep(x, y, 52)) { mode = "sweep"; return; } const o = W.pick(e.clientX, e.clientY, "mon"); if (o) { mode = "mon"; held = o; return; } mode = "pan"; return; }
  if (tab === "land" && brush) { mode = "land"; return paintLand(e.clientX, e.clientY); } const o = W.pick(e.clientX, e.clientY, "item"); if (o && tab !== "land") { mode = "item"; s0.o = o; return; } mode = "pan";
}
function move(e) {
  if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); const b = $("cv").getBoundingClientRect(), dx = e.clientX - s0.x, dy = e.clientY - s0.y; s0.mv = Math.max(s0.mv, Math.hypot(dx, dy));
  if (mode === "pinch" && P.size === 2) { const [a, d] = [...P.values()]; W.zoom = Math.hypot(a[0] - d[0], a[1] - d[1]) / pin; return; }
  if (mode === "sweep") return sweep(e.clientX - b.left, e.clientY - b.top, 46); if (mode === "land") return paintLand(e.clientX, e.clientY);
  if (mode === "mon" && s0.mv > 12 && !edit) { if (!held.held) { held.held = 1; FX.tap(); } const [x, z] = W.ground2(e.clientX, e.clientY + 30); held.x = x; held.z = z; return; }
  if (mode === "item" && s0.mv > 8) { if (!g) { const p = st.put[s0.o.n]; if (!p) return; choose(-1); g = { k: p[0], n: s0.o.n, flip: p[3], i: p[1], j: p[2] }; W.hideItem(g.n); } return aim(e.clientX, e.clientY); }
  if (mode === "pan" && !edit && !guest && W.zoom < 1.12) return sweep(e.clientX - b.left, e.clientY - b.top, 44);   // 멀리서 볼 때 밀면 음표를 쓸어 담는다
  if (mode === "pan" && s0.mv > 6) { const k = W.d * 2 * Math.tan(W.cam.fov * Math.PI / 360) / b.height; W.pan.x = s0.px - dx * k; W.pan.y = s0.py - dy * k * 1.35; W.yawT = Math.max(-.3, Math.min(.3, W.pan.x * .05)); if (!edit && !guest && s0.mv < 60) sweep(e.clientX - b.left, e.clientY - b.top, 30); }
}
function let_() { const o = held; held = null; if (!o || !o.held) return; o.held = 0; o.dy = .75; o.dropV = 0; const c = W.freeCells(o.swim); let m = 99, q2 = null; for (const [i, j] of c) { const d = Math.hypot(D.pos(i) - o.x, D.pos(j) - o.z); if (d < m) { m = d; q2 = [i, j]; } } if (q2 && m > .7) { o.x = D.pos(q2[0]); o.z = D.pos(q2[1]); } o.st = "idle"; o.wait = 2; noiseDrop(); }
const noiseDrop = () => FX.put(false);
function up(e) {
  P.delete(e.pointerId); const m = mode; if (P.size) return; mode = ""; const tap = s0 && s0.mv < 9 && Date.now() - s0.t < 500;
  if (m === "land") { brush.live = 0; changed(); trayDraw(); return; } if (m === "mon") { const o = held, near = Math.hypot(e.clientX - s0.x, e.clientY - s0.y) < 45; if (o.held) let_(); held = null; if (near && !edit) { pet(o); if (st.tut === 1) tut(2); } return; }   // 문지르거나 길게 눌러도 쓰다듬은 것으로 본다
  if (m === "item") { if (g) return dropIt(); if (tap) { choose(sel === s0.o.n ? -1 : s0.o.n); s0.o.anim = { t: .18, d: .5 }; FX.tap(); } return; }
  if (m === "pan" && tap) { if (edit) { if (brush && brush.k) { g = { k: brush.k, n: -1, flip: 0 }; aim(e.clientX, e.clientY + 34); return dropIt(); } return choose(-1); } if (!guest) { const o = W.pick(e.clientX, e.clientY, "item"); if (o) { o.anim = { t: .18, d: .5 }; FX.tap(); const [x, z] = [o.x, o.z]; if (D.tagsOf(o.k).includes("mus")) { W.emote(o, "note2"); pluck(scale(Math.floor(Math.random() * 8) + 3), .15, .6); } } } }
}
function trayDown(e) {   // 가방에서 끌어 놓기. 살짝 누르면 붓처럼 여러 번 놓는다
  const b = e.target.closest("[data-item]"); if (!b) return; wake(); const k = b.dataset.item, x0 = e.clientX, y0 = e.clientY; let on2 = 0; const mv = v => { const dx = v.clientX - x0, dy = v.clientY - y0; if (!on2) { if (dy < -14 && Math.abs(dy) > Math.abs(dx) * .8) { on2 = 1; choose(-1); g = { k, n: -1, flip: 0 }; $("itray").style.overflowX = "hidden"; } else return; } v.preventDefault(); aim(v.clientX, v.clientY); }, done = v => { removeEventListener("pointermove", mv); removeEventListener("pointerup", done); removeEventListener("pointercancel", done); $("itray").style.overflowX = ""; if (on2) dropIt(); }; addEventListener("pointermove", mv, { passive: false }); addEventListener("pointerup", done); addEventListener("pointercancel", done);
}

/* ---------- 첫걸음 ---------- */
const TUT = [["먼저 노래를 켜십시오", "노래가 나오면 몬스터가 음표를 떨어뜨립니다. 눌러서 주우십시오."], ["몬스터를 누르면 친해집니다", "누른 채 끌면 들어서 옮깁니다."], ["꾸미기에서 장식을 놓으십시오", "어울리는 것끼리 붙이면 점수가 오릅니다."], ["왼쪽 부탁을 끝내면 음표를 받습니다", "섬 레벨이 오르면 새 땅을 깔 수 있습니다."]];
function tut(n) { if (guest) return; st.tut = n; const e = $("itut"), t = TUT[n]; e.hidden = !t || edit; if (t) html("itut", `<b class="t">${t[0]}</b><span>${t[1]}</span>`); if (n === 3) setTimeout(() => { if (st.tut === 3) tut(4); }, 9000); save(); }

/* ---------- 앙코르 상자: 방금 받은 보너스만 걸고 키운다 ---------- */
export const RISE = [40, 80, 160, 320, 640, 1500], ODD = [75, 65, 55, 45, 35];
export function encore(from = 0) {
  if (!st.enc) return; if (frozen()) return frozenSay(); st.enc--; save(); let n = from, busy = 0, quick = 0; const col = ["#cfd6ea", "#7fd8ff", "#8dff9c", "#c98bff", "#ffd23a", "#ff6fae"]; FX.pet();
  const draw = c => { $("sheet").innerHTML = `<div class="enc ${c || ""}" style="--c:${col[n]}"><h2 class="t">앙코르 상자</h2><div class="ebox"><i></i><b class="t num">${num(RISE[n])}</b><span>음표</span></div><ol>${RISE.map((v, i) => `<li class="${i < n ? "past" : i === n ? "on" : ""}">${num(v)}</li>`).join("")}</ol>${n < 5 ? `<button class="btn t hot" data-e="go">한 번 더 (${ODD[n]}%)<small>성공하면 ${num(RISE[n + 1])}, 실패하면 20</small></button>` : ""}<button class="btn t blue" data-e="take">${num(RISE[n])}개 받고 끝내기</button><p class="small">노래 한 곡을 끝까지 들으면 나오는 상자입니다. 터져도 모아 둔 음표는 그대로입니다.</p></div>`; $("sheet").hidden = false; };
  draw(); window.onSheet = async b => {
    if (busy) quick = 1; if (!b || busy) return true; if (b.dataset.e === "take") { window.onSheet = null; $("sheet").hidden = true; earn(RISE[n]); FX.win(); if (n >= 3) W && W.burst(); toast(`음표 ${num(RISE[n])}개를 받았습니다.`); return true; }
    if (b.dataset.e === "go") { busy = 1; quick = 0; b.textContent = "건너뛰기"; const e = $("sheet").querySelector(".enc"); e.classList.add("roll"); for (let i = 0; i < 7 && !quick; i++) { pluck(scale(n * 2 + i), .1, .1); await new Promise(r => setTimeout(r, 90 + i * i * 7)); } const ok = Math.random() * 100 < ODD[n]; busy = 0; if (ok) { n++; FX.rise(n); if (navigator.vibrate) navigator.vibrate(30 + n * 15); draw("good"); } else { FX.fall(); window.onSheet = null; earn(20); $("sheet").innerHTML = `<div class="enc bad"><h2 class="t">펑</h2><p>상자가 터져서 음표 20개만 받았습니다.</p><button class="btn t" data-x>확인</button></div>`; } } return true;
  };
}
export function songDone(part) { if (!st) return; const n0 = songs(); pend++; base = n0 - pend + 1; st.seen = n0 + 1; if (on && !guest && !edit) { climb(n0, n0 + 1); say("100미터 상승", "한 곡을 끝까지 들었습니다."); } ask("song", 1); st.enc = Math.min(10, (st.enc || 0) + 1); for (const k of st.live) love(k, 4); save(true); hud(); encBtn(); }
export const encBtn = () => { for (const e of document.querySelectorAll(".encb")) { e.hidden = !st || !st.enc; e.querySelector("em").textContent = st && st.enc > 1 ? st.enc : ""; } };

/* ---------- 창 ---------- */
function book() { sheet(`<h2 class="t">명당 책</h2><p class="small">정해진 것끼리 붙여 놓으면 음표 100개를 받습니다. 찾은 곳 ${st.scenes.length}/${D.SCENES.length}</p><ul class="scenes">${D.SCENES.map(s => { const f = st.scenes.includes(s.id), known = s.need.map(k => own[k]); return `<li class="${f ? "f" : ""}"><div>${s.need.map(k => `<img class="${own[k] ? "" : "no"}" src="${pic(k)}" alt="">`).slice(0, f ? 9 : 1).join("")}${f ? "" : "<b>?</b>"}</div><span><b>${f ? s.n : "아직 모르는 명당"}</b><small>${s.h}</small></span></li>`; }).join("")}</ul><button class="btn t" data-x>닫기</button>`); }
function grow() {
  const c = D.GROW[st.s]; if (!c) return sheet(`<h2 class="t">섬이 가장 넓습니다</h2><p>더 넓힐 수 없습니다.</p><button class="btn t" data-x>닫기</button>`);
  const lack = Math.max(0, c - st.notes), side = s => Array.from({ length: D.N }, (_, i) => Array.from({ length: D.N }, (_, j) => D.inLand(i, j, s)).filter(Boolean).length).reduce((a, b) => a + b, 0);
  sheet(`<h2 class="t">섬 넓히기 ${st.s + 1}/${D.GROW.length}</h2><p>놓을 수 있는 칸이 ${side(st.s)}칸에서 ${side(st.s + 1)}칸으로 늘어납니다.</p><div class="need"><div class="bar"><i style="width:${Math.min(100, st.notes / c * 100)}%"></i></div><b class="t num">${num(st.notes)} / ${num(c)}</b></div>${lack ? `<p class="new">음표 ${num(lack)}개를 더 모으면 넓힐 수 있습니다.</p><button class="btn t" data-g="play">노래 듣고 출격하기</button>` : `<button class="btn t" data-g="grow">음표 ${num(c)}개로 넓히기</button>`}<button class="quiet" data-x>닫기</button>`);
  window.onSheet = b => { if (!b || !b.dataset.g) return; window.onSheet = null; $("sheet").hidden = true; if (b.dataset.g === "play") { go("play"); return true; } st.notes -= c; st.s++; W.zoom = 1; W.pan.set(0, 0); W.setLand(st, false); W.shake = .25; FX.up(); setTimeout(() => W.burst(), 700); undo = []; changed(); layspots(); say("섬이 넓어졌습니다", D.GROW[st.s] ? `다음은 음표 ${num(D.GROW[st.s])}개입니다.` : "끝까지 넓혔습니다."); return true; };
}
function altBox() { const n = songs(), h = altOf(n), nx = ALT[h.i + 1]; sheet(`<h2 class="t">우리 반 섬 높이</h2><p>우리 반이 끝까지 들은 노래 ${num(n)}곡. 한 곡에 100미터씩 올라갑니다.</p><ol class="alt">${[...ALT].reverse().map((x, i) => { const j = ALT.length - 1 - i; return `<li class="${j === h.i ? "on" : j < h.i ? "past" : ""}"><b>${(x[0] / 10).toFixed(0)}km</b><span>${x[1]}</span>${j === h.i + 1 ? `<em>${num(x[0] - n)}곡 남음</em>` : ""}</li>`; }).join("")}</ol><button class="btn t" data-x>닫기</button>`); }
function gift() { const i = altOf(songs()).i, was = st.alt ?? 0; if (i > was) { st.alt = i; const v = (i - was) * 200; earn(v); FX.up(); sheet(`<h2 class="t big">${ALT[i][1]} 도착</h2><p>우리 반이 섬을 ${(ALT[i][0] / 10).toFixed(0)}km까지 올렸습니다. 음표 ${v}개를 받았습니다.</p><button class="btn t" data-x>확인</button>`); } }

/* ---------- 켜고 끄기 ---------- */
function setEdit(v) { edit = v; brush = null; undo = []; W.grid(v); W.up = v ? 2.1 : .15; choose(-1); $("ied").hidden = !v; $("iundo").disabled = true; $("icard").hidden = true; if (v) { tab = "deco"; trayDraw(); $("itut").hidden = true; } else { push(); tut(st.tut); } hud(); }
// 음표는 노래가 실제로 나아간 만큼만 떨어진다. 노래가 멈춘 채 박자만 되풀이되면 주지 않는다
let bank = 0, seenH = 0;
function paid() { const h = window.heardAll(); bank = Math.min(bank + h - seenH, BEAT * 3); seenH = h; if (frozen() || bank < BEAT * .7) return false; bank -= BEAT; return true; }
function mount() {
  if (W) return; W = new World($("cv"), pic); W.goals = goals; W.onBeat = n => { if (!on || guest || !W.playing || !paid()) return; // 친구가 적어도 심심하지 않게, 많아도 넘치지 않게: 박자마다 0.6~1.2개, 절정에는 두 배
    let c = Math.min(1.2, .5 + .08 * W.mons.length) * (W.fever > .5 ? 2 : 1); while (c > 0) { if (Math.random() < c) { const o = W.mons[Math.floor(Math.random() * W.mons.length)]; emit(o, o.id === "me" ? 1 : D.yieldOf(st, o.k)); o.sq = .5; } c--; } }; W.onEnjoy = o => { o.sq = .6; };
  const c = $("cv"); c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up); c.addEventListener("wheel", e => { W.zoom *= e.deltaY > 0 ? .9 : 1.1; e.preventDefault(); }, { passive: false }); $("itray").addEventListener("pointerdown", trayDown); addEventListener("resize", () => on && W.resize());
  box().addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset; wake();
    if (d.t) { tab = d.t; brush = null; choose(-1); FX.tap(); return trayDraw(); } if (d.land) { if (D.LAND[d.land].lv > st.lv) return toast(`섬 레벨 ${D.LAND[d.land].lv}에 열립니다.`); brush = { l: d.land }; FX.tap(); return trayDraw(); }
    if (d.item) { brush = brush && brush.k === d.item ? null : { k: d.item }; FX.tap(); if (brush) toast("섬을 누르면 그 자리에 놓습니다. 끌어다 놓아도 됩니다."); return trayDraw(); }
    if (d.live) { const i = st.live.indexOf(d.live); if (i >= 0) { if (st.live.length > 1) st.live.splice(i, 1); } else if (st.live.length >= D.room(st, G)) return toast("자리가 없습니다. 집을 더 놓으십시오."); else st.live.push(d.live); FX.pet(); mons(); save(); fill(); return trayDraw(); }
    if (d.bg) { b.disabled = true; const r = await call({ a: "isle", skin: me.isle.skin, bg: d.bg }); b.disabled = false; if (r.ok) theme(); return trayDraw(); }
    if (d.req) return claim(+d.req, b);
    switch (b.id) { case "bedit": setEdit(true); break; case "idone": setEdit(false); break; case "iundo": back(); break; case "bbook": book(); break; case "bgrow": grow(); break; case "ialt": altBox(); break; case "ihome": home(); break; case "bskin": bseg = "skin"; go("book"); break; case "iplay": if (st_() === "play") stop(); else { play(); if (st.tut === 0) tut(1); } break; case "bstage": go("play"); break; case "iflip": if (sel >= 0) { snap(); st.put[sel][3] ^= 1; W.setItems(st.put, sel); FX.tap(); save(); } break; case "idel": if (sel >= 0) remove(sel); break; case "ishy": box().classList.toggle("shy"); break; }
    if (b.classList.contains("encb")) encore();
  });
}
const mons = () => W.setMons([{ k: ITEMS[(guest || me).isle.skin] ? (guest || me).isle.skin : "s_a", id: "me" }, ...(guest ? guest.st : st).live.map(k => ({ k, id: k }))]);
const theme = () => { const d = new Date(now() + 9 * 3600e3); W.setTheme((guest || me).isle.bg || "b_base", window.HOUR ?? d.getUTCHours() + d.getUTCMinutes() / 60); };
export function show(who) {
  if (!st) boot(); mount(); guest = null; if (who) { const o = Object.fromEntries((who.isle.g?.put || D.START().put).map(p => [p[0], 1])); for (const k of who.isle.g?.live || []) o[k] = 1; guest = { name: who.name, isle: who.isle, st: D.clean(who.isle.g, { ...o, ...Object.fromEntries((who.isle.g?.live || ["m_hamster"]).map(k => [k, 1])) }) }; if (!guest.st.live.length) guest.st.live = ["m_hamster"]; }
  for (const e of [...notes]) end(e); const s = guest ? guest.st : st; on = true; edit = false; $("ied").hidden = true; W.pan.set(0, 0); W.zoom = 1; W.up = .15; W.sz = undefined; W.mons.forEach(o => W.drop(o)); W.mons = []; W.resize(); W.setLand(s); W.setItems(s.put); mons(); theme(); sc = D.sceneAt(s); if (!guest) { value = D.vibe(st, G); layspots(); tut(st.tut); encBtn(); setTimeout(() => { if (!on || guest) return; const n = songs(), was = st.seen ?? 0; st.seen = n; if (n > was) { climb(was, n); say(`${fmt((n - was) * 100)}미터 상승`, `그동안 우리 반이 ${n - was}곡을 들었습니다.`); save(); } setTimeout(() => on && !guest && $("sheet").hidden && gift(), n > was ? 5200 : 0); }, 1200); } hud(); if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
}
function home() { show(); }
export function hide() { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (edit) setEdit(false); push(); }
const FPS = []; let clock = 0, half = 0;
function loop(t) {
  if (!on) return; raf = requestAnimationFrame(loop); const dt = (t - lastT) / 1000; if (dt < .012) return; lastT = t; if (document.hidden) return;
  FPS.push(dt); if (FPS.length > 90) { const m = FPS.sort((x, y) => x - y)[45]; FPS.length = 0; if (m > .030 && slow < 3) { slow++; if (slow === 1) W.dpr = Math.min(W.dpr, 1.5); if (slow === 2) { W.sun.shadow.mapSize.set(768, 768); W.sun.shadow.map?.dispose(); W.sun.shadow.map = null; W.dpr = Math.min(W.dpr, 1.2); } if (slow === 3) { W.r.shadowMap.enabled = false; W.grass.count = Math.floor(W.grass.count / 2); W.dpr = 1; } W.r.setPixelRatio(W.dpr); W.resize(); } }
  const p = st_() === "play", s = p ? window.songNow() : 0, b = (s - OFF) / BEAT; W.fever += ((p && HOT.some(([x, y]) => s > x && s < y) ? 1 : 0) - W.fever) * Math.min(1, dt * 2); if (p && W.fever > .5 && !banner) { banner = 1; W.burst(); if (!edit && !guest) say("후렴입니다", "음표가 두 배로 자주 떨어집니다."); } if (W.fever < .1) banner = 0;
  W.tick(dt, p ? { n: Math.floor(b), p: b - Math.floor(b) } : null); if (!$("isel").hidden) tailSel(); if (edit && Math.random() < dt * 3) for (const o of spots) if (!o.got) W.bit("star", o.x, .4, o.z, .2, { vy: .5, d: .8, add: 1, c: "#ffe26a" }); if (!edit) for (const o of spots) if (!o.got && Math.random() < dt * 5) W.bit("star", o.x + (Math.random() - .5) * .5, .2 + Math.random() * .4, o.z + (Math.random() - .5) * .3, .26, { vy: .6, d: .9, add: 1, top: 1, c: "#ffe26a" });
  clock += dt; if (clock > .5) { clock = 0; mini(); if (p && !guest && st.tut === 0) tut(1); half++; if (half % 240 === 0) theme(); if (half % 180 === 0) push(); }
}
export const state = () => st;
