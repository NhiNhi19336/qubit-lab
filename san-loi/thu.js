// Chạy vài tệp .lenh trên các máy: node thu.js <máy,máy> <tệp.lenh...>. In kết quả từng máy cạnh nhau.
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), { chay, MAY } = require("./may.js"), { assemble } = require((process.env.ATX || "/tmp/neutral-assembly") + "/src/ghep.js");
const [ms, ...fsx] = process.argv.slice(2), d = fs.mkdtempSync(path.join(os.tmpdir(), "thu-"));
for (const f of fsx) { const b = Buffer.from(assemble(fs.readFileSync(f, "utf8")).bytes); try { new WebAssembly.Module(b); } catch (e) { console.log(f, e.message); } fs.writeFileSync(`${d}/${path.basename(f, ".lenh")}.wasm`, b); }
(async () => { const K = {}; for (const m of ms === "het" ? Object.keys(MAY) : ms.split(",")) K[m] = await chay(m, d, 20000); for (const f of fsx) { console.log("== " + path.basename(f)); for (const m in K) console.log(m.padEnd(16), K[m].get(path.basename(f, ".lenh")).replace(/( -)+$/, "").slice(0, 260)); } fs.rmSync(d, { recursive: true }); })();
