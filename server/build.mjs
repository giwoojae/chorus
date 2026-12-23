// 구글 Apps Script에 붙여 넣을 코드 한 파일을 만든다. 사용: node server/build.mjs <저장할 곳>
import fs from "node:fs"; import { source } from "./mock.mjs"; fs.writeFileSync(process.argv[2], source()); console.log("글자 수", source().length);
