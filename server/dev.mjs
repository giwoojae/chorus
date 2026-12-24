// 시험용 서버: 가짜 학생 22명과 가짜 시트로 사이트를 그대로 돌린다. 사용: node server/dev.mjs <주소 파일> [시각을 옮길 시간(h)]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { pathToFileURL } from "node:url";
const { boot } = await import(process.env.SRV ? pathToFileURL(path.join(process.env.SRV, "server/mock.mjs")) : "./mock.mjs");   // SRV: 다른 판의 서버 코드를 쓸 때
const T = fs.readFileSync(process.argv[2], "utf8"), k = T.match(/#k=([\w-]+)/)[1], p = T.match(/#p=([\w-]+)/)[1], sh = s => crypto.createHash("sha256").update(s).digest("hex");
const add = +(process.argv[3] || 0) * 3600e3, clk = { x: 0, now() { return Date.now() + add + this.x; } }, s = boot(clk), A = sh("admin" + p), C = sh("cls" + k);
s.call({ a: "setup", admin: A, cls: C }); s.call({ a: "t_roster", admin: A, list: Array.from({ length: 22 }, (_, i) => [String(9001 + i), "학생" + String(i + 1).padStart(2, "0")]) });
clk.x -= 40 * 250e3; const S = s.book.getSheetByName("학생");
for (let i = 1; i < 16; i++) { const id = String(9001 + i), tok = s.call({ a: "login", c: C, id, pin: "1234" }).tok, x0 = clk.x; for (let n = 0; n < (i * 7) % 24; n++) { clk.x += 250e3; s.call({ a: "plays", c: C, id, tok, plays: [{ u: "z" + n, part: ["up", "main", "down"][(n + i) % 3], mode: "clear", ago: 0 }] }); } clk.x = x0;
  s.call({ a: "isle", c: C, id, tok, skin: ["s_a", "s_b", "s_c"][i % 3], put: [] }); }
clk.x = 0;
const own = Object.fromEntries(["m_dragon", "m_hamster", "m_penguin", "m_cat", "h_cottage", "h_stage", "d_apple", "d_palm", "d_pond", "d_flower", "s_dj", "s_wizard"].map(x => [x, 1]));
s.call({ a: "login", c: C, id: "9004", pin: "1234" }); Object.assign(S.d[4], { 7: "2350", 8: JSON.stringify({ own, shard: 65, pity: 11, opened: 1 }), 9: JSON.stringify({ skin: "s_dj", at: [470, 640], put: [["h_stage", 640, 420, 0], ["h_cottage", 300, 400, 0], ["d_apple", 160, 500, 0], ["d_palm", 860, 520, 0], ["d_pond", 720, 610, 0], ["m_dragon", 300, 590, 0], ["m_hamster", 580, 560, 0], ["m_penguin", 420, 480, 0], ["d_flower", 200, 620, 0]] }) });
const M = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", webp: "image/webp" }, root = path.resolve(process.env.SITE || path.join(import.meta.dirname, "..")), PORT = +process.env.PORT || 4617;   // SITE: 다른 판의 화면 파일을 볼 때
http.createServer((q, r) => {
  const u = new URL(q.url, "http://x"); if (u.pathname === "/api") { let b = ""; q.on("data", d => b += d); return q.on("end", () => { r.setHeader("Content-Type", "application/json"); r.end(JSON.stringify(s.call(JSON.parse(b)))); }); }
  if (u.pathname === "/up") { const c = []; q.on("data", d => c.push(d)); return q.on("end", () => { fs.writeFileSync(path.join(root, "img", path.basename(u.searchParams.get("n"))), Buffer.concat(c)); r.end("ok"); }); }   // 배경 미리보기 그림 저장(시험용)
  if (u.pathname === "/dev") { r.setHeader("Content-Type", M.html); return r.end(`<script>localStorage.clear();localStorage.chorus_k=${JSON.stringify(JSON.stringify(k))};localStorage.chorus_p=${JSON.stringify(JSON.stringify(p))};location="/${u.searchParams.get("to") || ""}"</script>`); }
  const f = path.join(root, u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  r.setHeader("Content-Type", M[path.extname(f).slice(1)] || "application/octet-stream"); r.setHeader("Cache-Control", "no-store"); r.setHeader("Content-Length", fs.statSync(f).size); fs.createReadStream(f).pipe(r);
}).listen(PORT, "localhost", () => console.log("준비됨 " + PORT));
