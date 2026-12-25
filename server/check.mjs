// 패치 점검 한 번에: 새 판과 지금 올라가 있는 판(origin/main)을 똑같이 눌러 보고 견준다. 사용: node server/check.mjs <주소 파일> [견줄 커밋] [시각을 옮길 시간(h)]
import { spawn, execFileSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const [, , file, base = "origin/main", h = "0"] = process.argv, here = import.meta.dirname, root = path.join(here, ".."), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "chorus-old-")), git = (...a) => execFileSync("git", ["-C", root, ...a]);
const run = (args, env = {}) => new Promise(r => { let o = ""; const c = spawn(process.execPath, args, { env: { ...process.env, ...env } }); c.stdout.on("data", d => o += d); c.stderr.on("data", d => o += d); c.on("close", k => r({ k, o })); });
git("archive", "-o", path.join(tmp, "o.tar"), base); execFileSync("tar", ["-xf", "o.tar"], { cwd: tmp }); if (fs.existsSync(path.join(root, "song.mp3"))) fs.copyFileSync(path.join(root, "song.mp3"), path.join(tmp, "song.mp3"));
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? "통과" : "걸림", t); }, touch = path.join(here, "touch.mjs"), S = n => path.join(tmp, n + ".json");
const b = await run([path.join(root, "src", "build.mjs")]); say(!b.k, "묶기 " + b.o.trim());
const T = (n, port, env = {}, hh = h) => run([touch, file, hh], { PORT: port, SNAP: S(n), ...env }), old = { SITE: tmp, SRV: tmp }, soon = String(+h + 24);
// 두 화면씩 돌린다. 네 화면을 한꺼번에 돌리면 컴퓨터가 느려져 노래가 3.5초 안에 켜지지 않고, 없는 오류가 걸린다(2.2, 2.2.1에서 겪음)
const [t, a1, a2] = await Promise.all([run([path.join(here, "test.mjs")]), T("new1", 4617, { PART: "main" }), T("new2", 4618, { PART: "song" })]);
const [z1, z2] = await Promise.all([T("old1", 4619, { PART: "main", ...old }), T("old2", 4620, { PART: "song", ...old })]);
const [m, d2] = await Promise.all([T("mix", 4621, { PART: "main", SITE: tmp }, soon), T("day2", 4623, { PART: "song" }, soon)]);   // 옛 화면을 켜 둔 학생이 새 서버를 만날 때, 하루 뒤의 새 판
const [d1, du] = await Promise.all([T("day1", 4622, { PART: "main" }, soon), T("duel", 4624, { PART: "duel" })]);
const show = r => { if (r.k) console.log(r.o.split("\n").filter(l => /^걸림|Error/.test(l)).join("\n")); }, get = n => { try { return JSON.parse(fs.readFileSync(S(n), "utf8")); } catch { return { res: {}, snap: {} }; } }, both = (x, y) => ({ res: { ...y.res, ...x.res, "화면 오류 없음": x.res["화면 오류 없음"] && y.res["화면 오류 없음"] }, snap: { ...y.snap, ...x.snap } });
say(!t.k, "서버 시험 " + (t.o.match(/(ℹ|#) (pass|fail) \d+/g) || []).join(", ")); if (t.k) console.log(t.o.split("\n").filter(l => /not ok|✖/.test(l)).join("\n"));
for (const [r, nm] of [[a1, "새 판: 화면, 뽑기, 게스트"], [a2, "새 판: 노래, 출격"], [d1, "하루 뒤 새 판: 화면, 뽑기, 게스트"], [d2, "하루 뒤 새 판: 노래, 출격"], [du, "새 판: 대전"]]) { say(!r.k, nm); show(r); }
const N = both(get("new1"), get("new2")), O = both(get("old1"), get("old2")), M = get("mix"), lost = (o, n) => Object.keys(o.res).filter(k => o.res[k] && !n.res[k]);
if (!Object.keys(O.res).length || !O.res["로그인"]) say(false, "올라가 있는 판을 눌러 보지 못함\n" + z1.o.slice(-400) + z2.o.slice(-400)); else {
  const l = lost(O, N); say(!l.length, "잘 되던 것이 안 됨: " + (l.join(", ") || "없음"));
  const dd = get("day1").res, x = lost(get("old1"), M).filter(k => k in M.res || k in dd);   // 하루짜리 선물처럼 그날에만 있는 단계는 같은 날의 새 화면에도 없으므로 뺀다
  say(!x.length, "옛 화면이 새 서버를 만나 안 됨: " + (x.join(", ") || "없음"));
  const was = Object.keys(O.res).filter(k => !O.res[k]); if (was.length) console.log("참고 올라가 있는 판에서도 걸리는 것:", was.join(", "));
  for (const v of new Set([...Object.keys(N.snap), ...Object.keys(O.snap)])) { const o = O.snap[v] || {}, m = N.snap[v] || {}, d = [...new Set([...Object.keys(o), ...Object.keys(m)])].filter(k => !o[k] || !m[k] || o[k].some((x, i) => Math.abs(x - m[k][i]) > 6)).map(k => !o[k] ? k + "(새로 생김)" : !m[k] ? k + "(없어짐)" : `${k}(${o[k]} → ${m[k]})`); console.log(d.length ? "확인" : "같음", v + " 화면 자리", d.join(", ")); }
}
const nw = String(git("ls-files", "--others", "--exclude-standard")).trim(); if (nw) console.log("확인 커밋에 아직 없는 파일(빠뜨리면 학생 사이트에서 깨짐):", nw.split("\n").join(", "));
fs.rmSync(tmp, { recursive: true, force: true }); console.log(bad ? `걸린 것 ${bad}개. 올리지 않는다` : "모두 통과. '확인'이 나온 것은 일부러 바꾼 것인지 본다"); process.exit(bad ? 1 : 0);
