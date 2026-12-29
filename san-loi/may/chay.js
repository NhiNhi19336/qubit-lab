// Chạy mọi tệp .wasm trong thư mục bằng máy JavaScript (Node, Bun). Mỗi tệp một dòng: tên, k0..k7, m ("T" là bẫy).
"use strict";
const fs = require("fs"), [dir, tu = "0"] = process.argv.slice(2), lap = +(process.env.LAP || 1);
for (const f of fs.readdirSync(dir).filter(x => x.endsWith(".wasm")).sort().slice(+tu)) {
  let o;
  try {
    const mod = new WebAssembly.Module(fs.readFileSync(dir + "/" + f));
    for (let r = 0; r < lap; r++) {                            // lặp để bậc dịch cao kịp vào; mỗi vòng một bản chạy mới
      const x = new WebAssembly.Instance(mod).exports; o = [];
      for (const n of ["k0", "k1", "k2", "k3", "k4", "k5", "k6", "k7", "m"]) if (!x[n]) o.push("-"); else try { o.push(BigInt.asUintN(64, x[n]()).toString(16)); } catch (e) { o.push("T"); }
    }
  } catch (e) { o = ["LOI", String(e.message).replace(/\s+/g, " ")]; }
  console.log(f.slice(0, -5) + " " + o.join(" "));
}
