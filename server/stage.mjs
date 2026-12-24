// 테스트 월드 만들기(선생님 전용): 지금 작업 중인 판을 test/ 폴더에 따로 둔다. 사용: node server/stage.mjs <주소 파일>
// 내용을 선생님 열쇠로 잠가 두므로, 주소를 알아도 열쇠가 없으면 열리지 않고 파일을 받아도 읽을 수 없다. 학생 기록과 서버에는 닿지 않는다
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const root = path.join(import.meta.dirname, ".."), out = path.join(root, "test"), rd = f => fs.readFileSync(path.join(root, f), "utf8"), T = fs.readFileSync(process.argv[2], "utf8"), key = c => T.match(new RegExp("#" + c + "=([\\w-]+)"))[1];
let h = rd("index.html").replace('<meta charset="utf-8">', () => `<meta charset="utf-8"><base href="../"><script>window.TESTWORLD=${JSON.stringify(key("g"))}</script>`).replace("<title>나로월드2</title>", "<title>나로월드2 테스트 월드</title>");
h = h.replace(/<link rel="stylesheet" href="((?:app|game)\.css)\?v=\d+">/g, (_, f) => `<style>${rd(f)}</style>`).replace(/<script src="((?:config|core|rules|guest|game|app)\.js)\?v=\d+"><\/script>/g, (_, f) => `<script>${rd(f).replace(/<\/script/g, "<\\/script")}</script>`);
if (/(href|src)="(app|game|config|core|rules|guest)\.(css|js)/.test(h)) throw Error("묶이지 않은 파일이 있음");
const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", crypto.createHash("sha256").update("testworld" + key("p")).digest(), iv);
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, "world.bin"), Buffer.concat([iv, c.update(h, "utf8"), c.final(), c.getAuthTag()]));
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>선생님 전용</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#14123a;color:#fff;font:700 16px/1.6 sans-serif;text-align:center}</style></head><body><p id="m">여는 중입니다.</p><script>
(async () => {
  let p = new URLSearchParams(location.hash.slice(1)).get("p"); try { p = p || JSON.parse(localStorage.getItem("chorus_p")); } catch {}
  try {
    if (!p) throw 0; const k = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode("testworld" + p)), "AES-GCM", false, ["decrypt"]);
    const b = await (await fetch("world.bin?t=" + Date.now(), { cache: "no-store" })).arrayBuffer(), t = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, k, b.slice(12)));
    document.open(); document.write(t); document.close();
  } catch { document.getElementById("m").textContent = "선생님만 들어올 수 있습니다."; }
})();
</script></body></html>`);
console.log("test/ 만듦", Math.round(fs.statSync(path.join(out, "world.bin")).size / 1024) + "KB");
