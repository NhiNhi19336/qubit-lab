// node trang.js <hạt> <số bài> <tệp ra>: đóng gói bài thử thành một trang chạy trong Chrome trên card thật
"use strict";
const fs = require("fs"), S = require("./sinh.js"), { mau } = require("./so.js"), [h, k, ra] = process.argv.slice(2), v = S.vao(), B = [];
for (let i = +h; B.length < +k; i++) { const c = S.sinh(i), w = S.wgsl(c); if (w.length > 9000) continue; B.push({ h: i, w, k: mau(c, v) }); }
fs.writeFileSync(ra, fs.readFileSync(__dirname + "/khung.html", "utf8").replace("{{LOI}}", () => fs.readFileSync(__dirname + "/loi.js", "utf8")).replace("{{DU_LIEU}}", () => JSON.stringify({ vao: [...v], bai: B }).replace(/</g, "\\u003c")));
