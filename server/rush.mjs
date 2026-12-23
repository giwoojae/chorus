// 실제 서버에 22명이 동시에 요청할 때 걸리는 시간. 읽기 요청만 보낸다. 사용: node server/rush.mjs <주소 파일>
import fs from "node:fs"; import crypto from "node:crypto";
const k = fs.readFileSync(process.argv[2], "utf8").match(/#k=([\w-]+)/)[1], c = crypto.createHash("sha256").update("cls" + k).digest("hex"), api = fs.readFileSync(new URL("../config.js", import.meta.url), "utf8").match(/"api":"([^"]+)"/)[1];
const r = await Promise.all(Array.from({ length: 22 }, async () => { const t = Date.now(); let ok; try { const x = await (await fetch(api, { method: "POST", signal: AbortSignal.timeout(50000), body: JSON.stringify({ a: "names", c }) })).json(); ok = x.ok ? "ok" : x.busy ? "busy" : "bad"; } catch (e) { ok = "끊김"; } return [ok, Date.now() - t]; }));
const n = {}; r.forEach(x => n[x[0]] = (n[x[0]] || 0) + 1); const ms = r.map(x => x[1]).sort((a, b) => a - b); console.log(n, "가운데", ms[11], "가장 느림", ms[21]);
