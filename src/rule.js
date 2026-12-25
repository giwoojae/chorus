// 반 친구 대전의 규칙. 화면과 떨어져 있어 가상 대전으로 균형을 볼 수 있다
// 길이는 0(내 무대)~100(상대 무대), 줄은 0 위 화음, 1 주음, 2 아래 화음
import { elemOf } from "./elem.js"; import { bodyOf } from "./data.js";
export const TIME = 90, HOT = 30, MAX = 10, STAGE = 1500, FILL = 1.5, PART = 1.25, LIMIT = 12;
const KIND = { hamster: "note", cat: "note", mouse: "note", koala: "note", chick: "note", hedge: "fan", duck: "fan", phoenix: "fan", parrot: "fan", frog: "fan", corgi: "orbit", dino: "orbit", panda: "orbit", raccoon: "orbit", elephant: "ring", whale: "ring", lizard: "ring", bear: "bomb", sheep: "bolt", cheetah: "bolt", robot: "beam", unicorn: "beam", turtle: "ring", chameleon: "beam", dragon: "beam", fox: "rang", penguin: "bomb", rabbit: "rang", seal: "bomb", deer: "rang", mammoth: "ring", wolf: "rang", croc: "orbit", octo: "orbit", clam: "ring", bird: "note", cookie: "bomb", puffer: "bomb" };
// 무기마다 맡는 일. r 닿는 거리, hp와 d는 몸과 공격의 몫, cd 공격 사이, n 한 번에 맞는 수, w 퍼지는 넓이
export const ROLE = {
  note: { n: "뒤에서 맞힘", r: 23, hp: .72, d: 1.06, cd: .9, k: 1, w: 0 }, fan: { n: "여럿을 맞힘", r: 15, hp: 1.06, d: .92, cd: 1.1, k: 3, w: 9 },
  orbit: { n: "앞에서 버팀", r: 8, hp: 1.5, d: .78, cd: .8, k: 3, w: 7 }, ring: { n: "밀어내며 버팀", r: 9, hp: 1.4, d: .72, cd: 1.6, k: 5, w: 9, push: 3.5 },
  bolt: { n: "옮겨 붙음", r: 19, hp: .84, d: .8, cd: 1.2, k: 3, w: 16 }, bomb: { n: "모이면 터뜨림", r: 25, hp: .7, d: .76, cd: 1.9, k: 6, w: 8 },
  beam: { n: "한 줄을 뚫음", r: 23, hp: .8, d: .8, cd: 1.6, k: 9, w: 23 }, rang: { n: "빠르게 벰", r: 12, hp: 1.14, d: 1.02, cd: .8, k: 2, w: 6 }
};
export const roleOf = k => KIND[k.slice(2)] || "note";
export const cost = (k, g) => [2, 3, 5, 7][g] + (g < 2 && bodyOf(k) > 1.22 ? 1 : 0);
// 값마다의 힘. 비싼 한 마리는 힘이 한곳에 모여 값보다 세지므로 값 하나의 몫을 줄인다(bal2.mjs로 잰다)
export const POW = { 2: 1.39, 3: 1.12, 4: 1.05, 5: .955, 7: .83 }, GP = [1.03, 1.06, 1, 1], SELF = { croc: .93, octo: 1, elephant: .97, deer: .97, wolf: .97, fox: .98, rabbit: .97, cat: 1.05, parrot: 1.05, panda: 1.03, lizard: 1.07, clam: 1.05, turtle: 1.03, cheetah: 1.05, sheep: 1.03, chameleon: 1.04, bear: 1.03, robot: 1.02 };
export function stat(k, g) {
  const t = roleOf(k), R = ROLE[t], c = cost(k, g), b = Math.min(1.35, Math.max(.8, bodyOf(k) / 1.2)), e = c * POW[c] * GP[g] * (SELF[k.slice(2)] || 1);
  return { k, g, t, c, el: elemOf(k), hp: Math.round(58 * e * R.hp * b ** .6), d: 8.6 * e * R.d * R.cd / b ** .3, cd: R.cd, r: R.r, v: 12.5 / b ** .8 * (R.r < 13 ? 1.12 : 1), sk: [9, 9, 8, 8][g] };
}
export const SK = [{ m: 1.7, r: 9 }, { m: 1.9, r: 13 }, { m: 1.45, r: 16 }, { m: 1.5, r: 18, all: .35 }];   // 등급별 스킬: 전설은 세 줄을 모두 때린다

export function make(A, B, { pa = 1, pb = 1, rnd = Math.random } = {}) {
  const side = (d, p) => ({ deck: d.map(([k, g]) => ({ ...stat(k, g), wait: 0 })), en: 5, hp: STAGE, part: p, cd: 0, dmg: {}, out: 0 });
  return { t: 0, s: [side(A, pa), side(B, pb)], u: [], ev: [], late: [], over: null, id: 0, rnd };
}
export function can(G, s, i) { const S = G.s[s], c = S.deck[i]; return !G.over && c && c.wait <= 0 && S.en >= c.c && G.u.filter(u => u.s === s).length < LIMIT; }
export function drop(G, s, i, lane) {
  if (!can(G, s, i)) return null; const S = G.s[s], c = S.deck[i]; S.en -= c.c; c.wait = 1 + c.c * .75; S.out++;
  const u = { ...c, id: ++G.id, s, lane, x: s ? 95 : 5, max: c.hp, a: .35, sc: c.sk * .7, stun: .45, slow: 0, burn: null, ven: null, mark: null, dim: 0, fl: 0, ph: G.rnd() * 6, o: ((S.out % 3) - 1) * .5 + (G.rnd() - .5) * .2, age: 0 }; G.u.push(u); G.ev.push({ e: "in", u }); return u;
}
const dir = u => u.s ? -1 : 1, foes = (G, u, l = u.lane) => G.u.filter(f => f.s !== u.s && f.lane === l && f.hp > 0);
function hurt(G, f, d, from, how) { if (f.hp <= 0) return; if (f.dim > 0) d *= 1.15; f.hp -= d; f.fl = .12; if (from) G.s[from.s].dmg[from.k] = (G.s[from.s].dmg[from.k] || 0) + d; G.ev.push({ e: "hit", f, d, how, from }); if (f.hp <= 0) { G.ev.push({ e: "die", u: f }); if (f.ven) for (const q of G.u) if (q !== f && q.s === f.s && q.lane === f.lane && Math.abs(q.x - f.x) < 14 && q.hp > 0) q.ven = { ...f.ven, t: 3 }; } }
function push(G, f, n) { f.x += (f.s ? 1 : -1) * n / Math.max(1, f.c / 3.5); f.x = Math.min(96, Math.max(4, f.x)); }
function touch(G, u, f, p) {
  const e = u.el; if (f.hp <= 0) return; f.elt = { k: e, t: 1.6 };
  if (e === "fire") f.burn = { t: 3, d: p * .16, by: u }; else if (e === "ice") { f.slow = 2.5; if (u.g > 1) f.stun = Math.max(f.stun, .7); } else if (e === "dark") f.mark = { t: 1.4, d: p * .5, by: u }; else if (e === "light") f.dim = 3;
  else if (e === "wind") push(G, f, 9); else if (e === "venom") f.ven = { t: 4, d: p * .12, by: u }; else if (e === "bolt") { const q = foes(G, f.s ? { s: 0, lane: f.lane } : { s: 1, lane: f.lane }).filter(z => z !== f).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0]; if (q) { hurt(G, q, p * .35, u, "bolt"); G.ev.push({ e: "arc", a: f, b: q }); } }
}
const later = (G, t, f) => G.late.push({ t, f });
function stageHit(G, u, d) { const S = G.s[1 - u.s]; S.hp = Math.max(0, S.hp - d); G.s[u.s].dmg[u.k] = (G.s[u.s].dmg[u.k] || 0) + d; G.ev.push({ e: "stage", s: 1 - u.s, d, u }); }
export function step(G, dt) {
  if (G.over) return; G.t += dt; const hot = G.t > TIME - HOT;
  for (const L of G.late) L.t -= dt; const go = G.late.filter(L => L.t <= 0); G.late = G.late.filter(L => L.t > 0); for (const L of go) L.f();
  for (const S of G.s) { S.en = Math.min(MAX, S.en + dt / FILL * (hot ? 2 : 1)); for (const c of S.deck) c.wait = Math.max(0, c.wait - dt); }
  for (const u of G.u) { if (u.hp <= 0) continue; u.age += dt; u.fl -= dt; if (u.elt && (u.elt.t -= dt) <= 0) u.elt = null; u.slow = Math.max(0, u.slow - dt); u.dim = Math.max(0, u.dim - dt);
    for (const n of ["burn", "ven"]) { const z = u[n]; if (z) { z.t -= dt; z.n = (z.n ?? .5) - dt; if (z.n <= 0) { z.n = .5; hurt(G, u, z.d, z.by, n); } if (z.t <= 0) u[n] = null; } }
    if (u.mark && (u.mark.t -= dt) <= 0) { const z = u.mark; u.mark = null; G.ev.push({ e: "pop", u }); for (const q of G.u) if (q.s === u.s && q.lane === u.lane && q.hp > 0 && Math.abs(q.x - u.x) < 9) hurt(G, q, z.d, z.by, "dark"); }
    if (u.hp <= 0) continue; if (u.stun > 0) { u.stun -= dt; u.go = 0; continue; }
    const k = u.slow > 0 ? .5 : 1, D = dir(u), pw = (G.s[u.s].part === u.lane ? PART : 1) * (u.dim > 0 ? .7 : 1); u.a -= dt * k;
    const L = foes(G, u).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x)), f = L[0], gap = f ? Math.abs(f.x - u.x) : 999, end = u.s ? u.x - 3 : 97 - u.x, at = f && gap <= u.r + 1, st = !at && end <= u.r;
    if (at || st) { u.sc -= dt * k; u.go = 0;
      if (u.sc <= 0 && at) { u.sc = u.sk; u.a = Math.max(u.a, .7); const z = SK[u.g], p = u.d / u.cd * 1.6 * z.m * pw, X = f.x; G.ev.push({ e: "skill", u, x: X, r: z.r, all: z.all }); later(G, .3, () => { for (const q of G.u) if (q.s !== u.s && q.hp > 0 && (z.all || q.lane === u.lane) && Math.abs(q.x - X) <= z.r) { const pp = p * (q.lane === u.lane ? 1 : z.all); hurt(G, q, pp, u, "skill"); touch(G, u, q, pp); } G.ev.push({ e: "boom", u, x: X, r: z.r, all: z.all }); }); continue; }
      if (u.a <= 0) { u.a = u.cd; const R = ROLE[u.t], p = u.d * pw, tm = u.r > 13 ? .22 : .08; u.pop = 1;
        if (at) { const X = f.x; G.ev.push({ e: "shot", u, f, tm }); later(G, tm, () => { const T = u.t === "beam" ? foes(G, u).filter(q => (q.x - u.x) * D > -2 && Math.abs(q.x - u.x) <= u.r + 6) : [...(f.hp > 0 ? [f] : []), ...foes(G, u).filter(q => q !== f && Math.abs(q.x - X) <= R.w)]; T.slice(0, R.k).forEach((q, i) => { hurt(G, q, p * (i ? .7 : 1), u, u.t); if (R.push && q.hp > 0) push(G, q, R.push); }); }); }
        else { G.ev.push({ e: "shot", u, st: 1, tm }); later(G, tm, () => stageHit(G, u, p * 1.6)); } }
    } else if (!f || gap > 5) { const m = G.u.some(q => q !== u && q.s === u.s && q.lane === u.lane && q.hp > 0 && (q.x - u.x) * D > 0 && (q.x - u.x) * D < 7 && !q.go) ? .22 : 1; u.x += D * u.v * k * m * dt; u.go = 1; } else u.go = 0;   // 앞에 선 우리 편이 있으면 바짝 붙지 않는다
  }
  for (const s of [0, 1]) { const S = G.s[s]; S.cd -= dt; if (S.cd <= 0) { const f = G.u.filter(u => u.s !== s && u.hp > 0 && (s ? 97 - u.x : u.x - 3) < 26).sort((a, b) => s ? b.x - a.x : a.x - b.x)[0]; if (f) { S.cd = 1; G.ev.push({ e: "guard", s, f }); later(G, .2, () => hurt(G, f, 17, null, "guard")); } } }   // 무대도 가까이 온 상대를 스스로 막는다
  G.u = G.u.filter(u => u.hp > 0);
  if (G.s[0].hp <= 0 || G.s[1].hp <= 0 || G.t >= TIME) { const [a, b] = G.s.map(S => S.hp); G.over = { win: a === b ? -1 : a > b ? 0 : 1, a, b }; G.ev.push({ e: "over" }); }
}
// 친구의 편성을 대신 움직인다. skill 0~1: 낮을수록 엉뚱한 줄에 내고 늦게 막는다
export function brain(G, s, o, dt) {
  o.t = (o.t ?? 1) - dt; if (o.t > 0 || G.over) return; o.t = .3 + G.rnd() * (2.4 - 2.2 * o.skill); const S = G.s[s], mine = [0, 0, 0], his = [0, 0, 0], near = [0, 0, 0], tank = [0, 0, 0];
  for (const u of G.u) { const p = u.c * u.hp / u.max; if (u.s === s) { mine[u.lane] += p; if (u.r < 13) tank[u.lane]++; } else { his[u.lane] += p; near[u.lane] = Math.max(near[u.lane], (s ? u.x : 100 - u.x) / 100); } }
  if (o.want == null || S.deck[o.want].wait > 4) { const w = S.deck.map((c, i) => [c.wait > 3 ? -1 : G.rnd(), i]).sort((a, b) => b[0] - a[0])[0]; o.want = w[1]; }   // 다음에 낼 몬스터를 정해 두고 기운을 모은다. 비싼 몬스터도 제때 나온다
  const L = S.deck.map((c, i) => i).filter(i => can(G, s, i)); if (!L.length) return; const dumb = G.rnd() > .3 + o.skill * .7;
  const risk = [0, 1, 2].map(l => (his[l] - mine[l]) * (near[l] > .45 ? 1 : .35)), worst = risk.indexOf(Math.max(...risk)); let l, pool = L;
  if (dumb) l = Math.floor(G.rnd() * 3);
  else if (risk[worst] > 1) { l = worst; const need = risk[l]; if (!can(G, s, o.want) && near[l] < .35 + .25 * o.skill) return; pool = can(G, s, o.want) ? [o.want] : L.filter(i => S.deck[i].c <= Math.max(3, need + 2.5)); if (!pool.length) pool = L; }   // 막을 만큼만 쓴다
  else { if (!can(G, s, o.want) || S.en < (G.t > TIME - HOT ? 5 : 8.5 - 2 * o.skill)) return; pool = [o.want]; const v = q => (mine[q] - his[q]) + (q === S.part ? 2 : 0) + G.rnd(); l = [0, 1, 2].sort((a, b) => v(b) - v(a))[0]; }   // 모았다가 앞선 줄을 민다
  const v = i => { const c = S.deck[i], front = c.r < 13; return (tank[l] ? (front ? 0 : 2) : front ? 2 : 0) + c.c * .25 + G.rnd() * 1.5; };
  const i = pool.sort((a, b) => v(b) - v(a))[0]; if (drop(G, s, i, l) && i === o.want) o.want = null;
}
