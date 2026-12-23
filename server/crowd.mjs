// 22명이 하루(6~24시) 동안 동시에 듣고 뽑는 상황을 시험한다: 횟수와 포인트가 하나도 새지 않는지 본다
import { boot } from "./mock.mjs"; const H = "a".repeat(64), C = "c".repeat(64); let t = Date.UTC(2026, 11, 24, 6 - 9, 1); const s = boot({ now: () => t });
s.call({ a: "setup", admin: H, cls: C }); s.call({ a: "t_roster", admin: H, list: Array.from({ length: 22 }, (_, i) => ["" + (1 + i), "학생" + (1 + i)]) });
const P = Array.from({ length: 22 }, (_, i) => ({ id: "" + (i + 1), next: t + 250e3 + Math.random() * 6e3, n: 0, spent: 0, got: 0, lost: [], tok: s.call({ a: "login", c: C, id: "" + (i + 1), pin: "1234" }).tok })); let req = 0, slow = 0;
const call = (p, q) => { req++; const a = performance.now(), r = s.call({ c: C, id: p.id, tok: p.tok, ...q }); slow = Math.max(slow, performance.now() - a); return r; };
while (t < Date.UTC(2026, 11, 24, 23 - 9, 50)) { const p = P.reduce((a, b) => a.next < b.next ? a : b); t = p.next; const pl = { u: p.id + "-" + p.n, part: ["up", "main", "down"][p.n % 3], mode: "clear", ago: 0 }; p.lost.push([pl, t]);
  if (Math.random() > .15) { const q = p.lost.map(([x, e]) => ({ ...x, ago: t - e })); let r = call(p, { a: "plays", plays: q }); if (Math.random() < .1) r = call(p, { a: "plays", plays: q }); p.lost = []; if (r.me.point >= 100 && Math.random() < .3) { const u = "d" + p.n, d = call(p, { a: "draw", use: "point", n: 1, u }); if (d.ok) { p.spent += 100; p.got++; } call(p, { a: "draw", use: "point", n: 1, u }); } }
  p.n++; p.next = t + 249.1e3 + Math.random() * 60e3; }
for (const p of P) if (p.lost.length) call(p, { a: "plays", plays: p.lost.map(([x, e]) => ({ ...x, ago: t - e })) });
t = Date.UTC(2026, 11, 24, 24 - 9, 5); const v = s.call({ a: "t_view", admin: H }).all, news = s.book.getSheetByName("포인트 내역").getDataRange().getValues().slice(1);
const bad = P.filter((p, i) => v[i].up + v[i].main + v[i].down !== p.n || v[i].point !== news.filter(r => r[1] === p.id).reduce((n, r) => n + r[4], 0) || news.filter(r => r[1] === p.id && r[4] === -100).length !== p.got);
console.log("요청", req, "들은 곡", P.reduce((n, p) => n + p.n, 0), "어긋난 학생", bad.length, "가장 느린 처리(ms)", slow.toFixed(1), "가장 긴 칸(글자)", Math.max(...s.book.getSheetByName("학생").d.flat().map(x => String(x).length)));
