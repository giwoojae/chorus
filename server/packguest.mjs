// 체험판 음원: 주음 한 곡과 가사를 체험용 열쇠(#g=)로 다시 잠근다. 학생용 열쇠는 들어가지 않는다. 사용: node packguest.mjs <주소 파일>
import fs from "node:fs"; import crypto from "node:crypto";
const addr = process.argv[2], T = fs.readFileSync(addr, "utf8"), k = Buffer.from(T.match(/#k=([\w-]+)/)[1], "base64url"), dir = new URL("../snd/", import.meta.url), old = T.match(/#g=([\w-]+)/);
const g = old ? Buffer.from(old[1], "base64url") : crypto.randomBytes(16);
const open = b => { const d = crypto.createDecipheriv("aes-128-gcm", k, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]); };
const lock = b => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-128-gcm", g, iv); return Buffer.concat([iv, c.update(b), c.final(), c.getAuthTag()]); };
for (const [a, b] of [["clear_main", "guest_song"], ["words", "guest_words"]]) fs.writeFileSync(new URL(b + ".bin", dir), lock(open(fs.readFileSync(new URL(a + ".bin", dir)))));
if (!old) fs.appendFileSync(addr, `\r\n\r\n게스트 체험판 (누구에게나 보내도 됨. 명단과 기록에 닿지 않음)\r\nhttps://giwoojae.github.io/chorus/#g=${g.toString("base64url")}\r\n`);
console.log("체험판 음원 잠금", old ? "기존 열쇠" : "새 열쇠");
