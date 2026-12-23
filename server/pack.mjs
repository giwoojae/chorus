// 음원과 가사를 학생용 주소의 열쇠(#k=)로 잠가 snd/에 넣는다. 사용: node pack.mjs <주소 파일> <음원 폴더> <가사 json>
import fs from "node:fs"; import crypto from "node:crypto";
const [, , addr, dir, lyr] = process.argv, k = Buffer.from(fs.readFileSync(addr, "utf8").match(/#k=([\w-]+)/)[1], "base64url");
const lock = b => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-128-gcm", k, iv); return Buffer.concat([iv, c.update(b), c.final(), c.getAuthTag()]); };
const T = [34.35, 41.65, 48.5, 55.75, 62, 69.2, 80.5, 83.75, 87.7, 94.35, 97.9, 101.8], V = 91.7, t = [...T, ...T.map(x => +(x + V).toFixed(2)), 203.65, 207.2, 211.15, 217.75, 221.35, 225.25];
const L = JSON.parse(fs.readFileSync(lyr, "utf8")); if (L.length !== t.length) throw Error("줄 수가 다름 " + L.length + "/" + t.length);
const out = L.map((x, i) => [t[i], x]); out.push([107.5, ""], [232, ""]); out.sort((a, b) => a[0] - b[0]);
fs.writeFileSync("snd/words.bin", lock(Buffer.from(JSON.stringify(out))));
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".mp3"))) fs.writeFileSync("snd/" + f.replace(".mp3", ".bin"), lock(fs.readFileSync(dir + "/" + f)));
console.log("잠근 파일", fs.readdirSync("snd").length);
