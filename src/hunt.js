// 불협화음 사냥: 노래가 나오는 동안 몬스터 셋과 함께 몰려오는 적을 막는다. 손가락 하나로 움직이고 공격은 박자에 맞춰 저절로 나간다
import { FX, wake, sfx, scale, elem, loadElem } from "./sfx.js";
import * as I from "./isle.js";
import * as D from "./data.js";
import * as E from "./fx.js";
import * as M from "./move.js";
import { skillOf, tierOf, AWAKE } from "./skill.js";
import * as L_ from "./elem.js";

/* ---------- 자료 ---------- */
export const WEAPON = {
  note: { n: "음표탄", h: "가까운 적을 따라가 맞힙니다", up: "음표가 늘고 더 아픕니다", top: "맞은 자리에서 터집니다", cd: 2, d: 9, c: "#ffd83d" },
  fan: { n: "나팔 불기", h: "앞쪽으로 여러 발을 넓게 쏩니다", up: "한 번에 쏘는 수가 늡니다", top: "사방으로 쏩니다", cd: 3, d: 6, c: "#ffb36b" },
  orbit: { n: "도는 원반", h: "주위를 도는 원반이 닿은 적을 벱니다", up: "원반이 늘고 더 아픕니다", top: "바깥에 원반이 한 겹 더 돕니다", cd: 0, d: 8, c: "#7bea63" },
  ring: { n: "큰북 울림", h: "둥글게 퍼져 적을 밀어냅니다", up: "더 멀리 퍼집니다", top: "연달아 세 번 울립니다", cd: 4, d: 11, c: "#c98bff" },
  bolt: { n: "번개", h: "적에서 적으로 옮겨 붙습니다", up: "더 많은 적에게 옮겨 붙습니다", top: "맞은 적이 잠깐 멈춥니다", cd: 3, d: 11, c: "#7fe3ff" },
  bomb: { n: "폭탄", h: "적이 모인 곳에 던집니다", up: "더 크게 터집니다", top: "한 번에 세 개를 던집니다", cd: 4, d: 19, c: "#ff7f2a" },
  beam: { n: "광선", h: "한 줄로 선 적을 모두 뚫습니다", up: "더 굵고 아픕니다", top: "네 방향으로 쏩니다", cd: 4, d: 15, c: "#3fe0c5" },
  rang: { n: "돌아오는 칼날", h: "날아갔다가 돌아오며 두 번 벱니다", up: "칼날이 늘고 더 아픕니다", top: "칼날이 두 배로 커집니다", cd: 3, d: 8, c: "#b9ff9e" }
};
const KIND = { hamster: "note", cat: "note", mouse: "note", koala: "note", chick: "note", hedge: "fan", duck: "fan", phoenix: "fan", parrot: "fan", frog: "fan", corgi: "orbit", dino: "orbit", panda: "orbit", raccoon: "orbit", elephant: "ring", whale: "ring", lizard: "ring", bear: "ring", sheep: "bolt", cheetah: "bolt", robot: "bolt", unicorn: "bolt", turtle: "bomb", chameleon: "bomb", dragon: "beam", fox: "beam", penguin: "beam", rabbit: "rang", seal: "rang", deer: "rang", mammoth: "bomb", wolf: "rang", croc: "fan", octo: "orbit", clam: "rang", bird: "fan", cookie: "bomb", puffer: "ring" };
export const weaponOf = k => KIND[k.slice(2)] || "note";
const PASS = {
  atk: ["공격력", "모든 공격이 15% 세집니다"], spd: ["공격 속도", "공격이 12% 자주 나갑니다"], mov: ["걸음", "10% 빨리 움직입니다"], hp: ["체력", "최대 체력이 25 늘고 40 회복합니다"], mag: ["자석", "음표를 40% 먼 곳에서 끌어옵니다"], cri: ["급소", "두 배로 아픈 공격이 8% 더 나옵니다"], big: ["크기", "공격 범위가 12% 넓어집니다"]
};
// 단계마다 유리한 무기 둘. 구하기 쉬운 것과 드문 것을 짝지어 여러 종류를 모을 이유를 만든다
const FAV = [["note", "rang"], ["fan", "bolt"], ["orbit", "bomb"], ["ring", "note"], ["rang", "beam"], ["fan", "bomb"], ["orbit", "bolt"], ["ring", "beam"]], FAVX = 1.5;
export const favOf = n => FAV[(n - 1) % FAV.length];
const suits = (k, n) => favOf(n).includes(weaponOf(k)), effOf = (k, n) => powOf(k) * (suits(k, n) ? FAVX : 1), dex = () => mine().length;   // 도감: 몬스터 한 종류마다 모든 공격 1%
// 입장권: 횟수로 인정된 노래 다섯 곡에 한 장, 출격 한 판에 한 장. 서버가 센 곡 수에서 쓴 곡 수(st.tk)를 뺀다. 처음에는 한 장을 준다
const PER = 5, left_ = () => { const r = all.find(x => x.id === me.id); return (r ? heard_(r) : 0) - S().tk; };
const heard_ = r => tot(r) + (r.ev || 0) * (PER / EVENT.ticket - 1);   // 이벤트 동안 들은 곡은 2.5곡으로 쳐서 두 곡에 한 장이 된다. 이미 받은 입장권과 모자란 몫은 그대로다
export const toGo = () => { tickets(); const n = left_(); return Math.ceil((n < 0 ? PER - n : PER - n % PER) / (burning(now()) ? PER / EVENT.ticket : 1)); };   // 다음 입장권까지 남은 곡
export const free = () => me.id === "master" || now() >= RULE.end;
const banned = () => (me.isle.ban || 0) > now() || I.frozen();
export function tickets() { if (banned()) return 0; if (free()) return 1; const s = S(), r = all.find(x => x.id === me.id), n = r ? heard_(r) : 0; if (s.tk === undefined) { if (!r) return 0; s.tk = n - PER; I.save(true); } return Math.max(0, Math.floor((n - s.tk) / PER)); }
export const spend = () => { if (!free()) { S().tk += PER; I.save(true); } };   // 대전도 같은 입장권을 쓴다
const earns = () => COUNTED.includes(cur.mode) && (!!GUEST || counted(now()));
export const TRAIN = { a: ["공격력", 6], h: ["체력", 8], s: ["걸음", 2], m: ["자석", 10] }, trainCost = l => Math.round(40 * 1.32 ** l / 5) * 5, TMAX = 20;
const FOE = {
  blob: { hp: 8, sp: 44, r: 15, d: 8, s: 44, x: 1 }, bat: { hp: 6, sp: 82, r: 13, d: 6, s: 46, x: 1, fly: 1 }, rock: { hp: 42, sp: 29, r: 25, d: 16, s: 72, x: 4 },
  spit: { hp: 17, sp: 38, r: 17, d: 8, s: 54, x: 2 }, dash: { hp: 24, sp: 36, r: 20, d: 14, s: 60, x: 3 }, nest: { hp: 65, sp: 20, r: 24, d: 10, s: 68, x: 6, fly: 1 }
};
export const BOSS = [["f_king", "불협왕"], ["f_wyrm", "잡음룡"], ["f_moth", "고요나방"]], GROUND = ["g_field", "g_stage", "g_space"];
const BOSS_AT = 150, ELITE = [38, 76, 114];

/* ---------- 상태 ---------- */
let cv, c, w = 0, h = 0, dp = 1, raf = 0, on = false, G = null, last = 0, img = new Map(), spr = new Map(), stick = null, keys = {}, stage = 1, slowQ = 0, FPS = [], wait = 0;
const R = Math.random, rnd = (a, b) => a + R() * (b - a), dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2, S = () => I.state(), num = n => Math.round(n).toLocaleString("ko-KR");
export const top = () => (S() && S().hs) || 0;   // 끝까지 깬 가장 높은 단계
const mine = () => Object.keys(I.own).filter(k => "mwz".includes(k[0]) && ITEMS[k]);
export function team() { const s = S(), v = (s.team || []).filter(k => I.own[k] && ITEMS[k]); for (const k of mine().sort((x, y) => ITEMS[y][2] - ITEMS[x][2])) if (v.length < 3 && !v.includes(k)) v.push(k); return s.team = v.slice(0, 3); }
export const powOf = k => [1, 1.2, 1.5, 1.9][Math.max(0, ITEMS[k][2])] * (1 + .03 * (D.hearts((S().fr[k] || {}).x || 0) - 1)) * (1 + .05 * Math.min(5, Math.max(0, (+I.own[k] || 1) - 1)));
const tr = k => ((S().tr || {})[k] || 0) * TRAIN[k][1] / 100;

/* ---------- 그림 ---------- */
function im(k) { let i = img.get(k); if (!i) { i = new Image(); i.src = pic(k); img.set(k, i); } return i; }
function sprite(k, px) {   // 크기에 맞춰 미리 줄여 두고, 맞았을 때 쓸 흰 그림도 만들어 둔다
  const id = k + px, o = spr.get(id); if (o) return o; const i = im(k); if (!i.naturalWidth) return null; const q = px / Math.max(i.naturalWidth, i.naturalHeight), a = document.createElement("canvas"); a.width = Math.ceil(i.naturalWidth * q * dp); a.height = Math.ceil(i.naturalHeight * q * dp); const g = a.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, a.width, a.height);
  const b = document.createElement("canvas"); b.width = a.width; b.height = a.height; const e = b.getContext("2d"); e.drawImage(a, 0, 0); e.globalCompositeOperation = "lighter"; e.drawImage(a, 0, 0); e.globalCompositeOperation = "source-atop"; e.fillStyle = "#ffe2b03a"; e.fillRect(0, 0, b.width, b.height); const r = { a, b, w: a.width / dp, h: a.height / dp }; spr.set(id, r); return r;
}
// 걸음: 저마다의 빠르기로 발을 옮기고, 돌아설 때는 몸을 접었다 편다
function stride(dt) {
  const g = G; for (const e of g.w) { const m = M.gait(e.k), mv = e.me ? g.moving : e.mv, f = e.me ? g.face : e.face || 1, o = e.ph || 0; e.ph = o + dt * (mv ? m.f : 2.6); e.fs = (e.fs ?? f) + (f - (e.fs ?? f)) * Math.min(1, dt * 16); e.ln = (e.ln || 0) + ((mv && !e.act ? m.lean : 0) - (e.ln || 0)) * Math.min(1, dt * 9); if (e.pop > .99) { const t = near(e.x, e.y, 330 ** 2); e.pa = t ? Math.atan2(t.y - e.y, t.x - e.x) : 0; }
    if (mv && !m.air && (m.dust || e.me) && slowQ < 2 && !E.CALM && Math.floor(o / Math.PI) !== Math.floor(e.ph / Math.PI)) g.fx.push({ puff: 1, x: e.x - (e.me ? g.dx * 8 : 0), y: e.y + 2, r: m.dust ? 17 : 12, a: .35, d: .42, s: R() * 6 }); if (e.land === 1) g.fx.push({ puff: 1, x: e.x - 12, y: e.y + 3, r: 24, a: 0, d: .4, s: 1 }, { puff: 1, x: e.x + 12, y: e.y + 3, r: 24, a: 0, d: .4, s: 2 }); }
}
function alive(k, x, y, px, { ph = 0, walk, face = 1, lean = 0, sq = 0, z = 0, alpha = 1, fl, big = 1 } = {}) {   // 휘어 둔 그림으로 그린다. 아직 없으면 원래 그림
  const s = sprite(k, px); if (!s) return; const q = M.frame(s, k, ph, walk), d = face < 0 ? -1 : 1, f = d * (M.LEFT.has(k.slice(2)) ? -1 : 1) * big * Math.max(.8, Math.abs(face)), b = q ? q.B / dp : 0; c.globalAlpha = alpha; c.setTransform(dp * f * (1 + sq), 0, -dp * lean * d, dp * (1 - sq) * big * (1 + (1 - Math.min(1, Math.abs(face))) * .1), dp * x, dp * (y - z)); const go = () => c.drawImage(q ? q.v : s.a, -s.w / 2 - b, -s.h * .92 - b, s.w + b * 2, s.h + b * 2); go(); if (fl) { c.globalCompositeOperation = "lighter"; c.globalAlpha = .75; go(); c.globalCompositeOperation = "source-over"; } c.setTransform(dp, 0, 0, dp, 0, 0); c.globalAlpha = 1;
}
let tile = null, tileK = "";
function ground(k) {   // 한 장을 뒤집어 이어 붙여 이음매를 없앤다
  if (tileK === k) return tile; const i = im(k); if (!i.naturalWidth) return tile; const s = 420, a = document.createElement("canvas"); a.width = a.height = s * 2; const g = a.getContext("2d"), m = Math.min(i.naturalWidth, i.naturalHeight); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.save(); g.translate(x ? s * 2 : 0, y ? s * 2 : 0); g.scale(x ? -1 : 1, y ? -1 : 1); g.drawImage(i, 0, 0, m, m, 0, 0, s, s); g.restore(); } tile = a; tileK = k; return a;
}

/* ---------- 한 판 ---------- */
export function begin(n = stage, sim) {
  if (!sim && I.frozen()) { I.frozenSay(); return ui(); }
  if (!sim && banned()) { toast("선생님이 출격을 정지했습니다. 노래는 그대로 들을 수 있습니다."); return ui(); }
  if (!sim && !free()) { if (tickets() < 1) { toast(`입장권이 없습니다. ${toGo()}곡을 더 들으면 1장을 받습니다.`); ui(); return; } S().tk += PER; I.save(true); }
  const T = team(); stage = n; const hp = Math.round(100 * (1 + tr("h")));
  G = { sim, n, dex: 1 + dex() / 100, t: 0, x: 0, y: 0, hp, max: hp, lv: 1, xp: 0, kill: 0, inv: 0, ult: 0, got: 0, foes: [], shots: [], bad: [], gems: [], fx: [], hits: [], stop: 0, cut: 0, tx: [], zone: [], spawn: 0, half: 0, elite: 0, boss: null, over: "", shake: 0, hurt: 0, face: 1, walk: 0, dx: 0, dy: 0, hot: 0, up: 0, pick: null, end: 0, trail: [], q: [], area: [], fast: 0, keen: 0, guard: 0, rev: 0,
    p: { atk: 0, spd: 0, mov: 0, hp: 0, mag: 0, cri: 0, big: 0 }, hard: 1.17 ** (n - 1) * (1 + .22 * Math.min(1, (n - 1) / 3)), dmg: n === 1 ? .75 : 1.09 ** (n - 1), w: [{ k: me.isle.skin, me: 1, t: "note", lv: 1, cd: 0, pow: 1, x: 0, y: 0 }, ...T.map((k, i) => ({ k, t: weaponOf(k), lv: 1, cd: i, pow: effOf(k, n), x: -30 + i * 30, y: 30, a: 0, sk: skillOf(k), g: Math.max(0, ITEMS[k][2]), sc: 12 + i * 5, scm: 24 }))] };
  for (const e of G.w) if (e.t === "orbit") e.hit = new Map(); if (!sim) { E.warm([...new Set(G.w.map(e => e.t))].flatMap(t => E.need(t, WEAPON[t].c)).concat(G.w.flatMap(e => e.sk ? ["ring", "flash", "swirl", "slash", "comet"].map(n => [n, e.sk.c]) : [])).concat([["swirl", "#b98cff"], ["ring", "#b98cff"], ["flash", "#b98cff"], ["ring", "#ffe14a"], ["ring", "#ff9a4d"], ["ring", "#7fe3ff"], ["puff0", "smoke"], ["puff1", "smoke"], ["puff2", "smoke"], ...["comet", "ring", "slash", "flash", "swirl"].map(n => [n, E.FOUL]), ["comet", "#a98bff"]])); document.body.classList.add("hunt"); $("sres").hidden = true; $("cards").hidden = true; im(BOSS[(n - 1) % 3][0]); loadElem(); for (const e of G.w) if (e.sk) L_.load(L_.elemOf(e.k)); size(); ui(); if (window.playState() !== "play") $("play").click(); }
}
const need = l => Math.round(2 + 3.2 * l + .24 * l * l), area = () => 1 + .12 * G.p.big;
function spawn(k, x, y, o = {}) {
  if (x === undefined) { const a = R() * 6.283, r = Math.hypot(w, h) / 2 + 40; x = G.x + Math.cos(a) * r; y = G.y + Math.sin(a) * r; } const f = FOE[k], big = o.elite ? 1.75 : 1, late = 1 + G.t / 130; const e = { k, x, y, hp: f.hp * G.hard * late * (o.elite ? 13 : 1), sp: f.sp * rnd(.9, 1.12) * (o.elite ? .85 : 1), r: f.r * big, d: f.d * G.dmg * (o.elite ? 1.5 : 1), s: Math.round(f.s * big), fl: 0, kx: 0, ky: 0, cd: rnd(1, 3), a: R() * 6, stun: 0, born: 0, ...o }; e.max = e.hp; G.foes.push(e); return e;
}
function boss() { const [k, n] = BOSS[(G.n - 1) % 3], a = -Math.PI / 2; const e = { k, boss: 1, n, x: G.x + Math.cos(a) * h * .5, y: G.y + Math.sin(a) * h * .5, hp: (3000 + 500 * Math.min(5, G.n)) * G.hard, sp: 40, r: 58, d: 20 * G.dmg, s: 190, fl: 0, kx: 0, ky: 0, cd: 2.5, a: 0, stun: 0, born: 0, step: 0 }; e.max = e.hp; G.foes.push(e); G.boss = e; G.shake = 1; say(n, "#ff8ea6"); if (!G.sim) { snd("boss", { v: 1 }); if (navigator.vibrate) navigator.vibrate([60, 60, 120]); } }
// 지금 맞고 있는 것이 어느 스킬에서 나왔는지. 미뤄 둔 일, 날아가는 것, 바닥에 남는 것도 이것을 물고 간다
let EL = null; const carry = f => { const e = EL; return e && f ? () => { const o = EL; EL = e; try { f(); } finally { EL = o; } } : f; }, under = (e, f) => { const o = EL; EL = e; try { return f(); } finally { EL = o; } }, hue = c => EL ? L_.EL[EL.k].c : c;
const say = (t, col = "#ffe14a", z = 40) => { G.big = { t, col, a: 0, z }; };
const snd = (n, o) => { if (G.sim) return; if (EL && n.startsWith("w_")) { elem(EL.k, "s", { v: .5 * (o && o.v || .6), r: rnd(.92, 1.1), gap: .16 }); return; } const b = n.startsWith("w_") ? n.slice(2) : n; if (b && elem("b", b, { v: .8 * (o && o.v || 1), r: n === "w_note" ? rnd(.94, 1.08) : o && o.r || (o && o.m ? 2 ** ((o.m - 12) / 12) : 1), gap: o && o.gap || .06 })) return; sfx(n, o); };
function near(x, y, m = 9e9, not) { let b = null; for (const f of G.foes) { if (not && not.has(f)) continue; const d = (f.x - x) ** 2 + (f.y - y) ** 2; if (d < m) { m = d; b = f; } } return b; }
const FULL = () => slowQ ? 16 : 40;
function mark(f, t, dir, cr, top) { if (G.sim || !t || G.hits.length >= FULL() && !cr) return; G.hits.push({ t, dir, cr, x: f.x - Math.cos(dir) * f.r * .45, y: f.y - f.s * .36 - Math.sin(dir) * f.r * .3, a: 0, d: cr ? .42 : .3, s: R() * 6, c: WEAPON[t].c, big: f.boss ? 1.4 : f.elite ? 1.2 : 1 }); }
function hit(f, d, kx = 0, ky = 0, t) {
  if (f.hp <= 0) return; const el = f.el; if (el && el.light) d *= 1.15; const cr = R() < .05 + .08 * G.p.cri + (G.keen > 0 ? .3 : 0); if (f.weak > 0) d *= 1.3; d *= G.dex * (1 + .15 * G.p.atk) * (1 + tr("a")) * (cr ? 2 : 1) * rnd(.9, 1.1); f.hp -= d; f.fl = .09; if (EL) { f.seen = 1.2; if (!EL.first) impact(f); } else if (cr) snd("crit", { v: .6, gap: .12, r: rnd(.94, 1.06) }); else snd("hit", { v: .5, gap: .1, r: rnd(.88, 1.14) }); mark(f, t, kx || ky ? Math.atan2(ky, kx) : R() * 6.283, cr); if (!f.boss) { const m = f.elite || f.k === "rock" ? .3 : 1; f.kx += kx * m; f.ky += ky * m; }
  if (G.tx.length < 26 || cr) G.tx.push({ t: Math.max(1, Math.round(d)), x: f.x + rnd(-8, 8), y: f.y - f.s * .5, a: 0, cr, c: EL && cr ? L_.EL[EL.k].c : 0 }); if (f.hp <= 0) return kill(f); if (EL && !EL.dry) afflict(f);
}
/* ---------- 속성 ---------- */
function impact(f) {   // 스킬이 처음 닿는 순간: 등급이 높을수록 길게 멈칫하고 크게 흔들린다
  EL.first = 1; if (G.sim || E.CALM) return; const g = EL.g; G.stop = Math.max(G.stop, [0, .03, .06, .1][g]); G.shake = Math.max(G.shake, [.08, .16, .3, .55][g]); G.kick = Math.max(G.kick || 0, [0, .012, .025, .05][g]); if (g > 1 && navigator.vibrate) navigator.vibrate(g > 2 ? [30, 20, 50] : 25);
}
function els(k, x, y, r, d = .55) { if (G.sim) return; let n = 0; for (const e of G.fx) if (e.els) n++; if (n < (slowQ ? 7 : 16)) G.fx.push({ els: k, x, y, r, a: 0, d }); }
function afflict(f) { const k = EL.k; L_.touch(f, k, EL.p, TOOL); if (!(f.elt > G.t)) { f.elt = G.t + .7; els(k, f.x, f.y + 4, f.s * .72); } }
const dry = (k, f) => under({ k, g: 0, p: 0, first: 1, dry: 1 }, f);   // 효과가 주는 피해는 다시 효과를 걸지 않는다
const TOOL = {
  slow: (f, s) => H.slow(f, s), stun: (f, s) => H.stun(f, s), hit: (f, d) => dry("wind", () => hit(f, d)), name: (f, k) => { if (!G.sim && G.tx.length < 26) G.tx.push({ t: L_.EL[k].s, x: f.x, y: f.y - f.s * .8, a: 0, cr: 1, sk: 1, c: L_.EL[k].c }); },
  sore: (f, d, k) => { f.hp -= d * G.dex * (1 + .15 * G.p.atk) * (1 + tr("a")); f.seen = Math.max(f.seen || 0, .6); if (!G.sim && G.tx.length < 18) G.tx.push({ t: Math.max(1, Math.round(d * G.dex)), x: f.x + rnd(-10, 10), y: f.y - f.s * .6, a: 0, sm: 1, c: L_.EL[k].c }); if (f.hp <= 0) kill(f); },
  arc: (f, d) => { const o = near(f.x, f.y, 120 ** 2, new Set([f])); dry("bolt", () => { if (o) { G.fx.push({ bolt: 1, x: f.x, y: f.y - f.s * .3, u: o.x, v: o.y - 10, a: 0, d: .2, c: L_.EL.bolt.c, s: R() * 9 }); hit(o, d); } hit(f, d * .5); }); },
  pop: (f, d) => { els("dark", f.x, f.y + 4, 62, .5); if (!G.sim) elem("dark", "s", { v: .55, gap: .12, r: rnd(.9, 1.1) }); dry("dark", () => { for (const o of H.in(f.x, f.y, 52)) hit(o, o === f ? d : d * .5); }); },
  land: (f, d) => { if (!G.sim && slowQ < 2) G.fx.push({ puff: 1, x: f.x, y: f.y + 3, r: f.s * .55, a: 0, d: .4, s: R() * 6 }); f.sq = 1; dry("wind", () => hit(f, d)); }
};
function kill(f) {
  const vn = f.el && f.el.venom; if (vn && !vn.end) { let n = 0; for (const o of G.foes) if (o !== f && o.hp > 0 && n < 2 && dist2(o, f) < 95 ** 2 && !(o.el && o.el.venom)) { n++; (o.el ||= {}).venom = { ...vn, t: 3, n: .5, end: 1 }; } if (n) els("venom", f.x, f.y + 4, 46, .5); }
  G.kill++; G.ult = Math.min(100, G.ult + (f.elite ? 14 : 1.1)); if (!G.sim) I.ask("kill", 1); const F = FOE[f.k], n = f.boss ? 30 : f.elite ? 12 : 1, v = f.boss ? 3 : F.x; for (let i = 0; i < n; i++) gem(f.x + rnd(-f.r, f.r) * (n > 1 ? 1.6 : .4), f.y + rnd(-f.r, f.r) * (n > 1 ? 1.6 : .4), v);
  if (f.elite) { G.gems.push({ x: f.x, y: f.y, box: 1 }); G.shake = .5; } else if (R() < .012) G.gems.push({ x: f.x, y: f.y, heal: 1 }); else if (R() < .005) G.gems.push({ x: f.x, y: f.y, mag: 1 });
  if (!G.sim) { const m = f.boss ? 30 : f.elite ? 14 : slowQ ? 2 : 4; for (let i = 0; i < m; i++) { const a = R() * 6.28, s = rnd(70, 210) * (f.boss ? 2 : f.elite ? 1.4 : 1); G.fx.push({ bit: 1, x: f.x, y: f.y - f.s * .3, vx: Math.cos(a) * s, vy: Math.sin(a) * s, a: 0, d: rnd(.3, .55), r: rnd(4, 8) * (f.boss ? 1.8 : f.elite ? 1.4 : 1), s: R() * 6, c: i % 3 ? "#a678ff" : "#ffd9a0" }); } if (slowQ < 2 && !f.boss) G.fx.push({ puff: 1, x: f.x, y: f.y - f.s * .3, r: f.s * .8, a: 0, d: .4, s: R() * 6 }); if (f.boss || f.elite) { G.stop = f.boss ? .13 : .07; G.fx.push({ blast: 1, x: f.x, y: f.y - f.s * .3, r: f.s * .62, a: 0, d: f.boss ? .8 : .5, c: "#b98cff", s: 1 }); } }
  if (f.elite || f.boss) snd("down"); else snd("foe", { v: .6, gap: .08, r: rnd(.85, 1.2) }); if (f.boss) { G.boss = null; G.over = "win"; G.end = 0; G.shake = 1.6; for (const e of G.foes) if (e !== f) { e.hp = 0; } G.foes = []; G.bad = []; G.zone = []; if (!G.sim) { FX.up(); if (navigator.vibrate) navigator.vibrate([80, 50, 200]); } }
}
function gem(x, y, v) { if (G.gems.length > 160) { const g = G.gems.find(e => e.v); if (g) { g.v += v; return; } } G.gems.push({ x, y, v }); }
function hurt(d) {
  if (G.inv > 0 || G.over) return; if (G.guard > 0) { G.guard--; G.inv = .8; G.fx.push({ peal: 1, x: G.x, y: G.y, r: 80, a: 0, d: .45, c: "#c98bff" }); G.tx.push({ t: "막음", x: G.x, y: G.y - 62, a: 0, c: "#e3c6ff", cr: 1 }); return snd("w_ring", { v: .5 }); }
  if (G.hp <= d && !G.rev && G.w.some(e => e.sp && e.k.slice(2) === "phoenix")) { G.rev = 1; G.hp = G.max / 2; G.inv = 2.5; say("다시 타오릅니다", "#ff9a4d", 36); G.fx.push({ blast: 1, x: G.x, y: G.y, r: 150, a: 0, d: .7, c: "#ff7f2a", s: 1, top: 1 }); for (const f of H.in(G.x, G.y, 200)) H.pull(f, G, -1.2); return snd("w_bomb", { v: .8 }); }
  G.hp -= d; G.inv = .55; G.hurt = 1; G.shake = Math.max(G.shake, .35); if (!G.sim) { snd("hurt", { v: .9 }); if (navigator.vibrate) navigator.vibrate(35); } if (G.hp <= 0) { G.hp = 0; G.over = "lose"; G.end = 0; if (!G.sim) FX.fall(); } }

/* ---------- 공격 ---------- */
const shot = o => { if (G.shots.length < 130) G.shots.push({ el: EL, r: 9, life: 1.6, pi: 1, hit: new Set(), a: 0, ...o }); };
function boom(x, y, r, d, col, top) { if (EL && !G.sim) { snd("w_bomb", { v: r > 60 ? 1 : .6 }); els(EL.k, x, y + r * .15, r, r > 90 ? .7 : .55); if (EL.k === "fire") G.fx.push({ burn: 1, x, y, r: r * .8, a: 0, d: 1.3 }); } else if (!G.sim) { snd("w_bomb", { v: r > 60 ? .8 : .3, gap: .12, r: rnd(.93, 1.08) }); if (r > 60) G.fx.push({ blast: 1, x, y, r, a: 0, d: .42, c: col, s: R() * 6, top }); else G.fx.push({ spark: 1, x, y, r, a: 0, d: .26, c: col, s: R() * 6 }); if (r > 60) G.fx.push({ burn: 1, x, y, r: r * .8, a: 0, d: 1.3 }); } for (const f of [...G.foes]) { const q = Math.hypot(f.x - x, f.y - y); if (q < r + f.r) hit(f, d, (f.x - x) / (q + 1) * 130, (f.y - y) / (q + 1) * 130); } }
function fire(e) {
  const W = WEAPON[e.t], L = e.lv, d = W.d * e.pow * (1 + .32 * (L - 1)), A = area(), x = e.x, y = e.y - 14, t = near(e.me ? G.x : x, e.me ? G.y : y, 330 ** 2); if (e.t !== "ring" && !t) return false; e.pop = 1;
  const a = t ? Math.atan2(t.y - y, t.x - x) : 0;
  if (e.t === "note") { const n = 1 + Math.floor(L / 2); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .32; shot({ k: "note", x, y, vx: Math.cos(b) * 330, vy: Math.sin(b) * 330, d, c: W.c, home: 1, r: 9 * A, boom: L === 5 ? 46 * A : 0, top: L === 5 }); } }
  if (e.t === "fan") { const n = L === 5 ? 16 : 3 + L; for (let i = 0; i < n; i++) { const b = L === 5 ? i / n * 6.283 : a + (i - (n - 1) / 2) * .17; shot({ k: "dot", x, y, vx: Math.cos(b) * 290, vy: Math.sin(b) * 290, d, c: W.c, life: .75, pi: 2, r: 8 * A, top: L === 5 }); } }
  if (e.t === "ring") { const m = L === 5 ? 3 : 1; for (let i = 0; i < m; i++) G.zone.push({ el: EL, own: 1, x, y, r: 0, m: (88 + 15 * L) * A, d, t: -i * .16, hit: new Set(), c: W.c, top: L === 5 }); }
  if (e.t === "bolt") { let p = { x, y }, f = t; const s = new Set(), n = L === 5 ? 11 : 2 + L; for (let i = 0; i < n && f; i++) { s.add(f); G.fx.push({ bolt: 1, x: p.x, y: p.y, u: f.x, v: f.y - 10, a: 0, d: .24, c: W.c, s: R() * 9, top: L === 5 }); if (L === 5 && !f.boss) f.stun = .8; p = { x: f.x, y: f.y }; hit(f, d, 0, 0, "bolt"); f = near(p.x, p.y, (130 * A) ** 2, s); } }
  if (e.t === "bomb") { const n = L === 5 ? 3 : 1, s = new Set(); for (let i = 0; i < n; i++) { let b = null, m = -1; for (let j = 0; j < 7; j++) { const f = G.foes[Math.floor(R() * G.foes.length)]; if (!f || s.has(f) || dist2(f, e) > 300 ** 2) continue; let q = 0; for (const g of G.foes) if (dist2(f, g) < 60 ** 2) q++; if (q > m) { m = q; b = f; } } b ||= t; s.add(b); G.shots.push({ el: EL, k: "bomb", x, y, sx: x, sy: y, u: b.x, v: b.y, a: 0, d, c: W.c, r: (50 + 7 * L) * A, top: L === 5 }); } }
  if (e.t === "beam") { const n = L === 5 ? 4 : 1, wd = (13 + 3.5 * L) * A; for (let i = 0; i < n; i++) { const b = a + i * Math.PI / 2, cx = Math.cos(b), cy = Math.sin(b); G.fx.push({ beam: 1, x, y, u: x + cx * 420, v: y + cy * 420, a: 0, d: .34, r: wd, c: W.c, top: L === 5 }); for (const f of [...G.foes]) { const px = f.x - x, py = f.y - y, l = px * cx + py * cy; if (l > -10 && l < 420 && Math.abs(px * cy - py * cx) < wd + f.r * .8) hit(f, d, cx * 60, cy * 60, "beam"); } } }
  if (e.t === "rang") { const n = 1 + Math.floor(L / 2); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .6; shot({ k: "rang", x, y, vx: Math.cos(b), vy: Math.sin(b), d, c: W.c, pi: 99, life: 1.15, r: 15 * A * (L === 5 ? 2 : 1), own: e, t: 0, top: L === 5 }); } }
  if (e.t !== "bomb") snd("w_" + e.t, e.t === "note" ? { m: scale(5 + G.half % 5), v: .55, gap: .09 } : { v: e.t === "ring" ? .7 : .55, gap: .12, r: rnd(.97, 1.03) }); return true;
}
export function ult() { if (!G || G.over || G.ult < 100 || G.pick || G.cut > 0) return; G.ult = 0; G.inv = 2.6; if (G.sim) return blast(); G.cut = CUT; snd("ult", { v: .9 }); if (navigator.vibrate) navigator.vibrate(30); }
const CUT = .72;   // 인물 띠가 지나가는 동안 싸움은 멈춰 있다
function blast() {
  const z = Math.hypot(w, h) * .62; G.shake = E.CALM ? 0 : 1.1; G.bad = []; G.fx.push({ lamp: 1, x: G.x, y: G.y, a: 0, d: .95 }); G.fx.push({ blast: 1, x: G.x, y: G.y, r: w * .34, a: 0, d: .7, c: "#ffb01f", s: 2, top: 1 }); for (let i = 0; i < 3; i++) G.fx.push({ peal: 1, x: G.x, y: G.y, r: z * (1 - i * .17), a: -i * .22, d: .62, c: ["#ffe14a", "#ff9a4d", "#7fe3ff"][i] }); for (const f of [...G.foes]) if (dist2(f, G) < (Math.hypot(w, h) * .6) ** 2) hit(f, f.boss ? f.max * .07 : 70 * (1 + G.t / 60) * G.hard, (f.x - G.x) * 1.2, (f.y - G.y) * 1.2, "note"); if (!G.sim) { snd("blast", { v: 1.1 }); if (navigator.vibrate) navigator.vibrate([40, 30, 90]); }
}

/* ---------- 전용 스킬 ---------- */
const H = {   // skill.js가 쓰는 도구
  R, P: e => 12 * e.pow * (1 + .24 * (e.lv - 1)) * SKX, me: () => G, d: (a, b) => Math.hypot(a.x - b.x, a.y - b.y), hit: (f, d) => hit(f, d), gem: (x, y, v) => gem(x, y, v),
  in: (x, y, r) => G.foes.filter(f => f.hp > 0 && Math.hypot(f.x - x, f.y - y) < r + f.r), near: (e, m = 330, no) => { let b = null, q = m * m; for (const f of G.foes) { if (f.hp <= 0 || no && no.has(f)) continue; const d = dist2(f, e); if (d < q) { q = d; b = f; } } return b; },
  any: e => { const L = H.in(G.x, G.y, 270); return L[Math.floor(R() * L.length)]; }, strong: e => H.in(G.x, G.y, 300).sort((a, b) => b.hp - a.hp)[0],
  pack: e => { const L = H.in(G.x, G.y, 260); let b = null, m = -1; for (let i = 0; i < 8 && L.length; i++) { const f = L[Math.floor(R() * L.length)]; let q = f.boss ? 6 : f.elite ? 3 : 0; for (const g of L) if (dist2(f, g) < 75 ** 2) q++; if (q > m) { m = q; b = f; } } return b ? { x: b.x, y: b.y } : { x: G.x + G.face * 100, y: G.y }; },
  later: (t, f) => t > 0 ? G.q.push({ t, f: carry(f) }) : f(), leap: (e, x, y, T, z, then, stay = 0) => { then = carry(then); e.act = { a: e.x, b: e.y, x, y, T, z, t: 0, then, stay }; if (Math.abs(x - e.x) > 4) e.face = x > e.x ? 1 : -1; },
  boom: (x, y, r, d, c) => { boom(x, y, r * area(), d, c, r > 110); if (r > 60 && !G.sim) G.shake = Math.max(G.shake, .1); }, drop: (x, y, r, d, c) => { if (!G.sim) G.fx.push({ fall: 1, x, y, r, a: 0, d: .3, c: hue(c) }); H.later(.26, () => H.boom(x, y, r, d, c)); },
  ring: (x, y, m, d, c, top, t = 0) => { c = hue(c); if (EL) H.later(t + .08, () => els(EL.k, x, y, m * .62, .6)); G.zone.push({ el: EL, own: 1, x, y, r: 0, m: m * area(), d, t: -t, hit: new Set(), c, top }); H.later(t, () => snd("w_ring", { v: .5, gap: .12 })); }, peal: (x, y, r, c) => { G.fx.push({ peal: 1, x, y, r, a: 0, d: .6, c: hue(c) }); if (EL) els(EL.k, x, y, Math.min(120, r * .5), .7); snd("w_ring", { v: .5, gap: .12 }); }, spark: (x, y, r, c) => G.fx.push({ spark: 1, x, y: y - 10, r, a: 0, d: .28, c: hue(c), s: R() * 6 }),
  line: (x, y, b, L, wd, d, c) => { const cx = Math.cos(b), cy = Math.sin(b), o = []; G.fx.push({ beam: 1, x, y, u: x + cx * L, v: y + cy * L, a: 0, d: .3, r: wd, c: hue(c) }); snd("w_beam", { v: .4, gap: .13 }); if (d) for (const f of [...G.foes]) { const px = f.x - x, py = f.y - y, l = px * cx + py * cy; if (l > -10 && l < L + f.r && Math.abs(px * cy - py * cx) < wd * area() + f.r * .8) { hit(f, d, cx * 50, cy * 50, "beam"); if (f.hp > 0) o.push(f); } } return o; },
  cone: (x, y, b, L, wd, d, c, k) => { const o = []; for (let i = -2; i <= 2; i++) shot({ k: "dot", x, y, vx: Math.cos(b + i * wd / 2.4) * L * 2.1, vy: Math.sin(b + i * wd / 2.4) * L * 2.1, d: 0, show: 1, c: hue(c), life: .46, pi: 99, r: 15, top: 1 }); snd("w_fan", { v: .7, gap: .1 }); for (const f of H.in(x, y, L)) { const q = Math.atan2(f.y - y, f.x - x), z = Math.abs(Math.atan2(Math.sin(q - b), Math.cos(q - b))); if (z < wd) { hit(f, d, Math.cos(q) * k, Math.sin(q) * k, "fan"); if (f.hp > 0) o.push(f); } } return o; },
  seek: (e, b, d) => shot({ k: "note", x: e.x, y: e.y - 14, vx: Math.cos(b) * 260, vy: Math.sin(b) * 260, d, c: hue(e.sk.c), home: 1, r: 9 * area() }), dart: (x, y, b, d, c, pi) => shot({ k: "dot", x, y, vx: Math.cos(b) * 300, vy: Math.sin(b) * 300, d, c: hue(c), life: .8, pi, r: 9 * area() }), disc: (e, b, d, r, c) => shot({ k: "rang", x: e.x, y: e.y - 14, vx: Math.cos(b), vy: Math.sin(b), d, c: hue(c), pi: 99, life: 1.15, r: r * area(), own: e, t: 0 }),
  zap: (a, f, d, c) => { G.fx.push({ bolt: 1, x: a.x, y: a.y - 14, u: f.x, v: f.y - 10, a: 0, d: .22, c: hue(c), s: R() * 9 }); snd("w_bolt", { v: .35, gap: .15 }); hit(f, d, 0, 0, "bolt"); }, cut: (f, d, b) => { if (f.hp <= 0) return; snd("w_rang", { v: .5, gap: .08 }); H.spark(f.x, f.y, 26, "#fff2c4"); hit(f, d, Math.cos(b) * 60, Math.sin(b) * 60, "rang"); },
  area: o => { if (G.area.length < 24) G.area.push({ el: EL, t: 0, n: 0, ...o, c: hue(o.c), r: o.r * area() }); }, mine: o => { if (G.area.length < 24) G.area.push({ el: EL, t: 0, n: 0, life: 12, mine: 1, ...o, c: hue(o.c) }); },
  stun: (f, s) => { if (f.boss) f.slow = Math.max(f.slow || 0, s); else f.stun = Math.max(f.stun, s * (f.elite ? .5 : 1)); }, slow: (f, s) => { f.slow = Math.max(f.slow || 0, s); }, pull: (f, p, k) => { if (f.boss) return; const m = f.elite || f.k === "rock" ? .4 : 1; f.kx += (p.x - f.x) * 7 * k * m; f.ky += (p.y - f.y) * 7 * k * m; },
  fast: s => { G.fast = Math.max(G.fast, s); }, keen: s => { G.keen = Math.max(G.keen, s); }, guard: n => { G.guard = Math.max(G.guard, n); }, heal: n => { G.hp = Math.min(G.max, G.hp + n); G.tx.push({ t: "+" + n, x: G.x, y: G.y - 60, a: 0, c: "#8dff9c", cr: 1 }); }, gather: () => { for (const o of G.gems) if (o.v) o.go = 200; }, wipe: r => { G.bad = G.bad.filter(s => Math.hypot(s.x - G.x, s.y - G.y) > r); }, shake: v => { if (!G.sim && !E.CALM) G.shake = Math.max(G.shake, v); },
  again: e => { for (const o of G.w) if (o !== e) { if (WEAPON[o.t].cd) fire(o); else H.ring(o.x, o.y, 90, H.P(o), WEAPON[o.t].c); } }, as: (e, t) => { const o = e.t, l = e.lv, p = e.pow; e.t = t; e.lv = 5; e.pow = p * (.45 + .11 * l); fire(e); e.t = o; e.lv = l; e.pow = p; }
};
const SKX = 1; let NOEL = 0;
const TINT = g => ["#c9d2e6", "#5cc8ff", "#e08cff", "#ffd84a"][g];   // app.css의 --g0~3과 같은 값. 캔버스는 var()를 읽지 못한다
const SHOW = [[.65, .65], [.7, .7], [1, .85], [1.35, 1.1]], HOLD = [.2, .25, 9, 9];   // 등급별 [첫 번째, 그다음] 컷이 보이는 시간, 싸움이 멈추는 시간. 영웅과 전설은 띠가 화면을 가리므로 컷이 사라질 때까지 멈춘다
function cast(e) {   // 컷이 먼저 나오고 스킬이 뒤따른다
  const g = e.g || 0, k = L_.elemOf(e.k), fin = tierOf(e.k, g, weaponOf(e.k)); e.sc += e.scm = e.sk.cd * ("wz".includes(e.k[0]) ? AWAKE : 1); e.pop = 1;
  const go = () => { e.pop = 1; under(NOEL ? null : { k, g, p: H.P(e) }, () => { e.sk.f(e, e.sp, H); if (fin) H.later([0, .5, .85, 1][g], () => { if (!G.sim && g > 1) { G.big = { t: fin[0], col: TINT(g), a: .25, z: g === 3 ? 38 : 28 }; } if (EL) EL = { ...EL, first: 0 }; fin[2](e, H); }); }); };
  if (G.sim) return go(); const T = SHOW[g][e.seen ? 1 : 0], hold = Math.min(T, HOLD[g]); e.seen = 1; elem(k, g === 3 ? "l" : g ? "m" : "s", { v: [.95, .8, .88, .92][g], r: [1, 1, .88, 1][g], lead: hold + .3, gap: .3 }); G.skc = { e, g, t: 0, hold, T, fin }; snd(g > 1 ? "cutl" : "cut", { v: [.5, .6, .6, .7][g] }); if (g === 3 && navigator.vibrate) navigator.vibrate(25); H.later(.2, go);
}
function fields(dt) {   // 미뤄 둔 일과 바닥에 남는 것
  const g = G; g.fast -= dt; g.keen -= dt; for (let i = g.q.length - 1; i >= 0; i--) { const o = g.q[i]; if ((o.t -= dt) <= 0) { g.q.splice(i, 1); if (!g.over) o.f(); if (g !== G) return; } }
  for (let i = g.area.length - 1; i >= 0; i--) { const z = g.area[i]; z.t += dt; if (z.mine) { if (z.t > .4 && g.foes.some(f => dist2(f, z) < (f.r + 20) ** 2)) { g.area.splice(i, 1); under(z.el, () => H.boom(z.x, z.y, z.r, z.d, z.c)); continue; } } else if (z.t > z.n * .5) { z.n++; for (const f of H.in(z.x, z.y, z.r)) { if (z.slow) H.slow(f, .8); under(z.el, () => hit(f, z.d)); } if (z.heal && Math.hypot(g.x - z.x, g.y - z.y) < z.r) g.hp = Math.min(g.max, g.hp + z.heal); } if (z.t > z.life) g.area.splice(i, 1); }
}

/* ---------- 고르기 ---------- */
function options() {
  const L = []; for (const e of G.w) if (e.lv < 5) L.push({ e, w: e.lv === 4 ? 4 : 3 }); for (const e of G.w) if (e.sk && !e.sp && e.lv > 1) L.push({ s: e, w: G.lv % 5 === 0 ? 40 : 2 }); for (const k in PASS) if (G.p[k] < 5) L.push({ p: k, w: k === "hp" && G.hp < G.max * .5 ? 3 : 1.5 }); const o = []; while (o.length < 3 && L.length) { let x = R() * L.reduce((a, b) => a + b.w, 0), i = 0; while ((x -= L[i].w) > 0 && i < L.length - 1) i++; o.push(L.splice(i, 1)[0]); } return o.length ? o : [{ heal: 1 }];
}
function take(o) { if (o.e) o.e.lv++; else if (o.s) { o.s.sp = 1; o.s.sc = Math.min(o.s.sc, 2); } else if (o.heal) G.hp = Math.min(G.max, G.hp + 40); else { G.p[o.p]++; if (o.p === "hp") { G.max += 25; G.hp = Math.min(G.max, G.hp + 40); } } G.pick = null; if (G.up > 0) { G.up--; offer(); } }
function offer() {
  G.pick = options(); G.big = null; stick = null; if (G.sim) return; const pip = (n, m = 5) => `<em>${Array.from({ length: m }, (_, i) => `<i class="${i < n ? "on" : i === n ? "new" : ""}"></i>`).join("")}</em>`; FX.up();
  $("cards").innerHTML = `<h3 class="t">하나 고르기</h3>` + G.pick.map((o, i) => { if (o.heal) return `<button data-c="${i}"><b class="t">회복</b><span>체력을 40 회복합니다</span></button>`; if (o.s) return `<button data-c="${i}" class="own" style="--c:${o.s.sk.c}"><img src="${pic(o.s.k)}" alt=""><b class="t">${o.s.sk.u[0]}</b><span>${o.s.sk.u[1]}</span><u>${o.s.sk.n} 전용 증강</u></button>`; if (o.p) return `<button data-c="${i}" class="pas"><b class="t">${PASS[o.p][0]}</b><span>${PASS[o.p][1]}</span>${pip(G.p[o.p])}</button>`; const W = WEAPON[o.e.t]; return `<button data-c="${i}" class="${o.e.lv === 4 ? "top" : ""}" style="--c:${W.c}"><img src="${pic(o.e.k)}" alt=""><b class="t">${W.n}</b><span>${o.e.lv === 4 ? W.top : W.up}</span>${pip(o.e.lv)}</button>`; }).join(""); $("cards").hidden = false;
}

/* ---------- 흐름 ---------- */
export function step(dt, song) {   // song: 노래 시각(초)
  const g = G; if (g.pick) return; if (g.over) { g.end += dt; dt *= g.end < .9 ? .3 : 1; } else g.t += dt;
  g.hot = !g.sim && I.HOT.some(([a, b]) => song > a && song < b) ? 1 : 0; g.inv -= dt; g.hurt = Math.max(0, g.hurt - dt * 2.5); g.shake = Math.max(0, g.shake - dt * 2); g.kick = Math.max(0, (g.kick || 0) - dt * .22);
  // 움직이기
  const sp = 122 * (1 + .1 * g.p.mov) * (1 + tr("s")); if (!g.over) { g.x += g.dx * sp * dt; g.y += g.dy * sp * dt; if (Math.abs(g.dx) > .1) g.face = g.dx > 0 ? 1 : -1; } g.moving = Math.hypot(g.dx, g.dy) > .1 && !g.over; fields(dt); if (g !== G) return;
  g.w[0].x = g.x; g.w[0].y = g.y; for (let i = 1; i < g.w.length; i++) { const e = g.w[i]; if (e.act) { const A = e.act; A.t += dt; const p = Math.min(1, A.t / A.T); e.x = A.a + (A.x - A.a) * p; e.y = A.b + (A.y - A.b) * p; e.z = Math.sin(p * Math.PI) * A.z; e.mv = 1; if (p >= 1) { if (A.then) { const f = A.then; A.then = null; e.land = 1; f(); } if (e.act === A && A.t > A.T + A.stay) { e.act = null; e.z = 0; } } continue; } const a = [2.75, 1.57, .39][i - 1], tx = g.x + Math.cos(a) * 82 - g.dx * 16 + Math.sin(g.t * .8 + i * 2.1) * 9, ty = g.y + Math.sin(a) * 56 + 10 - g.dy * 10 + Math.cos(g.t * .63 + i * 1.7) * 6, q = 1 - Math.exp(-dt * (4.4 - i * .5)); const ox = e.x; e.x += (tx - e.x) * q; e.y += (ty - e.y) * q; e.mv = Math.hypot(tx - e.x, ty - e.y) > 5; const f = near(e.x, e.y, 260 ** 2); e.face = f ? (f.x > e.x ? 1 : -1) : e.x - ox > .05 ? 1 : e.x - ox < -.05 ? -1 : e.face || 1; }
  for (const e of g.w) { e.pop = Math.max(0, (e.pop || 0) - dt * 5); e.land = Math.max(0, (e.land || 0) - dt * 5); if (e.puff > 0) e.puff -= dt; } if (!g.sim) stride(dt);
  if (!g.over) {
    // 박자마다 공격
    const b = Math.floor((song - I.OFF) / I.BEAT * 2); if (b !== g.half) { g.half = b; for (const e of g.w) { const W = WEAPON[e.t]; if (!W.cd) continue; e.cd -= (1 + .12 * g.p.spd) * (g.hot ? 1.45 : 1) * (g.fast > 0 ? 1.5 : 1); if (e.cd <= 0) e.cd = fire(e) ? e.cd + W.cd : .5; } for (const e of g.w) if (e.sk) { e.sc -= g.hot ? 1.45 : 1; if (e.sc <= 0 && !e.act && !g.skc) { const L = H.in(g.x, g.y, 230); if (L.length > 3 || L.some(f => f.boss || f.elite)) cast(e); else e.sc = .5; } } }
    // 적 부르기
    const T = g.t + Math.min(45, (g.n - 1) * 5), rate = (2.3 + T / 27) * (g.hot ? 1.25 : 1) * (g.boss ? .35 : 1); g.spawn += dt * rate; const cap = slowQ > 1 ? 70 : 105; while (g.spawn > 1) { g.spawn--; if (g.foes.length >= cap) continue; const L = [["blob", 6]]; if (T > 16) L.push(["bat", 3]); if (T > 36) L.push(["rock", 1.3]); if (T > 58) L.push(["spit", 1.5]); if (T > 84) L.push(["dash", 1.5]); if (T > 108) L.push(["nest", .5]); let x = R() * L.reduce((a, q) => a + q[1], 0); for (const [k, v] of L) if ((x -= v) <= 0) { spawn(k); break; } }
    if (g.elite < 3 && g.t > ELITE[g.elite]) { spawn(["rock", "spit", "dash"][(g.elite + g.n) % 3], undefined, undefined, { elite: 1 }); g.elite++; say("강한 적이 옵니다", "#ffb347", 34); } if (!g.boss && g.t > BOSS_AT) boss();
  }
  // 적
  const n = g.foes.length; for (let i = 0; i < n; i++) {
    const f = g.foes[i]; f.born += dt; f.fl -= dt; f.kx *= Math.exp(-dt * 7); f.ky *= Math.exp(-dt * 7); if (f.weak > 0) f.weak -= dt; if (f.seen > 0) f.seen -= dt; if (f.sq > 0) f.sq -= dt * 5; if (f.el) { L_.tick(f, dt, TOOL); if (g !== G || g.over && !g.foes.length) return; if (f.hp <= 0) continue; } if (f.stun > 0) { f.stun -= dt; f.x += f.kx * dt; f.y += f.ky * dt; continue; } let dx = g.x - f.x, dy = g.y - f.y, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; let v = f.sp; if (f.slow > 0) { f.slow -= dt; v *= f.boss ? .75 : .45; } f.face = dx > 0 ? 1 : -1;
    if (f.boss) bossDo(f, dt, dx, dy, d); else {
      if (f.k === "bat") { f.a += dt * 5; const s = Math.sin(f.a) * .8; [dx, dy] = [dx - dy * s, dy + dx * s]; }
      if (f.k === "spit") { if (d < 165) v = -v * .7; else if (d < 215) v = 0; f.cd -= dt; if (f.cd < 0 && d < 330) { f.cd = f.elite ? 1.4 : 3.2; const a = Math.atan2(g.y - f.y, g.x - f.x), m = f.elite ? 5 : 1; g.fx.push({ spark: 1, x: f.x, y: f.y - 10, r: 20, a: 0, d: .24, c: E.FOUL, s: a }); for (let q = 0; q < m; q++) bullet(f.x, f.y - 10, a + (q - (m - 1) / 2) * .28, 120, f.d); } }
      if (f.k === "dash") { f.cd -= dt; if (f.go > 0) { f.go -= dt; f.x += f.gx * 330 * dt; f.y += f.gy * 330 * dt; v = 0; } else if (f.aim > 0) { f.aim -= dt; v = 0; if (f.aim <= 0) f.go = .55; } else if (f.cd < 0 && d < 240) { f.cd = rnd(3, 4.5); f.aim = .65; f.gx = dx; f.gy = dy; snd("warn", { v: .6, gap: .3 }); } }
      if (f.k === "nest") { f.cd -= dt; if (f.cd < 0 && d < 420) { f.cd = 5; if (g.foes.length < 100) for (let q = 0; q < (f.elite ? 4 : 2); q++) spawn("bat", f.x + rnd(-14, 14), f.y + rnd(-14, 14)); } }
      if (d > Math.hypot(w, h) * .95) { const a = R() * 6.283, r = Math.hypot(w, h) / 2 + 30; f.x = g.x + Math.cos(a) * r; f.y = g.y + Math.sin(a) * r; }
    }
    f.x += (dx * v + f.kx) * dt; f.y += (dy * v + f.ky) * dt; if (d < f.r + 13 && !g.over) hurt(f.d * (f.el && f.el.light ? .7 : 1));
  }
  for (let i = 0; i < g.foes.length; i++) { const a = g.foes[i]; for (let j = i + 1; j < g.foes.length; j++) { const b = g.foes[j], x = b.x - a.x, y = b.y - a.y, r = (a.r + b.r) * .82; if (Math.abs(x) > r || Math.abs(y) > r) continue; const d = Math.hypot(x, y) || 1; if (d < r) { const p = (r - d) / d * .5 * Math.min(1, dt * 14), A = a.boss ? 0 : b.boss ? 2 : 1, B = 2 - A; a.x -= x * p * A; a.y -= y * p * A; b.x += x * p * B; b.y += y * p * B; } } }
  // 내 공격
  for (const e of g.w) if (e.t === "orbit") { e.a += dt * 3.1; const L = e.lv, d = WEAPON.orbit.d * e.pow * (1 + .32 * (L - 1)), A = area(); e.pts = []; const add = (m, r, s, z) => { for (let i = 0; i < m; i++) { const q = e.a * s + i / m * 6.283; e.pts.push([g.x + Math.cos(q) * r, g.y - 12 + Math.sin(q) * r * .86, z, q, r, s]); } }; add(1 + Math.ceil(L / 2), 66 * A, 1, 13 * A); if (L === 5) add(5, 118 * A, -.7, 15 * A); for (const f of [...g.foes]) { if ((e.hit.get(f) || 0) > g.t + g.end) continue; for (const [x, y, z] of e.pts) if (Math.hypot(f.x - x, f.y - 8 - y) < z + f.r) { e.hit.set(f, g.t + g.end + .42); hit(f, d, (f.x - g.x) * .9, (f.y - g.y) * .9, "orbit"); break; } } if (e.hit.size > 300) e.hit.clear(); }
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i]; s.a += dt; if (s.k === "bomb") { const p = Math.min(1, s.a / .55); s.x = s.sx + (s.u - s.sx) * p; s.y = s.sy + (s.v - s.sy) * p; s.z = Math.sin(p * Math.PI) * 74; if (p >= 1) { g.shots.splice(i, 1); under(s.el, () => boom(s.u, s.v, s.r, s.d, s.c, s.top)); g.shake = Math.max(g.shake, .12); } continue; }
    if (s.k === "rang") { const p = s.a / s.life, v = 430 * (1 - 2 * p); if (p < .5) { s.x += s.vx * v * dt; s.y += s.vy * v * dt; } else { if (!s.back) { s.back = 1; s.hit.clear(); } const q = s.own, a = Math.atan2(q.y - 14 - s.y, q.x - s.x); s.x += Math.cos(a) * -v * 1.25 * dt; s.y += Math.sin(a) * -v * 1.25 * dt; } }
    else { if (s.home) { const f = near(s.x, s.y, 170 ** 2, s.hit); if (f) { const a = Math.atan2(f.y - 8 - s.y, f.x - s.x), q = Math.min(1, dt * 9); s.vx += (Math.cos(a) * 340 - s.vx) * q; s.vy += (Math.sin(a) * 340 - s.vy) * q; } } s.x += s.vx * dt; s.y += s.vy * dt; }
    let dead = s.a > s.life; if (!dead && !s.show) for (const f of g.foes) if (!s.hit.has(f) && Math.abs(f.x - s.x) < s.r + f.r && Math.abs(f.y - 8 - s.y) < s.r + f.r) { s.hit.add(f); under(s.el, () => { if (s.boom) boom(s.x, s.y, s.boom, s.d * .7, s.c); hit(f, s.d, s.vx * (s.k === "rang" ? 90 : .25), s.vy * (s.k === "rang" ? 90 : .25), s.k === "dot" ? "fan" : s.k); }); if (--s.pi <= 0) { dead = 1; break; } } if (dead) g.shots.splice(i, 1);
  }
  g.foes = g.foes.filter(f => f.hp > 0);
  for (let i = g.zone.length - 1; i >= 0; i--) { const z = g.zone[i]; if (!z) continue; z.t += dt; if (z.own) { if (z.t < 0) continue; z.r = z.m * Math.min(1, z.t / .38); for (const f of [...g.foes]) if (!z.hit.has(f)) { const q = Math.hypot(f.x - z.x, f.y - z.y); if (q < z.r + f.r) { z.hit.add(f); under(z.el, () => hit(f, z.d, (f.x - z.x) / (q + 1) * 230, (f.y - z.y) / (q + 1) * 230, "ring")); } } if (z.t > .42) g.zone.splice(i, 1); } else if (z.t > z.w) { if (Math.hypot(g.x - z.x, g.y - z.y) < z.m) hurt(z.d); snd("w_bomb", { v: .75, gap: .1, r: rnd(1.05, 1.2) }); g.fx.push({ burn: 1, x: z.x, y: z.y, r: z.m * .8, a: 0, d: 1.1 }, { blast: 1, x: z.x, y: z.y, r: z.m * .72, a: 0, d: .5, c: E.FOUL, s: z.x }, { strike: 1, x: z.x, y: z.y, r: z.m * .6, a: 0, d: .32 }); if (!g.sim) g.shake = Math.max(g.shake, .12); g.zone.splice(i, 1); } }
  for (let i = g.bad.length - 1; i >= 0; i--) { const s = g.bad[i]; s.a += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.hypot(s.x - g.x, s.y - g.y + 10) < s.r + 10) { hurt(s.d); g.bad.splice(i, 1); } else if (s.a > 5) g.bad.splice(i, 1); }
  // 줍기
  const mr = 62 * (1 + .4 * g.p.mag) * (1 + tr("m")); for (let i = g.gems.length - 1; i >= 0; i--) { const e = g.gems[i], d = Math.hypot(e.x - g.x, e.y - g.y); if (e.go || d < mr || g.over === "win") { e.go = (e.go || 60) + dt * 900; const q = Math.min(1, e.go * dt / (d || 1)); e.x += (g.x - e.x) * q; e.y += (g.y - 8 - e.y) * q; } if (d < 16) { g.gems.splice(i, 1); if (e.v) { g.xp += e.v * (g.hot ? 1.5 : 1); g.got += e.v; snd("kal", { m: scale(7 + g.got % 6), v: .28, gap: .07 }); } if (e.heal) { g.hp = Math.min(g.max, g.hp + 25); g.tx.push({ t: "+25", x: g.x, y: g.y - 60, a: 0, c: "#8dff9c", cr: 1 }); } if (e.mag) for (const o of g.gems) o.go = 200; if (e.box && !g.over) { g.up += 1; g.hp = Math.min(g.max, g.hp + 15); if (!g.pick) { g.up--; offer(); } } } }
  if (!g.over && !g.pick && g.xp >= need(g.lv)) { g.xp -= need(g.lv); g.lv++; offer(); }
  for (const L of [g.fx, g.hits, g.tx]) for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; e.a += dt / (e.d || .6); if (e.vx !== undefined) { e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= .94; e.vy *= .94; } if (e.a >= 1) L.splice(i, 1); } if (g.fx.length > 220) g.fx.splice(0, g.fx.length - 220); if (g.big && (g.big.a += dt / 1.8) > 1) g.big = null;
}
const bullet = (x, y, a, v, d) => { if (G.bad.length < 140) G.bad.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 7, d, a: 0 }); };
function bossDo(f, dt, dx, dy, d) {   // 우두머리마다 순서가 다른 공격 세 가지. 모두 미리 보이고 피할 수 있다
  const g = G; if (g.over) return; const rage = f.hp < f.max * .45 ? 1.35 : 1; f.cd -= dt * rage;
  if (f.go > 0) { f.go -= dt; f.x += f.gx * 300 * dt; f.y += f.gy * 300 * dt; return; } if (f.aim > 0) { f.aim -= dt; if (f.aim <= 0) f.go = .8; return; }
  if (f.spin > 0) { f.spin -= dt; f.sc = (f.sc || 0) - dt; if (f.sc < 0) { f.sc = .13; f.a += .43; for (let i = 0; i < 2; i++) bullet(f.x, f.y - 20, f.a + i * Math.PI, 105, f.d * .6); } return; }
  f.x += dx * f.sp * rage * dt * (d > 90 ? 1 : 0); f.y += dy * f.sp * rage * dt * (d > 90 ? 1 : 0); if (f.cd > 0) return; f.cd = 3.1; const b = BOSS.findIndex(x => x[0] === f.k), o = [["ring", "dash", "call"], ["spin", "zone", "dash"], ["zone", "ring", "spin"]][b][f.step++ % 3];
  if (o === "zone") snd("warn"); if (o === "ring") { snd("w_beam", { r: .72, v: .9 }); const n = 14, s = R() * 6; for (let i = 0; i < n; i++) bullet(f.x, f.y - 20, s + i / n * 6.283, 112, f.d * .6); g.shake = .3; g.fx.push({ peal: 1, x: f.x, y: f.y - 20, r: 95, a: 0, d: .5, c: E.FOUL }, { spark: 1, x: f.x, y: f.y - 20, r: 44, a: 0, d: .35, c: E.FOUL, s: s }); } if (o === "dash") { f.aim = .8; f.gx = dx; f.gy = dy; snd("warn"); } if (o === "spin") f.spin = 2.2;
  if (o === "call") for (let i = 0; i < 7; i++) spawn(i % 2 ? "bat" : "blob", f.x + rnd(-70, 70), f.y + rnd(-50, 50)); if (o === "zone") for (let i = 0; i < 5; i++) g.zone.push({ x: g.x + (i ? rnd(-150, 150) : 0), y: g.y + (i ? rnd(-170, 170) : 0), m: 48, w: 1.15 + i * .1, t: 0, d: f.d });
}

/* ---------- 끝 ---------- */
export function reward(g) { const win = g.over === "win", part = Math.min(1, g.t / BOSS_AT), base = Math.round((Math.min(g.kill, 1200) * .12 + part * 45) * (1 + .08 * (g.n - 1))), first = win && g.n > top() ? 150 + 50 * g.n : 0; return { base: base + (win ? 40 : 0), first }; }
function finish() {
  const g = G, win = g.over === "win", r = reward(g), s = S(); G = null; cv.style.transform = kick_ = ""; document.body.classList.remove("hunt"); if (win) s.hs = Math.max(top(), g.n); I.earn(r.base + r.first); for (const e of g.w) if (!e.me) I.love(e.k, win ? 6 : 3); I.save(true);
  const nx = win && g.n >= top() ? g.n + 1 : g.n; stage = win ? g.n + 1 : g.n; size(); ui(); win ? FX.up() : FX.win();
  $("sres").innerHTML = `<h3 class="t">${win ? `${g.n}단계 성공` : `${g.n}단계 실패`}</h3><ul><li><span>버틴 시간</span><b>${mt(g.t)}</b></li><li><span>잡은 적</span><b>${num(g.kill)}마리</b></li><li><span>받은 음표</span><b>${num(r.base)}개</b></li>${r.first ? `<li class="new"><span>첫 성공 보너스</span><b>${num(r.first)}개</b></li>` : ""}</ul>${win ? "" : `<p>${tip(g)}</p>`}${free() ? "" : `<p>${tickets() ? `남은 입장권 ${num(tickets())}장` : `입장권을 다 썼습니다. ${toGo()}곡을 더 들으면 1장을 받습니다.`}</p>`}<div class="two">${tickets() ? `<button class="btn t" data-r="go">${win ? `${stage}단계 도전` : "다시 도전"}</button>` : ""}<button class="btn t blue" data-r="x">닫기</button></div>`; $("sres").hidden = false;
}
const tip = g => g.t > BOSS_AT ? "우두머리는 빨간 표시가 나온 자리를 공격합니다. 표시가 보이면 옆으로 비키십시오." : (S().tr || {}).h === undefined ? "음표로 훈련하면 체력과 공격력이 계속 올라갑니다." : g.t < 60 ? "멈춰 있지 말고 적 둘레를 돌면서 음표를 주우십시오." : !team().some(k => suits(k, g.n)) ? `이 단계는 ${favOf(g.n).map(t => WEAPON[t].n).join(", ")} 몬스터의 힘이 1.5배입니다.` : "한 가지 공격을 5단계까지 올리면 훨씬 강해집니다.";
const mt = t => `${Math.floor(t / 60)}분 ${String(Math.floor(t % 60)).padStart(2, "0")}초`;

/* ---------- 그리기 ---------- */
const X = x => x - G.x + w / 2, Y = y => y - G.y + h * .52;
function put(k, x, y, px, face, fl, bob = 0, sq = 0, alpha = 1) { const s = sprite(k, px); if (!s) return; const f = face < 0 ? -1 : 1; c.globalAlpha = alpha; c.setTransform(dp * f * (1 + sq), 0, 0, dp * (1 - sq), dp * x, dp * (y - bob)); c.drawImage(fl ? s.b : s.a, -s.w / 2, -s.h * .92, s.w, s.h); c.setTransform(dp, 0, 0, dp, 0, 0); c.globalAlpha = 1; }
function pool(x, y, z, al) {   // 바닥에 남는 것: 불길은 혀가 솟고, 물과 빛은 고인 채 물결이 인다
  const r = z.r, fire = z.c === "#ff7f2a"; if (fire) { E.scorch(c, x, y, r * .8, .45); for (let i = 0; i < 8; i++) { const p = (z.t * 1.3 + i * .37) % 1, u = Math.sin(i * 2.4) * r * .62, v = Math.cos(i * 3.1) * r * .3; const X = x + u + Math.sin(z.t * 7 + i) * 3, Y = y + v - p * 26, s = (1 - p) * 13 + 3; E.flame(c, X, Y, s * 1.35, "#e8380f", (1 - p) * al * .95); E.flame(c, X, Y + 3, s * .7, "#ffc23d", (1 - p) * al); } return; }
  c.save(); c.translate(x, y); c.scale(1, .72); c.globalAlpha = .34 * al; c.fillStyle = z.c; c.beginPath(); for (let i = 0; i <= 28; i++) { const q = i / 28 * 6.2832, k = r * (.94 + .05 * Math.sin(q * 3 + z.t * 2) + .03 * Math.sin(q * 5 - z.t * 3)); c.lineTo(Math.cos(q) * k, Math.sin(q) * k); } c.fill(); c.strokeStyle = "#ffffff"; for (let i = 0; i < 2; i++) { const p = (z.t * .5 + i * .5) % 1; c.globalAlpha = .5 * (1 - p) * al; c.lineWidth = 2.5 * (1 - p) + .5; c.beginPath(); c.arc(0, 0, r * .85 * p, 0, 7); c.stroke(); } c.restore(); E.glow(c, x, y, r * .9, z.c, .35 * al, .7);
}
const shade = (x, y, r) => { c.fillStyle = "#0a062655"; c.beginPath(); c.ellipse(x, y, r, r * .42, 0, 0, 7); c.fill(); };
function txt(s, x, y, z, col, a = "center") { c.font = `${z}px "Black Han Sans",sans-serif`; c.textAlign = a; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = z * .24; c.strokeStyle = "#14123a"; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
function floor(gx, gy, k) { const t = ground(k); c.fillStyle = ["#5f9f78", "#5a4c92", "#8f88bb"][GROUND.indexOf(k)]; c.fillRect(0, 0, w, h); if (!t) return; const s = t.width, ox = ((-gx + w / 2) % s + s) % s - s, oy = ((-gy + h * .52) % s + s) % s - s; for (let x = ox; x < w; x += s) for (let y = oy; y < h; y += s) c.drawImage(t, Math.floor(x), Math.floor(y), s + 1, s + 1); }
const bar = (x, y, W, H, v, col) => { c.fillStyle = "#14123a"; c.beginPath(); c.roundRect(x - 2, y - 2, W + 4, H + 4, H / 2 + 2); c.fill(); if (v > 0) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, Math.max(H, W * Math.min(1, v)), H, H / 2); c.fill(); } };
function paint(song) {
  const g = G, sh = g.shake * 7, th = GROUND[(g.n - 1) % 3], ph = (song - I.OFF) / I.BEAT, pu = Math.exp(-(ph - Math.floor(ph)) * 4); c.setTransform(dp, 0, 0, dp, 0, 0); const ox = g.x, oy = g.y; g.x += (R() - .5) * sh; g.y += (R() - .5) * sh; floor(g.x, g.y, th); if (g.hot) { c.fillStyle = `rgba(255,60,150,${.08 + pu * .1})`; c.fillRect(0, 0, w, h); }
  E.crowd(g.fx.length * .6 + g.hits.length + g.shots.length * .3); const kz = g.kick > .001 ? `scale(${(1 + g.kick).toFixed(3)})` : ""; if (kz !== kick_) cv.style.transform = kick_ = kz;
  for (const e of g.fx) if (e.burn) E.scorch(c, X(e.x), Y(e.y), e.r, e.a);
  for (const z of g.area) { const x = X(z.x), y = Y(z.y), al = Math.min(1, z.t * 5, (z.life - z.t) * 2.5); if (z.mine) { E.glow(c, x, y, 24, z.c, .7 + pu * .3, .7); c.fillStyle = "#3a1d0c"; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = "#d58a45"; c.beginPath(); c.arc(x, y - 1.5, 7, 0, 7); c.fill(); continue; } pool(x, y, z, al); }
  M.tick(); for (const z of g.zone) { const x = X(z.x), y = Y(z.y); if (z.own) { if (z.t >= 0) E.drum(c, x, y, z.r, z.c, Math.min(1, z.t / .42), z.top); } else E.omen(c, x, y, z.m, Math.min(1, z.t / z.w), g.t + z.w * 9); }
  for (const f of g.foes) if (f.aim > 0) E.lane(c, X(f.x), Y(f.y), Math.atan2(f.gy, f.gx), f.boss ? 300 : 190, f.r * 1.8, 1 - Math.min(1, f.aim / .7), g.t); else if (f.go > 0) E.rush(c, X(f.x), Y(f.y - f.r * .5), Math.atan2(f.gy, f.gx), f.r);
  for (const e of g.gems) { const x = X(e.x), y = Y(e.y) + Math.sin(g.t * 5 + e.x) * 2; if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue; if (e.v) { const r = e.v > 2 ? 7 : 5; c.fillStyle = "#14123a"; c.beginPath(); c.arc(x, y, r + 2, 0, 7); c.fill(); c.fillStyle = e.v > 5 ? "#ff86c8" : e.v > 2 ? "#7af0ff" : "#ffd83d"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillRect(x + r - 2.5, y - r * 2.2, 2.5, r * 2.2); } else { const s = 15 + pu * 2; c.fillStyle = "#14123a"; c.beginPath(); c.roundRect(x - s, y - s, s * 2, s * 2, 8); c.fill(); c.fillStyle = e.box ? "#ffb11f" : e.heal ? "#ff4d7d" : "#5ab8ff"; c.beginPath(); c.roundRect(x - s + 3, y - s + 3, s * 2 - 6, s * 2 - 6, 6); c.fill(); if (e.mag) { c.strokeStyle = "#fff"; c.lineWidth = 5; c.lineCap = "butt"; c.beginPath(); c.moveTo(x - 6, y - 7); c.lineTo(x - 6, y); c.arc(x, y, 6, Math.PI, 0, true); c.lineTo(x + 6, y - 7); c.stroke(); } else txt(e.box ? "!" : "+", x, y + 1, 19, "#fff"); } }
  for (const e of g.fx) if (e.beam) E.beam(c, X(e.x), Y(e.y), X(e.u), Y(e.v), e.r, e.c, e.a, e.top);
  const A = [...g.foes.map(f => [f.y, f]), ...g.w.map(e => [e.y, e])].sort((a, b) => a[0] - b[0]);
  for (const [, o] of A) {
    const x = X(o.x), y = Y(o.y); if (o.t) {
      const px = o.me ? 74 : now() >= D.EVEN ? 60 * Math.min(1.35, Math.max(.75, D.bodyOf(o.k) / 1.25)) : o.k[0] === "w" ? 74 : 58, m = M.gait(o.k), wk = o.me ? g.moving : o.mv, hop = m.up > 10, up = wk && !o.act ? (hop ? Math.abs(Math.sin(o.ph / 2)) : (1 - Math.cos((o.ph || 0) * 2)) / 2) * m.up : 0, z = (m.air || 0) + (m.air ? Math.sin(g.t * 2.4 + o.x * .01) * 4 : 0) + up + (o.z || 0), r = px * .3 * (1 - Math.min(.55, z / 130));
      shade(x, y, r);
      if (o.me && g.guard > 0) { E.glow(c, x, y - 28, 56, "#c98bff", .5); c.strokeStyle = "#e3c6ff"; c.lineWidth = 2; c.globalAlpha = .7; c.beginPath(); c.arc(x, y - 28, 44, 0, 7); c.stroke(); c.globalAlpha = 1; }
      if (o.me && g.inv > 0 && Math.floor(g.inv * 14) % 2 && !g.over) continue; if (o.me && g.over === "lose") { put(o.k, x, y, px, g.face, 0, -g.end * 10, .25); continue; } if ((g.fast > 0 || g.keen > 0) && !o.act) E.glow(c, x, y - 20, 38, g.fast > 0 ? "#7bea63" : "#ffd83d", .45);
      const p = o.pop || 0, k = Math.sin(p * Math.PI) * 9, w1 = o.puff > 0 ? 1 + o.puffm * (1 - o.puff / .7) : 1, hs = hop && wk && !o.act ? Math.cos(o.ph) * .07 : 0, hot = !o.act && !m.air && !wk ? pu * .025 : 0; alive(o.k, x + Math.cos(o.pa || 0) * k, y + Math.sin(o.pa || 0) * k * .6, px, { ph: o.ph, walk: wk, face: o.fs ?? 1, big: w1, lean: (o.ln || 0) + p * .12 + (o.act ? .22 : 0), sq: (o.land || 0) * .24 + hs + hot - p * .07, z }); continue; }
    if (x < -90 || x > w + 90 || y < -90 || y > h + 130) continue; const F = FOE[o.k], up = L_.lift(o), fly = o.fly || F && F.fly || o.k === "f_moth", fk = o.boss ? o.k : "e_" + o.k, m = M.gait(fk), ph = o.born * m.f * (o.slow > 0 ? .45 : 1) + o.sp, ice = o.stun > 0, b = fly ? 12 + Math.sin(g.t * 6 + o.x) * 4 : ice ? 0 : (1 - Math.cos(ph * 2)) / 2 * m.up; shade(x, y, o.r); if (ice && !o.el || o.slow > 0) E.glow(c, x, y, o.r * 1.9, "#7fe3ff", ice ? .8 : .4, .5); const jit = o.aim > 0 ? (R() - .5) * 5 : 0; alive(fk, x + jit, y, o.s, { ph: ice ? 0 : ph, walk: 1, face: o.face, lean: o.go > 0 ? .25 : o.aim > 0 ? -.14 : 0, sq: (o.fl > 0 ? o.seen > 0 ? .2 : .1 : 0) + (o.sq > 0 ? o.sq * .3 : 0) + (o.boss ? pu * .03 : 0) + (o.aim > 0 ? .1 : 0), z: b + up, alpha: Math.min(1, o.born * 4 + .2), fl: o.fl > 0 }); if (o.el) L_.wear(c, o, x, y - b - up, g.t, slowQ > 0); if (o.seen > 0 && !o.elite && !o.boss) { c.globalAlpha = Math.min(1, o.seen * 3); bar(x - 15, y - b - up - o.s * .98, 30, 4, o.hp / o.max, "#ff6b7f"); c.globalAlpha = 1; } if (o.elite) bar(x - 26, y - o.s * .98, 52, 6, o.hp / o.max, "#ffb347"); 
  }
  for (const e of g.w) if (e.pts) for (const [px, py, z, q, r, s] of e.pts) { const x = X(px), y = Y(py); c.save(); c.globalCompositeOperation = "lighter"; c.strokeStyle = WEAPON.orbit.c; for (let i = 1; i < 7; i++) { c.globalAlpha = .5 * (1 - i / 7); c.lineWidth = z * 1.7 * (1 - i * .12); c.beginPath(); c.ellipse(X(g.x), Y(g.y - 12), r, r * .86, 0, s > 0 ? q - i * .13 : q + (i - 1) * .13, s > 0 ? q - (i - 1) * .13 : q + i * .13); c.stroke(); } c.restore(); E.disc(c, x, y, z, g.t * 15 * s + q, WEAPON.orbit.c); }
  for (const s of g.shots) { const x = X(s.x), y = Y(s.y) - (s.z || 0); const an = Math.atan2(s.vy, s.vx); if (s.k === "bomb") { shade(X(s.x), Y(s.y), 9); E.tail(c, x, y, s.px === undefined ? -1.2 : Math.atan2(y - s.py, x - s.px), 46, 8, s.c); s.px = x; s.py = y; continue; }
    if (s.k === "rang") { E.spin(c, x, y, s.r * 1.5, s.a * 19, s.c, s.top); continue; } if (s.k === "dot") { E.wave(c, x, y, an, s.r * (.8 + s.a * .9), s.c, s.top); continue; } E.tail(c, x, y, an, s.r * (s.top ? 6.4 : 5), s.r * .8, s.c); }
  for (const e of g.fx) {
    if (e.a < 0 || e.burn || e.beam) continue; const q = 1 - e.a, x = X(e.x), y = Y(e.y);
    if (e.els) L_.burst(c, e.els, x, y, e.r, e.a); else if (e.bolt) E.zap(c, x, y, X(e.u), Y(e.v), e.c, e.a, e.s, e.top); else if (e.blast) E.burst(c, x, y, e.r, e.c, e.a, e.s, e.top); else if (e.spark) E.star(c, x, y, e.r * .55, e.c, 8, e.s, e.a, true); else if (e.bit) E.shard(c, x, y, e.r * q, e.s + e.a * 7, e.c); else if (e.peal) E.drum(c, x, y, e.r * (1 - q ** 3), e.c, e.a, true);
    else if (e.puff) E.puff(c, x, y, e.r, e.a, e.s); else if (e.fall) { const z = (1 - e.a) * 260; E.tail(c, x + z * .35, y - z, 1.91, e.r * 1.5, e.r * .2, e.c); } else if (e.lamp) { c.globalAlpha = .3 * Math.min(1, q * 2) * Math.min(1, e.a * 14 + .3); c.fillStyle = "#120c34"; c.fillRect(0, 0, w, h); c.globalAlpha = 1; E.glow(c, x, y, w * .62, "#ff9a1c", .9 * q * q); for (let i = 0; i < 4; i++) E.lamp(c, w * (.14 + i * .24), 74, h * .95, (i % 2 ? 1 : -1) * (.5 - e.a) * 150, i % 2 ? "#ff9d1c" : "#ffca7a", .24 * Math.min(1, q * 2.5)); }
    else if (e.strike) E.strike(c, x, y, e.r, e.a); else if (e.ring) { c.globalAlpha = q; c.strokeStyle = e.c; c.lineWidth = 8 * q + 1; const r = e.r * (1 - q * q * q); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); if (e.fill) { c.globalAlpha = q * .3; c.fillStyle = e.c; c.fill(); } } c.globalAlpha = 1;
  }
  for (const e of g.hits) E.mark(c, e, X(e.x), Y(e.y));
  for (const z of g.zone) if (!z.own) E.rim(c, X(z.x), Y(z.y), z.m, Math.min(1, z.t / z.w));
  for (const e of g.tx) { const y = Y(e.y) - e.a * 26; c.globalAlpha = Math.min(1, (1 - e.a) * 2); if (e.sm) { c.font = '900 12px "Noto Sans KR",sans-serif'; c.textAlign = "center"; c.fillStyle = "#14123a"; c.fillText(e.t, X(e.x) + 1, y + 1.5); c.fillStyle = e.c; c.fillText(e.t, X(e.x), y); } else if (e.cr) txt(e.t, X(e.x), y, e.sk ? 17 : 23, e.c || "#ffe14a"); else { c.font = '900 14px "Noto Sans KR",sans-serif'; c.textAlign = "center"; c.fillStyle = "#14123a"; c.fillText(e.t, X(e.x) + 1, y + 1.5); c.fillStyle = "#fff"; c.fillText(e.t, X(e.x), y); } c.globalAlpha = 1; }
  for (const s of g.bad) { const x = X(s.x), y = Y(s.y); if (x > -40 && x < w + 40 && y > -40 && y < h + 40) E.orb(c, x, y, Math.atan2(s.vy, s.vx), s.r, s.a + s.vx); }
  g.x = ox; g.y = oy;
  // 화면 밖에 있는 우두머리와 큰 놈의 방향
  for (const f of g.foes) if (f.boss || f.elite) { const x = X(f.x), y = Y(f.y); if (x < 0 || x > w || y < 60 || y > h) { const a = Math.atan2(y - h * .52, x - w / 2); c.save(); c.translate(w / 2 + Math.cos(a) * w * .43, h * .52 + Math.sin(a) * Math.min(h * .36, w * .8)); c.rotate(a); c.fillStyle = "#14123a"; tri(15); c.fillStyle = "#ff4d7d"; tri(10); c.restore(); } }
  if (g.hurt > 0 || g.hp < g.max * .3) { const q = c.createRadialGradient(w / 2, h / 2, h * .28, w / 2, h / 2, h * .62); q.addColorStop(0, "#ff174400"); q.addColorStop(1, `rgba(255,23,68,${Math.max(g.hurt * .55, g.hp < g.max * .3 ? .22 + pu * .16 : 0)})`); c.fillStyle = q; c.fillRect(0, 0, w, h); }
  if (g.cut > 0) return cutin(g, 1 - g.cut / CUT); if (g.skc && !g.over) skillCut(g.skc); hud(g, pu); if (stick) { c.globalAlpha = .4; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(stick.x, stick.y, 44, 0, 7); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(stick.x + g.dx * 34, stick.y + g.dy * 34, 19, 0, 7); c.fill(); c.globalAlpha = 1; } else if (g.t < 6 && !g.over) txt("화면을 누른 채 끌어서 움직입니다", w / 2, h * .74, 19, "#fff");
  if (g.big) { const q = g.big.a, z = g.big.z * (q < .1 ? .6 + q * 5 : 1); c.globalAlpha = q > .7 ? (1 - q) / .3 : 1; txt(g.big.t, w / 2, h * .3, z, g.big.col); c.globalAlpha = 1; }
}
// 스킬 컷: 일반은 작은 조각, 희귀는 넓은 조각, 영웅은 가로 띠, 전설은 화면 전체
const deep = (g, a) => ["#26324a", "#12305e", "#3a1a63", "#5c3606"][g] + a;
function skillCut(K) {
  const { e, g } = K, p = K.t / K.T, inn = 1 - (1 - Math.min(1, K.t / .16)) ** 3, out = Math.max(0, (p - .82) / .18) ** 2, v = inn * (1 - out), col = TINT(g), W = [172, 232, w + 20, w + 20][g], hh = [66, 84, 118, 214][g], y = g === 3 ? h * .36 : h * .27, sk = hh * .22, x0 = g > 1 ? -10 : -W * (1 - v) - 4, px = [78, 104, 158, 262][g];
  if (g > 1) { c.globalAlpha = v * (g === 3 ? .72 : .3); c.fillStyle = "#0c0932"; c.fillRect(0, 0, w, h); c.globalAlpha = 1; } const H2 = g > 1 ? hh * v : hh; if (H2 < 4) return;
  c.save(); c.beginPath(); c.moveTo(x0, y - H2 / 2 + (g > 1 ? sk : 0)); c.lineTo(x0 + W + (g > 1 ? 0 : sk), y - H2 / 2 - (g > 1 ? sk : 0)); c.lineTo(x0 + W, y + H2 / 2 - (g > 1 ? sk : 0)); c.lineTo(x0, y + H2 / 2 + (g > 1 ? sk : 0)); c.closePath(); const q = c.createLinearGradient(x0, 0, x0 + W, 0); q.addColorStop(0, deep(g, "f5")); q.addColorStop(.42, deep(g, "f5")); q.addColorStop(1, deep(g, g > 1 ? "e0" : "b0")); c.fillStyle = q; c.fill(); c.save(); c.clip();
  const X0 = g > 1 ? w * (g === 3 ? .27 : .23) - (1 - inn) * w * .5 + K.t * 12 : x0 + W * .24; if (g === 3) E.halo(c, X0, y, 210, 230, col, 2, .75 * v, K.t); else { c.globalAlpha = .16; c.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { const s = ((i * .23 + K.t * 1.6) % 1.2) * (W + 60) - 30; c.fillRect(x0 + W - s, y - hh / 2 + hh * (.12 + i * .19), 46 + g * 16, 2); } c.globalAlpha = 1; } if (g < 2) put(e.k, X0, y + px * .5, px, M.LEFT.has(e.k.slice(2)) ? -1 : 1, 0); c.restore(); c.strokeStyle = col; c.lineWidth = g > 1 ? 3 : 2.5; c.stroke(); c.restore();
  if (g > 1) put(e.k, X0, y + px * .46, px, M.LEFT.has(e.k.slice(2)) ? -1 : 1, 0);   // 영웅부터는 몸이 띠 밖으로 나온다
  const tx = g > 1 ? w * (g === 3 ? .74 : .68) + (1 - inn) * 60 : x0 + W * .69, z = Math.min([19, 24, 32, 38][g], (g > 1 ? w * .5 : W * .56) / Math.max(4, [...e.sk.n].length) * 1.12); c.globalAlpha = v; if (g > 0) txt(GRADES[g], tx, y - z * .95, [0, 12, 15, 18][g], col); txt(e.sk.n, tx, y + (g ? z * .22 : 0), z, "#fff"); if (g === 3 && K.fin) txt(K.fin[0], tx, y + z * 1.3, 20, col); c.globalAlpha = 1;
}
function cools(g, pu) {   // 쿨타임: 왼쪽 아래 얼굴 세 칸. 어두운 부채꼴이 걷히면 준비된 것
  const rate = 2 / I.BEAT * (g.hot ? 1.45 : 1); let i = 0; for (const e of g.w) { if (!e.sk) continue; const r = 23, x = 36 + i++ * 54, y = h - 66, v = Math.max(0, Math.min(1, e.sc / e.scm)), col = TINT(e.g || 0), rdy = v <= 0; c.fillStyle = "#14123a"; c.beginPath(); c.arc(x, y, r + 4, 0, 7); c.fill(); c.fillStyle = deep(e.g || 0, "ff"); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); put(e.k, x, y + 23, 48, M.LEFT.has(e.k.slice(2)) ? -1 : 1, 0); if (v > 0) { c.fillStyle = "#0a062688"; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r + 2, -1.571 - v * 6.283, -1.571); c.fill(); } c.restore();
    c.strokeStyle = col; c.lineWidth = rdy ? 4 : 2.5; c.globalAlpha = rdy ? .75 + pu * .25 : .8; c.beginPath(); c.arc(x, y, r + 1, 0, 7); c.stroke(); c.globalAlpha = 1; if (e.sp) { c.fillStyle = "#14123a"; c.beginPath(); c.arc(x + 17, y - 18, 7.5, 0, 7); c.fill(); c.fillStyle = "#ffe14a"; c.beginPath(); c.arc(x + 17, y - 18, 5, 0, 7); c.fill(); } if (rdy) txt("준비", x, y + 17, 13, "#fff"); else txt(Math.ceil(e.sc / rate), x, y + 1, 20, "#fff"); }
}
// 앙코르 인물 띠: 함께 싸우는 넷이 비스듬한 띠 위로 지나간다
function cutin(g, p) {
  const inn = Math.min(1, p / .2), out = Math.max(0, (p - .8) / .2), e = 1 - (1 - inn) ** 3, bh = 176 * e * (1 - out); c.fillStyle = `rgba(12,9,50,${.62 * e * (1 - out)})`; c.fillRect(0, 0, w, h); if (bh < 3) return;
  const y = h * .44, sk = 34; E.band(c, w, y, bh, sk, p);
  c.save(); c.beginPath(); c.moveTo(-9, y - bh / 2 + sk); c.lineTo(w + 9, y - bh / 2 - sk); c.lineTo(w + 9, y + bh / 2 - sk); c.lineTo(-9, y + bh / 2 + sk); c.clip();
  const T = [g.w[1], g.w[2], g.w[3], g.w[0]].filter(Boolean), sl = (1 - e) * w * .8 - p * 16; T.forEach((o, i) => { const lead = o.me, x = lead ? w * .5 : w * [.16, .84, .31][i], px = lead ? 188 : 112; put(o.k, x + sl * (i % 2 ? 1 : -1) * (lead ? 1.2 : .8), y + (lead ? 92 : 66) - (x - w / 2) * .19, px, i === 1 ? -1 : 1, 0); }); c.restore();
  txt("앙코르", w / 2 - sl * .6, y + bh / 2 - 4, 52 * Math.max(.2, e * (1 - out)), "#ffe14a");
}
const tri = r => { c.beginPath(); c.moveTo(r, 0); c.lineTo(-r * .7, r * .8); c.lineTo(-r * .7, -r * .8); c.fill(); };
function hud(g, pu) {
  const t0 = top_; bar(12, t0 + 4, w - 24, 9, g.xp / need(g.lv), "#7af0ff"); txt(`${g.lv}`, 24, t0 + 9, 20, "#fff"); const left = Math.max(0, BOSS_AT - g.t), W = w * .46;
  if (g.boss) { bar(w / 2 - W / 2 - 8, t0 + 40, W + 16, 13, g.boss.hp / g.boss.max, "#ff4d7d"); txt(g.boss.n, w / 2, t0 + 29, 17, "#ffd0dc"); } else if (!g.over) { txt(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`, w / 2, t0 + 36, 28, "#fff"); }
  bar(12, t0 + 26, w * .21, 13, g.hp / g.max, g.hp < g.max * .3 ? "#ff4d7d" : "#8dff9c"); c.font = '900 11px "Noto Sans KR",sans-serif'; c.fillStyle = "#14123a"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(`${Math.ceil(g.hp)}`, 12 + w * .105, t0 + 33); txt(`${num(g.kill)}마리`, 12, t0 + 56, 15, "#fff", "left");
  if (!g.over) cools(g, pu); const u = $("sult"); u.style.setProperty("--p", g.ult + "%"); u.classList.toggle("on", g.ult >= 100);
}
let top_ = 10, kick_ = "";
function lobby(ts) {   // 고르는 화면: 데려갈 셋이 바닥에 서 있다
  c.setTransform(dp, 0, 0, dp, 0, 0); const go = window.playState() === "play", b = go ? (window.songNow() - I.OFF) / I.BEAT : ts / 900, pu = Math.abs(Math.sin(b * Math.PI)), k = GROUND[(stage - 1) % 3], g = { x: ts / 90, y: ts / 140 }; M.tick(); floor(g.x, g.y, k); const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14123acc"); q.addColorStop(.3, "#14123a22"); q.addColorStop(.5, "#14123a66"); q.addColorStop(.75, "#14123af2"); c.fillStyle = q; c.fillRect(0, 0, w, h);
  const y = Math.min(h * .36, $("sdock").offsetTop - 22), B = BOSS[(stage - 1) % 3][0], bs = sprite(B, 170); if (bs) { c.globalAlpha = .5; c.drawImage(bs.b === 0 ? bs.a : bs.a, w / 2 - bs.w * .62, y - 60 - bs.h * .72, bs.w * 1.24, bs.h * 1.24); c.globalAlpha = 1; }
  const L = [...team()]; L.splice(1, 0, me.isle.skin); L.forEach((e, i) => { const x = w / 2 + (i - (L.length - 1) / 2) * w * .225, s = e === me.isle.skin ? 104 : 88, yy = y + (i % 3 ? 12 : 0); shade(x, yy, 27); const m = M.gait(e); alive(e, x, yy, s, { ph: ts / 1000 * 2.6 + i * 1.4, z: pu * (go ? 7 : 2) + (m.air || 0) * .5, sq: (1 - pu) * .04 }); });
}
function draw(ts) {
  if (!on) return; raf = requestAnimationFrame(draw); const dt = Math.min(.05, (ts - last) / 1000); if (dt < .008) return; last = ts; if (!w) { size(); if (!w) return; } if (!G) return lobby(ts);
  FPS.push(dt); if (FPS.length > 100) { const m = FPS.sort((a, b) => a - b)[50]; FPS.length = 0; if (m > .028 && slowQ < 2) { slowQ++; size(); } }
  const go = window.playState() === "play" && !document.hidden; $("shold").hidden = go || !!G.pick || G.over !== ""; if (keys.n) { G.dx = (keys.r || 0) - (keys.l || 0); G.dy = (keys.d || 0) - (keys.u || 0); const m = Math.hypot(G.dx, G.dy); if (m) { G.dx /= m; G.dy /= m; } } else if (!stick) G.dx = G.dy = 0;
  const K = G.skc; if (K && go && !G.pick) { K.t += dt; if (K.t >= K.T) G.skc = null; } const song = window.songNow(); if (K && K.hold > 0 && !G.over && !(G.cut > 0)) { if (go && !G.pick) K.hold -= dt; } else if (G.cut > 0) { if (go) { G.cut -= dt; if (G.cut <= 0) blast(); } } else if (G.stop > 0) G.stop -= dt; else if (go || G.over) step(dt, song); paint(song); if (G.over && G.end > 2.1) finish();
}

/* ---------- 고르는 화면 ---------- */
export function ui() {
  const run = !!G, p = window.playState() === "play"; $("v-play").classList.toggle("run", run); if (run || !S()) return; const t = top(), T = team(); stage = Math.max(1, Math.min(stage, t + 1)); const m = BOSS[(stage - 1) % 3];
  html("sstage", `<button data-s="-1" ${stage < 2 ? "disabled" : ""} aria-label="이전 단계"><i></i></button><div><b class="t">${stage}단계</b><span>${m[1]}${stage <= t ? ", 성공함" : ""}</span><span class="fav">유리한 무기: ${favOf(stage).map(t => WEAPON[t].n).join(", ")}</span></div><button data-s="1" ${stage > t ? "disabled" : ""} aria-label="다음 단계"><i class="r"></i></button>`);
  html("steam", T.map((k, i) => `<button data-k="${i}" class="${suits(k, stage) ? "fit" : ""}" style="--c:${GC(ITEMS[k][2])}"><img src="${pic(k)}" alt=""><span>${WEAPON[weaponOf(k)].n}</span><span class="sk">${skillOf(k).n}</span></button>`).join("") + `<button data-k="t" class="tr"><b class="t">훈련</b><span>음표 ${num(S().notes)}</span></button>`);
  const k = tickets(), b = $("sgo"), can = earns(); b.disabled = !k && p || banned(); b.classList.toggle("long", !free());
  b.textContent = I.frozen() ? "음표 획득 정지 중" : banned() ? "출격 정지 중" : free() ? (p ? "출격" : "노래 켜고 출격") : k ? `출격 (입장권 ${num(k)}장)` : !GUEST && !counted(now()) ? "아침 6시부터 입장권을 받습니다" : !can ? "이 방식은 입장권이 없습니다" : `${toGo()}곡 더 들으면 입장권 1장`;
}
function pickTeam(i) {
  const T = team(), L = mine().sort((x, y) => T.includes(y) - T.includes(x) || effOf(y, stage) - effOf(x, stage)); sheet(`<h2 class="t">같이 갈 몬스터</h2><p class="small">${stage}단계는 <b>${favOf(stage).map(t => WEAPON[t].n).join(", ")}</b> 몬스터의 힘이 1.5배입니다.<br>모은 몬스터 ${dex()}종, 모든 공격 +${dex()}%</p><button class="btn t blue" data-auto>가장 강한 셋으로</button><div class="mons">${L.map(k => `<button data-m="${k}" class="${T[i] === k ? "on" : T.includes(k) ? "in" : ""}" style="--c:${GC(ITEMS[k][2])}"><img src="${pic(k)}" alt=""><b>${ITEMS[k][1]}</b><span>${WEAPON[weaponOf(k)].n}</span><span class="sk">${skillOf(k).n}</span><em>힘 ${Math.round(effOf(k, stage) * 100)}${suits(k, stage) ? " (1.5배)" : ""}</em></button>`).join("")}</div><button class="quiet" data-x>닫기</button>`);
  window.onSheet = b => { if (b && "auto" in b.dataset) { S().team = mine().sort((x, y) => effOf(y, stage) - effOf(x, stage)).slice(0, 3); I.save(); window.onSheet = null; $("sheet").hidden = true; FX.pet(); ui(); return true; } if (!b || !b.dataset.m) return; const k = b.dataset.m, j = T.indexOf(k), v = [...T]; if (j >= 0) v[j] = v[i]; v[i] = k; S().team = v.filter(Boolean); I.save(); window.onSheet = null; $("sheet").hidden = true; FX.pet(); ui(); return true; };
}
function train() {
  const draw = () => { const s = S(), v = s.tr ||= {}; sheet(`<h2 class="t">훈련</h2><p class="small">올린 능력은 다음 출격에도 그대로입니다.<br>가진 음표 ${num(s.notes)}개</p><div class="train">${Object.entries(TRAIN).map(([k, [n, p]]) => { const l = v[k] || 0, m = trainCost(l); return `<button data-tr="${k}" ${l >= TMAX || s.notes < m ? "disabled" : ""}><b class="t">${n} ${l}</b><span>지금 +${l * p}%</span><em>${l >= TMAX ? "끝까지 올림" : `음표 ${num(m)}개로 +${p}%`}</em></button>`; }).join("")}</div><button class="quiet" data-x>닫기</button>`); window.onSheet = b => { if (!b || !b.dataset.tr) return; const k = b.dataset.tr, m = trainCost(v[k] || 0); if (s.notes < m) return true; s.notes -= m; v[k] = (v[k] || 0) + 1; I.save(); FX.rise(Math.min(5, Math.floor(v[k] / 3))); draw(); ui(); return true; }; }; draw();
}
export function size() { if (!cv || !cv.clientWidth) return; w = cv.clientWidth; h = cv.clientHeight; const d = Math.min([2, 1.5, 1][slowQ], devicePixelRatio || 1); if (d !== dp) { dp = d; spr.clear(); M.reset(); } cv.width = w * dp; cv.height = h * dp; const q = $("ssafe"); top_ = q ? q.offsetHeight + 8 : 10; }
function wire() {
  cv = $("sg"); c = cv.getContext("2d", { alpha: false }); cv.addEventListener("pointerdown", e => { wake(); if (!G || stick) return; cv.setPointerCapture?.(e.pointerId); const b = cv.getBoundingClientRect(); stick = { id: e.pointerId, x: e.clientX - b.left, y: e.clientY - b.top }; e.preventDefault(); });
  cv.addEventListener("pointermove", e => { if (!stick || stick.id !== e.pointerId || !G) return; const b = cv.getBoundingClientRect(), x = e.clientX - b.left - stick.x, y = e.clientY - b.top - stick.y, d = Math.hypot(x, y); if (d < 7) { G.dx = G.dy = 0; return; } const m = Math.min(1, d / 34); G.dx = x / d * m; G.dy = y / d * m; if (d > 62) { stick.x += x / d * (d - 62); stick.y += y / d * (d - 62); } });
  for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, e => { if (stick && stick.id === e.pointerId) { stick = null; if (G) G.dx = G.dy = 0; } }); addEventListener("resize", () => on && size());
  const K = { arrowleft: "l", a: "l", arrowright: "r", d: "r", arrowup: "u", w: "u", arrowdown: "d", s: "d" }; addEventListener("keydown", e => { const k = K[e.key.toLowerCase()]; if (!on || !G) return; if (k) { keys[k] = 1; keys.n = 1; e.preventDefault(); } if (e.key === " ") { ult(); e.preventDefault(); } if (G.pick && "123".includes(e.key)) $("cards").querySelector(`[data-c="${e.key - 1}"]`)?.click(); }); addEventListener("keyup", e => { const k = K[e.key.toLowerCase()]; if (k) { keys[k] = 0; if (!keys.l && !keys.r && !keys.u && !keys.d) { keys.n = 0; if (G) G.dx = G.dy = 0; } } });
  $("cards").onclick = e => { const b = e.target.closest("[data-c]"); if (!b || !G || !G.pick) return; const o = G.pick[+b.dataset.c]; FX.pet(); $("cards").hidden = true; take(o); G.inv = Math.max(G.inv, .7); if (o.e && o.e.lv === 5) { say(`${WEAPON[o.e.t].n} 완성`, WEAPON[o.e.t].c, 34); FX.up(); } if (o.s) { say(o.s.sk.u[0], o.s.sk.c, 36); FX.up(); } };
  $("sult").onpointerdown = e => { e.preventDefault(); wake(); ult(); }; $("sgo").onclick = () => { wake(); if (tickets()) begin(stage); else if (window.playState() !== "play") $("play").click(); }; $("sstage").onclick = e => { const b = e.target.closest("button"); if (b) { stage += +b.dataset.s; FX.tap(); ui(); } };
  $("steam").onclick = e => { const b = e.target.closest("button"); if (!b) return; wake(); b.dataset.k === "t" ? train() : pickTeam(+b.dataset.k); }; $("sres").onclick = e => { const b = e.target.closest("button"); if (!b) return; $("sres").hidden = true; if (b.dataset.r === "go") begin(stage); };
  $("squit").onclick = () => { if (G) { G.over = "lose"; finish(); } }; $("sback").onclick = () => $("play").click(); stage = top() + 1;
}
export function show() { on = true; if (!cv) wire(); if (S() && !G) stage = Math.min(stage, top() + 1); for (const k of ["blob", "bat", "rock", "spit", "dash", "nest"]) im("e_" + k); I.encBtn(); if (G) document.body.classList.add("hunt"); requestAnimationFrame(size); ui(); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(draw); }
export function hide() { on = false; cancelAnimationFrame(raf); stick = null; document.body.classList.remove("hunt"); }
export const resume = () => {}, songEnd = () => {};
export { skillOf }; export const tierText = k => { const g = ITEMS[k][2], t = tierOf(k, g, weaponOf(k)); return t && [["", "여운", "마무리", "필살기"][g], t[0], t[1]]; };
export const elemText = k => L_.EL[L_.elemOf(k)];
export const debug = { H, cast, L_, noel: v => { NOEL = v; }, get EL() { return EL; }, off: v => { if (v) for (const e of G.w) delete e.sk; },  WEAPON, blast, cut: v => { G.cut = v; }, get G() { return G; }, set G(v) { G = v; }, begin, step, take, ult, fire, size, need, paint: () => paint(window.songNow()), dim: (a, b) => { w = a; h = b; }, finish };
