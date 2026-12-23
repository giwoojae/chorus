// 파일 하나를 학생용 열쇠로 잠가 snd/에 넣는다. 사용: node packone.mjs <주소 파일> <파일> <이름>
import fs from "node:fs"; import crypto from "node:crypto";
const [, , addr, f, name] = process.argv, k = Buffer.from(fs.readFileSync(addr, "utf8").match(/#k=([\w-]+)/)[1], "base64url"), iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-128-gcm", k, iv);
fs.writeFileSync(new URL("../snd/" + name + ".bin", import.meta.url), Buffer.concat([iv, c.update(fs.readFileSync(f)), c.final(), c.getAuthTag()])); console.log("잠금", name);
