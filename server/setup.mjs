// 구글 서버 첫 설정과 명단 넣기. 이름은 출력하지 않는다. 사용: node server/setup.mjs <주소 파일> <명단 csv>
import fs from "node:fs"; import crypto from "node:crypto";
const T = fs.readFileSync(process.argv[2], "utf8"), key = n => T.match(new RegExp("#" + n + "=([\\w-]+)"))[1], sh = s => crypto.createHash("sha256").update(s).digest("hex");
const api = fs.readFileSync(new URL("../config.js", import.meta.url), "utf8").match(/"api":"([^"]+)"/)[1], admin = sh("admin" + key("p")), c = sh("cls" + key("k"));
const call = async (q, n = 4) => { try { return await once(q); } catch (e) { if (n < 1) throw e; console.log("다시 시도", e.cause?.code || e.message); await new Promise(r => setTimeout(r, 1500)); return call(q, n - 1); } };
const once = async q => { const t = Date.now(), x = await (await fetch(api, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(q) })).text(); let r; try { r = JSON.parse(x); } catch { throw Error("응답이 이상함: " + x.replace(/<[^>]+>/g, " ").trim().slice(0, 200)); } r.ms = Date.now() - t; return r; };
const s = await call({ a: "setup", admin, cls: c }); console.log("첫 설정", s.ok ? "됨" : s.say);
const cur = await call({ a: "t_view", admin });
if (cur.ok && !cur.all.length) {
  await call({ a: "t_roster", admin, list: [["9001", "시험용"]] }); const g = { c, id: "9001" }, l = await call({ a: "login", ...g, pin: "1234" }), k = { ...g, tok: l.tok };
  const d = await call({ a: "draw", ...k, use: "box", n: 2, u: "t1" }), i = await call({ a: "isle", ...k, skin: "s_b", put: [] }), p = await call({ a: "plays", ...k, plays: [{ u: "p1", part: "main", mode: "clear", ago: 0 }] }), w = await call({ a: "login", ...g, pin: "0000" });
  console.log("시험용 학생: 로그인", l.ok, "상자", d.got?.length, "모습", i.me?.isle.skin, "오늘 들은 곡", p.res?.[0][1], "틀린 비밀번호 거절", !w.ok, "처리 시간(ms)", [l, d, i, p].map(x => x.ms).join());
}
const rows = fs.readFileSync(process.argv[3], "utf8").replace(/^\ufeff/, "").trim().split(/\r?\n/).slice(1).map(x => x.split(",").map(y => y.trim().replace(/^"|"$/g, ""))).filter(x => x[0] && x[1]);
const r = await call({ a: "t_roster", admin, list: rows.map(x => [x[0], x[1]]) }), v = await call({ a: "names", c });
console.log("넣은 인원", r.count, "서버에 있는 인원", v.names.length, "학번", v.names[0][0] + "~" + v.names.at(-1)[0], "이름이 명단과 같은 수", v.names.filter((n, i) => n[1] === rows[i][1]).length, "비밀번호 정한 학생", v.names.filter(n => n[2]).length);
const start = ["한결", "보리", "도윤"]; console.log("기본 모습 이름과 겹치는 학생", rows.filter(x => start.some(s => x[1].includes(s))).length);
